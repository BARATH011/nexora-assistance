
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
const MaterialReceipt = require('../models/MaterialReceipt');
const MaterialReceiptItems = require('../models/MaterialReceiptItems');
const ChartAccount = require('../models/ChartAccount');
const BatchesSetup = require('../models/BatchesSetup');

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
//       const id = await MaterialReceipt.create(data, req, transaction);
//       const result2 = await MaterialReceiptItems.insertMultiple(id, data.items, userId, req, transaction);
//       // const result3 = await PurchaseOrderItems.updateStatus(data.items, userId);

//       let itemData = data.items;

//       let stockItemArr = data.items
//         .filter(item => item.item_id)
//         .map(item => ({
//           bp_id: data.vendor_id,
//           bp_name: data.vendor_name,
//           item_id: item.item_id,
//           warehouse_id: item.warehouse_id,
//           bin_id: item?.bin_id,
//           document_date: data.receipt_date,
//           document_due_date: data.receipt_date,
//           posting_date: data.receipt_date,
//           document_type: 'material_receipt',
//           document_id: id,
//           document_no: data.receipt_no,
//           in_qty: item.quantity,
//           stock_price: item.unit_price,
//           created_by: userId
//         }));

//       console.log("stockItemArr:", stockItemArr);
//       await Stocks.insertMultiple(stockItemArr, userId, req, transaction);


//       // Get next journal number
//       const next_journal = await JournalEntry.getLastItem(req);
//       const next_journal_no = next_journal ? parseInt(next_journal.journal_no) + 1 : 1;

//       // Prepare base journal data
//       const journalData = {
//         journal_no: next_journal_no,
//         posting_date: data.receipt_date,
//         due_date: data.receipt_date,
//         document_date: data.receipt_date,
//         remarks: `Material Receipt - ${data.receipt_no}`,
//         origin: "MR",
//         origin_no: id,
//         trans_no: '',
//         trans_code: '',
//         bp_project_id: data.bp_project_id,
//         is_active: 1,
//         ref1: data.ref1,
//         ref2: data.ref2,
//         total_amount: data.total,
//         created_by: userId,
//         updated_by: userId,
//         accounting: [
//           // {
//           // gl_account_id: 1095,
//           // debit: null,
//           // credit: data.sub_total,
//           // tax_amount: data.tax,
//           // gross_value: data.total,
//           // bas_amount: data.sub_total,
//           // remarks: null,
//           // created_by: userId
//           // }
//         ]
//       };

//       // // Credit account entry
//       // const creditAccount = {
//       //   gl_account_id: 1095,
//       //   debit: null,
//       //   credit: data.sub_total,
//       //   tax_amount: data.tax,
//       //   gross_value: data.total,
//       //   bas_amount: data.sub_total,
//       //   remarks: null,
//       //   created_by: userId
//       // };
//       // journalData.accounting.push(creditAccount);

//       // for (let index = 0; index < itemData.length; index++) {
//       //   const element = itemData[index];
//       //   const stockItem = {}
//       //   if (element.item_id != '') {
//       //     // Debit account entry
//       //     const debitAccount = {
//       //       gl_account_id: element.inventory_account_id,
//       //       debit: element.total,
//       //       credit: null,
//       //       tax_amount: element.tax_amount,
//       //       gross_value: element.total,
//       //       bas_amount: element.sub_total,
//       //       remarks: null,
//       //       created_by: userId
//       //     };
//       //     journalData.accounting.push(debitAccount);
//       //   }
//       // }

//       const groupedAccounts = new Map();

//       for (let index = 0; index < itemData.length; index++) {
//         const element = itemData[index];

//         if (element.item_id !== '') {
//           const debit_accountId = element.inventory_account_id;

//           // Initialize or update the grouped account entry
//           if (!groupedAccounts.has(debit_accountId)) {
//             groupedAccounts.set(debit_accountId, {
//               gl_account_id: debit_accountId,
//               debit: 0,
//               credit: null,
//               tax_amount: 0,
//               gross_value: 0,
//               bas_amount: 0,
//               remarks: null,
//               created_by: userId
//             });
//           }

//           // Accumulate totals
//           const debit_account = groupedAccounts.get(debit_accountId);
//           debit_account.debit += element.total || 0;
//           debit_account.tax_amount += element.tax_amount || 0;
//           debit_account.gross_value += element.total || 0;
//           debit_account.bas_amount += element.sub_total || 0;

//           // const credit_accountId = element.inventory_increase_account_id;
//           const credit_accountId = element.variance_account_id;
//           // Initialize or update the grouped account entry
//           if (!groupedAccounts.has(credit_accountId)) {
//             groupedAccounts.set(credit_accountId, {
//               gl_account_id: credit_accountId,
//               debit: null,
//               credit: 0,
//               tax_amount: 0,
//               gross_value: 0,
//               bas_amount: 0,
//               remarks: null,
//               created_by: userId
//             });
//           }

//           // Accumulate totals
//           const credit_account = groupedAccounts.get(credit_accountId);
//           credit_account.credit += element.total || 0;
//           credit_account.tax_amount += element.tax_amount || 0;
//           credit_account.gross_value += element.total || 0;
//           credit_account.bas_amount += element.sub_total || 0;
//         }
//       }

//       // Convert grouped data to an array and push to journalData.accounting
//       journalData.accounting.push(...groupedAccounts.values());

//       const journalId = await JournalEntry.create(journalData, req, transaction);
//       if (journalId) {
//         await JournalEntryAccounting.insertMultiple(journalId, journalData.accounting, userId, req, transaction);

//         await MaterialReceipt.updateJournalID(id, journalId, req, transaction);
//       }
//       //await transaction.rollback();
//       await transaction.commit();
//       console.log('Transaction committed successfully.');
//       const result1 = await MaterialReceipt.getAll(req);
//       res.status(201).json({ status: 'success', message: 'Material Receipt created successfully', data: result1 });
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
  await verifyToken(req, res, async () => {
    try {
      const data = req.body;
      let userId = req.user.id;
      data.created_by = userId;
      console.log("data:", data);

      // ── VALIDATE debit/credit accounts BEFORE touching the DB ──
      const missingAccountItems = data.items
        .filter(item => item.item_id && item.item_id !== '')
        .filter(item => !item.inventory_account_id || !item.variance_account_id);

      if (missingAccountItems.length > 0) {
        const names = missingAccountItems
          .map(i => i.item_name || i.item_no || i.item_id)
          .join(', ');
        throw new Error(
          `Debit or Credit account is missing for item(s): ${names}. ` +
          `Journal posting requires both Inventory (debit) and Variance (credit) accounts.`
        );
      }
      // ─────────────────────────────────────────────────────────

      const pool = await getConnection(req);
      transaction = new sql.Transaction(pool);
      await transaction.begin();

      const id = await MaterialReceipt.create(data, req, transaction);
      const result2 = await MaterialReceiptItems.insertMultiple(id, data.items, userId, req, transaction);

      let itemData = data.items;

      let stockItemArr = data.items
        .filter(item => item.item_id)
        .map(item => ({
          bp_id: data.vendor_id,
          bp_name: data.vendor_name,
          item_id: item.item_id,
          warehouse_id: item.warehouse_id,
          bin_id: item?.bin_id,
          document_date: data.receipt_date,
          document_due_date: data.receipt_date,
          posting_date: data.receipt_date,
          document_type: 'material_receipt',
          document_id: id,
          document_no: data.receipt_no,
          in_qty: item.quantity,
          stock_price: item.unit_price,
          created_by: userId
        }));

      console.log("stockItemArr:", stockItemArr);
      await Stocks.insertMultiple(stockItemArr, userId, req, transaction);

      // ── CREATE A NEW BATCH FOR EACH RECEIVED ITEM/WAREHOUSE ──
      let batchArr = [];
      data.items
        .filter(item => item.item_id && item.item_id !== '')
        .forEach((item, idx) => {
          const createdBatches = item.batches_setup?.createdBatches;

          if (Array.isArray(createdBatches) && createdBatches.length > 0) {
            // caller already split this line into specific batches
            createdBatches.forEach(b => {
              batchArr.push({
                base_type: 'material_receipt',
                base_id: id,
                base_line_id: idx + 1,
                item_id: item.item_id,
                warehouse_id: item.warehouse_id,
                batch: b.batch || b.batch_no || null,
                qty: b.quantity || b.qty || item.quantity,
                remaining_qty: b.remaining_qty ?? (b.quantity || b.qty || item.quantity),
                attribute1: b.attribute1 || null,
                attribute2: b.attribute2 || null,
                expiration_date: b.expiration_date || null,
                mfr_date: b.mfr_date || null,
                admission_date: data.receipt_date || null,
                location: b.location || null,
                details: b.details || null,
                unit_cost: item.unit_price || null,
                is_active: 1
              });
            });
          } else {
            // default: one new batch for the full received quantity
            const autoBatch = `MR/WHS${String(item.warehouse_id).padStart(3, '0')}/${id}-${idx + 1}`;

            batchArr.push({
              base_type: 'material_receipt',
              base_id: id,
              base_line_id: idx + 1,
              item_id: item.item_id,
              warehouse_id: item.warehouse_id,
              batch: item.batches_setup?.batch || autoBatch,
              qty: item.quantity,
              remaining_qty: item.quantity,
              attribute1: null,
              attribute2: null,
              expiration_date: null,
              mfr_date: null,
              admission_date: data.receipt_date || null,
              location: null,
              details: null,
              unit_cost: item.unit_price || null,
              is_active: 1
            });
          }
        });

      if (batchArr.length > 0) {
        await BatchesSetup.insertNewBatches(batchArr, userId, req, transaction);
      }
      // ─────────────────────────────────────────────────────────

      // Get next journal number
      const next_journal = await JournalEntry.getLastItem(req);
      const next_journal_no = next_journal ? parseInt(next_journal.journal_no) + 1 : 1;

      const journalData = {
        journal_no: next_journal_no,
        posting_date: data.receipt_date,
        due_date: data.receipt_date,
        document_date: data.receipt_date,
        remarks: `Material Receipt - ${data.receipt_no}`,
        origin: "MR",
        origin_no: id,
        trans_no: '',
        trans_code: '',
        bp_project_id: data.bp_project_id,
        is_active: 1,
        ref1: data.ref1,
        ref2: data.ref2,
        total_amount: data.total,
        created_by: userId,
        updated_by: userId,
        accounting: []
      };

      const groupedAccounts = new Map();

      for (let index = 0; index < itemData.length; index++) {
        const element = itemData[index];

        if (element.item_id !== '') {
          const debit_accountId = element.inventory_account_id;

          if (!groupedAccounts.has(debit_accountId)) {
            groupedAccounts.set(debit_accountId, {
              gl_account_id: debit_accountId,
              debit: 0,
              credit: null,
              tax_amount: 0,
              gross_value: 0,
              bas_amount: 0,
              remarks: null,
              created_by: userId
            });
          }

          const debit_account = groupedAccounts.get(debit_accountId);
          debit_account.debit += element.total || 0;
          debit_account.tax_amount += element.tax_amount || 0;
          debit_account.gross_value += element.total || 0;
          debit_account.bas_amount += element.sub_total || 0;

          const credit_accountId = element.variance_account_id;
          if (!groupedAccounts.has(credit_accountId)) {
            groupedAccounts.set(credit_accountId, {
              gl_account_id: credit_accountId,
              debit: null,
              credit: 0,
              tax_amount: 0,
              gross_value: 0,
              bas_amount: 0,
              remarks: null,
              created_by: userId
            });
          }

          const credit_account = groupedAccounts.get(credit_accountId);
          credit_account.credit += element.total || 0;
          credit_account.tax_amount += element.tax_amount || 0;
          credit_account.gross_value += element.total || 0;
          credit_account.bas_amount += element.sub_total || 0;
        }
      }

      journalData.accounting.push(...groupedAccounts.values());

      const journalId = await JournalEntry.create(journalData, req, transaction);
      if (journalId) {
        await JournalEntryAccounting.insertMultiple(journalId, journalData.accounting, userId, req, transaction);
        await MaterialReceipt.updateJournalID(id, journalId, req, transaction);
      }

      await transaction.commit();
      console.log('Transaction committed successfully.');
      const result1 = await MaterialReceipt.getAll(req);
      res.status(201).json({ status: 'success', message: 'Material Receipt created successfully', data: result1 });
    } catch (error) {
      if (transaction) {
        try {
          await transaction.rollback();
          console.log('Transaction rolled back due to error.');
        } catch (rollbackErr) {
          console.error('Rollback failed:', rollbackErr);
        }
      }
      console.error('Error creating material receipt:', error);
      return res.status(400).json({ status: 'error', message: error.message || 'Failed to create material receipt' });
    }
  });
};
const search = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const dataFilter = req.body;
      const data = await MaterialReceipt.getAllSearch(dataFilter, req);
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

const getAll = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const materialReceipt = await MaterialReceipt.getAll(req);
      res.status(200).json({ status: 'success', data: materialReceipt });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getById = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const materialReceipt = await MaterialReceipt.getById(id, req);
      //  const owner = await Employee.getById(materialReceipt?.owner_id);
      //  const vendor = await BusinessPartner.getById(materialReceipt.vendor_id);
      //  const contactPersons = await BPContactPerson.getByBpId(materialReceipt.vendor_id);
      ///  vendor.contactPersons = contactPersons;

      //  materialReceipt.owner = owner;
      //  materialReceipt.vendor = vendor;
      const bp_project = await BpProject.getById(materialReceipt.bp_project_id, req);
      materialReceipt.bp_project = bp_project;
      const items = await MaterialReceiptItems.getByInvoiceId(id, req);
      for (let index = 0; index < items.length; index++) {
        const element = items[index];
        const warehouse = await WareHouse.getById(element.warehouse_id, req);
        element.warehouse = warehouse;
        element.accounts = await ChartAccount.getById(element.inventory_account_id, req);

        const bp_project1 = await BpProject.getById(element.bp_project_id, req);
        element.bp_project = bp_project1;
      }
      materialReceipt.items = items;
      const attachments_list = await Files.getByParentId('material_receipt', id, req);
      materialReceipt.attachments_list = attachments_list;
      const journal_entry = await JournalEntry.getById(materialReceipt.journal_id, req);
      materialReceipt.journal_entry_no = journal_entry?.ref1 || '';


      if (materialReceipt) {
        res.status(200).json({ status: 'success', data: materialReceipt });
      } else {
        res.status(404).json({ status: 'error', message: 'Material Receipt not found' });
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
      const salesOrder = await MaterialReceipt.getByCustomerId(id, req);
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

      const items = await MaterialReceiptItems.getBySelectedId(orderIds, req);

      if (items) {
        res.status(200).json({ status: 'success', data: items });
      } else {
        res.status(404).json({ status: 'error', message: 'Material Receipt items not found' });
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
      const materialReceipt = await MaterialReceipt.getLastItem(req);
      let nextItem = 1;
      if (materialReceipt) {
        nextItem = materialReceipt.receipt_no + 1;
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
      const result = await MaterialReceipt.update(id, data, req);
      const result2 = await MaterialReceiptItems.insertMultiple(id, data.items, userId, req);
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

      const result1 = await MaterialReceipt.getAll(req);
      res.status(201).json({ status: 'success', message: 'Material Receipt updated successfully', data: result1 });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const deleteP = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      await MaterialReceipt.delete(id, req);
      await MaterialReceiptItems.delete(id, req);
      const result = await MaterialReceipt.getAll(req);
      res.status(200).json({ status: 'success', message: 'Material Receipt deleted successfully', data: result });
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
      await MaterialReceiptItems.delete(id, req);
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

const searchDocumentNo = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const document_no = req.body.document_no;
      const materialReceipt = await MaterialReceipt.getSearchDocumentNo(document_no, req);
      if (materialReceipt) {
        const bp_project = await BpProject.getById(materialReceipt.bp_project_id, req);
        materialReceipt.bp_project = bp_project;
        const items = await MaterialReceiptItems.getByInvoiceId(materialReceipt.id, req);
        for (let index = 0; index < items.length; index++) {
          const element = items[index];
          //const items_details = await Items.getById(element.items_id);
          // element.item_no = items_details.item_no;
          const warehouse = await WareHouse.getById(element.warehouse_id, req);
          element.warehouse = warehouse;
          element.accounts = await ChartAccount.getById(element.inventory_account_id, req);

          const bp_project1 = await BpProject.getById(element.bp_project_id, req);
          element.bp_project = bp_project1;
        }
        materialReceipt.items = items;
        const attachments_list = await Files.getByParentId('material_receipt', materialReceipt.id, req);
        materialReceipt.attachments_list = attachments_list;
      }

      res.status(200).json({ status: 'success', data: materialReceipt });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
}
const getFirstLastNextPrevDocumentNo = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { document_id } = req.body;
      const salesOrder = await MaterialReceipt.getFirstLastNextPrevDocumentNo(document_id, req);
      res.status(200).json({ status: 'success', data: salesOrder });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};



//14-07-2026
// Cancel Material Receipt — refer salesreturnrequest.controller.js cancelEntry.
// create() moves stock IN for every item with item_id (in_qty = quantity),
// with no item_type / base_type filtering (see stockItemArr mapping in create()
// above). Cancelling reverses that: insert the same stock back OUT (out_qty)
// for every item, the same way. Journal reversal rows are inserted under the
// EXISTING journal_id — no new journal_entry header is created, only
// journal_entry_accounting gets new rows (same as sales return request cancel).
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
        console.log('=== cancelEntry materialReceipt ===');
        console.log('materialReceipt id:', id);

        // Get receipt items for stock reversal below
        const receiptItems = await MaterialReceiptItems.getByInvoiceId(id, req);
        console.log('receiptItems count:', receiptItems?.length);

        // Cancel the material receipt (status update)
        await MaterialReceipt.cancelEntry(id, userId, req);

        // Get receipt header for stock/journal reversal below
        const materialReceipt = await MaterialReceipt.getById(id, req);

        if (materialReceipt) {
          // REVERSE stock movement on cancel: create() inserted in_qty,
          // so cancel inserts the same quantity as out_qty.
          let reverseStockItemArr = (receiptItems || [])
            .filter(item => item.item_id && item.item_id !== '')
            .map(item => ({
              bp_id: materialReceipt.vendor_id,
              bp_name: materialReceipt.vendor_name,
              item_id: item.item_id,
              warehouse_id: item.warehouse_id,
              bin_id: item?.bin_id,
              document_date: materialReceipt.receipt_date,
              document_due_date: materialReceipt.receipt_date,
              posting_date: materialReceipt.receipt_date,
              document_type: 'material_receipt',
              document_id: id,
              document_no: materialReceipt.receipt_no,
              in_qty: 0,
              out_qty: item.quantity,
              stock_price: item.unit_price,
              created_by: userId
            }));

          console.log("reverseStockItemArr:", reverseStockItemArr);
          if (reverseStockItemArr.length > 0) {
            await Stocks.insertMultiple(reverseStockItemArr, userId, req, transaction);
          }

          // Journal reversal under the EXISTING journal_id.
          // A row that was originally credited comes back debited here,
          // and a row that was originally debited comes back credited.
          const receiptJournalId = materialReceipt.journal_id || '';
          if (receiptJournalId) {
            const accounting = await JournalEntryAccounting.getByParentId(receiptJournalId, req);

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
            await JournalEntryAccounting.insertMultiple(receiptJournalId, reversalAccounting, userId, req, transaction);
          }
        }

        // await transaction.rollback();
        await transaction.commit();
        console.log('cancelEntry transaction committed successfully.');

        const result = await MaterialReceipt.getAll(req);
        res.status(200).json({ status: 'success', message: 'Material Receipt cancelled successfully', data: result });
      } catch (err) {
        await transaction.rollback();
        console.error('cancelEntry rollback:', err);
        throw err;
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
  getFirstLastNextPrevDocumentNo,
   //14-07-2026
  cancelEntry
};
