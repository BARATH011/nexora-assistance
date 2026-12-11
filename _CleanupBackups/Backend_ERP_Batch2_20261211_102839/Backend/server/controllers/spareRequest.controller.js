const SpareRequest = require('../models/SpareRequest');
const ProblemDetails = require('../models/ProblemDetails');
const SpareRequirements = require('../models/SpareRequirements');
const RemarksAttachments = require('../models/SpareReqRemarksAttachments');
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
const Items = require('../models/Items');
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
const ServiceCall = require('../models/ServiceCall');
const ServiceExecution = require('../models/ServiceExecution');

const document_type = "Spare Request";
const DOCUMENT_NUMBERING_ID = 52; // Adjust as needed

const create = async (req, res) => {
    let transaction;
    try {
        await verifyToken(req, res, async () => {
            const data = req.body;
            let userId = req.user.id;
            data.created_by = userId;
            console.log("Spare Request data:", data);

            // Generate document number
            const nextItem = await DocumentNumbering.getByDocIdType(DOCUMENT_NUMBERING_ID, data.branch || null, req);
            if (nextItem) {
                data.spare_request_no = nextItem;
            }

            const pool = await getConnection(req);
            transaction = new sql.Transaction(pool);
            await transaction.begin();

            console.log('Starting Spare Request transaction...');
            
            // Create main spare request record
            const id = await SpareRequest.create(data, userId, req, transaction);

            // Insert problem details
            if (data.problem_details) {
                await ProblemDetails.insertOrUpdate(id, data.problem_details, userId, req, transaction);
            }

            // Insert spare requirements
            if (data.spare_requirements && data.spare_requirements.length > 0) {
                const validSpares = data.spare_requirements.filter(spare => spare.spare_name && spare.spare_name !== '');
                if (validSpares.length > 0) {
                    await SpareRequirements.insertMultiple(id, validSpares, userId, req, transaction);
                }
            }

            // Insert remarks & attachments
            if (data.remarks_attachments) {
                await RemarksAttachments.insertOrUpdate(id, data.remarks_attachments, userId, req, transaction);
            }

            // Handle attachments
            if (id && data.remarks_attachments && data.remarks_attachments.attachments_list && data.remarks_attachments.attachments_list.length > 0) {
                const attachments = data.remarks_attachments.attachments_list;
                const attachmentIds = attachments.map(attachment => attachment.id);
                await Files.updateParentId('spare_request', id, attachmentIds, req, transaction);
            }

            // Update service call status if needed
            if (data.service_call_no) {
                await ServiceCall.updateParentStatusByCallNum(data.service_call_no, 'Spare Requested', userId, req, transaction);
            }

            // Update job card status if needed
            if (data.job_card_no) {
                await ServiceExecution.updateParentStatusByJobCardNum(data.job_card_no, 'Spare Requested', userId, req, transaction);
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
                                    "subject": "Request for Spare Request Approval",
                                    "message": "Request for Spare Request Approval in " + document_type,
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

                await SpareRequest.updateParentStatus(id, 'Pending', userId, req, transaction);
            }

            if (id) {
                await DocumentNumbering.updateNextNo(DOCUMENT_NUMBERING_ID, data.branch || null, req, transaction);
            }

            await transaction.commit();
            console.log('Spare Request transaction committed successfully.');
            
            const result1 = await getAllSearchDetails(req);
            res.status(201).json({ 
                status: 'success', 
                message: 'Spare request created successfully', 
                data: result1,
                inserted_id: id 
            });
        });
    } catch (error) {
        if (transaction) {
            await transaction.rollback();
            console.log('Spare Request transaction rolled back due to error.');
        }
        console.error('Error creating spare request:', error);
        return res.status(500).json({ status: 'error', message: error.message });
    }
};

const getAll = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const requests = await SpareRequest.getAll(req);
            for (let index = 0; index < requests.length; index++) {
                const element = requests[index];
                
                if (element.customer_id) {
                    const customer = await BusinessPartner.getById(element.customer_id, req);
                    element.customer = customer;
                }
                if (element.owner_id) {
                    const owner = await Employee.getById(element.owner_id, req);
                    element.owner = owner;
                }
            }
            res.status(200).json({ status: 'success', data: requests });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getById = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const request = await SpareRequest.getById(id, req);
            
            if (request) {
                // Get owner details
                if (request.owner_id) {
                    const owner = await Employee.getById(request.owner_id, req);
                    request.owner = owner;
                }

                // Get customer details
                if (request.customer_id) {
                    const customer = await BusinessPartner.getById(request.customer_id, req);
                    request.customer = customer;
                    
                    const contactPersons = await BPContactPerson.getByBpId(request.customer_id, req);
                    if (customer) {
                        customer.contactPersons = contactPersons;
                    }
                }

                // Get service call details
                if (request.service_call_no) {
                    const serviceCall = await ServiceCall.getByCallNum(request.service_call_no, req);
                    request.service_call = serviceCall;
                }

                // Get job card details
                if (request.job_card_no) {
                    const jobCard = await ServiceExecution.getByJobCardNum(request.job_card_no, req);
                    request.job_card = jobCard;
                }

                // Get problem details
                const problem_details = await ProblemDetails.getByParentId(id, req);
                request.problem_details = problem_details;

                // Get spare requirements
                const spare_requirements = await SpareRequirements.getByParentId(id, req);
                for (let index = 0; index < spare_requirements.length; index++) {
                    const element = spare_requirements[index];
                    if (element.spare_id) {
                        const itemDetails = await Items.getById(element.spare_id, req);
                        element.spare_name = itemDetails?.name;
                        element.spare_code = itemDetails?.item_code;
                    }
                }
                request.spare_requirements = spare_requirements;

                // Get remarks & attachments
                const remarks_attachments = await RemarksAttachments.getByParentId(id, req);
                const attachments_list = await Files.getByParentId('spare_request', id, req);
                request.remarks_attachments = remarks_attachments || { 
                    internal_remarks: null,
                    attachments_list: attachments_list || [] 
                };

                res.status(200).json({ status: 'success', data: request });
            } else {
                res.status(404).json({ status: 'error', message: 'Spare request not found' });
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
            const requests = await SpareRequest.getByCustomerId(id, req);
            
            if (requests.length > 0) {
                for (let index = 0; index < requests.length; index++) {
                    const element = requests[index];
                    if (element.customer_id) {
                        element.customer = await BusinessPartner.getById(element.customer_id, req);
                    }
                }
            }
            
            res.status(200).json({ status: 'success', data: requests });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getByServiceCallNo = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { service_call_no } = req.params;
            const requests = await SpareRequest.getByServiceCallNo(service_call_no, req);
            
            res.status(200).json({ status: 'success', data: requests });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getByJobCardNo = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { job_card_no } = req.params;
            const requests = await SpareRequest.getByJobCardNo(job_card_no, req);
            
            res.status(200).json({ status: 'success', data: requests });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getBySelectedId = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const requestIds = req.body;
            console.log("Spare Request IDs:", requestIds);
            
            const parent_id = requestIds[0];
            const parentData = await SpareRequest.getById(parent_id, req);
            
            const spares = await SpareRequirements.getBySelectedId(requestIds, req);
            
            if (spares) {
                res.status(200).json({ 
                    status: 'success', 
                    data: spares, 
                    parentData: parentData 
                });
            } else {
                res.status(404).json({ 
                    status: 'error', 
                    message: 'Spare requirements not found' 
                });
            }
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getNextItem = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const lastItem = await SpareRequest.getLastItem(req);
            let nextItem = 1;
            if (lastItem && lastItem.spare_request_no) {
                const match = lastItem.spare_request_no.match(/\d+$/);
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
            const item_list = await Items.getAllDropDown(req);
            const service_call_list = await ServiceCall.getAllOpenDropDown(req);
            const job_card_list = await ServiceExecution.getAllOpenDropDown(req);
            
            const request_type_list = [
                { id: 'Replacement', name: 'Replacement' },
                { id: 'Repair', name: 'Repair' },
                { id: 'Warranty', name: 'Warranty' },
                { id: 'Consumable', name: 'Consumable' },
                { id: 'Emergency', name: 'Emergency' }
            ];
            
            const request_priority_list = [
                { id: 'Normal', name: 'Normal' },
                { id: 'Urgent', name: 'Urgent' },
                { id: 'Emergency', name: 'Emergency' },
                { id: 'Low', name: 'Low' }
            ];
            
            const status_list = [
                { id: 'Draft', name: 'Draft' },
                { id: 'Pending', name: 'Pending' },
                { id: 'Approved', name: 'Approved' },
                { id: 'Rejected', name: 'Rejected' },
                { id: 'Cancelled', name: 'Cancelled' },
                { id: 'Closed', name: 'Closed' }
            ];
            
            const is_billable_list = [
                { id: 'Yes', name: 'Yes' },
                { id: 'No', name: 'No' },
                { id: 'Warranty', name: 'Warranty' }
            ];
            
            const unit_list = [
                { id: 'PCS', name: 'Pieces' },
                { id: 'NOS', name: 'Numbers' },
                { id: 'SET', name: 'Set' },
                { id: 'BOX', name: 'Box' },
                { id: 'MTR', name: 'Meter' }
            ];
            
            const data = {
                customer_list,
                item_list,
                service_call_list,
                job_card_list,
                request_type_list,
                request_priority_list,
                status_list,
                is_billable_list,
                unit_list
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
            const oldParent = await SpareRequest.getById(id, req);
            const oldProblem = await ProblemDetails.getByParentId(id, req);
            const oldSpares = await SpareRequirements.getByParentId(id, req);
            const oldRemarks = await RemarksAttachments.getByParentId(id, req);

            // Handle spare deletions
            if (data.spares_to_delete && data.spares_to_delete.length > 0) {
                console.log('Soft deleting spares:', data.spares_to_delete);
                for (const spareId of data.spares_to_delete) {
                    await SpareRequirements.delete(spareId, req, transaction);
                }
            }

            // Handle section deletions
            if (data.problem_to_delete) {
                await ProblemDetails.delete(data.problem_to_delete, req, transaction);
            }
            if (data.remarks_to_delete) {
                await RemarksAttachments.delete(data.remarks_to_delete, req, transaction);
            }

            // Update parent record
            await SpareRequest.update(id, data, userId, req, transaction);

            // Update problem details
            if (data.problem_details) {
                await ProblemDetails.insertOrUpdate(id, data.problem_details, userId, req, transaction);
            }

            // Update spare requirements
            if (data.spare_requirements && data.spare_requirements.length > 0) {
                const activeSpares = data.spare_requirements.filter(spare => 
                    (!spare.is_deleted || spare.is_deleted === false) && 
                    spare.spare_name && spare.spare_name !== ''
                );
                if (activeSpares.length > 0) {
                    await SpareRequirements.insertMultiple(id, activeSpares, userId, req, transaction);
                }
            }

            // Update remarks & attachments
            if (data.remarks_attachments) {
                await RemarksAttachments.insertOrUpdate(id, data.remarks_attachments, userId, req, transaction);
            }

            // Handle attachments
            if (data.remarks_attachments && data.remarks_attachments.attachments_list) {
                const attachments = data.remarks_attachments.attachments_list;
                const attachmentIds = attachments.map(attachment => attachment.id);
                await Files.updateParentId('spare_request', id, attachmentIds, req, transaction);
            }

            await transaction.commit();
            console.log('Spare Request update transaction committed successfully.');

            const result1 = await getAllSearchDetails(req);
            res.status(201).json({ 
                status: 'success', 
                message: 'Spare request updated successfully', 
                data: result1 
            });
        });
    } catch (error) {
        if (transaction) {
            await transaction.rollback();
            console.log('Spare Request update transaction rolled back due to error.');
        }
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const deleteRequest = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            console.log('Deleting spare request:', id);
            
            await SpareRequest.delete(id, req);
            await ProblemDetails.deleteByParentId(id, req);
            await SpareRequirements.deleteByParentId(id, req);
            await RemarksAttachments.deleteByParentId(id, req);
            
            const result = await getAllSearchDetails(req);
            res.status(200).json({ 
                status: 'success', 
                message: 'Spare request deleted successfully', 
                data: result 
            });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const deleteSpare = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            console.log('Soft deleting spare requirement:', id);
            
            await SpareRequirements.delete(id, req);
            
            res.status(200).json({ 
                status: 'success', 
                message: 'Spare requirement deleted successfully' 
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
            const data = await SpareRequest.getAllSearch(dataFilter, req);
            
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
            const request = await SpareRequest.getSearchDocumentNo(document_no, req);
            
            if (request) {
                // Get owner details
                if (request.owner_id) {
                    const owner = await Employee.getById(request.owner_id, req);
                    request.owner = owner;
                }

                // Get customer details
                if (request.customer_id) {
                    const customer = await BusinessPartner.getById(request.customer_id, req);
                    request.customer = customer;
                }

                // Get problem details
                request.problem_details = await ProblemDetails.getByParentId(request.id, req);

                // Get spare requirements
                const spare_requirements = await SpareRequirements.getByParentId(request.id, req);
                for (let index = 0; index < spare_requirements.length; index++) {
                    const element = spare_requirements[index];
                    if (element.spare_id) {
                        const itemDetails = await Items.getById(element.spare_id, req);
                        element.spare_name = itemDetails?.name;
                        element.spare_code = itemDetails?.item_code;
                    }
                }
                request.spare_requirements = spare_requirements;

                // Get remarks & attachments
                const remarks_attachments = await RemarksAttachments.getByParentId(request.id, req);
                const attachments_list = await Files.getByParentId('spare_request', request.id, req);
                request.remarks_attachments = remarks_attachments || { 
                    internal_remarks: null,
                    attachments_list: attachments_list || [] 
                };
            }

            res.status(200).json({ status: 'success', data: request });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getFirstLastNextPrevDocumentNo = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { document_id } = req.body;
            const result = await SpareRequest.getFirstLastNextPrevDocumentNo(document_id, req);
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

            await SpareRequest.cancelEntry(id, userId, req);
            
            const result = await getAllSearchDetails(req);
            res.status(200).json({ 
                status: 'success', 
                message: 'Spare request cancelled successfully', 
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
            
            await SpareRequest.closeEntry(id, userId, req);
            
            const result = await getAllSearchDetails(req);
            res.status(200).json({ 
                status: 'success', 
                message: 'Spare request closed successfully', 
                data: result 
            });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const approveRequest = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            let userId = req.user.id;
            
            await SpareRequest.approveRequest(id, userId, req);
            
            const result = await getAllSearchDetails(req);
            res.status(200).json({ 
                status: 'success', 
                message: 'Spare request approved successfully', 
                data: result 
            });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const rejectRequest = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            let userId = req.user.id;
            const rejectData = req.body;
            
            await SpareRequest.rejectRequest(id, rejectData, userId, req);
            
            const result = await getAllSearchDetails(req);
            res.status(200).json({ 
                status: 'success', 
                message: 'Spare request rejected successfully', 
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

    const data = await SpareRequest.getAllSearch(dataFilter, req);
    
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
    getByServiceCallNo,
    getByJobCardNo,
    getBySelectedId,
    getNextItem,
    getDropdownData,
    update,
    deleteRequest,
    deleteSpare,
    search,
    searchDocumentNo,
    getFirstLastNextPrevDocumentNo,
    cancelEntry,
    closeEntry,
    approveRequest,
    rejectRequest
};