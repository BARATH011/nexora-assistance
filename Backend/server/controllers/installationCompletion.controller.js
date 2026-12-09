const InstallationCompletion = require('../models/InstallationCompletion');
const InstallationCompletionItems = require('../models/InstallationCompletionItems');
const InstallationRequest = require('../models/installreq');
const InstallationChecklist = require('../models/InstallationChecklist');
const SafetyQualityChecklist = require('../models/SafetyQualityChecklist');
const UserTrainingHandover = require('../models/UserTrainingHandover');
const PendingIssues = require('../models/PendingIssues');
const InstallCompletionPendingIssues = require('../models/Install-Completion-PendingIssues');
const ServiceAMC = require('../models/ServiceAMC')
const ServiceAMCItems = require('../models/ServiceAmcEquipment');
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
const InstallAssign = require('../models/InstallAssign');
const PreInstallCheck = require('../models/PreInstallCheck');
const InstallationDetails = require('../models/InstallationDetails');
const AssignedEngineer = require('../models/install-completion-assigned-Engg')
const User = require('../models/User');
const DocumentEditLog = require('../models/DocumentEditLog');
const { compareDocumentChanges, getISTDate } = require('../utils/documentAudit');

const document_type = "Installation Completion";
const DOCUMENT_NUMBERING_ID = 6208; // Adjust as needed

const installCompletionAuditConfig = {
    parentFields: [
        { field: 'completion_num', label: 'Completion No' },
        { field: 'completion_date', label: 'Completion Date' },
        { field: 'branch', label: 'Branch' },
        { field: 'customer_id', label: 'Customer' },
        { field: 'customer_name', label: 'Customer Name' },
        { field: 'contact_person', label: 'Contact Person' },
        { field: 'contact_number', label: 'Contact Number' },
        { field: 'email_id', label: 'Email' },
        { field: 'installation_address', label: 'Installation Address' },
        { field: 'pre_installation_status', label: 'Pre-Installation Status' },
        { field: 'installation_start_date', label: 'Installation Start Date' },
        { field: 'installation_end_date', label: 'Installation End Date' },
        { field: 'sales_employee_id', label: 'Sales Employee' },
        { field: 'engineer_id', label: 'Engineer' },
        { field: 'status', label: 'Status' },
        { field: 'remarks', label: 'Remarks' }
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
            console.log("Installation Completion data:", data);

            // Generate document number
            const nextItem = await DocumentNumbering.getByDocIdType(DOCUMENT_NUMBERING_ID, data.branch || null, req);
            if (nextItem) {
                data.completion_num = nextItem;
            }

            const pool = await getConnection(req);
            transaction = new sql.Transaction(pool);
            await transaction.begin();

            console.log('Starting Installation Completion transaction...');

            // Extract engineer details from installation_details
            const engineer_name = data.installation_details?.engineer_name || data.engineer_name;

            // Create main installation completion record
            const id = await InstallationCompletion.create(data, engineer_name, userId, req, transaction);

            // Insert items (filter out empty items)
            const validItems = data.items.filter(item => item.item_no && item.item_no !== '');
            if (validItems.length > 0) {
                await InstallationCompletionItems.insertMultiple(id, validItems, userId, req, transaction);
            }
            const validEngg = data.assigned_engineers.filter(emp => emp.emp_id && emp.emp_id !== null)
            if (validEngg.length > 0) {
                await AssignedEngineer.insertMultiple(id, validEngg, userId, req, transaction);
            }

            // Insert installation checklist
            if (data.installation_checklist) {
                await InstallationChecklist.insertOrUpdate(id, data.installation_checklist, userId, req, transaction);
                if(data.installation_checklist.issue_exists){
                console.log("Inserting pending issues details:", data.installation_checklist.issues);
                await InstallCompletionPendingIssues.insertOrUpdate(id, data.installation_checklist.issues, userId, req, transaction);
                }
                if (hasPendingIssue(data.installation_checklist.issues) || !data.installation_details.customer_confirmation) {
                    await InstallationCompletion.updateParentStatus(id, 'Pending', userId, req, transaction);
                }
                else {
                    await InstallationCompletion.updateParentStatus(id, 'Closed', userId, req, transaction);
                }
            }

            // Insert safety & quality checklist
            if (data.safety_quality_checklist) {
                await SafetyQualityChecklist.insertOrUpdate(id, data.safety_quality_checklist, userId, req, transaction);
            }

            // Insert user training & handover
            if (data.user_training_handover) {
                await UserTrainingHandover.insertOrUpdate(id, data.user_training_handover, userId, req, transaction);
            }

            // Insert pending issues
            if (data.pending_issues) {
                console.log("Pending Issues data:", data.pending_issues);
                await PendingIssues.insertOrUpdate(id, data.pending_issues, userId, req, transaction);

            }
            // Insert installation details 
            if (data.installation_details) {
                await InstallationDetails.insertOrUpdate(id, data.installation_details, userId, req, transaction);
            }

            if (data.installation_request_id) {
                // const request = await InstallationRequest.getById(data.installation_request_id, req);
                // if (request) {
                    await InstallationRequest.updateParentStatus(data.installation_request_id, 'Closed', userId, req, transaction);
                // }
            }

            // Handle attachments
            if (id && data.attachments_list && data.attachments_list.length > 0) {
                const attachments = data.attachments_list;
                const attachmentIds = attachments.map(attachment => attachment.id);
                await Files.updateParentId('installation_completion', id, attachmentIds, req, transaction);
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
                                    "subject": "Request for Installation Completion Approval",
                                    "message": "Request for Installation Completion Approval in " + document_type,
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

                await InstallationCompletion.updateParentStatus(id, 'Pending', userId, req, transaction);
            }

            if (id) {
                await DocumentNumbering.updateNextNo(6208, null, req, transaction);
            }

            await transaction.commit();
            console.log('Installation Completion transaction committed successfully.');

            const result1 = await getAllSearchDetails(req);
            res.status(201).json({
                status: 'success',
                message: 'Installation completion created successfully',
                data: result1,
                inserted_id: id
            });
        });
    } catch (error) {
        if (transaction) {
            await transaction.rollback();
            console.log('Installation Completion transaction rolled back due to error.');
        }
        console.error('Error creating installation completion:', error);
        return res.status(500).json({ status: 'error', message: error.message });
    }
};

const getAll = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const completions = await InstallationCompletion.getAll(req);
            for (let index = 0; index < completions.length; index++) {
                const element = completions[index];

                // Enrich with related data
                if (element.customer_id) {
                    const customer = await BusinessPartner.getById(element.customer_id, req);
                    element.customer = customer;
                }
                if (element.engineer_id) {
                    const engineer = await Employee.getById(element.engineer_id, req);
                    element.engineer = engineer;
                }
                if (element.sales_employee_id) {
                    const salesEmp = await Employee.getById(element.sales_employee_id, req);
                    element.sales_employee = salesEmp;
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

const buildAmcById = async (id, req) => {
    const Serviceamc = await ServiceAMC.getById(id, req);
    if (!Serviceamc) return null;

    // Equipment / items
    const equipment_info = await ServiceAMCItems.getByParentId(id, req);
    for (const element of equipment_info) {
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
    Serviceamc.items = equipment_info;

    // Owner
    if (Serviceamc.owner_id) {
        Serviceamc.owner = await Employee.getById(Serviceamc.owner_id, req);
    }

    // Customer
    if (Serviceamc.customer_id) {
        const customer = await BusinessPartner.getById(Serviceamc.customer_id, req);
        Serviceamc.customer = customer;
        const contactPersons = await BPContactPerson.getByBpId(Serviceamc.customer_id, req);
        if (customer) {
            customer.contactPersons = contactPersons;
        }
    }

    // Related sections
    // Serviceamc.customer_details = await CustomerDetails.getByParentId(id, req);
    // Serviceamc.service_coverage = await ServiceCoverage.getByParentId(id, req);
    // Serviceamc.spare_billing = await SpareBilling.getByParentId(id, req);
    // Serviceamc.commercial_payment = await CommercialPayment.getByParentId(id, req);
    // Serviceamc.sla_penalty = await SLAPenalty.getByParentId(id, req);

    // Internal controls with employee details
    // const internalControls = await InternalControls.getByParentId(id, req);
    // if (internalControls) {
    //     if (internalControls.assigned_service_manager_id) {
    //         internalControls.assigned_service_manager = await Employee.getById(internalControls.assigned_service_manager_id, req);
    //     }
    //     if (internalControls.assigned_service_technician_id) {
    //         internalControls.assigned_service_technician = await Employee.getById(internalControls.assigned_service_technician_id, req);
    //     }
    // }
    // Serviceamc.internal_controls = internalControls;

    Serviceamc.remarks_attachments = await RemarksAttachments.getByParentId(id, req);

    // Attachments
    Serviceamc.attachments_list = await Files.getByParentId('service_amc', id, req);

    return Serviceamc;
};

const getById = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const completion = await InstallationCompletion.getById(id, req);
            if (completion.is_amc_added == 1 && completion.document_id) {
                console.log('Amc Caled');
                const Serviceamc = await buildAmcById(completion.document_id, req);
                if (!Serviceamc) {
                    return res.status(404).json({ status: 'error', message: 'Service AMC not found' });
                }
                return res.status(200).json({ status: 'success', data: Serviceamc });
            }
            console.log('Amc Not Called');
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

                // Get engineer details
                if (completion.engineer_id) {
                    const engineer = await Employee.getById(completion.engineer_id, req);
                    completion.engineer = engineer;
                    completion.engineer_name = engineer?.name || completion.engineer_name;
                }

                // Get sales employee details
                if (completion.sales_employee_id) {
                    const salesEmployee = await Employee.getById(completion.sales_employee_id, req);
                    completion.sales_employee = salesEmployee;
                }

                // Get installation assignment details
                if (completion.installation_assignment_id) {
                    const installAssign = await InstallAssign.getById(completion.installation_assignment_id, req);
                    completion.installation_assignment = installAssign;
                }

                // Get items
                const items = await InstallationCompletionItems.getByParentId(id, req);
                for (let index = 0; index < items.length; index++) {
                    const element = items[index];
                    if (element.item_id) {
                        const itemDetails = await Items.getById(element.item_id, req);
                        element.item_name = itemDetails?.name;
                        element.item_code = itemDetails?.item_code;
                        element.sub_group_3_id = itemDetails?.sub_group_3_id;
                    }
                    if (element.uom_code) {
                        const uom = await UomGroup.getById(element.uom_code, req);
                        element.uom_name = uom?.name;
                    }
                }
                completion.items = items;
                const assigned_engineers = await AssignedEngineer.getByParentId(id, req);
                completion.assigned_engineers = assigned_engineers;

                // Get installation checklist
                const installation_checklist = await InstallationChecklist.getByParentId(id, req);
                completion.installation_checklist = installation_checklist;

                // Get safety & quality checklist
                const safety_quality_checklist = await SafetyQualityChecklist.getByParentId(id, req);
                completion.safety_quality_checklist = safety_quality_checklist;

                // Get user training & handover
                const user_training_handover = await UserTrainingHandover.getByParentId(id, req);
                completion.user_training_handover = user_training_handover;

                // Get pending issues
                const pending_issues = await PendingIssues.getByParentId(id, req);
                const pending_issues_details = await InstallCompletionPendingIssues.getByParentId(id, req);
                completion.pending_issues = pending_issues;
                completion.installation_checklist.issues = pending_issues_details;

                const installation_details = await InstallationDetails.getByParentId(id, req);
                completion.installation_details = installation_details || {
                    engineer_name: null,
                    customer_confirmation: 0,
                    customer_acknowledgement: 0
                };

                // Construct installation_details object
                completion.installation_details = {
                    engineer_name: completion.engineer_name,
                    customer_confirmation: completion.customer_confirmation,
                    customer_acknowledgement: completion.customer_acknowledgement
                };

                // Get attachments
                const attachments_list = await Files.getByParentId('installation_completion', id, req);
                completion.attachments_list = attachments_list;

                res.status(200).json({ status: 'success', data: completion });
            } else {
                res.status(404).json({ status: 'error', message: 'Installation completion not found' });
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
            const completions = await InstallationCompletion.getByCustomerId(id, req);

            if (completions.length > 0) {
                for (let index = 0; index < completions.length; index++) {
                    const element = completions[index];
                    if (element.customer_id) {
                        element.customer = await BusinessPartner.getById(element.customer_id, req);
                    }
                    if (element.engineer_id) {
                        element.engineer = await Employee.getById(element.engineer_id, req);
                    }
                }
            }

            res.status(200).json({ status: 'success', data: completions });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getByCustomerIdForAMC = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const completions = await InstallationCompletion.getByCustomerIdForAMC(id, req);

            if (completions.length > 0) {
                for (let index = 0; index < completions.length; index++) {
                    const element = completions[index];
                    if (element.customer_id) {
                        element.customer = await BusinessPartner.getById(element.customer_id, req);
                    }
                    if (element.engineer_id) {
                        element.engineer = await Employee.getById(element.engineer_id, req);
                    }
                }
            }

            res.status(200).json({ status: 'success', data: completions });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getByAssignmentId = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const completions = await InstallationCompletion.getByAssignmentId(id, req);

            if (completions.length > 0) {
                for (let index = 0; index < completions.length; index++) {
                    const element = completions[index];
                    if (element.engineer_id) {
                        element.engineer = await Employee.getById(element.engineer_id, req);
                    }
                }
            }

            res.status(200).json({ status: 'success', data: completions });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getByEngineerId = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const completions = await InstallationCompletion.getByEngineerId(id, req);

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

const getBySelectedId = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const completionIds = req.body;
            console.log("Installation Completion IDs:", completionIds);

            const parent_id = completionIds[0];
            const parentData = await InstallationCompletion.getById(parent_id, req);

            const items = await InstallationCompletionItems.getBySelectedId(completionIds, req);

            if (items) {
                res.status(200).json({
                    status: 'success',
                    data: items,
                    parentData: parentData
                });
            } else {
                res.status(404).json({
                    status: 'error',
                    message: 'Installation completion items not found'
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
            const lastItem = await InstallationCompletion.getLastItem(req);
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
            const sales_emp_list = await Employee.getAllDropDown(req);
            const engineer_list = await Employee.getEngineersDropDown(req);
            const item_list = await Items.getAllDropDown(req);
            const uom_group_list = await UomGroup.getAllDropDown(req);
            const customer_list = await BusinessPartner.getAllCustomerDropDown(req);
            const assignment_list = await InstallAssign.getAllAssignedDropDown(req);

            const yes_no_list = [
                { id: 1, name: 'Yes' },
                { id: 0, name: 'No' }
            ];

            const status_list = [
                { id: 'Open', name: 'Open' },
                { id: 'Pending', name: 'Pending' },
                { id: 'Approved', name: 'Approved' },
                { id: 'Rejected', name: 'Rejected' },
                { id: 'Cancelled', name: 'Cancelled' },
                { id: 'Closed', name: 'Closed' }
            ];

            const data = {
                sales_emp_list,
                engineer_list,
                item_list,
                uom_group_list,
                customer_list,
                assignment_list,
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
            const oldParent = await InstallationCompletion.getById(id, req);
            const oldItems = await InstallationCompletionItems.getByParentId(id, req);
            const oldInstallationChecklist = await InstallationChecklist.getByParentId(id, req);
            const oldSafetyQualityChecklist = await SafetyQualityChecklist.getByParentId(id, req);
            const oldUserTrainingHandover = await UserTrainingHandover.getByParentId(id, req);
            const oldPendingIssues = await PendingIssues.getByParentId(id, req);
            const oldPendingIssuesDetails = await InstallCompletionPendingIssues.getByParentId(id, req);

            // Handle item soft deletions
            if (data.items_to_delete && data.items_to_delete.length > 0) {
                console.log('Soft deleting installation completion items:', data.items_to_delete);
                for (const itemId of data.items_to_delete) {
                    await InstallationCompletionItems.delete(itemId, req, transaction);
                }
            }

            // Handle checklist deletions
            if (data.installation_checklist_to_delete) {
                await InstallationChecklist.delete(data.installation_checklist_to_delete, req, transaction);
            }
            if (data.safety_quality_checklist_to_delete) {
                await SafetyQualityChecklist.delete(data.safety_quality_checklist_to_delete, req, transaction);
            }
            if (data.user_training_handover_to_delete) {
                await UserTrainingHandover.delete(data.user_training_handover_to_delete, req, transaction);
            }
            if (data.pending_issues_to_delete) {
                console.log('Soft deleting pending issue rows:', data.pending_issues_to_delete);
                for (const issueId of data.pending_issues_to_delete) {
                    await InstallCompletionPendingIssues.delete(issueId, req, transaction);
                }
            }
            if (data.installation_details) {
                await InstallationDetails.insertOrUpdate(id, data.installation_details, userId, req, transaction);
            }

            // Extract engineer details from installation_details
            const engineer_name = data.installation_details?.engineer_name;

            // Update parent record
            await InstallationCompletion.update(id, data, engineer_name, userId, req, transaction);
            const activeEngineers = data.assigned_engineers.filter(emp =>
                (!emp.is_deleted || emp.is_deleted === false) &&
                emp.emp_id && emp.emp_id !== ''
            );
            if (activeEngineers.length > 0) {
                await AssignedEngineer.insertMultiple(id, activeEngineers, userId, req, transaction);
            }

            // Insert/update items (filter out deleted and empty items)
            const activeItems = data.items.filter(item =>
                (!item.is_deleted || item.is_deleted === false) &&
                item.item_no && item.item_no !== ''
            );
            if (activeItems.length > 0) {
                await InstallationCompletionItems.insertMultiple(id, activeItems, userId, req, transaction);
            }

            // Insert/update installation checklist
            if (data.installation_checklist) {
                await InstallationChecklist.insertOrUpdate(id, data.installation_checklist, userId, req, transaction);
            }

            // Insert/update safety & quality checklist
            if (data.safety_quality_checklist) {
                await SafetyQualityChecklist.insertOrUpdate(id, data.safety_quality_checklist, userId, req, transaction);
            }

            // Insert/update user training & handover
            if (data.user_training_handover) {
                await UserTrainingHandover.insertOrUpdate(id, data.user_training_handover, userId, req, transaction);
            }

            // Insert/update pending issues
            if (data.pending_issues) {
                console.log("Pending Issues data:", data.pending_issues);
                await PendingIssues.insertOrUpdate(id, data.pending_issues, userId, req, transaction);
            }

            // Insert/update issue rows logged against the Installation Checklist tab (same source the
            // create flow above uses) — these carry the actual item/issue_qty/issue_status data.
            if (data.installation_checklist) {
                if (data.installation_checklist.issue_exists) {
                    console.log("Updating pending issues details:", data.installation_checklist.issues);
                    await InstallCompletionPendingIssues.insertOrUpdate(id, data.installation_checklist.issues, userId, req, transaction);
                }
                if (hasPendingIssue(data.installation_checklist.issues) || !data.installation_details.customer_confirmation) {
                    await InstallationCompletion.updateParentStatus(id, 'Pending', userId, req, transaction);
                }
                else {
                    await InstallationCompletion.updateParentStatus(id, 'Closed', userId, req, transaction);
                }
            }

            // Handle attachments
            if (data.attachments_list) {
                const attachments = data.attachments_list;
                const attachmentIds = attachments.map(attachment => attachment.id);
                await Files.updateParentId('installation_completion', id, attachmentIds, req, transaction);
            }

            // The frontend's Branch dropdown binds to model.branch, but getById only
            // returns branch_id — alias it so the diff compares the same field.
            if (oldParent) oldParent.branch = oldParent.branch_id;

            const changes = await compareDocumentChanges(oldParent, [], data, [], {
                ...installCompletionAuditConfig,
                deletedItemIds: []
            });

            if (changes.length > 0) {
                const updatedAt = getISTDate();
                const u = await User.getById(userId, req);
                await transaction.request()
                    .input('document_type', sql.NVarChar(100), document_type)
                    .input('document_no', sql.NVarChar(100), oldParent.completion_num)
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
            console.log('Installation Completion update transaction committed successfully.');

            const result1 = await getAllSearchDetails(req);
            res.status(201).json({
                status: 'success',
                message: 'Installation completion updated successfully',
                data: result1
            });
        });
    } catch (error) {
        if (transaction) {
            await transaction.rollback();
            console.log('Installation Completion update transaction rolled back due to error.');
        }
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const deleteCompletion = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            console.log('Deleting installation completion:', id);

            await InstallationCompletion.delete(id, req);
            await InstallationCompletionItems.deleteByParentId(id, req);
            await InstallationChecklist.deleteByParentId(id, req);
            await SafetyQualityChecklist.deleteByParentId(id, req);
            await UserTrainingHandover.deleteByParentId(id, req);
            await PendingIssues.deleteByParentId(id, req);
            await InstallCompletionPendingIssues.deleteByParentId(id, req);
            await InstallationDetails.deleteByParentId(id, req);

            const result = await getAllSearchDetails(req);
            res.status(200).json({
                status: 'success',
                message: 'Installation completion deleted successfully',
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
            console.log('Soft deleting installation completion item:', id);

            await InstallationCompletionItems.delete(id, req);

            res.status(200).json({
                status: 'success',
                message: 'Installation completion item deleted successfully'
            });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const deleteChecklist = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { type, id } = req.params;
            console.log(`Soft deleting ${type} checklist item:`, id);

            switch (type) {
                case 'installation':
                    await InstallationChecklist.delete(id, req);
                    break;
                case 'safety':
                    await SafetyQualityChecklist.delete(id, req);
                    break;
                case 'training':
                    await UserTrainingHandover.delete(id, req);
                    break;
                case 'pending':
                    await PendingIssues.delete(id, req);
                    break;
                default:
                    return res.status(400).json({ status: 'error', message: 'Invalid checklist type' });
            }

            res.status(200).json({
                status: 'success',
                message: `${type} checklist item deleted successfully`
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
            const data = await InstallationCompletion.getAllSearch(dataFilter, req);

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

                if (element.engineer_id) {
                    const engineer = await Employee.getById(element.engineer_id, req);
                    element.engineer_name = engineer?.name || '';
                }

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

const hasPendingIssue = (issues) => {
    return (issues || []).some(row =>
        row.item_no && row.item_no !== '' &&
        (row.issue_status === 0 || row.issue_status === '0')
    );
};


const searchDocumentNo = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const document_no = req.body.document_no;
            const completion = await InstallationCompletion.getSearchDocumentNo(document_no, req);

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

                // Get engineer details
                if (completion.engineer_id) {
                    const engineer = await Employee.getById(completion.engineer_id, req);
                    completion.engineer = engineer;
                }

                // Get sales employee details
                if (completion.sales_employee_id) {
                    const salesEmployee = await Employee.getById(completion.sales_employee_id, req);
                    completion.sales_employee = salesEmployee;
                }

                // Get items
                const items = await InstallationCompletionItems.getByParentId(completion.id, req);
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
                completion.items = items;

                // Get all checklists
                completion.installation_checklist = await InstallationChecklist.getByParentId(completion.id, req);
                completion.safety_quality_checklist = await SafetyQualityChecklist.getByParentId(completion.id, req);
                completion.user_training_handover = await UserTrainingHandover.getByParentId(completion.id, req);
                completion.pending_issues = await PendingIssues.getByParentId(completion.id, req);
                completion.pending_issues.issues = await InstallCompletionPendingIssues.getByParentId(completion.id, req);

                // Construct installation_details object
                completion.installation_details = {
                    engineer_name: completion.engineer_name,
                    customer_confirmation: completion.customer_confirmation,
                    customer_acknowledgement: completion.customer_acknowledgement
                };

                // Get attachments
                const attachments_list = await Files.getByParentId('installation_completion', completion.id, req);
                completion.attachments_list = attachments_list;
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
            const result = await InstallationCompletion.getFirstLastNextPrevDocumentNo(document_id, req);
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

            await InstallationCompletion.cancelEntry(id, userId, req);

            const result = await getAllSearchDetails(req);
            res.status(200).json({
                status: 'success',
                message: 'Installation completion cancelled successfully',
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

            await InstallationCompletion.closeEntry(id, userId, req);

            const result = await getAllSearchDetails(req);
            res.status(200).json({
                status: 'success',
                message: 'Installation completion closed successfully',
                data: result
            });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const approveEntry = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            let userId = req.user.id;

            await InstallationCompletion.approveEntry(id, userId, req);

            const result = await getAllSearchDetails(req);
            res.status(200).json({
                status: 'success',
                message: 'Installation completion approved successfully',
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
            const completions = await InstallationCompletion.getByStatus(status, req);

            for (let index = 0; index < completions.length; index++) {
                const element = completions[index];
                if (element.customer_id) {
                    element.customer = await BusinessPartner.getById(element.customer_id, req);
                }
                if (element.engineer_id) {
                    element.engineer = await Employee.getById(element.engineer_id, req);
                }
            }

            res.status(200).json({ status: 'success', data: completions });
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

    const data = await InstallationCompletion.getAllSearch(dataFilter, req);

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

        if (element.engineer_id) {
            const engineer = await Employee.getById(element.engineer_id, req);
            element.engineer_name = engineer?.name || '';
        }

        if (element.sales_employee_id) {
            const salesEmp = await Employee.getById(element.sales_employee_id, req);
            element.sales_employee_name = salesEmp?.name || '';
        }
    }

    return data;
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

const getLogByParentId = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const row = await InstallationCompletion.getById(id, req);
            if (!row) return res.status(404).json({ status: 'error', message: 'Installation Completion not found' });

            const logs = await DocumentEditLog.getByTypeAndDocNo(document_type, row.completion_num, req);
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
    getByAssignmentId,
    getByEngineerId,
    getBySelectedId,
    getNextItem,
    getDropdownData,
    update,
    deleteCompletion,
    deleteItem,
    deleteChecklist,
    search,
    searchDocumentNo,
    getFirstLastNextPrevDocumentNo,
    cancelEntry,
    closeEntry,
    approveEntry,
    getByStatus,
    deleteEngineer,
    getByCustomerIdForAMC,
    getLogByParentId
};