const CorrectiveAction = require('../models/CorrectiveAction');
const AssignmentDetails = require('../models/AssignmentDetails');
const ResolutionDetails = require('../models/CorrectiveResolutionDetails');
const CorrectiveActionAttachment = require('../models/CorrectiveActionAttachment');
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
const CustomerComplaint = require('../models/CustomerComplaint');
const ServiceContract = require('../models/ServiceContract');

const document_type = "Corrective Action";
const DOCUMENT_NUMBERING_ID = 56; // Adjust as needed

const create = async (req, res) => {
    let transaction;
    try {
        await verifyToken(req, res, async () => {
            const data = req.body;
            let userId = req.user.id;
            data.created_by = userId;
            console.log("Corrective Action data:", data);

            // Generate document number
            const nextItem = await DocumentNumbering.getByDocIdType(DOCUMENT_NUMBERING_ID, data.branch || null, req);
            if (nextItem) {
                data.action_num = nextItem;
            }

            const pool = await getConnection(req);
            transaction = new sql.Transaction(pool);
            await transaction.begin();

            console.log('Starting Corrective Action transaction...');
            
            // Create main corrective action record
            const id = await CorrectiveAction.create(data, userId, req, transaction);

            // Update complaint status to 'Action Taken' if needed
            if (data.complaint_id) {
                await CustomerComplaint.updateActionStatus(data.complaint_id, 'Action Taken', userId, req, transaction);
            }

            // Insert assignment details
            if (data.assignment_details) {
                await AssignmentDetails.insertOrUpdate(id, data.assignment_details, userId, req, transaction);
            }

            // Insert resolution details
            if (data.resolution_details) {
                await ResolutionDetails.insertOrUpdate(id, data.resolution_details, userId, req, transaction);
            }

            // Insert attachments using the specific model
            if (data.attachments) {
                await CorrectiveActionAttachment.insertOrUpdate(id, data.attachments, userId, req, transaction);
            }

            // Handle attachments
            if (id && data.attachments && data.attachments.attachments_list && data.attachments.attachments_list.length > 0) {
                const attachments = data.attachments.attachments_list;
                const attachmentIds = attachments.map(attachment => attachment.id);
                await Files.updateParentId('corrective_action', id, attachmentIds, req, transaction);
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
                                    "subject": "Request for Corrective Action Approval",
                                    "message": "Request for Corrective Action Approval in " + document_type,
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

                await CorrectiveAction.updateParentStatus(id, 'Pending', userId, req, transaction);
            }

            if (id) {
                await DocumentNumbering.updateNextNo(DOCUMENT_NUMBERING_ID, data.branch || null, req, transaction);
            }

            await transaction.commit();
            console.log('Corrective Action transaction committed successfully.');
            
            const result1 = await getAllSearchDetails(req);
            res.status(201).json({ 
                status: 'success', 
                message: 'Corrective action created successfully', 
                data: result1,
                inserted_id: id 
            });
        });
    } catch (error) {
        if (transaction) {
            await transaction.rollback();
            console.log('Corrective Action transaction rolled back due to error.');
        }
        console.error('Error creating corrective action:', error);
        return res.status(500).json({ status: 'error', message: error.message });
    }
};

const getAll = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const actions = await CorrectiveAction.getAll(req);
            for (let index = 0; index < actions.length; index++) {
                const element = actions[index];
                
                if (element.customer_id) {
                    const customer = await BusinessPartner.getById(element.customer_id, req);
                    element.customer = customer;
                }
                if (element.owner_id) {
                    const owner = await Employee.getById(element.owner_id, req);
                    element.owner = owner;
                }
            }
            res.status(200).json({ status: 'success', data: actions });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getById = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const action = await CorrectiveAction.getById(id, req);
            
            if (action) {
                // Get owner details
                if (action.owner_id) {
                    const owner = await Employee.getById(action.owner_id, req);
                    action.owner = owner;
                }

                // Get customer details
                if (action.customer_id) {
                    const customer = await BusinessPartner.getById(action.customer_id, req);
                    action.customer = customer;
                    
                    const contactPersons = await BPContactPerson.getByBpId(action.customer_id, req);
                    if (customer) {
                        customer.contactPersons = contactPersons;
                    }
                }

                // Get complaint details
                if (action.complaint_id) {
                    const complaint = await CustomerComplaint.getById(action.complaint_id, req);
                    action.complaint = complaint;
                }

                // Get contract details
                if (action.contract_id) {
                    const contract = await ServiceContract.getById(action.contract_id, req);
                    action.contract = contract;
                }

                // Get assignment details
                const assignment_details = await AssignmentDetails.getByParentId(id, req);
                if (assignment_details && assignment_details.assigned_to_id) {
                    assignment_details.assigned_to = await Employee.getById(assignment_details.assigned_to_id, req);
                }
                action.assignment_details = assignment_details;

                // Get resolution details
                const resolution_details = await ResolutionDetails.getByParentId(id, req);
                action.resolution_details = resolution_details;

                // Get attachments using the specific model
                const attachments = await CorrectiveActionAttachment.getByParentId(id, req);
                const attachments_list = await Files.getByParentId('corrective_action', id, req);
                
                action.attachments = attachments || { 
                    internal_remarks: null,
                    attachments_list: attachments_list || [] 
                };

                res.status(200).json({ status: 'success', data: action });
            } else {
                res.status(404).json({ status: 'error', message: 'Corrective action not found' });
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
            const actions = await CorrectiveAction.getByCustomerId(id, req);
            
            if (actions.length > 0) {
                for (let index = 0; index < actions.length; index++) {
                    const element = actions[index];
                    if (element.customer_id) {
                        element.customer = await BusinessPartner.getById(element.customer_id, req);
                    }
                }
            }
            
            res.status(200).json({ status: 'success', data: actions });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getByComplaintId = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { complaint_id } = req.params;
            const actions = await CorrectiveAction.getByComplaintId(complaint_id, req);
            
            res.status(200).json({ status: 'success', data: actions });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getByComplaintNum = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { complaint_num } = req.params;
            const actions = await CorrectiveAction.getByComplaintNum(complaint_num, req);
            
            res.status(200).json({ status: 'success', data: actions });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getByContractRef = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { contract_reference } = req.params;
            const actions = await CorrectiveAction.getByContractRef(contract_reference, req);
            
            res.status(200).json({ status: 'success', data: actions });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getBySelectedId = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const actionIds = req.body;
            console.log("Corrective Action IDs:", actionIds);
            
            const parent_id = actionIds[0];
            const parentData = await CorrectiveAction.getById(parent_id, req);
            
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
            const lastItem = await CorrectiveAction.getLastItem(req);
            let nextItem = 1;
            if (lastItem && lastItem.action_num) {
                const match = lastItem.action_num.match(/\d+$/);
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
            const complaint_list = await CustomerComplaint.getAllOpenDropDown(req);
            const contract_list = await ServiceContract.getAllActiveDropDown(req);
            
            const department_list = [
                { id: 'Service', name: 'Service' },
                { id: 'Technical', name: 'Technical' },
                { id: 'Customer Support', name: 'Customer Support' },
                { id: 'Quality', name: 'Quality' },
                { id: 'Management', name: 'Management' }
            ];
            
            const resolution_status_list = [
                { id: 'Pending', name: 'Pending' },
                { id: 'In Progress', name: 'In Progress' },
                { id: 'Completed', name: 'Completed' },
                { id: 'Verified', name: 'Verified' },
                { id: 'Closed', name: 'Closed' }
            ];
            
            const customer_acceptance_list = [
                { id: 'Accepted', name: 'Accepted' },
                { id: 'Rejected', name: 'Rejected' },
                { id: 'Pending', name: 'Pending' },
                { id: 'Partial', name: 'Partial' }
            ];
            
            const status_list = [
                { id: 'Open', name: 'Open' },
                { id: 'In Progress', name: 'In Progress' },
                { id: 'Completed', name: 'Completed' },
                { id: 'Closed', name: 'Closed' },
                { id: 'Cancelled', name: 'Cancelled' }
            ];
            
            const data = {
                customer_list,
                employee_list,
                complaint_list,
                contract_list,
                department_list,
                resolution_status_list,
                customer_acceptance_list,
                status_list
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
            const oldParent = await CorrectiveAction.getById(id, req);
            const oldAssignment = await AssignmentDetails.getByParentId(id, req);
            const oldResolution = await ResolutionDetails.getByParentId(id, req);
            const oldAttachments = await CorrectiveActionAttachment.getByParentId(id, req);

            // Handle section deletions
            if (data.assignment_to_delete) {
                await AssignmentDetails.delete(data.assignment_to_delete, req, transaction);
            }
            if (data.resolution_to_delete) {
                await ResolutionDetails.delete(data.resolution_to_delete, req, transaction);
            }
            if (data.attachments_to_delete) {
                await CorrectiveActionAttachment.delete(data.attachments_to_delete, req, transaction);
            }

            // Update parent record
            await CorrectiveAction.update(id, data, userId, req, transaction);

            // Update assignment details
            if (data.assignment_details) {
                await AssignmentDetails.insertOrUpdate(id, data.assignment_details, userId, req, transaction);
            }

            // Update resolution details
            if (data.resolution_details) {
                await ResolutionDetails.insertOrUpdate(id, data.resolution_details, userId, req, transaction);
            }

            // Update attachments using the specific model
            if (data.attachments) {
                await CorrectiveActionAttachment.insertOrUpdate(id, data.attachments, userId, req, transaction);
            }

            // Handle attachments
            if (data.attachments && data.attachments.attachments_list) {
                const attachments = data.attachments.attachments_list;
                const attachmentIds = attachments.map(attachment => attachment.id);
                await Files.updateParentId('corrective_action', id, attachmentIds, req, transaction);
            }

            await transaction.commit();
            console.log('Corrective Action update transaction committed successfully.');

            const result1 = await getAllSearchDetails(req);
            res.status(201).json({ 
                status: 'success', 
                message: 'Corrective action updated successfully', 
                data: result1 
            });
        });
    } catch (error) {
        if (transaction) {
            await transaction.rollback();
            console.log('Corrective Action update transaction rolled back due to error.');
        }
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const deleteAction = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            console.log('Deleting corrective action:', id);
            
            await CorrectiveAction.delete(id, req);
            await AssignmentDetails.deleteByParentId(id, req);
            await ResolutionDetails.deleteByParentId(id, req);
            await CorrectiveActionAttachment.deleteByParentId(id, req);
            
            const result = await getAllSearchDetails(req);
            res.status(200).json({ 
                status: 'success', 
                message: 'Corrective action deleted successfully', 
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
            const data = await CorrectiveAction.getAllSearch(dataFilter, req);
            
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
            const action = await CorrectiveAction.getSearchDocumentNo(document_no, req);
            
            if (action) {
                // Get owner details
                if (action.owner_id) {
                    const owner = await Employee.getById(action.owner_id, req);
                    action.owner = owner;
                }

                // Get customer details
                if (action.customer_id) {
                    const customer = await BusinessPartner.getById(action.customer_id, req);
                    action.customer = customer;
                }

                // Get assignment details
                const assignment_details = await AssignmentDetails.getByParentId(action.id, req);
                if (assignment_details && assignment_details.assigned_to_id) {
                    assignment_details.assigned_to = await Employee.getById(assignment_details.assigned_to_id, req);
                }
                action.assignment_details = assignment_details;

                // Get resolution details
                action.resolution_details = await ResolutionDetails.getByParentId(action.id, req);

                // Get attachments
                const attachments = await CorrectiveActionAttachment.getByParentId(action.id, req);
                const attachments_list = await Files.getByParentId('corrective_action', action.id, req);
                action.attachments = attachments || { 
                    internal_remarks: null,
                    attachments_list: attachments_list || [] 
                };
            }

            res.status(200).json({ status: 'success', data: action });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getFirstLastNextPrevDocumentNo = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { document_id } = req.body;
            const result = await CorrectiveAction.getFirstLastNextPrevDocumentNo(document_id, req);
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

            await CorrectiveAction.cancelEntry(id, userId, req);
            
            const result = await getAllSearchDetails(req);
            res.status(200).json({ 
                status: 'success', 
                message: 'Corrective action cancelled successfully', 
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
            
            await CorrectiveAction.closeEntry(id, userId, req);
            
            const result = await getAllSearchDetails(req);
            res.status(200).json({ 
                status: 'success', 
                message: 'Corrective action closed successfully', 
                data: result 
            });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const completeAction = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            let userId = req.user.id;
            const completionData = req.body;
            
            await CorrectiveAction.completeAction(id, completionData, userId, req);
            
            const result = await getAllSearchDetails(req);
            res.status(200).json({ 
                status: 'success', 
                message: 'Corrective action completed successfully', 
                data: result 
            });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const assignAction = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            let userId = req.user.id;
            const assignData = req.body;
            
            await CorrectiveAction.assignAction(id, assignData, userId, req);
            
            const result = await getAllSearchDetails(req);
            res.status(200).json({ 
                status: 'success', 
                message: 'Action assigned successfully', 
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

    const data = await CorrectiveAction.getAllSearch(dataFilter, req);
    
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
    getByComplaintId,
    getByComplaintNum,
    getByContractRef,
    getBySelectedId,
    getNextItem,
    getDropdownData,
    update,
    deleteAction,
    search,
    searchDocumentNo,
    getFirstLastNextPrevDocumentNo,
    cancelEntry,
    closeEntry,
    completeAction,
    assignAction
};