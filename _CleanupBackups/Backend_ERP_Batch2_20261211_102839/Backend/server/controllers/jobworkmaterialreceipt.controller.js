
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
const JobworkMaterialReceipt = require('../models/JobworkMaterialReceipt');
const JobworkMaterialReceiptItem = require('../models/JobworkMaterialReceiptItem');
const ChartAccount = require('../models/ChartAccount');
const DocumentNumbering = require('../models/DocumentNumbering');
const JobWorkOrder = require('../models/JobWorkOrder');
const JobWorkOrderItems = require('../models/JobWorkOrderItems');




const getAll = async (req, res) => {
  try {
    const JWMReceipt = await JobworkMaterialReceipt.getAll(req);
    res.status(200).json({ status: 'success', data: JWMReceipt });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const search = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const dataFilter = req.body;
      const data = await JobworkMaterialReceipt.getAllSearch(dataFilter, req);
      for (let index = 0; index < data.records.length; index++) {
        const element = data.records[index];
         element.job_workorder = await JobWorkOrder.getById(element.job_workorder_id, req);
        const item_details = await JobworkMaterialReceiptItem.getById(element.item_id, req);
        //element.item_name = item_details.item_name;
      }
      res.status(200).json({ status: 'success', data: data });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
}


const getById = async (req, res) => {
  try {
    const { id } = req.params;
    const JWMReceipt = await JobworkMaterialReceipt.getById(id, req);
    if (JWMReceipt) {
      JWMReceipt.customer = await BusinessPartner.getById(JWMReceipt.company_code, req);
      JWMReceipt.job_workorder = await JobWorkOrder.getById(JWMReceipt.job_workorder_id, req);
      JWMReceipt.items = await JobworkMaterialReceiptItem.getJBWMReceiptID(JWMReceipt.id, req);
      res.status(200).json({ status: 'success', data: JWMReceipt });
    } else {
      res.status(404).json({ status: 'error', message: 'JWMReceipt not found' });
    }
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};
const create = async (req, res) => {
  let transaction;
  try {
    await verifyToken(req, res, async () => {
      const data = req.body;
      const userId = req.user.id;
      data.created_by = userId;
      console.log("data:", data);

      const pool = await getConnection(req);
      transaction = new sql.Transaction(pool);
      await transaction.begin();

      // Get next document number
      const nextItem = await DocumentNumbering.getByDocIdType(4178, null, req);
      if (nextItem) {
        data.material_receiptno = nextItem;
      }

      const id = await JobworkMaterialReceipt.create(data, req, transaction);

      if (id) {
        await JobworkMaterialReceiptItem.insertOrUpdateMultiple(id, data.items, req, transaction);
        await JobWorkOrderItems.updateReceiptStatus( data.items, userId, req, transaction);
        await DocumentNumbering.updateNextNo(4178, null, req, transaction);

      }

      //await transaction.rollback();
      await transaction.commit();
      console.log('Transaction committed successfully.');
      const allReceipts = await getAllSearchDetails(req);

      // const allReceipts = await JobworkMaterialReceipt.getAll(req); // ✅ Renamed here

      res.status(201).json({
        status: 'success',
        id,
        message: 'Material Receipt created successfully',
        data: allReceipts
      });
    });
  } catch (error) {
    if (transaction) {
      await transaction.rollback(); // Rollback on error
      console.log('Transaction rolled back due to error.');
    }
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getNextItem = async (req, res) => {
  try {
    console.log("🔍 Entering getNextItem function");

    await verifyToken(req, res, async () => {
      console.log("✅ Token verified");

      const { id } = req.params;
      console.log("📦 Request Params:", id);

      const nextItem = await JobworkMaterialReceipt.getLastItem(req);
      console.log("📌 Next Material Receipt No:", nextItem);

      res.status(200).json({ status: 'success', data: nextItem });
    });

  } catch (error) {
    console.error("❌ Error in getNextItem:", error.message);
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const update = async (req, res) => {
  let transaction
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const data = req.body;
      const user_id = req.user.id;
      data.updated_by = req.user.id; // Assuming you have user authentication middleware


      const pool = await getConnection(req);
      transaction = new sql.Transaction(pool);
      await transaction.begin();

      //   const existingBillMaterial = await BillMaterial.getByCode(data.code);
      //   if (existingBillMaterial && existingBillMaterial.id !== parseInt(id)) {
      //     return res.status(201).json({
      //       status: 'error',
      //       message: `BillMaterial with code '${data.code}' already exists.`
      //     });
      //   }

      await JobworkMaterialReceipt.update(id, data, req, transaction);
      if (data.items) {
        await JobworkMaterialReceiptItem.insertOrUpdateMultiple(id, data.items, req, transaction)
      }
      //await transaction.rollback();
      await transaction.commit();
      console.log('Transaction committed successfully.');
      const allReceipts = await getAllSearchDetails(req);

      res.status(201).json({
        status: 'success',
        id,
        message: 'Material Receipt Updated successfully',
        data: allReceipts
      });
    });
  } catch (error) {
    if (transaction) {
      await transaction.rollback(); // Rollback on error
      console.log('Transaction rolled back due to error.');
    }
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

  const data = await JobworkMaterialReceipt.getAllSearch(dataFilter, req);
  // for (let index = 0; index < data.records.length; index++) {
  //   const element = data.records[index];
  //   element.locations = await Location.getById(element.location_id, req);
  //   const company = await UsersBranch.getByBranchId(element.branch_id, req);
  //   element.company_name = company?.company_name || ''
  // }
  console.log("data:", data);
  return data;
}


module.exports = {
  create,
  getAll,
  //   getDropdownData,
  //   getByCustomerId,
  //   getBySelectedId,

  getById,
  update,
  //   deleteP,
  //   deleteItem,
  getNextItem,
  search,
  //   searchDocumentNo,
  //   getFirstLastNextPrevDocumentNo
};
