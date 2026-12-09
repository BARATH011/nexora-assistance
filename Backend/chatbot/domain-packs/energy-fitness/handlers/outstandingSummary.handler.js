/**
 * Handler for GET_OUTSTANDING_SUMMARY
 * Reuses DashboardData.getCustomerOutstanding to return ranked outstanding customers.
 */
const { formatCurrency } = require('../../../formatters');
const DashboardData = require('../../../../server/models/DashboardData');
const { enforceHandlerScreenAccess } = require('../../../permissionChecker');
const screenPermissions = require('../semantic/screenPermissions.json');

async function handleOutstandingSummary(params, context) {
  const auth = await enforceHandlerScreenAccess(context, screenPermissions.business_partner, { accessType: 'list' });
  if (!auth.allowed) return auth.response;

  const { req } = context;
  try {
    const records = await DashboardData.getCustomerOutstanding(req);
    const isFiltered = Boolean(params.amountOp || params.minAmount !== undefined || params.maxAmount !== undefined);
    const rowCap = isFiltered && !params.userSpecifiedLimit ? Math.min(params.limit || 500, 500) : Math.min(Math.max(parseInt(params.limit, 10) || 10, 1), 50);

    let filtered = records;
    if (params.amountOp === 'BETWEEN' || (params.minAmount !== undefined && params.maxAmount !== undefined && params.minAmount !== null && params.maxAmount !== null)) {
      const min = Math.min(params.minAmount, params.maxAmount);
      const max = Math.max(params.minAmount, params.maxAmount);
      filtered = filtered.filter(r => (parseFloat(r.account_balance) || 0) >= min && (parseFloat(r.account_balance) || 0) <= max);
    } else if (params.amountOp && params.amountValue !== undefined && params.amountValue !== null) {
      const val = params.amountValue;
      if (params.amountOp === '>') {
        filtered = filtered.filter(r => (parseFloat(r.account_balance) || 0) > val);
      } else if (params.amountOp === '>=') {
        filtered = filtered.filter(r => (parseFloat(r.account_balance) || 0) >= val);
      } else if (params.amountOp === '<') {
        filtered = filtered.filter(r => (parseFloat(r.account_balance) || 0) < val);
      } else if (params.amountOp === '<=') {
        filtered = filtered.filter(r => (parseFloat(r.account_balance) || 0) <= val);
      }
    } else {
      if (params.minAmount !== undefined && params.minAmount !== null) {
        filtered = filtered.filter(r => (parseFloat(r.account_balance) || 0) > params.minAmount);
      }
      if (params.maxAmount !== undefined && params.maxAmount !== null) {
        filtered = filtered.filter(r => (parseFloat(r.account_balance) || 0) < params.maxAmount);
      }
    }

    function formatConditionAmount(val) {
      return formatCurrency(val).replace(/\.00$/, '').replace('₹ ', '₹');
    }

    let opWord = params.amountOpLabel || 'above';
    let conditionText = '';
    if (params.amountOp === 'BETWEEN' || (params.minAmount !== null && params.maxAmount !== null && params.minAmount !== undefined && params.maxAmount !== undefined)) {
      const min = Math.min(params.minAmount, params.maxAmount);
      const max = Math.max(params.minAmount, params.maxAmount);
      conditionText = `between ${formatConditionAmount(min)} and ${formatConditionAmount(max)}`;
    } else if (params.amountValue !== undefined && params.amountValue !== null) {
      conditionText = `${opWord} ${formatConditionAmount(params.amountValue)}`;
    } else if (params.minAmount !== undefined && params.minAmount !== null) {
      conditionText = `${opWord} ${formatConditionAmount(params.minAmount)}`;
    } else if (params.maxAmount !== undefined && params.maxAmount !== null) {
      conditionText = `${opWord} ${formatConditionAmount(params.maxAmount)}`;
    }

    const { formatDisplayDate } = require('../../../dateResolver');
    const asOfStr = formatDisplayDate(new Date());

    if (!filtered || filtered.length === 0) {
      return {
        reply: `No customers have an outstanding balance ${conditionText} as of ${asOfStr}.`,
        intent: 'GET_OUTSTANDING_SUMMARY',
        data: { topCustomers: [] }
      };
    }

    const totalMatched = filtered.length;
    const topList = filtered.slice(0, rowCap);
    const totalOutstanding = topList.reduce((sum, r) => sum + (parseFloat(r.account_balance) || 0), 0);

    let reply = `Top **${topList.length}** customers ranked by outstanding balance as of ${asOfStr}:`;
    if (conditionText) {
      if (totalMatched === 1) {
        reply = `1 customer has an outstanding balance ${conditionText} as of ${asOfStr}.`;
      } else if (totalMatched <= rowCap) {
        reply = `${totalMatched} customers have an outstanding balance ${conditionText} as of ${asOfStr}.`;
      } else {
        reply = `${totalMatched} customers have an outstanding balance ${conditionText} as of ${asOfStr} (showing first ${topList.length}).`;
      }
    }

    const tableRows = topList.map((r, idx) => ({
      'Rank': idx + 1,
      'Customer Code': r.code,
      'Customer Name': r.name,
      'Sales Employee': r.sales_employee || '—',
      'Branch': r.branch_name || '—',
      'Outstanding Balance': `${formatCurrency(Math.abs(r.account_balance))} ${parseFloat(r.account_balance) >= 0 ? 'Dr' : 'Cr'}`
    }));

    const totalLabel = topList.length === 1 ? 'Total (1 customer)' : (conditionText ? `Total (${topList.length} customers)` : `Total (top ${topList.length})`);
    tableRows.push({
      'Rank': '-',
      'Customer Code': '-',
      'Customer Name': totalLabel,
      'Sales Employee': '-',
      'Branch': '-',
      'Outstanding Balance': `${formatCurrency(Math.abs(totalOutstanding))} ${totalOutstanding >= 0 ? 'Dr' : 'Cr'}`
    });

    const tableTitle = conditionText
      ? `${totalMatched} Customers with Outstanding Balance ${conditionText}`
      : `Top ${topList.length} Customers by Outstanding Balance`;

    return {
      reply,
      intent: 'GET_OUTSTANDING_SUMMARY',
      data: {
        count: topList.length,
        totalOutstanding,
        customers: topList
      },
      table: {
        title: tableTitle,
        columns: ['Rank', 'Customer Code', 'Customer Name', 'Sales Employee', 'Branch', 'Outstanding Balance'],
        rows: tableRows
      }
    };
  } catch (error) {
    console.error('[Nexora Chatbot] Outstanding summary error:', error.message);
    throw error;
  }
}

module.exports = {
  handle: handleOutstandingSummary
};
