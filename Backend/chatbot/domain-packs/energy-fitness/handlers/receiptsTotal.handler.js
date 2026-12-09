/**
 * Handler for GET_RECEIPTS_TOTAL
 * Fetches total customer receipts / incoming payments from incoming_payments table.
 */
const sql = require('mssql');
const { resolveCustomer } = require('../../../entityResolver');
const { resolveDates } = require('../../../dateResolver');
const { formatCurrency } = require('../../../formatters');
const { enforceHandlerScreenAccess } = require('../../../permissionChecker');
const screenPermissions = require('../semantic/screenPermissions.json');

async function handleReceiptsTotal(params, context) {
  const auth = await enforceHandlerScreenAccess(context, screenPermissions.incoming_payment, { accessType: 'list' });
  if (!auth.allowed) return auth.response;

  const { pool } = context;
  const customerIdent = params.customerCode || params.customerName;

  let bp = null;
  if (customerIdent) {
    const resolution = await resolveCustomer(customerIdent, pool);
    if (resolution.needsClarification) {
      return {
        reply: resolution.message,
        intent: 'GET_RECEIPTS_TOTAL',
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
    return { reply: dateRes.clarificationMessage || dateRes.errorReply, intent: 'GET_RECEIPTS_TOTAL', needsClarification: true };
  }
  const { fromDate, toDate, periodLabel } = dateRes;

  let whereClause = `WHERE (document_date >= @fromDate AND document_date <= @toDate OR posting_date >= @fromDate AND posting_date <= @toDate)`;
  if (bp) {
    whereClause += ` AND vendor_id = @customerId`;
  }

  const query = `
    SELECT 
      COUNT(*) AS receipt_count,
      ISNULL(SUM(payment_amount), 0) AS total_received
    FROM incoming_payments
    ${whereClause};
  `;

  const req = pool.request()
    .input('fromDate', sql.Date, fromDate)
    .input('toDate', sql.Date, toDate);

  if (bp) req.input('customerId', sql.Int, bp.id);

  const result = await req.query(query);
  const data = result.recordset[0] || { receipt_count: 0, total_received: 0 };

  const totalFormatted = formatCurrency(data.total_received);
  const scope = bp ? `from **${bp.name}** (${bp.code})` : 'overall';

  const collWord = data.receipt_count === 1 ? '1 collection' : `${data.receipt_count} collections`;
  const reply = `Total customer receipts ${scope} ${periodLabel}: **${totalFormatted}** across ${collWord}.`;

  const table = {
    columns: ['Metric', 'Amount / Count', 'Period'],
    rows: [
      { 'Metric': 'Total Collections / Receipts', 'Amount / Count': totalFormatted, 'Period': periodLabel },
      { 'Metric': 'Receipt Count', 'Amount / Count': String(data.receipt_count), 'Period': periodLabel }
    ]
  };

  const options = [
    { label: 'Total sales this month', value: 'Total sales this month' },
    { label: 'Top 10 customers by outstanding', value: 'Top 10 customers by outstanding' },
    { label: 'Total vendor payments this month', value: 'Total vendor payments this month' }
  ];

  return {
    reply,
    intent: 'GET_RECEIPTS_TOTAL',
    data: { ...data, totalFormatted, periodLabel },
    table,
    options
  };
}

module.exports = { handle: handleReceiptsTotal };
