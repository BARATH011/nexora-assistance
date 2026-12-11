const { promisify } = require('util');
const getConnection = require('../server');
const sql = require('mssql');
const { verifyToken } = require('../middleware/authJwt');
const JobOrderDC = require('../models/JobOrderDC');
const JobOrderDCItems = require('../models/JobOrderDCItems')
const JobOrderDCOperations = require('../models/JobOrderDCOperations');
const JobOrderDCBomItems = require('../models/JobOrderDCBomItems');
const DocumentNumbering = require('../models/DocumentNumbering');
const Employee = require('../models/Employee');
const BusinessPartner = require('../models/BusinessPartner');

const document_type = "Job Order DC";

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
      const nextItem = await DocumentNumbering.getByDocIdType(4176, null, req);
      if (nextItem) {
        data.dc_no = nextItem;
      }

      const id = await JobOrderDC.create(data, req, transaction);

      // Insert job order DC items - routings
      if (data.items && data.items.length > 0) {
        await JobOrderDCItems.insertOrUpdateMultiple(id, data.items, userId, req, transaction);
      }

      // // Insert operations if exists
      // if (data.operations && data.operations.length > 0) {
      //   await JobOrderDCOperations.insertOrUpdateMultiple(id, data.operations, userId, req, transaction);
      // }

      // Insert BOM details if exists
      if (data.bom_details && data.bom_details.length > 0) {
        await JobOrderDCBomItems.insertOrUpdateMultiple(id, data.bom_details, userId, req, transaction);
      }

      if (id) {
        await DocumentNumbering.updateNextNo(4176, null, req, transaction);
      }

      await transaction.commit();
      console.log('Transaction committed successfully.');

      res.status(201).json({
        status: 'success',
        message: 'Job Order DC created successfully',
        data: { id: id, dc_no: data.dc_no }
      });
    });
  } catch (error) {
    if (transaction) {
      await transaction.rollback();
      console.log('Transaction rolled back due to error.');
    }
    console.error('Error creating job order DC:', error);
    return res.status(500).json({
      status: 'error',
      message: error.message || "Error creating job order DC"
    });
  }
};

const getAll = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const jobOrderDCs = await JobOrderDC.getAll(req);
      console.log("jobOrderDCs", jobOrderDCs);

      res.status(200).json({ status: 'success', data: jobOrderDCs });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const search = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const dataFilter = req.body;
      const data = await JobOrderDC.getAllSearch(dataFilter, req);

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
      const jobOrderDC = await JobOrderDC.getById(id, req);

      if (jobOrderDC) {
        jobOrderDC.vendor = await BusinessPartner.getById(jobOrderDC.vendor_id, req);
        const items = await JobOrderDCItems.getByOrderId(id, req);
        jobOrderDC.items = items;
 
        const operations = await JobOrderDCOperations.getByOrderId(id, req);
        jobOrderDC.operations = operations;

        const bomItems = await JobOrderDCBomItems.getByOrderId(id, req);
        jobOrderDC.bom_details = bomItems;

        if (jobOrderDC.prepared_by) {
          const preparedBy = await Employee.getById(jobOrderDC.prepared_by, req);
          jobOrderDC.preparedBy = preparedBy;
        }

        if (jobOrderDC.color_code_by) {
          const colorCodedBy = await Employee.getById(jobOrderDC.color_code_by, req);
          jobOrderDC.colorCodedBy = colorCodedBy;
        }

        res.status(200).json({ status: 'success', data: jobOrderDC });
      } else {
        res.status(404).json({ status: 'error', message: 'Job Order DC not found' });
      }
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
      const parentData = await JobOrderDC.getById(parent_id, req);

      const items = await JobOrderDCItems.getBySelectedId(orderIds, jtype, req);

      if (items) {
        res.status(200).json({ status: 'success', data: items, parentData: parentData });
      } else {
        res.status(404).json({ status: 'error', message: 'Job Order DC items not found' });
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
      data.updated_by = req.user.id;

      const pool = await getConnection(req);
      transaction = new sql.Transaction(pool);
      await transaction.begin();

      await JobOrderDC.update(id, data, req, transaction);
      
      if (data.items) {
        await JobOrderDCItems.insertOrUpdateMultiple(id, data.items, userId, req, transaction);
      }

      // if (data.operations) {
      //   await JobOrderDCOperations.insertOrUpdateMultiple(id, data.operations, userId, req, transaction);
      // }

      if (data.bom_details) {
        await JobOrderDCBomItems.insertOrUpdateMultiple(id, data.bom_details, userId, req, transaction);
      }

      await transaction.commit();
      console.log('Transaction committed successfully.');
      const allDCs = await getAllSearchDetails(req);

      res.status(201).json({
        status: 'success',
        id,
        message: 'Job Order DC Updated successfully',
        data: allDCs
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

  const data = await JobOrderDC.getAllSearch(dataFilter, req);
  console.log("data:", data);
  return data;
}

const deleteItem = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      let userId = req.user.id;
      const oldItems = await JobOrderDCItems.getById(id, req);
      console.log(oldItems);
      const oldParent = await JobOrderDC.getById(oldItems.order_id, req);
      await JobOrderDCItems.delete(id, req);

      res.status(200).json({ status: 'success', message: 'Job Order DC items deleted successfully' });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

module.exports = {
  create,
  getAll,
  search,
  getById,
  getBySelectedId,
  update,
  deleteItem
}