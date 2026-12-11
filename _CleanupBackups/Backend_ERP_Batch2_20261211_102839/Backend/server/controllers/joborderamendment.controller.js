const { promisify } = require('util');
const getConnection = require('../server');
const sql = require('mssql');
const { verifyToken } = require('../middleware/authJwt');
const JobOrderAmendment = require('../models/JobOrderAmendment');
const JobOrderAmendmentItems = require('../models/JobOrderAmendmentItems');
const JobOrderAmendmentOperations = require('../models/JobOrderAmendmentOperations');
const JobOrderAmendmentBomDetails = require('../models/JobOrderAmendmentBomDetails');
const DocumentNumbering = require('../models/DocumentNumbering');
const Employee = require('../models/Employee');
const BusinessPartner = require('../models/BusinessPartner');

const document_type = "Job Order Amendment";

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
        data.amendment_no = nextItem;
      }

      const id = await JobOrderAmendment.create(data, req, transaction);

      // Insert job order amendment items
      if (data.items && data.items.length > 0) {
        await JobOrderAmendmentItems.insertOrUpdateMultiple(id, data.items, userId, req, transaction);
      }

      // Insert operations if exists
      if (data.operations && data.operations.length > 0) {
        await JobOrderAmendmentOperations.insertOrUpdateMultiple(id, data.operations, userId, req, transaction);
      }

      // Insert BOM details if exists
      if (data.bom_details && data.bom_details.length > 0) {
        await JobOrderAmendmentBomDetails.insertOrUpdateMultiple(id, data.bom_details, userId, req, transaction);
      }

      if (id) {
        await DocumentNumbering.updateNextNo(4176, null, req, transaction);
      }

      await transaction.commit();
      console.log('Transaction committed successfully.');

      res.status(201).json({
        status: 'success',
        message: 'Job Order Amendment created successfully',
        data: { id: id, amendment_no: data.amendment_no }
      });
    });
  } catch (error) {
    if (transaction) {
      await transaction.rollback();
      console.log('Transaction rolled back due to error.');
    }
    console.error('Error creating job order amendment:', error);
    return res.status(500).json({
      status: 'error',
      message: error.message || "Error creating job order amendment"
    });
  }
};

const getAll = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const jobOrderAmendments = await JobOrderAmendment.getAll(req);
      console.log("jobOrderAmendments", jobOrderAmendments);

      res.status(200).json({ status: 'success', data: jobOrderAmendments });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const search = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const dataFilter = req.body;
      const data = await JobOrderAmendment.getAllSearch(dataFilter, req);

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
      const jobOrderAmendment = await JobOrderAmendment.getById(id, req);

      if (jobOrderAmendment) {
        // Get vendor details
        if (jobOrderAmendment.vendor_id) {
          const vendor = await BusinessPartner.getById(jobOrderAmendment.vendor_id, req);
          jobOrderAmendment.vendor = vendor;
        }

        // Get prepared by details
        if (jobOrderAmendment.prepared_by) {
          const preparedBy = await Employee.getById(jobOrderAmendment.prepared_by, req);
          jobOrderAmendment.preparedBy = preparedBy;
        }

        // Get color code by details
        if (jobOrderAmendment.color_code_by) {
          const colorCodeBy = await Employee.getById(jobOrderAmendment.color_code_by, req);
          jobOrderAmendment.colorCodeBy = colorCodeBy;
        }

        // Get items
        const items = await JobOrderAmendmentItems.getByOrderId(id, req);
        jobOrderAmendment.items = items;

        // Get operations
        const operations = await JobOrderAmendmentOperations.getByOrderId(id, req);
        jobOrderAmendment.operations = operations;

        // Get BOM details
        const bomDetails = await JobOrderAmendmentBomDetails.getByOrderId(id, req);
        jobOrderAmendment.bom_details = bomDetails;

        res.status(200).json({ status: 'success', data: jobOrderAmendment });
      } else {
        res.status(404).json({ status: 'error', message: 'Job Order Amendment not found' });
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
      const parentData = await JobOrderAmendment.getById(parent_id, req);

      const items = await JobOrderAmendmentItems.getBySelectedId(orderIds, jtype, req);

      if (items) {
        res.status(200).json({ status: 'success', data: items, parentData: parentData });
      } else {
        res.status(404).json({ status: 'error', message: 'Job Order Amendment items not found' });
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

      await JobOrderAmendment.update(id, data, req, transaction);

      // Update items
      if (data.items) {
        await JobOrderAmendmentItems.insertOrUpdateMultiple(id, data.items, userId, req, transaction);
      }

      // Update operations
      if (data.operations) {
        await JobOrderAmendmentOperations.insertOrUpdateMultiple(id, data.operations, userId, req, transaction);
      }

      // Update BOM details
      if (data.bom_details) {
        await JobOrderAmendmentBomDetails.insertOrUpdateMultiple(id, data.bom_details, userId, req, transaction);
      }

      await transaction.commit();
      console.log('Transaction committed successfully.');
      const allAmendments = await getAllSearchDetails(req);

      res.status(201).json({
        status: 'success',
        id,
        message: 'Job Order Amendment Updated successfully',
        data: allAmendments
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

  const data = await JobOrderAmendment.getAllSearch(dataFilter, req);
  console.log("data:", data);
  return data;
}

const deleteItem = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      let userId = req.user.id;
      const oldItems = await JobOrderAmendmentItems.getById(id, req);
      console.log(oldItems);
      const oldParent = await JobOrderAmendment.getById(oldItems.order_id, req);
      await JobOrderAmendmentItems.delete(id, req);

      res.status(200).json({ status: 'success', message: 'Job Order Amendment items deleted successfully' });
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