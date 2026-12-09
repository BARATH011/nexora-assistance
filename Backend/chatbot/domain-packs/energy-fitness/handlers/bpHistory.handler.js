/**
 * Handler for GET_BP_HISTORY
 * Fetches recent invoices, orders, and payments for a Business Partner.
 */
const sql = require('mssql');
const { resolveCustomer } = require('../../../entityResolver');
const { formatCurrency, formatDateDisplay } = require('../../../formatters');
const { enforceHandlerScreenAccess } = require('../../../permissionChecker');
const screenPermissions = require('../semantic/screenPermissions.json');

async function handleBpHistory(params, context) {
  const auth = await enforceHandlerScreenAccess(context, screenPermissions.business_partner, { accessType: 'view' });
  if (!auth.allowed) return auth.response;

  const { pool } = context;
  const customerIdent = params.customerCode || params.customerName;

  if (!customerIdent) {
    return {
      reply: 'Please specify the customer or vendor to view their recent history (e.g. "Recent transactions of ABC Trading").',
      intent: 'GET_BP_HISTORY',
      needsClarification: true
    };
  }

  const pendingSpec = { intent: 'GET_BP_HISTORY', params };
  const resolution = await resolveCustomer(customerIdent, pool, null, pendingSpec);
  if (resolution.needsClarification) {
    return {
      reply: resolution.message,
      intent: 'GET_BP_HISTORY',
      needsClarification: true,
      options: resolution.options
    };
  }
  if (resolution.notFound) {
    return { reply: resolution.message, intent: 'GET_BP_HISTORY' };
  }

  const bp = resolution.match;

  // Query top 5 recent invoices
  const invRes = await pool.request()
    .input('bpId', sql.Int, bp.id)
    .query(`
      SELECT TOP 5 'Sales Invoice' AS doc_type, invoice_no AS doc_no, invoice_date AS doc_date, total AS amount, status
      FROM sales_invoice
      WHERE customer_id = @bpId
      ORDER BY invoice_date DESC, id DESC;
    `);

  // Query top 5 recent orders
  const ordRes = await pool.request()
    .input('bpId', sql.Int, bp.id)
    .query(`
      SELECT TOP 5 'Sales Order' AS doc_type, order_no AS doc_no, order_date AS doc_date, total AS amount, status
      FROM sales_orders
      WHERE customer_id = @bpId
      ORDER BY order_date DESC, id DESC;
    `);

  // Query top 5 recent incoming payments
  const payRes = await pool.request()
    .input('bpId', sql.Int, bp.id)
    .query(`
      SELECT TOP 5 'Customer Receipt' AS doc_type, incoming_no AS doc_no, document_date AS doc_date, payment_amount AS amount, 'Received' AS status
      FROM incoming_payments
      WHERE vendor_id = @bpId
      ORDER BY document_date DESC, id DESC;
    `);

  const allDocs = [...invRes.recordset, ...ordRes.recordset, ...payRes.recordset]
    .sort((a, b) => new Date(b.doc_date || 0) - new Date(a.doc_date || 0))
    .slice(0, 10);

  if (allDocs.length === 0) {
    return {
      reply: `No recent invoices, orders, or payments found for **${bp.name}** (${bp.code}).`,
      intent: 'GET_BP_HISTORY',
      options: [
        { label: `Account balance of ${bp.code}`, value: `Account balance of ${bp.code}` },
        { label: `Customer aging of ${bp.code}`, value: `Customer aging of ${bp.code}` }
      ]
    };
  }

  const rows = allDocs.map(d => ({
    'Type': d.doc_type,
    'Doc No': d.doc_no,
    'Date': formatDateDisplay(d.doc_date),
    'Amount': formatCurrency(d.amount),
    'Status': d.status || 'Active'
  }));

  const table = {
    columns: ['Type', 'Doc No', 'Date', 'Amount', 'Status'],
    rows
  };

  const reply = `Showing recent transactions for **${bp.name}** (${bp.code}):`;

  const options = [
    { label: `Account balance of ${bp.code}`, value: `Account balance of ${bp.code}` },
    { label: `Customer aging of ${bp.code}`, value: `Customer aging of ${bp.code}` },
    { label: `Ledger of ${bp.code}`, value: `Ledger of ${bp.code}` }
  ];

  return {
    reply,
    intent: 'GET_BP_HISTORY',
    data: allDocs,
    table,
    options
  };
}

module.exports = { handle: handleBpHistory };
