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
const DocumentNumbering = require('../models/DocumentNumbering');
const PurchaseOrderItems = require('../models/PurchaseOrderItems');
const Stocks = require('../models/Stocks');
const PurchaseCreditmemoItems = require('../models/PurchaseCreditmemoItems');
const PurchaseCreditmemo = require('../models/PurchaseCreditmemo');
const CostCenter = require('../models/CostCenter');
const UomGroup = require('../models/UomGroup');
const Items = require('../models/Items');
const TaxGroups = require('../models/TaxGroups');
const Files = require('../models/Files');
const Location = require('../models/Location');
const WareHouse = require('../models/WareHouse');
const FreightCharges = require('../models/FreightCharges');
const MenuSettings = require('../models/MenuSettings');
const ApprovalTemplate = require('../models/ApprovalTemplate');
const ApprovalInbox = require('../models/ApprovalInbox');
const Message = require('../models/Message');
const UsersBranch = require('../models/UsersBranch');
const JournalEntry = require('../models/JournalEntry');
const JournalEntryAccounting = require('../models/JournalEntryAccounting');
const ApprovalTemplateStage = require('../models/ApprovalTemplateStage');
const ApprovalInboxStage = require('../models/ApprovalInboxStage');
const ApprovalInboxAuthorizer = require('../models/ApprovalInboxAuthorizer');
const ChartAccount = require('../models/ChartAccount');
const ApprovalStageAuthorizer = require('../models/ApprovalStageAuthorizer');
const CostProfitCenter = require('../models/CostProfitCenter');
const document_type = "Purchase Credit Memo";
// const create = async (req, res) => {
//   let transaction;
//   try {
//     await verifyToken(req, res, async () => {
//       const data = req.body;
//       let userId = req.user.id;
//       data.created_by = userId; // Assuming you have user authentication middleware
//       //console.log("data:", data);
//       const pool = await getConnection(req);
//       transaction = new sql.Transaction(pool); // Create a transaction
//       await transaction.begin(); // Start the transaction
//       let exchangeRate = data.exchange_rate;
//       console.log('Starting transaction...');
//       const id = await PurchaseCreditmemo.create(data, req, transaction);
//       const result2 = await PurchaseCreditmemoItems.insertMultiple(id, data.items, userId, req, transaction);
//       // const result3 = await PurchaseOrderItems.updateStatus(data.items, userId);
//       if (data.freight_charges) {
//         await FreightCharges.insertOrUpdateMultiple("purchase_creditmemo", id, data.freight_charges, userId, req, transaction);
//       }
//       if (id && data.attachments_list) {
//         const attachments = data.attachments_list;
//         const attachmentIds = attachments.map(attachment => attachment.id);
//         const result4 = await Files.updateParentId('purchase_creditmemo', id, attachmentIds, req, transaction);
//       }
//       let itemData = data.items;

//       // Set default accounts (simplified logic)
//       let debit_account = null;
//       let credit_account = null;
//       const invoiceItem = itemData.some(item => item.base_type === 'invoice');
//       if (invoiceItem) {
//         debit_account = data.vendor_id;
//         credit_account = 1073; // Good received but not invoice
//       }
//       else {
//         debit_account = data.vendor_id;
//         // credit_account = element.inventory_account_id; // stock account
//       }

//       const distinctTaxCodes = [...new Set(itemData.map(item => item.tax_code).filter(Boolean))];
//       console.log("distinctTaxCodes", distinctTaxCodes)
//       const tax_groups = await TaxGroups.getByIds(distinctTaxCodes, req);
//       console.log("tax_groups", tax_groups)

//       // Fetch vendor BP → accounts_receivable_id as control_account_id for vendor line
//       const vendorBP = await BusinessPartner.getById(data.vendor_id, req);
//       const vendorControlAccount = vendorBP?.accounts_receivable_id || null;

//       // Get next journal number
//       const next_journal = await JournalEntry.getLastItem(req);
//       const next_journal_no = next_journal ? parseInt(next_journal.journal_no) + 1 : 1;

//       // Prepare base journal data
//       const journalData = {
//         journal_no: next_journal_no,
//         posting_date: data.posting_date,
//         due_date: '',
//         document_date: data.credit_date,
//         remarks: `Purchase Credit Memo - ${data.name}`,
//         origin: "PCM",
//         origin_no: id,
//         trans_no: '',
//         trans_code: '',
//         bp_project_id: data.bp_project_id || null,
//         is_active: 1,
//         ref1: `Journal-Purchase Credit Memo - ${data.credit_no}`,
//         ref2: '',
//         ref3: '',
//         total_amount: (data.total - data.round_off),
//         created_by: userId,
//         updated_by: userId,
//         accounting: []
//       };
//       let debit = (data.total - data.round_off);
//       // Add vendor debit entry (common for both types)
//       journalData.accounting.push({
//         gl_account_id: debit_account,
//         debit: debit,
//         credit: null,
//         tax_amount: data.tax,
//         gross_value: debit,
//         bas_amount: data.sub_total,
//         remarks: "vendor",
//         created_by: userId,
//         debit_sc: 0,
//         credit_sc: convertToSupplierCurrency(debit, exchangeRate),
//         control_account_id: vendorControlAccount  // remarks=vendor → accounts_receivable_id
//       });

//       console.log("freightAccount:", data.freight_charges);
//       let freightAccount = data.freight_charges || [];;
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

//         if (type === 'expense') {
//           account.credit += netAmount;
//           account.tax_amount += taxAmount;
//           account.gross_value += element.gross_amount || 0;
//           account.bas_amount += netAmount;
//           account.credit_sc += convertToSupplierCurrency(netAmount, exchangeRate)
//         } else if (type === 'tax') {
//           account.credit += taxAmount;
//           account.tax_amount += taxAmount;
//           account.gross_value += taxAmount;
//           account.bas_amount += taxAmount;
//           account.credit_sc += convertToSupplierCurrency(taxAmount, exchangeRate)
//         }
//       };
//       if (freightAccount.length > 0) {
//         for (const element of freightAccount) {
//           element.created_by = userId;
//           element.invoice_id = id;

//           if (element.freight_id !== "" && element.net_amount != 0) {
//             if (!element.expense_account_id) {
//               await transaction.rollback(); // Rollback on error
//               return res.status(201).json({ // 400 = Bad Request (more appropriate than 201)
//                 status: 'error',
//                 message: `Please set Freight charges Expense G/L account.`
//               });
//             }
//             if (!element.input_gl_account_id) {
//               await transaction.rollback(); // Rollback on error
//               return res.status(201).json({ // 400 = Bad Request (more appropriate than 201)
//                 status: 'error',
//                 message: `Please set Freight charges Tax Input G/L  account.`
//               });
//             }
//             // Process revenue account
//             updateAccount(element.expense_account_id, 'expense', element.net_amount, element);

//             // Process tax account
//             updateAccount(element.input_gl_account_id, 'tax', element.tax_amount, element);
//           }
//         }

//         journalData.accounting.push(...freightgroupedAccounts.values());
//       }
//       // Group item accounts
//       // if (invoiceItem) {
//       //   journalData.accounting.push({
//       //     gl_account_id: credit_account,
//       //     debit: null,
//       //     credit: data.total,
//       //     tax_amount: data.tax,
//       //     gross_value: data.total,
//       //     bas_amount: data.sub_total,
//       //     remarks: "vendor",
//       //     created_by: userId
//       //   });
//       // }
//       // else {
//       // const groupedAccounts = new Map();
//       const groupedAccounts = [];
//       const taxGroups = new Map();
//       for (const element of data.items) {
//         element.created_by = userId;
//         element.invoice_id = id;

//         if (element.item_no !== "") {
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


//           const debit_accountId = element.inventory_account_id;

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
//             debit: null,
//             credit: element.total || 0,
//             tax_amount: element.tax_amount || 0,
//             gross_value: element.total || 0,
//             bas_amount: element.sub_total || 0,
//             remarks: 'inventory',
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
//             credit_sc: convertToSupplierCurrency(element.total, exchangeRate),
//             control_account_id: debit_accountId  // not vendor → gl_account_id = control_account_id
//           });




//           // if (!groupedAccounts.has(accountId)) {
//           //   groupedAccounts.set(accountId, {
//           //     gl_account_id: accountId,
//           //     debit: null,
//           //     credit: 0,
//           //     tax_amount: 0,
//           //     gross_value: 0,
//           //     bas_amount: 0,
//           //     remarks: 'inventory',
//           //     created_by: userId,
//           //     cost_head_1_type: debit_cost_head_1_type,
//           //     cost_head_1: debit_cost_head_1,
//           //     cost_head_2_type: debit_cost_head_2_type,
//           //     cost_head_2: debit_cost_head_2,
//           //     cost_head_3_type: debit_cost_head_3_type,
//           //     cost_head_3: debit_cost_head_3,
//           //     cost_head_4_type: debit_cost_head_4_type,
//           //     cost_head_4: debit_cost_head_4,
//           //     cost_head_5_type: debit_cost_head_5_type,
//           //     cost_head_5: debit_cost_head_5
//           //   });
//           // }

//           // const account = groupedAccounts.get(accountId);
//           // account.credit += element.total || 0;
//           // account.tax_amount += element.tax_amount || 0;
//           // account.gross_value += element.total || 0;
//           // account.bas_amount += element.sub_total || 0;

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
//       console.log('groupedAccounts:', groupedAccounts)
//       // Add grouped accounts to journal
//       journalData.accounting.push(...Array.from(groupedAccounts.values()));



//       let taxGroupsValue = [];
//       taxGroupsValue.push(...Array.from(taxGroups.values()));
//       console.log("tax_groups:", tax_groups);
//       const taxGroupsMap = new Map(
//         tax_groups.map(group => [group.id, group.input_gl_account_id])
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
//           const tax_credit_account = taxGroupsMap.get(parseInt(ele.tax_code));
//           console.log("tax_credit_account", tax_credit_account);

//           journalData.accounting.push({
//             gl_account_id: tax_credit_account, // Single value, not array
//             debit: null,  // Ensure number
//             credit: ele.tax_amount || 0,
//             tax_amount: null,
//             gross_value: null,
//             bas_amount: null,
//             created_by: userId,
//             remarks: `tax`, // Added for traceability
//             credit_sc: convertToSupplierCurrency(ele.tax_amount, exchangeRate),
//             control_account_id: tax_credit_account  // not vendor → gl_account_id = control_account_id
//           });
//         }
//       }
//       // }
//       console.log("journalData.accounting:", journalData.accounting);
//       const sum_of_credit = journalData.accounting.reduce((sum, item) => {
//         return sum + (Number(item.credit) || 0);
//       }, 0);

//       const sum_of_debit = journalData.accounting.reduce((sum, item) => {
//         return sum + (Number(item.debit) || 0);
//       }, 0);

//       // Compare with tolerance for floating-point errors
//       const isBalanced = Math.abs(sum_of_credit - sum_of_debit) < 0.01; // Adjust tolerance as needed

//       console.log(`Sum of Credits: ${sum_of_credit.toFixed(2)}, Sum of Debits: ${sum_of_debit.toFixed(2)}, Balanced: ${isBalanced}`);
//       if (!isBalanced) {
//         await transaction.rollback();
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
//         await PurchaseCreditmemo.updateJournalId(id, journalId, userId, req, transaction);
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

//         await PurchaseCreditmemo.updateParentStatus(id, 'Pending', userId, req, transaction);

//       }
//       // await transaction.rollback();
//       await transaction.commit();
//       console.log('Transaction committed successfully.');

//       const result1 = await getAllSearchDetails(req);
//       res.status(201).json({ status: 'success', message: 'Purchase Creditmemo created successfully', data: result1 });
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
      const document_type = 'Purchase Credit Memo';
      const data = req.body;
      let userId = req.user.id;
      data.created_by = userId;

      const pool = await getConnection(req);
      transaction = new sql.Transaction(pool);
      await transaction.begin();

      // ============ FOREIGN CURRENCY HANDLING ============
      const localCurrencyId = await getLocalCurrencyId(req);
      const documentCurrencyId = data.currency_id || localCurrencyId;
      const isForeignCurrency = documentCurrencyId !== localCurrencyId;

      let exchangeRate = 1;
      if (isForeignCurrency) {
        if (data.exchange_rate && parseFloat(data.exchange_rate) > 0) {
          exchangeRate = parseFloat(data.exchange_rate);
        } else {
          exchangeRate = await getExchangeRate(documentCurrencyId, req, transaction) || 1;
        }
      } else {
        exchangeRate = data.exchange_rate || 1;
      }

      console.log("Exchange Rate:", exchangeRate);

      // Get next credit memo number
      const nextItem = await DocumentNumbering.getByDocIdType(49, null, req);
      if (nextItem) {
        data.credit_no = nextItem;
      }

      // Create purchase credit memo header
      const id = await PurchaseCreditmemo.create(data, req, transaction);
      if (!id) {
        await transaction.rollback();
        return res.status(400).json({ status: 'error', message: 'Failed to create purchase credit memo' });
      }

      await PurchaseCreditmemoItems.insertMultiple(id, data.items, userId, req, transaction);

      if (data.freight_charges) {
        await FreightCharges.insertOrUpdateMultiple("purchase_creditmemo", id, data.freight_charges, userId, req, transaction);
      }

      if (id && data.attachments_list) {
        const attachments = data.attachments_list;
        const attachmentIds = attachments.map(attachment => attachment.id);
        await Files.updateParentId('purchase_creditmemo', id, attachmentIds, req, transaction);
      }

      // ============ GET VENDOR DETAILS ============
      const vendorBP = await BusinessPartner.getById(data.vendor_id, req);
      const accountsPayableId = vendorBP?.accounts_payable_id || vendorBP?.accounts_receivable_id || null;

      if (!accountsPayableId) {
        await transaction.rollback();
        return res.status(400).json({
          status: 'error',
          message: "Vendor does not have an Accounts Payable G/L Account configured."
        });
      }

      // ============ CALCULATE TOTALS ============
      const subTotal = parseFloat(data.sub_total) || 0;
      const discountAmount = parseFloat(data.discount) || 0;
      const taxAmount = parseFloat(data.tax) || 0;
      const freightAmount = parseFloat(data.freight) || 0;
      const roundOff = parseFloat(data.round_off) || 0;
      const totalAmount = subTotal - discountAmount + taxAmount + freightAmount + roundOff;

      // ============ CREATE JOURNAL ENTRY ============
      const next_journal = await JournalEntry.getLastItem(req);
      const next_journal_no = next_journal ? parseInt(next_journal.journal_no) + 1 : 1;

      const journalData = {
        journal_no: next_journal_no,
        posting_date: data.credit_date || data.posting_date,
        due_date: '',
        document_date: data.credit_date,
        remarks: `Purchase Credit Memo - ${data.name}`,
        origin: "PCM",
        origin_no: id,
        trans_no: '',
        trans_code: '',
        bp_project_id: data.bp_project_id || null,
        is_active: 1,
        ref1: `Journal-Purchase Credit Memo - ${data.credit_no}`,
        ref2: '',
        ref3: '',
        total_amount: totalAmount,
        created_by: userId,
        updated_by: userId,
        accounting: []
      };

      const aggregatedAccounts = new Map();

      // Convert amounts
      let amountLC, amountFC;
      if (isForeignCurrency) {
        amountFC = totalAmount;
        amountLC = totalAmount * exchangeRate;
      } else {
        amountLC = totalAmount;
        amountFC = null;
      }
      console.log("Total Amount LC:", amountLC, "Total Amount FC:", amountFC);

      // ============ 1. VENDOR DEBIT ENTRY (Accounts Payable) ============
      // In a credit memo, you DEBIT accounts payable (reduces what you owe)
      const vendorKey = `debit_${accountsPayableId}`;
      aggregatedAccounts.set(vendorKey, {
        gl_account_id: data.vendor_id,  // GL Account ID, not vendor ID
        debit: amountLC,
        credit: null,
        tax_amount: isForeignCurrency ? taxAmount * exchangeRate : taxAmount,
        gross_value: amountLC,
        bas_amount: isForeignCurrency ? subTotal * exchangeRate : subTotal,
        remarks: "vendor-payable - Credit Memo",
        created_by: userId,
        debit_sc: isForeignCurrency ? amountFC : amountLC,
        control_account_id: accountsPayableId,
        lc_currency_id: localCurrencyId,
        sc_currency_id: documentCurrencyId,
        ...(isForeignCurrency && { debit_fc: amountFC })
      });

      // ============ 2. FREIGHT CHARGES (if any) ============
      // Credit memo reverses the purchase: freight expense is CREDITED
      // (the vendor is debited for the full amount above).
      if (data.freight_charges && data.freight_charges.length > 0) {
        const freightgroupedAccounts = new Map();

        const updateAccount = (accountId, type, amount, element) => {
          if (!freightgroupedAccounts.has(accountId)) {
            freightgroupedAccounts.set(accountId, {
              gl_account_id: accountId,
              debit: null,
              credit: 0,
              credit_sc: 0,
              ...(isForeignCurrency && { credit_fc: 0 }),
              tax_amount: 0,
              gross_value: 0,
              bas_amount: 0,
              remarks: `freight-${type}`,
              created_by: userId,
              control_account_id: accountId,
              lc_currency_id: localCurrencyId,
              sc_currency_id: documentCurrencyId
            });
          }

          const account = freightgroupedAccounts.get(accountId);
          const netAmount = parseFloat(element.net_amount) || 0;
          const taxAmt = parseFloat(element.tax_amount) || 0;

          let amountToAdd, amountToAddFC;
          if (isForeignCurrency) {
            amountToAddFC = type === 'expense' ? netAmount : taxAmt;
            amountToAdd = amountToAddFC * exchangeRate;
          } else {
            amountToAdd = type === 'expense' ? netAmount : taxAmt;
            amountToAddFC = null;
          }

          if (isForeignCurrency) account.credit_fc += amountToAddFC;

          if (type === 'expense') {
            account.credit += amountToAdd;
            account.tax_amount += amountToAdd;
            account.gross_value += element.gross_amount || 0;
            account.bas_amount += amountToAdd;
            account.credit_sc += isForeignCurrency ? amountToAddFC : amountToAdd;
          } else if (type === 'tax') {
            account.credit += amountToAdd;
            account.tax_amount += amountToAdd;
            account.gross_value += amountToAdd;
            account.bas_amount += amountToAdd;
            account.credit_sc += isForeignCurrency ? amountToAddFC : amountToAdd;
          }
        };

        for (const element of data.freight_charges) {
          if (element.freight_id !== "" && element.freight_id != null && parseFloat(element.net_amount) !== 0) {
            const freightExpenseAcc = await getFreightExpenseAccountByCompany(data.branch_id, element.freight_id, req);
            if (!freightExpenseAcc) {
              await transaction.rollback();
              return res.status(201).json({
                status: 'error',
                message: `Expense account is not set for freight "${element.freight_name}" for the selected company. Please set it in Freight Setup.`
              });
            }

            const freightTaxAmt = parseFloat(element.tax_amount) || 0;
            if (freightTaxAmt > 0 && !element.input_gl_account_id) {
              await transaction.rollback();
              return res.status(201).json({
                status: 'error',
                message: `Please set Freight charges Tax Input G/L account.`
              });
            }

            updateAccount(freightExpenseAcc, 'expense', element.net_amount, element);
            if (freightTaxAmt > 0) {
              updateAccount(element.input_gl_account_id, 'tax', element.tax_amount, element);
            }
          }
        }

        // Add freight entries
        for (const [key, entry] of freightgroupedAccounts) {
          aggregatedAccounts.set(key, entry);
        }
      }

      // ============ 3. ITEM ENTRIES (CREDIT) ============
      for (const element of data.items) {
        if (!element.item_id || element.item_id === "") continue;

        element.created_by = userId;
        element.invoice_id = id;

        // ⬇️ ADD THIS BLOCK — only for lines copied from a source Invoice/Receipt.
        // Manually added lines (base_type === '') are left untouched.
        if (element.base_type && element.base_type !== "") {
          const qty = parseFloat(element.quantity) || 0;
          if (qty > 0) {
            await Stocks.insertMultiple([{
              bp_id: data.vendor_id,
              bp_name: data.name,
              item_id: element.item_id,
              warehouse_id: element.warehouse_id,
              bin_id: element.bin_id || null,
              document_date: data.credit_date,
              document_due_date: data.due_date || null,
              posting_date: data.posting_date,
              document_type: 'purchase_creditmemo',
              document_id: id,
              document_no: data.credit_no,
              in_qty: 0,
              out_qty: qty,                              // goods going back OUT
              stock_price: parseFloat(element.unit_price) || 0,
              inventory_account: element.inventory_account_id ? element.inventory_account_id.toString() : null,
              inventory_offset_account: null,
              created_by: userId
            }], userId, req, transaction);
          }
        }

        // Determine credit account
        let credit_accountId = null;
        const receiptItem = data.items.some(item => item.base_type === 'purchase_receipt');

        if (receiptItem) {
          // For receipt-based credit memo, credit the allocation account
          const allocationAccountId = await getAllocationAccountIdUsingSP(
            element.item_id,
            element.warehouse_id,
            req,
            transaction,
          );
          if (!allocationAccountId) {
            await transaction.rollback();
            return res.status(400).json({
              status: "error",
              message: `No allocation account is set for item ${element.item_no}.`
            });
          }
          credit_accountId = allocationAccountId;
        } else {
          // For direct credit memo, credit the inventory/expense account
          credit_accountId = element.inventory_account_id || element.expense_account_id;
        }

        if (!credit_accountId) {
          console.warn(`No credit account for item ${element.item_no}, skipping...`);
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

        // Get cost/profit center details
        const [cost_head_type_1, cost_head_type_2, cost_head_type_3, cost_head_type_4, cost_head_type_5] = await Promise.all([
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

        const ledgerAccount = await ChartAccount.getLedgerById(credit_accountId, req);
        const ledgerAccountName = ledgerAccount?.account_name || '';
        const requiredType = (ledgerAccountName !== "Assets" && ledgerAccountName !== "Liabilities" && ledgerAccountName !== "Capital and Reserves")
          ? "Cost Center" : "Profit Center";

        const creditHeads = heads.map(([type, head, obj]) => {
          return (obj?.cost_type === requiredType || obj?.cost_type === "Both")
            ? { type, head }
            : { type: null, head: null };
        });

        // ============ INVENTORY/EXPENSE CREDIT ============
        const creditKey = `credit_${credit_accountId}`;
        const existingCredit = aggregatedAccounts.get(creditKey);

        if (existingCredit) {
          existingCredit.credit += itemLC;
          existingCredit.credit_sc += isForeignCurrency ? itemFC : itemLC;
          existingCredit.tax_amount += taxLC;
          existingCredit.gross_value += itemLC;
          existingCredit.bas_amount += subTotalLC;
          if (isForeignCurrency) {
            existingCredit.credit_fc = (existingCredit.credit_fc || 0) + itemFC;
          }
        } else {
          const creditEntry = {
            gl_account_id: credit_accountId,
            debit: null,
            credit: itemLC,
            tax_amount: taxLC,
            gross_value: itemLC,
            bas_amount: subTotalLC,
            remarks: `item-${element.item_no}`,
            created_by: userId,
            credit_sc: isForeignCurrency ? itemFC : itemLC,
            control_account_id: credit_accountId,
            lc_currency_id: localCurrencyId,
            sc_currency_id: documentCurrencyId,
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
          };
          if (isForeignCurrency) {
            creditEntry.credit_fc = itemFC;
          }
          aggregatedAccounts.set(creditKey, creditEntry);
        }

        // ============ ITEM TAX (CREDIT) ============
        if (element.tax_code && itemTaxAmount > 0) {
          let taxGroupInfo = await TaxGroups.getByIds([element.tax_code], req);
          if (taxGroupInfo && taxGroupInfo.length > 0) {
            const splitTaxAmount = itemTaxAmount / taxGroupInfo.length;
            const splitTaxLC = isForeignCurrency ? splitTaxAmount * exchangeRate : splitTaxAmount;
            const splitTaxFC = isForeignCurrency ? splitTaxAmount : null;

            for (const taxGroup of taxGroupInfo) {
              const taxAccountId = taxGroup.purchase_tax_account_id || taxGroup.input_gl_account_id;
              if (taxAccountId) {
                const taxKey = `credit_${taxAccountId}`;
                const existingTax = aggregatedAccounts.get(taxKey);

                if (existingTax) {
                  existingTax.credit += splitTaxLC;
                  existingTax.credit_sc += isForeignCurrency ? splitTaxFC : splitTaxLC;
                  existingTax.tax_amount += splitTaxLC;
                  if (isForeignCurrency) {
                    existingTax.credit_fc = (existingTax.credit_fc || 0) + splitTaxFC;
                  }
                } else {
                  const taxEntry = {
                    gl_account_id: taxAccountId,
                    debit: null,
                    credit: splitTaxLC,
                    tax_amount: splitTaxLC,
                    gross_value: splitTaxLC,
                    bas_amount: splitTaxLC,
                    remarks: `tax-credit-${element.item_no}`,
                    created_by: userId,
                    credit_sc: isForeignCurrency ? splitTaxFC : splitTaxLC,
                    control_account_id: taxAccountId,
                    lc_currency_id: localCurrencyId,
                    sc_currency_id: documentCurrencyId,
                  };
                  if (isForeignCurrency) {
                    taxEntry.credit_fc = splitTaxFC;
                  }
                  aggregatedAccounts.set(taxKey, taxEntry);
                }
              }
            }
          }
        }
      }

      // ============ 4. FOOTER TAX (CREDIT) ============
      // Item-level tax is already credited in section 3 (per line tax_code),
      // so the footer tax is posted only when no line carries tax.
      const itemsHaveTax = data.items.some(it => it.item_id && it.tax_code && (parseFloat(it.tax_amount) || 0) > 0);
      if (taxAmount > 0 && !itemsHaveTax) {
        // Get vendor billing address for tax determination
        const vendorBillingAddresses = await BusinesspartnerAddress.getByBpId(
          data.vendor_id,
          'billing_address',
          req
        );

        const billingAddress = vendorBillingAddresses && vendorBillingAddresses.length > 0
          ? vendorBillingAddresses.find(addr => addr.is_default === 1) || vendorBillingAddresses[0]
          : null;

        let stateId = billingAddress?.state_id;
        let stateName = billingAddress?.state_name;

        const isTamilNadu = stateId === 33 ||
          stateName?.toLowerCase() === 'tamilnadu' ||
          stateName?.toLowerCase() === 'tamil nadu';

        let taxCodeId = isTamilNadu ? 3 : 7; // SGST+CGST for TN, IGST for others

        let taxGroupInfo = await TaxGroups.getByIds([taxCodeId], req);

        if (!taxGroupInfo || taxGroupInfo.length === 0) {
          // Fallback: try to get from items
          const distinctTaxCodes = [...new Set(data.items.map(item => item.tax_code).filter(Boolean))];
          if (distinctTaxCodes.length > 0) {
            taxGroupInfo = await TaxGroups.getByIds(distinctTaxCodes, req);
          }
        }

        if (taxGroupInfo && taxGroupInfo.length > 0) {
          const splitTaxAmount = taxAmount / taxGroupInfo.length;
          const splitTaxLC = isForeignCurrency ? splitTaxAmount * exchangeRate : splitTaxAmount;
          const splitTaxFC = isForeignCurrency ? splitTaxAmount : null;

          for (const taxGroup of taxGroupInfo) {
            const taxAccountId = taxGroup.purchase_tax_account_id || taxGroup.input_gl_account_id;
            if (taxAccountId) {
              const taxKey = `credit_${taxAccountId}`;
              const existingTax = aggregatedAccounts.get(taxKey);

              if (existingTax) {
                existingTax.credit += splitTaxLC;
                existingTax.credit_sc += isForeignCurrency ? splitTaxFC : splitTaxLC;
                existingTax.tax_amount += splitTaxLC;
                if (isForeignCurrency) {
                  existingTax.credit_fc = (existingTax.credit_fc || 0) + splitTaxFC;
                }
              } else {
                const taxEntry = {
                  gl_account_id: taxAccountId,
                  debit: null,
                  credit: splitTaxLC,
                  tax_amount: splitTaxLC,
                  gross_value: splitTaxLC,
                  bas_amount: splitTaxLC,
                  remarks: `footer-tax-credit`,
                  created_by: userId,
                  credit_sc: isForeignCurrency ? splitTaxFC : splitTaxLC,
                  control_account_id: taxAccountId,
                  lc_currency_id: localCurrencyId,
                  sc_currency_id: documentCurrencyId,
                };
                if (isForeignCurrency) {
                  taxEntry.credit_fc = splitTaxFC;
                }
                aggregatedAccounts.set(taxKey, taxEntry);
              }
            }
          }
        }
      }

      // ============ 5. ROUND OFF ============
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

        const isDebit = roundOff < 0; // vendor debit already includes +roundOff
        const roundOffKey = `${isDebit ? 'debit' : 'credit'}_${roundOffAccountId}`;

        aggregatedAccounts.set(roundOffKey, {
          gl_account_id: roundOffAccountId,
          debit: isDebit ? Math.abs(roundOffLC) : null,
          credit: isDebit ? null : Math.abs(roundOffLC),
          tax_amount: 0,
          gross_value: Math.abs(roundOffLC),
          bas_amount: Math.abs(roundOffLC),
          remarks: "round-off",
          created_by: userId,
          debit_sc: isDebit ? (isForeignCurrency ? Math.abs(roundOffFC) : Math.abs(roundOffLC)) : null,
          credit_sc: isDebit ? null : (isForeignCurrency ? Math.abs(roundOffFC) : Math.abs(roundOffLC)),
          control_account_id: roundOffAccountId,
          lc_currency_id: localCurrencyId,
          sc_currency_id: documentCurrencyId,
          ...(isForeignCurrency && {
            [isDebit ? 'debit_fc' : 'credit_fc']: Math.abs(roundOffFC)
          })
        });
      }

      // Add all entries to journal
      journalData.accounting.push(...Array.from(aggregatedAccounts.values()));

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
        return res.status(400).json({
          status: 'error',
          message: `Journal entry unbalanced. Credits (${sum_of_credit.toFixed(2)}) ≠ Debits (${sum_of_debit.toFixed(2)}).`
        });
      }

      // ============ CREATE JOURNAL ENTRY ============
      const journalId = await JournalEntry.create(journalData, req, transaction);
      if (journalId) {
        await JournalEntryAccounting.insertMultiple(journalId, journalData.accounting, userId, req, transaction);
        await PurchaseCreditmemo.updateJournalId(id, journalId, userId, req, transaction);
      }

      // ============ APPROVAL WORKFLOW ============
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

        const stage_data = await ApprovalTemplateStage.getByTemplateId(approvalDetails.template_id, req);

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
        await PurchaseCreditmemo.updateParentStatus(id, 'Pending', userId, req, transaction);
      }

      // ============ UPDATE DOCUMENT NUMBERING ============
      if (id) {
        await DocumentNumbering.updateNextNo(49, null, req, transaction);
      }

      await transaction.commit();
      console.log('Transaction committed successfully.');
      const result1 = await getAllSearchDetails(req);

      res.status(201).json({
        status: 'success',
        message: 'Purchase Credit Memo created successfully',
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
const getAll = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const purchaseCredit = await PurchaseCreditmemo.getAll(req);
      res.status(200).json({ status: 'success', data: purchaseCredit });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getById = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const purchaseCredit = await PurchaseCreditmemo.getById(id, req);
      if (purchaseCredit) {
        const buyer = await Employee.getById(purchaseCredit.sales_emp_id, req);
        purchaseCredit.buyer = buyer;
        const owner = await Employee.getById(purchaseCredit.owner_id, req);
        const vendor = await BusinessPartner.getById(purchaseCredit.vendor_id, req);
        const contactPersons = await BPContactPerson.getByBpId(purchaseCredit.vendor_id, req);
        vendor.contactPersons = contactPersons;
        const bp_project = await BpProject.getById(purchaseCredit.bp_project_id, req);
        purchaseCredit.owner = owner || { last_name: '', first_name: '' };
        purchaseCredit.vendor = vendor;
        purchaseCredit.bp_project = bp_project;
        const items = await PurchaseCreditmemoItems.getByParentId(id, req);
        for (let index = 0; index < items.length; index++) {
          const element = items[index];
          const uom = await UomGroup.getById(element.uom_code, req);
          element.uom_name = uom?.name;
          const tax = await TaxGroups.getById(element.tax_code, req);
          element.tax_name = tax?.name;
          const cost_center = await CostCenter.getById(element.cost_center_id, req);
          element.cost_center_code = cost_center?.cost_center || '';
          element.cost_center_name = cost_center?.name;
          const warehouse = await WareHouse.getById(element.warehouse_id, req);
          element.warehouse_name = warehouse?.name;
          const accounts = await ChartAccount.getById(element.inventory_account_id, req);
          element.accounts = accounts || [];

        }
        purchaseCredit.items = items;
        const attachments_list = await Files.getByParentId('purchase_creditmemo', id, req);
        purchaseCredit.attachments_list = attachments_list;
        const freight_charges = await FreightCharges.getFreightCharges("purchase_creditmemo", id, req);
        purchaseCredit.freight_charges = freight_charges;

        const journal_entry = await JournalEntry.getById(purchaseCredit.journal_id, req);
        purchaseCredit.journal_entry_no = journal_entry?.ref1 || '';

        res.status(200).json({ status: 'success', data: purchaseCredit });
      } else {
        res.status(404).json({ status: 'error', message: 'Purchase Creditmemo not found' });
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
      const purchaseCredit = await PurchaseCreditmemo.getLastItem(req);
      let nextItem = 1;
      if (purchaseCredit) {
        nextItem = purchaseCredit.credit_no + 1;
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
//       const result = await PurchaseCreditmemo.update(id, data, req);
//       const result2 = await PurchaseCreditmemoItems.insertMultiple(id, data.items, userId, req);
//       //  const result3 = await PurchaseOrderItems.updateStatus(data.items, userId);
//       await FreightCharges.insertOrUpdateMultiple("purchase_creditmemo", id, data.freight_charges, userId, req);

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
//         // await PurchaseCreditmemo.updateParentStatus(id, 'Pending', userId);
//       }

//       const result1 = await getAllSearchDetails(req);
//       res.status(201).json({ status: 'success', message: 'Purchase Creditmemo updated successfully', data: result1 });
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
      const oldParent = await PurchaseCreditmemo.getById(id, req);
      const oldItems = await PurchaseCreditmemoItems.getByParentId(id, req);
      oldParent.items = oldItems;

      // Handle item soft deletions
      if (data.items_to_delete && data.items_to_delete.length > 0) {
        console.log('Soft deleting purchase credit memo items:', data.items_to_delete);
        for (const itemId of data.items_to_delete) {
          await PurchaseCreditmemoItems.delete(itemId, req, transaction);

          // ⬇️ ADD THIS — give the stock back since this CM line no longer applies
          const deletedLine = oldItems.find(i => i.id == itemId);
          if (deletedLine && deletedLine.base_type && deletedLine.item_id) {
            const qty = parseFloat(deletedLine.quantity) || 0;
            if (qty > 0) {
              await Stocks.insertMultiple([{
                bp_id: data.vendor_id,
                bp_name: data.name,
                item_id: deletedLine.item_id,
                warehouse_id: deletedLine.warehouse_id,
                bin_id: deletedLine.bin_id || null,
                document_date: data.credit_date,
                document_due_date: data.due_date || null,
                posting_date: data.posting_date,
                document_type: 'purchase_creditmemo',
                document_id: id,
                document_no: data.credit_no,
                in_qty: qty,                             // stock coming back IN
                out_qty: 0,
                stock_price: parseFloat(deletedLine.unit_price) || 0,
                inventory_account: deletedLine.inventory_account_id ? deletedLine.inventory_account_id.toString() : null,
                inventory_offset_account: null,
                created_by: userId
              }], userId, req, transaction);
            }
          }
        }
      }

      // Update parent record
      const result = await PurchaseCreditmemo.update(id, data, req, transaction);

      // Insert/update items (filter out deleted items)
      const activeItems = data.items.filter(item =>
        !item.is_deleted || item.id === "" || item.id === null || item.id === undefined
      );
      const result2 = await PurchaseCreditmemoItems.insertMultiple(id, activeItems, userId, req, transaction);

      // ⬇️ ADD THIS — reverse stock only for brand-new lines added during this edit,
      // and only when copied from a source Invoice/Receipt (base_type present).
      for (const element of activeItems) {
        const isNewLine = !element.id || element.id === "";
        if (isNewLine && element.item_id && element.base_type && element.base_type !== "") {
          const qty = parseFloat(element.quantity) || 0;
          if (qty > 0) {
            await Stocks.insertMultiple([{
              bp_id: data.vendor_id,
              bp_name: data.name,
              item_id: element.item_id,
              warehouse_id: element.warehouse_id,
              bin_id: element.bin_id || null,
              document_date: data.credit_date,
              document_due_date: data.due_date || null,
              posting_date: data.posting_date,
              document_type: 'purchase_creditmemo',
              document_id: id,
              document_no: data.credit_no,
              in_qty: 0,
              out_qty: qty,
              stock_price: parseFloat(element.unit_price) || 0,
              inventory_account: element.inventory_account_id ? element.inventory_account_id.toString() : null,
              inventory_offset_account: null,
              created_by: userId
            }], userId, req, transaction);
          }
        }
      }

      // Handle freight charges
      await FreightCharges.insertOrUpdateMultiple("purchase_creditmemo", id, data.freight_charges, userId, req, transaction);

      // Handle approval workflow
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
        // await PurchaseCreditmemo.updateParentStatus(id, 'Pending', userId, transaction);
      }

      // Create log entry
      const logData = {
        parent_id: id,
        action: "Update",
        description: `Purchase Credit Memo updated with ${activeItems.length} item(s) previously ${oldItems?.length}. ${data.items_to_delete?.length ? `Soft deleted ${data.items_to_delete.length} item(s).` : ''}`,
        created_by: userId
      };
      // await PurchaseCreditmemoLog.create(logData, req); // Uncomment if you have logging

      await transaction.commit();
      console.log('Purchase Credit Memo transaction committed successfully.');

      const result1 = await getAllSearchDetails(req);
      res.status(201).json({ status: 'success', message: 'Purchase Credit Memo updated successfully', data: result1 });
    });
  } catch (error) {
    if (transaction) {
      await transaction.rollback();
      console.log('Purchase Credit Memo transaction rolled back due to error.');
    }
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const deleteP = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      await PurchaseCreditmemo.delete(id, req);
      await PurchaseCreditmemoItems.delete(id, req);
      const result = await PurchaseCreditmemo.getAll(req);
      res.status(200).json({ status: 'success', message: 'Purchase Creditmemo deleted successfully', data: result });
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
      await PurchaseCreditmemoItems.delete(id, req);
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
      const data = await PurchaseCreditmemo.getAllSearch(dataFilter, req);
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
      const purchaseCreditmemo = await PurchaseCreditmemo.getSearchDocumentNo(document_no, req);
      if (purchaseCreditmemo) {
        const owner = await Employee.getById(purchaseCreditmemo.owner_id, req);
        const vendor = await BusinessPartner.getById(purchaseCreditmemo.vendor_id, req);
        const contactPersons = await BPContactPerson.getByBpId(purchaseCreditmemo.vendor_id, req);
        vendor.contactPersons = contactPersons;
        const bp_project = await BpProject.getById(purchaseCreditmemo.bp_project_id, req);
        purchaseCreditmemo.owner = owner;
        purchaseCreditmemo.vendor = vendor;
        purchaseCreditmemo.bp_project = bp_project;
        const items = await PurchaseCreditmemoItems.getByParentId(purchaseCreditmemo.id, req);
        purchaseCreditmemo.items = items;
        const attachments_list = await Files.getByParentId('purchase_creditmemo', purchaseCreditmemo.id, req);
        purchaseCreditmemo.attachments_list = attachments_list;
        const freight_charges = await FreightCharges.getFreightCharges("purchase_creditmemo", purchaseCreditmemo.id, req);
        purchaseCreditmemo.freight_charges = freight_charges;
      }

      res.status(200).json({ status: 'success', data: purchaseCreditmemo });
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
//       await PurchaseCreditmemo.cancelEntry(id, userId, req);

//       const result = await PurchaseCreditmemo.getAll(req);
//       res.status(200).json({ status: 'success', message: 'Purchase Credit cancelled successfully', data: result });
//     });
//   } catch (error) {
//     res.status(500).json({ status: 'error', message: error.message });
//   }
// };

const getFirstLastNextPrevDocumentNo = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { document_id } = req.body;
      const salesOrder = await PurchaseCreditmemo.getFirstLastNextPrevDocumentNo(document_id, req);
      res.status(200).json({ status: 'success', data: salesOrder });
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
      await PurchaseCreditmemo.cancelEntry(id, userId, req);

      const result = await getAllSearchDetails(req);
      res.status(200).json({ status: 'success', message: 'Purchase Credit cancelled successfully', data: result });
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
      await PurchaseCreditmemo.closeEntry(id, userId, req);
      const result = await getAllSearchDetails(req);
      res.status(200).json({ status: 'success', message: 'Purchase Credit closed successfully', data: result });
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

  const data = await PurchaseCreditmemo.getAllSearch(dataFilter, req);
  for (let index = 0; index < data.records.length; index++) {
    const element = data.records[index];
    element.locations = await Location.getById(element.location_id, req);
    const company = await UsersBranch.getByBranchId(element.branch_id, req);
    element.company_name = company?.company_name || ''
  }
  console.log("data:", data);
  return data;
}

// Freight expense account from the Freight Setup master, per company
async function getFreightExpenseAccountByCompany(companyBranchId, freightId, req) {
  try {
    if (!companyBranchId || !freightId) return null;
    const pool = await getConnection(req);
    const result = await pool.request()
      .input('branch_id', sql.Int, companyBranchId)
      .input('freight_id', sql.Int, freightId)
      .query(`
        SELECT TOP 1 expense_account_id
        FROM freight_setup_company_account
        WHERE branch_id = @branch_id AND freight_id = @freight_id AND is_active = 1
      `);
    return result.recordset[0]?.expense_account_id || null;
  } catch (err) {
    console.error('Error in getFreightExpenseAccountByCompany:', err);
    return null;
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
  searchDocumentNo,
  cancelEntry,
  closeEntry,
  getFirstLastNextPrevDocumentNo
};