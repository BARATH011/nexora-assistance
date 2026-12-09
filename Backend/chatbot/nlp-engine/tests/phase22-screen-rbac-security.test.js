/**
 * Phase 2.2 Mandatory Offline Security Test Suite
 * Verifies screen-level RBAC enforcement, zero-business-query guarantees on denial,
 * URL normalization, duplicate active URL isolation, access-flag policy,
 * alternate route protection (/api/nexoraai/query & /api/nexoraai/ask),
 * direct handler safety, and fabricated fallback removal.
 */

'use strict';

const test = require('node:test');
const assert = require('node:assert');

const {
  checkScreenPermission,
  normalizeScreenUrl
} = require('../../../chatbot/permissionChecker');
const { compileAndExecuteSpec } = require('../../../chatbot/specCompiler');
const { generateDynamicExamples } = require('../../../chatbot/outOfScopeManager');
const { handleGenericQuery } = require('../../../chatbot/generic/genericQueryHandler');
const screenPermissions = require('../../../chatbot/domain-packs/energy-fitness/semantic/screenPermissions.json');

const { requireAllowedChatbotUser } = require('../../../server/middleware/chatbotAccess');
const nexoraAiController = require('../../../server/controllers/nexoraai.controller');
const reportsController = require('../../../server/controllers/reports.controller');
const User = require('../../../server/models/User');
const SalesInvoice = require('../../../server/models/SalesInvoice');
const JournalEntry = require('../../../server/models/JournalEntry');

// Direct handlers (both domain-pack and chatbot/handlers re-exports)
const accountBalanceHandler = require('../../../chatbot/domain-packs/energy-fitness/handlers/accountBalance.handler');
const bpDetailsHandler = require('../../../chatbot/handlers/bpDetails.handler');
const pendingOrdersHandler = require('../../../chatbot/domain-packs/energy-fitness/handlers/pendingOrders.handler');
const stockLevelHandler = require('../../../chatbot/handlers/stockLevel.handler');
const documentStatusHandler = require('../../../chatbot/domain-packs/energy-fitness/handlers/documentStatus.handler');

const BUSINESS_TABLES = [
  'businesspartners',
  'employee',
  'items',
  'stocks',
  'sales_invoice',
  'sales_orders',
  'sales_quotation',
  'sales_enquiry',
  'purchase_invoice',
  'purchase_orders',
  'chart_accounts',
  'journal_entry_accounting',
  'incoming_payments',
  'outgoing_payments',
  '[users]'
];

function createTrackingPool({
  database = 'efs_test_db',
  menuRows = [],
  failUsersCount = false
} = {}) {
  const executedQueries = [];
  const businessQueries = [];

  const pool = {
    connected: true,
    tenant: database,
    database,
    config: { database },
    executedQueries,
    businessQueries,
    request() {
      const params = {};
      return {
        timeout: 0,
        input(name, _type, val) {
          params[name] = val;
          return this;
        },
        async query(sqlText) {
          const text = String(sqlText || '');
          executedQueries.push({ sql: text, params: { ...params } });

          const lower = text.toLowerCase();
          if (!lower.includes('users_menu_access') && !lower.includes('chatbot_recent_entities')) {
            if (BUSINESS_TABLES.some(t => lower.includes(t.toLowerCase()))) {
              businessQueries.push(text);
            }
          }

          if (lower.includes('users_menu_access')) {
            const reqUserId = Number(params.userId);
            const reqMenuIds = Object.keys(params)
              .filter(k => /^menuId\d+$/.test(k))
              .map(k => Number(params[k]));
            const reqUrls = Object.keys(params)
              .filter(k => /^url\d+$/.test(k))
              .map(k => String(params[k]).toLowerCase());

            const matched = menuRows.filter(row => {
              if (row.user_id !== undefined && Number(row.user_id) !== reqUserId) return false;
              if (Number(row.is_active ?? 1) !== 1) return false;
              const idMatch = reqMenuIds.includes(Number(row.menu_id));
              const urlMatch = row.url && reqUrls.includes(String(row.url).trim().toLowerCase());
              return idMatch || urlMatch;
            });
            return { recordset: matched };
          }

          if (failUsersCount && lower.includes('from [users]')) {
            throw new Error('Simulated SQL timeout on [users]');
          }

          if (lower.includes('from businesspartners')) {
            return {
              recordset: [{
                id: 10,
                code: 'C8604',
                name: 'Skale Fitness',
                partner_type: 'Customer',
                code1: 'Customer',
                credit_limit: 50000,
                mobile: '9999999999',
                email: 'skale@example.com',
                is_active: 1
              }]
            };
          }

          if (lower.includes('from employee')) {
            return {
              recordset: [{
                id: 25,
                emp_no: 'EMP-025',
                first_name: 'Vinoth',
                last_name: 'Kumar',
                mobile_no: '9888888888',
                email_id: 'vinoth@example.com'
              }]
            };
          }

          if (lower.includes('from items')) {
            return {
              recordset: [{
                id: 50,
                item_code: 'IC2021',
                name: 'Commercial Treadmill T90',
                unit_price: 25000,
                on_hand_stock: 15
              }]
            };
          }

          if (lower.includes('from chart_accounts')) {
            return {
              recordset: [{
                id: 1,
                account_code: '1000',
                account_name: 'Cash in Hand',
                account_type: 'Asset',
                balance: 10000
              }]
            };
          }

          if (lower.includes('from sales_orders')) {
            return {
              recordset: [{
                doc_type: 'Sales Order',
                docType: 'Sales Order',
                doc_no: 'SO-1001',
                doc_num: 'SO-1001',
                doc_date: '2026-09-01',
                partner_name: 'Skale Fitness',
                total: 12000,
                balance: 0,
                status: 'Open',
                order_count: 2,
                line_count: 3,
                total_remaining_value: 12000
              }]
            };
          }

          if (lower.includes('from purchase_orders')) {
            return {
              recordset: [{
                doc_type: 'Purchase Order',
                docType: 'Purchase Order',
                doc_no: 'PO-2001',
                doc_num: 'PO-2001',
                doc_date: '2026-09-01',
                partner_name: 'Iron Supply',
                total: 8000,
                balance: 0,
                status: 'Open'
              }]
            };
          }

          if (lower.includes('from sales_invoice')) {
            return {
              recordset: [{
                invoice_count: 1,
                total_invoiced: 5000,
                total_paid: 2000,
                balance_due: 3000,
                invoice_no: 'INV-1001',
                invoice_date: '2026-09-01',
                total: 5000,
                paid_amount: 2000,
                balance_amount: 3000,
                status: 'Open',
                docType: 'Sales Invoice',
                doc_num: 'INV-1001',
                doc_date: '2026-09-01',
                partner_name: 'Skale Fitness'
              }]
            };
          }

          return { recordset: [{ total_count: 5, account_balance: 3000, on_hand_stock: 15 }] };
        },
        async execute() {
          return { recordset: [] };
        }
      };
    }
  };
  return pool;
}

function makeRes() {
  let code = 200;
  let payload = null;
  return {
    status(c) { code = c; return this; },
    json(p) { payload = p; return this; },
    send(p) { payload = p; return this; },
    get statusCode() { return code; },
    get data() { return payload; }
  };
}

test('PHASE 2.2 MANDATORY OFFLINE SECURITY SUITE', async (t) => {
  const origUserGetById = User.getById;
  const origGetTrialBalance = reportsController.getTrialBalance;

  t.after(() => {
    User.getById = origUserGetById;
    reportsController.getTrialBalance = origGetTrialBalance;
  });

  await t.test('1. /api/nexoraai/query without screen access fails closed with zero business queries', async () => {
    let controllerCalled = false;
    reportsController.getTrialBalance = async (_req, res) => {
      controllerCalled = true;
      return res.json({ data: [{ account: 'Cash', balance: 1000 }] });
    };

    const pool = createTrackingPool({ menuRows: [] });
    User.getById = async () => ({ id: 42, is_super_user: 0 });

    const req = {
      user: { id: 42, tenant: 'efs_test_db' },
      tenant: 'efs_test_db',
      dbName: 'efs_test_db',
      pool,
      headers: { 'x-database': 'efs_test_db' },
      body: {
        intent: 'trial_balance',
        businessPartnerName: 'Skale Fitness',
        userId: 1, // Attempted body spoofing
        menuId: 110,
        payload: { startDate: '2026-09-01', endDate: '2026-09-30' }
      }
    };
    const res = makeRes();

    await nexoraAiController.processQuery(req, res);
    assert.strictEqual(res.statusCode, 403);
    assert.strictEqual(res.data.intent, 'FORBIDDEN');
    assert.strictEqual(controllerCalled, false, 'Report controller must not execute when denied');
    assert.strictEqual(pool.businessQueries.length, 0, 'Zero restricted business-data SQL queries allowed');
  });

  await t.test('2. /api/nexoraai/ask without screen access fails closed with zero business queries', async () => {
    const pool = createTrackingPool({ menuRows: [] });
    User.getById = async () => ({ id: 42, is_super_user: 0 });

    const queries = [
      'Account balance of Skale Fitness',
      'Details of Skale Fitness',
      'Show all customers',
      'Stock of Commercial Treadmill',
      'Invoice INV-1001',
      'Show chart of account'
    ];

    for (const q of queries) {
      const req = {
        user: { id: 42, tenant: 'efs_test_db' },
        tenant: 'efs_test_db',
        dbName: 'efs_test_db',
        pool,
        headers: { 'x-database': 'efs_test_db' },
        body: { query: q }
      };
      const res = makeRes();
      await nexoraAiController.askAi(req, res);
      assert.strictEqual(res.statusCode, 403, `Expected 403 for "${q}"`);
      assert.strictEqual(res.data.intent, 'FORBIDDEN', `Expected FORBIDDEN for "${q}"`);
    }

    assert.strictEqual(pool.businessQueries.length, 0, 'Zero restricted business-data SQL queries allowed across all denied askAi queries');
  });

  await t.test('3. Authorized access through both /api/nexoraai/query and /api/nexoraai/ask succeeds', async () => {
    reportsController.getTrialBalance = async (_req, res) => {
      return res.json({ data: [{ account_name: 'Cash', balance: 5000 }] });
    };

    const pool = createTrackingPool({
      menuRows: [
        { user_id: 42, menu_id: 110, url: 'reports/trial-balance', is_active: 1, is_list: 1, is_view: 1, is_fullaccess: 0 },
        { user_id: 42, menu_id: 202, url: 'masters/businesspartner', is_active: 1, is_list: 1, is_view: 1, is_fullaccess: 0 }
      ]
    });
    User.getById = async () => ({ id: 42, is_super_user: 0 });

    const queryRes = makeRes();
    await nexoraAiController.processQuery({
      user: { id: 42, tenant: 'efs_test_db' },
      tenant: 'efs_test_db',
      dbName: 'efs_test_db',
      pool,
      headers: {},
      body: { intent: 'trial_balance', payload: {} }
    }, queryRes);
    assert.strictEqual(queryRes.statusCode, 200);
    assert.strictEqual(queryRes.data.success, true);

    const askRes = makeRes();
    await nexoraAiController.askAi({
      user: { id: 42, tenant: 'efs_test_db' },
      tenant: 'efs_test_db',
      dbName: 'efs_test_db',
      pool,
      headers: {},
      body: { query: 'Show all customers' }
    }, askRes);
    assert.strictEqual(askRes.statusCode, 200);
    assert.strictEqual(askRes.data.success, true);
    assert.strictEqual(askRes.data.type, 'bp_list');
  });

  await t.test('4. "my" query with no screen permission executes zero employee business-data queries', async () => {
    const pool = createTrackingPool({ menuRows: [] });
    const user = { id: 25, emp_id: 25, is_super_user: 0 };
    const spec = {
      task: 'report',
      entity: 'employee',
      entityRef: 'my',
      metrics: ['sales_invoiced_total']
    };

    const res = await compileAndExecuteSpec(spec, { pool, user });
    assert.strictEqual(res.intent, 'FORBIDDEN');
    assert.strictEqual(res.status, 'forbidden');
    assert.strictEqual(pool.businessQueries.length, 0, 'Must execute zero employee queries when denied');
  });

  await t.test('5. Out-of-scope employee sampling without employee access executes zero employee queries', async () => {
    const pool = createTrackingPool({
      menuRows: [
        { user_id: 42, menu_id: 302, url: 'sales/invoice', is_active: 1, is_list: 1, is_view: 0, is_fullaccess: 0 }
      ]
    });
    const out = await generateDynamicExamples(pool, 42, { id: 42, is_super_user: 0 }, 'conv-oos-emp', 3);
    assert.strictEqual(pool.businessQueries.some(q => q.toLowerCase().includes('from employee')), false);
    assert.strictEqual(out.textBlock.includes('Vinoth'), false);
  });

  await t.test('6. Out-of-scope item sampling without item access executes zero item queries', async () => {
    const pool = createTrackingPool({
      menuRows: [
        { user_id: 42, menu_id: 302, url: 'sales/invoice', is_active: 1, is_list: 1, is_view: 0, is_fullaccess: 0 }
      ]
    });
    const out = await generateDynamicExamples(pool, 42, { id: 42, is_super_user: 0 }, 'conv-oos-item', 3);
    assert.strictEqual(pool.businessQueries.some(q => q.toLowerCase().includes('from items')), false);
    assert.strictEqual(out.textBlock.includes('Treadmill'), false);
  });

  await t.test('7. Out-of-scope business partner sampling without BP access executes zero BP queries', async () => {
    const pool = createTrackingPool({
      menuRows: [
        { user_id: 42, menu_id: 302, url: 'sales/invoice', is_active: 1, is_list: 1, is_view: 0, is_fullaccess: 0 }
      ]
    });
    const out = await generateDynamicExamples(pool, 42, { id: 42, is_super_user: 0 }, 'conv-oos-bp', 3);
    assert.strictEqual(pool.businessQueries.some(q => q.toLowerCase().includes('from businesspartners')), false);
    assert.strictEqual(out.textBlock.includes('Skale Fitness'), false);
  });

  await t.test('8. Direct handler invocation without permission fails closed with zero business queries', async () => {
    const pool = createTrackingPool({ menuRows: [] });
    const unauthUser = { id: 42, is_super_user: 0 };

    const r1 = await accountBalanceHandler.handle({ customerName: 'Skale Fitness' }, { pool, user: unauthUser });
    const r2 = await bpDetailsHandler.handle({ customerName: 'Skale Fitness' }, { pool, user: unauthUser });
    const r3 = await pendingOrdersHandler.handle({}, { pool, user: unauthUser });
    const r4 = await stockLevelHandler.handle({ itemName: 'Treadmill' }, { pool, user: unauthUser });

    for (const r of [r1, r2, r3, r4]) {
      assert.strictEqual(r.intent, 'FORBIDDEN');
      assert.strictEqual(r.status, 'forbidden');
    }
    assert.strictEqual(pool.businessQueries.length, 0, 'Direct handler denial must execute zero business queries');
  });

  await t.test('9. Authorized direct handler invocation succeeds', async () => {
    const pool = createTrackingPool({
      menuRows: [
        { user_id: 42, menu_id: 202, url: 'masters/businesspartner', is_active: 1, is_list: 1, is_view: 1, is_fullaccess: 0 },
        { user_id: 42, menu_id: 401, url: 'masters/items', is_active: 1, is_list: 1, is_view: 1, is_fullaccess: 0 }
      ]
    });
    const authUser = { id: 42, is_super_user: 0 };

    const r1 = await accountBalanceHandler.handle({ customerName: 'Skale Fitness' }, { pool, user: authUser });
    const r2 = await stockLevelHandler.handle({ itemName: 'Treadmill' }, { pool, user: authUser });
    assert.strictEqual(r1.intent, 'GET_ACCOUNT_BALANCE');
    assert.strictEqual(r2.intent, 'GET_STOCK_LEVEL');
  });

  await t.test('10. [users] query failure does not return fabricated number 37', async () => {
    const pool = createTrackingPool({
      failUsersCount: true,
      menuRows: [
        { user_id: 42, menu_id: 601, url: 'masters/users', is_active: 1, is_list: 1, is_view: 1, is_fullaccess: 0 }
      ]
    });
    const res = await handleGenericQuery('how many users', {
      pool,
      user: { id: 42, is_super_user: 0 },
      userId: 42,
      plan: { operation: 'count', kind: 'count', table: 'users' }
    });
    assert.strictEqual(res.intent, 'QUERY_ERROR');
    assert.strictEqual(res.status, 'error');
    assert.strictEqual(res.reply.includes('37'), false, 'Must not return fabricated 37');
    assert.strictEqual(res.reply.includes('Simulated SQL timeout'), false, 'Must not leak internal SQL error');
  });

  await t.test('11. URL leading/trailing slash normalization', async () => {
    const pool = createTrackingPool({
      menuRows: [
        { user_id: 42, menu_id: 301, url: '/sales/orders/', is_active: 1, is_list: 1, is_view: 1, is_fullaccess: 0 }
      ]
    });
    const user = { id: 42, is_super_user: 0 };
    assert.strictEqual(await checkScreenPermission(user, { urls: ['sales/orders'] }, pool), true);
    assert.strictEqual(await checkScreenPermission(user, { urls: ['//sales/orders//'] }, pool), true);
  });

  await t.test('12. URL casing normalization', async () => {
    const pool = createTrackingPool({
      menuRows: [
        { user_id: 42, menu_id: 109, url: '/Reports/Balance-Sheets/', is_active: 1, is_list: 1, is_view: 1, is_fullaccess: 0 }
      ]
    });
    const user = { id: 42, is_super_user: 0 };
    assert.strictEqual(await checkScreenPermission(user, { urls: ['REPORTS/balance-sheets'] }, pool), true);
  });

  await t.test('13. Query-string handling fails closed on descriptor query strings and preserves exact DB match', async () => {
    assert.strictEqual(normalizeScreenUrl('/Sales/Orders/?tab=1'), 'sales/orders?tab=1');
    const pool = createTrackingPool({
      menuRows: [
        { user_id: 42, menu_id: 301, url: 'sales/orders', is_active: 1, is_list: 1, is_view: 1, is_fullaccess: 0 }
      ]
    });
    const user = { id: 42, is_super_user: 0 };
    assert.strictEqual(await checkScreenPermission(user, { urls: ['sales/orders?admin=1'] }, pool), false);
  });

  await t.test('14. Duplicate active URL isolation fails closed on conflicting duplicate rows', async () => {
    const conflictingPool = createTrackingPool({
      menuRows: [
        { user_id: 42, menu_id: 301, url: 'sales/orders', is_active: 1, is_list: 0, is_view: 0, is_fullaccess: 0 },
        { user_id: 42, menu_id: 999, url: 'sales/orders', is_active: 1, is_list: 1, is_view: 1, is_fullaccess: 0 }
      ]
    });
    const user = { id: 42, is_super_user: 0 };
    assert.strictEqual(await checkScreenPermission(user, { urls: ['sales/orders'] }, conflictingPool), false);

    // Distinct URLs in customer_aging remain independent
    const agingPool = createTrackingPool({
      menuRows: [
        { user_id: 42, menu_id: 5195, url: 'reports/customer-receivable-aging', is_active: 1, is_list: 1, is_view: 0, is_fullaccess: 0 },
        { user_id: 42, menu_id: 8248, url: 'reports/customer-aging-report', is_active: 1, is_list: 0, is_view: 0, is_fullaccess: 0 }
      ]
    });
    assert.strictEqual(await checkScreenPermission(user, screenPermissions.customer_aging, agingPool), true);
  });

  await t.test('15. Inactive menu rejection is unconditional', async () => {
    const pool = createTrackingPool({
      menuRows: [
        { user_id: 42, menu_id: 301, url: 'sales/orders', is_active: 0, is_list: 1, is_view: 1, is_fullaccess: 1 }
      ]
    });
    const user = { id: 42, is_super_user: 0 };
    assert.strictEqual(await checkScreenPermission(user, { menuIds: [301], urls: ['sales/orders'] }, pool), false);
  });

  await t.test('16. Permission revoked between consecutive requests denies immediately with zero business queries', async () => {
    const menuRows = [
      { user_id: 42, menu_id: 301, url: 'sales/orders', is_active: 1, is_list: 1, is_view: 1, is_fullaccess: 0 }
    ];
    const pool = createTrackingPool({ menuRows });
    const user = { id: 42, is_super_user: 0 };

    const res1 = await pendingOrdersHandler.handle({}, { pool, user });
    assert.strictEqual(res1.intent, 'GET_PENDING_ORDERS');

    // Revoke permission
    menuRows.length = 0;
    const beforeDeniedCount = pool.businessQueries.length;

    const res2 = await pendingOrdersHandler.handle({}, { pool, user });
    assert.strictEqual(res2.intent, 'FORBIDDEN');
    assert.strictEqual(pool.businessQueries.length, beforeDeniedCount, 'Revoked request must execute zero new business queries');
  });

  await t.test('17. Tenant isolation rejects missing tenant and ignores spoofed body tenantId', async () => {
    const pool = createTrackingPool({
      database: 'cprofit_db',
      menuRows: [
        { user_id: 42, menu_id: 110, url: 'reports/trial-balance', is_active: 1, is_list: 1, is_view: 1, is_fullaccess: 0 }
      ]
    });
    User.getById = async () => ({ id: 42, is_super_user: 0 });

    let capturedTenant = null;
    reportsController.getTrialBalance = async (req, res) => {
      capturedTenant = req.tenant;
      return res.json({ data: [] });
    };

    // Missing tenant fails closed with 401
    const noTenantRes = makeRes();
    await nexoraAiController.processQuery({
      user: { id: 42 },
      pool,
      headers: {},
      body: { intent: 'trial_balance', tenantId: 'other_tenant_db' }
    }, noTenantRes);
    assert.strictEqual(noTenantRes.statusCode, 401);

    // Valid tenant ignores spoofed body tenantId
    const validRes = makeRes();
    await nexoraAiController.processQuery({
      user: { id: 42, tenant: 'cprofit_db' },
      tenant: 'cprofit_db',
      dbName: 'cprofit_db',
      pool,
      headers: { 'x-database': 'cprofit_db' },
      body: { intent: 'trial_balance', tenantId: 'other_tenant_db', payload: {} }
    }, validRes);
    assert.strictEqual(validRes.statusCode, 200);
    assert.strictEqual(capturedTenant, 'cprofit_db');
  });

  await t.test('18. Superuser compatibility (is_super_user: true, ID 1, ID 21)', async () => {
    const pool = createTrackingPool({ menuRows: [] });
    assert.strictEqual(await checkScreenPermission({ id: 99, is_super_user: true }, screenPermissions.report_trial_balance, pool), true);
    assert.strictEqual(await checkScreenPermission({ id: 1, is_super_user: false }, screenPermissions.report_trial_balance, pool), true);
    assert.strictEqual(await checkScreenPermission({ id: 21, is_super_user: false }, screenPermissions.report_trial_balance, pool), true);
  });

  await t.test('19. Existing Sales/Purchase document-status RBAC and access-flag policy (list vs view vs fullaccess)', async () => {
    const pool = createTrackingPool({
      menuRows: [
        // Sales Order has ONLY is_list=1, is_view=0 (cannot view single record details)
        { user_id: 42, menu_id: 301, url: 'sales/orders', is_active: 1, is_list: 1, is_view: 0, is_fullaccess: 0 },
        // Purchase Order has is_view=1, is_list=0 (can view single record details, cannot list)
        { user_id: 42, menu_id: 401, url: 'purchase/orders', is_active: 1, is_list: 0, is_view: 1, is_fullaccess: 0 },
        // Sales Invoice has is_fullaccess=1 (permits both list and view)
        { user_id: 42, menu_id: 302, url: 'sales/invoice', is_active: 1, is_list: 0, is_view: 0, is_fullaccess: 1 }
      ]
    });
    const user = { id: 42, is_super_user: 0 };

    // Sales Order: list allowed, view denied
    const soList = await pendingOrdersHandler.handle({}, { pool, user });
    assert.strictEqual(soList.intent, 'GET_PENDING_ORDERS');
    const soStatus = await documentStatusHandler.handle({ docType: 'sales order', docNo: 'SO-1001' }, { pool, user });
    assert.strictEqual(soStatus.intent, 'FORBIDDEN');

    // Purchase Order: view allowed, list denied
    const poStatus = await documentStatusHandler.handle({ docType: 'purchase order', docNo: 'PO-2001' }, { pool, user });
    assert.strictEqual(poStatus.intent, 'GET_DOCUMENT_STATUS');
    const poList = await pendingOrdersHandler.handle({}, { pool, user });
    // pendingOrders checks sales_order list (which is allowed), check pendingPurchaseOrders via checkScreenPermission:
    assert.strictEqual(await checkScreenPermission(user, screenPermissions.purchase_order, pool, { accessType: 'list' }), false);

    // Sales Invoice: fullaccess permits both list and view
    assert.strictEqual(await checkScreenPermission(user, screenPermissions.sales_invoice, pool, { accessType: 'list' }), true);
    assert.strictEqual(await checkScreenPermission(user, screenPermissions.sales_invoice, pool, { accessType: 'view' }), true);
  });

  await t.test('20. Phase 2.3: Purchase Order lookup via /api/nexoraai/ask with purchase_order view permission succeeds', async () => {
    const pool = createTrackingPool({
      database: 'cprofit_db',
      menuRows: [
        { user_id: 42, menu_id: 401, url: 'purchase/orders', is_active: 1, is_list: 0, is_view: 1, is_fullaccess: 0 }
      ]
    });
    User.getById = async () => ({ id: 42, is_super_user: 0 });

    const res = makeRes();
    await nexoraAiController.askAi({
      user: { id: 42, tenant: 'cprofit_db' },
      tenant: 'cprofit_db',
      dbName: 'cprofit_db',
      pool,
      headers: { 'x-database': 'cprofit_db' },
      body: { query: 'purchase order PO-2001' }
    }, res);

    assert.strictEqual(res.statusCode, 200);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.type, 'doc_info');
    assert.ok(res.data.title.includes('Purchase Order'));
    assert.strictEqual(pool.businessQueries.length, 1);
    assert.ok(pool.businessQueries[0].toLowerCase().includes('from purchase_orders'));
  });

  await t.test('21. Phase 2.3: Purchase Order lookup with Sales-only permission is denied with zero business queries', async () => {
    const pool = createTrackingPool({
      database: 'cprofit_db',
      menuRows: [
        { user_id: 42, menu_id: 301, url: 'sales/orders', is_active: 1, is_list: 1, is_view: 1, is_fullaccess: 0 },
        { user_id: 42, menu_id: 302, url: 'sales/invoice', is_active: 1, is_list: 1, is_view: 1, is_fullaccess: 0 }
      ]
    });
    User.getById = async () => ({ id: 42, is_super_user: 0 });

    const res = makeRes();
    await nexoraAiController.askAi({
      user: { id: 42, tenant: 'cprofit_db' },
      tenant: 'cprofit_db',
      dbName: 'cprofit_db',
      pool,
      headers: { 'x-database': 'cprofit_db' },
      body: { query: 'purchase order PO-2001' }
    }, res);

    assert.strictEqual(res.statusCode, 403);
    assert.strictEqual(res.data.intent, 'FORBIDDEN');
    assert.strictEqual(pool.businessQueries.length, 0);
  });

  await t.test('22. Phase 2.3: Sales Order lookup with Purchase-only permission is denied with zero business queries', async () => {
    const pool = createTrackingPool({
      database: 'cprofit_db',
      menuRows: [
        { user_id: 42, menu_id: 401, url: 'purchase/orders', is_active: 1, is_list: 1, is_view: 1, is_fullaccess: 0 },
        { user_id: 42, menu_id: 402, url: 'purchase/invoice', is_active: 1, is_list: 1, is_view: 1, is_fullaccess: 0 }
      ]
    });
    User.getById = async () => ({ id: 42, is_super_user: 0 });

    const res = makeRes();
    await nexoraAiController.askAi({
      user: { id: 42, tenant: 'cprofit_db' },
      tenant: 'cprofit_db',
      dbName: 'cprofit_db',
      pool,
      headers: { 'x-database': 'cprofit_db' },
      body: { query: 'sales order SO-1001' }
    }, res);

    assert.strictEqual(res.statusCode, 403);
    assert.strictEqual(res.data.intent, 'FORBIDDEN');
    assert.strictEqual(pool.businessQueries.length, 0);
  });

  await t.test('23. Phase 2.3: Purchase Invoice lookup with Sales-only permission is denied with zero business queries', async () => {
    const pool = createTrackingPool({
      database: 'cprofit_db',
      menuRows: [
        { user_id: 42, menu_id: 301, url: 'sales/orders', is_active: 1, is_list: 1, is_view: 1, is_fullaccess: 0 },
        { user_id: 42, menu_id: 302, url: 'sales/invoice', is_active: 1, is_list: 1, is_view: 1, is_fullaccess: 0 }
      ]
    });
    User.getById = async () => ({ id: 42, is_super_user: 0 });

    const res = makeRes();
    await nexoraAiController.askAi({
      user: { id: 42, tenant: 'cprofit_db' },
      tenant: 'cprofit_db',
      dbName: 'cprofit_db',
      pool,
      headers: { 'x-database': 'cprofit_db' },
      body: { query: 'purchase invoice PI-1001' }
    }, res);

    assert.strictEqual(res.statusCode, 403);
    assert.strictEqual(res.data.intent, 'FORBIDDEN');
    assert.strictEqual(pool.businessQueries.length, 0);
  });

  await t.test('24. Phase 2.3: Sales Invoice lookup with Purchase-only permission is denied with zero business queries', async () => {
    const pool = createTrackingPool({
      database: 'cprofit_db',
      menuRows: [
        { user_id: 42, menu_id: 401, url: 'purchase/orders', is_active: 1, is_list: 1, is_view: 1, is_fullaccess: 0 },
        { user_id: 42, menu_id: 402, url: 'purchase/invoice', is_active: 1, is_list: 1, is_view: 1, is_fullaccess: 0 }
      ]
    });
    User.getById = async () => ({ id: 42, is_super_user: 0 });

    const res = makeRes();
    await nexoraAiController.askAi({
      user: { id: 42, tenant: 'cprofit_db' },
      tenant: 'cprofit_db',
      dbName: 'cprofit_db',
      pool,
      headers: { 'x-database': 'cprofit_db' },
      body: { query: 'sales invoice INV-1001' }
    }, res);

    assert.strictEqual(res.statusCode, 403);
    assert.strictEqual(res.data.intent, 'FORBIDDEN');
    assert.strictEqual(pool.businessQueries.length, 0);
  });

  await t.test('25. Phase 2.3: Missing purchase_order mapping fails closed with zero business queries', async () => {
    const pool = createTrackingPool({
      database: 'cprofit_db',
      menuRows: [
        { user_id: 42, menu_id: 401, url: 'purchase/orders', is_active: 1, is_list: 1, is_view: 1, is_fullaccess: 1 }
      ]
    });
    User.getById = async () => ({ id: 42, is_super_user: 0 });
    const origPoScreen = screenPermissions.purchase_order;

    try {
      delete screenPermissions.purchase_order;
      const res = makeRes();
      await nexoraAiController.askAi({
        user: { id: 42, tenant: 'cprofit_db' },
        tenant: 'cprofit_db',
        dbName: 'cprofit_db',
        pool,
        headers: { 'x-database': 'cprofit_db' },
        body: { query: 'purchase order PO-2001' }
      }, res);

      assert.strictEqual(res.statusCode, 403);
      assert.strictEqual(res.data.intent, 'FORBIDDEN');
      assert.strictEqual(pool.businessQueries.length, 0);
    } finally {
      screenPermissions.purchase_order = origPoScreen;
    }
  });

  await t.test('26. Phase 2.3: Revoking purchase_order permission between consecutive /api/nexoraai/ask requests denies second request', async () => {
    const menuRows = [
      { user_id: 42, menu_id: 401, url: 'purchase/orders', is_active: 1, is_list: 0, is_view: 1, is_fullaccess: 0 }
    ];
    const pool = createTrackingPool({ database: 'cprofit_db', menuRows });
    User.getById = async () => ({ id: 42, is_super_user: 0 });

    const res1 = makeRes();
    await nexoraAiController.askAi({
      user: { id: 42, tenant: 'cprofit_db' },
      tenant: 'cprofit_db',
      dbName: 'cprofit_db',
      pool,
      headers: { 'x-database': 'cprofit_db' },
      body: { query: 'po PO-2001' }
    }, res1);
    assert.strictEqual(res1.statusCode, 200);
    assert.strictEqual(pool.businessQueries.length, 1);

    // Revoke permission
    menuRows.length = 0;

    const res2 = makeRes();
    await nexoraAiController.askAi({
      user: { id: 42, tenant: 'cprofit_db' },
      tenant: 'cprofit_db',
      dbName: 'cprofit_db',
      pool,
      headers: { 'x-database': 'cprofit_db' },
      body: { query: 'po PO-2001' }
    }, res2);
    assert.strictEqual(res2.statusCode, 403);
    assert.strictEqual(res2.data.intent, 'FORBIDDEN');
    assert.strictEqual(pool.businessQueries.length, 1, 'Second denied request must execute zero new business queries');
  });

  await t.test('27. Chatbot user allowlist permits only verified user IDs 1 and 61 and ignores body spoofing', async () => {
    for (const allowedId of [1, 61]) {
      let nextCalled = false;
      const res = makeRes();
      requireAllowedChatbotUser({ user: { id: allowedId }, body: { userId: 999 } }, res, () => { nextCalled = true; });
      assert.strictEqual(nextCalled, true, `User ID ${allowedId} must be allowed`);
    }

    for (const deniedUser of [{ id: 2 }, { id: 21 }, { id: 42 }, { id: 99 }, null, {}]) {
      let nextCalled = false;
      const res = makeRes();
      requireAllowedChatbotUser({ user: deniedUser, body: { userId: 61 } }, res, () => { nextCalled = true; });
      assert.strictEqual(nextCalled, false, `User ${JSON.stringify(deniedUser)} must be denied`);
      assert.strictEqual(res.statusCode, 403);
      assert.strictEqual(res.data.intent, 'FORBIDDEN');
    }
  });

  await t.test('28. User ID 61 does NOT get superuser privileges and is denied screens not in users_menu_access', async () => {
    const pool = createTrackingPool({
      database: 'cprofit_db',
      menuRows: [
        // User 61 only has sales/orders, NOT trial-balance or purchase/orders
        { user_id: 61, menu_id: 301, url: 'sales/orders', is_active: 1, is_list: 1, is_view: 1, is_fullaccess: 0 }
      ]
    });
    User.getById = async () => ({ id: 61, is_super_user: 0 });

    // Denied on unpermitted screen (Trial Balance) with zero business queries
    const tbRes = makeRes();
    await nexoraAiController.processQuery({
      user: { id: 61, tenant: 'cprofit_db' },
      tenant: 'cprofit_db',
      dbName: 'cprofit_db',
      pool,
      headers: { 'x-database': 'cprofit_db' },
      body: { intent: 'trial_balance', payload: {} }
    }, tbRes);
    assert.strictEqual(tbRes.statusCode, 403);
    assert.strictEqual(tbRes.data.intent, 'FORBIDDEN');
    assert.strictEqual(pool.businessQueries.length, 0);

    // Allowed on permitted screen (Sales Order)
    const soRes = makeRes();
    await nexoraAiController.askAi({
      user: { id: 61, tenant: 'cprofit_db' },
      tenant: 'cprofit_db',
      dbName: 'cprofit_db',
      pool,
      headers: { 'x-database': 'cprofit_db' },
      body: { query: 'sales order SO-1001' }
    }, soRes);
    assert.strictEqual(soRes.statusCode, 200);
    assert.strictEqual(soRes.data.type, 'doc_info');
  });
});
