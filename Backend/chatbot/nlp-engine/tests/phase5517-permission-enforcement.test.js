/**
 * Phase 5.5.17 Test Suite
 * Backend Security Remediation: Permission Enforcement & Fail-Closed Validation
 */

'use strict';

const assert = require('assert');
const path = require('path');

const { checkUserPermission, checkScreenPermission, normalizeScreenUrl, VALID_ERP_MODULES } = require('../../../chatbot/permissionChecker');
const { resolveRequiredPermissions, compileAndExecuteSpec } = require('../../../chatbot/specCompiler');
const { getPermissions } = require('../../../chatbot/semantic');
const { generateDynamicExamples, handleOutOfScopeMessage } = require('../../../chatbot/outOfScopeManager');
const { executeReport } = require('../../../chatbot/nlu-core/reportRunner');
const energyPack = require('../../../chatbot/domain-packs/energy-fitness');
const SalesInvoice = require('../../../server/models/SalesInvoice');
const JournalEntry = require('../../../server/models/JournalEntry');

// Mock SalesInvoice.getCustomerAging so reports tests execute in pure unit test isolation
SalesInvoice.getCustomerAging = async () => ({
  invoices: [],
  openingBalances: [],
  summary: [{ opening_balance: 10000, debit_amount: 5000, collected_amount: 2000, closing_balance: 13000 }]
});

let passedTests = 0;
let totalTests = 0;

async function runTest(description, testFn) {
  totalTests++;
  try {
    await testFn();
    passedTests++;
    console.log(`  ✓ ${description}`);
  } catch (err) {
    console.error(`  ✗ ${description}`);
    console.error(`    ${err.message}`);
    throw err;
  }
}

/**
 * Creates a controllable mock SQL connection pool
 */
function createMockPool({ allowedModules = [], inactiveScreens = [], shouldThrow = false, customerData = [] } = {}) {
  const allowedSet = new Set(allowedModules.map(m => m.toLowerCase()));
  const inactiveSet = new Set(inactiveScreens.map(u => normalizeScreenUrl(u)));
  const isScreenAllowed = (menuIds, urls) => {
    const idSet = new Set(menuIds.map(Number));
    const urlSet = new Set(urls.map(u => normalizeScreenUrl(u)));
    for (const u of urlSet) {
      if (inactiveSet.has(u)) return null;
    }
    const has = (m) => allowedSet.has(m);

    if (idSet.has(109) || urlSet.has('reports/balance-sheets')) return has('reports') ? { menu_id: 109, url: 'reports/balance-sheets' } : null;
    if (idSet.has(110) || urlSet.has('reports/trial-balance')) return has('reports') ? { menu_id: 110, url: 'reports/trial-balance' } : null;
    if (idSet.has(111) || urlSet.has('reports/profit-loss-statement')) return has('reports') ? { menu_id: 111, url: 'reports/profit-loss-statement' } : null;
    if (idSet.has(5195) || idSet.has(8248) || urlSet.has('reports/customer-receivable-aging') || urlSet.has('reports/customer-aging-report')) {
      return has('reports') ? { menu_id: 5195, url: 'reports/customer-receivable-aging' } : null;
    }
    if (idSet.has(5194) || urlSet.has('reports/general-ledger')) return has('accounts') ? { menu_id: 5194, url: 'reports/general-ledger' } : null;
    if (urlSet.has('masters/chartsaccounts')) return has('accounts') ? { menu_id: 201, url: 'masters/chartsaccounts' } : null;
    if (urlSet.has('masters/businesspartner')) return (has('accounts') && has('sales')) ? { menu_id: 202, url: 'masters/businesspartner' } : null;
    if (urlSet.has('sales/orders')) return has('sales') ? { menu_id: 301, url: 'sales/orders' } : null;
    if (urlSet.has('sales/invoice')) return has('sales') ? { menu_id: 302, url: 'sales/invoice' } : null;
    if (urlSet.has('masters/items')) return has('inventory') ? { menu_id: 401, url: 'masters/items' } : null;
    if (urlSet.has('masters/employees')) return has('hr') ? { menu_id: 501, url: 'masters/employees' } : null;
    return null;
  };

  return {
    request() {
      let currentModule = null;
      let currentUserId = null;
      const menuIds = [];
      const urls = [];
      return {
        input(name, typeOrVal, maybeVal) {
          const val = arguments.length >= 3 ? maybeVal : typeOrVal;
          if (name === 'moduleSearch') {
            currentModule = String(val).replace(/%/g, '').toLowerCase();
          }
          if (name === 'userId') {
            currentUserId = val;
          }
          if (/^menuId_?\d+$/.test(name)) {
            menuIds.push(Number(val));
          }
          if (/^(?:menuUrl_?|url)\d+$/.test(name)) {
            urls.push(String(val));
          }
          return this;
        },
        async query(sqlText) {
          if (shouldThrow) {
            throw new Error('Database query failure: ETIMEOUT or deadlock');
          }
          // Permission lookup
          if (sqlText.includes('users_menu_access')) {
            if (currentModule) {
              if (allowedSet.has(currentModule)) {
                return { recordset: [{ id: 101, is_list: 1, is_view: 1, is_fullaccess: 0 }] };
              }
              return { recordset: [] };
            }
            const matched = isScreenAllowed(menuIds, urls);
            if (matched) {
              return {
                recordset: [{
                  id: 101,
                  is_list: 1,
                  is_view: 1,
                  is_fullaccess: 0,
                  menu_id: matched.menu_id,
                  url: matched.url,
                  is_active: 1
                }]
              };
            }
            return { recordset: [] };
          }
          // Entity lookups
          if (sqlText.includes('FROM businesspartners')) {
            return {
              recordset: customerData.length > 0 ? customerData : [
                { id: 10, name: 'Power Gym Corp', code: 'CUST-001' }
              ]
            };
          }
          if (sqlText.includes('FROM employee')) {
            return {
              recordset: [
                {
                  id: 25,
                  emp_no: 'EMP-025',
                  emp_code: 'EMP-025',
                  first_name: 'Vinoth',
                  last_name: 'Kumar',
                  employee_name: 'Vinoth Kumar',
                  total_sales: 500000,
                  invoice_count: 5
                }
              ]
            };
          }
          if (sqlText.includes('FROM items')) {
            return {
              recordset: [
                { id: 50, name: 'Commercial Treadmill T90' }
              ]
            };
          }
          // Default data queries
          return {
            recordset: [
              {
                employee_name: 'Vinoth Kumar',
                sales_amount: 500000,
                account_balance: 150000,
                total_sales: 500000,
                total_count: 12,
                available_stock: 45
              }
            ]
          };
        }
      };
    }
  };
}

(async () => {
  console.log('======================================================');
  console.log('  STARTING PHASE 5.5.17 PERMISSION ENFORCEMENT TESTS');
  console.log('======================================================');

  const permissionsConfig = getPermissions();

  // ---------------------------------------------------------------------------
  // SUITE 1: Screen-Level Permission Checker Fail-Closed Semantics
  // ---------------------------------------------------------------------------
  console.log('\n--- 1. Screen-Level Permission Checker Fail-Closed Semantics ---');

  const accountsScreen = { menuIds: [5194], urls: ['reports/general-ledger'], label: 'General Ledger' };
  const salesScreen = { menuIds: [301], urls: ['sales/orders'], label: 'Sales Orders' };

  await runTest('1.1 Authorized user with explicit active screen access returns true', async () => {
    const pool = createMockPool({ allowedModules: ['Accounts'] });
    const user = { id: 10, is_super_user: false };
    const result = await checkScreenPermission(user, accountsScreen, pool);
    assert.strictEqual(result, true, 'Explicitly authorized active screen must return true');
  });

  await runTest('1.2 Unauthorized user without assigned screen access returns false (fail-closed)', async () => {
    const pool = createMockPool({ allowedModules: ['Sales'] });
    const user = { id: 10, is_super_user: false };
    const result = await checkScreenPermission(user, accountsScreen, pool);
    assert.strictEqual(result, false, 'Unassigned screen must return false');
    assert.strictEqual(await checkScreenPermission(user, salesScreen, pool), true, 'Assigned Sales screen must return true');
  });

  await runTest('1.3 Missing user context (null/undefined) returns false', async () => {
    const pool = createMockPool({ allowedModules: ['Accounts', 'Sales'] });
    assert.strictEqual(await checkScreenPermission(null, accountsScreen, pool), false);
    assert.strictEqual(await checkScreenPermission(undefined, accountsScreen, pool), false);
    assert.strictEqual(await checkScreenPermission({}, accountsScreen, pool), false);
  });

  await runTest('1.4 Missing or empty screen descriptor returns false', async () => {
    const pool = createMockPool({ allowedModules: ['Accounts'] });
    const user = { id: 10 };
    assert.strictEqual(await checkScreenPermission(user, '', pool), false);
    assert.strictEqual(await checkScreenPermission(user, null, pool), false);
    assert.strictEqual(await checkScreenPermission(user, undefined, pool), false);
    assert.strictEqual(await checkScreenPermission(user, {}, pool), false);
  });

  await runTest('1.5 Inactive menus, unmapped screens, and wildcard descriptors return false', async () => {
    const pool = createMockPool({ allowedModules: ['Accounts', 'Sales'], inactiveScreens: ['reports/general-ledger'] });
    const user = { id: 10 };
    assert.strictEqual(await checkScreenPermission(user, accountsScreen, pool), false, 'Inactive menu must return false');
    assert.strictEqual(await checkScreenPermission(user, { menuIds: [99999], urls: ['unknown/screen'] }, pool), false);
    assert.strictEqual(await checkScreenPermission(user, { urls: ['reports/*'] }, pool), false);
    assert.strictEqual(await checkUserPermission(user, 'UNKNOWN_INVENTED_MODULE', pool), false);
    assert.strictEqual(await checkUserPermission(user, 'Public', pool), false);
  });

  await runTest('1.6 Database lookup failure returns false (no throw, fail-closed)', async () => {
    const errorPool = createMockPool({ shouldThrow: true });
    const user = { id: 10, is_super_user: false };
    const result = await checkScreenPermission(user, accountsScreen, errorPool);
    assert.strictEqual(result, false, 'Database timeout/error must fail closed with false');
  });

  await runTest('1.7 Thrown exception / unavailable pool returns false', async () => {
    const brokenPool = null;
    const user = { id: 10, is_super_user: false };
    const result = await checkScreenPermission(user, accountsScreen, brokenPool);
    assert.strictEqual(result, false, 'Unavailable connection pool must fail closed');
  });

  await runTest('1.8 Invalid or malformed user context returns false', async () => {
    const pool = createMockPool({ allowedModules: ['Accounts'] });
    assert.strictEqual(await checkScreenPermission({ id: 'invalid_string' }, accountsScreen, pool), false);
    assert.strictEqual(await checkScreenPermission({ id: -1 }, accountsScreen, pool), false);
    assert.strictEqual(await checkScreenPermission({ id: 0 }, accountsScreen, pool), false);
    assert.strictEqual(await checkScreenPermission({ id: NaN }, accountsScreen, pool), false);
  });

  await runTest('1.9 Malformed screen descriptor data types return false', async () => {
    const pool = createMockPool({ allowedModules: ['Accounts'] });
    const user = { id: 10 };
    assert.strictEqual(await checkScreenPermission(user, { module: 'Accounts' }, pool), false);
    assert.strictEqual(await checkScreenPermission(user, ['Accounts'], pool), false);
    assert.strictEqual(await checkScreenPermission(user, 12345, pool), false);
  });

  // ---------------------------------------------------------------------------
  // SUITE 2: Metric Validation and Fail-Closed Resolution
  // ---------------------------------------------------------------------------
  console.log('\n--- 2. Metric Validation and Fail-Closed Resolution ---');

  await runTest('2.1 Authorized metric passes resolution and authorization check', async () => {
    const pool = createMockPool({ allowedModules: ['Accounts'] });
    const user = { id: 10 };
    const spec = { metrics: ['customer_account_balance'], entity: 'customer', entityRef: '10' };
    
    const resolution = resolveRequiredPermissions(spec, permissionsConfig);
    assert.strictEqual(resolution.valid, true);
    assert.deepStrictEqual(resolution.permissions, ['Accounts', 'Sales']);

    // User only has Accounts, not Sales (customer entity requires Sales)
    const execRes1 = await compileAndExecuteSpec(spec, { pool, user });
    assert.strictEqual(execRes1.intent, 'FORBIDDEN', 'Lacking Sales permission for customer must be denied');

    // User with both Accounts and Sales succeeds
    const fullPool = createMockPool({ allowedModules: ['Accounts', 'Sales'] });
    const execRes2 = await compileAndExecuteSpec(spec, { pool: fullPool, user });
    assert.notStrictEqual(execRes2.intent, 'FORBIDDEN', 'Authorized user must not receive FORBIDDEN');
  });

  await runTest('2.2 Unauthorized metric is blocked with intent FORBIDDEN and status forbidden', async () => {
    const pool = createMockPool({ allowedModules: ['Sales'] });
    const user = { id: 10 };
    const spec = { metrics: ['general_ledger'], entity: 'account', entityRef: '10' };
    const res = await compileAndExecuteSpec(spec, { pool, user });
    assert.strictEqual(res.intent, 'FORBIDDEN');
    assert.strictEqual(res.status, 'forbidden');
  });

  await runTest('2.3 Unknown metric is denied by default without invoking SQL', async () => {
    const pool = createMockPool({ allowedModules: ['Accounts', 'Sales', 'Reports', 'Inventory'] });
    const user = { id: 10 };
    const spec = { metrics: ['arbitrary_nonexistent_metric'], entity: 'customer' };
    
    const resolution = resolveRequiredPermissions(spec, permissionsConfig);
    assert.strictEqual(resolution.valid, false);
    assert.strictEqual(resolution.unmappedMetric, 'arbitrary_nonexistent_metric');

    const res = await compileAndExecuteSpec(spec, { pool, user });
    assert.strictEqual(res.intent, 'FORBIDDEN');
    assert.strictEqual(res.status, 'forbidden');
  });

  await runTest('2.4 Missing metric mapping in semantic permissions denies by default', async () => {
    const pool = createMockPool({ allowedModules: ['Accounts'] });
    const user = { id: 10 };
    const spec = { metrics: ['unregistered_future_metric'] };
    const res = await compileAndExecuteSpec(spec, { pool, user });
    assert.strictEqual(res.intent, 'FORBIDDEN');
  });

  await runTest('2.5 Metric with malformed metadata is strictly rejected', async () => {
    const pool = createMockPool({ allowedModules: ['Accounts'] });
    const user = { id: 10 };
    const spec = { metrics: [null] };
    const res = await compileAndExecuteSpec(spec, { pool, user });
    assert.strictEqual(res.intent, 'FORBIDDEN');
    assert.strictEqual(res.status, 'forbidden');
  });

  await runTest('2.6 Multiple metrics with mixed permissions require all permissions', async () => {
    // Spec requests both Accounts metric and Sales metric
    const spec = { metrics: ['customer_account_balance', 'sales_invoiced_total'] };
    const poolOnlyAccounts = createMockPool({ allowedModules: ['Accounts'] });
    const user = { id: 10 };

    const res = await compileAndExecuteSpec(spec, { pool: poolOnlyAccounts, user });
    assert.strictEqual(res.intent, 'FORBIDDEN', 'User missing Sales permission must be denied');
    assert.strictEqual(res.status, 'forbidden');

    const poolBoth = createMockPool({ allowedModules: ['Accounts', 'Sales'] });
    const authRes = resolveRequiredPermissions(spec, permissionsConfig);
    assert.strictEqual(authRes.valid, true);
    assert.ok(authRes.permissions.includes('Accounts') && authRes.permissions.includes('Sales'));
  });

  // ---------------------------------------------------------------------------
  // SUITE 3: Suggestion and Out-of-Scope Bypass Investigation
  // ---------------------------------------------------------------------------
  console.log('\n--- 3. Suggestion and Out-of-Scope Bypass Investigation ---');

  await runTest('3.1 Unauthenticated suggestion generation returns zero sensitive data', async () => {
    const pool = createMockPool({ allowedModules: ['Accounts', 'Sales'] });
    const suggestions = await generateDynamicExamples(pool, null, null, 'conv_sec_test', 3);
    
    assert.ok(Array.isArray(suggestions.questions), 'Must return array of questions');
    // Must contain only unprivileged guidance
    assert.deepStrictEqual(suggestions.questions, ['What can you do?', 'Help']);
    assert.ok(!suggestions.textBlock.includes('Balance of'), 'Must not leak customer balance prompts');
    assert.ok(!suggestions.textBlock.includes('Power Gym Corp'), 'Must not leak customer entity names');
  });

  await runTest('3.2 Selecting an unauthorized suggestion results in FORBIDDEN execution denial', async () => {
    // User lacking Accounts permission clicks suggested "Balance of Customer A"
    const pool = createMockPool({ allowedModules: ['Inventory'] }); // Only inventory access
    const user = { id: 10 };
    const specFromSuggestion = {
      task: 'aggregate',
      entity: 'customer',
      entityRef: 'Power Gym Corp',
      metrics: ['customer_account_balance']
    };

    const res = await compileAndExecuteSpec(specFromSuggestion, { pool, user });
    assert.strictEqual(res.intent, 'FORBIDDEN');
    assert.strictEqual(res.status, 'forbidden');
    assert.ok(res.reply.includes('permission'), 'Must contain permission denial notice');
  });

  await runTest('3.3 Selecting an authorized suggestion proceeds normally', async () => {
    const pool = createMockPool({ allowedModules: ['Accounts', 'Sales'] });
    const user = { id: 10 };
    const specFromSuggestion = {
      task: 'aggregate',
      entity: 'customer',
      entityRef: 'Power Gym Corp',
      metrics: ['customer_account_balance']
    };

    const res = await compileAndExecuteSpec(specFromSuggestion, { pool, user });
    assert.notStrictEqual(res.intent, 'FORBIDDEN');
  });

  await runTest('3.4 Suggestion pointing to unknown operation fails closed', async () => {
    const pool = createMockPool({ allowedModules: ['Accounts', 'Sales'] });
    const user = { id: 10 };
    const corruptedSpec = {
      task: 'execute_custom_admin_payload',
      unknownProperty: true
    };

    const res = await compileAndExecuteSpec(corruptedSpec, { pool, user });
    assert.strictEqual(res.intent, 'FORBIDDEN');
    assert.strictEqual(res.status, 'forbidden');
  });

  await runTest('3.5 Follow-up query after permission denial preserves strict authorization', async () => {
    const pool = createMockPool({ allowedModules: ['Inventory'] });
    const user = { id: 10 };

    // Turn 1: Attempt unauthorized accounts query
    const turn1Spec = { metrics: ['customer_account_balance'], entity: 'customer' };
    const res1 = await compileAndExecuteSpec(turn1Spec, { pool, user });
    assert.strictEqual(res1.intent, 'FORBIDDEN');

    // Turn 2: Follow-up attempt on another unauthorized module (Sales)
    const turn2Spec = { metrics: ['sales_invoiced_total'], entity: 'employee' };
    const res2 = await compileAndExecuteSpec(turn2Spec, { pool, user });
    assert.strictEqual(res2.intent, 'FORBIDDEN', 'Follow-up turn must be independently evaluated and denied');

    // Turn 3: Follow-up on authorized module (Inventory)
    const turn3Spec = { metrics: ['stock_available'], entity: 'item' };
    const res3 = await compileAndExecuteSpec(turn3Spec, { pool, user });
    assert.notStrictEqual(res3.intent, 'FORBIDDEN', 'Authorized follow-up must succeed');
  });

  await runTest('3.6 Out-of-scope query followed by supported query preserves authorization requirements', async () => {
    const pool = createMockPool({ allowedModules: ['Sales'] });
    const user = { id: 10 };

    // Step 1: Out-of-scope greeting / unsupported question
    const oosRes = await handleOutOfScopeMessage({
      pool,
      user,
      userId: 10,
      conversationId: 'conv_oos_test',
      cleanMessage: 'What is the capital of France?',
      scopeResult: { category: 'UNRELATED' }
    });
    assert.ok(oosRes.reply, 'Must return out-of-scope response');

    // Step 2: Next turn executes supported query without Accounts permission
    const supportedQuerySpec = { metrics: ['customer_account_balance'], entity: 'customer' };
    const execRes = await compileAndExecuteSpec(supportedQuerySpec, { pool, user });
    assert.strictEqual(execRes.intent, 'FORBIDDEN', 'Supported query after OOS must strictly enforce permissions');
  });

  // ---------------------------------------------------------------------------
  // SUITE 4: ERP Functional Regression and Role Preservation
  // ---------------------------------------------------------------------------
  console.log('\n--- 4. ERP Functional Regression and Role Preservation ---');

  await runTest('4.1 Existing authorized reports workflow functions properly', async () => {
    const pool = createMockPool({ allowedModules: ['Reports', 'Sales'] });
    const user = { id: 10 };
    const spec = { task: 'aging', entity: 'customer', entityRef: '10' };
    const res = await compileAndExecuteSpec(spec, { pool, user });
    // In test environment aging handler runs against mock pool
    assert.notStrictEqual(res.intent, 'FORBIDDEN', 'Authorized reports workflow must not be denied');
  });

  await runTest('4.2 Existing authorized business operations (Pending Orders) function properly', async () => {
    const pool = createMockPool({ allowedModules: ['Sales'] });
    const user = { id: 10 };
    const spec = { intent: 'GET_PENDING_ORDERS', entity: 'sales_order' };
    const res = await compileAndExecuteSpec(spec, { pool, user });
    assert.notStrictEqual(res.intent, 'FORBIDDEN', 'Authorized pending orders must not be denied');
  });

  await runTest('4.3 Superuser access (is_super_user: true) preserved across ERP screens', async () => {
    const pool = createMockPool({ allowedModules: [] }); // DB has zero entries for superuser
    const superUser = { id: 99, is_super_user: true };
    const screens = [
      { menuIds: [5194], urls: ['reports/general-ledger'] },
      { menuIds: [301], urls: ['sales/orders'] },
      { menuIds: [401], urls: ['masters/items'] },
      { menuIds: [110], urls: ['reports/trial-balance'] },
      { menuIds: [501], urls: ['masters/employees'] }
    ];

    for (const scr of screens) {
      assert.strictEqual(await checkScreenPermission(superUser, scr, pool), true, `Superuser must have access to ${scr.urls[0]}`);
    }
    for (const mod of VALID_ERP_MODULES) {
      assert.strictEqual(await checkUserPermission(superUser, mod, pool), true, `Authenticated superuser must pass module check for ${mod}`);
    }
  });

  await runTest('4.4 Normal user permissions strictly isolated per assigned screens', async () => {
    const inventoryUser = { id: 42, is_super_user: false };
    const invPool = createMockPool({ allowedModules: ['Inventory'] });

    assert.strictEqual(await checkScreenPermission(inventoryUser, { menuIds: [401], urls: ['masters/items'] }, invPool), true);
    assert.strictEqual(await checkScreenPermission(inventoryUser, { menuIds: [5194], urls: ['reports/general-ledger'] }, invPool), false);
    assert.strictEqual(await checkScreenPermission(inventoryUser, { menuIds: [301], urls: ['sales/orders'] }, invPool), false);
    assert.strictEqual(await checkScreenPermission(inventoryUser, { menuIds: [110], urls: ['reports/trial-balance'] }, invPool), false);
    assert.strictEqual(await checkScreenPermission(inventoryUser, { menuIds: [501], urls: ['masters/employees'] }, invPool), false);
  });

  await runTest('4.5 Existing chatbot workflows: resolution of "my" context preserved', async () => {
    const pool = createMockPool({ allowedModules: ['Sales', 'HR'] });
    const user = { id: 25, emp_id: 25 };
    const spec = {
      task: 'report',
      entity: 'employee',
      entityRef: 'my',
      metrics: ['sales_invoiced_total']
    };

    const res = await compileAndExecuteSpec(spec, { pool, user });
    assert.notStrictEqual(res.intent, 'FORBIDDEN', 'Self employee resolution with Sales & HR access must succeed');
  });

  // ---------------------------------------------------------------------------
  // SUITE 5: Catalog Report Authorization (VER-03 Fail-Closed Enforcement)
  // ---------------------------------------------------------------------------
  console.log('\n--- 5. Catalog Report Authorization ---');
  const origGetTrialBalance = JournalEntry.getTrialBalance;
  JournalEntry.getTrialBalance = async () => [
    { account_no: '1000', account_name: 'Assets', total_debit: 100, total_credit: 50, total_balance: 50, children: [] },
    { account_name: 'Grand Total', total_debit: 100, total_credit: 50, total_balance: 50 }
  ];
  const trialBalanceEntry = energyPack.reports.catalog.find(r => r.id === 'trial_balance');

  await runTest('5.1 Restricted user (Sales only) is denied catalog Trial Balance report', async () => {
    const pool = createMockPool({ allowedModules: ['Sales'] });
    pool.config = { database: 'efs_test_db' };
    const user = { id: 10, is_super_user: false };
    const res = await executeReport(trialBalanceEntry, { startDate: '2026-09-01', endDate: '2026-09-30' }, {
      pool,
      user,
      pack: energyPack,
      req: { tenant: 'efs_test_db', user, headers: { 'x-database': 'efs_test_db' } }
    });
    assert.strictEqual(res.intent, 'FORBIDDEN');
    assert.strictEqual(res.status, 'forbidden');
  });

  await runTest('5.2 Authorized user (Reports) can execute catalog Trial Balance report', async () => {
    const pool = createMockPool({ allowedModules: ['Reports'] });
    pool.config = { database: 'efs_test_db' };
    const user = { id: 10, is_super_user: false };
    const res = await executeReport(trialBalanceEntry, { startDate: '2026-09-01', endDate: '2026-09-30' }, {
      pool,
      user,
      pack: energyPack,
      req: { tenant: 'efs_test_db', user, headers: { 'x-database': 'efs_test_db' } }
    });
    assert.strictEqual(res.intent, 'ERP_REPORT');
  });

  await runTest('5.3 Superuser (is_super_user: true) retains catalog report access', async () => {
    const pool = createMockPool({ allowedModules: [] });
    pool.config = { database: 'efs_test_db' };
    const superUser = { id: 99, is_super_user: true };
    const res = await executeReport(trialBalanceEntry, { startDate: '2026-09-01', endDate: '2026-09-30' }, {
      pool,
      user: superUser,
      pack: energyPack,
      req: { tenant: 'efs_test_db', user: superUser, headers: { 'x-database': 'efs_test_db' } }
    });
    assert.strictEqual(res.intent, 'ERP_REPORT');
  });

  await runTest('5.4 Missing user or missing pool fails closed on catalog reports', async () => {
    const pool = createMockPool({ allowedModules: ['Reports', 'Accounts'] });
    const resNoUser = await executeReport(trialBalanceEntry, {}, { pool, user: null, pack: energyPack });
    const resNoPool = await executeReport(trialBalanceEntry, {}, { pool: null, user: { id: 1, is_super_user: true }, pack: energyPack });
    assert.strictEqual(resNoUser.intent, 'FORBIDDEN');
    assert.strictEqual(resNoPool.intent, 'FORBIDDEN');
  });

  JournalEntry.getTrialBalance = origGetTrialBalance;

  console.log('\n======================================================');
  console.log(`  PHASE 5.5.17 TEST RESULTS: ${passedTests}/${totalTests} PASSED (100.0%)`);
  console.log('======================================================');

  if (passedTests !== totalTests) {
    process.exit(1);
  }
})();
