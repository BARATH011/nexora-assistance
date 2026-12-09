/**
 * Handler for GET_VENDOR_BALANCE
 * Reuses the GL account balance formula for Vendors from journal_entry_accounting.
 */
const sql = require('mssql');
const { resolveCustomer } = require('../../../entityResolver');
const { formatCurrency, formatDateDisplay } = require('../../../formatters');
const { enforceHandlerScreenAccess } = require('../../../permissionChecker');
const screenPermissions = require('../semantic/screenPermissions.json');

async function handleVendorBalance(params, context) {
  const auth = await enforceHandlerScreenAccess(context, screenPermissions.business_partner, { accessType: 'view' });
  if (!auth.allowed) return auth.response;

  const { pool } = context;
  const vendorIdent = params.vendorName || params.customerCode || params.customerName;

  if (!vendorIdent) {
    return {
      reply: 'Please provide the vendor name or code to check the balance (e.g. "Vendor balance of V1001").',
      intent: 'GET_VENDOR_BALANCE',
      needsClarification: true
    };
  }

  // Resolve Vendor
  const pendingSpec = { intent: 'GET_VENDOR_BALANCE', params };
  const resolution = await resolveCustomer(vendorIdent, pool, 'Vendor', pendingSpec);
  if (resolution.needsClarification) {
    return {
      reply: resolution.message,
      intent: 'GET_VENDOR_BALANCE',
      needsClarification: true,
      options: resolution.options
    };
  }
  if (resolution.notFound) {
    return {
      reply: resolution.message,
      intent: 'GET_VENDOR_BALANCE'
    };
  }

  const bp = resolution.match;

  const query = `
    SELECT 
      bp.id,
      bp.code,
      bp.name,
      bp.partner_type,
      CAST(ROUND(COALESCE(SUM(ISNULL(jea.credit, 0) - ISNULL(jea.debit, 0)), 0), 2) AS DECIMAL(18, 2)) AS vendor_balance
    FROM businesspartners bp
    LEFT JOIN journal_entry_accounting jea 
      ON jea.gl_account_id = bp.id 
    WHERE bp.id = @bpId
    GROUP BY bp.id, bp.code, bp.name, bp.partner_type;
  `;

  const result = await pool.request()
    .input('bpId', sql.Int, bp.id)
    .query(query);

  const row = result.recordset[0] || {
    code: bp.code,
    name: bp.name,
    partner_type: bp.partner_type || 'Vendor',
    vendor_balance: 0
  };

  const rawBalance = parseFloat(row.vendor_balance) || 0;
  const isCr = rawBalance >= 0;
  const balanceType = isCr ? 'Cr' : 'Dr';
  const asOfDate = formatDateDisplay(new Date());

  const formattedBal = `${formatCurrency(Math.abs(rawBalance))} ${balanceType}`;

  const reply = `The current outstanding payable balance for vendor **${row.name}** (${row.code}) is **${formattedBal}** as of ${asOfDate}.`;

  const table = {
    columns: ['Vendor Code', 'Vendor Name', 'Payable Balance', 'Balance Type', 'As Of Date'],
    rows: [
      {
        'Vendor Code': row.code,
        'Vendor Name': row.name,
        'Payable Balance': formattedBal,
        'Balance Type': balanceType === 'Cr' ? 'Credit (Cr) - Payable' : 'Debit (Dr) - Advance',
        'As Of Date': asOfDate
      }
    ]
  };

  const options = [
    { label: `Recent transactions of ${row.code}`, value: `Recent transactions of ${row.code}` },
    { label: `Pending purchase orders for ${row.code}`, value: `Pending purchase orders for ${row.code}` },
    { label: `Details of ${row.code}`, value: `Details of ${row.code}` }
  ];

  return {
    reply,
    intent: 'GET_VENDOR_BALANCE',
    data: {
      vendorId: bp.id,
      vendorCode: row.code,
      vendorName: row.name,
      balance: rawBalance,
      balanceFormatted: formattedBal,
      asOfDate
    },
    table,
    options
  };
}

module.exports = { handle: handleVendorBalance };
