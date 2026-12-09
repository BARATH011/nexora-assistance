/**
 * NexoraAI Chatbot Controller
 * 
 * This controller acts as a smart proxy for the chatbot. It receives
 * structured requests (intent + payload) from the frontend chatbot service
 * and routes them to the correct existing report/data controllers.
 * 
 * NOTE: This does NOT duplicate any existing SQL logic. It simply calls
 * the same underlying functions that the report screens use.
 */

const getConnection = require('../server');
const sql = require('mssql');
const reportsController = require('./reports.controller');
const User = require('../models/User');
const { getCanonicalTenant } = require('../config/tenantConfig');
const { checkScreenPermission, buildPoliteDenialMessage } = require('../../chatbot/permissionChecker');
const screenPermissions = require('../../chatbot/domain-packs/energy-fitness/semantic/screenPermissions.json');

/**
 * Authoritative screen-level RBAC descriptors for every /api/nexoraai/query intent.
 * Unmapped intents fail closed.
 */
const NEXORAAI_INTENT_SCREENS = {
  customer_aging: screenPermissions.customer_aging,
  customer_receivable: { menuIds: [5195], urls: ['reports/customer-receivable-aging'], label: 'the Customer Receivable Aging report' },
  supplier_aging: { menuIds: [5196], urls: ['reports/supplier-aging'], label: 'the Supplier Aging report' },
  purchase_invoice: { menuIds: [8247], urls: ['reports/purchase-invoice-report'], label: 'the Purchase Invoice Report' },
  purchase_invoice_detailed: { menuIds: [8274], urls: ['reports/purchase-invoice-detailed-report'], label: 'the Purchase Invoice Detailed Report' },
  purchase_order: { menuIds: [54], urls: ['reports/po-register'], label: 'the Purchase Order Report' },
  sales_order: { menuIds: [55], urls: ['reports/so-register'], label: 'the Sales Order Report' },
  sales_quotation: { menuIds: [8231], urls: ['reports/sales-quotation-report'], label: 'the Sales Quotation Report' },
  balance_sheet: screenPermissions.report_balance_sheet,
  profit_loss: screenPermissions.report_profit_and_loss_statement,
  trial_balance: screenPermissions.report_trial_balance,
  general_ledger: screenPermissions.report_general_ledger,
  stock_movement: { menuIds: [8241, 5197], urls: ['reports/stock-movement-report', 'reports/stock-movement'], label: 'the Stock Movement Report' },
  closing_stock: { menuIds: [2163], urls: ['reports/closing-stock-reports'], label: 'the Closing Stock Report' },
  stock_ledger: { menuIds: [2165], urls: ['reports/stock-ledger-reports'], label: 'the Stock Ledger Report' },
  low_stock: { menuIds: [8254], urls: ['reports/low-stock-alert-report'], label: 'the Low Stock Alert Report' },
  incoming_payments: { menuIds: [8249], urls: ['reports/incoming-payments-report'], label: 'the Incoming Payments Report' },
  outgoing_payments: { menuIds: [8250], urls: ['reports/outgoing-payments-report'], label: 'the Outgoing Payments Report' },
  gp_report: { menuIds: [8253], urls: ['reports/gp-report'], label: 'the Gross Profit Report' },
  employee_sales: { menuIds: [8236], urls: ['reports/emp-sales-reports'], label: 'the Employee Sales Report' },
  purchase_register: { menuIds: [5199], urls: ['reports/purchase-register'], label: 'the Purchase Register Report' },
  sales_register: { menuIds: [5198], urls: ['reports/sales-register'], label: 'the Sales Register Report' },
  expenditure: { menuIds: [8252], urls: ['reports/expenditure-report'], label: 'the Expenditure Report' },
  inventory_audit: { menuIds: [53], urls: ['reports/inventory-audit'], label: 'the Inventory Audit Report' },
  jobwork_consumption: { menuIds: [4182], urls: ['jobwork/jobwork-consumption-report'], label: 'the Jobwork Consumption Report' },
  jobwork_outstanding: { menuIds: [4181], urls: ['jobwork/jobwork-outstanding-report'], label: 'the Jobwork Outstanding Report' },
  purchase_consolidate: { menuIds: [8275], urls: ['reports/purchase-consolidate-report'], label: 'the Purchase Consolidate Report' },
  stocks_in_out: { menuIds: [8234], urls: ['reports/stock-in-out-reports'], label: 'the Stocks In/Out Report' },
  lpo_daily: { menuIds: [2159], urls: ['reports/lpo-daily-summary'], label: 'the LPO Daily Summary' },
  lpo_monthly: { menuIds: [2157], urls: ['reports/lpo-monthly-summary'], label: 'the LPO Monthly Summary' },
  lpo_yearly: { menuIds: [2158], urls: ['reports/lpo-yearly-summary'], label: 'the LPO Yearly Summary' }
};

/**
 * Resolve verified user, tenant, and tenant-scoped DB pool from authenticated request context only.
 * Never trusts user IDs, tenant IDs, menu IDs, or permission claims from request body or chat text.
 */
async function resolveVerifiedContext(req) {
  const jwtUser = req?.user;
  const userId = Number(jwtUser?.id);
  if (!jwtUser || !Number.isInteger(userId) || userId <= 0) {
    return { errorStatus: 401, errorMessage: 'Authentication required' };
  }

  const rawTenant = req.tenant || req.dbName || jwtUser.tenant || jwtUser.database;
  const dbName = rawTenant ? getCanonicalTenant(rawTenant) : null;
  if (!dbName) {
    return { errorStatus: 401, errorMessage: 'Authenticated tenant context is required' };
  }

  const verifiedReq = {
    ...req,
    tenant: dbName,
    dbName,
    headers: {
      ...(req.headers || {}),
      'x-database': dbName
    }
  };

  const pool = req.pool || req.db || await getConnection(verifiedReq);
  if (!pool || typeof pool.request !== 'function') {
    return { errorStatus: 500, errorMessage: 'Database connection unavailable' };
  }
  verifiedReq.pool = pool;
  verifiedReq.db = pool;

  let authUser = jwtUser;
  if (typeof User?.getById === 'function') {
    try {
      const dbUser = await User.getById(userId, verifiedReq);
      if (dbUser && dbUser.id) {
        authUser = dbUser;
      }
    } catch (_e) {
      authUser = jwtUser;
    }
  }
  verifiedReq.user = authUser;

  return { authUser, dbName, pool, verifiedReq };
}

// ── Available modules registry ──────────────────────────────────────────────
const AVAILABLE_MODULES = [
  { id: 'customer_aging', label: 'Customer Aging Report', endpoint: 'reports/getCustomerAging', category: 'Finance' },
  { id: 'supplier_aging', label: 'Supplier Aging Report', endpoint: 'reports/getSupplierReceviableAging', category: 'Finance' },
  { id: 'customer_receivable', label: 'Customer Receivable Aging', endpoint: 'reports/getCustomerReceviableAging', category: 'Finance' },
  { id: 'purchase_invoice', label: 'Purchase Invoice Report', endpoint: 'reports/getPurchaseInvoiceReport', category: 'Purchase' },
  { id: 'purchase_invoice_detailed', label: 'Purchase Invoice Detailed Report', endpoint: 'reports/getPurchaseInvoiceDetailedReport', category: 'Purchase' },
  { id: 'purchase_order', label: 'Purchase Order Report', endpoint: 'reports/getPurhcaseOrderReport', category: 'Purchase' },
  { id: 'sales_order', label: 'Sales Order Report', endpoint: 'reports/getSalesOrderReport', category: 'Sales' },
  { id: 'sales_quotation', label: 'Sales Quotation Report', endpoint: 'reports/getSalesQuotationReport', category: 'Sales' },
  { id: 'balance_sheet', label: 'Balance Sheet', endpoint: 'reports/getBalanceSheet', category: 'Finance' },
  { id: 'profit_loss', label: 'Profit & Loss Statement', endpoint: 'reports/getProfitLossStatement', category: 'Finance' },
  { id: 'trial_balance', label: 'Trial Balance', endpoint: 'reports/getTrialBalance', category: 'Finance' },
  { id: 'general_ledger', label: 'General Ledger', endpoint: 'reports/getGeneralLedgerReport', category: 'Finance' },
  { id: 'stock_movement', label: 'Stock Movement Report', endpoint: 'reports/getStockMovementReports', category: 'Inventory' },
  { id: 'closing_stock', label: 'Closing Stock Report', endpoint: 'reports/closing-stock-reports', category: 'Inventory' },
  { id: 'stock_ledger', label: 'Stock Ledger Report', endpoint: 'reports/stock-ledger-reports', category: 'Inventory' },
  { id: 'low_stock', label: 'Low Stock Alert', endpoint: 'reports/low-stock-alert-report', category: 'Inventory' },
  { id: 'incoming_payments', label: 'Incoming Payments Report', endpoint: 'reports/getIncomingPaymentsReport', category: 'Finance' },
  { id: 'outgoing_payments', label: 'Outgoing Payments Report', endpoint: 'reports/getOutgoingPaymentsReport', category: 'Finance' },
  { id: 'gp_report', label: 'Gross Profit Report', endpoint: 'reports/getGpReport', category: 'Sales' },
  { id: 'employee_sales', label: 'Employee Sales Report', endpoint: 'reports/employee-sales-report', category: 'Sales' },
  { id: 'purchase_register', label: 'Purchase Register', endpoint: 'reports/purchase-register-reports', category: 'Purchase' },
  { id: 'sales_register', label: 'Sales Register', endpoint: 'reports/sales-register-reports', category: 'Sales' },
  { id: 'expenditure', label: 'Expenditure Report', endpoint: 'reports/getExpenditure', category: 'Finance' },
  { id: 'inventory_audit', label: 'Inventory Audit Report', endpoint: 'reports/getInvAuditReport', category: 'Inventory' },
  { id: 'jobwork_consumption', label: 'Jobwork Consumption Report', endpoint: 'reports/jobwork-consumption-report', category: 'Production' },
  { id: 'jobwork_outstanding', label: 'Jobwork Outstanding Report', endpoint: 'reports/jobwork-outstanding-report', category: 'Production' },
  { id: 'purchase_consolidate', label: 'Purchase Consolidate Report', endpoint: 'reports/purchase-consolidate-report', category: 'Purchase' },
  { id: 'stocks_in_out', label: 'Stocks In/Out Report', endpoint: 'reports/stocks-in-out-report', category: 'Inventory' },
  { id: 'lpo_daily', label: 'LPO Daily Summary', endpoint: 'reports/getLPODailySummary', category: 'Purchase' },
  { id: 'lpo_monthly', label: 'LPO Monthly Summary', endpoint: 'reports/getLPOMonthlySummary', category: 'Purchase' },
  { id: 'lpo_yearly', label: 'LPO Yearly Summary', endpoint: 'reports/getLPOYearlySummary', category: 'Purchase' },
];

/**
 * GET /api/nexoraai/modules
 * Returns all available modules grouped by category for the chatbot
 */
exports.getModules = async (req, res) => {
  try {
    const grouped = {};
    AVAILABLE_MODULES.forEach(m => {
      if (!grouped[m.category]) grouped[m.category] = [];
      grouped[m.category].push({ id: m.id, label: m.label, endpoint: m.endpoint });
    });

    res.json({
      success: true,
      total: AVAILABLE_MODULES.length,
      categories: grouped,
      modules: AVAILABLE_MODULES.map(m => ({ id: m.id, label: m.label, category: m.category }))
    });
  } catch (err) {
    console.error('[NexoraAI] getModules error:', err);
    res.status(500).json({ success: false, message: 'Failed to load modules', error: err.message });
  }
};

/**
 * POST /api/nexoraai/query
 * 
 * Body: { intent, endpoint, payload, businessPartnerName? }
 * 
 * This acts as a smart relay — it routes the chatbot's structured query
 * to the correct existing report controller function and returns the data.
 */
exports.processQuery = async (req, res) => {
  const { intent, payload, businessPartnerName } = req.body || {};

  if (!intent || typeof intent !== 'string') {
    return res.status(400).json({ success: false, message: 'intent is required' });
  }

  try {
    const ctx = await resolveVerifiedContext(req);
    if (ctx.errorStatus) {
      return res.status(ctx.errorStatus).json({ success: false, message: ctx.errorMessage });
    }
    const { authUser, dbName, pool, verifiedReq } = ctx;

    // 1. Fail-closed exact screen-level RBAC check BEFORE any business-data query
    const screenDescriptor = NEXORAAI_INTENT_SCREENS[intent];
    if (!screenDescriptor) {
      return res.status(403).json({
        success: false,
        intent: 'FORBIDDEN',
        status: 'forbidden',
        message: buildPoliteDenialMessage()
      });
    }

    const hasScreenPerm = await checkScreenPermission(authUser, screenDescriptor, pool, { accessType: 'list' });
    if (!hasScreenPerm) {
      return res.status(403).json({
        success: false,
        intent: 'FORBIDDEN',
        status: 'forbidden',
        message: buildPoliteDenialMessage(screenDescriptor.label)
      });
    }

    const safePayload = payload && typeof payload === 'object' ? { ...payload } : {};
    let data = [];
    let message = '';

    // ── If businessPartnerName is provided, authorize BP screen BEFORE resolving IDs ──
    if (businessPartnerName && (
      intent === 'customer_aging' || intent === 'customer_receivable' ||
      intent === 'supplier_aging' || intent === 'purchase_invoice' ||
      intent === 'sales_order' || intent === 'sales_invoice'
    )) {
      const hasBpPerm = await checkScreenPermission(authUser, screenPermissions.business_partner, pool, { accessType: 'list' });
      if (!hasBpPerm) {
        return res.status(403).json({
          success: false,
          intent: 'FORBIDDEN',
          status: 'forbidden',
          message: buildPoliteDenialMessage(screenPermissions.business_partner.label)
        });
      }
      const resolvedIds = await resolveBusinessPartnerIds(pool, businessPartnerName);
      if (resolvedIds.length > 0) {
        safePayload.businessPartnerID = resolvedIds;
        message = `Filtered for "${businessPartnerName}"`;
      } else {
        message = `No match found for "${businessPartnerName}", showing all records`;
      }
    }

    // ── Route to existing report controller ──
    const result = await callExistingController(intent, dbName, safePayload, verifiedReq);

    data = result;

    res.json({
      success: true,
      intent,
      count: Array.isArray(data) ? data.length : 0,
      data: Array.isArray(data) ? data : [],
      message: message || `${AVAILABLE_MODULES.find(m => m.id === intent)?.label || intent} loaded successfully`
    });

  } catch (err) {
    console.error(`[NexoraAI] processQuery error for intent "${intent}":`, err);
    res.status(500).json({
      success: false,
      intent,
      message: 'Failed to process query'
    });
  }
};

/**
 * Resolve business partner name or code to IDs using fuzzy soundex search
 */
async function resolveBusinessPartnerIds(pool, nameSearch) {
  try {
    const clean = (nameSearch || '').trim();
    const result = await pool.request()
      .input('nameSearch', sql.NVarChar, `%${clean}%`)
      .input('cleanName', sql.NVarChar, clean)
      .query(`
        SELECT TOP 10 id, code 
        FROM businesspartners 
        WHERE is_active = 1
          AND (
            name LIKE @nameSearch 
            OR code LIKE @nameSearch
            OR SOUNDEX(name) = SOUNDEX(@cleanName)
            OR DIFFERENCE(name, @cleanName) >= 3
          )
      `);
    return result.recordset.map(r => r.code || r.id);
  } catch (err) {
    console.error('[NexoraAI] resolveBusinessPartnerIds error:', err);
    return [];
  }
}

/**
 * Routes to the correct existing controller function based on intent.
 * Uses a promise-based adapter to capture the response data.
 */
async function callExistingController(intent, dbName, payload, originalReq) {
  return new Promise((resolve, reject) => {
    // Create mock req/res to capture data from existing controllers
    const mockReq = {
      ...originalReq,
      body: payload || {},
      headers: {
        ...originalReq.headers,
        'x-database': dbName,
        'authorization': originalReq.headers['authorization'] || originalReq.headers['Authorization']
      }
    };

    const mockRes = {
      statusCode: 200,
      _data: null,
      json(data) {
        this._data = data;
        // Extract data array from typical response shapes
        const extracted = data?.data || data?.result || data || [];
        resolve(Array.isArray(extracted) ? extracted : []);
      },
      status(code) {
        this.statusCode = code;
        return this;
      },
      send(data) {
        resolve(Array.isArray(data) ? data : []);
      }
    };

    // Route to appropriate existing controller function
    const controllerMap = {
      'customer_aging': reportsController.getCustomerAging,
      'supplier_aging': reportsController.getSupplierReceviableAging,
      'customer_receivable': reportsController.getCustomerReceviableAging,
      'purchase_invoice': reportsController.getPurchaseInvoiceReport,
      'purchase_invoice_detailed': reportsController.getPurchaseInvoiceDetailedReport,
      'purchase_order': reportsController.getPurhcaseOrderReport,
      'sales_order': reportsController.getSalesOrderReport,
      'sales_quotation': reportsController.getSalesQuotationReport,
      'balance_sheet': reportsController.getBalanceSheet,
      'profit_loss': reportsController.getProfitLossStatement,
      'trial_balance': reportsController.getTrialBalance,
      'general_ledger': reportsController.getGeneralLedgerReport,
      'stock_movement': reportsController.getStockMovementReports,
      'closing_stock': reportsController.getClosingStockReport,
      'stock_ledger': reportsController.getStockLedgerReport,
      'low_stock': reportsController.getLowStockAlertReport,
      'incoming_payments': reportsController.getIncomingPaymentsReport,
      'outgoing_payments': reportsController.getOutgoingPaymentsReport,
      'gp_report': reportsController.getGrossProfitReport,
      'employee_sales': reportsController.getEmployeeSalesReport,
      'purchase_register': reportsController.getPurchaseRegisterReport,
      'sales_register': reportsController.getSalesRegisterReport,
      'expenditure': reportsController.getExpenditure,
      'inventory_audit': reportsController.getInvAuditReport,
      'jobwork_consumption': reportsController.jobworkconsumptionreport,
      'jobwork_outstanding': reportsController.jobworkoutstandingreport,
      'purchase_consolidate': reportsController.getPurchaseConsolidateReport,
      'stocks_in_out': reportsController.getStocksInOutReport,
      'lpo_daily': reportsController.getLPODailySummary,
      'lpo_monthly': reportsController.getLPOMonthlySummary,
      'lpo_yearly': reportsController.getLPOYearlySummary,
      'sales_register': reportsController.getSalesRegisterReport,
    };

    const fn = controllerMap[intent];
    if (!fn) {
      return reject(new Error(`No controller mapped for intent: ${intent}`));
    }

    try {
      const result = fn(mockReq, mockRes);
      // Handle promise-based controllers
      if (result && typeof result.then === 'function') {
        result.then(() => {
          if (mockRes._data !== null) resolve(mockRes._data?.data || mockRes._data || []);
        }).catch(reject);
      }
      // sync controllers resolve via mockRes.json()
    } catch (err) {
      reject(err);
    }

    // Timeout safety
    setTimeout(() => {
      if (mockRes._data === null) {
        reject(new Error(`Controller timeout for intent: ${intent}`));
      }
    }, 30000);
  });
}

// ============================================================================
// UNIVERSAL NEXORA-AI QUERY ENGINE
// Handles ANY natural language question (Business Partner balances, details,
// item stock, prices, document lookups, financial summaries, ERP concepts,
// and spelling corrections).
// ============================================================================

const TYPO_MAP = {
  'ageing': 'aging', 'agign': 'aging',
  'costomer': 'customer', 'cusotmer': 'customer', 'custmor': 'customer', 'customr': 'customer', 'cust': 'customer',
  'invioce': 'invoice', 'inovice': 'invoice', 'invoce': 'invoice', 'invice': 'invoice', 'invioces': 'invoices',
  'purchas': 'purchase', 'purches': 'purchase', 'purhcase': 'purchase', 'purhase': 'purchase',
  'suplier': 'supplier', 'supplir': 'supplier', 'supliers': 'suppliers', 'supplr': 'supplier',
  'recivable': 'receivable', 'recievable': 'receivable', 'recievables': 'receivables', 'recevable': 'receivable',
  'ballance': 'balance', 'balalnce': 'balance', 'balence': 'balance', 'balnce': 'balance', 'blnc': 'balance',
  'stok': 'stock', 'sotck': 'stock', 'stocl': 'stock', 'stck': 'stock',
  'reprot': 'report', 'repotr': 'report', 'rport': 'report', 'reprt': 'report',
  'paymnet': 'payment', 'paymant': 'payment', 'payemnt': 'payment', 'pymnt': 'payment',
  'ledgr': 'ledger', 'legder': 'ledger',
  'employe': 'employee', 'empoyee': 'employee', 'emloyee': 'employee',
  'proffit': 'profit', 'profi': 'profit',
  'invetory': 'inventory', 'inventoy': 'inventory',
  'quatation': 'quotation', 'quotaion': 'quotation', 'qutation': 'quotation',
  'buisness': 'business', 'bussiness': 'business', 'busines': 'business',
  'partnr': 'partner', 'parter': 'partner',
  'alageasan': 'alagesan', 'alagessan': 'alagesan',
};

function normalizeQuery(raw) {
  let text = (raw || '').toLowerCase().trim();
  let wasCorrected = false;
  let correctedTerm = '';

  for (const [wrong, right] of Object.entries(TYPO_MAP)) {
    const regex = new RegExp(`\\b${wrong}\\b`, 'gi');
    if (regex.test(text)) {
      text = text.replace(regex, right);
      wasCorrected = true;
      correctedTerm = right;
    }
  }
  return { normalized: text, wasCorrected, correctedTerm };
}

function formatMoney(n) {
  const num = parseFloat(n) || 0;
  return num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function extractBpCandidate(raw) {
  const stopWords = new Set([
    'i', 'want', 'the', 'what', 'is', 'show', 'me', 'give', 'get', 'tell', 'find', 'check',
    'can', 'you', 'please', 'business', 'partner', 'businesspartner', 'account', 'balance',
    'details', 'info', 'information', 'customer', 'supplier', 'vendor', 'client', 'of',
    'for', 'in', 'at', 'on', 'with', 'about', 'status', 'due', 'how', 'much', 'owe', 'a',
    'an', 'need', 'to', 'know', 'see'
  ]);
  const tokens = raw.replace(/[^\w\s]/gi, ' ').split(/\s+/).filter(Boolean);
  const candidateTokens = tokens.filter(t => !stopWords.has(t.toLowerCase()));
  return candidateTokens.join(' ').trim();
}

function extractItemCandidate(raw) {
  const stopWords = new Set([
    'what', 'is', 'the', 'stock', 'of', 'for', 'item', 'inventory', 'price', 'unit', 'cost',
    'rate', 'show', 'me', 'give', 'how', 'much', 'many', 'do', 'we', 'have', 'on', 'hand',
    'available', 'tell', 'get', 'check', 'a', 'an', 'in'
  ]);
  const tokens = raw.replace(/[^\w\s]/gi, ' ').split(/\s+/).filter(Boolean);
  const candidateTokens = tokens.filter(t => !stopWords.has(t.toLowerCase()));
  return candidateTokens.join(' ').trim();
}

async function searchBusinessPartner(pool, candidate) {
  if (!candidate || candidate.length < 2) return null;
  try {
    const clean = candidate.trim();
    const result = await pool.request()
      .input('exactTerm', sql.NVarChar, clean)
      .input('searchTerm', sql.NVarChar, `%${clean}%`)
      .input('cleanTerm', sql.NVarChar, clean)
      .query(`
        SELECT TOP 5 id, code, name, foreign_name, telephone, mobile, email, credit_limit, commitment_limit, code1, is_active
        FROM businesspartners
        WHERE is_active = 1
          AND (
            name LIKE @searchTerm
            OR code LIKE @searchTerm
            OR SOUNDEX(name) = SOUNDEX(@cleanTerm)
            OR DIFFERENCE(name, @cleanTerm) >= 3
          )
        ORDER BY 
          CASE 
            WHEN name = @exactTerm THEN 1
            WHEN name LIKE @searchTerm THEN 2
            WHEN SOUNDEX(name) = SOUNDEX(@cleanTerm) THEN 3
            ELSE 4 
          END ASC
      `);
    return result.recordset[0] || null;
  } catch (err) {
    console.error('[NexoraAI] searchBusinessPartner error:', err);
    return null;
  }
}

async function getBusinessPartnerFinancials(pool, bp) {
  let totalInvoiced = 0;
  let totalPaid = 0;
  let balanceDue = 0;
  let recentInvoices = [];

  try {
    const cleanName = (bp.name || '').trim();

    // Check sales_invoice for customers
    const salesAgg = await pool.request()
      .input('bpId', sql.Int, bp.id)
      .input('namePattern', sql.NVarChar, `%${cleanName}%`)
      .query(`
        SELECT 
          COUNT(*) as invoice_count,
          ISNULL(SUM(CAST(total AS FLOAT)), 0) as total_invoiced,
          ISNULL(SUM(CAST(paid_amount AS FLOAT)), 0) as total_paid,
          ISNULL(SUM(CAST(balance_amount AS FLOAT)), 0) as balance_due
        FROM sales_invoice
        WHERE customer_id = @bpId OR name LIKE @namePattern
      `);

    const salesInvoices = await pool.request()
      .input('bpId', sql.Int, bp.id)
      .input('namePattern', sql.NVarChar, `%${cleanName}%`)
      .query(`
        SELECT TOP 5 
          invoice_no, 
          CONVERT(VARCHAR(10), invoice_date, 120) as invoice_date, 
          total, 
          paid_amount, 
          balance_amount, 
          status
        FROM sales_invoice
        WHERE customer_id = @bpId OR name LIKE @namePattern
        ORDER BY invoice_date DESC
      `);

    if (salesAgg.recordset[0] && salesAgg.recordset[0].invoice_count > 0) {
      totalInvoiced = salesAgg.recordset[0].total_invoiced;
      totalPaid = salesAgg.recordset[0].total_paid;
      balanceDue = salesAgg.recordset[0].balance_due;
      recentInvoices = salesInvoices.recordset;
    } else {
      // Check purchase_invoice for vendors
      const purchaseAgg = await pool.request()
        .input('bpId', sql.Int, bp.id)
        .input('namePattern', sql.NVarChar, `%${cleanName}%`)
        .query(`
          SELECT 
            COUNT(*) as invoice_count,
            ISNULL(SUM(CAST(total AS FLOAT)), 0) as total_invoiced,
            ISNULL(SUM(CAST(paid_amount AS FLOAT)), 0) as total_paid,
            ISNULL(SUM(CAST(balance_amount AS FLOAT)), 0) as balance_due
          FROM purchase_invoice
          WHERE vendor_id = @bpId OR name LIKE @namePattern
        `);

      const purchaseInvoices = await pool.request()
        .input('bpId', sql.Int, bp.id)
        .input('namePattern', sql.NVarChar, `%${cleanName}%`)
        .query(`
          SELECT TOP 5 
            invoice_no, 
            CONVERT(VARCHAR(10), invoice_date, 120) as invoice_date, 
            total, 
            paid_amount, 
            balance_amount, 
            status
          FROM purchase_invoice
          WHERE vendor_id = @bpId OR name LIKE @namePattern
          ORDER BY invoice_date DESC
        `);

      if (purchaseAgg.recordset[0]) {
        totalInvoiced = purchaseAgg.recordset[0].total_invoiced;
        totalPaid = purchaseAgg.recordset[0].total_paid;
        balanceDue = purchaseAgg.recordset[0].balance_due;
        recentInvoices = purchaseInvoices.recordset;
      }
    }
  } catch (err) {
    console.error('[NexoraAI] getBusinessPartnerFinancials error:', err);
  }

  return { totalInvoiced, totalPaid, balanceDue, recentInvoices };
}

async function searchItem(pool, candidate) {
  if (!candidate || candidate.length < 2) return [];
  try {
    const clean = candidate.trim();
    const result = await pool.request()
      .input('searchTerm', sql.NVarChar, `%${clean}%`)
      .input('cleanTerm', sql.NVarChar, clean)
      .query(`
        SELECT TOP 10 
          i.id, i.item_code, i.name, i.unit_price,
          ISNULL((SELECT SUM(s.in_qty - s.out_qty) FROM stocks s WHERE s.item_id = i.id), 0) AS on_hand_stock
        FROM items i
        WHERE i.name LIKE @searchTerm 
           OR i.item_code LIKE @searchTerm 
           OR SOUNDEX(i.name) = SOUNDEX(@cleanTerm)
           OR DIFFERENCE(i.name, @cleanTerm) >= 3
        ORDER BY 
          CASE WHEN i.name LIKE @searchTerm THEN 1 ELSE 2 END ASC
      `);
    return result.recordset;
  } catch (err) {
    console.error('[NexoraAI] searchItem error:', err);
    return [];
  }
}

async function searchDocument(pool, docNo, allowedTypes = { sales_invoice: false, purchase_invoice: false, sales_order: false, purchase_order: false }) {
  try {
    const clean = docNo.trim();
    // 1. Sales Invoice
    if (allowedTypes.sales_invoice) {
      const si = await pool.request()
        .input('docNo', sql.NVarChar, `%${clean}%`)
        .query(`
          SELECT TOP 1 'Sales Invoice' as docType, invoice_no as doc_num, CONVERT(VARCHAR(10), invoice_date, 120) as doc_date,
                 name as partner_name, total, balance_amount as balance, status
          FROM sales_invoice WHERE invoice_no LIKE @docNo
        `);
      if (si.recordset[0]) return si.recordset[0];
    }

    // 2. Purchase Invoice
    if (allowedTypes.purchase_invoice) {
      const pi = await pool.request()
        .input('docNo', sql.NVarChar, `%${clean}%`)
        .query(`
          SELECT TOP 1 'Purchase Invoice' as docType, invoice_no as doc_num, CONVERT(VARCHAR(10), invoice_date, 120) as doc_date,
                 name as partner_name, total, balance_amount as balance, status
          FROM purchase_invoice WHERE invoice_no LIKE @docNo
        `);
      if (pi.recordset[0]) return pi.recordset[0];
    }

    // 3. Sales Order
    if (allowedTypes.sales_order) {
      const so = await pool.request()
        .input('docNo', sql.NVarChar, `%${clean}%`)
        .query(`
          SELECT TOP 1 'Sales Order' as docType, order_no as doc_num, CONVERT(VARCHAR(10), order_date, 120) as doc_date,
                 name as partner_name, total, 0 as balance, status
          FROM sales_orders WHERE order_no LIKE @docNo
        `);
      if (so.recordset[0]) return so.recordset[0];
    }

    // 4. Purchase Order
    if (allowedTypes.purchase_order) {
      const po = await pool.request()
        .input('docNo', sql.NVarChar, `%${clean}%`)
        .query(`
          SELECT TOP 1 'Purchase Order' as docType, order_no as doc_num, CONVERT(VARCHAR(10), order_date, 120) as doc_date,
                 name as partner_name, total, 0 as balance, status
          FROM purchase_orders WHERE order_no LIKE @docNo
        `);
      if (po.recordset[0]) return po.recordset[0];
    }

    return null;
  } catch (err) {
    console.error('[NexoraAI] searchDocument error:', err);
    return null;
  }
}

function getKnowledgeAnswer(text) {
  const kb = [
    {
      keywords: ['customer aging', 'aging report', 'ageing'],
      title: 'Understanding Customer Aging Reports',
      content: 'A **Customer Aging Report** categorizes unpaid customer invoices by time brackets (e.g., **0-30 days**, **31-60 days**, **61-90 days**, **90+ days**).\n\n• **Purpose**: Identifies slow-paying customers, manages cash flow, and monitors credit risks.\n• **In EFS**: You can filter by date range, customer, branch, or interval.',
      suggestions: ['Show customer aging report', 'Customer receivable aging', 'Incoming payments report']
    },
    {
      keywords: ['balance sheet'],
      title: 'Understanding the Balance Sheet',
      content: 'A **Balance Sheet** provides a financial snapshot of the company at a specific date:\n\n• **Assets** = What the company owns (Cash, Inventory, Receivables, Equipment)\n• **Liabilities** = What the company owes (Payables, Loans)\n• **Equity** = Net worth (Capital + Retained Earnings)\n\n*Equation*: **Assets = Liabilities + Equity**.',
      suggestions: ['Balance sheet', 'Profit & loss statement', 'Trial balance']
    },
    {
      keywords: ['trial balance'],
      title: 'Understanding Trial Balance',
      content: 'A **Trial Balance** lists all general ledger account balances (Debits and Credits) at a given point in time.\n\n• Verifies that **Total Debits = Total Credits**.\n• Helps identify bookkeeping errors before generating final financial statements.',
      suggestions: ['Trial balance', 'General ledger report', 'Balance sheet']
    },
    {
      keywords: ['profit and loss', 'p&l', 'income statement'],
      title: 'Understanding Profit & Loss (P&L)',
      content: 'The **Profit and Loss Statement** summarizes revenues, costs, and expenses incurred over a specific period.\n\n• **Gross Profit** = Revenue - Cost of Goods Sold (COGS)\n• **Net Profit** = Gross Profit - Operating Expenses & Taxes.',
      suggestions: ['Profit & loss statement', 'Gross profit report', 'Expenditure report']
    },
    {
      keywords: ['stock movement', 'stock ledger', 'closing stock'],
      title: 'Understanding Stock & Inventory Reports',
      content: 'In EFS, **Stock Reports** provide real-time visibility into inventory movements:\n\n• **Stock Movement**: Tracks in-flows (GRN/Purchases) and out-flows (Sales/Issues).\n• **Closing Stock**: Shows available quantity and inventory valuation at period end.\n• **Stock Ledger**: Complete transaction history per item and warehouse.',
      suggestions: ['Available stock of an item', 'Pending sales orders', 'Trial balance last month']
    },
    {
      keywords: ['purchase order', 'create po', 'lpo'],
      title: 'How Purchase Orders Work in EFS',
      content: 'A **Purchase Order (PO / LPO)** is a formal agreement sent to a supplier authorizing the purchase of goods/services at specified quantities and prices.\n\n• Flow: **Purchase Request → Purchase Order → Goods Receipt (GRN) → Purchase Invoice**.',
      suggestions: ['Pending purchase orders', 'Pending sales orders', 'Trial balance last month']
    }
  ];

  for (const item of kb) {
    if (item.keywords.some(k => text.includes(k))) {
      return item;
    }
  }
  return null;
}

async function executeUniversalSearch(pool, rawQuery, authUser) {
  const candidate = extractBpCandidate(rawQuery);
  if (!candidate || candidate.length < 2) return null;

  try {
    const [canBp, canItem, canSi, canPi, canSo, canPo] = await Promise.all([
      checkScreenPermission(authUser, screenPermissions.business_partner, pool, { accessType: 'view' }),
      checkScreenPermission(authUser, screenPermissions.item, pool, { accessType: 'view' }),
      checkScreenPermission(authUser, screenPermissions.sales_invoice, pool, { accessType: 'view' }),
      checkScreenPermission(authUser, screenPermissions.purchase_invoice, pool, { accessType: 'view' }),
      checkScreenPermission(authUser, screenPermissions.sales_order, pool, { accessType: 'view' }),
      checkScreenPermission(authUser, screenPermissions.purchase_order, pool, { accessType: 'view' })
    ]);

    if (!canBp && !canItem && !canSi && !canPi && !canSo && !canPo) {
      return { forbidden: true };
    }

    // 1. Try Business Partner (only if authorized)
    if (canBp) {
      const bp = await searchBusinessPartner(pool, candidate);
      if (bp) {
        const balanceData = await getBusinessPartnerFinancials(pool, bp);
        return {
          success: true,
          type: 'bp_balance',
          title: `${bp.name} (${bp.code})`,
          summary: `Found business partner **${bp.name}** matching your query. Here is their overview:`,
          keyMetrics: [
            { label: 'Outstanding Balance', value: `AED ${formatMoney(balanceData.balanceDue)}`, highlight: true },
            { label: 'Credit Limit', value: `AED ${formatMoney(bp.credit_limit || 0)}` },
            { label: 'Type', value: bp.code1 || 'Partner' },
            { label: 'Mobile', value: bp.mobile || bp.telephone || 'N/A' },
          ],
          tableData: balanceData.recentInvoices || [],
          tableColumns: ['invoice_no', 'invoice_date', 'total', 'paid_amount', 'balance_amount', 'status'],
          tableTitle: `Recent Transactions`,
          suggestions: ['Customer aging report', 'Show all customers', 'Sales order report']
        };
      }
    }

    // 2. Try Item (only if authorized)
    if (canItem) {
      const items = await searchItem(pool, candidate);
      if (items && items.length > 0) {
        const first = items[0];
        return {
          success: true,
          type: 'item_info',
          title: `Item: ${first.name}`,
          summary: `Found item matching **${candidate}**:`,
          keyMetrics: [
            { label: 'Available Stock', value: `${formatMoney(first.on_hand_stock)} units`, highlight: true },
            { label: 'Unit Price', value: `AED ${formatMoney(first.unit_price || 0)}` },
            { label: 'Item Code', value: first.item_code },
          ],
          tableData: items,
          tableColumns: ['item_code', 'name', 'on_hand_stock', 'unit_price'],
          tableTitle: 'Items',
          suggestions: ['Stock movement report', 'Closing stock report']
        };
      }
    }

    // 3. Try Document (only authorized document screens)
    if (canSi || canPi || canSo || canPo) {
      const doc = await searchDocument(pool, candidate, {
        sales_invoice: canSi,
        purchase_invoice: canPi,
        sales_order: canSo,
        purchase_order: canPo
      });
      if (doc) {
        return {
          success: true,
          type: 'doc_info',
          title: `${doc.docType}: ${doc.doc_num}`,
          summary: `Found document **${doc.doc_num}**:`,
          keyMetrics: [
            { label: 'Partner', value: doc.partner_name || 'N/A' },
            { label: 'Total', value: `AED ${formatMoney(doc.total || 0)}`, highlight: true },
            { label: 'Balance', value: `AED ${formatMoney(doc.balance || 0)}` },
          ],
          suggestions: ['Customer aging report', 'Purchase invoice report']
        };
      }
    }

    return null;
  } catch (err) {
    console.error('[NexoraAI] executeUniversalSearch error:', err);
    return null;
  }
}

/**
 * Universal AI query endpoint
 * POST /api/nexoraai/ask
 * Body: { query: string }
 */
exports.askAi = async (req, res) => {
  const rawQuery = (req.body?.query || req.body?.question || '').trim();
  if (!rawQuery) {
    return res.status(400).json({ success: false, message: 'Question/query is required' });
  }

  try {
    const ctx = await resolveVerifiedContext(req);
    if (ctx.errorStatus) {
      return res.status(ctx.errorStatus).json({ success: false, message: ctx.errorMessage });
    }
    const { authUser, pool, verifiedReq } = ctx;

    const sendForbidden = (screen) => res.status(403).json({
      success: false,
      intent: 'FORBIDDEN',
      status: 'forbidden',
      message: buildPoliteDenialMessage(screen?.label)
    });

    const { normalized, wasCorrected } = normalizeQuery(rawQuery);

    // 1. BUSINESS PARTNER ACCOUNT BALANCE QUERY
    const isBpBalance = /(?:account\s*balance|balance|how\s*much.*owe|outstanding|due\s*amount)/i.test(normalized) &&
      !/(?:balance\s*sheet|trial\s*balance|stock\s*balance)/i.test(normalized);

    if (isBpBalance) {
      const bpCandidate = extractBpCandidate(rawQuery);
      if (bpCandidate) {
        if (!(await checkScreenPermission(authUser, screenPermissions.business_partner, pool, { accessType: 'view' }))) {
          return sendForbidden(screenPermissions.business_partner);
        }
        const bpResult = await searchBusinessPartner(pool, bpCandidate);
        if (bpResult) {
          const balanceData = await getBusinessPartnerFinancials(pool, bpResult);
          return res.json({
            success: true,
            type: 'bp_balance',
            title: `Account Balance: ${bpResult.name} (${bpResult.code})`,
            summary: `Here is the current account balance and financial status for **${bpResult.name}** (${bpResult.code1 || 'Partner'}):`,
            keyMetrics: [
              { label: 'Outstanding Balance Due', value: `AED ${formatMoney(balanceData.balanceDue)}`, highlight: true },
              { label: 'Total Invoiced', value: `AED ${formatMoney(balanceData.totalInvoiced)}` },
              { label: 'Total Paid', value: `AED ${formatMoney(balanceData.totalPaid)}` },
              { label: 'Credit Limit', value: `AED ${formatMoney(bpResult.credit_limit || 0)}` },
              { label: 'Contact Phone', value: bpResult.mobile || bpResult.telephone || 'N/A' },
              { label: 'Email', value: bpResult.email || 'N/A' },
            ],
            tableData: balanceData.recentInvoices || [],
            tableColumns: ['invoice_no', 'invoice_date', 'total', 'paid_amount', 'balance_amount', 'status'],
            tableTitle: `Recent Transactions (${bpResult.name})`,
            suggestions: [
              `Customer aging report`,
              `Sales order report`,
              `Incoming payments report`,
              `Show all customers`
            ],
            didYouMean: wasCorrected ? normalized : (bpResult.name.toLowerCase() !== bpCandidate.toLowerCase() ? bpResult.name : undefined)
          });
        }
      }
    }

    // 2. BUSINESS PARTNER DETAILS / CONTACT INFO
    const isBpInfo = /(?:contact|phone|email|address|details|who\s*is|profile\s*of)\s+/i.test(normalized);
    if (isBpInfo) {
      const bpCandidate = extractBpCandidate(rawQuery);
      if (bpCandidate) {
        if (!(await checkScreenPermission(authUser, screenPermissions.business_partner, pool, { accessType: 'view' }))) {
          return sendForbidden(screenPermissions.business_partner);
        }
        const bpResult = await searchBusinessPartner(pool, bpCandidate);
        if (bpResult) {
          return res.json({
            success: true,
            type: 'bp_info',
            title: `Business Partner: ${bpResult.name}`,
            summary: `Here are the details for **${bpResult.name}** (${bpResult.code}):`,
            keyMetrics: [
              { label: 'Code', value: bpResult.code },
              { label: 'Type', value: bpResult.code1 || 'Partner' },
              { label: 'Mobile / Phone', value: bpResult.mobile || bpResult.telephone || 'N/A', highlight: true },
              { label: 'Email', value: bpResult.email || 'N/A' },
              { label: 'Credit Limit', value: `AED ${formatMoney(bpResult.credit_limit || 0)}` },
              { label: 'Status', value: bpResult.is_active ? 'Active' : 'Inactive' },
            ],
            suggestions: [
              `Account balance for ${bpResult.name}`,
              `Customer aging report`,
              `Recent invoices for ${bpResult.name}`
            ],
            didYouMean: bpResult.name.toLowerCase() !== bpCandidate.toLowerCase() ? bpResult.name : undefined
          });
        }
      }
    }

    // 3. LIST ALL CUSTOMERS / SUPPLIERS
    if (/(?:show|list|all|get)\s+(?:all\s+)?(?:customers|clients)/i.test(normalized)) {
      if (!(await checkScreenPermission(authUser, screenPermissions.business_partner, pool, { accessType: 'list' }))) {
        return sendForbidden(screenPermissions.business_partner);
      }
      const listRes = await pool.request().query(`
        SELECT TOP 25 code, name, mobile, telephone, email, ISNULL(credit_limit, 0) as credit_limit 
        FROM businesspartners 
        WHERE is_active = 1 AND (code1 = 'Customer' OR code1 IS NULL)
        ORDER BY name ASC
      `);
      return res.json({
        success: true,
        type: 'bp_list',
        title: 'Customer Directory',
        summary: `Found **${listRes.recordset.length}** customers in the system:`,
        tableData: listRes.recordset,
        tableColumns: ['code', 'name', 'mobile', 'email', 'credit_limit'],
        tableTitle: 'Active Customers',
        suggestions: ['Show all suppliers', 'Customer aging report', 'Sales order report']
      });
    }

    if (/(?:show|list|all|get)\s+(?:all\s+)?(?:suppliers|vendors)/i.test(normalized)) {
      if (!(await checkScreenPermission(authUser, screenPermissions.business_partner, pool, { accessType: 'list' }))) {
        return sendForbidden(screenPermissions.business_partner);
      }
      const listRes = await pool.request().query(`
        SELECT TOP 25 code, name, mobile, telephone, email, ISNULL(credit_limit, 0) as credit_limit 
        FROM businesspartners 
        WHERE is_active = 1 AND code1 = 'Supplier'
        ORDER BY name ASC
      `);
      return res.json({
        success: true,
        type: 'bp_list',
        title: 'Supplier Directory',
        summary: `Found **${listRes.recordset.length}** suppliers in the system:`,
        tableData: listRes.recordset,
        tableColumns: ['code', 'name', 'mobile', 'email', 'credit_limit'],
        tableTitle: 'Active Suppliers',
        suggestions: ['Show all customers', 'Purchase invoice report', 'Supplier aging report']
      });
    }

    // 4. ITEM STOCK / INVENTORY / PRICE QUERY
    if (/(?:stock|inventory|price|cost|rate|unit price|how many|on hand)\s+(?:of|for)?/i.test(normalized)) {
      const itemCandidate = extractItemCandidate(rawQuery);
      if (itemCandidate) {
        if (!(await checkScreenPermission(authUser, screenPermissions.item, pool, { accessType: 'view' }))) {
          return sendForbidden(screenPermissions.item);
        }
        const itemResult = await searchItem(pool, itemCandidate);
        if (itemResult && itemResult.length > 0) {
          const first = itemResult[0];
          return res.json({
            success: true,
            type: 'item_info',
            title: `Item: ${first.name} (${first.item_code})`,
            summary: `Found **${itemResult.length}** matching item(s). Live stock & pricing details:`,
            keyMetrics: [
              { label: 'Available Stock', value: `${formatMoney(first.on_hand_stock)} units`, highlight: true },
              { label: 'Unit Price', value: `AED ${formatMoney(first.unit_price || 0)}` },
              { label: 'Item Code', value: first.item_code },
            ],
            tableData: itemResult,
            tableColumns: ['item_code', 'name', 'on_hand_stock', 'unit_price'],
            tableTitle: 'Item Inventory Status',
            suggestions: ['Available stock of an item', 'Pending sales orders', 'Trial balance last month']
          });
        }
      }
    }

    // 5. SPECIFIC DOCUMENT LOOKUP (INVOICE, PO, SO)
    const docMatch = normalized.match(/(?:purchase\s+order|sales\s+order|purchase\s+invoice|sales\s+invoice|invoice|po|so)\s*#?\s*([a-z0-9\-_]{2,20})/i);
    if (docMatch && docMatch[1]) {
      const docNo = docMatch[1].trim();
      const prefix = docMatch[0].toLowerCase();
      const allowedTypes = { sales_invoice: false, purchase_invoice: false, sales_order: false, purchase_order: false };
      let primaryScreen = screenPermissions.sales_invoice;

      if (prefix.startsWith('purchase order') || prefix.startsWith('po')) {
        primaryScreen = screenPermissions.purchase_order;
        if (!primaryScreen) {
          return sendForbidden();
        }
        allowedTypes.purchase_order = await checkScreenPermission(authUser, primaryScreen, pool, { accessType: 'view' });
      } else if (prefix.startsWith('sales order') || prefix.startsWith('so')) {
        primaryScreen = screenPermissions.sales_order;
        allowedTypes.sales_order = await checkScreenPermission(authUser, screenPermissions.sales_order, pool, { accessType: 'view' });
      } else if (prefix.startsWith('purchase invoice')) {
        primaryScreen = screenPermissions.purchase_invoice;
        allowedTypes.purchase_invoice = await checkScreenPermission(authUser, screenPermissions.purchase_invoice, pool, { accessType: 'view' });
      } else if (prefix.startsWith('sales invoice')) {
        primaryScreen = screenPermissions.sales_invoice;
        allowedTypes.sales_invoice = await checkScreenPermission(authUser, screenPermissions.sales_invoice, pool, { accessType: 'view' });
      } else {
        allowedTypes.sales_invoice = await checkScreenPermission(authUser, screenPermissions.sales_invoice, pool, { accessType: 'view' });
        allowedTypes.purchase_invoice = await checkScreenPermission(authUser, screenPermissions.purchase_invoice, pool, { accessType: 'view' });
      }

      if (!allowedTypes.sales_invoice && !allowedTypes.purchase_invoice && !allowedTypes.sales_order && !allowedTypes.purchase_order) {
        return sendForbidden(primaryScreen);
      }

      const docResult = await searchDocument(pool, docNo, allowedTypes);
      if (docResult) {
        return res.json({
          success: true,
          type: 'doc_info',
          title: `${docResult.docType}: ${docResult.doc_num}`,
          summary: `Document details for **${docResult.doc_num}**:`,
          keyMetrics: [
            { label: 'Partner', value: docResult.partner_name || 'N/A' },
            { label: 'Date', value: docResult.doc_date || 'N/A' },
            { label: 'Total Amount', value: `AED ${formatMoney(docResult.total || 0)}`, highlight: true },
            { label: 'Balance Due', value: `AED ${formatMoney(docResult.balance || 0)}` },
            { label: 'Status', value: docResult.status || 'Active' },
          ],
          suggestions: ['Customer aging report', 'Purchase invoice report', 'General ledger']
        });
      }
    }

    // 6. GENERAL LEDGER / CHART OF ACCOUNTS
    if (/(?:chart of account|gl account|ledger account|bank account|cash account)/i.test(normalized)) {
      if (!(await checkScreenPermission(authUser, screenPermissions.account, pool, { accessType: 'list' }))) {
        return sendForbidden(screenPermissions.account);
      }
      const accRes = await pool.request().query(`
        SELECT TOP 20 id, account_code, account_name, account_type, balance 
        FROM chart_accounts 
        WHERE is_active = 1
        ORDER BY account_code ASC
      `);
      if (accRes.recordset.length > 0) {
        return res.json({
          success: true,
          type: 'gl_account',
          title: 'Chart of Accounts Overview',
          summary: `Here are active accounts from your General Ledger:`,
          tableData: accRes.recordset,
          tableColumns: ['account_code', 'account_name', 'account_type', 'balance'],
          tableTitle: 'Accounts',
          suggestions: ['Trial balance', 'Balance sheet', 'General ledger report']
        });
      }
    }

    // 7. REPORT INTENT MATCHER (existing 30+ reports — delegates to processQuery which enforces screen RBAC)
    for (const mod of AVAILABLE_MODULES) {
      const modTerms = mod.label.toLowerCase().split(' ');
      if (modTerms.some(t => t.length > 3 && normalized.includes(t)) && /report|sheet|balance|statement/i.test(normalized)) {
        const reqMock = { ...verifiedReq, body: { intent: mod.id, endpoint: mod.endpoint, payload: {} } };
        return exports.processQuery(reqMock, res);
      }
    }

    // 8. KNOWLEDGE BASE (Conceptual / "How to" / Explain questions)
    const knowledgeAnswer = getKnowledgeAnswer(normalized);
    if (knowledgeAnswer) {
      return res.json({
        success: true,
        type: 'knowledge',
        title: knowledgeAnswer.title,
        summary: knowledgeAnswer.content,
        suggestions: knowledgeAnswer.suggestions
      });
    }

    // 9. UNIVERSAL CROSS-TABLE FALLBACK SEARCH (permission-scoped)
    const universalResult = await executeUniversalSearch(pool, rawQuery, authUser);
    if (universalResult && universalResult.forbidden) {
      return sendForbidden();
    }
    if (universalResult) {
      return res.json(universalResult);
    }

    // 10. FRIENDLY GUIDED FALLBACK
    return res.json({
      success: true,
      type: 'general_guidance',
      title: 'NexoraAI Business Assistant',
      summary: `I'm here to help with any aspect of your EFS ERP system! You can ask me:\n\n` +
        `• **Business Partner balances**: *"Account balance of Alagesan"* or *"Show customer details for XYZ"*\n` +
        `• **Item Stock & Prices**: *"Stock of copper wire"* or *"Price of cement"*\n` +
        `• **Financial Reports**: *"Customer aging report"*, *"Trial balance"*, *"Profit and loss"*\n` +
        `• **Document Lookups**: *"Invoice INV-1004"* or *"Sales order 204"*\n` +
        `• **Directories**: *"Show all customers"*, *"List of suppliers"*\n` +
        `• **Concepts**: *"What is an aging report?"*`,
      suggestions: [
        'Customer aging report',
        'Show all customers',
        'Stock movement report',
        'Balance sheet',
        'Purchase invoice report'
      ]
    });

  } catch (err) {
    console.error('[NexoraAI] askAi error:', err);
    res.status(500).json({
      success: false,
      message: 'Failed to process AI question'
    });
  }
};
