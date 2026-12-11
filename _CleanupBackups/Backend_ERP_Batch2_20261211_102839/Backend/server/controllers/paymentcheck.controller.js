const { verifyToken } = require('../middleware/authJwt');
const BusinessPartner = require('../models/BusinessPartner');
const Employee = require('../models/Employee');
const ItemGroups = require('../models/ItemGroups');
const Items = require('../models/Items');
const PMChecklist = require('../models/PMChecklist');
const PMChecklistItems = require('../models/PMChecklistItems');
const VehicleCategory = require('../models/VehicleCategory');
const PaymentCheck = require('../models/PaymentCheck');
const PaymentCheckDetail = require('../models/PaymentCheckDetail');

// ✅ Create a new Payment Check
const create = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const data = req.body;
      const user_id = req.user.id;

      // Insert master record
      const id = await PaymentCheck.insertOrUpdate(data, user_id, req);
      console.log("✅ PaymentCheck created with ID:", id);

      // Insert child details
      if (data.contents && data.contents.length > 0) {
        await PaymentCheckDetail.insertOrUpdateMultiple(id, data.contents, user_id, req);
      }

      const allData = await getAllDetails(req);
      res.status(201).json({ status: 'success', id, message: 'Payment Check created successfully', data: allData });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// ✅ Helper to get all data with child details
const getAllDetails = async (req) => {
  const records = await PaymentCheck.getAll(req);
  for (let record of records) {
    record.details = await PaymentCheckDetail.getByParentId(record.id, req);
  }
  return records;
};

// ✅ Get all payment checks
const getAll = async (req, res) => {
  try {
    const data = await getAllDetails(req);
    res.status(200).json({ status: 'success', data });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};


const search = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const filter = req.body;
      const results = await PaymentCheck.getAllSearch(filter, req);
      res.status(200).json({ status: 'success', data: results });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// ✅ Get by ID
const getById = async (req, res) => {
  try {
    const { id } = req.params;
    const record = await PaymentCheck.getById(id, req);
    if (!record) return res.status(404).json({ status: 'error', message: 'Payment Check not found' });

    record.details = await PaymentCheckDetail.getByParentId(id, req);
    res.status(200).json({ status: 'success', data: record });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// ✅ Update
const update = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const data = req.body;
      const user_id = req.user.id;

      await PaymentCheck.insertOrUpdate(data, user_id, req);

      if (data.details && data.details.length > 0) {
        await PaymentCheckDetail.insertOrUpdateMultiple(data.id, data.details, user_id, req);
      }

      const allData = await getAllDetails(req);
      res.status(201).json({ status: 'success', message: 'Payment Check updated successfully', data: allData });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// ✅ Delete
const deletePaymentCheck = async (req, res) => {
  try {
    const { id } = req.params;
    await PaymentCheckDetail.deleteByParentId(id, req);
    await PaymentCheck.delete(id, req);
    res.status(200).json({ status: 'success', message: 'Payment Check deleted successfully' });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// ✅ Get next transaction number
const getNextItem = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const lastItem = await PaymentCheck.getLastItem(req);
      const nextNo = lastItem ? parseInt(lastItem.chkpayment_no || 0) + 1 : 1;
      res.status(200).json({ status: 'success', data: nextNo });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

module.exports = {
  create,
  getAll,
  getById,
  update,
  deletePaymentCheck,
  getNextItem,

  search
};
