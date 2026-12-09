/**
 * Handler for GET_ENQUIRY_COUNT
 * Reuses the sales_enquiry table to fetch total enquiry counts and status splits.
 */
const sql = require('mssql');
const { resolveCustomer } = require('../../../entityResolver');
const { resolveDates } = require('../../../dateResolver');
const { formatDateDisplay } = require('../../../formatters');
const { enforceHandlerScreenAccess } = require('../../../permissionChecker');
const screenPermissions = require('../semantic/screenPermissions.json');

async function handleEnquiryCount(params, context) {
  const auth = await enforceHandlerScreenAccess(context, screenPermissions.sales_enquiry, { accessType: 'list' });
  if (!auth.allowed) return auth.response;

  const { pool, req } = context;
  const customerIdent = params.customerCode || params.customerName;

  if (!customerIdent) {
    return {
      reply: 'Please provide the customer name or code to check enquiries (e.g. "Total enquiries for ABC Trading this year").',
      intent: 'GET_ENQUIRY_COUNT',
      needsClarification: true
    };
  }

  // 1. Resolve Customer
  const pendingSpec = { intent: 'GET_ENQUIRY_COUNT', params };
  const resolution = await resolveCustomer(customerIdent, pool, null, pendingSpec);
  if (resolution.needsClarification) {
    return {
      reply: resolution.message,
      intent: 'GET_ENQUIRY_COUNT',
      needsClarification: true,
      options: resolution.options
    };
  }
  if (resolution.notFound) {
    return {
      reply: resolution.message,
      intent: 'GET_ENQUIRY_COUNT'
    };
  }

  const bp = resolution.match;

  // 2. Resolve Dates
  const dateRes = resolveDates(params.period, params.fromDate, params.toDate);
  if (dateRes.needsClarification || dateRes.hasError) {
    return { reply: dateRes.clarificationMessage || dateRes.errorReply, intent: 'GET_ENQUIRY_COUNT', needsClarification: true };
  }
  const { fromDate, toDate, financialYear } = dateRes;

  // 3. Query sales_enquiry for this customer and period
  const query = `
    SELECT 
      ISNULL(status, 'Open') AS status_name,
      COUNT(id) AS enquiry_count
    FROM sales_enquiry
    WHERE customer_id = @customerId
      AND enquiry_date >= @fromDate
      AND enquiry_date <= @toDate
    GROUP BY status
    ORDER BY enquiry_count DESC;
  `;

  const result = await pool.request()
    .input('customerId', sql.Int, bp.id)
    .input('fromDate', sql.Date, fromDate)
    .input('toDate', sql.Date, toDate)
    .query(query);

  const rows = result.recordset;
  let totalEnquiries = 0;
  const statusBreakdown = {};

  rows.forEach(r => {
    const count = parseInt(r.enquiry_count, 10) || 0;
    totalEnquiries += count;
    statusBreakdown[r.status_name] = count;
  });

  const fromDisplay = formatDateDisplay(fromDate);
  const toDisplay = formatDateDisplay(toDate);

  if (totalEnquiries === 0) {
    return {
      reply: `There are **0 enquiries** recorded for **${bp.name}** (${bp.code}) between ${fromDisplay} and ${toDisplay}.`,
      intent: 'GET_ENQUIRY_COUNT',
      data: { customerId: bp.id, totalEnquiries: 0, fromDate, toDate }
    };
  }

  // Build natural language breakdown summary
  const statusParts = Object.entries(statusBreakdown)
    .map(([status, cnt]) => `${cnt} ${status}`)
    .join(', ');

  const reply = `Total enquiries for **${bp.name}** (${bp.code}) from ${fromDisplay} to ${toDisplay}: **${totalEnquiries}** (${statusParts}).`;

  const tableRows = rows.map(r => ({
    'Customer': bp.name,
    'Status': r.status_name,
    'Count': r.enquiry_count,
    'Period': `${fromDisplay} to ${toDisplay}`
  }));

  // Add total summary row
  tableRows.push({
    'Customer': 'Total',
    'Status': 'All Enquiries',
    'Count': totalEnquiries,
    'Period': `${fromDisplay} to ${toDisplay}`
  });

  return {
    reply,
    intent: 'GET_ENQUIRY_COUNT',
    data: {
      customerId: bp.id,
      customerName: bp.name,
      customerCode: bp.code,
      totalEnquiries,
      statusBreakdown,
      fromDate,
      toDate
    },
    table: {
      columns: ['Customer', 'Status', 'Count', 'Period'],
      rows: tableRows
    }
  };
}

module.exports = {
  handle: handleEnquiryCount
};
