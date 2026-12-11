const EngineerAllocation = require('../models/EngineerAllocation');
const EngineerAllocationDetails = require('../models/EngineerAllocationDetails');
const ScheduleAvailability = require('../models/ScheduleAvailability');
const EngineerAllocationRemarksAttachments = require('../models/EngineerAllocationRemarksAttachments');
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

const document_type = "Engineer Allocation";
const DOCUMENT_NUMBERING_ID = 50; // Adjust as needed

const create = async (req, res) => {
    let transaction;
    try {
        await verifyToken(req, res, async () => {
            const data = req.body;
            let userId = req.user.id;
            data.created_by = userId;
            console.log("Engineer Allocation data:", data);

            // Generate document number
            const nextItem = await DocumentNumbering.getByDocIdType(DOCUMENT_NUMBERING_ID, data.branch || null, req);
            if (nextItem) {
                data.allocation_num = nextItem;
            }

            const pool = await getConnection(req);
            transaction = new sql.Transaction(pool);
            await transaction.begin();

            console.log('Starting Engineer Allocation transaction...');
            
            // Create main engineer allocation record
            const id = await EngineerAllocation.create(data, userId, req, transaction);

            // Update service call status if needed
            if (data.service_call_num) {
                await ServiceCall.updateParentStatusByCallNum(data.service_call_num, 'Allocated', userId, req, transaction);
            }

            // Insert engineer allocation details
            if (data.engineer_allocation) {
                await EngineerAllocationDetails.insertOrUpdate(id, data.engineer_allocation, userId, req, transaction);
            }

            // Insert schedule & availability
            if (data.schedule_availability) {
                await ScheduleAvailability.insertOrUpdate(id, data.schedule_availability, userId, req, transaction);
            }

            // Insert remarks & attachments
            if (data.remarks_attachments) {
                await EngineerAllocationRemarksAttachments.insertOrUpdate(id, data.remarks_attachments, userId, req, transaction);
            }

            // Handle attachments
            if (id && data.remarks_attachments && data.remarks_attachments.attachments_list && data.remarks_attachments.attachments_list.length > 0) {
                const attachments = data.remarks_attachments.attachments_list;
                const attachmentIds = attachments.map(attachment => attachment.id);
                await Files.updateParentId('engineer_allocation', id, attachmentIds, req, transaction);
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
                                    "subject": "Request for Engineer Allocation Approval",
                                    "message": "Request for Engineer Allocation Approval in " + document_type,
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

                await EngineerAllocation.updateParentStatus(id, 'Pending', userId, req, transaction);
            }

            if (id) {
                await DocumentNumbering.updateNextNo(DOCUMENT_NUMBERING_ID, data.branch || null, req, transaction);
            }

            await transaction.commit();
            console.log('Engineer Allocation transaction committed successfully.');
            
            const result1 = await getAllSearchDetails(req);
            res.status(201).json({ 
                status: 'success', 
                message: 'Engineer allocation created successfully', 
                data: result1,
                inserted_id: id 
            });
        });
    } catch (error) {
        if (transaction) {
            await transaction.rollback();
            console.log('Engineer Allocation transaction rolled back due to error.');
        }
        console.error('Error creating engineer allocation:', error);
        return res.status(500).json({ status: 'error', message: error.message });
    }
};

const getAll = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const allocations = await EngineerAllocation.getAll(req);
            for (let index = 0; index < allocations.length; index++) {
                const element = allocations[index];
                
                if (element.customer_id) {
                    const customer = await BusinessPartner.getById(element.customer_id, req);
                    element.customer = customer;
                }
                if (element.owner_id) {
                    const owner = await Employee.getById(element.owner_id, req);
                    element.owner = owner;
                }
            }
            res.status(200).json({ status: 'success', data: allocations });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getById = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const allocation = await EngineerAllocation.getById(id, req);
            
            if (allocation) {
                // Get owner details
                if (allocation.owner_id) {
                    const owner = await Employee.getById(allocation.owner_id, req);
                    allocation.owner = owner;
                }

                // Get customer details
                if (allocation.customer_id) {
                    const customer = await BusinessPartner.getById(allocation.customer_id, req);
                    allocation.customer = customer;
                    
                    const contactPersons = await BPContactPerson.getByBpId(allocation.customer_id, req);
                    if (customer) {
                        customer.contactPersons = contactPersons;
                    }
                }

                // Get service call details
                // if (allocation.service_call_num) {
                //     const serviceCall = await ServiceCall.getByCallNum(allocation.service_call_num, req);
                //     allocation.service_call = serviceCall;
                // }

                // Get engineer allocation details
                const engineer_allocation = await EngineerAllocationDetails.getByParentId(id, req);
                if (engineer_allocation) {
                    // Get assigned engineer details
                    if (engineer_allocation.assigned_engineer_id) {
                        engineer_allocation.assigned_engineer = await Employee.getById(engineer_allocation.assigned_engineer_id, req);
                    }
                    // Get reassign engineer details
                    if (engineer_allocation.reassign_engineer_id) {
                        engineer_allocation.reassign_engineer = await Employee.getById(engineer_allocation.reassign_engineer_id, req);
                    }
                }
                allocation.engineer_allocation = engineer_allocation;

                // Get schedule & availability
                const schedule_availability = await ScheduleAvailability.getByParentId(id, req);
                allocation.schedule_availability = schedule_availability;

                // Get remarks & attachments
                const remarks_attachments = await EngineerAllocationRemarksAttachments.getByParentId(id, req);
                const attachments_list = await Files.getByParentId('engineer_allocation', id, req);
                allocation.remarks_attachments = remarks_attachments || { 
                    internal_remarks: null,
                    attachments_list: attachments_list || [] 
                };

                res.status(200).json({ status: 'success', data: allocation });
            } else {
                res.status(404).json({ status: 'error', message: 'Engineer allocation not found' });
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
            const allocations = await EngineerAllocation.getByCustomerId(id, req);
            
            if (allocations.length > 0) {
                for (let index = 0; index < allocations.length; index++) {
                    const element = allocations[index];
                    if (element.customer_id) {
                        element.customer = await BusinessPartner.getById(element.customer_id, req);
                    }
                }
            }
            
            res.status(200).json({ status: 'success', data: allocations });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getByServiceCallId = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const allocations = await EngineerAllocation.getByServiceCallId(id, req);
            
            if (allocations.length > 0) {
                for (let index = 0; index < allocations.length; index++) {
                    const element = allocations[index];
                    if (element.customer_id) {
                        element.customer = await BusinessPartner.getById(element.customer_id, req);
                    }
                }
            }
            
            res.status(200).json({ status: 'success', data: allocations });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getByEngineerId = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const allocations = await EngineerAllocationDetails.getByEngineerId(id, req);
            
            res.status(200).json({ status: 'success', data: allocations });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getBySelectedId = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const allocationIds = req.body;
            console.log("Engineer Allocation IDs:", allocationIds);
            
            const parent_id = allocationIds[0];
            const parentData = await EngineerAllocation.getById(parent_id, req);
            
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
            const lastItem = await EngineerAllocation.getLastItem(req);
            let nextItem = 1;
            if (lastItem && lastItem.allocation_num) {
                const match = lastItem.allocation_num.match(/\d+$/);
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
            const engineer_list = await Employee.getServiceEngineersDropDown(req);
            const service_call_list = await ServiceCall.getAllOpenDropDown(req);
            
            const call_type_list = [
                { id: 'Breakdown', name: 'Breakdown' },
                { id: 'Preventive', name: 'Preventive Maintenance' },
                { id: 'Installation', name: 'Installation' },
                { id: 'Commissioning', name: 'Commissioning' },
                { id: 'Warranty', name: 'Warranty' },
                { id: 'AMC', name: 'AMC Visit' }
            ];
            
            const priority_list = [
                { id: 'Low', name: 'Low' },
                { id: 'Medium', name: 'Medium' },
                { id: 'High', name: 'High' },
                { id: 'Critical', name: 'Critical' },
                { id: 'Emergency', name: 'Emergency' }
            ];
            
            const call_status_list = [
                { id: 'Open', name: 'Open' },
                { id: 'Allocated', name: 'Allocated' },
                { id: 'In Progress', name: 'In Progress' },
                { id: 'Completed', name: 'Completed' },
                { id: 'Closed', name: 'Closed' }
            ];
            
            const contract_type_list = [
                { id: 'AMC', name: 'AMC' },
                { id: 'CMC', name: 'CMC' },
                { id: 'Warranty', name: 'Warranty' },
                { id: 'Standard', name: 'Standard' }
            ];
            
            const data = {
                customer_list,
                engineer_list,
                service_call_list,
                call_type_list,
                priority_list,
                call_status_list,
                contract_type_list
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
            const oldParent = await EngineerAllocation.getById(id, req);
            const oldEngineerDetails = await EngineerAllocationDetails.getByParentId(id, req);
            const oldSchedule = await ScheduleAvailability.getByParentId(id, req);
            const oldRemarks = await EngineerAllocationRemarksAttachments.getByParentId(id, req);

            // Handle section deletions if needed
            if (data.engineer_allocation_to_delete) {
                await EngineerAllocationDetails.delete(data.engineer_allocation_to_delete, req, transaction);
            }
            if (data.schedule_to_delete) {
                await ScheduleAvailability.delete(data.schedule_to_delete, req, transaction);
            }
            if (data.remarks_to_delete) {
                await EngineerAllocationRemarksAttachments.delete(data.remarks_to_delete, req, transaction);
            }

            // Update parent record
            await EngineerAllocation.update(id, data, userId, req, transaction);

            // Update engineer allocation details
            if (data.engineer_allocation) {
                await EngineerAllocationDetails.insertOrUpdate(id, data.engineer_allocation, userId, req, transaction);
            }

            // Update schedule & availability
            if (data.schedule_availability) {
                await ScheduleAvailability.insertOrUpdate(id, data.schedule_availability, userId, req, transaction);
            }

            // Update remarks & attachments
            if (data.remarks_attachments) {
                await EngineerAllocationRemarksAttachments.insertOrUpdate(id, data.remarks_attachments, userId, req, transaction);
            }

            // Handle attachments
            if (data.remarks_attachments && data.remarks_attachments.attachments_list) {
                const attachments = data.remarks_attachments.attachments_list;
                const attachmentIds = attachments.map(attachment => attachment.id);
                await Files.updateParentId('engineer_allocation', id, attachmentIds, req, transaction);
            }

            await transaction.commit();
            console.log('Engineer Allocation update transaction committed successfully.');

            const result1 = await getAllSearchDetails(req);
            res.status(201).json({ 
                status: 'success', 
                message: 'Engineer allocation updated successfully', 
                data: result1 
            });
        });
    } catch (error) {
        if (transaction) {
            await transaction.rollback();
            console.log('Engineer Allocation update transaction rolled back due to error.');
        }
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const deleteAllocation = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            console.log('Deleting engineer allocation:', id);
            
            await EngineerAllocation.delete(id, req);
            await EngineerAllocationDetails.deleteByParentId(id, req);
            await ScheduleAvailability.deleteByParentId(id, req);
            await EngineerAllocationRemarksAttachments.deleteByParentId(id, req);
            
            const result = await getAllSearchDetails(req);
            res.status(200).json({ 
                status: 'success', 
                message: 'Engineer allocation deleted successfully', 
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
            const data = await EngineerAllocation.getAllSearch(dataFilter, req);
            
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
            const allocation = await EngineerAllocation.getSearchDocumentNo(document_no, req);
            
            if (allocation) {
                // Get owner details
                if (allocation.owner_id) {
                    const owner = await Employee.getById(allocation.owner_id, req);
                    allocation.owner = owner;
                }

                // Get customer details
                if (allocation.customer_id) {
                    const customer = await BusinessPartner.getById(allocation.customer_id, req);
                    allocation.customer = customer;
                }

                // Get engineer allocation details
                const engineer_allocation = await EngineerAllocationDetails.getByParentId(allocation.id, req);
                if (engineer_allocation) {
                    if (engineer_allocation.assigned_engineer_id) {
                        engineer_allocation.assigned_engineer = await Employee.getById(engineer_allocation.assigned_engineer_id, req);
                    }
                    if (engineer_allocation.reassign_engineer_id) {
                        engineer_allocation.reassign_engineer = await Employee.getById(engineer_allocation.reassign_engineer_id, req);
                    }
                }
                allocation.engineer_allocation = engineer_allocation;

                // Get schedule & availability
                allocation.schedule_availability = await ScheduleAvailability.getByParentId(allocation.id, req);

                // Get remarks & attachments
                const remarks_attachments = await EngineerAllocationRemarksAttachments.getByParentId(allocation.id, req);
                const attachments_list = await Files.getByParentId('engineer_allocation', allocation.id, req);
                allocation.remarks_attachments = remarks_attachments || { 
                    internal_remarks: null,
                    attachments_list: attachments_list || [] 
                };
            }

            res.status(200).json({ status: 'success', data: allocation });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getFirstLastNextPrevDocumentNo = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { document_id } = req.body;
            const result = await EngineerAllocation.getFirstLastNextPrevDocumentNo(document_id, req);
            res.status(200).json({ status: 'success', data: result });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const cancelEntry = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            let userId = req.user.id;

            const cancelReason = (req.body?.comment || '').trim();
            if (!cancelReason) {
                return res.status(400).json({ status: 'error', message: 'Please enter a reason for cancellation.' });
            }

            await EngineerAllocation.cancelEntry(id, userId, req);
            
            const result = await getAllSearchDetails(req);
            res.status(200).json({ 
                status: 'success', 
                message: 'Engineer allocation cancelled successfully', 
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
            
            await EngineerAllocation.closeEntry(id, userId, req);
            
            const result = await getAllSearchDetails(req);
            res.status(200).json({ 
                status: 'success', 
                message: 'Engineer allocation closed successfully', 
                data: result 
            });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const reallocate = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            let userId = req.user.id;
            const reallocateData = req.body;
            
            await EngineerAllocationDetails.reallocate(id, reallocateData, userId, req);
            
            const result = await getAllSearchDetails(req);
            res.status(200).json({ 
                status: 'success', 
                message: 'Engineer reallocated successfully', 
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

    const data = await EngineerAllocation.getAllSearch(dataFilter, req);
    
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
    getByEngineerId,
    getBySelectedId,
    getNextItem,
    getDropdownData,
    update,
    deleteAllocation,
    search,
    searchDocumentNo,
    getFirstLastNextPrevDocumentNo,
    cancelEntry,
    closeEntry,
    reallocate
};