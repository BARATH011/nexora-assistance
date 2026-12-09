/**
 * Handler for GET_EMPLOYEE_SALES
 * Computes invoiced sales, invoice count, and top customers from sales_invoice for the employee.
 */
const sql = require('mssql');
const { resolveEmployee } = require('../../../entityResolver');
const { resolveDates } = require('../../../dateResolver');
const { formatCurrency, formatDateDisplay } = require('../../../formatters');
const { enforceHandlerScreenAccess } = require('../../../permissionChecker');
const screenPermissions = require('../semantic/screenPermissions.json');

async function handleEmployeeSales(params, context) {
  const invAuth = await enforceHandlerScreenAccess(context, screenPermissions.sales_invoice, { accessType: 'list' });
  if (!invAuth.allowed) return invAuth.response;
  if (params?.employeeName || params?.employeeCode) {
    const empAuth = await enforceHandlerScreenAccess(context, screenPermissions.employee, { accessType: 'list' });
    if (!empAuth.allowed) return empAuth.response;
  }

  const { pool, req, user } = context;
  const loggedInEmpId = user?.emp_id || req?.user?.emp_id || null;

  // 1. Resolve Employee
  const resolution = await resolveEmployee(params.employeeName, pool, loggedInEmpId);
  if (resolution.needsClarification) {
    return {
      reply: resolution.message,
      intent: 'GET_EMPLOYEE_SALES',
      needsClarification: true,
      options: resolution.options
    };
  }
  if (resolution.notFound) {
    return {
      reply: resolution.message,
      intent: 'GET_EMPLOYEE_SALES'
    };
  }

  const emp = resolution.match;

  // 2. Resolve Dates (defaults to this month if period not specified or specified 'this month')
  const dateRes = resolveDates(params.period || 'this month', params.fromDate, params.toDate);
  if (dateRes.needsClarification || dateRes.hasError) {
    return { reply: dateRes.clarificationMessage || dateRes.errorReply, intent: 'GET_EMPLOYEE_SALES', needsClarification: true };
  }
  const { fromDate, toDate } = dateRes;

  // 3. Query total sales and invoice count
  const summaryQuery = `
    SELECT 
      COUNT(si.id) AS invoice_count,
      ISNULL(SUM(si.total), 0) AS total_sales
    FROM sales_invoice si
    WHERE si.sales_emp_id = @salesEmpId
      AND si.invoice_date >= @fromDate
      AND si.invoice_date <= @toDate
      AND si.is_active = 1;
  `;

  const summaryResult = await pool.request()
    .input('salesEmpId', sql.Int, emp.id)
    .input('fromDate', sql.Date, fromDate)
    .input('toDate', sql.Date, toDate)
    .query(summaryQuery);

  const summary = summaryResult.recordset[0] || { invoice_count: 0, total_sales: 0 };
  const totalSales = parseFloat(summary.total_sales) || 0;
  const invoiceCount = parseInt(summary.invoice_count, 10) || 0;

  // 4. Query top 5 customers for this employee in the period
  const topCustQuery = `
    SELECT TOP 5
      bp.code AS customer_code,
      bp.name AS customer_name,
      COUNT(si.id) AS invoice_count,
      SUM(si.total) AS total_sales
    FROM sales_invoice si
    INNER JOIN businesspartners bp ON si.customer_id = bp.id
    WHERE si.sales_emp_id = @salesEmpId
      AND si.invoice_date >= @fromDate
      AND si.invoice_date <= @toDate
      AND si.is_active = 1
    GROUP BY bp.code, bp.name
    ORDER BY total_sales DESC;
  `;

  const topCustResult = await pool.request()
    .input('salesEmpId', sql.Int, emp.id)
    .input('fromDate', sql.Date, fromDate)
    .input('toDate', sql.Date, toDate)
    .query(topCustQuery);

  const topCustomers = topCustResult.recordset;

  const fromDisplay = formatDateDisplay(fromDate);
  const toDisplay = formatDateDisplay(toDate);
  const empFullName = emp.name || `${emp.first_name || ''} ${emp.last_name || ''}`.trim();

  if (invoiceCount === 0) {
    return {
      reply: `**${empFullName}** has **no sales invoices** recorded between ${fromDisplay} and ${toDisplay}.`,
      intent: 'GET_EMPLOYEE_SALES',
      data: { employeeId: emp.id, totalSales: 0, invoiceCount: 0, fromDate, toDate }
    };
  }

  const invoiceWord = invoiceCount === 1 ? '1 invoice' : `${invoiceCount} invoices`;
  const reply = `Total sales for **${empFullName}** from ${fromDisplay} to ${toDisplay}: **${formatCurrency(totalSales)}** across **${invoiceWord}**.`;

  const tableRows = topCustomers.map((c, idx) => ({
    'Rank': `#${idx + 1}`,
    'Customer': `${c.customer_name} (${c.customer_code})`,
    'Invoices': c.invoice_count,
    'Total Sales': formatCurrency(c.total_sales)
  }));

  // Summary row
  tableRows.push({
    'Rank': 'Total',
    'Customer': 'All Customers',
    'Invoices': invoiceCount,
    'Total Sales': formatCurrency(totalSales)
  });

  return {
    reply,
    intent: 'GET_EMPLOYEE_SALES',
    data: {
      employeeId: emp.id,
      employeeName: empFullName,
      totalSales,
      invoiceCount,
      fromDate,
      toDate,
      topCustomers
    },
    table: {
      columns: ['Rank', 'Customer', 'Invoices', 'Total Sales'],
      rows: tableRows
    }
  };
}

module.exports = {
  handle: handleEmployeeSales
};
