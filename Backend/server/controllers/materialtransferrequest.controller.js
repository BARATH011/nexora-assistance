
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
const MaterialTransferRequest = require('../models/MaterialTransferRequest');
const MaterialTransferRequestItems = require('../models/MaterialTransferRequestItems');
const ItemGroupsAccounting = require('../models/ItemGroupsAccounting');

const create = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const data = req.body;
      let userId = req.user.id;
      data.created_by = userId; // Assuming you have user authentication middleware
      console.log("data:", data);
      const id = await MaterialTransferRequest.create(data, req);
      const result2 = await MaterialTransferRequestItems.insertMultiple(id, data.items, userId, req);
      // const result3 = await PurchaseOrderItems.updateStatus(data.items, userId);

      //    let itemData = data.items;

      //    let stockItemArr = data.items
      //    .filter(item => item.item_id)
      //    .map(item => ({
      //      bp_id: data.vendor_id,
      //      bp_name: data.name,
      //      item_id: item.item_id,
      //      warehouse_id: item.warehouse_id,
      //      bin_id: item.bin_id,
      //      document_date: data.invoice_date,
      //      document_due_date: data.delivery_date,
      //      posting_date: data.invoice_date,
      //      document_type: 'purchase_invoice',
      //      document_id: id,
      //      document_no: data.invoice_no,
      //      in_qty: item.quantity,
      //      stock_price: item.unit_price,
      //      created_by: userId
      //    }));

      //  console.log("stockItemArr:", stockItemArr);
      //  await Stocks.insertMultiple(stockItemArr, userId);



      // Journal entry start
      //   const journalData = {
      //     journal_no: 1,
      //     posting_date: data.receipt_date,
      //     due_date: data.delivery_date,
      //     document_date: data.receipt_date,
      //     remarks: `Material Transfer Request - ${data.vendor_id}`,
      //     origin: "PI",
      //     origin_no: id,
      //     trans_no: '',
      //     trans_code: '',
      //     bp_project_id: data.bp_project_id,
      //     is_active: 1,
      //     created_by: userId,
      //     updated_by: userId,
      //     accounting: []
      //   };

      //   // Credit account entry
      //   const creditAccount = {
      //     gl_account_id: data.vendor_id,
      //     debit: null,
      //     credit: data.sub_total,
      //     tax_amount: data.tax,
      //     gross_value: data.total,
      //     bas_amount: data.sub_total,
      //     remarks: "vendor",
      //     created_by: userId
      //   };
      //   journalData.accounting.push(creditAccount);

      //   // Debit account entry
      //   const debitAccount = {
      //     gl_account_id: 1112,
      //     debit: data.sub_total,
      //     credit: null,
      //     tax_amount: data.tax,
      //     gross_value: data.total,
      //     bas_amount: data.sub_total,
      //     remarks: null,
      //     created_by: userId
      //   };
      //   journalData.accounting.push(debitAccount);

      //   const journalId = await JournalEntry.create(journalData);
      //   await JournalEntryAccounting.insertMultiple(journalId, journalData.accounting, userId);


      const result1 = await MaterialTransferRequest.getAll(req);
      res.status(201).json({ status: 'success', message: 'Material Transfer Request created successfully', data: result1 });
    });
  } catch (error) {
    return res.status(401).json({ status: 'error', message: "Unauthorized" });
  }
};

const getAll = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const materialTransferRequest = await MaterialTransferRequest.getAll(req);
      res.status(200).json({ status: 'success', data: materialTransferRequest });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getById = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const materialTransferRequest = await MaterialTransferRequest.getById(id, req);
      if (materialTransferRequest) {
        //  const owner = await Employee.getById(materialTransferRequest?.owner_id);
        const vendor = await BusinessPartner.getById(materialTransferRequest.vendor_id, req);
        if (vendor) {
          const contactPersons = await BPContactPerson.getByBpId(materialTransferRequest.vendor_id, req);
          vendor.contactPersons = contactPersons ? contactPersons : [];
        }


        //  materialTransferRequest.owner = owner;
        materialTransferRequest.vendor = vendor ? vendor : { code: '', name: '' };
        const bp_project = await BpProject.getById(materialTransferRequest.bp_project_id, req);
        materialTransferRequest.bp_project = bp_project;

        const from_warehouse = await WareHouse.getById(materialTransferRequest.from_warehouse_id, req);
        materialTransferRequest.from_warehouse = from_warehouse;
        const to_warehouse = await WareHouse.getById(materialTransferRequest.to_warehouse_id, req);
        materialTransferRequest.to_warehouse = to_warehouse;
        const items = await MaterialTransferRequestItems.getByInvoiceId(id, req);
        for (let index = 0; index < items.length; index++) {
          const element = items[index];
          const from_warehouse_i = await WareHouse.getById(element.from_warehouse_id, req);
          element.from_warehouse = from_warehouse_i;
          const to_warehouse_i = await WareHouse.getById(element.to_warehouse_id, req);
          element.to_warehouse = to_warehouse_i;

          const bp_project1 = await BpProject.getById(element.bp_project_id, req);
          element.bp_project = bp_project1;
        }
        materialTransferRequest.items = items;
        const attachments_list = await Files.getByParentId('material_transfer_request', id, req);
        materialTransferRequest.attachments_list = attachments_list;

        res.status(200).json({ status: 'success', data: materialTransferRequest });
      } else {
        res.status(404).json({ status: 'error', message: 'Material Transfer Request not found' });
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
      const salesOrder = await MaterialTransferRequest.getByCustomerId(id, req);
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

      const items = await MaterialTransferRequestItems.getBySelectedId(orderIds, req);
      if (items) {
        for (let index = 0; index < items.length; index++) {
          const element = items[index];
          const itemgroupAccount = await ItemGroupsAccounting.getCAByGroupId(element.item_group_id, 4, req);
          console.log("itemgroupAccount:", itemgroupAccount)
          element.accounts_details = itemgroupAccount;
          element.inventory_account_id = itemgroupAccount.ca_account_id;
          console.log(" element.inventory_account_id:", element.inventory_account_id);

          const from_warehouse = await WareHouse.getById(element.from_warehouse_id, req);
          element.from_warehouse = from_warehouse;
          const to_warehouse = await WareHouse.getById(element.to_warehouse_id, req);
          element.to_warehouse = to_warehouse;
        }

        res.status(200).json({ status: 'success', data: items });
      } else {
        res.status(404).json({ status: 'error', message: 'Material Transfer Request items not found' });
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
      const materialTransferRequest = await MaterialTransferRequest.getLastItem(req);
      let nextItem = 1;
      if (materialTransferRequest) {
        nextItem = materialTransferRequest.request_no + 1;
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
      const result = await MaterialTransferRequest.update(id, data, req);
      const result2 = await MaterialTransferRequestItems.insertMultiple(id, data.items, userId, req);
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

      const result1 = await MaterialTransferRequest.getAll(req);
      res.status(201).json({ status: 'success', message: 'Material Transfer Request updated successfully', data: result1 });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const deleteP = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      await MaterialTransferRequest.delete(id, req);
      await MaterialTransferRequestItems.delete(id, req);
      const result = await MaterialTransferRequest.getAll(req);
      res.status(200).json({ status: 'success', message: 'Material Transfer Request deleted successfully', data: result });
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
      await MaterialTransferRequestItems.delete(id, req);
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
      const data = await MaterialTransferRequest.getAllSearch(dataFilter, req);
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
      const materialTransferRequest = await MaterialTransferRequest.getSearchDocumentNo(document_no, req);
      if (materialTransferRequest) {
        const vendor = await BusinessPartner.getById(materialTransferRequest.vendor_id, req);
        const contactPersons = await BPContactPerson.getByBpId(materialTransferRequest.vendor_id, req);
        vendor.contactPersons = contactPersons || {};

        //  materialTransferRequest.owner = owner;
        materialTransferRequest.vendor = vendor;
        const bp_project = await BpProject.getById(materialTransferRequest.bp_project_id, req);
        materialTransferRequest.bp_project = bp_project;

        const from_warehouse = await WareHouse.getById(materialTransferRequest.from_warehouse_id, req);
        materialTransferRequest.from_warehouse = from_warehouse;
        const to_warehouse = await WareHouse.getById(materialTransferRequest.to_warehouse_id, req);
        materialTransferRequest.to_warehouse = to_warehouse;
        const items = await MaterialTransferRequestItems.getByInvoiceId(materialTransferRequest.id, req);
        for (let index = 0; index < items.length; index++) {
          const element = items[index];
          const from_warehouse_i = await WareHouse.getById(element.from_warehouse_id, req);
          element.from_warehouse = from_warehouse_i;
          const to_warehouse_i = await WareHouse.getById(element.to_warehouse_id, req);
          element.to_warehouse = to_warehouse_i;

          const bp_project1 = await BpProject.getById(element.bp_project_id, req);
          element.bp_project = bp_project1;
        }
        materialTransferRequest.items = items;
        const attachments_list = await Files.getByParentId('material_transfer_request', materialTransferRequest.id, req);
        materialTransferRequest.attachments_list = attachments_list;
      }

      res.status(200).json({ status: 'success', data: materialTransferRequest });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
}

const getFirstLastNextPrevDocumentNo = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { document_id } = req.body;
      const salesOrder = await MaterialTransferRequest.getFirstLastNextPrevDocumentNo(document_id, req);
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
