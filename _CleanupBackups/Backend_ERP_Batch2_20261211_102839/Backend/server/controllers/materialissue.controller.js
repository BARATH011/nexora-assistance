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
const BatchesSetup = require('../models/BatchesSetup');
const PurchaseOrderItems = require('../models/PurchaseOrderItems');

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
const MaterialIssue = require('../models/MaterialIssue');
const MaterialIssueItems = require('../models/MaterialIssueItems');
const ChartAccount = require('../models/ChartAccount');
const Jobcard = require('../models/Jobcard');
const MaintenanceCarriedOut = require('../models/MaintenanceCarriedOut');
const FuelDistribute = require('../models/FuelDistribute');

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
//       const id = await MaterialIssue.create(data, req, transaction);
//       const result2 = await MaterialIssueItems.insertMultiple(id, data.items, userId, req, transaction);
//       // const result3 = await PurchaseOrderItems.updateStatus(data.items, userId);
//       if (data.items) {
//         let itemData = data.items;

//         let stockItemArr = data.items
//           .filter(item => item.item_id)
//           .map(item => ({
//             bp_id: data.vendor_id,
//             bp_name: data.name,
//             item_id: item.item_id,
//             warehouse_id: item.warehouse_id,
//             bin_id: item.bin_id,
//             document_date: data.issue_date,
//             document_due_date: data.delivery_date,
//             posting_date: data.issue_date,
//             document_type: 'material_issue',
//             document_id: id,
//             document_no: data.issue_no,
//             out_qty: item.quantity,
//             // stock_price: item.unit_price,
//             stock_price: item.item_cost,
//             created_by: userId
//           }));

//         console.log("stockItemArr:", stockItemArr);
//         await Stocks.insertMultiple(stockItemArr, userId, req, transaction);


//         // Get next journal number
//         const next_journal = await JournalEntry.getLastItem(req);
//         const next_journal_no = next_journal ? parseInt(next_journal.journal_no) + 1 : 1;

//         // Prepare base journal data
//         const journalData = {
//           journal_no: next_journal_no,
//           posting_date: data.issue_date,
//           due_date: data.delivery_date,
//           document_date: data.issue_date,
//           remarks: `Material Issue - ${data.issue_no}`,
//           origin: "MI",
//           origin_no: id,
//           trans_no: '',
//           trans_code: '',
//           bp_project_id: data.bp_project_id,
//           is_active: 1,
//           ref1: `Journal-Material Issue - ${data.issue_no}`,
//           ref2: '',
//           ref3: '',
//           total_amount: data.total,
//           created_by: userId,
//           updated_by: userId,
//           accounting: []
//         };

// // console.log("itemData:",itemData)
//         const groupedAccounts = new Map();

//         for (let index = 0; index < itemData.length; index++) {
//           const element = itemData[index];

//           if (element.item_id !== '') {
//             // const debit_accountId = element.inventory_decrease_account_id;
//             const debit_accountId = element.variance_account_id;
//             // Initialize or update the grouped account entry
//             if (!groupedAccounts.has(debit_accountId)) {
//               groupedAccounts.set(debit_accountId, {
//                 gl_account_id: debit_accountId,
//                 control_account_id: debit_accountId,
//                 debit: 0,
//                 credit: null,
//                 tax_amount: 0,
//                 gross_value: 0,
//                 bas_amount: 0,
//                 remarks: null,
//                 created_by: userId
//               });
//             }

//             // Accumulate totals
//             const debit_account = groupedAccounts.get(debit_accountId);
//             debit_account.debit += element.total || 0;
//             debit_account.tax_amount += element.tax_amount || 0;
//             debit_account.gross_value += element.total || 0;
//             debit_account.bas_amount += element.sub_total || 0;

//             const credit_accountId = element.inventory_account_id;

//             // Initialize or update the grouped account entry
//             if (!groupedAccounts.has(credit_accountId)) {
//               groupedAccounts.set(credit_accountId, {
//                 gl_account_id: credit_accountId,
//                 control_account_id: credit_accountId,
//                 debit: null,
//                 credit: 0,
//                 tax_amount: 0,
//                 gross_value: 0,
//                 bas_amount: 0,
//                 remarks: null,
//                 created_by: userId
//               });
//             }

//             // Accumulate totals
//             const credit_account = groupedAccounts.get(credit_accountId);
//             credit_account.credit += element.total || 0;
//             credit_account.tax_amount += element.tax_amount || 0;
//             credit_account.gross_value += element.total || 0;
//             credit_account.bas_amount += element.sub_total || 0;
//           }
//         }

//         // Convert grouped data to an array and push to journalData.accounting
//         journalData.accounting.push(...groupedAccounts.values());

//         // // Credit account entry
//         // const creditAccount = {
//         //   gl_account_id: 1112,
//         //   debit: null,
//         //   credit: data.sub_total,
//         //   tax_amount: data.tax,
//         //   gross_value: data.total,
//         //   bas_amount: data.sub_total,
//         //   remarks: null,
//         //   created_by: userId
//         // };
//         // journalData.accounting.push(creditAccount);

//         // // Debit account entry
//         // const debitAccount = {
//         //   gl_account_id: 1096,
//         //   debit: data.sub_total,
//         //   credit: null,
//         //   tax_amount: data.tax,
//         //   gross_value: data.total,
//         //   bas_amount: data.sub_total,
//         //   remarks: null,
//         //   created_by: userId
//         // };
//         // journalData.accounting.push(debitAccount);

//         const journalId = await JournalEntry.create(journalData, req, transaction);
//         if (journalId) {
//           await JournalEntryAccounting.insertMultiple(journalId, journalData.accounting, userId, req, transaction);

//           await MaterialIssue.updateJournalID(id, journalId, req, transaction);
//         }
//       }
//       // await transaction.rollback();
//       await transaction.commit();
//       console.log('Transaction committed successfully.');
//       const result1 = await MaterialIssue.getAll(req);
//       res.status(201).json({ status: 'success', message: 'Material Issue created successfully', data: result1 });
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
      const id = await MaterialIssue.create(data, req, transaction);
      const result2 = await MaterialIssueItems.insertMultiple(id, data.items, userId, req, transaction);
      // const result3 = await PurchaseOrderItems.updateStatus(data.items, userId);
      if (data.items) {
        let itemData = data.items;
 
        let stockItemArr = data.items
          .filter(item => item.item_id)
          .map(item => ({
            bp_id: data.vendor_id,
            bp_name: data.name,
            item_id: item.item_id,
            warehouse_id: item.warehouse_id,
            bin_id: item.bin_id,
            document_date: data.issue_date,
            document_due_date: data.delivery_date,
            posting_date: data.issue_date,
            document_type: 'material_issue',
            document_id: id,
            document_no: data.issue_no,
            out_qty: item.quantity,
            // stock_price: item.unit_price,
            stock_price: item.item_cost,
            created_by: userId
          }));
 
        console.log("stockItemArr:", stockItemArr);
        await Stocks.insertMultiple(stockItemArr, userId, req, transaction);
 
        // ===================== BATCH DEDUCTION ON ISSUE =====================
        // For every line item issued, reduce remaining_qty on the batches_setup
        // row(s) it came out of (same warehouse). Two paths:
        //   1) Explicit selection: item.batches_setup.createdBatches has entries
        //      the user picked in the batch-selection UI -> deduct exactly those.
        //   2) No explicit selection: fall back to FIFO -> pull the oldest
        //      available batches for that item_id/warehouse_id (same ordering
        //      as BatchesSetup.getItemBatchNumber) until the issued qty is
        //      fully accounted for.
        // If neither path can fully cover the issued quantity, roll back —
        // otherwise stock would be posted as issued with no batch backing it.
        for (const item of itemData) {
          if (!item.item_id) continue;
          const issueQty = Number(item.quantity) || 0;
          if (issueQty <= 0) continue;
 
          const selectedBatches = item.batches_setup?.createdBatches || [];
 
          if (selectedBatches.length > 0) {
            // Path 1: user explicitly selected which batch(es) to consume
            let selectedTotal = 0;
            for (const b of selectedBatches) {
              const qty = Number(b.qty ?? b.selected_qty ?? b.allocated_qty) || 0;
              const batchId = b.id ?? b.batch_id;
              if (qty <= 0 || !batchId) continue;
              await BatchesSetup.decrementRemainingQty(batchId, qty, userId, req, transaction);
              selectedTotal += qty;
            }
            if (selectedTotal < issueQty) {
              await transaction.rollback();
              return res.status(400).json({
                status: 'error',
                message: `Selected batches for item ${item.item_no} only cover ${selectedTotal} of ${issueQty} issued qty.`
              });
            }
          } else {
            // Path 2: FIFO fallback across available batches for this item/warehouse
            const availableBatches = await BatchesSetup.getItemBatchNumber(item.item_id, item.warehouse_id, req, transaction);
            let remainingToIssue = issueQty;
            for (const batch of availableBatches) {
              if (remainingToIssue <= 0) break;
              const take = Math.min(batch.remaining_qty, remainingToIssue);
              if (take <= 0) continue;
              await BatchesSetup.decrementRemainingQty(batch.id, take, userId, req, transaction);
              remainingToIssue -= take;
            }
            if (remainingToIssue > 0) {
              await transaction.rollback();
              return res.status(400).json({
                status: 'error',
                message: `Insufficient batch stock for item ${item.item_no} at the selected warehouse. Short by ${remainingToIssue}.`
              });
            }
          }
        }
        // =================== END BATCH DEDUCTION ON ISSUE ===================
 
        // Get next journal number
        const next_journal = await JournalEntry.getLastItem(req);
        const next_journal_no = next_journal ? parseInt(next_journal.journal_no) + 1 : 1;
 
        // Prepare base journal data
        const journalData = {
          journal_no: next_journal_no,
          posting_date: data.issue_date,
          due_date: data.delivery_date,
          document_date: data.issue_date,
          remarks: `Material Issue - ${data.issue_no}`,
          origin: "MI",
          origin_no: id,
          trans_no: '',
          trans_code: '',
          bp_project_id: data.bp_project_id,
          is_active: 1,
          ref1: `Journal-Material Issue - ${data.issue_no}`,
          ref2: '',
          ref3: '',
          total_amount: data.total,
          created_by: userId,
          updated_by: userId,
          accounting: []
        };
 
// console.log("itemData:",itemData)
        const groupedAccounts = new Map();
 
        for (let index = 0; index < itemData.length; index++) {
          const element = itemData[index];
 
          if (element.item_id !== '') {
            // const debit_accountId = element.inventory_decrease_account_id;
            const debit_accountId = element.variance_account_id;
 
            // ===== STRICT ACCOUNT VALIDATION (NEW) =====
            // If either side of the journal entry for this line is missing,
            // do NOT post — roll back and surface a clear error instead of
            // writing an unbalanced/incomplete journal entry.
            if (debit_accountId === null || debit_accountId === undefined || debit_accountId === '') {
              await transaction.rollback();
              return res.status(400).json({
                status: 'error',
                message: `Variance Account is not set for item ${element.item_no || element.item_name || ('#' + (index + 1))}. Please set the Variance account for this item.`
              });
            }
 
            const credit_accountId = element.inventory_account_id;
 
            if (credit_accountId === null || credit_accountId === undefined || credit_accountId === '') {
              await transaction.rollback();
              return res.status(400).json({
                status: 'error',
                message: `Inventory Account is not set for item ${element.item_no || element.item_name || ('#' + (index + 1))}. Please set the Inventory account for this item.`
              });
            }
            // ===== END STRICT ACCOUNT VALIDATION =====
 
            // Initialize or update the grouped account entry
            if (!groupedAccounts.has(debit_accountId)) {
              groupedAccounts.set(debit_accountId, {
                gl_account_id: debit_accountId,
                control_account_id: debit_accountId,
                debit: 0,
                credit: null,
                tax_amount: 0,
                gross_value: 0,
                bas_amount: 0,
                remarks: null,
                created_by: userId
              });
            }
 
            // Accumulate totals
            const debit_account = groupedAccounts.get(debit_accountId);
            debit_account.debit += element.total || 0;
            debit_account.tax_amount += element.tax_amount || 0;
            debit_account.gross_value += element.total || 0;
            debit_account.bas_amount += element.sub_total || 0;
 
            // Initialize or update the grouped account entry
            if (!groupedAccounts.has(credit_accountId)) {
              groupedAccounts.set(credit_accountId, {
                gl_account_id: credit_accountId,
                control_account_id: credit_accountId,
                debit: null,
                credit: 0,
                tax_amount: 0,
                gross_value: 0,
                bas_amount: 0,
                remarks: null,
                created_by: userId
              });
            }
 
            // Accumulate totals
            const credit_account = groupedAccounts.get(credit_accountId);
            credit_account.credit += element.total || 0;
            credit_account.tax_amount += element.tax_amount || 0;
            credit_account.gross_value += element.total || 0;
            credit_account.bas_amount += element.sub_total || 0;
          }
        }
 
        // Convert grouped data to an array and push to journalData.accounting
        journalData.accounting.push(...groupedAccounts.values());
 
        // ===== FINAL SAFETY NET (NEW) =====
        // Belt-and-suspenders check: even if the per-item checks above passed,
        // verify every accounting line that was actually built has a valid
        // gl_account_id before it ever reaches JournalEntry.create/JournalEntryAccounting.
        const missingAccountLine = journalData.accounting.find(
          (line) => line.gl_account_id === null || line.gl_account_id === undefined || line.gl_account_id === ''
        );
        if (missingAccountLine) {
          await transaction.rollback();
          return res.status(400).json({
            status: 'error',
            message: `One or more journal lines are missing a G/L account. Please check item account mapping before saving.`
          });
        }
        // ===== END FINAL SAFETY NET =====
 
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
        //   gl_account_id: 1096,
        //   debit: data.sub_total,
        //   credit: null,
        //   tax_amount: data.tax,
        //   gross_value: data.total,
        //   bas_amount: data.sub_total,
        //   remarks: null,
        //   created_by: userId
        // };
        // journalData.accounting.push(debitAccount);
 
        const journalId = await JournalEntry.create(journalData, req, transaction);
        if (journalId) {
          await JournalEntryAccounting.insertMultiple(journalId, journalData.accounting, userId, req, transaction);
 
          await MaterialIssue.updateJournalID(id, journalId, req, transaction);
        }
      }
      // await transaction.rollback();
      await transaction.commit();
      console.log('Transaction committed successfully.');
      const result1 = await MaterialIssue.getAll(req);
      res.status(201).json({ status: 'success', message: 'Material Issue created successfully', data: result1 });
    });
  } catch (error) {
    if (transaction) {
      await transaction.rollback(); // Rollback on error
      console.log('Transaction rolled back due to error.');
    }
    console.error('MaterialIssue.create error:', error); // added so real errors aren't swallowed as "Unauthorized"
    return res.status(500).json({ status: 'error', message: error.message });
  }
};

const getAll = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const materialIssue = await MaterialIssue.getAll(req);
      res.status(200).json({ status: 'success', data: materialIssue });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getById = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const materialIssue = await MaterialIssue.getById(id, req);
      if (materialIssue) {
        //  const owner = await Employee.getById(materialIssue?.owner_id);
        //  const vendor = await BusinessPartner.getById(materialIssue.vendor_id);
        //  const contactPersons = await BPContactPerson.getByBpId(materialIssue.vendor_id);
        ///  vendor.contactPersons = contactPersons;

        //  materialIssue.owner = owner;
        //  materialIssue.vendor = vendor;
        let doc_details;
        if (materialIssue.document_id) {
          if (materialIssue.issue_type == "Job Card") {
            const docData = await Jobcard.getById(materialIssue.document_id, req);
            doc_details = { name: materialIssue.issue_type, id: docData.id, doc_no: docData.jobcard_no }
          }
          else if (materialIssue.issue_type == "Maintenance Carriedout") {
            const docData = await MaintenanceCarriedOut.getById(materialIssue.document_id, req);
            doc_details = { name: materialIssue.issue_type, id: docData.id, doc_no: docData.carriedout_no }
          }
          else if (materialIssue.issue_type == "Fuel Distribution") {
            const docData = await FuelDistribute.getById(materialIssue.document_id, req);
            doc_details = { name: materialIssue.issue_type, id: docData.id, doc_no: docData.fuel_distribute_no }
          }
        }
        materialIssue.doc_details = doc_details;
        const bp_project = await BpProject.getById(materialIssue.bp_project_id, req);
        materialIssue.bp_project = bp_project;
        const items = await MaterialIssueItems.getByInvoiceId(id, req);
        for (let index = 0; index < items.length; index++) {
          const element = items[index];
          const warehouse = await WareHouse.getById(element.warehouse_id, req);
          element.warehouse = warehouse;
          element.accounts = await ChartAccount.getById(element.inventory_account_id, req);

          const bp_project1 = await BpProject.getById(element.bp_project_id, req);
          element.bp_project = bp_project1;
        }
        materialIssue.items = items;
        const attachments_list = await Files.getByParentId('material_issue', id, req);
        materialIssue.attachments_list = attachments_list;

        const journal_entry = await JournalEntry.getById(materialIssue.journal_id, req);
        materialIssue.journal_entry_no = journal_entry?.ref1 || '';

        res.status(200).json({ status: 'success', data: materialIssue });
      } else {
        res.status(404).json({ status: 'error', message: 'Material Issue not found' });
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
      const salesOrder = await MaterialIssue.getByCustomerId(id, req);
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

      const items = await MaterialIssueItems.getBySelectedId(orderIds, req);

      if (items) {
        res.status(200).json({ status: 'success', data: items });
      } else {
        res.status(404).json({ status: 'error', message: 'Material Issue items not found' });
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
      const materialIssue = await MaterialIssue.getLastItem(req);
      let nextItem = 1;
      if (materialIssue) {
        nextItem = materialIssue.issue_no + 1;
      }


      res.status(200).json({ status: 'success', data: nextItem });

    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const update = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const data = req.body;
      let userId = req.user.id;
      data.updated_by = userId // Assuming you have user authentication middleware
      const result = await MaterialIssue.update(id, data, req);
      const result2 = await MaterialIssueItems.insertMultiple(id, data.items, userId, req);
      //  const result3 = await PurchaseOrderItems.updateStatus(data.items, userId);
      // let itemData = data.items;

      //    let stockItemArr= [];
      //    for (let index = 0; index <  itemData.length; index++) {
      //      const element = itemData[index];
      //      const stockItem = {}
      //      if(element.item_id != '')
      //        {


      //          stockItem.bp_id = data.vendor_id;

      //          stockItem.bp_name = data.name;
      //          stockItem.item_id = element.item_id;
      //          stockItem.warehouse_id = element?.warehouse_id;
      //          stockItem.bin_id = element?.bin_id;
      //          stockItem.document_date = data.invoice_date;
      //          stockItem.document_due_date = data.delivery_date;
      //          stockItem.posting_date = data.invoice_date;
      //          stockItem.document_type = 'purchase_invoice';
      //          stockItem.document_id = id;
      //          stockItem.document_no = data.invoice_no;
      //          stockItem.in_qty = element.quantity;
      //        // stockItem.out_qty = element.quantity;
      //          stockItem.stock_price = element.unit_price;
      //        //  stockItem.inventory_account = element.inventory_account;
      //        //  stockItem.inventory_offset_account = element.inventory_offset_account;
      //      //   stockItem.stock_total = element.stock_total;
      //        //  stockItem.stock_available = element.stock_available;
      //            stockItem.created_by = userId;
      //           // const result4 = await Stocks.create(stockItem);
      //           stockItemArr.push(stockItem);
      //        }
      //  }
      //  console.log("stockItemArr:",stockItemArr);
      //    const result4 = await Stocks.insertMultiple(stockItemArr,userId);

      const result1 = await MaterialIssue.getAll(req);
      res.status(201).json({ status: 'success', message: 'Material Issue updated successfully', data: result1 });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const deleteP = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      await MaterialIssue.delete(id, req);
      await MaterialIssueItems.delete(id, req);
      const result = await MaterialIssue.getAll(req);
      res.status(200).json({ status: 'success', message: 'Material Issue deleted successfully', data: result });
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
      await MaterialIssueItems.delete(id, req);
      res.status(200).json({ status: 'success', message: 'Material Issue items deleted successfully' });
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
      const location_list = await Location.getAll(req);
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
      const data = await MaterialIssue.getAllSearch(dataFilter, req);
      for (let index = 0; index < data.records.length; index++) {
        const element = data.records[index];
        const project = await BpProject.getById(element.bp_project_id, req);
        element.project_name = project?.name || ''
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
      const materialIssue = await MaterialIssue.getSearchDocumentNo(document_no, req);
      if (materialIssue) {
        const bp_project = await BpProject.getById(materialIssue.bp_project_id, req);
        materialIssue.bp_project = bp_project;
        const items = await MaterialIssueItems.getByInvoiceId(materialIssue.id, req);
        for (let index = 0; index < items.length; index++) {
          const element = items[index];
          const warehouse = await WareHouse.getById(element.warehouse_id, req);
          element.warehouse = warehouse;
          element.accounts = await ChartAccount.getById(element.inventory_account_id, req);

          const bp_project1 = await BpProject.getById(element.bp_project_id, req);
          element.bp_project = bp_project1;
        }
        materialIssue.items = items;
        const attachments_list = await Files.getByParentId('material_issue', materialIssue.id, req);
        materialIssue.attachments_list = attachments_list;
      }

      res.status(200).json({ status: 'success', data: materialIssue });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
}

const autocreate = async (data, userId) => {
  try {


    data.created_by = userId; // Assuming you have user authentication middleware
    console.log("data:", data);
    const id = await MaterialIssue.create(data, req);
    const result2 = await MaterialIssueItems.insertMultiple(id, data.items, userId, req);
    // const result3 = await PurchaseOrderItems.updateStatus(data.items, userId);
    if (data.items) {
      let itemData = data.items;

      let stockItemArr = data.items
        .filter(item => item.item_id)
        .map(item => ({
          bp_id: data.vendor_id,
          bp_name: data.vendor_name,
          item_id: item.item_id,
          warehouse_id: item.warehouse_id,
          bin_id: item.bin_id,
          document_date: data.issue_date,
          document_due_date: data.delivery_date,
          posting_date: data.issue_date,
          document_type: 'material_issue',
          document_id: id,
          document_no: data.issue_no,
          out_qty: item.quantity,
          stock_price: item.unit_price,
          created_by: userId,
          remarks: item.remarks
        }));

      console.log("stockItemArr:", stockItemArr);
      await Stocks.insertMultiple(stockItemArr, userId, req);



      //  Journal entry start
      const journalData = {
        journal_no: 1,
        posting_date: data.issue_date,
        due_date: data.delivery_date,
        document_date: data.issue_date,
        remarks: `Material Issue - ${data.vendor_id ? data.vendor_id : ''}`,
        origin: "MI",
        origin_no: id,
        trans_no: '',
        trans_code: '',
        total_amount: data.total,
        bp_project_id: data.bp_project_id,
        is_active: 1,
        created_by: userId,
        updated_by: userId,
        accounting: []
      };




      // Credit account entry
      const creditAccount = {
        gl_account_id: 1112,
        debit: null,
        credit: data.sub_total,
        tax_amount: data.tax,
        gross_value: data.total,
        bas_amount: data.sub_total,
        remarks: null,
        created_by: userId
      };
      journalData.accounting.push(creditAccount);

      // Debit account entry
      const debitAccount = {
        gl_account_id: 1096,
        debit: data.sub_total,
        credit: null,
        tax_amount: data.tax,
        gross_value: data.total,
        bas_amount: data.sub_total,
        remarks: null,
        created_by: userId
      };
      journalData.accounting.push(debitAccount);

      const journalId = await JournalEntry.create(journalData, req);
      await JournalEntryAccounting.insertMultiple(journalId, journalData.accounting, userId, req);

      await MaterialIssue.updateJournalID(id, journalId, req);
    }
    return { material_issue_id: id };


  } catch (error) {
    console.error("Error in autocreate:", error);
    throw error; // Throw the error for the calling function to handle
  }
};

const getFirstLastNextPrevDocumentNo = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { document_id } = req.body;
      const salesOrder = await MaterialIssue.getFirstLastNextPrevDocumentNo(document_id, req);
      res.status(200).json({ status: 'success', data: salesOrder });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};


//14-07-2026
// Cancel Material Issue — same pattern as materialreceipt.controller.js
// cancelEntry, but the stock direction is REVERSED: create() moves stock OUT
// for every item with item_id (out_qty = quantity, stock_price = item_cost),
// so cancelling inserts the same stock back IN (in_qty = quantity) at the
// same item_cost. Journal reversal rows are inserted under the EXISTING
// journal_id — no new journal_entry header is created, only
// journal_entry_accounting gets new rows.
const cancelEntry = async (req, res) => {
  let transaction;
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      let userId = req.user.id;
      const pool = await getConnection(req);
      transaction = new sql.Transaction(pool);
      await transaction.begin();

      try {
        console.log('=== cancelEntry materialIssue ===');
        console.log('materialIssue id:', id);

        // Get issue items for stock reversal below
        const issueItems = await MaterialIssueItems.getByInvoiceId(id, req);
        console.log('issueItems count:', issueItems?.length);

        // Cancel the material issue (status update)
        await MaterialIssue.cancelEntry(id, userId, req);

        // Get issue header for stock/journal reversal below
        const materialIssue = await MaterialIssue.getById(id, req);

        if (materialIssue) {
          // REVERSE stock movement on cancel: create() inserted out_qty,
          // so cancel inserts the same quantity as in_qty, at the same
          // item_cost that was used when issuing.
          let reverseStockItemArr = (issueItems || [])
            .filter(item => item.item_id && item.item_id !== '')
            .map(item => ({
              bp_id: materialIssue.vendor_id,
              bp_name: materialIssue.vendor_name,
              item_id: item.item_id,
              warehouse_id: item.warehouse_id,
              bin_id: item?.bin_id,
              document_date: materialIssue.issue_date,
              document_due_date: materialIssue.issue_date,
              posting_date: materialIssue.issue_date,
              document_type: 'material_issue',
              document_id: id,
              document_no: materialIssue.issue_no,
              in_qty: item.quantity,
              out_qty: 0,
              stock_price: item.item_cost,
              created_by: userId
            }));

          console.log("reverseStockItemArr:", reverseStockItemArr);
          if (reverseStockItemArr.length > 0) {
            await Stocks.insertMultiple(reverseStockItemArr, userId, req, transaction);
          }

          // Journal reversal under the EXISTING journal_id.
          // A row that was originally credited comes back debited here,
          // and a row that was originally debited comes back credited.
          const issueJournalId = materialIssue.journal_id || '';
          if (issueJournalId) {
            const accounting = await JournalEntryAccounting.getByParentId(issueJournalId, req);

            let debitAccount = accounting.filter(item => item.credit).map(item => ({
              gl_account_id: item?.gl_account_id,
              debit: item.credit,
              credit: null,
              debit_sc: item.credit_sc,
              credit_sc: null,
              debit_fc: item.credit_fc,
              credit_fc: null,
              tax_amount: item.tax_amount,
              gross_value: Number(item?.gross_value),
              bas_amount: Number(item?.bas_amount),
              lc_currency_id: item.lc_currency_id,
              sc_currency_id: item.sc_currency_id,
              fc_currency_id: item.fc_currency_id,
              control_account_id: item.control_account_id,
              cost_head_1_type: item.cost_head_1_type,
              cost_head_1: item.cost_head_1,
              cost_head_2_type: item.cost_head_2_type,
              cost_head_2: item.cost_head_2,
              cost_head_3_type: item.cost_head_3_type,
              cost_head_3: item.cost_head_3,
              cost_head_4_type: item.cost_head_4_type,
              cost_head_4: item.cost_head_4,
              cost_head_5_type: item.cost_head_5_type,
              cost_head_5: item.cost_head_5,
              remarks: item.remarks,
              created_by: userId
            }));

            let creditAccount = accounting.filter(item => item.debit).map(item => ({
              gl_account_id: item?.gl_account_id,
              debit: null,
              credit: item.debit,
              debit_sc: null,
              credit_sc: item.debit_sc,
              debit_fc: null,
              credit_fc: item.debit_fc,
              tax_amount: item.tax_amount,
              gross_value: Number(item?.gross_value),
              bas_amount: Number(item?.bas_amount),
              lc_currency_id: item.lc_currency_id,
              sc_currency_id: item.sc_currency_id,
              fc_currency_id: item.fc_currency_id,
              control_account_id: item.control_account_id,
              cost_head_1_type: item.cost_head_1_type,
              cost_head_1: item.cost_head_1,
              cost_head_2_type: item.cost_head_2_type,
              cost_head_2: item.cost_head_2,
              cost_head_3_type: item.cost_head_3_type,
              cost_head_3: item.cost_head_3,
              cost_head_4_type: item.cost_head_4_type,
              cost_head_4: item.cost_head_4,
              cost_head_5_type: item.cost_head_5_type,
              cost_head_5: item.cost_head_5,
              remarks: item.remarks,
              created_by: userId
            }));

            const reversalAccounting = [...debitAccount, ...creditAccount];

            const sum_of_credit = reversalAccounting.reduce((sum, item) => sum + (Number(item.credit) || 0), 0);
            const sum_of_debit = reversalAccounting.reduce((sum, item) => sum + (Number(item.debit) || 0), 0);
            const isBalanced = Math.abs(sum_of_credit - sum_of_debit) < 0.01;
            if (!isBalanced) {
              await transaction.rollback();
              return res.status(201).json({
                status: 'error',
                message: `Journal entry unbalanced. Credits (${sum_of_credit.toFixed(2)}) ≠ Debits (${sum_of_debit.toFixed(2)}).`
              });
            }

            // Same journalId passed straight through — no JournalEntry.create()
            // call, no new journal header.
            await JournalEntryAccounting.insertMultiple(issueJournalId, reversalAccounting, userId, req, transaction);
          }
        }

        // await transaction.rollback();
        await transaction.commit();
        console.log('cancelEntry transaction committed successfully.');

        const result = await MaterialIssue.getAll(req);
        res.status(200).json({ status: 'success', message: 'Material Issue cancelled successfully', data: result });
      } catch (err) {
        await transaction.rollback();
        console.error('cancelEntry rollback:', err);
        //14-07-2026 respond directly instead of throw — throw inside the
        // verifyToken callback becomes an unhandled rejection and crashes Node
        return res.status(500).json({ status: 'error', message: err.message });
      }
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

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
  autocreate,
  getFirstLastNextPrevDocumentNo,
    //14-07-2026
  cancelEntry
};