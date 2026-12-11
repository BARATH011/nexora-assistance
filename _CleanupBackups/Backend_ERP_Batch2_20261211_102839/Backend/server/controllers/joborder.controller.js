const { promisify } = require('util');
const getConnection = require('../server');
const sql = require('mssql');
const { verifyToken } = require('../middleware/authJwt');
const JobOrder = require('../models/JobOrder');
const JobOrderItems = require('../models/JobOrderItems.js');
const JobOrderRoutings = require('../models/JobOrderRoutings');
const JobOrderOperations = require('../models/JobOrderOperations');

const DocumentNumbering = require('../models/DocumentNumbering');
const Employee = require('../models/Employee');
const BusinessPartner = require('../models/BusinessPartner');

const document_type = "Job Orders";

const create = async (req, res) => {
  let transaction;
  try {
    await verifyToken(req, res, async () => {
      const data = req.body;
      let userId = req.user.id;
      data.created_by = userId;
      console.log("data:", data);

      const pool = await getConnection(req);
      transaction = new sql.Transaction(pool);
      await transaction.begin();

      // Get next document number
      const nextItem = await DocumentNumbering.getByDocIdType(4186, null, req);
      if (nextItem) {
        data.job_order_no = nextItem;
      }

      const id = await JobOrder.create(data, req, transaction);

      // Insert job order items(routings)
      if (data.items && data.items.length > 0) {
        await JobOrderRoutings.insertOrUpdateMultiple(id, data.items, userId, req, transaction);
      }

      // Insert operations if exists
      // no processing
      // if (data.operations && data.operations.length > 0) {
      //   await JobOrderOperations.insertOrUpdateMultiple(id, data.operations, userId, req, transaction);
      // }

      // Insert BOM details if exists(items)
      const bomDetails = data.bom_details || [];
      if (bomDetails.length > 0) {
        await JobOrderItems.insertOrUpdateMultiple(id, bomDetails, userId, req, transaction);
      }

      if (id) {
        await DocumentNumbering.updateNextNo(4186, null, req, transaction);
      }

      await transaction.commit();
      console.log('Transaction committed successfully.');

      res.status(201).json({
        status: 'success',
        message: 'Job Order created successfully',
        data: { id: id, job_order_no: data.job_order_no }
      });
    });
  } catch (error) {
    if (transaction) {
      await transaction.rollback();
      console.log('Transaction rolled back due to error.');
    }
    console.error('Error creating job order:', error);
    return res.status(500).json({
      status: 'error',
      message: error.message || "Error creating job order"
    });
  }
};

const getAll = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const jobOrders = await JobOrder.getAll(req);
      res.status(200).json({ status: 'success', data: jobOrders });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};
const getPendingList = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const jobOrders = await JobOrder.getPendingList(req);
      res.status(200).json({ status: 'success', data: jobOrders });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const search = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const dataFilter = req.body;
      const data = await JobOrder.getAllSearch(dataFilter, req);

      res.status(200).json({
        status: 'success',
        data: data
      });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
}

const getById = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const jobOrder = await JobOrder.getById(id, req);

      if (jobOrder) {
        // Get vendor details if exists
        if (jobOrder.vendor_id) {
          jobOrder.vendor = await BusinessPartner.getById(jobOrder.vendor_id, req);
        }

        // Get prepared by details
        if (jobOrder.prepared_by) {
          jobOrder.preparedBy = await Employee.getById(jobOrder.prepared_by, req);
        }

        // Get color coded by details
        if (jobOrder.color_code_by) {
          jobOrder.colorCodedBy = await Employee.getById(jobOrder.color_code_by, req);
        }

        // Get items
        const items = await JobOrderRoutings.getByOrderId(id, req);
        jobOrder.items = items;

        // Get operations
        // No Processing
        // const operations = await JobOrderOperations.getByOrderId(id, req);
        // jobOrder.operations = operations;

        // Get BOM items
        const bomItems = await JobOrderItems.getByOrderId(id, req);
        jobOrder.bom_details = bomItems;

        res.status(200).json({ status: 'success', data: jobOrder });
      } else {
        res.status(404).json({ status: 'error', message: 'Job Order not found' });
      }
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getOperationsByOrderId = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const operations = await JobOrderOperations.getByOrderId(id, req);
      res.status(200).json({ status: 'success', data: operations });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getBomByOrderId = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const bomItems = await JobOrderItems.getByOrderId(id, req);
      res.status(200).json({ status: 'success', data: bomItems });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getBySelectedId = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const orderIds = req.body.orderId;
      const jtype = req.body.type;
      console.log(orderIds);
      const parent_id = orderIds[0];
      const parentData = await JobOrder.getById(parent_id, req);

      const items = await JobOrderItems.getBySelectedId(orderIds, jtype, req);

      if (items) {
        res.status(200).json({ status: 'success', data: items, parentData: parentData });
      } else {
        res.status(404).json({ status: 'error', message: 'Job Order items not found' });
      }
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const update = async (req, res) => {
  let transaction;
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const data = req.body;
      const userId = req.user.id;
      data.updated_by = userId;

      const pool = await getConnection(req);
      transaction = new sql.Transaction(pool);
      await transaction.begin();

      await JobOrder.update(id, data, req, transaction);
      
      // Update items
      if (data.items) {
        await JobOrderRoutings.insertOrUpdateMultiple(id, data.items, userId, req, transaction);
      }

      // Update operations
      // No Processing
      // if (data.operations) {
      //   await JobOrderOperations.insertOrUpdateMultiple(id, data.operations, userId, req, transaction);
      // }

      // Update BOM details
      if (data.bom_details) {
        await JobOrderItems.insertOrUpdateMultiple(id, data.bom_details, userId, req, transaction);
      }

      await transaction.commit();
      console.log('Transaction committed successfully.');
      const allOrders = await getAllSearchDetails(req);

      res.status(201).json({
        status: 'success',
        id,
        message: 'Job Order Updated successfully',
        data: allOrders
      });
    });
  } catch (error) {
    if (transaction) {
      await transaction.rollback();
      console.log('Transaction rolled back due to error.');
    }
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getAllSearchDetails = async (req) => {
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

  const data = await JobOrder.getAllSearch(dataFilter, req);
  return data;
}

const deleteItem = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      let userId = req.user.id;
      const oldItems = await JobOrderRoutings.getById(id, req);
      const oldParent = await JobOrder.getById(oldItems.order_id, req);
      await JobOrderRoutings.delete(id, req);

      res.status(200).json({ status: 'success', message: 'Job order items deleted successfully' });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

module.exports = {
  create,
  getAll,
  getPendingList,
  search,
  getById,
  getOperationsByOrderId,
  getBomByOrderId,
  getBySelectedId,
  update,
  deleteItem
}