const { promisify } = require('util');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const getConnection = require('../server');
const { customAlphabet } = require('nanoid');
const { ID_LENGTH, ID_ALPHABET, HASH_SALT, COOKIE_JWT } = require('../config');
const nanoid = customAlphabet(ID_ALPHABET, ID_LENGTH);
const { verifyToken } = require('../middleware/authJwt');
const sql = require('mssql');
const PaymentTerm = require('../models/PaymentTerm');
const Employee = require('../models/Employee');
const BusinessPartner = require('../models/BusinessPartner');
const BpProject = require('../models/BpProject');
const BPContactPerson = require('../models/BPContactPerson');

const SalesOrderItems = require('../models/SalesOrderItems');
const SalesDeliveryItems = require('../models/SalesDeliveryItems');
const SalesDelivery = require('../models/SalesDelivery');
const CostCenter = require('../models/CostCenter');
const UomGroup = require('../models/UomGroup');
const Items = require('../models/Items');
const TaxGroups = require('../models/TaxGroups');
const Files = require('../models/Files');
const Stocks = require('../models/Stocks');
const JournalEntry = require('../models/JournalEntry');
const JournalEntryAccounting = require('../models/JournalEntryAccounting');
const CompanyDetails = require('../models/CompanyDetails');
const FreightCharges = require('../models/FreightCharges');
const MenuSettings = require('../models/MenuSettings');
const ApprovalTemplate = require('../models/ApprovalTemplate');
const ApprovalInbox = require('../models/ApprovalInbox');
const Message = require('../models/Message');
const ApprovalTemplateStage = require('../models/ApprovalTemplateStage');
const ApprovalInboxStage = require('../models/ApprovalInboxStage');
const ApprovalStageAuthorizer = require('../models/ApprovalStageAuthorizer');
const ApprovalInboxAuthorizer = require('../models/ApprovalInboxAuthorizer');
const DocumentNumbering = require('../models/DocumentNumbering');
const AdvPayment = require('../models/AdvPayment');
const AdvPaymentItems = require('../models/AdvPaymentItems');
const CostProfitCenter = require('../models/CostProfitCenter');
const ChartAccount = require('../models/ChartAccount');
const SerialnoSales = require('../models/SerialnoSales');
const Branch = require('../models/Branch');
const User = require('../models/User');
const RevisionLog = require('../models/RevisionLog');
const { compareDocumentChanges } = require('../utils/documentAudit');
const document_type = "Sales Delivery";

const salesDeliveryAuditConfig = {
  parentFields: [
    { field: 'delivery_no', label: 'Delivery No' },
    { field: 'status', label: 'Status' },
    { field: 'delivery_date', label: 'Delivery Date' },
    { field: 'posting_date', label: 'Posting Date' },
    { field: 'due_date', label: 'Due Date' },
    { field: 'customer_id', label: 'Customer' },
    { field: 'name', label: 'Customer Name' },
    { field: 'customer_ref_no', label: 'Customer Ref No' },
    { field: 'customer_order_no', label: 'Customer Order No' },
    { field: 'contact_person_id', label: 'Contact Person' },
    { field: 'payment_term_id', label: 'Payment Terms' },
    { field: 'bp_project_id', label: 'Project' },
    { field: 'sales_emp_id', label: 'Sales Employee' },
    { field: 'owner_id', label: 'Owner' },
    { field: 'branch_id', label: 'Branch' },
    { field: 'currency_id', label: 'Currency' },
    { field: 'currency_type', label: 'Currency Type' },
    { field: 'exchange_rate', label: 'Exchange Rate', numeric: true },
    { field: 'sales_type', label: 'Sales Type' },
    { field: 'destination', label: 'Destination' },
    { field: 'branch_showroom_id', label: 'Branch Showroom' },
    { field: 'motor_warranty', label: 'Motor Warranty' },
    { field: 'other_parts_warranty', label: 'Other Parts Warranty' },
    { field: 'consumable_warranty', label: 'Consumable Warranty' },
    { field: 'sub_total', label: 'Subtotal', numeric: true },
    { field: 'discount_percent', label: 'Discount %', numeric: true },
    { field: 'discount', label: 'Discount', numeric: true },
    { field: 'special_discount_percent', label: 'Special Discount %', numeric: true },
    { field: 'special_discount', label: 'Special Discount', numeric: true },
    { field: 'tax', label: 'Tax', numeric: true },
    { field: 'freight', label: 'Freight', numeric: true },
    { field: 'freight_tax_amount', label: 'Freight Tax', numeric: true },
    { field: 'gross_amount', label: 'Gross Amount', numeric: true },
    { field: 'round_off', label: 'Round Off', numeric: true },
    { field: 'total', label: 'Total', numeric: true },
    { field: 'remarks', label: 'Remarks' },
    { field: 'narration', label: 'Narration' }
  ],
  itemFields: [
    { field: 'item_id', label: 'Item' },
    { field: 'item_no', label: 'Item No' },
    { field: 'quantity', label: 'Quantity', numeric: true },
    { field: 'unit_price', label: 'Unit Price', numeric: true },
    { field: 'mrp_unit_price', label: 'MRP', numeric: true },
    { field: 'selling_price', label: 'Selling Price', numeric: true },
    { field: 'sold_price', label: 'Sold Price', numeric: true },
    { field: 'discount', label: 'Discount', numeric: true },
    { field: 'discount_percent', label: 'Discount %', numeric: true },
    { field: 'tax_code', label: 'Tax Code' },
    { field: 'tax_rate', label: 'Tax Rate', numeric: true },
    { field: 'tax_amount', label: 'Tax Amount', numeric: true },
    { field: 'total', label: 'Total', numeric: true },
    { field: 'uom_code', label: 'UOM' },
    { field: 'warehouse_id', label: 'Warehouse' },
    { field: 'cost_center_id', label: 'Cost Center' },
    { field: 'remarks', label: 'Remarks' },
    { field: 'sub_total', label: 'Subtotal', numeric: true },
    { field: 'total_after_discount', label: 'Total After Discount', numeric: true },
    { field: 'footer_discount', label: 'Footer Discount', numeric: true },
    { field: 'item_cost', label: 'Item Cost', numeric: true },
    { field: 'motor_warranty', label: 'Motor Warranty' },
    { field: 'other_parts_warranty', label: 'Other Parts Warranty' }
  ]
};

// Tax status of sales orders: order tax vs tax already collected in earlier deliveries.
// makeRequest = () => new sql.Request(transaction)  OR  () => pool.request()
async function getOrderTaxStatus(makeRequest, orderIds, excludeDeliveryId) {
  const result = [];
  for (const orderId of orderIds) {
    const orderRes = await makeRequest()
      .input('orderId', sql.Int, orderId)
      .query(`SELECT id, order_no, ISNULL(tax,0) AS tax, ISNULL(tax_rate_id,0) AS tax_rate_id
              FROM sales_orders WHERE id = @orderId`);   // <-- check table name
    if (!orderRes.recordset.length) continue;
    const order = orderRes.recordset[0];

    // each delivery counted once, even if it has many lines from this order
    const delRes = await makeRequest()
      .input('orderId', sql.Int, orderId)
      .input('excludeId', sql.Int, excludeDeliveryId || 0)
      .query(`
        SELECT ISNULL(SUM(d.tax),0) AS delivered_tax
        FROM sales_delivery d
        WHERE d.id <> @excludeId
          AND ISNULL(d.status,'') <> 'Cancelled'          -- <-- check cancelled status text
          AND EXISTS (
            SELECT 1 FROM sales_delivery_items i          -- <-- check table name
            WHERE i.delivery_id = d.id
              AND i.base_type = 'Orders'
              AND i.base_id = @orderId
          )`);

    const orderTax = Number(order.tax) || 0;
    const delivered = Number(delRes.recordset[0].delivered_tax) || 0;
    result.push({
      order_id: orderId,
      order_no: order.order_no,
      order_tax: orderTax,
      delivered_tax: delivered,
      is_manual_tax: !(Number(order.tax_rate_id) > 0),
      remaining_tax: Math.max(Math.round((orderTax - delivered) * 100) / 100, 0)
    });
  }
  return result;
}

// Returns an error message if entered tax exceeds remaining order tax, else null
async function validateDeliveryTax(makeRequest, data, excludeDeliveryId) {
  const orderIds = [...new Set(
    (data.items || [])
      .filter(i => i.item_id && !i.is_deleted && i.base_type === 'Orders' && i.base_id)
      .map(i => Number(i.base_id))
  )];
  const enteredTax = Number(data.tax) || 0;
  if (!orderIds.length || enteredTax <= 0) return null;

  const status = (await getOrderTaxStatus(makeRequest, orderIds, excludeDeliveryId))
    .filter(r => r.is_manual_tax);                 // GST % orders are proportional, skip
  if (!status.length) return null;

  const totalRemaining = status.reduce((s, r) => s + r.remaining_tax, 0);
  if (enteredTax > totalRemaining + 0.01) {
    return `Tax ${enteredTax.toFixed(2)} exceeds the remaining Sales Order tax ${totalRemaining.toFixed(2)} (already collected in earlier deliveries).`;
  }
  return null;
}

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

      const taxError = await validateDeliveryTax(() => new sql.Request(transaction), data, null);
      if (taxError) {
        await transaction.rollback();
        return res.status(200).json({ status: 'error', message: taxError });
      }

      const nextItem = await DocumentNumbering.getByDocIdType(38, null, req);
      if (nextItem) {
        data.delivery_no = nextItem;
      }
      let exchangeRate = data.exchange_rate;
      const id = await SalesDelivery.create(data, req, transaction);
      await SalesDeliveryItems.insertMultiple(id, data.items, userId, req, transaction);

      const orderItem = data.items.some(item => item.base_type === 'Orders');
      if (orderItem) {
        const orderItems = data.items.filter(item => item.base_type === 'Orders');
        // await SalesOrderItems.updateStatus(orderItems, userId, req, transaction);
        await SalesOrderItems.updateDeliveryStatus(orderItems, userId, req, transaction);
      }


      if (data.sales_type == "Sales" || data.sales_type == "Trading") {
        const itemIds = data.items
          .filter(item => item.item_id && item.item_id !== '')
          .map(item => item.item_id);

        if (itemIds.length > 0) {
          const stockWhereConditions = data.items
            .filter(item => item.item_id && item.item_id !== '')
            .map(item => `(s.item_id = ${item.item_id} AND s.warehouse_id = ${item.warehouse_id})`)
            .join(' OR ');

          let sqlQuery = `
      WITH RankedStocks AS (
        SELECT 
          s.item_id,
          s.warehouse_id,
          s.item_cost,
          ROW_NUMBER() OVER (PARTITION BY s.item_id, s.warehouse_id ORDER BY s.created_at DESC) as rn
        FROM stocks s
        WHERE s.item_cost IS NOT NULL
          AND (${stockWhereConditions})
      ),
      InventoryItems AS (
        SELECT 
          id,
          CASE 
            WHEN item_listed IS NOT NULL AND item_listed LIKE '%1%' 
            THEN 1 
            ELSE 0 
          END as is_inventory
        FROM items
        WHERE id IN (${itemIds.join(',')})
      )
      SELECT 
        rs.item_id,
        rs.warehouse_id,
        rs.item_cost,
        ii.is_inventory
      FROM RankedStocks rs
      INNER JOIN InventoryItems ii ON rs.item_id = ii.id
      WHERE ii.is_inventory = 1
        AND rs.rn = 1
    `;

          const result = await new sql.Request(transaction).query(sqlQuery);
          const stockPriceMap = {};
          result.recordset.forEach(row => {
            const key = `${row.item_id}_${row.warehouse_id}`;
            stockPriceMap[key] = row.item_cost;
          });

          const stockItemArr = data.items
            .filter(item => {
              const key = `${item.item_id}_${item.warehouse_id}`;
              return item.item_id && item.item_id !== '' && stockPriceMap.hasOwnProperty(key);
            })
            .map(item => {
              const key = `${item.item_id}_${item.warehouse_id}`;
              const itemCost = stockPriceMap[key] || 0;
              console.log(`Item ${item.item_id} (${item.item_name}) - Warehouse ${item.warehouse_id} - Cost: ${itemCost}`);

              return {
                bp_id: data.customer_id,
                bp_name: data.name,
                item_id: item.item_id,
                warehouse_id: item.warehouse_id,
                bin_id: item.bin_id,
                document_date: data.delivery_date,
                document_due_date: data.delivery_date,
                posting_date: data.posting_date,
                document_type: 'sales_delivery',
                document_id: id,
                document_no: data.delivery_no,
                out_qty: item.quantity,
                stock_price: itemCost,
                created_by: userId,
                lc_currency_id: data.lc_currency_id || null,
                fc_currency_id: data.fc_currency_id || null,
                sc_currency_id: data.sc_currency_id || null
              };
            });

          if (stockItemArr.length > 0) {
            await Stocks.insertMultiple(stockItemArr, userId, req, transaction);
          }
        }
      }
      const next_journal = await JournalEntry.getLastItem(req);
      const next_journal_no = next_journal ? parseInt(next_journal.journal_no) + 1 : 1;

      const journalData = {
        journal_no: next_journal_no,
        posting_date: data.posting_date,
        due_date: data.delivery_date,
        document_date: data.posting_date,
        remarks: `Sales Delivery - ${data.name}`,
        origin: "SD",
        origin_no: id,
        trans_no: '',
        trans_code: '',
        bp_project_id: data.bp_project_id,
        is_active: 1,
        ref1: `Journal-Sales Delivery - ${data.delivery_no}`,
        ref2: '',
        ref3: '',
        total_amount: (data.total - data.round_off),
        created_by: userId,
        updated_by: userId,
        accounting: []
      };

      const groupedAccountsMap = new Map();

      for (const element of data.items) {
        if (element.item_no !== "") {
          let cost_head_1_type = element.cost_head_1_type;
          let cost_head_1 = element.cost_head_1;
          let cost_head_2_type = element.cost_head_2_type;
          let cost_head_2 = element.cost_head_2;
          let cost_head_3_type = element.cost_head_3_type;
          let cost_head_3 = element.cost_head_3;
          let cost_head_4_type = element.cost_head_4_type;
          let cost_head_4 = element.cost_head_4;
          let cost_head_5_type = element.cost_head_5_type;
          let cost_head_5 = element.cost_head_5;

          const [
            cost_head_type_1,
            cost_head_type_2,
            cost_head_type_3,
            cost_head_type_4,
            cost_head_type_5,
          ] = await Promise.all([
            CostProfitCenter.getTypeById(cost_head_1_type, cost_head_1, req),
            CostProfitCenter.getTypeById(cost_head_2_type, cost_head_2, req),
            CostProfitCenter.getTypeById(cost_head_3_type, cost_head_3, req),
            CostProfitCenter.getTypeById(cost_head_4_type, cost_head_4, req),
            CostProfitCenter.getTypeById(cost_head_5_type, cost_head_5, req),
          ]);

          const heads = [
            [cost_head_1_type, cost_head_1, cost_head_type_1],
            [cost_head_2_type, cost_head_2, cost_head_type_2],
            [cost_head_3_type, cost_head_3, cost_head_type_3],
            [cost_head_4_type, cost_head_4, cost_head_type_4],
            [cost_head_5_type, cost_head_5, cost_head_type_5],
          ];

          const credit_accountId = element.inventory_account_id;
          let ledgerCreditAccount = await ChartAccount.getLedgerById(credit_accountId, req);
          let ledgerCreditAccountName = ledgerCreditAccount?.account_name || '';

          const requiredCreditType =
            (ledgerCreditAccountName !== "Assets" &&
              ledgerCreditAccountName !== "Liabilities" &&
              ledgerCreditAccountName !== "Capital and Reserves")
              ? "Cost Center"
              : "Profit Center";

          const creditHeads = heads.map(([type, head, obj]) => {
            return (obj.cost_type === requiredCreditType || obj.cost_type === "Both")
              ? { type, head }
              : { type: null, head: null };
          });

          const creditKey = `credit_${credit_accountId}`;
          if (!groupedAccountsMap.has(creditKey)) {
            groupedAccountsMap.set(creditKey, {
              gl_account_id: credit_accountId,
              debit: 0,
              credit: 0,
              tax_amount: 0,
              gross_value: 0,
              bas_amount: 0,
              remarks: null,
              created_by: userId,
              cost_head_1_type: creditHeads[0].type,
              cost_head_1: creditHeads[0].head,
              cost_head_2_type: creditHeads[1].type,
              cost_head_2: creditHeads[1].head,
              cost_head_3_type: creditHeads[2].type,
              cost_head_3: creditHeads[2].head,
              cost_head_4_type: creditHeads[3].type,
              cost_head_4: creditHeads[3].head,
              cost_head_5_type: creditHeads[4].type,
              cost_head_5: creditHeads[4].head,
              credit_sc: 0,
              control_account_id: credit_accountId
            });
          }
          const creditEntry = groupedAccountsMap.get(creditKey);
          creditEntry.credit += element.sub_total;
          creditEntry.credit_sc += convertToSupplierCurrency(element.sub_total, exchangeRate);
          creditEntry.tax_amount += element.tax_amount || 0;
          creditEntry.gross_value += element.sub_total || 0;
          creditEntry.bas_amount += element.sub_total || 0;

          const debit_accountId = element.costofgoods_account_id;
          let ledgerDebitAccount = await ChartAccount.getLedgerById(debit_accountId, req);
          let ledgerDebitAccountName = ledgerDebitAccount?.account_name;

          const requiredType =
            (ledgerDebitAccountName !== "Assets" &&
              ledgerDebitAccountName !== "Liabilities" &&
              ledgerDebitAccountName !== "Capital and Reserves")
              ? "Cost Center"
              : "Profit Center";

          const debitHeads = heads.map(([type, head, obj]) => {
            return (obj.cost_type === requiredType || obj.cost_type === "Both")
              ? { type, head }
              : { type: null, head: null };
          });

          // Group debit entry
          const debitKey = `debit_${debit_accountId}`;
          if (!groupedAccountsMap.has(debitKey)) {
            groupedAccountsMap.set(debitKey, {
              gl_account_id: debit_accountId,
              debit: 0,
              credit: 0,
              tax_amount: 0,
              gross_value: 0,
              bas_amount: 0,
              remarks: null,
              created_by: userId,
              cost_head_1_type: debitHeads[0].type,
              cost_head_1: debitHeads[0].head,
              cost_head_2_type: debitHeads[1].type,
              cost_head_2: debitHeads[1].head,
              cost_head_3_type: debitHeads[2].type,
              cost_head_3: debitHeads[2].head,
              cost_head_4_type: debitHeads[3].type,
              cost_head_4: debitHeads[3].head,
              cost_head_5_type: debitHeads[4].type,
              cost_head_5: debitHeads[4].head,
              debit_sc: 0,
              control_account_id: debit_accountId
            });
          }
          const debitEntry = groupedAccountsMap.get(debitKey);
          debitEntry.debit += element.sub_total;
          debitEntry.debit_sc += convertToSupplierCurrency(element.sub_total, exchangeRate);
          debitEntry.tax_amount += element.tax_amount || 0;
          debitEntry.gross_value += element.sub_total || 0;
          debitEntry.bas_amount += element.sub_total || 0;
        }
      }

      // Convert Map to array for journal accounting
      journalData.accounting.push(...Array.from(groupedAccountsMap.values()));

      // console.log("Grouped Accounts:", journalData.accounting);

      const sum_of_credit = journalData.accounting.reduce((sum, item) => {
        return sum + (Number(item.credit) || 0);
      }, 0);

      const sum_of_debit = journalData.accounting.reduce((sum, item) => {
        return sum + (Number(item.debit) || 0);
      }, 0);

      const isBalanced = Math.abs(sum_of_credit - sum_of_debit) < 0.01;
      if (!isBalanced) {
        return res.status(201).json({
          status: 'error',
          message: `Journal entry unbalanced. Credits (${sum_of_credit.toFixed(2)}) ≠ Debits (${sum_of_debit.toFixed(2)}).`
        });
      }

      const journalId = await JournalEntry.create(journalData, req, transaction);
      if (journalId) {
        await JournalEntryAccounting.insertMultiple(journalId, journalData.accounting, userId, req, transaction);
        await SalesDelivery.updateJournalId(id, journalId, userId, req, transaction);
      }

      if (data.freight_charges) {
        await FreightCharges.insertOrUpdateMultiple("sales_delivery", id, data.freight_charges, userId, req, transaction);
      }

      if (id && data.attachments_list) {
        const attachments = data.attachments_list;
        const attachmentIds = attachments.map(attachment => attachment.id);
        await Files.updateParentId('sales_delivery', id, attachmentIds, req, transaction);
      }

      const menu_id = await MenuSettings.getIdByName(document_type, req);
      const approvalDetails = await ApprovalTemplate.getApprovalDetails(userId, menu_id, req);
      if (approvalDetails) {
        const approvalData = {}
        approvalData.document_type = document_type;
        approvalData.document_id = id;
        approvalData.template_id = approvalDetails.template_id;
        approvalData.authorizer_id = approvalDetails.authorizer_ids;
        const authorizer_ids = approvalDetails.authorizer_ids.split(",");

        const stage_data = await ApprovalTemplateStage.getByTemplateId(approvalDetails.template_id, req);
        console.log("stage_data:", stage_data);
        approvalData.stage_id = stage_data[0].stage_id;
        const approvalInbox = await ApprovalInbox.insertOrUpdate(approvalData, userId, req, transaction);
        if (approvalInbox) {
          const document_ids = approvalInbox.id.toString();
          if (stage_data) {
            await ApprovalInboxStage.insertOrUpdateMultiple(approvalInbox.id, stage_data, userId, req, transaction)
            const fisrt_stage = stage_data[0];
            const stage_authorizer = await ApprovalStageAuthorizer.getByStageId(fisrt_stage.stage_id, req);
            console.log("stage_authorizer:", stage_authorizer)
            if (stage_authorizer.length > 0) {
              const authorizerIds = stage_authorizer.map(item => item.authorizer_id);
              await ApprovalInboxAuthorizer.insertOrUpdateMultiple(approvalInbox.id, fisrt_stage.stage_id, authorizerIds, userId, req, transaction);

              for (let index = 0; index < stage_authorizer.length; index++) {
                const element = stage_authorizer[index];
                const msgData = {
                  "from_id": userId,
                  "to_id": element.authorizer_id,
                  "subject": "Request for Document Approval ",
                  "message": "Request for Document Approval in " + document_type,
                  "sender_type": "User",
                  "message_type": "Approval",
                  "document_type": "Approval",
                  "document_ids": document_ids
                }
                await Message.insert(msgData, req, transaction);
              }
            }
          }
        }

        await SalesDelivery.updateParentStatus(id, 'Pending', userId, req, transaction);
      }

      if (id) {
        await DocumentNumbering.updateNextNo(38, null, req, transaction);
        await RevisionLog.create({
          record_id: id,
          revision_no: 1,
          table_name: 'sales_delivery',
          previous_data: null,
          new_data: data,
          operation: 'INSERT',
          changed_by: userId
        }, req, transaction);
      }

      await transaction.commit();
      console.log('Transaction committed successfully.');
      const result1 = await getAllSearchDetails(req);
      res.status(201).json({ status: 'success', message: 'Sales Delivery created successfully', data: result1 });
    });
  } catch (error) {
    if (transaction) {
      await transaction.rollback();
      console.log('Transaction rolled back due to error.');
    }
    res.status(500).json({ status: 'error', message: error.message });
  }
};
const getAll = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const salesDelivery = await SalesDelivery.getAll(req);
      res.status(200).json({ status: 'success', data: salesDelivery });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getById = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const salesDelivery = await SalesDelivery.getById(id, req);
      if (salesDelivery) {
        const buyer = await Employee.getById(salesDelivery.sales_emp_id, req);
        salesDelivery.buyer = buyer;
        const owner = await Employee.getById(salesDelivery.owner_id, req);
        const customer = await BusinessPartner.getById(salesDelivery.customer_id, req);
        const contactPersons = await BPContactPerson.getByBpId(salesDelivery.customer_id, req);
        customer.contactPersons = contactPersons;
        const bp_project = await BpProject.getById(salesDelivery.bp_project_id, req);
        salesDelivery.owner = owner || { last_name: '', first_name: '' };
        salesDelivery.customer = customer;
        salesDelivery.bp_project = bp_project;
        const items = await SalesDeliveryItems.getByDeliveryId(id, req);
        salesDelivery.items = items;
        const attachments_list = await Files.getByParentId('sales_delivery', id, req);
        salesDelivery.attachments_list = attachments_list;
        salesDelivery.payment_terms = await PaymentTerm.getById(salesDelivery.payment_term_id, req);
        const freight_charges = await FreightCharges.getFreightCharges("sales_delivery", id, req);
        salesDelivery.freight_charges = freight_charges;
        const company_details = await CompanyDetails.getById(1, req);
        salesDelivery.company = company_details

        const revisionData = await RevisionLog.getByRecord(id, 'sales_delivery', req);
        salesDelivery.revision_id = (revisionData && revisionData.length > 0) ? revisionData[0].revision_no : 1;

        const journal_entry = salesDelivery.journal_id
          ? await JournalEntry.getById(salesDelivery.journal_id, req)
          : null;
        salesDelivery.journal_no = journal_entry?.ref1 || '';

        res.status(200).json({ status: 'success', data: salesDelivery });
      } else {
        res.status(404).json({ status: 'error', message: 'Sales Delivery not found' });
      }
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};


const getNextItem = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const salesDelivery = await SalesDelivery.getLastItem(req);
      let nextItem = 1;
      if (salesDelivery) {
        nextItem = salesDelivery.delivery_no + 1;
      }


      res.status(200).json({ status: 'success', data: nextItem });

    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

// const update = async (req, res) => {
//   let transaction;
//   try {
//     await verifyToken(req, res, async () => {
//       const { id } = req.params;
//       const data = req.body;
//       let userId = req.user.id;
//       data.updated_by = userId // Assuming you have user authentication middleware

//       const pool = await getConnection(req);
//       transaction = new sql.Transaction(pool); // Create a transaction
//       await transaction.begin(); // Start the transaction

//       const result = await SalesDelivery.update(id, data, req, transaction);
//       const result2 = await SalesDeliveryItems.insertMultiple(id, data.items, userId, req, transaction);
//       const result3 = await SalesOrderItems.updateStatus(data.items, userId, req, transaction);

//       let itemData = data.items;

//       // let stockItemArr = [];
//       // for (let index = 0; index < itemData.length; index++) {
//       //   const element = itemData[index];
//       //   const stockItem = {}
//       //   if (element.item_id != '' && element.item_id != null) {


//       //     stockItem.bp_id = data.customer_id;

//       //     stockItem.bp_name = data.name;
//       //     stockItem.item_id = element.item_id;
//       //     stockItem.warehouse_id = element?.warehouse_id;
//       //     stockItem.bin_id = element?.bin_id;
//       //     stockItem.document_date = data.delivery_date;
//       //     stockItem.document_due_date = data.delivery_date;
//       //     stockItem.posting_date = data.posting_date;
//       //     stockItem.document_type = 'sales_delivery';
//       //     stockItem.document_id = id;
//       //     stockItem.document_no = data.delivery_no;
//       //     // stockItem.in_qty = element.quantity;
//       //     stockItem.out_qty = element.quantity;
//       //     stockItem.stock_price = element.unit_price;
//       //     //  stockItem.inventory_account = element.inventory_account;
//       //     //  stockItem.inventory_offset_account = element.inventory_offset_account;
//       //     //   stockItem.stock_total = element.stock_total;
//       //     //  stockItem.stock_available = element.stock_available;
//       //     stockItem.created_by = userId;
//       //     // const result4 = await Stocks.create(stockItem);
//       //     stockItemArr.push(stockItem);
//       //   }
//       // }
//       // console.log("stockItemArr:", stockItemArr);
//       // const result4 = await Stocks.insertMultiple(stockItemArr, userId, req);
//       if (data.freight_charges) {
//         await FreightCharges.insertOrUpdateMultiple("sales_delivery", id, data.freight_charges, userId, req, transaction);
//       }
//       // const menu_id = await MenuSettings.getIdByName(document_type)
//       // const approvalDetails = await ApprovalTemplate.getApprovalDetails(userId, menu_id);
//       // if (approvalDetails.template_id != null) {
//       //   const approvalData = {}
//       //   approvalData.document_type = document_type;
//       //   approvalData.document_id = id;
//       //   approvalData.template_id = approvalDetails.template_id;
//       //   approvalData.stage_id = approvalDetails.stage_id;
//       //   approvalData.authorizer_id = approvalDetails.authorizer_ids;

//       //   await ApprovalInbox.insertOrUpdate(approvalData, userId, req);
//       //   //await SalesDelivery.updateParentStatus(id, 'Pending', userId);
//       // }
//       //await transaction.rollback();
//       await transaction.commit();
//       console.log('Transaction committed successfully.');
//       const result1 = await getAllSearchDetails(req);

//       res.status(201).json({ status: 'success', message: 'Sales Delivery updated successfully', data: result1 });
//     });
//   } catch (error) {
//     if (transaction) {
//       await transaction.rollback(); // Rollback on error
//       console.log('Transaction rolled back due to error.');
//     }
//     res.status(500).json({ status: 'error', message: error.message });
//   }
// };

const update = async (req, res) => {
  let transaction;
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const data = req.body;
      let userId = req.user.id;
      data.updated_by = userId;

      const pool = await getConnection(req);
      transaction = new sql.Transaction(pool);
      await transaction.begin();

      const taxError = await validateDeliveryTax(() => new sql.Request(transaction), data, id);
      if (taxError) {
        await transaction.rollback();
        return res.status(200).json({ status: 'error', message: taxError });
      }

      // Get old data for logging
      const oldParent = await SalesDelivery.getById(id, req);
      const oldItems = await SalesDeliveryItems.getByDeliveryId(id, req);
      oldParent.items = oldItems;

      // Handle item soft deletions
      if (data.items_to_delete && data.items_to_delete.length > 0) {
        console.log('Soft deleting sales delivery items:', data.items_to_delete);
        for (const itemId of data.items_to_delete) {
          await SalesDeliveryItems.delete(itemId, req, transaction);
        }
      }

      // Update parent record
      const result = await SalesDelivery.update(id, data, req, transaction);

      // Insert/update items (filter out deleted items)
      const activeItems = data.items.filter(item =>
        !item.is_deleted || item.id === "" || item.id === null || item.id === undefined
      );
      const result2 = await SalesDeliveryItems.insertMultiple(id, activeItems, userId, req, transaction);

      // Update sales order items status
      const result3 = await SalesOrderItems.updateStatus(activeItems, userId, req, transaction);

      const changes = await compareDocumentChanges(oldParent, oldItems, data, activeItems, {
        ...salesDeliveryAuditConfig,
        deletedItemIds: data.items_to_delete || []
      });

      let itemData = activeItems;

      // Handle freight charges
      if (data.freight_charges) {
        await FreightCharges.insertOrUpdateMultiple("sales_delivery", id, data.freight_charges, userId, req, transaction);
      }

      // Create log entry
      const logData = {
        parent_id: id,
        action: "Update",
        description: `Sales Delivery updated with ${activeItems.length} item(s) previously ${oldItems?.length}. ${data.items_to_delete?.length ? `Soft deleted ${data.items_to_delete.length} item(s).` : ''}`,
        created_by: userId
      };
      if (changes.length > 0) {
        const changedByUser = await User.getById(userId, req);
        const { getISTDate } = require('../utils/documentAudit');

        const updatedAt = getISTDate();

        await new sql.Request(transaction)
          .input('document_type', sql.NVarChar(100), document_type)
          .input('document_no', sql.NVarChar(100), oldParent.delivery_no)
          .input('updated_date', sql.Date, updatedAt)
          .input('updated_time', sql.Time, updatedAt)
          .input('updated_by', sql.NVarChar(150), changedByUser?.name || '')
          .input('user_id', sql.Int, userId)
          .input('change_message', sql.NVarChar(sql.MAX), changes.join('; '))
          .query(`
                INSERT INTO document_edit_log
                (document_type, document_no, updated_date, updated_time, updated_by, user_id, change_message)
                VALUES
                (@document_type, @document_no, @updated_date, @updated_time, @updated_by, @user_id, @change_message)
            `);
      }
      // await SalesDeliveryLog.create(logData, req); // Uncomment if you have logging

      if (id) {
        let oldData = oldParent || {};
        const lastItem = await RevisionLog.getNextRevisionId(id, 'sales_delivery', req);
        const last_revision_no = parseInt(lastItem?.revision_no) || 0;
        const next_revision_no = last_revision_no > 0 ? (last_revision_no + 1) : ((parseInt(data.revision_id) || 1) + 1);
        await RevisionLog.create({
          record_id: data.id || id,
          revision_no: next_revision_no,
          table_name: 'sales_delivery',
          previous_data: oldData,
          new_data: data,
          operation: 'UPDATE',
          changed_by: userId
        }, req, transaction);
      }

      await transaction.commit();
      console.log('Sales Delivery transaction committed successfully.');

      const result1 = await getAllSearchDetails(req);
      res.status(201).json({ status: 'success', message: 'Sales Delivery updated successfully', data: result1 });
    });
  } catch (error) {
    if (transaction) {
      await transaction.rollback();
      console.log('Sales Delivery transaction rolled back due to error.');
    }
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const deleteSE = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      await SalesDelivery.delete(id, req);
      res.status(200).json({ status: 'success', message: 'Sales Delivery deleted successfully' });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};


const getDropdownData = async (req, res) => {
  try {
    // Call the verifyToken middleware to authenticate the request
    await verifyToken(req, res, async () => {
      const payment_terms_list = await PaymentTerm.getAllDropDown(req);
      const sales_emp_list = await Employee.getAllDropDown(req);
      const cost_center_list = await CostCenter.getAllDropDown(req);
      const uom_group_list = await UomGroup.getAllDropDown(req);
      const item_list = await Items.getAllDropDown(req);
      const tax_group_list = await TaxGroups.getAllDropDown('Output Tax', req);
      const company_list = await CompanyDetails.getAllDropDown(req);
      const branch_list = await Branch.getAllDropDown(req);
      var data = {

        sales_emp_list: sales_emp_list,
        payment_terms_list: payment_terms_list,
        cost_center_list: cost_center_list,
        uom_group_list: uom_group_list,
        item_list: item_list,
        tax_group_list: tax_group_list,
        company_list: company_list,
        branchshowroom_list: branch_list,
        branch_list: branch_list
      }
      res.status(200).json({ status: 'success', data: data });
    });
  }
  catch (error) {
    //res.status(500).json({ error: error.message });
    return res.status(401).json({ status: 'error', message: "Unauthorized", error: error.message });
  }
}

const getByCustomerId = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const salesOrder = await SalesDelivery.getByCustomerId(id, req);
      res.status(200).json({ status: 'success', data: salesOrder });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getBySelectedId = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const orderIds = req.body;
      console.log(orderIds);
      const parent_id = orderIds[0];
      const parentData = await SalesDelivery.getById(parent_id, req);
      console.log("Parent Data:", parentData);
      if (parentData) {
        const freight_charges = await FreightCharges.getFreightCharges("sales_delivery", parent_id, req);
        parentData.freight_charges = freight_charges;
        console.log("Parent Data Freight:", parentData.freight_charges);
        const bp_project = await BpProject.getById(parentData.bp_project_id, req);
        parentData.bp_project = bp_project;
      }
      const items = await SalesDeliveryItems.getBySelectedId(orderIds, req);
      const orderNumbers = parentData.delivery_no;


      const salesOrderId = [...new Set(
        items
          .filter(item => item.base_type === 'Orders')
          .map(item => item.base_id)
      )];
      console.log("salesOrderId:", salesOrderId)
      let advPayment = [];
      if (salesOrderId.length != 0) {
        advPayment = await AdvPaymentItems.getByOrderIds(salesOrderId, req);
        console.log("advPayment:", advPayment)
      }
      parentData.advance_payment = advPayment;
      const down_payment = advPayment.reduce((total, item) => total + parseFloat(item.amount || 0), 0);

      parentData.down_payment = down_payment;
      if (items) {
        res.status(200).json({ status: 'success', data: items, parentData: parentData, doc_no: orderNumbers });
      } else {
        res.status(404).json({ status: 'error', message: 'Sales quotation items not found' });
      }
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const search = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const dataFilter = req.body;
      const data = await SalesDelivery.getAllSearch(dataFilter, req);
      res.status(200).json({ status: 'success', data: data });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
}

const searchDocumentNo = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const document_no = req.body.document_no;
      const salesDelivery = await SalesDelivery.getSearchDocumentNo(document_no, req);
      if (salesDelivery) {
        const owner = await Employee.getById(salesDelivery.owner_id, req);
        const customer = await BusinessPartner.getById(salesDelivery.customer_id, req);
        const contactPersons = await BPContactPerson.getByBpId(salesDelivery.customer_id, req);
        customer.contactPersons = contactPersons;
        const bp_project = await BpProject.getById(salesDelivery.bp_project_id, req);
        salesDelivery.owner = owner;
        salesDelivery.customer = customer;
        salesDelivery.bp_project = bp_project;
        const items = await SalesDeliveryItems.getByDeliveryId(salesDelivery.id, req);
        salesDelivery.items = items;
        const attachments_list = await Files.getByParentId('sales_delivery', salesDelivery.id, req);
        salesDelivery.attachments_list = attachments_list;
        salesDelivery.payment_terms = await PaymentTerm.getById(salesDelivery.payment_term_id, req);
        const freight_charges = await FreightCharges.getFreightCharges("sales_delivery", salesDelivery.id, req);
        salesDelivery.freight_charges = freight_charges;
        const company_details = await CompanyDetails.getById(1, req);
        salesDelivery.company = company_details
      }

      res.status(200).json({ status: 'success', data: salesDelivery });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
}

const getFirstLastNextPrevDocumentNo = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { document_id } = req.body;
      const salesOrder = await SalesDelivery.getFirstLastNextPrevDocumentNo(document_id, req);
      res.status(200).json({ status: 'success', data: salesOrder });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};


// Cancel Sales Delivery — reverses stock for ALL delivery items (not just
// items originating from a Sales Order) by inserting the opposite quantity
// (in_qty instead of out_qty) at the same stock_price/item_cost, and reverses
// the accounting by inserting new debit/credit-swapped rows under the SAME
// journal_id (no new journal_entry header is created), matching the
// materialissue/materialreceipt/materialtransfer cancelEntry pattern.
const cancelEntry = async (req, res) => {
  let transaction;
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      let userId = req.user.id;
      const cancelReason = (req.body?.comment || '').trim();

      if (!cancelReason) {
        return res.status(400).json({ status: 'error', message: 'Please enter a reason for cancellation.' });
      }

      const pool = await getConnection(req);
      transaction = new sql.Transaction(pool); // Create a transaction
      await transaction.begin(); // Start the transaction

      try {
        const delivery = await SalesDelivery.getById(id, req);

        if (!delivery) {
          await transaction.rollback();
          return res.status(404).json({ status: 'error', message: 'Sales Delivery not found' });
        }

        const salesInvItems = await SalesDeliveryItems.getByDeliveryId(id, req);

        const orderItem = salesInvItems.filter(item => item.base_type === 'Orders');
        if (orderItem.length > 0) {
          await SalesOrderItems.updateDeliveryReopenStatus(orderItem, userId, req, transaction);
        }

        // Reverse stock: mirror the ORIGINAL stock-out rows of this delivery (same qty, same cost)
        const originalStockRows = await Stocks.getByDocId(id, 'sales_delivery', req, transaction);

        const reverseStockItemArr = (originalStockRows || [])
          .filter(s => Number(s.out_qty) > 0)
          .map(s => {
            const lineItem = salesInvItems.find(i => i.item_id == s.item_id) || {};
            return {
              bp_id: delivery.customer_id,
              bp_name: delivery.name,
              item_id: s.item_id,
              warehouse_id: s.warehouse_id ?? lineItem.warehouse_id,
              bin_id: s.bin_id ?? lineItem.bin_id,
              document_date: delivery.delivery_date,
              document_due_date: delivery.delivery_date,
              posting_date: delivery.posting_date,
              document_type: 'sales_delivery',
              document_id: id,
              document_no: delivery.delivery_no,
              in_qty: s.out_qty,
              stock_price: s.stock_price,
              created_by: userId
            };
          });

        if (reverseStockItemArr.length > 0) {
          await Stocks.insertMultiple(reverseStockItemArr, userId, req, transaction);
        }

        // Reverse accounting: create a NEW reversal journal (original untouched, same line order)
        const journalId = delivery.journal_id || '';
        if (journalId) {
          const accounting = await JournalEntryAccounting.getByParentId(journalId, req);

          const reversalAccounting = accounting
            .filter(item => item.debit || item.credit)
            .map(item => ({
              gl_account_id: item?.gl_account_id,
              debit: item.credit || null,
              credit: item.debit || null,
              debit_sc: item.credit_sc || null,
              credit_sc: item.debit_sc || null,
              debit_fc: item.credit_fc || null,
              credit_fc: item.debit_fc || null,
              tax_amount: item.tax_amount,
              gross_value: Number(item?.gross_value),
              bas_amount: Number(item?.bas_amount),
              lc_currency_id: item.lc_currency_id,
              sc_currency_id: item.sc_currency_id,
              fc_currency_id: item.fc_currency_id,
              control_account_id: item.control_account_id,
              cost_head_1_type: item.cost_head_1_type, cost_head_1: item.cost_head_1,
              cost_head_2_type: item.cost_head_2_type, cost_head_2: item.cost_head_2,
              cost_head_3_type: item.cost_head_3_type, cost_head_3: item.cost_head_3,
              cost_head_4_type: item.cost_head_4_type, cost_head_4: item.cost_head_4,
              cost_head_5_type: item.cost_head_5_type, cost_head_5: item.cost_head_5,
              remarks: 'Sales Delivery - Cancelled',
              created_by: userId
            }));

          const sum_of_credit = reversalAccounting.reduce((sum, item) => sum + (Number(item.credit) || 0), 0);
          const sum_of_debit = reversalAccounting.reduce((sum, item) => sum + (Number(item.debit) || 0), 0);
          if (Math.abs(sum_of_credit - sum_of_debit) >= 0.01) {
            await transaction.rollback();
            return res.status(201).json({
              status: 'error',
              message: `Journal entry unbalanced. Credits (${sum_of_credit.toFixed(2)}) ≠ Debits (${sum_of_debit.toFixed(2)}).`
            });
          }

          const originalJournal = await JournalEntry.getById(journalId, req);
          const next_journal = await JournalEntry.getLastItem(req);
          const next_journal_no = next_journal ? parseInt(next_journal.journal_no) + 1 : 1;

          const newJournalData = { ...originalJournal };
          newJournalData.id = null;
          newJournalData.journal_no = next_journal_no;
          newJournalData.origin = 'JE';
          newJournalData.origin_no = journalId;
          newJournalData.posting_date = new Date();
          newJournalData.document_date = new Date();
          newJournalData.remarks = `Sales Delivery - Cancelled (Reversal of Delivery #${delivery.delivery_no})`;
          newJournalData.ref1 = `Journal-Sales Delivery Cancel - ${delivery.delivery_no}`;
          newJournalData.created_by = userId;

          const newJournalId = await JournalEntry.create(newJournalData, req, transaction);
          await JournalEntryAccounting.insertMultiple(newJournalId, reversalAccounting, userId, req, transaction);
        }

        await SalesDelivery.cancelEntry(id, userId, req, transaction);

        await transaction.commit();
        const result1 = await getAllSearchDetails(req);
        res.status(200).json({ status: 'success', message: 'Sales Delivery cancelled successfully', data: result1 });
      } catch (err) {
        await transaction.rollback();
        return res.status(500).json({ status: 'error', message: err.message });
      }
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const closeEntry = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      let userId = req.user.id;
      await SalesDelivery.closeEntry(id, userId, req);
      const result = await getAllSearchDetails(req);

      res.status(200).json({ status: 'success', message: 'Purchase Order closed successfully', data: result });
    });
  } catch (error) {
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

  const data = await SalesDelivery.getAllSearch(dataFilter, req);
  // for (let index = 0; index < data.records.length; index++) {
  //   const element = data.records[index];
  //   element.locations = await Location.getById(element.location_id, req);
  //   const company = await UsersBranch.getByBranchId(element.branch_id, req);
  //   element.company_name = company?.company_name || ''
  // }

  return data;
}

const getAdvancePayment = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      let userId = req.user.id;
      const salesDeliveryItems = await SalesDeliveryItems.getByDeliveryId(id, req);
      console.log("salesDeliveryItems:", salesDeliveryItems)
      const salesOrderId = [...new Set(
        salesDeliveryItems
          .filter(item => item.base_type === 'Orders')
          .map(item => item.base_id)
      )];
      console.log("salesOrderId:", salesOrderId)

      const advPayment = await AdvPaymentItems.getByOrderIds(salesOrderId, req);
      console.log("advPayment:", advPayment)

      // const result = await getAllSearchDetails(req);

      res.status(200).json({ status: 'success', message: 'Purchase Order closed successfully', data: advPayment });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
}

function convertToSupplierCurrency(localValue, exchangeRate) {
  if (!exchangeRate || exchangeRate === 0) {
    return null; // or throw an error, or default value
  }
  return localValue / exchangeRate; // assuming rate = local per 1 supplier
}
// sales delivery reports function

const getDeliveryReport = async (req, res) => {
  const { id } = req.params;
  try {
    const pool = await getConnection(req);
    const result = await pool.request()
      .input('id', sql.Int, id)
      .execute('sp_GetSalesDeliveryReport');

    const header = result.recordsets[0][0];
    const items = result.recordsets[1];

    if (!header) return res.status(404).json({ message: 'Delivery not found' });

    const data = {
      ...header,
      customer: {
        id: header.customer_id,
        name: header.customer_name,
        code: header.customer_code,
        address: header.customer_address,
        vat: header.customer_vat,
      },
      company: { name: header.company_name, address: header.company_address },
      branch: { name: header.branch_name },
      sales_emp: { name: header.sales_emp_name },
      payment_terms: { name: header.payment_terms_name },
      items,
    };

    res.json({ data });
  } catch (err) {
    console.error('getDeliveryReport error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

const getDeliveryRegisterReport = async (req, res) => {
  try {
    const {
      start_date,
      end_date,
      status,
      customer_id,
      item_no,
      company_id,
      branch_id
    } = req.body;

    // Validate required fields
    if (!start_date || !end_date) {
      return res.status(400).json({
        status: 'error',
        message: 'Start date and end date are required'
      });
    }

    // Validate date format
    if (isNaN(new Date(start_date)) || isNaN(new Date(end_date))) {
      return res.status(400).json({
        status: 'error',
        message: 'Invalid date format. Use YYYY-MM-DD'
      });
    }

    // Validate date range
    if (new Date(start_date) > new Date(end_date)) {
      return res.status(400).json({
        status: 'error',
        message: 'Start date cannot be greater than end date'
      });
    }

    const pool = await getConnection(req);
    const result = await pool.request()
      .input('start_date', sql.Date, start_date)
      .input('end_date', sql.Date, end_date)
      .input('status', sql.VarChar(20), status || 'All')
      .input('customer_id', sql.Int, customer_id || null)
      .input('item_no', sql.VarChar(50), item_no || null)
      .input('company_id', sql.Int, company_id || null)
      .input('branch_id', sql.Int, branch_id || null)
      .execute('sp_GetSalesDeliveryRegisterReport');

    // Check if procedure executed successfully
    if (!result || !result.recordset) {
      return res.status(500).json({
        status: 'error',
        message: 'Failed to retrieve data from database'
      });
    }

    res.json({
      status: 'success',
      data: result.recordset,
      count: result.recordset.length
    });

  } catch (err) {
    console.error('getDeliveryRegisterReport error:', err);

    // Check if it's a SQL error
    if (err.name === 'RequestError') {
      return res.status(500).json({
        status: 'error',
        message: 'Database error: ' + err.message,
        error: err.message
      });
    }

    res.status(500).json({
      status: 'error',
      message: 'Server error',
      error: err.message
    });
  }
};


const getRevisionByDocumentId = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const document_id = req.body.document_id;
      const shift = await RevisionLog.getByRecord(document_id, 'sales_delivery', req);
      if (shift) {
        for (let index = 0; index < shift.length; index++) {
          const element = shift[index];
          const changed_by = await User.getById(element.changed_by, req);
          element.changedby_name = changed_by?.name;
        }
      }
      res.status(200).json({ status: 'success', data: shift });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getRevisionData = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { document_id, revision_id } = req.body;
      const salesDeliveryRev = await RevisionLog.getByRecordRevisionId(document_id, revision_id, 'sales_delivery', req);
      const shift = JSON.parse(salesDeliveryRev?.new_data || '{}');
      if (shift) {
        const branch_details = await Branch.getById(shift.branch_id, req);
        let company_details = {};
        if (branch_details) {
          company_details = await CompanyDetails.getById(branch_details.company_id, req);
        }
        shift.company = company_details;
        res.status(200).json({ status: 'success', data: shift });
      } else {
        res.status(404).json({ status: 'error', message: 'Sales delivery revision not found' });
      }
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const checkOrderTax = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { order_ids, delivery_id } = req.body;
      const pool = await getConnection(req);
      const rows = await getOrderTaxStatus(
        () => pool.request(),
        (order_ids || []).map(Number),
        delivery_id
      );
      // frontend only compares manual-tax orders
      res.status(200).json({ status: 'success', data: rows.filter(r => r.is_manual_tax) });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

const getCancelJournal = async (req, res) => {
  try {
    await verifyToken(req, res, async () => {
      const { id } = req.params;
      const delivery = await SalesDelivery.getById(id, req);

      if (!delivery || !delivery.journal_id) {
        return res.status(200).json({ status: 'success', data: null });
      }

      const pool = await getConnection(req);
      const result = await pool.request()
        .input('origin_no', sql.VarChar(50), String(delivery.journal_id))
        .query(`
          SELECT TOP 1 id, journal_no, ref1
          FROM journal_entry
          WHERE origin = 'JE' AND origin_no = @origin_no
          ORDER BY id DESC
        `);

      res.status(200).json({ status: 'success', data: result.recordset[0] || null });
    });
  } catch (error) {
    res.status(500).json({ status: 'error', message: error.message });
  }
};

module.exports = {
  create,
  getDropdownData,
  getByCustomerId,
  getBySelectedId,
  getAll,
  getById,
  update,
  deleteSE,
  getNextItem,
  search,
  searchDocumentNo,
  getFirstLastNextPrevDocumentNo,
  cancelEntry,
  closeEntry,
  getAdvancePayment,
  getDeliveryReport,
  getDeliveryRegisterReport,
  getRevisionByDocumentId,
  getRevisionData,
  checkOrderTax,
  getCancelJournal
};