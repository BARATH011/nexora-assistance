
const { promisify } = require('util');
const getConnection = require('../server');
const sql = require('mssql');
const { verifyToken } = require('../middleware/authJwt');
const InwardInspection = require('../models/InwardInspection');
const InwardInspectionItem = require('../models/InwardInspectionItem');
const InwardInspectionSerialBatch = require('../models/InwardInspectionSerialBatch');
const InwardInspectionObservation = require('../models/InwardInspectionObservation');
const InwardInspectionResult = require('../models/InwardInspectionResult');
const InwardInspectionItemInspection = require('../models/InwardInspectionItemInspection');
const InwardInspectionDebitNote = require('../models/InwardInspectionDebitNote');
const DocumentNumbering = require('../models/DocumentNumbering');

const document_type = "Inward Inspections";

const create = async (req, res) => {
  let transaction;
  try {
    await verifyToken(req, res, async () => {
      const data = req.body;
      let userId = req.user.id;
      data.created_by = userId;
      console.log("Inward Inspection data:", data);

      const pool = await getConnection(req);
      transaction = new sql.Transaction(pool);
      await transaction.begin();

      // Get next document number
      const nextItem = await DocumentNumbering.getByDocIdType(4176, null, req);
      if (nextItem) {
        data.document_no = nextItem;
      }

      const id = await InwardInspection.create(data, req, transaction);

      // Insert items
      if (data.items && data.items.length > 0) {
        await InwardInspectionItem.insertOrUpdateMultiple(id, data.items, userId, req, transaction);
      }

      // Insert serial batch details
      if (data.serialBatchDetails && data.serialBatchDetails.length > 0) {
        await InwardInspectionSerialBatch.insertOrUpdateMultiple(id, data.serialBatchDetails, userId, req, transaction);
      }

      // Insert observations
      if (data.observations && data.observations.length > 0) {
        await InwardInspectionObservation.insertOrUpdateMultiple(id, data.observations, userId, req, transaction);
      }

      // Insert inspection results
      if (data.inspectionResults && data.inspectionResults.length > 0) {
        await InwardInspectionResult.insertOrUpdateMultiple(id, data.inspectionResults, userId, req, transaction);
      }

      // Insert item inspections
      if (data.itemInspections && data.itemInspections.length > 0) {
        await InwardInspectionItemInspection.insertOrUpdateMultiple(id, data.itemInspections, userId, req, transaction);
      }

      // Insert debit note breakups
      if (data.debitNoteBreakups && data.debitNoteBreakups.length > 0) {
        await InwardInspectionDebitNote.insertOrUpdateMultiple(id, data.debitNoteBreakups, userId, req, transaction);
      }

      if (id) {
        await DocumentNumbering.updateNextNo(4176, null, req, transaction);
      }

      await transaction.commit();
      console.log('Inward Inspection transaction committed successfully.');

      res.status(201).json({
        status: 'success',
        message: 'Inward Inspection created successfully',
        data: { id: id, document_no: data.document_no }
      });
    });
  } catch (error) {
    if (transaction) {
      await transaction.rollback();
      console.log('Inward Inspection transaction rolled back due to error.');
    }
    console.error('Error creating inward inspection:', error);
    return res.status(500).json({
      status: 'error',
      message: error.message || "Error creating inward inspection"
    });
  }
};

const getAll = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const inspections = await InwardInspection.getAll(req);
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
      const data = await InwardInspection.getAllSearch(dataFilter, req);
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
      const inspection = await InwardInspection.getById(id, req);

      if (inspection) {
        // Get all related data
        inspection.items = await InwardInspectionItem.getByInspectionId(id, req);
        inspection.serialBatchDetails = await InwardInspectionSerialBatch.getByInspectionId(id, req);
        inspection.observations = await InwardInspectionObservation.getByInspectionId(id, req);
        inspection.inspectionResults = await InwardInspectionResult.getByInspectionId(id, req);
        inspection.itemInspections = await InwardInspectionItemInspection.getByInspectionId(id, req);
        inspection.debitNoteBreakups = await InwardInspectionDebitNote.getByInspectionId(id, req);

        res.status(200).json({ status: 'success', data: inspection });
      } else {
        res.status(404).json({ status: 'error', message: 'Inward Inspection not found' });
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

      await InwardInspection.update(id, data, req, transaction);

      // Update all related data
      if (data.items) {
        await InwardInspectionItem.insertOrUpdateMultiple(id, data.items, userId, req, transaction);
      }
      if (data.serialBatchDetails) {
        await InwardInspectionSerialBatch.insertOrUpdateMultiple(id, data.serialBatchDetails, userId, req, transaction);
      }
      if (data.observations) {
        await InwardInspectionObservation.insertOrUpdateMultiple(id, data.observations, userId, req, transaction);
      }
      if (data.inspectionResults) {
        await InwardInspectionResult.insertOrUpdateMultiple(id, data.inspectionResults, userId, req, transaction);
      }
      if (data.itemInspections) {
        await InwardInspectionItemInspection.insertOrUpdateMultiple(id, data.itemInspections, userId, req, transaction);
      }
      if (data.debitNoteBreakups) {
        await InwardInspectionDebitNote.insertOrUpdateMultiple(id, data.debitNoteBreakups, userId, req, transaction);
      }

      await transaction.commit();
      console.log('Inward Inspection update transaction committed successfully.');

      const updatedInspection = await InwardInspection.getById(id, req);
      res.status(200).json({
        status: 'success',
        message: 'Inward Inspection updated successfully',
        data: updatedInspection
      });
    });
  } catch (error) {
    if (transaction) {
      await transaction.rollback();
      console.log('Inward Inspection update transaction rolled back due to error.');
    }
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const deleteInspec = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      await InwardInspection.delete(id, req);
      res.status(200).json({ status: 'success', message: 'Inward Inspection deleted successfully' });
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
  deleteInspec
};