/**
 * Handler for GET_PURCHASE_TOTAL
 * Fetches total purchase spend from purchase_orders / purchase_invoice table.
 */
const sql = require('mssql');
const { resolveCustomer } = require('../../../entityResolver');
const { resolveDates } = require('../../../dateResolver');
const { formatCurrency } = require('../../../formatters');
const { enforceHandlerScreenAccess } = require('../../../permissionChecker');
const screenPermissions = require('../semantic/screenPermissions.json');

async function handlePurchaseTotal(params, context) {
  const auth = await enforceHandlerScreenAccess(context, screenPermissions.purchase_order, { accessType: 'list' });
  if (!auth.allowed) return auth.response;

  const { pool } = context;
  const vendorIdent = params.vendorName || params.customerCode || params.customerName;

  let bp = null;
  if (vendorIdent) {
    const resolution = await resolveCustomer(vendorIdent, pool, 'Vendor');
    if (resolution.needsClarification) {
      return {
        reply: resolution.message,
        intent: 'GET_PURCHASE_TOTAL',
        needsClarification: true,
        options: resolution.options
      };
    }
    if (!resolution.notFound) {
      bp = resolution.match;
    }
  }

  const dateRes = resolveDates(params.period || '', params.fromDate, params.toDate, new Date(), 'year');
  if (dateRes.needsClarification || dateRes.hasError) {
    return { reply: dateRes.clarificationMessage || dateRes.errorReply, intent: 'GET_PURCHASE_TOTAL', needsClarification: true };
  }
  const { fromDate, toDate, periodLabel } = dateRes;

  let whereClause = `WHERE (order_date >= @fromDate AND order_date <= @toDate OR posting_date >= @fromDate AND posting_date <= @toDate) AND status != 'Cancelled'`;

  if (bp) {
    whereClause += ` AND vendor_id = @vendorId`;
  }

  const query = `
    SELECT 
      COUNT(*) AS po_count,
      ISNULL(SUM(total), 0) AS total_purchase
    FROM purchase_orders
    ${whereClause};
  `;

  const req = pool.request()
    .input('fromDate', sql.Date, fromDate)
    .input('toDate', sql.Date, toDate);

  if (bp) req.input('vendorId', sql.Int, bp.id);

  const result = await req.query(query);
  const data = result.recordset[0] || { po_count: 0, total_purchase: 0 };

  const totalFormatted = formatCurrency(data.total_purchase);
  const scope = bp ? `from vendor **${bp.name}** (${bp.code})` : 'overall';

  const poWord = data.po_count === 1 ? '1 purchase order' : `${data.po_count} purchase orders`;
  const reply = `Total purchase spend ${scope} ${periodLabel}: **${totalFormatted}** across ${poWord}.`;

  const table = {
    columns: ['Metric', 'Amount / Count', 'Period'],
    rows: [
      { 'Metric': 'Total Purchase Spend', 'Amount / Count': totalFormatted, 'Period': periodLabel },
      { 'Metric': 'Purchase Orders Count', 'Amount / Count': String(data.po_count), 'Period': periodLabel }
    ]
  };

  const options = [
    { label: 'Pending purchase orders', value: 'Pending purchase orders' },
    { label: 'Largest pending purchase orders', value: 'Largest pending purchase orders' },
    { label: 'Overdue purchase orders', value: 'Overdue purchase orders' },
    { label: 'Top 10 vendors by outstanding', value: 'Top 10 vendors by outstanding' }
  ];

  return {
    reply,
    intent: 'GET_PURCHASE_TOTAL',
    data: { ...data, totalFormatted, periodLabel },
    table,
    options
  };
}

module.exports = { handle: handlePurchaseTotal };
