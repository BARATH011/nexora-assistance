const { promisify } = require('util');
const getConnection = require('../server');
const sql = require('mssql');
const { verifyToken } = require('../middleware/authJwt');
const CrmActivity = require('../models/CrmActivity');
const CrmActivityGeneral = require('../models/CrmActivityGeneral');
const CrmActivityLinkedDoc = require('../models/CrmActivityLinkedDoc');
const CrmActivityContent = require('../models/CrmActivityContent');
const DocumentNumbering = require('../models/DocumentNumbering');
const BusinessPartner = require('../models/BusinessPartner');
const Employee = require('../models/Employee');

const document_type = "CRM Activity";

const create = async (req, res) => {
  let transaction;
  try {
    await verifyToken(req, res, async () => {
      const data = req.body;
      let userId = req.user.id;
      data.created_by = userId;
      console.log("CRM Activity data:", data);

      const pool = await getConnection(req);
      transaction = new sql.Transaction(pool);
      await transaction.begin();

      // Get next document number
      const nextItem = await DocumentNumbering.getByDocIdType(9999, null, req); // Use appropriate doc type ID
      if (nextItem) {
        data.document_no = nextItem;
      }

      const id = await CrmActivity.create(data, req, transaction);

      // Insert general details
      if (data.general && data.general.length > 0) {
        await CrmActivityGeneral.insertOrUpdateMultiple(id, data.general, userId, req, transaction);
      }

      // Insert linked documents
      if (data.linked_document && data.linked_document.length > 0) {
        await CrmActivityLinkedDoc.insertOrUpdateMultiple(id, data.linked_document, userId, req, transaction);
      }

      // Insert content
      if (data.content && data.content.length > 0) {
        await CrmActivityContent.insertOrUpdateMultiple(id, data.content, userId, req, transaction);
      }

      if (id) {
        await DocumentNumbering.updateNextNo(9999, null, req, transaction);
      }

      await transaction.commit();
      console.log('Transaction committed successfully.');

      res.status(201).json({
        status: 'success',
        message: 'CRM Activity created successfully',
        data: { id: id, document_no: data.document_no }
      });
    });
  } catch (error) {
    if (transaction) {
      await transaction.rollback();
      console.log('Transaction rolled back due to error.');
    }
    console.error('Error creating CRM Activity:', error);
    return res.status(500).json({
      status: 'error',
      message: error.message || "Error creating CRM Activity"
    });
  }
};

const getAll = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const crmActivities = await CrmActivity.getAll(req);
      console.log("CRM Activities", crmActivities);

      res.status(200).json({ status: 'success', data: crmActivities });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const search = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const dataFilter = req.body;
      const data = await CrmActivity.getAllSearch(dataFilter, req);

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
      const crmActivity = await CrmActivity.getById(id, req);

      if (crmActivity) {
        // Get business partner details
        if (crmActivity.bp_code_id) {
          const businessPartner = await BusinessPartner.getById(crmActivity.bp_code_id, req);
          crmActivity.business_partner = businessPartner;
        }

        // Get assigned to details
        if (crmActivity.assigned_to_id) {
          const assignedTo = await Employee.getById(crmActivity.assigned_to_id, req);
          crmActivity.assigned_to = assignedTo;
        }

        // Get assigned by details
        if (crmActivity.assigned_by_id) {
          const assignedBy = await Employee.getById(crmActivity.assigned_by_id, req);
          crmActivity.assigned_by = assignedBy;
        }

        // Get contact person details
        if (crmActivity.contact_person) {
          const contactPerson = await BusinessPartner.getContactPersonById(crmActivity.contact_person, req);
          crmActivity.contact_person_detail = contactPerson;
        }

        // Get general details
        const generalDetails = await CrmActivityGeneral.getByActivityId(id, req);
        crmActivity.general = generalDetails;

        // Get linked documents
        const linkedDocuments = await CrmActivityLinkedDoc.getByActivityId(id, req);
        crmActivity.linked_document = linkedDocuments;

        // Get content
        const content = await CrmActivityContent.getByActivityId(id, req);
        crmActivity.content = content;

        res.status(200).json({ status: 'success', data: crmActivity });
      } else {
        res.status(404).json({ status: 'error', message: 'CRM Activity not found' });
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

      await CrmActivity.update(id, data, req, transaction);

      // Update general details
      if (data.general) {
        await CrmActivityGeneral.insertOrUpdateMultiple(id, data.general, userId, req, transaction);
      }

      // Update linked documents
      if (data.linked_document) {
        await CrmActivityLinkedDoc.insertOrUpdateMultiple(id, data.linked_document, userId, req, transaction);
      }

      // Update content
      if (data.content) {
        await CrmActivityContent.insertOrUpdateMultiple(id, data.content, userId, req, transaction);
      }

      await transaction.commit();
      console.log('Transaction committed successfully.');

      const allActivities = await getAllSearchDetails(req);

      res.status(200).json({
        status: 'success',
        id,
        message: 'CRM Activity updated successfully',
        data: allActivities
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

  const data = await CrmActivity.getAllSearch(dataFilter, req);
  console.log("data:", data);
  return data;
}

const deleteActivity = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      let userId = req.user.id;
      
      await CrmActivity.delete(id, req);
      await CrmActivityGeneral.deleteByActivityId(id, req);
      await CrmActivityLinkedDoc.deleteByActivityId(id, req);
      await CrmActivityContent.deleteByActivityId(id, req);

      res.status(200).json({ status: 'success', message: 'CRM Activity deleted successfully' });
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
  deleteActivity
}