/**
 * Handler for GET_STOCK_LEVEL
 * Fetches current stock / inventory quantity across warehouses from stocks table.
 */
const sql = require('mssql');
const { resolveItem } = require('../../../entityResolver');
const { formatCurrency } = require('../../../formatters');
const { enforceHandlerScreenAccess } = require('../../../permissionChecker');
const screenPermissions = require('../semantic/screenPermissions.json');

async function handleStockLevel(params, context) {
  const auth = await enforceHandlerScreenAccess(context, screenPermissions.item, { accessType: 'view' });
  if (!auth.allowed) return auth.response;

  const { pool } = context;
  const itemIdent = params.itemCode || params.itemName;

  if (!itemIdent) {
    return {
      reply: 'Please specify the item name or code to check the stock (e.g. "Stock of item XYZ").',
      intent: 'GET_STOCK_LEVEL',
      needsClarification: true
    };
  }

  const pendingSpec = { intent: 'GET_STOCK_LEVEL', params };
  const resolution = await resolveItem(itemIdent, pool, pendingSpec);

  if (resolution.needsClarification) {
    return {
      reply: resolution.message,
      intent: 'GET_STOCK_LEVEL',
      needsClarification: true,
      options: resolution.options
    };
  }
  if (resolution.notFound) {
    return { reply: resolution.message, intent: 'GET_STOCK_LEVEL' };
  }

  const item = resolution.match;
  const itemCode = item.item_no || item.item_code || String(item.id);
  const unitPrice = parseFloat(item.unit_price) || parseFloat(item.cost_price) || 0;

  const showAllWh = params.showAllWarehouses === true;
  let query = '';

  if (showAllWh) {
    query = `
      SELECT 
        w.id AS warehouse_id,
        w.warehouse_name,
        ISNULL(SUM(ISNULL(s.in_qty, 0) - ISNULL(s.out_qty, 0)), 0) AS available_qty
      FROM warehouses w
      LEFT JOIN stocks s ON s.warehouse_id = w.id AND s.item_id = @itemId
      WHERE w.is_active = 1
      GROUP BY w.id, w.warehouse_name
      ORDER BY available_qty DESC, w.warehouse_name ASC;
    `;
  } else {
    query = `
      SELECT 
        s.warehouse_id,
        w.warehouse_name,
        SUM(ISNULL(s.in_qty, 0)) - SUM(ISNULL(s.out_qty, 0)) AS available_qty
      FROM stocks s
      LEFT JOIN warehouses w ON w.id = s.warehouse_id
      WHERE s.item_id = @itemId
      GROUP BY s.warehouse_id, w.warehouse_name
      HAVING (SUM(ISNULL(s.in_qty, 0)) - SUM(ISNULL(s.out_qty, 0))) > 0
      ORDER BY available_qty DESC;
    `;
  }

  const result = await pool.request()
    .input('itemId', sql.Int, item.id)
    .query(query);

  const rows = result.recordset;
  const totalAvailable = rows.reduce((acc, r) => acc + (parseFloat(r.available_qty) || 0), 0);
  const totalValue = totalAvailable * unitPrice;
  const asOfStr = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

  const suggestions = [
    'Pending purchase orders',
    'Pending sales orders',
    'Total sales this month'
  ];

  if (rows.length === 0 || totalAvailable === 0) {
    return {
      reply: `Available stock for **${item.name || itemCode}** (${itemCode}) is currently **0 units** across all warehouses as of ${asOfStr}.`,
      intent: 'GET_STOCK_LEVEL',
      data: { itemId: item.id, itemCode, totalAvailable: 0, totalValue: 0, breakdown: [] },
      table: null,
      suggestions,
      keyMetrics: [
        { label: 'Total Units', value: '0 units', highlight: true },
        { label: 'Warehouses with Stock', value: '0 warehouses' },
        { label: 'Total Value', value: '₹0.00' }
      ]
    };
  }

  const valFormatted = formatCurrency(totalValue);
  const whCount = rows.filter(r => (parseFloat(r.available_qty) || 0) > 0).length;
  const whWord = whCount === 1 ? '1 warehouse' : `${whCount} warehouses`;
  const reply = `Available stock for **${item.name}** (${itemCode}) is **${totalAvailable.toLocaleString('en-IN')} units** across ${whWord} valued at **${valFormatted}** as of ${asOfStr}.`;

  const tableRows = rows.map(r => {
    const qty = parseFloat(r.available_qty) || 0;
    const rowVal = qty * unitPrice;
    return {
      'Warehouse': r.warehouse_name || 'Main Warehouse',
      'Quantity': `${qty.toLocaleString('en-IN')} units`,
      'Value': formatCurrency(rowVal)
    };
  });

  tableRows.push({
    'Warehouse': 'Total',
    'Quantity': `${totalAvailable.toLocaleString('en-IN')} units`,
    'Value': valFormatted
  });

  const table = {
    title: `Stock by Warehouse - ${item.name} (${itemCode})`,
    columns: ['Warehouse', 'Quantity', 'Value'],
    rows: tableRows
  };

  return {
    reply,
    intent: 'GET_STOCK_LEVEL',
    data: { itemId: item.id, itemCode, itemName: item.name, totalAvailable, totalValue, breakdown: rows },
    table,
    suggestions,
    keyMetrics: [
      { label: 'Total Units', value: `${totalAvailable.toLocaleString('en-IN')} units`, highlight: true },
      { label: 'Warehouses with Stock', value: whWord },
      { label: 'Total Value', value: valFormatted }
    ]
  };
}

module.exports = { handle: handleStockLevel };
