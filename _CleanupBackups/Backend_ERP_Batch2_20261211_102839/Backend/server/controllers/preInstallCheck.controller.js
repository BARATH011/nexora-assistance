const PreInstallCheck = require('../models/PreInstallCheck');
const SiteReadinessChecklist = require('../models/SiteReadinessChecklist');
const LogisticsAccessibilityChecklist = require('../models/LogisticsAccessibilityChecklist');
const InspectionDetails = require('../models/InspectionDetails');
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
const InstallAssign = require('../models/InstallAssign');

const document_type = "Pre-Installation Check";
const DOCUMENT_NUMBERING_ID = 46; // Adjust as needed

const create = async (req, res) => {
    let transaction;
    try {
        await verifyToken(req, res, async () => {
            const data = req.body;
            let userId = req.user.id;
            data.created_by = userId;
            console.log("Pre-Installation Check data:", data);

            // Generate document number
            const nextItem = await DocumentNumbering.getByDocIdType(DOCUMENT_NUMBERING_ID, data.branch || null, req);
            if (nextItem) {
                data.assignment_num = nextItem;
            }

            const pool = await getConnection(req);
            transaction = new sql.Transaction(pool);
            await transaction.begin();

            console.log('Starting Pre-Installation Check transaction...');
            
            // Create main pre-installation check record
            const id = await PreInstallCheck.create(data, userId, req, transaction);

            // Insert site readiness checklist
            if (data.site_readiness_checklist) {
                await SiteReadinessChecklist.insertOrUpdate(id, data.site_readiness_checklist, userId, req, transaction);
            }

            // Insert logistics & accessibility checklist
            if (data.logistics_accessibility_checklist) {
                await LogisticsAccessibilityChecklist.insertOrUpdate(id, data.logistics_accessibility_checklist, userId, req, transaction);
            }

            // Insert inspection details
            if (data.inspection_details) {
                await InspectionDetails.insertOrUpdate(id, data.inspection_details, userId, req, transaction);
            }

            // Update installation assignment status if exists
            if (data.installation_assignment_num) {
                const assignment = await InstallAssign.getByAssignmentNum(data.installation_assignment_num, req);
                if (assignment) {
                    await InstallAssign.updateParentStatus(assignment.id, 'Pre-Check Completed', userId, req, transaction);
                }
            }

            // Handle attachments
            if (id && data.attachments_list && data.attachments_list.length > 0) {
                const attachments = data.attachments_list;
                const attachmentIds = attachments.map(attachment => attachment.id);
                await Files.updateParentId('pre_installation_check', id, attachmentIds, req, transaction);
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
                                    "subject": "Request for Pre-Installation Check Approval",
                                    "message": "Request for Pre-Installation Check Approval in " + document_type,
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

                await PreInstallCheck.updateParentStatus(id, 'Pending', userId, req, transaction);
            }

            if (id) {
                await DocumentNumbering.updateNextNo(6207,  null, req, transaction);
            }

            await transaction.commit();
            console.log('Pre-Installation Check transaction committed successfully.');
            
            const result1 = await getAllSearchDetails(req);
            res.status(201).json({ 
                status: 'success', 
                message: 'Pre-installation check created successfully', 
                data: result1,
                inserted_id: id 
            });
        });
    } catch (error) {
        if (transaction) {
            await transaction.rollback();
            console.log('Pre-Installation Check transaction rolled back due to error.');
        }
        console.error('Error creating pre-installation check:', error);
        return res.status(500).json({ status: 'error', message: error.message });
    }
};

const getAll = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const preInstallChecks = await PreInstallCheck.getAll(req);
            for (let index = 0; index < preInstallChecks.length; index++) {
                const element = preInstallChecks[index];
                
                if (element.customer_id) {
                    const customer = await BusinessPartner.getById(element.customer_id, req);
                    element.customer = customer;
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
            res.status(200).json({ status: 'success', data: preInstallChecks });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getById = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const preInstallCheck = await PreInstallCheck.getById(id, req);
            
            if (preInstallCheck) {
                // Get owner details
                if (preInstallCheck.owner_id) {
                    const owner = await Employee.getById(preInstallCheck.owner_id, req);
                    preInstallCheck.owner = owner;
                }

                // Get customer details
                if (preInstallCheck.customer_id) {
                    const customer = await BusinessPartner.getById(preInstallCheck.customer_id, req);
                    preInstallCheck.customer = customer;
                    
                    const contactPersons = await BPContactPerson.getByBpId(preInstallCheck.customer_id, req);
                    if (customer) {
                        customer.contactPersons = contactPersons;
                    }
                }

                // Get sales employee details
                if (preInstallCheck.sales_employee_id) {
                    const salesEmployee = await Employee.getById(preInstallCheck.sales_employee_id, req);
                    preInstallCheck.sales_employee = salesEmployee;
                }

                // Get installation assignment details
                if (preInstallCheck.installation_assignment_num) {
                    const installAssign = await InstallAssign.getByAssignmentNum(preInstallCheck.installation_assignment_num, req);
                    preInstallCheck.installation_assignment = installAssign;
                }

                // Get site readiness checklist
                const site_readiness_checklist = await SiteReadinessChecklist.getByParentId(id, req);
                preInstallCheck.site_readiness_checklist = site_readiness_checklist;

                // Get logistics & accessibility checklist
                const logistics_accessibility_checklist = await LogisticsAccessibilityChecklist.getByParentId(id, req);
                preInstallCheck.logistics_accessibility_checklist = logistics_accessibility_checklist;

                // Get inspection details
                const inspection_details = await InspectionDetails.getByParentId(id, req);
                preInstallCheck.inspection_details = inspection_details;

                // Get attachments
                const attachments_list = await Files.getByParentId('pre_installation_check', id, req);
                preInstallCheck.attachments_list = attachments_list;

                res.status(200).json({ status: 'success', data: preInstallCheck });
            } else {
                res.status(404).json({ status: 'error', message: 'Pre-installation check not found' });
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
            const preInstallChecks = await PreInstallCheck.getByCustomerId(id, req);
            
            if (preInstallChecks.length > 0) {
                for (let index = 0; index < preInstallChecks.length; index++) {
                    const element = preInstallChecks[index];
                    if (element.customer_id) {
                        element.customer = await BusinessPartner.getById(element.customer_id, req);
                    }
                }
            }
            
            res.status(200).json({ status: 'success', data: preInstallChecks });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getByAssignmentId = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const preInstallChecks = await PreInstallCheck.getByAssignmentId(id, req);
            res.status(200).json({ status: 'success', data: preInstallChecks });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getByInspectorId = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            const preInstallChecks = await PreInstallCheck.getByInspectorId(id, req);
            
            if (preInstallChecks.length > 0) {
                for (let index = 0; index < preInstallChecks.length; index++) {
                    const element = preInstallChecks[index];
                    if (element.customer_id) {
                        element.customer = await BusinessPartner.getById(element.customer_id, req);
                    }
                }
            }
            
            res.status(200).json({ status: 'success', data: preInstallChecks });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getBySelectedId = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const checkIds = req.body;
            console.log("Pre-Installation Check IDs:", checkIds);
            
            const parent_id = checkIds[0];
            const parentData = await PreInstallCheck.getById(parent_id, req);
            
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
            const lastItem = await PreInstallCheck.getLastItem(req);
            let nextItem = 1;
            if (lastItem && lastItem.assignment_num) {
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
            const customer_list = await BusinessPartner.getAllCustomerDropDown(req);
            const assignment_list = await InstallAssign.getAllOpenDropDown(req);
            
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
            
            const priority_list = [
                { id: 'Low', name: 'Low' },
                { id: 'Medium', name: 'Medium' },
                { id: 'High', name: 'High' },
                { id: 'Urgent', name: 'Urgent' }
            ];
            
            const data = {
                sales_emp_list,
                customer_list,
                assignment_list,
                yes_no_list,
                status_list,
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
            const oldParent = await PreInstallCheck.getById(id, req);
            const oldSiteReadiness = await SiteReadinessChecklist.getByParentId(id, req);
            const oldLogistics = await LogisticsAccessibilityChecklist.getByParentId(id, req);
            const oldInspection = await InspectionDetails.getByParentId(id, req);

            // Handle checklist deletions
            if (data.site_readiness_checklist_to_delete) {
                await SiteReadinessChecklist.delete(data.site_readiness_checklist_to_delete, req, transaction);
            }
            if (data.logistics_checklist_to_delete) {
                await LogisticsAccessibilityChecklist.delete(data.logistics_checklist_to_delete, req, transaction);
            }
            if (data.inspection_details_to_delete) {
                await InspectionDetails.delete(data.inspection_details_to_delete, req, transaction);
            }

            // Update parent record
            await PreInstallCheck.update(id, data, userId, req, transaction);

            // Insert/update site readiness checklist
            if (data.site_readiness_checklist) {
                await SiteReadinessChecklist.insertOrUpdate(id, data.site_readiness_checklist, userId, req, transaction);
            }

            // Insert/update logistics & accessibility checklist
            if (data.logistics_accessibility_checklist) {
                await LogisticsAccessibilityChecklist.insertOrUpdate(id, data.logistics_accessibility_checklist, userId, req, transaction);
            }

            // Insert/update inspection details
            if (data.inspection_details) {
                await InspectionDetails.insertOrUpdate(id, data.inspection_details, userId, req, transaction);
            }

            // Handle attachments
            if (data.attachments_list) {
                const attachments = data.attachments_list;
                const attachmentIds = attachments.map(attachment => attachment.id);
                await Files.updateParentId('pre_installation_check', id, attachmentIds, req, transaction);
            }

            await transaction.commit();
            console.log('Pre-Installation Check update transaction committed successfully.');

            const result1 = await getAllSearchDetails(req);
            res.status(201).json({ 
                status: 'success', 
                message: 'Pre-installation check updated successfully', 
                data: result1 
            });
        });
    } catch (error) {
        if (transaction) {
            await transaction.rollback();
            console.log('Pre-Installation Check update transaction rolled back due to error.');
        }
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const deletePreInstallCheck = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { id } = req.params;
            console.log('Deleting pre-installation check:', id);
            
            await PreInstallCheck.delete(id, req);
            await SiteReadinessChecklist.deleteByParentId(id, req);
            await LogisticsAccessibilityChecklist.deleteByParentId(id, req);
            await InspectionDetails.deleteByParentId(id, req);
            
            const result = await getAllSearchDetails(req);
            res.status(200).json({ 
                status: 'success', 
                message: 'Pre-installation check deleted successfully', 
                data: result 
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
            
            switch(type) {
                case 'site':
                    await SiteReadinessChecklist.delete(id, req);
                    break;
                case 'logistics':
                    await LogisticsAccessibilityChecklist.delete(id, req);
                    break;
                case 'inspection':
                    await InspectionDetails.delete(id, req);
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
            const data = await PreInstallCheck.getAllSearch(dataFilter, req);
            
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
            const preInstallCheck = await PreInstallCheck.getSearchDocumentNo(document_no, req);
            
            if (preInstallCheck) {
                // Get owner details
                if (preInstallCheck.owner_id) {
                    const owner = await Employee.getById(preInstallCheck.owner_id, req);
                    preInstallCheck.owner = owner;
                }

                // Get customer details
                if (preInstallCheck.customer_id) {
                    const customer = await BusinessPartner.getById(preInstallCheck.customer_id, req);
                    preInstallCheck.customer = customer;
                    
                    const contactPersons = await BPContactPerson.getByBpId(preInstallCheck.customer_id, req);
                    if (customer) {
                        customer.contactPersons = contactPersons;
                    }
                }

                // Get sales employee details
                if (preInstallCheck.sales_employee_id) {
                    const salesEmployee = await Employee.getById(preInstallCheck.sales_employee_id, req);
                    preInstallCheck.sales_employee = salesEmployee;
                }

                // Get all checklists
                preInstallCheck.site_readiness_checklist = await SiteReadinessChecklist.getByParentId(preInstallCheck.id, req);
                preInstallCheck.logistics_accessibility_checklist = await LogisticsAccessibilityChecklist.getByParentId(preInstallCheck.id, req);
                preInstallCheck.inspection_details = await InspectionDetails.getByParentId(preInstallCheck.id, req);

                // Get attachments
                const attachments_list = await Files.getByParentId('pre_installation_check', preInstallCheck.id, req);
                preInstallCheck.attachments_list = attachments_list;
            }

            res.status(200).json({ status: 'success', data: preInstallCheck });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

const getFirstLastNextPrevDocumentNo = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const { document_id } = req.body;
            const result = await PreInstallCheck.getFirstLastNextPrevDocumentNo(document_id, req);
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

            await PreInstallCheck.cancelEntry(id, userId, req);
            
            const result = await getAllSearchDetails(req);
            res.status(200).json({ 
                status: 'success', 
                message: 'Pre-installation check cancelled successfully', 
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
            
            await PreInstallCheck.closeEntry(id, userId, req);
            
            const result = await getAllSearchDetails(req);
            res.status(200).json({ 
                status: 'success', 
                message: 'Pre-installation check closed successfully', 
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
            
            await PreInstallCheck.approveEntry(id, userId, req);
            
            const result = await getAllSearchDetails(req);
            res.status(200).json({ 
                status: 'success', 
                message: 'Pre-installation check approved successfully', 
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
            const preInstallChecks = await PreInstallCheck.getByStatus(status, req);
            
            for (let index = 0; index < preInstallChecks.length; index++) {
                const element = preInstallChecks[index];
                if (element.customer_id) {
                    element.customer = await BusinessPartner.getById(element.customer_id, req);
                }
            }
            
            res.status(200).json({ status: 'success', data: preInstallChecks });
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

    const data = await PreInstallCheck.getAllSearch(dataFilter, req);
    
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
    getByAssignmentId,
    getByInspectorId,
    getBySelectedId,
    getNextItem,
    getDropdownData,
    update,
    deletePreInstallCheck,
    deleteChecklist,
    search,
    searchDocumentNo,
    getFirstLastNextPrevDocumentNo,
    cancelEntry,
    closeEntry,
    approveEntry,
    getByStatus
};