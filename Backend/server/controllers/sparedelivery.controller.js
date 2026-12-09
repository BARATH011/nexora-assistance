const { verifyToken } = require('../middleware/authJwt');
const getConnection = require('../server');
const sql = require('mssql');

const SpareDelivery = require('../models/SpareDelivery');
const SpareDeliveryItems = require('../models/SpareDeliveryItems');
const Employee = require('../models/Employee');
const BusinessPartner = require('../models/BusinessPartner');
const BpProject = require('../models/BpProject');
const BPContactPerson = require('../models/BPContactPerson');
const CostCenter = require('../models/CostCenter');
const UomGroup = require('../models/UomGroup');
const Items = require('../models/Items');
const Files = require('../models/Files');
const Stocks = require('../models/Stocks');
const WareHouse = require('../models/WareHouse');
const BatchesSales = require('../models/BatchesSales');
const JournalEntry = require('../models/JournalEntry');
const JournalEntryAccounting = require('../models/JournalEntryAccounting');
const CompanyDetails = require('../models/CompanyDetails');
const BranchDetails = require('../models/BranchDetails');
const DocumentNumbering = require('../models/DocumentNumbering');
const SpareItems = require('../models/SpareItems');
const ServiceCall = require('../models/ServiceCall');
const Message = require('../models/Message');
const Notification = require('../models/Notification');
const User = require('../models/User');
const DocumentEditLog = require('../models/DocumentEditLog');
const { compareDocumentChanges, getISTDate } = require('../utils/documentAudit');

// ───── CHANGE THESE CONSTANTS TO MATCH YOUR APP ─────
// Set this document_id to whatever row you create for "Spare Delivery" in
// Settings > Document Numbering (same screen used for Spare Invoice's 8261).
const DOC_NUMBERING_ID = 8276;
const JOURNAL_ORIGIN = 'SPD';
// ─────────────────────────────────────────────────────
// item_groups_accounting.account_id type codes already used elsewhere in this
// file: 4 = Inventory, 5 = Cost of Goods Sold. 6 = InWarranty Expense Account
// (new — same per-item-group lookup, just a different account_id type).
const INWARRANTY_EXPENSE_ACCOUNTING_TYPE_ID = 28;

const document_type = "Spare Delivery";

const spareDeliveryAuditConfig = {
  parentFields: [
    { field: 'delivery_no', label: 'Delivery No' },
    { field: 'customer_id', label: 'Customer' },
    { field: 'name', label: 'Customer Name' },
    { field: 'branch_showroom_id', label: 'Branch' },
    { field: 'contact_person_id', label: 'Contact Person' },
    { field: 'delivery_date', label: 'Delivery Date' },
    { field: 'posting_date', label: 'Posting Date' },
    { field: 'delivery_mode', label: 'Delivery Mode' },
    { field: 'courier_name', label: 'Courier Name' },
    { field: 'courier_tracking_no', label: 'Courier Tracking No' },
    { field: 'employee_id', label: 'Employee' },
    { field: 'employee_name', label: 'Employee Name' },
    { field: 'received_by', label: 'Received By' },
    { field: 'status', label: 'Status' },
    { field: 'remarks', label: 'Remarks' }
  ],
  itemFields: []
};

// For every spare demand line on a service call, how much has already been
// delivered (across all non-cancelled Spare Deliveries) and how much is left.
const computeRemaining = async (service_call_id, req, transaction = null) => {
  const demandRows = await SpareItems.getByParentId(service_call_id, req, transaction);
  const deliveredRows = await SpareDeliveryItems.getDeliveredByServiceCallId(service_call_id, req, transaction);
  const deliveredMap = new Map(deliveredRows.map(r => [String(r.base_line_id), parseFloat(r.delivered_qty) || 0]));

  return demandRows
    .filter(d => d.item_no)
    .map(d => {
      const requested_qty = parseFloat(d.qty) || 0;
      const delivered_qty = deliveredMap.get(String(d.id)) || 0;
      const remaining_qty = Math.max(requested_qty - delivered_qty, 0);
      return { ...d, requested_qty, delivered_qty, remaining_qty };
    });
};

const getRemainingForServiceCall = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const rows = await computeRemaining(id, req);
      res.status(200).json({ status: 'success', data: rows });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// Rolls the service call's spare_delivery_status up from where every demand
// line now stands, after a delivery (or its cancellation) changes the totals.
// Returns the resulting status so callers (e.g. the delivery notification)
// don't have to recompute it.
const refreshServiceCallSpareStatus = async (service_call_id, userId, req, transaction) => {
  if (!service_call_id) return null;
  const rows = await computeRemaining(service_call_id, req, transaction);
  if (!rows.length) return null;

  const anyDelivered = rows.some(r => r.delivered_qty > 0);
  const allDelivered = rows.every(r => r.remaining_qty <= 0);

  const status = allDelivered ? 'Spares Delivered' : (anyDelivered ? 'Partially Delivered' : 'Pending');
  await ServiceCall.updateSpareDeliveryStatus(service_call_id, status, userId, req, transaction);
  return status;
};

// Notifies the engineer who physically carries the spares (delivery_mode
// 'Employee' only — a courier has no app user) and whoever created the
// originating service call, with the item(s) sent and the rolled-up status.
const sendSpareDeliveryNotification = async (delivery, items, spareDeliveryStatus, req, transaction) => {
  try {
    if (!delivery.service_call_id) return;
    const pool = await getConnection(req);
    const recipients = []; // { user_id }

    if (delivery.delivery_mode === 'Employee' && delivery.employee_id) {
      const request = transaction ? new sql.Request(transaction) : pool.request();
      const engResult = await request.input('emp_id', sql.Int, delivery.employee_id).query(`
        SELECT u.id as user_id
        FROM employee e
        INNER JOIN users u ON u.emp_id = e.id
        WHERE e.id = @emp_id AND u.is_active = 1
      `);
      if (engResult.recordset.length > 0) recipients.push(engResult.recordset[0].user_id);
    }

    const serviceCall = await ServiceCall.getById(delivery.service_call_id, req);
    if (serviceCall?.created_by) recipients.push(serviceCall.created_by);

    const uniqueRecipients = Array.from(new Set(recipients));
    if (uniqueRecipients.length === 0) return;

    const itemNames = (items || []).map(i => i.item_name || i.item_no).filter(Boolean).join(', ');
    const serviceCallNum = delivery.service_call_no || serviceCall?.service_call_num || '';
    const customer = serviceCall?.customer_id ? await BusinessPartner.getById(serviceCall.customer_id, req) : null;
    const customerCodeName = customer ? `${customer.code} - ${customer.name}` : (serviceCall?.customer_name || '');
    const bodyText = `Spare Delivery ${delivery.delivery_no || ''} delivered for ${customerCodeName} - Service Call ${serviceCallNum}: ${itemNames} (${spareDeliveryStatus || 'Delivered'}).`;

    for (const userId of uniqueRecipients) {
      await Message.insert({
        from_id: req.user?.id || 1,
        to_id: userId,
        subject: 'Spare Delivery Sent',
        message: bodyText,
        sender_type: 'User',
        message_type: 'Assignment',
        document_type: 'Spare Delivery',
        document_ids: String(delivery.id)
      }, req, transaction);
    }

    await Notification.sendMultiNotification(
      uniqueRecipients,
      { title: 'Spare Delivery Sent', body: bodyText },
      req
    );
  } catch (error) {
    console.error('Error sending spare delivery notification:', error);
    // Don't throw — notification failure shouldn't stop the transaction
  }
};

const getItemGroupAccountingId = async (item_id, accounting_type_id, req, transaction = null) => {
  const request = transaction ? new sql.Request(transaction) : new sql.Request();
  request.input('itemId', sql.Int, item_id);
  request.input('accountingTypeId', sql.Int, accounting_type_id);
  const result = await request.query(`
    SELECT TOP 1 iga.ca_account_id
    FROM items i
    INNER JOIN item_groups_accounting iga ON iga.item_group_id = i.item_group_id
    WHERE i.id = @itemId AND iga.account_id = @accountingTypeId
  `);
  return result.recordset[0]?.ca_account_id || null;
};

const create = async (req, res) => {
  let transaction;
  try {
    await verifyToken(req, res, async () => {
      const data = req.body;
      const userId = req.user.id;
      data.created_by = userId;

      const pool = await getConnection(req);
      transaction = new sql.Transaction(pool);
      await transaction.begin();

      // 1) Document number
      const nextItem = await DocumentNumbering.getByDocIdType(DOC_NUMBERING_ID, null, req);
      if (!nextItem) {
        await transaction.rollback();
        return res.status(201).json({
          status: 'error',
          message: `Document Numbering is not set up for Spare Delivery (document_id ${DOC_NUMBERING_ID}). ` +
            `Add it in Settings > Document Numbering before saving a delivery.`
        });
      }
      data.delivery_no = nextItem;

      // 2) Insert header
      const id = await SpareDelivery.create(data, req, transaction);

      // 3) Insert items
      await SpareDeliveryItems.insertMultiple(id, data.items || [], userId, req, transaction);

      // 3b) Any demand line that's now fully delivered (cumulative across all
      // deliveries) gets its own spare_items row flagged Despatched.
      if (data.service_call_id) {
        const remaining = await computeRemaining(data.service_call_id, req, transaction);
        for (const line of remaining) {
          if (line.delivered_qty > 0 && line.remaining_qty <= 0 && line.status !== 'Despatched') {
            await SpareItems.updateStatus(line.id, 'Despatched', userId, req, transaction);
          }
        }
      }

      // 4) Attachments
      if (id && data.attachments_list) {
        const attachmentIds = data.attachments_list.map(a => a.id);
        await Files.updateParentId('spare_delivery', id, attachmentIds, req, transaction);
      }

      // 5) Stock posting — a spare delivery always moves stock out
      const itemsToProcess = (data.items || []).filter(item => item.item_id && item.item_id !== '');

      let stockItemArr = [];
      if (itemsToProcess.length > 0) {
        const itemIds = itemsToProcess.map(item => item.item_id);
        const stockWhereConditions = itemsToProcess
          .map(i => `(s.item_id = ${i.item_id} AND s.warehouse_id = ${i.warehouse_id})`)
          .join(' OR ');

        const sqlQuery = `
          WITH RankedStocks AS (
            SELECT s.item_id, s.warehouse_id, s.item_cost,
                   ROW_NUMBER() OVER (PARTITION BY s.item_id, s.warehouse_id ORDER BY s.created_at DESC) AS rn
            FROM stocks s
            WHERE s.item_cost IS NOT NULL
              AND (${stockWhereConditions})
          ),
          InventoryItems AS (
            SELECT id,
                   CASE WHEN item_listed IS NOT NULL AND item_listed LIKE '%1%' THEN 1 ELSE 0 END AS is_inventory
            FROM items
            WHERE id IN (${itemIds.join(',')})
          )
          SELECT rs.item_id, rs.warehouse_id, rs.item_cost, ii.is_inventory
          FROM RankedStocks rs
          INNER JOIN InventoryItems ii ON rs.item_id = ii.id
          WHERE ii.is_inventory = 1 AND rs.rn = 1
        `;

        const result = await new sql.Request(transaction).query(sqlQuery);
        const stockPriceMap = {};
        result.recordset.forEach(row => {
          stockPriceMap[`${row.item_id}_${row.warehouse_id}`] = row.item_cost;
        });

        const documentNo = data.delivery_no || `SPD-${id}`;

        stockItemArr = itemsToProcess
          .filter(item => stockPriceMap.hasOwnProperty(`${item.item_id}_${item.warehouse_id}`))
          .map(item => ({
            bp_id: data.customer_id,
            bp_name: data.name,
            item_id: item.item_id,
            warehouse_id: item.warehouse_id,
            bin_id: item.bin_id || null,
            document_date: data.delivery_date || data.posting_date || new Date(),
            document_due_date: data.delivery_date || data.posting_date || new Date(),
            posting_date: data.posting_date || new Date(),
            document_type: 'spare_delivery',
            document_id: id,
            document_no: documentNo,
            out_qty: parseFloat(item.quantity) || 0,
            stock_price: stockPriceMap[`${item.item_id}_${item.warehouse_id}`] || 0,
            created_by: userId
          }));

        if (stockItemArr.length > 0) {
          await Stocks.insertMultiple(stockItemArr, userId, req, transaction);
        }
      }

      // 6) Journal — cost of goods out. In-warranty lines debit the item's
      //    InWarranty Expense Account instead of COGS; both are looked up per
      //    item group, fetched the same way as the existing Inventory/COGS
      //    lookups (just a different account_id type: 6 vs 5).
      const isInWarranty = (item) => String(item.warranty_type) === '1';
      const inWarrantyItemIds = new Set(
        (data.items || []).filter(isInWarranty).map(i => String(i.item_id))
      );

      const inventoryMap = new Map();
      for (const s of stockItemArr) {
        const lineCost = (parseFloat(s.out_qty) || 0) * (parseFloat(s.stock_price) || 0);
        if (!lineCost) continue;

        const inventoryAccId = await getItemGroupAccountingId(s.item_id, 4, req, transaction);
        const isInWarrantyLine = inWarrantyItemIds.has(String(s.item_id));
        const debitAccId = isInWarrantyLine
          ? await getItemGroupAccountingId(s.item_id, INWARRANTY_EXPENSE_ACCOUNTING_TYPE_ID, req, transaction)
          : await getItemGroupAccountingId(s.item_id, 5, req, transaction);

        if (!inventoryAccId || !debitAccId) {
          await transaction.rollback();
          return res.status(201).json({
            status: 'error',
            message: isInWarrantyLine
              ? `Inventory / InWarranty Expense G/L account not set for item id ${s.item_id}.`
              : `Inventory / COGS G/L account not set for item id ${s.item_id}.`
          });
        }

        const addLine = (key, accId, side, remarks) => {
          if (!inventoryMap.has(key)) {
            inventoryMap.set(key, {
              gl_account_id: accId, debit: null, credit: null,
              tax_amount: 0, gross_value: 0, bas_amount: 0,
              remarks, created_by: userId, control_account_id: accId, _sum: 0
            });
          }
          const e = inventoryMap.get(key);
          e._sum += lineCost;
          e[side] = e._sum;
          e.gross_value = e._sum;
          e.bas_amount = e._sum;
        };
        addLine(`d_${debitAccId}`, debitAccId, 'debit', isInWarrantyLine ? 'spare-inwarranty' : 'spare-cogs');
        addLine(`c_${inventoryAccId}`, inventoryAccId, 'credit', 'spare-inventory');
      }
      const accounting = Array.from(inventoryMap.values()).map(({ _sum, ...line }) => line);

      if (accounting.length > 0) {
        const sumCredit = accounting.reduce((s, i) => s + (Number(i.credit) || 0), 0);
        const sumDebit = accounting.reduce((s, i) => s + (Number(i.debit) || 0), 0);

        if (Math.abs(sumCredit - sumDebit) >= 0.01) {
          await transaction.rollback();
          return res.status(201).json({
            status: 'error',
            message: `Journal entry unbalanced. Credits (${sumCredit.toFixed(3)}) ≠ Debits (${sumDebit.toFixed(3)}).`
          });
        }

        const next_journal = await JournalEntry.getLastItem(req);
        const next_journal_no = next_journal ? parseInt(next_journal.journal_no) + 1 : 1;

        const journalData = {
          journal_no: next_journal_no,
          posting_date: data.posting_date || new Date(),
          due_date: data.delivery_date || new Date(),
          document_date: data.posting_date || new Date(),
          remarks: `Spare Delivery - ${data.delivery_no}`,
          origin: JOURNAL_ORIGIN,
          origin_no: id,
          trans_no: '',
          trans_code: '',
          bp_project_id: data.bp_project_id,
          is_active: 1,
          ref1: `Journal-Spare Delivery - ${data.delivery_no}`,
          ref2: '', ref3: '',
          total_amount: sumDebit,
          created_by: userId,
          updated_by: userId,
          accounting
        };

        const journalId = await JournalEntry.create(journalData, req, transaction);
        if (journalId) {
          await JournalEntryAccounting.insertMultiple(journalId, accounting, userId, req, transaction);
          await SpareDelivery.updateJournalId(id, journalId, userId, req, transaction);
        }
      } else {
        console.log(`Skipping journal entry for Spare Delivery #${id} - no costed stock lines.`);
      }

      // Roll the originating service call's spare fulfillment status up
      let spareDeliveryStatus = null;
      if (data.service_call_id) {
        spareDeliveryStatus = await refreshServiceCallSpareStatus(data.service_call_id, userId, req, transaction);
      }

      // Only move the call back to Open once every spare line on it has been Despatched
      if (data.service_call_id && data.service_call_no) {
        const spareItems = await SpareItems.getByParentId(data.service_call_id, req, transaction);
        const allDespatched = spareItems.length > 0 && spareItems.every(item => item.status === 'Despatched');
        if (allDespatched) {
          await ServiceCall.updateParentStatusByCallNum(data.service_call_no, 'Open', userId, req, transaction);
        }
      }

      if (id) {
        //await DocumentNumbering.updateNextNo(40, data.branch_id, req, transaction);
        await DocumentNumbering.updateNextNo(DOC_NUMBERING_ID, null, req, transaction);
      }

      await transaction.commit();

      await sendSpareDeliveryNotification(
        {
          id,
          delivery_no: data.delivery_no,
          service_call_id: data.service_call_id,
          service_call_no: data.service_call_no,
          delivery_mode: data.delivery_mode,
          employee_id: data.employee_id
        },
        data.items || [],
        spareDeliveryStatus,
        req,
        null
      );

      res.status(200).json({ status: 'success', message: 'Spare Delivery created successfully', data: { id } });
    });
  } catch (error) {
    if (transaction) await transaction.rollback();
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const update = async (req, res) => {
  // Items and stock are fixed once a delivery is posted — this only updates
  // header-level fields (status, courier/employee details, remarks).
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

      const oldParent = await SpareDelivery.getById(id, req);

      await SpareDelivery.update(id, data, req, transaction);

      const changes = await compareDocumentChanges(oldParent, [], data, [], {
        ...spareDeliveryAuditConfig,
        deletedItemIds: []
      });

      if (changes.length > 0) {
        const updatedAt = getISTDate();
        const u = await User.getById(userId, req);
        await transaction.request()
          .input('document_type', sql.NVarChar(100), document_type)
          .input('document_no', sql.NVarChar(100), oldParent.delivery_no)
          .input('updated_date', sql.Date, updatedAt)
          .input('updated_time', sql.Time, updatedAt)
          .input('updated_by', sql.NVarChar(150), u?.name || '')
          .input('user_id', sql.Int, userId)
          .input('change_message', sql.NVarChar(sql.MAX), changes.join('; '))
          .query(`
            INSERT INTO document_edit_log
              (document_type, document_no, updated_date, updated_time, updated_by, user_id, change_message)
            VALUES
              (@document_type, @document_no, @updated_date, @updated_time, @updated_by, @user_id, @change_message)
          `);
      }

      await transaction.commit();
      res.status(200).json({ status: 'success', message: 'Spare Delivery updated successfully' });
    });
  } catch (error) {
    if (transaction) await transaction.rollback();
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getAll = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const rows = await SpareDelivery.getAll(req);
      res.status(200).json({ status: 'success', data: rows });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getById = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const header = await SpareDelivery.getById(id, req);
      if (!header) return res.status(404).json({ status: 'error', message: 'Spare Delivery not found' });

      const buyer = await Employee.getById(header.sales_emp_id, req);
      const owner = await Employee.getById(header.owner_id, req);
      const customer = await BusinessPartner.getById(header.customer_id, req);
      const contactPersons = await BPContactPerson.getByBpId(header.customer_id, req);
      customer.contactPersons = contactPersons;
      const bp_project = await BpProject.getById(header.bp_project_id, req);

      header.buyer = buyer;
      header.owner = owner || { last_name: '', first_name: '' };
      header.customer = customer;
      header.bp_project = bp_project;

      header.items = await SpareDeliveryItems.getByDeliveryId(id, req);

      // Attach each line's already-selected batches (manage_itemby_id == 3)
      const batchRows = await BatchesSales.getByBaseId('spare_delivery', id, req);
      header.items.forEach(item => {
        const selectedSerialBatch = batchRows.filter(b => String(b.base_line_id) === String(item.id));
        if (selectedSerialBatch.length) {
          item.batches_setup = { selectedSerialBatch };
        }
      });

      header.attachments_list = await Files.getByParentId('spare_delivery', id, req);
      header.company = await CompanyDetails.getById(1, req);

      const journal_entry = await JournalEntry.getById(header.journal_id, req);
      header.journal_no = journal_entry?.ref1 || '';

      res.status(200).json({ status: 'success', data: header });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getNextItem = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const last = await SpareDelivery.getLastItem(req);
      res.status(200).json({ status: 'success', data: last?.delivery_no || null });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getDropdownData = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const sales_emp_list = await Employee.getAllDropDown(req);
      const cost_center_list = await CostCenter.getAllDropDown(req);
      const uom_group_list = await UomGroup.getAllDropDown(req);
      const item_list = await Items.getAllDropDown(req);
      const warehouse_list = await WareHouse.getAllDropDown(req);
      const branchshowroom_list = await BranchDetails.getAllDropDown(req);
      const engineer_list = await Employee.getServiceEngineersDropDown
        ? await Employee.getServiceEngineersDropDown(req)
        : [];

      res.status(200).json({
        status: 'success',
        data: { warehouse_list, sales_emp_list, cost_center_list, uom_group_list, item_list, engineer_list, branchshowroom_list }
      });
    });
  } catch (error) {
    return res.status(401).json({ status: 'error', message: 'Unauthorized', error: error.message });
  }
};

const search = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const data = await SpareDelivery.getAllSearch(req.body, req);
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
      const header = await SpareDelivery.getSearchDocumentNo(document_no, req);
      if (header) {
        header.owner = await Employee.getById(header.owner_id, req);
        const customer = await BusinessPartner.getById(header.customer_id, req);
        customer.contactPersons = await BPContactPerson.getByBpId(header.customer_id, req);
        header.customer = customer;
        header.items = await SpareDeliveryItems.getByDeliveryId(header.id, req);
      }
      res.status(200).json({ status: 'success', data: header });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getBySelectedId = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const body = req.body;
      let ids;
      if (Array.isArray(body)) ids = body;
      else if (body && typeof body === 'object' && body.id !== undefined) ids = [body.id];
      else if (typeof body === 'number' || typeof body === 'string') ids = [body];
      else ids = [];

      ids = ids.filter(id => id !== null && id !== undefined && id !== '' && !isNaN(id));
      if (!ids.length) return res.status(400).json({ status: 'error', message: 'No delivery id provided' });

      const parent_id = ids[0];
      const header = await SpareDelivery.getById(parent_id, req);
      if (header) {
        header.items = await SpareDeliveryItems.getByDeliveryId(parent_id, req);
        const customer = await BusinessPartner.getById(header.customer_id, req);
        customer.contactPersons = await BPContactPerson.getByBpId(header.customer_id, req);
        header.customer = customer;
      }
      res.status(200).json({ status: 'success', data: header });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getByCustomerId = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const rows = await SpareDelivery.getByCustomerId(id, req);
      res.status(200).json({ status: 'success', data: rows });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const cancelEntry = async (req, res) => {
  let transaction;
  try {
    await verifyToken(req, res, async () => {
      if (!req.body?.comment?.trim()) {
        return res.status(400).json({ status: 'error', message: 'Please enter a reason for cancellation.' });
      }

      const { id } = req.params;
      const userId = req.user.id;
      const pool = await getConnection(req);
      transaction = new sql.Transaction(pool);
      await transaction.begin();

      const delivery = await SpareDelivery.getById(id, req);

      if (delivery) {
        const items = await SpareDeliveryItems.getByDeliveryId(id, req);

        // Reverse stock
        if (items.length > 0) {
          const originalStockRows = await Stocks.getByDocId(id, 'spare_delivery', req, transaction);

          const stockItemArr = items.filter(i => i.item_id).map(item => {
            const original = originalStockRows?.find(
              s => s.item_id === item.item_id && Number(s.out_qty) > 0
            );
            return {
              bp_id: delivery.customer_id,
              bp_name: delivery.name,
              item_id: item.item_id,
              warehouse_id: item.warehouse_id,
              document_date: delivery.delivery_date,
              document_due_date: delivery.delivery_date,
              posting_date: delivery.posting_date,
              document_type: 'spare_delivery',
              document_id: id,
              document_no: delivery.delivery_no,
              in_qty: item.quantity,
              stock_price: original ? original.stock_price : item.item_cost,
              created_by: userId
            };
          });

          if (stockItemArr.length > 0) {
            await Stocks.insertMultiple(stockItemArr, userId, req, transaction);
          }
        }

        // Reverse journal
        const journalId = delivery.journal_id;
        if (journalId) {
          const accounting = await JournalEntryAccounting.getByParentId(journalId, req);

          const flip = (rows, fromField, toDebit) => rows.map(item => ({
            gl_account_id: item?.gl_account_id,
            debit: toDebit ? item[fromField] : null,
            credit: toDebit ? null : item[fromField],
            tax_amount: item.tax_amount,
            gross_value: Number(item?.gross_value),
            bas_amount: Number(item?.bas_amount),
            control_account_id: item.control_account_id,
            remarks: item.remarks,
            created_by: userId
          }));

          const reversalAccounting = [
            ...flip(accounting.filter(i => i.credit), 'credit', true),
            ...flip(accounting.filter(i => i.debit), 'debit', false)
          ];

          const sumCredit = reversalAccounting.reduce((s, i) => s + (Number(i.credit) || 0), 0);
          const sumDebit = reversalAccounting.reduce((s, i) => s + (Number(i.debit) || 0), 0);
          if (Math.abs(sumCredit - sumDebit) >= 0.01) {
            await transaction.rollback();
            return res.status(201).json({
              status: 'error',
              message: `Reversal journal unbalanced. Credits (${sumCredit.toFixed(2)}) ≠ Debits (${sumDebit.toFixed(2)}).`
            });
          }

          // Append the reversal lines to the SAME journal — no new journal_entry
          // row — so the journal shows the original lines followed by the reversal.
          await JournalEntryAccounting.insertMultiple(journalId, reversalAccounting, userId, req, transaction);

          const totalResult = await new sql.Request(transaction)
            .input('journal_id', sql.Int, journalId)
            .query(`SELECT SUM(debit) AS total_debit FROM journal_entry_accounting WHERE journal_id = @journal_id`);
          const newTotal = totalResult.recordset[0]?.total_debit || 0;

          await new sql.Request(transaction)
            .input('journal_id', sql.Int, journalId)
            .input('total_amount', sql.Decimal(18, 3), newTotal)
            .input('updated_by', sql.Int, userId)
            .query(`
              UPDATE journal_entry
              SET total_amount = @total_amount, updated_by = @updated_by
              WHERE id = @journal_id
            `);
        }
      }

      await SpareDelivery.cancelEntry(id, userId, req, transaction);

      // Cancelling drops this delivery out of the delivered tally — re-roll the status
      if (delivery?.service_call_id) {
        await refreshServiceCallSpareStatus(delivery.service_call_id, userId, req, transaction);
      }

      // The spares are no longer delivered, so the call is back to awaiting them
      if (delivery?.service_call_no) {
        await ServiceCall.updateParentStatusByCallNum(delivery.service_call_no, 'Spare Requested', userId, req, transaction);
      }

      await transaction.commit();

      res.status(200).json({ status: 'success', message: 'Spare Delivery cancelled successfully' });
    });
  } catch (error) {
    if (transaction) await transaction.rollback();
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const closeEntry = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const userId = req.user.id;
      await SpareDelivery.closeEntry(id, userId, req);
      res.status(200).json({ status: 'success', message: 'Spare Delivery closed successfully' });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getLogByParentId = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const row = await SpareDelivery.getById(id, req);
      if (!row) return res.status(404).json({ status: 'error', message: 'Spare Delivery not found' });

      const logs = await DocumentEditLog.getByTypeAndDocNo(document_type, row.delivery_no, req);
      res.status(200).json({ status: 'success', data: logs });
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
  getNextItem,
  getDropdownData,
  search,
  searchDocumentNo,
  getBySelectedId,
  getByCustomerId,
  getRemainingForServiceCall,
  cancelEntry,
  closeEntry,
  getLogByParentId
};
