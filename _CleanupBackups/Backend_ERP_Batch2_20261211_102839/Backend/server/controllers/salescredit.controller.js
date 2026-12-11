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
const dayjs = require('dayjs');
const SalesOrderItems = require('../models/SalesOrderItems');
const SalesCreditItems = require('../models/SalesCreditItems');
const SalesCredit = require('../models/SalesCredit');
const BatchesSetup = require('../models/BatchesSetup');
const CostCenter = require('../models/CostCenter');
const UomGroup = require('../models/UomGroup');
const Items = require('../models/Items');
const TaxGroups = require('../models/TaxGroups');
const Files = require('../models/Files');
const Stocks = require('../models/Stocks');
const FreightCharges = require('../models/FreightCharges');
const MenuSettings = require('../models/MenuSettings');
const ApprovalTemplate = require('../models/ApprovalTemplate');
const ApprovalInbox = require('../models/ApprovalInbox');
const Message = require('../models/Message');
const DocumentNumbering = require('../models/DocumentNumbering');
const ApprovalTemplateStage = require('../models/ApprovalTemplateStage');
const ApprovalInboxStage = require('../models/ApprovalInboxStage');
const ApprovalInboxAuthorizer = require('../models/ApprovalInboxAuthorizer');
const ApprovalStageAuthorizer = require('../models/ApprovalStageAuthorizer');
const JournalEntry = require('../models/JournalEntry');
const JournalEntryAccounting = require('../models/JournalEntryAccounting');
const SalesInvoiceItems = require('../models/SalesInvoiceItems');
const CostProfitCenter = require('../models/CostProfitCenter');
const ChartAccount = require('../models/ChartAccount');
const User = require('../models/User');
const { compareDocumentChanges } = require('../utils/documentAudit');
const document_type = "Sales Credit Memo";
const BusinesspartnerAddress = require('../models/BusinesspartnerAddress');

const salesCreditMemoAuditConfig = {
  parentFields: [
    { field: 'credit_no', label: 'Credit Memo No' },
    { field: 'status', label: 'Status' },
    { field: 'credit_date', label: 'Credit Date' },
    { field: 'posting_date', label: 'Posting Date' },
    { field: 'due_date', label: 'Due Date' },
    { field: 'customer_id', label: 'Customer' },
    { field: 'name', label: 'Customer Name' },
    { field: 'contact_person_id', label: 'Contact Person' },
    { field: 'customer_ref_no', label: 'Customer Ref No' },
    { field: 'customer_order_no', label: 'Customer Order No' },
    { field: 'payment_term_id', label: 'Payment Terms' },
    { field: 'bp_project_id', label: 'Project' },
    { field: 'sales_emp_id', label: 'Sales Employee' },
    { field: 'owner_id', label: 'Owner' },
    { field: 'branch_id', label: 'Branch' },
    { field: 'branch_showroom_id', label: 'Branch Showroom' },
    { field: 'currency_id', label: 'Currency' },
    { field: 'currency_type', label: 'Currency Type' },
    { field: 'exchange_rate', label: 'Exchange Rate', numeric: true },
    { field: 'reason_id', label: 'Reason' },
    { field: 'remarks', label: 'Remarks' },
    { field: 'narration', label: 'Narration' },
    { field: 'sub_total', label: 'Subtotal', numeric: true },
    { field: 'discount_percent', label: 'Discount %', numeric: true },
    { field: 'discount', label: 'Discount', numeric: true },
    { field: 'tax', label: 'Tax', numeric: true },
    { field: 'freight', label: 'Freight', numeric: true },
    { field: 'freight_tax_amount', label: 'Freight Tax', numeric: true },
    { field: 'gross_amount', label: 'Gross Amount', numeric: true },
    { field: 'round_off', label: 'Round Off', numeric: true },
    { field: 'total', label: 'Total', numeric: true },
    { field: 'applied_amount', label: 'Applied Amount', numeric: true },
    { field: 'paid_amount', label: 'Paid Amount', numeric: true },
    { field: 'balance_amount', label: 'Balance Amount', numeric: true },
    { field: 'is_internal_reconsilation', label: 'Internal Reconciliation' }
  ],
  itemFields: [
    { field: 'item_no', label: 'Item No' },
    { field: 'quantity', label: 'Quantity', numeric: true },
    { field: 'unit_price', label: 'Unit Price', numeric: true },
    { field: 'mrp_unit_price', label: 'MRP Unit Price', numeric: true },
    { field: 'selling_price', label: 'Selling Price', numeric: true },
    { field: 'discount_percent', label: 'Discount %', numeric: true },
    { field: 'discount', label: 'Discount', numeric: true },
    { field: 'tax_code', label: 'Tax Code' },
    { field: 'tax_rate', label: 'Tax Rate', numeric: true },
    { field: 'tax_amount', label: 'Tax Amount', numeric: true },
    { field: 'sub_total', label: 'Subtotal', numeric: true },
    { field: 'total_after_discount', label: 'Total After Discount', numeric: true },
    { field: 'footer_discount', label: 'Footer Discount', numeric: true },
    { field: 'total', label: 'Total', numeric: true },
    { field: 'uom_code', label: 'UOM' },
    { field: 'warehouse_id', label: 'Warehouse' },
    { field: 'cost_center_id', label: 'Cost Center' },
    { field: 'remarks', label: 'Remarks' },
    { field: 'invoice_id', label: 'Invoice ID' },
    { field: 'base_type', label: 'Base Type' },
    { field: 'base_id', label: 'Base ID' },
    { field: 'base_line_id', label: 'Base Line ID' },
    { field: 'item_cost', label: 'Item Cost', numeric: true },
    { field: 'cost_head_1', label: 'Cost Head 1' },
    { field: 'cost_head_2', label: 'Cost Head 2' },
    { field: 'cost_head_3', label: 'Cost Head 3' },
    { field: 'cost_head_4', label: 'Cost Head 4' },
    { field: 'cost_head_5', label: 'Cost Head 5' },
    { field: 'cost_head_1_type', label: 'Cost Head 1 Type' },
    { field: 'cost_head_2_type', label: 'Cost Head 2 Type' },
    { field: 'cost_head_3_type', label: 'Cost Head 3 Type' },
    { field: 'cost_head_4_type', label: 'Cost Head 4 Type' },
    { field: 'cost_head_5_type', label: 'Cost Head 5 Type' }
  ]
};
// const create = async (req, res) => {
//   let transaction;
//   try {
//     await verifyToken(req, res, async () => {
//       const data = req.body;
//       let userId = req.user.id;
//       data.created_by = userId; // Assuming you have user authentication middleware
//       console.log("data:", data);
//       const pool = await getConnection(req);
//       transaction = new sql.Transaction(pool); // Create a transaction
//       await transaction.begin(); // Start the transaction
//       const nextItem = await DocumentNumbering.getByDocIdType(41, null, req);
//       if (nextItem) {
//         data.credit_no = nextItem;
//       }
//       let exchangeRate = data.exchange_rate;
//       const id = await SalesCredit.create(data, req, transaction);
//       const result2 = await SalesCreditItems.insertMultiple(id, data.items, userId, req, transaction);
//       // const result3 = await SalesOrderItems.updateStatus(data.items, userId);
//       let itemData = data.items;
//       const deliveryItem = itemData.some(item => item.base_type === 'sales_return');
//       // const invoiceItem = itemData.some(item => item.base_type === 'sales_invoice');
//       // if (invoiceItem) {
//       //   const result3 = await SalesInvoiceItems.updateStatus(data.items, userId, req, transaction);
//       // }
//       const directItem = itemData.some(item => item.base_type === '');

//       console.log("deliveryItem", deliveryItem)
//       console.log("directItem", directItem);



//       const distinctTaxCodes = [...new Set(itemData.map(item => item.tax_code).filter(Boolean))];

//       console.log("distinctTaxCodes", distinctTaxCodes)

//       const tax_groups = await TaxGroups.getByIds(distinctTaxCodes, req);
//       console.log("tax_groups", tax_groups)
//       if (directItem) {
//         let stockItemArr = [];
//         for (let index = 0; index < itemData.length; index++) {
//           const element = itemData[index];
//           const stockItem = {}
//           if (element.item_id != '' && element.item_id != null) {


//             stockItem.bp_id = data.customer_id;

//             stockItem.bp_name = data.name;
//             stockItem.item_id = element.item_id;
//             stockItem.warehouse_id = element?.warehouse_id;
//             stockItem.bin_id = element?.bin_id;
//             stockItem.document_date = data.invoice_date;
//             stockItem.document_due_date = data.invoice_date;
//             stockItem.posting_date = data.posting_date;
//             stockItem.document_type = 'sales_invoice';
//             stockItem.document_id = id;
//             stockItem.document_no = data.credit_no;
//             stockItem.in_qty = element.quantity;
//             // stockItem.out_qty = element.quantity;
//             stockItem.stock_price = element.unit_price;
//             //  stockItem.inventory_account = element.inventory_account;
//             //  stockItem.inventory_offset_account = element.inventory_offset_account;
//             //   stockItem.stock_total = element.stock_total;
//             //  stockItem.stock_available = element.stock_available;
//             stockItem.created_by = userId;
//             // const result4 = await Stocks.create(stockItem);
//             stockItemArr.push(stockItem);

//              const batchNo = `B${dayjs().format('YYMMDD')}${String(id).padStart(3, '0')}${String(index + 1).padStart(2, '0')}`;
//       batchItemArr.push({
//         base_type: 'sales_credit',
//         base_id: id,
//         base_line_id: element.id || index + 1,
//         batch: batchNo,
//         qty: element.quantity,
//         expiration_date: null,
//         mfr_date: null,
//         admission_date: data.posting_date,
//         location: element.selected_warehouse_name || null,
//         details: `Batch for ${element.item_name || element.item_no}`,
//         unit_cost: element.unit_price,
//         is_active: 1,
//         created_by: userId,
//         warehouse_id: element.warehouse_id,
//         item_id: element.item_id,
//         remaining_qty: element.quantity
//       });
//           }
//         }
//         console.log("stockItemArr:", stockItemArr);
//         const result4 = await Stocks.insertMultiple(stockItemArr, userId, req, transaction);
//       }

//       // Get next journal number
//       const next_journal = await JournalEntry.getLastItem(req);
//       const next_journal_no = next_journal ? parseInt(next_journal.journal_no) + 1 : 1;

//       // Fetch customer BP → accounts_receivable_id as control_account_id for vendor line
//       const customerBP = await BusinessPartner.getById(data.customer_id, req);
//       const customerControlAccount = customerBP?.accounts_receivable_id || null;

//       // Prepare base journal data
//       const journalData = {
//         journal_no: next_journal_no,
//         posting_date: data.posting_date,
//         due_date: null,
//         document_date: data.credit_date,
//         remarks: `Sales Credit Memo - ${data.name}`,
//         origin: "SCM",
//         origin_no: id,
//         trans_no: '',
//         trans_code: '',
//         bp_project_id: data.bp_project_id,
//         is_active: 1,
//         ref1: `Journal-Sales Credit Memo - ${data.credit_no}`,
//         ref2: '',
//         ref3: '',
//         total_amount: (data.total - data.round_off),
//         created_by: userId,
//         updated_by: userId,
//         accounting: []
//       };

//       // Credit account entry
//       const creditAccount = {
//         gl_account_id: data.customer_id,
//         debit: null,
//         credit: (data.total - data.round_off),
//         tax_amount: data.tax,
//         gross_value: (data.total - data.round_off),
//         bas_amount: data.sub_total,
//         remarks: "vendor",
//         created_by: userId,
//         credit_sc: convertToSupplierCurrency((data.total - data.round_off), exchangeRate),
//         control_account_id: customerControlAccount  // remarks=vendor → accounts_receivable_id
//       };
//       journalData.accounting.push(creditAccount);

//       //  console.log("freightAccount:", data.freight_charges);
//       let freightAccount = data.freight_charges || [];
//       const freightgroupedAccounts = new Map();

//       // Helper function to initialize or update account entries
//       const updateAccount = (accountId, type, amount, element) => {
//         if (!freightgroupedAccounts.has(accountId)) {
//           freightgroupedAccounts.set(accountId, {
//             gl_account_id: accountId,
//             debit: null,
//             credit: 0,
//             tax_amount: 0,
//             gross_value: 0,
//             bas_amount: 0,
//             remarks: `freight-${type}`,
//             created_by: userId,
//             control_account_id: accountId  // not vendor → gl_account_id = control_account_id
//           });
//         }

//         const account = freightgroupedAccounts.get(accountId);
//         const netAmount = element.net_amount || 0;
//         const taxAmount = element.tax_amount || 0;

//         if (type === 'revenue') {
//           account.debit += netAmount;
//           account.tax_amount += taxAmount;
//           account.gross_value += element.gross_amount || 0;
//           account.bas_amount += netAmount;
//           account.debit_sc += convertToSupplierCurrency(netAmount, exchangeRate)
//         } else if (type === 'tax') {
//           account.debit += taxAmount;
//           account.tax_amount += taxAmount;
//           account.gross_value += taxAmount;
//           account.bas_amount += taxAmount;
//           account.debit_sc += convertToSupplierCurrency(taxAmount, exchangeRate)
//         }
//       };
//       if (freightAccount.length > 0) {
//         for (const element of freightAccount) {
//           element.created_by = userId;
//           element.invoice_id = id;

//           if (element.freight_id !== "" && element.net_amount != 0) {

//             if (!element.revenue_account_id) {
//               await transaction.rollback(); // Rollback on error
//               return res.status(201).json({ // 400 = Bad Request (more appropriate than 201)
//                 status: 'error',
//                 message: `Please set Freight charges Revenue G/L account.`
//               });
//             }
//             if (!element.output_gl_account_id) {
//               await transaction.rollback(); // Rollback on error
//               return res.status(201).json({ // 400 = Bad Request (more appropriate than 201)
//                 status: 'error',
//                 message: `Please set Freight charges Tax Output G/L  account.`
//               });
//             }
//             // Process revenue account
//             updateAccount(element.revenue_account_id, 'revenue', element.net_amount, element);
//             // console.log("revenue_account_id:",element.revenue_account_id);
//             // Process tax account
//             updateAccount(element.output_gl_account_id, 'tax', element.tax_amount, element);

//             // console.log("output_gl_account_id:",element.output_gl_account_id);
//           }
//         }

//         journalData.accounting.push(...freightgroupedAccounts.values());
//       }
//       // Group item accounts
//       // const groupedAccounts = new Map();
//       const groupedAccounts = [];
//       const taxGroups = new Map();
//       for (const element of data.items) {
//         element.created_by = userId;
//         element.invoice_id = id;

//         if (element.item_no !== "") {
//           // const credit_accountId = element.inventory_account_id;
//           console.log("return_account_id: ", element.return_account_id);
//           // if (!groupedAccounts.has(credit_accountId)) {
//           //   groupedAccounts.set(credit_accountId, {
//           //     gl_account_id: credit_accountId,
//           //     debit: 0,
//           //     credit: null,
//           //     tax_amount: 0,
//           //     gross_value: 0,
//           //     bas_amount: 0,
//           //     remarks: null,
//           //     created_by: userId
//           //   });
//           // }

//           // const credit_account = groupedAccounts.get(credit_accountId);
//           // credit_account.credit += element.total || 0;
//           // credit_account.tax_amount += element.tax_amount || 0;
//           // credit_account.gross_value += element.total || 0;
//           // credit_account.bas_amount += element.sub_total || 0;

//           const debit_accountId = element.return_account_id;

//           if (!debit_accountId) {
//             await transaction.rollback(); // Rollback on error
//             return res.status(201).json({ // 400 = Bad Request (more appropriate than 201)
//               status: 'error',
//               message: `Some items are didn't set Return account.Please set the Return account.`
//             });
//           }

//           let cost_head_1_type = element.cost_head_1_type;
//           let cost_head_1 = element.cost_head_1;
//           let cost_head_2_type = element.cost_head_2_type;
//           let cost_head_2 = element.cost_head_2;
//           let cost_head_3_type = element.cost_head_3_type;
//           let cost_head_3 = element.cost_head_3;
//           let cost_head_4_type = element.cost_head_4_type;
//           let cost_head_4 = element.cost_head_4;
//           let cost_head_5_type = element.cost_head_5_type;
//           let cost_head_5 = element.cost_head_5;


//           const [
//             cost_head_type_1,
//             cost_head_type_2,
//             cost_head_type_3,
//             cost_head_type_4,
//             cost_head_type_5,
//           ] = await Promise.all([
//             CostProfitCenter.getTypeById(cost_head_1_type, cost_head_1, req),
//             CostProfitCenter.getTypeById(cost_head_2_type, cost_head_2, req),
//             CostProfitCenter.getTypeById(cost_head_3_type, cost_head_3, req),
//             CostProfitCenter.getTypeById(cost_head_4_type, cost_head_4, req),
//             CostProfitCenter.getTypeById(cost_head_5_type, cost_head_5, req),
//           ]);

//           // Collect heads
//           const heads = [
//             [cost_head_1_type, cost_head_1, cost_head_type_1],
//             [cost_head_2_type, cost_head_2, cost_head_type_2],
//             [cost_head_3_type, cost_head_3, cost_head_type_3],
//             [cost_head_4_type, cost_head_4, cost_head_type_4],
//             [cost_head_5_type, cost_head_5, cost_head_type_5],
//           ];

//           // Get ledger details
//           let ledgerDebitAccount = await ChartAccount.getLedgerById(debit_accountId, req);
//           console.log('ledgerDebitAccount:', ledgerDebitAccount);

//           let ledgerDebitAccountName = ledgerDebitAccount.account_name;

//           // Decide what we need: Cost Center or Profit Center
//           const requiredType =
//             (ledgerDebitAccountName !== "Assets" &&
//               ledgerDebitAccountName !== "Liabilities" &&
//               ledgerDebitAccountName !== "Capital and Reserves")
//               ? "Cost Center"
//               : "Profit Center";



//           // Build debit heads dynamically
//           const debitHeads = heads.map(([type, head, obj]) => {
//             return (obj.cost_type === requiredType || obj.cost_type === "Both")
//               ? { type, head }
//               : { type: null, head: null };
//           });


//           groupedAccounts.push({
//             gl_account_id: debit_accountId,
//             debit: element.total,
//             credit: null,
//             tax_amount: element.tax_amount,
//             gross_value: element.total,
//             bas_amount: element.sub_total,
//             remarks: 'return',
//             created_by: userId,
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
//             debit_sc: convertToSupplierCurrency(element.total, exchangeRate),
//             control_account_id: debit_accountId  // not vendor → gl_account_id = control_account_id
//           });



//           // if (!groupedAccounts.has(debit_accountId)) {
//           //   groupedAccounts.set(debit_accountId, {
//           //     gl_account_id: debit_accountId,
//           //     debit: 0,
//           //     credit: null,
//           //     tax_amount: 0,
//           //     gross_value: 0,
//           //     bas_amount: 0,
//           //     remarks: null,
//           //     created_by: userId
//           //   });
//           // }

//           // const debit_account = groupedAccounts.get(debit_accountId);
//           // debit_account.debit += element.total || 0;
//           // debit_account.tax_amount += element.tax_amount || 0;
//           // debit_account.gross_value += element.total || 0;
//           // debit_account.bas_amount += element.sub_total || 0;

//           // NEW: Group by tax_code for tax amounts
//           if (element.tax_code && element.tax_amount) {
//             if (!taxGroups.has(element.tax_code)) {
//               taxGroups.set(element.tax_code, {
//                 tax_code: element.tax_code,
//                 tax_amount: 0,
//                 tax_debit_account: null, // Will be populated later
//                 created_by: userId
//               });
//             }

//             const taxGroup = taxGroups.get(element.tax_code);
//             taxGroup.tax_amount += element.tax_amount || 0;
//           }
//         }
//       }
//       console.log("groupedAccounts:", groupedAccounts)
//       // Add grouped accounts to journal
//       journalData.accounting.push(...Array.from(groupedAccounts.values()));



//       let taxGroupsValue = [];
//       taxGroupsValue.push(...Array.from(taxGroups.values()));
//       console.log("tax_groups:", tax_groups);
//       const taxGroupsMap = new Map(
//         tax_groups.map(group => [group.id, group.output_gl_account_id])
//       );
//       console.log("taxGroupsMap", taxGroupsMap);
//       const tax_debit_account1 = taxGroupsMap.get(3);
//       console.log("tax_debit_account1", tax_debit_account1);
//       console.log("taxGroupsValue-------:", taxGroupsValue);
//       if (taxGroupsValue && taxGroupsValue.length) {
//         // First get all tax groups in a map for efficient lookup

//         for (const ele of taxGroupsValue) {
//           console.log("taxGroup-------:", ele.tax_code);

//           // Get the debit account for this tax code
//           const tax_debit_account = taxGroupsMap.get(parseInt(ele.tax_code));
//           console.log("tax_debit_account2", tax_debit_account);

//           journalData.accounting.push({
//             gl_account_id: tax_debit_account, // Single value, not array
//             debit: ele.tax_amount || 0,  // Ensure number
//             credit: null,
//             tax_amount: null,
//             gross_value: null,
//             bas_amount: null,
//             created_by: userId,
//             remarks: `tax`, // Added for traceability
//             debit_sc: convertToSupplierCurrency(ele.tax_amount, exchangeRate),
//             control_account_id: tax_debit_account  // not vendor → gl_account_id = control_account_id
//           });
//         }
//       }

//       if (directItem) {
//         // const groupedAccounts = new Map();
//         const groupedAccounts = [];
//         const taxGroups = new Map();
//         for (const element of data.items) {
//           element.created_by = userId;
//           element.invoice_id = id;

//           if (element.item_no !== "") {
//             let cost_head_1_type = element.cost_head_1_type;
//             let cost_head_1 = element.cost_head_1;
//             let cost_head_2_type = element.cost_head_2_type;
//             let cost_head_2 = element.cost_head_2;
//             let cost_head_3_type = element.cost_head_3_type;
//             let cost_head_3 = element.cost_head_3;
//             let cost_head_4_type = element.cost_head_4_type;
//             let cost_head_4 = element.cost_head_4;
//             let cost_head_5_type = element.cost_head_5_type;
//             let cost_head_5 = element.cost_head_5;


//             const [
//               cost_head_type_1,
//               cost_head_type_2,
//               cost_head_type_3,
//               cost_head_type_4,
//               cost_head_type_5,
//             ] = await Promise.all([
//               CostProfitCenter.getTypeById(cost_head_1_type, cost_head_1, req),
//               CostProfitCenter.getTypeById(cost_head_2_type, cost_head_2, req),
//               CostProfitCenter.getTypeById(cost_head_3_type, cost_head_3, req),
//               CostProfitCenter.getTypeById(cost_head_4_type, cost_head_4, req),
//               CostProfitCenter.getTypeById(cost_head_5_type, cost_head_5, req),
//             ]);
//             // Collect heads
//             const heads = [
//               [cost_head_1_type, cost_head_1, cost_head_type_1],
//               [cost_head_2_type, cost_head_2, cost_head_type_2],
//               [cost_head_3_type, cost_head_3, cost_head_type_3],
//               [cost_head_4_type, cost_head_4, cost_head_type_4],
//               [cost_head_5_type, cost_head_5, cost_head_type_5],
//             ];



//             const credit_accountId = element.costofgoods_account_id;

//             let ledgerCreditAccount = await ChartAccount.getLedgerById(credit_accountId, req);
//             console.log('ledgerCreditAccount:', ledgerCreditAccount)
//             let ledgerCreditAccountName = ledgerCreditAccount.account_name;

//             // Decide what we need: Cost Center or Profit Center
//             const requiredCreditType =
//               (ledgerCreditAccountName !== "Assets" &&
//                 ledgerCreditAccountName !== "Liabilities" &&
//                 ledgerCreditAccountName !== "Capital and Reserves")
//                 ? "Cost Center"
//                 : "Profit Center";


//             // Build debit heads dynamically
//             const creditHeads = heads.map(([type, head, obj]) => {
//               return (obj.cost_type === requiredCreditType || obj.cost_type === "Both")
//                 ? { type, head }
//                 : { type: null, head: null };
//             });


//             groupedAccounts.push({
//               gl_account_id: credit_accountId,
//               debit: 0,
//               credit: element.total,
//               tax_amount: element.tax_amount,
//               gross_value: element.total,
//               bas_amount: element.sub_total,
//               remarks: 'cogs',
//               created_by: userId,
//               cost_head_1_type: creditHeads[0].type,
//               cost_head_1: creditHeads[0].head,
//               cost_head_2_type: creditHeads[1].type,
//               cost_head_2: creditHeads[1].head,
//               cost_head_3_type: creditHeads[2].type,
//               cost_head_3: creditHeads[2].head,
//               cost_head_4_type: creditHeads[3].type,
//               cost_head_4: creditHeads[3].head,
//               cost_head_5_type: creditHeads[4].type,
//               cost_head_5: creditHeads[4].head,
//               credit_sc: convertToSupplierCurrency(element.total, exchangeRate),
//               control_account_id: credit_accountId  // not vendor → gl_account_id = control_account_id
//             });



//             // if (!groupedAccounts.has(credit_accountId)) {
//             //   groupedAccounts.set(credit_accountId, {
//             //     gl_account_id: credit_accountId,
//             //     debit: 0,
//             //     credit: null,
//             //     tax_amount: 0,
//             //     gross_value: 0,
//             //     bas_amount: 0,
//             //     remarks: null,
//             //     created_by: userId,
//             //      cost_head_1_type: debit_cost_head_1_type,
//             //     cost_head_1: debit_cost_head_1,
//             //     cost_head_2_type: debit_cost_head_2_type,
//             //     cost_head_2: debit_cost_head_2,
//             //     cost_head_3_type: debit_cost_head_3_type,
//             //     cost_head_3: debit_cost_head_3,
//             //     cost_head_4_type: debit_cost_head_4_type,
//             //     cost_head_4: debit_cost_head_4,
//             //     cost_head_5_type: debit_cost_head_5_type,
//             //     cost_head_5: debit_cost_head_5
//             //   });
//             // }

//             // const credit_account = groupedAccounts.get(credit_accountId);
//             // credit_account.credit += element.total || 0;
//             // credit_account.tax_amount += element.tax_amount || 0;
//             // credit_account.gross_value += element.total || 0;
//             // credit_account.bas_amount += element.sub_total || 0;



//             const debit_accountId = element.inventory_account_id;
//             let ledgerDebitAccount = await ChartAccount.getLedgerById(debit_accountId, req);
//             console.log('ledgerDebitAccount:', ledgerDebitAccount);

//             let ledgerDebitAccountName = ledgerDebitAccount.account_name;

//             // Decide what we need: Cost Center or Profit Center
//             const requiredType =
//               (ledgerDebitAccountName !== "Assets" &&
//                 ledgerDebitAccountName !== "Liabilities" &&
//                 ledgerDebitAccountName !== "Capital and Reserves")
//                 ? "Cost Center"
//                 : "Profit Center";



//             // Build debit heads dynamically
//             const debitHeads = heads.map(([type, head, obj]) => {
//               return (obj.cost_type === requiredType || obj.cost_type === "Both")
//                 ? { type, head }
//                 : { type: null, head: null };
//             });


//             groupedAccounts.push({
//               gl_account_id: debit_accountId,
//               debit: element.total,
//               credit: 0,
//               tax_amount: element.tax_amount,
//               gross_value: element.total,
//               bas_amount: element.sub_total,
//               remarks: null,
//               created_by: userId,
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
//               debit_sc: convertToSupplierCurrency(element.total, exchangeRate),
//               control_account_id: debit_accountId  // not vendor → gl_account_id = control_account_id
//             });



//             // if (!groupedAccounts.has(debit_accountId)) {
//             //   groupedAccounts.set(debit_accountId, {
//             //     gl_account_id: debit_accountId,
//             //     debit: 0,
//             //     credit: null,
//             //     tax_amount: 0,
//             //     gross_value: 0,
//             //     bas_amount: 0,
//             //     remarks: null,
//             //     created_by: userId,
//             //     cost_head_1_type: credit_cost_head_1_type,
//             //     cost_head_1: credit_cost_head_1,
//             //     cost_head_2_type: credit_cost_head_2_type,
//             //     cost_head_2: credit_cost_head_2,
//             //     cost_head_3_type: credit_cost_head_3_type,
//             //     cost_head_3: credit_cost_head_3,
//             //     cost_head_4_type: credit_cost_head_4_type,
//             //     cost_head_4: credit_cost_head_4,
//             //     cost_head_5_type: credit_cost_head_5_type,
//             //     cost_head_5: credit_cost_head_5
//             //   });
//             // }

//             // const debit_account = groupedAccounts.get(debit_accountId);
//             // debit_account.debit += element.total || 0;
//             // debit_account.tax_amount += element.tax_amount || 0;
//             // debit_account.gross_value += element.total || 0;
//             // debit_account.bas_amount += element.sub_total || 0;

//             // NEW: Group by tax_code for tax amounts
//             // if (element.tax_code && element.tax_amount) {
//             //   if (!taxGroups.has(element.tax_code)) {
//             //     taxGroups.set(element.tax_code, {
//             //       tax_code: element.tax_code,
//             //       tax_amount: 0,
//             //       tax_debit_account: null, // Will be populated later
//             //       created_by: userId
//             //     });
//             //   }

//             //   const taxGroup = taxGroups.get(element.tax_code);
//             //   taxGroup.tax_amount += element.tax_amount || 0;
//             // }
//           }
//         }
//         console.log("groupedAccounts:", groupedAccounts)
//         // Add grouped accounts to journal
//         journalData.accounting.push(...Array.from(groupedAccounts.values()));
//       }

//       const sum_of_credit = journalData.accounting.reduce((sum, item) => {
//         return sum + (Number(item.credit) || 0);
//       }, 0);

//       const sum_of_debit = journalData.accounting.reduce((sum, item) => {
//         return sum + (Number(item.debit) || 0);
//       }, 0);

//       // Compare with tolerance for floating-point errors
//       const isBalanced = Math.abs(sum_of_credit - sum_of_debit) < 0.01; // Adjust tolerance as needed
//       if (!isBalanced) {
//         await transaction.rollback(); // Rollback on error
//         return res.status(201).json({ // 400 = Bad Request (more appropriate than 201)
//           status: 'error',
//           message: `Journal entry unbalanced. Credits (${sum_of_credit.toFixed(2)}) ≠ Debits (${sum_of_debit.toFixed(2)}).`
//         });
//       }

//       console.log("journalData.accounting:", journalData.accounting)
//       const journalId = await JournalEntry.create(journalData, req, transaction);
//       if (journalId) {
//         await JournalEntryAccounting.insertMultiple(journalId, journalData.accounting, userId, req, transaction);
//         await SalesCredit.updateJournalId(id, journalId, userId, req, transaction);
//       }
//       if (data.freight_charges) {
//         await FreightCharges.insertOrUpdateMultiple("sales_credit", id, data.freight_charges, userId, req, transaction);
//       }
//       if (id && data.attachments_list) {
//         const attachments = data.attachments_list;
//         const attachmentIds = attachments.map(attachment => attachment.id);
//         const result4 = await Files.updateParentId('sales_credit', id, attachmentIds, req, transaction);
//       }
//       const menu_id = await MenuSettings.getIdByName(document_type, req);
//       const approvalDetails = await ApprovalTemplate.getApprovalDetails(userId, menu_id, req);
//       if (approvalDetails) {
//         const approvalData = {}
//         approvalData.document_type = document_type;
//         approvalData.document_id = id;
//         approvalData.template_id = approvalDetails.template_id;
//         //approvalData.stage_id = approvalDetails.stage_id;
//         approvalData.authorizer_id = approvalDetails.authorizer_ids;
//         const authorizer_ids = approvalDetails.authorizer_ids.split(",");

//         const stage_data = await ApprovalTemplateStage.getByTemplateId(approvalDetails.template_id, req);
//         console.log("stage_data:", stage_data);
//         approvalData.stage_id = stage_data[0].stage_id;
//         const approvalInbox = await ApprovalInbox.insertOrUpdate(approvalData, userId, req, transaction);
//         if (approvalInbox) {
//           const document_ids = approvalInbox.id.toString();
//           if (stage_data) {
//             await ApprovalInboxStage.insertOrUpdateMultiple(approvalInbox.id, stage_data, userId, req, transaction)
//             const fisrt_stage = stage_data[0];
//             const stage_authorizer = await ApprovalStageAuthorizer.getByStageId(fisrt_stage.stage_id, req);
//             console.log("stage_authorizer:", stage_authorizer)
//             if (stage_authorizer.length > 0) {
//               const authorizerIds = stage_authorizer.map(item => item.authorizer_id);
//               await ApprovalInboxAuthorizer.insertOrUpdateMultiple(approvalInbox.id, fisrt_stage.stage_id, authorizerIds, userId, req, transaction);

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
//                 }
//                 await Message.insert(msgData, req, transaction);
//               }
//             }
//           }
//         }

//         await SalesCredit.updateParentStatus(id, 'Pending', userId, req, transaction);

//       }
//       if (id) {
//         //await DocumentNumbering.updateNextNo(38, data.branch_id, req, transaction);
//         await DocumentNumbering.updateNextNo(41, null, req, transaction);
//       }
//       // await transaction.rollback();
//       await transaction.commit();
//       console.log('Transaction committed successfully.');
//       const result1 = await getAllSearchDetails(req);
//       res.status(201).json({ status: 'success', message: 'Sales Credit Memo created successfully', data: result1 });
//     });
//   } catch (error) {
//     if (transaction) {
//       await transaction.rollback(); // Rollback on error
//       console.log('Transaction rolled back due to error.');
//     }
//     return res.status(401).json({ status: 'error', message: "Unauthorized" });
//   }
// };

const create = async (req, res) => {
  let transaction;
  try {
    await verifyToken(req, res, async () => {
      const data = req.body;
      let userId = req.user.id;
      data.created_by = userId; // Assuming you have user authentication middleware
      console.log("data:", data);
      const pool = await getConnection(req);
      transaction = new sql.Transaction(pool); // Create a transaction
      await transaction.begin(); // Start the transaction
      const nextItem = await DocumentNumbering.getByDocIdType(41, null, req);
      if (nextItem) {
        data.credit_no = nextItem;
      }
      let exchangeRate = data.exchange_rate;
      const id = await SalesCredit.create(data, req, transaction);
      const result2 = await SalesCreditItems.insertMultiple(id, data.items, userId, req, transaction);
      // const result3 = await SalesOrderItems.updateStatus(data.items, userId);

      // Decrement remaining_qty on the source Sales Invoice line(s) this credit memo consumes
      await SalesInvoiceItems.decrementRemainingQty(data.items, userId, req, transaction);

      let itemData = data.items;
      const deliveryItem = itemData.some(item => item.base_type === 'sales_return');
      // const invoiceItem = itemData.some(item => item.base_type === 'sales_invoice');
      // if (invoiceItem) {
      //   const result3 = await SalesInvoiceItems.updateStatus(data.items, userId, req, transaction);
      // }
      const directItem = itemData.some(item => !item.base_type || item.base_type === '');

      console.log("deliveryItem", deliveryItem)
      console.log("directItem", directItem);



      const distinctTaxCodes = [...new Set(itemData.map(item => item.tax_code).filter(Boolean))];

      console.log("distinctTaxCodes", distinctTaxCodes)

      const tax_groups = await TaxGroups.getByIds(distinctTaxCodes, req);
      console.log("tax_groups", tax_groups)

      // ===================== STOCK + BATCH POSTING =====================
      // Every item line posts a stock movement (goods coming back in).
      // How the BATCH side is handled depends on base_type:
      //   - '' (direct item, no source doc)          -> create a brand new batches_setup row
      //   - 'sales_return' / 'sales_invoice' (traced) -> increment remaining_qty on the EXISTING
      //                                                  batch row that the source line belongs to,
      //                                                  instead of forking a new batch record
      {
        let stockItemArr = [];
        let newBatchArr = [];   // new batches_setup rows for direct items
        let batchUpdates = [];  // remaining_qty increments for return/invoice items

        for (let index = 0; index < itemData.length; index++) {
          const element = itemData[index];
          const stockItem = {}
          if (element.item_id != '' && element.item_id != null) {

            stockItem.bp_id = data.customer_id;
            stockItem.bp_name = data.name;
            stockItem.item_id = element.item_id;
            stockItem.warehouse_id = element?.warehouse_id;
            stockItem.bin_id = element?.bin_id;
            // stockItem.document_date = data.invoice_date;
            // stockItem.document_due_date = data.invoice_date;
            stockItem.document_date = data.credit_date;
            stockItem.document_due_date = data.credit_date;
            stockItem.posting_date = data.posting_date;
            stockItem.document_type = 'sales_credit'; // fixed: was hardcoded 'sales_invoice'
            stockItem.document_id = id;
            stockItem.document_no = data.credit_no;
            stockItem.in_qty = element.quantity;
            // stockItem.out_qty = element.quantity;
            stockItem.stock_price = element.unit_price;
            //  stockItem.inventory_account = element.inventory_account;
            //  stockItem.inventory_offset_account = element.inventory_offset_account;
            //   stockItem.stock_total = element.stock_total;
            //  stockItem.stock_available = element.stock_available;
            stockItem.created_by = userId;
            // const result4 = await Stocks.create(stockItem);
            stockItemArr.push(stockItem);

            if (!element.base_type || element.base_type === '') {
              // Direct item -> no source document to trace back to, so create a fresh batch
              const batchNo = `B${dayjs().format('YYMMDD')}${String(id).padStart(3, '0')}${String(index + 1).padStart(2, '0')}`;
              newBatchArr.push({
                base_type: 'sales_credit',
                base_id: id,
                base_line_id: element.id || index + 1,
                batch: batchNo,
                qty: element.quantity,
                attribute1: null,
                attribute2: null,
                expiration_date: null,
                mfr_date: null,
                admission_date: data.posting_date,
                location: element.selected_warehouse_name || null,
                details: `Batch for ${element.item_name || element.item_no}`,
                unit_cost: element.unit_price,
                is_active: 1,
                created_by: userId,
                warehouse_id: element.warehouse_id,
                allocated: null,
                allocated_qty: null,
                item_id: element.item_id,
                remaining_qty: element.quantity
              });
            } else if (element.base_type === 'Return' || element.base_type === 'Invoice') {
              // Traced item -> the batch already exists against the source doc line,
              // just add the returned qty back to remaining_qty instead of creating a new row.
              // NOTE: requires element.base_id / element.base_line_id to be sent from the
              // frontend, pointing at the original sales_return/sales_invoice line this
              // credit memo line is reversing. If those fields aren't present yet in the
              // payload, this branch cannot resolve the correct batch and will fail below.
              if (!element.base_id || !element.base_line_id) {
                await transaction.rollback();
                return res.status(400).json({
                  status: 'error',
                  message: `Missing source document reference (base_id/base_line_id) for item ${element.item_no}; cannot trace batch.`
                });
              }
              batchUpdates.push({
                base_type: element.base_type,
                base_id: element.base_id,
                base_line_id: element.base_line_id,
                item_id: element.item_id,
                warehouse_id: element.warehouse_id,
                qty: element.quantity
              });
            }
          }
        }
        console.log("stockItemArr:", stockItemArr);
        console.log("newBatchArr:", newBatchArr);
        console.log("batchUpdates:", batchUpdates);

        const result4 = await Stocks.insertMultiple(stockItemArr, userId, req, transaction);

        if (newBatchArr.length > 0) {
          await BatchesSetup.insertNewBatches(newBatchArr, userId, req, transaction);
        }

        if (batchUpdates.length > 0) {
          for (const bu of batchUpdates) {
            // Always create a NEW batch row for this credit memo line — never merge
            // into an existing batch for this item/warehouse, even if one already exists.
            const newBatchNo = `B${dayjs().format('YYMMDD')}${String(id).padStart(3, '0')}${String(bu.base_line_id).padStart(3, '0')}`;
            await BatchesSetup.insertNewBatches([{
              base_type: 'sales_credit',
              base_id: id,
              base_line_id: bu.base_line_id,
              item_id: bu.item_id,
              warehouse_id: bu.warehouse_id,
              batch: newBatchNo,
              qty: bu.qty,
              remaining_qty: bu.qty,
              is_active: 1
            }], userId, req, transaction);
          }
        }
      }
      // =================== END STOCK + BATCH POSTING ===================

      // Get next journal number
      const next_journal = await JournalEntry.getLastItem(req);
      const next_journal_no = next_journal ? parseInt(next_journal.journal_no) + 1 : 1;

      // Fetch customer BP → accounts_receivable_id as control_account_id for vendor line
      const customerBP = await BusinessPartner.getById(data.customer_id, req);
      const customerControlAccount = customerBP?.accounts_receivable_id || null;

      // Prepare base journal data
      const journalData = {
        journal_no: next_journal_no,
        posting_date: data.posting_date,
        due_date: null,
        document_date: data.credit_date,
        remarks: `Sales Credit Memo - ${data.name}`,
        origin: "SCM",
        origin_no: id,
        trans_no: '',
        trans_code: '',
        bp_project_id: data.bp_project_id,
        is_active: 1,
        ref1: `Journal-Sales Credit Memo - ${data.credit_no}`,
        ref2: '',
        ref3: '',
        total_amount: (data.total - data.round_off),
        created_by: userId,
        updated_by: userId,
        accounting: []
      };

      // Credit account entry
      const creditAccount = {
        gl_account_id: data.customer_id,
        debit: null,
        credit: (data.total - data.round_off),
        tax_amount: data.tax,
        gross_value: (data.total - data.round_off),
        bas_amount: data.sub_total,
        remarks: "vendor",
        created_by: userId,
        credit_sc: convertToSupplierCurrency((data.total - data.round_off), exchangeRate),
        control_account_id: customerControlAccount  // remarks=vendor → accounts_receivable_id
      };
      journalData.accounting.push(creditAccount);

      //  console.log("freightAccount:", data.freight_charges);
      let freightAccount = data.freight_charges || [];
      const freightgroupedAccounts = new Map();

      // Helper function to initialize or update account entries
      const updateAccount = (accountId, type, amount, element) => {
        if (!freightgroupedAccounts.has(accountId)) {
          freightgroupedAccounts.set(accountId, {
            gl_account_id: accountId,
            debit: null,
            credit: 0,
            tax_amount: 0,
            gross_value: 0,
            bas_amount: 0,
            remarks: `freight-${type}`,
            created_by: userId,
            control_account_id: accountId  // not vendor → gl_account_id = control_account_id
          });
        }

        const account = freightgroupedAccounts.get(accountId);
        const netAmount = element.net_amount || 0;
        const taxAmount = element.tax_amount || 0;

        if (type === 'revenue') {
          account.debit += netAmount;
          account.tax_amount += taxAmount;
          account.gross_value += element.gross_amount || 0;
          account.bas_amount += netAmount;
          account.debit_sc += convertToSupplierCurrency(netAmount, exchangeRate)
        } else if (type === 'tax') {
          account.debit += taxAmount;
          account.tax_amount += taxAmount;
          account.gross_value += taxAmount;
          account.bas_amount += taxAmount;
          account.debit_sc += convertToSupplierCurrency(taxAmount, exchangeRate)
        }
      };
      if (freightAccount.length > 0) {
        for (const element of freightAccount) {
          element.created_by = userId;
          element.invoice_id = id;

          // if (element.freight_id !== "" && element.net_amount != 0) {
          if (element.freight_id !== "" && element.freight_id != null && (Number(element.net_amount) || 0) !== 0) {

            const freightRevenueAcc = await getFreightAccountByCompany(data.branch_id, element.freight_id, req);
            if (!freightRevenueAcc) {
              await transaction.rollback();
              return res.status(201).json({
                status: 'error',
                message: `Revenue account is not set for freight "${element.freight_name}" for the selected company. Please set it in Freight Setup.`
              });
            }
            // if (!element.output_gl_account_id) {
            if ((Number(element.tax_amount) || 0) > 0 && !element.output_gl_account_id) {
              await transaction.rollback(); // Rollback on error
              return res.status(201).json({ // 400 = Bad Request (more appropriate than 201)
                status: 'error',
                message: `Please set Freight charges Tax Output G/L  account.`
              });
            }
            // Process revenue account
            updateAccount(freightRevenueAcc, 'revenue', element.net_amount, element);
            // console.log("revenue_account_id:",element.revenue_account_id);
            // Process tax account
            // updateAccount(element.output_gl_account_id, 'tax', element.tax_amount, element);
            if ((Number(element.tax_amount) || 0) > 0) {
              updateAccount(element.output_gl_account_id, 'tax', element.tax_amount, element);
            }

            // console.log("output_gl_account_id:",element.output_gl_account_id);
          }
        }

        journalData.accounting.push(...freightgroupedAccounts.values());
      }
      // Group item accounts
      // const groupedAccounts = new Map();
      const groupedAccounts = [];
      const taxGroups = new Map();
      for (const element of data.items) {
        element.created_by = userId;
        element.invoice_id = id;

        if (element.item_no !== "") {
          // const credit_accountId = element.inventory_account_id;
          console.log("return_account_id: ", element.return_account_id);
          // if (!groupedAccounts.has(credit_accountId)) {
          //   groupedAccounts.set(credit_accountId, {
          //     gl_account_id: credit_accountId,
          //     debit: 0,
          //     credit: null,
          //     tax_amount: 0,
          //     gross_value: 0,
          //     bas_amount: 0,
          //     remarks: null,
          //     created_by: userId
          //   });
          // }

          // const credit_account = groupedAccounts.get(credit_accountId);
          // credit_account.credit += element.total || 0;
          // credit_account.tax_amount += element.tax_amount || 0;
          // credit_account.gross_value += element.total || 0;
          // credit_account.bas_amount += element.sub_total || 0;

          const debit_accountId = element.return_account_id || await getReturnAccountId(element.item_id, element.warehouse_id, req);
          // console.log('RETURN ACCOUNT CHECK:', { item_no: element.item_no, item_id: element.item_id, warehouse_id: element.warehouse_id, return_account_id: element.return_account_id, base_type: element.base_type, base_id: element.base_id });
          if (!debit_accountId) {
            await transaction.rollback(); // Rollback on error
            return res.status(201).json({ // 400 = Bad Request (more appropriate than 201)
              status: 'error',
              message: `Some items are didn't set Return account.Please set the Return account.`
            });
          }

          let cost_head_1_type = element.cost_head_1_type;
          let cost_head_1 = element.cost_head_1;
          let cost_head_2_type = element.cost_head_2_type;
          let cost_head_2 = element.cost_head_2;
          let cost_head_3_type = element.cost_head_3_type;
          let cost_head_3 = element.cost_head_3;
          let cost_head_4_type = element.cost_head_4_type;
          let cost_head_4 = element.cost_head_4;
          let cost_head_5_type = element.cost_head_5_type;
          let cost_head_5 = element.cost_head_5;


          const [
            cost_head_type_1,
            cost_head_type_2,
            cost_head_type_3,
            cost_head_type_4,
            cost_head_type_5,
          ] = await Promise.all([
            CostProfitCenter.getTypeById(cost_head_1_type, cost_head_1, req),
            CostProfitCenter.getTypeById(cost_head_2_type, cost_head_2, req),
            CostProfitCenter.getTypeById(cost_head_3_type, cost_head_3, req),
            CostProfitCenter.getTypeById(cost_head_4_type, cost_head_4, req),
            CostProfitCenter.getTypeById(cost_head_5_type, cost_head_5, req),
          ]);

          // Collect heads
          const heads = [
            [cost_head_1_type, cost_head_1, cost_head_type_1],
            [cost_head_2_type, cost_head_2, cost_head_type_2],
            [cost_head_3_type, cost_head_3, cost_head_type_3],
            [cost_head_4_type, cost_head_4, cost_head_type_4],
            [cost_head_5_type, cost_head_5, cost_head_type_5],
          ];

          // Get ledger details
          let ledgerDebitAccount = await ChartAccount.getLedgerById(debit_accountId, req);
          console.log('ledgerDebitAccount:', ledgerDebitAccount);

          let ledgerDebitAccountName = ledgerDebitAccount.account_name;

          // Decide what we need: Cost Center or Profit Center
          const requiredType =
            (ledgerDebitAccountName !== "Assets" &&
              ledgerDebitAccountName !== "Liabilities" &&
              ledgerDebitAccountName !== "Capital and Reserves")
              ? "Cost Center"
              : "Profit Center";



          // Build debit heads dynamically
          const debitHeads = heads.map(([type, head, obj]) => {
            return (obj.cost_type === requiredType || obj.cost_type === "Both")
              ? { type, head }
              : { type: null, head: null };
          });


          groupedAccounts.push({
            gl_account_id: debit_accountId,
            debit: element.total,
            credit: null,
            tax_amount: element.tax_amount,
            gross_value: element.total,
            bas_amount: element.sub_total,
            remarks: 'return',
            created_by: userId,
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
            debit_sc: convertToSupplierCurrency(element.total, exchangeRate),
            control_account_id: debit_accountId  // not vendor → gl_account_id = control_account_id
          });



          // if (!groupedAccounts.has(debit_accountId)) {
          //   groupedAccounts.set(debit_accountId, {
          //     gl_account_id: debit_accountId,
          //     debit: 0,
          //     credit: null,
          //     tax_amount: 0,
          //     gross_value: 0,
          //     bas_amount: 0,
          //     remarks: null,
          //     created_by: userId
          //   });
          // }

          // const debit_account = groupedAccounts.get(debit_accountId);
          // debit_account.debit += element.total || 0;
          // debit_account.tax_amount += element.tax_amount || 0;
          // debit_account.gross_value += element.total || 0;
          // debit_account.bas_amount += element.sub_total || 0;

          // NEW: Group by tax_code for tax amounts
          if (element.tax_code && element.tax_amount) {
            if (!taxGroups.has(element.tax_code)) {
              taxGroups.set(element.tax_code, {
                tax_code: element.tax_code,
                tax_amount: 0,
                tax_debit_account: null, // Will be populated later
                created_by: userId
              });
            }

            const taxGroup = taxGroups.get(element.tax_code);
            taxGroup.tax_amount += element.tax_amount || 0;
          }
        }
      }
      console.log("groupedAccounts:", groupedAccounts)
      // Add grouped accounts to journal
      journalData.accounting.push(...Array.from(groupedAccounts.values()));



      let taxGroupsValue = [];
      taxGroupsValue.push(...Array.from(taxGroups.values()));
      console.log("tax_groups:", tax_groups);
      const taxGroupsMap = new Map(
        tax_groups.map(group => [group.id, group.output_gl_account_id])
      );
      console.log("taxGroupsMap", taxGroupsMap);
      const tax_debit_account1 = taxGroupsMap.get(3);
      console.log("tax_debit_account1", tax_debit_account1);
      console.log("taxGroupsValue-------:", taxGroupsValue);
      if (taxGroupsValue && taxGroupsValue.length) {
        // First get all tax groups in a map for efficient lookup

        for (const ele of taxGroupsValue) {
          console.log("taxGroup-------:", ele.tax_code);

          // Get the debit account for this tax code
          const tax_debit_account = taxGroupsMap.get(parseInt(ele.tax_code));
          console.log("tax_debit_account2", tax_debit_account);

          journalData.accounting.push({
            gl_account_id: tax_debit_account, // Single value, not array
            debit: ele.tax_amount || 0,  // Ensure number
            credit: null,
            tax_amount: null,
            gross_value: null,
            bas_amount: null,
            created_by: userId,
            remarks: `tax`, // Added for traceability
            debit_sc: convertToSupplierCurrency(ele.tax_amount, exchangeRate),
            control_account_id: tax_debit_account  // not vendor → gl_account_id = control_account_id
          });
        }
      }

      // ===================== FOOTER TAX (DEBIT) =====================
      // Mirrors Sales Invoice's footer-tax logic exactly (same state lookup, same
      // tax_code 3/7 determination, same TaxGroups.getByIds + even split across
      // SGST/CGST or IGST) — but posts as a DEBIT since a Credit Memo reverses
      // a sale instead of recording one. Item-level tax_code (NIL/'9') is not
      // used here at all, same as Sales Invoice never uses it when footer tax exists.
      {
        const footerTax = parseFloat(data.tax) || 0;

        if (footerTax >= 0.01) {
          const customerBillingAddresses = await BusinesspartnerAddress.getByBpId(
            data.customer_id,
            'billing_address',
            req
          );

          const billingAddress = customerBillingAddresses && customerBillingAddresses.length > 0
            ? customerBillingAddresses.find(addr => addr.is_default === 1) || customerBillingAddresses[0]
            : null;

          let stateId = null;
          let stateName = null;
          if (billingAddress) {
            stateId = billingAddress.state_id;
            stateName = billingAddress.state_name;
          }

          const isTamilNadu = stateId === 33 ||
            stateName?.toLowerCase() === 'tamilnadu' ||
            stateName?.toLowerCase() === 'tamil nadu';

          const taxCodeId = isTamilNadu ? 3 : 7;
          const footerTaxGroupInfo = await TaxGroups.getByIds([taxCodeId], req);

          if (!footerTaxGroupInfo || footerTaxGroupInfo.length === 0) {
            await transaction.rollback();
            return res.status(400).json({
              status: 'error',
              message: `No tax group configured for tax code ${taxCodeId}; cannot post footer tax of ${footerTax}.`
            });
          }

          const splitFooterTax = footerTax / footerTaxGroupInfo.length;

          for (const taxGroup of footerTaxGroupInfo) {
            const taxAccountId = taxGroup.sales_tax_account_id;
            if (!taxAccountId) {
              await transaction.rollback();
              return res.status(400).json({
                status: 'error',
                message: `No sales tax account configured for ${taxGroup.tax_group || taxGroup.category || 'tax'}; cannot post footer tax of ${footerTax}.`
              });
            }

            journalData.accounting.push({
              gl_account_id: taxAccountId,
              debit: splitFooterTax,
              credit: null,
              tax_amount: null,
              gross_value: null,
              bas_amount: null,
              created_by: userId,
              remarks: `tax-footer-${taxGroup.tax_group || taxGroup.category || 'tax'}`,
              debit_sc: convertToSupplierCurrency(splitFooterTax, exchangeRate),
              control_account_id: taxAccountId
            });
          }
        }
      }
      // =================== END FOOTER TAX (DEBIT) ===================

      if (directItem) {
        // const groupedAccounts = new Map();
        const groupedAccounts = [];
        const taxGroups = new Map();
        for (const element of data.items) {
          element.created_by = userId;
          element.invoice_id = id;

          if (element.item_no !== "") {
            let cost_head_1_type = element.cost_head_1_type;
            let cost_head_1 = element.cost_head_1;
            let cost_head_2_type = element.cost_head_2_type;
            let cost_head_2 = element.cost_head_2;
            let cost_head_3_type = element.cost_head_3_type;
            let cost_head_3 = element.cost_head_3;
            let cost_head_4_type = element.cost_head_4_type;
            let cost_head_4 = element.cost_head_4;
            let cost_head_5_type = element.cost_head_5_type;
            let cost_head_5 = element.cost_head_5;


            const [
              cost_head_type_1,
              cost_head_type_2,
              cost_head_type_3,
              cost_head_type_4,
              cost_head_type_5,
            ] = await Promise.all([
              CostProfitCenter.getTypeById(cost_head_1_type, cost_head_1, req),
              CostProfitCenter.getTypeById(cost_head_2_type, cost_head_2, req),
              CostProfitCenter.getTypeById(cost_head_3_type, cost_head_3, req),
              CostProfitCenter.getTypeById(cost_head_4_type, cost_head_4, req),
              CostProfitCenter.getTypeById(cost_head_5_type, cost_head_5, req),
            ]);
            // Collect heads
            const heads = [
              [cost_head_1_type, cost_head_1, cost_head_type_1],
              [cost_head_2_type, cost_head_2, cost_head_type_2],
              [cost_head_3_type, cost_head_3, cost_head_type_3],
              [cost_head_4_type, cost_head_4, cost_head_type_4],
              [cost_head_5_type, cost_head_5, cost_head_type_5],
            ];



            const credit_accountId = element.costofgoods_account_id;

            let ledgerCreditAccount = await ChartAccount.getLedgerById(credit_accountId, req);
            console.log('ledgerCreditAccount:', ledgerCreditAccount)
            let ledgerCreditAccountName = ledgerCreditAccount.account_name;

            // Decide what we need: Cost Center or Profit Center
            const requiredCreditType =
              (ledgerCreditAccountName !== "Assets" &&
                ledgerCreditAccountName !== "Liabilities" &&
                ledgerCreditAccountName !== "Capital and Reserves")
                ? "Cost Center"
                : "Profit Center";


            // Build debit heads dynamically
            const creditHeads = heads.map(([type, head, obj]) => {
              return (obj.cost_type === requiredCreditType || obj.cost_type === "Both")
                ? { type, head }
                : { type: null, head: null };
            });


            groupedAccounts.push({
              gl_account_id: credit_accountId,
              debit: 0,
              credit: element.total,
              tax_amount: element.tax_amount,
              gross_value: element.total,
              bas_amount: element.sub_total,
              remarks: 'cogs',
              created_by: userId,
              cost_head_1_type: creditHeads[0].type,
              cost_head_1: creditHeads[0].head,
              cost_head_2_type: creditHeads[1].type,
              cost_head_2: creditHeads[1].head,
              cost_head_3_type: creditHeads[2].type,
              cost_head_3: creditHeads[2].head,
              cost_head_4_type: creditHeads[3].type,
              cost_head_4: creditHeads[3].head,
              cost_head_5_type: creditHeads[4].type,
              cost_head_5: creditHeads[4].head,
              credit_sc: convertToSupplierCurrency(element.total, exchangeRate),
              control_account_id: credit_accountId  // not vendor → gl_account_id = control_account_id
            });



            // if (!groupedAccounts.has(credit_accountId)) {
            //   groupedAccounts.set(credit_accountId, {
            //     gl_account_id: credit_accountId,
            //     debit: 0,
            //     credit: null,
            //     tax_amount: 0,
            //     gross_value: 0,
            //     bas_amount: 0,
            //     remarks: null,
            //     created_by: userId,
            //      cost_head_1_type: debit_cost_head_1_type,
            //     cost_head_1: debit_cost_head_1,
            //     cost_head_2_type: debit_cost_head_2_type,
            //     cost_head_2: debit_cost_head_2,
            //     cost_head_3_type: debit_cost_head_3_type,
            //     cost_head_3: debit_cost_head_3,
            //     cost_head_4_type: debit_cost_head_4_type,
            //     cost_head_4: debit_cost_head_4,
            //     cost_head_5_type: debit_cost_head_5_type,
            //     cost_head_5: debit_cost_head_5
            //   });
            // }

            // const credit_account = groupedAccounts.get(credit_accountId);
            // credit_account.credit += element.total || 0;
            // credit_account.tax_amount += element.tax_amount || 0;
            // credit_account.gross_value += element.total || 0;
            // credit_account.bas_amount += element.sub_total || 0;



            const debit_accountId = element.inventory_account_id;
            let ledgerDebitAccount = await ChartAccount.getLedgerById(debit_accountId, req);
            console.log('ledgerDebitAccount:', ledgerDebitAccount);

            let ledgerDebitAccountName = ledgerDebitAccount.account_name;

            // Decide what we need: Cost Center or Profit Center
            const requiredType =
              (ledgerDebitAccountName !== "Assets" &&
                ledgerDebitAccountName !== "Liabilities" &&
                ledgerDebitAccountName !== "Capital and Reserves")
                ? "Cost Center"
                : "Profit Center";



            // Build debit heads dynamically
            const debitHeads = heads.map(([type, head, obj]) => {
              return (obj.cost_type === requiredType || obj.cost_type === "Both")
                ? { type, head }
                : { type: null, head: null };
            });


            groupedAccounts.push({
              gl_account_id: debit_accountId,
              debit: element.total,
              credit: 0,
              tax_amount: element.tax_amount,
              gross_value: element.total,
              bas_amount: element.sub_total,
              remarks: null,
              created_by: userId,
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
              debit_sc: convertToSupplierCurrency(element.total, exchangeRate),
              control_account_id: debit_accountId  // not vendor → gl_account_id = control_account_id
            });



            // if (!groupedAccounts.has(debit_accountId)) {
            //   groupedAccounts.set(debit_accountId, {
            //     gl_account_id: debit_accountId,
            //     debit: 0,
            //     credit: null,
            //     tax_amount: 0,
            //     gross_value: 0,
            //     bas_amount: 0,
            //     remarks: null,
            //     created_by: userId,
            //     cost_head_1_type: credit_cost_head_1_type,
            //     cost_head_1: credit_cost_head_1,
            //     cost_head_2_type: credit_cost_head_2_type,
            //     cost_head_2: credit_cost_head_2,
            //     cost_head_3_type: credit_cost_head_3_type,
            //     cost_head_3: credit_cost_head_3,
            //     cost_head_4_type: credit_cost_head_4_type,
            //     cost_head_4: credit_cost_head_4,
            //     cost_head_5_type: credit_cost_head_5_type,
            //     cost_head_5: credit_cost_head_5
            //   });
            // }

            // const debit_account = groupedAccounts.get(debit_accountId);
            // debit_account.debit += element.total || 0;
            // debit_account.tax_amount += element.tax_amount || 0;
            // debit_account.gross_value += element.total || 0;
            // debit_account.bas_amount += element.sub_total || 0;

            // NEW: Group by tax_code for tax amounts
            // if (element.tax_code && element.tax_amount) {
            //   if (!taxGroups.has(element.tax_code)) {
            //     taxGroups.set(element.tax_code, {
            //       tax_code: element.tax_code,
            //       tax_amount: 0,
            //       tax_debit_account: null, // Will be populated later
            //       created_by: userId
            //     });
            //   }

            //   const taxGroup = taxGroups.get(element.tax_code);
            //   taxGroup.tax_amount += element.tax_amount || 0;
            // }
          }
        }
        console.log("groupedAccounts:", groupedAccounts)
        // Add grouped accounts to journal
        journalData.accounting.push(...Array.from(groupedAccounts.values()));
      }

      const sum_of_credit = journalData.accounting.reduce((sum, item) => {
        return sum + (Number(item.credit) || 0);
      }, 0);

      const sum_of_debit = journalData.accounting.reduce((sum, item) => {
        return sum + (Number(item.debit) || 0);
      }, 0);

      // Compare with tolerance for floating-point errors
      const isBalanced = Math.abs(sum_of_credit - sum_of_debit) < 0.01; // Adjust tolerance as needed
      if (!isBalanced) {
        await transaction.rollback(); // Rollback on error
        return res.status(201).json({ // 400 = Bad Request (more appropriate than 201)
          status: 'error',
          message: `Journal entry unbalanced. Credits (${sum_of_credit.toFixed(2)}) ≠ Debits (${sum_of_debit.toFixed(2)}).`
        });
      }

      console.log("journalData.accounting:", journalData.accounting)
      const journalId = await JournalEntry.create(journalData, req, transaction);
      if (journalId) {
        await JournalEntryAccounting.insertMultiple(journalId, journalData.accounting, userId, req, transaction);
        await SalesCredit.updateJournalId(id, journalId, userId, req, transaction);
      }
      if (data.freight_charges) {
        await FreightCharges.insertOrUpdateMultiple("sales_credit", id, data.freight_charges, userId, req, transaction);
      }
      if (id && data.attachments_list) {
        const attachments = data.attachments_list;
        const attachmentIds = attachments.map(attachment => attachment.id);
        const result4 = await Files.updateParentId('sales_credit', id, attachmentIds, req, transaction);
      }
      const menu_id = await MenuSettings.getIdByName(document_type, req);
      const approvalDetails = await ApprovalTemplate.getApprovalDetails(userId, menu_id, req);
      if (approvalDetails) {
        const approvalData = {}
        approvalData.document_type = document_type;
        approvalData.document_id = id;
        approvalData.template_id = approvalDetails.template_id;
        //approvalData.stage_id = approvalDetails.stage_id;
        approvalData.authorizer_id = approvalDetails.authorizer_ids;
        const authorizer_ids = approvalDetails.authorizer_ids.split(",");

        const stage_data = await ApprovalTemplateStage.getByTemplateId(approvalDetails.template_id, req);
        console.log("stage_data:", stage_data);
        approvalData.stage_id = stage_data[0].stage_id;
        const approvalInbox = await ApprovalInbox.insertOrUpdate(approvalData, userId, req, transaction);
        if (approvalInbox) {
          const document_ids = approvalInbox.id.toString();
          if (stage_data) {
            await ApprovalInboxStage.insertOrUpdateMultiple(approvalInbox.id, stage_data, userId, req, transaction)
            const fisrt_stage = stage_data[0];
            const stage_authorizer = await ApprovalStageAuthorizer.getByStageId(fisrt_stage.stage_id, req);
            console.log("stage_authorizer:", stage_authorizer)
            if (stage_authorizer.length > 0) {
              const authorizerIds = stage_authorizer.map(item => item.authorizer_id);
              await ApprovalInboxAuthorizer.insertOrUpdateMultiple(approvalInbox.id, fisrt_stage.stage_id, authorizerIds, userId, req, transaction);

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
                }
                await Message.insert(msgData, req, transaction);
              }
            }
          }
        }

        await SalesCredit.updateParentStatus(id, 'Pending', userId, req, transaction);

      }
      if (id) {
        //await DocumentNumbering.updateNextNo(38, data.branch_id, req, transaction);
        await DocumentNumbering.updateNextNo(41, null, req, transaction);
      }
      // await transaction.rollback();
      await transaction.commit();
      console.log('Transaction committed successfully.');
      const result1 = await getAllSearchDetails(req);
      res.status(201).json({ status: 'success', message: 'Sales Credit Memo created successfully', data: result1 });
    });
  } catch (error) {
    if (transaction) {
      await transaction.rollback(); // Rollback on error
      console.log('Transaction rolled back due to error.');
    }
    console.error('SalesCredit.create error:', error); // added so real errors aren't swallowed as "Unauthorized"
    return res.status(500).json({ status: 'error', message: error.message });
  }
};


const getAll = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const salesCredit = await SalesCredit.getAll(req);
      res.status(200).json({ status: 'success', data: salesCredit });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getById = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const salesCredit = await SalesCredit.getById(id, req);
      if (salesCredit) {
        const buyer = await Employee.getById(salesCredit.sales_emp_id, req);
        salesCredit.buyer = buyer;
        const owner = await Employee.getById(salesCredit?.owner_id, req);
        const customer = await BusinessPartner.getById(salesCredit.customer_id, req);
        const contactPersons = await BPContactPerson.getByBpId(salesCredit.customer_id, req);
        customer.contactPersons = contactPersons;
        const bp_project = await BpProject.getById(salesCredit.bp_project_id, req);
        salesCredit.owner = owner || { last_name: '', first_name: '' };
        salesCredit.customer = customer;
        salesCredit.bp_project = bp_project;
        const items = await SalesCreditItems.getByInvoiceId(id, req);
        salesCredit.items = items;
        const attachments_list = await Files.getByParentId('sales_credit', id, req);
        salesCredit.attachments_list = attachments_list;
        const freight_charges = await FreightCharges.getFreightCharges("sales_credit", id, req);
        salesCredit.freight_charges = freight_charges;

        const journal_entry = await JournalEntry.getById(salesCredit.journal_id, req);
        salesCredit.journal_no = journal_entry?.ref1 || '';

        res.status(200).json({ status: 'success', data: salesCredit });
      } else {
        res.status(404).json({ status: 'error', message: 'Sales Credit Memo not found' });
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
      const salesCredit = await SalesCredit.getLastItem(req);
      let nextItem = 1;
      if (salesCredit) {
        nextItem = salesCredit.credit_no + 1;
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
//       const result = await SalesCredit.update(id, data, req);
//       const result2 = await SalesCreditItems.insertMultiple(id, data.items, userId, req);
//       //const result3 = await SalesOrderItems.updateStatus(data.items, userId);
//       if (data.freight_charges) {
//         await FreightCharges.insertOrUpdateMultiple("sales_credit", id, data.freight_charges, userId, req);
//       }
//       const menu_id = await MenuSettings.getIdByName(document_type, req)
//       const approvalDetails = await ApprovalTemplate.getApprovalDetails(userId, menu_id, req);
//       if (approvalDetails.template_id != null) {
//         const approvalData = {}
//         approvalData.document_type = document_type;
//         approvalData.document_id = id;
//         approvalData.template_id = approvalDetails.template_id;
//         approvalData.stage_id = approvalDetails.stage_id;
//         approvalData.authorizer_id = approvalDetails.authorizer_ids;

//         await ApprovalInbox.insertOrUpdate(approvalData, userId, req);
//         // await SalesCredit.updateParentStatus(id, 'Pending', userId);
//       }
//       const result1 = await getAllSearchDetails(req);
//       res.status(201).json({ status: 'success', message: 'Sales Credit Memo updated successfully', data: result1 });
//     });
//   } catch (error) {
//     res.status(500).json({ status: 'error', message: error.message });
//   }
// };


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
      const oldParent = await SalesCredit.getById(id, req);
      const oldItems = await SalesCreditItems.getByCreditId(id, req);
      oldParent.items = oldItems;

      // Handle item soft deletions
      if (data.items_to_delete && data.items_to_delete.length > 0) {
        console.log('Soft deleting sales credit items:', data.items_to_delete);
        for (const itemId of data.items_to_delete) {
          await SalesCreditItems.delete(itemId, req, transaction);

          // ⬇️ Reverse stock for this line — the return no longer applies,
          // so the stock that came IN when this line was created must go back OUT.
          const deletedLine = oldItems.find(i => i.id == itemId);
          if (deletedLine && deletedLine.item_id) {
            const qty = parseFloat(deletedLine.quantity) || 0;
            if (qty > 0) {
              await Stocks.insertMultiple([{
                bp_id: data.customer_id ?? oldParent.customer_id,
                bp_name: data.name ?? oldParent.name,
                item_id: deletedLine.item_id,
                warehouse_id: deletedLine.warehouse_id,
                bin_id: deletedLine.bin_id || null,
                document_date: data.credit_date ?? oldParent.credit_date,
                document_due_date: data.credit_date ?? oldParent.credit_date,
                posting_date: data.posting_date ?? oldParent.posting_date,
                document_type: 'sales_credit',
                document_id: id,
                document_no: oldParent.credit_no,
                in_qty: 0,
                out_qty: qty,                              // reversing the earlier return
                stock_price: parseFloat(deletedLine.unit_price) || 0,
                created_by: userId
              }], userId, req, transaction);

              // This credit line no longer exists — give the consumed qty back to the invoice
              if (deletedLine.base_type === 'Invoice' && deletedLine.base_line_id) {
                await SalesInvoiceItems.incrementRemainingQty([{
                  base_type: deletedLine.base_type,
                  base_line_id: deletedLine.base_line_id,
                  qty: qty
                }], userId, req, transaction);
              }
            }
          }
        }
      }

      // Update parent record
      const result = await SalesCredit.update(id, data, req, transaction);

      // Insert/update items (filter out deleted items)
      const activeItems = data.items.filter(item =>
        !item.is_deleted || item.id === "" || item.id === null || item.id === undefined
      );
      const result2 = await SalesCreditItems.insertMultiple(id, activeItems, userId, req, transaction);

      // ⬇️ Post stock for surviving lines:
      //   - brand-new lines (no id yet)      -> full in_qty, same as create()
      //   - existing lines with changed qty  -> only the DELTA is posted
      //   - existing lines, qty unchanged     -> nothing to post
      for (const element of activeItems) {
        if (!element.item_id) continue;

        const isNewLine = !element.id || element.id === "";
        const newQty = parseFloat(element.quantity) || 0;

        let deltaQty = 0;
        if (isNewLine) {
          deltaQty = newQty; // whole quantity is new stock coming in
        } else {
          const oldLine = oldItems.find(i => i.id == element.id);
          const oldQty = oldLine ? (parseFloat(oldLine.quantity) || 0) : 0;
          deltaQty = newQty - oldQty;
        }

        if (deltaQty === 0) continue;

        await Stocks.insertMultiple([{
          bp_id: data.customer_id,
          bp_name: data.name,
          item_id: element.item_id,
          warehouse_id: element.warehouse_id,
          bin_id: element.bin_id || null,
          document_date: data.credit_date,
          document_due_date: data.credit_date,
          posting_date: data.posting_date,
          document_type: 'sales_credit',
          document_id: id,
          document_no: oldParent.credit_no,
          in_qty: deltaQty > 0 ? deltaQty : 0,   // qty increased -> more stock in
          out_qty: deltaQty < 0 ? Math.abs(deltaQty) : 0, // qty decreased -> stock out
          stock_price: parseFloat(element.unit_price) || 0,
          created_by: userId
        }], userId, req, transaction);

        // Adjust the source invoice line's remaining_qty by the same delta
        if (element.base_type === 'Invoice' && element.base_line_id) {
          if (deltaQty > 0) {
            await SalesInvoiceItems.decrementRemainingQty([{
              base_type: element.base_type,
              base_line_id: element.base_line_id,
              quantity: deltaQty
            }], userId, req, transaction);
          } else {
            await SalesInvoiceItems.incrementRemainingQty([{
              base_type: element.base_type,
              base_line_id: element.base_line_id,
              qty: Math.abs(deltaQty)
            }], userId, req, transaction);
          }
        }
      }

      // ===================== BATCH ADJUSTMENT ON UPDATE =====================
      // Mirrors create()'s batch split by base_type:
      //   - direct items ('') get their OWN batch row under base_type='sales_credit',
      //     matched here by item_id + warehouse_id (stable columns), not base_line_id
      //     (which is only a creation-time fallback and unreliable on edit).
      //   - traced items ('sales_return' / 'sales_invoice') adjust the ORIGINAL
      //     source document's batch via base_id/base_line_id, same as create().
      {
        const ownBatches = await BatchesSetup.getByBaseId('sales_credit', id, req);
        const findOwnBatch = (item_id, warehouse_id) =>
          ownBatches.find(b => b.item_id === item_id && b.warehouse_id === warehouse_id);

        // 1) Reverse batches for deleted lines
        if (data.items_to_delete && data.items_to_delete.length > 0) {
          for (const itemId of data.items_to_delete) {
            const deletedLine = oldItems.find(i => i.id == itemId);
            if (!deletedLine || !deletedLine.item_id) continue;
            const qty = parseFloat(deletedLine.quantity) || 0;
            if (qty <= 0) continue;

            if (!deletedLine.base_type || deletedLine.base_type === '') {
              const batch = findOwnBatch(deletedLine.item_id, deletedLine.warehouse_id);
              if (batch) {
                await BatchesSetup.decrementRemainingQty(batch.id, qty, userId, req, transaction);
              }
            } else if (deletedLine.base_type === 'sales_return' || deletedLine.base_type === 'sales_invoice') {
              if (deletedLine.base_id && deletedLine.base_line_id) {
                await BatchesSetup.decrementRemainingQtyByTrace({
                  base_type: deletedLine.base_type,
                  base_id: deletedLine.base_id,
                  base_line_id: deletedLine.base_line_id,
                  item_id: deletedLine.item_id,
                  warehouse_id: deletedLine.warehouse_id,
                  qty
                }, userId, req, transaction);
              }
            }
          }
        }

        // 2) New lines / changed quantities on surviving lines
        const newBatchArr = [];
        for (const element of activeItems) {
          if (!element.item_id) continue;
          const isNewLine = !element.id || element.id === "";
          const newQty = parseFloat(element.quantity) || 0;
          let deltaQty;
          if (isNewLine) {
            deltaQty = newQty;
          } else {
            const oldLine = oldItems.find(i => i.id == element.id);
            const oldQty = oldLine ? (parseFloat(oldLine.quantity) || 0) : 0;
            deltaQty = newQty - oldQty;
          }
          if (deltaQty === 0) continue;

          if (!element.base_type || element.base_type === '') {
            if (isNewLine) {
              // brand new direct line -> new batch, same as create()
              const batchNo = `B${dayjs().format('YYMMDD')}${String(id).padStart(3, '0')}${String(newBatchArr.length + 1).padStart(2, '0')}`;
              newBatchArr.push({
                base_type: 'sales_credit',
                base_id: id,
                base_line_id: element.id || (newBatchArr.length + 1),
                batch: batchNo,
                qty: newQty,
                admission_date: data.posting_date,
                location: element.selected_warehouse_name || null,
                details: `Batch for ${element.item_name || element.item_no}`,
                unit_cost: element.unit_price,
                is_active: 1,
                created_by: userId,
                warehouse_id: element.warehouse_id,
                item_id: element.item_id,
                remaining_qty: newQty
              });
            } else {
              // existing direct line, qty changed -> adjust its OWN batch by delta
              const batch = findOwnBatch(element.item_id, element.warehouse_id);
              if (batch) {
                if (deltaQty > 0) {
                  await BatchesSetup.incrementRemainingQty({
                    base_type: 'sales_credit',
                    base_id: id,
                    base_line_id: batch.base_line_id,
                    item_id: element.item_id,
                    warehouse_id: element.warehouse_id,
                    qty: deltaQty
                  }, userId, req, transaction);
                } else {
                  await BatchesSetup.decrementRemainingQty(batch.id, Math.abs(deltaQty), userId, req, transaction);
                }
              }
            }
          } else if (element.base_type === 'sales_return' || element.base_type === 'sales_invoice') {
            if (!element.base_id || !element.base_line_id) {
              await transaction.rollback();
              return res.status(400).json({
                status: 'error',
                message: `Missing source document reference (base_id/base_line_id) for item ${element.item_no}; cannot trace batch.`
              });
            }
            if (deltaQty > 0) {
              await BatchesSetup.incrementRemainingQty({
                base_type: element.base_type,
                base_id: element.base_id,
                base_line_id: element.base_line_id,
                item_id: element.item_id,
                warehouse_id: element.warehouse_id,
                qty: deltaQty
              }, userId, req, transaction);
            } else {
              await BatchesSetup.decrementRemainingQtyByTrace({
                base_type: element.base_type,
                base_id: element.base_id,
                base_line_id: element.base_line_id,
                item_id: element.item_id,
                warehouse_id: element.warehouse_id,
                qty: Math.abs(deltaQty)
              }, userId, req, transaction);
            }
          }
        }

        if (newBatchArr.length > 0) {
          await BatchesSetup.insertNewBatches(newBatchArr, userId, req, transaction);
        }
      }
      // =================== END BATCH ADJUSTMENT ON UPDATE ===================

      const changes = await compareDocumentChanges(oldParent, oldItems, data, activeItems, {
        ...salesCreditMemoAuditConfig,
        deletedItemIds: data.items_to_delete || []
      });

      // Handle freight charges
      if (data.freight_charges) {
        await FreightCharges.insertOrUpdateMultiple("sales_credit", id, data.freight_charges, userId, req, transaction);
      }

      // Handle approval process
      const menu_id = await MenuSettings.getIdByName(document_type, req);
      const approvalDetails = await ApprovalTemplate.getApprovalDetails(userId, menu_id, req);
      if (approvalDetails.template_id != null) {
        const approvalData = {};
        approvalData.document_type = document_type;
        approvalData.document_id = id;
        approvalData.template_id = approvalDetails.template_id;
        approvalData.stage_id = approvalDetails.stage_id;
        approvalData.authorizer_id = approvalDetails.authorizer_ids;

        await ApprovalInbox.insertOrUpdate(approvalData, userId, req, transaction);
        // await SalesCredit.updateParentStatus(id, 'Pending', userId, req, transaction);
      }

      // Create log entry
      const logData = {
        parent_id: id,
        action: "Update",
        description: `Sales Credit Memo updated with ${activeItems.length} item(s) previously ${oldItems?.length}. ${data.items_to_delete?.length ? `Soft deleted ${data.items_to_delete.length} item(s).` : ''}`,
        created_by: userId
      };
      // await SalesCreditLog.create(logData, req); // Uncomment if you have logging
      if (changes.length > 0) {
        const { getISTDate } = require('../utils/documentAudit');

        const updatedAt = getISTDate();

        const request = transaction.request();
        const updatedByUser = await User.getById(userId, req);
        request.input('document_type', sql.NVarChar(100), document_type);
        request.input('document_no', sql.NVarChar(100), oldParent.credit_no);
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
      console.log('Sales Credit transaction committed successfully.');

      const result1 = await getAllSearchDetails(req);
      res.status(201).json({ status: 'success', message: 'Sales Credit Memo updated successfully', data: result1 });
    });
  } catch (error) {
    if (transaction) {
      await transaction.rollback();
      console.log('Sales Credit transaction rolled back due to error.');
    }
    res.status(500).json({ status: 'error', message: error.message });
  }
};


const deleteSE = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      await SalesCredit.delete(id, req);
      res.status(200).json({ status: 'success', message: 'Sales Credit Memo deleted successfully' });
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
      const tax_group_list = await TaxGroups.getAllDropDown('Output Tax', req);
      const pool = await getConnection(req);
      const company_result = await pool.request()
        .query(`SELECT id, company_name FROM company_details`);
      const company_list = company_result.recordset;
      const branchshowroom_result = await pool.request()
        .query(`SELECT id, name FROM branch_details`);
      const branchshowroom_list = branchshowroom_result.recordset;
      var data = {

        sales_emp_list: sales_emp_list,
        payment_terms_list: payment_terms_list,
        cost_center_list: cost_center_list,
        uom_group_list: uom_group_list,
        item_list: item_list,
        tax_group_list: tax_group_list,
        company_list: company_list,
        branchshowroom_list: branchshowroom_list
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
      const data = await SalesCredit.getAllSearch(dataFilter, req);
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
      const salesCredit = await SalesCredit.getSearchDocumentNo(document_no, req);
      if (salesCredit) {
        const buyer = await Employee.getById(salesCredit.sales_emp_id, req);
        salesCredit.buyer = buyer;
        const owner = await Employee.getById(salesCredit?.owner_id, req);
        const customer = await BusinessPartner.getById(salesCredit.customer_id, req);
        const contactPersons = await BPContactPerson.getByBpId(salesCredit.customer_id, req);
        customer.contactPersons = contactPersons;
        const bp_project = await BpProject.getById(salesCredit.bp_project_id, req);
        salesCredit.owner = owner;
        salesCredit.customer = customer;
        salesCredit.bp_project = bp_project;
        const items = await SalesCreditItems.getByInvoiceId(salesCredit.id, req);
        salesCredit.items = items;
        const attachments_list = await Files.getByParentId('sales_credit', salesCredit.id, req);
        salesCredit.attachments_list = attachments_list;
        const freight_charges = await FreightCharges.getFreightCharges("sales_credit", salesCredit.id, req);
        salesCredit.freight_charges = freight_charges;
      }

      res.status(200).json({ status: 'success', data: salesCredit });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
}

const getFirstLastNextPrevDocumentNo = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { document_id } = req.body;
      const salesOrder = await SalesCredit.getFirstLastNextPrevDocumentNo(document_id, req);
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

  const data = await SalesCredit.getAllSearch(dataFilter, req);
  // for (let index = 0; index < data.records.length; index++) {
  //   const element = data.records[index];
  //   element.locations = await Location.getById(element.location_id, req);
  //   const company = await UsersBranch.getByBranchId(element.branch_id, req);
  //   element.company_name = company?.company_name || ''
  // }

  return data;
}

// Freight revenue account from the Freight Setup master, per company
async function getFreightAccountByCompany(companyBranchId, freightId, req) {
  try {
    if (!companyBranchId || !freightId) return null;
    const pool = await getConnection(req);
    const result = await pool.request()
      .input('branch_id', sql.Int, companyBranchId)
      .input('freight_id', sql.Int, freightId)
      .query(`
        SELECT TOP 1 revenue_account_id
        FROM freight_setup_company_account
        WHERE branch_id = @branch_id AND freight_id = @freight_id AND is_active = 1
      `);
    return result.recordset[0]?.revenue_account_id || null;
  } catch (err) {
    console.error('Error in getFreightAccountByCompany:', err);
    return null;
  }
}

// Return account for an item, using the same rule as SalesInvoiceItems.getBySelectedId
async function getReturnAccountId(item_id, warehouse_id, req) {
  try {
    if (!item_id) return null;
    const pool = await getConnection(req);
    const r = await pool.request()
      .input('item_id', sql.Int, item_id)
      .input('warehouse_id', sql.Int, warehouse_id || null)
      .query(`
        SELECT (CASE
          WHEN B.i_gl_account_id = 1 THEN (SELECT ca_account_id FROM warehouses_accounting WHERE account_id = 12 AND warehouse_id = @warehouse_id)
          WHEN B.i_gl_account_id = 2 THEN (SELECT ca_account_id FROM item_groups_accounting WHERE account_id = 12 AND item_group_id = B.item_group_id)
          WHEN B.i_gl_account_id = 3 THEN (SELECT ca_account_id FROM item_level_accounting WHERE account_id = 12 AND item_id = B.id)
          ELSE NULL END) AS return_account_id
        FROM items B WHERE B.id = @item_id
      `);
    return r.recordset[0]?.return_account_id || null;
  } catch (err) {
    console.error('Error in getReturnAccountId:', err);
    return null;
  }
}

function convertToSupplierCurrency(localValue, exchangeRate) {
  if (!exchangeRate || exchangeRate === 0) {
    return null; // or throw an error, or default value
  }
  return localValue / exchangeRate; // assuming rate = local per 1 supplier
}


const cancelEntry = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      let userId = req.user.id;
      await SalesCredit.cancelEntry(id, userId, req);
      const result = await getAllSearchDetails(req);
      res.status(200).json({ status: 'success', message: 'SalesReturn Request cancelled successfully', data: result });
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
      await SalesCredit.closeEntry(id, userId, req);
      const result = await getAllSearchDetails(req);
      res.status(200).json({ status: 'success', message: 'SalesReturn Request closed successfully', data: result });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};


module.exports = {
  create,
  getDropdownData,
  getAll,
  getById,
  update,
  deleteSE,
  getNextItem,
  search,
  searchDocumentNo,
  getFirstLastNextPrevDocumentNo,
  cancelEntry,
  closeEntry
};