/**
 * Handler for GET_BP_DETAILS
 * Fetches contact info, sales employee, branch, credit limit, and payment terms for a customer/vendor.
 */
const sql = require('mssql');
const { resolveCustomer } = require('../../../entityResolver');
const { formatCurrency } = require('../../../formatters');
const { enforceHandlerScreenAccess } = require('../../../permissionChecker');
const screenPermissions = require('../semantic/screenPermissions.json');

async function handleBpDetails(params, context) {
  const auth = await enforceHandlerScreenAccess(context, screenPermissions.business_partner, { accessType: 'view' });
  if (!auth.allowed) return auth.response;

  const { pool } = context;
  const customerIdent = params.customerCode || params.customerName;

  if (!customerIdent) {
    return {
      reply: 'Please specify the customer or vendor name or code (e.g. "Details of ABC Trading").',
      intent: 'GET_BP_DETAILS',
      needsClarification: true
    };
  }

  const pendingSpec = { intent: 'GET_BP_DETAILS', params };
  const resolution = await resolveCustomer(customerIdent, pool, null, pendingSpec);
  if (resolution.needsClarification) {
    return {
      reply: resolution.message,
      intent: 'GET_BP_DETAILS',
      needsClarification: true,
      options: resolution.options
    };
  }
  if (resolution.notFound) {
    return { reply: resolution.message, intent: 'GET_BP_DETAILS' };
  }

  const bp = resolution.match;

  const query = `
    SELECT 
      bp.id, bp.code, bp.name, bp.partner_type,
      ISNULL(bp.mobile, bp.telephone) AS contact_no,
      bp.email,
      bp.credit_limit,
      CONCAT(ISNULL(e.first_name, ''), ' ', ISNULL(e.last_name, '')) AS sales_employee,
      ISNULL(bd.name, 'Main Branch') AS branch_name,
      ISNULL(pt.name, 'Standard') AS payment_terms,
      bp.vat_no, bp.cr_no
    FROM businesspartners bp
    LEFT JOIN employee e ON bp.sales_emp_id = e.id
    LEFT JOIN branch_details bd ON bp.branch_showroom_id = bd.id
    LEFT JOIN payment_terms pt ON bp.payment_terms_id = pt.id
    WHERE bp.id = @bpId;
  `;

  const result = await pool.request().input('bpId', sql.Int, bp.id).query(query);
  const details = result.recordset[0] || bp;

  const creditLimitFormatted = details.credit_limit ? formatCurrency(details.credit_limit) : 'Not Set';
  const reply = `Showing details for **${details.name}** (${details.code}):
• **Type**: ${details.partner_type || 'Customer'}
• **Contact**: ${details.contact_no || '—'} | **Email**: ${details.email || '—'}
• **Sales Employee**: ${details.sales_employee?.trim() || '—'}
• **Branch**: ${details.branch_name || '—'}
• **Payment Terms**: ${details.payment_terms}
• **Credit Limit**: ${creditLimitFormatted}`;

  const table = {
    columns: ['Field', 'Value'],
    rows: [
      { 'Field': 'Business Partner', 'Value': `${details.name} (${details.code})` },
      { 'Field': 'Partner Type', 'Value': details.partner_type || 'Customer' },
      { 'Field': 'Phone / Mobile', 'Value': details.contact_no || '—' },
      { 'Field': 'Email Address', 'Value': details.email || '—' },
      { 'Field': 'Sales Employee', 'Value': details.sales_employee?.trim() || '—' },
      { 'Field': 'Branch', 'Value': details.branch_name || '—' },
      { 'Field': 'Payment Terms', 'Value': details.payment_terms },
      { 'Field': 'Credit Limit', 'Value': creditLimitFormatted }
    ]
  };

  const options = [
    { label: `Account balance of ${details.code}`, value: `Account balance of ${details.code}` },
    { label: `Customer aging of ${details.code}`, value: `Customer aging of ${details.code}` },
    { label: `Ledger of ${details.code}`, value: `Ledger of ${details.code}` }
  ];

  return {
    reply,
    intent: 'GET_BP_DETAILS',
    data: details,
    table,
    options
  };
}

module.exports = { handle: handleBpDetails };
