const ServiceFeedback = require('../models/ServiceFeedback');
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
const ServiceCompletion = require('../models/ServiceCompletion');

const document_type = "Service Feedback";
const DOCUMENT_NUMBERING_ID = 54; // Adjust as needed

const create = async (req, res) => {
    let transaction;
    try {
        await verifyToken(req, res, async () => {
            const data = req.body;
            let userId = req.user.id;
            data.created_by = userId;
            console.log("Service Feedback data:", data);

            // Generate document number (if needed - but from payload it doesn't seem to have one)
            // Uncomment if you need a feedback number
            // const nextItem = await DocumentNumbering.getByDocIdType(DOCUMENT_NUMBERING_ID, data.branch || null, req);
            // if (nextItem) {
            //     data.feedback_num = nextItem;
            // }

            const pool = await getConnection(req);
            transaction = new sql.Transaction(pool);
            await transaction.begin();

            console.log('Starting Service Feedback transaction...');
            
            // Create service feedback record
            const id = await ServiceFeedback.create(data, userId, req, transaction);

            await transaction.commit();
            console.log('Service Feedback transaction committed successfully.');
            
            const result1 = await getAllSearchDetails(req);
            res.status(201).json({ 
                status: 'success', 
                message: 'Service feedback created successfully', 
                data: result1,
                inserted_id: id 
            });
        });
    } catch (error) {
        if (transaction) {
            await transaction.rollback();
            console.log('Service Feedback transaction rolled back due to error.');
        }
        console.error('Error creating service feedback:', error);
        return res.status(500).json({ status: 'error', message: error.message });
    }
};

const getAll = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const feedbacks = await ServiceFeedback.getAll(req);
            for (let index = 0; index < feedbacks.length; index++) {
                const element = feedbacks[index];
                
                if (element.customer_id) {
                    const customer = await BusinessPartner.getById(element.customer_id, req);
                    element.customer = customer;
                }
                if (element.owner_id) {
                    const owner = await Employee.getById(element.owner_id, req);
                    element.owner = owner;
                }
            }
            res.status(200).json({ status: 'success', data: feedbacks });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getById = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const feedback = await ServiceFeedback.getById(id, req);
            
            if (feedback) {
                // Get owner details
                if (feedback.owner_id) {
                    const owner = await Employee.getById(feedback.owner_id, req);
                    feedback.owner = owner;
                }

                // Get customer details
                if (feedback.customer_id) {
                    const customer = await BusinessPartner.getById(feedback.customer_id, req);
                    feedback.customer = customer;
                    
                    const contactPersons = await BPContactPerson.getByBpId(feedback.customer_id, req);
                    if (customer) {
                        customer.contactPersons = contactPersons;
                    }
                }

                // Get service call details
                if (feedback.service_call_num) {
                    const serviceCall = await ServiceCall.getByCallNum(feedback.service_call_num, req);
                    feedback.service_call = serviceCall;
                }

                // Get service completion details
                if (feedback.service_completion_num) {
                    const serviceCompletion = await ServiceCompletion.getByCompletionNum(feedback.service_completion_num, req);
                    feedback.service_completion = serviceCompletion;
                }

                res.status(200).json({ status: 'success', data: feedback });
            } else {
                res.status(404).json({ status: 'error', message: 'Service feedback not found' });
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
            const feedbacks = await ServiceFeedback.getByCustomerId(id, req);
            
            if (feedbacks.length > 0) {
                for (let index = 0; index < feedbacks.length; index++) {
                    const element = feedbacks[index];
                    if (element.customer_id) {
                        element.customer = await BusinessPartner.getById(element.customer_id, req);
                    }
                }
            }
            
            res.status(200).json({ status: 'success', data: feedbacks });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getByServiceCallNum = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { service_call_num } = req.params;
            const feedbacks = await ServiceFeedback.getByServiceCallNum(service_call_num, req);
            
            res.status(200).json({ status: 'success', data: feedbacks });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getByServiceCompletionNum = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { service_completion_num } = req.params;
            const feedbacks = await ServiceFeedback.getByServiceCompletionNum(service_completion_num, req);
            
            res.status(200).json({ status: 'success', data: feedbacks });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getBySelectedId = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const feedbackIds = req.body;
            console.log("Service Feedback IDs:", feedbackIds);
            
            const parent_id = feedbackIds[0];
            const parentData = await ServiceFeedback.getById(parent_id, req);
            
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
            const lastItem = await ServiceFeedback.getLastItem(req);
            let nextItem = 1;
            if (lastItem && lastItem.id) {
                nextItem = lastItem.id + 1;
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
            const service_call_list = await ServiceCall.getAllCompletedDropDown(req);
            const service_completion_list = await ServiceCompletion.getAllDropDown(req);
            
            const satisfaction_list = [
                { id: 'Excellent', name: 'Excellent' },
                { id: 'Very Good', name: 'Very Good' },
                { id: 'Good', name: 'Good' },
                { id: 'Average', name: 'Average' },
                { id: 'Poor', name: 'Poor' }
            ];
            
            const status_list = [
                { id: 'Open', name: 'Open' },
                { id: 'Closed', name: 'Closed' }
            ];
            
            const data = {
                customer_list,
                service_call_list,
                service_completion_list,
                satisfaction_list,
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

            // Update parent record
            await ServiceFeedback.update(id, data, userId, req, transaction);

            await transaction.commit();
            console.log('Service Feedback update transaction committed successfully.');

            const result1 = await getAllSearchDetails(req);
            res.status(201).json({ 
                status: 'success', 
                message: 'Service feedback updated successfully', 
                data: result1 
            });
        });
    } catch (error) {
        if (transaction) {
            await transaction.rollback();
            console.log('Service Feedback update transaction rolled back due to error.');
        }
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const deleteFeedback = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            console.log('Deleting service feedback:', id);
            
            await ServiceFeedback.delete(id, req);
            
            const result = await getAllSearchDetails(req);
            res.status(200).json({ 
                status: 'success', 
                message: 'Service feedback deleted successfully', 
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
            const data = await ServiceFeedback.getAllSearch(dataFilter, req);
            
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
            const feedback = await ServiceFeedback.getSearchDocumentNo(document_no, req);
            
            if (feedback) {
                // Get owner details
                if (feedback.owner_id) {
                    const owner = await Employee.getById(feedback.owner_id, req);
                    feedback.owner = owner;
                }

                // Get customer details
                if (feedback.customer_id) {
                    const customer = await BusinessPartner.getById(feedback.customer_id, req);
                    feedback.customer = customer;
                }
            }

            res.status(200).json({ status: 'success', data: feedback });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getFirstLastNextPrevDocumentNo = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { document_id } = req.body;
            const result = await ServiceFeedback.getFirstLastNextPrevDocumentNo(document_id, req);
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

            await ServiceFeedback.cancelEntry(id, userId, req);
            
            const result = await getAllSearchDetails(req);
            res.status(200).json({ 
                status: 'success', 
                message: 'Service feedback cancelled successfully', 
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
            
            await ServiceFeedback.closeEntry(id, userId, req);
            
            const result = await getAllSearchDetails(req);
            res.status(200).json({ 
                status: 'success', 
                message: 'Service feedback closed successfully', 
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

    const data = await ServiceFeedback.getAllSearch(dataFilter, req);
    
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
    getBySelectedId,
    getNextItem,
    getDropdownData,
    update,
    deleteFeedback,
    search,
    searchDocumentNo,
    getFirstLastNextPrevDocumentNo,
    cancelEntry,
    closeEntry
};