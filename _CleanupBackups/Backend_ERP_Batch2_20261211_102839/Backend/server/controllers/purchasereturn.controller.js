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
const PurchaseReceiptItems = require('../models/PurchaseReceiptItems');
const PurchaseReceipt = require('../models/PurchaseReceipt');
const DocumentNumbering = require('../models/DocumentNumbering');

const PurchaseOrderItems = require('../models/PurchaseOrderItems');
const PurchaseReturnItems = require('../models/PurchaseReturnItems');
const PurchaseReturn = require('../models/PurchaseReturn');
const CostCenter = require('../models/CostCenter');
const UomGroup = require('../models/UomGroup');
const Items = require('../models/Items');
const TaxGroups = require('../models/TaxGroups');
const Files = require('../models/Files');
const WareHouse = require('../models/WareHouse');
const Stocks = require('../models/Stocks');
const MenuSettings = require('../models/MenuSettings');
const ApprovalTemplate = require('../models/ApprovalTemplate');
const ApprovalInbox = require('../models/ApprovalInbox');
const Message = require('../models/Message');
const UsersBranch = require('../models/UsersBranch');
const JournalEntry = require('../models/JournalEntry');
const JournalEntryAccounting = require('../models/JournalEntryAccounting');
const ApprovalTemplateStage = require('../models/ApprovalTemplateStage');
const ApprovalInboxStage = require('../models/ApprovalInboxStage');
const ApprovalStageAuthorizer = require('../models/ApprovalStageAuthorizer');
const ApprovalInboxAuthorizer = require('../models/ApprovalInboxAuthorizer');
const CostProfitCenter = require('../models/CostProfitCenter');
const ChartAccount = require('../models/ChartAccount');
const Location = require('../models/Location');
const User = require('../models/User');
const { compareDocumentChanges } = require('../utils/documentAudit');
const document_type = "Purchase Return";

const purchaseReturnAuditConfig = {
  parentFields: [
    { field: 'return_no', label: 'Return No' },
    { field: 'status', label: 'Status' },
    { field: 'return_date', label: 'Return Date' },
    { field: 'posting_date', label: 'Posting Date' },
    { field: 'due_date', label: 'Due Date' },
    { field: 'delivery_date', label: 'Delivery Date' },
    { field: 'vendor_id', label: 'Vendor' },
    { field: 'name', label: 'Vendor Name' },
    { field: 'contact_person_id', label: 'Contact Person' },
    { field: 'payment_term_id', label: 'Payment Terms' },
    { field: 'bp_project_id', label: 'Project' },
    { field: 'sales_emp_id', label: 'Sales Employee' },
    { field: 'owner_id', label: 'Owner' },
    { field: 'sub_total', label: 'Subtotal', numeric: true },
    { field: 'discount_percent', label: 'Discount %', numeric: true },
    { field: 'discount', label: 'Discount', numeric: true },
    { field: 'tax', label: 'Tax', numeric: true },
    { field: 'round_off', label: 'Round Off', numeric: true },
    { field: 'total', label: 'Total', numeric: true },
    { field: 'freight', label: 'Freight', numeric: true },
    { field: 'remarks', label: 'Remarks' },
    { field: 'currency_id', label: 'Currency' },
    { field: 'currency_type', label: 'Currency Type' },
    { field: 'branch_id', label: 'Branch' },
    { field: 'narration', label: 'Narration' },
    { field: 'exchange_rate', label: 'Exchange Rate', numeric: true }
  ],

  itemFields: [
    { field: 'item_id', label: 'Item' },
    { field: 'item_no', label: 'Item No' },
    { field: 'quantity', label: 'Quantity', numeric: true },
    { field: 'unit_price', label: 'Unit Price', numeric: true },
    { field: 'discount', label: 'Discount', numeric: true },
    { field: 'tax_code', label: 'Tax Code' },
    { field: 'tax_rate', label: 'Tax Rate', numeric: true },
    { field: 'tax_amount', label: 'Tax Amount', numeric: true },
    { field: 'total', label: 'Total', numeric: true },
    { field: 'uom_code', label: 'UOM' },
    { field: 'warehouse_id', label: 'Warehouse' },
    { field: 'cost_center_id', label: 'Cost Center' },
    { field: 'remarks', label: 'Remarks' },
    { field: 'order_id', label: 'Order ID' },
    { field: 'base_type', label: 'Base Type' },
    { field: 'base_id', label: 'Base ID' },
    { field: 'base_line_id', label: 'Base Line ID' }
  ]
};
// const create = async (req, res) => {
//   let transaction;
//   try {
//     await verifyToken(req, res, async () => {
//       const document_type = 'purchase_return';
//       const data = req.body;
//       let userId = req.user.id;
//       data.created_by = userId; // Assuming you have user authentication middleware
//       const pool = await getConnection(req);
//       transaction = new sql.Transaction(pool); // Create a transaction
//       await transaction.begin(); // Start the transaction
//       let exchangeRate = data.exchange_rate;
//       console.log('Starting transaction...');
//       const id = await PurchaseReturn.create(data, req, transaction);
//       const result2 = await PurchaseReturnItems.insertMultiple(id, data.items, userId, req, transaction);
//       // const result3 = await PurchaseOrderItems.updateStatus(data.items, userId);
//       if (id && data.attachments_list) {
//         const attachments = data.attachments_list;
//         const attachmentIds = attachments.map(attachment => attachment.id);
//         const result4 = await Files.updateParentId('purchase_return', id, attachmentIds, req, transaction);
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
//       //     stockItem.bin_id = element?.bin_id || null;
//       //     stockItem.document_date = data.return_date;
//       //     stockItem.document_due_date = data.return_date;
//       //     stockItem.posting_date = data.posting_date || null;
//       //     stockItem.document_type = 'purchase_return';
//       //     stockItem.document_id = id;
//       //     stockItem.document_no = data.return_no;
//       //       stockItem.in_qty = null;
//       //     stockItem.out_qty = element.quantity;
//       //     stockItem.stock_price = element.unit_price;
//       //       stockItem.inventory_account = element.inventory_account || null; 
//       //       stockItem.inventory_offset_account = element.inventory_offset_account || null;
//       //     //   stockItem.stock_total = element.stock_total;
//       //     //  stockItem.stock_available = element.stock_available;
//       //     stockItem.created_by = userId;
//       //     // const result4 = await Stocks.create(stockItem);
//       //     stockItemArr.push(stockItem);
//       //   }
//       // }

//       let stockItemArr = data.items
//         .filter(item => item.item_id)
//         .map(item => ({
//           bp_id: data.vendor_id,
//           bp_name: data.name,
//           item_id: item.item_id,
//           warehouse_id: item.warehouse_id,
//           bin_id: null,
//           document_date: data.return_date,
//           document_due_date: null,
//           posting_date: data.posting_date || null,
//           document_type: 'purchase_return',
//           document_id: id,
//           document_no: data.return_no,
//           in_qty: null,
//           out_qty: item.quantity,
//           stock_price: item.item_cost,
//           created_by: userId
//         }));

//       console.log("stockItemArr:", stockItemArr);
//       if (stockItemArr) {
//         const result4 = await Stocks.insertMultiple(stockItemArr, userId, req, transaction);
//       }


//       // Set default accounts (simplified logic)
//       const debit_account = 1073; // Good received but not invoice
//       const credit_account = null;



//       // Get next journal number
//       const next_journal = await JournalEntry.getLastItem(req);
//       const next_journal_no = next_journal ? parseInt(next_journal.journal_no) + 1 : 1;

//       // Prepare base journal data
//       const journalData = {
//         journal_no: next_journal_no,
//         posting_date: data.return_date,
//         due_date: '',
//         document_date: data.return_date,
//         remarks: `Purchase Return - ${data.name}`,
//         origin: "PR",
//         origin_no: id,
//         trans_no: '',
//         trans_code: '',
//         bp_project_id: data.bp_project_id || null,
//         is_active: 1,
//         ref1: `Journal-Purchase Return - ${data.return_no}`,
//         ref2: '',
//         ref3: '',
//         total_amount: (data.total - data.round_off),
//         created_by: userId,
//         updated_by: userId,
//         accounting: []
//       };

//       // Add vendor credit entry (common for both types)
//       journalData.accounting.push({
//         gl_account_id: debit_account,
//         debit: data.sub_total,
//         credit: null,
//         tax_amount: data.tax,
//         gross_value: (parseFloat(data.total) - parseFloat(data.round_off || 0)),
//         bas_amount: data.sub_total,
//         remarks: "",
//         created_by: userId,
//          debit_sc: convertToSupplierCurrency(data.sub_total, exchangeRate),
//         control_account_id: debit_account  // not vendor → gl_account_id = control_account_id
//       });

//       // Group item accounts
//       // const groupedAccounts = new Map();
//       const groupedAccounts = [];

//       for (const element of data.items) {
//         element.created_by = userId;
//         element.invoice_id = id;

//         if (element.item_no !== "") {
//           const credit_accountId = element.inventory_account_id;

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

//            let ledgerCreditAccount = await ChartAccount.getLedgerById(credit_accountId, req);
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

//            groupedAccounts.push({
//             gl_account_id: credit_accountId,
//             debit: null,
//             credit: element.total || 0,
//             tax_amount: element.tax_amount || 0,
//             gross_value: element.total || 0,
//             bas_amount: element.sub_total || 0,
//             remarks: 'inventory',
//             created_by: userId,
//             cost_head_1_type: creditHeads[0].type,
//             cost_head_1: creditHeads[0].head,
//             cost_head_2_type: creditHeads[1].type,
//             cost_head_2: creditHeads[1].head,
//             cost_head_3_type: creditHeads[2].type,
//             cost_head_3: creditHeads[2].head,
//             cost_head_4_type: creditHeads[3].type,
//             cost_head_4: creditHeads[3].head,
//             cost_head_5_type: creditHeads[4].type,
//             cost_head_5: creditHeads[4].head,
//             credit_sc: convertToSupplierCurrency(element.total, exchangeRate),
//             control_account_id: credit_accountId  // not vendor → gl_account_id = control_account_id
//           });


//           // if (!groupedAccounts.has(credit_accountId)) {
//           //   groupedAccounts.set(accountId, {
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

//           // const account = groupedAccounts.get(accountId);
//           // account.credit += element.total || 0;
//           // account.tax_amount += element.tax_amount || 0;
//           // account.gross_value += element.total || 0;
//           // account.bas_amount += element.sub_total || 0;
//           // account.credit_sc+= convertToSupplierCurrency(element.total, exchangeRate)
//         }
//       }
//       console.log('groupedAccounts:', groupedAccounts)
//       // Add grouped accounts to journal
//       journalData.accounting.push(...Array.from(groupedAccounts.values()));
//       console.log("journalData:", journalData.accounting);
//       const sum_of_credit = journalData.accounting.reduce((sum, item) => {
//         return sum + (Number(item.credit) || 0);
//       }, 0);

//       const sum_of_debit = journalData.accounting.reduce((sum, item) => {
//         return sum + (Number(item.debit) || 0);
//       }, 0);

//       // Compare with tolerance for floating-point errors
//       const isBalanced = Math.abs(sum_of_credit - sum_of_debit) < 0.01; // Adjust tolerance as needed
//       if (!isBalanced) {
//         return res.status(201).json({ // 400 = Bad Request (more appropriate than 201)
//           status: 'error',
//           message: `Journal entry unbalanced. Credits (${sum_of_credit.toFixed(2)}) ≠ Debits (${sum_of_debit.toFixed(2)}).`
//         });
//       }

//       console.log("journalData:", journalData.accounting);
//       const journalId = await JournalEntry.create(journalData, req, transaction);
//       console.log("journalId:", journalId);
//       if (journalId) {
//         await JournalEntryAccounting.insertMultiple(journalId, journalData.accounting, userId, req, transaction);
//         await PurchaseReturn.updateJournalId(id, journalId, userId, req, transaction);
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

//         await PurchaseReturn.updateParentStatus(id, 'Pending', userId, req, transaction);

//       }
//       // await transaction.rollback();
//       await transaction.commit();
//       console.log('Transaction committed successfully.');
//       const result1 = await getAllSearchDetails(req);

//       res.status(201).json({ status: 'success', message: 'Purchase Return created successfully', data: result1 });
//     });
//   } catch (error) {
//     if (transaction) {
//       await transaction.rollback(); // Rollback on error
//       console.log('Transaction rolled back due to error.');
//     }
//     return res.status(401).json({ status: 'error', message: "Unauthorized" });
//   }
// };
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

// const create = async (req, res) => {
//   let transaction;
//   try {
//     await verifyToken(req, res, async () => {
//       const document_type = 'Purchase Return';
//       const data = req.body;
//       const userId = req.user.id;
//       data.created_by = userId;

//       const pool = await getConnection(req);
//       transaction = new sql.Transaction(pool);
//       await transaction.begin();

//       // Get next return number
//       const nextItem = await DocumentNumbering.getByDocIdType(50, null, req);
//       if (nextItem) {
//         data.return_no = nextItem;
//       }

//       // Create purchase return header
//       const id = await PurchaseReturn.create(data, req, transaction);
//       if (!id) {
//         await transaction.rollback();
//         return res.status(400).json({ status: 'error', message: 'Failed to create purchase return' });
//       }

//       const result2 = await PurchaseReturnItems.insertMultiple(id, data.items, userId, req, transaction);

//       if (data.attachments_list) {
//         const attachments = data.attachments_list;
//         const attachmentIds = attachments.map(a => a.id);
//         await Files.updateParentId('purchase_return', id, attachmentIds, req, transaction);
//       }

//       // ====== BUILD REVERSAL JOURNAL FROM ORIGINAL GRPO LINES ======
//       const next_journal = await JournalEntry.getLastItem(req);
//       const next_journal_no = next_journal ? parseInt(next_journal.journal_no) + 1 : 1;

//       const journalData = {
//         journal_no: next_journal_no,
//         posting_date: data.return_date,
//         due_date: '',
//         document_date: data.return_date,
//         remarks: `Purchase Return - ${data.name}`,
//         origin: "PR",
//         origin_no: id,
//         trans_no: '',
//         trans_code: '',
//         bp_project_id: data.bp_project_id || null,
//         is_active: 1,
//         ref1: `Journal-Purchase Return - ${data.return_no}`,
//         ref2: '',
//         ref3: '',
//         total_amount: 0, // filled in after aggregation
//         created_by: userId,
//         updated_by: userId,
//         accounting: []
//       };

//       const aggregatedAccounts = new Map();
//       let localCurrencyId, documentCurrencyId, isForeignCurrency, exchangeRate;
//       let isPurchaseAccountEnabled = false;
//       let grpoHeaderLoaded = false;

//       for (const element of data.items) {
//         if (!element.item_id || !element.base_line_id) continue;

//         // Pull the ORIGINAL GRPO item line — this is the source of truth for accounts
//         const originalItem = await PurchaseReceiptItems.getById(element.base_line_id, req);
//         if (!originalItem) {
//           console.log(`No original GRPO line found for base_line_id ${element.base_line_id}, skipping`);
//           continue;
//         }

//         // Load currency/purchase-account config once, from the original GRPO header
//         if (!grpoHeaderLoaded && element.base_id) {
//           console.log(`Loading GRPO header for base_id ${element.base_id}`);
//           const grpoHeader = await PurchaseReceipt.getById(element.base_id, req);
//           const originalJournalId = grpoHeader?.journal_id;
//            const originalJournal = await JournalEntry.getById(originalJournalId, req);
//     const originalAccountingLines = await JournalEntryAccounting.getByParentId(originalJournalId, req);
//     if (originalJournalId) {
//     // Create reversal journal
//     const next_journal = await JournalEntry.getLastItem(req);
//     const next_journal_no = next_journal ? parseInt(next_journal.journal_no) + 1 : 1;
//     const journalData = {
//         journal_no: next_journal_no,
//         posting_date: data.return_date,
//         due_date: '',
//         document_date: data.return_date,
//         remarks: `Purchase Return - ${data.name}`,
//         origin: "PR",
//         origin_no: id,
//         trans_no: '',
//         trans_code: '',
//         bp_project_id: data.bp_project_id || null,
//         is_active: 1,
//         ref1: `Journal-Purchase Return - ${data.return_no}`,
//         ref2: originalJournal?.ref1 || '',
//         ref3: originalJournal?.ref2 || '',
//         total_amount: 0,
//         created_by: userId,
//         updated_by: userId,
//         accounting: []
//     };
//      const reversedAccounting = originalAccountingLines.map(line => {
//         // Calculate ratio if returning partial quantity
//         // You'll need to pass the ratio from your items
//         const ratio = getReturnRatio(element); // You need to calculate this

//         return {
//             gl_account_id: line.gl_account_id,
//             control_account_id: line.control_account_id,
//             debit: line.credit ? line.credit * ratio : null,  // Swap: credit becomes debit
//             credit: line.debit ? line.debit * ratio : null,   // Swap: debit becomes credit
//             debit_sc: line.credit_sc ? line.credit_sc * ratio : null,
//             credit_sc: line.debit_sc ? line.debit_sc * ratio : null,
//             debit_fc: line.credit_fc ? line.credit_fc * ratio : null,
//             credit_fc: line.debit_fc ? line.debit_fc * ratio : null,
//             tax_amount: line.tax_amount * ratio,
//             gross_value: line.gross_value * ratio,
//               bas_amount: line.bas_amount * ratio,
//             cost_head_1_type: line.cost_head_1_type,
//             cost_head_1: line.cost_head_1,
//             cost_head_2_type: line.cost_head_2_type,
//             cost_head_2: line.cost_head_2,
//             cost_head_3_type: line.cost_head_3_type,
//             cost_head_3: line.cost_head_3,
//             cost_head_4_type: line.cost_head_4_type,
//             cost_head_4: line.cost_head_4,
//             cost_head_5_type: line.cost_head_5_type,
//             cost_head_5: line.cost_head_5,
//             lc_currency_id: line.lc_currency_id,
//             sc_currency_id: line.sc_currency_id,
//             remarks: `Reversal of ${originalJournal.ref1}`,
//             created_by: userId
//         };
//     });
//      journalData.accounting = reversedAccounting;

//     // Calculate total amount
//     journalData.total_amount = reversedAccounting.reduce((sum, line) => sum + (Number(line.debit) || 0), 0);

//     // Create the reversal journal
//     const journalId = await JournalEntry.create(journalData, req, transaction);
//     if (journalId) {
//         await JournalEntryAccounting.insertMultiple(journalId, journalData.accounting, userId, req, transaction);
//         await PurchaseReturn.updateJournalId(id, journalId, userId, req, transaction);
//     }
// }
//           console.log('DEBUG grpoHeader:', grpoHeader);
//           localCurrencyId = await getLocalCurrencyId(req);
//           documentCurrencyId = grpoHeader?.currency_id || localCurrencyId;
//           isForeignCurrency = documentCurrencyId !== localCurrencyId;
//           exchangeRate = isForeignCurrency
//             ? (await getExchangeRate(documentCurrencyId, req, transaction)) || grpoHeader?.exchange_rate || 1
//             : 1;
//           isPurchaseAccountEnabled = Number(grpoHeader?.purchase_account_enabled) === 1;
//           grpoHeaderLoaded = true;
//         }

//         element.created_by = userId;
//         element.return_id = id;

//         // Ratio of what's being returned vs. what was originally received
//         const originalQty = parseFloat(originalItem.quantity) || 0;
//         const returnQty = parseFloat(element.quantity) || 0;
//         const ratio = originalQty !== 0 ? Math.min(returnQty / originalQty, 1) : 0;
//         if (ratio <= 0) continue;

//         const originalSubTotal = parseFloat(originalItem.sub_total) || 0;
//         const originalTotal = parseFloat(originalItem.total) || 0;
//         const originalTax = parseFloat(originalItem.tax_amount) || 0;

//         const amountLC = originalTotal * ratio;
//         const amountSubTotal = originalSubTotal * ratio;
//         const amountTax = originalTax * ratio;
//         const amountFC = isForeignCurrency ? amountLC / (exchangeRate || 1) : null;
//         const amountSC = convertToSupplierCurrency(amountLC, exchangeRate);

//         // Same cost-head resolution GRPO used, pulled from the original line
//         const [ct1, ct2, ct3, ct4, ct5] = await Promise.all([
//           CostProfitCenter.getTypeById(originalItem.cost_head_1_type, originalItem.cost_head_1, req),
//           CostProfitCenter.getTypeById(originalItem.cost_head_2_type, originalItem.cost_head_2, req),
//           CostProfitCenter.getTypeById(originalItem.cost_head_3_type, originalItem.cost_head_3, req),
//           CostProfitCenter.getTypeById(originalItem.cost_head_4_type, originalItem.cost_head_4, req),
//           CostProfitCenter.getTypeById(originalItem.cost_head_5_type, originalItem.cost_head_5, req),
//         ]);
//         const heads = [
//           [originalItem.cost_head_1_type, originalItem.cost_head_1, ct1],
//           [originalItem.cost_head_2_type, originalItem.cost_head_2, ct2],
//           [originalItem.cost_head_3_type, originalItem.cost_head_3, ct3],
//           [originalItem.cost_head_4_type, originalItem.cost_head_4, ct4],
//           [originalItem.cost_head_5_type, originalItem.cost_head_5, ct5],
//         ];

//         const inventoryAccountId = originalItem.inventory_account_id;
//         const ledgerAccount = await ChartAccount.getLedgerById(inventoryAccountId, req);
//         const requiredType = (
//           ledgerAccount?.account_name !== "Assets" &&
//           ledgerAccount?.account_name !== "Liabilities" &&
//           ledgerAccount?.account_name !== "Capital and Reserves"
//         ) ? "Cost Center" : "Profit Center";

//         const costHeads = heads.map(([type, head, obj]) =>
//           (obj?.cost_type === requiredType || obj?.cost_type === "Both") ? { type, head } : { type: null, head: null }
//         );

//         const applyHeads = (entry) => {
//           entry.cost_head_1_type = costHeads[0].type; entry.cost_head_1 = costHeads[0].head;
//           entry.cost_head_2_type = costHeads[1].type; entry.cost_head_2 = costHeads[1].head;
//           entry.cost_head_3_type = costHeads[2].type; entry.cost_head_3 = costHeads[2].head;
//           entry.cost_head_4_type = costHeads[3].type; entry.cost_head_4 = costHeads[3].head;
//           entry.cost_head_5_type = costHeads[4].type; entry.cost_head_5 = costHeads[4].head;
//           return entry;
//         };

//         // Helper: add or accumulate a line in the aggregation map, reversed side
//         const addLine = (key, glAccountId, side /* 'debit' | 'credit' */) => {
//           const existing = aggregatedAccounts.get(key);
//           if (existing) {
//             existing[side] += amountLC;
//             existing[`${side}_sc`] += amountSC;
//             existing.tax_amount += amountTax;
//             existing.gross_value += amountLC;
//             existing.bas_amount += amountSubTotal;
//             if (isForeignCurrency) existing[`${side}_fc`] = (existing[`${side}_fc`] || 0) + amountFC;
//           } else {
//             const entry = applyHeads({
//               gl_account_id: glAccountId,
//               control_account_id: glAccountId,
//               debit: null,
//               credit: null,
//               [side]: amountLC,
//               [`${side}_sc`]: amountSC,
//               tax_amount: amountTax,
//               gross_value: amountLC,
//               bas_amount: amountSubTotal,
//               remarks: null,
//               created_by: userId,
//               lc_currency_id: localCurrencyId,
//               sc_currency_id: documentCurrencyId,
//             });
//             if (isForeignCurrency) entry[`${side}_fc`] = amountFC;
//             aggregatedAccounts.set(key, entry);
//           }
//         };

//         // GRPO posted: DEBIT inventory, CREDIT allocation (or the purchase-account chain).
//         // Return reverses every leg: CREDIT inventory, DEBIT allocation/purchase chain.
//         addLine(`credit_inv_${inventoryAccountId}`, inventoryAccountId, 'credit');
//         console.log('DEBUG return reversal:', {
//           base_line_id: element.base_line_id,
//           isPurchaseAccountEnabled,
//           purchase_offset_account_id: element.purchase_offset_account_id || element.accounts?.purchase_offset_account_id,
//           expense_account_id: element.expense_account_id || element.accounts?.expense_account_id,
//         });

//         if (isPurchaseAccountEnabled) {
//           const purchaseOffsetAccountId = element.purchase_offset_account_id || element.accounts?.purchase_offset_account_id;
//           const purchaseAccountId = element.expense_account_id || element.accounts?.expense_account_id;
//           const allocationAccountId = await getAllocationAccountIdUsingSP(
//             element.item_id, element.warehouse_id, req, transaction
//           );

//           // 2. DEBIT: Purchase Offset Account (reverse the credit)
//           if (purchaseOffsetAccountId) {
//             addLine(`debit_offset_${purchaseOffsetAccountId}`, purchaseOffsetAccountId, 'debit');
//           }

//           // 3. DEBIT: Purchase Account (reverse the credit)
//           if (purchaseAccountId) {
//             addLine(`debit_purchase_${purchaseAccountId}`, purchaseAccountId, 'debit');
//           }

//           // 4. DEBIT: Allocation Account (reverse the credit)
//           if (allocationAccountId) {
//             addLine(`debit_alloc_${allocationAccountId}`, allocationAccountId, 'debit');
//           }

//         } else {
//           const allocationAccountId = await getAllocationAccountIdUsingSP(
//             element.item_id, element.warehouse_id, req, transaction
//           );
//           if (!allocationAccountId) {
//             await transaction.rollback();
//             return res.status(400).json({
//               status: 'error',
//               message: `No allocation account is set for item ${element.item_no}. Please configure accounting settings.`,
//             });
//           }
//           addLine(`debit_alloc_${allocationAccountId}`, allocationAccountId, 'debit');
//         }
//       }

//       journalData.accounting.push(...Array.from(aggregatedAccounts.values()));

//       const sum_of_credit = journalData.accounting.reduce((s, i) => s + (Number(i.credit) || 0), 0);
//       const sum_of_debit = journalData.accounting.reduce((s, i) => s + (Number(i.debit) || 0), 0);
//       journalData.total_amount = sum_of_debit;

//       const isBalanced = Math.abs(sum_of_credit - sum_of_debit) < 0.01;
//       if (!isBalanced) {
//         await transaction.rollback();
//         return res.status(400).json({
//           status: 'error',
//           message: `Journal entry unbalanced. Credits (${sum_of_credit.toFixed(2)}) ≠ Debits (${sum_of_debit.toFixed(2)}).`
//         });
//       }

//       const journalId = await JournalEntry.create(journalData, req, transaction);
//       if (journalId) {
//         await JournalEntryAccounting.insertMultiple(journalId, journalData.accounting, userId, req, transaction);
//         await PurchaseReturn.updateJournalId(id, journalId, userId, req, transaction);
//       }

//       // ====== STOCK REVERSAL (OUT) ======
//       const stockItemArr = data.items
//         .filter(item => item.item_id)
//         .map(item => ({
//           bp_id: data.vendor_id,
//           bp_name: data.name,
//           item_id: item.item_id,
//           warehouse_id: item.warehouse_id,
//           bin_id: item.bin_id || null,
//           document_date: data.return_date,
//           document_due_date: null,
//           posting_date: data.posting_date || data.return_date,
//           document_type: 'purchase_return',
//           document_id: id,
//           document_no: data.return_no,
//           in_qty: null,
//           out_qty: item.quantity,
//           stock_price: item.item_cost,
//           created_by: userId
//         }));

//       if (stockItemArr.length > 0) {
//         await Stocks.insertMultiple(stockItemArr, userId, req, transaction);
//       }

//       // ====== APPROVAL WORKFLOW ======
//       const menu_id = await MenuSettings.getIdByName(document_type, req);
//       const approvalDetails = await ApprovalTemplate.getApprovalDetails(userId, menu_id, req);
//       if (approvalDetails) {
//         const approvalData = {
//           document_type,
//           document_id: id,
//           template_id: approvalDetails.template_id,
//           authorizer_id: approvalDetails.authorizer_ids,
//         };
//         const stage_data = await ApprovalTemplateStage.getByTemplateId(approvalDetails.template_id, req);

//         if (stage_data && stage_data.length > 0) {
//           approvalData.stage_id = stage_data[0].stage_id;
//           const approvalInbox = await ApprovalInbox.insertOrUpdate(approvalData, userId, req, transaction);

//           if (approvalInbox) {
//             const document_ids = approvalInbox.id.toString();
//             await ApprovalInboxStage.insertOrUpdateMultiple(approvalInbox.id, stage_data, userId, req, transaction);

//             const first_stage = stage_data[0];
//             const stage_authorizer = await ApprovalStageAuthorizer.getByStageId(first_stage.stage_id, req);

//             if (stage_authorizer.length > 0) {
//               const authorizerIds = stage_authorizer.map(item => item.authorizer_id);
//               await ApprovalInboxAuthorizer.insertOrUpdateMultiple(
//                 approvalInbox.id, first_stage.stage_id, authorizerIds, userId, req, transaction
//               );

//               for (const element of stage_authorizer) {
//                 const msgData = {
//                   from_id: userId,
//                   to_id: element.authorizer_id,
//                   subject: "Request for Document Approval ",
//                   message: "Request for Document Approval in " + document_type,
//                   sender_type: "User",
//                   message_type: "Approval",
//                   document_type: "Approval",
//                   document_ids
//                 };
//                 await Message.insert(msgData, req, transaction);
//               }
//             }
//           }
//         }

//         await PurchaseReturn.updateParentStatus(id, 'Pending', userId, req, transaction);
//       }

//       if (id) {
//         await DocumentNumbering.updateNextNo(50, null, req, transaction);
//       }

//       await transaction.commit();
//       console.log('Transaction committed successfully.');

//       const result1 = await getAllSearchDetails(req);
//       res.status(201).json({ status: 'success', message: 'Purchase Return created successfully', data: result1 });
//     });
//   } catch (error) {
//     if (transaction) {
//       await transaction.rollback();
//       console.log('Transaction rolled back due to error:', error);
//     }
//     return res.status(500).json({ status: 'error', message: error.message });
//   }
// };
const create = async (req, res) => {
  let transaction;
  try {
    await verifyToken(req, res, async () => {
      const document_type = 'Purchase Return';
      const data = req.body;
      const userId = req.user.id;
      data.created_by = userId;

      const pool = await getConnection(req);
      transaction = new sql.Transaction(pool);
      await transaction.begin();

      // Get next return number
      const nextItem = await DocumentNumbering.getByDocIdType(50, null, req);
      if (nextItem) {
        data.return_no = nextItem;
      }

      // Create purchase return header
      const id = await PurchaseReturn.create(data, req, transaction);
      if (!id) {
        await transaction.rollback();
        return res.status(400).json({ status: 'error', message: 'Failed to create purchase return' });
      }

      await PurchaseReturnItems.insertMultiple(id, data.items, userId, req, transaction);

      if (data.attachments_list) {
        const attachments = data.attachments_list;
        const attachmentIds = attachments.map(a => a.id);
        await Files.updateParentId('purchase_return', id, attachmentIds, req, transaction);
      }

      // ====== GET ORIGINAL JOURNAL FROM GRPO ======
      // Get the original GRPO header from the first item's base_id
      const firstItem = data.items[0];
      if (!firstItem || !firstItem.base_id) {
        await transaction.rollback();
        return res.status(400).json({
          status: 'error',
          message: 'No base document found for this return'
        });
      }

      const grpoHeader = await PurchaseReceipt.getById(firstItem.base_id, req);
      if (!grpoHeader) {
        await transaction.rollback();
        return res.status(400).json({
          status: 'error',
          message: 'Original GRPO not found'
        });
      }

      const originalJournalId = grpoHeader?.journal_id;
      if (!originalJournalId) {
        await transaction.rollback();
        return res.status(400).json({
          status: 'error',
          message: 'No journal found for the original GRPO'
        });
      }

      // Get original journal and its accounting lines
      const originalJournal = await JournalEntry.getById(originalJournalId, req);
      const originalAccountingLines = await JournalEntryAccounting.getByParentId(originalJournalId, req);

      if (!originalAccountingLines || originalAccountingLines.length === 0) {
        await transaction.rollback();
        return res.status(400).json({
          status: 'error',
          message: 'No accounting lines found for the original journal'
        });
      }

      // Calculate the return ratio based on the return document's total
      // const totalOriginalAmount = parseFloat(grpoHeader.total) || 0;
      // const totalReturnAmount = parseFloat(data.total) || 0;
      const totalOriginalDebit = originalAccountingLines.reduce(
        (sum, line) => sum + (parseFloat(line.debit) || 0), 0
      );
      const totalOriginalCredit = originalAccountingLines.reduce(
        (sum, line) => sum + (parseFloat(line.credit) || 0), 0
      );

      const referenceTotal = Math.max(totalOriginalDebit, totalOriginalCredit);
      const returnTotal = parseFloat(data.total) || 0;

      // Calculate ratio for partial returns
      // const ratio = referenceTotal > 0 ? Math.min(returnTotal / referenceTotal, 1) : 1;

      console.log('Reference Total (from journal):', referenceTotal);
      console.log('Return Total:', returnTotal);
      // console.log('Ratio:', ratio);
      console.log('Original Debit Total:', totalOriginalDebit);
      console.log('Original Credit Total:', totalOriginalCredit);

      // Create reversal journal
      const next_journal = await JournalEntry.getLastItem(req);
      const next_journal_no = next_journal ? parseInt(next_journal.journal_no) + 1 : 1;

      const journalData = {
        journal_no: next_journal_no,
        posting_date: data.return_date,
        due_date: '',
        document_date: data.return_date,
        remarks: `Purchase Return - ${data.name}`,
        origin: "PR",
        origin_no: id,
        trans_no: '',
        trans_code: '',
        bp_project_id: data.bp_project_id || null,
        is_active: 1,
        ref1: `Journal-Purchase Return - ${data.return_no}`,
        ref2: originalJournal?.ref1 || '',
        ref3: originalJournal?.ref2 || '',
        total_amount: returnTotal,
        created_by: userId,
        updated_by: userId,
        accounting: []
      };

      // Reverse each accounting line (swap debit and credit) and apply the ratio
      const reversedAccounting = originalAccountingLines.map(line => {
        // Original line amounts
        const originalDebit = parseFloat(line.debit) || 0;
        const originalCredit = parseFloat(line.credit) || 0;
        const originalDebitSC = parseFloat(line.debit_sc) || 0;
        const originalCreditSC = parseFloat(line.credit_sc) || 0;
        const originalDebitFC = parseFloat(line.debit_fc) || 0;
        const originalCreditFC = parseFloat(line.credit_fc) || 0;
        const originalTax = parseFloat(line.tax_amount) || 0;
        const originalGross = parseFloat(line.gross_value) || 0;
        const originalBas = parseFloat(line.bas_amount) || 0;

        if (originalDebit === 0 && originalCredit === 0) return null;

        let reversedDebit = 0;
        let reversedCredit = 0;

        if (originalDebit > 0) {

          reversedCredit = returnTotal;
        }
        if (originalCredit > 0) {

          reversedDebit = returnTotal;
        }

        return {
          gl_account_id: line.gl_account_id,
          control_account_id: line.control_account_id,
          // Swap: credit becomes debit, debit becomes credit
          debit: reversedDebit,  // Credit becomes Debit
          credit: reversedCredit,  // Debit becomes Credit
          debit_sc: originalCreditSC,
          credit_sc: originalDebitSC,
          debit_fc: originalCreditFC,
          credit_fc: originalDebitFC,
          tax_amount: originalTax,
          gross_value: originalGross,
          bas_amount: originalBas,
          cost_head_1_type: line.cost_head_1_type,
          cost_head_1: line.cost_head_1,
          cost_head_2_type: line.cost_head_2_type,
          cost_head_2: line.cost_head_2,
          cost_head_3_type: line.cost_head_3_type,
          cost_head_3: line.cost_head_3,
          cost_head_4_type: line.cost_head_4_type,
          cost_head_4: line.cost_head_4,
          cost_head_5_type: line.cost_head_5_type,
          cost_head_5: line.cost_head_5,
          lc_currency_id: line.lc_currency_id,
          sc_currency_id: line.sc_currency_id,
          remarks: `Reversal of ${originalJournal?.ref1 || 'original GRPO journal'}`,
          created_by: userId
        };
      }).filter(line => line !== null);

      journalData.accounting = reversedAccounting;

      const totalDebit = reversedAccounting.reduce(
        (sum, line) => sum + (parseFloat(line.debit) || 0), 0
      );
      const totalCredit = reversedAccounting.reduce(
        (sum, line) => sum + (parseFloat(line.credit) || 0), 0
      );

      console.log('Reversed Debit Total:', totalDebit);
      console.log('Reversed Credit Total:', totalCredit);
      console.log('Return Total (document):', returnTotal);

      // Calculate total amount (sum of debits)
      // journalData.total_amount = reversedAccounting.reduce(
      //   (sum, line) => sum + (parseFloat(line.debit) || 0), 
      //   0
      // );

      // Validate balance
      // const totalDebit = reversedAccounting.reduce(
      //   (sum, line) => sum + (parseFloat(line.debit) || 0), 
      //   0
      // );
      // const totalCredit = reversedAccounting.reduce(
      //   (sum, line) => sum + (parseFloat(line.credit) || 0), 
      //   0
      // );

      console.log('Total Debit:', totalDebit);
      console.log('Total Credit:', totalCredit);

      if (Math.abs(totalDebit - totalCredit) > 0.01) {
        await transaction.rollback();
        return res.status(400).json({
          status: 'error',
          message: `Reversal journal unbalanced. Debits: ${totalDebit.toFixed(2)}, Credits: ${totalCredit.toFixed(2)}`
        });
      }

      const avgTotal = (totalDebit + totalCredit) / 2;
      if (Math.abs(avgTotal - returnTotal) > 1) {
        console.warn('Warning: Reversal total does not match return total');
        console.warn('Reversal avg total:', avgTotal);
        console.warn('Return total:', returnTotal);
      }

      // Create the reversal journal
      const journalId = await JournalEntry.create(journalData, req, transaction);
      if (journalId) {
        await JournalEntryAccounting.insertMultiple(journalId, journalData.accounting, userId, req, transaction);
        await PurchaseReturn.updateJournalId(id, journalId, userId, req, transaction);
      }

      // ====== STOCK REVERSAL (OUT) ======
      const stockItemArr = data.items
        .filter(item => item.item_id)
        .map(item => ({
          bp_id: data.vendor_id,
          bp_name: data.name,
          item_id: item.item_id,
          warehouse_id: item.warehouse_id,
          bin_id: item.bin_id || null,
          document_date: data.return_date,
          document_due_date: null,
          posting_date: data.posting_date || data.return_date,
          document_type: 'purchase_return',
          document_id: id,
          document_no: data.return_no,
          in_qty: null,
          out_qty: item.quantity,
          stock_price: item.item_cost,
          created_by: userId
        }));

      if (stockItemArr.length > 0) {
        await Stocks.insertMultiple(stockItemArr, userId, req, transaction);
      }

      // ====== APPROVAL WORKFLOW ======
      const menu_id = await MenuSettings.getIdByName(document_type, req);
      const approvalDetails = await ApprovalTemplate.getApprovalDetails(userId, menu_id, req);

      if (approvalDetails) {
        const approvalData = {
          document_type,
          document_id: id,
          template_id: approvalDetails.template_id,
          authorizer_id: approvalDetails.authorizer_ids,
        };
        const stage_data = await ApprovalTemplateStage.getByTemplateId(approvalDetails.template_id, req);

        if (stage_data && stage_data.length > 0) {
          approvalData.stage_id = stage_data[0].stage_id;
          const approvalInbox = await ApprovalInbox.insertOrUpdate(approvalData, userId, req, transaction);

          if (approvalInbox) {
            const document_ids = approvalInbox.id.toString();
            await ApprovalInboxStage.insertOrUpdateMultiple(approvalInbox.id, stage_data, userId, req, transaction);

            const first_stage = stage_data[0];
            const stage_authorizer = await ApprovalStageAuthorizer.getByStageId(first_stage.stage_id, req);

            if (stage_authorizer.length > 0) {
              const authorizerIds = stage_authorizer.map(item => item.authorizer_id);
              await ApprovalInboxAuthorizer.insertOrUpdateMultiple(
                approvalInbox.id, first_stage.stage_id, authorizerIds, userId, req, transaction
              );

              for (const element of stage_authorizer) {
                const msgData = {
                  from_id: userId,
                  to_id: element.authorizer_id,
                  subject: "Request for Document Approval ",
                  message: "Request for Document Approval in " + document_type,
                  sender_type: "User",
                  message_type: "Approval",
                  document_type: "Approval",
                  document_ids
                };
                await Message.insert(msgData, req, transaction);
              }
            }
          }
        }

        await PurchaseReturn.updateParentStatus(id, 'Pending', userId, req, transaction);
      }

      if (id) {
        await DocumentNumbering.updateNextNo(50, null, req, transaction);
      }

      await transaction.commit();
      console.log('Transaction committed successfully.');

      const result1 = await getAllSearchDetails(req);
      res.status(201).json({
        status: 'success',
        message: 'Purchase Return created successfully',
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
      message: error.message
    });
  }
};
const getAll = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const purchaseReceipt = await PurchaseReturn.getAll(req);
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
      const purchaseReceipt = await PurchaseReturn.getById(id, req);
      if (purchaseReceipt) {
        const owner = await Employee.getById(purchaseReceipt.owner_id, req);
        const vendor = await BusinessPartner.getById(purchaseReceipt.vendor_id, req);
        const contactPersons = await BPContactPerson.getByBpId(purchaseReceipt.vendor_id, req);
        vendor.contactPersons = contactPersons;
        const bp_project = await BpProject.getById(purchaseReceipt.bp_project_id, req);
        purchaseReceipt.owner = owner;
        purchaseReceipt.vendor = vendor;
        purchaseReceipt.bp_project = bp_project;
        const items = await PurchaseReturnItems.getByDeliveryId(id, req);
        purchaseReceipt.items = items;
        const attachments_list = await Files.getByParentId('purchase_receipt', id, req);
        purchaseReceipt.attachments_list = attachments_list;

        const journal_entry = await JournalEntry.getById(purchaseReceipt.journal_id, req);
        purchaseReceipt.journal_entry_no = journal_entry?.ref1 || '';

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
      const purchaseReceipt = await PurchaseReturn.getLastItem(req);
      let nextItem = 1;
      if (purchaseReceipt) {
        nextItem = purchaseReceipt.return_no + 1;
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
//       const result = await PurchaseReturn.update(id, data, req);
//       const result2 = await PurchaseReturnItems.insertMultiple(id, data.items, userId, req);
//       //  const result3 = await PurchaseOrderItems.updateStatus(data.items, userId);

//       let itemData = data.items;

//       let stockItemArr = [];
//       for (let index = 0; index < itemData.length; index++) {
//         const element = itemData[index];
//         const stockItem = {}
//         if (element.item_id != '') {


//           stockItem.bp_id = data.vendor_id;

//           stockItem.bp_name = data.name;
//           stockItem.item_id = element.item_id;
//           stockItem.warehouse_id = element?.warehouse_id;
//           stockItem.bin_id = element?.bin_id;
//           stockItem.document_date = data.return_date;
//           stockItem.document_due_date = data.return_date;
//           stockItem.posting_date = data.posting_date;
//           stockItem.document_type = 'purchase_return';
//           stockItem.document_id = id;
//           stockItem.document_no = data.return_no;
//           //  stockItem.in_qty = element.quantity;
//           stockItem.out_qty = element.quantity;
//           stockItem.stock_price = element.unit_price;
//           //  stockItem.inventory_account = element.inventory_account;
//           //  stockItem.inventory_offset_account = element.inventory_offset_account;
//           //   stockItem.stock_total = element.stock_total;
//           //  stockItem.stock_available = element.stock_available;
//           stockItem.created_by = userId;
//           // const result4 = await Stocks.create(stockItem);
//           stockItemArr.push(stockItem);
//         }
//       }
//       console.log("stockItemArr:", stockItemArr);
//       const result4 = await Stocks.insertMultiple(stockItemArr, userId, req);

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
//         // await PurchaseReturn.updateParentStatus(id, 'Pending', userId);
//       }
//       const result1 = await getAllSearchDetails(req);

//       res.status(201).json({ status: 'success', message: 'Purchase Return updated successfully', data: result1 });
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


      const oldParent = await PurchaseReturn.getById(id, req);
      const oldItems = await PurchaseReturnItems.getByReturnId(id, req);

      if (data.items_to_delete && data.items_to_delete.length > 0) {
        console.log('Soft deleting purchase return items:', data.items_to_delete);
        for (const itemId of data.items_to_delete) {
          await PurchaseReturnItems.delete(itemId, req, transaction);
        }
      }


      const result = await PurchaseReturn.update(id, data, req, transaction);

      const activeItems = data.items.filter(item =>
        !item.is_deleted || item.id === "" || item.id === null || item.id === undefined
      );
      const result2 = await PurchaseReturnItems.insertMultiple(id, activeItems, userId, req, transaction);
      const changes = await compareDocumentChanges(oldParent, oldItems, data, activeItems, {
        ...purchaseReturnAuditConfig,
        deletedItemIds: data.items_to_delete || []
      });

      let itemData = activeItems;

      let stockItemArr = [];
      for (let index = 0; index < itemData.length; index++) {
        const element = itemData[index];
        const stockItem = {}
        if (element.item_id != '') {
          stockItem.bp_id = data.vendor_id;
          stockItem.bp_name = data.name;
          stockItem.item_id = element.item_id;
          stockItem.warehouse_id = element?.warehouse_id;
          stockItem.bin_id = element?.bin_id;
          stockItem.document_date = data.return_date;
          stockItem.document_due_date = data.return_date;
          stockItem.posting_date = data.posting_date;
          stockItem.document_type = 'purchase_return';
          stockItem.document_id = id;
          stockItem.document_no = data.return_no;
          stockItem.out_qty = element.quantity;
          stockItem.stock_price = element.unit_price;
          stockItem.created_by = userId;
          stockItemArr.push(stockItem);
        }
      }
      console.log("stockItemArr:", stockItemArr);

      if (data.items_to_delete && data.items_to_delete.length > 0) {
        const deletedItems = await PurchaseReturnItems.getByIds(data.items_to_delete, req);
        for (const deletedItem of deletedItems) {
          const reverseStockItem = {
            bp_id: data.vendor_id,
            bp_name: data.name,
            item_id: deletedItem.item_id,
            warehouse_id: deletedItem.warehouse_id,
            bin_id: deletedItem.bin_id,
            document_date: data.return_date,
            document_due_date: data.return_date,
            posting_date: data.posting_date,
            document_type: 'purchase_return_reversal',
            document_id: id,
            document_no: data.return_no,
            in_qty: deletedItem.quantity,
            stock_price: deletedItem.unit_price,
            created_by: userId
          };
          stockItemArr.push(reverseStockItem);
        }
      }

      const result4 = await Stocks.insertMultiple(stockItemArr, userId, req, transaction);

      const menu_id = await MenuSettings.getIdByName(document_type, req)
      const approvalDetails = await ApprovalTemplate.getApprovalDetails(userId, menu_id, req);
      if (approvalDetails.template_id != null) {
        const approvalData = {}
        approvalData.document_type = document_type;
        approvalData.document_id = id;
        approvalData.template_id = approvalDetails.template_id;
        approvalData.stage_id = approvalDetails.stage_id;
        approvalData.authorizer_id = approvalDetails.authorizer_ids;

        await ApprovalInbox.insertOrUpdate(approvalData, userId, req);
      }

      const result1 = await getAllSearchDetails(req);
      if (changes.length > 0) {
        const { getISTDate } = require('../utils/documentAudit');

        const updatedAt = getISTDate();

        const request = transaction.request();
        const updatedByUser = await User.getById(userId, req);
        request.input('document_type', sql.NVarChar(100), document_type);
        request.input('document_no', sql.NVarChar(100), oldParent.return_no);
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
      console.log('Purchase Return transaction committed successfully.');

      res.status(201).json({ status: 'success', message: 'Purchase Return updated successfully', data: result1 });
    });
  } catch (error) {
    if (transaction) {
      await transaction.rollback();
      console.log('Purchase Return transaction rolled back due to error.');
    }
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const deleteP = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      await PurchaseReturn.delete(id, req);
      await PurchaseReturnItems.delete(id, req);
      const result = await PurchaseReturn.getAll(req);
      res.status(200).json({ status: 'success', message: 'Purchase Return deleted successfully', data: result });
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
      await PurchaseReturnItems.delete(id, req);
      res.status(200).json({ status: 'success', message: 'Purchase return items deleted successfully' });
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
      const warehouse_list = await WareHouse.getAllDropDown(req);
      var data = {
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

const search = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const dataFilter = req.body;
      const data = await PurchaseReturn.getAllSearch(dataFilter, req);
      for (let index = 0; index < data.records.length; index++) {
        const element = data.records[index];
        const company = await UsersBranch.getByBranchId(element.branch_id, req);
        element.company_name = company?.company_name || ''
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
      const purchaseReturn = await PurchaseReturn.getSearchDocumentNo(document_no, req);
      if (purchaseReturn) {
        const owner = await Employee.getById(purchaseReturn.owner_id, req);
        const vendor = await BusinessPartner.getById(purchaseReturn.vendor_id, req);
        const contactPersons = await BPContactPerson.getByBpId(purchaseReturn.vendor_id, req);
        vendor.contactPersons = contactPersons;
        const bp_project = await BpProject.getById(purchaseReturn.bp_project_id, req);
        purchaseReturn.owner = owner;
        purchaseReturn.vendor = vendor;
        purchaseReturn.bp_project = bp_project;
        const items = await PurchaseReturnItems.getByDeliveryId(purchaseReturn.id, req);
        purchaseReturn.items = items;
        const attachments_list = await Files.getByParentId('purchase_receipt', purchaseReturn.id, req);
        purchaseReturn.attachments_list = attachments_list;
      }

      res.status(200).json({ status: 'success', data: purchaseReturn });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
}

const cancelEntry = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      let userId = req.user.id;
      await PurchaseReturn.cancelEntry(id, userId, req);
      const result = await getAllSearchDetails(req);
      res.status(200).json({ status: 'success', message: 'Purchase  Return cancelled successfully', data: result });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getFirstLastNextPrevDocumentNo = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { document_id } = req.body;
      const salesOrder = await PurchaseReturn.getFirstLastNextPrevDocumentNo(document_id, req);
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

  const data = await PurchaseReturn.getAllSearch(dataFilter, req);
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



const cancelAdvance = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const id = req.params.id;   // ✅ FIXED

      if (!id) {
        return res.status(400).json({ status: 'error', message: 'return ID is required' });
      }

      const salesOrder = await PurchaseReturn.cancelAdvance(id, req);
      res.status(200).json({ status: 'success', data: salesOrder });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};
const closeAdvance = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const id = req.params.id; // get return_no from URL

      if (!id) {
        return res.status(400).json({ status: 'error', message: 'return ID is required' });
      }

      const result = await PurchaseReturn.closeAdvance(id, req);

      if (result === 0) {
        return res.status(404).json({ status: 'error', message: 'Advance not found or already closed' });
      }

      res.status(200).json({ status: 'success', message: 'Advance closed successfully' });
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ status: 'error', message: error.message });
  }
};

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
  searchDocumentNo,
  cancelEntry,
  getFirstLastNextPrevDocumentNo,
  cancelAdvance,
  closeAdvance
};