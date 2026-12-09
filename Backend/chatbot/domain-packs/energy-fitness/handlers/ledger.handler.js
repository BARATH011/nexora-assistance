/**
 * Handler for GET_LEDGER
 * Reuses the existing sp_GetGeneralLedgerReport stored procedure for the specified Business Partner.
 */
const sql = require('mssql');
const { resolveCustomer } = require('../../../entityResolver');
const { resolveDates } = require('../../../dateResolver');
const { formatCurrency, formatDateDisplay } = require('../../../formatters');
const { enforceHandlerScreenAccess } = require('../../../permissionChecker');
const screenPermissions = require('../semantic/screenPermissions.json');

async function handleLedger(params, context) {
  const auth = await enforceHandlerScreenAccess(context, screenPermissions.report_general_ledger, { accessType: 'list' });
  if (!auth.allowed) return auth.response;

  const { pool, req } = context;
  const customerIdent = params.customerCode || params.customerName;

  if (!customerIdent) {
    return {
      reply: 'Please specify the customer code or name to fetch the ledger (e.g. "Ledger of ABC Trading this month").',
      intent: 'GET_LEDGER',
      needsClarification: true
    };
  }

  // 1. Resolve Customer
  const pendingSpec = { intent: 'GET_LEDGER', params };
  const resolution = await resolveCustomer(customerIdent, pool, null, pendingSpec);
  if (resolution.needsClarification) {
    return {
      reply: resolution.message,
      intent: 'GET_LEDGER',
      needsClarification: true,
      options: resolution.options
    };
  }
  if (resolution.notFound) {
    return {
      reply: resolution.message,
      intent: 'GET_LEDGER'
    };
  }

  const bp = resolution.match;

  // 2. Resolve Dates
  const dateRes = resolveDates(params.period, params.fromDate, params.toDate);
  if (dateRes.needsClarification || dateRes.hasError) {
    return { reply: dateRes.clarificationMessage || dateRes.errorReply, intent: 'GET_LEDGER', needsClarification: true };
  }
  const { fromDate, toDate } = dateRes;

  try {
    const request = pool.request();
    request.input('FromDate', sql.Date, fromDate);
    request.input('ToDate', sql.Date, toDate);
    request.input('DateType', sql.VarChar(50), 'Posting Date');
    request.input('SelectedPartners', sql.NVarChar(sql.MAX), String(bp.id));
    request.input('AccountCode', sql.VarChar(50), null);
    request.input('AccountName', sql.NVarChar(255), null);
    request.input('SelectedAccounts', sql.NVarChar(sql.MAX), null);
    request.input('TransactionCode', sql.VarChar(50), null);
    request.input('TransactionName', sql.NVarChar(255), null);
    request.input('TransactionCodes', sql.NVarChar(sql.MAX), null);
    request.input('VoucherType', sql.VarChar(50), null);
    request.input('ReconciliationStatus', sql.VarChar(20), 'All');
    request.input('SelectionCriteria', sql.VarChar(50), null);
    request.input('ViewMode', sql.VarChar(10), 'Partner');

    const result = await request.execute('sp_GetGeneralLedgerReport');
    const transactions = result.recordset || [];

    const fromDisplay = formatDateDisplay(fromDate);
    const toDisplay = formatDateDisplay(toDate);

    if (transactions.length === 0) {
      return {
        reply: `No ledger transactions found for **${bp.name}** (${bp.code}) between ${fromDisplay} and ${toDisplay}.`,
        intent: 'GET_LEDGER',
        data: { customerId: bp.id, transactions: [] }
      };
    }

    let totalDebit = 0;
    let totalCredit = 0;

    for (const t of transactions) {
      totalDebit += (parseFloat(t.DebitAmount || t.Debit || t.debit || 0) || 0);
      totalCredit += (parseFloat(t.CreditAmount || t.Credit || t.credit || 0) || 0);
    }

    const page = Math.max(1, parseInt(params.page, 10) || 1);
    const isExport = Boolean(params.exportAll);
    const pageSize = isExport ? 5000 : Math.min(100, Math.max(1, parseInt(params.pageSize, 10) || 10));
    const offset = isExport ? 0 : (page - 1) * pageSize;
    const pagedTx = isExport ? transactions.slice(0, 5000) : transactions.slice(offset, offset + pageSize);

    const displayRows = pagedTx.map(t => {
      const debit = parseFloat(t.DebitAmount || t.Debit || t.debit || 0) || 0;
      const credit = parseFloat(t.CreditAmount || t.Credit || t.credit || 0) || 0;

      return {
        'Date': formatDateDisplay(t.PostingDate || t.DocDate || t.doc_date),
        'Doc No': t.DocumentNumber || t.DocNo || t.VoucherNo || t.doc_no || '—',
        'Particulars': t.Remarks || t.Narration || t.AccountName || t.remarks || 'Transaction',
        'Debit': formatCurrency(debit),
        'Credit': formatCurrency(credit)
      };
    });

    const netMovement = totalDebit - totalCredit;
    const movementSign = netMovement >= 0 ? 'Dr' : 'Cr';

    const txWord = transactions.length === 1 ? '1 transaction' : `${transactions.length} transactions`;
    const reply = `General Ledger for **${bp.name}** (${bp.code}) from ${fromDisplay} to ${toDisplay}: **${txWord}**. Total Debit: **${formatCurrency(totalDebit)}**, Total Credit: **${formatCurrency(totalCredit)}** (Net: **${formatCurrency(Math.abs(netMovement))} ${movementSign}**).`;

    const hasMore = (offset + pagedTx.length) < transactions.length;

    return {
      reply,
      intent: 'GET_LEDGER',
      data: {
        customerId: bp.id,
        customerName: bp.name,
        customerCode: bp.code,
        transactionCount: transactions.length,
        totalDebit,
        totalCredit,
        netMovement
      },
      table: {
        title: `General Ledger - ${bp.name}`,
        columns: ['Date', 'Doc No', 'Particulars', 'Debit', 'Credit'],
        rows: displayRows,
        pagination: {
          total: transactions.length,
          page,
          pageSize,
          hasMore
        },
        truncated: isExport && transactions.length > 5000,
        truncatedMessage: (isExport && transactions.length > 5000) ? 'Exported first 5,000 rows' : null
      }
    };
  } catch (error) {
    console.error('[Nexora Chatbot] Ledger handler error:', error.message);
    throw error;
  }
}

module.exports = {
  handle: handleLedger
};
