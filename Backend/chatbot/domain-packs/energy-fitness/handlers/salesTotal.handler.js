/**
 * Handler for GET_SALES_TOTAL
 * Fetches total invoiced sales (by company, customer, employee, or period) from sales_invoice table.
 */
const sql = require('mssql');
const { resolveCustomer, resolveEmployee } = require('../../../entityResolver');
const { resolveDates } = require('../../../dateResolver');
const { formatCurrency } = require('../../../formatters');
const { enforceHandlerScreenAccess } = require('../../../permissionChecker');
const screenPermissions = require('../semantic/screenPermissions.json');

async function handleSalesTotal(params, context) {
  const auth = await enforceHandlerScreenAccess(context, screenPermissions.sales_invoice, { accessType: 'list' });
  if (!auth.allowed) return auth.response;
  if (params?.employeeName) {
    const empAuth = await enforceHandlerScreenAccess(context, screenPermissions.employee, { accessType: 'list' });
    if (!empAuth.allowed) return empAuth.response;
  }

  const { pool, user } = context;
  const customerIdent = params.customerCode || params.customerName;
  const empIdent = params.employeeName;

  let bp = null;
  if (customerIdent) {
    const resolution = await resolveCustomer(customerIdent, pool);
    if (resolution.needsClarification) {
      return {
        reply: resolution.message,
        intent: 'GET_SALES_TOTAL',
        needsClarification: true,
        options: resolution.options
      };
    }
    if (resolution.notFound) {
      return { reply: resolution.message, intent: 'GET_SALES_TOTAL' };
    }
    bp = resolution.match;
  }

  let emp = null;
  if (empIdent) {
    const resolution = await resolveEmployee(empIdent, pool, user?.employee_id);
    if (resolution.needsClarification) {
      return {
        reply: resolution.message,
        intent: 'GET_SALES_TOTAL',
        needsClarification: true,
        options: resolution.options
      };
    }
    if (!resolution.notFound) {
      emp = resolution.match;
    }
  }

  const dateRes = resolveDates(params.period || '', params.fromDate, params.toDate, new Date(), 'month');
  if (dateRes.needsClarification || dateRes.hasError) {
    return { reply: dateRes.clarificationMessage || dateRes.errorReply, intent: 'GET_SALES_TOTAL', needsClarification: true };
  }
  const { fromDate, toDate, periodLabel } = dateRes;

  let whereClause = `WHERE (invoice_date >= @fromDate AND invoice_date <= @toDate OR posting_date >= @fromDate AND posting_date <= @toDate) AND status != 'Cancelled'`;

  if (bp) {
    whereClause += ` AND customer_id = @customerId`;
  }
  if (emp) {
    whereClause += ` AND sales_emp_id = @empId`;
  }

  const query = `
    SELECT 
      COUNT(*) AS invoice_count,
      ISNULL(SUM(total), 0) AS total_sales,
      ISNULL(SUM(paid_amount), 0) AS total_collected,
      ISNULL(SUM(balance_amount), 0) AS total_balance
    FROM sales_invoice
    ${whereClause};
  `;

  const req = pool.request()
    .input('fromDate', sql.Date, fromDate)
    .input('toDate', sql.Date, toDate);

  if (bp) req.input('customerId', sql.Int, bp.id);
  if (emp) req.input('empId', sql.Int, emp.id);

  const result = await req.query(query);
  const data = result.recordset[0] || { invoice_count: 0, total_sales: 0, total_collected: 0, total_balance: 0 };

  const totalFormatted = formatCurrency(data.total_sales);
  let scope = 'overall';
  if (bp && emp) {
    scope = `for **${bp.name}** under **${emp.name}**`;
  } else if (bp) {
    scope = `for **${bp.name}** (${bp.code})`;
  } else if (emp) {
    scope = `for **${emp.name}**`;
  }

  const invWord = data.invoice_count === 1 ? '1 invoice' : `${data.invoice_count} invoices`;
  const reply = `Total invoiced sales ${scope} ${periodLabel}: **${totalFormatted}** across ${invWord}.`;

  const table = {
    columns: ['Metric', 'Amount / Count', 'Period'],
    rows: [
      { 'Metric': 'Total Invoiced Sales', 'Amount / Count': totalFormatted, 'Period': periodLabel },
      { 'Metric': 'Total Invoices', 'Amount / Count': String(data.invoice_count), 'Period': periodLabel },
      { 'Metric': 'Collected Amount', 'Amount / Count': formatCurrency(data.total_collected), 'Period': periodLabel },
      { 'Metric': 'Balance Outstanding', 'Amount / Count': formatCurrency(data.total_balance), 'Period': periodLabel }
    ]
  };

  const options = [
    { label: 'Total sales this year', value: 'Total sales this year' },
    { label: 'Pending sales orders', value: 'Pending sales orders' },
    { label: 'Top 10 customers by outstanding', value: 'Top 10 customers by outstanding' }
  ];

  return {
    reply,
    intent: 'GET_SALES_TOTAL',
    data: { ...data, totalFormatted, periodLabel },
    table,
    options
  };
}

module.exports = { handle: handleSalesTotal };
