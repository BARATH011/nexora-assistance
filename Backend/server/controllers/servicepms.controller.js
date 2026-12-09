const ServicePMS = require('../models/ServicePMS');
const CustomerDetails = require('../models/CustomerDetails');
const ServiceCoverage = require('../models/ServiceCoverage');
const SpareBilling = require('../models/SpareBilling');
const CommercialPayment = require('../models/CommercialPayment');
const SLAPenalty = require('../models/SLAPenalty');
const InternalControls = require('../models/InternalControls');
const RemarksAttachments = require('../models/RemarksAttachments');
const User = require('../models/User');
const DocumentEditLog = require('../models/DocumentEditLog');
const { compareDocumentChanges, getISTDate } = require('../utils/documentAudit');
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
const ServicePMSItems = require('../models/ServicePmsEquipment');
const Items = require('../models/Items');
const UomGroup = require('../models/UomGroup');
const Completion = require('../models/InstallationCompletion');
const cron = require('node-cron');
const ServiceInvoice = require('../models/ServiceInvoice');
const PMSVisitDetails = require('../models/PMS_Visit_Details')

cron.schedule('00 00 * * *', async () => {
    try {
        const db_name = process.env.db_name;
        console.log('db_name', db_name);
        const fakeReq = { headers: { 'x-database': db_name } };
        const count = await ServicePMS.closeExpiredPMS(fakeReq);
        console.log(`[Cron] [${db_name}] Closed ${count || 0} expired service PMS record(s).`);
    } catch (err) {
        console.error('[Cron] Failed to close expired PMS records:', err.message);
    }
});

// Flip status to 'Pending' 2 days before an upcoming/incomplete visit, and
// back to 'Open' once that visit is completed — repeats per visit, and never
// touches a PMS once it's 'Closed'/'Cancelled'.
cron.schedule('05 00 * * *', async () => {
    try {
        const db_name = process.env.db_name;
        const fakeReq = { headers: { 'x-database': db_name } };
        const { flippedToPending, flippedToOpen } = await ServicePMS.syncVisitDueStatus(fakeReq);
        console.log(`[Cron] [${db_name}] PMS visit-due sync: ${flippedToPending || 0} -> Pending, ${flippedToOpen || 0} -> Open.`);
    } catch (err) {
        console.error('[Cron] Failed to sync PMS visit-due status:', err.message);
    }
});

const document_type = "Preventive Maintainance Service (PMS)";
const DOCUMENT_NUMBERING_ID = 8258;

const pmsAuditConfig = {
    parentFields: [
        { field: 'pms_no', label: 'PMS No' },
        { field: 'customer_id', label: 'Customer' },
        { field: 'customer_name', label: 'Customer Name' },
        { field: 'branch_location', label: 'Branch Location' },
        { field: 'start_date', label: 'Start Date' },
        { field: 'end_date', label: 'End Date' },
        { field: 'contact_person', label: 'Contact Person' },
        { field: 'mobile_num', label: 'Mobile No' },
        { field: 'email_id', label: 'Email' },
        { field: 'no_of_visits', label: 'No. of Visits', numeric: true },
        { field: 'visits_allowed', label: 'Visits Allowed', numeric: true },
        { field: 'status', label: 'Status' }
    ],
    itemFields: []
};

const create = async (req, res) => {
    let transaction;
    try {
        await verifyToken(req, res, async () => {
            const data = req.body;
            let userId = req.user.id;
            data.created_by = userId;
            console.log("Service PMS data:", data);

            // Generate document number
            const nextItem = await DocumentNumbering.getByDocIdType(DOCUMENT_NUMBERING_ID, data.branch || null, req);
            if (nextItem) {
                data.pms_no = nextItem;
            }

            const pool = await getConnection(req);
            transaction = new sql.Transaction(pool);
            await transaction.begin();

            console.log('Starting Service PMS transaction...');

            // Create main service PMS record
            const id = await ServicePMS.create(data, userId, req, transaction);

            // Insert PMS items (equipment / line items)
            if (data.equipment_info && data.equipment_info.length > 0) {
                const validItems = data.equipment_info.filter(item => item.item_no && item.item_no !== '');
                if (validItems.length > 0) {
                    const itemIds = await ServicePMSItems.insertMultiple(id, validItems, userId, req, transaction);
                    for (let index = 0; index < validItems.length; index++) {
                        const item = validItems[index];
                        const itemId = itemIds[index];
                        console.log(`Inserted PMS item with ID: ${itemId} for service PMS ID: ${id}`);
                    }
                }
            }
             if (data.visit_details && data.visit_details.length > 0) {
                    const itemIds = await PMSVisitDetails.insertMultiple(id, data.visit_details, userId, req, transaction);
                //     for (let index = 0; index < data.visit_details.length; index++) {
                //         const item = data.visit_details[index];
                //         const itemId = itemIds[index];
                //         console.log(`Inserted PMS item with ID: ${itemId} for service PMS ID: ${id}`);
                // }
            }
            if(id){
                await ServicePMS.UpdateCount(id,userId,req,transaction);
            }

            // Insert customer details
            // if (data.customer_details) {
            //     await CustomerDetails.insertOrUpdate(id, data.customer_details, userId, req, transaction);
            // }

            // // Insert service coverage
            // if (data.service_coverage) {
            //     await ServiceCoverage.insertOrUpdate(id, data.service_coverage, userId, req, transaction);
            // }

            // // Insert spare billing
            // if (data.spare_billing) {
            //     await SpareBilling.insertOrUpdate(id, data.spare_billing, userId, req, transaction);
            // }

            // // Insert commercial & payment
            // if (data.commercial_payment) {
            //     await CommercialPayment.insertOrUpdate(id, data.commercial_payment, userId, req, transaction);
            // }

            // // Insert SLA & penalty
            // if (data.sla_penalty) {
            //     await SLAPenalty.insertOrUpdate(id, data.sla_penalty, userId, req, transaction);
            // }

            // // Insert internal controls
            // if (data.internal_controls) {
            //     await InternalControls.insertOrUpdate(id, data.internal_controls, userId, req, transaction);
            // }

            // // Insert remarks & attachments
            // if (data.remarks_attachments) {
            //     await RemarksAttachments.insertOrUpdate(id, data.remarks_attachments, userId, req, transaction);
            // }

            // Handle attachments
            if (id && data.attachments_list && data.attachments_list.length > 0) {
                const attachments = data.attachments_list;
                const attachmentIds = attachments.map(attachment => attachment.id);
                await Files.updateParentId('service_pms', id, attachmentIds, req, transaction);
            }

            if(id && data.document_name =='installation_completion'){
                await Completion.updatepms(data.document_id,id,req,transaction);
            }
            else if(id && data.document_name =='service_invoice'){
                await ServiceInvoice.updatepms(data.document_id,req,transaction);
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
                                    "subject": "Request for Service PMS Approval",
                                    "message": "Request for Service PMS Approval in " + document_type,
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

                await ServicePMS.updateParentStatus(id, 'Pending', userId, req, transaction);
            }

            if (id) {
                await DocumentNumbering.updateNextNo(DOCUMENT_NUMBERING_ID, data.branch || null, req, transaction);
            }

            await transaction.commit();
            console.log('Service PMS transaction committed successfully.');

            const result1 = await getAllSearchDetails(req);
            res.status(201).json({
                status: 'success',
                message: 'Service PMS created successfully',
                data: result1,
                inserted_id: id
            });
        });
    } catch (error) {
        if (transaction) {
            await transaction.rollback();
            console.log('Service PMS transaction rolled back due to error.');
        }
        console.error('Error creating service PMS:', error);
        return res.status(500).json({ status: 'error', message: error.message });
    }
};

const getAll = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const servicePMSList = await ServicePMS.getAll(req);
            for (let index = 0; index < servicePMSList.length; index++) {
                const element = servicePMSList[index];

                if (element.customer_id) {
                    const customer = await BusinessPartner.getById(element.customer_id, req);
                    element.customer = customer;
                }
                if (element.owner_id) {
                    const owner = await Employee.getById(element.owner_id, req);
                    element.owner = owner;
                }
            }
            res.status(200).json({ status: 'success', data: servicePMSList });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getById = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const servicePMS = await ServicePMS.getById(id, req);

            const equipment_info = await ServicePMSItems.getByParentId(id, req);
            for (let index = 0; index < equipment_info.length; index++) {
                const element = equipment_info[index];
                if (element.item_id) {
                    const itemDetails = await Items.getById(element.item_id, req);
                    element.item_name = itemDetails?.name;
                    element.item_code = itemDetails?.item_code;
                }
                if (element.uom) {
                    const uom = await UomGroup.getById(element.uom, req);
                    element.uom_name = uom?.name;
                }
            }
            servicePMS.equipment_info = equipment_info;
             const visit_details = await PMSVisitDetails.getByParentId(id, req);
             servicePMS.visit_details = visit_details;

            if (servicePMS) {
                // Get owner details
                if (servicePMS.owner_id) {
                    const owner = await Employee.getById(servicePMS.owner_id, req);
                    servicePMS.owner = owner;
                }

                // Get customer details
                if (servicePMS.customer_id) {
                    const customer = await BusinessPartner.getById(servicePMS.customer_id, req);
                    servicePMS.customer = customer;

                    const contactPersons = await BPContactPerson.getByBpId(servicePMS.customer_id, req);
                    if (customer) {
                        customer.contactPersons = contactPersons;
                    }
                }

                // Get all related sections
                servicePMS.customer_details = await CustomerDetails.getByParentId(id, req);
                servicePMS.service_coverage = await ServiceCoverage.getByParentId(id, req);
                servicePMS.spare_billing = await SpareBilling.getByParentId(id, req);
                servicePMS.commercial_payment = await CommercialPayment.getByParentId(id, req);
                servicePMS.sla_penalty = await SLAPenalty.getByParentId(id, req);

                // Get internal controls with employee details
                const internalControls = await InternalControls.getByParentId(id, req);
                if (internalControls) {
                    if (internalControls.assigned_service_manager_id) {
                        internalControls.assigned_service_manager = await Employee.getById(internalControls.assigned_service_manager_id, req);
                    }
                    if (internalControls.assigned_service_technician_id) {
                        internalControls.assigned_service_technician = await Employee.getById(internalControls.assigned_service_technician_id, req);
                    }
                }
                servicePMS.internal_controls = internalControls;

                servicePMS.remarks_attachments = await RemarksAttachments.getByParentId(id, req);

                // Get attachments
                const attachments_list = await Files.getByParentId('service_pms', id, req);
                servicePMS.attachments_list = attachments_list;

                res.status(200).json({ status: 'success', data: servicePMS });
            } else {
                res.status(404).json({ status: 'error', message: 'Service PMS not found' });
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
            const servicePMSList = await ServicePMS.getByCustomerId(id, req);

            if (servicePMSList.length > 0) {
                for (let index = 0; index < servicePMSList.length; index++) {
                    const element = servicePMSList[index];
                    if (element.customer_id) {
                        element.customer = await BusinessPartner.getById(element.customer_id, req);
                    }
                }
            }

            res.status(200).json({ status: 'success', data: servicePMSList });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getByPmsNo = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { pms_no } = req.params;
            const servicePMS = await ServicePMS.getByPmsNo(pms_no, req);

            if (servicePMS) {
                if (servicePMS.customer_id) {
                    const customer = await BusinessPartner.getById(servicePMS.customer_id, req);
                    servicePMS.customer = customer;
                }
            }

            res.status(200).json({ status: 'success', data: servicePMS });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getBySelectedId = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const pmsIds = req.body;
            console.log("Service PMS IDs:", pmsIds);

            const parent_id = pmsIds[0];
            const parentData = await ServicePMS.getById(parent_id, req);
            const items = await ServicePMSItems.getBySelectedId(pmsIds, req);

            res.status(200).json({
                status: 'success',
                parentData: parentData,
                items: items
            });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getNextItem = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const lastItem = await ServicePMS.getLastItem(req);
            let nextItem = 1;
            if (lastItem && lastItem.pms_no) {
                const match = lastItem.pms_no.match(/\d+$/);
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
            const service_manager_list = await Employee.getServiceManagersDropDown(req);
            const service_technician_list = await Employee.getServiceTechniciansDropDown(req);
            const status_list = [
                { id: 'Open', name: 'Open' },
                { id: 'Pending', name: 'Pending' },
                { id: 'Approved', name: 'Approved' },
                { id: 'Active', name: 'Active' },
                { id: 'Expired', name: 'Expired' },
                { id: 'Cancelled', name: 'Cancelled' },
                { id: 'Closed', name: 'Closed' }
            ];

            const data = {
                customer_list,
                service_manager_list,
                service_technician_list,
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
            const oldParent = await ServicePMS.getById(id, req);
            const oldItems = await ServicePMSItems.getByParentId(id, req);

            if (data.items_to_delete && data.items_to_delete.length > 0) {
                console.log('Soft deleting service PMS items:', data.items_to_delete);
                for (const itemId of data.items_to_delete) {
                    await ServicePMSItems.delete(itemId, req, transaction);
                }
            }

            // Handle section deletions if needed
            // if (data.customer_details_to_delete) {
            //     await CustomerDetails.delete(data.customer_details_to_delete, req, transaction);
            // }
            if (data.service_coverage_to_delete) {
                await ServiceCoverage.delete(data.service_coverage_to_delete, req, transaction);
            }
            if (data.spare_billing_to_delete) {
                await SpareBilling.delete(data.spare_billing_to_delete, req, transaction);
            }
            if (data.commercial_payment_to_delete) {
                await CommercialPayment.delete(data.commercial_payment_to_delete, req, transaction);
            }
            if (data.sla_penalty_to_delete) {
                await SLAPenalty.delete(data.sla_penalty_to_delete, req, transaction);
            }
            if (data.internal_controls_to_delete) {
                await InternalControls.delete(data.internal_controls_to_delete, req, transaction);
            }
            if (data.remarks_attachments_to_delete) {
                await RemarksAttachments.delete(data.remarks_attachments_to_delete, req, transaction);
            }
            

            // Update parent record
            await ServicePMS.update(id, data, userId, req, transaction);

            // Insert/Update PMS items
            if (data.equipment_info && data.equipment_info.length > 0) {
                const activeItems = data.equipment_info.filter(item =>
                    (!item.is_deleted || item.is_deleted === false) &&
                    item.item_no && item.item_no !== ''
                );
                if (activeItems.length > 0) {
                    await ServicePMSItems.insertMultiple(id, activeItems, userId, req, transaction);
                }
            }

            // Insert/update all sections
            // if (data.customer_details) {
            //     await CustomerDetails.insertOrUpdate(id, data.customer_details, userId, req, transaction);
            // }
            // if (data.service_coverage) {
            //     await ServiceCoverage.insertOrUpdate(id, data.service_coverage, userId, req, transaction);
            // }
            // if (data.spare_billing) {
            //     await SpareBilling.insertOrUpdate(id, data.spare_billing, userId, req, transaction);
            // }
            // if (data.commercial_payment) {
            //     await CommercialPayment.insertOrUpdate(id, data.commercial_payment, userId, req, transaction);
            // }
            // if (data.sla_penalty) {
            //     await SLAPenalty.insertOrUpdate(id, data.sla_penalty, userId, req, transaction);
            // }
            // if (data.internal_controls) {
            //     await InternalControls.insertOrUpdate(id, data.internal_controls, userId, req, transaction);
            // }
            if (data.remarks_attachments) {
                await RemarksAttachments.insertOrUpdate(id, data.remarks_attachments, userId, req, transaction);
            }
             if (data.visit_details && data.visit_details.length > 0) {
                await PMSVisitDetails.insertMultiple(id, data.visit_details, userId, req, transaction);
            }
            if(id){
                await ServicePMS.UpdateCount(id,userId,req,transaction);
            }

            // Handle attachments
            if (data.attachments_list) {
                const attachments = data.attachments_list;
                const attachmentIds = attachments.map(attachment => attachment.id);
                await Files.updateParentId('service_pms', id, attachmentIds, req, transaction);
            }

            const changes = await compareDocumentChanges(oldParent, [], data, [], {
                ...pmsAuditConfig,
                deletedItemIds: []
            });

            if (changes.length > 0) {
                const updatedAt = getISTDate();
                const u = await User.getById(userId, req);
                await transaction.request()
                    .input('document_type', sql.NVarChar(100), document_type)
                    .input('document_no', sql.NVarChar(100), oldParent.pms_no)
                    .input('updated_date', sql.Date, updatedAt)
                    .input('updated_time', sql.Time, updatedAt)
                    .input('updated_by', sql.NVarChar(150), u?.name || '')
                    .input('user_id', sql.Int, userId)
                    .input('change_message', sql.NVarChar(sql.MAX), changes.join('; '))
                    .query(`
                        INSERT INTO document_edit_log
                          (document_type, document_no, updated_date, updated_time, updated_by, user_id, change_message)
                        VALUES
                          (@document_type, @document_no, @updated_date, @updated_time, @updated_by, @user_id, @change_message)
                    `);
            }

            await transaction.commit();
            console.log('Service PMS update transaction committed successfully.');

            const result1 = await getAllSearchDetails(req);
            res.status(201).json({
                status: 'success',
                message: 'Service PMS updated successfully',
                data: result1
            });
        });
    } catch (error) {
        if (transaction) {
            await transaction.rollback();
            console.log('Service PMS update transaction rolled back due to error.');
        }
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const deletePMS = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            console.log('Deleting service PMS:', id);

            await ServicePMS.delete(id, req);
            await ServicePMSItems.deleteByParentId(id, req);
            await CustomerDetails.deleteByParentId(id, req);
            await ServiceCoverage.deleteByParentId(id, req);
            await SpareBilling.deleteByParentId(id, req);
            await CommercialPayment.deleteByParentId(id, req);
            await SLAPenalty.deleteByParentId(id, req);
            await InternalControls.deleteByParentId(id, req);
            await RemarksAttachments.deleteByParentId(id, req);

            const result = await getAllSearchDetails(req);
            res.status(200).json({
                status: 'success',
                message: 'Service PMS deleted successfully',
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
            const data = await ServicePMS.getAllSearch(dataFilter, req);

            for (let index = 0; index < data.records.length; index++) {
                const element = data.records[index];

                if (element.customer_id) {
                    const customer = await BusinessPartner.getById(element.customer_id, req);
                    element.customer_name = customer?.name || '';
                }

                const equipment_info = await ServicePMSItems.getByParentId(element.id, req);
                for (let j = 0; j < equipment_info.length; j++) {
                    const item = equipment_info[j];
                    if (item.item_id) {
                        const itemDetails = await Items.getById(item.item_id, req);
                        item.item_name = itemDetails?.name;
                        item.item_code = itemDetails?.item_code;
                    }
                }
                element.equipment_info = equipment_info;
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
            const servicePMS = await ServicePMS.getSearchDocumentNo(document_no, req);

            if (servicePMS) {
                if (servicePMS.owner_id) {
                    const owner = await Employee.getById(servicePMS.owner_id, req);
                    servicePMS.owner = owner;
                }

                if (servicePMS.customer_id) {
                    const customer = await BusinessPartner.getById(servicePMS.customer_id, req);
                    servicePMS.customer = customer;
                }

                servicePMS.customer_details = await CustomerDetails.getByParentId(servicePMS.id, req);
                servicePMS.service_coverage = await ServiceCoverage.getByParentId(servicePMS.id, req);
                servicePMS.spare_billing = await SpareBilling.getByParentId(servicePMS.id, req);
                servicePMS.commercial_payment = await CommercialPayment.getByParentId(servicePMS.id, req);
                servicePMS.sla_penalty = await SLAPenalty.getByParentId(servicePMS.id, req);
                servicePMS.internal_controls = await InternalControls.getByParentId(servicePMS.id, req);
                servicePMS.remarks_attachments = await RemarksAttachments.getByParentId(servicePMS.id, req);

                const attachments_list = await Files.getByParentId('service_pms', servicePMS.id, req);
                servicePMS.attachments_list = attachments_list;
            }

            res.status(200).json({ status: 'success', data: servicePMS });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getFirstLastNextPrevDocumentNo = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { document_id } = req.body;
            const result = await ServicePMS.getFirstLastNextPrevDocumentNo(document_id, req);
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

            await ServicePMS.cancelEntry(id, userId, req);

            const result = await getAllSearchDetails(req);
            res.status(200).json({
                status: 'success',
                message: 'Service PMS cancelled successfully',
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

            await ServicePMS.closeEntry(id, userId, req);

            const result = await getAllSearchDetails(req);
            res.status(200).json({
                status: 'success',
                message: 'Service PMS closed successfully',
                data: result
            });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};


const getByPmsId = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { pmsId } = req.params;

            if (!pmsId) {
                return res.status(400).json({ status: 'error', message: 'PMS ID is required' });
            }

            const serviceCalls = await ServicePMS.getByPmsId(pmsId, req);

            for (let index = 0; index < serviceCalls.length; index++) {
                const element = serviceCalls[index];
                if (element.assigned_engineer_id) {
                    const engineer = await Employee.getById(element.assigned_engineer_id, req);
                    element.assigned_engineer_name = engineer
                        ? `${engineer.first_name || ''} ${engineer.last_name || ''}`.trim()
                        : '';
                }
            }

            res.status(200).json({ status: 'success', data: serviceCalls });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const renewPMS = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            let userId = req.user.id;
            const renewalData = req.body;

            const result = await ServicePMS.renewPMS(id, renewalData, userId, req);

            const result1 = await getAllSearchDetails(req);
            res.status(200).json({
                status: 'success',
                message: 'Service PMS renewed successfully',
                data: result1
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

    const data = await ServicePMS.getAllSearch(dataFilter, req);

    for (let index = 0; index < data.records.length; index++) {
        const element = data.records[index];

        if (element.customer_id) {
            const customer = await BusinessPartner.getById(element.customer_id, req);
            element.customer_name = customer?.name || '';
        }
    }

    return data;
};

const getLogByParentId = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const row = await ServicePMS.getById(id, req);
            if (!row) return res.status(404).json({ status: 'error', message: 'Service PMS not found' });

            const logs = await DocumentEditLog.getByTypeAndDocNo(document_type, row.pms_no, req);
            res.status(200).json({ status: 'success', data: logs });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

module.exports = {
    create,
    getAll,
    getById,
    getByCustomerId,
    getByPmsNo,
    getBySelectedId,
    getNextItem,
    getDropdownData,
    update,
    deletePMS,
    search,
    searchDocumentNo,
    getFirstLastNextPrevDocumentNo,
    cancelEntry,
    closeEntry,
    renewPMS,
    getByPmsId,
    getLogByParentId
};