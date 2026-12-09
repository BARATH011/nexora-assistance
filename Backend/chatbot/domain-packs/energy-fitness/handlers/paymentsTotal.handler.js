/**
 * Handler for GET_PAYMENTS_TOTAL
 * Fetches total vendor payments / outgoing payments from outgoing_payments table.
 */
const sql = require('mssql');
const { resolveCustomer } = require('../../../entityResolver');
const { resolveDates } = require('../../../dateResolver');
const { formatCurrency } = require('../../../formatters');
const { enforceHandlerScreenAccess } = require('../../../permissionChecker');
const screenPermissions = require('../semantic/screenPermissions.json');

async function handlePaymentsTotal(params, context) {
  const auth = await enforceHandlerScreenAccess(context, screenPermissions.outgoing_payment, { accessType: 'list' });
  if (!auth.allowed) return auth.response;

  const { pool } = context;
  const vendorIdent = params.vendorName || params.customerCode || params.customerName;

  let bp = null;
  if (vendorIdent) {
    const resolution = await resolveCustomer(vendorIdent, pool, 'Vendor');
    if (resolution.needsClarification) {
      return {
        reply: resolution.message,
        intent: 'GET_PAYMENTS_TOTAL',
        needsClarification: true,
        options: resolution.options
      };
    }
    if (!resolution.notFound) {
      bp = resolution.match;
    }
  }

  const dateRes = resolveDates(params.period || '', params.fromDate, params.toDate, new Date(), 'month');
  if (dateRes.needsClarification || dateRes.hasError) {
    return { reply: dateRes.clarificationMessage || dateRes.errorReply, intent: 'GET_PAYMENTS_TOTAL', needsClarification: true };
  }
  const { fromDate, toDate, periodLabel } = dateRes;

  let whereClause = `WHERE (document_date >= @fromDate AND document_date <= @toDate OR posting_date >= @fromDate AND posting_date <= @toDate)`;
  if (bp) {
    whereClause += ` AND vendor_id = @vendorId`;
  }

  const query = `
    SELECT 
      COUNT(*) AS payment_count,
      ISNULL(SUM(payment_amount), 0) AS total_paid
    FROM outgoing_payments
    ${whereClause};
  `;

  const req = pool.request()
    .input('fromDate', sql.Date, fromDate)
    .input('toDate', sql.Date, toDate);

  if (bp) req.input('vendorId', sql.Int, bp.id);

  const result = await req.query(query);
  const data = result.recordset[0] || { payment_count: 0, total_paid: 0 };

  const totalFormatted = formatCurrency(data.total_paid);
  const scope = bp ? `to vendor **${bp.name}** (${bp.code})` : 'overall';

  const payWord = data.payment_count === 1 ? '1 payment' : `${data.payment_count} payments`;
  const reply = `Total vendor payments ${scope} ${periodLabel}: **${totalFormatted}** across ${payWord}.`;

  const table = {
    columns: ['Metric', 'Amount / Count', 'Period'],
    rows: [
      { 'Metric': 'Total Outgoing Payments', 'Amount / Count': totalFormatted, 'Period': periodLabel },
      { 'Metric': 'Payment Count', 'Amount / Count': String(data.payment_count), 'Period': periodLabel }
    ]
  };

  const options = [
    { label: 'Total customer receipts this month', value: 'Total customer receipts this month' },
    { label: 'Pending purchase orders', value: 'Pending purchase orders' },
    { label: 'Total purchases this year', value: 'Total purchases this year' }
  ];

  return {
    reply,
    intent: 'GET_PAYMENTS_TOTAL',
    data: { ...data, totalFormatted, periodLabel },
    table,
    options
  };
}

module.exports = { handle: handlePaymentsTotal };
