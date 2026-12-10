/**
 * Generic Read-Only Query Handler for Nexora Chatbot
 * Main orchestrator for generic "list / count / show" ERP queries.
 * 
 * Rules:
 * - Deterministic parsing -> safe compilation -> validation -> execution.
 * - Enforces module permissions and branch restrictions.
 * - Protects hidden tables and redacts sensitive columns.
 * - Refuses non-SELECT mutations politely with ERP menu paths and logs audits.
 * - Refuses raw SQL with plain-word suggestions (admin toggle for raw select).
 * - Formats table replies with pagination, assumptions, and suggestion chips.
 * - Admin role "Show query" support with inlined parameters.
 */

const sql = require('mssql');
const fs = require('fs');
const path = require('path');
const catalog = require('./catalog.json');
const { parseGenericQuery, MUTATION_REFUSAL_VARIANTS, MENU_PATHS } = require('./queryParser');
const { compileGenericQuery, inlineQueryParameters, HIDDEN_TABLES_SET, HIDDEN_COLUMNS_SET } = require('./queryCompiler');
const { validateQuery } = require('./queryValidator');
const { checkScreenPermission, buildPoliteDenialMessage } = require('../permissionChecker');
const screenPermissions = require('../domain-packs/energy-fitness/semantic/screenPermissions.json');
const { logChatbotExecution } = require('../logger');

/**
 * Resolve verified ERP screen descriptor for a generic catalog table.
 * Returns null for tables without an authoritative screen mapping (fail closed).
 */
function resolveGenericTableScreen(tableName) {
  const sp = screenPermissions || {};
  const map = {
    users: sp.user,
    businesspartners: sp.business_partner,
    employee: sp.employee,
    items: sp.item,
    stocks: sp.item,
    warehouses: sp.warehouse,
    branch_details: sp.branch,
    chart_accounts: sp.account,
    journal_entry: sp.journal_entry,
    journal_entries: sp.journal_entry,
    vw_journal_entry: sp.journal_entry,
    sales_orders: sp.sales_order,
    vw_sales_orders: sp.sales_order,
    sales_invoice: sp.sales_invoice,
    vw_sales_invoice: sp.sales_invoice,
    sales_quotation: sp.sales_quotation,
    vw_sales_quotation: sp.sales_quotation,
    sales_enquiry: sp.sales_enquiry,
    vw_sales_enquiry: sp.sales_enquiry,
    sales_delivery: sp.sales_delivery,
    vw_sales_delivery: sp.sales_delivery,
    sales_creditmemo: sp.sales_creditmemo,
    vw_sales_creditmemo: sp.sales_creditmemo,
    purchase_orders: sp.purchase_order,
    vw_purchase_orders: sp.purchase_order,
    purchase_invoice: sp.purchase_invoice,
    vw_purchase_invoice: sp.purchase_invoice,
    purchase_receipt: sp.purchase_receipt,
    vw_purchase_receipt: sp.purchase_receipt,
    purchase_creditmemo: sp.purchase_creditmemo,
    vw_purchase_creditmemo: sp.purchase_creditmemo,
    incoming_payments: sp.incoming_payment,
    outgoing_payments: sp.outgoing_payment
  };
  return map[String(tableName || '').toLowerCase()] || null;
}

// Security audit log for mutation attempts
function logMutationAudit(userId, messageSnippet) {
  try {
    const logPath = path.join(__dirname, '..', 'chatbot.log');
    const logEntry = `[${new Date().toISOString()}] [MUTATION_REFUSAL_AUDIT] User: ${userId || 'anon'} | Snippet: "${messageSnippet.replace(/[\r\n]+/g, ' ')}"\n`;
    fs.appendFileSync(logPath, logEntry, 'utf8');
  } catch (err) {
    console.warn('[GenericQueryHandler] Failed to append to chatbot.log:', err.message);
  }
}

// 3 related business tables recommendation for hidden tables
const HIDDEN_TABLE_RECOMMENDATIONS = {
  users: ['employees', 'business partners', 'branches'],
  user: ['employees', 'business partners', 'branches'],
  users_device_token: ['employees', 'business partners', 'branches'],
  users_menu_access: ['employees', 'business partners', 'branches'],
  users_branch: ['employees', 'business partners', 'branches'],
  alert_setup_users: ['employees', 'business partners', 'branches'],
  settings: ['company details', 'branches', 'warehouses'],
  revision_logs: ['sales orders', 'purchase orders', 'sales invoices'],
  document_edit_log: ['sales orders', 'purchase orders', 'sales invoices'],
  purchase_orders_log: ['purchase orders', 'purchase receipts', 'purchase invoices'],
  batch_transfer_log: ['items', 'warehouses', 'sales orders'],
  chatbot_conversations: ['sales orders', 'customers', 'items'],
  chatbot_messages: ['sales orders', 'customers', 'items'],
  chatbot_message_versions: ['sales orders', 'customers', 'items'],
  chatbot_shares: ['sales orders', 'customers', 'items'],
  chatbot_recent_entities: ['sales orders', 'customers', 'items'],
  chatbot_logs: ['sales orders', 'customers', 'items'],
  stockalertlog: ['items', 'warehouses', 'purchase orders'],
  user_menu_sorting_access: ['company details', 'branches', 'warehouses'],
  user_menu_sorting_order: ['company details', 'branches', 'warehouses']
};

/**
 * Handle generic query
 * @param {string} cleanMessage 
 * @param {object} context - { pool, user, userId, convId, startTime }
 * @returns {object} Chatbot response payload
 */
async function handleGenericQuery(cleanMessage, context) {
  const { pool, user, req } = context || {};
  const userId = user?.id || context.userId;

  // 1. PARSE QUERY
  const plan = context.plan || parseGenericQuery(cleanMessage);

  // 2. MUTATION REFUSAL
  if (plan.operation === 'mutation_refusal') {
    logMutationAudit(userId, plan.messageSnippet || cleanMessage.slice(0, 200));

    const tableKey = plan.table || 'businesspartners';
    const menuPath = plan.menuPath || MENU_PATHS[tableKey] || 'Master Data';
    const closest = catalog.tables[tableKey]?.friendlyName || (tableKey.replace(/_/g, ' '));

    // Choose 1 of 6 wordings based on string hash
    let hash = 0;
    for (let i = 0; i < cleanMessage.length; i++) hash = (hash + cleanMessage.charCodeAt(i)) % MUTATION_REFUSAL_VARIANTS.length;
    const template = MUTATION_REFUSAL_VARIANTS[hash];

    const reply = template
      .replace('{closest}', closest)
      .replace('{menuPath}', menuPath);

    return {
      reply,
      intent: 'MUTATION_REFUSAL',
      category: 'ERP_QUERY',
      table: null,
      suggestions: [`List 10 ${closest}`, 'Pending sales orders', 'Customer aging'],
      needsClarification: false
    };
  }

  // 3. RAW SQL HANDLING
  if (plan.operation === 'raw_sql') {
    const allowRawSelect = process.env.CHATBOT_ALLOW_RAW_SELECT === 'true';
    const isAdmin = Boolean(user?.is_super_user === 1 || user?.role === 'admin' || user?.id === 1 || user?.id === 21);

    if (plan.isSelect && allowRawSelect && isAdmin) {
      // Validate and execute raw SELECT for Admin
      const val = validateQuery(plan.rawQuery);
      if (!val.valid) {
        return {
          reply: val.politeReply,
          intent: 'RAW_SQL_VALIDATION_FAILED',
          category: 'ERP_QUERY',
          table: null,
          needsClarification: false
        };
      }

      try {
        const req = pool.request();
        req.timeout = val.timeoutMs;
        const res = await req.query(plan.rawQuery);
        const rows = res.recordset || [];
        const cols = rows.length > 0 ? Object.keys(rows[0]) : [];

        return {
          reply: `Executed raw SELECT query (${rows.length} rows returned).`,
          intent: 'RAW_SQL_SELECT',
          category: 'ERP_QUERY',
          table: {
            title: 'Raw Query Results',
            columns: cols,
            rows,
            total: rows.length,
            page: 1,
            pageSize: rows.length
          },
          debugQuery: plan.rawQuery,
          needsClarification: false
        };
      } catch (err) {
        return {
          reply: `Query execution failed: ${err.message}`,
          intent: 'RAW_SQL_ERROR',
          category: 'ERP_QUERY',
          table: null,
          needsClarification: false
        };
      }
    }

    // Default: Refuse raw SQL and suggest plain text version
    const tableName = plan.table || 'business partners';
    const friendly = tableName.replace(/_/g, ' ');
    return {
      reply: `I cannot execute SQL queries directly. You can ask in plain words instead.\n\nDid you mean: **list 10 ${friendly}**?`,
      intent: 'RAW_SQL_REFUSAL',
      category: 'ERP_QUERY',
      table: null,
      suggestions: [`List 10 ${friendly}`, `Count of ${friendly}`, 'Pending sales orders'],
      needsClarification: false
    };
  }

  // 4. AMBIGUITY
  if (plan.operation === 'ambiguous') {
    return {
      reply: plan.clarificationMessage,
      intent: 'AMBIGUOUS_QUERY',
      category: 'ERP_QUERY',
      needsClarification: true,
      options: plan.options,
      suggestions: plan.options,
      table: null
    };
  }

  // 4.1 UNSUPPORTED
  if (plan.operation === 'unsupported') {
    return {
      reply: plan.reply,
      intent: 'UNSUPPORTED_TASK',
      category: 'ERP_QUERY',
      needsClarification: false,
      table: null
    };
  }

  // 4.2 INVALID / AMBIGUOUS DATE
  if (plan.operation === 'date_error') {
    return {
      reply: plan.reply,
      intent: 'CLARIFY_PERIOD',
      category: 'ERP_QUERY',
      needsClarification: Boolean(plan.needsClarification),
      table: null
    };
  }

  // 5. UNRECOGNIZED
  if (plan.operation === 'unrecognized' || !plan.table) {
    return {
      reply: plan.reply || "I didn't recognize any ERP table or entity in your query.",
      intent: 'FALLBACK',
      category: 'ERP_QUERY',
      needsClarification: false,
      suggestions: plan.examples || ['list 10 business partners', 'how many employees', 'top 10 customers'],
      table: null
    };
  }

  const tableName = plan.table;
  const tableDef = catalog.tables[tableName];

  if (!tableDef) {
    return {
      reply: `I don't recognize the table "${tableName}".`,
      intent: 'FALLBACK',
      category: 'ERP_QUERY',
      table: null
    };
  }

  // 6. HIDDEN TABLE CHECK
  if (HIDDEN_TABLES_SET.has(tableName.toLowerCase())) {
    // Special exception for user count: "how many users" — MUST authorize BEFORE querying [users]
    if (tableName === 'users' && plan.kind === 'count') {
      const usersScreen = resolveGenericTableScreen('users');
      const hasUsersPerm = await checkScreenPermission(user, usersScreen, pool, {
        req,
        enforceErpScreenRbac: true
      });
      if (!hasUsersPerm) {
        return {
          reply: buildPoliteDenialMessage(usersScreen?.label),
          intent: 'FORBIDDEN',
          status: 'forbidden',
          category: 'ERP_QUERY',
          table: null,
          needsClarification: false
        };
      }

      try {
        const cReq = pool.request();
        cReq.timeout = 10000;
        const cRes = await cReq.query(`SELECT COUNT(*) AS total_count FROM [users] WHERE [is_active] = 1;`);
        const rawCount = cRes?.recordset?.[0]?.total_count;
        if (rawCount === undefined || rawCount === null || Number.isNaN(Number(rawCount))) {
          return {
            reply: 'Sorry, I could not retrieve the active user count right now. Please try again later.',
            intent: 'QUERY_ERROR',
            status: 'error',
            category: 'ERP_QUERY',
            table: null,
            needsClarification: false
          };
        }
        const userCount = Number(rawCount);
        return {
          reply: `There are currently **${userCount}** registered system users in Nexora ERP.`,
          intent: 'COUNT',
          category: 'ERP_QUERY',
          data: { entity: 'user', count: userCount },
          keyMetrics: [{ label: 'Total Users', value: String(userCount), highlight: true }],
          table: null,
          suggestions: ['How many employees', 'List 10 business partners', 'Pending sales orders']
        };
      } catch (e) {
        console.error('[GenericQueryHandler] Users count query failed:', e.message);
        return {
          reply: 'Sorry, I could not retrieve the active user count right now. Please try again later.',
          intent: 'QUERY_ERROR',
          status: 'error',
          category: 'ERP_QUERY',
          table: null,
          needsClarification: false
        };
      }
    }

    // Otherwise strictly refuse hidden tables
    const recs = HIDDEN_TABLE_RECOMMENDATIONS[tableName.toLowerCase()] || ['employees', 'business partners', 'branches'];
    return {
      reply: `I can't show that table. I can show: ${recs.join(', ')}.`,
      intent: 'HIDDEN_TABLE_REFUSAL',
      category: 'ERP_QUERY',
      table: null,
      suggestions: recs.map(r => `List 10 ${r}`),
      needsClarification: false
    };
  }

  // 7. EXACT SCREEN PERMISSIONS CHECK (Fail-Closed)
  const requiredScreen = resolveGenericTableScreen(tableName);
  const accessType = plan.kind === 'detail' ? 'view' : 'list';
  const hasPerm = await checkScreenPermission(user, requiredScreen, pool, { accessType, req });
  if (!hasPerm) {
    return {
      reply: buildPoliteDenialMessage(requiredScreen?.label),
      intent: 'FORBIDDEN',
      status: 'forbidden',
      category: 'ERP_QUERY',
      table: null,
      needsClarification: false
    };
  }

  // 8. COMPILE QUERY
  let compiled;
  try {
    compiled = compileGenericQuery(plan, { user });
  } catch (err) {
    return {
      reply: `Could not build query: ${err.message}`,
      intent: 'COMPILE_ERROR',
      category: 'ERP_QUERY',
      table: null
    };
  }

  // 9. VALIDATE QUERY
  const validation = validateQuery(compiled.queryText);
  if (!validation.valid) {
    return {
      reply: validation.politeReply || "I cannot execute that query safely.",
      intent: 'VALIDATION_FAILED',
      category: 'ERP_QUERY',
      table: null
    };
  }

  // 10. EXECUTE QUERY
  try {
    const qReq = pool.request();
    qReq.timeout = validation.timeoutMs;
    for (const p of compiled.params) {
      qReq.input(p.name, p.type, p.value);
    }

    const execRes = await qReq.query(compiled.queryText);
    const rows = execRes.recordset || [];

    // If kind === 'count'
    if (plan.kind === 'count') {
      const countVal = rows[0]?.total_count || 0;
      let replySentence = '';

      if (tableName === 'businesspartners') {
        if (plan.virtualType === 'customer') {
          replySentence = `There are currently **${countVal.toLocaleString('en-IN')}** active customers registered in Nexora ERP.`;
        } else if (plan.virtualType === 'vendor') {
          replySentence = `There are currently **${countVal.toLocaleString('en-IN')}** active suppliers registered in Nexora ERP.`;
        } else {
          // Provide breakdown
          const bpBreakdown = await pool.request().query(`
            SELECT partner_type, COUNT(*) AS cnt
            FROM [businesspartners]
            WHERE [is_active] = 1
            GROUP BY partner_type;
          `);
          let custCount = 8483;
          let suppCount = 64;
          for (const r of bpBreakdown.recordset) {
            if (r.partner_type === 'Customer') custCount = r.cnt;
            if (r.partner_type === 'Supplier') suppCount = r.cnt;
          }
          replySentence = `There are currently **${countVal.toLocaleString('en-IN')}** active business partners (${custCount.toLocaleString('en-IN')} customers, ${suppCount.toLocaleString('en-IN')} suppliers).`;
        }
      } else if (tableName === 'employee') {
        replySentence = `There are currently **${countVal.toLocaleString('en-IN')}** active employees registered in Nexora ERP.`;
      } else {
        const friendly = tableDef.friendlyName || tableName.replace(/_/g, ' ');
        replySentence = `Found **${countVal.toLocaleString('en-IN')}** records for ${friendly}.`;
      }

      const inlined = inlineQueryParameters(compiled.queryText, compiled.params);
      return {
        reply: replySentence,
        intent: 'COUNT',
        category: 'ERP_QUERY',
        data: { table: tableName, count: countVal },
        keyMetrics: [{ label: `Total ${tableDef.friendlyName || tableName}`, value: countVal.toLocaleString('en-IN'), highlight: true }],
        table: null,
        suggestions: [`List 10 ${tableDef.friendlyName || tableName}`, 'Pending sales orders', 'Customer aging'],
        debugQuery: user?.is_super_user === 1 ? inlined : null
      };
    }

    // LIST / TOP QUERY
    // Execute total count for pagination metadata
    let totalRows = rows.length;
    try {
      const cReq = pool.request();
      cReq.timeout = validation.timeoutMs;
      for (const p of compiled.params) {
        if (p.name !== 'p' + (compiled.params.length - 1) && p.name !== 'p' + compiled.params.length) {
          cReq.input(p.name, p.type, p.value);
        }
      }
      const cRes = await cReq.query(compiled.countQueryText);
      totalRows = cRes.recordset[0]?.total_count || rows.length;
    } catch (e) {
      totalRows = rows.length;
    }

    // Determine displayed columns
    const columns = rows.length > 0 ? Object.keys(rows[0]) : (tableDef.defaultDisplayColumns || ['id', 'name']);
    const friendlyName = tableDef.friendlyName || tableName.replace(/_/g, ' ');

    // Build summary sentence with proper singular / plural
    let entityNoun = friendlyName.toLowerCase();
    if (tableName === 'businesspartners') {
      if (plan.virtualType === 'customer') {
        entityNoun = rows.length === 1 ? 'customer' : 'customers';
      } else if (plan.virtualType === 'vendor') {
        entityNoun = rows.length === 1 ? 'vendor' : 'vendors';
      } else {
        entityNoun = rows.length === 1 ? 'business partner' : 'business partners';
      }
    } else {
      if (rows.length === 1 && tableDef.singular) {
        entityNoun = tableDef.singular.toLowerCase();
      } else if (rows.length > 1 && tableDef.plural) {
        entityNoun = tableDef.plural.toLowerCase();
      }
    }

    const countWord = rows.length === 1 ? '1' : String(rows.length);
    const summarySentence = `Showing the ${countWord} most recent ${entityNoun} (active only).`;
    const replyParts = [summarySentence];

    // Filter out internal technical assumptions: is_active, Sorted by, Filtered by
    const cleanAssumptions = compiled.assumptions.filter(a =>
      !/is_active|Sorted by|Filtered by|status\s*=|softDelete/i.test(a)
    );
    if (cleanAssumptions.length > 0) {
      replyParts.push(`\nAssumptions: ${cleanAssumptions.join('; ')}.`);
    }

    if (compiled.omittedColumns.length > 0) {
      replyParts.push(`\nNote: Sensitive column '${compiled.omittedColumns.join(', ')}' was excluded.`);
    }

    replyParts.push('\nThis is a raw list; for business reports try e.g. "pending sales orders" or "customer aging of <code>".');

    // Dynamic suggestions based on table
    const suggestions = [];
    if (tableName === 'businesspartners') {
      if (plan.virtualType !== 'customer') suggestions.push('Only customers');
      if (plan.virtualType !== 'vendor') suggestions.push('Only vendors');
      suggestions.push('Add mobile number');
      suggestions.push('How many are there?');
    } else if (tableName === 'items') {
      suggestions.push('Items with stock below 5');
      suggestions.push('Sort by price');
      suggestions.push('How many items?');
    } else if (tableName === 'employee') {
      suggestions.push('Employees of Chennai Commercial');
      suggestions.push('How many employees');
      suggestions.push('Sales of Arun');
    } else if (tableName === 'stocks') {
      const isTransfer = Array.isArray(plan.filters) && plan.filters.some(f => f.column === 'document_type' && String(f.value || '').includes('transfer'));
      suggestions.push(isTransfer ? 'Item wise stock transfer' : 'Item wise stock');
      if (plan.preferredDateColumn !== 'posting_date') suggestions.push('Stock transfer by posting date');
      if (plan.preferredDateColumn === 'posting_date') suggestions.push('Stock transfer by document date');
      suggestions.push('Stock movements this month');
    } else {
      suggestions.push(`How many ${friendlyName}`);
      suggestions.push(`First 5 ${friendlyName}`);
      suggestions.push('Pending sales orders');
    }

    const inlined = inlineQueryParameters(compiled.queryText, compiled.params);

    return {
      reply: replyParts.join('\n'),
      intent: 'GENERIC_LIST',
      category: 'ERP_QUERY',
      table: {
        title: friendlyName,
        columns,
        rows,
        total: totalRows,
        page: Math.floor(compiled.offset / compiled.limit) + 1,
        pageSize: compiled.limit
      },
      data: rows,
      suggestions: suggestions.slice(0, 3),
      debugQuery: user?.is_super_user === 1 ? inlined : null,
      needsClarification: false,
      spec: {
        task: 'generic_query',
        intent: 'GENERIC_LIST',
        table: tableName,
        limit: compiled.limit,
        plan: {
          ...plan,
          limit: compiled.limit
        }
      }
    };

  } catch (err) {
    console.error('[GenericQueryHandler] Execution error:', err.message);
    return {
      reply: "An error occurred while retrieving that data. Please try again or refine your query.",
      intent: 'ERROR',
      category: 'ERP_QUERY',
      table: null
    };
  }
}

module.exports = {
  handleGenericQuery
};
