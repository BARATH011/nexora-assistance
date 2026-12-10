/**
 * Schema-Aware Query Engine for Nexora Chatbot
 * Dynamically analyzes the connected database's indexed DataMesh schema
 * (nexora_db_objects) to answer natural language questions across any DB schema:
 * - Schema exploration (list tables, describe columns)
 * - Smart table & column scoring (with master/transaction priors & empty-table fallback)
 * - Automatic LEFT JOIN resolution when a fact table references a dimension by FK
 * - Aggregations: COUNT, SUM, AVG, MIN, MAX, GROUP BY, TOP N rankings
 * - Parameterized WHERE filters: status, date periods, numeric comparisons, entity/text search
 */

'use strict';

const sql = require('mssql');
const { enforceHandlerScreenAccess, isVerifiedNexoraDataMeshContext, buildPoliteDenialMessage } = require('./permissionChecker');
const screenPermissions = require('./domain-packs/energy-fitness/semantic/screenPermissions.json');

function resolveSchemaScreenDescriptor(tableName) {
  const sp = screenPermissions || {};
  const t = String(tableName || '').toLowerCase();
  const map = {
    users: sp.user,
    businesspartners: sp.business_partner,
    employee: sp.employee,
    employee_targets: sp.employee_target,
    items: sp.item,
    stocks: sp.item,
    warehouses: sp.warehouse,
    branch_details: sp.branch,
    chart_accounts: sp.account,
    journal_entry: sp.journal_entry,
    journal_entry_accounting: sp.journal_entry,
    vw_journal_entry: sp.journal_entry,
    sales_orders: sp.sales_order,
    sales_orders_items: sp.sales_order,
    vw_sales_orders: sp.sales_order,
    sales_invoice: sp.sales_invoice,
    sales_invoice_items: sp.sales_invoice,
    vw_sales_invoice: sp.sales_invoice,
    sales_quotation: sp.sales_quotation,
    sales_quotation_items: sp.sales_quotation,
    vw_sales_quotation: sp.sales_quotation,
    sales_enquiry: sp.sales_enquiry,
    sales_enquiry_items: sp.sales_enquiry,
    vw_sales_enquiry: sp.sales_enquiry,
    sales_delivery: sp.sales_delivery,
    sales_delivery_items: sp.sales_delivery,
    vw_sales_delivery: sp.sales_delivery,
    sales_creditmemo: sp.sales_creditmemo,
    sales_creditmemo_items: sp.sales_creditmemo,
    vw_sales_creditmemo: sp.sales_creditmemo,
    purchase_orders: sp.purchase_order,
    purchase_orders_items: sp.purchase_order,
    vw_purchase_orders: sp.purchase_order,
    purchase_invoice: sp.purchase_invoice,
    purchase_invoice_items: sp.purchase_invoice,
    vw_purchase_invoice: sp.purchase_invoice,
    purchase_receipt: sp.purchase_receipt,
    purchase_receipt_items: sp.purchase_receipt,
    vw_purchase_receipt: sp.purchase_receipt,
    purchase_creditmemo: sp.purchase_creditmemo,
    purchase_creditmemo_items: sp.purchase_creditmemo,
    vw_purchase_creditmemo: sp.purchase_creditmemo,
    incoming_payments: sp.incoming_payment,
    incoming_payments_items: sp.incoming_payment,
    outgoing_payments: sp.outgoing_payment,
    outgoing_payments_items: sp.outgoing_payment,
    daily_attendance: sp.daily_attendance,
    daily_attendance_items: sp.daily_attendance,
    monthly_attendance: sp.monthly_attendance,
    monthly_attendance_items: sp.monthly_attendance,
    leave_applications: sp.leave_application,
    leaves: sp.leaves,
    payroll_process: sp.payroll_process,
    payroll_process_items: sp.payroll_process,
    vw_payroll_process: sp.payroll_process,
    payroll_setup: sp.payroll_setup
  };
  return map[t] || null;
}

function isSuperUserContext(user) {
  return Boolean(
    user &&
    Number.isInteger(Number(user.id)) &&
    Number(user.id) > 0 &&
    (user.is_super_user === 1 || user.is_super_user === true || user.is_super_user === '1')
  );
}

async function authorizeSchemaTableAccess(tableName, options = {}) {
  const user = options?.user || null;
  const authPool = options?.authPool || null;

  if (!user || typeof user !== 'object' || !Number.isInteger(Number(user.id)) || Number(user.id) <= 0) {
    return {
      allowed: false,
      response: {
        reply: buildPoliteDenialMessage(tableName ? `the ${tableName} screen` : ''),
        intent: 'FORBIDDEN',
        status: 'forbidden',
        category: 'ERP_QUERY',
        table: null,
        needsClarification: false
      }
    };
  }

  if (isSuperUserContext(user)) {
    return { allowed: true };
  }

  if (isVerifiedNexoraDataMeshContext(user, options)) {
    if (SENSITIVE_TABLE_RE.test(String(tableName || ''))) {
      return {
        allowed: false,
        response: {
          reply: buildPoliteDenialMessage(tableName ? `the ${tableName} screen` : ''),
          intent: 'FORBIDDEN',
          status: 'forbidden',
          category: 'ERP_QUERY',
          table: null,
          needsClarification: false
        }
      };
    }
    return { allowed: true };
  }

  const descriptor = resolveSchemaScreenDescriptor(tableName);
  if (!descriptor) {
    return {
      allowed: false,
      response: {
        reply: buildPoliteDenialMessage(tableName ? `the ${tableName} screen` : ''),
        intent: 'FORBIDDEN',
        status: 'forbidden',
        category: 'ERP_QUERY',
        table: null,
        needsClarification: false
      }
    };
  }

  return await enforceHandlerScreenAccess({ user, pool: authPool, req: options?.req }, descriptor, {
    accessType: 'list',
    req: options?.req
  });
}

const SENSITIVE_TABLE_RE = /password|token|secret|session|migration|otp|key_store|credential/i;
const SENSITIVE_COL_RE = /password|token|secret|hash|salt|binary|image|signature|ssn|pin/i;
const SECONDARY_TABLE_RE = /(_log|_logs|_history|_audit|_temp|_bak|_old|complaint|batches_|revision|permission|menu_access|device_token|sorting)/i;

const ERP_TABLE_SYNONYMS = {
  customer: ['customer', 'customers', 'client', 'clients', 'party', 'parties', 'buyer', 'buyers', 'debtor', 'debtors', 'businesspartner', 'businesspartners', 'bp', 'account', 'accounts'],
  vendor: ['vendor', 'vendors', 'supplier', 'suppliers', 'creditor', 'creditors', 'businesspartner', 'businesspartners', 'bp'],
  supplier: ['supplier', 'suppliers', 'vendor', 'vendors', 'creditor', 'creditors', 'businesspartner', 'businesspartners', 'bp'],
  order: ['order', 'orders', 'sales_order', 'sales_orders', 'purchase_order', 'purchase_orders', 'so', 'po'],
  sales: ['sales', 'sale', 'sales_invoice', 'sales_invoices', 'sales_order', 'sales_orders', 'invoice', 'invoices', 'billing', 'revenue'],
  purchase: ['purchase', 'purchases', 'purchase_order', 'purchase_orders', 'purchase_invoice', 'purchase_invoices', 'grn', 'receipt'],
  stock: ['stock', 'stocks', 'inventory', 'item', 'items', 'product', 'products', 'material', 'materials', 'warehouse_stock'],
  inventory: ['inventory', 'stock', 'stocks', 'item', 'items', 'product', 'products'],
  item: ['item', 'items', 'product', 'products', 'stock', 'stocks', 'material', 'materials', 'sku'],
  product: ['product', 'products', 'item', 'items', 'stock', 'stocks', 'goods'],
  invoice: ['invoice', 'invoices', 'sales_invoice', 'purchase_invoice', 'bill', 'bills', 'billing'],
  payment: ['payment', 'payments', 'incoming_payments', 'outgoing_payments', 'receipt', 'receipts', 'voucher', 'vouchers'],
  receipt: ['receipt', 'receipts', 'incoming_payments', 'purchase_receipt', 'grn'],
  enquiry: ['enquiry', 'enquiries', 'inquiry', 'inquiries', 'sales_enquiry', 'lead', 'leads'],
  inquiry: ['inquiry', 'inquiries', 'enquiry', 'enquiries', 'sales_enquiry'],
  quotation: ['quotation', 'quotations', 'sales_quotation', 'quote', 'quotes'],
  employee: ['employee', 'employees', 'staff', 'salesperson', 'sales_rep', 'worker', 'workers'],
  branch: ['branch', 'branches', 'branch_details', 'location', 'locations'],
  warehouse: ['warehouse', 'warehouses', 'godown', 'store', 'stores'],
  journal: ['journal', 'journal_entry', 'journal_entries', 'ledger', 'gl'],
  account: ['account', 'accounts', 'chart_accounts', 'coa', 'ledger'],
  attendance: ['attendance', 'daily_attendance', 'monthly_attendance', 'present', 'absent'],
  leave: ['leave', 'leaves', 'leave_applications', 'employee_leave_balance'],
  payroll: ['payroll', 'payroll_process', 'vw_payroll_process', 'salary', 'salaries', 'pay_elements', 'pay_period']
};

const STOP_WORDS = new Set([
  'how', 'many', 'what', 'which', 'who', 'where', 'when', 'show', 'list', 'give', 'get',
  'find', 'fetch', 'display', 'tell', 'check', 'the', 'all', 'for', 'and', 'with', 'from',
  'are', 'is', 'was', 'were', 'of', 'in', 'on', 'at', 'to', 'me', 'my', 'our', 'please',
  'pending', 'open', 'unpaid', 'overdue', 'closed', 'completed', 'cancelled', 'draft', 'active',
  'top', 'bottom', 'best', 'worst', 'highest', 'lowest', 'most', 'least', 'total', 'sum',
  'average', 'avg', 'count', 'number', 'by', 'per', 'each', 'wise', 'this', 'last', 'current',
  'year', 'month', 'week', 'today', 'yesterday', 'available', 'recent', 'latest', 'details',
  'detail', 'record', 'records', 'data', 'info', 'information', 'an', 'a', 'as', 'than',
  'greater', 'more', 'above', 'over', 'less', 'below', 'under', 'between', 'value', 'worth'
]);

const NUMERIC_TYPES_RE = /^(int|bigint|smallint|tinyint|decimal|numeric|float|real|money|smallmoney)$/i;
const DATE_TYPES_RE = /^(date|datetime|datetime2|smalldatetime|datetimeoffset|timestamp)$/i;
const TEXT_TYPES_RE = /^(varchar|nvarchar|char|nchar|text|ntext)$/i;

function escIdent(name) {
  return `[${String(name || '').replace(/\]/g, ']]')}]`;
}

function fullTableName(obj) {
  return `${escIdent(obj.schema_name || 'dbo')}.${escIdent(obj.object_name)}`;
}

function parseCols(obj) {
  try {
    const parsed = JSON.parse(obj.columns_json || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch (_e) {
    return [];
  }
}

function stemWord(w) {
  if (w.endsWith('ies') && w.length > 4) return w.slice(0, -3) + 'y';
  if (w.endsWith('es') && w.length > 4 && !w.endsWith('ses')) return w.slice(0, -2);
  if (w.endsWith('s') && w.length > 3 && !w.endsWith('ss')) return w.slice(0, -1);
  return w;
}

function isNumericCol(c) {
  return NUMERIC_TYPES_RE.test(c?.type || '');
}

function isDateCol(c) {
  return DATE_TYPES_RE.test(c?.type || '');
}

function isTextCol(c) {
  return TEXT_TYPES_RE.test(c?.type || '');
}

function isSafeCol(c) {
  return !SENSITIVE_COL_RE.test(c?.name || '') && !/varbinary|image/i.test(c?.type || '');
}

/**
 * Resolve date period from natural language into { fromDate, toDate, label } (ISO YYYY-MM-DD).
 */
function extractDateFilter(q) {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  const d = now.getDate();

  const fmt = (dt) => {
    const yy = dt.getFullYear();
    const mm = String(dt.getMonth() + 1).padStart(2, '0');
    const dd = String(dt.getDate()).padStart(2, '0');
    return `${yy}-${mm}-${dd}`;
  };

  if (/\btoday\b/i.test(q)) {
    const s = fmt(now);
    return { fromDate: s, toDate: s, label: 'today' };
  }
  if (/\byesterday\b/i.test(q)) {
    const yd = new Date(y, m, d - 1);
    const s = fmt(yd);
    return { fromDate: s, toDate: s, label: 'yesterday' };
  }
  const lastNDays = q.match(/\blast\s+(\d+)\s+days?\b/i);
  if (lastNDays) {
    const n = Math.min(Math.max(parseInt(lastNDays[1], 10), 1), 3650);
    const start = new Date(y, m, d - n);
    return { fromDate: fmt(start), toDate: fmt(now), label: `last ${n} days` };
  }
  if (/\bthis\s+week\b/i.test(q)) {
    const dayOfWeek = now.getDay();
    const start = new Date(y, m, d - dayOfWeek);
    return { fromDate: fmt(start), toDate: fmt(now), label: 'this week' };
  }
  if (/\blast\s+week\b/i.test(q)) {
    const dayOfWeek = now.getDay();
    const end = new Date(y, m, d - dayOfWeek - 1);
    const start = new Date(end.getFullYear(), end.getMonth(), end.getDate() - 6);
    return { fromDate: fmt(start), toDate: fmt(end), label: 'last week' };
  }
  if (/\bthis\s+month\b/i.test(q)) {
    return { fromDate: fmt(new Date(y, m, 1)), toDate: fmt(new Date(y, m + 1, 0)), label: 'this month' };
  }
  if (/\blast\s+month\b/i.test(q)) {
    return { fromDate: fmt(new Date(y, m - 1, 1)), toDate: fmt(new Date(y, m, 0)), label: 'last month' };
  }
  if (/\bthis\s+year\b/i.test(q)) {
    return { fromDate: `${y}-01-01`, toDate: `${y}-12-31`, label: 'this year' };
  }
  if (/\blast\s+year\b/i.test(q)) {
    return { fromDate: `${y - 1}-01-01`, toDate: `${y - 1}-12-31`, label: 'last year' };
  }
  const yearMatch = q.match(/\b(20\d{2})\b/);
  if (yearMatch && /\b(in|for|year|during|from)\s+20\d{2}\b/i.test(q)) {
    const yr = yearMatch[1];
    return { fromDate: `${yr}-01-01`, toDate: `${yr}-12-31`, label: `year ${yr}` };
  }
  const monthMap = {
    jan: 0, january: 0, feb: 1, february: 1, mar: 2, march: 2,
    apr: 3, april: 3, may: 4, jun: 5, june: 5,
    jul: 6, july: 6, aug: 7, august: 7, sep: 8, sept: 8, september: 8,
    oct: 9, october: 9, nov: 10, november: 10, dec: 11, december: 11
  };
  const monthMatch = q.match(/\b(january|jan|february|feb|march|mar|april|apr|may|june|jun|july|jul|august|aug|september|sept|sep|october|oct|november|nov|december|dec)\b/i);
  if (monthMatch) {
    const mIdx = monthMap[monthMatch[1].toLowerCase()];
    const targetYear = yearMatch ? parseInt(yearMatch[1], 10) : y;
    return {
      fromDate: fmt(new Date(targetYear, mIdx, 1)),
      toDate: fmt(new Date(targetYear, mIdx + 1, 0)),
      label: `${monthMatch[1]} ${targetYear}`
    };
  }
  return null;
}

/**
 * Detect status filter keyword in question.
 */
function extractStatusFilter(q) {
  if (/\b(pending|open|unpaid|overdue)\b/i.test(q)) {
    return {
      label: 'open/pending',
      values: ['open', 'pending', 'partial', 'unpaid', 'in_progress', 'in progress', 'draft', 'new', 'active']
    };
  }
  if (/\b(closed|completed|paid|settled|delivered)\b/i.test(q)) {
    return {
      label: 'closed/completed',
      values: ['closed', 'completed', 'paid', 'settled', 'delivered', 'done']
    };
  }
  if (/\b(cancelled|canceled|void|rejected)\b/i.test(q)) {
    return {
      label: 'cancelled',
      values: ['cancelled', 'canceled', 'void', 'rejected']
    };
  }
  return null;
}

/**
 * Detect numeric comparison filter (e.g. "greater than 5000", "below 100", "between 100 and 500").
 */
function extractNumericFilter(q) {
  const betweenMatch = q.match(/\bbetween\s+(\d+(?:\.\d+)?)\s+and\s+(\d+(?:\.\d+)?)\b/i);
  if (betweenMatch) {
    const a = parseFloat(betweenMatch[1]);
    const b = parseFloat(betweenMatch[2]);
    return { op: 'BETWEEN', min: Math.min(a, b), max: Math.max(a, b) };
  }
  const gtMatch = q.match(/\b(?:greater\s+than|more\s+than|above|over|>)\s+(\d+(?:\.\d+)?)\b/i);
  if (gtMatch) {
    return { op: '>', value: parseFloat(gtMatch[1]) };
  }
  const ltMatch = q.match(/\b(?:less\s+than|fewer\s+than|below|under|<)\s+(\d+(?:\.\d+)?)\b/i);
  if (ltMatch) {
    return { op: '<', value: parseFloat(ltMatch[1]) };
  }
  return null;
}

/**
 * Pick the best metric column for a requested metric concept (sales/amount/qty/balance/etc.).
 */
function findMetricColumn(cols, q) {
  const numCols = cols.filter(c => isNumericCol(c) && !/^id$|_id$/i.test(c.name));
  if (numCols.length === 0) return null;

  const metricGroups = [
    { re: /\b(sales|revenue|turnover|invoiced?|billing|amount|value|total|worth)\b/i, colRe: /^(net_total|grand_total|doc_total|total_amount|invoice_total|order_total|sales_amount|total|amount|sub_total|subtotal|line_total)$/i, fallbackRe: /(total|amount|value|price|sales|revenue)/i, avoidRe: /(tax|vat|gst|discount|round|qty|quantity|id$)/i },
    { re: /\b(balance|outstanding|due|receivable|payable)\b/i, colRe: /^(account_balance|balance|outstanding|due_amount|balance_due|pending_amount)$/i, fallbackRe: /(balance|outstanding|due)/i, avoidRe: /(id$)/i },
    { re: /\b(qty|quantity|units?|sold|stock|inventory)\b/i, colRe: /^(qty|quantity|in_qty|out_qty|on_hand|available_qty|stock_qty|total_qty)$/i, fallbackRe: /(qty|quantity|stock|on_hand)/i, avoidRe: /(id$)/i },
    { re: /\b(price|rate|cost)\b/i, colRe: /^(unit_price|price|rate|cost|unit_cost)$/i, fallbackRe: /(price|rate|cost)/i, avoidRe: /(id$)/i }
  ];

  for (const grp of metricGroups) {
    if (grp.re.test(q)) {
      const exact = numCols.find(c => grp.colRe.test(c.name));
      if (exact) return exact;
      const partial = numCols.find(c => grp.fallbackRe.test(c.name) && !grp.avoidRe.test(c.name));
      if (partial) return partial;
    }
  }
  return null;
}

/**
 * Pick the best date column on a table.
 */
function findDateColumn(cols) {
  const dateCols = cols.filter(c => isDateCol(c));
  if (dateCols.length === 0) return null;
  return (
    dateCols.find(c => /^(doc_date|invoice_date|order_date|posting_date|trans_date|transaction_date|voucher_date|date)$/i.test(c.name)) ||
    dateCols.find(c => /date/i.test(c.name) && !/created|updated|modified|birth|due/i.test(c.name)) ||
    dateCols.find(c => /created_at|created_date/i.test(c.name)) ||
    dateCols[0]
  );
}

/**
 * Pick display/grouping columns for a requested dimension (e.g., customer, item, employee, branch).
 */
function findDimensionColsInTable(cols, dimStem) {
  const synonyms = ERP_TABLE_SYNONYMS[dimStem] || [dimStem];
  const codeCol = cols.find(c => {
    const n = c.name.toLowerCase();
    return synonyms.some(s => n === `${s}_code` || n === `${s}code` || n === `${s}_no`) || (dimStem === 'customer' && /^card_code$/i.test(n));
  });
  const nameCol = cols.find(c => {
    const n = c.name.toLowerCase();
    return synonyms.some(s => n === `${s}_name` || n === `${s}name` || n === s) || (dimStem === 'customer' && /^card_name$/i.test(n));
  });
  const fkCol = cols.find(c => {
    const n = c.name.toLowerCase();
    return synonyms.some(s => n === `${s}_id` || n === `${s}id`);
  });

  if (codeCol || nameCol) {
    return { codeCol, nameCol, fkCol, direct: true };
  }
  if (fkCol) {
    return { codeCol: null, nameCol: null, fkCol, direct: false };
  }
  return null;
}

/**
 * Attempt to find a related dimension table in indexedObjects for an FK column (e.g. customer_id -> customers/businesspartners).
 */
function findJoinTarget(fkColName, dimStem, objects) {
  const syns = ERP_TABLE_SYNONYMS[dimStem] || [dimStem];
  let best = null;
  let bestScore = 0;
  for (const obj of objects) {
    const nameLower = (obj.object_name || '').toLowerCase();
    if (SENSITIVE_TABLE_RE.test(nameLower) || SECONDARY_TABLE_RE.test(nameLower)) continue;
    let score = 0;
    if (syns.some(s => nameLower === s || nameLower === `${s}s`)) score += 10;
    else if (syns.some(s => nameLower.includes(s))) score += 4;
    if (score === 0) continue;

    const cols = parseCols(obj);
    const pkCol = cols.find(c => /^id$/i.test(c.name)) || cols.find(c => c.name.toLowerCase() === fkColName.toLowerCase());
    const nameCol = cols.find(c => /^(name|customer_name|card_name|vendor_name|item_name|emp_name|first_name|title|branch_name|warehouse_name)$/i.test(c.name))
      || cols.find(c => /name|title/i.test(c.name) && isTextCol(c));
    const codeCol = cols.find(c => /^(code|card_code|customer_code|vendor_code|item_code|emp_no|sku)$/i.test(c.name));
    if (!pkCol || (!nameCol && !codeCol)) continue;

    if (obj.object_type === 'TABLE') score += 2;
    if (score > bestScore) {
      bestScore = score;
      best = { obj, pkCol, nameCol, codeCol };
    }
  }
  return best;
}

/**
 * Handle schema inspection queries ("what tables are in this database", "describe sales_invoice").
 */
async function trySchemaMetadataQuery(cleanMessage, objects, options = {}) {
  const q = (cleanMessage || '').toLowerCase().trim();

  if (/\b(what|which|list|show)\s+(all\s+)?(tables|views|objects|schema)\b/i.test(q) || /^(tables|schema)$/i.test(q)) {
    if (!isSuperUserContext(options?.user)) {
      return {
        reply: buildPoliteDenialMessage('database schema metadata'),
        intent: 'FORBIDDEN',
        status: 'forbidden',
        category: 'ERP_QUERY',
        table: null,
        needsClarification: false
      };
    }
    const safeObjs = objects.filter(o => !SENSITIVE_TABLE_RE.test(o.object_name || ''));
    const rows = safeObjs.slice(0, 50).map(o => ({
      table_name: o.object_name,
      schema: o.schema_name || 'dbo',
      type: o.object_type || 'TABLE',
      domain: o.domain || 'General',
      columns: o.column_count || parseCols(o).length
    }));
    return {
      reply: `This database has **${safeObjs.length}** indexed table(s)/view(s)${safeObjs.length > 50 ? ' (showing first 50)' : ''}.`,
      intent: 'SCHEMA_LIST_TABLES',
      category: 'ERP_QUERY',
      data: null,
      table: rows.length > 0 ? { title: 'Database Schema Objects', columns: ['table_name', 'schema', 'type', 'domain', 'columns'], rows } : null,
      keyMetrics: [{ label: 'Total Objects', value: String(safeObjs.length), highlight: true }],
      needsClarification: false,
      options: null,
      suggestions: null,
      generatedQuery: null,
      spec: { task: 'schema_list', count: safeObjs.length }
    };
  }

  const descMatch = q.match(/\b(?:describe|columns\s+(?:of|in|for)|schema\s+(?:of|for))\s+([a-z0-9_]+)\b/i);
  if (descMatch) {
    const target = descMatch[1].toLowerCase();
    const matched = objects.find(o => (o.object_name || '').toLowerCase() === target)
      || objects.find(o => (o.object_name || '').toLowerCase().includes(target));
    if (matched) {
      const auth = await authorizeSchemaTableAccess(matched.object_name, options);
      if (!auth.allowed) return auth.response;
      const cols = parseCols(matched).filter(isSafeCol);
      const rows = cols.slice(0, 100).map(c => ({
        column_name: c.name,
        data_type: c.type,
        nullable: c.nullable ? 'YES' : 'NO'
      }));
      return {
        reply: `Table **${matched.object_name}** has **${cols.length}** column(s) (domain: ${matched.domain || 'General'}).`,
        intent: 'SCHEMA_DESCRIBE_TABLE',
        category: 'ERP_QUERY',
        data: null,
        table: { title: `${matched.object_name} Columns`, columns: ['column_name', 'data_type', 'nullable'], rows },
        keyMetrics: [{ label: 'Columns', value: String(cols.length), highlight: true }],
        needsClarification: false,
        options: null,
        suggestions: null,
        generatedQuery: null,
        spec: { task: 'schema_describe', table: matched.object_name }
      };
    }
  }

  return null;
}

/**
 * Score all candidate tables in indexedObjects against the user's question.
 */
function scoreCandidateTables(cleanMessage, objects) {
  const q = (cleanMessage || '').toLowerCase();
  const rawTokens = q.replace(/[^a-z0-9_ ]/g, ' ').split(/\s+/).filter(t => t.length >= 2);
  const tokens = rawTokens.filter(t => !STOP_WORDS.has(t) && !/^\d+$/.test(t));
  if (tokens.length === 0) return [];

  const stems = tokens.map(stemWord);
  const phrase = tokens.join('_');
  const stemPhrase = stems.join('_');
  const asksForItems = /\b(item|items|line|lines|detail|details)\b/i.test(q);
  const asksForSubLineDetails = /\b(item|items|line|lines|employee|employees|emp|component|components|allowance|deduction)\b/i.test(q);
  const asksForMetric = /\b(sales|revenue|turnover|amount|total|balance|outstanding|qty|quantity|stock|price|value)\b/i.test(q);

  const scored = [];
  for (const obj of objects) {
    const nameLower = (obj.object_name || '').toLowerCase();
    if (SENSITIVE_TABLE_RE.test(nameLower)) continue;

    const cols = parseCols(obj);
    if (cols.length === 0) continue;

    let score = 0;
    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i];
      const stem = stems[i];
      if (nameLower === tok || nameLower === `${stem}s`) {
        score += 12;
      } else if (nameLower.includes(stem)) {
        score += 5;
      } else {
        const syns = ERP_TABLE_SYNONYMS[stem] || ERP_TABLE_SYNONYMS[tok] || [];
        if (syns.some(s => nameLower === s)) {
          score += 9;
        } else if (syns.some(s => nameLower.includes(s))) {
          score += 4;
        }
      }
    }

    if (tokens.length >= 2) {
      if (nameLower === phrase || nameLower === `${stemPhrase}s`) score += 16;
      else if (nameLower.includes(phrase) || nameLower.includes(stemPhrase)) score += 9;
    }

    // Column-level relevance boost: reward tables that actually contain the requested metric & dimension columns
    if (asksForMetric && findMetricColumn(cols, q)) {
      score += 6;
    }
    for (const stem of stems) {
      if (findDimensionColsInTable(cols, stem)) {
        score += 3;
      }
    }

    // Penalize secondary/log/complaint/batch tables unless the user asked for them
    if (SECONDARY_TABLE_RE.test(nameLower)) {
      const userMentionedSecondary = tokens.some(t => nameLower.includes(t) && SECONDARY_TABLE_RE.test(t));
      if (!userMentionedSecondary) score -= 6;
    }

    if (!asksForSubLineDetails && /_(items|lines|details)$/.test(nameLower)) score -= 6;
    if (obj.object_type === 'TABLE') score += 0.5;

    if (score >= 4) {
      scored.push({ obj, cols, score });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return scored;
}

/**
 * Build WHERE clause & bind parameters for status, date, numeric, and BP-type filters.
 */
function buildWhereConditions({ q, cols, alias, cleanMessage, targetObjName, options = {} }) {
  const conditions = [];
  const params = [];
  const prefix = alias ? `${alias}.` : '';

  // Stock transfer document_type filter
  if (/\b(?:transfers?|tansfers?|trnsfers?)\b/i.test(q)) {
    const docTypeCol = cols.find(c => /^document_type$/i.test(c.name));
    if (docTypeCol) {
      conditions.push(`${prefix}${escIdent(docTypeCol.name)} LIKE '%transfer%'`);
    }
  }

  // If querying a unified BusinessPartners table specifically for customers or vendors
  if (/businesspartner/i.test(targetObjName || '')) {
    const typeCol = cols.find(c => /^(bp_type|card_type|partner_type|type)$/i.test(c.name));
    if (typeCol) {
      const tEsc = `${prefix}${escIdent(typeCol.name)}`;
      if (/\b(customer|customers|client|clients|debtor|debtors)\b/i.test(q) && !/\b(vendor|vendors|supplier|suppliers)\b/i.test(q)) {
        conditions.push(`LOWER(CAST(${tEsc} AS NVARCHAR(50))) IN ('c', 'customer', 'both')`);
      } else if (/\b(vendor|vendors|supplier|suppliers|creditor|creditors)\b/i.test(q) && !/\b(customer|customers)\b/i.test(q)) {
        conditions.push(`LOWER(CAST(${tEsc} AS NVARCHAR(50))) IN ('v', 's', 'vendor', 'supplier', 'both')`);
      }
    }
  }

  const statusFilter = extractStatusFilter(q);
  if (statusFilter) {
    const statusCol = cols.find(c => /^(status|doc_status|order_status|payment_status|approval_status|state)$/i.test(c.name))
      || cols.find(c => /status/i.test(c.name));
    if (statusCol) {
      const sEsc = `${prefix}${escIdent(statusCol.name)}`;
      const inList = statusFilter.values.map(v => `'${v}'`).join(', ');
      conditions.push(`LOWER(CAST(${sEsc} AS NVARCHAR(100))) IN (${inList})`);
    }
  }

  const dateFilter = extractDateFilter(q) || options.inheritedDateFilter || null;
  if (dateFilter) {
    const prefCol = options.inheritedPreferredDateCol
      ? cols.find(c => c.name.toLowerCase() === String(options.inheritedPreferredDateCol).toLowerCase())
      : null;
    const dateCol = prefCol || findDateColumn(cols);
    if (dateCol) {
      const dEsc = `${prefix}${escIdent(dateCol.name)}`;
      conditions.push(`CAST(${dEsc} AS DATE) >= @fromDate AND CAST(${dEsc} AS DATE) <= @toDate`);
      params.push({ name: 'fromDate', type: sql.Date, value: dateFilter.fromDate });
      params.push({ name: 'toDate', type: sql.Date, value: dateFilter.toDate });
    }
  }

  const numFilter = extractNumericFilter(q);
  if (numFilter) {
    const metricCol = findMetricColumn(cols, q) || cols.find(c => isNumericCol(c) && !/^id$|_id$/i.test(c.name));
    if (metricCol) {
      const mEsc = `${prefix}${escIdent(metricCol.name)}`;
      if (numFilter.op === 'BETWEEN') {
        conditions.push(`${mEsc} BETWEEN @numMin AND @numMax`);
        params.push({ name: 'numMin', type: sql.Decimal(18, 2), value: numFilter.min });
        params.push({ name: 'numMax', type: sql.Decimal(18, 2), value: numFilter.max });
      } else {
        conditions.push(`${mEsc} ${numFilter.op} @numVal`);
        params.push({ name: 'numVal', type: sql.Decimal(18, 2), value: numFilter.value });
      }
    }
  }

  // Optional entity name filter: e.g., "invoices for Acme" or "orders of John"
  const entityFilterMatch = cleanMessage.match(/\b(?:for|of|from)\s+(?:customer|vendor|supplier|item|employee|branch)?\s*["']?([A-Za-z0-9][A-Za-z0-9 ._-]{2,40})["']?$/i);
  if (entityFilterMatch) {
    const candidateText = entityFilterMatch[1].trim();
    const lowerCand = candidateText.toLowerCase();
    const isDateOrStop = /^(today|yesterday|this\s+\w+|last\s+\w+|all|pending|open|closed|20\d{2})$/i.test(lowerCand)
      || STOP_WORDS.has(lowerCand);
    if (!isDateOrStop) {
      const searchCol = cols.find(c => /^(customer_name|card_name|vendor_name|item_name|name|title|customer_code|card_code|doc_no|order_no|invoice_no)$/i.test(c.name) && isTextCol(c))
        || cols.find(c => /name|title|code/i.test(c.name) && isTextCol(c));
      if (searchCol) {
        const cEsc = `${prefix}${escIdent(searchCol.name)}`;
        conditions.push(`${cEsc} LIKE @entityLike`);
        params.push({ name: 'entityLike', type: sql.NVarChar(100), value: `%${candidateText}%` });
      }
    }
  }

  return {
    whereSql: conditions.length > 0 ? `WHERE ${conditions.join('\n  AND ')}` : '',
    params
  };
}

function bindParams(request, params) {
  for (const p of params || []) {
    request.input(p.name, p.type, p.value);
  }
  return request;
}

/**
 * Verify and build a header-detail stock transfer query plan against nexora_db_objects.
 * Uses material_transfer + material_transfer_items + items + warehouses (From/To).
 * Never combines incompatible UOMs in summary totals.
 */
async function tryStockTransferHeaderDetail(targetPool, objects, cleanMessage, semanticPlan = null, options = {}) {
  const auth = await authorizeSchemaTableAccess('material_transfer', options);
  if (!auth.allowed) return auth.response;

  const byName = new Map();
  for (const o of objects) {
    byName.set((o.object_name || '').toLowerCase(), o);
  }

  const hdrObj = byName.get('material_transfer');
  const lineObj = byName.get('material_transfer_items');
  const itemObj = byName.get('items');
  const whObj = byName.get('warehouses');
  if (!hdrObj || !lineObj || !itemObj) return null;

  const hdrCols = parseCols(hdrObj);
  const lineCols = parseCols(lineObj);
  const itemCols = parseCols(itemObj);
  const whCols = whObj ? parseCols(whObj) : [];

  const hasCol = (cols, name) => cols.some(c => c.name.toLowerCase() === name.toLowerCase());
  if (!hasCol(hdrCols, 'id') || !hasCol(lineCols, 'parent_id') || !hasCol(lineCols, 'item_id') || !hasCol(lineCols, 'quantity')) {
    return null;
  }

  const q = (cleanMessage || '').toLowerCase();
  const groupBy = semanticPlan?.groupBy || (
    /\b(?:item\s*[-]?\s*wise|by\s+items?|per\s+item|each\s+item|group(?:ed)?\s+by\s+items?)\b/i.test(q)
      ? 'item'
      : (/\b(?:warehouse\s*[-]?\s*wise|by\s+warehouses?|per\s+warehouse|between\s+(?:warehouses?|godowns?))\b/i.test(q) ? 'warehouse' : null)
  );
  const operation = semanticPlan?.operation || (
    /\b(how\s+many|count|number\s+of)\b/i.test(q) ? 'count'
      : (/\b(top\s+\d+|highest|most|lowest|least)\b/i.test(q) ? 'ranking'
        : (groupBy ? 'summary' : 'detail'))
  );
  const isLowest = semanticPlan?.sortDirection === 'ASC' || /\b(lowest|least|bottom|worst|smallest)\b/i.test(q);
  const topMatch = q.match(/\btop\s+(\d+)\b/i);
  const limit = semanticPlan?.limit || (topMatch ? Math.min(Math.max(parseInt(topMatch[1], 10), 1), 100) : (operation === 'ranking' ? 10 : 50));

  const reqDateCol = semanticPlan?.preferredDateColumn || options.inheritedPreferredDateCol || null;
  const dateColName = (reqDateCol && hasCol(hdrCols, reqDateCol))
    ? reqDateCol
    : (hasCol(hdrCols, 'transfer_date') ? 'transfer_date' : (hasCol(hdrCols, 'posting_date') ? 'posting_date' : 'document_date'));

  const itemCodeCol = hasCol(itemCols, 'item_no') ? 'item_no' : (hasCol(itemCols, 'item_code') ? 'item_code' : 'id');
  const itemNameCol = hasCol(itemCols, 'name') ? 'name' : itemCodeCol;
  const hasUom = hasCol(lineCols, 'uom_code');
  const hasTransferNo = hasCol(hdrCols, 'transfer_no');
  const hasHdrStatus = hasCol(hdrCols, 'status');
  const hasIsActive = hasCol(hdrCols, 'is_active');
  const hasLineFromWh = hasCol(lineCols, 'from_warehouse_id');
  const hasHdrFromWh = hasCol(hdrCols, 'from_warehouse_id');
  const hasLineToWh = hasCol(lineCols, 'to_warehouse_id');
  const hasHdrToWh = hasCol(hdrCols, 'to_warehouse_id');
  const whNameCol = whCols.find(c => /^(warehouse_name|name)$/i.test(c.name))?.name || null;
  const whCodeCol = whCols.find(c => /^(warehouse_code|code)$/i.test(c.name))?.name || null;

  const fromWhExpr = (hasLineFromWh && hasHdrFromWh)
    ? 'COALESCE(l.[from_warehouse_id], h.[from_warehouse_id])'
    : (hasLineFromWh ? 'l.[from_warehouse_id]' : (hasHdrFromWh ? 'h.[from_warehouse_id]' : null));
  const toWhExpr = (hasLineToWh && hasHdrToWh)
    ? 'COALESCE(l.[to_warehouse_id], h.[to_warehouse_id])'
    : (hasLineToWh ? 'l.[to_warehouse_id]' : (hasHdrToWh ? 'h.[to_warehouse_id]' : null));

  let joinSql = `FROM ${fullTableName(hdrObj)} h\nINNER JOIN ${fullTableName(lineObj)} l ON l.[parent_id] = h.[id]\nINNER JOIN ${fullTableName(itemObj)} i ON i.[id] = l.[item_id]`;
  if (whObj && whNameCol && fromWhExpr) {
    joinSql += `\nLEFT JOIN ${fullTableName(whObj)} fw ON fw.[id] = ${fromWhExpr}`;
  }
  if (whObj && whNameCol && toWhExpr) {
    joinSql += `\nLEFT JOIN ${fullTableName(whObj)} tw ON tw.[id] = ${toWhExpr}`;
  }

  const conditions = [];
  const params = [];
  if (hasIsActive) {
    conditions.push('ISNULL(h.[is_active], 1) = 1');
  }

  const statusFilter = semanticPlan?.status ? { values: [semanticPlan.status] } : extractStatusFilter(q);
  if (statusFilter && hasHdrStatus) {
    const vals = statusFilter.values.map(v => `'${v.replace(/'/g, "''")}'`).join(', ');
    conditions.push(`LOWER(CAST(h.[status] AS NVARCHAR(50))) IN (${vals})`);
  }

  const dateFilter = semanticPlan?.dateFilter || extractDateFilter(q) || options.inheritedDateFilter || null;
  if (dateFilter && hasCol(hdrCols, dateColName)) {
    conditions.push(`CAST(h.[${dateColName}] AS DATE) >= @fromDate AND CAST(h.[${dateColName}] AS DATE) <= @toDate`);
    params.push({ name: 'fromDate', type: sql.Date, value: dateFilter.fromDate });
    params.push({ name: 'toDate', type: sql.Date, value: dateFilter.toDate });
  }

  if (semanticPlan?.fromWarehouse && whObj && (whNameCol || whCodeCol)) {
    const fwPreds = [];
    if (whNameCol) fwPreds.push(`fw.[${whNameCol}] LIKE @fromWh`);
    if (whCodeCol) fwPreds.push(`fw.[${whCodeCol}] LIKE @fromWh`);
    conditions.push(`(${fwPreds.join(' OR ')})`);
    params.push({ name: 'fromWh', type: sql.NVarChar(100), value: `%${semanticPlan.fromWarehouse}%` });
  }
  if (semanticPlan?.toWarehouse && whObj && (whNameCol || whCodeCol)) {
    const twPreds = [];
    if (whNameCol) twPreds.push(`tw.[${whNameCol}] LIKE @toWh`);
    if (whCodeCol) twPreds.push(`tw.[${whCodeCol}] LIKE @toWh`);
    conditions.push(`(${twPreds.join(' OR ')})`);
    params.push({ name: 'toWh', type: sql.NVarChar(100), value: `%${semanticPlan.toWarehouse}%` });
  }

  const whereSql = conditions.length > 0 ? `\nWHERE ${conditions.join('\n  AND ')}` : '';
  const buildPlan = (extra = {}) => ({
    domain: 'inventory_transfer',
    module: 'Inventory',
    operation,
    groupBy,
    preferredDateColumn: dateColName,
    dateFilter: dateFilter || null,
    fromWarehouse: semanticPlan?.fromWarehouse || null,
    toWarehouse: semanticPlan?.toWarehouse || null,
    status: semanticPlan?.status || null,
    limit,
    sortDirection: isLowest ? 'ASC' : 'DESC',
    ...extra
  });

  if (operation === 'count') {
    const sqlText = `SELECT COUNT(DISTINCT h.[id]) AS transfer_count, COUNT(l.[id]) AS line_count\n${joinSql}${whereSql};`;
    const res = await bindParams(targetPool.request(), params).query(sqlText);
    const row = res?.recordset?.[0] || { transfer_count: 0, line_count: 0 };
    return {
      reply: `Found **${Number(row.transfer_count || 0)}** stock transfer document(s) covering **${Number(row.line_count || 0)}** item line(s).`,
      intent: 'SCHEMA_AWARE_TRANSFER_COUNT',
      category: 'ERP_QUERY',
      data: null,
      table: null,
      keyMetrics: [
        { label: 'Transfers', value: String(row.transfer_count || 0), highlight: true },
        { label: 'Item Lines', value: String(row.line_count || 0), highlight: false }
      ],
      needsClarification: false,
      options: null,
      suggestions: ['Item wise stock transfer', 'Warehouse wise stock transfer', 'Show stock transfers'],
      generatedQuery: sqlText,
      spec: { task: 'semantic_plan', table: 'material_transfer', semanticPlan: buildPlan(), generatedQuery: sqlText }
    };
  }

  if (groupBy === 'item' || ((operation === 'summary' || operation === 'ranking') && groupBy !== 'warehouse')) {
    const uomSelect = hasUom ? `ISNULL(l.[uom_code], '') AS [UOM]` : `'' AS [UOM]`;
    const uomGroup = hasUom ? `, ISNULL(l.[uom_code], '')` : '';
    const sqlText = `SELECT TOP ${limit}\n  i.[${itemCodeCol}] AS [Item Code],\n  i.[${itemNameCol}] AS [Item Name],\n  ${uomSelect},\n  COUNT(DISTINCT h.[id]) AS [Transfer Count],\n  SUM(ISNULL(l.[quantity], 0)) AS [Transfer Quantity]\n${joinSql}${whereSql}\nGROUP BY i.[${itemCodeCol}], i.[${itemNameCol}]${uomGroup}\nORDER BY [Transfer Quantity] ${isLowest ? 'ASC' : 'DESC'};`;
    const res = await bindParams(targetPool.request(), params).query(sqlText);
    const rows = res?.recordset || [];
    const distinctUoms = new Set(rows.map(r => (r.UOM || '').trim()).filter(Boolean));
    const singleUomTotal = distinctUoms.size <= 1
      ? rows.reduce((s, r) => s + Number(r['Transfer Quantity'] || 0), 0)
      : null;

    return {
      reply: rows.length > 0
        ? `Item-wise Stock Transfer Report showing **${rows.length}** item/UOM group(s)${dateFilter ? ` (${dateFilter.label || `${dateFilter.fromDate} to ${dateFilter.toDate}`})` : ''}.`
        : 'No matching stock transfer records found.',
      intent: 'SCHEMA_AWARE_TRANSFER_SUMMARY',
      category: 'ERP_QUERY',
      data: null,
      table: rows.length > 0 ? {
        title: 'Item-wise Stock Transfer Report',
        columns: ['Item Code', 'Item Name', 'UOM', 'Transfer Count', 'Transfer Quantity'],
        rows
      } : null,
      keyMetrics: [
        { label: 'Items', value: String(rows.length), highlight: true },
        {
          label: distinctUoms.size === 1 ? `Total (${[...distinctUoms][0]})` : 'Total Qty',
          value: singleUomTotal !== null ? singleUomTotal.toLocaleString('en-IN') : 'Mixed UOMs (see table)',
          highlight: false
        }
      ],
      needsClarification: false,
      options: null,
      suggestions: ['Warehouse wise stock transfer', 'Show stock transfer details', 'Only last month'],
      generatedQuery: sqlText,
      spec: { task: 'semantic_plan', table: 'material_transfer', semanticPlan: buildPlan({ groupBy: 'item' }), generatedQuery: sqlText }
    };
  }

  if (groupBy === 'warehouse') {
    const fwSel = whObj && whNameCol && fromWhExpr ? `ISNULL(fw.[${whNameCol}], 'N/A')` : `'N/A'`;
    const twSel = whObj && whNameCol && toWhExpr ? `ISNULL(tw.[${whNameCol}], 'N/A')` : `'N/A'`;
    const uomSelect = hasUom ? `ISNULL(l.[uom_code], '') AS [UOM]` : `'' AS [UOM]`;
    const uomGroup = hasUom ? `, ISNULL(l.[uom_code], '')` : '';
    const sqlText = `SELECT TOP ${limit}\n  ${fwSel} AS [From Warehouse],\n  ${twSel} AS [To Warehouse],\n  ${uomSelect},\n  COUNT(DISTINCT h.[id]) AS [Transfer Count],\n  SUM(ISNULL(l.[quantity], 0)) AS [Transfer Quantity]\n${joinSql}${whereSql}\nGROUP BY ${fwSel}, ${twSel}${uomGroup}\nORDER BY [Transfer Quantity] ${isLowest ? 'ASC' : 'DESC'};`;
    const res = await bindParams(targetPool.request(), params).query(sqlText);
    const rows = res?.recordset || [];
    return {
      reply: rows.length > 0
        ? `Warehouse-wise Stock Transfer Report showing **${rows.length}** route/UOM group(s).`
        : 'No matching warehouse stock transfer records found.',
      intent: 'SCHEMA_AWARE_TRANSFER_WAREHOUSE',
      category: 'ERP_QUERY',
      data: null,
      table: rows.length > 0 ? {
        title: 'Warehouse-wise Stock Transfer Report',
        columns: ['From Warehouse', 'To Warehouse', 'UOM', 'Transfer Count', 'Transfer Quantity'],
        rows
      } : null,
      keyMetrics: [{ label: 'Routes', value: String(rows.length), highlight: true }],
      needsClarification: false,
      options: null,
      suggestions: ['Item wise stock transfer', 'Show stock transfer details', 'Only last month'],
      generatedQuery: sqlText,
      spec: { task: 'semantic_plan', table: 'material_transfer', semanticPlan: buildPlan({ groupBy: 'warehouse' }), generatedQuery: sqlText }
    };
  }

  // Detail mode
  const fwSel = whObj && whNameCol && fromWhExpr ? `fw.[${whNameCol}] AS [From Warehouse]` : `'' AS [From Warehouse]`;
  const twSel = whObj && whNameCol && toWhExpr ? `tw.[${whNameCol}] AS [To Warehouse]` : `'' AS [To Warehouse]`;
  const trNoSel = hasTransferNo ? `h.[transfer_no] AS [Transfer Number]` : `h.[id] AS [Transfer Number]`;
  const uomSel = hasUom ? `l.[uom_code] AS [UOM]` : `'' AS [UOM]`;
  const statusSel = hasHdrStatus ? `h.[status] AS [Status]` : `'' AS [Status]`;
  const sqlText = `SELECT TOP ${limit}\n  i.[${itemCodeCol}] AS [Item Code],\n  i.[${itemNameCol}] AS [Item Name],\n  ${trNoSel},\n  h.[${dateColName}] AS [Transfer Date],\n  ${fwSel},\n  ${twSel},\n  l.[quantity] AS [Transfer Quantity],\n  ${uomSel},\n  ${statusSel}\n${joinSql}${whereSql}\nORDER BY h.[${dateColName}] ${isLowest ? 'ASC' : 'DESC'}, h.[id] DESC;`;
  const res = await bindParams(targetPool.request(), params).query(sqlText);
  const rows = res?.recordset || [];

  return {
    reply: rows.length > 0
      ? `Found **${rows.length}** stock transfer line(s) from **material_transfer**${dateFilter ? ` (${dateFilter.label || `${dateFilter.fromDate} to ${dateFilter.toDate}`})` : ''}.`
      : 'No matching stock transfer records found in **material_transfer**.',
    intent: 'SCHEMA_AWARE_TRANSFER_DETAIL',
    category: 'ERP_QUERY',
    data: null,
    table: rows.length > 0 ? {
      title: 'Stock Transfer Details',
      columns: ['Item Code', 'Item Name', 'Transfer Number', 'Transfer Date', 'From Warehouse', 'To Warehouse', 'Transfer Quantity', 'UOM', 'Status'],
      rows
    } : null,
    keyMetrics: [{ label: 'Transfer Lines', value: String(rows.length), highlight: true }],
    needsClarification: false,
    options: null,
    suggestions: ['Item wise stock transfer', 'Warehouse wise stock transfer', 'Only last month'],
    generatedQuery: sqlText,
    spec: { task: 'semantic_plan', table: 'material_transfer', semanticPlan: buildPlan(), generatedQuery: sqlText }
  };
}

/**
 * Main entry point: analyze connected DB schema and execute a safe, read-only query.
 */
async function trySchemaAwareQuery(primaryPool, targetPool, _connectionId, cleanMessage, preloadedObjects = null, options = {}) {
  try {
    if (!preloadedObjects || preloadedObjects.length === 0) return null;
    const objects = preloadedObjects;

    // 0. Header-detail Stock Transfer blueprint (material_transfer + material_transfer_items + items + warehouses)
    const semanticPlan = options.semanticPlan || null;
    const isTransferIntent = semanticPlan?.domain === 'inventory_transfer'
      || /\b(?:material[\s_-]*transfers?|stock[\s_-]*transfers?|transfers?|tansfers?|trnsfers?|moved|move(?:d)?\s+(?:stock|items?|materials?)|between\s+(?:warehouses?|godowns?))\b/i.test(cleanMessage || '');
    if (isTransferIntent) {
      const transferRes = await tryStockTransferHeaderDetail(targetPool, objects, cleanMessage, semanticPlan, options);
      if (transferRes) return transferRes;
    }

    // 1. Schema exploration queries
    const metaResult = await trySchemaMetadataQuery(cleanMessage, objects, options);
    if (metaResult) return metaResult;

    // 2. Rank candidate tables
    const candidates = scoreCandidateTables(cleanMessage, objects);
    if (candidates.length === 0) return null;

    const q = (cleanMessage || '').toLowerCase();
    const isCount = /\b(how many|count|total count|number of)\b/i.test(q);
    const topMatch = q.match(/\btop\s+(\d+)\b/i);
    const explicitTopN = topMatch ? Math.min(Math.max(parseInt(topMatch[1], 10), 1), 100) : null;
    const isLowest = /\b(lowest|bottom|least|worst|minimum|smallest)\b/i.test(q);
    const isRanking = Boolean(explicitTopN) || /\b(top|best|highest|most|lowest|bottom|least|worst)\b/i.test(q);
    const groupByMatch = q.match(/\b(?:by|per|each)\s+([a-z0-9_]+)\b/i) || q.match(/\b([a-z0-9_]+)\s+wise\b/i);
    const isScalarTotal = /\b(total|sum|average|avg)\b/i.test(q) && !isCount && !isRanking && !groupByMatch;

    // Evaluate top candidates (up to 3) so if #1 is an empty secondary table we fall back to #2
    let firstZeroCountResponse = null;
    let firstZeroListResponse = null;
    for (let idx = 0; idx < Math.min(candidates.length, 3); idx++) {
      const { obj: bestObj, cols } = candidates[idx];
      const auth = await authorizeSchemaTableAccess(bestObj.object_name, options);
      if (!auth.allowed) {
        return auth.response;
      }
      const fullTable = fullTableName(bestObj);

      // A. COUNT QUERY
      if (isCount) {
        const { whereSql, params } = buildWhereConditions({ q, cols, alias: '', cleanMessage, targetObjName: bestObj.object_name });
        const sqlText = `SELECT COUNT(*) AS total_count FROM ${fullTable}${whereSql ? '\n' + whereSql : ''};`;
        const res = await bindParams(targetPool.request(), params).query(sqlText);
        const total = Number(res?.recordset?.[0]?.total_count || 0);
        const countPayload = {
          reply: `Found **${total}** matching record(s) in **${bestObj.object_name}** (schema: \`${bestObj.schema_name}\`).`,
          intent: 'SCHEMA_AWARE_COUNT',
          category: 'ERP_QUERY',
          data: null,
          keyMetrics: [{ label: bestObj.object_name, value: String(total), highlight: true }],
          table: null,
          needsClarification: false,
          options: null,
          suggestions: null,
          generatedQuery: sqlText,
          spec: { task: 'count', table: bestObj.object_name, generatedQuery: sqlText }
        };
        if (total === 0) {
          if (!firstZeroCountResponse) firstZeroCountResponse = countPayload;
          if (idx + 1 < Math.min(candidates.length, 3)) {
            continue;
          }
          return firstZeroCountResponse;
        }
        return countPayload;
      }

      // B. SMART STOCK SUMMARY (In/Out movement table: overall, item-wise, warehouse-wise, low/out-of-stock)
      if (/\b(available\s+stock|stock|inventory)\b/i.test(q)) {
        const inCol = cols.find(c => /^(inqty|in_qty|qty_in|received_qty|inward_qty)$/i.test(c.name));
        const outCol = cols.find(c => /^(outqty|out_qty|qty_out|issued_qty|outward_qty)$/i.test(c.name));
        const codeCol = cols.find(c => /^(itemcode|item_code|item_no|product_code|sku|code)$/i.test(c.name));
        const nameCol = cols.find(c => /^(itemname|item_name|product_name|material_name|name|description)$/i.test(c.name));
        const itemFkCol = cols.find(c => /^(item_id|itemid|product_id|productid)$/i.test(c.name));
        const whFkCol = cols.find(c => /^(warehouse_id|warehouseid|wh_id)$/i.test(c.name));
        const whNameDirect = cols.find(c => /^(warehouse_name|wh_name|warehouse)$/i.test(c.name));

        const wantsWarehouseWise = /\b(?:warehouse\s*[-]?\s*wise|by\s+warehouses?|per\s+warehouse|each\s+warehouse)\b/i.test(q);
        const wantsOutOfStock = /\b(?:out\s+of\s+stock|zero\s+stock|no\s+stock)\b/i.test(q);
        const lowStockMatch = q.match(/\b(?:low\s+stock|below|under|less\s+than)\s*(\d+)?\b/i);
        const wantsLowStock = Boolean(/\blow\s+stock\b/i.test(q) || (lowStockMatch && lowStockMatch[1]));
        const lowThreshold = lowStockMatch && lowStockMatch[1] ? parseInt(lowStockMatch[1], 10) : 10;

        if (inCol && outCol && (codeCol || nameCol || itemFkCol || (wantsWarehouseWise && (whFkCol || whNameDirect)))) {
          const alias = 'f';
          let joinSql = '';
          const groupExprs = [];
          const outCols = [];

          if (wantsWarehouseWise && (whFkCol || whNameDirect)) {
            if (whNameDirect) {
              groupExprs.push(`${alias}.${escIdent(whNameDirect.name)}`);
              outCols.push(whNameDirect.name);
            } else {
              const whJoin = findJoinTarget(whFkCol.name, 'warehouse', objects);
              if (whJoin) {
                const jAlias = 'w';
                joinSql = `\nLEFT JOIN ${fullTableName(whJoin.obj)} ${jAlias} ON ${alias}.${escIdent(whFkCol.name)} = ${jAlias}.${escIdent(whJoin.pkCol.name)}`;
                if (whJoin.nameCol) {
                  groupExprs.push(`${jAlias}.${escIdent(whJoin.nameCol.name)}`);
                  outCols.push(whJoin.nameCol.name);
                } else if (whJoin.codeCol) {
                  groupExprs.push(`${jAlias}.${escIdent(whJoin.codeCol.name)}`);
                  outCols.push(whJoin.codeCol.name);
                }
              } else {
                groupExprs.push(`${alias}.${escIdent(whFkCol.name)}`);
                outCols.push(whFkCol.name);
              }
            }
          } else if (codeCol || nameCol) {
            if (codeCol) {
              groupExprs.push(`${alias}.${escIdent(codeCol.name)}`);
              outCols.push(codeCol.name);
            }
            if (nameCol) {
              groupExprs.push(`${alias}.${escIdent(nameCol.name)}`);
              outCols.push(nameCol.name);
            }
          } else if (itemFkCol) {
            const joinTarget = findJoinTarget(itemFkCol.name, 'item', objects);
            if (joinTarget) {
              const jAlias = 'd';
              joinSql = `\nLEFT JOIN ${fullTableName(joinTarget.obj)} ${jAlias} ON ${alias}.${escIdent(itemFkCol.name)} = ${jAlias}.${escIdent(joinTarget.pkCol.name)}`;
              if (joinTarget.codeCol) {
                groupExprs.push(`${jAlias}.${escIdent(joinTarget.codeCol.name)}`);
                outCols.push(joinTarget.codeCol.name);
              }
              if (joinTarget.nameCol) {
                groupExprs.push(`${jAlias}.${escIdent(joinTarget.nameCol.name)}`);
                outCols.push(joinTarget.nameCol.name);
              }
            } else {
              groupExprs.push(`${alias}.${escIdent(itemFkCol.name)}`);
              outCols.push(itemFkCol.name);
            }
          }

          if (groupExprs.length > 0) {
            const { whereSql, params } = buildWhereConditions({ q, cols, alias, cleanMessage, targetObjName: bestObj.object_name, options });
            const inEsc = `${alias}.${escIdent(inCol.name)}`;
            const outEsc = `${alias}.${escIdent(outCol.name)}`;
            const netExpr = `SUM(ISNULL(${inEsc}, 0) - ISNULL(${outEsc}, 0))`;
            const isTransferSummary = /\b(?:transfers?|tansfers?|trnsfers?|movements?)\b/i.test(q);
            let havingSql = '';
            if (isTransferSummary) {
              havingSql = `\nHAVING (SUM(ISNULL(${inEsc}, 0)) > 0 OR SUM(ISNULL(${outEsc}, 0)) > 0)`;
            } else if (wantsOutOfStock) {
              havingSql = `\nHAVING ${netExpr} <= 0`;
            } else if (wantsLowStock) {
              havingSql = `\nHAVING ${netExpr} > 0 AND ${netExpr} <= @lowThreshold`;
              params.push({ name: 'lowThreshold', type: sql.Decimal(18, 2), value: lowThreshold });
            } else if (!/\ball\b/i.test(q)) {
              havingSql = `\nHAVING ${netExpr} > 0`;
            }

            const orderColAlias = isTransferSummary ? 'total_in' : 'available_stock';
            const orderDir = (isLowest || wantsLowStock || wantsOutOfStock) ? 'ASC' : 'DESC';
            const topClause = explicitTopN ? `TOP ${explicitTopN} ` : 'TOP 50 ';
            const sqlText = `SELECT ${topClause}${groupExprs.join(', ')},\n  SUM(ISNULL(${inEsc}, 0)) AS total_in,\n  SUM(ISNULL(${outEsc}, 0)) AS total_out,\n  ${netExpr} AS available_stock\nFROM ${fullTable} ${alias}${joinSql}${whereSql ? '\n' + whereSql : ''}\nGROUP BY ${groupExprs.join(', ')}${havingSql}\nORDER BY ${orderColAlias} ${orderDir};`;
            const res = await bindParams(targetPool.request(), params).query(sqlText);
            const rows = res?.recordset || [];
            const columns = [...outCols, 'total_in', 'total_out', 'available_stock'];

            // Compute true overall totals across all records (not just TOP 50)
            let overallIn = rows.reduce((s, r) => s + Number(r.total_in || 0), 0);
            let overallOut = rows.reduce((s, r) => s + Number(r.total_out || 0), 0);
            let overallAvail = rows.reduce((s, r) => s + Number(r.available_stock || 0), 0);
            let overallGroupCount = rows.length;
            try {
              const distinctCountExpr = (!wantsWarehouseWise && itemFkCol)
                ? `${alias}.${escIdent(itemFkCol.name)}`
                : groupExprs[0];
              const totalSql = `SELECT COUNT(DISTINCT ${distinctCountExpr}) AS total_groups, SUM(ISNULL(${inEsc}, 0)) AS total_in, SUM(ISNULL(${outEsc}, 0)) AS total_out, ${netExpr} AS available_stock FROM ${fullTable} ${alias}${joinSql}${whereSql ? '\n' + whereSql : ''};`;
              const totalRes = await bindParams(targetPool.request(), params).query(totalSql);
              const tr = totalRes?.recordset?.[0];
              if (tr && tr.available_stock !== undefined && tr.available_stock !== null) {
                overallIn = Number(tr.total_in || 0);
                overallOut = Number(tr.total_out || 0);
                overallAvail = Number(tr.available_stock || 0);
                overallGroupCount = Number(tr.total_groups || rows.length);
              }
            } catch (_totErr) {}

            const dimLabel = wantsWarehouseWise ? 'warehouse(s)' : 'item(s)';
            const stockSuggestions = [
              !wantsWarehouseWise ? 'Warehouse wise stock' : 'Item wise stock',
              !wantsLowStock ? 'Low stock items' : 'Overall stock',
              !wantsOutOfStock ? 'Out of stock items' : 'Item wise stock'
            ];

            return {
              reply: rows.length > 0
                ? `${wantsWarehouseWise ? 'Warehouse-wise' : (wantsOutOfStock ? 'Out-of-stock' : (wantsLowStock ? `Low stock (≤ ${lowThreshold})` : 'Available'))} stock summary showing **${rows.length}** ${dimLabel} (overall available across **${overallGroupCount}** ${dimLabel}: **${overallAvail.toLocaleString('en-IN')}**).`
                : `No matching stock records found in **${bestObj.object_name}**.`,
              intent: 'SCHEMA_AWARE_STOCK_SUMMARY',
              category: 'ERP_QUERY',
              data: null,
              table: rows.length > 0 ? { title: wantsWarehouseWise ? 'Warehouse-wise Stock Summary' : 'Item-wise Stock Summary', columns, rows } : null,
              keyMetrics: [
                { label: wantsWarehouseWise ? 'Warehouses' : 'Total Items', value: String(overallGroupCount), highlight: false },
                { label: 'Total In', value: overallIn.toLocaleString('en-IN'), highlight: false },
                { label: 'Total Out', value: overallOut.toLocaleString('en-IN'), highlight: false },
                { label: 'Available Stock', value: overallAvail.toLocaleString('en-IN'), highlight: true }
              ],
              needsClarification: false,
              options: null,
              suggestions: stockSuggestions,
              generatedQuery: sqlText,
              spec: { task: 'stock_summary', table: bestObj.object_name, generatedQuery: sqlText }
            };
          }
        }
      }

      // C. AGGREGATED RANKING / GROUP BY (e.g. "sales top 10 customers", "revenue by branch")
      const metricCol = findMetricColumn(cols, q);
      const dimKeyword = groupByMatch ? stemWord(groupByMatch[1].toLowerCase()) : null;
      const defaultDimStems = ['customer', 'vendor', 'supplier', 'item', 'product', 'employee', 'branch', 'warehouse', 'category', 'status'];
      const candidateDimStems = dimKeyword && !defaultDimStems.includes(dimKeyword)
        ? [dimKeyword, ...defaultDimStems]
        : defaultDimStems;

      let matchedDimStem = null;
      let dimInfo = null;
      for (const ds of candidateDimStems) {
        if (q.includes(ds) || (ERP_TABLE_SYNONYMS[ds] && ERP_TABLE_SYNONYMS[ds].some(s => q.includes(s)))) {
          const found = findDimensionColsInTable(cols, ds);
          if (found) {
            matchedDimStem = ds;
            dimInfo = found;
            break;
          }
        }
      }

      const isFactTable = /invoice|order|sales|purchase|payment|receipt|journal|transaction|entry/i.test(bestObj.object_name || '');
      if ((isRanking || groupByMatch) && metricCol && dimInfo && (isFactTable || groupByMatch)) {
        const alias = 'f';
        let joinSql = '';
        const selectParts = [];
        const groupParts = [];
        const outCols = [];

        if (dimInfo.direct) {
          if (dimInfo.codeCol) {
            selectParts.push(`${alias}.${escIdent(dimInfo.codeCol.name)}`);
            groupParts.push(`${alias}.${escIdent(dimInfo.codeCol.name)}`);
            outCols.push(dimInfo.codeCol.name);
          }
          if (dimInfo.nameCol) {
            selectParts.push(`${alias}.${escIdent(dimInfo.nameCol.name)}`);
            groupParts.push(`${alias}.${escIdent(dimInfo.nameCol.name)}`);
            outCols.push(dimInfo.nameCol.name);
          }
        } else if (dimInfo.fkCol) {
          const joinTarget = findJoinTarget(dimInfo.fkCol.name, matchedDimStem, objects);
          if (joinTarget) {
            const jAlias = 'd';
            joinSql = `\nLEFT JOIN ${fullTableName(joinTarget.obj)} ${jAlias} ON ${alias}.${escIdent(dimInfo.fkCol.name)} = ${jAlias}.${escIdent(joinTarget.pkCol.name)}`;
            if (joinTarget.codeCol) {
              selectParts.push(`${jAlias}.${escIdent(joinTarget.codeCol.name)}`);
              groupParts.push(`${jAlias}.${escIdent(joinTarget.codeCol.name)}`);
              outCols.push(joinTarget.codeCol.name);
            }
            if (joinTarget.nameCol) {
              selectParts.push(`${jAlias}.${escIdent(joinTarget.nameCol.name)}`);
              groupParts.push(`${jAlias}.${escIdent(joinTarget.nameCol.name)}`);
              outCols.push(joinTarget.nameCol.name);
            }
          } else {
            selectParts.push(`${alias}.${escIdent(dimInfo.fkCol.name)}`);
            groupParts.push(`${alias}.${escIdent(dimInfo.fkCol.name)}`);
            outCols.push(dimInfo.fkCol.name);
          }
        }

        if (selectParts.length > 0) {
          const { whereSql, params } = buildWhereConditions({ q, cols, alias, cleanMessage, targetObjName: bestObj.object_name });
          const mEsc = `${alias}.${escIdent(metricCol.name)}`;
          const topN = explicitTopN || (isRanking ? 10 : 50);
          const aggAlias = `total_${metricCol.name.toLowerCase()}`;
          const sqlText = `SELECT TOP ${topN} ${selectParts.join(', ')},\n  COUNT(*) AS record_count,\n  SUM(ISNULL(${mEsc}, 0)) AS ${escIdent(aggAlias)}\nFROM ${fullTable} ${alias}${joinSql}${whereSql ? '\n' + whereSql : ''}\nGROUP BY ${groupParts.join(', ')}\nORDER BY ${escIdent(aggAlias)} ${isLowest ? 'ASC' : 'DESC'};`;

          const res = await bindParams(targetPool.request(), params).query(sqlText);
          const rows = res?.recordset || [];
          if (rows.length === 0 && idx + 1 < Math.min(candidates.length, 3)) {
            continue;
          }
          const columns = [...outCols, 'record_count', aggAlias];
          const grandTotal = rows.reduce((s, r) => s + Number(r[aggAlias] || 0), 0);
          return {
            reply: rows.length > 0
              ? `Showing top **${rows.length}** ${matchedDimStem || 'group'}(s) from **${bestObj.object_name}** ordered by **${metricCol.name}**.`
              : `No matching records found in **${bestObj.object_name}**.`,
            intent: 'SCHEMA_AWARE_AGGREGATE',
            category: 'ERP_QUERY',
            data: null,
            table: rows.length > 0 ? { title: `${bestObj.object_name} Summary`, columns, rows } : null,
            keyMetrics: [
              { label: 'Groups', value: String(rows.length), highlight: true },
              { label: `Total (${metricCol.name})`, value: grandTotal.toLocaleString('en-IN', { maximumFractionDigits: 2 }), highlight: false }
            ],
            needsClarification: false,
            options: null,
            suggestions: null,
            generatedQuery: sqlText,
            spec: { task: 'aggregate', table: bestObj.object_name, generatedQuery: sqlText }
          };
        }
      }

      // D. SCALAR TOTAL / SUMMARY (e.g. "total sales this month", "average invoice amount")
      if (isScalarTotal && metricCol) {
        const { whereSql, params } = buildWhereConditions({ q, cols, alias: '', cleanMessage, targetObjName: bestObj.object_name });
        const mEsc = escIdent(metricCol.name);
        const sqlText = `SELECT COUNT(*) AS record_count,\n  SUM(ISNULL(${mEsc}, 0)) AS total_value,\n  AVG(ISNULL(CAST(${mEsc} AS FLOAT), 0)) AS average_value\nFROM ${fullTable}${whereSql ? '\n' + whereSql : ''};`;
        const res = await bindParams(targetPool.request(), params).query(sqlText);
        const row = res?.recordset?.[0] || { record_count: 0, total_value: 0, average_value: 0 };
        const count = Number(row.record_count || 0);
        if (count === 0 && idx + 1 < Math.min(candidates.length, 3)) {
          continue;
        }
        const totalVal = Number(row.total_value || 0);
        const avgVal = Number(row.average_value || 0);
        return {
          reply: `In **${bestObj.object_name}**, total **${metricCol.name}** across **${count}** record(s) is **${totalVal.toLocaleString('en-IN', { maximumFractionDigits: 2 })}** (average: **${avgVal.toLocaleString('en-IN', { maximumFractionDigits: 2 })}**).`,
          intent: 'SCHEMA_AWARE_TOTAL',
          category: 'ERP_QUERY',
          data: null,
          table: null,
          keyMetrics: [
            { label: `Total ${metricCol.name}`, value: totalVal.toLocaleString('en-IN', { maximumFractionDigits: 2 }), highlight: true },
            { label: 'Records', value: String(count), highlight: false }
          ],
          needsClarification: false,
          options: null,
          suggestions: null,
          generatedQuery: sqlText,
          spec: { task: 'total', table: bestObj.object_name, generatedQuery: sqlText }
        };
      }

      // E. FILTERED LIST / TOP N RECORDS
      const { whereSql, params } = buildWhereConditions({ q, cols, alias: '', cleanMessage, targetObjName: bestObj.object_name });
      const countSql = `SELECT COUNT(*) AS cnt FROM ${fullTable}${whereSql ? '\n' + whereSql : ''};`;
      const countRes = await bindParams(targetPool.request(), params).query(countSql);
      const totalMatching = Number(countRes?.recordset?.[0]?.cnt || 0);

      if (totalMatching === 0) {
        if (!firstZeroListResponse) {
          firstZeroListResponse = {
            reply: `No matching records found in **${bestObj.object_name}**.`,
            intent: 'SCHEMA_AWARE_QUERY',
            category: 'ERP_QUERY',
            data: null,
            table: null,
            keyMetrics: [{ label: 'Records Found', value: '0', highlight: true }],
            needsClarification: false,
            options: null,
            suggestions: null,
            generatedQuery: countSql,
            spec: { task: 'list', table: bestObj.object_name, generatedQuery: countSql }
          };
        }
        if (idx + 1 < Math.min(candidates.length, 3)) {
          continue;
        }
        return firstZeroListResponse;
      }

      const applyTopN = explicitTopN || (isRanking ? 10 : (totalMatching > 50 ? 50 : null));
      const safeCols = cols
        .filter(isSafeCol)
        .sort((a, b) => {
          const prio = (n) => /no$|code$|name$|title$|status$|date$|total|amount|balance|outstanding|qty|quantity/i.test(n) ? 0 : 1;
          return prio(a.name) - prio(b.name);
        })
        .slice(0, 8);

      const colSelect = safeCols.map(c => escIdent(c.name)).join(', ');
      const idCol = cols.find(c => /^id$/i.test(c.name)) || cols.find(c => /_id$|date$/i.test(c.name));
      const defaultRankCol = isRanking
        ? cols.find(c => isNumericCol(c) && /^(account_balance|balance|outstanding|net_total|grand_total|doc_total|total_amount|total|amount|credit_limit)$/i.test(c.name))
        : null;
      const orderCol = metricCol || defaultRankCol || idCol;
      const orderDir = isLowest ? 'ASC' : 'DESC';
      const orderSql = orderCol ? `ORDER BY ${escIdent(orderCol.name)} ${orderDir}` : '';
      const topSql = applyTopN ? `TOP ${applyTopN} ` : '';
      const sqlText = `SELECT ${topSql}${colSelect}\nFROM ${fullTable}${whereSql ? '\n' + whereSql : ''}${orderSql ? '\n' + orderSql : ''};`;

      const res = await bindParams(targetPool.request(), params).query(sqlText);
      const rows = res?.recordset || [];
      const columns = safeCols.map(c => c.name);

      const replyText = rows.length === 0
        ? `No matching records found in **${bestObj.object_name}**.`
        : (applyTopN && totalMatching > rows.length
            ? `Showing **${rows.length}** of **${totalMatching}** record(s) from **${bestObj.object_name}**.`
            : `Found **${rows.length}** record(s) in **${bestObj.object_name}**.`);

      return {
        reply: replyText,
        intent: 'SCHEMA_AWARE_QUERY',
        category: 'ERP_QUERY',
        data: null,
        table: rows.length > 0 ? { title: bestObj.object_name, columns, rows } : null,
        keyMetrics: [{ label: 'Records Found', value: String(rows.length), highlight: true }],
        needsClarification: false,
        options: null,
        suggestions: null,
        generatedQuery: sqlText,
        spec: { task: 'list', table: bestObj.object_name, generatedQuery: sqlText }
      };
    }

    // If all top candidates had 0 rows, return a helpful message for the top candidate
    const topCandidate = candidates[0].obj;
    return {
      reply: `No matching records found in **${topCandidate.object_name}**.`,
      intent: 'SCHEMA_AWARE_QUERY',
      category: 'ERP_QUERY',
      data: null,
      table: null,
      keyMetrics: [{ label: 'Records Found', value: '0', highlight: true }],
      needsClarification: false,
      options: null,
      suggestions: null,
      generatedQuery: null,
      spec: { task: 'list', table: topCandidate.object_name }
    };
  } catch (err) {
    console.warn('[Nexora Chatbot] Schema-aware query error:', err.message);
    return null;
  }
}

module.exports = {
  trySchemaAwareQuery,
  scoreCandidateTables,
  findMetricColumn,
  findDateColumn,
  extractDateFilter,
  extractStatusFilter,
  resolveSchemaScreenDescriptor,
  authorizeSchemaTableAccess
};
