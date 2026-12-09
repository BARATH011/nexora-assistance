/**
 * Handler for GET_PENDING_ORDERS
 * Fetches open/pending sales orders from sales_orders table.
 */
const sql = require('mssql');
const { resolveCustomer, resolveEmployee } = require('../../../entityResolver');
const { formatCurrency, formatDateDisplay, formatEmployeeTag } = require('../../../formatters');
const { enforceHandlerScreenAccess } = require('../../../permissionChecker');
const screenPermissions = require('../semantic/screenPermissions.json');

async function handlePendingOrders(params, context) {
  const auth = await enforceHandlerScreenAccess(context, screenPermissions.sales_order, { accessType: 'list' });
  if (!auth.allowed) return auth.response;

  const { pool } = context;
  const isLargest = params.sortBy === 'value' || params.sort === 'largest' || (params.sort && params.sort.field === 'value') || (params.rawQuery && /\b(largest|highest|biggest|value)\b/i.test(params.rawQuery));
  const isOverdue = Boolean(params.overdue || (params.rawQuery && /\b(overdue)\b/i.test(params.rawQuery)));

  const searchIdent = params.searchRef || params.customerName || params.customerCode || params.employeeName;

  let bp = null;
  let emp = null;

  if (params.customerCode) {
    const resolution = await resolveCustomer(params.customerCode, pool);
    if (resolution.needsClarification) {
      return {
        reply: resolution.message,
        intent: 'GET_PENDING_ORDERS',
        needsClarification: true,
        options: resolution.options
      };
    }
    if (resolution.notFound) {
      return { reply: resolution.message, intent: 'GET_PENDING_ORDERS' };
    }
    bp = resolution.match;
  } else if (params.employeeId) {
    const empRes = await pool.request()
      .input('id', params.employeeId)
      .query(`SELECT e.id, e.emp_no, e.emp_code, e.first_name, e.last_name, bd.name AS branch_name,
                     CONCAT(ISNULL(e.first_name, ''), ' ', ISNULL(e.last_name, '')) AS name 
              FROM employee e
              LEFT JOIN branch_details bd ON e.branch_id = bd.id
              WHERE e.id = @id`);
    if (empRes.recordset.length > 0) {
      emp = empRes.recordset[0];
    }
  } else if (searchIdent) {
    // Try customer first
    const custRes = await resolveCustomer(searchIdent, pool);
    if (custRes.needsClarification) {
      return {
        reply: custRes.message,
        intent: 'GET_PENDING_ORDERS',
        needsClarification: true,
        options: custRes.options
      };
    }
    if (!custRes.notFound) {
      bp = custRes.match;
    } else {
      // Try employee
      const empRes = await resolveEmployee(searchIdent, pool);
      if (empRes.needsClarification) {
        return {
          reply: empRes.message,
          intent: 'GET_PENDING_ORDERS',
          needsClarification: true,
          options: empRes.options
        };
      }
      if (!empRes.notFound) {
        emp = empRes.match;
      } else {
        return {
          reply: `I couldn't find a customer or employee matching '${searchIdent}' to filter pending orders.`,
          intent: 'GET_PENDING_ORDERS'
        };
      }
    }
  }

  // Same status filter as Sales Order register for open orders
  let whereClauses = ["so.status = 'Open'", "(so.is_active = 1 OR so.is_active IS NULL)"];

  if (bp) {
    whereClauses.push('so.customer_id = @customerId');
  }
  if (emp) {
    whereClauses.push('so.sales_emp_id = @employeeId');
  }
  if (isOverdue) {
    whereClauses.push('so.due_date < CAST(GETDATE() AS DATE)');
  }

  const whereSql = `WHERE ${whereClauses.join(' AND ')}`;

  // Check if sales_orders_items has is_deleted column (some tenant DBs omit it)
  let hasIsDeleted = true;
  try {
    const colChk = await pool.request().query(`SELECT COL_LENGTH('sales_orders_items', 'is_deleted') AS has_del`);
    hasIsDeleted = Boolean(colChk?.recordset?.[0]?.has_del);
  } catch (_e) {
    hasIsDeleted = true;
  }
  const notDeletedAnd = hasIsDeleted ? 'AND (soi.is_deleted = 0 OR soi.is_deleted IS NULL)' : '';
  const notDeletedWhere = hasIsDeleted ? 'WHERE (soi.is_deleted = 0 OR soi.is_deleted IS NULL)' : '';

  // 1. Separate COUNT of orders, lines, and SUM of remaining value over ALL pending orders
  const aggReq = pool.request();
  if (bp) aggReq.input('customerId', bp.id);
  if (emp) aggReq.input('employeeId', emp.id);

  const aggResult = await aggReq.query(`
    WITH PendingLines AS (
      SELECT 
        soi.order_id,
        soi.id AS line_id,
        soi.quantity,
        soi.delivery_remaining_qty,
        soi.total AS line_total,
        CASE 
          WHEN ISNULL(soi.quantity, 0) > 0 
          THEN soi.total * (CAST(soi.delivery_remaining_qty AS FLOAT) / CAST(soi.quantity AS FLOAT))
          ELSE 0 
        END AS line_remaining_value
      FROM sales_orders_items soi
      INNER JOIN sales_orders so ON so.id = soi.order_id
      ${whereSql}
        ${notDeletedAnd}
        AND soi.delivery_status <> 2
        AND soi.delivery_remaining_qty > 0
    )
    SELECT 
      COUNT(DISTINCT pl.order_id) AS total_orders,
      COUNT(pl.line_id) AS total_lines,
      ISNULL(SUM(pl.line_remaining_value), 0) AS total_remaining_value
    FROM PendingLines pl;
  `);

  const totalOrders = aggResult.recordset[0]?.total_orders || 0;
  const totalLines = aggResult.recordset[0]?.total_lines || 0;
  const totalRemainingValue = parseFloat(aggResult.recordset[0]?.total_remaining_value) || 0;

  let targetPhrase = '';
  if (bp) {
    targetPhrase = ` for **${bp.name.trim()}** (${bp.code.trim()})`;
  } else if (emp) {
    const empName = (emp.name || `${emp.first_name || ''} ${emp.last_name || ''}`).trim();
    const empCode = (emp.emp_no || emp.emp_code || '').trim();
    const empTag = formatEmployeeTag(emp, empCode);
    targetPhrase = ` for **${empName}**${empTag ? ' (' + empTag + ')' : ''}`;
  }

  const definitionLine = "*Pending orders are defined as active 'Open' sales orders with undelivered line quantities in the Sales Order register.*";

  if (totalOrders === 0) {
    const orderNounZero = isOverdue ? 'overdue pending sales orders' : 'pending sales orders';
    return {
      reply: `No ${orderNounZero} found${targetPhrase}.\n${definitionLine}`,
      intent: 'GET_PENDING_ORDERS',
      suggestions: [
        'Total sales this month',
        'Top 10 customers by sales this year',
        'Top 10 customers by outstanding'
      ]
    };
  }

  // 2. Pagination calculation
  const page = Math.max(1, parseInt(params.page, 10) || 1);
  const isExport = Boolean(params.exportAll);
  const pageSize = isExport ? 5000 : Math.min(100, Math.max(1, parseInt(params.pageSize, 10) || 10));
  const offset = isExport ? 0 : (page - 1) * pageSize;
  const limit = pageSize;

  // Stable sort with unique tie-breaker (so.id)
  const orderByClause = isOverdue
    ? (isLargest
        ? 'ORDER BY SUM(pl.line_remaining_value) DESC, so.due_date ASC, so.id ASC'
        : 'ORDER BY so.due_date ASC, so.id ASC')
    : (isLargest
        ? 'ORDER BY SUM(pl.line_remaining_value) DESC, so.order_date DESC, so.id DESC'
        : 'ORDER BY so.order_date DESC, so.id DESC');

  const listReq = pool.request();
  if (bp) listReq.input('customerId', bp.id);
  if (emp) listReq.input('employeeId', emp.id);
  listReq.input('offset', sql.Int, offset);
  listReq.input('limit', sql.Int, limit);

  const query = `
    WITH PendingLines AS (
      SELECT 
        soi.order_id,
        soi.id AS line_id,
        soi.quantity,
        soi.delivery_remaining_qty,
        soi.total AS line_total,
        CASE 
          WHEN ISNULL(soi.quantity, 0) > 0 
          THEN soi.total * (CAST(soi.delivery_remaining_qty AS FLOAT) / CAST(soi.quantity AS FLOAT))
          ELSE 0 
        END AS line_remaining_value
      FROM sales_orders_items soi
      INNER JOIN sales_orders so ON so.id = soi.order_id
      ${whereSql}
        ${notDeletedAnd}
        AND soi.delivery_status <> 2
        AND soi.delivery_remaining_qty > 0
    ),
    OrderDeliveredCheck AS (
      SELECT 
        soi.order_id,
        SUM(CASE 
          WHEN soi.delivery_status = 2 
            OR (ISNULL(soi.quantity, 0) > ISNULL(soi.delivery_remaining_qty, 0))
          THEN 1 ELSE 0 
        END) AS delivered_line_count
      FROM sales_orders_items soi
      ${notDeletedWhere}
      GROUP BY soi.order_id
    )
    SELECT 
      so.id AS order_id,
      so.order_no,
      so.order_date,
      so.due_date,
      DATEDIFF(day, so.due_date, CAST(GETDATE() AS DATE)) AS days_overdue,
      ISNULL(bp.name, so.name) AS customer_name,
      ISNULL(bp.code, '') AS customer_code,
      so.total AS order_total,
      COUNT(pl.line_id) AS pending_lines,
      SUM(pl.line_remaining_value) AS remaining_value,
      CASE 
        WHEN ISNULL(odc.delivered_line_count, 0) > 0 THEN 'Partially delivered'
        ELSE 'Not delivered'
      END AS delivery_status
    FROM sales_orders so
    INNER JOIN PendingLines pl ON so.id = pl.order_id
    LEFT JOIN OrderDeliveredCheck odc ON so.id = odc.order_id
    LEFT JOIN businesspartners bp ON so.customer_id = bp.id
    ${whereSql}
    GROUP BY so.id, so.order_no, so.order_date, so.due_date, ISNULL(bp.name, so.name), ISNULL(bp.code, ''), so.total, odc.delivered_line_count
    ${orderByClause}
    OFFSET @offset ROWS
    FETCH NEXT @limit ROWS ONLY;
  `;

  const result = await listReq.query(query);
  const rows = result.recordset;

  const shownCount = rows.length;
  const orderNoun = totalOrders === 1
    ? (isOverdue ? '1 overdue pending sales order' : '1 pending sales order')
    : (isOverdue ? `${totalOrders.toLocaleString('en-IN')} overdue pending sales orders` : `${totalOrders.toLocaleString('en-IN')} pending sales orders`);
  const lineNoun = totalLines === 1 ? '1 line' : `${totalLines.toLocaleString('en-IN')} lines`;

  const reply = `${orderNoun} (${lineNoun}) worth **${formatCurrency(totalRemainingValue)}** still to be delivered${targetPhrase}.\n${definitionLine}`;

  const tableColumns = isOverdue
    ? ['Order No', 'Customer', 'Order Date', 'Due Date', 'Days Overdue', 'Order Total', 'Remaining Value', 'Delivery Status']
    : ['Order No', 'Customer', 'Order Date', 'Due Date', 'Order Total', 'Remaining Value', 'Delivery Status'];

  const tableRows = rows.map(r => {
    const rowObj = {
      'Order No': r.order_no,
      'Customer': `${(r.customer_name || '').trim()} ${r.customer_code ? '(' + r.customer_code.trim() + ')' : ''}`.trim(),
      'Order Date': formatDateDisplay(r.order_date),
      'Due Date': formatDateDisplay(r.due_date)
    };
    if (isOverdue) {
      const days = r.days_overdue != null ? r.days_overdue : 0;
      rowObj['Days Overdue'] = `${days} day${days === 1 ? '' : 's'}`;
    }
    rowObj['Order Total'] = formatCurrency(r.order_total);
    rowObj['Remaining Value'] = formatCurrency(r.remaining_value);
    rowObj['Delivery Status'] = r.delivery_status;
    return rowObj;
  });

  const tableTitle = isOverdue
    ? (isLargest ? 'Overdue Pending Sales Orders (Largest by Remaining Value)' : 'Overdue Pending Sales Orders (Most Overdue)')
    : (isLargest ? 'Pending Sales Orders (Largest by Remaining Value)' : 'Pending Sales Orders (Latest)');

  const hasMore = (offset + rows.length) < totalOrders;
  const table = {
    title: tableTitle,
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

  let topCustomerName = '';
  if (!bp) {
    const topCustReq = pool.request();
    if (emp) topCustReq.input('employeeId', emp.id);

    const custWhereSql = emp
      ? "WHERE so.status = 'Open' AND (so.is_active = 1 OR so.is_active IS NULL) AND so.sales_emp_id = @employeeId"
      : "WHERE so.status = 'Open' AND (so.is_active = 1 OR so.is_active IS NULL)";

    const topCustResult = await topCustReq.query(`
      WITH PendingLines AS (
        SELECT 
          soi.order_id,
          CASE 
            WHEN ISNULL(soi.quantity, 0) > 0 
            THEN soi.total * (CAST(soi.delivery_remaining_qty AS FLOAT) / CAST(soi.quantity AS FLOAT))
            ELSE 0 
          END AS line_remaining_value
        FROM sales_orders_items soi
        INNER JOIN sales_orders so ON so.id = soi.order_id
        ${custWhereSql}
          ${notDeletedAnd}
          AND soi.delivery_status <> 2
          AND soi.delivery_remaining_qty > 0
      )
      SELECT TOP 1
        ISNULL(bp.name, so.name) AS customer_name,
        SUM(pl.line_remaining_value) AS total_pending_value
      FROM sales_orders so
      INNER JOIN PendingLines pl ON so.id = pl.order_id
      LEFT JOIN businesspartners bp ON so.customer_id = bp.id
      ${custWhereSql}
      GROUP BY ISNULL(bp.name, so.name)
      ORDER BY total_pending_value DESC;
    `);
    topCustomerName = (topCustResult.recordset[0]?.customer_name || '').trim();
  }

  const suggestions = isOverdue
    ? [
        isLargest ? 'Latest overdue pending orders' : 'Largest overdue pending orders',
        'Pending sales orders'
      ]
    : [
        isLargest ? 'Latest pending orders' : 'Largest pending orders',
        'Overdue pending orders'
      ];

  if (topCustomerName) {
    suggestions.push(`Pending orders for ${topCustomerName}`);
  } else {
    suggestions.push('Top 10 customers by sales this year');
  }

  return {
    reply,
    intent: 'GET_PENDING_ORDERS',
    data: { totalOrders, totalLines, totalRemainingValue, shownCount, orders: rows },
    table,
    suggestions,
    keyMetrics: [
      { label: 'Pending Orders', value: String(totalOrders), highlight: true },
      { label: 'Pending Lines', value: String(totalLines) },
      { label: 'Remaining Value', value: formatCurrency(totalRemainingValue) },
      { label: 'Status', value: 'Open (Undelivered)' }
    ]
  };
}

module.exports = { handle: handlePendingOrders };
