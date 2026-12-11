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

const SalesOrderItems = require('../models/SalesOrderItems');
const SalesReturnRequestItems = require('../models/SalesReturnRequestItems');
const SalesReturnRequest = require('../models/SalesReturnRequest');
const CostCenter = require('../models/CostCenter');
const UomGroup = require('../models/UomGroup');
const Items = require('../models/Items');
const TaxGroups = require('../models/TaxGroups');
const Files = require('../models/Files');
const FreightCharges = require('../models/FreightCharges');
const MenuSettings = require('../models/MenuSettings');
const ApprovalInbox = require('../models/ApprovalInbox');
const ApprovalTemplate = require('../models/ApprovalTemplate');
const Message = require('../models/Message');
const DocumentNumbering = require('../models/DocumentNumbering');
const ApprovalInboxAuthorizer = require('../models/ApprovalInboxAuthorizer');
const ApprovalStageAuthorizer = require('../models/ApprovalStageAuthorizer');
const ApprovalInboxStage = require('../models/ApprovalInboxStage');
const ApprovalTemplateStage = require('../models/ApprovalTemplateStage');
const JournalEntry = require('../models/JournalEntry');
const JournalEntryAccounting = require('../models/JournalEntryAccounting');
const Stocks = require('../models/Stocks');
const CostProfitCenter = require('../models/CostProfitCenter');
const ChartAccount = require('../models/ChartAccount');
const { compareDocumentChanges } = require('../utils/documentAudit');


const document_type = "Sales Return";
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
      const nextItem = await DocumentNumbering.getByDocIdType(39, null, req);
      if (nextItem) {
        data.return_no = nextItem;
      }
      let exchangeRate = data.exchange_rate;
      const id = await SalesReturnRequest.create(data, req, transaction);
      const result2 = await SalesReturnRequestItems.insertMultiple(id, data.items, userId, req, transaction);
      // const result3 = await SalesOrderItems.updateStatus(data.items, userId);
      if (data.freight_charges) {
        await FreightCharges.insertOrUpdateMultiple("sales_returnrequest", id, data.freight_charges, userId, req, transaction);
      }
      if (id && data.attachments_list) {
        const attachments = data.attachments_list;
        const attachmentIds = attachments.map(attachment => attachment.id);
        const result4 = await Files.updateParentId('sales_returnrequest', id, attachmentIds, req, transaction);
      }
      let stockItemArr = data.items
        .filter(item => item.item_id && item.item_id !== '')
        .map(item => ({
          bp_id: data.customer_id,
          bp_name: data.name,
          item_id: item.item_id,
          warehouse_id: item.warehouse_id,
          bin_id: item.bin_id,
          document_date: data.delivery_date,
          document_due_date: data.delivery_date,
          posting_date: data.posting_date,
          document_type: 'sales_return',
          document_id: id,
          document_no: data.return_no,
          in_qty: item.quantity,
          stock_price: item.unit_price,
          created_by: userId
        }));

      console.log("stockItemArr:", stockItemArr);
      await Stocks.insertMultiple(stockItemArr, userId, req, transaction);

      // Get next journal number
      const next_journal = await JournalEntry.getLastItem(req);
      const next_journal_no = next_journal ? parseInt(next_journal.journal_no) + 1 : 1;

      // Prepare base journal data
      const journalData = {
        journal_no: next_journal_no,
        posting_date: data.posting_date,
        due_date: data.delivery_date,
        document_date: data.posting_date,
        remarks: `Sales Return - ${data.name}`,
        origin: "SR",
        origin_no: id,
        trans_no: '',
        trans_code: '',
        bp_project_id: data.bp_project_id,
        is_active: 1,
        ref1: `Journal-Sales Return - ${data.return_no}`,
        ref2: '',
        ref3: '',
        total_amount: (data.total - data.round_off),
        created_by: userId,
        updated_by: userId,
        accounting: []
      };

      // // Credit account entry
      // const creditAccount = {
      //   gl_account_id: 1112,
      //   debit: null,
      //   credit: data.sub_total,
      //   tax_amount: data.tax,
      //   gross_value: data.total,
      //   bas_amount: data.sub_total,
      //   remarks: null,
      //   created_by: userId
      // };
      // journalData.accounting.push(creditAccount);

      // // Debit account entry
      // const debitAccount = {
      //   gl_account_id: 1077,
      //   debit: data.sub_total,
      //   credit: null,
      //   tax_amount: data.tax,
      //   gross_value: data.total,
      //   bas_amount: data.sub_total,
      //   remarks: null,
      //   created_by: userId
      // };
      // journalData.accounting.push(debitAccount);

      // Group item accounts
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
            tax_amount: element.tax_amount || 0,
            gross_value: element.total || 0,
            bas_amount: element.sub_total || 0,
            remarks: null,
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
          //     created_by: userId
          //   });
          // }

          // const credit_account = groupedAccounts.get(credit_accountId);
          // credit_account.credit += element.total || 0;
          // credit_account.tax_amount += element.tax_amount || 0;
          // credit_account.gross_value += element.total || 0;
          // credit_account.bas_amount += element.sub_total || 0;



          const debit_accountId = element.inventory_account_id;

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
            tax_amount: element.tax_amount || 0,
            gross_value: element.total || 0,
            bas_amount: element.sub_total || 0,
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
          //     created_by: userId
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


      // let taxGroupsValue = [];
      // taxGroupsValue.push(...Array.from(taxGroups.values()));
      // console.log("tax_groups:", tax_groups);
      // const taxGroupsMap = new Map(
      //   tax_groups.map(group => [group.id, group.input_gl_account_id])
      // );
      // console.log("taxGroupsMap", taxGroupsMap);
      // const tax_debit_account1 = taxGroupsMap.get(3);
      // console.log("tax_debit_account1", tax_debit_account1);
      // console.log("taxGroupsValue-------:", taxGroupsValue);
      // if (taxGroupsValue && taxGroupsValue.length) {
      //   // First get all tax groups in a map for efficient lookup

      //   for (const ele of taxGroupsValue) {
      //     console.log("taxGroup-------:", ele.tax_code);

      //     // Get the debit account for this tax code
      //     const tax_debit_account = taxGroupsMap.get(parseInt(ele.tax_code));
      //     console.log("tax_debit_account2", tax_debit_account);

      //     journalData.accounting.push({
      //       gl_account_id: tax_debit_account, // Single value, not array
      //       debit: ele.tax_amount || 0,  // Ensure number
      //       credit: null,
      //       tax_amount: null,
      //       gross_value: null,
      //       bas_amount: null,
      //       created_by: userId,
      //       remarks: `` // Added for traceability
      //     });
      //   }
      // }

      const sum_of_credit = journalData.accounting.reduce((sum, item) => {
        return sum + (Number(item.credit) || 0);
      }, 0);

      const sum_of_debit = journalData.accounting.reduce((sum, item) => {
        return sum + (Number(item.debit) || 0);
      }, 0);

      // Compare with tolerance for floating-point errors
      const isBalanced = Math.abs(sum_of_credit - sum_of_debit) < 0.01; // Adjust tolerance as needed
      if (!isBalanced) {
        return res.status(201).json({ // 400 = Bad Request (more appropriate than 201)
          status: 'error',
          message: `Journal entry unbalanced. Credits (${sum_of_credit.toFixed(2)}) ≠ Debits (${sum_of_debit.toFixed(2)}).`
        });
      }

      const journalId = await JournalEntry.create(journalData, req, transaction);
      if (journalId) {
        await JournalEntryAccounting.insertMultiple(journalId, journalData.accounting, userId, req, transaction);
        await SalesReturnRequest.updateJournalId(id, journalId, userId, req, transaction);
      }
      if (data.freight_charges) {
        await FreightCharges.insertOrUpdateMultiple("sales_returnrequest", id, data.freight_charges, userId, req, transaction);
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

        await SalesReturnRequest.updateParentStatus(id, 'Pending', userId, req, transaction);

      }
      if (id) {
        //await DocumentNumbering.updateNextNo(39, data.branch_id, req, transaction);
        await DocumentNumbering.updateNextNo(39, null, req, transaction);
      }
      // await transaction.rollback();
      await transaction.commit();
      console.log('Transaction committed successfully.');
      const result1 = await getAllSearchDetails(req);
      res.status(201).json({ status: 'success', message: 'Sales Return Request created successfully', data: result1 });
    });
  } catch (error) {
    if (transaction) {
      await transaction.rollback(); // Rollback on error
      console.log('Transaction rolled back due to error.');
    }
    return res.status(401).json({ status: 'error', message: "Unauthorized" });
  }
};

const getAll = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const salesReturnRequest = await SalesReturnRequest.getAll(req);
      res.status(200).json({ status: 'success', data: salesReturnRequest });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getById = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const salesReturnRequest = await SalesReturnRequest.getById(id, req);
      if (salesReturnRequest) {
        const buyer = await Employee.getById(salesReturnRequest.sales_emp_id, req);
        salesReturnRequest.buyer = buyer || { last_name: '', first_name: '' };
        const owner = await Employee.getById(salesReturnRequest.owner_id, req);
        salesReturnRequest.owner = owner || { last_name: '', first_name: '' };
        const customer = await BusinessPartner.getById(salesReturnRequest.customer_id, req);
        const contactPersons = await BPContactPerson.getByBpId(salesReturnRequest.customer_id, req);
        customer.contactPersons = contactPersons;
        const bp_project = await BpProject.getById(salesReturnRequest.bp_project_id, req);


        salesReturnRequest.customer = customer;
        salesReturnRequest.bp_project = bp_project;
        const items = await SalesReturnRequestItems.getByReturnRequestId(id, req);
        salesReturnRequest.items = items;
        const attachments_list = await Files.getByParentId('sales_returnrequest', id, req);
        salesReturnRequest.attachments_list = attachments_list;
        const freight_charges = await FreightCharges.getFreightCharges("sales_returnrequest", id, req);
        salesReturnRequest.freight_charges = freight_charges;
        const journal_entry = await JournalEntry.getById(salesReturnRequest.journal_id, req);
        salesReturnRequest.journal_no = journal_entry?.ref1 || '';


        res.status(200).json({ status: 'success', data: salesReturnRequest });
      } else {
        res.status(404).json({ status: 'error', message: 'Sales ReturnRequest not found' });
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
      const salesReturnRequest = await SalesReturnRequest.getLastItem(req);
      let nextItem = 1;
      if (salesReturnRequest) {
        nextItem = salesReturnRequest.return_no + 1;
      }


      res.status(200).json({ status: 'success', data: nextItem });

    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// const update = async (req, res) => {
//   let transaction;
//   try {
//     await verifyToken(req, res, async () => {
//       const { id } = req.params;
//       const data = req.body;
//       let userId = req.user.id;
//       data.updated_by = userId // Assuming you have user authentication middleware

//       const pool = await getConnection(req);
//       transaction = new sql.Transaction(pool); // Create a transaction
//       await transaction.begin(); // Start the transaction

//       const result = await SalesReturnRequest.update(id, data, req, transaction);
//       const result2 = await SalesReturnRequestItems.insertMultiple(id, data.items, userId, req, transaction);
//       //  const result3 = await SalesOrderItems.updateStatus(data.items, userId);
//       if (data.freight_charges) {
//         await FreightCharges.insertOrUpdateMultiple("sales_returnrequest", id, data.freight_charges, userId, req, transaction);
//       }
//       //await transaction.rollback();
//       await transaction.commit();
//       console.log('Transaction committed successfully.');
//       const result1 = await getAllSearchDetails(req);
//       res.status(201).json({ status: 'success', message: 'Sales Return Request updated successfully', data: result1 });
//     });
//   } catch (error) {
//     if (transaction) {
//       await transaction.rollback(); // Rollback on error
//       console.log('Transaction rolled back due to error.');
//     }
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
      const oldParent = await SalesReturnRequest.getById(id, req);
      const oldItems = await SalesReturnRequestItems.getByReturnRequestId(id, req);
      oldParent.items = oldItems;

      // Handle item soft deletions
      if (data.items_to_delete && data.items_to_delete.length > 0) {
        console.log('Soft deleting sales return request items:', data.items_to_delete);
        for (const itemId of data.items_to_delete) {
          await SalesReturnRequestItems.delete(itemId, req, transaction);
        }
      }

      // Update parent record
      const result = await SalesReturnRequest.update(id, data, req, transaction);

      // Insert/update items (filter out deleted items)
      const activeItems = data.items.filter(item =>
        !item.is_deleted || item.id === "" || item.id === null || item.id === undefined
      );
      const result2 = await SalesReturnRequestItems.insertMultiple(id, activeItems, userId, req, transaction);

      // Handle freight charges
      if (data.freight_charges) {
        await FreightCharges.insertOrUpdateMultiple("sales_returnrequest", id, data.freight_charges, userId, req, transaction);
      }

      // Create log entry
      const logData = {
        parent_id: id,
        action: "Update",
        description: `Sales Return Request updated with ${activeItems.length} item(s) previously ${oldItems?.length}. ${data.items_to_delete?.length ? `Soft deleted ${data.items_to_delete.length} item(s).` : ''}`,
        created_by: userId
      };

      const changes = await compareDocumentChanges(oldParent, oldItems, data, activeItems, {
        parentFields: [
          { field: 'return_date', label: 'Return Date' },
          { field: 'due_date', label: 'Due Date' },
          { field: 'customer_ref_no', label: 'Customer Ref No.' },
          { field: 'payment_term_id', label: 'Payment Terms' },
          { field: 'reason_id', label: 'Reason' },
          { field: 'narration', label: 'Narration' },
          { field: 'sub_total', label: 'Subtotal', numeric: true },
          { field: 'discount_percent', label: 'Discount %', numeric: true },
          { field: 'discount', label: 'Discount', numeric: true },
          { field: 'tax', label: 'Tax', numeric: true },
          { field: 'total', label: 'Total', numeric: true }
        ],
        itemFields: [
          { field: 'quantity', label: 'Quantity', numeric: true },
          { field: 'unit_price', label: 'Unit Price', numeric: true },
          { field: 'discount_percent', label: 'Discount %', numeric: true },
          { field: 'discount', label: 'Discount', numeric: true },
          { field: 'total', label: 'Total', numeric: true },
          { field: 'tax_amount', label: 'Tax', numeric: true },
          { field: 'remarks', label: 'Remarks' }
        ],
        deletedItemIds: data.items_to_delete || []
      });
      // await SalesReturnRequestLog.create(logData, req); 
      if (changes.length > 0) {
         const { getISTDate } = require('../utils/documentAudit');

const updatedAt = getISTDate();

        const request = transaction.request();
        request.input('document_type', sql.NVarChar(100), document_type);
        request.input('document_no', sql.NVarChar(100), oldParent.return_no);
        request.input('updated_date', sql.Date, updatedAt);
        request.input('updated_time', sql.Time, updatedAt);
        request.input('updated_by', sql.NVarChar(150), userId);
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
      console.log('Sales Return Request transaction committed successfully.');

      const result1 = await getAllSearchDetails(req);
      res.status(201).json({ status: 'success', message: 'Sales Return Request updated successfully', data: result1 });
    });
  } catch (error) {
    if (transaction) {
      await transaction.rollback();
      console.log('Sales Return Request transaction rolled back due to error.');
    }
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const deleteSE = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      await SalesReturnRequest.delete(id, req);
      res.status(200).json({ status: 'success', message: 'Sales Return Request deleted successfully' });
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
      var data = {

        sales_emp_list: sales_emp_list,
        payment_terms_list: payment_terms_list,
        cost_center_list: cost_center_list,
        uom_group_list: uom_group_list,
        item_list: item_list,
        tax_group_list: tax_group_list,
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
      const data = await SalesReturnRequest.getAllSearch(dataFilter, req);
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
      const salesReturnRequest = await SalesReturnRequest.getSearchDocumentNo(document_no, req);
      if (salesReturnRequest) {
        const owner = await Employee.getById(salesReturnRequest.owner_id, req);
        const customer = await BusinessPartner.getById(salesReturnRequest.customer_id, req);
        const contactPersons = await BPContactPerson.getByBpId(salesReturnRequest.customer_id, req);
        customer.contactPersons = contactPersons;
        const bp_project = await BpProject.getById(salesReturnRequest.bp_project_id, req);
        salesReturnRequest.owner = owner;
        salesReturnRequest.customer = customer;
        salesReturnRequest.bp_project = bp_project;
        const items = await SalesReturnRequestItems.getByReturnRequestId(salesReturnRequest.id, req);
        salesReturnRequest.items = items;
        const attachments_list = await Files.getByParentId('sales_returnrequest', salesReturnRequest.id, req);
        salesReturnRequest.attachments_list = attachments_list;
        const freight_charges = await FreightCharges.getFreightCharges("sales_returnrequest", salesReturnRequest.id, req);
        salesReturnRequest.freight_charges = freight_charges;
      }

      res.status(200).json({ status: 'success', data: salesReturnRequest });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
}


const getByCustomerId = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const salesOrder = await SalesReturnRequest.getByCustomerId(id, req);
      res.status(200).json({ status: 'success', data: salesOrder });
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
      const parentData = await SalesReturnRequest.getById(parent_id, req);
      if (parentData) {
        const freight_charges = await FreightCharges.getFreightCharges("sales_returnrequest", parent_id, req);
        parentData.freight_charges = freight_charges;
      }
      const items = await SalesReturnRequestItems.getBySelectedId(orderIds, req);

      if (items) {
        res.status(200).json({ status: 'success', data: items, parentData: parentData });
      } else {
        res.status(404).json({ status: 'error', message: 'Sales quotation items not found' });
      }
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getFirstLastNextPrevDocumentNo = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { document_id } = req.body;
      const salesOrder = await SalesReturnRequest.getFirstLastNextPrevDocumentNo(document_id, req);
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
      await SalesReturnRequest.cancelEntry(id, userId, req);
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
      await SalesReturnRequest.closeEntry(id, userId, req);
      const result = await getAllSearchDetails(req);
      res.status(200).json({ status: 'success', message: 'SalesReturn Request closed successfully', data: result });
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

  const data = await SalesReturnRequest.getAllSearch(dataFilter, req);
  // for (let index = 0; index < data.records.length; index++) {
  //   const element = data.records[index];
  //   element.locations = await Location.getById(element.location_id, req);
  //   const company = await UsersBranch.getByBranchId(element.branch_id, req);
  //   element.company_name = company?.company_name || ''
  // }

  return data;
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
  deleteSE,
  getNextItem,
  search,
  searchDocumentNo,
  getByCustomerId,
  getBySelectedId,
  getFirstLastNextPrevDocumentNo,
  cancelEntry,
  closeEntry
};