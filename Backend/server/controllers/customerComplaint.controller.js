const CustomerComplaint = require('../models/CustomerComplaint');
const ComplaintDetails = require('../models/ComplaintDetails');
const ResolutionDetails = require('../models/ResolutionDetails');
const CustomerComplaintRemarksAttachment = require('../models/CustomerComplaintRemarksAttachment');
const { promisify } = require('util');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const getConnection = require('../server');
const { customAlphabet } = require('nanoid');
const { ID_LENGTH, ID_ALPHABET, HASH_SALT, COOKIE_JWT } = require('../config');
const nanoid = customAlphabet(ID_ALPHABET, ID_LENGTH);
const { verifyToken } = require('../middleware/authJwt');
const sql = require('mssql');
const Employee = require('../models/Employee');
const BusinessPartner = require('../models/BusinessPartner');
const BPContactPerson = require('../models/BPContactPerson');
const Files = require('../models/Files');
const UsersBranch = require('../models/UsersBranch');
const DocumentNumbering = require('../models/DocumentNumbering');
const MenuSettings = require('../models/MenuSettings');
const ApprovalTemplate = require('../models/ApprovalTemplate');
const ApprovalInbox = require('../models/ApprovalInbox');
const Message = require('../models/Message');
const ApprovalTemplateStage = require('../models/ApprovalTemplateStage');
const ApprovalInboxStage = require('../models/ApprovalInboxStage');
const ApprovalInboxAuthorizer = require('../models/ApprovalInboxAuthorizer');
const ApprovalStageAuthorizer = require('../models/ApprovalStageAuthorizer');
const ServiceContract = require('../models/ServiceContract');
const ServiceCall = require('../models/ServiceCall');
const ServiceCompletion = require('../models/ServiceCompletion');
const Invoice = require('../models/SalesInvoice');

const document_type = "Customer Complaint";
const DOCUMENT_NUMBERING_ID = 55; // Adjust as needed

const create = async (req, res) => {
    let transaction;
    try {
        await verifyToken(req, res, async () => {
            const data = req.body;
            let userId = req.user.id;
            data.created_by = userId;
            console.log("Customer Complaint data:", data);

            // Generate document number
            const nextItem = await DocumentNumbering.getByDocIdType(DOCUMENT_NUMBERING_ID, data.branch || null, req);
            if (nextItem) {
                data.complaint_num = nextItem;
            }

            const pool = await getConnection(req);
            transaction = new sql.Transaction(pool);
            await transaction.begin();

            console.log('Starting Customer Complaint transaction...');
            
            // Create main customer complaint record
            const id = await CustomerComplaint.create(data, userId, req, transaction);

            // Insert complaint details
            if (data.complaint_details) {
                await ComplaintDetails.insertOrUpdate(id, data.complaint_details, userId, req, transaction);
            }

            // Insert resolution details
            if (data.resolution_details) {
                await ResolutionDetails.insertOrUpdate(id, data.resolution_details, userId, req, transaction);
            }

            // Insert remarks & attachments using the specific model
            if (data.remarks_attachments) {
                await CustomerComplaintRemarksAttachment.insertOrUpdate(id, data.remarks_attachments, userId, req, transaction);
            }

            // Handle attachments
            if (id && data.remarks_attachments && data.remarks_attachments.attachments_list && data.remarks_attachments.attachments_list.length > 0) {
                const attachments = data.remarks_attachments.attachments_list;
                const attachmentIds = attachments.map(attachment => attachment.id);
                await Files.updateParentId('customer_complaint', id, attachmentIds, req, transaction);
            }

            // Update service call status if needed (optional)
            if (data.service_call_id || data.service_call_num) {
                // You can update service call status to 'Complaint Raised' if needed
            }

            // Approval workflow
            const menu_id = await MenuSettings.getIdByName(document_type, req);
            const approvalDetails = await ApprovalTemplate.getApprovalDetails(userId, menu_id, req);
            
            if (approvalDetails) {
                const approvalData = {};
                approvalData.document_type = document_type;
                approvalData.document_id = id;
                approvalData.template_id = approvalDetails.template_id;
                approvalData.authorizer_id = approvalDetails.authorizer_ids;
                const authorizer_ids = approvalDetails.authorizer_ids.split(",");

                const stage_data = await ApprovalTemplateStage.getByTemplateId(approvalDetails.template_id, req);
                console.log("stage_data:", stage_data);
                approvalData.stage_id = stage_data[0].stage_id;
                
                const approvalInbox = await ApprovalInbox.insertOrUpdate(approvalData, userId, req, transaction);
                
                if (approvalInbox) {
                    const document_ids = approvalInbox.id.toString();
                    if (stage_data) {
                        await ApprovalInboxStage.insertOrUpdateMultiple(approvalInbox.id, stage_data, userId, req, transaction);
                        const first_stage = stage_data[0];
                        const stage_authorizer = await ApprovalStageAuthorizer.getByStageId(first_stage.stage_id, req);
                        
                        if (stage_authorizer.length > 0) {
                            const authorizerIds = stage_authorizer.map(item => item.authorizer_id);
                            await ApprovalInboxAuthorizer.insertOrUpdateMultiple(approvalInbox.id, first_stage.stage_id, authorizerIds, userId, req, transaction);

                            for (let index = 0; index < stage_authorizer.length; index++) {
                                const element = stage_authorizer[index];
                                const msgData = {
                                    "from_id": userId,
                                    "to_id": element.authorizer_id,
                                    "subject": "Request for Customer Complaint Approval",
                                    "message": "Request for Customer Complaint Approval in " + document_type,
                                    "sender_type": "User",
                                    "message_type": "Approval",
                                    "document_type": "Approval",
                                    "document_ids": document_ids
                                };
                                await Message.insert(msgData, req, transaction);
                            }
                        }
                    }
                }

                await CustomerComplaint.updateParentStatus(id, 'Pending', userId, req, transaction);
            }

            if (id) {
                await DocumentNumbering.updateNextNo(DOCUMENT_NUMBERING_ID, data.branch || null, req, transaction);
            }

            await transaction.commit();
            console.log('Customer Complaint transaction committed successfully.');
            
            const result1 = await getAllSearchDetails(req);
            res.status(201).json({ 
                status: 'success', 
                message: 'Customer complaint created successfully', 
                data: result1,
                inserted_id: id 
            });
        });
    } catch (error) {
        if (transaction) {
            await transaction.rollback();
            console.log('Customer Complaint transaction rolled back due to error.');
        }
        console.error('Error creating customer complaint:', error);
        return res.status(500).json({ status: 'error', message: error.message });
    }
};

const getAll = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const complaints = await CustomerComplaint.getAll(req);
            for (let index = 0; index < complaints.length; index++) {
                const element = complaints[index];
                
                if (element.customer_id) {
                    const customer = await BusinessPartner.getById(element.customer_id, req);
                    element.customer = customer;
                }
                if (element.owner_id) {
                    const owner = await Employee.getById(element.owner_id, req);
                    element.owner = owner;
                }
            }
            res.status(200).json({ status: 'success', data: complaints });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getById = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const complaint = await CustomerComplaint.getById(id, req);
            
            if (complaint) {
                // Get owner details
                if (complaint.owner_id) {
                    const owner = await Employee.getById(complaint.owner_id, req);
                    complaint.owner = owner;
                }

                // Get customer details
                if (complaint.customer_id) {
                    const customer = await BusinessPartner.getById(complaint.customer_id, req);
                    complaint.customer = customer;
                    
                    const contactPersons = await BPContactPerson.getByBpId(complaint.customer_id, req);
                    if (customer) {
                        customer.contactPersons = contactPersons;
                    }
                }

                // Get contract details
                if (complaint.contract_id) {
                    const contract = await ServiceContract.getById(complaint.contract_id, req);
                    complaint.contract = contract;
                }

                // Get service call details
                if (complaint.service_call_id) {
                    const serviceCall = await ServiceCall.getById(complaint.service_call_id, req);
                    complaint.service_call = serviceCall;
                }

                // Get service completion details
                if (complaint.service_completion_id) {
                    const serviceCompletion = await ServiceCompletion.getById(complaint.service_completion_id, req);
                    complaint.service_completion = serviceCompletion;
                }

                // Get invoice details
                if (complaint.invoice_id) {
                    const invoice = await Invoice.getById(complaint.invoice_id, req);
                    complaint.invoice = invoice;
                }

                // Get complaint details
                const complaint_details = await ComplaintDetails.getByParentId(id, req);
                complaint.complaint_details = complaint_details;

                // Get resolution details
                const resolution_details = await ResolutionDetails.getByParentId(id, req);
                if (resolution_details && resolution_details.assigned_to_id) {
                    resolution_details.assigned_to = await Employee.getById(resolution_details.assigned_to_id, req);
                }
                complaint.resolution_details = resolution_details;

                // Get remarks & attachments using the specific model
                const remarks_attachments = await CustomerComplaintRemarksAttachment.getByParentId(id, req);
                const attachments_list = await Files.getByParentId('customer_complaint', id, req);
                
                complaint.remarks_attachments = remarks_attachments || { 
                    internal_remarks: null,
                    attachments_list: attachments_list || [] 
                };

                res.status(200).json({ status: 'success', data: complaint });
            } else {
                res.status(404).json({ status: 'error', message: 'Customer complaint not found' });
            }
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getByCustomerId = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const complaints = await CustomerComplaint.getByCustomerId(id, req);
            
            if (complaints.length > 0) {
                for (let index = 0; index < complaints.length; index++) {
                    const element = complaints[index];
                    if (element.customer_id) {
                        element.customer = await BusinessPartner.getById(element.customer_id, req);
                    }
                }
            }
            
            res.status(200).json({ status: 'success', data: complaints });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getByServiceCallNum = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { service_call_num } = req.params;
            const complaints = await CustomerComplaint.getByServiceCallNum(service_call_num, req);
            
            res.status(200).json({ status: 'success', data: complaints });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getByServiceCompletionNum = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { service_completion_num } = req.params;
            const complaints = await CustomerComplaint.getByServiceCompletionNum(service_completion_num, req);
            
            res.status(200).json({ status: 'success', data: complaints });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getByContractRef = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { contract_reference } = req.params;
            const complaints = await CustomerComplaint.getByContractRef(contract_reference, req);
            
            res.status(200).json({ status: 'success', data: complaints });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getBySelectedId = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const complaintIds = req.body;
            console.log("Customer Complaint IDs:", complaintIds);
            
            const parent_id = complaintIds[0];
            const parentData = await CustomerComplaint.getById(parent_id, req);
            
            res.status(200).json({ 
                status: 'success', 
                parentData: parentData 
            });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getNextItem = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const lastItem = await CustomerComplaint.getLastItem(req);
            let nextItem = 1;
            if (lastItem && lastItem.complaint_num) {
                const match = lastItem.complaint_num.match(/\d+$/);
                if (match) {
                    nextItem = parseInt(match[0]) + 1;
                }
            }
            res.status(200).json({ status: 'success', data: nextItem });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getDropdownData = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const customer_list = await BusinessPartner.getAllCustomerDropDown(req);
            const employee_list = await Employee.getAllDropDown(req);
            const contract_list = await ServiceContract.getAllActiveDropDown(req);
            const service_call_list = await ServiceCall.getAllOpenDropDown(req);
            const service_completion_list = await ServiceCompletion.getAllDropDown(req);
            const invoice_list = await Invoice.getAllDropDown(req); // You'll need to create this
            
            const complaint_source_list = [
                { id: 'Phone', name: 'Phone' },
                { id: 'Email', name: 'Email' },
                { id: 'Website', name: 'Website' },
                { id: 'In Person', name: 'In Person' },
                { id: 'Social Media', name: 'Social Media' },
                { id: 'Other', name: 'Other' }
            ];
            
            const complaint_type_list = [
                { id: 'Service Quality', name: 'Service Quality' },
                { id: 'Product Quality', name: 'Product Quality' },
                { id: 'Delivery', name: 'Delivery' },
                { id: 'Billing', name: 'Billing' },
                { id: 'Technician Behavior', name: 'Technician Behavior' },
                { id: 'Response Time', name: 'Response Time' },
                { id: 'Other', name: 'Other' }
            ];
            
            const complaint_priority_list = [
                { id: 'Low', name: 'Low' },
                { id: 'Medium', name: 'Medium' },
                { id: 'High', name: 'High' },
                { id: 'Critical', name: 'Critical' },
                { id: 'Emergency', name: 'Emergency' }
            ];
            
            const complaint_status_list = [
                { id: 'Open', name: 'Open' },
                { id: 'In Progress', name: 'In Progress' },
                { id: 'Resolved', name: 'Resolved' },
                { id: 'Closed', name: 'Closed' },
                { id: 'Cancelled', name: 'Cancelled' }
            ];
            
            const data = {
                customer_list,
                employee_list,
                contract_list,
                service_call_list,
                service_completion_list,
                invoice_list,
                complaint_source_list,
                complaint_type_list,
                complaint_priority_list,
                complaint_status_list
            };
            
            res.status(200).json({ status: 'success', data: data });
        });
    } catch (error) {
        return res.status(401).json({ status: 'error', message: "Unauthorized", error: error.message });
    }
};

const update = async (req, res) => {
    let transaction;
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const data = req.body;
            let userId = req.user.id;
            data.updated_by = userId;

            const pool = await getConnection(req);
            transaction = new sql.Transaction(pool);
            await transaction.begin();

            // Get old data for logging
            const oldParent = await CustomerComplaint.getById(id, req);
            const oldComplaintDetails = await ComplaintDetails.getByParentId(id, req);
            const oldResolutionDetails = await ResolutionDetails.getByParentId(id, req);
            const oldRemarks = await CustomerComplaintRemarksAttachment.getByParentId(id, req);

            // Handle section deletions
            if (data.complaint_details_to_delete) {
                await ComplaintDetails.delete(data.complaint_details_to_delete, req, transaction);
            }
            if (data.resolution_details_to_delete) {
                await ResolutionDetails.delete(data.resolution_details_to_delete, req, transaction);
            }
            if (data.remarks_to_delete) {
                await CustomerComplaintRemarksAttachment.delete(data.remarks_to_delete, req, transaction);
            }

            // Update parent record
            await CustomerComplaint.update(id, data, userId, req, transaction);

            // Update complaint details
            if (data.complaint_details) {
                await ComplaintDetails.insertOrUpdate(id, data.complaint_details, userId, req, transaction);
            }

            // Update resolution details
            if (data.resolution_details) {
                await ResolutionDetails.insertOrUpdate(id, data.resolution_details, userId, req, transaction);
            }

            // Update remarks & attachments using the specific model
            if (data.remarks_attachments) {
                await CustomerComplaintRemarksAttachment.insertOrUpdate(id, data.remarks_attachments, userId, req, transaction);
            }

            // Handle attachments
            if (data.remarks_attachments && data.remarks_attachments.attachments_list) {
                const attachments = data.remarks_attachments.attachments_list;
                const attachmentIds = attachments.map(attachment => attachment.id);
                await Files.updateParentId('customer_complaint', id, attachmentIds, req, transaction);
            }

            await transaction.commit();
            console.log('Customer Complaint update transaction committed successfully.');

            const result1 = await getAllSearchDetails(req);
            res.status(201).json({ 
                status: 'success', 
                message: 'Customer complaint updated successfully', 
                data: result1 
            });
        });
    } catch (error) {
        if (transaction) {
            await transaction.rollback();
            console.log('Customer Complaint update transaction rolled back due to error.');
        }
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const deleteComplaint = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            console.log('Deleting customer complaint:', id);
            
            await CustomerComplaint.delete(id, req);
            await ComplaintDetails.deleteByParentId(id, req);
            await ResolutionDetails.deleteByParentId(id, req);
            await CustomerComplaintRemarksAttachment.deleteByParentId(id, req);
            
            const result = await getAllSearchDetails(req);
            res.status(200).json({ 
                status: 'success', 
                message: 'Customer complaint deleted successfully', 
                data: result 
            });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const search = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const dataFilter = req.body;
            const data = await CustomerComplaint.getAllSearch(dataFilter, req);
            
            for (let index = 0; index < data.records.length; index++) {
                const element = data.records[index];
                
                if (element.branch) {
                    const company = await UsersBranch.getByBranchId(element.branch, req);
                    element.company_name = company?.company_name || '';
                }
                
                if (element.customer_id) {
                    const customer = await BusinessPartner.getById(element.customer_id, req);
                    element.customer_name = customer?.name || '';
                }
            }
            
            res.status(200).json({ status: 'success', data: data });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const searchDocumentNo = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const document_no = req.body.document_no;
            const complaint = await CustomerComplaint.getSearchDocumentNo(document_no, req);
            
            if (complaint) {
                // Get owner details
                if (complaint.owner_id) {
                    const owner = await Employee.getById(complaint.owner_id, req);
                    complaint.owner = owner;
                }

                // Get customer details
                if (complaint.customer_id) {
                    const customer = await BusinessPartner.getById(complaint.customer_id, req);
                    complaint.customer = customer;
                }

                // Get complaint details
                complaint.complaint_details = await ComplaintDetails.getByParentId(complaint.id, req);

                // Get resolution details
                const resolution_details = await ResolutionDetails.getByParentId(complaint.id, req);
                if (resolution_details && resolution_details.assigned_to_id) {
                    resolution_details.assigned_to = await Employee.getById(resolution_details.assigned_to_id, req);
                }
                complaint.resolution_details = resolution_details;

                // Get remarks & attachments
                const remarks_attachments = await CustomerComplaintRemarksAttachment.getByParentId(complaint.id, req);
                const attachments_list = await Files.getByParentId('customer_complaint', complaint.id, req);
                complaint.remarks_attachments = remarks_attachments || { 
                    internal_remarks: null,
                    attachments_list: attachments_list || [] 
                };
            }

            res.status(200).json({ status: 'success', data: complaint });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getFirstLastNextPrevDocumentNo = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { document_id } = req.body;
            const result = await CustomerComplaint.getFirstLastNextPrevDocumentNo(document_id, req);
            res.status(200).json({ status: 'success', data: result });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const cancelEntry = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const cancelReason = (req.body?.comment || '').trim();
            if (!cancelReason) {
                return res.status(400).json({ status: 'error', message: 'Please enter a reason for cancellation.' });
            }

            const { id } = req.params;
            let userId = req.user.id;

            await CustomerComplaint.cancelEntry(id, userId, req);
            
            const result = await getAllSearchDetails(req);
            res.status(200).json({ 
                status: 'success', 
                message: 'Customer complaint cancelled successfully', 
                data: result 
            });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const closeEntry = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            let userId = req.user.id;
            
            await CustomerComplaint.closeEntry(id, userId, req);
            
            const result = await getAllSearchDetails(req);
            res.status(200).json({ 
                status: 'success', 
                message: 'Customer complaint closed successfully', 
                data: result 
            });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const resolveComplaint = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            let userId = req.user.id;
            const resolutionData = req.body;
            
            await CustomerComplaint.resolveComplaint(id, resolutionData, userId, req);
            
            const result = await getAllSearchDetails(req);
            res.status(200).json({ 
                status: 'success', 
                message: 'Customer complaint resolved successfully', 
                data: result 
            });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const assignComplaint = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            let userId = req.user.id;
            const assignData = req.body;
            
            await CustomerComplaint.assignComplaint(id, assignData, userId, req);
            
            const result = await getAllSearchDetails(req);
            res.status(200).json({ 
                status: 'success', 
                message: 'Complaint assigned successfully', 
                data: result 
            });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getAllSearchDetails = async (req) => {
    const now = new Date();
    now.setMonth(now.getMonth() - 1);
    const startDate = now.toISOString().slice(0, 10);

    let dataFilter = {
        search_based_on: '',
        search: '',
        startDate: startDate,
        endDate: new Date().toISOString().slice(0, 10),
        status: 'All',
        currentPage: 1,
        totalPage: 1,
        perPage: 50
    };

    const data = await CustomerComplaint.getAllSearch(dataFilter, req);
    
    for (let index = 0; index < data.records.length; index++) {
        const element = data.records[index];
        
        if (element.branch) {
            const company = await UsersBranch.getByBranchId(element.branch, req);
            element.company_name = company?.company_name || '';
        }
        
        if (element.customer_id) {
            const customer = await BusinessPartner.getById(element.customer_id, req);
            element.customer_name = customer?.name || '';
        }
    }
    
    return data;
};

module.exports = {
    create,
    getAll,
    getById,
    getByCustomerId,
    getByServiceCallNum,
    getByServiceCompletionNum,
    getByContractRef,
    getBySelectedId,
    getNextItem,
    getDropdownData,
    update,
    deleteComplaint,
    search,
    searchDocumentNo,
    getFirstLastNextPrevDocumentNo,
    cancelEntry,
    closeEntry,
    resolveComplaint,
    assignComplaint
};