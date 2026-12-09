const getConnection = require('../server');
const { verifyToken } = require('../middleware/authJwt');
const sql = require('mssql');
const { customAlphabet } = require('nanoid');
const { ID_LENGTH, ID_ALPHABET } = require('../config');
const nanoid = customAlphabet(ID_ALPHABET, ID_LENGTH);

const LandedCost = require('../models/LandedCost');
const LandedCostItems = require('../models/LandedCostItems');
const LandedCostCost = require('../models/LandedCostCost');
const BusinessPartner = require('../models/BusinessPartner');
const PaymentTerm = require('../models/PaymentTerm');
const BpProject = require('../models/BpProject');
const BPContactPerson = require('../models/BPContactPerson');
const Employee = require('../models/Employee');
const UsersBranch = require('../models/UsersBranch');
const DocumentNumbering = require('../models/DocumentNumbering');
const Currency = require('../models/Currency');
const MenuSettings = require('../models/MenuSettings');

const DOCUMENT_TYPE_ID = 8219;
const document_type    = 'Landed Costs';

// ─── Helper ─────────────────────────────────────────────────────────────────────────
const getAllSearchDetails = async (req) => {
  const now = new Date();
  now.setMonth(now.getMonth() - 1);
  const startDate = now.toISOString().slice(0, 10);
  const filter = {
    search: '', startDate,
    endDate: new Date().toISOString().slice(0, 10),
    status: 'All', currentPage: 1, totalPage: 1,
  };
  return await LandedCost.getAllSearch(filter, req);
};

// ─── CREATE ─────────────────────────────────────────────────────────────────────────
const create = async (req, res) => {
  let transaction;
  try {
    await verifyToken(req, res, async () => {
      const data   = req.body;
      const userId = req.user.id;
      data.created_by = userId;

      // Safely get menu settings for document numbering
      let menuSettings = null;
      try {
        menuSettings = await MenuSettings.getIdByName(document_type, req);
      } catch (e) {
        console.warn('MenuSettings not found for Landed Costs — doc numbering skipped:', e.message);
      }

      // Get next document number
      const nextNo = await DocumentNumbering.getByDocIdType(menuSettings, null, req);
      if (nextNo) data.landcost_no = nextNo;

      const pool = await getConnection(req);
      transaction = new sql.Transaction(pool);
      await transaction.begin();

      // Insert header
      const id = await LandedCost.create(data, req, transaction);

      if (id) {
        // ── Items: filter out blank/empty rows ──────────────────────────
        const validItems = (data.items || []).filter(
          (item) => item.item_id && item.item_id !== ''
        );
        if (validItems.length > 0) {
          await LandedCostItems.insertMultiple(id, validItems, userId, req, transaction);
        }

        // ── Costs: Angular sends model.costs (NOT fixed_costs) ──────────
        const validCosts = (data.costs || []).filter(
          (cost) => cost.landed_cost_id
        );
        if (validCosts.length > 0) {
          await LandedCostCost.insertMultiple(id, validCosts, 'fixed', userId, req, transaction);
        }
      }

      // Update document numbering counter after successful insert
      await DocumentNumbering.updateNextNo(menuSettings, null, req, transaction);

      await transaction.commit();
      const result = await getAllSearchDetails(req);
      res.status(200).json({ status: 'success', message: 'Landed Cost created successfully', data: result });
    });
  } catch (error) {
    if (transaction) {
      await transaction.rollback();
      console.log('Transaction rolled back due to error.');
    }
    console.error('Error creating landed cost:', error);
    return res.status(500).json({ status: 'error', message: error.message });
  }
};

// ─── UPDATE ─────────────────────────────────────────────────────────────────────────
const update = async (req, res) => {
  let transaction;
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const data = req.body;
      const userId = req.user.id;

      const pool = await getConnection(req);
      transaction = new sql.Transaction(pool);
      await transaction.begin();

      // Update header
      await LandedCost.update(id, data, userId, req, transaction);

      // Remove all child rows then re-insert
      await LandedCostItems.deleteByParentId(id, userId, req, transaction);
      await LandedCostCost.deleteByParentId(id, userId, req, transaction);

      // ── Items: filter out blank/empty rows ──────────────────────────
      const validItems = (data.items || []).filter(
        (item) => item.item_id && item.item_id !== ''
      );
      if (validItems.length > 0) {
        await LandedCostItems.insertMultiple(id, validItems, userId, req, transaction);
      }

      // ── Costs: Angular sends model.costs (NOT fixed_costs) ──────────
      const validCosts = (data.costs || []).filter(
        (cost) => cost.landed_cost_id
      );
      if (validCosts.length > 0) {
        await LandedCostCost.insertMultiple(id, validCosts, 'fixed', userId, req, transaction);
      }

      await transaction.commit();
      const result = await getAllSearchDetails(req);
      res.status(200).json({ status: 'success', message: 'Landed Cost updated successfully', data: result });
    });
  } catch (error) {
    if (transaction) {
      await transaction.rollback();
      console.log('Transaction rolled back due to error.');
    }
    return res.status(401).json({ status: 'error', message: "Unauthorized" });
  }
};

// ─── GET ALL ─────────────────────────────────────────────────────────────────────────
const getAll = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const records = await LandedCost.getAll(req);
      res.status(200).json({ status: 'success', data: records });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getlanded_costs = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const records = await LandedCost.getlanded_costs(req);
      res.status(200).json({ status: 'success', data: records });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// ─── GET BY ID ───────────────────────────────────────────────────────────────────────
const getById = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;

      const [header, items, costs] = await Promise.all([
        LandedCost.getById(id, req),
        LandedCostItems.getByParentId(id, req),
        LandedCostCost.getByParentId(id, req),
      ]);

      if (!header) {
        return res.status(404).json({ status: 'error', message: 'Landed Cost not found' });
      }

      if (header.vendor_id) {
        header.vendor = await BusinessPartner.getById(header.vendor_id, req);
      }
      if (header.owner_id) {
        header.owner = await Employee.getById(header.owner_id, req);
      }

      header.items = items;
      // Return as model.costs so Angular binds correctly
      header.costs = costs;

      res.status(200).json({ status: 'success', data: header });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// ─── SEARCH ──────────────────────────────────────────────────────────────────────────
const search = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const filter = req.body;
      const data = await LandedCost.getAllSearch(filter, req);
      res.status(200).json({ status: 'success', data });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const searchDocumentNo = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { document_no } = req.body;
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('document_no', sql.NVarChar, document_no)
        .query(`SELECT A.id, A.landcost_no, A.status,
            FORMAT(A.posting_date, 'yyyy-MM-dd') AS posting_date,
            BP.name AS vendor_name
          FROM landcosts AS A
          LEFT JOIN business_partners AS BP ON BP.id = A.vendor_id
          WHERE A.landcost_no = @document_no`);
      res.status(200).json({ status: 'success', data: result.recordset[0] });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// ─── DELETE ──────────────────────────────────────────────────────────────────────────
const deleteP = async (req, res) => {
  let transaction;
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const userId = req.user.id;

      const pool = await getConnection(req);
      transaction = new sql.Transaction(pool);
      await transaction.begin();

      await LandedCostItems.deleteByParentId(id, userId, req, transaction);
      await LandedCostCost.deleteByParentId(id, userId, req, transaction);
      await LandedCost.deleteById(id, userId, req, transaction);

      await transaction.commit();
      const result = await getAllSearchDetails(req);
      res.status(200).json({ status: 'success', message: 'Landed Cost deleted successfully', data: result });
    });
  } catch (error) {
    if (transaction) {
      await transaction.rollback();
      console.log('Transaction rolled back due to error.');
    }
    return res.status(401).json({ status: 'error', message: "Unauthorized" });
  }
};

const deleteItem = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const userId = req.user.id;
      await LandedCostItems.deleteById(id, userId, req, null);
      res.status(200).json({ status: 'success', message: 'Item deleted successfully' });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const cancelEntry = async (req, res) => {
  let transaction;
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const userId = req.user.id;

      const pool = await getConnection(req);
      transaction = new sql.Transaction(pool);
      await transaction.begin();

      await LandedCost.cancelEntry(id, userId, req, transaction);

      await transaction.commit();
      const result = await getAllSearchDetails(req);
      res.status(200).json({ status: 'success', message: 'Landed Cost cancelled successfully', data: result });
    });
  } catch (error) {
    if (transaction) {
      await transaction.rollback();
      console.log('Transaction rolled back due to error.');
    }
    return res.status(401).json({ status: 'error', message: "Unauthorized" });
  }
};

const getNextItem = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const nextItem = await DocumentNumbering.getByDocIdType(DOCUMENT_TYPE_ID, null, req);
      const lastItem = await LandedCost.getLastItem(req);
      res.status(200).json({ status: 'success', data: { next: nextItem, last: lastItem } });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getFirstLastNextPrevDocumentNo = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { document_id } = req.body;
      const data = await LandedCost.getFirstLastNextPrevDocumentNo(document_id, req);
      res.status(200).json({ status: 'success', data });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getDropdownData = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const pool = await getConnection(req);
      const [currencies, paymentTerms, branches, allocationByList, landedCostsList] = await Promise.all([
        pool.request().query(`SELECT id, name, code FROM currencies WHERE is_active = 1`),
        pool.request().query(`SELECT id, name FROM payment_terms WHERE is_active = 1`),
        pool.request().query(`SELECT id, branch_name AS name FROM branch WHERE is_active = 1`),
        pool.request().query(`SELECT id, name FROM allocation_by_options WHERE is_active = 1`),
        pool.request().query(`SELECT id, name, description FROM landed_costs_master WHERE is_active = 1`),
      ]);
      res.status(200).json({
        status: 'success',
        data: {
          currency_list: currencies.recordset,
          payment_terms_list: paymentTerms.recordset,
          branch_list: branches.recordset,
          allocation_by_list: allocationByList.recordset,
          landed_costs_list: landedCostsList.recordset,
          currency_type_list: ['Local Currency', 'Foreign Currency', 'System Currency'],
        },
      });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getBySelectedId = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { ids } = req.body;
      if (!ids || !ids.length) {
        return res.status(200).json({ status: 'success', data: [] });
      }
      const pool = await getConnection(req);
      const request = pool.request();
      const placeholders = ids.map((_, i) => `@id${i}`).join(', ');
      ids.forEach((id, i) => request.input(`id${i}`, sql.Int, id));
      const result = await request.query(
        `SELECT A.id, A.landcost_no, A.status,
            FORMAT(A.posting_date, 'yyyy-MM-dd') AS posting_date,
            A.total, BP.name AS vendor_name
          FROM landcosts AS A
          LEFT JOIN business_partners AS BP ON BP.id = A.vendor_id
          WHERE A.id IN (${placeholders}) ORDER BY A.id`
      );
      res.status(200).json({ status: 'success', data: result.recordset });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getByVendorId = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('vendor_id', sql.Int, id)
        .query(`SELECT A.id, A.landcost_no, A.status,
            FORMAT(A.posting_date, 'yyyy-MM-dd') AS posting_date,
            A.total
          FROM landcosts AS A
          WHERE A.vendor_id = @vendor_id AND A.is_active = 1
          ORDER BY A.id DESC`);
      res.status(200).json({ status: 'success', data: result.recordset });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

module.exports = {
  create,
  update,
  getAll,
  getById,
  search,
  searchDocumentNo,
  deleteP,
  deleteItem,
  cancelEntry,
  getNextItem,
  getFirstLastNextPrevDocumentNo,
  getDropdownData,
  getBySelectedId,
  getByVendorId,
  getlanded_costs,
};