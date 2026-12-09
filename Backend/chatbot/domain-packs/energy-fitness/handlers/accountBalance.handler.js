/**
 * Handler for GET_ACCOUNT_BALANCE
 * Reuses the exact account balance formula from the Business Partner master and journal_entry_accounting.
 */
const sql = require('mssql');
const { resolveCustomer } = require('../../../entityResolver');
const { formatCurrency, formatDateDisplay } = require('../../../formatters');
const { enforceHandlerScreenAccess } = require('../../../permissionChecker');
const screenPermissions = require('../semantic/screenPermissions.json');

async function handleAccountBalance(params, context) {
  const auth = await enforceHandlerScreenAccess(context, screenPermissions.business_partner, { accessType: 'view' });
  if (!auth.allowed) return auth.response;

  const { pool, req } = context;
  const customerIdent = params.customerCode || params.customerName;

  if (!customerIdent) {
    return {
      reply: 'Please provide the customer code or name to check the balance (e.g. "Account balance of ABC Trading").',
      intent: 'GET_ACCOUNT_BALANCE',
      needsClarification: true
    };
  }

  // 1. Resolve Customer
  const pendingSpec = { intent: 'GET_ACCOUNT_BALANCE', params };
  const resolution = await resolveCustomer(customerIdent, pool, null, pendingSpec);
  if (resolution.needsClarification) {
    return {
      reply: resolution.message,
      intent: 'GET_ACCOUNT_BALANCE',
      needsClarification: true,
      options: resolution.options
    };
  }
  if (resolution.notFound) {
    return {
      reply: resolution.message,
      intent: 'GET_ACCOUNT_BALANCE'
    };
  }

  const bp = resolution.match;

  // 2. Query account balance reusing exact BP list SQL logic
  const query = `
    SELECT 
      bp.id,
      bp.code,
      bp.name,
      bp.partner_type,
      CAST(ROUND(COALESCE(SUM(ISNULL(jea.debit, 0) - ISNULL(jea.credit, 0)), 0), 2) AS DECIMAL(18, 2)) AS account_balance
    FROM businesspartners bp
    LEFT JOIN journal_entry_accounting jea 
      ON jea.gl_account_id = bp.id 
      AND (bp.accounts_receivable_id IS NULL OR jea.control_account_id = bp.accounts_receivable_id)
    WHERE bp.id = @bpId
    GROUP BY bp.id, bp.code, bp.name, bp.partner_type, bp.accounts_receivable_id;
  `;

  const result = await pool.request()
    .input('bpId', sql.Int, bp.id)
    .query(query);

  const row = result.recordset[0] || {
    code: bp.code,
    name: bp.name,
    partner_type: bp.partner_type || 'Customer',
    account_balance: 0
  };

  const rawBalance = parseFloat(row.account_balance) || 0;
  const isDr = rawBalance >= 0;
  const balanceType = isDr ? 'Dr' : 'Cr';
  const asOfDate = formatDateDisplay(new Date());

  const formattedBal = `${formatCurrency(Math.abs(rawBalance))} ${balanceType}`;

  const reply = `Showing current account balance for **${row.name}** (${row.code}): **${formattedBal}** as of ${asOfDate}.`;

  const table = {
    columns: ['Customer Code', 'Customer Name', 'Account Balance', 'Balance Type', 'As Of Date'],
    rows: [
      {
        'Customer Code': row.code,
        'Customer Name': row.name,
        'Account Balance': formattedBal,
        'Balance Type': balanceType === 'Dr' ? 'Debit (Dr)' : 'Credit (Cr)',
        'As Of Date': asOfDate
      }
    ]
  };

  return {
    reply,
    intent: 'GET_ACCOUNT_BALANCE',
    data: {
      customerId: bp.id,
      customerCode: row.code,
      customerName: row.name,
      balance: rawBalance,
      balanceFormatted: formattedBal,
      balanceType,
      asOfDate
    },
    table
  };
}

module.exports = {
  handle: handleAccountBalance
};
