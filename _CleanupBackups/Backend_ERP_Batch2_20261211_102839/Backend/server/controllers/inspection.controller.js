
const { promisify } = require('util');
const getConnection = require('../server');
const sql = require('mssql');
const { verifyToken } = require('../middleware/authJwt');
const Inspection = require('../models/Inspection');
const InspectionEntry = require('../models/InspectionEntry');
const InspectionResult = require('../models/InspectionResult');
const InspectionObservation = require('../models/InspectionObservation');
const InspectionSerialBatch = require('../models/InspectionSerialBatch');
const DocumentNumbering = require('../models/DocumentNumbering');

const document_type = "Inspections";

const create = async (req, res) => {
  let transaction;
  try {
    await verifyToken(req, res, async () => {
      const data = req.body;
      let userId = req.user.id;
      data.created_by = userId;
      console.log("Inspection data:", data);

      const pool = await getConnection(req);
      transaction = new sql.Transaction(pool);
      await transaction.begin();

      // Get next document number
      const nextItem = await DocumentNumbering.getByDocIdType(4176, null, req);
      if (nextItem) {
        data.document_no = nextItem;
      }

      const id = await Inspection.create(data, req, transaction);

      // Insert inspection entries
      if (data.inspectionEntries && data.inspectionEntries.length > 0) {
        await InspectionEntry.insertOrUpdateMultiple(id, data.inspectionEntries, userId, req, transaction);
      }

      // Insert inspection results
      if (data.inspectionResults && data.inspectionResults.length > 0) {
        await InspectionResult.insertOrUpdateMultiple(id, data.inspectionResults, userId, req, transaction);
      }

      // Insert observations
      if (data.observations && data.observations.length > 0) {
        await InspectionObservation.insertOrUpdateMultiple(id, data.observations, userId, req, transaction);
      }

      // Insert serial batch details
      if (data.serialBatchDetails && data.serialBatchDetails.length > 0) {
        await InspectionSerialBatch.insertOrUpdateMultiple(id, data.serialBatchDetails, userId, req, transaction);
      }

      if (id) {
        await DocumentNumbering.updateNextNo(4176, null, req, transaction);
      }

      await transaction.commit();
      console.log('Inspection transaction committed successfully.');

      res.status(201).json({
        status: 'success',
        message: 'Inspection created successfully',
        data: { id: id, document_no: data.document_no }
      });
    });
  } catch (error) {
    if (transaction) {
      await transaction.rollback();
      console.log('Inspection transaction rolled back due to error.');
    }
    console.error('Error creating inspection:', error);
    return res.status(500).json({
      status: 'error',
      message: error.message || "Error creating inspection"
    });
  }
};

const getAll = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const inspections = await Inspection.getAll(req);
      res.status(200).json({ status: 'success', data: inspections });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const search = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const dataFilter = req.body;
      const data = await Inspection.getAllSearch(dataFilter, req);
      res.status(200).json({ status: 'success', data: data });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getById = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const inspection = await Inspection.getById(id, req);

      if (inspection) {
        // Get all related data
        inspection.inspectionEntries = await InspectionEntry.getByInspectionId(id, req);
        inspection.inspectionResults = await InspectionResult.getByInspectionId(id, req);
        inspection.observations = await InspectionObservation.getByInspectionId(id, req);
        inspection.serialBatchDetails = await InspectionSerialBatch.getByInspectionId(id, req);

        res.status(200).json({ status: 'success', data: inspection });
      } else {
        res.status(404).json({ status: 'error', message: 'Inspection not found' });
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

      await Inspection.update(id, data, req, transaction);

      // Update all related data
      if (data.inspectionEntries) {
        await InspectionEntry.insertOrUpdateMultiple(id, data.inspectionEntries, userId, req, transaction);
      }
      if (data.inspectionResults) {
        await InspectionResult.insertOrUpdateMultiple(id, data.inspectionResults, userId, req, transaction);
      }
      if (data.observations) {
        await InspectionObservation.insertOrUpdateMultiple(id, data.observations, userId, req, transaction);
      }
      if (data.serialBatchDetails) {
        await InspectionSerialBatch.insertOrUpdateMultiple(id, data.serialBatchDetails, userId, req, transaction);
      }

      await transaction.commit();
      console.log('Inspection update transaction committed successfully.');

      const updatedInspection = await Inspection.getById(id, req);
      res.status(200).json({
        status: 'success',
        message: 'Inspection updated successfully',
        data: updatedInspection
      });
    });
  } catch (error) {
    if (transaction) {
      await transaction.rollback();
      console.log('Inspection update transaction rolled back due to error.');
    }
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const deleteInspection  = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      await Inspection.delete(id, req);
      res.status(200).json({ status: 'success', message: 'Inspection deleted successfully' });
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
  deleteInspection 
};