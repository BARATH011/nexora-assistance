/**
 * Spec Compiler for Nexora Chatbot
 * Phase 3: Turns structured spec into parameterised SQL or existing SP calls.
 * Strictly uses semantic layer definitions and typed request.input().
 * Row cap 50, query timeout, JWT-based permission checks, and resolves "my".
 */
const sql = require('mssql');
const { getEntities, getMetrics, getPermissions } = require('./semantic');
const screenPermissions = require('./domain-packs/energy-fitness/semantic/screenPermissions.json');
const { resolveDates, formatDisplayDate } = require('./dateResolver');
const { checkUserPermission, checkScreenPermission, buildPoliteDenialMessage } = require('./permissionChecker');
const { resolveCustomer, resolveItem, resolveEmployee } = require('./entityResolver');
const { formatCurrency, formatEmployeeTag } = require('./formatters');
const { recordEntityUsage } = require('./recentEntities');
const { generateContextualSuggestions } = require('./suggestionEngine');

// Import existing handlers for SP-based operations
const { handle: handleCustomerAging } = require('./handlers/customerAging.handler');
const { handle: handleLedger } = require('./handlers/ledger.handler');
const { handle: handlePendingOrders } = require('./handlers/pendingOrders.handler');
const { handle: handlePendingPurchaseOrders } = require('./handlers/pendingPurchaseOrders.handler');

/**
 * Resolves "my" keyword to logged-in user's employee profile
 */
async function resolveMyContext(user, pool) {
  if (!user) return null;

  if (user.emp_id || user.employee_id) {
    const empId = user.emp_id || user.employee_id;
    const res = await pool.request()
      .input('empId', sql.Int, empId)
      .query(`
        SELECT TOP 1 id, emp_no, first_name, last_name, mobile_no, email_id
        FROM employee
        WHERE id = @empId;
      `);
    if (res.recordset.length > 0) return res.recordset[0];
  }

  // Lookup by user ID or email
  const res = await pool.request()
    .input('userId', sql.Int, user.id)
    .input('email', sql.NVarChar(255), user.email || '')
    .query(`
      SELECT TOP 1 id, emp_no, first_name, last_name, mobile_no, email_id
      FROM employee
      WHERE user_code_id = @userId OR email_id = @email;
    `);

  return res.recordset.length > 0 ? res.recordset[0] : null;
}

/**
 * Resolves all required permissions for a specification in a fail-closed manner.
 * Every metric, entity, or operational intent must explicitly map to a valid ERP module.
 * If any metric/entity is unmapped, unknown, or malformed, the request is marked denied.
 */
function resolveRequiredPermissions(spec, permissions) {
  if (!spec || typeof spec !== 'object') {
    return { valid: false, error: 'Malformed specification' };
  }

  // Purely informative responses (unsupported / ambiguous without operational metrics)
  if ((spec.task === 'unsupported' || spec.task === 'ambiguous') && (!spec.metrics || spec.metrics.length === 0) && !spec.entity) {
    return { valid: true, permissions: [] };
  }

  const requiredPermissions = new Set();

  // 1. Validate and resolve all requested metrics
  if (spec.metrics !== undefined && spec.metrics !== null) {
    if (!Array.isArray(spec.metrics)) {
      return { valid: false, error: 'Malformed metrics array' };
    }
    for (const metric of spec.metrics) {
      if (!metric || typeof metric !== 'string' || !metric.trim()) {
        return { valid: false, error: 'Malformed metric identifier' };
      }
      const perm = permissions?.metricPermissions?.[metric.trim()];
      if (!perm) {
        return { valid: false, unmappedMetric: metric, error: `Unknown or unmapped metric: ${metric}` };
      }
      requiredPermissions.add(perm);
    }
  }

  // 2. Document Status must fail closed on unknown type and map PO -> Purchase, Sales docs -> Sales
  if (spec.intent === 'GET_DOCUMENT_STATUS' || spec.task === 'status') {
    const rawDocType = String(spec.docType || spec.entity || '')
      .toLowerCase()
      .replace(/[_-]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    const docTypePermMap = {
      'purchase order': permissions?.entityPermissions?.purchase_order || 'Purchase',
      'purchase orders': permissions?.entityPermissions?.purchase_order || 'Purchase',
      'po': permissions?.entityPermissions?.purchase_order || 'Purchase',
      'sales order': permissions?.entityPermissions?.sales_order || 'Sales',
      'sales orders': permissions?.entityPermissions?.sales_order || 'Sales',
      'so': permissions?.entityPermissions?.sales_order || 'Sales',
      'sales invoice': permissions?.entityPermissions?.sales_invoice || 'Sales',
      'invoice': permissions?.entityPermissions?.sales_invoice || 'Sales',
      'sales quotation': permissions?.entityPermissions?.sales_quotation || 'Sales',
      'quotation': permissions?.entityPermissions?.sales_quotation || 'Sales',
      'quote': permissions?.entityPermissions?.sales_quotation || 'Sales'
    };

    const docPerm = docTypePermMap[rawDocType];
    if (!docPerm) {
      return { valid: false, error: 'Unknown or unsupported document type for status lookup' };
    }
    requiredPermissions.add(docPerm);
  } else if (spec.entity) {
    if (typeof spec.entity !== 'string' || !spec.entity.trim()) {
      return { valid: false, error: 'Malformed entity identifier' };
    }
    const perm = permissions?.entityPermissions?.[spec.entity.trim()];
    if (!perm) {
      return { valid: false, unmappedEntity: spec.entity, error: `Unknown or unmapped entity: ${spec.entity}` };
    }
    requiredPermissions.add(perm);
  }

  // 3. Validate task / intent specific requirements
  if (spec.intent === 'GET_PENDING_ORDERS') {
    requiredPermissions.add('Sales');
  } else if (spec.intent === 'GET_PENDING_PURCHASE_ORDERS') {
    requiredPermissions.add('Purchase');
  } else if (spec.intent === 'GET_CUSTOMER_AGING' || spec.task === 'aging') {
    requiredPermissions.add('Reports');
  } else if (spec.intent === 'GET_GENERAL_LEDGER' || spec.task === 'ledger') {
    requiredPermissions.add('Accounts');
  }

  // 4. Fail-closed: If the spec attempts an operational task but no permissions could be resolved
  if (requiredPermissions.size === 0 && spec.task !== 'unsupported' && spec.task !== 'ambiguous') {
    return { valid: false, error: 'Missing permission mapping for requested operation' };
  }

  return { valid: true, permissions: Array.from(requiredPermissions) };
}

/**
 * Resolve exact authoritative ERP screen descriptors required for a structured spec.
 * Fails closed whenever an intent/entity/docType lacks an explicit mapped screen.
 */
function resolveRequiredScreens(spec, permissions) {
  if (!spec || typeof spec !== 'object') {
    return { valid: false, error: 'Malformed specification' };
  }

  if ((spec.task === 'unsupported' || spec.task === 'ambiguous') && (!spec.metrics || spec.metrics.length === 0) && !spec.entity) {
    return { valid: true, screens: [] };
  }

  // Validate metrics array (fail closed on malformed or unknown/unmapped metrics)
  if (spec.metrics !== undefined && spec.metrics !== null) {
    if (!Array.isArray(spec.metrics)) {
      return { valid: false, error: 'Malformed metrics array' };
    }
    for (const metric of spec.metrics) {
      if (!metric || typeof metric !== 'string' || !metric.trim()) {
        return { valid: false, error: 'Malformed metric identifier' };
      }
      if (!permissions?.metricPermissions?.[metric.trim()]) {
        return { valid: false, unmappedMetric: metric, error: `Unknown or unmapped metric: ${metric}` };
      }
    }
  }

  const sp = permissions?.screenPermissions || screenPermissions || {};
  const required = [];
  const seen = new Set();
  const addScreen = (screenObj) => {
    if (!screenObj || typeof screenObj !== 'object') return false;
    const key = `${(screenObj.menuIds || []).join(',')}|${(screenObj.urls || []).join(',')}`;
    if (!seen.has(key)) {
      seen.add(key);
      required.push(screenObj);
    }
    return true;
  };

  // 1. Document Status -> exact screen per validated document type
  if (spec.intent === 'GET_DOCUMENT_STATUS' || spec.task === 'status') {
    const rawDocType = String(spec.docType || spec.entity || '')
      .toLowerCase()
      .replace(/[_-]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    const docScreenMap = {
      'purchase order': sp.purchase_order,
      'purchase orders': sp.purchase_order,
      'po': sp.purchase_order,
      'sales order': sp.sales_order,
      'sales orders': sp.sales_order,
      'so': sp.sales_order,
      'sales invoice': sp.sales_invoice,
      'invoice': sp.sales_invoice,
      'sales quotation': sp.sales_quotation,
      'quotation': sp.sales_quotation,
      'quote': sp.sales_quotation
    };

    const targetScreen = docScreenMap[rawDocType];
    if (!addScreen(targetScreen)) {
      return { valid: false, error: 'Unknown or unsupported document type for status lookup' };
    }
    return { valid: true, screens: required };
  }

  // 2. Customer Aging
  if (spec.intent === 'GET_CUSTOMER_AGING' || spec.task === 'aging' || spec.metrics?.includes('customer_receivable_aging')) {
    if (!addScreen(sp.customer_aging)) {
      return { valid: false, error: 'Missing screen mapping for Customer Aging' };
    }
    return { valid: true, screens: required };
  }

  // 3. Business Partner / General Ledger
  if (spec.intent === 'GET_GENERAL_LEDGER' || spec.intent === 'GET_LEDGER' || spec.task === 'ledger' || spec.metrics?.includes('general_ledger')) {
    if (!addScreen(sp.report_general_ledger)) {
      return { valid: false, error: 'Missing screen mapping for General Ledger' };
    }
    return { valid: true, screens: required };
  }

  // 4. Intent-specific explicit screens
  if (spec.intent === 'GET_PENDING_ORDERS' || spec.intent === 'GET_ORDER_COUNT') {
    if (!addScreen(sp.sales_order)) return { valid: false, error: 'Missing screen mapping for Sales Orders' };
  } else if (spec.intent === 'GET_PENDING_PURCHASE_ORDERS' || spec.intent === 'GET_PURCHASE_TOTAL') {
    if (!addScreen(sp.purchase_order)) return { valid: false, error: 'Missing screen mapping for Purchase Orders' };
  } else if (spec.intent === 'GET_INVOICE_COUNT' || spec.intent === 'GET_TOP_CUSTOMERS_BY_SALES') {
    if (!addScreen(sp.sales_invoice)) return { valid: false, error: 'Missing screen mapping for Sales Invoice' };
  } else if (spec.intent === 'GET_QUOTATION_COUNT') {
    if (!addScreen(sp.sales_quotation)) return { valid: false, error: 'Missing screen mapping for Sales Quotation' };
  } else if (spec.intent === 'GET_ENQUIRY_COUNT') {
    if (!addScreen(sp.sales_enquiry)) return { valid: false, error: 'Missing screen mapping for Sales Enquiry' };
  } else if (spec.intent === 'GET_RECEIPTS_TOTAL') {
    if (!addScreen(sp.incoming_payment)) return { valid: false, error: 'Missing screen mapping for Incoming Payments' };
  } else if (spec.intent === 'GET_PAYMENTS_TOTAL') {
    if (!addScreen(sp.outgoing_payment)) return { valid: false, error: 'Missing screen mapping for Outgoing Payments' };
  } else if (spec.intent === 'GET_EMPLOYEE_TARGET' || spec.metrics?.includes('employee_target')) {
    if (!addScreen(sp.employee_target)) return { valid: false, error: 'Missing screen mapping for Target' };
  } else if (spec.entity === 'employee' && spec.metrics?.includes('sales_invoiced_total')) {
    if (!addScreen(sp.sales_invoice)) return { valid: false, error: 'Missing screen mapping for Sales Invoice' };
    // Require Employee screen only when querying a specific salesperson or ranking employees
    if (spec.entityRef || spec.sort?.field === 'sales') {
      if (!addScreen(sp.employee)) return { valid: false, error: 'Missing screen mapping for Employee' };
    }
  } else if (spec.entity === 'customer' || spec.entity === 'vendor') {
    const isSalesSort = spec.metrics?.includes('sales_invoiced_total') || spec.sort?.field === 'sales';
    if (isSalesSort) {
      if (!addScreen(sp.sales_invoice)) return { valid: false, error: 'Missing screen mapping for Sales Invoice' };
    } else {
      if (!addScreen(sp.business_partner)) return { valid: false, error: 'Missing screen mapping for Business Partner' };
    }
  } else if (spec.entity) {
    const entityScreenMap = {
      sales_order: sp.sales_order,
      sales_invoice: sp.sales_invoice,
      sales_quotation: sp.sales_quotation,
      sales_enquiry: sp.sales_enquiry,
      sales_delivery: sp.sales_delivery,
      sales_creditmemo: sp.sales_creditmemo,
      purchase_order: sp.purchase_order,
      purchase_invoice: sp.purchase_invoice,
      purchase_receipt: sp.purchase_receipt,
      purchase_creditmemo: sp.purchase_creditmemo,
      incoming_payment: sp.incoming_payment,
      outgoing_payment: sp.outgoing_payment,
      item: sp.item,
      warehouse: sp.warehouse,
      branch: sp.branch,
      employee: sp.employee,
      user: sp.user,
      account: sp.account
    };
    const matchedScreen = entityScreenMap[spec.entity.trim()];
    if (!addScreen(matchedScreen)) {
      return { valid: false, error: `Unknown or unmapped screen for entity: ${spec.entity}` };
    }
  }

  if (required.length === 0 && spec.task !== 'unsupported' && spec.task !== 'ambiguous') {
    return { valid: false, error: 'Missing screen permission mapping for requested operation' };
  }

  return { valid: true, screens: required };
}

/**
 * Compiles and executes a validated spec against the database
 * @param {object} spec - Validated JSON specification
 * @param {object} context - { pool, user, req, startTime }
 */
async function compileAndExecuteSpec(spec, context) {
  const { pool, user, req } = context || {};
  const currentUserId = user?.id || context?.userId;
  const permissions = getPermissions();
  const entities = getEntities();
  const metrics = getMetrics();

  // 1. Screen-Level Permission Check (Fail-Closed) — MUST run BEFORE any business-data lookup (including resolveMyContext)
  const screenResolution = resolveRequiredScreens(spec, permissions);
  if (!screenResolution.valid) {
    return {
      reply: buildPoliteDenialMessage(),
      intent: 'FORBIDDEN',
      status: 'forbidden',
      needsClarification: false
    };
  }

  const requiredAccessType = (spec.task === 'details' || spec.task === 'status' || spec.intent === 'GET_DOCUMENT_STATUS')
    ? 'view'
    : 'list';

  for (const requiredScreen of screenResolution.screens) {
    const hasPerm = await checkScreenPermission(user, requiredScreen, pool, {
      accessType: requiredAccessType,
      req
    });
    if (!hasPerm) {
      return {
        reply: buildPoliteDenialMessage(requiredScreen.label),
        intent: 'FORBIDDEN',
        status: 'forbidden',
        needsClarification: false
      };
    }
  }

  // Handle explicitly unsupported features or ambiguous intents
  if (spec.task === 'unsupported') {
    return {
      reply: spec.reply || `I can't do that yet.`,
      intent: 'FALLBACK',
      category: 'ERP_QUERY',
      needsClarification: false,
      alternatives: spec.alternatives || null,
      suggestions: spec.alternatives || null,
      spec
    };
  }
  if (spec.task === 'ambiguous') {
    return {
      reply: spec.reply || `Did you mean one of the following?`,
      intent: 'AMBIGUOUS_QUERY',
      category: 'ERP_QUERY',
      needsClarification: true,
      options: spec.options || null,
      suggestions: spec.options || null,
      spec
    };
  }

  // 2. Resolve "my" reference (only AFTER screen authorization succeeds)
  let selfEmployee = null;
  if (spec.entityRef === 'my' || spec.entityRef === 'mine' || spec.entityRef === 'me') {
    selfEmployee = await resolveMyContext(user, pool);
    if (!selfEmployee) {
      return {
        reply: "I couldn't identify your linked employee record. Please specify an employee name or code.",
        needsClarification: false
      };
    }
    spec.entityRef = selfEmployee.first_name || selfEmployee.emp_no || String(selfEmployee.id);
  }

  // 3. Resolve Dates
  const periodToResolve = spec.period || spec.rawQuery || '';
  const dates = resolveDates(periodToResolve, spec.fromDate, spec.toDate, new Date());
  if (dates && dates.needsClarification) {
    return {
      reply: dates.clarificationMessage,
      needsClarification: true,
      intent: spec.task === 'aging' ? 'GET_CUSTOMER_AGING' : 'FALLBACK'
    };
  }
  const fromDate = dates ? dates.fromDate : null;
  const toDate = dates ? dates.toDate : null;

  // 4. Branch by Task and Entity

  // ─── TASK: COUNT ──────────────────────────────────────────────────────────
  if (spec.task === 'count') {
    if (spec.entity === 'employee' && spec.filterTerm) {
      const { resolveEmployeeFilter } = require('./entityResolver');
      const filterRes = await resolveEmployeeFilter(spec.filterTerm, pool, spec);
      if (filterRes.needsClarification) {
        return {
          reply: filterRes.message,
          intent: 'COUNT',
          needsClarification: true,
          options: filterRes.options
        };
      }
      if (filterRes.notFound) {
        return {
          reply: `I couldn't find any department, branch, or designation matching "${spec.filterTerm}".`,
          intent: 'COUNT',
          needsClarification: false
        };
      }

      let countSql = '';
      const filterName = filterRes.match.name;
      const countReq = pool.request();
      if (filterRes.kind === 'department') {
        countReq.input('deptId', sql.Int, filterRes.match.id);
        countSql = 'SELECT COUNT(*) AS total_count FROM employee WHERE department_id = @deptId AND is_active = 1';
      } else if (filterRes.kind === 'branch') {
        countReq.input('branchId', sql.Int, filterRes.match.id);
        countSql = 'SELECT COUNT(*) AS total_count FROM employee WHERE branch_id = @branchId AND is_active = 1';
      } else if (filterRes.kind === 'position') {
        countReq.input('posId', sql.Int, filterRes.match.id);
        countSql = 'SELECT COUNT(*) AS total_count FROM employee WHERE position_id = @posId AND is_active = 1';
      }

      const countRes = await countReq.query(countSql);
      const filteredCount = countRes.recordset[0]?.total_count || 0;
      const empWord = filteredCount === 1 ? 'active employee' : 'active employees';
      return {
        reply: `There are currently ${filteredCount.toLocaleString('en-IN')} ${empWord} in ${filterName} (${filterRes.kind}).`,
        intent: 'COUNT',
        data: { entity: 'employee', filterKind: filterRes.kind, filterName, count: filteredCount },
        keyMetrics: [
          { label: `Active Employees in ${filterName} (${filterRes.kind})`, value: String(filteredCount), highlight: true }
        ]
      };
    }

    const entityDef = entities[spec.entity];
    if (!entityDef) {
      return { reply: `Cannot count unknown entity "${spec.entity}".`, needsClarification: false };
    }

    const filterClause = entityDef.filter ? `AND ${entityDef.filter}` : '';
    const activeClause = entityDef.activeColumn ? `WHERE ${entityDef.activeColumn} = 1` : 'WHERE 1=1';

    const countReq = pool.request();
    countReq.timeout = 15000;

    const countRes = await countReq.query(`
      SELECT COUNT(*) AS total_count
      FROM ${entityDef.table}
      ${activeClause} ${filterClause};
    `);

    const totalCount = countRes.recordset[0]?.total_count || 0;
    const entityLabel = spec.entity.replace(/_/g, ' ');

    return {
      reply: `There are currently **${totalCount.toLocaleString('en-IN')}** active ${entityLabel}s registered in Nexora ERP.`,
      intent: 'COUNT',
      data: { entity: spec.entity, count: totalCount },
      keyMetrics: [
        { label: `Total ${entityLabel}s`, value: totalCount.toLocaleString('en-IN'), highlight: true }
      ]
    };
  }

  // ─── TASK: DETAILS (Single Entity Info) ────────────────────────────────────
  if (spec.task === 'details') {
    if (spec.entity === 'employee') {
      const empReq = pool.request();
      empReq.timeout = 15000;
      empReq.input('ref', sql.NVarChar(100), spec.entityRef || '');
      empReq.input('likeRef', sql.NVarChar(100), `%${spec.entityRef || ''}%`);

      const empRes = await empReq.query(`
        SELECT TOP 1
          e.id,
          e.emp_no,
          e.first_name,
          e.last_name,
          CONCAT(ISNULL(e.first_name, ''), ' ', ISNULL(e.last_name, '')) AS full_name,
          e.mobile_no,
          e.email_id,
          e.job_title,
          b.name AS branch_name
        FROM employee e
        LEFT JOIN branch_details b ON b.id = e.branch_id
        WHERE e.is_active = 1
          AND (
            e.emp_no = @ref
            OR e.first_name LIKE @likeRef
            OR CONCAT(e.first_name, ' ', e.last_name) LIKE @likeRef
          )
        ORDER BY (CASE WHEN e.emp_no = @ref THEN 1 WHEN e.first_name = @ref THEN 2 ELSE 3 END);
      `);

      if (empRes.recordset.length === 0) {
        return {
          reply: `I couldn't find an active employee matching "${spec.entityRef}".`,
          needsClarification: false
        };
      }

      const emp = empRes.recordset[0];
      const fullName = (emp.full_name || emp.first_name || 'Employee').trim();

      const reply = `**Employee Details: ${fullName}**\n\n` +
        `• **Employee No**: ${emp.emp_no || 'N/A'}\n` +
        `• **Job Title**: ${emp.job_title || 'Sales Representative'}\n` +
        `• **Mobile**: ${emp.mobile_no || 'N/A'}\n` +
        `• **Email**: ${emp.email_id || 'N/A'}\n` +
        `• **Branch**: ${emp.branch_name || 'Main Branch'}`;

      const resolvedEntity = { type: 'employee', code: emp.emp_no || String(emp.id), name: fullName };
      await recordEntityUsage(pool, currentUserId, resolvedEntity.type, resolvedEntity.code, resolvedEntity.name);
      const suggestions = generateContextualSuggestions(resolvedEntity, 'details');

      return {
        reply,
        intent: 'DETAILS',
        data: emp,
        suggestions,
        keyMetrics: [
          { label: 'Employee', value: fullName, highlight: true },
          { label: 'Emp No', value: emp.emp_no || 'N/A' },
          { label: 'Mobile', value: emp.mobile_no || 'N/A' }
        ]
      };
    }

    if (spec.entity === 'customer' || spec.entity === 'vendor') {
      const isVendor = spec.entity === 'vendor';
      const resolved = await resolveCustomer(spec.entityRef, pool, isVendor ? 'Vendor' : 'Customer');
      if (resolved.needsClarification) {
        return {
          reply: resolved.message,
          needsClarification: true,
          options: resolved.options
        };
      }
      if (resolved.notFound) {
        return { reply: resolved.message, needsClarification: false };
      }

      const party = resolved.match;
      const reply = `**${party.partner_type || 'Partner'} Profile: ${party.name} (${party.code})**\n\n` +
        `• **Credit Limit**: ${formatCurrency(party.credit_limit || 0)}\n` +
        `• **Mobile**: ${party.mobile || 'N/A'}\n` +
        `• **Telephone**: ${party.telephone || 'N/A'}\n` +
        `• **Email**: ${party.email || 'N/A'}`;

      const partyType = party.partner_type === 'Supplier' || party.partner_type === 'Vendor' ? 'vendor' : 'customer';
      const resolvedEntity = { type: partyType, code: party.code, name: party.name };
      await recordEntityUsage(pool, currentUserId, resolvedEntity.type, resolvedEntity.code, resolvedEntity.name);
      const suggestions = generateContextualSuggestions(resolvedEntity, 'details');

      return {
        reply,
        intent: 'DETAILS',
        data: party,
        suggestions,
        keyMetrics: [
          { label: 'Partner Code', value: party.code, highlight: true },
          { label: 'Credit Limit', value: formatCurrency(party.credit_limit || 0) }
        ]
      };
    }
  }

  // ─── TASK: AGING (Customer / Vendor Receivable Aging) ─────────────────────
  if (spec.task === 'aging' || (spec.metrics && spec.metrics.includes('customer_receivable_aging'))) {
    const isTillDate = Boolean(spec.isTillDate || dates?.isTillDate || /\b(till|to|up\s+to)\s+(date|today)\b/i.test(spec.rawQuery || ''));
    const res = await handleCustomerAging({
      customer: spec.entityRef,
      customerCode: spec.entityRef,
      customerName: spec.entityRef,
      fromDate: !dates?.isAssumed && !isTillDate ? fromDate : null,
      toDate: !dates?.isAssumed && !isTillDate ? toDate : null,
      period: !dates?.isAssumed && !isTillDate ? (spec.period || dates?.formattedSpan) : null,
      isTillDate,
      rawQuery: spec.rawQuery || ''
    }, context);

    if (res.spec) {
      spec.fromDate = res.spec.fromDate;
      spec.toDate = res.spec.toDate;
      spec.period = res.spec.period;
    }

    if (res.data?.customerCode) {
      const resolvedEntity = { type: 'customer', code: res.data.customerCode, name: res.data.customerName };
      await recordEntityUsage(pool, currentUserId, resolvedEntity.type, resolvedEntity.code, resolvedEntity.name);
      res.suggestions = generateContextualSuggestions(resolvedEntity, 'customer_receivable_aging');
    }
    return res;
  }

  // ─── TASK: LEDGER ────────────────────────────────────────────────────────
  if (spec.task === 'ledger' || (spec.metrics && spec.metrics.includes('general_ledger'))) {
    const res = await handleLedger({
      party: spec.entityRef,
      fromDate,
      toDate,
      period: spec.period,
      page: context.page || spec.page || 1,
      pageSize: context.pageSize || spec.pageSize || 10,
      exportAll: Boolean(context.exportAll || spec.exportAll)
    }, context);

    if (res.data?.customerCode) {
      const resolvedEntity = { type: 'customer', code: res.data.customerCode, name: res.data.customerName };
      await recordEntityUsage(pool, currentUserId, resolvedEntity.type, resolvedEntity.code, resolvedEntity.name);
      res.suggestions = generateContextualSuggestions(resolvedEntity, 'general_ledger');
    }
    return res;
  }

  // ─── TASK: AGGREGATE ──────────────────────────────────────────────────────

  // 1. Customer or Vendor Balance
  if (spec.task !== 'report' && spec.metrics && (spec.metrics.includes('customer_account_balance') || spec.metrics.includes('vendor_account_balance'))) {
    let partnerType = null;
    if (spec.entity === 'vendor' || (spec.metrics.includes('vendor_account_balance') && !spec.metrics.includes('customer_account_balance'))) {
      partnerType = 'Vendor';
    } else if (spec.entity === 'customer' && !spec.metrics.includes('vendor_account_balance')) {
      partnerType = 'Customer';
    }

    const resolved = await resolveCustomer(spec.entityRef, pool, partnerType, {
      intent: 'GET_ACCOUNT_BALANCE',
      entity: spec.entity || 'party',
      metrics: spec.metrics
    });

    if (resolved.needsClarification) {
      return {
        reply: resolved.message,
        intent: 'GET_STOCK_LEVEL',
        needsClarification: true,
        options: resolved.options
      };
    }
    if (resolved.notFound) {
      return { reply: resolved.message, intent: 'GET_STOCK_LEVEL', needsClarification: false };
    }

    const party = resolved.match;
    const isSupplier = party.partner_type === 'Supplier' || party.partner_type === 'Vendor';
    const balReq = pool.request();
    balReq.timeout = 15000;
    balReq.input('partnerId', sql.Int, party.id);

    // Exact Business Partner screen balance logic:
    // SELECT COALESCE(SUM(ISNULL(jea.debit, 0) - ISNULL(jea.credit, 0)), 0) AS account_balance
    // FROM journal_entry je INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
    // WHERE jea.gl_account_id = @partnerId
    const balRes = await balReq.query(`
      SELECT 
        COALESCE(SUM(ISNULL(jea.debit, 0) - ISNULL(jea.credit, 0)), 0) AS net_debit,
        COALESCE(SUM(ISNULL(jea.credit, 0) - ISNULL(jea.debit, 0)), 0) AS net_credit
      FROM journal_entry je
      INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
      WHERE jea.gl_account_id = @partnerId;
    `);

    const row = balRes.recordset[0] || {};
    const asOfStr = formatDisplayDate(new Date());

    let balance = 0;
    let statusLabel = 'Settled';
    let formattedWithDrCr = '₹0.00';

    if (isSupplier) {
      // For Vendor/Supplier: Net Credit is normal payable
      const netCredit = parseFloat(row.net_credit) || 0;
      balance = netCredit;
      if (Math.abs(balance) < 0.005) {
        statusLabel = 'Settled';
        formattedWithDrCr = '₹0.00';
      } else if (balance > 0) {
        statusLabel = 'Payable';
        formattedWithDrCr = `${formatCurrency(balance)} Cr`;
      } else {
        statusLabel = 'Advance Paid';
        formattedWithDrCr = `${formatCurrency(Math.abs(balance))} Dr`;
      }
    } else {
      // For Customer: Net Debit is normal receivable
      const netDebit = parseFloat(row.net_debit) || 0;
      balance = netDebit;
      if (Math.abs(balance) < 0.005) {
        statusLabel = 'Settled';
        formattedWithDrCr = '₹0.00';
      } else if (balance > 0) {
        statusLabel = 'Outstanding Receivable';
        formattedWithDrCr = `${formatCurrency(balance)} Dr`;
      } else {
        statusLabel = 'Credit Balance / Advance';
        formattedWithDrCr = `${formatCurrency(Math.abs(balance))} Cr`;
      }
    }

    // Branch breakdown for customer / vendor
    const branchRes = await balReq.query(`
      SELECT 
        COALESCE(b.name, 'Main Branch') AS branch_name,
        COALESCE(SUM(ISNULL(jea.debit, 0) - ISNULL(jea.credit, 0)), 0) AS net_debit,
        COALESCE(SUM(ISNULL(jea.credit, 0) - ISNULL(jea.debit, 0)), 0) AS net_credit
      FROM journal_entry je
      INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
      LEFT JOIN branch_details b ON b.id = COALESCE(jea.branch_id, je.branch_id)
      WHERE jea.gl_account_id = @partnerId
      GROUP BY COALESCE(b.name, 'Main Branch')
      HAVING (SUM(ISNULL(jea.debit, 0) - ISNULL(jea.credit, 0)) <> 0)
      ORDER BY branch_name;
    `);

    const branchRows = branchRes.recordset;
    let table = null;

    if (branchRows.length > 0) {
      const tableRows = branchRows.map(br => {
        const brVal = isSupplier ? parseFloat(br.net_credit) || 0 : parseFloat(br.net_debit) || 0;
        let brFormatted = '₹0.00';
        if (isSupplier) {
          brFormatted = brVal > 0 ? `${formatCurrency(brVal)} Cr` : `${formatCurrency(Math.abs(brVal))} Dr`;
        } else {
          brFormatted = brVal > 0 ? `${formatCurrency(brVal)} Dr` : `${formatCurrency(Math.abs(brVal))} Cr`;
        }
        return {
          'Branch': br.branch_name,
          'Account Balance': brFormatted
        };
      });

      // Add Total row
      tableRows.push({
        'Branch': 'Total',
        'Account Balance': formattedWithDrCr
      });

      table = {
        title: `Account Balance by Branch - ${party.name}`,
        columns: ['Branch', 'Account Balance'],
        rows: tableRows
      };
    }

    const typeName = isSupplier ? 'Vendor' : 'Customer';
    const branchText = branchRows.length > 1 ? ` across ${branchRows.length} branch(es)` : '';
    let reply = `The account balance for ${typeName} **${party.name}** (${party.code}) as of ${asOfStr} is **${formattedWithDrCr}**${branchText} (${statusLabel}).`;
    reply = reply.replace(/\(Settled\)\s*\(Settled\)/gi, '(Settled)');

    const resolvedEntity = {
      type: isSupplier ? 'vendor' : 'customer',
      code: party.code,
      name: party.name
    };
    await recordEntityUsage(pool, currentUserId, resolvedEntity.type, resolvedEntity.code, resolvedEntity.name);
    const suggestions = generateContextualSuggestions(resolvedEntity, spec.metrics);

    return {
      reply,
      intent: 'GET_ACCOUNT_BALANCE',
      data: {
        id: party.id,
        code: party.code,
        name: party.name,
        balance,
        status: statusLabel,
        asOfDate: asOfStr,
        branches: branchRows
      },
      table,
      suggestions,
      keyMetrics: [
        { label: `${party.partner_type || typeName} Balance`, value: formattedWithDrCr, highlight: true },
        { label: 'Status', value: statusLabel },
        { label: 'As of Date', value: asOfStr },
        { label: 'Party Code', value: party.code }
      ],
      spec: {
        ...spec,
        task: 'aggregate',
        intent: 'GET_ACCOUNT_BALANCE',
        entity: isSupplier ? 'vendor' : 'customer',
        entityRef: party.code,
        customerCode: !isSupplier ? party.code : undefined,
        customerName: !isSupplier ? party.name : undefined,
        vendorCode: isSupplier ? party.code : undefined,
        vendorName: isSupplier ? party.name : undefined,
        resolvedId: party.id,
        resolvedCode: party.code,
        resolvedName: party.name
      }
    };
  }

  // 2. Stock Available
  if (spec.task !== 'report' && ((spec.metrics && spec.metrics.includes('stock_available')) || spec.entity === 'item')) {
    const resolved = await resolveItem(spec.entityRef, pool, {
      intent: 'GET_STOCK_LEVEL',
      params: { ...spec }
    });

    if (resolved.needsClarification) {
      return {
        reply: resolved.message,
        intent: 'GET_STOCK_LEVEL',
        needsClarification: true,
        options: resolved.options
      };
    }
    if (resolved.notFound) {
      return { reply: resolved.message, intent: 'GET_STOCK_LEVEL', needsClarification: false };
    }

    const item = resolved.match;
    const itemCode = item.item_no || item.code || item.item_code;
    const unitPrice = parseFloat(item.unit_price) || 0;
    const asOfStr = formatDisplayDate(new Date());

    const stockReq = pool.request();
    stockReq.timeout = 15000;
    stockReq.input('itemId', sql.Int, item.id);

    let whFilter = '';
    if (spec.filters && spec.filters.warehouse) {
      const whCand = String(spec.filters.warehouse).trim();
      if (!/^(each|all|any|every|the|this|our|warehouse|warehouses|warehouse-wise|warehouse wise)$/i.test(whCand)) {
        stockReq.input('whName', sql.NVarChar(100), `%${whCand}%`);
        whFilter = 'AND (w.warehouse_name LIKE @whName OR w.warehouse_code LIKE @whName)';
      }
    }

    const showAllWh = Boolean(spec.showAllWarehouses || /\b(all\s+warehouses?|each\s+warehouse|warehouse[- ]wise)\b/i.test(spec.rawQuery || ''));
    let stockQuery = '';

    if (showAllWh) {
      stockQuery = `
        SELECT 
          w.id AS warehouse_id,
          w.warehouse_name,
          ISNULL(SUM(ISNULL(s.in_qty, 0) - ISNULL(s.out_qty, 0)), 0) AS available_qty,
          ISNULL(SUM(CASE WHEN ISNULL(s.in_qty, 0) > 0 THEN ISNULL(s.stock_total, 0) ELSE -ISNULL(s.stock_total, 0) END), 0) AS ledger_value
        FROM warehouses w
        LEFT JOIN stocks s ON s.warehouse_id = w.id AND s.item_id = @itemId
        WHERE w.is_active = 1
        ${whFilter}
        GROUP BY w.id, w.warehouse_name
        ORDER BY available_qty DESC, w.warehouse_name ASC;
      `;
    } else {
      stockQuery = `
        SELECT 
          s.warehouse_id,
          w.warehouse_name,
          SUM(ISNULL(s.in_qty, 0)) - SUM(ISNULL(s.out_qty, 0)) AS available_qty,
          SUM(CASE WHEN ISNULL(s.in_qty, 0) > 0 THEN ISNULL(s.stock_total, 0) ELSE -ISNULL(s.stock_total, 0) END) AS ledger_value
        FROM stocks s
        LEFT JOIN warehouses w ON w.id = s.warehouse_id
        WHERE s.item_id = @itemId
        ${whFilter}
        GROUP BY s.warehouse_id, w.warehouse_name
        HAVING (SUM(ISNULL(s.in_qty, 0)) - SUM(ISNULL(s.out_qty, 0))) > 0
        ORDER BY available_qty DESC;
      `;
    }

    const stockRes = await stockReq.query(stockQuery);
    const rows = stockRes.recordset;
    const totalAvailable = rows.reduce((acc, r) => acc + (parseFloat(r.available_qty) || 0), 0);
    const totalValue = unitPrice > 0
      ? totalAvailable * unitPrice
      : rows.reduce((acc, r) => acc + Math.max(0, parseFloat(r.ledger_value) || 0), 0);

    const resolvedEntity = {
      type: 'item',
      code: itemCode,
      name: item.name
    };
    await recordEntityUsage(pool, currentUserId, resolvedEntity.type, resolvedEntity.code, resolvedEntity.name);
    const suggestions = generateContextualSuggestions(resolvedEntity, spec.metrics);

    if (rows.length === 0 || totalAvailable === 0) {
      return {
        reply: `Available stock for **${item.name || itemCode}** (${itemCode}) is currently **0 units** across all warehouses as of ${asOfStr}.`,
        intent: 'GET_STOCK_LEVEL',
        data: { itemId: item.id, itemCode, totalAvailable: 0, totalValue: 0, breakdown: [] },
        table: null,
        suggestions,
        keyMetrics: [
          { label: 'Total Units', value: '0 units', highlight: true },
          { label: 'Warehouses with Stock', value: '0 warehouses' },
          { label: 'Total Value', value: '₹0.00' }
        ]
      };
    }

    const valFormatted = formatCurrency(totalValue);
    const whCount = rows.filter(r => (parseFloat(r.available_qty) || 0) > 0).length;
    const whWord = whCount === 1 ? '1 warehouse' : `${whCount} warehouses`;
    const reply = `Available stock for **${item.name}** (${itemCode}) is **${totalAvailable.toLocaleString('en-IN')} units** across ${whWord} valued at **${valFormatted}** as of ${asOfStr}.`;

    const tableRows = rows.map(r => {
      const qty = parseFloat(r.available_qty) || 0;
      const rowVal = unitPrice > 0 ? qty * unitPrice : Math.max(0, parseFloat(r.ledger_value) || 0);
      return {
        'Warehouse': r.warehouse_name || 'Main Warehouse',
        'Quantity': `${qty.toLocaleString('en-IN')} units`,
        'Value': formatCurrency(rowVal)
      };
    });

    // Add Total row
    tableRows.push({
      'Warehouse': 'Total',
      'Quantity': `${totalAvailable.toLocaleString('en-IN')} units`,
      'Value': valFormatted
    });

    const table = {
      title: `Stock by Warehouse - ${item.name} (${itemCode})`,
      columns: ['Warehouse', 'Quantity', 'Value'],
      rows: tableRows
    };

    return {
      reply,
      intent: 'GET_STOCK_LEVEL',
      data: { itemId: item.id, itemCode, totalAvailable, totalValue, breakdown: rows },
      table,
      suggestions,
      keyMetrics: [
        { label: 'Total Units', value: `${totalAvailable.toLocaleString('en-IN')} units`, highlight: true },
        { label: 'Warehouses with Stock', value: whWord },
        { label: 'Total Value', value: valFormatted }
      ],
      spec: {
        ...spec,
        intent: 'GET_STOCK_LEVEL',
        entity: 'item',
        entityRef: itemCode,
        resolvedId: item.id,
        resolvedCode: itemCode,
        resolvedName: item.name
      }
    };
  }

  // 2.5 Employee Details (e.g. "Arun details", "details about Arun", "who is Manoj")
  if (spec.task === 'details' && spec.entity === 'employee') {
    let empRef = spec.entityRef;
    const resolved = await resolveEmployee(empRef, pool);
    if (resolved.needsClarification) {
      return { reply: resolved.message, needsClarification: true, options: resolved.options };
    }
    if (resolved.notFound) {
      return { reply: resolved.message, needsClarification: false, options: resolved.options || null };
    }
    const emp = resolved.match;
    const empFullName = (emp.name || `${emp.first_name || ''} ${emp.last_name || ''}`).trim();
    const empCode = (emp.code || emp.emp_no || emp.emp_code || String(emp.id)).trim();

    const detRes = await pool.request().input('id', emp.id).query(`
      SELECT e.id, e.mobile_no, e.email_id, e.job_title, bd.name AS branch_name
      FROM employee e
      LEFT JOIN branch_details bd ON e.branch_id = bd.id
      WHERE e.id = @id
    `);
    const det = detRes.recordset[0] || {};
    const desig = (det.job_title || 'Staff').trim();
    const branch = (det.branch_name || emp.branch_name || 'Main Branch').trim();
    const mobile = (det.mobile_no || '').trim();
    const email = (det.email_id || '').trim();

    const infoParts = [];
    if (mobile) infoParts.push(`• **Mobile:** ${mobile}`);
    if (email) infoParts.push(`• **Email:** ${email}`);

    const reply = `**${empFullName}** (${empCode}) — ${desig}, ${branch}.${infoParts.length > 0 ? '\n' + infoParts.join('\n') : ''}`;

    const resolvedEntity = {
      type: 'employee',
      id: emp.id,
      code: empCode,
      name: empFullName
    };

    return {
      reply,
      intent: 'GET_EMPLOYEE_DETAILS',
      category: 'ERP_QUERY',
      data: { employee: empFullName, empCode, designation: desig, branch, mobile, email },
      suggestions: [
        `Sales of ${empFullName} this month`,
        `Target of ${empFullName}`
      ],
      spec: {
        task: 'details',
        intent: 'GET_EMPLOYEE_DETAILS',
        entity: 'employee',
        resolvedId: emp.id,
        resolvedCode: empCode,
        resolvedName: empFullName
      }
    };
  }

  // 2c. Intent Registry Delegates (Purchases, Receipts, Payments, Counts, Document Status, Employee Target)
  const handlerParams = {
    period: spec.period,
    fromDate: spec.fromDate,
    toDate: spec.toDate,
    customerCode: spec.entityRef,
    customerName: spec.entityRef,
    vendorName: spec.entityRef,
    employeeName: spec.entityRef,
    docType: spec.docType || spec.entity || null,
    docNo: spec.docNo || spec.entityRef
  };

  if (spec.intent === 'GET_EMPLOYEE_TARGET') {
    const { handle: handleEmployeeTarget } = require('./handlers/employeeTarget.handler');
    return await handleEmployeeTarget(handlerParams, context);
  }
  if (spec.intent === 'GET_PURCHASE_TOTAL') {
    const { handle: handlePurchaseTotal } = require('./handlers/purchaseTotal.handler');
    return await handlePurchaseTotal(handlerParams, context);
  }
  if (spec.intent === 'GET_RECEIPTS_TOTAL') {
    const { handle: handleReceiptsTotal } = require('./handlers/receiptsTotal.handler');
    return await handleReceiptsTotal(handlerParams, context);
  }
  if (spec.intent === 'GET_PAYMENTS_TOTAL') {
    const { handle: handlePaymentsTotal } = require('./handlers/paymentsTotal.handler');
    return await handlePaymentsTotal(handlerParams, context);
  }
  if (spec.intent === 'GET_INVOICE_COUNT') {
    const { handle: handleInvoiceCount } = require('./handlers/invoiceCount.handler');
    return await handleInvoiceCount(handlerParams, context);
  }
  if (spec.intent === 'GET_ORDER_COUNT') {
    const { handle: handleOrderCount } = require('./handlers/orderCount.handler');
    return await handleOrderCount(handlerParams, context);
  }
  if (spec.intent === 'GET_QUOTATION_COUNT') {
    const { handle: handleQuotationCount } = require('./handlers/quotationCount.handler');
    return await handleQuotationCount(handlerParams, context);
  }
  if (spec.intent === 'GET_ENQUIRY_COUNT') {
    const { handle: handleEnquiryCount } = require('./handlers/enquiryCount.handler');
    return await handleEnquiryCount(handlerParams, context);
  }
  if (spec.intent === 'GET_DOCUMENT_STATUS') {
    const { handle: handleDocumentStatus } = require('./handlers/documentStatus.handler');
    return await handleDocumentStatus(handlerParams, context);
  }

  // 3. Employee Sales for a Period (Single employee or general aggregate with monthly breakdown)
  if (spec.task !== 'report' && spec.entity === 'employee' && (spec.metrics?.includes('sales_invoiced_total') || spec.entityRef)) {
    let emp = null;
    let empId = null;
    let empName = 'All Employees';

    if (spec.resolvedId) {
      empId = spec.resolvedId;
      empName = (spec.resolvedName || spec.entityRef || 'Employee').trim();
      emp = { id: empId, emp_no: spec.resolvedCode, name: empName };
      if (!emp.emp_no || emp.emp_no === String(empId) || !emp.branch_name) {
        const empQuery = await pool.request().input('id', empId).query(`
          SELECT e.id, e.emp_no, e.emp_code, e.first_name, e.last_name, bd.name AS branch_name
          FROM employee e
          LEFT JOIN branch_details bd ON e.branch_id = bd.id
          WHERE e.id = @id
        `);
        if (empQuery.recordset.length > 0) {
          const row = empQuery.recordset[0];
          emp.emp_no = (row.emp_no || row.emp_code || '').trim();
          emp.branch_name = (row.branch_name || '').trim();
          spec.resolvedCode = emp.emp_no;
        }
      }
    } else if (spec.entityRef && !/^(all\s*employees?|everyone|all|company|overall|nil|none)$/i.test(String(spec.entityRef).trim())) {
      const resolved = await resolveEmployee(spec.entityRef, pool);
      if (resolved.needsClarification) {
        return { reply: resolved.message, needsClarification: true, options: resolved.options };
      }
      if (resolved.notFound) {
        return { reply: resolved.message, needsClarification: false, options: resolved.options || null };
      }
      emp = resolved.match;
      empId = emp.id;
      empName = (emp.name || emp.first_name || '').trim();
      spec.resolvedId = empId;
      spec.resolvedCode = (emp.code || emp.emp_no || emp.emp_code || String(emp.id)).trim();
      spec.resolvedName = empName;
    }

    const salesReq = pool.request();
    salesReq.timeout = 15000;
    salesReq.input('fromDate', fromDate);
    salesReq.input('toDate', toDate);

    let empWhere = '';
    if (empId) {
      salesReq.input('empId', empId);
      empWhere = 'AND bp.sales_emp_id = @empId';
    }

    // Monthly sales breakdown query
    const monthlyRes = await salesReq.query(`
      SELECT 
        FORMAT(si.invoice_date, 'yyyy-MM') AS yyyy_mm,
        DATENAME(month, si.invoice_date) AS month_name,
        YEAR(si.invoice_date) AS yr,
        COALESCE(SUM(si.total), 0) AS monthly_sales,
        COUNT(DISTINCT si.id) AS invoice_count
      FROM sales_invoice si
      JOIN businesspartners bp ON bp.id = si.customer_id
      WHERE si.invoice_date BETWEEN @fromDate AND @toDate
        ${empWhere}
      GROUP BY FORMAT(si.invoice_date, 'yyyy-MM'), DATENAME(month, si.invoice_date), YEAR(si.invoice_date)
      ORDER BY yyyy_mm;
    `);

    const monthRows = monthlyRes.recordset;
    const totalSales = monthRows.reduce((acc, r) => acc + (parseFloat(r.monthly_sales) || 0), 0);
    const invoiceCount = monthRows.reduce((acc, r) => acc + (parseInt(r.invoice_count, 10) || 0), 0);

    const assumptionText = dates.isAssumed
      ? ` *(Using the ${dates.periodLabel?.includes('month') ? 'current month' : 'current financial year'} ${dates.formattedSpan})*`
      : '';

    const empCode = (emp?.emp_no || emp?.emp_code || spec.resolvedCode || '').trim();
    const empTag = formatEmployeeTag(emp, empCode);
    const codeDisplay = empTag ? ` (${empTag})` : '';

    let suggestions = [];
    if (emp) {
      const resolvedEntity = {
        type: 'employee',
        code: empCode || String(emp.id),
        name: empName
      };
      await recordEntityUsage(pool, currentUserId, resolvedEntity.type, resolvedEntity.code, resolvedEntity.name);
      suggestions = generateContextualSuggestions(resolvedEntity, spec.metrics);
    }

    const returnSpec = {
      task: 'aggregate',
      intent: 'GET_EMPLOYEE_SALES',
      entity: 'employee',
      entityType: 'employee',
      entityRef: empId ? (spec.entityRef || empName) : null,
      resolvedId: empId,
      resolvedCode: empId ? empCode : null,
      resolvedName: empId ? empName : null,
      metrics: ['sales_invoiced_total'],
      period: spec.period || dates.formattedSpan,
      fromDate: dates.fromDate,
      toDate: dates.toDate
    };

    if (monthRows.length === 0 || totalSales === 0) {
      return {
        reply: `No sales transactions recorded for **${empName}**${codeDisplay} for ${dates.formattedSpan || dates.periodLabel}.${assumptionText}`,
        intent: 'GET_EMPLOYEE_SALES',
        data: { empId, name: empName, code: empCode, totalSales: 0, invoiceCount: 0, fromDate, toDate },
        table: null,
        suggestions,
        keyMetrics: [
          { label: 'Total Sales', value: '₹0.00', highlight: true },
          { label: 'Invoices', value: '0' },
          { label: 'Employee', value: empTag ? `${empName} (${empTag})` : empName },
          { label: 'Period', value: dates.formattedSpan || dates.periodLabel }
        ],
        spec: returnSpec
      };
    }

    const monthTableRows = monthRows.map(r => ({
      'Month': `${r.month_name} ${r.yr}`,
      'Total Sales': formatCurrency(r.monthly_sales),
      'Invoices': r.invoice_count
    }));

    // Add Total row
    monthTableRows.push({
      'Month': 'Total',
      'Total Sales': formatCurrency(totalSales),
      'Invoices': invoiceCount
    });

    const table = {
      title: `Monthly Sales Breakdown - ${empName}${codeDisplay}`,
      columns: ['Month', 'Total Sales', 'Invoices'],
      rows: monthTableRows
    };

    const invoiceWord = invoiceCount === 1 ? '1 invoice' : `${invoiceCount} invoices`;
    const monthWord = monthRows.length === 1 ? '1 month' : `${monthRows.length} months`;

    const reply = monthRows.length === 1
      ? `Total invoiced sales for **${empName}**${codeDisplay} for ${dates.formattedSpan || dates.periodLabel}: **${formatCurrency(totalSales)}** across ${invoiceWord}.${assumptionText}`
      : `Total invoiced sales for **${empName}**${codeDisplay} for ${dates.formattedSpan || dates.periodLabel}: **${formatCurrency(totalSales)}** across ${invoiceWord} in ${monthWord}.${assumptionText}`;

    return {
      reply,
      intent: 'GET_EMPLOYEE_SALES',
      data: { empId, name: empName, code: empCode, totalSales, invoiceCount, fromDate, toDate, monthly: monthRows },
      table,
      suggestions,
      keyMetrics: [
        { label: 'Total Sales', value: formatCurrency(totalSales), highlight: true },
        { label: 'Invoices', value: String(invoiceCount) },
        { label: 'Employee', value: empTag ? `${empName} (${empTag})` : empName },
        { label: 'Period', value: dates.formattedSpan || dates.periodLabel }
      ],
      spec: returnSpec
    };
  }

  // ─── TASK: REPORT (Ranked Lists / GroupBy) ────────────────────────────────

  // Top N Employees by Sales
  if (spec.task === 'report' && spec.entity === 'employee') {
    const limit = Math.min(spec.limit || 10, 50);
    const topReq = pool.request();
    topReq.timeout = 15000;
    topReq.input('limit', limit);
    topReq.input('fromDate', fromDate);
    topReq.input('toDate', toDate);

    const topRes = await topReq.query(`
      SELECT TOP (@limit)
        e.id,
        COALESCE(NULLIF(LTRIM(RTRIM(e.emp_code)), ''), NULLIF(LTRIM(RTRIM(e.emp_no)), ''), '-') AS emp_no,
        CONCAT(ISNULL(e.first_name, ''), ' ', ISNULL(e.last_name, '')) AS employee_name,
        SUM(si.total) AS total_sales,
        COUNT(DISTINCT si.id) AS invoice_count
      FROM employee e
      JOIN businesspartners bp ON bp.sales_emp_id = e.id
      JOIN sales_invoice si ON si.customer_id = bp.id
      WHERE si.invoice_date BETWEEN @fromDate AND @toDate
        AND e.is_active = 1
      GROUP BY e.id, e.emp_no, e.emp_code, e.first_name, e.last_name
      ORDER BY total_sales DESC;
    `);

    const rows = topRes.recordset;
    const reportAssumption = dates.isAssumed
      ? ` *(Using the ${dates.periodLabel?.includes('month') ? 'current month' : 'current financial year'} ${dates.formattedSpan})*`
      : '';

    if (rows.length === 0) {
      return {
        reply: `No sales transactions recorded for employees ${dates.periodLabel}.${reportAssumption}`,
        needsClarification: false
      };
    }

    const totalSalesSum = rows.reduce((acc, r) => acc + (parseFloat(r.total_sales) || 0), 0);
    const totalInvoicesSum = rows.reduce((acc, r) => acc + (parseInt(r.invoice_count, 10) || 0), 0);

    const reply = `Here are the top **${rows.length}** employees ranked by invoiced sales ${dates.periodLabel}:${reportAssumption}`;
    const tableRows = rows.map((r, i) => ({
      Rank: i + 1,
      'Emp No': r.emp_no,
      'Employee Name': r.employee_name.trim(),
      'Total Sales': formatCurrency(r.total_sales),
      Invoices: r.invoice_count
    }));

    // Add Total row
    tableRows.push({
      Rank: '-',
      'Emp No': '-',
      'Employee Name': `Total (top ${rows.length})`,
      'Total Sales': formatCurrency(totalSalesSum),
      Invoices: totalInvoicesSum
    });

    const table = {
      title: `Top ${rows.length} Employees by Sales`,
      columns: ['Rank', 'Emp No', 'Employee Name', 'Total Sales', 'Invoices'],
      rows: tableRows
    };

    return {
      reply,
      intent: 'GET_TOP_EMPLOYEES_BY_SALES',
      data: rows,
      table,
      suggestions: [
        'Top 10 customers by sales this year',
        'Top 10 customers by outstanding'
      ],
      keyMetrics: [
        { label: 'Top Performer', value: rows[0].employee_name.trim(), highlight: true },
        { label: 'Highest Sales', value: formatCurrency(rows[0].total_sales) }
      ]
    };
  }

  // Top Customers by Sales or Outstanding Balance
  if (spec.task === 'report' && spec.entity === 'customer') {
    const limit = Math.min(spec.limit || 10, 50);
    const isSales = spec.metrics?.includes('sales_invoiced_total') || spec.sort?.field === 'sales';

    if (isSales) {
      const topReq = pool.request();
      topReq.timeout = 15000;
      topReq.input('limit', sql.Int, limit);
      topReq.input('fromDate', sql.NVarChar(10), fromDate);
      topReq.input('toDate', sql.NVarChar(10), toDate);

      const topRes = await topReq.query(`
        SELECT TOP (@limit)
          bp.id,
          bp.code,
          bp.name,
          SUM(si.total) AS total_sales,
          COUNT(DISTINCT si.id) AS invoice_count
        FROM businesspartners bp
        JOIN sales_invoice si ON si.customer_id = bp.id
        WHERE bp.partner_type = 'Customer'
          AND si.invoice_date BETWEEN @fromDate AND @toDate
        GROUP BY bp.id, bp.code, bp.name
        ORDER BY total_sales DESC;
      `);

      const rows = topRes.recordset;
      const reportAssumption = dates.isAssumed
        ? ` *(Using the ${dates.periodLabel?.includes('month') ? 'current month' : 'current financial year'} ${dates.formattedSpan})*`
        : '';

      if (rows.length === 0) {
        return {
          reply: `No customer sales transactions recorded for ${dates.periodLabel}.${reportAssumption}`,
          needsClarification: false
        };
      }

      const totalSalesSum = rows.reduce((acc, r) => acc + (parseFloat(r.total_sales) || 0), 0);
      const totalInvoicesSum = rows.reduce((acc, r) => acc + (parseInt(r.invoice_count, 10) || 0), 0);

      const reply = `Here are the top **${rows.length}** customers ranked by sales for ${dates.formattedSpan || dates.periodLabel}:${reportAssumption}`;
      const custRows = rows.map((r, i) => ({
        Rank: i + 1,
        Code: (r.code || '').trim(),
        'Customer Name': (r.name || '').trim(),
        'Total Sales': formatCurrency(r.total_sales),
        Invoices: r.invoice_count
      }));

      custRows.push({
        Rank: '-',
        Code: '-',
        'Customer Name': `Total (top ${rows.length})`,
        'Total Sales': formatCurrency(totalSalesSum),
        Invoices: totalInvoicesSum
      });

      const table = {
        title: `Top ${rows.length} Customers by Sales`,
        columns: ['Rank', 'Code', 'Customer Name', 'Total Sales', 'Invoices'],
        rows: custRows
      };

      const topCustomerName = rows.length > 0 && rows[0].name ? rows[0].name.trim() : '';
      const suggestions = [
        'Top 10 customers by outstanding',
        'Top 5 employees by sales this year'
      ];
      if (topCustomerName) {
        suggestions.unshift(`Account balance of ${topCustomerName}`);
      }

      return {
        reply,
        intent: 'GET_TOP_CUSTOMERS_BY_SALES',
        data: rows,
        table,
        suggestions,
        keyMetrics: [
          { label: 'Top Customer', value: (rows[0].name || '').trim(), highlight: true },
          { label: 'Highest Sales', value: formatCurrency(rows[0].total_sales) },
          { label: 'Period', value: dates.formattedSpan || dates.periodLabel }
        ],
        spec: {
          task: 'report',
          intent: 'GET_TOP_CUSTOMERS_BY_SALES',
          entity: 'customer',
          entityType: 'customer',
          metrics: ['sales_invoiced_total'],
          sort: { field: 'sales', direction: 'DESC' },
          limit,
          period: spec.period || dates.formattedSpan
        }
      };
    }

    // Top Customers by Outstanding Balance
    const isAmountFiltered = Boolean(spec.amountOp || spec.minAmount !== undefined || spec.maxAmount !== undefined);
    const asOfStr = formatDisplayDate(new Date());

    if (isAmountFiltered) {
      const custReq = pool.request();
      custReq.timeout = 20000;

      const custRes = await custReq.query(`
        SELECT 
          bp.id,
          bp.code,
          bp.name,
          SUM(ISNULL(jea.debit, 0) - ISNULL(jea.credit, 0)) AS balance
        FROM businesspartners bp
        JOIN journal_entry_accounting jea ON jea.gl_account_id = bp.id
        WHERE bp.partner_type = 'Customer'
          AND bp.is_active = 1
        GROUP BY bp.id, bp.code, bp.name
        HAVING ABS(SUM(ISNULL(jea.debit, 0) - ISNULL(jea.credit, 0))) > 0.001
        ORDER BY balance DESC;
      `);

      const allRecords = custRes.recordset.map(r => ({
        id: r.id,
        code: (r.code || '').trim(),
        name: (r.name || '').trim(),
        balance: parseFloat(r.balance) || 0
      }));

      const rawQuery = (spec.rawQuery || '').toLowerCase();
      const isCreditRequested = /\b(credit|cr)\b/i.test(rawQuery);

      const filtered = allRecords.filter(r => {
        // Exclude credit (Cr) balances for outstanding unless credit is explicitly requested
        if (!isCreditRequested && r.balance <= 0) {
          return false;
        }
        if (isCreditRequested && r.balance >= 0) {
          return false;
        }

        if (spec.amountOp === 'BETWEEN' || (spec.minAmount !== undefined && spec.maxAmount !== undefined && spec.minAmount !== null && spec.maxAmount !== null)) {
          const min = Math.min(spec.minAmount, spec.maxAmount);
          const max = Math.max(spec.minAmount, spec.maxAmount);
          return r.balance >= min && r.balance <= max;
        }
        if (spec.amountOp === '>' || spec.amountOpLabel === 'greater than' || spec.amountOpLabel === 'above' || spec.amountOpLabel === 'more than' || spec.amountOpLabel === 'over') {
          const val = spec.amountValue !== undefined && spec.amountValue !== null ? spec.amountValue : spec.minAmount;
          return r.balance > val;
        }
        if (spec.amountOp === '>=' || spec.amountOpLabel === 'at least' || spec.amountOpLabel === 'minimum' || spec.amountOpLabel === 'not less than') {
          const val = spec.amountValue !== undefined && spec.amountValue !== null ? spec.amountValue : spec.minAmount;
          return r.balance >= val;
        }
        if (spec.amountOp === '<' || spec.amountOpLabel === 'less than' || spec.amountOpLabel === 'below' || spec.amountOpLabel === 'under') {
          const val = spec.amountValue !== undefined && spec.amountValue !== null ? spec.amountValue : spec.maxAmount;
          return r.balance < val;
        }
        if (spec.amountOp === '<=' || spec.amountOpLabel === 'at most' || spec.amountOpLabel === 'up to') {
          const val = spec.amountValue !== undefined && spec.amountValue !== null ? spec.amountValue : spec.maxAmount;
          return r.balance <= val;
        }
        if (spec.minAmount !== undefined && spec.minAmount !== null) {
          return r.balance > spec.minAmount;
        }
        if (spec.maxAmount !== undefined && spec.maxAmount !== null) {
          return r.balance < spec.maxAmount;
        }
        return true;
      });

      function formatConditionAmount(val) {
        return formatCurrency(val).replace(/\.00$/, '').replace('₹ ', '₹');
      }

      let opWord = spec.amountOpLabel || 'above';
      let conditionText = '';
      if (spec.amountOp === 'BETWEEN' || (spec.minAmount !== null && spec.maxAmount !== null && spec.minAmount !== undefined && spec.maxAmount !== undefined)) {
        const min = Math.min(spec.minAmount, spec.maxAmount);
        const max = Math.max(spec.minAmount, spec.maxAmount);
        conditionText = `between ${formatConditionAmount(min)} and ${formatConditionAmount(max)}`;
      } else if (spec.amountValue !== undefined && spec.amountValue !== null) {
        conditionText = `${opWord} ${formatConditionAmount(spec.amountValue)}`;
      } else if (spec.minAmount !== undefined && spec.minAmount !== null) {
        conditionText = `${opWord} ${formatConditionAmount(spec.minAmount)}`;
      } else if (spec.maxAmount !== undefined && spec.maxAmount !== null) {
        conditionText = `${opWord} ${formatConditionAmount(spec.maxAmount)}`;
      }

      if (filtered.length === 0) {
        return {
          reply: `No customers have an outstanding balance ${conditionText} as of ${asOfStr}.`,
          intent: 'GET_OUTSTANDING_SUMMARY',
          data: [],
          table: null,
          suggestions: [
            'Top 10 customers by outstanding',
            'Top 5 customers by sales this year'
          ],
          keyMetrics: null,
          spec: {
            ...spec,
            limit: 0
          }
        };
      }

      const totalMatched = filtered.length;
      const rowCap = spec.userSpecifiedLimit ? Math.min(spec.limit || 10, 500) : 500;
      const displayRows = filtered.slice(0, rowCap);

      let reply = '';
      if (totalMatched === 1) {
        reply = `1 customer has an outstanding balance ${conditionText} as of ${asOfStr}.`;
      } else if (totalMatched <= rowCap) {
        reply = `${totalMatched} customers have an outstanding balance ${conditionText} as of ${asOfStr}.`;
      } else {
        reply = `${totalMatched} customers have an outstanding balance ${conditionText} as of ${asOfStr} (showing first ${displayRows.length}).`;
      }

      const custRows = displayRows.map((r, i) => ({
        Rank: i + 1,
        Code: r.code,
        'Customer Name': r.name,
        'Outstanding Balance': `${formatCurrency(Math.abs(r.balance))} ${r.balance >= 0 ? 'Dr' : 'Cr'}`
      }));

      const totalSum = displayRows.reduce((acc, r) => acc + r.balance, 0);
      const totalLabel = displayRows.length === 1 ? 'Total (1 customer)' : `Total (${displayRows.length} customers)`;

      custRows.push({
        Rank: '-',
        Code: '-',
        'Customer Name': totalLabel,
        'Outstanding Balance': `${formatCurrency(Math.abs(totalSum))} ${totalSum >= 0 ? 'Dr' : 'Cr'}`
      });

      const table = {
        title: `${totalMatched} Customers with Outstanding Balance ${conditionText}`,
        columns: ['Rank', 'Code', 'Customer Name', 'Outstanding Balance'],
        rows: custRows
      };

      const topDebtorName = displayRows.length > 0 && displayRows[0].name ? displayRows[0].name : '';
      const suggestions = [
        'Top 10 customers by outstanding',
        'Top 5 customers by sales this year'
      ];
      if (topDebtorName) {
        suggestions.unshift(`Customer aging report for ${topDebtorName}`);
      }

      return {
        reply,
        intent: 'GET_OUTSTANDING_SUMMARY',
        data: displayRows,
        table,
        suggestions,
        keyMetrics: [
          { label: 'Highest in Range', value: displayRows[0].name, highlight: true },
          { label: 'Balance', value: `${formatCurrency(Math.abs(displayRows[0].balance))} ${displayRows[0].balance >= 0 ? 'Dr' : 'Cr'}` }
        ],
        spec: {
          task: 'report',
          intent: 'GET_OUTSTANDING_SUMMARY',
          entity: 'customer',
          entityType: 'customer',
          metrics: ['customer_account_balance'],
          sort: { field: 'balance', direction: 'DESC' },
          limit: displayRows.length
        }
      };
    }

    // Unfiltered Top Customers by Outstanding Balance (strictly unchanged)
    const custReq = pool.request();
    custReq.timeout = 15000;
    custReq.input('limit', sql.Int, limit);

    const custRes = await custReq.query(`
      SELECT TOP (@limit)
        bp.id,
        bp.code,
        bp.name,
        SUM(ISNULL(jea.debit, 0) - ISNULL(jea.credit, 0)) AS balance
      FROM businesspartners bp
      JOIN journal_entry_accounting jea ON jea.gl_account_id = bp.id
      WHERE bp.partner_type = 'Customer'
        AND bp.is_active = 1
      GROUP BY bp.id, bp.code, bp.name
      HAVING SUM(ISNULL(jea.debit, 0) - ISNULL(jea.credit, 0)) > 0
      ORDER BY balance DESC;
    `);

    const rows = custRes.recordset;

    if (rows.length === 0) {
      return {
        reply: `No customer outstanding balances found as of ${asOfStr}.`,
        intent: 'GET_OUTSTANDING_SUMMARY',
        data: []
      };
    }

    const totalBal = rows.reduce((acc, r) => acc + (parseFloat(r.balance) || 0), 0);
    const reply = `Top **${rows.length}** customers ranked by outstanding balance as of ${asOfStr}:`;
    const custRows = rows.map((r, i) => ({
      Rank: i + 1,
      Code: (r.code || '').trim(),
      'Customer Name': (r.name || '').trim(),
      'Outstanding Balance': `${formatCurrency(r.balance)} Dr`
    }));

    // Add Total row
    custRows.push({
      Rank: '-',
      Code: '-',
      'Customer Name': `Total (top ${rows.length})`,
      'Outstanding Balance': `${formatCurrency(totalBal)} Dr`
    });

    const table = {
      title: `Top ${rows.length} Customers by Outstanding Balance`,
      columns: ['Rank', 'Code', 'Customer Name', 'Outstanding Balance'],
      rows: custRows
    };

    const topDebtorName = rows.length > 0 && rows[0].name ? rows[0].name.trim() : '';
    const suggestions = [
      'Top 5 customers by sales this year',
      'Top 5 employees by sales this year'
    ];
    if (topDebtorName) {
      suggestions.unshift(`Customer aging report for ${topDebtorName}`);
    }

    return {
      reply,
      intent: 'GET_OUTSTANDING_SUMMARY',
      data: rows,
      table,
      suggestions,
      keyMetrics: [
        { label: 'Highest Outstanding', value: (rows[0].name || '').trim(), highlight: true },
        { label: 'Balance', value: `${formatCurrency(rows[0].balance)} Dr` }
      ],
      spec: {
        task: 'report',
        intent: 'GET_OUTSTANDING_SUMMARY',
        entity: 'customer',
        entityType: 'customer',
        metrics: ['customer_account_balance'],
        sort: { field: 'balance', direction: 'DESC' },
        limit
      }
    };
  }

  // Pending / Open Sales Orders
  if (spec.entity === 'sales_order' || (spec.task === 'report' && spec.metrics?.includes('sales_order_count')) || spec.intent === 'GET_PENDING_ORDERS') {
    const isLargest = spec.sort?.field === 'value' || spec.sort?.field === 'total' || spec.sort?.field === 'largest' || /\b(largest|highest|biggest|value)\b/i.test(spec.rawQuery || '');
    const isOverdue = Boolean(spec.filters?.overdue || /\b(overdue)\b/i.test(spec.rawQuery || ''));

    const pendingResult = await handlePendingOrders({
      customerCode: spec.entityRef && /^[cC]\d/i.test(spec.entityRef) ? spec.entityRef : null,
      customerName: spec.entityRef && !/^[cC]\d/i.test(spec.entityRef) && spec.entity !== 'employee' ? spec.entityRef : null,
      employeeId: (spec.entity === 'employee' || spec.resolvedEntityType === 'employee') ? spec.resolvedId : null,
      employeeName: spec.employeeName || (spec.entity === 'employee' ? spec.entityRef : null),
      searchRef: spec.entityRef || null,
      sortBy: isLargest ? 'value' : 'date',
      overdue: isOverdue,
      rawQuery: spec.rawQuery || '',
      page: context.page || spec.page || 1,
      pageSize: context.pageSize || spec.pageSize || 10,
      exportAll: Boolean(context.exportAll || spec.exportAll)
    }, context);

    return {
      ...pendingResult,
      spec: {
        task: 'report',
        intent: 'GET_PENDING_ORDERS',
        entity: 'sales_order',
        entityType: 'sales_order',
        entityRef: spec.entityRef || null,
        employeeName: spec.employeeName || (spec.entity === 'employee' ? spec.entityRef : null),
        sort: spec.sort || (isLargest ? { field: 'value' } : { field: 'date' }),
        filters: {
          status: 'Open',
          ...(isOverdue ? { overdue: true } : {}),
          ...(spec.filters || {})
        },
        rawQuery: spec.rawQuery || ''
      }
    };
  }

  // Pending / Open / Overdue Purchase Orders
  if ((spec.entity === 'purchase_order' && (spec.task === 'report' || spec.filters?.status === 'Open' || (spec.metrics && (spec.metrics.includes('purchase_order_pending_total') || spec.metrics.includes('purchase_order_total'))))) || spec.intent === 'GET_PENDING_PURCHASE_ORDERS') {
    const isLargest = spec.sort?.field === 'value' || spec.sort?.field === 'total' || spec.sort?.field === 'largest' || /\b(largest|highest|biggest|value)\b/i.test(spec.rawQuery || '');
    const isOverdue = Boolean(spec.filters?.overdue || /\boverdue\b/i.test(spec.rawQuery || ''));

    const pendingPoResult = await handlePendingPurchaseOrders({
      vendorName: spec.entityRef && !/^[vV]\d/i.test(spec.entityRef) ? spec.entityRef : null,
      customerCode: spec.entityRef && /^[vV]\d/i.test(spec.entityRef) ? spec.entityRef : null,
      sortBy: isLargest ? 'value' : (isOverdue ? 'due_date' : 'date'),
      overdue: isOverdue,
      rawQuery: spec.rawQuery || '',
      page: context.page || spec.page || 1,
      pageSize: context.pageSize || spec.pageSize || 10,
      exportAll: Boolean(context.exportAll || spec.exportAll)
    }, context);

    return {
      ...pendingPoResult,
      spec: {
        task: 'report',
        intent: 'GET_PENDING_PURCHASE_ORDERS',
        entity: 'purchase_order',
        entityType: 'purchase_order',
        entityRef: spec.entityRef || null,
        sort: spec.sort || (isLargest ? { field: 'value' } : { field: 'date' }),
        filters: {
          status: 'Open',
          ...(isOverdue ? { overdue: true } : {}),
          ...(spec.filters || {})
        },
        rawQuery: spec.rawQuery || ''
      }
    };
  }


  // Friendly error for unsupported combination (Issue 8: Never show internal specification wording)
  const entityLabel = spec.entity ? spec.entity.replace(/_/g, ' ') : 'this entity';
  const metricLabel = (spec.metrics && spec.metrics.length > 0) ? spec.metrics[0].replace(/_/g, ' ') : 'that information';

  // Find supported metrics for this entity from semantic layer
  const supportedMetrics = Object.entries(metrics)
    .filter(([key, def]) => {
      if (def.entity === spec.entity) return true;
      if (spec.entity === 'customer' && (key.startsWith('customer_') || key.startsWith('sales_'))) return true;
      if (spec.entity === 'vendor' && (key.startsWith('vendor_') || key.startsWith('supplier_') || key.startsWith('purchase_'))) return true;
      if (spec.entity === 'employee' && (key.startsWith('employee_') || key.startsWith('sales_'))) return true;
      if (spec.entity === 'item' && (key.startsWith('stock_') || key.startsWith('item_'))) return true;
      return false;
    })
    .map(([key, def]) => def.synonyms?.[0] || key.replace(/_/g, ' '));

  const listText = supportedMetrics.length > 0
    ? supportedMetrics.slice(0, 5).join(', ')
    : 'account balance, aging, sales history';

  return {
    reply: `I can't show ${metricLabel} for ${entityLabel} yet. For ${entityLabel} I can show: ${listText}.`,
    intent: 'FALLBACK',
    needsClarification: false
  };
}

module.exports = {
  compileAndExecuteSpec,
  resolveRequiredPermissions,
  resolveRequiredScreens
};
