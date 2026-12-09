const InstallReq = require('../models/InstallReq');
const InstallReqItems = require('../models/InstallReqItems');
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
const Invoice = require('../models/SalesInvoice')
const InvoiceItems = require('../models/SalesInvoiceItems')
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
const AssignedEngineer = require('../models/Install-Req-Assign-Engg');
const SalesOrder = require('../models/SalesOrder');

const document_type = "Installation Request";
const DOCUMENT_NUMBERING_ID = 6203;

const create = async (req, res) => {
    let transaction;
    try {
        await verifyToken(req, res, async () => {
            const data = req.body;
            let userId = req.user.id;
            data.created_by = userId;
            console.log("Installation Request data:", data);

            // Generate document number
            const nextItem = await DocumentNumbering.getByDocIdType(DOCUMENT_NUMBERING_ID, data.branch_id || null, req);
            if (nextItem) {
                data.request_no = nextItem;
            }

            const pool = await getConnection(req);
            transaction = new sql.Transaction(pool);
            await transaction.begin();

            console.log('Starting Installation Request transaction...');

            // Create main installation request
            const id = await InstallReq.create(data, req, transaction);

            // Insert items (filter out empty items)
            const validItems = data.items.filter(item => item.item_no && item.item_no !== '');
            if (validItems.length > 0) {
                await InstallReqItems.insertMultiple(id, validItems, userId, req, transaction);
            }
            const validEngg = data.assigned_engineers.filter(emp => emp.emp_id && emp.emp_id !== null)
            if (validEngg.length > 0) {
                await AssignedEngineer.insertMultiple(id, validEngg, userId, req, transaction);
            }

            // Handle attachments if any
            if (id && data.attachments_list) {
                const attachments = data.attachments_list;
                const attachmentIds = attachments.map(attachment => attachment.id);
                await Files.updateParentId('installation_request', id, attachmentIds, req, transaction);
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
                                    "subject": "Request for Installation Request Approval",
                                    "message": "Request for Installation Request Approval in " + document_type,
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

                await InstallReq.updateParentStatus(id, 'Pending', userId, req, transaction);
            }
            console.log("Install req id", id)
            if (!data.restrictedupdate) {
                console.log('Invoice Update Started');
                await Invoice.updateWarranty(data.invoice_id, data.motor_warranty, data.other_parts_warranty, data.consumable_warranty, req)
                await InvoiceItems.updateWarranty(data.invoice_id, data.motor_warranty, data.other_parts_warranty, req)
            }
            if(!data.restrictedupdateforvisits){
                console.log('Sale Order Update Started');
                await SalesOrder.UpdateVisit(data.order_id,data.allowed_visit,userId,req,transaction);
            }
            if (id) {
                await DocumentNumbering.updateNextNo(6203, null, req, transaction);
            }
            if (!data.site_ready_for_install || data.site_ready_for_install == 0) {
                await InstallReq.updateParentStatus(id, 'Pending', userId, req, transaction);
            }

            await transaction.commit();
            console.log('Installation Request transaction committed successfully.');

            const result1 = await getAllSearchDetails(req);
            res.status(201).json({
                status: 'success',
                message: 'Installation request created successfully',
                data: result1,
                inserted_id: id
            });
        });
    } catch (error) {
        if (transaction) {
            await transaction.rollback();
            console.log('Installation Request transaction rolled back due to error.');
        }
        console.error('Error creating installation request:', error);
        return res.status(500).json({ status: 'error', message: error.message });
    }
};

const getAll = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const installRequests = await InstallReq.getAll(req);
            for (let index = 0; index < installRequests.length; index++) {
                const element = installRequests[index];
                // Add any additional data enrichment here
                if (element.customer_id) {
                    const customer = await BusinessPartner.getById(element.customer_id, req);
                    element.customer = customer;
                }
                if (element.sales_employee_id) {
                    const salesEmp = await Employee.getById(element.sales_employee_id, req);
                    element.sales_employee = salesEmp;
                }
                if (element.requested_by_id) {
                    const requestedBy = await Employee.getById(element.requested_by_id, req);
                    element.requested_by = requestedBy;
                }
            }
            res.status(200).json({ status: 'success', data: installRequests });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getById = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            console.log('id', id);
            const installReq = await InstallReq.getById(parseInt(id), req);

            if (installReq) {
                // Get owner/requester details
                if (installReq.owner_id) {
                    const owner = await Employee.getById(installReq.owner_id, req);
                    installReq.owner = owner;
                }

                // Get customer details
                if (installReq.customer_id) {
                    const customer = await BusinessPartner.getById(installReq.customer_id, req);
                    installReq.customer = customer;

                    // Get customer contact persons
                    const contactPersons = await BPContactPerson.getByBpId(installReq.customer_id, req);
                    if (customer) {
                        customer.contactPersons = contactPersons;
                    }
                }

                // Get sales employee details
                if (installReq.sales_employee_id) {
                    const salesEmployee = await Employee.getById(installReq.sales_employee_id, req);
                    installReq.sales_employee = salesEmployee;
                }

                // Get requested by details
                if (installReq.requested_by_id) {
                    const requestedBy = await Employee.getById(installReq.requested_by_id, req);
                    installReq.requested_by = requestedBy;
                }

                // Get items
                const items = await InstallReqItems.getByParentId(id, req);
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
                installReq.items = items;
                const assigned_engineers = await AssignedEngineer.getByParentId(id, req);
                installReq.assigned_engineers = assigned_engineers;

                // Get attachments
                const attachments_list = await Files.getByParentId('install_req', id, req);
                installReq.attachments_list = attachments_list;

                res.status(200).json({ status: 'success', data: installReq });
            } else {
                res.status(404).json({ status: 'error', message: 'Installation request not found' });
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
            const installRequests = await InstallReq.getByCustomerId(id, req);

            if (installRequests.length > 0) {
                for (let index = 0; index < installRequests.length; index++) {
                    const element = installRequests[index];
                    if (element.customer_id) {
                        element.customer = await BusinessPartner.getById(element.customer_id, req);
                    }
                }
            }

            res.status(200).json({ status: 'success', data: installRequests });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getBySelectedId = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const requestIds = req.body;
            console.log("Installation Request IDs:", requestIds);

            const parent_id = requestIds[0];
            const parentData = await InstallReq.getById(parent_id, req);

            const items = await InstallReqItems.getBySelectedId(requestIds, req);

            if (items) {
                res.status(200).json({
                    status: 'success',
                    data: items,
                    parentData: parentData
                });
            } else {
                res.status(404).json({
                    status: 'error',
                    message: 'Installation request items not found'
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
            const lastItem = await InstallReq.getLastItem(req);
            let nextItem = 1;
            if (lastItem && lastItem.request_no) {
                // Extract numeric part and increment
                const match = lastItem.request_no.match(/\d+$/);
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
            const item_list = await Items.getAllDropDown(req);
            const uom_group_list = await UomGroup.getAllDropDown(req);
            const customer_list = await BusinessPartner.getAllCustomerDropDown(req);
            const priority_list = [
                { id: 'Low', name: 'Low' },
                { id: 'Medium', name: 'Medium' },
                { id: 'High', name: 'High' },
                { id: 'Urgent', name: 'Urgent' }
            ];

            const data = {
                sales_emp_list,
                item_list,
                uom_group_list,
                customer_list,
                priority_list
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
            const oldParent = await InstallReq.getById(id, req);
            const oldItems = await InstallReqItems.getByParentId(id, req);
            oldParent.items = oldItems;

            // Handle item soft deletions
            if (data.items_to_delete && data.items_to_delete.length > 0) {
                console.log('Soft deleting installation request items:', data.items_to_delete);
                for (const itemId of data.items_to_delete) {
                    await InstallReqItems.delete(itemId, req, transaction);
                }
            }

            // Update parent record
            await InstallReq.update(id, data, req, transaction);

            // Insert/update items (filter out deleted and empty items)
            const activeItems = data.items.filter(item =>
                (!item.is_deleted || item.is_deleted === false) &&
                item.item_no && item.item_no !== ''
            );
            if (activeItems.length > 0) {
                await InstallReqItems.insertMultiple(id, activeItems, userId, req, transaction);
            }

            const activeEngineers = data.assigned_engineers.filter(emp =>
                (!emp.is_deleted || emp.is_deleted === false) &&
                emp.emp_id && emp.emp_id !== ''
            );
            if (activeEngineers.length > 0) {
                await AssignedEngineer.insertMultiple(id, activeEngineers, userId, req, transaction);
            }

            if (data.site_ready_for_install == 1) {
                await InstallReq.updateParentStatus(id, 'Open', userId, req, transaction);
            }

            // Handle attachments
            if (data.attachments_list) {
                const attachments = data.attachments_list;
                const attachmentIds = attachments.map(attachment => attachment.id);
                await Files.updateParentId('installation_request', id, attachmentIds, req, transaction);
            }

            await transaction.commit();
            console.log('Installation Request update transaction committed successfully.');

            const result1 = await getAllSearchDetails(req);
            res.status(201).json({
                status: 'success',
                message: 'Installation request updated successfully',
                data: result1
            });
        });
    } catch (error) {
        if (transaction) {
            await transaction.rollback();
            console.log('Installation Request update transaction rolled back due to error.');
        }
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const deleteInstallReq = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            console.log('Deleting installation request:', id);

            await InstallReq.delete(id, req);
            await InstallReqItems.deleteByParentId(id, req);

            const result = await getAllSearchDetails(req);
            res.status(200).json({
                status: 'success',
                message: 'Installation request deleted successfully',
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
            console.log('Soft deleting installation request item:', id);

            await InstallReqItems.delete(id, req);

            res.status(200).json({
                status: 'success',
                message: 'Installation request item deleted successfully'
            });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};


const deleteEngineer = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            console.log('Soft deleting installation request Engineer:', id);

            await AssignedEngineer.delete(id, req);

            res.status(200).json({
                status: 'success',
                message: 'Installation request item deleted successfully'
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
            const data = await InstallReq.getAllSearch(dataFilter, req);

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

                // Get sales employee name
                if (element.sales_employee_id) {
                    const salesEmp = await Employee.getById(element.sales_employee_id, req);
                    element.sales_employee_name = salesEmp?.name || '';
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
            const installReq = await InstallReq.getSearchDocumentNo(document_no, req);

            if (installReq) {
                // Get owner details
                if (installReq.owner_id) {
                    const owner = await Employee.getById(installReq.owner_id, req);
                    installReq.owner = owner;
                }

                // Get customer details
                if (installReq.customer_id) {
                    const customer = await BusinessPartner.getById(installReq.customer_id, req);
                    installReq.customer = customer;

                    const contactPersons = await BPContactPerson.getByBpId(installReq.customer_id, req);
                    if (customer) {
                        customer.contactPersons = contactPersons;
                    }
                }

                // Get sales employee details
                if (installReq.sales_employee_id) {
                    const salesEmployee = await Employee.getById(installReq.sales_employee_id, req);
                    installReq.sales_employee = salesEmployee;
                }

                // Get requested by details
                if (installReq.requested_by_id) {
                    const requestedBy = await Employee.getById(installReq.requested_by_id, req);
                    installReq.requested_by = requestedBy;
                }

                // Get items
                const items = await InstallReqItems.getByParentId(installReq.id, req);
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
                installReq.items = items;
                const assigned_engineers = await AssignedEngineer.getByParentId(installReq.id, req);
                installReq.assigned_engineers = assigned_engineers;

                // Get attachments
                const attachments_list = await Files.getByParentId('installation_request', installReq.id, req);
                installReq.attachments_list = attachments_list;
            }

            res.status(200).json({ status: 'success', data: installReq });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getFirstLastNextPrevDocumentNo = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { document_id } = req.body;
            const result = await InstallReq.getFirstLastNextPrevDocumentNo(document_id, req);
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

            await InstallReq.cancelEntry(id, userId, req);

            const result = await getAllSearchDetails(req);
            res.status(200).json({
                status: 'success',
                message: 'Installation request cancelled successfully',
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

            await InstallReq.closeEntry(id, userId, req);

            const result = await getAllSearchDetails(req);
            res.status(200).json({
                status: 'success',
                message: 'Installation request closed successfully',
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

    const data = await InstallReq.getAllSearch(dataFilter, req);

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

        if (element.sales_employee_id) {
            const salesEmp = await Employee.getById(element.sales_employee_id, req);
            element.sales_employee_name = salesEmp?.name || '';
        }
    }

    return data;
};

module.exports = {
    create,
    getAll,
    getById,
    getByCustomerId,
    getBySelectedId,
    getNextItem,
    getDropdownData,
    update,
    deleteInstallReq,
    deleteItem,
    deleteEngineer,
    search,
    searchDocumentNo,
    getFirstLastNextPrevDocumentNo,
    cancelEntry,
    closeEntry
};