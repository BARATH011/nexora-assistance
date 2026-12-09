const ServiceExecution = require('../models/ServiceExecution');
const EquipmentDetails = require('../models/EquipmentDetails');
const EngineerVisits = require('../models/EngineerVisits');
const SpareUsed = require('../models/SpareUsed');
const AdditionalCharges = require('../models/AdditionalCharges');
const CustomerConfirmation = require('../models/CustomerConfirmation');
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
const EngineerAllocation = require('../models/EngineerAllocation');

const document_type = "Service Execution";
const DOCUMENT_NUMBERING_ID = 51; // Adjust as needed

const create = async (req, res) => {
    let transaction;
    try {
        await verifyToken(req, res, async () => {
            const data = req.body;
            let userId = req.user.id;
            data.created_by = userId;
            console.log("Service Execution data:", data);

            // Generate document number
            const nextItem = await DocumentNumbering.getByDocIdType(DOCUMENT_NUMBERING_ID, data.branch || null, req);
            if (nextItem) {
                data.job_card_num = nextItem;
            }

            const pool = await getConnection(req);
            transaction = new sql.Transaction(pool);
            await transaction.begin();

            console.log('Starting Service Execution transaction...');
            
            // Create main service execution record
            const id = await ServiceExecution.create(data, userId, req, transaction);

            // Update service call status to 'Executed'
            if (data.service_call_num) {
                await ServiceCall.updateParentStatusByCallNum(data.service_call_num, 'Executed', userId, req, transaction);
            }

            // Update engineer allocation status if needed
            if (data.allocation_num) {
                await EngineerAllocation.updateParentStatusByAllocNum(data.allocation_num, 'Executed', userId, req, transaction);
            }

            // Insert equipment details
            if (data.equipment_details) {
                await EquipmentDetails.insertOrUpdate(id, data.equipment_details, userId, req, transaction);
            }

            // Insert engineer visits (visit1 and visit2)
            if (data.engineer_visits) {
                await EngineerVisits.insertOrUpdate(id, data.engineer_visits, userId, req, transaction);
            }

            // Insert spare used items
            if (data.spare_used && data.spare_used.length > 0) {
                const validSpares = data.spare_used.filter(spare => spare.spare_name && spare.spare_name !== '');
                if (validSpares.length > 0) {
                    await SpareUsed.insertMultiple(id, validSpares, userId, req, transaction);
                }
            }

            // Insert additional charges
            if (data.additional_charges) {
                await AdditionalCharges.insertOrUpdate(id, data.additional_charges, userId, req, transaction);
            }

            // Insert customer confirmation
            if (data.customer_confirmation) {
                await CustomerConfirmation.insertOrUpdate(id, data.customer_confirmation, userId, req, transaction);
            }

            // Handle attachments
            if (id && data.customer_confirmation && data.customer_confirmation.attachments_list && data.customer_confirmation.attachments_list.length > 0) {
                const attachments = data.customer_confirmation.attachments_list;
                const attachmentIds = attachments.map(attachment => attachment.id);
                await Files.updateParentId('service_execution', id, attachmentIds, req, transaction);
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
                                    "subject": "Request for Service Execution Approval",
                                    "message": "Request for Service Execution Approval in " + document_type,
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

                await ServiceExecution.updateParentStatus(id, 'Pending', userId, req, transaction);
            }

            if (id) {
                await DocumentNumbering.updateNextNo(DOCUMENT_NUMBERING_ID, data.branch || null, req, transaction);
            }

            await transaction.commit();
            console.log('Service Execution transaction committed successfully.');
            
            const result1 = await getAllSearchDetails(req);
            res.status(201).json({ 
                status: 'success', 
                message: 'Service execution created successfully', 
                data: result1,
                inserted_id: id 
            });
        });
    } catch (error) {
        if (transaction) {
            await transaction.rollback();
            console.log('Service Execution transaction rolled back due to error.');
        }
        console.error('Error creating service execution:', error);
        return res.status(500).json({ status: 'error', message: error.message });
    }
};

const getAll = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const executions = await ServiceExecution.getAll(req);
            for (let index = 0; index < executions.length; index++) {
                const element = executions[index];
                
                if (element.customer_id) {
                    const customer = await BusinessPartner.getById(element.customer_id, req);
                    element.customer = customer;
                }
                if (element.owner_id) {
                    const owner = await Employee.getById(element.owner_id, req);
                    element.owner = owner;
                }
            }
            res.status(200).json({ status: 'success', data: executions });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getById = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const execution = await ServiceExecution.getById(id, req);
            
            if (execution) {
                // Get owner details
                if (execution.owner_id) {
                    const owner = await Employee.getById(execution.owner_id, req);
                    execution.owner = owner;
                }

                // Get customer details
                if (execution.customer_id) {
                    const customer = await BusinessPartner.getById(execution.customer_id, req);
                    execution.customer = customer;
                    
                    const contactPersons = await BPContactPerson.getByBpId(execution.customer_id, req);
                    if (customer) {
                        customer.contactPersons = contactPersons;
                    }
                }

                // Get service call details
                if (execution.service_call_num) {
                    const serviceCall = await ServiceCall.getByCallNum(execution.service_call_num, req);
                    execution.service_call = serviceCall;
                }

                // Get engineer allocation details
                if (execution.allocation_num) {
                    const allocation = await EngineerAllocation.getByAllocNum(execution.allocation_num, req);
                    execution.allocation = allocation;
                }

                // Get equipment details
                const equipment_details = await EquipmentDetails.getByParentId(id, req);
                execution.equipment_details = equipment_details;

                // Get engineer visits
                const engineer_visits = await EngineerVisits.getByParentId(id, req);
                execution.engineer_visits = engineer_visits;

                // Get spare used items
                const spare_used = await SpareUsed.getByParentId(id, req);
                for (let index = 0; index < spare_used.length; index++) {
                    const element = spare_used[index];
                    if (element.spare_id) {
                        const itemDetails = await Items.getById(element.spare_id, req);
                        element.spare_name = itemDetails?.name;
                        element.spare_code = itemDetails?.item_code;
                    }
                }
                execution.spare_used = spare_used;

                // Get additional charges
                const additional_charges = await AdditionalCharges.getByParentId(id, req);
                execution.additional_charges = additional_charges;

                // Get customer confirmation
                const customer_confirmation = await CustomerConfirmation.getByParentId(id, req);
                const attachments_list = await Files.getByParentId('service_execution', id, req);
                execution.customer_confirmation = customer_confirmation || { 
                    confirmation: null,
                    feedback: null,
                    attachments_list: attachments_list || [] 
                };

                res.status(200).json({ status: 'success', data: execution });
            } else {
                res.status(404).json({ status: 'error', message: 'Service execution not found' });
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
            const executions = await ServiceExecution.getByCustomerId(id, req);
            
            if (executions.length > 0) {
                for (let index = 0; index < executions.length; index++) {
                    const element = executions[index];
                    if (element.customer_id) {
                        element.customer = await BusinessPartner.getById(element.customer_id, req);
                    }
                }
            }
            
            res.status(200).json({ status: 'success', data: executions });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getByServiceCallNum = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { service_call_num } = req.params;
            const executions = await ServiceExecution.getByServiceCallNum(service_call_num, req);
            
            res.status(200).json({ status: 'success', data: executions });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getByJobCardNum = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { job_card_num } = req.params;
            const execution = await ServiceExecution.getByJobCardNum(job_card_num, req);
            
            res.status(200).json({ status: 'success', data: execution });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getBySelectedId = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const executionIds = req.body;
            console.log("Service Execution IDs:", executionIds);
            
            const parent_id = executionIds[0];
            const parentData = await ServiceExecution.getById(parent_id, req);
            
            const spares = await SpareUsed.getBySelectedId(executionIds, req);
            
            if (spares) {
                res.status(200).json({ 
                    status: 'success', 
                    data: spares, 
                    parentData: parentData 
                });
            } else {
                res.status(404).json({ 
                    status: 'error', 
                    message: 'Service execution spares not found' 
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
            const lastItem = await ServiceExecution.getLastItem(req);
            let nextItem = 1;
            if (lastItem && lastItem.job_card_num) {
                const match = lastItem.job_card_num.match(/\d+$/);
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
            const item_list = await Items.getAllDropDown(req);
            const service_call_list = await ServiceCall.getAllOpenDropDown(req);
            const allocation_list = await EngineerAllocation.getAllOpenDropDown(req);
            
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
            
            const job_status_list = [
                { id: 'Open', name: 'Open' },
                { id: 'In Progress', name: 'In Progress' },
                { id: 'Completed', name: 'Completed' },
                { id: 'Closed', name: 'Closed' },
                { id: 'Cancelled', name: 'Cancelled' }
            ];
            
            const contract_type_list = [
                { id: 'AMC', name: 'AMC' },
                { id: 'CMC', name: 'CMC' },
                { id: 'Warranty', name: 'Warranty' },
                { id: 'Standard', name: 'Standard' }
            ];
            
            const contract_status_list = [
                { id: 'Active', name: 'Active' },
                { id: 'Expired', name: 'Expired' },
                { id: 'Suspended', name: 'Suspended' }
            ];
            
            const warranty_status_list = [
                { id: 'In Warranty', name: 'In Warranty' },
                { id: 'Out of Warranty', name: 'Out of Warranty' }
            ];
            
            const equipment_status_list = [
                { id: 'Working', name: 'Working' },
                { id: 'Not Working', name: 'Not Working' },
                { id: 'Under Repair', name: 'Under Repair' },
                { id: 'Awaiting Spare', name: 'Awaiting Spare' }
            ];
            
            const yes_no_list = [
                { id: 'Yes', name: 'Yes' },
                { id: 'No', name: 'No' }
            ];
            
            const billable_list = [
                { id: 'Yes', name: 'Yes' },
                { id: 'No', name: 'No' },
                { id: 'Warranty', name: 'Warranty' }
            ];
            
            const data = {
                customer_list,
                engineer_list,
                item_list,
                service_call_list,
                allocation_list,
                call_type_list,
                priority_list,
                job_status_list,
                contract_type_list,
                contract_status_list,
                warranty_status_list,
                equipment_status_list,
                yes_no_list,
                billable_list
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
            const oldParent = await ServiceExecution.getById(id, req);
            const oldEquipment = await EquipmentDetails.getByParentId(id, req);
            const oldVisits = await EngineerVisits.getByParentId(id, req);
            const oldSpares = await SpareUsed.getByParentId(id, req);
            const oldCharges = await AdditionalCharges.getByParentId(id, req);
            const oldConfirmation = await CustomerConfirmation.getByParentId(id, req);

            // Handle spare deletions
            if (data.spares_to_delete && data.spares_to_delete.length > 0) {
                console.log('Soft deleting spares:', data.spares_to_delete);
                for (const spareId of data.spares_to_delete) {
                    await SpareUsed.delete(spareId, req, transaction);
                }
            }

            // Handle section deletions
            if (data.equipment_to_delete) {
                await EquipmentDetails.delete(data.equipment_to_delete, req, transaction);
            }
            if (data.visits_to_delete) {
                await EngineerVisits.delete(data.visits_to_delete, req, transaction);
            }
            if (data.charges_to_delete) {
                await AdditionalCharges.delete(data.charges_to_delete, req, transaction);
            }
            if (data.confirmation_to_delete) {
                await CustomerConfirmation.delete(data.confirmation_to_delete, req, transaction);
            }

            // Update parent record
            await ServiceExecution.update(id, data, userId, req, transaction);

            // Update equipment details
            if (data.equipment_details) {
                await EquipmentDetails.insertOrUpdate(id, data.equipment_details, userId, req, transaction);
            }

            // Update engineer visits
            if (data.engineer_visits) {
                await EngineerVisits.insertOrUpdate(id, data.engineer_visits, userId, req, transaction);
            }

            // Update spare used items
            if (data.spare_used && data.spare_used.length > 0) {
                const activeSpares = data.spare_used.filter(spare => 
                    (!spare.is_deleted || spare.is_deleted === false) && 
                    spare.spare_name && spare.spare_name !== ''
                );
                if (activeSpares.length > 0) {
                    await SpareUsed.insertMultiple(id, activeSpares, userId, req, transaction);
                }
            }

            // Update additional charges
            if (data.additional_charges) {
                await AdditionalCharges.insertOrUpdate(id, data.additional_charges, userId, req, transaction);
            }

            // Update customer confirmation
            if (data.customer_confirmation) {
                await CustomerConfirmation.insertOrUpdate(id, data.customer_confirmation, userId, req, transaction);
            }

            // Handle attachments
            if (data.customer_confirmation && data.customer_confirmation.attachments_list) {
                const attachments = data.customer_confirmation.attachments_list;
                const attachmentIds = attachments.map(attachment => attachment.id);
                await Files.updateParentId('service_execution', id, attachmentIds, req, transaction);
            }

            await transaction.commit();
            console.log('Service Execution update transaction committed successfully.');

            const result1 = await getAllSearchDetails(req);
            res.status(201).json({ 
                status: 'success', 
                message: 'Service execution updated successfully', 
                data: result1 
            });
        });
    } catch (error) {
        if (transaction) {
            await transaction.rollback();
            console.log('Service Execution update transaction rolled back due to error.');
        }
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const deleteExecution = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            console.log('Deleting service execution:', id);
            
            await ServiceExecution.delete(id, req);
            await EquipmentDetails.deleteByParentId(id, req);
            await EngineerVisits.deleteByParentId(id, req);
            await SpareUsed.deleteByParentId(id, req);
            await AdditionalCharges.deleteByParentId(id, req);
            await CustomerConfirmation.deleteByParentId(id, req);
            
            const result = await getAllSearchDetails(req);
            res.status(200).json({ 
                status: 'success', 
                message: 'Service execution deleted successfully', 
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
            console.log('Soft deleting spare:', id);
            
            await SpareUsed.delete(id, req);
            
            res.status(200).json({ 
                status: 'success', 
                message: 'Spare deleted successfully' 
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
            const data = await ServiceExecution.getAllSearch(dataFilter, req);
            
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
            const execution = await ServiceExecution.getSearchDocumentNo(document_no, req);
            
            if (execution) {
                // Get owner details
                if (execution.owner_id) {
                    const owner = await Employee.getById(execution.owner_id, req);
                    execution.owner = owner;
                }

                // Get customer details
                if (execution.customer_id) {
                    const customer = await BusinessPartner.getById(execution.customer_id, req);
                    execution.customer = customer;
                }

                // Get equipment details
                execution.equipment_details = await EquipmentDetails.getByParentId(execution.id, req);

                // Get engineer visits
                execution.engineer_visits = await EngineerVisits.getByParentId(execution.id, req);

                // Get spare used items
                const spare_used = await SpareUsed.getByParentId(execution.id, req);
                for (let index = 0; index < spare_used.length; index++) {
                    const element = spare_used[index];
                    if (element.spare_id) {
                        const itemDetails = await Items.getById(element.spare_id, req);
                        element.spare_name = itemDetails?.name;
                        element.spare_code = itemDetails?.item_code;
                    }
                }
                execution.spare_used = spare_used;

                // Get additional charges
                execution.additional_charges = await AdditionalCharges.getByParentId(execution.id, req);

                // Get customer confirmation
                const customer_confirmation = await CustomerConfirmation.getByParentId(execution.id, req);
                const attachments_list = await Files.getByParentId('service_execution', execution.id, req);
                execution.customer_confirmation = customer_confirmation || { 
                    confirmation: null,
                    feedback: null,
                    attachments_list: attachments_list || [] 
                };
            }

            res.status(200).json({ status: 'success', data: execution });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getFirstLastNextPrevDocumentNo = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { document_id } = req.body;
            const result = await ServiceExecution.getFirstLastNextPrevDocumentNo(document_id, req);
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

            await ServiceExecution.cancelEntry(id, userId, req);
            
            const result = await getAllSearchDetails(req);
            res.status(200).json({ 
                status: 'success', 
                message: 'Service execution cancelled successfully', 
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
            
            await ServiceExecution.closeEntry(id, userId, req);
            
            const result = await getAllSearchDetails(req);
            res.status(200).json({ 
                status: 'success', 
                message: 'Service execution closed successfully', 
                data: result 
            });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const completeExecution = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            let userId = req.user.id;
            
            await ServiceExecution.completeExecution(id, userId, req);
            
            const result = await getAllSearchDetails(req);
            res.status(200).json({ 
                status: 'success', 
                message: 'Service execution completed successfully', 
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

    const data = await ServiceExecution.getAllSearch(dataFilter, req);
    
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
    getByJobCardNum,
    getBySelectedId,
    getNextItem,
    getDropdownData,
    update,
    deleteExecution,
    deleteSpare,
    search,
    searchDocumentNo,
    getFirstLastNextPrevDocumentNo,
    cancelEntry,
    closeEntry,
    completeExecution
};