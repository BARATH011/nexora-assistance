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
const CustomerReceipt = require('../models/CustomerReceipt');
const CustomerReceiptItems = require('../models/CustomerReceiptItems');
const ChartAccount = require('../models/ChartAccount');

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
      const id = await CustomerReceipt.create(data, req, transaction);
      const result2 = await CustomerReceiptItems.insertMultiple(id, data.items, userId, req, transaction);
      // const result3 = await PurchaseOrderItems.updateStatus(data.items, userId);

      let itemData = data.items;

      let stockItemArr = data.items
        .filter(item => item.item_id)
        .map(item => ({
          bp_id: data.vendor_id,
          bp_name: data.name,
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


      // Get next journal number
      const next_journal = await JournalEntry.getLastItem(req);
      const next_journal_no = next_journal ? parseInt(next_journal.journal_no) + 1 : 1;

      // Prepare base journal data
      const journalData = {
        journal_no: next_journal_no,
        posting_date: data.receipt_date,
        due_date: data.receipt_date,
        document_date: data.receipt_date,
        remarks: `Customer Receipt - ${data.receipt_no}`,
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
        accounting: [
          // {
          // gl_account_id: 1095,
          // debit: null,
          // credit: data.sub_total,
          // tax_amount: data.tax,
          // gross_value: data.total,
          // bas_amount: data.sub_total,
          // remarks: null,
          // created_by: userId
          // }
        ]
      };

      // // Credit account entry
      // const creditAccount = {
      //   gl_account_id: 1095,
      //   debit: null,
      //   credit: data.sub_total,
      //   tax_amount: data.tax,
      //   gross_value: data.total,
      //   bas_amount: data.sub_total,
      //   remarks: null,
      //   created_by: userId
      // };
      // journalData.accounting.push(creditAccount);

      // for (let index = 0; index < itemData.length; index++) {
      //   const element = itemData[index];
      //   const stockItem = {}
      //   if (element.item_id != '') {
      //     // Debit account entry
      //     const debitAccount = {
      //       gl_account_id: element.inventory_account_id,
      //       debit: element.total,
      //       credit: null,
      //       tax_amount: element.tax_amount,
      //       gross_value: element.total,
      //       bas_amount: element.sub_total,
      //       remarks: null,
      //       created_by: userId
      //     };
      //     journalData.accounting.push(debitAccount);
      //   }
      // }

      const groupedAccounts = new Map();

      for (let index = 0; index < itemData.length; index++) {
        const element = itemData[index];

        if (element.item_id !== '') {
          const debit_accountId = element.inventory_account_id;

          // Initialize or update the grouped account entry
          if (!groupedAccounts.has(debit_accountId)) {
            groupedAccounts.set(debit_accountId, {
              gl_account_id: debit_accountId,
              debit: 0,
              credit: null,
              tax_amount: 0,
              gross_value: 0,
              bas_amount: 0,
              remarks: null,
              created_by: userId,
              control_account_id: debit_accountId  // not vendor → gl_account_id = control_account_id
            });
          }

          // Accumulate totals
          const debit_account = groupedAccounts.get(debit_accountId);
          debit_account.debit += element.total || 0;
          debit_account.tax_amount += element.tax_amount || 0;
          debit_account.gross_value += element.total || 0;
          debit_account.bas_amount += element.sub_total || 0;

          const credit_accountId = element.inventory_increase_account_id;

          // Initialize or update the grouped account entry
          if (!groupedAccounts.has(credit_accountId)) {
            groupedAccounts.set(credit_accountId, {
              gl_account_id: credit_accountId,
              debit: null,
              credit: 0,
              tax_amount: 0,
              gross_value: 0,
              bas_amount: 0,
              remarks: null,
              created_by: userId,
              control_account_id: credit_accountId  // not vendor → gl_account_id = control_account_id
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

      const journalId = await JournalEntry.create(journalData, req, transaction);
      if (journalId) {
        await JournalEntryAccounting.insertMultiple(journalId, journalData.accounting, userId, req, transaction);

        await CustomerReceipt.updateJournalID(id, journalId, req, transaction);
      }
      //await transaction.rollback();
      await transaction.commit();
      console.log('Transaction committed successfully.');
      const result1 = await CustomerReceipt.getAll(req);
      res.status(201).json({ status: 'success', message: 'Customer Receipt created successfully', data: result1 });
    });
  } catch (error) {
    if (transaction) {
      await transaction.rollback(); // Rollback on error
      console.log('Transaction rolled back due to error.');
    }
    return res.status(401).json({ status: 'error', message: "Unauthorized" });
  }
};
const search = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const dataFilter = req.body;
      const data = await CustomerReceipt.getAllSearch(dataFilter, req);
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
      const materialReceipt = await CustomerReceipt.getAll(req);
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
      const materialReceipt = await CustomerReceipt.getById(id, req);
      //  const owner = await Employee.getById(materialReceipt?.owner_id);
      //  const vendor = await BusinessPartner.getById(materialReceipt.vendor_id);
      //  const contactPersons = await BPContactPerson.getByBpId(materialReceipt.vendor_id);
      ///  vendor.contactPersons = contactPersons;

      //  materialReceipt.owner = owner;
      //  materialReceipt.vendor = vendor;
      const bp_project = await BpProject.getById(materialReceipt.bp_project_id, req);
      materialReceipt.bp_project = bp_project;
      const items = await CustomerReceiptItems.getByInvoiceId(id, req);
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
        res.status(404).json({ status: 'error', message: 'Customer Receipt not found' });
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
      const salesOrder = await CustomerReceipt.getByCustomerId(id, req);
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

      const items = await CustomerReceiptItems.getBySelectedId(orderIds, req);

      if (items) {
        res.status(200).json({ status: 'success', data: items });
      } else {
        res.status(404).json({ status: 'error', message: 'Customer Receipt items not found' });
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
      const materialReceipt = await CustomerReceipt.getLastItem(req);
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
      const result = await CustomerReceipt.update(id, data, req);
      const result2 = await CustomerReceiptItems.insertMultiple(id, data.items, userId, req);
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

      const result1 = await CustomerReceipt.getAll(req);
      res.status(201).json({ status: 'success', message: 'Customer Receipt updated successfully', data: result1 });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const deleteP = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      await CustomerReceipt.delete(id, req);
      await CustomerReceiptItems.delete(id, req);
      const result = await CustomerReceipt.getAll(req);
      res.status(200).json({ status: 'success', message: 'Customer Receipt deleted successfully', data: result });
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
      await CustomerReceiptItems.delete(id, req);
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
      const materialReceipt = await CustomerReceipt.getSearchDocumentNo(document_no, req);
      if (materialReceipt) {
        const bp_project = await BpProject.getById(materialReceipt.bp_project_id, req);
        materialReceipt.bp_project = bp_project;
        const items = await CustomerReceiptItems.getByInvoiceId(materialReceipt.id, req);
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
      const salesOrder = await CustomerReceipt.getFirstLastNextPrevDocumentNo(document_id, req);
      res.status(200).json({ status: 'success', data: salesOrder });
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
  getFirstLastNextPrevDocumentNo
};