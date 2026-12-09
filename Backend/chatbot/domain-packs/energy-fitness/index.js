/**
 * Energy Fitness Systems (EFS) Domain Pack
 * Domain-specific configuration, data adapter, semantic schemas, handlers, and protected phrases.
 */
const config = require('./config');
const mssqlAdapter = require('./adapter/mssqlAdapter');
const semantic = require('./semantic');
const { SCREEN_REGISTRY } = require('./registers/screenRegistry');
const { matchScreen, parseRegisterQuery } = require('./registers/registerParser');
const outOfScopeMessages = require('./messages/outOfScope.json');
const reportCatalog = require('./reports/catalog.json');
const { runReport, resolveBranch, getBranchName } = require('./reports/runner');

// Handlers map
const handlers = {
  accountBalance: require('./handlers/accountBalance.handler'),
  bpDetails: require('./handlers/bpDetails.handler'),
  bpHistory: require('./handlers/bpHistory.handler'),
  customerAging: require('./handlers/customerAging.handler'),
  documentStatus: require('./handlers/documentStatus.handler'),
  employeeSales: require('./handlers/employeeSales.handler'),
  employeeTarget: require('./handlers/employeeTarget.handler'),
  enquiryCount: require('./handlers/enquiryCount.handler'),
  fallback: require('./handlers/fallback.handler'),
  invoiceCount: require('./handlers/invoiceCount.handler'),
  ledger: require('./handlers/ledger.handler'),
  orderCount: require('./handlers/orderCount.handler'),
  outstandingSummary: require('./handlers/outstandingSummary.handler'),
  paymentsTotal: require('./handlers/paymentsTotal.handler'),
  pendingOrders: require('./handlers/pendingOrders.handler'),
  pendingPurchaseOrders: require('./handlers/pendingPurchaseOrders.handler'),
  purchaseTotal: require('./handlers/purchaseTotal.handler'),
  quotationCount: require('./handlers/quotationCount.handler'),
  receiptsTotal: require('./handlers/receiptsTotal.handler'),
  salesTotal: require('./handlers/salesTotal.handler'),
  stockLevel: require('./handlers/stockLevel.handler'),
  vendorBalance: require('./handlers/vendorBalance.handler')
};

/**
 * Check if the phrase must always go to the existing handlers:
 * pending, overdue, outstanding, aging, balance of, ledger, statement,
 * top N by sales or outstanding, target, stock of, total sales of, and similar.
 */
function isProtectedExistingPhrase(cleanMessage) {
  const lower = (cleanMessage || '').toLowerCase();
  if (/\b(pending|overdue|outstanding|aging|balance\s+of|target|stock\s+of|total\s+sales\s+of)\b/i.test(lower)) {
    return true;
  }
  if (/\b(ledger\s+of|statement\s+of\s+account)\b/i.test(lower) || /\bgeneral\s+ledger\s+screen\b/i.test(lower)) {
    return true;
  }
  if (/\btop\s+\d+\s+(by\s+)?(sales|outstanding)\b/i.test(lower)) {
    return true;
  }
  if (/\b[cv]\d{4}\b/i.test(lower)) {
    return true;
  }
  if (/\b(how\s+many|count\s+of)\s+employees\b/i.test(lower)) {
    return true;
  }
  return false;
}

module.exports = {
  id: 'energy-fitness',
  name: 'Energy Fitness Systems ERP',
  config,
  adapter: mssqlAdapter,
  dataAdapter: mssqlAdapter,
  handlers,
  semantic,
  registers: {
    SCREEN_REGISTRY,
    matchScreen,
    parseRegisterQuery
  },
  reports: {
    catalog: reportCatalog.reports,
    runReport,
    resolveBranch,
    getBranchName
  },
  messages: {
    outOfScope: outOfScopeMessages
  },
  isProtectedExistingPhrase
};
