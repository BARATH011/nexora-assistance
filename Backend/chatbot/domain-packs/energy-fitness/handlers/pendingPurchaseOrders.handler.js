/**
 * Handler for GET_PENDING_PURCHASE_ORDERS
 * Fetches open/pending purchase orders using Purchase Order register conditions.
 */
const sql = require('mssql');
const { resolveCustomer } = require('../../../entityResolver');
const { formatCurrency, formatDateDisplay } = require('../../../formatters');
const { enforceHandlerScreenAccess } = require('../../../permissionChecker');
const screenPermissions = require('../semantic/screenPermissions.json');

async function handlePendingPurchaseOrders(params, context) {
  const auth = await enforceHandlerScreenAccess(context, screenPermissions.purchase_order, { accessType: 'list' });
  if (!auth.allowed) return auth.response;

  const { pool } = context;
  const isLargest = params.sortBy === 'value' || params.sort === 'largest' || (params.sort && params.sort.field === 'value') || (params.rawQuery && /\b(largest|highest|biggest|value)\b/i.test(params.rawQuery));
  const isOverdue = Boolean(params.overdue || (params.rawQuery && /\boverdue\b/i.test(params.rawQuery)));

  const vendorIdent = params.vendorName || params.customerCode || params.customerName;

  let bp = null;
  if (vendorIdent) {
    const resolution = await resolveCustomer(vendorIdent, pool, 'Vendor');
    if (resolution.needsClarification) {
      return {
        reply: resolution.message,
        intent: 'GET_PENDING_PURCHASE_ORDERS',
        needsClarification: true,
        options: resolution.options
      };
    }
    if (resolution.notFound) {
      return {
        reply: resolution.message,
        intent: 'GET_PENDING_PURCHASE_ORDERS'
      };
    }
    bp = resolution.match;
  }

  // Register open order conditions:
  // Header: status 'Open' and active
  let whereClauses = ["po.status = 'Open'", "(po.is_active = 1 OR po.is_active IS NULL)"];

  if (bp) {
    whereClauses.push('po.vendor_id = @vendorId');
  }
  if (isOverdue) {
    whereClauses.push('po.due_date < CAST(GETDATE() AS DATE)');
  }

  const whereSql = `WHERE ${whereClauses.join(' AND ')}`;

  // 1. Separate COUNT of orders, lines, and SUM of remaining value over ALL pending orders
  const aggReq = pool.request();
  if (bp) aggReq.input('vendorId', sql.Int, bp.id);

  const aggResult = await aggReq.query(`
    WITH PendingLines AS (
      SELECT 
        poi.order_id,
        poi.id AS line_id,
        poi.quantity,
        poi.remaining_qty,
        poi.total AS line_total,
        CASE 
          WHEN ISNULL(poi.quantity, 0) > 0 
          THEN ISNULL(poi.total, 0) * (CAST(poi.remaining_qty AS FLOAT) / CAST(poi.quantity AS FLOAT))
          ELSE 0 
        END AS line_remaining_value
      FROM purchase_orders_items poi
      INNER JOIN purchase_orders po ON po.id = poi.order_id
      ${whereSql}
        AND (poi.is_deleted = 0 OR poi.is_deleted IS NULL)
        AND poi.status <> 2
        AND poi.remaining_qty > 0
    ),
    MatchingOrders AS (
      SELECT po.id
      FROM purchase_orders po
      ${whereSql}
    )
    SELECT 
      (SELECT COUNT(*) FROM MatchingOrders) AS total_orders,
      (SELECT COUNT(pl.line_id) FROM PendingLines pl) AS total_lines,
      (SELECT ISNULL(SUM(pl.line_remaining_value), 0) FROM PendingLines pl) AS total_remaining_value,
      (SELECT ISNULL(SUM(po.total), 0) FROM purchase_orders po ${whereSql} AND po.id IN (SELECT DISTINCT order_id FROM PendingLines)) AS total_remaining_incl,
      (SELECT COUNT(*) FROM MatchingOrders mo WHERE mo.id NOT IN (SELECT DISTINCT order_id FROM PendingLines)) AS zero_line_orders_count;
  `);

  const totalOrders = aggResult.recordset[0]?.total_orders || 0;
  const totalLines = aggResult.recordset[0]?.total_lines || 0;
  const totalRemainingValue = parseFloat(aggResult.recordset[0]?.total_remaining_value) || 0;
  const totalRemainingValueIncl = parseFloat(aggResult.recordset[0]?.total_remaining_incl) || 0;
  const zeroLineOrdersCount = aggResult.recordset[0]?.zero_line_orders_count || 0;

  const targetPhrase = bp ? ` for vendor **${bp.name.trim()}** (${bp.code.trim()})` : '';
  const definitionLine = "*Pending purchase orders are defined as active 'Open' purchase orders with unreceived line quantities in the Purchase Order register.*";

  if (totalOrders === 0) {
    const orderNounZero = isOverdue ? 'overdue pending purchase orders' : 'pending purchase orders';
    return {
      reply: `No ${orderNounZero} found${targetPhrase}.\n${definitionLine}`,
      intent: 'GET_PENDING_PURCHASE_ORDERS',
      suggestions: [
        'Largest pending purchase orders',
        'Overdue purchase orders',
        'Top 10 vendors by outstanding'
      ]
    };
  }

  // 2. Pagination calculation
  const page = Math.max(1, parseInt(params.page, 10) || 1);
  const isExport = Boolean(params.exportAll);
  const pageSize = isExport ? 5000 : Math.min(100, Math.max(1, parseInt(params.pageSize, 10) || 10));
  const offset = isExport ? 0 : (page - 1) * pageSize;
  const limit = pageSize;

  let orderByClause = 'ORDER BY po.order_date DESC, po.id DESC';
  if (isLargest) {
    orderByClause = 'ORDER BY remaining_value DESC, po.id DESC';
  } else if (isOverdue) {
    orderByClause = 'ORDER BY po.due_date ASC, po.id DESC'; // most overdue first
  }

  const listReq = pool.request();
  if (bp) listReq.input('vendorId', sql.Int, bp.id);
  listReq.input('offset', sql.Int, offset);
  listReq.input('limit', sql.Int, limit);

  const query = `
    WITH PendingLines AS (
      SELECT 
        poi.order_id,
        poi.id AS line_id,
        poi.quantity,
        poi.remaining_qty,
        poi.total AS line_total,
        CASE 
          WHEN ISNULL(poi.quantity, 0) > 0 
          THEN ISNULL(poi.total, 0) * (CAST(poi.remaining_qty AS FLOAT) / CAST(poi.quantity AS FLOAT))
          ELSE 0 
        END AS line_remaining_value
      FROM purchase_orders_items poi
      INNER JOIN purchase_orders po ON po.id = poi.order_id
      ${whereSql}
        AND (poi.is_deleted = 0 OR poi.is_deleted IS NULL)
        AND poi.status <> 2
        AND poi.remaining_qty > 0
    ),
    OrderReceiptCheck AS (
      SELECT 
        poi.order_id,
        SUM(CASE 
          WHEN poi.status = 2 
            OR (ISNULL(poi.quantity, 0) > ISNULL(poi.remaining_qty, 0))
          THEN 1 ELSE 0 
        END) AS received_line_count
      FROM purchase_orders_items poi
      WHERE (poi.is_deleted = 0 OR poi.is_deleted IS NULL)
      GROUP BY poi.order_id
    )
    SELECT 
      po.id AS order_id,
      po.order_no,
      po.order_date,
      po.due_date,
      DATEDIFF(day, po.due_date, CAST(GETDATE() AS DATE)) AS days_overdue,
      ISNULL(bp.name, po.name) AS vendor_name,
      ISNULL(bp.code, '') AS vendor_code,
      po.total AS order_total,
      COUNT(pl.line_id) AS pending_lines,
      ISNULL(SUM(pl.line_remaining_value), 0) AS remaining_value,
      CASE 
        WHEN COUNT(pl.line_id) = 0 THEN 'No active items'
        WHEN ISNULL(orc.received_line_count, 0) > 0 THEN 'Partially received'
        ELSE 'Not received'
      END AS receipt_status
    FROM purchase_orders po
    LEFT JOIN PendingLines pl ON po.id = pl.order_id
    LEFT JOIN OrderReceiptCheck orc ON po.id = orc.order_id
    LEFT JOIN businesspartners bp ON po.vendor_id = bp.id
    ${whereSql}
    GROUP BY po.id, po.order_no, po.order_date, po.due_date, ISNULL(bp.name, po.name), ISNULL(bp.code, ''), po.total, orc.received_line_count
    ${orderByClause}
    OFFSET @offset ROWS
    FETCH NEXT @limit ROWS ONLY;
  `;

  const result = await listReq.query(query);
  const rows = result.recordset;

  const shownCount = rows.length;
  const orderNoun = totalOrders === 1
    ? (isOverdue ? '1 overdue pending purchase order' : '1 pending purchase order')
    : (isOverdue ? `${totalOrders.toLocaleString('en-IN')} overdue pending purchase orders` : `${totalOrders.toLocaleString('en-IN')} pending purchase orders`);
  const lineNoun = totalLines === 1 ? '1 line' : `${totalLines.toLocaleString('en-IN')} lines`;

  const noActiveNote = zeroLineOrdersCount > 0 
    ? (zeroLineOrdersCount === 1 ? ' Includes 1 open PO with no active items.' : ` Includes ${zeroLineOrdersCount} open POs with no active items.`)
    : '';

  const reply = `${orderNoun} (${lineNoun}) worth **${formatCurrency(totalRemainingValue)}** excluding VAT (**${formatCurrency(totalRemainingValueIncl)}** including VAT) still to be received${targetPhrase}.${noActiveNote}\n${definitionLine}`;

  const tableColumns = ['PO No', 'Vendor', 'Order Date', 'Due Date', 'Order Total', 'Remaining Value', 'Receipt Status', 'Days Overdue'];

  const tableRows = rows.map(r => {
    const daysOverdue = parseInt(r.days_overdue, 10);
    const overdueLabel = isNaN(daysOverdue) ? '-' : (daysOverdue > 0 ? String(daysOverdue) : '0');

    return {
      'PO No': r.order_no || String(r.order_id),
      'Vendor': `${(r.vendor_name || '').trim()} ${r.vendor_code ? '(' + r.vendor_code.trim() + ')' : ''}`.trim(),
      'Order Date': formatDateDisplay(r.order_date),
      'Due Date': formatDateDisplay(r.due_date),
      'Order Total': formatCurrency(r.order_total),
      'Remaining Value': formatCurrency(r.remaining_value),
      'Receipt Status': r.receipt_status,
      'Days Overdue': overdueLabel
    };
  });

  const hasMore = (offset + rows.length) < totalOrders;
  const table = {
    title: isOverdue ? 'Overdue Purchase Orders' : 'Pending Purchase Orders',
    columns: tableColumns,
    rows: tableRows,
    pagination: {
      total: totalOrders,
      page,
      pageSize,
      hasMore
    },
    truncated: isExport && totalOrders > 5000,
    truncatedMessage: (isExport && totalOrders > 5000) ? 'Exported first 5,000 rows' : null
  };

  // Find vendor with the highest remaining value across these orders for smart suggestion
  const vendorTotals = {};
  for (const r of rows) {
    const vCode = r.vendor_code || r.vendor_name;
    if (vCode) {
      vendorTotals[vCode] = (vendorTotals[vCode] || 0) + (parseFloat(r.remaining_value) || 0);
    }
  }
  let topVendor = null;
  let maxVVal = -1;
  for (const [v, val] of Object.entries(vendorTotals)) {
    if (val > maxVVal) {
      maxVVal = val;
      topVendor = v;
    }
  }

  // Purchasing follow-ups only (never customer ones)
  const suggestions = [];
  if (!isLargest) {
    suggestions.push('Largest pending purchase orders');
  }
  if (!isOverdue) {
    suggestions.push('Overdue purchase orders');
  }
  if (topVendor && (!bp || bp.code !== topVendor)) {
    suggestions.push(`Pending purchase orders for ${topVendor}`);
  } else {
    suggestions.push('Pending purchase orders');
  }
  suggestions.push('Top 10 vendors by outstanding');

  return {
    reply,
    intent: 'GET_PENDING_PURCHASE_ORDERS',
    data: {
      count: totalOrders,
      totalOrders,
      totalLines,
      totalRemainingValue,
      shownCount,
      orders: rows
    },
    table,
    suggestions: suggestions.slice(0, 4)
  };
}

module.exports = { handle: handlePendingPurchaseOrders };

