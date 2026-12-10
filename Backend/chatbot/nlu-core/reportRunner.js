/**
 * reportRunner.js
 * Generic report runner in NLU Core.
 * Core is domain-agnostic and free of domain words.
 * Orchestrates filter resolution, permission checks, execution, and response formatting.
 */

const { formatCurrency, formatDateDisplay } = require('./formatters');
const { checkScreenPermission, buildPoliteDenialMessage } = require('../permissionChecker');

function buildForbiddenReportResponse(screenLabel = '') {
  return {
    reply: buildPoliteDenialMessage(screenLabel),
    intent: 'FORBIDDEN',
    status: 'forbidden',
    category: 'ERP_QUERY',
    table: null,
    needsClarification: false
  };
}

/**
 * Execute a matched catalog report
 * 
 * @param {object} catalogEntry - Report catalog item
 * @param {object} filters - Resolved filters { startDate, endDate, branchId, branchName, period, ... }
 * @param {object} context - Execution context { pool, user, req, userId, pack, dataAdapter }
 * @returns {object} Chatbot response payload
 */
async function executeReport(catalogEntry, filters = {}, context = {}) {
  const { pack, pool, user } = context;

  // 1. Check if report is enabled, traced, and safe
  if (!catalogEntry || !catalogEntry.enabled || catalogEntry.status === 'UNSAFE' || catalogEntry.status === 'UNTRACED') {
    const reportName = catalogEntry?.display_name || 'Requested report';
    return {
      reply: `That report (${reportName}) is not supported yet. You can ask for Trial Balance, Profit and Loss Statement, Balance Sheet, Expenditure Consolidate Report, Expenditure Branch Wise Consolidate Report, or General Ledger.`,
      intent: 'UNSUPPORTED_REPORT',
      category: 'ERP_QUERY',
      table: null,
      suggestions: [
        'Trial balance for last month',
        'Profit and loss statement',
        'Balance sheet as of today'
      ],
      needsClarification: false
    };
  }

  // 2. Fail-closed exact screen-level RBAC check before running any financial report
  const screenDescriptor = {
    menuIds: catalogEntry.menu_id ? [Number(catalogEntry.menu_id)] : [],
    urls: catalogEntry.frontend_route ? [catalogEntry.frontend_route] : [],
    label: catalogEntry.display_name ? `the ${catalogEntry.display_name}` : ''
  };
  if (!user || typeof user !== 'object' || !Number.isInteger(Number(user.id)) || Number(user.id) <= 0 || !pool || typeof pool.request !== 'function') {
    return buildForbiddenReportResponse(screenDescriptor.label);
  }
  try {
    const hasScreenPerm = await checkScreenPermission(user, screenDescriptor, pool, {
      req: context?.req
    });
    if (!hasScreenPerm) {
      return buildForbiddenReportResponse(screenDescriptor.label);
    }
  } catch (err) {
    return buildForbiddenReportResponse(screenDescriptor.label);
  }

  // 2. Branch filter compatibility notice
  let branchNotice = '';
  if ((filters.branchName || filters.branchId) && !catalogEntry.accepts_branch) {
    let branchLabel = filters.branchName;
    if (!branchLabel && filters.branchId) {
      branchLabel = (pack && pack.reports && typeof pack.reports.getBranchName === 'function')
        ? pack.reports.getBranchName(filters.branchId)
        : `Branch ${filters.branchId}`;
    }
    branchNotice = `\n\n*(Note: ${catalogEntry.display_name} is not filtered by branch (${branchLabel}). Showing the company-wide result.)*`;
  }

  // 3. Execute via domain pack runner or data adapter
  if (!pack || !pack.reports || typeof pack.reports.runReport !== 'function') {
    throw new Error(`[ReportRunner] Domain pack does not implement reports.runReport.`);
  }

  const result = await pack.reports.runReport(catalogEntry, filters, context);

  // 4. Output row capping (max 500 rows)
  const allRows = result.rows || [];
  const totalCount = result.totalCount !== undefined ? result.totalCount : allRows.length;
  const isTruncated = allRows.length > 500;
  const pagedRows = isTruncated ? allRows.slice(0, 500) : allRows;

  // 5. Verification disclaimer
  const verificationDisclaimer = catalogEntry.verified === false
    ? '\n\n⚠️ *This report answer is not yet verified against the report screen.*'
    : '';

  // 6. Summary sentence
  const periodText = result.periodDisplay ? `for **${result.periodDisplay}**` : '';
  const basisText = result.basisDisplay ? ` (${result.basisDisplay})` : '';
  const truncationText = isTruncated
    ? ` Showing the first 500 of ${totalCount.toLocaleString()} total rows.`
    : ` (${pagedRows.length} rows).`;

  const summarySentence = `Here is the **${catalogEntry.display_name}** ${periodText}${basisText}.${truncationText}`;
  const summaryDetails = result.summaryLine ? `\n\n${result.summaryLine}` : '';
  const fullReply = `${summarySentence}${summaryDetails}${branchNotice}${verificationDisclaimer}`;

  // 7. Suggestions
  const suggestions = (catalogEntry.natural_phrases || []).slice(0, 3);

  return {
    reply: fullReply,
    intent: 'ERP_REPORT',
    category: 'ERP_QUERY',
    reportId: catalogEntry.id,
    table: {
      title: catalogEntry.display_name,
      columns: result.columns || catalogEntry.output_columns || [],
      rows: pagedRows,
      totals: result.totals || null,
      total: totalCount,
      page: 1,
      pageSize: 500,
      truncated: isTruncated
    },
    data: {
      reportId: catalogEntry.id,
      totalCount,
      period: result.periodDisplay,
      totals: result.rawTotals || result.totals
    },
    actions: ['copy_table', 'export_excel'],
    suggestions,
    needsClarification: false
  };
}

module.exports = { executeReport };
