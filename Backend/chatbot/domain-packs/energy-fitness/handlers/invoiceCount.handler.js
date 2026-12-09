/**
 * Handler for GET_INVOICE_COUNT
 * Fetches count and status split of sales invoices from sales_invoice table.
 */
const sql = require('mssql');
const { resolveCustomer } = require('../../../entityResolver');
const { resolveDates } = require('../../../dateResolver');
const { enforceHandlerScreenAccess } = require('../../../permissionChecker');
const screenPermissions = require('../semantic/screenPermissions.json');

async function handleInvoiceCount(params, context) {
  const auth = await enforceHandlerScreenAccess(context, screenPermissions.sales_invoice, { accessType: 'list' });
  if (!auth.allowed) return auth.response;

  const { pool } = context;
  const customerIdent = params.customerCode || params.customerName;

  let bp = null;
  if (customerIdent) {
    const resolution = await resolveCustomer(customerIdent, pool);
    if (resolution.needsClarification) {
      return {
        reply: resolution.message,
        intent: 'GET_INVOICE_COUNT',
        needsClarification: true,
        options: resolution.options
      };
    }
    if (resolution.notFound) {
      return { reply: resolution.message, intent: 'GET_INVOICE_COUNT' };
    }
    bp = resolution.match;
  }

  const dateRes = resolveDates(params.period || '', params.fromDate, params.toDate, new Date(), 'year');
  if (dateRes.needsClarification || dateRes.hasError) {
    return { reply: dateRes.clarificationMessage || dateRes.errorReply, intent: 'GET_INVOICE_COUNT', needsClarification: true };
  }
  const { fromDate, toDate, periodLabel } = dateRes;

  let whereClause = `WHERE (invoice_date >= @fromDate AND invoice_date <= @toDate OR posting_date >= @fromDate AND posting_date <= @toDate)`;
  if (bp) {
    whereClause += ` AND customer_id = @customerId`;
  }

  const query = `
    SELECT 
      ISNULL(status, 'Open') AS status,
      COUNT(*) AS count,
      SUM(ISNULL(total, 0)) AS total_val
    FROM sales_invoice
    ${whereClause}
    GROUP BY ISNULL(status, 'Open')
    ORDER BY count DESC;
  `;

  const req = pool.request()
    .input('fromDate', sql.Date, fromDate)
    .input('toDate', sql.Date, toDate);

  if (bp) {
    req.input('customerId', sql.Int, bp.id);
  }

  const result = await req.query(query);
  const rows = result.recordset;

  let totalCount = 0;
  rows.forEach(r => { totalCount += r.count; });

  const scopeTarget = bp ? `for **${bp.name}** (${bp.code})` : 'across all customers';

  if (totalCount === 0) {
    return {
      reply: `No sales invoices found ${scopeTarget} ${periodLabel}.`,
      intent: 'GET_INVOICE_COUNT',
      options: [
        { label: 'Total sales this month', value: 'Total sales this month' },
        { label: 'Pending sales orders', value: 'Pending sales orders' }
      ]
    };
  }

  const statusSummary = rows.map(r => `${r.count} ${r.status}`).join(', ');
  const reply = `Total sales invoices ${scopeTarget} ${periodLabel}: **${totalCount}** (${statusSummary}).`;

  const table = {
    columns: ['Status', 'Invoice Count', 'Period'],
    rows: rows.map(r => ({
      'Status': r.status,
      'Invoice Count': r.count,
      'Period': periodLabel
    }))
  };

  const options = [
    { label: 'Total sales this month', value: 'Total sales this month' },
    { label: 'Top 10 customers by outstanding', value: 'Top 10 customers by outstanding' },
    { label: 'Pending sales orders', value: 'Pending sales orders' }
  ];

  return {
    reply,
    intent: 'GET_INVOICE_COUNT',
    data: { totalCount, breakdown: rows, periodLabel },
    table,
    options
  };
}

module.exports = { handle: handleInvoiceCount };
