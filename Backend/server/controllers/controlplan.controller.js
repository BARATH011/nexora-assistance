const { promisify } = require('util');
const getConnection = require('../server');
const sql = require('mssql');
const { verifyToken } = require('../middleware/authJwt');
const ControlPlan = require('../models/ControlPlan');
const ControlPlanParameters = require('../models/ControlPlanParameters');
const ControlPlanSamplingTables = require('../models/ControlPlanSamplingTables');
const DocumentNumbering = require('../models/DocumentNumbering');
const BusinessPartner = require('../models/BusinessPartner');
const Employee = require('../models/Employee');

const document_type = "Control Plan";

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
        data.document_no = nextItem;
      }

      const id = await ControlPlan.create(data, req, transaction);

      // Insert control plan parameters
      if (data.parameters && data.parameters.length > 0) {
        await ControlPlanParameters.insertOrUpdateMultiple(id, data.parameters, userId, req, transaction);
      }

      // Insert sampling tables if exists
      if (data.sampling_tables && data.sampling_tables.length > 0) {
        await ControlPlanSamplingTables.insertOrUpdateMultiple(id, data.sampling_tables, userId, req, transaction);
      }

      if (id) {
        await DocumentNumbering.updateNextNo(4176, null, req, transaction);
      }

      await transaction.commit();
      console.log('Transaction committed successfully.');

      res.status(201).json({
        status: 'success',
        message: 'Control Plan created successfully',
        data: { id: id, document_no: data.document_no }
      });
    });
  } catch (error) {
    if (transaction) {
      await transaction.rollback();
      console.log('Transaction rolled back due to error.');
    }
    console.error('Error creating control plan:', error);
    return res.status(500).json({
      status: 'error',
      message: error.message || "Error creating control plan"
    });
  }
};

const getAll = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const controlPlans = await ControlPlan.getAll(req);
      console.log("controlPlans", controlPlans);

      res.status(200).json({ status: 'success', data: controlPlans });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const search = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const dataFilter = req.body;
      const data = await ControlPlan.getAllSearch(dataFilter, req);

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
      const controlPlan = await ControlPlan.getById(id, req);

      if (controlPlan) {
        controlPlan.supplier = await BusinessPartner.getById(controlPlan.supplier_id, req);
        const parameters = await ControlPlanParameters.getByControlPlanId(id, req);
        controlPlan.parameters = parameters;

        const samplingTables = await ControlPlanSamplingTables.getByControlPlanId(id, req);
        controlPlan.sampling_tables = samplingTables;

        if (controlPlan.prepared_by) {
          const preparedBy = await Employee.getById(controlPlan.prepared_by, req);
          controlPlan.preparedBy = preparedBy;
        }

        if (controlPlan.approved_by) {
          const approvedBy = await Employee.getById(controlPlan.approved_by, req);
          controlPlan.approvedBy = approvedBy;
        }

        res.status(200).json({ status: 'success', data: controlPlan });
      } else {
        res.status(404).json({ status: 'error', message: 'Control Plan not found' });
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

      await ControlPlan.update(id, data, req, transaction);
      
      if (data.parameters) {
        await ControlPlanParameters.insertOrUpdateMultiple(id, data.parameters, userId, req, transaction);
      }

      if (data.sampling_tables) {
        await ControlPlanSamplingTables.insertOrUpdateMultiple(id, data.sampling_tables, userId, req, transaction);
      }

      await transaction.commit();
      console.log('Transaction committed successfully.');
      const allControlPlans = await getAllSearchDetails(req);

      res.status(201).json({
        status: 'success',
        id,
        message: 'Control Plan Updated successfully',
        data: allControlPlans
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

  const data = await ControlPlan.getAllSearch(dataFilter, req);
  console.log("data:", data);
  return data;
}

const deleteItem = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      let userId = req.user.id;
      await ControlPlan.delete(id, req);

      res.status(200).json({ status: 'success', message: 'Control Plan deleted successfully' });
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
  update,
  deleteItem
}