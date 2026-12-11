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
const PurchaseOrderItems = require('../models/PurchaseOrderItems');
const PurchaseOrder = require('../models/PurchaseOrder');
const PurchaseReceiptItems = require('../models/PurchaseReceiptItems');
const PurchaseReceipt = require('../models/PurchaseReceipt');
const CostCenter = require('../models/CostCenter');
const UomGroup = require('../models/UomGroup');
const Items = require('../models/Items');
const TaxGroups = require('../models/TaxGroups');
const Files = require('../models/Files');
const Stocks = require('../models/Stocks');
const WareHouse = require('../models/WareHouse');
const ChartAccount = require('../models/ChartAccount');
const Location = require('../models/Location');
const JournalEntry = require('../models/JournalEntry');
const JournalEntryAccounting = require('../models/JournalEntryAccounting');
const SerialnoSetup = require('../models/SerialnoSetup');
const BatchesSetup = require('../models/BatchesSetup');
const FreightCharges = require('../models/FreightCharges');
const CompanyDetails = require('../models/CompanyDetails');
const Currency = require('../models/Currency');
const MenuSettings = require('../models/MenuSettings');
const ApprovalTemplate = require('../models/ApprovalTemplate');
const ApprovalInbox = require('../models/ApprovalInbox');
const Message = require('../models/Message');
const UsersBranch = require('../models/UsersBranch');
const ApprovalTemplateStage = require('../models/ApprovalTemplateStage');
const ApprovalStageAuthorizer = require('../models/ApprovalStageAuthorizer');
const ApprovalInboxAuthorizer = require('../models/ApprovalInboxAuthorizer');
const ApprovalInboxStage = require('../models/ApprovalInboxStage');
const ItemGroupsAccounting = require('../models/ItemGroupsAccounting');
const PurchaseAdvancepayItems = require('../models/PurchaseAdvancepayItems');
const DocumentNumbering = require('../models/DocumentNumbering');
const CostProfitCenter = require('../models/CostProfitCenter');
const User = require('../models/User');
const { compareDocumentChanges } = require('../utils/documentAudit');
const document_type = "Purchase Receipt PO";
const purchaseReceiptAuditConfig = {
    parentFields: [
        { field: 'receipt_no', label: 'Receipt No' },
        { field: 'status', label: 'Status' },
        { field: 'receipt_date', label: 'Receipt Date' },
        { field: 'valid_until', label: 'Valid Until' },
        { field: 'posting_date', label: 'Posting Date' },
        { field: 'due_date', label: 'Due Date' },
        { field: 'vendor_id', label: 'Vendor' },
        { field: 'name', label: 'Vendor Name' },
        { field: 'vendor_ref_no', label: 'Vendor Ref No' },
        { field: 'contact_person_id', label: 'Contact Person' },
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
        { field: 'bill_no', label: 'Bill No' },
        { field: 'bill_date', label: 'Bill Date' },
        { field: 'delivery_date', label: 'Delivery Date' },
        { field: 'sub_total', label: 'Subtotal', numeric: true },
        { field: 'discount_percent', label: 'Discount %', numeric: true },
        { field: 'discount', label: 'Discount', numeric: true },
        { field: 'tax', label: 'Tax', numeric: true },
        { field: 'round_off', label: 'Round Off', numeric: true },
        { field: 'freight', label: 'Freight', numeric: true },
        { field: 'gross_amount', label: 'Gross Amount', numeric: true },
        { field: 'freight_tax_amount', label: 'Freight Tax', numeric: true },
        { field: 'total', label: 'Total', numeric: true },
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

// Helper function to convert amount to local currency
function convertToLocalCurrency(amount, exchangeRate) {
  return amount * exchangeRate;
}

// Helper function to convert to supplier currency (SC)
function convertToSupplierCurrency(amount, exchangeRate) {
  return amount * exchangeRate;
}
//////////////////////// GRN WITH PURCHASE OFFSET ACCOUNT ADDED///////////////////////////////////
// const create = async (req, res) => {
//   let transaction;
//   try {
//     await verifyToken(req, res, async () => {
//       const data = req.body;
//       const userId = req.user.id;
//       data.created_by = userId;

//       const pool = await getConnection(req);
//       transaction = new sql.Transaction(pool);
//       await transaction.begin();

//       let exchangeRate = data.exchange_rate || 1;
//       let journalData = {};

//       // Get next receipt number
//       const nextItem = await DocumentNumbering.getByDocIdType(47, null, req);
//       if (nextItem) {
//         data.receipt_no = nextItem;
//       }

//       // Create purchase receipt
//       const id = await PurchaseReceipt.create(data, req, transaction);

//       if (!id) {
//         await transaction.rollback();
//         return res.status(400).json({
//           status: "error",
//           message: "Failed to create purchase receipt"
//         });
//       }

//       // Get vendor details
//       const vendorBP = await BusinessPartner.getById(data.vendor_id, req);
//       const vendorControlAccount = vendorBP?.accounts_receivable_id || null;

//       // Prepare journal entry
//       const next_journal = await JournalEntry.getLastItem(req);
//       const next_journal_no = next_journal ? parseInt(next_journal.journal_no) + 1 : 1;

//       journalData = {
//         journal_no: next_journal_no,
//         posting_date: data.receipt_date,
//         due_date: data.delivery_date,
//         document_date: data.receipt_date,
//         remarks: `Goods Receipt PO - ${data.name}`,
//         origin: "GRPO",
//         origin_no: id,
//         trans_no: '',
//         trans_code: '',
//         bp_project_id: data.bp_project_id,
//         is_active: 1,
//         ref1: `Journal-Purchase Receipt PO - ${data.receipt_no}`,
//         ref2: '',
//         ref3: '',
//         total_amount: (parseFloat(data.total) - (parseFloat(data.round_off) || 0)),
//         created_by: userId,
//         updated_by: userId,
//         accounting: []
//       };

//       const aggregatedAccounts = new Map();
//       const isPurchaseAccountEnabled = Number(data.purchase_account_enabled) == 1;
//       console.log("Is Purchase Account Enabled:", isPurchaseAccountEnabled);

//       // Process each item
//       for (const element of data.items) {
//         // Skip empty items
//         if (!element.item_no || element.item_no === "") continue;

//         element.created_by = userId;
//         element.receipt_id = id;

//         // Create purchase receipt item
//         const base_line_id = await PurchaseReceiptItems.create(element, req, transaction);
//         console.log("base_line_id:", base_line_id, "==========");

//         const item_id = element.item_id;

//         // Handle serial numbers or batches
//         if (element.manage_itemby_id == 2) {
//           console.log("element.serialno_setup.createdBatches:", element?.serialno_setup?.createdBatches);
//           await SerialnoSetup.insertMultiple(
//             'purchase_receipt', 
//             id, 
//             item_id, 
//             element.warehouse_id, 
//             base_line_id, 
//             element?.serialno_setup?.createdBatches, 
//             userId, 
//             req, 
//             transaction
//           );
//         } else if (element.manage_itemby_id == 3) {
//           console.log("element.batches_setup.createdBatches:", element?.batches_setup?.createdBatches);
//           await BatchesSetup.insertMultiple(
//             'purchase_receipt', 
//             id, 
//             item_id, 
//             element.warehouse_id, 
//             base_line_id, 
//             element?.batches_setup?.createdBatches, 
//             userId, 
//             req, 
//             transaction
//           );
//         }

//         // Get cost/profit center details
//         const [
//           cost_head_type_1,
//           cost_head_type_2,
//           cost_head_type_3,
//           cost_head_type_4,
//           cost_head_type_5,
//         ] = await Promise.all([
//           CostProfitCenter.getTypeById(element.cost_head_1_type, element.cost_head_1, req),
//           CostProfitCenter.getTypeById(element.cost_head_2_type, element.cost_head_2, req),
//           CostProfitCenter.getTypeById(element.cost_head_3_type, element.cost_head_3, req),
//           CostProfitCenter.getTypeById(element.cost_head_4_type, element.cost_head_4, req),
//           CostProfitCenter.getTypeById(element.cost_head_5_type, element.cost_head_5, req),
//         ]);

//         const heads = [
//           [element.cost_head_1_type, element.cost_head_1, cost_head_type_1],
//           [element.cost_head_2_type, element.cost_head_2, cost_head_type_2],
//           [element.cost_head_3_type, element.cost_head_3, cost_head_type_3],
//           [element.cost_head_4_type, element.cost_head_4, cost_head_type_4],
//           [element.cost_head_5_type, element.cost_head_5, cost_head_type_5],
//         ];

//         // Determine required type for cost/profit center
//         const debit_accountId = element.inventory_account_id;
//         const ledgerDebitAccount = await ChartAccount.getLedgerById(debit_accountId, req);
//         const ledgerDebitAccountName = ledgerDebitAccount.account_name;

//         const requiredType = (
//           ledgerDebitAccountName !== "Assets" &&
//           ledgerDebitAccountName !== "Liabilities" &&
//           ledgerDebitAccountName !== "Capital and Reserves"
//         ) ? "Cost Center" : "Profit Center";

//         const debitHeads = heads.map(([type, head, obj]) => {
//           return (obj.cost_type === requiredType || obj.cost_type === "Both")
//             ? { type, head }
//             : { type: null, head: null };
//         });

//         // Get allocation account
//         const allocationAccountId = await getAllocationAccountIdUsingSP(
//           element.item_id,
//           element.warehouse_id,
//           req,
//           transaction,
//         );

//         if (!allocationAccountId) {
//           await transaction.rollback();
//           return res.status(400).json({
//             status: "error",
//             message: `No allocation account is set for item ${element.item_no}. Please configure accounting settings.`,
//           });
//         }

//         // Calculate amounts
//         const itemTotal = parseFloat(element.total) || 0;
//         const itemSubTotal = parseFloat(element.sub_total) || 0;
//         const itemTaxAmount = parseFloat(element.tax_amount) || 0;
//         const itemTotalSC = convertToSupplierCurrency(itemTotal, exchangeRate);

//         // ====== DEBIT ENTRY (Inventory Account) - ALWAYS ======
//         const debitKey = `debit_${debit_accountId}`;
//         const existingDebit = aggregatedAccounts.get(debitKey);

//         if (existingDebit) {
//           existingDebit.debit += itemTotal;
//           existingDebit.debit_sc += itemTotalSC;
//           existingDebit.tax_amount += itemTaxAmount;
//           existingDebit.gross_value += itemTotal;
//           existingDebit.bas_amount += itemSubTotal;
//         } else {
//           aggregatedAccounts.set(debitKey, {
//             gl_account_id: debit_accountId,
//             control_account_id: debit_accountId,
//             debit: itemTotal,
//             credit: null,
//             tax_amount: itemTaxAmount,
//             gross_value: itemTotal,
//             bas_amount: itemSubTotal,
//             remarks: null,
//             created_by: userId,
//             debit_sc: itemTotalSC,
//             cost_head_1_type: debitHeads[0].type,
//             cost_head_1: debitHeads[0].head,
//             cost_head_2_type: debitHeads[1].type,
//             cost_head_2: debitHeads[1].head,
//             cost_head_3_type: debitHeads[2].type,
//             cost_head_3: debitHeads[2].head,
//             cost_head_4_type: debitHeads[3].type,
//             cost_head_4: debitHeads[3].head,
//             cost_head_5_type: debitHeads[4].type,
//             cost_head_5: debitHeads[4].head,
//           });
//         }

//         // ====== PURCHASE ACCOUNT LOGIC ======
//         if (isPurchaseAccountEnabled) {
//           // CREDIT: Purchase Offset Account
//           const purchaseOffsetAccountId = element.purchase_offset_account_id || element.accounts?.purchase_offset_account_id;

//           if (purchaseOffsetAccountId) {
//             const purchaseOffsetCreditKey = `credit_purchase_offset_${purchaseOffsetAccountId}`;
//             const existingPurchaseOffsetCredit = aggregatedAccounts.get(purchaseOffsetCreditKey);

//             if (existingPurchaseOffsetCredit) {
//               existingPurchaseOffsetCredit.credit += itemTotal;
//               existingPurchaseOffsetCredit.credit_sc += itemTotalSC;
//               existingPurchaseOffsetCredit.tax_amount += itemTaxAmount;
//               existingPurchaseOffsetCredit.gross_value += itemTotal;
//               existingPurchaseOffsetCredit.bas_amount += itemSubTotal;
//             } else {
//               aggregatedAccounts.set(purchaseOffsetCreditKey, {
//                 gl_account_id: purchaseOffsetAccountId,
//                 control_account_id: purchaseOffsetAccountId,
//                 debit: null,
//                 credit: itemTotal,
//                 tax_amount: itemTaxAmount,
//                 gross_value: itemTotal,
//                 bas_amount: itemSubTotal,
//                 remarks: null,
//                 created_by: userId,
//                 credit_sc: itemTotalSC,
//                 cost_head_1_type: debitHeads[0].type,
//                 cost_head_1: debitHeads[0].head,
//                 cost_head_2_type: debitHeads[1].type,
//                 cost_head_2: debitHeads[1].head,
//                 cost_head_3_type: debitHeads[2].type,
//                 cost_head_3: debitHeads[2].head,
//                 cost_head_4_type: debitHeads[3].type,
//                 cost_head_4: debitHeads[3].head,
//                 cost_head_5_type: debitHeads[4].type,
//                 cost_head_5: debitHeads[4].head,
//               });
//             }
//           }

//           // DEBIT: Purchase Account (P&L leg)
//           // FIX: Use purchase_account_id, NOT expense_account_id
//           const purchaseAccountId = element.expense_account_id;

//           if (purchaseAccountId) {
//             const purchaseDebitKey = `debit_purchase_${purchaseAccountId}`;
//             const existingPurchaseDebit = aggregatedAccounts.get(purchaseDebitKey);

//             if (existingPurchaseDebit) {
//               existingPurchaseDebit.debit += itemTotal;
//               existingPurchaseDebit.debit_sc += itemTotalSC;
//               existingPurchaseDebit.tax_amount += itemTaxAmount;
//               existingPurchaseDebit.gross_value += itemTotal;
//               existingPurchaseDebit.bas_amount += itemSubTotal;
//             } else {
//               aggregatedAccounts.set(purchaseDebitKey, {
//                 gl_account_id: purchaseAccountId,
//                 control_account_id: purchaseAccountId,
//                 debit: itemTotal,
//                 credit: null,
//                 tax_amount: itemTaxAmount,
//                 gross_value: itemTotal,
//                 bas_amount: itemSubTotal,
//                 remarks: null,
//                 created_by: userId,
//                 debit_sc: itemTotalSC,
//                 cost_head_1_type: debitHeads[0].type,
//                 cost_head_1: debitHeads[0].head,
//                 cost_head_2_type: debitHeads[1].type,
//                 cost_head_2: debitHeads[1].head,
//                 cost_head_3_type: debitHeads[2].type,
//                 cost_head_3: debitHeads[2].head,
//                 cost_head_4_type: debitHeads[3].type,
//                 cost_head_4: debitHeads[3].head,
//                 cost_head_5_type: debitHeads[4].type,
//                 cost_head_5: debitHeads[4].head,
//               });
//             }
//           }

//           // CREDIT: Allocation Account (offsets the Purchase Account debit)
//           const allocationCreditKey = `credit_allocation_${allocationAccountId}`;
//           const existingAllocationCredit = aggregatedAccounts.get(allocationCreditKey);

//           if (existingAllocationCredit) {
//             existingAllocationCredit.credit += itemTotal;
//             existingAllocationCredit.credit_sc += itemTotalSC;
//             existingAllocationCredit.tax_amount += itemTaxAmount;
//             existingAllocationCredit.gross_value += itemTotal;
//             existingAllocationCredit.bas_amount += itemSubTotal;
//           } else {
//             aggregatedAccounts.set(allocationCreditKey, {
//               gl_account_id: allocationAccountId,
//               control_account_id: allocationAccountId,
//               debit: null,
//               credit: itemTotal,
//               tax_amount: itemTaxAmount,
//               gross_value: itemTotal,
//               bas_amount: itemSubTotal,
//               remarks: null,
//               created_by: userId,
//               credit_sc: itemTotalSC,
//               cost_head_1_type: debitHeads[0].type,
//               cost_head_1: debitHeads[0].head,
//               cost_head_2_type: debitHeads[1].type,
//               cost_head_2: debitHeads[1].head,
//               cost_head_3_type: debitHeads[2].type,
//               cost_head_3: debitHeads[2].head,
//               cost_head_4_type: debitHeads[3].type,
//               cost_head_4: debitHeads[3].head,
//               cost_head_5_type: debitHeads[4].type,
//               cost_head_5: debitHeads[4].head,
//             });
//           }

//         } else {
//           // ====== STANDARD FLOW (Purchase Account Disabled) ======
//           // CREDIT: Allocation Account only
//           const creditKey = `credit_${allocationAccountId}`;
//           const existingCredit = aggregatedAccounts.get(creditKey);

//           if (existingCredit) {
//             existingCredit.credit += itemTotal;
//             existingCredit.credit_sc += itemTotalSC;
//             existingCredit.tax_amount += itemTaxAmount;
//             existingCredit.gross_value += itemTotal;
//             existingCredit.bas_amount += itemSubTotal;
//           } else {
//             aggregatedAccounts.set(creditKey, {
//               gl_account_id: allocationAccountId,
//               control_account_id: allocationAccountId,
//               debit: null,
//               credit: itemTotal,
//               tax_amount: itemTaxAmount,
//               gross_value: itemTotal,
//               bas_amount: itemSubTotal,
//               remarks: null,
//               created_by: userId,
//               credit_sc: itemTotalSC,
//               cost_head_1_type: debitHeads[0].type,
//               cost_head_1: debitHeads[0].head,
//               cost_head_2_type: debitHeads[1].type,
//               cost_head_2: debitHeads[1].head,
//               cost_head_3_type: debitHeads[2].type,
//               cost_head_3: debitHeads[2].head,
//               cost_head_4_type: debitHeads[3].type,
//               cost_head_4: debitHeads[3].head,
//               cost_head_5_type: debitHeads[4].type,
//               cost_head_5: debitHeads[4].head,
//             });
//           }
//         }
//       }

//       // Add all entries to journal
//       journalData.accounting.push(...Array.from(aggregatedAccounts.values()));

//       // Debug: Log all journal entries
//       console.log("\n=== AGGREGATED JOURNAL ENTRIES ===");
//       console.log("Number of entries:", aggregatedAccounts.size);
//       let totalDebits = 0;
//       let totalCredits = 0;
//       aggregatedAccounts.forEach((entry, key) => {
//         const debit = entry.debit || 0;
//         const credit = entry.credit || 0;
//         totalDebits += debit;
//         totalCredits += credit;
//         console.log(`${key}: GL ${entry.gl_account_id}, DEBIT: ${debit.toFixed(2)}, CREDIT: ${credit.toFixed(2)}`);
//       });
//       console.log(`TOTAL DEBITS: ${totalDebits.toFixed(2)}, TOTAL CREDITS: ${totalCredits.toFixed(2)}`);

//       // Handle freight charges
//       if (Array.isArray(data.freight_charges) && data.freight_charges.length > 0) {
//         await FreightCharges.insertOrUpdateMultiple(
//           "purchase_receipt", 
//           id, 
//           data.freight_charges, 
//           userId, 
//           req, 
//           transaction
//         );
//       }

//       // Handle attachments
//       if (data.attachments_list) {
//         const attachments = data.attachments_list;
//         const attachmentIds = attachments.map(attachment => attachment.id);
//         await Files.updateParentId('purchase_receipt', id, attachmentIds, req, transaction);
//       }

//       // Update purchase order status if linked
//       const orderItem = data.items.some(item => item.base_type === 'Orders');
//       console.log("orderItem------:", orderItem);
//       if (orderItem) {
//         await PurchaseOrderItems.updateStatus(data.items, userId, req, transaction);
//       }

//       // Create stock entries
//       const stockItemArr = data.items
//         .filter(item => item.item_id)
//         .map(item => {
//           console.log("stockitem:", item);
//           const quantity = parseFloat(item.quantity) || 0;
//           const stock_price = quantity !== 0 ? (parseFloat(item.sub_total) / quantity) : 0;
//           console.log("stock_price:", stock_price);
//           return {
//             bp_id: data.vendor_id,
//             bp_name: data.name,
//             item_id: item.item_id,
//             warehouse_id: item.warehouse_id,
//             bin_id: item.bin_id,
//             document_date: data.receipt_date,
//             document_due_date: data.delivery_date,
//             posting_date: data.receipt_date,
//             document_type: 'purchase_receipt',
//             document_id: id,
//             document_no: data.receipt_no,
//             in_qty: quantity,
//             stock_price: stock_price,
//             created_by: userId
//           };
//         });

//       if (stockItemArr.length > 0) {
//         await Stocks.insertMultiple(stockItemArr, userId, req, transaction);
//       }

//       // Validate journal balance
//       const sum_of_credit = journalData.accounting.reduce((sum, item) => {
//         return sum + (Number(item.credit) || 0);
//       }, 0);

//       const sum_of_debit = journalData.accounting.reduce((sum, item) => {
//         return sum + (Number(item.debit) || 0);
//       }, 0);

//       console.log(`sum_of_credit: ${sum_of_credit.toFixed(2)}, sum_of_debit: ${sum_of_debit.toFixed(2)}`);

//       const isBalanced = Math.abs(sum_of_credit - sum_of_debit) < 0.01;
//       if (!isBalanced) {
//         await transaction.rollback();
//         return res.status(400).json({
//           status: 'error',
//           message: `Journal entry unbalanced. Credits (${sum_of_credit.toFixed(2)}) ≠ Debits (${sum_of_debit.toFixed(2)}).`
//         });
//       }

//       // Create journal entry
//       const journalId = await JournalEntry.create(journalData, req, transaction);
//       if (journalId) {
//         await JournalEntryAccounting.insertMultiple(journalId, journalData.accounting, userId, req, transaction);
//         await PurchaseReceipt.updateJournalId(id, journalId, userId, req, transaction);
//       }

//       // Handle approval workflow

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

//               // Send approval notifications
//               for (const element of stage_authorizer) {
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

//         await PurchaseReceipt.updateParentStatus(id, 'Pending', userId, req, transaction);
//       }

//       // Update document numbering
//       if (id) {
//         await DocumentNumbering.updateNextNo(47, null, req, transaction);
//       }

//       // Commit transaction
//       await transaction.commit();
//       console.log('Transaction committed successfully.');

//       // Get result
//       const result1 = await getAllSearchDetails(req);
//       res.status(201).json({ 
//         status: 'success', 
//         message: 'Purchase Receipt created successfully', 
//         data: result1 
//       });
//     });
//   } catch (error) {
//     if (transaction) {
//       await transaction.rollback();
//       console.log('Transaction rolled back due to error:', error);
//     }
//     res.status(500).json({ 
//       status: 'error', 
//       message: error.message 
//     });
//   }
// };

////FOREIGN CURRENCY HANDLING//////////////

const create = async (req, res) => {
  let transaction;
  try {
    await verifyToken(req, res, async () => {
      const data = req.body;
      const userId = req.user.id;
      data.created_by = userId;

      const pool = await getConnection(req);
      transaction = new sql.Transaction(pool);
      await transaction.begin();

      // Get local currency ID from settings
      const localCurrencyId = await getLocalCurrencyId(req);
      const documentCurrencyId = data.currency_id || localCurrencyId;
      const isForeignCurrency = documentCurrencyId !== localCurrencyId;

      // Get exchange rate if foreign currency
      let exchangeRate = 1;
      if (isForeignCurrency) {
        exchangeRate = await getExchangeRate(documentCurrencyId, req, transaction);
        if (!exchangeRate || exchangeRate === 1) {
          // Try to get from data if provided
          exchangeRate = data.exchange_rate || 1;
        }
      } else {
        exchangeRate = data.exchange_rate || 1;
      }

      // Get next receipt number
      const nextItem = await DocumentNumbering.getByDocIdType(47, null, req);
      if (nextItem) {
        data.receipt_no = nextItem;
      }

      // Create purchase receipt
      const id = await PurchaseReceipt.create(data, req, transaction);

      if (!id) {
        await transaction.rollback();
        return res.status(400).json({
          status: "error",
          message: "Failed to create purchase receipt"
        });
      }

      // Get vendor details
      const vendorBP = await BusinessPartner.getById(data.vendor_id, req);
      const vendorControlAccount = vendorBP?.accounts_receivable_id || null;

      // Prepare journal entry
      const next_journal = await JournalEntry.getLastItem(req);
      const next_journal_no = next_journal ? parseInt(next_journal.journal_no) + 1 : 1;

      journalData = {
        journal_no: next_journal_no,
        posting_date: data.receipt_date,
        due_date: data.delivery_date,
        document_date: data.receipt_date,
        remarks: `Goods Receipt PO - ${data.name}`,
        origin: "GRPO",
        origin_no: id,
        trans_no: '',
        trans_code: '',
        bp_project_id: data.bp_project_id,
        is_active: 1,
        ref1: `Journal-Purchase Receipt PO - ${data.receipt_no}`,
        ref2: '',
        ref3: '',
        total_amount: (parseFloat(data.total) - (parseFloat(data.round_off) || 0)),
        created_by: userId,
        updated_by: userId,
        accounting: []
      };

      const aggregatedAccounts = new Map();
      const isPurchaseAccountEnabled = Number(data.purchase_account_enabled) == 1;
      console.log("Is Purchase Account Enabled:", isPurchaseAccountEnabled);
      console.log("Local Currency ID:", localCurrencyId);
      console.log("Document Currency ID:", documentCurrencyId);
      console.log("Is Foreign Currency:", isForeignCurrency);
      console.log("Exchange Rate:", exchangeRate);

      // Process each item
      for (const element of data.items) {
        // Skip empty items
        if (!element.item_no || element.item_no === "") continue;

        element.created_by = userId;
        element.receipt_id = id;

        // Create purchase receipt item
        const base_line_id = await PurchaseReceiptItems.create(element, req, transaction);
        console.log("base_line_id:", base_line_id, "==========");

        const item_id = element.item_id;

        // Handle serial numbers or batches
        if (element.manage_itemby_id == 2) {
          console.log("element.serialno_setup.createdBatches:", element?.serialno_setup?.createdBatches);
          await SerialnoSetup.insertMultiple(
            'purchase_receipt',
            id,
            item_id,
            element.warehouse_id,
            base_line_id,
            element?.serialno_setup?.createdBatches,
            userId,
            req,
            transaction
          );
        } else if (element.manage_itemby_id == 3) {
          console.log("element.batches_setup.createdBatches:", element?.batches_setup?.createdBatches);
          await BatchesSetup.insertMultiple(
            'purchase_receipt',
            id,
            item_id,
            element.warehouse_id,
            base_line_id,
            element?.batches_setup?.createdBatches,
            userId,
            req,
            transaction
          );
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

        // Determine required type for cost/profit center
        const debit_accountId = element.inventory_account_id;
        const ledgerDebitAccount = await ChartAccount.getLedgerById(debit_accountId, req);
        const ledgerDebitAccountName = ledgerDebitAccount.account_name;

        const requiredType = (
          ledgerDebitAccountName !== "Assets" &&
          ledgerDebitAccountName !== "Liabilities" &&
          ledgerDebitAccountName !== "Capital and Reserves"
        ) ? "Cost Center" : "Profit Center";

        const debitHeads = heads.map(([type, head, obj]) => {
          return (obj.cost_type === requiredType || obj.cost_type === "Both")
            ? { type, head }
            : { type: null, head: null };
        });

        // Get allocation account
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

        // Calculate amounts
        const itemTotal = parseFloat(element.total) || 0;
        const itemSubTotal = parseFloat(element.sub_total) || 0;
        const itemTaxAmount = parseFloat(element.tax_amount) || 0;

        // For foreign currency: amount_fc is the original amount, amount_lc is converted
        let amountLC, amountFC;
        if (isForeignCurrency) {
          amountFC = itemTotal; // Original amount in foreign currency
          amountLC = convertToLocalCurrency(itemTotal, exchangeRate); // Converted to local currency
        } else {
          amountLC = itemTotal; // Already in local currency
          amountFC = null; // No foreign currency
        }

        const itemTotalSC = convertToSupplierCurrency(itemTotal, exchangeRate);

        // ====== DEBIT ENTRY (Inventory Account) - ALWAYS ======
        const debitKey = `debit_${debit_accountId}`;
        const existingDebit = aggregatedAccounts.get(debitKey);

        if (existingDebit) {
          existingDebit.debit += amountLC;
          existingDebit.debit_sc += itemTotalSC;
          existingDebit.tax_amount += itemTaxAmount;
          existingDebit.gross_value += amountLC;
          existingDebit.bas_amount += itemSubTotal;
          if (isForeignCurrency) {
            existingDebit.debit_fc = (existingDebit.debit_fc || 0) + amountFC;
          }
        } else {
          const debitEntry = {
            gl_account_id: debit_accountId,
            control_account_id: debit_accountId,
            debit: amountLC,
            credit: null,
            tax_amount: itemTaxAmount,
            gross_value: amountLC,
            bas_amount: itemSubTotal,
            remarks: null,
            created_by: userId,
            debit_sc: itemTotalSC,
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
            debitEntry.debit_fc = amountFC;
          }

          aggregatedAccounts.set(debitKey, debitEntry);
        }

        // ====== PURCHASE ACCOUNT LOGIC ======
        if (isPurchaseAccountEnabled) {
          // CREDIT: Purchase Offset Account
          // const purchaseOffsetAccountId = element.purchase_offset_account_id || element.accounts?.purchase_offset_account_id;
          const purchaseOffsetAccountId = await getItemGroupAccountingId(element.item_id, 27, req, transaction);
          if (purchaseOffsetAccountId) {
            const purchaseOffsetCreditKey = `credit_purchase_offset_${purchaseOffsetAccountId}`;
            const existingPurchaseOffsetCredit = aggregatedAccounts.get(purchaseOffsetCreditKey);

            if (existingPurchaseOffsetCredit) {
              existingPurchaseOffsetCredit.credit += amountLC;
              existingPurchaseOffsetCredit.credit_sc += itemTotalSC;
              existingPurchaseOffsetCredit.tax_amount += itemTaxAmount;
              existingPurchaseOffsetCredit.gross_value += amountLC;
              existingPurchaseOffsetCredit.bas_amount += itemSubTotal;
              if (isForeignCurrency) {
                existingPurchaseOffsetCredit.credit_fc = (existingPurchaseOffsetCredit.credit_fc || 0) + amountFC;
              }
            } else {
              const creditEntry = {
                gl_account_id: purchaseOffsetAccountId,
                control_account_id: purchaseOffsetAccountId,
                debit: null,
                credit: amountLC,
                tax_amount: itemTaxAmount,
                gross_value: amountLC,
                bas_amount: itemSubTotal,
                remarks: null,
                created_by: userId,
                credit_sc: itemTotalSC,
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
                creditEntry.credit_fc = amountFC;
              }

              aggregatedAccounts.set(purchaseOffsetCreditKey, creditEntry);
            }
          }

          // DEBIT: Purchase Account (P&L leg)
          const purchaseAccountId = element.expense_account_id;

          if (purchaseAccountId) {
            const purchaseDebitKey = `debit_purchase_${purchaseAccountId}`;
            const existingPurchaseDebit = aggregatedAccounts.get(purchaseDebitKey);

            if (existingPurchaseDebit) {
              existingPurchaseDebit.debit += amountLC;
              existingPurchaseDebit.debit_sc += itemTotalSC;
              existingPurchaseDebit.tax_amount += itemTaxAmount;
              existingPurchaseDebit.gross_value += amountLC;
              existingPurchaseDebit.bas_amount += itemSubTotal;
              if (isForeignCurrency) {
                existingPurchaseDebit.debit_fc = (existingPurchaseDebit.debit_fc || 0) + amountFC;
              }
            } else {
              const debitEntry = {
                gl_account_id: purchaseAccountId,
                control_account_id: purchaseAccountId,
                debit: amountLC,
                credit: null,
                tax_amount: itemTaxAmount,
                gross_value: amountLC,
                bas_amount: itemSubTotal,
                remarks: null,
                created_by: userId,
                debit_sc: itemTotalSC,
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
                debitEntry.debit_fc = amountFC;
              }

              aggregatedAccounts.set(purchaseDebitKey, debitEntry);
            }
          }

          // CREDIT: Allocation Account (offsets the Purchase Account debit)
          const allocationCreditKey = `credit_allocation_${allocationAccountId}`;
          const existingAllocationCredit = aggregatedAccounts.get(allocationCreditKey);

          if (existingAllocationCredit) {
            existingAllocationCredit.credit += amountLC;
            existingAllocationCredit.credit_sc += itemTotalSC;
            existingAllocationCredit.tax_amount += itemTaxAmount;
            existingAllocationCredit.gross_value += amountLC;
            existingAllocationCredit.bas_amount += itemSubTotal;
            if (isForeignCurrency) {
              existingAllocationCredit.credit_fc = (existingAllocationCredit.credit_fc || 0) + amountFC;
            }
          } else {
            const creditEntry = {
              gl_account_id: allocationAccountId,
              control_account_id: allocationAccountId,
              debit: null,
              credit: amountLC,
              tax_amount: itemTaxAmount,
              gross_value: amountLC,
              bas_amount: itemSubTotal,
              remarks: null,
              created_by: userId,
              credit_sc: itemTotalSC,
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
              creditEntry.credit_fc = amountFC;
            }

            aggregatedAccounts.set(allocationCreditKey, creditEntry);
          }

        } else {
          // ====== STANDARD FLOW (Purchase Account Disabled) ======
          // CREDIT: Allocation Account only
          const creditKey = `credit_${allocationAccountId}`;
          const existingCredit = aggregatedAccounts.get(creditKey);

          if (existingCredit) {
            existingCredit.credit += amountLC;
            existingCredit.credit_sc += itemTotalSC;
            existingCredit.tax_amount += itemTaxAmount;
            existingCredit.gross_value += amountLC;
            existingCredit.bas_amount += itemSubTotal;
            if (isForeignCurrency) {
              existingCredit.credit_fc = (existingCredit.credit_fc || 0) + amountFC;
            }
          } else {
            const creditEntry = {
              gl_account_id: allocationAccountId,
              control_account_id: allocationAccountId,
              debit: null,
              credit: amountLC,
              tax_amount: itemTaxAmount,
              gross_value: amountLC,
              bas_amount: itemSubTotal,
              remarks: null,
              created_by: userId,
              credit_sc: itemTotalSC,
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
              creditEntry.credit_fc = amountFC;
            }

            aggregatedAccounts.set(creditKey, creditEntry);
          }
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

      // Handle freight charges
      if (Array.isArray(data.freight_charges) && data.freight_charges.length > 0) {
        await FreightCharges.insertOrUpdateMultiple(
          "purchase_receipt",
          id,
          data.freight_charges,
          userId,
          req,
          transaction
        );
      }

      // Handle attachments
      if (data.attachments_list) {
        const attachments = data.attachments_list;
        const attachmentIds = attachments.map(attachment => attachment.id);
        await Files.updateParentId('purchase_receipt', id, attachmentIds, req, transaction);
      }

      // Update purchase order status if linked
      const orderItem = data.items.some(item => item.base_type === 'Orders');
      console.log("orderItem------:", orderItem);
      if (orderItem) {
        await PurchaseOrderItems.updateStatus(data.items, userId, req, transaction);
        await checkAndCloseParentOrders(data.items, userId, req, transaction);
      }

      // Create stock entries
      const stockItemArr = data.items
        .filter(item => item.item_id)
        .map(item => {
          console.log("stockitem:", item);
          const quantity = parseFloat(item.quantity) || 0;
          const unitPriceFC = quantity !== 0 ? (parseFloat(item.sub_total) / quantity) : 0;
          const stock_price = unitPriceFC * exchangeRate; // convert foreign-currency unit price to local currency for stock costing
          console.log("stock_price:", stock_price);
          return {
            bp_id: data.vendor_id,
            bp_name: data.name,
            item_id: item.item_id,
            warehouse_id: item.warehouse_id,
            bin_id: item.bin_id,
            document_date: data.receipt_date,
            document_due_date: data.delivery_date,
            posting_date: data.receipt_date,
            document_type: 'purchase_receipt',
            document_id: id,
            document_no: data.receipt_no,
            in_qty: quantity,
            stock_price: stock_price,
            created_by: userId
          };
        });

      if (stockItemArr.length > 0) {
        await Stocks.insertMultiple(stockItemArr, userId, req, transaction);
      }

      // Validate journal balance (using local currency amounts)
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
          message: `Journal entry unbalanced. Credits (${sum_of_credit.toFixed(2)}) ≠ Debits (${sum_of_debit.toFixed(2)}).`
        });
      }

      // Create journal entry
      const journalId = await JournalEntry.create(journalData, req, transaction);
      if (journalId) {
        await JournalEntryAccounting.insertMultiple(journalId, journalData.accounting, userId, req, transaction);
        await PurchaseReceipt.updateJournalId(id, journalId, userId, req, transaction);
      }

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

              // Send approval notifications
              for (const element of stage_authorizer) {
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

        await PurchaseReceipt.updateParentStatus(id, 'Pending', userId, req, transaction);
      }

      // Update document numbering
      if (id) {
        await DocumentNumbering.updateNextNo(47, null, req, transaction);
      }

      // Commit transaction
      await transaction.commit();
      console.log('Transaction committed successfully.');

      // Get result
      const result1 = await getAllSearchDetails(req);
      res.status(201).json({
        status: 'success',
        message: 'Purchase Receipt created successfully',
        data: result1
      });
    });
  } catch (error) {
    if (transaction) {
      await transaction.rollback();
      console.log('Transaction rolled back due to error:', error);
    }
    res.status(500).json({
      status: 'error',
      message: error.message
    });
  }
};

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

const getItemGroupAccountingId = async (item_id, accounting_type_id, req, transaction = null) => {
  try {
    const request = transaction ? new sql.Request(transaction) : new sql.Request();
    request.input("itemId", sql.Int, item_id);
    request.input("accountingTypeId", sql.Int, accounting_type_id);

    const result = await request.query(`
      SELECT TOP 1 iga.ca_account_id
      FROM items i
      INNER JOIN item_groups_accounting iga ON iga.item_group_id = i.item_group_id
      WHERE i.id = @itemId AND iga.account_id = @accountingTypeId
    `);

    return result.recordset[0]?.ca_account_id || null;
  } catch (error) {
    console.error("Error in getItemGroupAccountingId:", error);
    return null;
  }
};
const checkAndCloseParentOrders = async (items, userId, req, transaction) => {
  try {
    const orderIds = [...new Set(
      items
        .filter(item => item.base_type === 'Orders' && item.base_id)
        .map(item => item.base_id)
    )];

    for (const orderId of orderIds) {
      const pool = await getConnection(req);
      const request = transaction ? new sql.Request(transaction) : pool.request();
      const result = await request
        .input('orderId', sql.Int, orderId)
        .query(`
          SELECT COUNT(*) AS open_lines
          FROM purchase_orders_items
          WHERE order_id = @orderId
            AND (is_deleted = 0 OR is_deleted IS NULL)
            AND remaining_qty > 0
        `);

      if (result.recordset[0].open_lines === 0) {
        await PurchaseOrder.updateParentStatus(orderId, 'Closed', userId, req, transaction);
      }
    }
  } catch (error) {
    console.error('Error in checkAndCloseParentOrders:', error);
  }
};
// const create = async (req, res) => {
//   const pool = await getConnection();
//   const transaction = new sql.Transaction(pool);

//   try {
//     await transaction.begin(); // Start the transaction

//     // Verify token and get user data
//     await verifyToken(req, res, async () => {
//       const data = req.body;
//       const userId = req.user.id;
//       data.created_by = userId; // Assuming you have user authentication middleware
//       console.log("data:", data);

//       // Initialize a new request with the transaction
//       const request = new sql.Request(transaction);

//       // Insert into PurchaseReceipt
//       const id = await PurchaseReceipt.create(data, request); // Pass request

//       // Handle items
//       const itemPromises = data.items.map(async (element) => {
//         element.created_by = userId;
//         element.receipt_id = id;

//         if (element.item_no) {
//           const base_line_id = await PurchaseReceiptItems.create(element, request); // Pass request
//           console.log("base_line_id:", base_line_id, "==========");

//           if (element.manage_itemby_id === 2) {
//             await SerialnoSetup.insertMultiple('purchase_receipt', id, base_line_id, element.serialno_setup.createdBatches, userId, request); // Pass request
//           } else if (element.manage_itemby_id === 3) {
//             await BatchesSetup.insertMultiple('purchase_receipt', id, base_line_id, element.batches_setup.createdBatches, userId, request); // Pass request
//           }
//         }
//       });

//       await Promise.all(itemPromises); // Wait for all items to be processed

//       // Handle freight charges
//       if (Array.isArray(data.freight_charges) && data.freight_charges.length > 0) {
//         await FreightCharges.insertOrUpdateMultiple("purchase_receipt", id, data.freight_charges, userId, request); // Pass request
//       }

//       // Update PurchaseOrderItems status
//       await PurchaseOrderItems.updateStatus(data.items, userId, request); // Pass request

//       // Prepare stock item array
//       const stockItemArr = data.items
//         .filter(item => item.item_id)
//         .map(item => ({
//           bp_id: data.vendor_id,
//           bp_name: data.name,
//           item_id: item.item_id,
//           warehouse_id: item.warehouse_id,
//           bin_id: item.bin_id,
//           document_date: data.receipt_date,
//           document_due_date: data.delivery_date,
//           posting_date: data.receipt_date,
//           document_type: 'purchase_receipt',
//           document_id: id,
//           document_no: data.receipt_no,
//           in_qty: item.quantity,
//           stock_price: item.unit_price,
//           created_by: userId
//         }));

//       console.log("stockItemArr:", stockItemArr);
//       await Stocks.insertMultiple(stockItemArr, userId, request); // Pass request

//       // Prepare journal data
//       const journalData = {
//         journal_no: 1,
//         posting_date: data.receipt_date,
//         due_date: data.delivery_date,
//         document_date: data.receipt_date,
//         remarks: `Goods Receipt PO - ${data.vendor_id}`,
//         origin: "GRPO",
//         origin_no: id,
//         trans_no: '',
//         trans_code: '',
//         bp_project_id: data.bp_project_id,
//         is_active: 1,
//         created_by: userId,
//         updated_by: userId,
//         accounting: []
//       };

//       // Credit account entry
//       const creditAccount = {
//         gl_account_id: 1073,
//         debit: null,
//         credit: data.sub_total,
//         tax_amount: data.tax,
//         gross_value: data.total,
//         bas_amount: data.sub_total,
//         remarks: null,
//         created_by: userId
//       };
//       journalData.accounting.push(creditAccount);

//       // Debit account entry
//       const debitAccount = {
//         gl_account_id: 1112,
//         debit: data.sub_total,
//         credit: null,
//         tax_amount: data.tax,
//         gross_value: data.total,
//         bas_amount: data.sub_total,
//         remarks: null,
//         created_by: userId
//       };
//       journalData.accounting.push(debitAccount);

//       const journalId = await JournalEntry.create(journalData, request); // Pass request
//       await JournalEntryAccounting.insertMultiple(journalId, journalData.accounting, userId, request); // Pass request

//       // Handle approval process
//       const menu_id = await MenuSettings.getIdByName(document_type, request); // Pass request
//       const approvalDetails = await ApprovalTemplate.getApprovalDetails(userId, menu_id, request); // Pass request
//       console.log("approvalDetails:", approvalDetails);

//       if (approvalDetails.template_id != null) {
//         const approvalData = {
//           document_type: document_type,
//           document_id: id,
//           template_id: approvalDetails.template_id,
//           stage_id: approvalDetails.stage_id,
//           authorizer_id: approvalDetails.authorizer_id
//         };

//         await ApprovalInbox.insertOrUpdate(approvalData, userId, request); // Pass request
//         await PurchaseReceipt.updateParentStatus(id, 'Pending', userId, request); // Pass request
//       }

//       // Commit the transaction
//       await transaction.commit();

//       // Fetch the result after committing
//       const result1 = await PurchaseReceipt.getAll();
//       res.status(201).json({ status: 'success', message: 'Purchase Receipt created successfully', data: result1 });
//     });
//   } catch (error) {
//     // Rollback the transaction on error
//     await transaction.rollback();
//     res.status(500).json({ status: 'error', message: error.message });
//   }
// };


const getAll = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const purchaseReceipt = await PurchaseReceipt.getAll(req);
      res.status(200).json({ status: 'success', data: purchaseReceipt });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getById = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const purchaseReceipt = await PurchaseReceipt.getById(id, req);
      if (purchaseReceipt) {
        const locations = await Location.getById(purchaseReceipt.location_id, req);
        purchaseReceipt.locations = locations;
        const payment_terms = await PaymentTerm.getById(purchaseReceipt.payment_term_id, req);
        purchaseReceipt.payment_terms = payment_terms;
        const buyer = await Employee.getById(purchaseReceipt.sales_emp_id, req);
        purchaseReceipt.buyer = buyer;
        const owner = await Employee.getById(purchaseReceipt.owner_id, req);
        purchaseReceipt.owner = owner;
        const vendor = await BusinessPartner.getById(purchaseReceipt.vendor_id, req);
        const contactPersons = await BPContactPerson.getByBpId(purchaseReceipt.vendor_id, req);
        vendor.contactPersons = contactPersons;
        purchaseReceipt.vendor = vendor;
        const bp_project = await BpProject.getById(purchaseReceipt.bp_project_id, req);
        purchaseReceipt.bp_project = bp_project;
        const items = await PurchaseReceiptItems.getByDeliveryId(id, req);
        for (let index = 0; index < items.length; index++) {
          const element = items[index];
          const uom = await UomGroup.getById(element.uom_code, req);
          element.uom_name = uom?.name;
          const tax = await TaxGroups.getById(element.tax_code, req);
          element.tax_name = tax?.name;
          const cost_center = await CostCenter.getById(element.cost_center_id, req);
          element.cost_center_code = cost_center?.cost_center || '';
          element.cost_center_name = cost_center?.name || '';
          const warehouse = await WareHouse.getById(element.warehouse_id, req);
          element.warehouse_name = warehouse?.name;
          const accounts = await ChartAccount.getById(element.inventory_account_id, req);
          element.accounts = accounts || [];

        }
        purchaseReceipt.items = items;
        const attachments_list = await Files.getByParentId('purchase_receipt', id, req);
        purchaseReceipt.attachments_list = attachments_list;
        const freight_charges = await FreightCharges.getFreightCharges("purchase_receipt", id, req);
        purchaseReceipt.freight_charges = freight_charges;

        const journal_entry = await JournalEntry.getById(purchaseReceipt.journal_id, req);
        purchaseReceipt.journal_entry_no = journal_entry?.ref1 || '';

        const Stock_arr = await Stocks.getByDocId(id,'purchase_receipt', req)
        purchaseReceipt.Stock_arr = Stock_arr;

        if (purchaseReceipt.currency_id) {
          purchaseReceipt.currency = await Currency.getById(purchaseReceipt.currency_id, req);
        }
        if (purchaseReceipt.branch_id) {
          const company_details = await CompanyDetails.getById(purchaseReceipt.branch_id, req);
          purchaseReceipt.company = company_details || {};
        }

        res.status(200).json({ status: 'success', data: purchaseReceipt });
      } else {
        res.status(404).json({ status: 'error', message: 'Purchase Receipt not found' });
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
      const purchaseReceipt = await PurchaseReceipt.getLastItem(req);
      let nextItem = 1;
      if (purchaseReceipt) {
        nextItem = purchaseReceipt.receipt_no + 1;
      }


      res.status(200).json({ status: 'success', data: nextItem });

    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const update = async (req, res) => {
  let transaction;
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const data = req.body;
      console.log("ITEM ACCOUNT FIELDS CHECK:", data.items.map(i => ({
        item_no: i.item_no,
        expense_account_id: i.expense_account_id,
        accounts: i.accounts,
        purchase_offset_account_id: i.purchase_offset_account_id
      })));
      let userId = req.user.id;
      data.updated_by = userId  // Assuming you have user authentication middleware
      const oldParent = await PurchaseReceipt.getById(id, req);
      const oldItems = await PurchaseReceiptItems.getByParentId(id, req);
      const pool = await getConnection(req);
      transaction = new sql.Transaction(pool);
      await transaction.begin();
      // const result = await PurchaseReceipt.update(id, data, req);
      const localCurrencyId = await getLocalCurrencyId(req);
      const documentCurrencyId = data.currency_id || localCurrencyId;
      const isForeignCurrency = documentCurrencyId !== localCurrencyId;
      let exchangeRate = data.exchange_rate || 1;
      if (isForeignCurrency && (!exchangeRate || exchangeRate === 1)) {
        exchangeRate = await getExchangeRate(documentCurrencyId, req, transaction);
      }
      const isPurchaseAccountEnabled = Number(data.purchase_account_enabled) == 1;

      const journalIdResult = await pool.request()
        .input('id', sql.Int, id)
        .query('SELECT journal_id FROM purchase_receipt WHERE id = @id');
      const authoritativeJournalId = journalIdResult.recordset[0]?.journal_id || null;
      let preservedJournalNo = null;
      if (authoritativeJournalId) {
        const pool = await getConnection(req);
        const jnResult = await pool.request()
          .input('id', sql.Int, authoritativeJournalId)
          .query('SELECT journal_no FROM journal_entry WHERE id = @id');
        preservedJournalNo = jnResult.recordset[0]?.journal_no || null;
      }
      const result = await PurchaseReceipt.update(id, data, req);
      const result2 = await PurchaseReceiptItems.insertMultiple(id, data.items, userId, req, transaction);
      const result3 = await PurchaseOrderItems.updateStatus(data.items, userId, req, transaction);
      await checkAndCloseParentOrders(data.items, userId, req, transaction);
      const changes = await compareDocumentChanges(oldParent, oldItems, data, data.items, {
          ...purchaseReceiptAuditConfig,
          deletedItemIds: data.items_to_delete || []
      });
      await FreightCharges.insertOrUpdateMultiple("purchase_receipt", id, data.freight_charges, userId, req);
      let itemData = data.items;

      //   let stockItemArr= [];
      //   for (let index = 0; index <  itemData.length; index++) {
      //     const element = itemData[index];
      //     const stockItem = {}
      //     if(element.item_id != '')
      //       {


      //         stockItem.bp_id = data.vendor_id;

      //         stockItem.bp_name = data.name;
      //         stockItem.item_id = element.item_id;
      //         stockItem.warehouse_id = element?.warehouse_id;
      //         stockItem.bin_id = element?.bin_id;
      //         stockItem.document_date = data.receipt_date;
      //         stockItem.document_due_date = data.delivery_date;
      //         stockItem.posting_date = data.receipt_date;
      //         stockItem.document_type = 'purchase_receipt';
      //         stockItem.document_id = id;
      //         stockItem.document_no = data.receipt_no;
      //         stockItem.in_qty = element.quantity;
      //       // stockItem.out_qty = element.quantity;
      //         stockItem.stock_price = element.unit_price;
      //       //  stockItem.inventory_account = element.inventory_account;
      //       //  stockItem.inventory_offset_account = element.inventory_offset_account;
      //     //   stockItem.stock_total = element.stock_total;
      //       //  stockItem.stock_available = element.stock_available;
      //           stockItem.created_by = userId;
      //          // const result4 = await Stocks.create(stockItem);
      //          stockItemArr.push(stockItem);
      //       }
      // }
      // console.log("stockItemArr:",stockItemArr);
      //   const result4 = await Stocks.insertMultiple(stockItemArr,userId);

      let stockItemArr = data.items
        .filter(item => item.item_id)
        .map(item => ({
          id: data.Stock_arr.id,
          bp_id: data.vendor_id,
          bp_name: data.name,
          item_id: item.item_id,
          warehouse_id: item.warehouse_id,
          bin_id: item.bin_id,
          document_date: data.receipt_date,
          document_due_date: data.delivery_date,
          posting_date: data.receipt_date,
          document_type: 'purchase_receipt',
          document_id: id,
          document_no: data.receipt_no,
          in_qty: item.quantity,
          stock_price: (parseFloat(item.unit_price) || 0) * exchangeRate,
          created_by: userId
        }));

      console.log("stockItemArr:", stockItemArr);
      await Stocks.update(stockItemArr, userId, req);


      // Journal entry — rebuilt using the SAME aggregation logic as create()
      // journal_no must NOT change on update — only assign one if we end up creating a new journal (handled below)
      const journalData = {
        journal_no: preservedJournalNo,
        posting_date: data.receipt_date,
        due_date: data.delivery_date,
        document_date: data.receipt_date,
        remarks: `Goods Receipt PO - ${data.name}`,
        origin: "GRPO",
        origin_no: id,
        trans_no: '',
        trans_code: '',
        bp_project_id: data.bp_project_id,
        is_active: 1,
        ref1: `Journal-Purchase Receipt PO - ${data.receipt_no}`,
        total_amount: (parseFloat(data.total) - (parseFloat(data.round_off) || 0)),
        created_by: userId,
        updated_by: userId,
        accounting: []
      };

      const aggregatedAccounts = new Map();

      for (const element of data.items) {
        if (!element.item_no || element.item_no === "") continue;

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

        const debit_accountId = element.inventory_account_id;
        const ledgerDebitAccount = await ChartAccount.getLedgerById(debit_accountId, req);
        // Re-fetch the chart-account record fresh from the DB rather than trusting
        // element.accounts from the payload — getById() overwrites element.accounts with
        // only this same record on reload anyway, and a fresh fetch here guards against
        // any stale/partial data left in the payload after an edit round-trip.
        const authoritativeInventoryAccount = await ChartAccount.getById(debit_accountId, req);
        const requiredType = (
          ledgerDebitAccount.account_name !== "Assets" &&
          ledgerDebitAccount.account_name !== "Liabilities" &&
          ledgerDebitAccount.account_name !== "Capital and Reserves"
        ) ? "Cost Center" : "Profit Center";
        const debitHeads = heads.map(([type, head, obj]) =>
          (obj.cost_type === requiredType || obj.cost_type === "Both") ? { type, head } : { type: null, head: null }
        );

        const allocationAccountId = await getAllocationAccountIdUsingSP(element.item_id, element.warehouse_id, req, transaction);
        if (!allocationAccountId) {
          await transaction.rollback();
          return res.status(201).json({
            status: "error",
            message: `No allocation account is set for item ${element.item_no}. Please configure accounting settings.`,
          });
        }

        const itemTotal = parseFloat(element.total) || 0;
        const itemSubTotal = parseFloat(element.sub_total) || 0;
        const itemTaxAmount = parseFloat(element.tax_amount) || 0;
        let amountLC, amountFC;
        if (isForeignCurrency) {
          amountFC = itemTotal;
          amountLC = convertToLocalCurrency(itemTotal, exchangeRate);
        } else {
          amountLC = itemTotal;
          amountFC = null;
        }
        const itemTotalSC = convertToSupplierCurrency(itemTotal, exchangeRate);

        // ====== DEBIT ENTRY (Inventory Account) - ALWAYS ======
        const debitKey = `debit_${debit_accountId}`;
        const existingDebit = aggregatedAccounts.get(debitKey);
        if (existingDebit) {
          existingDebit.debit += amountLC;
          existingDebit.tax_amount += itemTaxAmount;
          existingDebit.gross_value += amountLC;
          existingDebit.bas_amount += itemSubTotal;
          if (isForeignCurrency) existingDebit.debit_fc = (existingDebit.debit_fc || 0) + amountFC;
        } else {
          const entry = {
            gl_account_id: debit_accountId, control_account_id: debit_accountId,
            debit: amountLC, credit: null, tax_amount: itemTaxAmount, gross_value: amountLC,
            bas_amount: itemSubTotal, remarks: null, created_by: userId,
            lc_currency_id: localCurrencyId, sc_currency_id: documentCurrencyId,
            cost_head_1_type: debitHeads[0].type, cost_head_1: debitHeads[0].head,
            cost_head_2_type: debitHeads[1].type, cost_head_2: debitHeads[1].head,
            cost_head_3_type: debitHeads[2].type, cost_head_3: debitHeads[2].head,
            cost_head_4_type: debitHeads[3].type, cost_head_4: debitHeads[3].head,
            cost_head_5_type: debitHeads[4].type, cost_head_5: debitHeads[4].head,
          };
          if (isForeignCurrency) entry.debit_fc = amountFC;
          aggregatedAccounts.set(debitKey, entry);
        }

        // ====== PURCHASE ACCOUNT LOGIC — mirrors create() ======
        if (isPurchaseAccountEnabled) {
          const purchaseOffsetAccountId = await getItemGroupAccountingId(element.item_id, 27, req, transaction);

          if (purchaseOffsetAccountId) {
            const purchaseOffsetCreditKey = `credit_purchase_offset_${purchaseOffsetAccountId}`;
            const existingPurchaseOffsetCredit = aggregatedAccounts.get(purchaseOffsetCreditKey);
            if (existingPurchaseOffsetCredit) {
              existingPurchaseOffsetCredit.credit += amountLC;
              existingPurchaseOffsetCredit.tax_amount += itemTaxAmount;
              existingPurchaseOffsetCredit.gross_value += amountLC;
              existingPurchaseOffsetCredit.bas_amount += itemSubTotal;
              if (isForeignCurrency) existingPurchaseOffsetCredit.credit_fc = (existingPurchaseOffsetCredit.credit_fc || 0) + amountFC;
            } else {
              const entry = {
                gl_account_id: purchaseOffsetAccountId, control_account_id: purchaseOffsetAccountId,
                debit: null, credit: amountLC, tax_amount: itemTaxAmount, gross_value: amountLC,
                bas_amount: itemSubTotal, remarks: null, created_by: userId,
                lc_currency_id: localCurrencyId, sc_currency_id: documentCurrencyId,
                cost_head_1_type: debitHeads[0].type, cost_head_1: debitHeads[0].head,
                cost_head_2_type: debitHeads[1].type, cost_head_2: debitHeads[1].head,
                cost_head_3_type: debitHeads[2].type, cost_head_3: debitHeads[2].head,
                cost_head_4_type: debitHeads[3].type, cost_head_4: debitHeads[3].head,
                cost_head_5_type: debitHeads[4].type, cost_head_5: debitHeads[4].head,
              };
              if (isForeignCurrency) entry.credit_fc = amountFC;
              aggregatedAccounts.set(purchaseOffsetCreditKey, entry);
            }
          }

          const purchaseAccountId = await getItemGroupAccountingId(element.item_id, 1, req, transaction);
          if (purchaseAccountId) {
            const purchaseDebitKey = `debit_purchase_${purchaseAccountId}`;
            const existingPurchaseDebit = aggregatedAccounts.get(purchaseDebitKey);
            if (existingPurchaseDebit) {
              existingPurchaseDebit.debit += amountLC;
              existingPurchaseDebit.tax_amount += itemTaxAmount;
              existingPurchaseDebit.gross_value += amountLC;
              existingPurchaseDebit.bas_amount += itemSubTotal;
              if (isForeignCurrency) existingPurchaseDebit.debit_fc = (existingPurchaseDebit.debit_fc || 0) + amountFC;
            } else {
              const entry = {
                gl_account_id: purchaseAccountId, control_account_id: purchaseAccountId,
                debit: amountLC, credit: null, tax_amount: itemTaxAmount, gross_value: amountLC,
                bas_amount: itemSubTotal, remarks: null, created_by: userId,
                lc_currency_id: localCurrencyId, sc_currency_id: documentCurrencyId,
                cost_head_1_type: debitHeads[0].type, cost_head_1: debitHeads[0].head,
                cost_head_2_type: debitHeads[1].type, cost_head_2: debitHeads[1].head,
                cost_head_3_type: debitHeads[2].type, cost_head_3: debitHeads[2].head,
                cost_head_4_type: debitHeads[3].type, cost_head_4: debitHeads[3].head,
                cost_head_5_type: debitHeads[4].type, cost_head_5: debitHeads[4].head,
              };
              if (isForeignCurrency) entry.debit_fc = amountFC;
              aggregatedAccounts.set(purchaseDebitKey, entry);
            }
          }

          const allocationCreditKey = `credit_allocation_${allocationAccountId}`;
          const existingAllocationCredit = aggregatedAccounts.get(allocationCreditKey);
          if (existingAllocationCredit) {
            existingAllocationCredit.credit += amountLC;
            existingAllocationCredit.tax_amount += itemTaxAmount;
            existingAllocationCredit.gross_value += amountLC;
            existingAllocationCredit.bas_amount += itemSubTotal;
            if (isForeignCurrency) existingAllocationCredit.credit_fc = (existingAllocationCredit.credit_fc || 0) + amountFC;
          } else {
            const entry = {
              gl_account_id: allocationAccountId, control_account_id: allocationAccountId,
              debit: null, credit: amountLC, tax_amount: itemTaxAmount, gross_value: amountLC,
              bas_amount: itemSubTotal, remarks: null, created_by: userId,
              lc_currency_id: localCurrencyId, sc_currency_id: documentCurrencyId,
              cost_head_1_type: debitHeads[0].type, cost_head_1: debitHeads[0].head,
              cost_head_2_type: debitHeads[1].type, cost_head_2: debitHeads[1].head,
              cost_head_3_type: debitHeads[2].type, cost_head_3: debitHeads[2].head,
              cost_head_4_type: debitHeads[3].type, cost_head_4: debitHeads[3].head,
              cost_head_5_type: debitHeads[4].type, cost_head_5: debitHeads[4].head,
            };
            if (isForeignCurrency) entry.credit_fc = amountFC;
            aggregatedAccounts.set(allocationCreditKey, entry);
          }
        } else {
          // ====== STANDARD FLOW (Purchase Account Disabled) ======
          const creditKey = `credit_${allocationAccountId}`;
          const existingCredit = aggregatedAccounts.get(creditKey);
          if (existingCredit) {
            existingCredit.credit += amountLC;
            existingCredit.tax_amount += itemTaxAmount;
            existingCredit.gross_value += amountLC;
            existingCredit.bas_amount += itemSubTotal;
            if (isForeignCurrency) existingCredit.credit_fc = (existingCredit.credit_fc || 0) + amountFC;
          } else {
            const entry = {
              gl_account_id: allocationAccountId, control_account_id: allocationAccountId,
              debit: null, credit: amountLC, tax_amount: itemTaxAmount, gross_value: amountLC,
              bas_amount: itemSubTotal, remarks: null, created_by: userId,
              lc_currency_id: localCurrencyId, sc_currency_id: documentCurrencyId,
              cost_head_1_type: debitHeads[0].type, cost_head_1: debitHeads[0].head,
              cost_head_2_type: debitHeads[1].type, cost_head_2: debitHeads[1].head,
              cost_head_3_type: debitHeads[2].type, cost_head_3: debitHeads[2].head,
              cost_head_4_type: debitHeads[3].type, cost_head_4: debitHeads[3].head,
              cost_head_5_type: debitHeads[4].type, cost_head_5: debitHeads[4].head,
            };
            if (isForeignCurrency) entry.credit_fc = amountFC;
            aggregatedAccounts.set(creditKey, entry);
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

      // const journalId = await JournalEntry.create(journalData, req);
      // await JournalEntryAccounting.insertMultiple(journalId, journalData.accounting, userId, req);
      let journalId = authoritativeJournalId;

      if (journalId) {
        // journalData.journal_no already holds the preserved original value — do not delete or overwrite it
        await JournalEntry.update(journalId, journalData, req, transaction);
        await JournalEntryAccounting.deleteByParentId(journalId, req, transaction);
        await JournalEntryAccounting.insertMultiple(journalId, journalData.accounting, userId, req, transaction);
      } else {
        // No existing journal — assign the next journal_no only now, at creation time
        const next_journal = await JournalEntry.getLastItem(req);
        journalData.journal_no = next_journal ? parseInt(next_journal.journal_no) + 1 : 1;
        journalId = await JournalEntry.create(journalData, req, transaction);
        await JournalEntryAccounting.insertMultiple(journalId, journalData.accounting, userId, req, transaction);
        await PurchaseReceipt.updateJournalId(id, journalId, userId, req, transaction);
      }

      // const menu_id = await MenuSettings.getIdByName(document_type, req);
      // const approvalDetails = await ApprovalTemplate.getApprovalDetails(userId, menu_id, req);
      // console.log("approvalDetails:", approvalDetails)
      // if (approvalDetails.template_id != null) {
      //   const approvalData = {}
      //   approvalData.document_type = document_type;
      //   approvalData.document_id = id;
      //   approvalData.template_id = approvalDetails.template_id;
      //   approvalData.stage_id = approvalDetails.stage_id;
      //   approvalData.authorizer_id = approvalDetails.authorizer_ids;

      //   await ApprovalInbox.insertOrUpdate(approvalData, userId, req);
      //   // await PurchaseReceipt.updateParentStatus(id, 'Pending', userId);
      // }
      if (changes.length > 0) {
           const { getISTDate } = require('../utils/documentAudit');

const updatedAt = getISTDate();

          const request = transaction.request();
          const updatedByUser = await User.getById(userId, req);
          request.input('document_type', sql.NVarChar(100), document_type);
          request.input('document_no', sql.NVarChar(100), oldParent.receipt_no);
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

      const result1 = await getAllSearchDetails(req);
      res.status(201).json({ status: 'success', message: 'Purchase Receipt updated successfully', data: result1 });
    });
  } catch (error) {
    if (transaction) {
      await transaction.rollback();
      console.log('Transaction rolled back due to error (update):', error);
    }
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const deleteP = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      await PurchaseReceipt.delete(id, req);
      await PurchaseReceiptItems.delete(id, req);
      const result = await PurchaseReceipt.getAll(req);
      res.status(200).json({ status: 'success', message: 'Purchase Receipt deleted successfully', data: result });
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
      await PurchaseReceiptItems.delete(id, req);
      res.status(200).json({ status: 'success', message: 'Purchase receipt items deleted successfully' });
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
      const tax_group_list = await TaxGroups.getAllDropDown('Input Tax', req);
      const location_list = await Location.getAllgetAllDropDown(req);
      const warehouse_list = await WareHouse.getAllDropDown(req);
      let chartAccountData = [6, 7];
      let chartAccounts = await ChartAccount.getTreeById(chartAccountData, req);

      chartAccounts = await Promise.all(chartAccounts.map(async item => {
        await assignLevels(item, 1); // Start with level 1 for the root nodes
        return item;
      }));

      const chartaccount_list = chartAccounts;
      var data = {
        location_list,
        chartaccount_list,
        warehouse_list,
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

// Recursively assign levels to chart accounts and their children
const assignLevels = async (node, level, req) => {
  node.level = level;
  const children = await ChartAccount.getByParentId(node.id, req);
  if (children.length > 0) {
    await Promise.all(children.map(async child => {
      await assignLevels(child, level + 1); // Increment level for children

      return child;
    }));
    node.children = children;
  }
};

const search = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const dataFilter = req.body;
      const data = await PurchaseReceipt.getAllSearch(dataFilter, req);
      for (let index = 0; index < data.records.length; index++) {
        const element = data.records[index];
        // const company = await UsersBranch.getByBranchId(element.branch_id, req);
        // element.company_name = company?.company_name || ''
        const company = await CompanyDetails.getById(element.branch_id, req);
        element.company_name = company?.company_name || '';
      }
      res.status(200).json({ status: 'success', data: data });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
}

const getBySelectedId = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const orderIds = req.body;
      console.log("orderIds:", orderIds);
      const parent_id = orderIds.id||orderIds[0];
      console.log('Parent_id',parent_id)
      const parentData = await PurchaseReceipt.getById(parent_id, req);
      if (parentData) {
        const freight_charges = await FreightCharges.getFreightCharges("purchase_receipt", parent_id, req);
        parentData.freight_charges = freight_charges;
        const bp_project = await BpProject.getById(parentData.bp_project_id, req);
        parentData.bp_project = bp_project;
      }
      const items = await PurchaseReceiptItems.getBySelectedId(orderIds, req);
      if (items) {
        for (let index = 0; index < items.length; index++) {
          const element = items[index];

          console.log(" element.inventory_account_id:", element.inventory_account_id);
          const accounts = await ChartAccount.getById(element.inventory_account_id, req);
          element.accounts = accounts || [];

          const cost_center = await CostCenter.getById(element.cost_center_id, req);
          element.cost_center = cost_center;
          element.cost_center_name = cost_center?.name || '';

          const batchserialno_setup = {};
          batchserialno_setup.unique_id = element.id;
          batchserialno_setup.doc_no = "PD " + element.receipt_id;
          batchserialno_setup.item_no = element.item_no;
          batchserialno_setup.item_name = element.item_name;
          batchserialno_setup.unit_price = element.unit_price;
          batchserialno_setup.warehouse_code = element?.warehouse?.warehouse_code;
          batchserialno_setup.warehouse_name = element?.warehouse?.warehouse_name;
          batchserialno_setup.total_needed = element.remaining_qty;
          batchserialno_setup.total_created = '';
          batchserialno_setup.remaining_created = element.remaining_qty;
          batchserialno_setup.createdBatches = []

          if (element.manage_itemby_id == 2) {

            element.serialno_setup = batchserialno_setup;
          }
          else if (element.manage_itemby_id == 3) {
            element.batches_setup = batchserialno_setup;
          }
        }
      }


      const pOrderId = [...new Set(
        items
          .filter(item => item.base_type === 'Orders')
          .map(item => item.base_id)
      )];
      console.log("pOrderId:", pOrderId)
       let advPayment = [];
      if (pOrderId.length != 0) {
        advPayment = await PurchaseAdvancepayItems.getByOrderIds(pOrderId, req);
      }
      parentData.advance_payment = advPayment;

      if (advPayment.length > 0) {
        const down_payment = advPayment.reduce((total, item) => total + parseFloat(item.amount || 0), 0);
        parentData.down_payment = down_payment;
      }


      // items.forEach(async element => {
      //   console.log("element.inventory_account_id:",element.inventory_account_id)
      //   const accounts = await ChartAccount.getById(element.inventory_account_id, req);
      //   element.accounts = accounts || [];
      //   console.log("accountsd:",accounts)

      //   const batchserialno_setup = {};
      //   batchserialno_setup.unique_id = element.id;
      //   batchserialno_setup.doc_no = "PD " + element.receipt_id;
      //   batchserialno_setup.item_no = element.item_no;
      //   batchserialno_setup.item_name = element.item_name;
      //   batchserialno_setup.unit_price = element.unit_price;
      //   batchserialno_setup.warehouse_code = element?.warehouse?.warehouse_code;
      //   batchserialno_setup.warehouse_name = element?.warehouse?.warehouse_name;
      //   batchserialno_setup.total_needed = element.remaining_qty;
      //   batchserialno_setup.total_created = '';
      //   batchserialno_setup.remaining_created = element.remaining_qty;
      //   batchserialno_setup.createdBatches = []

      //   if (element.manage_itemby_id == 2) {

      //     element.serialno_setup = batchserialno_setup;
      //   }
      //   else if (element.manage_itemby_id == 3) {
      //     element.batches_setup = batchserialno_setup;
      //   }

      // });



      if (items) {
        res.status(200).json({ status: 'success', data: items, parentData: parentData });
      } else {
        res.status(404).json({ status: 'error', message: 'Purchase quotation items not found' });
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
      const purchaseReceipt = await PurchaseReceipt.getByCustomerId(id, req);
      res.status(200).json({ status: 'success', data: purchaseReceipt });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const searchDocumentNo = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const document_no = req.body.document_no;
      const purchaseReceipt = await PurchaseReceipt.getSearchDocumentNo(document_no, req);
      if (purchaseReceipt) {
        const owner = await Employee.getById(purchaseReceipt.owner_id, req);
        const vendor = await BusinessPartner.getById(purchaseReceipt.vendor_id, req);
        const contactPersons = await BPContactPerson.getByBpId(purchaseReceipt.vendor_id, req);
        vendor.contactPersons = contactPersons;
        const bp_project = await BpProject.getById(purchaseReceipt.bp_project_id, req);
        purchaseReceipt.owner = owner;
        purchaseReceipt.vendor = vendor;
        purchaseReceipt.bp_project = bp_project;
        const items = await PurchaseReceiptItems.getByDeliveryId(purchaseReceipt.id, req);
        purchaseReceipt.items = items;
        const attachments_list = await Files.getByParentId('purchase_receipt', purchaseReceipt.id, req);
        purchaseReceipt.attachments_list = attachments_list;
        const freight_charges = await FreightCharges.getFreightCharges("purchase_receipt", purchaseReceipt.id, req);
        purchaseReceipt.freight_charges = freight_charges;

        const company_details = await CompanyDetails.getById(1, req);
        purchaseReceipt.company = company_details
      }

      res.status(200).json({ status: 'success', data: purchaseReceipt });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
}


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
      const incomingPay = await PurchaseReceipt.getById(id, req);

      if (incomingPay) {

        const salesInvItems = await PurchaseReceiptItems.getByDeliveryId(id, req);
        console.log("purhcaseInvItems:", salesInvItems)

        const orderItem = salesInvItems.filter(item => item.base_type === 'Orders');
        console.log("orderItem:", orderItem)
        if (orderItem.length > 0) {
          const result3 = await PurchaseOrderItems.updateReopenStatus(orderItem, userId, req, transaction);
          let stockItemArr = orderItem
            .filter(item => item.item_id)
            .map(item => {
              const quantity = item.converted_qty || item.quantity;
              const stock_price = quantity !== 0 ? (item.sub_total / quantity) : 0;
              console.log("stock_price:", stock_price)
              return {
                bp_id: incomingPay.vendor_id,
                bp_name: incomingPay.name,
                item_id: item.item_id,
                warehouse_id: item.warehouse_id,
                bin_id: item.bin_id,
                document_date: incomingPay.receipt_date,
                document_due_date: incomingPay.delivery_date,
                posting_date: incomingPay.receipt_date,
                document_type: 'purchase_receipt',
                document_id: id,
                document_no: incomingPay.receipt_no,
                out_qty: quantity,
                stock_price: stock_price,
                created_by: userId
              };
            });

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
        ipjournalData.remarks = 'Purchase Receipt - Cancelled';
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

      await PurchaseReceipt.cancelEntry(id, userId, req, transaction);
      // await transaction.rollback();
      await transaction.commit();
      console.log('Transaction committed successfully.');
      const result1 = await getAllSearchDetails(req);
      res.status(200).json({ status: 'success', message: 'Purchase Receipt cancelled successfully', data: result1 });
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
//       await PurchaseReceipt.cancelEntry(id, userId, req);
//       const result = await getAllSearchDetails(req);
//       res.status(200).json({ status: 'success', message: 'Purchase Receipt cancelled successfully', data: result });
//     });
//   } catch (error) {
//     res.status(500).json({ status: 'error', message: error.message });
//   }
// };

const getFirstLastNextPrevDocumentNo = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { document_id } = req.body;
      const salesOrder = await PurchaseReceipt.getFirstLastNextPrevDocumentNo(document_id, req);
      res.status(200).json({ status: 'success', data: salesOrder });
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

  const data = await PurchaseReceipt.getAllSearch(dataFilter, req);
  for (let index = 0; index < data.records.length; index++) {
    const element = data.records[index];
    element.locations = await Location.getById(element.location_id, req);
    const company = await UsersBranch.getByBranchId(element.branch_id, req);
    element.company_name = company?.company_name || ''
  }
  console.log("data:", data);
  return data;
}

const getAdvancePayment = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      let userId = req.user.id;
      const salesDeliveryItems = await PurchaseReceiptItems.getByParentId(id, req);
      console.log("salesDeliveryItems:", salesDeliveryItems)
      const salesOrderId = [...new Set(
        salesDeliveryItems
          .filter(item => item.base_type === 'Orders')
          .map(item => item.base_id)
      )];
      console.log("salesOrderId:", salesOrderId)

      const advPayment = await PurchaseAdvancepayItems.getByOrderIds(salesOrderId, req);
      console.log("advPayment:", advPayment)

      // const result = await getAllSearchDetails(req);

      res.status(200).json({ status: 'success', message: 'Purchase Order closed successfully', data: advPayment });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
}

function convertToSupplierCurrency(localValue, exchangeRate) {
  if (!exchangeRate || exchangeRate === 0) {
    return null; // or throw an error, or default value
  }
  return localValue / exchangeRate; // assuming rate = local per 1 supplier
}



module.exports = {
  create,
  getDropdownData,
  getAll,
  getById,
  update,
  deleteP,
  deleteItem,
  getNextItem,
  search,
  getBySelectedId,
  getByCustomerId,
  searchDocumentNo,
  cancelEntry,
  getFirstLastNextPrevDocumentNo,
  getAdvancePayment,
  checkAndCloseParentOrders
};