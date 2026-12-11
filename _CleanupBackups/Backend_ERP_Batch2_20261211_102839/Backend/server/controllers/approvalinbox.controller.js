const ApprovalInbox = require('../models/ApprovalInbox');
const ApprovalStageAuthorizer = require('../models/ApprovalStageAuthorizer');
const { verifyToken } = require('../middleware/authJwt');
const User = require('../models/User');
const SalesOrder = require('../models/SalesOrder');
const ApprovalStageSetup = require('../models/ApprovalStageSetup');
const ApprovalTemplate = require('../models/ApprovalTemplate');
const SalesEnquiry = require('../models/SalesEnquiry');
const SalesQuotation = require('../models/SalesQuotation');
const SalesDelivery = require('../models/SalesDelivery');
const SalesReturnRequest = require('../models/SalesReturnRequest');
const SalesInvoice = require('../models/SalesInvoice');
const SalesCredit = require('../models/SalesCredit');
const PurchaseIndent = require('../models/PurchaseIndent');
const PurchaseEnquiry = require('../models/PurchaseEnquiry');
const PurchaseQuotation = require('../models/PurchaseQuotation');
const PurchaseOrder = require('../models/PurchaseOrder');
const PurchaseReceipt = require('../models/PurchaseReceipt');
const PurchaseInvoice = require('../models/PurchaseInvoice');
const PurchaseCreditmemo = require('../models/PurchaseCreditmemo');
const PurchaseReturn = require('../models/PurchaseReturn');
const ApprovalInboxAuthorizer = require('../models/ApprovalInboxAuthorizer');
const Message = require('../models/Message');
const MaintenanceCarriedOut = require('../models/MaintenanceCarriedOut');
const ApprovalTemplateStage = require('../models/ApprovalTemplateStage');
const ApprovalInboxStage = require('../models/ApprovalInboxStage');
const JobTransmittal = require('../models/JobTransmittal');
const SalesOrderItems = require('../models/SalesOrderItems');
const getConnection = require('../server');
const sql = require('mssql');
const JobTransmittalItems = require('../models/JobTransmittalItems');
// Get all approval stages
const getAll = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const approvalInbox = await ApprovalInbox.getAll(req);
            if (approvalInbox) {
                for (let index = 0; index < approvalInbox.length; index++) {
                    const element = approvalInbox[index];
                    const initiator = await User.getById(element.created_by, req);
                    approvalInbox.initiator = initiator.name;
                }
            }
            res.status(200).json({ status: 'success', data: approvalInbox });
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ status: 'error', message: 'An unexpected error occurred' });
    }
};
// Copies customer details from the loaded document onto the approval record
const setCustomerDetails = (approvalInbox, documents) => {
    approvalInbox.customer_code = documents?.customer?.code || documents?.vendor?.code || documents?.customer_code || documents?.vendor_code || '';
    approvalInbox.customer_name = documents?.customer?.name || documents?.vendor?.name || documents?.name || documents?.customer_name || documents?.vendor_name || '';
    approvalInbox.billing_address = documents?.billing_address || documents?.bill_to_address || documents?.customer?.billing_address || documents?.customer?.address || '';
    approvalInbox.sales_employee = String(documents?.SalesEmployeeName || documents?.buyer?.name || documents?.sales_employee_name || documents?.sales_emp_name || '').trim();
    approvalInbox.customer_phone = documents?.customer?.phone || documents?.customer?.mobile || documents?.customer?.mobile_no || documents?.phone || documents?.mobile || documents?.customer_phone || '';
};
// Loads the customer's Billing address from the Business Partner addresses
const getBillingAddress = async (customerId, req) => {
    if (!customerId) return '';
    try {
        const pool = await getConnection(req);
        const result = await pool.request()
            .input('bp_id', sql.Int, customerId)
            .query(`SELECT TOP 1 address, city, zip_code
                    FROM businesspartners_address
                    WHERE bp_id = @bp_id
                      AND ISNULL(is_active, 1) = 1
                      AND address_type LIKE '%bill%'
                    ORDER BY CASE WHEN address_type = 'Billing' THEN 0 ELSE 1 END, is_default DESC, id`);
        const a = result.recordset[0];
        if (!a) return '';
        const base = String(a.address ?? '').trim();
        const extras = [a.city, a.zip_code]
            .map(v => String(v ?? '').trim())
            .filter(v => v && !base.toLowerCase().includes(v.toLowerCase()));
        return [base, ...extras].filter(Boolean).join(', ');
    } catch (err) {
        console.error("Billing address lookup failed:", err.message);
        return '';
    }
};
// Get approval stage by ID
const getById = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const stageId = req.params.id;
            const userId = req.user.id;
            const approvalInbox = await ApprovalInbox.getById(stageId, userId, req);
            if (!approvalInbox) {
                return res.status(404).json({ status: 'error', message: 'Approval inbox not found' });
            }

            if (approvalInbox.document_type == "Maintenance Carried Out") {
                let documents = await MaintenanceCarriedOut.getById(approvalInbox.document_id, req);

                approvalInbox.document_no = documents.carriedout_no;
                approvalInbox.document_date = documents.document_date;
            }
            else if (approvalInbox.document_type == "Sales Enquiry") {
                let documents = await SalesEnquiry.getById(approvalInbox.document_id, req);
                approvalInbox.document_no = documents.enquiry_no;
                approvalInbox.document_date = documents.enquiry_date;
            }
            else if (approvalInbox.document_type == "Sales Quotation") {
                let documents = await SalesQuotation.getById(approvalInbox.document_id, req);
                approvalInbox.document_no = documents.quotation_no;
                approvalInbox.document_date = documents.quotation_date;
                setCustomerDetails(approvalInbox, documents);
                approvalInbox.billing_address = await getBillingAddress(documents.customer_id, req);
            }
            else if (approvalInbox.document_type == "Sales Orders") {
                let documents = await SalesOrder.getById(approvalInbox.document_id, req);
                approvalInbox.document_no = documents.order_no;
                approvalInbox.document_date = documents.order_date;
            }
            else if (approvalInbox.document_type == "Sales Delivery") {
                let documents = await SalesDelivery.getById(approvalInbox.document_id, req);
                approvalInbox.document_no = documents.delivery_no;
                approvalInbox.document_date = documents.delivery_date;
            }
            else if (approvalInbox.document_type == "Return Request") {
                let documents = await SalesReturnRequest.getById(approvalInbox.document_id, req);
                approvalInbox.document_no = documents.return_no;
                approvalInbox.document_date = documents.return_date;
            }
            else if (approvalInbox.document_type == "Sales Invoice") {
                let documents = await SalesInvoice.getById(approvalInbox.document_id, req);
                approvalInbox.document_no = documents.invoice_no;
                approvalInbox.document_date = documents.invoice_date;
            }
            else if (approvalInbox.document_type == "Sales Credit Memo") {
                let documents = await SalesCredit.getById(approvalInbox.document_id, req);
                approvalInbox.document_no = documents.credit_no;
                approvalInbox.document_date = documents.credit_date;
            }
            else if (approvalInbox.document_type == "Purchase Indent") {
                let documents = await PurchaseIndent.getById(approvalInbox.document_id, req);
                approvalInbox.document_no = documents.indent_no;
                approvalInbox.document_date = documents.document_date;
            }
            else if (approvalInbox.document_type == "Purchase Enquiry") {
                let documents = await PurchaseEnquiry.getById(approvalInbox.document_id, req);
                approvalInbox.document_no = documents.enquiry_no;
                approvalInbox.document_date = documents.enquiry_date;
            }
            else if (approvalInbox.document_type == "Purchase Quotation") {
                let documents = await PurchaseQuotation.getById(approvalInbox.document_id, req);
                approvalInbox.document_no = documents.quotation_no;
                approvalInbox.document_date = documents.document_date;
            }
            else if (approvalInbox.document_type == "Purchase Orders") {
                let documents = await PurchaseOrder.getById(approvalInbox.document_id, req);
                approvalInbox.document_no = documents.order_no;
                approvalInbox.document_date = documents.order_date;
            }
            else if (approvalInbox.document_type == "Purchase Receipt PO") {
                let documents = await PurchaseReceipt.getById(approvalInbox.document_id, req);
                approvalInbox.document_no = documents.receipt_no;
                approvalInbox.document_date = documents.receipt_date;
            }
            else if (approvalInbox.document_type == "Purchase Invoice") {
                let documents = await PurchaseInvoice.getById(approvalInbox.document_id, req);
                approvalInbox.document_no = documents.invoice_no;
                approvalInbox.document_date = documents.invoice_date;
            }
            else if (approvalInbox.document_type == "Purchase Credit Memo") {
                let documents = await PurchaseCreditmemo.getById(approvalInbox.document_id, req);
                approvalInbox.document_no = documents.credit_no;
                approvalInbox.document_date = documents.credit_date;
            }
            else if (approvalInbox.document_type == "Purchase Return") {
                let documents = await PurchaseReturn.getById(approvalInbox.document_id, req);
                approvalInbox.document_no = documents.return_no;
                approvalInbox.document_date = documents.return_date;
            }
            const authorizers = await ApprovalStageAuthorizer.getByStageId(stageId, req);
            for (let index = 0; index < authorizers.length; index++) {
                const element = authorizers[index];
                element.authorizer = await User.getById(element.authorizer_id, req);
            }
            approvalInbox.items = authorizers;


            // Approved By: names of users who approved this inbox record
            approvalInbox.approved_by = '';
            try {
                const abPool = await getConnection(req);
                const abResult = await abPool.request()
                    .input('inbox_id', sql.Int, approvalInbox.id)
                    .query(`SELECT authorizer_id FROM approval_inbox_authorizer WHERE parent_id = @inbox_id AND status = 'Approved' ORDER BY authorized_date`);
                const approverIds = abResult.recordset.map(r => r.authorizer_id);
                if (approverIds.length > 0) {
                    const approverNames = await User.getEmpNameByIds(approverIds, req);
                    approvalInbox.approved_by = approverNames.map(n => n.name).join(', ');
                }
            } catch (abErr) {
                console.error("Approved By lookup failed:", abErr.message);
            }

            const authorized_by = await User.getById(approvalInbox.authorized_by, req);
            if (authorized_by) {
                approvalInbox.authorized_by = authorized_by.name;
            }
            const initiator = await User.getById(approvalInbox.created_by, req);
            if (initiator) {
                approvalInbox.initiator = initiator.name;
            }


            res.status(200).json({ status: 'success', data: approvalInbox });
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ status: 'error', message: 'An unexpected error occurred' });
    }
};

// Add new approval stage
const addNew = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const data = req.body;
            const userId = req.user.id;
            data.created_by = userId;

            const id = await ApprovalInbox.insertOrUpdate(data, req);


            const stages = await ApprovalInbox.getAll(req);
            res.status(201).json({ status: 'success', message: 'Approval stage created successfully', data: stages });
        });
    } catch (error) {
        console.error(error);
        res.status(401).json({ status: 'error', message: 'Unauthorized' });
    }
};

// Update approval stage
// const updateStatus = async (req, res) => {
//     try {
//         await verifyToken(req, res, async () => {
//             const inboxId = req.params.id;
//             const data = req.body;
//             const userId = req.user.id;
//             // data.updated_by = userId;
//             let doc_status = "";
//             if (data.status == "Approved") {
//                 doc_status = "Open";
//             }
//             else {
//                 doc_status = data.status;
//             }
//             const authInbox = await ApprovalInbox.getById(inboxId);
//             const document_type = authInbox.document_type;
//             const document_id = authInbox.document_id;
//             const stage = await ApprovalStageSetup.getById(authInbox.stage_id);

//             const no_of_approval = stage.no_of_approval;
//             const no_of_rejection = stage.no_of_rejection;


//             const authAllData = await ApprovalInboxAuthorizer.getByParentId(inboxId);
//             const statusCounts = authAllData.reduce((acc, record) => {
//                 if (record.status === "Approved") {
//                     acc.approved_count++;
//                 } else if (record.status === "Rejected") {
//                     acc.rejected_count++;
//                 } else {
//                     acc.open_count++; // Assume any other status is 'Open'
//                 }
//                 return acc;
//             }, { approved_count: 0, rejected_count: 0, open_count: 0 });

//             if (no_of_approval == approved_count) {
//                 overall_status = "Approved"
//             }
//             else if (no_of_rejection == rejected_count) {
//                 overall_status = "Rejected"
//             }
//             else {
//                 overall_status = "Pending"
//             }



//             const authData = await ApprovalInboxAuthorizer.getByParentIdUserId(inboxId, userId);
//             if (authData) {
//                 await ApprovalInboxAuthorizer.updateStatus(authData.id, doc_status, data.comments, userId);

//                 const nextItem = await ApprovalInboxAuthorizer.getNotOpenedByParentId(inboxId);
//                 if (nextItem) {
//                     await ApprovalInboxAuthorizer.updateStatus(nextItem.id, 'Open', '', userId);

//                     const msgData = {
//                         "from_id": nextItem.created_by,
//                         "to_id": nextItem.authorizer_id,
//                         "subject": "Request for Document Approval ",
//                         "message": "Request for Document Approval in " + document_type,
//                         "sender_type": "User",
//                         "message_type": "Approval",
//                         "document_type": "Approval",
//                         "document_ids": document_id
//                       }
//                       await Message.insert(msgData);
//                 }

//             }
//             const authAllData1 = await ApprovalInboxAuthorizer.getByParentId(inboxId);
//             const statusCounts1 = authAllData.reduce((acc, record) => {
//                 if (record.status === "Approved") {
//                     acc.approved_count++;
//                 } else if (record.status === "Rejected") {
//                     acc.rejected_count++;
//                 } else {
//                     acc.open_count++; // Assume any other status is 'Open'
//                 }
//                 return acc;
//             }, { approved_count: 0, rejected_count: 0, open_count: 0 });
//             if (statusCounts1.open_count == 0) {
//                 const result = await ApprovalInbox.updateStatus({ id: inboxId, ...data }, userId);
//                 const approvalInbox = await ApprovalInbox.getById(inboxId);
//                 if (approvalInbox) {
//                     let document_id = approvalInbox.document_id;
//                     if (approvalInbox.document_type == "Sales Enquiry") {
//                         await SalesEnquiry.updateParentStatus(document_id, doc_status, userId);
//                     }
//                     else if (approvalInbox.document_type == "Sales Quotation") {
//                         await SalesQuotation.updateParentStatus(document_id, doc_status, userId);
//                     }
//                     else if (approvalInbox.document_type == "Sales Orders") {
//                         await SalesOrder.updateParentStatus(document_id, doc_status, userId);
//                     }

//                     else if (approvalInbox.document_type == "Sales Orders") {
//                         await SalesOrder.updateParentStatus(document_id, doc_status, userId);
//                     }
//                     else if (approvalInbox.document_type == "Sales Delivery") {
//                         await SalesDelivery.updateParentStatus(document_id, doc_status, userId);
//                     }
//                     else if (approvalInbox.document_type == "Return Request") {
//                         await SalesReturnRequest.updateParentStatus(document_id, doc_status, userId);
//                     }
//                     else if (approvalInbox.document_type == "Sales Invoice") {
//                         await SalesInvoice.updateParentStatus(document_id, doc_status, userId);
//                     }
//                     else if (approvalInbox.document_type == "Sales Credit Memo") {
//                         await SalesCredit.updateParentStatus(document_id, doc_status, userId);
//                     }
//                     else if (approvalInbox.document_type == "Purchase Indent") {
//                         await PurchaseIndent.updateParentStatus(document_id, doc_status, userId);
//                     }
//                     else if (approvalInbox.document_type == "Purchase Enquiry") {
//                         await PurchaseEnquiry.updateParentStatus(document_id, doc_status, userId);
//                     }
//                     else if (approvalInbox.document_type == "Purchase Quotation") {
//                         await PurchaseQuotation.updateParentStatus(document_id, doc_status, userId);
//                     }
//                     else if (approvalInbox.document_type == "Purchase Orders") {
//                         await PurchaseOrder.updateParentStatus(document_id, doc_status, userId);
//                     }
//                     else if (approvalInbox.document_type == "Purchase Receipt") {
//                         await PurchaseReceipt.updateParentStatus(document_id, doc_status, userId);
//                     }
//                     else if (approvalInbox.document_type == "Purchase Invoice") {
//                         await PurchaseInvoice.updateParentStatus(document_id, doc_status, userId);
//                     }
//                     else if (approvalInbox.document_type == "Purchase Credit Memo") {
//                         await PurchaseCreditmemo.updateParentStatus(document_id, doc_status, userId);
//                     }
//                 }
//             }



//             const stages = await ApprovalInbox.getAll();
//             res.status(200).json({ status: 'success', message: 'Approval status updated successfully', data: stages });
//         });
//     } catch (error) {
//         console.error(error);
//         res.status(401).json({ status: 'error', message: 'Unauthorized' });
//     }
// };

const updateStatus = async (req, res) => {
    let transaction;
    try {
        await verifyToken(req, res, async () => {
            const inboxId = req.params.id;
            const data = req.body;
            const userId = req.user.id;
            // const pool = await getConnection(req);
            // transaction = new sql.Transaction(pool); // Create a transaction
            // await transaction.begin(); // Start the transaction
            const doc_status = data.status === "Approved" ? "Open" : data.status;

            // Get the approval inbox details
            const authInbox = await ApprovalInbox.getById(inboxId, userId, req);
            console.log("authInbox:", authInbox)
            let stage_id = authInbox.current_stage;
            const { document_type, document_id, template_id } = authInbox;
            console.log(document_type, "--", document_id, "--", template_id, "--", stage_id, "--");

            // Get the current stage setup
            const current_stage = await ApprovalStageSetup.getById(stage_id, req);
            const { no_of_approval, no_of_rejection } = current_stage;
            console.log("no_of_approval--", no_of_approval, "--", "no_of_rejection--", no_of_rejection, "--");
            // Get the current authorizer data
            const authData = await ApprovalInboxAuthorizer.getByParentIdUserId(inboxId, stage_id, userId, req);
            console.log("authData:", authData);
            if (!authData) {
                return res.status(404).json({ status: "error", message: "Authorizer not found" });
            }
            console.log("authData:", authData);
            // Update the current authorizer's status
            const aIAResult = await ApprovalInboxAuthorizer.updateStatus(authData.id, data.status, data.comments, userId, req);

            // Get all authorizer data for the current inbox
            console.log("inboxId:", inboxId);
            console.log("stage_id:", stage_id);
            const authAllData = await ApprovalInboxAuthorizer.getByParentIdStageId(inboxId, stage_id, req);

            //let authAllData = [];
            console.log("authAllData:", authAllData);
            const statusCounts = authAllData.reduce((acc, record) => {
                acc.approved_count += record.status === "Approved" ? 1 : 0;
                acc.rejected_count += record.status === "Rejected" ? 1 : 0;
                acc.open_count += !["Approved", "Rejected"].includes(record.status) ? 1 : 0;
                return acc;
            }, { approved_count: 0, rejected_count: 0, open_count: 0 });

            console.log("approved_count:", statusCounts.approved_count);
            console.log("rejected_count:", statusCounts.rejected_count);
            console.log("open_count:", statusCounts.open_count);
            // Initialize status variables
            let stage_status = 'Pending';
            let overall_status = 'Pending';
            let document_status = 'Pending';

            // Determine the stage status based on approval/rejection counts.
            // Using >= (not ===) so a stage configured for e.g. "any 1 of 2 authorizers"
            // (no_of_approval = 1) completes as soon as that many approvals come in,
            // and isn't skipped if counts ever overshoot the threshold.
            if (no_of_approval > 0 && statusCounts.approved_count >= no_of_approval) {
                stage_status = 'Approved';
            } else if (no_of_rejection > 0 && statusCounts.rejected_count >= no_of_rejection) {
                stage_status = 'Rejected';
            }
            console.log(" stage_status:", stage_status)
            // If the stage status is not pending, update the stage and check the next step
            if (stage_status !== 'Pending') {
                await ApprovalInboxStage.updateStageStatus(inboxId, stage_id, stage_status, userId, req);

                if (stage_status === 'Approved') {
                    //overall_status = "Approved";
                    //document_status = 'Open';

                    // Get the next stage in the template
                    //   const nextStage = await ApprovalTemplateStage.getNextStageByTemplateId(template_id, stage_id);
                    const nextStage = await ApprovalInboxStage.getNextStageByTemplateId(inboxId, template_id, stage_id, req);
                    console.log("nextStage:", nextStage)
                    if (nextStage) {
                        const next_stage_id = nextStage.stage_id;
                        await ApprovalInbox.updateNextStage(inboxId, next_stage_id, userId, req);
                        await ApprovalInboxStage.updateStageStatus(inboxId, next_stage_id, 'Pending', userId, req);

                        // Get authorizers for the next stage and send notifications
                        const next_stage_authorizers = await ApprovalStageAuthorizer.getByStageId(next_stage_id, req);
                        console.log('next_stage_authorizers:', next_stage_authorizers);
                        if (next_stage_authorizers.length > 0) {
                            const authorizerIds = next_stage_authorizers.map(item => item.authorizer_id, req);
                            await ApprovalInboxAuthorizer.insertOrUpdateMultiple(inboxId, next_stage_id, authorizerIds, userId, req);

                            await Promise.all(next_stage_authorizers.map(async (authorizer) => {
                                const msgData = {
                                    "from_id": userId,
                                    "to_id": authorizer.authorizer_id,
                                    "subject": "Request for Document Approval",
                                    "message": `Request for Document Approval in ${document_type}`,
                                    "sender_type": "User",
                                    "message_type": "Approval",
                                    "document_type": "Approval",
                                    "document_ids": inboxId.toString()
                                };
                                try {
                                    await Message.insert(msgData, req);
                                } catch (msgErr) {
                                    console.error("Failed to send message:", msgErr);
                                }
                            }));
                        }
                    } else {
                        // No more stages, finalize the approval process
                        overall_status = "Approved";
                        document_status = 'Open';
                    }

                } else if (stage_status === 'Rejected') {
                    overall_status = "Rejected";
                    document_status = 'Rejected';
                }
            }
            console.log(" overall_status:", overall_status)
            console.log(" document_status:", document_status)
            // Update the approval inbox status if not pending
            if (overall_status !== 'Pending') {
                data.status = overall_status;
                console.log(" data:", data)
                await ApprovalInbox.updateStatus({ id: inboxId, ...data }, userId, req);
            }

            // Update the document status if workflow is completed
            if (document_status !== 'Pending') {
                const approvalInbox = await ApprovalInbox.getById(inboxId, userId, req);
                if (approvalInbox) {
                    const documentTypeMap = {
                        "Sales Enquiry": SalesEnquiry,
                        "Sales Quotation": SalesQuotation,
                        "Sales Orders": SalesOrder,
                        "Sales Delivery": SalesDelivery,
                        "Return Request": SalesReturnRequest,
                        "Sales Invoice": SalesInvoice,
                        "Sales Credit Memo": SalesCredit,
                        "Purchase Indent": PurchaseIndent,
                        "Purchase Enquiry": PurchaseEnquiry,
                        "Purchase Quotation": PurchaseQuotation,
                        "Purchase Orders": PurchaseOrder,
                        "Purchase Receipt": PurchaseReceipt,
                        "Purchase Invoice": PurchaseInvoice,
                        "Purchase Credit Memo": PurchaseCreditmemo,
                        "Maintenance Carried Out": MaintenanceCarriedOut,
                        "Job Transmittal Sheet": JobTransmittal,
                    };

                    const documentModel = documentTypeMap[approvalInbox.document_type];
                    if (documentModel) {

                        if (approvalInbox.document_type == "Sales Orders") {
                            await SalesOrderItems.updateRevisionStatus(document_id, overall_status, userId, req);
                            if (overall_status == "Rejected") {
                                const prevApproved = await SalesOrderItems.getPreviousApprovedRevision(document_id, req);
                                if (prevApproved) {
                                    document_status = "Open";
                                    revision_id = prevApproved?.revision_id;
                                    await documentModel.updateRevisionId(document_id, revision_id, document_status, userId, req)
                                }
                            }
                            else {
                                await documentModel.updateParentStatus(document_id, document_status, userId, req);
                            }
                        }
                        else if (approvalInbox.document_type == "Job Transmittal Sheet") {
                            await JobTransmittalItems.updateRevisionStatus(document_id, overall_status, userId, req);
                            if (overall_status == "Rejected") {
                                const prevApproved = await JobTransmittalItems.getPreviousApprovedRevision(document_id, req);
                                if (prevApproved) {
                                    document_status = "Open";
                                    revision_id = prevApproved?.revision_id;
                                    await documentModel.updateRevisionId(document_id, revision_id, document_status, userId, req)
                                }
                            }
                            else {
                                let approved_status = 'Yes';
                                await documentModel.updateParentApproveStatus(document_id, document_status, userId, approved_status, req);
                            }
                        }
                        else if (approvalInbox.document_type == "Sales Quotation") {
                            if (overall_status == "Rejected") {
                                document_status = "Open";
                            }
                            await documentModel.updateParentStatus(document_id, document_status, userId, req);
                        }
                        else {
                            await documentModel.updateParentStatus(document_id, document_status, userId, req);

                        }
                    }
                }
            }
            //await transaction.rollback();
            //await transaction.commit();
            console.log('Transaction committed successfully.');
            res.status(200).json({
                status: "success",
                message: "Approval status updated successfully"
            });

        });
    } catch (error) {
        console.error("Error updating status:", error);
        res.status(500).json({ status: "error", message: "Failed to update approval status" });
    }
};



async function getStatusCount() {

    let authAllData = await ApprovalInboxAuthorizer.getByParentId(inboxId, req);
    let statusCounts = authAllData.reduce((acc, record) => {
        acc.approved_count += record.status === "Approved" ? 1 : 0;
        acc.rejected_count += record.status === "Rejected" ? 1 : 0;
        acc.open_count += !["Approved", "Rejected"].includes(record.status) ? 1 : 0;
        return acc;
    }, { approved_count: 0, rejected_count: 0, open_count: 0 });
    return statusCounts;
}
// Delete approval stage
const deleteById = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const stageId = req.params.id;
            const result = await ApprovalInbox.deleteById(stageId, req);
            res.status(200).json({ status: 'success', message: 'Approval stage deleted successfully' });
        });
    } catch (error) {
        console.error(error);
        res.status(401).json({ status: 'error', message: 'Unauthorized' });
    }
};

// Get approval stages for dropdowns
const getAllDropDown = async (req, res) => {
    try {
        const stages = await ApprovalInbox.getAllDropDown(req);
        res.status(200).json({ status: 'success', data: stages });
    } catch (error) {
        console.error(error);
        res.status(500).json({ status: 'error', message: 'An unexpected error occurred' });
    }
};


const search = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const dataFilter = req.body;
            const userId = req.user.id;
            console.time('search:sql');
            const approvalInbox = await ApprovalInbox.getAllSearch(dataFilter, userId, req);
            console.timeEnd('search:sql');

            const records = approvalInbox?.records || [];
            // Branch lookup from branch_details (loaded once, not per row)
            let branchMap = {};
            try {
                const branchPool = await getConnection(req);
                const branchResult = await branchPool.request().query(`SELECT id, name AS branch_name FROM branch_details`);
                branchResult.recordset.forEach(b => { branchMap[b.id] = b.branch_name; });
            } catch (branchErr) {
                console.error("Branch lookup failed:", branchErr.message);
            }
            // Cache so the same stage/template/user is fetched only once
            const memo = (fn) => {
                const cache = new Map();
                return (key) => {
                    if (!cache.has(key)) cache.set(key, Promise.resolve(fn(key)));
                    return cache.get(key);
                };
            };
            const getStage = memo(id => ApprovalStageSetup.getById(id, req));
            const getTemplate = memo(id => ApprovalTemplate.getById(id, req));
            const getUser = memo(id => User.getById(id, req));

            const enrichRecord = async (element) => {
                let documents = {};
                const t0 = Date.now();

                try {
                    if (element.document_type == "Maintenance Carried Out") {
                        documents = await MaintenanceCarriedOut.getById(element.document_id, req);

                        element.document_no = documents?.carriedout_no || '';
                        element.document_date = documents?.document_date || '';
                    }
                    else if (element.document_type == "Sales Enquiry") {
                        documents = await SalesEnquiry.getById(element.document_id, req);
                        element.document_no = documents.enquiry_no;
                        element.document_date = documents.enquiry_date;
                    }
                    else if (element.document_type == "Sales Quotation") {
                        documents = await SalesQuotation.getById(element.document_id, req);
                        element.document_no = documents.quotation_no;
                        element.document_date = documents.quotation_date;
                    }
                    else if (element.document_type == "Sales Orders") {
                        documents = await SalesOrder.getById(element.document_id, req);
                        element.document_no = documents.order_no;
                        element.document_date = documents.order_date;
                    }
                    else if (element.document_type == "Sales Delivery") {
                        documents = await SalesDelivery.getById(element.document_id, req);
                        element.document_no = documents.delivery_no;
                        element.document_date = documents.delivery_date;
                    }
                    else if (element.document_type == "Return Request") {
                        documents = await SalesReturnRequest.getById(element.document_id, req);
                        element.document_no = documents.return_no;
                        element.document_date = documents.return_date;
                    }
                    else if (element.document_type == "Sales Invoice") {
                        documents = await SalesInvoice.getById(element.document_id, req);
                        element.document_no = documents.invoice_no;
                        element.document_date = documents.invoice_date;
                    }
                    else if (element.document_type == "Sales Credit Memo") {
                        documents = await SalesCredit.getById(element.document_id, req);
                        element.document_no = documents.credit_no;
                        element.document_date = documents.credit_date;
                    }
                    else if (element.document_type == "Purchase Indent") {
                        documents = await PurchaseIndent.getById(element.document_id, req);
                        element.document_no = documents.indent_no;
                        element.document_date = documents.document_date;
                    }
                    else if (element.document_type == "Purchase Enquiry") {
                        documents = await PurchaseEnquiry.getById(element.document_id, req);
                        element.document_no = documents.enquiry_no;
                        element.document_date = documents.enquiry_date;
                    }
                    else if (element.document_type == "Purchase Quotation") {
                        documents = await PurchaseQuotation.getById(element.document_id, req);
                        element.document_no = documents.quotation_no;
                        element.document_date = documents.quotation_date;
                    }
                    else if (element.document_type == "Purchase Orders") {
                        documents = await PurchaseOrder.getById(element.document_id, req);
                        element.document_no = documents.order_no;
                        element.document_date = documents.order_date;
                    }
                    else if (element.document_type == "Purchase Receipt PO") {
                        documents = await PurchaseReceipt.getById(element.document_id, req);
                        element.document_no = documents.receipt_no;
                        element.document_date = documents.receipt_date;
                    }
                    else if (element.document_type == "Purchase Invoice") {
                        documents = await PurchaseInvoice.getById(element.document_id, req);
                        element.document_no = documents.invoice_no;
                        element.document_date = documents.invoice_date;
                    }
                    else if (element.document_type == "Purchase Credit Memo") {
                        documents = await PurchaseCreditmemo.getById(element.document_id, req);
                        element.document_no = documents.credit_no;
                        element.document_date = documents.credit_date;
                    }
                    else if (element.document_type == "Purchase Return") {
                        documents = await PurchaseReturn.getById(element.document_id, req);
                        element.document_no = documents.return_no;
                        element.document_date = documents.return_date;
                    }
                    else if (element.document_type == "Job Transmittal Sheet") {
                        documents = await JobTransmittal.getById(element.document_id, req);
                        element.document_no = documents.jts_no;
                        element.document_date = documents.document_date;
                    }
                } catch (docErr) {
                    // Linked document missing/deleted - skip its details instead of crashing the server
                    console.warn(`Approval inbox ${element.id}: document not found for ${element.document_type} (id ${element.document_id})`);
                    documents = {};
                    element.document_no = element.document_no || '';
                    element.document_date = element.document_date || '';
                }
                console.log(`doc load ${element.document_type} #${element.document_id}: ${Date.now() - t0}ms`);
                element.posting_date = documents?.posting_date || '';
                element.customer_code = documents?.customer?.code || documents?.vendor?.code || documents?.customer_code || documents?.vendor_code || '';
                element.customer_name = documents?.customer?.name || documents?.vendor?.name || documents?.name || documents?.customer_name || documents?.vendor_name || '';
                element.branch = branchMap[documents?.branch_showroom_id] || branchMap[documents?.branch_id] || documents?.BranchName || documents?.branch_name || '';
                element.sales_employee = String(documents?.SalesEmployeeName || documents?.buyer?.name || documents?.sales_employee_name || documents?.sales_emp_name || '').trim();
                const docTotal = documents?.total ?? documents?.gross_amount;
                element.doc_total = (docTotal !== undefined && docTotal !== null && docTotal !== '') ? Number(docTotal).toFixed(2) : '';
                //console.log("documents:",documents)
                // element.documents = documents;
                const stage = await getStage(element.stage_id);
                element.stage = stage;
                const templates = await getTemplate(element.template_id);
                element.templates = templates;

                const authorizerArray = await ApprovalInboxAuthorizer.getAuthorizerByParentIdStageId(element.id, element.stage_id, req);
                //  const authorizer_id = element.authorizer_id;
                const authorizerIds = authorizerArray.map(item => item.authorizer_id);
                //const authorizer_emp = await User.getEmpNameByIds(authorizerArray);
                // console.log("authorizerIds:",authorizerIds)
                // const authorizerArray = authorizer_id ? authorizer_id.split(',').map(item => item.trim()).map(Number) : [];
                let authorizer = "";
                if (authorizerIds.length > 0) {
                    const authorizer_name = await User.getEmpNameByIds(authorizerIds, req);

                    authorizer = authorizer_name.map(item => item.name).join(',\r\n');;
                }

                element.authorizer = authorizer;

                const authorized_by = await getUser(element.authorized_by);
                if (authorized_by) {
                    element.authorized_by = authorized_by.name;
                }
                const initiator = await getUser(element.created_by);
                if (initiator) {
                    element.initiator = initiator.name;
                }
                element.initiator = initiator.name;

            };

            // Process rows in parallel batches (8 at a time so the DB pool isn't flooded)
            console.time('search:enrich');
            const BATCH = 8;
            for (let i = 0; i < records.length; i += BATCH) {
                await Promise.all(records.slice(i, i + BATCH).map(enrichRecord));
            }
            console.timeEnd('search:enrich');

            // Sort: latest Document Date on top (tie-breaker: latest id first)
            const toTime = (v) => {
                const t = new Date(v).getTime();
                return isNaN(t) ? 0 : t;
            };
            records.sort((a, b) =>
                (toTime(b.document_date) - toTime(a.document_date)) || ((b.id || 0) - (a.id || 0))
            );

            // Apply search on any displayed column (only when a search term is given)
            let matched = records;
            if (dataFilter.search && String(dataFilter.search).trim() !== '') {
                const term = String(dataFilter.search).trim().toLowerCase();
                const searchableKeys = ['document_type', 'document_no', 'customer_code', 'customer_name',
                    'branch', 'document_date', 'posting_date', 'initiator', 'sales_employee', 'doc_total',
                    'status', 'authorized_date', 'comments', 'authorizer'];
                const keys = searchableKeys.includes(dataFilter.search_based_on)
                    ? [dataFilter.search_based_on]
                    : searchableKeys;
                const toText = (v) => v instanceof Date ? v.toISOString().slice(0, 10) : String(v);

                matched = records.filter(r =>
                    keys.some(k => r[k] !== undefined && r[k] !== null && toText(r[k]).toLowerCase().includes(term))
                );
            }

            // Paginate (now done for every request, not only when searching)
            const perPage = dataFilter.perPage || 50;
            const currentPage = dataFilter.currentPage || 1;
            const start = (currentPage - 1) * perPage;
            approvalInbox.records = matched.slice(start, start + perPage);
            approvalInbox.totalRecords = matched.length;
            approvalInbox.totalPages = Math.ceil(matched.length / perPage);
            approvalInbox.currentPage = currentPage;
            approvalInbox.perPage = perPage;

            res.status(200).json({ status: 'success', data: approvalInbox });
        });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
}


const getAuthorizerDetails = async (req, res) => {
    try {
        await verifyToken(req, res, async () => {
            const authData = req.body;
            const userId = req.user.id;
            const inboxAuthorizer = await ApprovalInboxAuthorizer.getAuthorizerDetails(authData.document_type, authData.document_id, req);
            res.status(200).json({ status: 'success', data: inboxAuthorizer });
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ status: 'error', message: 'An unexpected error occurred' });
    }
};

function arrayToStringWithLineBreaks(arr) {
    if (!Array.isArray(arr)) {
        throw new TypeError('The input must be an array.');
    }
    return arr.join('<br>');
}

module.exports = {
    getAll,
    getById,
    addNew,
    updateStatus,
    deleteById,
    getAllDropDown,
    search,
    getAuthorizerDetails
};
