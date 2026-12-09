const InstallAssign = require('../models/InstallAssign');
const InstallAssignItems = require('../models/InstallAssignItems');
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
const UomGroup = require('../models/UomGroup');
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
const InstallReq = require('../models/InstallReq');

const document_type = "Installation Assignment";
const DOCUMENT_NUMBERING_ID = 45; // Adjust as needed

const create = async (req, res) => {
    let transaction;
    try {
        await verifyToken(req, res, async () => {
            const data = req.body;
            let userId = req.user.id;
            data.created_by = userId;
            console.log("Installation Assignment data:", data);

            // Generate document number
            const nextItem = await DocumentNumbering.getByDocIdType(DOCUMENT_NUMBERING_ID, data.branch_id || null, req);
            if (nextItem) {
                data.assignment_num = nextItem;
            }

            const pool = await getConnection(req);
            transaction = new sql.Transaction(pool);
            await transaction.begin();

            console.log('Starting Installation Assignment transaction...');
            
            // Create main installation assignment
            const id = await InstallAssign.create(data, req, transaction);
            
            // Update the installation request status to 'Assigned'
            if (data.request_id) {
                await InstallReq.updateParentStatus(data.request_id, 'Assigned', userId, req, transaction);
            }
            
            // Insert items (filter out empty items)
            const validItems = data.items.filter(item => item.item_no && item.item_no !== '');
            if (validItems.length > 0) {
                await InstallAssignItems.insertMultiple(id, validItems, userId, req, transaction);
            }

            // Handle attachments if any
            if (id && data.attachments_list) {
                const attachments = data.attachments_list;
                const attachmentIds = attachments.map(attachment => attachment.id);
                await Files.updateParentId('installation_assignment', id, attachmentIds, req, transaction);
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
                                    "subject": "Request for Installation Assignment Approval",
                                    "message": "Request for Installation Assignment Approval in " + document_type,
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

                await InstallAssign.updateParentStatus(id, 'Pending', userId, req, transaction);
            }
console.log("INAId", id)
            if (id) { 
                await DocumentNumbering.updateNextNo(6206, null, req, transaction);
            }

            await transaction.commit();
            console.log('Installation Assignment transaction committed successfully.');
             
            const result1 = await getAllSearchDetails(req);
            res.status(201).json({ 
                status: 'success', 
                message: 'Installation assignment created successfully', 
                data: result1,
                inserted_id: id 
            });
        });
    } catch (error) {
        if (transaction) {
            await transaction.rollback();
            console.log('Installation Assignment transaction rolled back due to error.');
        }
        console.error('Error creating installation assignment:', error);
        return res.status(500).json({ status: 'error', message: error.message });
    }
};

const getAll = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const installAssignments = await InstallAssign.getAll(req);
            for (let index = 0; index < installAssignments.length; index++) {
                const element = installAssignments[index];
                
                // Enrich with related data
                if (element.customer_id) {
                    const customer = await BusinessPartner.getById(element.customer_id, req);
                    element.customer = customer;
                }
                if (element.assigned_engineer_id) {
                    const engineer = await Employee.getById(element.assigned_engineer_id, req);
                    element.assigned_engineer = engineer;
                }
                if (element.sales_employee_id) {
                    const salesEmp = await Employee.getById(element.sales_employee_id, req);
                    element.sales_employee = salesEmp;
                }
                if (element.requested_by_id) {
                    const requestedBy = await Employee.getById(element.requested_by_id, req);
                    element.requested_by = requestedBy;
                }
                if (element.owner_id) {
                    const owner = await Employee.getById(element.owner_id, req);
                    element.owner = owner;
                }
            }
            res.status(200).json({ status: 'success', data: installAssignments });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getById = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const installAssign = await InstallAssign.getById(id, req);
            
            if (installAssign) {
                // Get owner details
                if (installAssign.owner_id) {
                    const owner = await Employee.getById(installAssign.owner_id, req);
                    installAssign.owner = owner;
                }

                // Get customer details
                if (installAssign.customer_id) {
                    const customer = await BusinessPartner.getById(installAssign.customer_id, req);
                    installAssign.customer = customer;
                    
                    // Get customer contact persons
                    const contactPersons = await BPContactPerson.getByBpId(installAssign.customer_id, req);
                    if (customer) {
                        customer.contactPersons = contactPersons;
                    }
                }

                // Get assigned engineer details
                if (installAssign.assigned_engineer_id) {
                    const engineer = await Employee.getById(installAssign.assigned_engineer_id, req);
                    installAssign.assigned_engineer = engineer;
                }

                // Get sales employee details
                if (installAssign.sales_employee_id) {
                    const salesEmployee = await Employee.getById(installAssign.sales_employee_id, req);
                    installAssign.sales_employee = salesEmployee;
                }

                // Get requested by details
                if (installAssign.requested_by_id) {
                    const requestedBy = await Employee.getById(installAssign.requested_by_id, req);
                    installAssign.requested_by = requestedBy;
                }

                // Get installation request details
                if (installAssign.request_id) {
                    const installReq = await InstallReq.getById(installAssign.request_id, req);
                    installAssign.install_request = installReq;
                }

                // Get items
                const items = await InstallAssignItems.getByParentId(id, req);
                for (let index = 0; index < items.length; index++) {
                    const element = items[index];
                    if (element.item_id) {
                        const itemDetails = await Items.getById(element.item_id, req);
                        element.item_name = itemDetails?.name;
                        element.item_code = itemDetails?.item_code;
                    }
                    if (element.uom_code) {
                        const uom = await UomGroup.getById(element.uom_code, req);
                        element.uom_name = uom?.name;
                    }
                }
                installAssign.items = items;

                // Get attachments
                const attachments_list = await Files.getByParentId('installation_assignment', id, req);
                installAssign.attachments_list = attachments_list;

                res.status(200).json({ status: 'success', data: installAssign });
            } else {
                res.status(404).json({ status: 'error', message: 'Installation assignment not found' });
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
            const installAssignments = await InstallAssign.getByCustomerId(id, req);
            
            if (installAssignments.length > 0) {
                for (let index = 0; index < installAssignments.length; index++) {
                    const element = installAssignments[index];
                    if (element.customer_id) {
                        element.customer = await BusinessPartner.getById(element.customer_id, req);
                    }
                    if (element.assigned_engineer_id) {
                        element.assigned_engineer = await Employee.getById(element.assigned_engineer_id, req);
                    }
                }
            }
            
            res.status(200).json({ status: 'success', data: installAssignments });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getByInstallReqId = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const installAssignments = await InstallAssign.getByInstallReqId(id, req);
            
            if (installAssignments.length > 0) {
                for (let index = 0; index < installAssignments.length; index++) {
                    const element = installAssignments[index];
                    if (element.assigned_engineer_id) {
                        element.assigned_engineer = await Employee.getById(element.assigned_engineer_id, req);
                    }
                }
            }
            
            res.status(200).json({ status: 'success', data: installAssignments });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getByEngineerId = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const installAssignments = await InstallAssign.getByEngineerId(id, req);
            
            if (installAssignments.length > 0) {
                for (let index = 0; index < installAssignments.length; index++) {
                    const element = installAssignments[index];
                    if (element.customer_id) {
                        element.customer = await BusinessPartner.getById(element.customer_id, req);
                    }
                }
            }
            
            res.status(200).json({ status: 'success', data: installAssignments });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getBySelectedId = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const assignmentIds = req.body;
            console.log("Installation Assignment IDs:", assignmentIds);
            
            const parent_id = assignmentIds[0];
            const parentData = await InstallAssign.getById(parent_id, req);
            
            const items = await InstallAssignItems.getBySelectedId(assignmentIds, req);
            
            if (items) {
                res.status(200).json({ 
                    status: 'success', 
                    data: items, 
                    parentData: parentData 
                });
            } else {
                res.status(404).json({ 
                    status: 'error', 
                    message: 'Installation assignment items not found' 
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
            const lastItem = await InstallAssign.getLastItem(req);
            let nextItem = 1;
            if (lastItem && lastItem.assignment_num) {
                // Extract numeric part and increment
                const match = lastItem.assignment_num.match(/\d+$/);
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
            const sales_emp_list = await Employee.getAllDropDown(req);
            const engineer_list = await Employee.getEngineersDropDown(req); // You need to create this
            const item_list = await Items.getAllDropDown(req);
            const uom_group_list = await UomGroup.getAllDropDown(req);
            const customer_list = await BusinessPartner.getAllCustomerDropDown(req);
            const install_req_list = await InstallReq.getAllOpenDropDown(req); // You need to create this
            const priority_list = [
                { id: 'Low', name: 'Low' },
                { id: 'Medium', name: 'Medium' },
                { id: 'High', name: 'High' },
                { id: 'Urgent', name: 'Urgent' }
            ];
            const status_list = [
                { id: 'Open', name: 'Open' },
                { id: 'Pending', name: 'Pending' },
                { id: 'Approved', name: 'Approved' },
                { id: 'In Progress', name: 'In Progress' },
                { id: 'Completed', name: 'Completed' },
                { id: 'Cancelled', name: 'Cancelled' },
                { id: 'Closed', name: 'Closed' }
            ];
            
            const data = {
                sales_emp_list,
                engineer_list,
                item_list,
                uom_group_list,
                customer_list,
                install_req_list,
                priority_list,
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
            const oldParent = await InstallAssign.getById(id, req);
            const oldItems = await InstallAssignItems.getByParentId(id, req);
            oldParent.items = oldItems;

            // Handle item soft deletions
            if (data.items_to_delete && data.items_to_delete.length > 0) {
                console.log('Soft deleting installation assignment items:', data.items_to_delete);
                for (const itemId of data.items_to_delete) {
                    await InstallAssignItems.delete(itemId, req, transaction);
                }
            }

            // Update parent record
            await InstallAssign.update(id, data, req, transaction);

            // Insert/update items (filter out deleted and empty items)
            const activeItems = data.items.filter(item => 
                (!item.is_deleted || item.is_deleted === false) && 
                item.item_no && item.item_no !== ''
            );
            if (activeItems.length > 0) {
                await InstallAssignItems.insertMultiple(id, activeItems, userId, req, transaction);
            }

            // Handle attachments
            if (data.attachments_list) {
                const attachments = data.attachments_list;
                const attachmentIds = attachments.map(attachment => attachment.id);
                await Files.updateParentId('installation_assignment', id, attachmentIds, req, transaction);
            }

            await transaction.commit();
            console.log('Installation Assignment update transaction committed successfully.');

            const result1 = await getAllSearchDetails(req);
            res.status(201).json({ 
                status: 'success', 
                message: 'Installation assignment updated successfully', 
                data: result1 
            });
        });
    } catch (error) {
        if (transaction) {
            await transaction.rollback();
            console.log('Installation Assignment update transaction rolled back due to error.');
        }
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const deleteAssignment = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            console.log('Deleting installation assignment:', id);
            
            await InstallAssign.delete(id, req);
            await InstallAssignItems.deleteByParentId(id, req);
            
            const result = await getAllSearchDetails(req);
            res.status(200).json({ 
                status: 'success', 
                message: 'Installation assignment deleted successfully', 
                data: result 
            });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const deleteItem = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            console.log('Soft deleting installation assignment item:', id);
            
            await InstallAssignItems.delete(id, req);
            
            res.status(200).json({ 
                status: 'success', 
                message: 'Installation assignment item deleted successfully' 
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
            const data = await InstallAssign.getAllSearch(dataFilter, req);
            
            for (let index = 0; index < data.records.length; index++) {
                const element = data.records[index];
                
                // Get company name from branch
                if (element.branch_id) {
                    const company = await UsersBranch.getByBranchId(element.branch_id, req);
                    element.company_name = company?.company_name || '';
                }
                
                // Get customer name
                if (element.customer_id) {
                    const customer = await BusinessPartner.getById(element.customer_id, req);
                    element.customer_name = customer?.name || '';
                }
                
                // Get engineer name
                if (element.assigned_engineer_id) {
                    const engineer = await Employee.getById(element.assigned_engineer_id, req);
                    element.assigned_engineer_name = engineer?.name || '';
                }
                
                // Get sales employee name
                if (element.sales_employee_id) {
                    const salesEmp = await Employee.getById(element.sales_employee_id, req);
                    element.sales_employee_name = salesEmp?.name || '';
                }
                
                // Get installation request number
                if (element.request_id) {
                    const installReq = await InstallReq.getById(element.request_id, req);
                    element.request_no = installReq?.request_no || '';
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
            const installAssign = await InstallAssign.getSearchDocumentNo(document_no, req);
            
            if (installAssign) {
                // Get owner details
                if (installAssign.owner_id) {
                    const owner = await Employee.getById(installAssign.owner_id, req);
                    installAssign.owner = owner;
                }

                // Get customer details
                if (installAssign.customer_id) {
                    const customer = await BusinessPartner.getById(installAssign.customer_id, req);
                    installAssign.customer = customer;
                    
                    const contactPersons = await BPContactPerson.getByBpId(installAssign.customer_id, req);
                    if (customer) {
                        customer.contactPersons = contactPersons;
                    }
                }

                // Get assigned engineer details
                if (installAssign.assigned_engineer_id) {
                    const engineer = await Employee.getById(installAssign.assigned_engineer_id, req);
                    installAssign.assigned_engineer = engineer;
                }

                // Get sales employee details
                if (installAssign.sales_employee_id) {
                    const salesEmployee = await Employee.getById(installAssign.sales_employee_id, req);
                    installAssign.sales_employee = salesEmployee;
                }

                // Get requested by details
                if (installAssign.requested_by_id) {
                    const requestedBy = await Employee.getById(installAssign.requested_by_id, req);
                    installAssign.requested_by = requestedBy;
                }

                // Get installation request details
                if (installAssign.request_id) {
                    const installReq = await InstallReq.getById(installAssign.request_id, req);
                    installAssign.install_request = installReq;
                }

                // Get items
                const items = await InstallAssignItems.getByParentId(installAssign.id, req);
                for (let index = 0; index < items.length; index++) {
                    const element = items[index];
                    if (element.item_id) {
                        const itemDetails = await Items.getById(element.item_id, req);
                        element.item_name = itemDetails?.name;
                        element.item_code = itemDetails?.item_code;
                    }
                    if (element.uom_code) {
                        const uom = await UomGroup.getById(element.uom_code, req);
                        element.uom_name = uom?.name;
                    }
                }
                installAssign.items = items;

                // Get attachments
                const attachments_list = await Files.getByParentId('installation_assignment', installAssign.id, req);
                installAssign.attachments_list = attachments_list;
            }

            res.status(200).json({ status: 'success', data: installAssign });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getFirstLastNextPrevDocumentNo = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { document_id } = req.body;
            const result = await InstallAssign.getFirstLastNextPrevDocumentNo(document_id, req);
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

            await InstallAssign.cancelEntry(id, userId, req);
            
            const result = await getAllSearchDetails(req);
            res.status(200).json({ 
                status: 'success', 
                message: 'Installation assignment cancelled successfully', 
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
            
            await InstallAssign.closeEntry(id, userId, req);
            
            const result = await getAllSearchDetails(req);
            res.status(200).json({ 
                status: 'success', 
                message: 'Installation assignment closed successfully', 
                data: result 
            });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const completeEntry = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            let userId = req.user.id;
            
            await InstallAssign.completeEntry(id, userId, req);
            
            const result = await getAllSearchDetails(req);
            res.status(200).json({ 
                status: 'success', 
                message: 'Installation assignment completed successfully', 
                data: result 
            });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getByStatus = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { status } = req.params;
            const installAssignments = await InstallAssign.getByStatus(status, req);
            
            for (let index = 0; index < installAssignments.length; index++) {
                const element = installAssignments[index];
                if (element.customer_id) {
                    element.customer = await BusinessPartner.getById(element.customer_id, req);
                }
                if (element.assigned_engineer_id) {
                    element.assigned_engineer = await Employee.getById(element.assigned_engineer_id, req);
                }
            }
            
            res.status(200).json({ status: 'success', data: installAssignments });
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

    const data = await InstallAssign.getAllSearch(dataFilter, req);
    
    for (let index = 0; index < data.records.length; index++) {
        const element = data.records[index];
        
        if (element.branch_id) {
            const company = await UsersBranch.getByBranchId(element.branch_id, req);
            element.company_name = company?.company_name || '';
        }
        
        if (element.customer_id) {
            const customer = await BusinessPartner.getById(element.customer_id, req);
            element.customer_name = customer?.name || '';
        }
        
        if (element.assigned_engineer_id) {
            const engineer = await Employee.getById(element.assigned_engineer_id, req);
            element.assigned_engineer_name = engineer?.name || '';
        }
        
        if (element.sales_employee_id) {
            const salesEmp = await Employee.getById(element.sales_employee_id, req);
            element.sales_employee_name = salesEmp?.name || '';
        }
        
        if (element.request_id) {
            const installReq = await InstallReq.getById(element.request_id, req);
            element.request_no = installReq?.request_no || '';
        }
    }
    
    return data;
};

module.exports = {
    create,
    getAll,
    getById,
    getByCustomerId,
    getByInstallReqId,
    getByEngineerId,
    getBySelectedId,
    getNextItem,
    getDropdownData,
    update,
    deleteAssignment,
    deleteItem,
    search,
    searchDocumentNo,
    getFirstLastNextPrevDocumentNo,
    cancelEntry,
    closeEntry,
    completeEntry,
    getByStatus
};