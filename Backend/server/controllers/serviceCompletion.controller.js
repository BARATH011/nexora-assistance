const ServiceCompletion = require('../models/ServiceCompletion');
const CustomerFeedback = require('../models/CustomerFeedback');
const ServiceCompletionRemarksAttachment = require('../models/ServiceCompletionRemarksAttachment');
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
const ServiceCall = require('../models/ServiceCall');
const ServiceExecution = require('../models/ServiceExecution');

const document_type = "Service Completion";
const DOCUMENT_NUMBERING_ID = 53; // Adjust as needed

const create = async (req, res) => {
    let transaction;
    try {
        await verifyToken(req, res, async () => {
            const data = req.body;
            let userId = req.user.id;
            data.created_by = userId;
            console.log("Service Completion data:", data);

            // Generate document number
            const nextItem = await DocumentNumbering.getByDocIdType(DOCUMENT_NUMBERING_ID, data.branch || null, req);
            if (nextItem) {
                data.completion_num = nextItem;
            }

            const pool = await getConnection(req);
            transaction = new sql.Transaction(pool);
            await transaction.begin();

            console.log('Starting Service Completion transaction...');
            
            // Create main service completion record
            const id = await ServiceCompletion.create(data, userId, req, transaction);

            // Update service call status to 'Completed'
            if (data.service_call_id || data.service_call_num) {
                const serviceCallId = data.service_call_id || await getServiceCallIdByNum(data.service_call_num, req);
                if (serviceCallId) {
                    await ServiceCall.updateParentStatus(serviceCallId, 'Completed', userId, req, transaction);
                }
            }

            // Update job card status to 'Completed'
            if (data.job_card_id || data.job_card_num) {
                const jobCardId = data.job_card_id || await getJobCardIdByNum(data.job_card_num, req);
                if (jobCardId) {
                    await ServiceExecution.updateParentStatus(jobCardId, 'Completed', userId, req, transaction);
                }
            }

            // Insert customer feedback
            if (data.customer_feedback) {
                await CustomerFeedback.insertOrUpdate(id, data.customer_feedback, userId, req, transaction);
            }

            // Insert remarks & attachments using the specific model
            if (data.remarks_attachments) {
                await ServiceCompletionRemarksAttachment.insertOrUpdate(id, data.remarks_attachments, userId, req, transaction);
            }

            // Handle attachments from both sections
            const allAttachments = [];
            
            // Customer feedback attachments
            if (data.customer_feedback && data.customer_feedback.attachments_list && data.customer_feedback.attachments_list.length > 0) {
                allAttachments.push(...data.customer_feedback.attachments_list);
            }
            
            // Remarks attachments
            if (data.remarks_attachments && data.remarks_attachments.attachments_list && data.remarks_attachments.attachments_list.length > 0) {
                allAttachments.push(...data.remarks_attachments.attachments_list);
            }

            // Update parent ID for all attachments
            if (id && allAttachments.length > 0) {
                const attachmentIds = allAttachments.map(attachment => attachment.id);
                await Files.updateParentId('service_completion', id, attachmentIds, req, transaction);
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
                                    "subject": "Request for Service Completion Approval",
                                    "message": "Request for Service Completion Approval in " + document_type,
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

                await ServiceCompletion.updateParentStatus(id, 'Pending', userId, req, transaction);
            }

            if (id) {
                await DocumentNumbering.updateNextNo(DOCUMENT_NUMBERING_ID, data.branch || null, req, transaction);
            }

            await transaction.commit();
            console.log('Service Completion transaction committed successfully.');
            
            const result1 = await getAllSearchDetails(req);
            res.status(201).json({ 
                status: 'success', 
                message: 'Service completion created successfully', 
                data: result1,
                inserted_id: id 
            });
        });
    } catch (error) {
        if (transaction) {
            await transaction.rollback();
            console.log('Service Completion transaction rolled back due to error.');
        }
        console.error('Error creating service completion:', error);
        return res.status(500).json({ status: 'error', message: error.message });
    }
};

// Helper function to get service call ID by number
const getServiceCallIdByNum = async (service_call_num, req) => {
    try {
        const serviceCall = await ServiceCall.getByCallNum(service_call_num, req);
        return serviceCall ? serviceCall.id : null;
    } catch (error) {
        return null;
    }
};

// Helper function to get job card ID by number
const getJobCardIdByNum = async (job_card_num, req) => {
    try {
        const jobCard = await ServiceExecution.getByJobCardNum(job_card_num, req);
        return jobCard ? jobCard.id : null;
    } catch (error) {
        return null;
    }
};

const getAll = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const completions = await ServiceCompletion.getAll(req);
            for (let index = 0; index < completions.length; index++) {
                const element = completions[index];
                
                if (element.customer_id) {
                    const customer = await BusinessPartner.getById(element.customer_id, req);
                    element.customer = customer;
                }
                if (element.owner_id) {
                    const owner = await Employee.getById(element.owner_id, req);
                    element.owner = owner;
                }
            }
            res.status(200).json({ status: 'success', data: completions });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getById = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const completion = await ServiceCompletion.getById(id, req);
            
            if (completion) {
                // Get owner details
                if (completion.owner_id) {
                    const owner = await Employee.getById(completion.owner_id, req);
                    completion.owner = owner;
                }

                // Get customer details
                if (completion.customer_id) {
                    const customer = await BusinessPartner.getById(completion.customer_id, req);
                    completion.customer = customer;
                    
                    const contactPersons = await BPContactPerson.getByBpId(completion.customer_id, req);
                    if (customer) {
                        customer.contactPersons = contactPersons;
                    }
                }

                // Get service call details
                if (completion.service_call_id) {
                    const serviceCall = await ServiceCall.getById(completion.service_call_id, req);
                    completion.service_call = serviceCall;
                }

                // Get job card details
                if (completion.job_card_id) {
                    const jobCard = await ServiceExecution.getById(completion.job_card_id, req);
                    completion.job_card = jobCard;
                }

                // Get customer feedback
                const customer_feedback = await CustomerFeedback.getByParentId(id, req);
                completion.customer_feedback = customer_feedback;

                // Get remarks & attachments using the specific model
                const remarks_attachments = await ServiceCompletionRemarksAttachment.getByParentId(id, req);
                
                // Get attachments from Files model
                const attachments_list = await Files.getByParentId('service_completion', id, req);
                
                completion.remarks_attachments = remarks_attachments || { 
                    internal_remarks: null,
                    customer_remarks: null,
                    attachments_list: attachments_list || [] 
                };

                // If customer feedback doesn't have attachments, add them from the combined list
                if (completion.customer_feedback && !completion.customer_feedback.attachments_list) {
                    // Filter attachments that might belong to customer feedback (this is a simplistic approach)
                    // In a real scenario, you might need to track which attachments belong to which section
                    completion.customer_feedback.attachments_list = attachments_list || [];
                }

                res.status(200).json({ status: 'success', data: completion });
            } else {
                res.status(404).json({ status: 'error', message: 'Service completion not found' });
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
            const completions = await ServiceCompletion.getByCustomerId(id, req);
            
            if (completions.length > 0) {
                for (let index = 0; index < completions.length; index++) {
                    const element = completions[index];
                    if (element.customer_id) {
                        element.customer = await BusinessPartner.getById(element.customer_id, req);
                    }
                }
            }
            
            res.status(200).json({ status: 'success', data: completions });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getByServiceCallId = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { service_call_id } = req.params;
            const completions = await ServiceCompletion.getByServiceCallId(service_call_id, req);
            
            res.status(200).json({ status: 'success', data: completions });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getByJobCardId = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { job_card_id } = req.params;
            const completions = await ServiceCompletion.getByJobCardId(job_card_id, req);
            
            res.status(200).json({ status: 'success', data: completions });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getByServiceCallNum = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { service_call_num } = req.params;
            const completions = await ServiceCompletion.getByServiceCallNum(service_call_num, req);
            
            res.status(200).json({ status: 'success', data: completions });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getByJobCardNum = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { job_card_num } = req.params;
            const completions = await ServiceCompletion.getByJobCardNum(job_card_num, req);
            
            res.status(200).json({ status: 'success', data: completions });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getBySelectedId = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const completionIds = req.body;
            console.log("Service Completion IDs:", completionIds);
            
            const parent_id = completionIds[0];
            const parentData = await ServiceCompletion.getById(parent_id, req);
            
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
            const lastItem = await ServiceCompletion.getLastItem(req);
            let nextItem = 1;
            if (lastItem && lastItem.completion_num) {
                const match = lastItem.completion_num.match(/\d+$/);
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
            const service_call_list = await ServiceCall.getAllOpenDropDown(req);
            const job_card_list = await ServiceExecution.getAllOpenDropDown(req);
            
            const service_type_list = [
                { id: 'Breakdown', name: 'Breakdown' },
                { id: 'Preventive', name: 'Preventive Maintenance' },
                { id: 'Installation', name: 'Installation' },
                { id: 'Commissioning', name: 'Commissioning' },
                { id: 'Warranty', name: 'Warranty' },
                { id: 'AMC', name: 'AMC Visit' }
            ];
            
            const service_status_list = [
                { id: 'Completed', name: 'Completed' },
                { id: 'Partially Completed', name: 'Partially Completed' },
                { id: 'Pending', name: 'Pending' },
                { id: 'Cancelled', name: 'Cancelled' }
            ];
            
            const confirmation_list = [
                { id: 'Satisfied', name: 'Satisfied' },
                { id: 'Very Satisfied', name: 'Very Satisfied' },
                { id: 'Neutral', name: 'Neutral' },
                { id: 'Dissatisfied', name: 'Dissatisfied' }
            ];
            
            const status_list = [
                { id: 'Open', name: 'Open' },
                { id: 'Pending', name: 'Pending' },
                { id: 'Verified', name: 'Verified' },
                { id: 'Approved', name: 'Approved' },
                { id: 'Rejected', name: 'Rejected' },
                { id: 'Cancelled', name: 'Cancelled' },
                { id: 'Closed', name: 'Closed' }
            ];
            
            const data = {
                customer_list,
                service_call_list,
                job_card_list,
                service_type_list,
                service_status_list,
                confirmation_list,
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
            const oldParent = await ServiceCompletion.getById(id, req);
            const oldFeedback = await CustomerFeedback.getByParentId(id, req);
            const oldRemarks = await ServiceCompletionRemarksAttachment.getByParentId(id, req);

            // Handle section deletions
            if (data.feedback_to_delete) {
                await CustomerFeedback.delete(data.feedback_to_delete, req, transaction);
            }
            if (data.remarks_to_delete) {
                await ServiceCompletionRemarksAttachment.delete(data.remarks_to_delete, req, transaction);
            }

            // Update parent record
            await ServiceCompletion.update(id, data, userId, req, transaction);

            // Update customer feedback
            if (data.customer_feedback) {
                await CustomerFeedback.insertOrUpdate(id, data.customer_feedback, userId, req, transaction);
            }

            // Update remarks & attachments using the specific model
            if (data.remarks_attachments) {
                await ServiceCompletionRemarksAttachment.insertOrUpdate(id, data.remarks_attachments, userId, req, transaction);
            }

            // Handle attachments from both sections
            const allAttachments = [];
            
            if (data.customer_feedback && data.customer_feedback.attachments_list) {
                allAttachments.push(...data.customer_feedback.attachments_list);
            }
            
            if (data.remarks_attachments && data.remarks_attachments.attachments_list) {
                allAttachments.push(...data.remarks_attachments.attachments_list);
            }

            if (allAttachments.length > 0) {
                const attachmentIds = allAttachments.map(attachment => attachment.id);
                await Files.updateParentId('service_completion', id, attachmentIds, req, transaction);
            }

            await transaction.commit();
            console.log('Service Completion update transaction committed successfully.');

            const result1 = await getAllSearchDetails(req);
            res.status(201).json({ 
                status: 'success', 
                message: 'Service completion updated successfully', 
                data: result1 
            });
        });
    } catch (error) {
        if (transaction) {
            await transaction.rollback();
            console.log('Service Completion update transaction rolled back due to error.');
        }
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const deleteCompletion = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            console.log('Deleting service completion:', id);
            
            await ServiceCompletion.delete(id, req);
            await CustomerFeedback.deleteByParentId(id, req);
            await ServiceCompletionRemarksAttachment.deleteByParentId(id, req);
            
            const result = await getAllSearchDetails(req);
            res.status(200).json({ 
                status: 'success', 
                message: 'Service completion deleted successfully', 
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
            const data = await ServiceCompletion.getAllSearch(dataFilter, req);
            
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
            const completion = await ServiceCompletion.getSearchDocumentNo(document_no, req);
            
            if (completion) {
                // Get owner details
                if (completion.owner_id) {
                    const owner = await Employee.getById(completion.owner_id, req);
                    completion.owner = owner;
                }

                // Get customer details
                if (completion.customer_id) {
                    const customer = await BusinessPartner.getById(completion.customer_id, req);
                    completion.customer = customer;
                }

                // Get customer feedback
                completion.customer_feedback = await CustomerFeedback.getByParentId(completion.id, req);

                // Get remarks & attachments using the specific model
                const remarks_attachments = await ServiceCompletionRemarksAttachment.getByParentId(completion.id, req);
                const attachments_list = await Files.getByParentId('service_completion', completion.id, req);
                
                completion.remarks_attachments = remarks_attachments || { 
                    internal_remarks: null,
                    customer_remarks: null,
                    attachments_list: attachments_list || [] 
                };
            }

            res.status(200).json({ status: 'success', data: completion });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getFirstLastNextPrevDocumentNo = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { document_id } = req.body;
            const result = await ServiceCompletion.getFirstLastNextPrevDocumentNo(document_id, req);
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

            await ServiceCompletion.cancelEntry(id, userId, req);
            
            const result = await getAllSearchDetails(req);
            res.status(200).json({ 
                status: 'success', 
                message: 'Service completion cancelled successfully', 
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
            
            await ServiceCompletion.closeEntry(id, userId, req);
            
            const result = await getAllSearchDetails(req);
            res.status(200).json({ 
                status: 'success', 
                message: 'Service completion closed successfully', 
                data: result 
            });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const verifyCompletion = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            let userId = req.user.id;
            
            await ServiceCompletion.verifyCompletion(id, userId, req);
            
            const result = await getAllSearchDetails(req);
            res.status(200).json({ 
                status: 'success', 
                message: 'Service completion verified successfully', 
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

    const data = await ServiceCompletion.getAllSearch(dataFilter, req);
    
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
    getByServiceCallId,
    getByJobCardId,
    getByServiceCallNum,
    getByJobCardNum,
    getBySelectedId,
    getNextItem,
    getDropdownData,
    update,
    deleteCompletion,
    search,
    searchDocumentNo,
    getFirstLastNextPrevDocumentNo,
    cancelEntry,
    closeEntry,
    verifyCompletion
};