const { promisify } = require('util');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const getConnection = require('../server');
const { customAlphabet } = require('nanoid');
const { ID_LENGTH, ID_ALPHABET, HASH_SALT, COOKIE_JWT } = require('../config');
const nanoid = customAlphabet(ID_ALPHABET, ID_LENGTH);
const { verifyToken } = require('../middleware/authJwt');
const sql = require('mssql');
const PaymentTerm = require('../models/PaymentTerm');
const Employee = require('../models/Employee');
const BusinessPartner = require('../models/BusinessPartner');
const BpProject = require('../models/BpProject');
const BPContactPerson = require('../models/BPContactPerson');
const BusinesspartnerAddress = require('../models/BusinesspartnerAddress');
const PurchaseOrderItems = require('../models/PurchaseOrderItems');
const PurchaseInvoiceItems = require('../models/PurchaseInvoiceItems');
const PurchaseInvoice = require('../models/PurchaseInvoice');
const CostCenter = require('../models/CostCenter');
const UomGroup = require('../models/UomGroup');
const Items = require('../models/Items');
const TaxGroups = require('../models/TaxGroups');
const Files = require('../models/Files');
const Location = require('../models/Location');
const Stocks = require('../models/Stocks');
const WareHouse = require('../models/WareHouse');
const JournalEntry = require('../models/JournalEntry');
const JournalEntryAccounting = require('../models/JournalEntryAccounting');
const FreightCharges = require('../models/FreightCharges');
const PaymentMeans = require('../models/PaymentMeans');
const PmCheckDetails = require('../models/PmCheckDetails');
const PmCreditCardDetails = require('../models/PmCreditCardDetails');
const ChartAccount = require('../models/ChartAccount');
const CompanyDetails = require('../models/CompanyDetails');
const Currency = require('../models/Currency');
const MenuSettings = require('../models/MenuSettings');
const ApprovalTemplate = require('../models/ApprovalTemplate');
const ApprovalInbox = require('../models/ApprovalInbox');
const Message = require('../models/Message');
const ApprovalTemplateStage = require('../models/ApprovalTemplateStage');
const ApprovalInboxStage = require('../models/ApprovalInboxStage');
const ApprovalStageAuthorizer = require('../models/ApprovalStageAuthorizer');
const ApprovalInboxAuthorizer = require('../models/ApprovalInboxAuthorizer');
const UsersBranch = require('../models/UsersBranch');
const PurchaseOrder = require('../models/PurchaseOrder');
const PurchaseReceipt = require('../models/PurchaseReceipt');
const PurchaseReceiptItems = require('../models/PurchaseReceiptItems');
const PurchaseInvoiceDownpayment = require('../models/PurchaseInvoiceDownpayment');
const DocumentNumbering = require('../models/DocumentNumbering');
const PurchaseAdvancepay = require('../models/PurchaseAdvancepay');
const CostProfitCenter = require('../models/CostProfitCenter');
const User = require('../models/User');
const { compareDocumentChanges } = require('../utils/documentAudit');
const document_type = "Purchase Invoice";

const purchaseInvoiceAuditConfig = {
  parentFields: [
    { field: 'invoice_no', label: 'Invoice No' },
    { field: 'status', label: 'Status' },
    { field: 'invoice_date', label: 'Invoice Date' },
    { field: 'posting_date', label: 'Posting Date' },
    { field: 'due_date', label: 'Due Date' },
    { field: 'delivery_date', label: 'Delivery Date' },
    { field: 'bill_date', label: 'Bill Date' },
    { field: 'bill_no', label: 'Bill No' },
    { field: 'vendor_id', label: 'Vendor' },
    { field: 'name', label: 'Vendor Name' },
    { field: 'contact_person_id', label: 'Contact Person' },
    { field: 'vendor_ref_no', label: 'Vendor Ref No' },
    { field: 'payment_term_id', label: 'Payment Terms' },
    { field: 'bp_project_id', label: 'Project' },
    { field: 'sales_emp_id', label: 'Sales Employee' },
    { field: 'owner_id', label: 'Owner' },
    { field: 'location_id', label: 'Warehouse' },
    { field: 'branch_id', label: 'Branch' },
    { field: 'currency_id', label: 'Currency' },
    { field: 'currency_type', label: 'Currency Type' },
    { field: 'exchange_rate', label: 'Exchange Rate', numeric: true },
    { field: 'purchase_type', label: 'Purchase Type' },
    { field: 'mrs_no', label: 'MRS No' },
    { field: 'mrs_date', label: 'MRS Date' },
    { field: 'po_no', label: 'PO No' },
    { field: 'down_payment', label: 'Down Payment', numeric: true },
    { field: 'sub_total', label: 'Subtotal', numeric: true },
    { field: 'discount_percent', label: 'Discount %', numeric: true },
    { field: 'discount', label: 'Discount', numeric: true },
    { field: 'tax', label: 'Tax', numeric: true },
    { field: 'round_off', label: 'Round Off', numeric: true },
    { field: 'freight', label: 'Freight', numeric: true },
    { field: 'freight_tax_amount', label: 'Freight Tax', numeric: true },
    { field: 'gross_amount', label: 'Gross Amount', numeric: true },
    { field: 'total', label: 'Total', numeric: true },
    { field: 'applied_amount', label: 'Applied Amount', numeric: true },
    { field: 'paid_amount', label: 'Paid Amount', numeric: true },
    { field: 'balance_amount', label: 'Balance Amount', numeric: true },
    { field: 'remarks', label: 'Remarks' },
    { field: 'narration', label: 'Narration' },
    { field: 'project_name', label: 'Project Name' }
  ],
  itemFields: [
    { field: 'item_id', label: 'Item' },
    { field: 'item_no', label: 'Item No' },
    { field: 'quantity', label: 'Quantity', numeric: true },
    { field: 'unit_price', label: 'Unit Price', numeric: true },
    { field: 'discount', label: 'Discount', numeric: true },
    { field: 'discount_percent', label: 'Discount %', numeric: true },
    { field: 'tax_code', label: 'Tax Code' },
    { field: 'tax_rate', label: 'Tax Rate', numeric: true },
    { field: 'tax_amount', label: 'Tax Amount', numeric: true },
    { field: 'sub_total', label: 'Subtotal', numeric: true },
    { field: 'total_after_discount', label: 'Total After Discount', numeric: true },
    { field: 'footer_discount', label: 'Footer Discount', numeric: true },
    { field: 'total', label: 'Total', numeric: true },
    { field: 'uom_code', label: 'UOM' },
    { field: 'warehouse_id', label: 'Warehouse' },
    { field: 'inventory_account_id', label: 'Inventory Account' },
    { field: 'cost_center_id', label: 'Cost Center' },
    { field: 'remarks', label: 'Remarks' },
    { field: 'order_id', label: 'Order ID' },
    { field: 'base_type', label: 'Base Type' },
    { field: 'base_id', label: 'Base ID' },
    { field: 'base_line_id', label: 'Base Line ID' },
    { field: 'remaining_qty', label: 'Remaining Quantity', numeric: true },
    { field: 'converted_qty', label: 'Converted Quantity', numeric: true },
    { field: 'converted_uom_id', label: 'Converted UOM' },
    { field: 'warranty_si_no', label: 'Warranty SI No' },
    { field: 'warranty_duration_days', label: 'Warranty Duration', numeric: true },
    { field: 'warranty_expiry_date', label: 'Warranty Expiry Date' }
  ]
};
// const create = async (req, res) => {
//   let transaction;
//   try {
//     await verifyToken(req, res, async () => {
//       const data = req.body;
//       let userId = req.user.id;
//       data.created_by = userId;
//       console.log("data:", data);
//       const pool = await getConnection(req);
//       transaction = new sql.Transaction(pool);
//       await transaction.begin();
//       let exchangeRate = data.exchange_rate || 1;
//       console.log('Starting transaction...');

//       const nextItem = await DocumentNumbering.getByDocIdType(48, null, req);
//       if (nextItem) {
//         data.invoice_no = nextItem;
//       }

//       const id = await PurchaseInvoice.create(data, req, transaction);
//       if (id && data.items) {
//         const result2 = await PurchaseInvoiceItems.insertMultiple(id, data.items, userId, req, transaction);
//       }

//       // ============ FREIGHT CHARGES ============
//       if (data.freight_charges && data.freight_charges.length > 0) {
//         await FreightCharges.insertOrUpdateMultiple("purchase_invoice", id, data.freight_charges, userId, req, transaction);
//       }

//       if (id && data.attachments_list) {
//         const attachments = data.attachments_list;
//         const attachmentIds = attachments.map(attachment => attachment.id);
//         await Files.updateParentId('purchase_invoice', id, attachmentIds, req, transaction);
//       }

//       if (data.advance_payment && data.advance_payment.length > 0) {
//         let advancePay = data.advance_payment.filter(item => item.is_selected).map(item => item);
//         await PurchaseInvoiceDownpayment.insertOrUpdateMultiple(id, advancePay, userId, req, transaction);
//         await PurchaseAdvancepay.updateInvPaymentStatus(advancePay, userId, req, transaction);
//       }

//       if (data.payment_means) {
//         await PaymentMeans.insertOrUpdate("purchase_invoice", id, data.payment_means, userId, req, transaction);
//       }

//       let itemData = data.items;

//       // Determine document type
//       const receiptItem = itemData.some(item => item.base_type === 'purchase_receipt');
//       const orderItem = itemData.some(item => item.base_type === 'Orders');
//       const directItem = itemData.some(item => item.base_type === '' || item.base_type === null);

//       // ============ GET VENDOR DETAILS ============
//       const vendorBP = await BusinessPartner.getById(data.vendor_id, req);
//       const vendorControlAccount = vendorBP?.accounts_receivable_id || null;
//       console.log("vendorBP", vendorBP);

//       // ============ GET THE ACCOUNTS PAYABLE G/L ACCOUNT ============
//       const accountsPayableId = vendorBP?.accounts_payable_id || vendorBP?.accounts_receivable_id || null;
//       console.log("Accounts Payable ID:", accountsPayableId);

//       if (!accountsPayableId) {
//         await transaction.rollback();
//         return res.status(400).json({
//           status: "error",
//           message: "Vendor does not have an Accounts Payable G/L Account configured. Please set up the vendor's accounting settings."
//         });
//       }

//       const next_journal = await JournalEntry.getLastItem(req);
//       const next_journal_no = next_journal ? parseInt(next_journal.journal_no) + 1 : 1;

//       // Calculate totals
//       const subTotal = parseFloat(data.sub_total) || 0;
//       const taxAmount = parseFloat(data.tax) || 0;
//       const freightAmount = parseFloat(data.freight) || 0;
//       const downPayment = parseFloat(data.down_payment) || 0;
//       const roundOff = parseFloat(data.round_off) || 0;

//       // Total invoice amount (what you owe the vendor)
//       const totalInvoiceAmount = subTotal + taxAmount + freightAmount - downPayment + roundOff;

//       const journalData = {
//         journal_no: next_journal_no,
//         posting_date: data.invoice_date,
//         due_date: data.valid_until || data.due_date,
//         document_date: data.invoice_date,
//         remarks: `Purchase Invoice - ${data.name}`,
//         origin: "PI",
//         origin_no: id,
//         trans_no: '',
//         trans_code: '',
//         bp_project_id: data.bp_project_id || null,
//         is_active: 1,
//         ref1: `Journal-Purchase Invoice - ${data.invoice_no}`,
//         ref2: '',
//         ref3: '',
//         total_amount: totalInvoiceAmount,
//         created_by: userId,
//         updated_by: userId,
//         accounting: []
//       };

//       // ============ 1. VENDOR CREDIT ENTRY (ACCOUNTS PAYABLE) ============
//       journalData.accounting.push({
//         gl_account_id: accountsPayableId,
//         debit: null,
//         credit: totalInvoiceAmount,
//         tax_amount: taxAmount,
//         gross_value: totalInvoiceAmount,
//         bas_amount: subTotal,
//         remarks: "vendor-payable",
//         created_by: userId,
//         credit_sc: convertToSupplierCurrency(totalInvoiceAmount, exchangeRate),
//         control_account_id: accountsPayableId
//       });

//       // ============ 2. DOWN PAYMENT (if any) ============
//       if (downPayment > 0) {
//         const dpAccountId = vendorBP?.accounts_downpayment_id;
//         if (!dpAccountId) {
//           await transaction.rollback();
//           return res.status(400).json({
//             status: 'error',
//             message: `Please set Business partner - Down Payment G/L Account.`
//           });
//         }
//         journalData.accounting.push({
//           gl_account_id: dpAccountId,
//           debit: null,
//           credit: downPayment,
//           tax_amount: 0,
//           gross_value: downPayment,
//           bas_amount: downPayment,
//           remarks: "down-payment",
//           created_by: userId,
//           credit_sc: convertToSupplierCurrency(downPayment, exchangeRate),
//           control_account_id: dpAccountId
//         });
//       }

//       // ============ 3. FREIGHT EXPENSE (if any) ============
//       if (freightAmount > 0) {
//         const freightExpenseAccountId = 2194; // Rent Expenses account (or get from freight_setup)

//         journalData.accounting.push({
//           gl_account_id: freightExpenseAccountId,
//           debit: freightAmount,
//           credit: null,
//           tax_amount: 0,
//           gross_value: freightAmount,
//           bas_amount: freightAmount,
//           remarks: "freight-expense",
//           created_by: userId,
//           debit_sc: convertToSupplierCurrency(freightAmount, exchangeRate),
//           control_account_id: freightExpenseAccountId
//         });
//       }

//       // ============ 4. ITEM ENTRIES ============
//       // This array will collect all item-related entries
//       const itemEntries = [];

//       for (const element of data.items) {
//         if (!element.item_id || element.item_id === "") continue;

//         element.created_by = userId;
//         element.invoice_id = id;

//         // Determine debit account
//         let debit_accountId = null;
//         if (receiptItem) {
//           // If from receipt, use allocation account (stock already posted)
//           const allocationAccountId = await getAllocationAccountIdUsingSP(
//             element.item_id,
//             element.warehouse_id,
//             req,
//             transaction,
//           );
//           if (!allocationAccountId) {
//             await transaction.rollback();
//             return res.status(400).json({
//               status: "error",
//               message: `No allocation account is set for item ${element.item_no}. Please configure accounting settings.`,
//             });
//           }
//           debit_accountId = allocationAccountId;
//         } else {
//           // Direct purchase: use expense or inventory account
//           debit_accountId = element.inventory_account_id || element.expense_account_id;
//         }

//         if (!debit_accountId) {
//           console.warn(`No debit account for item ${element.item_no}, skipping...`);
//           continue;
//         }

//         const itemTotal = parseFloat(element.total) || 0;
//         const itemSubTotal = parseFloat(element.sub_total) || 0;
//         const itemTaxAmount = parseFloat(element.tax_amount) || 0;

//         // ============ INVENTORY/EXPENSE DEBIT ============
//         itemEntries.push({
//           gl_account_id: debit_accountId,
//           debit: itemTotal,
//           credit: null,
//           tax_amount: itemTaxAmount,
//           gross_value: itemTotal,
//           bas_amount: itemSubTotal,
//           remarks: `item-${element.item_no}`,
//           created_by: userId,
//           debit_sc: convertToSupplierCurrency(itemTotal, exchangeRate),
//           control_account_id: debit_accountId,
//           cost_head_1_type: element.cost_head_1_type || null,
//           cost_head_1: element.cost_head_1 || null,
//           cost_head_2_type: element.cost_head_2_type || null,
//           cost_head_2: element.cost_head_2 || null,
//           cost_head_3_type: element.cost_head_3_type || null,
//           cost_head_3: element.cost_head_3 || null,
//           cost_head_4_type: element.cost_head_4_type || null,
//           cost_head_4: element.cost_head_4 || null,
//           cost_head_5_type: element.cost_head_5_type || null,
//           cost_head_5: element.cost_head_5 || null,
//         });

//         // ============ ITEM TAX (DEBIT) ============
//         if (element.tax_code && itemTaxAmount > 0) {
//           let taxGroupInfo = await TaxGroups.getByIds([element.tax_code], req);
//           if (taxGroupInfo && taxGroupInfo.length > 0) {
//             const splitTaxAmount = itemTaxAmount / taxGroupInfo.length;
//             for (const taxGroup of taxGroupInfo) {
//               const taxAccountId = taxGroup.purchase_tax_account_id || taxGroup.input_gl_account_id;
//               if (taxAccountId) {
//                 itemEntries.push({
//                   gl_account_id: taxAccountId,
//                   debit: splitTaxAmount,
//                   credit: null,
//                   tax_amount: splitTaxAmount,
//                   gross_value: itemTotal,
//                   bas_amount: itemSubTotal,
//                   remarks: `tax-input-${element.item_no}`,
//                   created_by: userId,
//                   debit_sc: convertToSupplierCurrency(splitTaxAmount, exchangeRate),
//                   control_account_id: taxAccountId,
//                 });
//               }
//             }
//           }
//         }
//       }

//       // ============ 5. FOOTER TAX (DEBIT) - ONLY if no item-level tax exists ============
//       // Check if we have any item tax entries
//       const hasItemTax = itemEntries.some(entry => entry.remarks && entry.remarks.includes('tax-input'));

//       if (taxAmount > 0 && !hasItemTax) {
//         // Get vendor's state for tax determination
//         let stateId = null;
//         let isTamilNadu = false;

//         if (vendorBP?.addresses_json) {
//           try {
//             const addresses = typeof vendorBP.addresses_json === 'string' 
//               ? JSON.parse(vendorBP.addresses_json) 
//               : vendorBP.addresses_json;
//             const billingAddress = addresses?.find(addr => addr.address_type === 'billing_address');
//             stateId = billingAddress?.state?.id || null;
//             isTamilNadu = stateId === 33;
//           } catch (e) {
//             console.warn('Error parsing vendor addresses:', e);
//           }
//         }

//         // Determine tax code based on state
//         let taxCodeId = isTamilNadu ? 3 : 7; // 3 = SGST+CGST, 7 = IGST
//         let taxGroupInfo = await TaxGroups.getByIds([taxCodeId], req);

//         if (!taxGroupInfo || taxGroupInfo.length === 0) {
//           // Fallback to first tax code from items
//           const distinctTaxCodes = [...new Set(data.items.map(item => item.tax_code).filter(Boolean))];
//           if (distinctTaxCodes.length > 0) {
//             taxGroupInfo = await TaxGroups.getByIds(distinctTaxCodes, req);
//           }
//         }

//         if (taxGroupInfo && taxGroupInfo.length > 0) {
//           const splitTaxAmount = taxAmount / taxGroupInfo.length;
//           for (const taxGroup of taxGroupInfo) {
//             const taxAccountId = taxGroup.purchase_tax_account_id || taxGroup.input_gl_account_id;
//             if (taxAccountId) {
//               itemEntries.push({
//                 gl_account_id: taxAccountId,
//                 debit: splitTaxAmount,
//                 credit: null,
//                 tax_amount: splitTaxAmount,
//                 gross_value: splitTaxAmount,
//                 bas_amount: splitTaxAmount,
//                 remarks: `footer-tax-input`,
//                 created_by: userId,
//                 debit_sc: convertToSupplierCurrency(splitTaxAmount, exchangeRate),
//                 control_account_id: taxAccountId
//               });
//             }
//           }
//         }
//       }

//       // ============ GROUP ALL ITEM ENTRIES ============
//       let groupedItemEntries = groupByGLAccount(itemEntries);
//       journalData.accounting.push(...Array.from(groupedItemEntries.values()));

//       // ============ STOCK POSTING (Only for Direct Invoice) ============
//       const hasDirectItems = data.items.some(item => 
//         !item.base_type || item.base_type === '' || item.base_type === null
//       );

//       const allItemsFromReceipt = data.items.every(item => 
//         (item.item_id === '' || item.item_id === null) || 
//         item.base_type === 'purchase_receipt'
//       );

//       if (hasDirectItems && !allItemsFromReceipt) {
//         const itemsToProcess = data.items.filter(item => {
//           if (item.base_type === 'purchase_receipt') {
//             return false;
//           }
//           return item.item_id && item.item_id !== '';
//         });

//         if (itemsToProcess.length > 0) {
//           const stockItemArr = itemsToProcess
//             .filter(item => item.item_id)
//             .map(item => ({
//               bp_id: data.vendor_id,
//               bp_name: data.name,
//               item_id: item.item_id,
//               warehouse_id: item.warehouse_id,
//               bin_id: item.bin_id || null,
//               document_date: data.invoice_date || data.delivery_date || new Date(),
//               document_due_date: data.delivery_date || data.invoice_date || new Date(),
//               posting_date: data.posting_date || data.invoice_date || new Date(),
//               document_type: 'purchase_invoice',
//               document_id: id,
//               document_no: data.invoice_no,
//               in_qty: parseFloat(item.quantity) || 0,
//               stock_price: parseFloat(item.unit_price) || 0,
//               created_by: userId
//             }));

//           if (stockItemArr.length > 0) {
//             await Stocks.insertMultiple(stockItemArr, userId, req, transaction);
//           }
//         }
//       }

//       // ============ UPDATE ORDER/RECEIPT STATUS ============
//       if (orderItem) {
//         await PurchaseOrderItems.updateStatus(data.items, userId, req, transaction);
//       } else if (receiptItem) {
//         await PurchaseReceiptItems.updateStatus(data.items, userId, req, transaction);
//       }

//       // ============ VALIDATE JOURNAL BALANCE ============
//       const sum_of_credit = journalData.accounting.reduce((sum, item) => {
//         return sum + (Number(item.credit) || 0);
//       }, 0);

//       const sum_of_debit = journalData.accounting.reduce((sum, item) => {
//         return sum + (Number(item.debit) || 0);
//       }, 0);

//       console.log("========== JOURNAL BALANCE ==========");
//       console.log("Total Debits:", sum_of_debit.toFixed(3));
//       console.log("Total Credits:", sum_of_credit.toFixed(3));
//       console.log("Journal Entries:", JSON.stringify(journalData.accounting, null, 2));
//       console.log("=====================================");

//       const isBalanced = Math.abs(sum_of_credit - sum_of_debit) < 0.01;
//       if (!isBalanced) {
//         await transaction.rollback();
//         return res.status(400).json({
//           status: 'error',
//           message: `Journal entry unbalanced. Credits (${sum_of_credit.toFixed(3)}) ≠ Debits (${sum_of_debit.toFixed(3)}).`
//         });
//       }

//       // ============ CREATE JOURNAL ENTRY ============
//       const journalId = await JournalEntry.create(journalData, req, transaction);
//       if (journalId) {
//         await JournalEntryAccounting.insertMultiple(journalId, journalData.accounting, userId, req, transaction);
//         await PurchaseInvoice.updateJournalId(id, journalId, userId, req, transaction);
//       }

//       // ============ APPROVAL WORKFLOW ============
//       const document_type = "Purchase Invoice";
//       const menu_id = await MenuSettings.getIdByName(document_type, req);
//       const approvalDetails = await ApprovalTemplate.getApprovalDetails(userId, menu_id, req);

//       if (approvalDetails) {
//         const approvalData = {
//           document_type: document_type,
//           document_id: id,
//           template_id: approvalDetails.template_id,
//           authorizer_id: approvalDetails.authorizer_ids,
//           created_by: userId
//         };

//         const authorizer_ids = approvalDetails.authorizer_ids.split(",");
//         const stage_data = await ApprovalTemplateStage.getByTemplateId(approvalDetails.template_id, req);
//         console.log("stage_data:", stage_data);

//         if (stage_data && stage_data.length > 0) {
//           approvalData.stage_id = stage_data[0].stage_id;
//           const approvalInbox = await ApprovalInbox.insertOrUpdate(approvalData, userId, req, transaction);

//           if (approvalInbox) {
//             const document_ids = approvalInbox.id.toString();

//             await ApprovalInboxStage.insertOrUpdateMultiple(
//               approvalInbox.id, 
//               stage_data, 
//               userId, 
//               req, 
//               transaction
//             );

//             const first_stage = stage_data[0];
//             const stage_authorizer = await ApprovalStageAuthorizer.getByStageId(first_stage.stage_id, req);
//             console.log("stage_authorizer:", stage_authorizer);

//             if (stage_authorizer.length > 0) {
//               const authorizerIds = stage_authorizer.map(item => item.authorizer_id);
//               await ApprovalInboxAuthorizer.insertOrUpdateMultiple(
//                 approvalInbox.id, 
//                 first_stage.stage_id, 
//                 authorizerIds, 
//                 userId, 
//                 req, 
//                 transaction
//               );

//               for (let index = 0; index < stage_authorizer.length; index++) {
//                 const element = stage_authorizer[index];
//                 const msgData = {
//                   "from_id": userId,
//                   "to_id": element.authorizer_id,
//                   "subject": "Request for Document Approval ",
//                   "message": "Request for Document Approval in " + document_type,
//                   "sender_type": "User",
//                   "message_type": "Approval",
//                   "document_type": "Approval",
//                   "document_ids": document_ids
//                 };
//                 await Message.insert(msgData, req, transaction);
//               }
//             }
//           }
//         }
//         await PurchaseInvoice.updateParentStatus(id, 'Pending', userId, req, transaction);
//       }

//       // ============ UPDATE DOCUMENT NUMBERING ============
//       if (id) {
//         await DocumentNumbering.updateNextNo(48, null, req, transaction);
//       }

//       await transaction.commit();
//       console.log('Transaction committed successfully.');
//       const result1 = await getAllSearchDetails(req);

//       res.status(201).json({ 
//         status: 'success', 
//         message: 'Purchase Invoice created successfully', 
//         data: result1 
//       });
//     });
//   } catch (error) {
//     if (transaction) {
//       await transaction.rollback();
//       console.log('Transaction rolled back due to error:', error);
//     }
//     return res.status(500).json({ 
//       status: 'error', 
//       message: error.message || "Internal Server Error" 
//     });
//   }
// };

// Company-wise freight expense accounts (from Freight Setup master).
// Returns null (=> old single account 2194 is used) when it cannot map safely.
async function getFreightExpenseLines(data, freightAmount, req) {
  try {
    const lines = (data.freight_charges || []).filter(l => l.freight_id && parseFloat(l.net_amount) > 0);
    if (!data.branch_id || lines.length === 0) return null;

    const sumNet = lines.reduce((s, l) => s + (parseFloat(l.net_amount) || 0), 0);
    if (Math.abs(sumNet - freightAmount) >= 0.01) {
      console.warn('FREIGHT MAP SKIPPED: line total', sumNet, 'does not match data.freight', freightAmount);
      return null;
    }

    const pool = await getConnection(req);
    const grouped = new Map();
    for (const l of lines) {
      const r = await pool.request()
        .input('branch_id', sql.Int, data.branch_id)
        .input('freight_id', sql.Int, l.freight_id)
        .query(`
          SELECT TOP 1 expense_account_id
          FROM freight_setup_company_account
          WHERE branch_id = @branch_id AND freight_id = @freight_id AND is_active = 1
        `);
      const accountId = r.recordset[0]?.expense_account_id;
      if (!accountId) {
        return { error: `Expense account is not set for freight "${l.freight_name || l.freight_id}" for the selected company. Please set it in Freight Setup.` };
      }
      grouped.set(accountId, (grouped.get(accountId) || 0) + (parseFloat(l.net_amount) || 0));
    }
    return Array.from(grouped, ([account_id, amount]) => ({ account_id, amount }));
  } catch (err) {
    console.error('Error in getFreightExpenseLines:', err);
    return null;
  }
}

// Helper function to get local currency from settings
async function getLocalCurrencyId(req) {
  try {
    const pool = await getConnection(req);
    const result = await pool.request()
      .query(`SELECT current_value FROM settings WHERE id = 3`);
    return result.recordset[0]?.current_value ? parseInt(result.recordset[0].current_value) : 9;
  } catch (err) {
    console.error('Error fetching local currency:', err);
    return 9;
  }
}

// Helper function to get exchange rate
async function getExchangeRate(currencyId, req, transaction) {
  try {
    const pool = await getConnection(req);
    let request = transaction ? new sql.Request(transaction) : pool.request();

    const result = await request
      .input('currencyId', sql.Int, currencyId)
      .query(`
                SELECT TOP 1 exchange_rate 
                FROM exchange_rate 
                WHERE currency_id = @currencyId 
                ORDER BY created_at DESC
            `);

    if (result.recordset.length > 0) {
      return parseFloat(result.recordset[0].exchange_rate);
    }
    return 1;
  } catch (err) {
    console.error('Error fetching exchange rate:', err);
    return 1;
  }
}

const create = async (req, res) => {
  let transaction;
  try {
    await verifyToken(req, res, async () => {
      const data = req.body;
      let userId = req.user.id;
      data.created_by = userId;
      console.log("data:", data);

      const pool = await getConnection(req);
      transaction = new sql.Transaction(pool);
      await transaction.begin();

      // ============ FOREIGN CURRENCY HANDLING ============
      // Get local currency ID from settings
      const localCurrencyId = await getLocalCurrencyId(req);
      const documentCurrencyId = data.currency_id || localCurrencyId;
      const isForeignCurrency = documentCurrencyId !== localCurrencyId;

      // Get exchange rate if foreign currency
      let exchangeRate = 1;
      if (isForeignCurrency) {
        // FIRST: Use exchange rate from frontend (user entered it)
        if (data.exchange_rate && parseFloat(data.exchange_rate) > 0) {
          exchangeRate = parseFloat(data.exchange_rate);
          console.log("Using exchange rate from frontend:", exchangeRate);
        } else {
          // SECOND: Fallback to database
          exchangeRate = await getExchangeRate(documentCurrencyId, req, transaction);
          console.log("Using exchange rate from database:", exchangeRate);
          if (!exchangeRate || exchangeRate === 1) {
            exchangeRate = 1;
          }
        }
      } else {
        exchangeRate = data.exchange_rate || 1;
      }

      console.log("Final Exchange Rate:", exchangeRate);

      // ============ CALCULATE TOTALS ============
      const subTotal = parseFloat(data.sub_total) || 0;
      const discountAmount = parseFloat(data.discount) || 0;
      const taxAmount = parseFloat(data.tax) || 0;
      const freightAmount = parseFloat(data.freight) || 0;
      const downPayment = parseFloat(data.down_payment) || 0;
      const roundOff = parseFloat(data.round_off) || 0;

      // Total invoice amount (what you owe the vendor)
      const totalInvoiceAmount = subTotal - discountAmount + taxAmount + freightAmount - downPayment + roundOff;

      console.log("Total Invoice Amount (FC):", totalInvoiceAmount);
      const _itemsTotalSum = (data.items || []).filter(i => i.item_id).reduce((s, i) => s + (parseFloat(i.total) || 0), 0);
      const _itemsSubSum = (data.items || []).filter(i => i.item_id).reduce((s, i) => s + (parseFloat(i.sub_total) || 0), 0);
      console.log("PI CHECK:", { header_sub_total: data.sub_total, header_total: data.total, header_gross: data.gross_amount, itemsTotalSum: _itemsTotalSum, itemsSubTotalSum: _itemsSubSum, discount: data.discount, tax: data.tax, freight: data.freight, round_off: data.round_off });
      console.log("Total Invoice Amount (LC):", totalInvoiceAmount * exchangeRate);
      console.log("Local Currency ID:", localCurrencyId);
      console.log("Document Currency ID:", documentCurrencyId);
      console.log("Is Foreign Currency:", isForeignCurrency);

      const nextItem = await DocumentNumbering.getByDocIdType(48, null, req);
      if (nextItem) {
        data.invoice_no = nextItem;
      }

      const id = await PurchaseInvoice.create(data, req, transaction);
      if (id && data.items) {
        const result2 = await PurchaseInvoiceItems.insertMultiple(id, data.items, userId, req, transaction);
      }

      // ============ FREIGHT CHARGES ============
      if (data.freight_charges && data.freight_charges.length > 0) {
        await FreightCharges.insertOrUpdateMultiple("purchase_invoice", id, data.freight_charges, userId, req, transaction);
      }

      if (id && data.attachments_list) {
        const attachments = data.attachments_list;
        const attachmentIds = attachments.map(attachment => attachment.id);
        await Files.updateParentId('purchase_invoice', id, attachmentIds, req, transaction);
      }

      if (data.advance_payment && data.advance_payment.length > 0) {
        let advancePay = data.advance_payment.filter(item => item.is_selected).map(item => item);
        await PurchaseInvoiceDownpayment.insertOrUpdateMultiple(id, advancePay, userId, req, transaction);
        await PurchaseAdvancepay.updateInvPaymentStatus(advancePay, userId, req, transaction);
      }

      if (data.payment_means) {
        await PaymentMeans.insertOrUpdate("purchase_invoice", id, data.payment_means, userId, req, transaction);
      }

      let itemData = data.items;

      // Determine document type
      const receiptItem = itemData.some(item => item.base_type === 'purchase_receipt');
      const orderItem = itemData.some(item => item.base_type === 'Orders');
      const directItem = itemData.some(item => item.base_type === '' || item.base_type === null);

      // ============ GET VENDOR DETAILS ============
      const vendorBP = await BusinessPartner.getById(data.vendor_id, req);
      const vendorControlAccount = vendorBP?.accounts_receivable_id || null;
      console.log("vendorBP", vendorBP);

      // ============ GET THE ACCOUNTS PAYABLE G/L ACCOUNT ============
      const accountsPayableId = vendorBP?.accounts_payable_id || vendorBP?.accounts_receivable_id || null;
      console.log("Accounts Payable ID:", accountsPayableId);

      if (!accountsPayableId) {
        await transaction.rollback();
        return res.status(201).json({
          status: "error",
          message: "Vendor does not have an Accounts Payable G/L Account configured. Please set up the vendor's accounting settings."
        });
      }

      const next_journal = await JournalEntry.getLastItem(req);
      const next_journal_no = next_journal ? parseInt(next_journal.journal_no) + 1 : 1;

      const journalData = {
        journal_no: next_journal_no,
        posting_date: data.invoice_date,
        due_date: data.valid_until || data.due_date,
        document_date: data.invoice_date,
        remarks: `Purchase Invoice - ${data.name}`,
        origin: "PI",
        origin_no: id,
        trans_no: '',
        trans_code: '',
        bp_project_id: data.bp_project_id || null,
        is_active: 1,
        ref1: `Journal-Purchase Invoice - ${data.invoice_no}`,
        ref2: '',
        ref3: '',
        total_amount: totalInvoiceAmount,
        created_by: userId,
        updated_by: userId,
        accounting: []
      };

      const aggregatedAccounts = new Map();

      // ============ 1. VENDOR CREDIT ENTRY (ACCOUNTS PAYABLE) ============
      // Calculate amounts with conversion
      let amountLC, amountFC;
      if (isForeignCurrency) {
        amountFC = totalInvoiceAmount;
        amountLC = totalInvoiceAmount * exchangeRate;
      } else {
        amountLC = totalInvoiceAmount;
        amountFC = null;
      }

      // const vendorKey = `credit_${accountsPayableId}`;
      // aggregatedAccounts.set(vendorKey, {
      //   gl_account_id: accountsPayableId,
      //   debit: null,
      //   credit: amountLC,  // LC value
      const vendorKey = `credit_${accountsPayableId}`;
      aggregatedAccounts.set(vendorKey, {
        gl_account_id: data.vendor_id,
        debit: null,
        credit: amountLC,  // LC value
        tax_amount: isForeignCurrency ? taxAmount * exchangeRate : taxAmount,
        gross_value: amountLC,
        bas_amount: isForeignCurrency ? subTotal * exchangeRate : subTotal,
        remarks: "vendor-payable",
        created_by: userId,
        credit_sc: isForeignCurrency ? amountFC : amountLC,
        control_account_id: accountsPayableId,
        lc_currency_id: localCurrencyId,
        sc_currency_id: documentCurrencyId,
        ...(isForeignCurrency && { credit_fc: amountFC })
      });

      // ============ 2. DOWN PAYMENT (if any) ============
      if (downPayment > 0) {
        const dpAccountId = vendorBP?.accounts_downpayment_id;
        if (!dpAccountId) {
          await transaction.rollback();
          return res.status(400).json({
            status: 'error',
            message: `Please set Business partner - Down Payment G/L Account.`
          });
        }

        let dpLC, dpFC;
        if (isForeignCurrency) {
          dpFC = downPayment;
          dpLC = downPayment * exchangeRate;
        } else {
          dpLC = downPayment;
          dpFC = null;
        }

        const dpKey = `credit_${dpAccountId}`;
        aggregatedAccounts.set(dpKey, {
          gl_account_id: dpAccountId,
          debit: null,
          credit: dpLC,
          tax_amount: 0,
          gross_value: dpLC,
          bas_amount: dpLC,
          remarks: "down-payment",
          created_by: userId,
          // credit_sc: dpLC,
          credit_sc: isForeignCurrency ? dpFC : dpLC,
          control_account_id: dpAccountId,
          lc_currency_id: localCurrencyId,
          sc_currency_id: documentCurrencyId,
          ...(isForeignCurrency && { credit_fc: dpFC })
        });
      }

      // ============ 3. FREIGHT EXPENSE (if any) ============
      if (freightAmount > 0) {
        const freightMap = await getFreightExpenseLines(data, freightAmount, req);
        if (freightMap && freightMap.error) {
          await transaction.rollback();
          return res.status(201).json({ status: 'error', message: freightMap.error });
        }
        const freightLines = freightMap || [{ account_id: 2194, amount: freightAmount }];

        for (const fLine of freightLines) {
          const freightExpenseAccountId = fLine.account_id;

          let freightLC, freightFC;
          if (isForeignCurrency) {
            freightFC = fLine.amount;
            freightLC = fLine.amount * exchangeRate;
          } else {
            freightLC = fLine.amount;
            freightFC = null;
          }

          const freightKey = `debit_${freightExpenseAccountId}`;
          aggregatedAccounts.set(freightKey, {
            gl_account_id: freightExpenseAccountId,
            debit: freightLC,
            credit: null,
            tax_amount: 0,
            gross_value: freightLC,
            bas_amount: freightLC,
            remarks: "freight-expense",
            created_by: userId,
            debit_sc: isForeignCurrency ? freightFC : freightLC,
            control_account_id: freightExpenseAccountId,
            lc_currency_id: localCurrencyId,
            sc_currency_id: documentCurrencyId,
            ...(isForeignCurrency && { debit_fc: freightFC })
          });
        }
      }

      // ============ 4. ROUND OFF (if any) ============
      if (roundOff !== 0) {
        const roundOffAccountId = 2316; // Round Off Expenses account

        let roundOffLC, roundOffFC;
        if (isForeignCurrency) {
          roundOffFC = roundOff;
          roundOffLC = roundOff * exchangeRate;
        } else {
          roundOffLC = roundOff;
          roundOffFC = null;
        }

        // Round off can be positive (expense/debit) or negative (income/credit)
        const isDebit = roundOff > 0;
        const roundOffKey = `${isDebit ? 'debit' : 'credit'}_${roundOffAccountId}`;

        aggregatedAccounts.set(roundOffKey, {
          gl_account_id: roundOffAccountId,
          debit: isDebit ? roundOffLC : null,
          credit: isDebit ? null : Math.abs(roundOffLC),
          tax_amount: 0,
          gross_value: Math.abs(roundOffLC),
          bas_amount: Math.abs(roundOffLC),
          remarks: "round-off",
          created_by: userId,
          // debit_sc: isDebit ? roundOffLC : null,
          // credit_sc: isDebit ? null : Math.abs(roundOffLC),
          debit_sc: isDebit ? (isForeignCurrency ? roundOffFC : roundOffLC) : null,
          credit_sc: isDebit ? null : (isForeignCurrency ? Math.abs(roundOffFC) : Math.abs(roundOffLC)),
          control_account_id: roundOffAccountId,
          lc_currency_id: localCurrencyId,
          sc_currency_id: documentCurrencyId,
          ...(isForeignCurrency && {
            [isDebit ? 'debit_fc' : 'credit_fc']: Math.abs(roundOffFC)
          })
        });
      }

      // ============ 4. ITEM ENTRIES ============
      for (const element of data.items) {
        if (!element.item_id || element.item_id === "") continue;

        element.created_by = userId;
        element.invoice_id = id;

        // Determine debit account
        let debit_accountId = null;
        if (receiptItem) {
          const allocationAccountId = await getAllocationAccountIdUsingSP(
            element.item_id,
            element.warehouse_id,
            req,
            transaction,
          );
          if (!allocationAccountId) {
            await transaction.rollback();
            return res.status(201).json({
              status: "error",
              message: `No allocation account is set for item ${element.item_no}. Please configure accounting settings.`,
            });
          }
          debit_accountId = allocationAccountId;
        } else {
          debit_accountId = element.inventory_account_id || element.expense_account_id;
        }

        if (!debit_accountId) {
          console.warn(`No debit account for item ${element.item_no}, skipping...`);
          continue;
        }

        const itemTotal = parseFloat(element.total) || 0;
        const itemSubTotal = parseFloat(element.sub_total) || 0;
        const itemTaxAmount = parseFloat(element.tax_amount) || 0;

        // Calculate amounts with conversion
        let itemLC, itemFC, subTotalLC, subTotalFC, taxLC, taxFC;
        if (isForeignCurrency) {
          itemFC = itemTotal;
          itemLC = itemTotal * exchangeRate;
          subTotalFC = itemSubTotal;
          subTotalLC = itemSubTotal * exchangeRate;
          taxFC = itemTaxAmount;
          taxLC = itemTaxAmount * exchangeRate;
        } else {
          itemLC = itemTotal;
          itemFC = null;
          subTotalLC = itemSubTotal;
          subTotalFC = null;
          taxLC = itemTaxAmount;
          taxFC = null;
        }

        // Get cost/profit center details
        const [
          cost_head_type_1,
          cost_head_type_2,
          cost_head_type_3,
          cost_head_type_4,
          cost_head_type_5,
        ] = await Promise.all([
          CostProfitCenter.getTypeById(element.cost_head_1_type, element.cost_head_1, req),
          CostProfitCenter.getTypeById(element.cost_head_2_type, element.cost_head_2, req),
          CostProfitCenter.getTypeById(element.cost_head_3_type, element.cost_head_3, req),
          CostProfitCenter.getTypeById(element.cost_head_4_type, element.cost_head_4, req),
          CostProfitCenter.getTypeById(element.cost_head_5_type, element.cost_head_5, req),
        ]);

        const heads = [
          [element.cost_head_1_type, element.cost_head_1, cost_head_type_1],
          [element.cost_head_2_type, element.cost_head_2, cost_head_type_2],
          [element.cost_head_3_type, element.cost_head_3, cost_head_type_3],
          [element.cost_head_4_type, element.cost_head_4, cost_head_type_4],
          [element.cost_head_5_type, element.cost_head_5, cost_head_type_5],
        ];

        const debitHeads = heads.map(([type, head, obj]) => {
          return (obj.cost_type === "Cost Center" || obj.cost_type === "Both")
            ? { type, head }
            : { type: null, head: null };
        });

        // ============ INVENTORY/EXPENSE DEBIT ============
        const debitKey = `debit_${debit_accountId}`;
        const existingDebit = aggregatedAccounts.get(debitKey);

        if (existingDebit) {
          existingDebit.debit += itemLC;
          existingDebit.debit_sc += itemLC;
          existingDebit.tax_amount += taxLC;
          existingDebit.gross_value += itemLC;
          existingDebit.bas_amount += subTotalLC;
          if (isForeignCurrency) {
            existingDebit.debit_fc = (existingDebit.debit_fc || 0) + itemFC;
          }
        } else {
          const debitEntry = {
            gl_account_id: debit_accountId,
            debit: itemLC,
            credit: null,
            tax_amount: taxLC,
            gross_value: itemLC,
            bas_amount: subTotalLC,
            remarks: `item-${element.item_no}`,
            created_by: userId,
            // debit_sc: itemLC,
            debit_sc: isForeignCurrency ? itemFC : itemLC,
            control_account_id: debit_accountId,
            lc_currency_id: localCurrencyId,
            sc_currency_id: documentCurrencyId,
            cost_head_1_type: debitHeads[0].type,
            cost_head_1: debitHeads[0].head,
            cost_head_2_type: debitHeads[1].type,
            cost_head_2: debitHeads[1].head,
            cost_head_3_type: debitHeads[2].type,
            cost_head_3: debitHeads[2].head,
            cost_head_4_type: debitHeads[3].type,
            cost_head_4: debitHeads[3].head,
            cost_head_5_type: debitHeads[4].type,
            cost_head_5: debitHeads[4].head,
          };
          if (isForeignCurrency) {
            debitEntry.debit_fc = itemFC;
          }
          aggregatedAccounts.set(debitKey, debitEntry);
        }

        // ============ ITEM TAX (DEBIT) ============
        if (element.tax_code && itemTaxAmount > 0) {
          let taxGroupInfo = await TaxGroups.getByIds([element.tax_code], req);
          if (taxGroupInfo && taxGroupInfo.length > 0) {
            const splitTaxAmount = itemTaxAmount / taxGroupInfo.length;
            const splitTaxLC = isForeignCurrency ? splitTaxAmount * exchangeRate : splitTaxAmount;
            const splitTaxFC = isForeignCurrency ? splitTaxAmount : null;

            for (const taxGroup of taxGroupInfo) {
              const taxAccountId = taxGroup.purchase_tax_account_id || taxGroup.input_gl_account_id;
              if (taxAccountId) {
                const taxKey = `debit_${taxAccountId}`;
                const existingTax = aggregatedAccounts.get(taxKey);

                if (existingTax) {
                  existingTax.debit += splitTaxLC;
                  existingTax.debit_sc += splitTaxLC;
                  existingTax.tax_amount += splitTaxLC;
                  existingTax.gross_value += itemLC;
                  existingTax.bas_amount += subTotalLC;
                  if (isForeignCurrency) {
                    existingTax.debit_fc = (existingTax.debit_fc || 0) + splitTaxFC;
                  }
                } else {
                  const taxEntry = {
                    gl_account_id: taxAccountId,
                    debit: splitTaxLC,
                    credit: null,
                    tax_amount: splitTaxLC,
                    gross_value: itemLC,
                    bas_amount: subTotalLC,
                    remarks: `tax-input-${element.item_no}`,
                    created_by: userId,
                    // debit_sc: splitTaxLC,
                    debit_sc: isForeignCurrency ? splitTaxFC : splitTaxLC,
                    control_account_id: taxAccountId,
                    lc_currency_id: localCurrencyId,
                    sc_currency_id: documentCurrencyId,
                  };
                  if (isForeignCurrency) {
                    taxEntry.debit_fc = splitTaxFC;
                  }
                  aggregatedAccounts.set(taxKey, taxEntry);
                }
              }
            }
          }
        }
      }

      // ============ 5. FOOTER TAX (DEBIT) ============


      if (taxAmount > 0) {
        // Get vendor's billing address from database using BusinesspartnerAddress model
        const vendorBillingAddresses = await BusinesspartnerAddress.getByBpId(
          data.vendor_id,
          'billing_address',
          req
        );

        console.log("vendorBillingAddresses from DB:", vendorBillingAddresses);

        // Get the primary/default billing address
        const billingAddress = vendorBillingAddresses && vendorBillingAddresses.length > 0
          ? vendorBillingAddresses.find(addr => addr.is_default === 1) || vendorBillingAddresses[0]
          : null;

        console.log("billingAddress from DB:", billingAddress);

        // Get state details from the address
        let stateId = null;
        let stateName = null;

        if (billingAddress) {
          stateId = billingAddress.state_id;
          stateName = billingAddress.state_name;
          console.log(`State from DB - ID: ${stateId}, Name: ${stateName}`);
        }

        // Check if vendor is from Tamil Nadu (state_id = 33 for Tamil Nadu)
        const isTamilNadu = stateId === 33 ||
          stateName?.toLowerCase() === 'tamilnadu' ||
          stateName?.toLowerCase() === 'tamil nadu';

        console.log("isTamilNadu:", isTamilNadu, "State ID:", stateId);

        // Determine which tax code to use
        // For Tamil Nadu: use tax_code = 3 (SGST + CGST) - Intra-state
        // For Other States: use tax_code = 7 (IGST) - Inter-state
        let taxCodeId = null;
        if (isTamilNadu) {
          taxCodeId = 3; // SGST + CGST for intra-state (within Tamil Nadu)
          console.log('Vendor is from Tamil Nadu - Using SGST+CGST (tax_code: 3)');
        } else {
          taxCodeId = 7; // IGST for inter-state (outside Tamil Nadu)
          console.log('Vendor is from Other State - Using IGST (tax_code: 7)');
        }

        // Get tax groups for the determined tax code
        let taxGroupInfo = null;
        if (taxCodeId) {
          taxGroupInfo = await TaxGroups.getByIds([taxCodeId], req);
          console.log(`Tax group info for footer tax (tax_code: ${taxCodeId}):`, taxGroupInfo);
        }

        // If no tax groups found with the determined tax code, try fallback
        if (!taxGroupInfo || taxGroupInfo.length === 0) {
          // Try to get from items as fallback
          for (const element of data.items) {
            if (element.tax_code) {
              taxGroupInfo = await TaxGroups.getByIds([element.tax_code], req);
              console.log("Tax group info from items (fallback):", taxGroupInfo);
              if (taxGroupInfo && taxGroupInfo.length > 0) {
                break;
              }
            }
          }
        }

        // If still no tax groups, try from distinctTaxCodes
        if (!taxGroupInfo || taxGroupInfo.length === 0) {
          const distinctTaxCodes = [...new Set(data.items.map(item => item.tax_code).filter(Boolean))];
          if (distinctTaxCodes.length > 0) {
            taxGroupInfo = await TaxGroups.getByIds(distinctTaxCodes, req);
            console.log("Tax group info from distinct codes (fallback):", taxGroupInfo);
          }
        }

        if (taxGroupInfo && taxGroupInfo.length > 0) {
          // Split the tax amount equally among all tax groups
          const numberOfTaxGroups = taxGroupInfo.length;
          const splitTaxAmount = taxAmount / numberOfTaxGroups;
          const splitTaxLC = isForeignCurrency ? splitTaxAmount * exchangeRate : splitTaxAmount;
          const splitTaxFC = isForeignCurrency ? splitTaxAmount : null;

          console.log(`Splitting footer tax ${taxAmount} among ${numberOfTaxGroups} tax groups:`, {
            numberOfTaxGroups,
            splitTaxAmount,
            isTamilNadu,
            taxCodeId,
            stateId,
            stateName
          });

          for (const taxGroup of taxGroupInfo) {
            // For purchase, use purchase_tax_account_id (input tax)
            const taxAccountId = taxGroup.purchase_tax_account_id || taxGroup.input_gl_account_id;

            if (taxAccountId) {
              const taxKey = `debit_${taxAccountId}`;
              const existingTax = aggregatedAccounts.get(taxKey);

              if (existingTax) {
                existingTax.debit += splitTaxLC;
                existingTax.debit_sc += splitTaxLC;
                existingTax.tax_amount += splitTaxLC;
                existingTax.gross_value += splitTaxLC;
                existingTax.bas_amount += splitTaxLC;
                if (isForeignCurrency) {
                  existingTax.debit_fc = (existingTax.debit_fc || 0) + splitTaxFC;
                }
              } else {
                const taxEntry = {
                  gl_account_id: taxAccountId,
                  debit: splitTaxLC,
                  credit: null,
                  tax_amount: splitTaxLC,
                  gross_value: splitTaxLC,
                  bas_amount: splitTaxLC,
                  remarks: `footer-tax-input-${taxGroup.tax_group || taxGroup.category || 'tax'}`,
                  created_by: userId,
                  // debit_sc: splitTaxLC,
                  debit_sc: isForeignCurrency ? splitTaxFC : splitTaxLC,
                  control_account_id: taxAccountId,
                  lc_currency_id: localCurrencyId,
                  sc_currency_id: documentCurrencyId,
                };
                if (isForeignCurrency) {
                  taxEntry.debit_fc = splitTaxFC;
                }
                aggregatedAccounts.set(taxKey, taxEntry);
              }
              console.log(`Added footer tax entry for ${taxGroup.tax_group || taxGroup.category}: ${splitTaxLC}`);
            } else {
              console.warn(`No purchase tax account found for tax group:`, taxGroup);
            }
          }
        } else {
          console.warn('No tax groups found for footer tax.');
        }
      }
      // Add all entries to journal
      journalData.accounting.push(...Array.from(aggregatedAccounts.values()));

      // Debug: Log all journal entries
      console.log("\n=== AGGREGATED JOURNAL ENTRIES ===");
      console.log("Number of entries:", aggregatedAccounts.size);
      let totalDebits = 0;
      let totalCredits = 0;
      let totalDebitsFC = 0;
      let totalCreditsFC = 0;
      aggregatedAccounts.forEach((entry, key) => {
        const debit = entry.debit || 0;
        const credit = entry.credit || 0;
        const debitFC = entry.debit_fc || 0;
        const creditFC = entry.credit_fc || 0;
        totalDebits += debit;
        totalCredits += credit;
        totalDebitsFC += debitFC;
        totalCreditsFC += creditFC;
        console.log(`${key}: GL ${entry.gl_account_id}, DEBIT: ${debit.toFixed(2)}, CREDIT: ${credit.toFixed(2)}${isForeignCurrency ? `, DEBIT_FC: ${debitFC.toFixed(2)}, CREDIT_FC: ${creditFC.toFixed(2)}` : ''}`);
      });
      console.log(`TOTAL DEBITS: ${totalDebits.toFixed(2)}, TOTAL CREDITS: ${totalCredits.toFixed(2)}`);
      if (isForeignCurrency) {
        console.log(`TOTAL DEBITS_FC: ${totalDebitsFC.toFixed(2)}, TOTAL CREDITS_FC: ${totalCreditsFC.toFixed(2)}`);
      }

      // ============ STOCK POSTING (Only for Direct Invoice) ============
      const hasDirectItems = data.items.some(item =>
        !item.base_type || item.base_type === '' || item.base_type === null
      );

      const allItemsFromReceipt = data.items.every(item =>
        (item.item_id === '' || item.item_id === null) ||
        item.base_type === 'purchase_receipt'
      );

      if (hasDirectItems && !allItemsFromReceipt) {
        const itemsToProcess = data.items.filter(item => {
          if (item.base_type === 'purchase_receipt') {
            return false;
          }
          return item.item_id && item.item_id !== '';
        });

        if (itemsToProcess.length > 0) {
          const stockItemArr = itemsToProcess
            .filter(item => item.item_id)
            .map(item => ({
              bp_id: data.vendor_id,
              bp_name: data.name,
              item_id: item.item_id,
              warehouse_id: item.warehouse_id,
              bin_id: item.bin_id || null,
              document_date: data.invoice_date || data.delivery_date || new Date(),
              document_due_date: data.delivery_date || data.invoice_date || new Date(),
              posting_date: data.posting_date || data.invoice_date || new Date(),
              document_type: 'purchase_invoice',
              document_id: id,
              document_no: data.invoice_no,
              in_qty: parseFloat(item.quantity) || 0,
              stock_price: parseFloat(item.unit_price) || 0,
              created_by: userId
            }));

          if (stockItemArr.length > 0) {
            await Stocks.insertMultiple(stockItemArr, userId, req, transaction);
          }
        }
      }

      // ============ UPDATE ORDER/RECEIPT STATUS ============
      if (orderItem) {
        await PurchaseOrderItems.updateStatus(data.items, userId, req, transaction);
      } else if (receiptItem) {
        await PurchaseReceiptItems.updateStatus(data.items, userId, req, transaction);
      }

      // ============ VALIDATE JOURNAL BALANCE ============
      const sum_of_credit = journalData.accounting.reduce((sum, item) => {
        return sum + (Number(item.credit) || 0);
      }, 0);

      const sum_of_debit = journalData.accounting.reduce((sum, item) => {
        return sum + (Number(item.debit) || 0);
      }, 0);

      console.log(`sum_of_credit: ${sum_of_credit.toFixed(2)}, sum_of_debit: ${sum_of_debit.toFixed(2)}`);

      const isBalanced = Math.abs(sum_of_credit - sum_of_debit) < 0.01;
      if (!isBalanced) {
        await transaction.rollback();
        return res.status(201).json({
          status: 'error',
          message: `Journal entry unbalanced. Credits (${sum_of_credit.toFixed(3)}) ≠ Debits (${sum_of_debit.toFixed(3)}).`
        });
      }

      // ============ CREATE JOURNAL ENTRY ============
      const journalId = await JournalEntry.create(journalData, req, transaction);
      if (journalId) {
        await JournalEntryAccounting.insertMultiple(journalId, journalData.accounting, userId, req, transaction);
        await PurchaseInvoice.updateJournalId(id, journalId, userId, req, transaction);
      }

      // ============ APPROVAL WORKFLOW ============
      const document_type = "Purchase Invoice";
      const menu_id = await MenuSettings.getIdByName(document_type, req);
      const approvalDetails = await ApprovalTemplate.getApprovalDetails(userId, menu_id, req);

      if (approvalDetails) {
        const approvalData = {
          document_type: document_type,
          document_id: id,
          template_id: approvalDetails.template_id,
          authorizer_id: approvalDetails.authorizer_ids,
          created_by: userId
        };

        const authorizer_ids = approvalDetails.authorizer_ids.split(",");
        const stage_data = await ApprovalTemplateStage.getByTemplateId(approvalDetails.template_id, req);
        console.log("stage_data:", stage_data);

        if (stage_data && stage_data.length > 0) {
          approvalData.stage_id = stage_data[0].stage_id;
          const approvalInbox = await ApprovalInbox.insertOrUpdate(approvalData, userId, req, transaction);

          if (approvalInbox) {
            const document_ids = approvalInbox.id.toString();

            await ApprovalInboxStage.insertOrUpdateMultiple(
              approvalInbox.id,
              stage_data,
              userId,
              req,
              transaction
            );

            const first_stage = stage_data[0];
            const stage_authorizer = await ApprovalStageAuthorizer.getByStageId(first_stage.stage_id, req);
            console.log("stage_authorizer:", stage_authorizer);

            if (stage_authorizer.length > 0) {
              const authorizerIds = stage_authorizer.map(item => item.authorizer_id);
              await ApprovalInboxAuthorizer.insertOrUpdateMultiple(
                approvalInbox.id,
                first_stage.stage_id,
                authorizerIds,
                userId,
                req,
                transaction
              );

              for (let index = 0; index < stage_authorizer.length; index++) {
                const element = stage_authorizer[index];
                const msgData = {
                  "from_id": userId,
                  "to_id": element.authorizer_id,
                  "subject": "Request for Document Approval ",
                  "message": "Request for Document Approval in " + document_type,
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
        await PurchaseInvoice.updateParentStatus(id, 'Pending', userId, req, transaction);
      }

      // ============ UPDATE DOCUMENT NUMBERING ============
      if (id) {
        await DocumentNumbering.updateNextNo(48, null, req, transaction);
      }

      await transaction.commit();
      console.log('Transaction committed successfully.');
      const result1 = await getAllSearchDetails(req);

      res.status(201).json({
        status: 'success',
        message: 'Purchase Invoice created successfully',
        data: result1
      });
    });
  } catch (error) {
    if (transaction) {
      await transaction.rollback();
      console.log('Transaction rolled back due to error:', error);
    }
    return res.status(500).json({
      status: 'error',
      message: error.message || "Internal Server Error"
    });
  }
};

async function getByTaxGroupIds(taxGroupIds, req) {
  if (!taxGroupIds || taxGroupIds.length === 0) return [];

  const pool = await getConnection(req);
  const request = pool.request();


  const idsParam = taxGroupIds.join(',');
  const result = await request.query(`
    SELECT * FROM tax_groups_items 
    WHERE tax_group_id IN (${idsParam})
    AND (effective_from IS NULL OR GETDATE() >= effective_from)
    ORDER BY tax_group_id, effective_from DESC
  `);

  return result.recordset;
}


const getAllocationAccountIdUsingSP = async (item_id, warehouse_id, req, transaction = null) => {
  try {
    const query = `
      DECLARE @allocation_account_id INT;
      DECLARE @error_message NVARCHAR(500);
      
      EXEC GetAllocationAccountId 
        @item_id = @itemId,
        @warehouse_id = @warehouseId,
        @allocation_account_id = @allocation_account_id OUTPUT,
        @error_message = @error_message OUTPUT;
      
      SELECT 
        @allocation_account_id as allocation_account_id,
        @error_message as error_message;
    `;

    const request = transaction
      ? new sql.Request(transaction)
      : new sql.Request();
    request.input("itemId", sql.Int, item_id);
    request.input("warehouseId", sql.Int, warehouse_id);

    const result = await request.query(query);
    const allocationAccountId = result.recordset[0]?.allocation_account_id;
    const errorMessage = result.recordset[0]?.error_message;

    if (errorMessage && errorMessage !== "NULL") {
      console.error("Stored procedure error:", errorMessage);
    }

    return allocationAccountId;
  } catch (error) {
    console.error("Error in getAllocationAccountIdUsingSP:", error);
    return null;
  }
};

const getAll = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const purchaseInvoice = await PurchaseInvoice.getAll(req);
      res.status(200).json({ status: 'success', data: purchaseInvoice });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getById = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      console.log("id:", id)
      const purchaseInvoice = await PurchaseInvoice.getById(id, req);
      if (purchaseInvoice) {
        const buyer = await Employee.getById(purchaseInvoice.sales_emp_id, req);
        purchaseInvoice.buyer = buyer;
        const owner = await Employee.getById(purchaseInvoice?.owner_id, req);
        const vendor = await BusinessPartner.getById(purchaseInvoice.vendor_id, req);
        const contactPersons = await BPContactPerson.getByBpId(purchaseInvoice.vendor_id, req);
        vendor.contactPersons = contactPersons;
        const bp_project = await BpProject.getById(purchaseInvoice.bp_project_id, req);
        purchaseInvoice.owner = owner || { last_name: '', first_name: '' };
        purchaseInvoice.vendor = vendor;
        purchaseInvoice.bp_project = bp_project;
        const items = await PurchaseInvoiceItems.getByInvoiceId(id, req);

        if (items) {
          for (let index = 0; index < items.length; index++) {
            const element = items[index];

            const uom = await UomGroup.getById(element.uom_code, req);
            element.uom_name = uom?.name;

            console.log(" element.inventory_account_id:", element.inventory_account_id);
            const accounts = await ChartAccount.getById(element.inventory_account_id, req);
            element.accounts = accounts || [];

            const cost_center = await CostCenter.getById(element.cost_center_id, req);
            element.cost_center = cost_center;
            element.cost_center_code = cost_center?.cost_center || '';
            element.cost_center_name = cost_center?.name || '';
          }
        }
        purchaseInvoice.items = items;
        const attachments_list = await Files.getByParentId('purchase_invoice', id, req);
        purchaseInvoice.attachments_list = attachments_list;
        const freight_charges = await FreightCharges.getFreightCharges("purchase_invoice", id, req);
        purchaseInvoice.freight_charges = freight_charges;
        const payment_means = await PaymentMeans.getByBaseId("purchase_invoice", id, req);
        if (payment_means) {
          payment_means.check_accounts = await ChartAccount.getById(payment_means.check_gl_account_id, req);
          payment_means.bank_transfer_accounts = await ChartAccount.getById(payment_means.bank_transfer_gl_account_id, req);
          payment_means.cash_accounts = await ChartAccount.getById(payment_means.cash_gl_account_id, req);
          payment_means.check_details = await PmCheckDetails.getByParentId(payment_means.id, req);
          payment_means.credit_card = await PmCreditCardDetails.getByParentId(payment_means.id, req);
        }
        purchaseInvoice.payment_means = payment_means;
        const company_details = await CompanyDetails.getById(1, req);
        purchaseInvoice.company = company_details;

        const journal_entry = await JournalEntry.getById(purchaseInvoice.journal_id, req);
        purchaseInvoice.journal_entry_no = journal_entry?.ref1 || '';

        purchaseInvoice.advance_payment = await PurchaseInvoiceDownpayment.getByParentId(id, req)

        if (purchaseInvoice.currency_id) {
          purchaseInvoice.currency = await Currency.getById(purchaseInvoice.currency_id, req);
        }

        res.status(200).json({ status: 'success', data: purchaseInvoice });
      } else {
        res.status(404).json({ status: 'error', message: 'Purchase Invoice not found' });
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
      const purchaseInvoice = await PurchaseInvoice.getByCustomerId(id, req);
      if (purchaseInvoice.length > 0) {
        for (let index = 0; index < purchaseInvoice.length; index++) {
          const element = purchaseInvoice[index];
          element.locations = await Location.getById(element.location_id, req);
          element.suppliers = await BusinessPartner.getById(element.vendor_id, req);
        }
      }
      res.status(200).json({ status: 'success', data: purchaseInvoice });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getBySelectedId = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const orderIds = req.body;
      console.log(orderIds);
      const parent_id = orderIds[0];
      const parentData = await PurchaseInvoice.getById(parent_id, req);
      const items = await PurchaseInvoiceItems.getBySelectedId(orderIds, req);

      if (items) {
        const pool = await getConnection(req);
        for (let i = 0; i < items.length; i++) {
          const element = items[i];
          try {
            const result = await pool.request()
              .input('base_line_id', sql.Int, element.id)
              .query(`
                SELECT ISNULL(SUM(pci.quantity), 0) AS credited_qty
                FROM purchase_creditmemo_items pci
                INNER JOIN purchase_creditmemo pcm ON pcm.id = pci.creditmemo_id
                WHERE pci.base_line_id = @base_line_id
                  AND (pcm.status IS NULL OR pcm.status <> 'Cancelled')
              `);
            const creditedQty = result.recordset[0]?.credited_qty || 0;
            element.credited_qty = creditedQty;
            element.available_for_credit_qty = (parseFloat(element.quantity) || 0) - creditedQty;
          } catch (innerErr) {
            console.error(`Error computing credited_qty for item ${element.id}:`, innerErr);
            element.credited_qty = 0;
            element.available_for_credit_qty = parseFloat(element.quantity) || 0;
          }
        }

        res.status(200).json({ status: 'success', data: items, parentData: parentData });
      } else {
        res.status(404).json({ status: 'error', message: 'Purchase Invoice items not found' });
      }
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getNextItem = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const purchaseInvoice = await PurchaseInvoice.getLastItem(req);
      let nextItem = 1;
      if (purchaseInvoice) {
        nextItem = purchaseInvoice.invoice_no + 1;
      }


      res.status(200).json({ status: 'success', data: nextItem });

    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// const update = async (req, res) => {
//   try {
//     await verifyToken(req, res, async () => {
//       const { id } = req.params;
//       const data = req.body;
//       let userId = req.user.id;
//       data.updated_by = userId // Assuming you have user authentication middleware
//       const result = await PurchaseInvoice.update(id, data, req);
//       const result2 = await PurchaseInvoiceItems.insertMultiple(id, data.items, userId, req);
//       //  const result3 = await PurchaseOrderItems.updateStatus(data.items, userId);
//       if (data.freight_charges) {
//         await FreightCharges.insertOrUpdateMultiple("purchase_invoice", id, data.freight_charges, userId, req);
//       }
//       if (data.payment_means) {
//         const result4 = await PaymentMeans.insertOrUpdate("purchase_invoice", id, data.payment_means, userId, req);
//         console.log("result4:", result4)
//       }

//       let itemData = data.items;

//       // let stockItemArr = [];
//       // for (let index = 0; index < itemData.length; index++) {
//       //   const element = itemData[index];
//       //   const stockItem = {}
//       //   if (element.item_id != '') {


//       //     stockItem.bp_id = data.vendor_id;

//       //     stockItem.bp_name = data.name;
//       //     stockItem.item_id = element.item_id;
//       //     stockItem.warehouse_id = element?.warehouse_id;
//       //     stockItem.bin_id = element?.bin_id;
//       //     stockItem.document_date = data.invoice_date;
//       //     stockItem.document_due_date = data.delivery_date;
//       //     stockItem.posting_date = data.invoice_date;
//       //     stockItem.document_type = 'purchase_invoice';
//       //     stockItem.document_id = id;
//       //     stockItem.document_no = data.invoice_no;
//       //     stockItem.in_qty = element.quantity;
//       //     // stockItem.out_qty = element.quantity;
//       //     stockItem.stock_price = element.unit_price;
//       //     //  stockItem.inventory_account = element.inventory_account;
//       //     //  stockItem.inventory_offset_account = element.inventory_offset_account;
//       //     //   stockItem.stock_total = element.stock_total;
//       //     //  stockItem.stock_available = element.stock_available;
//       //     stockItem.created_by = userId;
//       //     // const result4 = await Stocks.create(stockItem);
//       //     stockItemArr.push(stockItem);
//       //   }
//       // }
//       // console.log("stockItemArr:", stockItemArr);
//       // const result4 = await Stocks.insertMultiple(stockItemArr, userId);
//       const result1 = await getAllSearchDetails(req);
//       res.status(201).json({ status: 'success', message: 'Purchase Invoice updated successfully', data: result1 });
//     });
//   } catch (error) {
//     res.status(500).json({ status: 'error', message: error.message });
//   }
// };
const fixHistoricalPurchaseInvoiceGlAccountId = async (req, res) => {
  let transaction;
  try {
    await verifyToken(req, res, async () => {
      const pool = await getConnection(req);
      transaction = new sql.Transaction(pool);
      await transaction.begin();

      // Preview: find PI vendor-payable lines still using the old (wrong) gl_account_id
      const preview = await transaction.request().query(`
                SELECT je.id AS journal_id, je.origin_no AS pi_id, jea.id AS line_id,
                       jea.gl_account_id AS old_gl_account_id, pi.vendor_id
                FROM journal_entry_accounting jea
                INNER JOIN journal_entry je ON je.id = jea.journal_id
                INNER JOIN purchase_invoice pi ON pi.id = je.origin_no
                WHERE je.origin = 'PI'
                  AND CAST(jea.remarks AS NVARCHAR(MAX)) = 'vendor-payable'
                  AND jea.gl_account_id = jea.control_account_id
            `);

      // Correct: set gl_account_id to the actual vendor id
      await transaction.request().query(`
                UPDATE jea
                SET jea.gl_account_id = pi.vendor_id
                FROM journal_entry_accounting jea
                INNER JOIN journal_entry je ON je.id = jea.journal_id
                INNER JOIN purchase_invoice pi ON pi.id = je.origin_no
                WHERE je.origin = 'PI'
                  AND CAST(jea.remarks AS NVARCHAR(MAX)) = 'vendor-payable'
                  AND jea.gl_account_id = jea.control_account_id
            `);

      await transaction.commit();

      res.status(200).json({
        status: 'success',
        message: `Corrected ${preview.recordset.length} Purchase Invoice payable lines.`,
        before: preview.recordset
      });
    });
  } catch (error) {
    if (transaction) await transaction.rollback();
    console.error('Error fixing historical PI gl_account_id:', error);
    res.status(500).json({ status: 'error', message: error.message });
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
      const oldParent = await PurchaseInvoice.getById(id, req);
      const oldItems = await PurchaseInvoiceItems.getByInvoiceId(id, req);

      const pool = await getConnection(req);
      transaction = new sql.Transaction(pool);
      await transaction.begin();

      // ============ FOREIGN CURRENCY HANDLING ============
      const localCurrencyId = await getLocalCurrencyId(req);
      const documentCurrencyId = data.currency_id || localCurrencyId;
      const isForeignCurrency = documentCurrencyId !== localCurrencyId;

      // Get exchange rate - PRIORITIZE frontend value
      let exchangeRate = 1;
      if (isForeignCurrency) {
        // FIRST: Use exchange rate from frontend
        if (data.exchange_rate && parseFloat(data.exchange_rate) > 0) {
          exchangeRate = parseFloat(data.exchange_rate);
          console.log("Using exchange rate from frontend (update):", exchangeRate);
        } else {
          // SECOND: Fallback to database
          exchangeRate = await getExchangeRate(documentCurrencyId, req, transaction);
          console.log("Using exchange rate from database (update):", exchangeRate);
          if (!exchangeRate || exchangeRate === 1) {
            exchangeRate = 1;
          }
        }
      } else {
        exchangeRate = data.exchange_rate || 1;
      }

      // ============ PRESERVE journal_id / journal_no (same pattern as GRN update()) ============
      const journalIdResult = await pool.request()
        .input('id', sql.Int, id)
        .query('SELECT journal_id FROM purchase_invoice WHERE id = @id');
      const authoritativeJournalId = journalIdResult.recordset[0]?.journal_id || null;
      let preservedJournalNo = null;
      if (authoritativeJournalId) {
        const jnResult = await pool.request()
          .input('id', sql.Int, authoritativeJournalId)
          .query('SELECT journal_no FROM journal_entry WHERE id = @id');
        preservedJournalNo = jnResult.recordset[0]?.journal_no || null;
      }

      // Handle item soft deletions
      if (data.items_to_delete && data.items_to_delete.length > 0) {
        console.log('Soft deleting purchase invoice items:', data.items_to_delete);
        for (const itemId of data.items_to_delete) {
          await PurchaseInvoiceItems.delete(itemId, req, transaction);
        }
      }

      // Update parent record
      const result = await PurchaseInvoice.update(id, data, req, transaction);

      // Insert/update items (filter out deleted items)
      const activeItems = data.items.filter(item =>
        !item.is_deleted || item.id === "" || item.id === null || item.id === undefined
      );
      const result2 = await PurchaseInvoiceItems.insertMultiple(id, activeItems, userId, req, transaction);
      const changes = await compareDocumentChanges(oldParent, oldItems, data, activeItems, {
        ...purchaseInvoiceAuditConfig,
        deletedItemIds: data.items_to_delete || []
      });

      // Handle freight charges
      if (data.freight_charges) {
        await FreightCharges.insertOrUpdateMultiple("purchase_invoice", id, data.freight_charges, userId, req, transaction);
      }

      // Handle payment means
      if (data.payment_means) {
        const result4 = await PaymentMeans.insertOrUpdate("purchase_invoice", id, data.payment_means, userId, req, transaction);
        console.log("result4:", result4);
      }

      // ============ REBUILD JOURNAL — mirrors create() ============
      const vendorBP = await BusinessPartner.getById(data.vendor_id, req);
      const accountsPayableId = vendorBP?.accounts_payable_id || vendorBP?.accounts_receivable_id || null;

      if (!accountsPayableId) {
        await transaction.rollback();
        return res.status(201).json({
          status: "error",
          message: "Vendor does not have an Accounts Payable G/L Account configured. Please set up the vendor's accounting settings."
        });
      }

      const subTotal = parseFloat(data.sub_total) || 0;
      const discountAmount = parseFloat(data.discount) || 0;
      const taxAmount = parseFloat(data.tax) || 0;
      const freightAmount = parseFloat(data.freight) || 0;
      const downPayment = parseFloat(data.down_payment) || 0;
      const roundOff = parseFloat(data.round_off) || 0;
      const totalInvoiceAmount = subTotal - discountAmount + taxAmount + freightAmount - downPayment + roundOff;

      const journalData = {
        journal_no: preservedJournalNo,
        posting_date: data.invoice_date,
        due_date: data.valid_until || data.due_date,
        document_date: data.invoice_date,
        remarks: `Purchase Invoice - ${data.name}`,
        origin: "PI",
        origin_no: id,
        trans_no: '',
        trans_code: '',
        bp_project_id: data.bp_project_id || null,
        is_active: 1,
        ref1: `Journal-Purchase Invoice - ${data.invoice_no}`,
        ref2: '',
        ref3: '',
        total_amount: totalInvoiceAmount,
        created_by: userId,
        updated_by: userId,
        accounting: []
      };

      const aggregatedAccounts = new Map();

      // 1. VENDOR CREDIT ENTRY (ACCOUNTS PAYABLE)
      let amountLC, amountFC;
      if (isForeignCurrency) {
        amountFC = totalInvoiceAmount;
        amountLC = totalInvoiceAmount * exchangeRate;
      } else {
        amountLC = totalInvoiceAmount;
        amountFC = null;
      }
      // aggregatedAccounts.set(`credit_${accountsPayableId}`, {
      //   gl_account_id: accountsPayableId,
      //   debit: null,
      //   credit: amountLC,
      aggregatedAccounts.set(`credit_${accountsPayableId}`, {
        gl_account_id: data.vendor_id,
        debit: null,
        credit: amountLC,
        tax_amount: isForeignCurrency ? taxAmount * exchangeRate : taxAmount,
        gross_value: amountLC,
        bas_amount: isForeignCurrency ? subTotal * exchangeRate : subTotal,
        remarks: "vendor-payable",
        created_by: userId,
        credit_sc: isForeignCurrency ? amountFC : amountLC,  // ← FIXED
        control_account_id: accountsPayableId,
        lc_currency_id: localCurrencyId,
        sc_currency_id: documentCurrencyId,
        ...(isForeignCurrency && { credit_fc: amountFC })
      });

      // 2. DOWN PAYMENT
      if (downPayment > 0) {
        const dpAccountId = vendorBP?.accounts_downpayment_id;
        if (!dpAccountId) {
          await transaction.rollback();
          return res.status(400).json({
            status: 'error',
            message: `Please set Business partner - Down Payment G/L Account.`
          });
        }
        let dpLC, dpFC;
        if (isForeignCurrency) {
          dpFC = downPayment;
          dpLC = downPayment * exchangeRate;
        } else {
          dpLC = downPayment;
          dpFC = null;
        }
        aggregatedAccounts.set(`credit_${dpAccountId}`, {
          gl_account_id: dpAccountId,
          debit: null,
          credit: dpLC,
          tax_amount: 0,
          gross_value: dpLC,
          bas_amount: dpLC,
          remarks: "down-payment",
          created_by: userId,
          credit_sc: isForeignCurrency ? dpFC : dpLC,  // ← FIXED
          control_account_id: dpAccountId,
          lc_currency_id: localCurrencyId,
          sc_currency_id: documentCurrencyId,
          ...(isForeignCurrency && { credit_fc: dpFC })
        });
      }

      // 3. FREIGHT EXPENSE
      if (freightAmount > 0) {
        const freightMap = await getFreightExpenseLines(data, freightAmount, req);
        if (freightMap && freightMap.error) {
          await transaction.rollback();
          return res.status(201).json({ status: 'error', message: freightMap.error });
        }
        const freightLines = freightMap || [{ account_id: 2194, amount: freightAmount }];

        for (const fLine of freightLines) {
          const freightExpenseAccountId = fLine.account_id;
          let freightLC, freightFC;
          if (isForeignCurrency) {
            freightFC = fLine.amount;
            freightLC = fLine.amount * exchangeRate;
          } else {
            freightLC = fLine.amount;
            freightFC = null;
          }
          aggregatedAccounts.set(`debit_${freightExpenseAccountId}`, {
            gl_account_id: freightExpenseAccountId,
            debit: freightLC,
            credit: null,
            tax_amount: 0,
            gross_value: freightLC,
            bas_amount: freightLC,
            remarks: "freight-expense",
            created_by: userId,
            debit_sc: isForeignCurrency ? freightFC : freightLC,
            control_account_id: freightExpenseAccountId,
            lc_currency_id: localCurrencyId,
            sc_currency_id: documentCurrencyId,
            ...(isForeignCurrency && { debit_fc: freightFC })
          });
        }
      }

      // 4. ROUND OFF
      if (roundOff !== 0) {
        const roundOffAccountId = 2316;
        let roundOffLC, roundOffFC;
        if (isForeignCurrency) {
          roundOffFC = roundOff;
          roundOffLC = roundOff * exchangeRate;
        } else {
          roundOffLC = roundOff;
          roundOffFC = null;
        }
        const isDebit = roundOff > 0;
        aggregatedAccounts.set(`${isDebit ? 'debit' : 'credit'}_${roundOffAccountId}`, {
          gl_account_id: roundOffAccountId,
          debit: isDebit ? roundOffLC : null,
          credit: isDebit ? null : Math.abs(roundOffLC),
          tax_amount: 0,
          gross_value: Math.abs(roundOffLC),
          bas_amount: Math.abs(roundOffLC),
          remarks: "round-off",
          created_by: userId,
          debit_sc: isDebit ? (isForeignCurrency ? roundOffFC : roundOffLC) : null,
          credit_sc: isDebit ? null : (isForeignCurrency ? Math.abs(roundOffFC) : Math.abs(roundOffLC)),
          control_account_id: roundOffAccountId,
          lc_currency_id: localCurrencyId,
          sc_currency_id: documentCurrencyId,
          ...(isForeignCurrency && {
            [isDebit ? 'debit_fc' : 'credit_fc']: Math.abs(roundOffFC)
          })
        });
      }

      // 5. ITEM ENTRIES
      for (const element of activeItems) {
        if (!element.item_id || element.item_id === "") continue;

        let debit_accountId = null;
        if (element.base_type === 'purchase_receipt') {
          const allocationAccountId = await getAllocationAccountIdUsingSP(
            element.item_id, element.warehouse_id, req, transaction,
          );
          if (!allocationAccountId) {
            await transaction.rollback();
            return res.status(201).json({
              status: "error",
              message: `No allocation account is set for item ${element.item_no}. Please configure accounting settings.`,
            });
          }
          debit_accountId = allocationAccountId;
        } else {
          debit_accountId = element.inventory_account_id || element.expense_account_id;
        }

        if (!debit_accountId) {
          console.warn(`No debit account for item ${element.item_no}, skipping...`);
          continue;
        }

        const itemTotal = parseFloat(element.total) || 0;
        const itemSubTotal = parseFloat(element.sub_total) || 0;
        const itemTaxAmount = parseFloat(element.tax_amount) || 0;

        let itemLC, itemFC, subTotalLC, taxLC;
        if (isForeignCurrency) {
          itemFC = itemTotal;
          itemLC = itemTotal * exchangeRate;
          subTotalLC = itemSubTotal * exchangeRate;
          taxLC = itemTaxAmount * exchangeRate;
        } else {
          itemLC = itemTotal;
          itemFC = null;
          subTotalLC = itemSubTotal;
          taxLC = itemTaxAmount;
        }

        const [c1, c2, c3, c4, c5] = await Promise.all([
          CostProfitCenter.getTypeById(element.cost_head_1_type, element.cost_head_1, req),
          CostProfitCenter.getTypeById(element.cost_head_2_type, element.cost_head_2, req),
          CostProfitCenter.getTypeById(element.cost_head_3_type, element.cost_head_3, req),
          CostProfitCenter.getTypeById(element.cost_head_4_type, element.cost_head_4, req),
          CostProfitCenter.getTypeById(element.cost_head_5_type, element.cost_head_5, req),
        ]);
        const heads = [
          [element.cost_head_1_type, element.cost_head_1, c1],
          [element.cost_head_2_type, element.cost_head_2, c2],
          [element.cost_head_3_type, element.cost_head_3, c3],
          [element.cost_head_4_type, element.cost_head_4, c4],
          [element.cost_head_5_type, element.cost_head_5, c5],
        ];
        const debitHeads = heads.map(([type, head, obj]) =>
          (obj.cost_type === "Cost Center" || obj.cost_type === "Both") ? { type, head } : { type: null, head: null }
        );

        const debitKey = `debit_${debit_accountId}`;
        const existingDebit = aggregatedAccounts.get(debitKey);
        if (existingDebit) {
          existingDebit.debit += itemLC;
          existingDebit.debit_sc += itemLC;
          existingDebit.tax_amount += taxLC;
          existingDebit.gross_value += itemLC;
          existingDebit.bas_amount += subTotalLC;
          if (isForeignCurrency) existingDebit.debit_fc = (existingDebit.debit_fc || 0) + itemFC;
        } else {
          const debitEntry = {
            gl_account_id: debit_accountId,
            debit: itemLC, credit: null, tax_amount: taxLC, gross_value: itemLC, bas_amount: subTotalLC,
            remarks: `item-${element.item_no}`, created_by: userId, debit_sc: isForeignCurrency ? itemFC : itemLC,
            control_account_id: debit_accountId, lc_currency_id: localCurrencyId, sc_currency_id: documentCurrencyId,
            cost_head_1_type: debitHeads[0].type, cost_head_1: debitHeads[0].head,
            cost_head_2_type: debitHeads[1].type, cost_head_2: debitHeads[1].head,
            cost_head_3_type: debitHeads[2].type, cost_head_3: debitHeads[2].head,
            cost_head_4_type: debitHeads[3].type, cost_head_4: debitHeads[3].head,
            cost_head_5_type: debitHeads[4].type, cost_head_5: debitHeads[4].head,
          };
          if (isForeignCurrency) debitEntry.debit_fc = itemFC;
          aggregatedAccounts.set(debitKey, debitEntry);
        }

        // ITEM TAX (DEBIT)
        if (element.tax_code && itemTaxAmount > 0) {
          let taxGroupInfo = await TaxGroups.getByIds([element.tax_code], req);
          if (taxGroupInfo && taxGroupInfo.length > 0) {
            const splitTaxAmount = itemTaxAmount / taxGroupInfo.length;
            const splitTaxLC = isForeignCurrency ? splitTaxAmount * exchangeRate : splitTaxAmount;
            const splitTaxFC = isForeignCurrency ? splitTaxAmount : null;
            for (const taxGroup of taxGroupInfo) {
              const taxAccountId = taxGroup.purchase_tax_account_id || taxGroup.input_gl_account_id;
              if (taxAccountId) {
                const taxKey = `debit_${taxAccountId}`;
                const existingTax = aggregatedAccounts.get(taxKey);
                if (existingTax) {
                  existingTax.debit += splitTaxLC;
                  existingTax.debit_sc += splitTaxLC;
                  existingTax.tax_amount += splitTaxLC;
                  existingTax.gross_value += itemLC;
                  existingTax.bas_amount += subTotalLC;
                  if (isForeignCurrency) existingTax.debit_fc = (existingTax.debit_fc || 0) + splitTaxFC;
                } else {
                  const taxEntry = {
                    gl_account_id: taxAccountId, debit: splitTaxLC, credit: null, tax_amount: splitTaxLC,
                    gross_value: itemLC, bas_amount: subTotalLC, remarks: `tax-input-${element.item_no}`,
                    created_by: userId, debit_sc: isForeignCurrency ? splitTaxFC : splitTaxLC, control_account_id: taxAccountId,
                    lc_currency_id: localCurrencyId, sc_currency_id: documentCurrencyId,
                  };
                  if (isForeignCurrency) taxEntry.debit_fc = splitTaxFC;
                  aggregatedAccounts.set(taxKey, taxEntry);
                }
              }
            }
          }
        }
      }

      // 6. FOOTER TAX (DEBIT)
      if (taxAmount > 0) {
        const vendorBillingAddresses = await BusinesspartnerAddress.getByBpId(data.vendor_id, 'billing_address', req);
        const billingAddress = vendorBillingAddresses && vendorBillingAddresses.length > 0
          ? vendorBillingAddresses.find(addr => addr.is_default === 1) || vendorBillingAddresses[0]
          : null;
        let stateId = billingAddress?.state_id || null;
        let stateName = billingAddress?.state_name || null;
        const isTamilNadu = stateId === 33 || stateName?.toLowerCase() === 'tamilnadu' || stateName?.toLowerCase() === 'tamil nadu';
        let taxCodeId = isTamilNadu ? 3 : 7;
        let taxGroupInfo = await TaxGroups.getByIds([taxCodeId], req);

        if (!taxGroupInfo || taxGroupInfo.length === 0) {
          for (const element of activeItems) {
            if (element.tax_code) {
              taxGroupInfo = await TaxGroups.getByIds([element.tax_code], req);
              if (taxGroupInfo && taxGroupInfo.length > 0) break;
            }
          }
        }
        if (!taxGroupInfo || taxGroupInfo.length === 0) {
          const distinctTaxCodes = [...new Set(activeItems.map(item => item.tax_code).filter(Boolean))];
          if (distinctTaxCodes.length > 0) {
            taxGroupInfo = await TaxGroups.getByIds(distinctTaxCodes, req);
          }
        }

        if (taxGroupInfo && taxGroupInfo.length > 0) {
          const numberOfTaxGroups = taxGroupInfo.length;
          const splitTaxAmount = taxAmount / numberOfTaxGroups;
          const splitTaxLC = isForeignCurrency ? splitTaxAmount * exchangeRate : splitTaxAmount;
          const splitTaxFC = isForeignCurrency ? splitTaxAmount : null;

          for (const taxGroup of taxGroupInfo) {
            const taxAccountId = taxGroup.purchase_tax_account_id || taxGroup.input_gl_account_id;
            if (taxAccountId) {
              const taxKey = `debit_${taxAccountId}`;
              const existingTax = aggregatedAccounts.get(taxKey);
              if (existingTax) {
                existingTax.debit += splitTaxLC;
                existingTax.debit_sc += splitTaxLC;
                existingTax.tax_amount += splitTaxLC;
                existingTax.gross_value += splitTaxLC;
                existingTax.bas_amount += splitTaxLC;
                if (isForeignCurrency) existingTax.debit_fc = (existingTax.debit_fc || 0) + splitTaxFC;
              } else {
                const taxEntry = {
                  gl_account_id: taxAccountId, debit: splitTaxLC, credit: null, tax_amount: splitTaxLC,
                  gross_value: splitTaxLC, bas_amount: splitTaxLC,
                  remarks: `footer-tax-input-${taxGroup.tax_group || taxGroup.category || 'tax'}`,
                  created_by: userId, debit_sc: isForeignCurrency ? splitTaxFC : splitTaxLC, control_account_id: taxAccountId,
                  lc_currency_id: localCurrencyId, sc_currency_id: documentCurrencyId,
                };
                if (isForeignCurrency) taxEntry.debit_fc = splitTaxFC;
                aggregatedAccounts.set(taxKey, taxEntry);
              }
            }
          }
        }
      }

      journalData.accounting = Array.from(aggregatedAccounts.values());

      const sum_of_credit = journalData.accounting.reduce((s, i) => s + (Number(i.credit) || 0), 0);
      const sum_of_debit = journalData.accounting.reduce((s, i) => s + (Number(i.debit) || 0), 0);
      if (Math.abs(sum_of_credit - sum_of_debit) >= 0.01) {
        await transaction.rollback();
        return res.status(201).json({
          status: 'error',
          message: `Journal entry unbalanced. Credits (${sum_of_credit.toFixed(2)}) ≠ Debits (${sum_of_debit.toFixed(2)}).`
        });
      }

      let journalId = authoritativeJournalId;
      if (journalId) {
        await JournalEntry.update(journalId, journalData, req, transaction);
        await JournalEntryAccounting.deleteByParentId(journalId, req, transaction);
        await JournalEntryAccounting.insertMultiple(journalId, journalData.accounting, userId, req, transaction);
      } else {
        const next_journal = await JournalEntry.getLastItem(req);
        journalData.journal_no = next_journal ? parseInt(next_journal.journal_no) + 1 : 1;
        journalId = await JournalEntry.create(journalData, req, transaction);
        await JournalEntryAccounting.insertMultiple(journalId, journalData.accounting, userId, req, transaction);
        await PurchaseInvoice.updateJournalId(id, journalId, userId, req, transaction);
      }
      if (changes.length > 0) {
        const { getISTDate } = require('../utils/documentAudit');

        const updatedAt = getISTDate();

        const request = transaction.request();
        const updatedByUser = await User.getById(userId, req);
        request.input('document_type', sql.NVarChar(100), document_type);
        request.input('document_no', sql.NVarChar(100), oldParent.invoice_no);
        request.input('updated_date', sql.Date, updatedAt);
        request.input('updated_time', sql.Time, updatedAt);
        request.input('updated_by', sql.NVarChar(150), updatedByUser?.name || '');
        request.input('user_id', sql.Int, userId);
        request.input('change_message', sql.NVarChar(sql.MAX), changes.join('; '));
        await request.query(`
              INSERT INTO document_edit_log
              (document_type, document_no, updated_date, updated_time, updated_by, user_id, change_message)
              VALUES
              (@document_type, @document_no, @updated_date, @updated_time, @updated_by, @user_id, @change_message)
          `);
      }

      await transaction.commit();
      console.log('Purchase Invoice transaction committed successfully.');

      const result1 = await getAllSearchDetails(req);
      res.status(201).json({ status: 'success', message: 'Purchase Invoice updated successfully', data: result1 });
    });
  } catch (error) {
    if (transaction) {
      await transaction.rollback();
      console.log('Purchase Invoice transaction rolled back due to error.');
    }
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const deleteP = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      await PurchaseInvoice.delete(id, req);
      await PurchaseInvoiceItems.delete(id, req);
      const result = await PurchaseInvoice.getAll(req);
      res.status(200).json({ status: 'success', message: 'Purchase Invoice deleted successfully', data: result });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const deleteItem = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      console.log(id);
      //await PurchaseEnquiry.delete(id);
      await PurchaseInvoiceItems.delete(id, req);
      res.status(200).json({ status: 'success', message: 'Purchase invoice items deleted successfully' });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};


const getDropdownData = async (req, res) => {
  try {
    // Call the verifyToken middleware to authenticate the request
    await verifyToken(req, res, async () => {
      const payment_terms_list = await PaymentTerm.getAllDropDown(req);
      const sales_emp_list = await Employee.getAllDropDown(req);
      const cost_center_list = await CostCenter.getAllDropDown(req);
      const uom_group_list = await UomGroup.getAllDropDown(req);
      const item_list = await Items.getAllDropDown(req);
      const location_list = await Location.getAllgetAllDropDown(req);
      const tax_group_list = await TaxGroups.getAllDropDown('Input Tax', req);
      const warehouse_list = await WareHouse.getAllDropDown(req);
      var data = {
        warehouse_list,
        location_list,
        sales_emp_list,
        payment_terms_list,
        cost_center_list,
        uom_group_list,
        item_list,
        tax_group_list,
      }
      res.status(200).json({ status: 'success', data: data });
    });
  }
  catch (error) {
    //res.status(500).json({ error: error.message });
    return res.status(401).json({ status: 'error', message: "Unauthorized", error: error.message });
  }
}

const search = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const dataFilter = req.body;
      const data = await PurchaseInvoice.getAllSearch(dataFilter, req);
      for (let index = 0; index < data.records.length; index++) {
        const element = data.records[index];

        const company = await CompanyDetails.getById(element.branch_id, req);
        console.log("company", company)
        element.company_name = company?.company_name || '';
      }
      res.status(200).json({ status: 'success', data: data });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
}

const searchDocumentNo = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const document_no = req.body.document_no;
      const purchaseInvoice = await PurchaseInvoice.getSearchDocumentNo(document_no, req);
      if (purchaseInvoice) {
        const buyer = await Employee.getById(purchaseInvoice.sales_emp_id, req);
        purchaseInvoice.buyer = buyer;
        const owner = await Employee.getById(purchaseInvoice?.owner_id, req);
        const vendor = await BusinessPartner.getById(purchaseInvoice.vendor_id, req);
        const contactPersons = await BPContactPerson.getByBpId(purchaseInvoice.vendor_id, req);
        vendor.contactPersons = contactPersons;
        const bp_project = await BpProject.getById(purchaseInvoice.bp_project_id, req);
        purchaseInvoice.owner = owner;
        purchaseInvoice.vendor = vendor;
        purchaseInvoice.bp_project = bp_project;
        const items = await PurchaseInvoiceItems.getByInvoiceId(purchaseInvoice.id, req);
        purchaseInvoice.items = items;
        const attachments_list = await Files.getByParentId('purchase_invoice', purchaseInvoice.id, req);
        purchaseInvoice.attachments_list = attachments_list;
        const freight_charges = await FreightCharges.getFreightCharges("purchase_invoice", purchaseInvoice.id, req);
        purchaseInvoice.freight_charges = freight_charges;
        const payment_means = await PaymentMeans.getByBaseId("purchase_invoice", purchaseInvoice.id, req);
        if (payment_means) {
          payment_means.check_accounts = await ChartAccount.getById(payment_means.check_gl_account_id, req);
          payment_means.bank_transfer_accounts = await ChartAccount.getById(payment_means.bank_transfer_gl_account_id, req);
          payment_means.cash_accounts = await ChartAccount.getById(payment_means.cash_gl_account_id, req);
          payment_means.check_details = await PmCheckDetails.getByParentId(payment_means.id, req);
          payment_means.credit_card = await PmCreditCardDetails.getByParentId(payment_means.id, req);
        }
        purchaseInvoice.payment_means = payment_means;

        const company_details = await CompanyDetails.getById(1, req);
        purchaseInvoice.company = company_details;
      }

      res.status(200).json({ status: 'success', data: purchaseInvoice });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
}

// const cancelEntry = async (req, res) => {
//   try {
//     await verifyToken(req, res, async () => {
//       const { id } = req.params;
//       let userId = req.user.id;
//       await PurchaseInvoice.cancelEntry(id, userId, req);

//       const result = await PurchaseInvoice.getAll(req);
//       res.status(200).json({ status: 'success', message: 'Purchase Invoice cancelled successfully', data: result });
//     });
//   } catch (error) {
//     res.status(500).json({ status: 'error', message: error.message });
//   }
// };

const getFirstLastNextPrevDocumentNo = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { document_id } = req.body;
      const salesOrder = await PurchaseInvoice.getFirstLastNextPrevDocumentNo(document_id, req);
      res.status(200).json({ status: 'success', data: salesOrder });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};


const cancelEntry = async (req, res) => {
  let transaction;
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      let userId = req.user.id;
      const pool = await getConnection(req);
      transaction = new sql.Transaction(pool); // Create a transaction
      await transaction.begin(); // Start the transaction
      let ipjournalData = {};
      const incomingPay = await PurchaseInvoice.getById(id, req);

      if (incomingPay) {

        const salesInvItems = await PurchaseInvoiceItems.getByInvoiceId(id, req);
        console.log("purhcaseInvItems:", salesInvItems)
        const deliveryItem = salesInvItems.filter(item => item.base_type === 'purchase_receipt');
        console.log("deliveryItem:", deliveryItem)
        if (deliveryItem.length > 0) {
          const result3 = await PurchaseReceiptItems.updateReopenStatus(deliveryItem, userId, req, transaction);
        }

        const orderItem = salesInvItems.filter(item => item.base_type === 'Orders');
        console.log("orderItem:", orderItem)
        if (orderItem.length > 0) {
          const result3 = await PurchaseOrderItems.updateReopenStatus(orderItem, userId, req, transaction);
          let stockItemArr = orderItem
            .filter(item => item.item_id)
            .map(item => ({
              bp_id: incomingPay.vendor_id,
              bp_name: incomingPay.name,
              item_id: item.item_id,
              warehouse_id: item.warehouse_id,
              bin_id: item.bin_id,
              document_date: incomingPay.invoice_date,
              document_due_date: incomingPay.delivery_date,
              posting_date: incomingPay.invoice_date,
              document_type: 'purchase_invoice',
              document_id: id,
              document_no: incomingPay.invoice_no,
              out_qty: item.quantity,
              stock_price: item.unit_price,
              created_by: userId
            }));
          console.log("stockItemArr:", stockItemArr);
          await Stocks.insertMultiple(stockItemArr, userId, req, transaction);

        }

        let journalId = incomingPay.journal_id || '';

        ipjournalData = await JournalEntry.getById(journalId, req);
        const accounting = await JournalEntryAccounting.getByParentId(journalId, req);
        ipjournalData.accounting = [];

        let debitAccount = accounting.filter(item => item.credit).map(item => ({
          gl_account_id: item?.gl_account_id,
          debit: item.credit,
          credit: null,
          tax_amount: null,
          gross_value: Number(item?.gross_value),
          bas_amount: Number(item?.bas_amount),
          remarks: item.remarks,
          created_by: userId
        }));

        ipjournalData.accounting.push(...debitAccount); // Spread to avoid nested arrays


        let creditAccount = accounting.filter(item => item.debit).map(item => ({
          gl_account_id: item?.gl_account_id,
          debit: null,
          credit: item.debit,
          tax_amount: null,
          gross_value: Number(item?.gross_value),
          bas_amount: Number(item?.bas_amount),
          remarks: item.remarks,
          created_by: userId
        }));
        ipjournalData.accounting.push(...creditAccount); // Spread to avoid nested arrays

        const next_journal = await JournalEntry.getLastItem(req);
        const next_journal_no = next_journal ? parseInt(next_journal.journal_no) + 1 : 1;
        ipjournalData.id = null;
        ipjournalData.journal_no = next_journal_no;
        ipjournalData.posting_date = new Date();
        ipjournalData.document_date = new Date();
        //ipjournalData.due_date = data.due_date;
        // if (cancelDate == "System Date") {
        //   ipjournalData.document_date = new Date();
        // }
        // else if (cancelDate == "Document Date") {
        //   ipjournalData.document_date = ipjournalData.document_date;
        // }
        ipjournalData.created_by = userId;
        ipjournalData.remarks = 'Purchase Invoice - Cancelled';
      }


      const journalData = ipjournalData;

      const sum_of_credit = journalData.accounting.reduce((sum, item) => {
        return sum + (Number(item.credit) || 0);
      }, 0);

      const sum_of_debit = journalData.accounting.reduce((sum, item) => {
        return sum + (Number(item.debit) || 0);
      }, 0);

      // Compare with tolerance for floating-point errors
      const isBalanced = Math.abs(sum_of_credit - sum_of_debit) < 0.01; // Adjust tolerance as needed
      if (!isBalanced) {
        await transaction.rollback();
        return res.status(201).json({ // 400 = Bad Request (more appropriate than 201)
          status: 'error',
          message: `Journal entry unbalanced. Credits (${sum_of_credit.toFixed(2)}) ≠ Debits (${sum_of_debit.toFixed(2)}).`
        });
      }

      const journalId = await JournalEntry.create(journalData, req, transaction);
      await JournalEntryAccounting.insertMultiple(journalId, journalData.accounting, userId, req, transaction);

      await PurchaseInvoice.cancelEntry(id, userId, req, transaction);
      // await transaction.rollback();
      await transaction.commit();
      console.log('Transaction committed successfully.');
      const result1 = await getAllSearchDetails(req);
      res.status(200).json({ status: 'success', message: 'Purchase Invoice cancelled successfully', data: result1 });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};
// const cancelEntry = async (req, res) => {
//   try {
//     await verifyToken(req, res, async () => {
//       const { id } = req.params;
//       let userId = req.user.id;
//       await PurchaseInvoice.cancelEntry(id, userId, req);
//       const result = await getAllSearchDetails(req);
//       res.status(200).json({ status: 'success', message: 'Purchase Invoice cancelled successfully', data: result });
//     });
//   } catch (error) {
//     res.status(500).json({ status: 'error', message: error.message });
//   }
// };

const closeEntry = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      let userId = req.user.id;
      await PurchaseInvoice.closeEntry(id, userId, req);
      const result = await getAllSearchDetails(req);
      res.status(200).json({ status: 'success', message: 'Purchase Invoice closed successfully', data: result });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};


const getAllSearchDetails = async (req, res) => {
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
    totalPage: 1
  };

  const data = await PurchaseInvoice.getAllSearch(dataFilter, req);
  for (let index = 0; index < data.records.length; index++) {
    const element = data.records[index];
    element.locations = await Location.getById(element.location_id, req);
    const company = await UsersBranch.getByBranchId(element.branch_id, req);
    element.company_name = company?.company_name || ''
  }
  console.log("data:", data);
  return data;
}

function convertToSupplierCurrency(localValue, exchangeRate) {
  if (!exchangeRate || exchangeRate === 0) {
    return null; // or throw an error, or default value
  }
  return localValue / exchangeRate; // assuming rate = local per 1 supplier
}
function groupByGLAccount(data) {
  const grouped = data.reduce((acc, curr) => {
    const id = curr.gl_account_id;

    if (!acc[id]) {
      acc[id] = {
        gl_account_id: id,
        debit: 0,
        credit: 0,
        tax_amount: 0,
        gross_value: 0,
        bas_amount: 0,
        remarks: curr.remarks,
        count: 0
      };
    }

    // Sum numeric values (handle null/undefined/string)
    acc[id].debit += parseFloat(curr.debit) || 0;
    acc[id].credit += parseFloat(curr.credit) || 0;
    acc[id].tax_amount = parseFloat(curr.tax_amount) || 0;
    acc[id].gross_value = parseFloat(curr.gross_value) || 0;
    acc[id].bas_amount = parseFloat(curr.bas_amount) || 0;
    acc[id].count++;

    return acc;
  }, {});

  return Object.values(grouped);
}

module.exports = {
  create,
  getDropdownData,
  getByCustomerId,
  getBySelectedId,
  getAll,
  getById,
  update,
  deleteP,
  deleteItem,
  getNextItem,
  search,
  searchDocumentNo,
  cancelEntry,
  closeEntry,
  getFirstLastNextPrevDocumentNo,
  fixHistoricalPurchaseInvoiceGlAccountId
};