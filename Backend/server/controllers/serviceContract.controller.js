const ServiceContract = require('../models/ServiceContract');
const CustomerDetails = require('../models/CustomerDetails');
const ServiceCoverage = require('../models/ServiceCoverage');
const SpareBilling = require('../models/SpareBilling');
const CommercialPayment = require('../models/CommercialPayment');
const SLAPenalty = require('../models/SLAPenalty');
const InternalControls = require('../models/InternalControls');
const RemarksAttachments = require('../models/RemarksAttachments');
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
const ServiceContractEquipment = require('../models/ServiceContractEquipment');
const Items = require('../models/Items');
const UomGroup = require('../models/UomGroup');
const cron = require('node-cron');

cron.schedule('1 12 * * *', async () => {
    try {
        const db_name = process.env.db_name
        console.log('db_name', db_name);
        const fakeReq = { headers: { 'x-database': db_name } };
        const count = await ServiceContract.closeExpiredContracts(fakeReq);
        console.log(`[Cron] [${db_name}] Closed ${count || 0} expired service contract(s).`)
        // const count = await ServiceContract.closeExpiredContracts({});
        // console.log(`[Cron] Closed ${count || 0} expired service contract(s).`);
    } catch (err) {
        console.error('[Cron] Failed to close expired contracts:', err.message);
    }
});


const document_type = "Service Contract";
const DOCUMENT_NUMBERING_ID = 7210;

const create = async (req, res) => {
    let transaction;
    try {
        await verifyToken(req, res, async () => {
            const data = req.body;
            let userId = req.user.id;
            data.created_by = userId;
            console.log("Service Contract data:", data);

            // Generate document number
            const nextItem = await DocumentNumbering.getByDocIdType(DOCUMENT_NUMBERING_ID, data.branch || null, req);
            if (nextItem) {
                data.contract_no = nextItem;
            }

            const pool = await getConnection(req);
            transaction = new sql.Transaction(pool);
            await transaction.begin();

            console.log('Starting Service Contract transaction...');

            // Create main service contract record
            const id = await ServiceContract.create(data, userId, req, transaction);
            if (data.equipment_info && data.equipment_info.length > 0) {
                const validEquipment = data.equipment_info.filter(item => item.item_no && item.item_no !== '');
                const warehouseIds = [];
                let spare_result;
                if (validEquipment.length > 0) {
                    let equipmentIds = await ServiceContractEquipment.insertMultiple(id, validEquipment, userId, req, transaction);
                    for (let index = 0; index < validEquipment.length; index++) {
                        const equipment = validEquipment[index];
                        const equipmentId = equipmentIds[index]; // You need to return IDs from insertMultiple
                        console.log(`Inserted equipment with ID: ${equipmentId} for service call ID: ${id}`);
                        // Check if this equipment has spare items
                        for (let index = 0; index < validEquipment.length; index++) {
                            const equipment = validEquipment[index];
                            const equipmentId = equipmentIds[index];
                            console.log(`Processing equipment ${index + 1} with ID: ${equipmentId}`);
                        }
                    }
                }

            }
            // Insert customer details
            if (data.customer_details) {
                await CustomerDetails.insertOrUpdate(id, data.customer_details, userId, req, transaction);
            }

            // Insert service coverage
            if (data.service_coverage) {
                await ServiceCoverage.insertOrUpdate(id, data.service_coverage, userId, req, transaction);
            }

            // Insert spare billing
            if (data.spare_billing) {
                await SpareBilling.insertOrUpdate(id, data.spare_billing, userId, req, transaction);
            }

            // Insert commercial & payment
            if (data.commercial_payment) {
                await CommercialPayment.insertOrUpdate(id, data.commercial_payment, userId, req, transaction);
            }

            // Insert SLA & penalty
            if (data.sla_penalty) {
                await SLAPenalty.insertOrUpdate(id, data.sla_penalty, userId, req, transaction);
            }

            // Insert internal controls
            if (data.internal_controls) {
                await InternalControls.insertOrUpdate(id, data.internal_controls, userId, req, transaction);
            }

            // Insert remarks & attachments
            if (data.remarks_attachments) {
                await RemarksAttachments.insertOrUpdate(id, data.remarks_attachments, userId, req, transaction);
            }

            // Handle attachments
            if (id && data.attachments_list && data.attachments_list.length > 0) {
                const attachments = data.attachments_list;
                const attachmentIds = attachments.map(attachment => attachment.id);
                await Files.updateParentId('service_contract', id, attachmentIds, req, transaction);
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
                                    "subject": "Request for Service Contract Approval",
                                    "message": "Request for Service Contract Approval in " + document_type,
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

                await ServiceContract.updateParentStatus(id, 'Pending', userId, req, transaction);
            }

            if (id) {
                await DocumentNumbering.updateNextNo(DOCUMENT_NUMBERING_ID, data.branch || null, req, transaction);
            }

            await transaction.commit();
            console.log('Service Contract transaction committed successfully.');

            const result1 = await getAllSearchDetails(req);
            res.status(201).json({
                status: 'success',
                message: 'Service contract created successfully',
                data: result1,
                inserted_id: id
            });
        });
    } catch (error) {
        if (transaction) {
            await transaction.rollback();
            console.log('Service Contract transaction rolled back due to error.');
        }
        console.error('Error creating service contract:', error);
        return res.status(500).json({ status: 'error', message: error.message });
    }
};

const getAll = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const serviceContracts = await ServiceContract.getAll(req);
            for (let index = 0; index < serviceContracts.length; index++) {
                const element = serviceContracts[index];

                if (element.customer_id) {
                    const customer = await BusinessPartner.getById(element.customer_id, req);
                    element.customer = customer;
                }
                if (element.owner_id) {
                    const owner = await Employee.getById(element.owner_id, req);
                    element.owner = owner;
                }
            }
            res.status(200).json({ status: 'success', data: serviceContracts });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getById = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const serviceContract = await ServiceContract.getById(id, req);
            const equipment_info = await ServiceContractEquipment.getByParentId(id, req);
            for (let index = 0; index < equipment_info.length; index++) {
                const element = equipment_info[index];
                if (element.item_id) {
                    const itemDetails = await Items.getById(element.item_id, req);
                    element.item_name = itemDetails?.name;
                    element.item_code = itemDetails?.item_code;
                }
                if (element.uom) {
                    // const uom = await UomGroup.getById(element.uom, req);
                    const uom = await UomGroup.getById(1, req);
                    element.uom_name = uom?.name;
                }
                //     if(element.motor_Spare_request || element.other_parts_Spare_request){
                //     let spare_rows = await SpareItems.getByLineParentId(element.id,req)
                //     equipment_info[index].spare_rows = spare_rows;
                // }
            }
            serviceContract.equipment_info = equipment_info;

            if (serviceContract) {
                // Get owner details
                if (serviceContract.owner_id) {
                    const owner = await Employee.getById(serviceContract.owner_id, req);
                    serviceContract.owner = owner;
                }

                // Get customer details
                if (serviceContract.customer_id) {
                    const customer = await BusinessPartner.getById(serviceContract.customer_id, req);
                    serviceContract.customer = customer;

                    const contactPersons = await BPContactPerson.getByBpId(serviceContract.customer_id, req);
                    if (customer) {
                        customer.contactPersons = contactPersons;
                    }
                }

                // Get all related sections
                serviceContract.customer_details = await CustomerDetails.getByParentId(id, req);
                serviceContract.service_coverage = await ServiceCoverage.getByParentId(id, req);
                serviceContract.spare_billing = await SpareBilling.getByParentId(id, req);
                serviceContract.commercial_payment = await CommercialPayment.getByParentId(id, req);
                serviceContract.sla_penalty = await SLAPenalty.getByParentId(id, req);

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
                serviceContract.internal_controls = internalControls;

                serviceContract.remarks_attachments = await RemarksAttachments.getByParentId(id, req);

                // Get attachments
                const attachments_list = await Files.getByParentId('service_contract', id, req);
                serviceContract.attachments_list = attachments_list;

                res.status(200).json({ status: 'success', data: serviceContract });
            } else {
                res.status(404).json({ status: 'error', message: 'Service contract not found' });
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
            const serviceContracts = await ServiceContract.getByCustomerId(id, req);

            if (serviceContracts.length > 0) {
                for (let index = 0; index < serviceContracts.length; index++) {
                    const element = serviceContracts[index];
                    if (element.customer_id) {
                        element.customer = await BusinessPartner.getById(element.customer_id, req);
                    }
                }
            }

            res.status(200).json({ status: 'success', data: serviceContracts });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getByContractNo = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { contract_no } = req.params;
            const serviceContract = await ServiceContract.getByContractNo(contract_no, req);

            if (serviceContract) {
                // Get customer details
                if (serviceContract.customer_id) {
                    const customer = await BusinessPartner.getById(serviceContract.customer_id, req);
                    serviceContract.customer = customer;
                }
            }

            res.status(200).json({ status: 'success', data: serviceContract });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getBySelectedId = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const contractIds = req.body;
            console.log("Service Contract IDs:", contractIds);

            const parent_id = contractIds[0];
            const parentData = await ServiceContract.getById(parent_id, req);
            const equipment = await ServiceContractEquipment.getBySelectedId(callIds, req);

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
            const lastItem = await ServiceContract.getLastItem(req);
            let nextItem = 1;
            if (lastItem && lastItem.contract_no) {
                const match = lastItem.contract_no.match(/\d+$/);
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
            const contract_type_list = [
                { id: 'AMC', name: 'Annual Maintenance Contract' },
                { id: 'CMC', name: 'Comprehensive Maintenance Contract' },
                { id: 'Warranty', name: 'Warranty Extension' },
                { id: 'Service', name: 'Service Contract' }
            ];
            const billing_frequency_list = [
                { id: 'Monthly', name: 'Monthly' },
                { id: 'Quarterly', name: 'Quarterly' },
                { id: 'Half-Yearly', name: 'Half-Yearly' },
                { id: 'Annually', name: 'Annually' },
                { id: 'One-Time', name: 'One Time' }
            ];
            const yes_no_list = [
                { id: 'Yes', name: 'Yes' },
                { id: 'No', name: 'No' }
            ];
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
                contract_type_list,
                billing_frequency_list,
                yes_no_list,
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
            const oldParent = await ServiceContract.getById(id, req);
            const oldEquipment = await ServiceContractEquipment.getByParentId(id, req);

            if (data.equipment_to_delete && data.equipment_to_delete.length > 0) {
                console.log('Soft deleting service call equipment:', data.equipment_to_delete);
                for (const itemId of data.equipment_to_delete) {
                    await ServiceContractEquipment.delete(itemId, req, transaction);
                }
            }

            // Handle section deletions if needed
            if (data.customer_details_to_delete) {
                await CustomerDetails.delete(data.customer_details_to_delete, req, transaction);
            }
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
            await ServiceContract.update(id, data, userId, req, transaction);


            if (data.equipment_info && data.equipment_info.length > 0) {
                const activeEquipment = data.equipment_info.filter(item =>
                    (!item.is_deleted || item.is_deleted === false) &&
                    item.item_no && item.item_no !== ''
                );
                if (activeEquipment.length > 0) {
                    let equipmentIds = await ServiceContractEquipment.insertMultiple(id, activeEquipment, userId, req, transaction);
                }
            }


            // Insert/update all sections
            if (data.customer_details) {
                await CustomerDetails.insertOrUpdate(id, data.customer_details, userId, req, transaction);
            }
            if (data.service_coverage) {
                await ServiceCoverage.insertOrUpdate(id, data.service_coverage, userId, req, transaction);
            }
            if (data.spare_billing) {
                await SpareBilling.insertOrUpdate(id, data.spare_billing, userId, req, transaction);
            }
            if (data.commercial_payment) {
                await CommercialPayment.insertOrUpdate(id, data.commercial_payment, userId, req, transaction);
            }
            if (data.sla_penalty) {
                await SLAPenalty.insertOrUpdate(id, data.sla_penalty, userId, req, transaction);
            }
            if (data.internal_controls) {
                await InternalControls.insertOrUpdate(id, data.internal_controls, userId, req, transaction);
            }
            if (data.remarks_attachments) {
                await RemarksAttachments.insertOrUpdate(id, data.remarks_attachments, userId, req, transaction);
            }

            // Handle attachments
            if (data.attachments_list) {
                const attachments = data.attachments_list;
                const attachmentIds = attachments.map(attachment => attachment.id);
                await Files.updateParentId('service_contract', id, attachmentIds, req, transaction);
            }

            await transaction.commit();
            console.log('Service Contract update transaction committed successfully.');

            const result1 = await getAllSearchDetails(req);
            res.status(201).json({
                status: 'success',
                message: 'Service contract updated successfully',
                data: result1
            });
        });
    } catch (error) {
        if (transaction) {
            await transaction.rollback();
            console.log('Service Contract update transaction rolled back due to error.');
        }
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const deleteContract = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            console.log('Deleting service contract:', id);

            await ServiceContract.delete(id, req);
            await ServiceContractEquipment.deleteByParentId(id, req);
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
                message: 'Service contract deleted successfully',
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
            const data = await ServiceContract.getAllSearch(dataFilter, req);

            for (let index = 0; index < data.records.length; index++) {
                const element = data.records[index];

                if (element.branch_id) {
                    const company = await UsersBranch.getByBranchId(element.branch_id, req);
                    element.company_name = company?.company_name || '';
                }
                const equipment_info = await ServiceContractEquipment.getByParentId(data.id, req);
                for (let index = 0; index < equipment_info.length; index++) {
                    const element = equipment_info[index];
                    if (element.item_id) {
                        const itemDetails = await Items.getById(element.item_id, req);
                        element.item_name = itemDetails?.name;
                        element.item_code = itemDetails?.item_code;
                    }
                }
                element.equipment_info = equipment_info;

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
            const serviceContract = await ServiceContract.getSearchDocumentNo(document_no, req);

            if (serviceContract) {
                // Get owner details
                if (serviceContract.owner_id) {
                    const owner = await Employee.getById(serviceContract.owner_id, req);
                    serviceContract.owner = owner;
                }

                // Get customer details
                if (serviceContract.customer_id) {
                    const customer = await BusinessPartner.getById(serviceContract.customer_id, req);
                    serviceContract.customer = customer;
                }

                // Get all sections
                serviceContract.customer_details = await CustomerDetails.getByParentId(serviceContract.id, req);
                serviceContract.service_coverage = await ServiceCoverage.getByParentId(serviceContract.id, req);
                serviceContract.spare_billing = await SpareBilling.getByParentId(serviceContract.id, req);
                serviceContract.commercial_payment = await CommercialPayment.getByParentId(serviceContract.id, req);
                serviceContract.sla_penalty = await SLAPenalty.getByParentId(serviceContract.id, req);
                serviceContract.internal_controls = await InternalControls.getByParentId(serviceContract.id, req);
                serviceContract.remarks_attachments = await RemarksAttachments.getByParentId(serviceContract.id, req);

                // Get attachments
                const attachments_list = await Files.getByParentId('service_contract', serviceContract.id, req);
                serviceContract.attachments_list = attachments_list;
            }

            res.status(200).json({ status: 'success', data: serviceContract });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getFirstLastNextPrevDocumentNo = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { document_id } = req.body;
            const result = await ServiceContract.getFirstLastNextPrevDocumentNo(document_id, req);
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

            await ServiceContract.cancelEntry(id, userId, req);

            const result = await getAllSearchDetails(req);
            res.status(200).json({
                status: 'success',
                message: 'Service contract cancelled successfully',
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

            await ServiceContract.closeEntry(id, userId, req);

            const result = await getAllSearchDetails(req);
            res.status(200).json({
                status: 'success',
                message: 'Service contract closed successfully',
                data: result
            });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const renewContract = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            let userId = req.user.id;
            const renewalData = req.body;

            // Clone the existing contract with new dates
            const result = await ServiceContract.renewContract(id, renewalData, userId, req);

            const result1 = await getAllSearchDetails(req);
            res.status(200).json({
                status: 'success',
                message: 'Service contract renewed successfully',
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

    const data = await ServiceContract.getAllSearch(dataFilter, req);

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
    }

    return data;
};

module.exports = {
    create,
    getAll,
    getById,
    getByCustomerId,
    getByContractNo,
    getBySelectedId,
    getNextItem,
    getDropdownData,
    update,
    deleteContract,
    search,
    searchDocumentNo,
    getFirstLastNextPrevDocumentNo,
    cancelEntry,
    closeEntry,
    renewContract
};