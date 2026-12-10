/**
 * runner.js
 * Domain pack report runner for Energy Fitness Systems (EFS).
 * Executes existing read-only stored procedures and model functions.
 * Strictly read-only. Shows ERP report's own totals exactly as returned.
 */

const sql = require('mssql');
const JournalEntry = require('../../../../server/models/JournalEntry');
const { formatCurrency, formatDateDisplay } = require('../../../formatters');
const { checkScreenPermission } = require('../../../permissionChecker');
const { getCanonicalTenant } = require('../../../../server/config/tenantConfig');

/**
 * Run a report from the catalog
 * 
 * @param {object} catalogEntry - Entry from catalog.json
 * @param {object} filters - Extracted filters (startDate, endDate, branchId, branchName, etc.)
 * @param {object} context - Execution context { pool, user, req }
 * @returns {object} { columns, rows, totals, rawTotals, totalCount, periodDisplay, basisDisplay }
 */
async function runReport(catalogEntry, filters = {}, context = {}) {
  const { pool, user, req: incomingReq } = context || {};

  if (!catalogEntry || catalogEntry.enabled !== true || catalogEntry.status === 'UNSAFE' || catalogEntry.status === 'UNTRACED') {
    throw new Error('Requested report is disabled or unavailable.');
  }
  if (!pool || typeof pool.request !== 'function') {
    throw new Error('Authenticated database pool is required to execute report.');
  }
  if (!user || typeof user !== 'object' || !Number.isInteger(Number(user.id)) || Number(user.id) <= 0) {
    throw new Error('Authenticated user context is required to execute report.');
  }

  const screenDescriptor = {
    menuIds: catalogEntry.menu_id ? [Number(catalogEntry.menu_id)] : [],
    urls: catalogEntry.frontend_route ? [catalogEntry.frontend_route] : []
  };
  const hasScreenPerm = await checkScreenPermission(user, screenDescriptor, pool, {
    req: incomingReq
  });
  if (!hasScreenPerm) {
    throw new Error(`Permission denied: user lacks screen access for ${catalogEntry.display_name || catalogEntry.id}.`);
  }

  const isVerifiedDataMesh = Boolean(
    incomingReq?.nexoraConnectionVerified === true &&
    incomingReq?.nexoraVerifiedConnection?.db_name
  );
  const rawTenant = isVerifiedDataMesh
    ? (incomingReq.nexoraVerifiedConnection.db_name || pool?.config?.database || null)
    : (
        incomingReq?.tenant ||
        incomingReq?.dbName ||
        incomingReq?.user?.tenant ||
        incomingReq?.headers?.['x-database'] ||
        context?.tenant ||
        pool?.tenant ||
        pool?.config?.database ||
        null
      );
  const canonicalTenant = rawTenant ? getCanonicalTenant(rawTenant) : null;
  if (!canonicalTenant) {
    throw new Error('Authenticated tenant context is required to execute report.');
  }

  const req = {
    ...(incomingReq || {}),
    pool: isVerifiedDataMesh ? pool : (incomingReq?.pool || pool),
    db: isVerifiedDataMesh ? pool : (incomingReq?.db || pool),
    user,
    tenant: canonicalTenant,
    dbName: canonicalTenant,
    headers: {
      ...(incomingReq?.headers || {}),
      'x-database': canonicalTenant
    }
  };

  const startDate = filters.startDate || '2026-09-01';
  const endDate = filters.endDate || '2026-09-30';
  const level = filters.level || 5;
  const branchId = filters.branchId || 'All';

  switch (catalogEntry.id) {
    case 'trial_balance': {
      const dataFilter = { startDate, endDate, level };
      const raw = await JournalEntry.getTrialBalance(dataFilter, req);

      // Flatten hierarchy into rows for display
      const rows = [];
      let grandTotalRow = null;

      function flattenTB(accounts, depth = 1) {
        for (const acc of accounts) {
          if (acc.account_name === 'Grand Total') {
            grandTotalRow = acc;
            continue;
          }
          const indent = '  '.repeat(depth - 1);
          rows.push({
            'Account No': acc.account_no || '—',
            'Account Name': `${indent}${acc.account_name}`,
            'Debit': formatCurrency(acc.total_debit || 0),
            'Credit': formatCurrency(acc.total_credit || 0),
            'Balance': formatCurrency(acc.total_balance || 0)
          });
          if (acc.children && acc.children.length > 0) {
            flattenTB(acc.children, depth + 1);
          }
        }
      }

      flattenTB(raw);

      const totals = grandTotalRow ? {
        'Debit': formatCurrency(grandTotalRow.total_debit || 0),
        'Credit': formatCurrency(grandTotalRow.total_credit || 0),
        'Balance': formatCurrency(grandTotalRow.total_balance || 0)
      } : null;

      return {
        columns: ['Account No', 'Account Name', 'Debit', 'Credit', 'Balance'],
        rows,
        totals,
        rawTotals: grandTotalRow,
        totalCount: rows.length,
        periodDisplay: `${formatDateDisplay(startDate)} to ${formatDateDisplay(endDate)}`,
        basisDisplay: 'Accrual basis (Journal Entries)'
      };
    }

    case 'profit_and_loss_statement': {
      const dataFilter = { startDate, endDate, level };
      const raw = await JournalEntry.getProfitLossStatement(dataFilter, req);

      const rows = [];
      let netResultRow = null;

      function flattenPL(accounts, depth = 1) {
        for (const acc of accounts) {
          if (acc.account_name === 'Net Profit' || acc.account_name === 'Net Loss') {
            netResultRow = acc;
            continue;
          }
          const indent = '  '.repeat(depth - 1);
          rows.push({
            'Account No': acc.account_no || '—',
            'Account Name': `${indent}${acc.account_name}`,
            'Debit': formatCurrency(acc.total_debit || 0),
            'Credit': formatCurrency(acc.total_credit || 0),
            'Balance': formatCurrency(acc.total_balance || 0)
          });
          if (acc.children && acc.children.length > 0) {
            flattenPL(acc.children, depth + 1);
          }
        }
      }

      flattenPL(raw);

      // Top-level Revenue and Expenditure directly from the procedure output
      const revAcc = raw.find(a => a.account_name === 'Revenue' || a.account_name === 'Income');
      const expAcc = raw.find(a => a.account_name === 'Expenditure' || a.account_name === 'Expenses');
      const totalRev = revAcc ? Math.abs(revAcc.total_balance) : 0;
      const totalExp = expAcc ? expAcc.total_balance : 0;
      const netResult = netResultRow ? netResultRow.total_balance : (totalRev - totalExp);
      const netLabel = netResult >= 0 ? 'Net Profit' : 'Net Loss';

      const totals = {
        'Account No': '—',
        'Account Name': netLabel,
        'Debit': `Revenue: ${formatCurrency(totalRev)}`,
        'Credit': `Expenditure: ${formatCurrency(totalExp)}`,
        'Balance': formatCurrency(netResult)
      };

      const summaryLine = `Total Revenue: **${formatCurrency(totalRev)}**, Total Expenditure: **${formatCurrency(totalExp)}**, Net Result: **${netLabel} of ${formatCurrency(netResult)}**.`;

      return {
        columns: ['Account No', 'Account Name', 'Debit', 'Credit', 'Balance'],
        rows,
        totals,
        summaryLine,
        rawTotals: {
          account_name: netLabel,
          revenue: totalRev,
          expenditure: totalExp,
          netResult: netResult,
          total_balance: netResult
        },
        totalCount: rows.length,
        periodDisplay: `${formatDateDisplay(startDate)} to ${formatDateDisplay(endDate)}`,
        basisDisplay: 'Income and Expenses'
      };
    }

    case 'balance_sheet': {
      // Balance Sheet is an as-of statement. If single date given (startDate === endDate), default to financial year start (1 April)
      let effectiveStartDate = startDate;
      if (startDate === endDate) {
        const ref = new Date(endDate);
        const m = ref.getMonth() + 1;
        const y = ref.getFullYear();
        const startY = m >= 4 ? y : y - 1;
        effectiveStartDate = `${startY}-04-01`;
      }
      const dataFilter = { startDate: effectiveStartDate, endDate, level };
      const raw = await JournalEntry.getBalanceSheet(dataFilter, req);

      const rows = [];
      let totalDebit = 0, totalCredit = 0, totalBalance = 0;

      function flattenBS(accounts, depth = 1) {
        for (const acc of accounts) {
          const indent = '  '.repeat(depth - 1);
          rows.push({
            'Account No': acc.account_no || '—',
            'Account Name': `${indent}${acc.account_name}`,
            'Debit': formatCurrency(acc.total_debit || 0),
            'Credit': formatCurrency(acc.total_credit || 0),
            'Balance': formatCurrency(acc.total_balance || 0)
          });
          if (depth === 1) {
            totalDebit += (acc.total_debit || 0);
            totalCredit += (acc.total_credit || 0);
            totalBalance += (acc.total_balance || 0);
          }
          if (acc.children && acc.children.length > 0) {
            flattenBS(acc.children, depth + 1);
          }
        }
      }

      flattenBS(raw);

      const totals = {
        'Account No': '—',
        'Account Name': 'Grand Total',
        'Debit': formatCurrency(totalDebit),
        'Credit': formatCurrency(totalCredit),
        'Balance': formatCurrency(totalBalance)
      };

      return {
        columns: ['Account No', 'Account Name', 'Debit', 'Credit', 'Balance'],
        rows,
        totals,
        rawTotals: { totalDebit, totalCredit, totalBalance },
        totalCount: rows.length,
        periodDisplay: `${formatDateDisplay(effectiveStartDate)} to ${formatDateDisplay(endDate)}`,
        basisDisplay: `As of ${formatDateDisplay(endDate)}, Financial position from FY start (01-Apr)`
      };
    }

    case 'expenditure_consolidate_report': {
      const dataFilter = { startDate, endDate, branch_id: branchId };
      const ec = await JournalEntry.getExpenditureConsolidate(dataFilter, req);

      const monthCols = (ec.monthColumns || []).map(c => c.label || c.key);
      const columns = ['GL Code', 'GL Name', ...monthCols, 'Total'];

      const rows = [];

      function addSection(title, section) {
        if (!section || !section.rows) return;
        rows.push({
          'GL Code': '—',
          'GL Name': `**${title}**`,
          ...monthCols.reduce((acc, m) => { acc[m] = '—'; return acc; }, {}),
          'Total': '—'
        });

        for (const r of section.rows) {
          const rowObj = {
            'GL Code': r.gl_code || '—',
            'GL Name': r.gl_name || '—'
          };
          (ec.monthColumns || []).forEach(c => {
            rowObj[c.label || c.key] = formatCurrency(r[c.key] || 0);
          });
          rowObj['Total'] = formatCurrency(r.total || 0);
          rows.push(rowObj);
        }

        if (section.subtotal) {
          const subObj = {
            'GL Code': '—',
            'GL Name': `*Subtotal ${title}*`
          };
          (ec.monthColumns || []).forEach(c => {
            subObj[c.label || c.key] = formatCurrency(section.subtotal[c.key] || 0);
          });
          subObj['Total'] = formatCurrency(section.subtotal.total || 0);
          rows.push(subObj);
        }
      }

      addSection('DIRECT EXPENSES', ec.directExpenses);
      addSection('INDIRECT EXPENSES', ec.indirectExpenses);
      addSection('PURCHASE EXPENSES', ec.purchaseExpenses);

      const totals = {
        'GL Code': '—',
        'GL Name': 'Grand Total',
        ...monthCols.reduce((acc, m, idx) => {
          const key = ec.monthColumns[idx]?.key;
          acc[m] = formatCurrency(ec.grandTotal[key] || 0);
          return acc;
        }, {}),
        'Total': formatCurrency(ec.grandTotal.total || 0)
      };

      let branchDisplay = 'Company-wide (All branches)';
      if (branchId !== 'All') {
        const found = BRANCH_CACHE.find(b => b.id === Number(branchId));
        const bName = found ? found.name : (filters.branchName || `Branch ${branchId}`);
        branchDisplay = `Branch: ${bName}`;
      }

      return {
        columns,
        rows,
        totals,
        rawTotals: ec.grandTotal,
        totalCount: rows.length,
        periodDisplay: `${formatDateDisplay(startDate)} to ${formatDateDisplay(endDate)}`,
        basisDisplay: branchDisplay
      };
    }

    case 'expenditure_branch_wise_consolidate_report': {
      const dataFilter = { startDate, endDate };
      const ecbw = await JournalEntry.getExpenditureConsolidateBranchwise(dataFilter, req);

      // Active branches
      const branchCols = (ecbw.branchColumns || []).map(b => b.label || b.code || b.key);
      const columns = ['GL Code', 'GL Name', ...branchCols, 'Total'];

      const rows = [];

      function addSectionBW(title, section) {
        if (!section || !section.rows) return;
        rows.push({
          'GL Code': '—',
          'GL Name': `**${title}**`,
          ...branchCols.reduce((acc, b) => { acc[b] = '—'; return acc; }, {}),
          'Total': '—'
        });

        for (const r of section.rows) {
          const rowObj = {
            'GL Code': r.gl_code || '—',
            'GL Name': r.gl_name || '—'
          };
          (ecbw.branchColumns || []).forEach(b => {
            rowObj[b.label || b.code || b.key] = formatCurrency(r[b.key] || 0);
          });
          rowObj['Total'] = formatCurrency(r.total || 0);
          rows.push(rowObj);
        }

        if (section.subtotal) {
          const subObj = {
            'GL Code': '—',
            'GL Name': `*Subtotal ${title}*`
          };
          (ecbw.branchColumns || []).forEach(b => {
            subObj[b.label || b.code || b.key] = formatCurrency(section.subtotal[b.key] || 0);
          });
          subObj['Total'] = formatCurrency(section.subtotal.total || 0);
          rows.push(subObj);
        }
      }

      addSectionBW('DIRECT EXPENSES', ecbw.directExpenses);
      addSectionBW('INDIRECT EXPENSES', ecbw.indirectExpenses);
      addSectionBW('PURCHASE EXPENSES', ecbw.purchaseExpenses);

      const totals = {
        'GL Code': '—',
        'GL Name': 'Grand Total',
        ...branchCols.reduce((acc, b, idx) => {
          const key = ecbw.branchColumns[idx]?.key;
          acc[b] = formatCurrency(ecbw.grandTotal[key] || 0);
          return acc;
        }, {}),
        'Total': formatCurrency(ecbw.grandTotal.total || 0)
      };

      return {
        columns,
        rows,
        totals,
        rawTotals: ecbw.grandTotal,
        totalCount: rows.length,
        periodDisplay: `${formatDateDisplay(startDate)} to ${formatDateDisplay(endDate)}`,
        basisDisplay: 'Branch-wise consolidated matrix'
      };
    }

    case 'general_ledger': {
      const request = pool.request();
      request.input('FromDate', sql.Date, startDate);
      request.input('ToDate', sql.Date, endDate);
      request.input('DateType', sql.VarChar(20), filters.dateType || 'Document Date');
      request.input('BusinessPartnerCode', sql.VarChar(50), filters.partnerCode || null);
      request.input('BusinessPartnerName', sql.NVarChar(255), filters.partnerName || null);
      request.input('SelectedPartners', sql.NVarChar(sql.MAX), filters.selectedPartners || null);
      request.input('AccountCode', sql.VarChar(50), filters.accountCode || null);
      request.input('AccountName', sql.NVarChar(255), filters.accountName || null);
      request.input('SelectedAccounts', sql.NVarChar(sql.MAX), filters.selectedAccounts || null);
      request.input('TransactionCode', sql.VarChar(50), null);
      request.input('TransactionName', sql.NVarChar(255), null);
      request.input('TransactionCodes', sql.NVarChar(sql.MAX), null);
      request.input('VoucherType', sql.VarChar(50), null);
      request.input('ReconciliationStatus', sql.VarChar(20), 'All');
      request.input('SelectionCriteria', sql.VarChar(50), null);
      request.input('ViewMode', sql.VarChar(10), filters.viewMode || 'Partner');

      const result = await request.execute('sp_GetGeneralLedgerReport');
      const transactions = result.recordset || [];

      let totalDebit = 0;
      let totalCredit = 0;
      let totalNet = 0;

      function formatCodeName(code, name) {
        const c = code ? String(code).trim() : '';
        const n = name ? String(name).trim() : '';
        if (c && n) return `${c} - ${n}`;
        if (n) return n;
        if (c) return c;
        return '—';
      }

      const rows = transactions.map(t => {
        const debit = Number(t.DebitAmount || 0);
        const credit = Number(t.CreditAmount || 0);
        const net = Number(t.NetAmount || 0);
        totalDebit += debit;
        totalCredit += credit;
        totalNet += net;

        let partnerOrAccount = formatCodeName(t.PartnerCode, t.PartnerName);
        if (partnerOrAccount === '—') {
          partnerOrAccount = formatCodeName(t.AccountCode, t.AccountName);
        }

        return {
          'Posting Date': formatDateDisplay(t.PostingDate),
          'Voucher No': t.VoucherNumber || '—',
          'Voucher Type': t.VoucherType || '—',
          'Partner / Account': partnerOrAccount,
          'Reference No': t.ReferenceNumber || '—',
          'Debit': formatCurrency(debit),
          'Credit': formatCurrency(credit),
          'Net Amount': formatCurrency(net),
          'Running Balance': formatCurrency(t.RunningBalance || 0)
        };
      });

      const totals = {
        'Posting Date': '—',
        'Voucher No': '—',
        'Voucher Type': '—',
        'Partner / Account': 'Total Transactions: ' + transactions.length,
        'Reference No': '—',
        'Debit': formatCurrency(totalDebit),
        'Credit': formatCurrency(totalCredit),
        'Net Amount': formatCurrency(totalNet),
        'Running Balance': '—'
      };

      return {
        columns: ['Posting Date', 'Voucher No', 'Voucher Type', 'Partner / Account', 'Reference No', 'Debit', 'Credit', 'Net Amount', 'Running Balance'],
        rows,
        totals,
        rawTotals: { totalDebit, totalCredit, totalNet, count: transactions.length },
        totalCount: transactions.length,
        periodDisplay: `${formatDateDisplay(startDate)} to ${formatDateDisplay(endDate)}`,
        basisDisplay: 'General Ledger transactions'
      };
    }

    default:
      throw new Error(`[EnergyFitnessRunner] Report ${catalogEntry.id} is not implemented.`);
  }
}

const BRANCH_CACHE = [
  { id: 1, name: 'Chennai Showroom - Ashok Nagar', aliases: ['chennai showroom', 'ashok nagar', 'chennai showroom branch'] },
  { id: 2, name: 'Trichy Showroom', aliases: ['trichy showroom', 'trichy showroom branch', 'trichy'] },
  { id: 3, name: 'Madurai Showroom', aliases: ['madurai showroom', 'madurai showroom branch', 'madurai'] },
  { id: 4, name: 'Coimbatore Showroom', aliases: ['coimbatore showroom', 'coimbatore showroom branch', 'coimbatore', 'cbe showroom'] },
  { id: 5, name: 'Chennai Commercial', aliases: ['chennai commercial'] },
  { id: 6, name: 'Coimbatore Commercial', aliases: ['coimbatore commercial', 'cbe commercial'] },
  { id: 7, name: 'Kerala Commercial', aliases: ['kerala commercial'] },
  { id: 8, name: 'Trichy Commercial', aliases: ['trichy commercial'] },
  { id: 9, name: 'Madurai Commercial', aliases: ['madurai commercial'] },
  { id: 10, name: 'HO Commercial', aliases: ['ho commercial'] },
  { id: 11, name: 'Karnataka Commercial', aliases: ['karnataka commercial', 'bangalore commercial'] },
  { id: 12, name: 'Chennai Service', aliases: ['chennai service'] },
  { id: 13, name: 'Headoffice', aliases: ['headoffice', 'head office', 'ho'] },
  { id: 14, name: 'Kerala Service', aliases: ['kerala service'] },
  { id: 15, name: 'Madurai Service', aliases: ['madurai service'] },
  { id: 16, name: 'CBE Godown', aliases: ['cbe godown', 'coimbatore godown'] },
  { id: 17, name: 'Trichy Service', aliases: ['trichy service'] },
  { id: 18, name: 'Chennai Showroom - Tambaram', aliases: ['tambaram showroom', 'chennai showroom tambaram', 'tambaram'] },
  { id: 19, name: 'Erode Showroom', aliases: ['erode showroom', 'erode'] },
  { id: 20, name: 'Salem Showroom', aliases: ['salem showroom', 'salem'] },
  { id: 21, name: 'Tiruppur Showroom', aliases: ['tiruppur showroom', 'tiruppur'] },
  { id: 22, name: 'Bangalore Commercial', aliases: ['bangalore commercial'] },
  { id: 23, name: 'CBE Service', aliases: ['cbe service', 'coimbatore service'] },
  { id: 24, name: 'Godown - Peedampalli', aliases: ['peedampalli', 'godown peedampalli'] },
  { id: 25, name: 'Neelambur Display', aliases: ['neelambur'] },
  { id: 26, name: 'Irugur Display', aliases: ['irugur'] },
  { id: 27, name: 'Dealer', aliases: ['dealer'] }
];

/**
 * Resolve branch from text
 */
async function resolveBranch(query, pool) {
  if (!query) return null;
  const lower = query.toLowerCase();

  for (const b of BRANCH_CACHE) {
    if (lower.includes(b.name.toLowerCase())) {
      return { branchId: b.id, branchName: b.name };
    }
    for (const alias of b.aliases) {
      const re = new RegExp(`(^|\\b)${alias.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')}(\\b|$)`, 'i');
      if (re.test(lower)) {
        return { branchId: b.id, branchName: b.name };
      }
    }
  }

  const m = lower.match(/\bbranch(?:\s+id)?\s+(\d+)\b/i);
  if (m) {
    const id = parseInt(m[1], 10);
    const found = BRANCH_CACHE.find(b => b.id === id);
    return { branchId: id, branchName: found ? found.name : `Branch ${id}` };
  }

  return null;
}

function getBranchName(branchId) {
  const found = BRANCH_CACHE.find(b => b.id === Number(branchId));
  return found ? found.name : (branchId ? `Branch ${branchId}` : '');
}

module.exports = {
  runReport,
  resolveBranch,
  getBranchName,
  BRANCH_CACHE
};
