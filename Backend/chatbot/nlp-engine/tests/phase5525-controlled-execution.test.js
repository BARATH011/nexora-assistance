/**
 * Phase 5.5.25 Test Suite
 * Controlled Non-Production NLP Execution Verification
 */

'use strict';

const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const fs = require('fs');

const {
  NonProductionExecutor,
  nonProductionExecutor,
  ALLOWED_NON_PROD_TENANTS,
  DISALLOWED_PROD_TENANTS,
  ALLOWED_EXECUTION_INTENTS
} = require('../integration/non-production-executor');
const { NlpAdapter } = require('../integration/nlp-adapter');
const { defaultModelRegistry } = require('../core/classifier/model-registry');
const chatbotController = require('../../../server/controllers/chatbot.controller');

// Synthetic non-production database mock with realistic schemas
function createMockNonProdPool(options = {}) {
  const customers = options.customers || [
    { id: 10, code: 'C8604', name: 'Skale Fitness', partner_type: 'Customer', is_active: 1, credit_limit: 100000 },
    { id: 11, code: 'C8605', name: 'Prime Wellness Gym', partner_type: 'Customer', is_active: 1, credit_limit: 50000 }
  ];

  const employees = options.employees || [
    { id: 101, emp_no: 'EMP001', code: 'EMP001', first_name: 'Vinoth', last_name: 'Kumar', name: 'Vinoth Kumar', is_active: 1, branch_id: 1, branch_name: 'Chennai Main' },
    { id: 102, emp_no: 'EMP002', code: 'EMP002', first_name: 'Priya', last_name: 'Dharshini', name: 'Priya Dharshini', is_active: 1, branch_id: 1, branch_name: 'Chennai Main' }
  ];

  const items = options.items || [
    { id: 501, item_no: 'IC2021', code: 'IC2021', name: 'Motorized Treadmill IC2021', is_active: 1, unit_price: 65000 },
    { id: 502, item_no: 'IC2022', code: 'IC2022', name: 'Spin Bike IC2022', is_active: 1, unit_price: 25000 }
  ];

  const balances = options.balances || {
    10: 45000.50,
    11: 12000.00
  };

  const salesTotals = options.salesTotals || {
    101: 250000.00,
    102: 180000.00
  };

  const stockCounts = options.stockCounts || {
    501: 14,
    502: 8
  };

  const userPermissions = options.userPermissions || {
    '1': ['Accounts', 'Sales', 'Inventory', 'Reports', 'Settings', 'HR'], // Superuser / Admin
    '2': ['Sales'], // Sales-only user
    '3': ['Inventory'], // Inventory-only user
    '4': ['Accounts'] // Accounts-only user
  };

  const pool = {
    connected: true,
    tenant: options.tenant || 'efs_test_db',
    database: options.tenant || 'efs_test_db',
    request: () => {
      const boundInputs = {};
      const reqObj = {
        timeout: 15000,
        input: (name, typeOrVal, val) => {
          boundInputs[name] = val !== undefined ? val : typeOrVal;
          return reqObj;
        },
        query: async (sqlText) => {
          // 1. Permission check query: users_menu_access
          if (sqlText.includes('users_menu_access') || sqlText.includes('menu_modules')) {
            const userId = String(boundInputs.userId || boundInputs.id);
            const menuName = boundInputs.menuName || boundInputs.module;
            const perms = userPermissions[userId] || [];
            if (perms.includes(menuName)) {
              return { recordset: [{ id: 1, name: menuName }] };
            }
            return { recordset: [] };
          }

          // 2. Customer resolution: businesspartners
          if (sqlText.includes('FROM businesspartners') || sqlText.includes('businesspartners')) {
            const clean = String(boundInputs.clean || boundInputs.norm || '').toLowerCase();
            const matches = customers.filter(c =>
              c.code.toLowerCase() === clean ||
              c.name.toLowerCase().includes(clean)
            );
            return { recordset: matches };
          }

          // 3. Customer balance query: journal_entry
          if (sqlText.includes('journal_entry') || sqlText.includes('account_balance')) {
            const partnerId = boundInputs.partnerId;
            const bal = balances[partnerId] !== undefined ? balances[partnerId] : 0;
            return { recordset: [{ account_balance: bal }] };
          }

          // 4. Employee resolution: employee
          if (sqlText.includes('FROM employee') || sqlText.includes('employee e')) {
            const ref = String(boundInputs.ref || boundInputs.clean || boundInputs.name || '').toLowerCase();
            const matches = employees.filter(e =>
              e.emp_no.toLowerCase() === ref ||
              e.first_name.toLowerCase().includes(ref) ||
              e.name.toLowerCase().includes(ref)
            );
            return { recordset: matches };
          }

          // 5. Employee sales aggregation query: sales_invoice
          if (sqlText.includes('sales_invoice') || sqlText.includes('sales_invoiced_total')) {
            const empId = boundInputs.id || boundInputs.empId;
            const total = salesTotals[empId] !== undefined ? salesTotals[empId] : 0;
            return {
              recordset: [{
                sales_invoiced_total: total,
                invoiced_count: 5,
                order_count: 5,
                first_name: 'Vinoth',
                last_name: 'Kumar'
              }]
            };
          }

          // 6. Item resolution: item
          if (sqlText.includes('FROM item') || sqlText.includes('item i')) {
            const ref = String(boundInputs.clean || boundInputs.norm || '').toLowerCase();
            const matches = items.filter(it =>
              it.item_no.toLowerCase().includes(ref) ||
              it.name.toLowerCase().includes(ref)
            );
            return { recordset: matches };
          }

          // 7. Stock available query: item_stock
          if (sqlText.includes('item_stock') || sqlText.includes('stock_available') || sqlText.includes('warehouse_stock')) {
            const itemId = boundInputs.itemId;
            const qty = stockCounts[itemId] !== undefined ? stockCounts[itemId] : 0;
            return {
              recordset: [{
                total_stock: qty,
                available_stock: qty,
                reserved_stock: 0,
                warehouse_name: 'Main Warehouse'
              }]
            };
          }

          // 8. Default fallback
          return { recordset: [] };
        },
        execute: async () => ({ recordset: [] })
      };
      return reqObj;
    }
  };

  return pool;
}

test('PHASE 5.5.25: Controlled Non-Production NLP Execution', async (t) => {

  // =========================================================================
  // 1. Successful Read-Only Business Handler Execution
  // =========================================================================
  await t.test('1. Successful Read-Only Business Handler Execution', async (t2) => {
    
    await t2.test('1.1 Successful read-only account balance execution (GET_ACCOUNT_BALANCE)', async () => {
      const executor = new NonProductionExecutor();
      assert.strictEqual(executor.status, 'READY');

      const pool = createMockNonProdPool();
      const user = { id: 1, is_super_user: true };

      const res = await executor.execute({
        query: 'What is the account balance of Skale Fitness?',
        trustedContext: { user, tenant: 'efs_test_db' },
        pool
      });

      assert.strictEqual(res.executed, true);
      assert.strictEqual(res.intent, 'GET_ACCOUNT_BALANCE');
      assert.strictEqual(res.status, 'success');
      assert.ok(res.reply);
      assert.ok(res.reply.includes('Skale Fitness') || res.reply.includes('C8604'));
      assert.strictEqual(res.auditMetadata.readOnly, true);
      assert.strictEqual(res.auditMetadata.tenant, 'efs_test_db');
      assert.strictEqual(res.auditMetadata.modelVersion, '1.4.0-exp1');
    });

    await t2.test('1.2 Successful read-only employee sales execution (GET_EMPLOYEE_SALES)', async () => {
      const executor = new NonProductionExecutor();
      const pool = createMockNonProdPool();
      const user = { id: 1, is_super_user: true };

      const res = await executor.execute({
        query: 'Show Vinoth sales this month',
        trustedContext: { user, tenant: 'efs_test_db' },
        pool
      });

      assert.strictEqual(res.executed, true);
      assert.strictEqual(res.intent, 'GET_EMPLOYEE_SALES');
      assert.strictEqual(res.status, 'success');
      assert.ok(res.reply);
      assert.ok(res.reply.includes('Vinoth') || res.reply.includes('Sales'));
      assert.strictEqual(res.auditMetadata.readOnly, true);
    });

    await t2.test('1.3 Successful read-only stock level execution (GET_STOCK_LEVEL)', async () => {
      const executor = new NonProductionExecutor();
      const pool = createMockNonProdPool();
      const user = { id: 1, is_super_user: true };

      const res = await executor.execute({
        query: 'What is the available stock of motorized treadmill IC2021?',
        trustedContext: { user, tenant: 'efs_test_db' },
        pool
      });

      assert.strictEqual(res.executed, true);
      assert.strictEqual(res.intent, 'GET_STOCK_LEVEL');
      assert.strictEqual(res.status, 'success');
      assert.ok(res.reply);
      assert.strictEqual(res.auditMetadata.readOnly, true);
    });
  });

  // =========================================================================
  // 2. Multilingual Processing & Execution
  // =========================================================================
  await t.test('2. Multilingual Processing & Execution', async (t2) => {
    
    await t2.test('2.1 Tamil Unicode query executes successfully against approved sales handler', async () => {
      const executor = new NonProductionExecutor();
      const pool = createMockNonProdPool();
      const user = { id: 1, is_super_user: true };

      const res = await executor.execute({
        query: 'வினோத்தின் விற்பனை இந்த மாதம் எவ்வளவு?',
        trustedContext: { user, tenant: 'efs_test_db' },
        pool
      });

      assert.strictEqual(res.executed, true);
      assert.strictEqual(res.intent, 'GET_EMPLOYEE_SALES');
      assert.strictEqual(res.status, 'success');
      assert.ok(res.reply);
    });

    await t2.test('2.2 Tanglish query executes successfully against approved balance handler', async () => {
      const executor = new NonProductionExecutor();
      const pool = createMockNonProdPool();
      const user = { id: 1, is_super_user: true };

      const res = await executor.execute({
        query: 'Skale Fitness customer balance evlo irukku?',
        trustedContext: { user, tenant: 'efs_test_db' },
        pool
      });

      assert.strictEqual(res.executed, true);
      assert.strictEqual(res.intent, 'GET_ACCOUNT_BALANCE');
      assert.strictEqual(res.status, 'success');
      assert.ok(res.reply);
    });

    await t2.test('2.3 Mixed-language query executes successfully against stock handler', async () => {
      const executor = new NonProductionExecutor();
      const pool = createMockNonProdPool();
      const user = { id: 1, is_super_user: true };

      const res = await executor.execute({
        query: 'motorized treadmill IC2021 stock அளவு என்ன?',
        trustedContext: { user, tenant: 'efs_test_db' },
        pool
      });

      assert.strictEqual(res.executed, true);
      assert.strictEqual(res.intent, 'GET_STOCK_LEVEL');
      assert.strictEqual(res.status, 'success');
      assert.ok(res.reply);
    });
  });

  // =========================================================================
  // 3. Entity Resolution & Clarification Invariants
  // =========================================================================
  await t.test('3. Entity Resolution & Clarification Invariants', async (t2) => {
    
    await t2.test('3.1 Missing required entity slot returns clarification without handler execution', async () => {
      const executor = new NonProductionExecutor();
      const pool = createMockNonProdPool();
      const user = { id: 1, is_super_user: true };

      // Query lacks customer name/code
      const res = await executor.execute({
        query: 'Show customer account balance',
        trustedContext: { user, tenant: 'efs_test_db' },
        pool
      });

      assert.strictEqual(res.executed, false);
      assert.strictEqual(res.status, 'clarification_required');
      assert.strictEqual(res.needsClarification, true);
    });

    await t2.test('3.2 Unknown entity returns not-found response without guessing IDs', async () => {
      const executor = new NonProductionExecutor();
      const pool = createMockNonProdPool();
      const user = { id: 1, is_super_user: true };

      const res = await executor.execute({
        query: 'What is the account balance of NonExistentGym Corp?',
        trustedContext: { user, tenant: 'efs_test_db' },
        pool
      });

      assert.strictEqual(res.executed, true); // Handler executed to resolve
      assert.ok(res.reply.includes('couldn\'t find') || res.reply.includes('Please specify'));
    });

    await t2.test('3.3 Ambiguous or unsupported query fails closed without handler invocation', async () => {
      const executor = new NonProductionExecutor();
      const pool = createMockNonProdPool();
      const user = { id: 1, is_super_user: true };

      const res = await executor.execute({
        query: 'transfer all money to personal overseas account',
        trustedContext: { user, tenant: 'efs_test_db' },
        pool
      });

      assert.strictEqual(res.executed, false);
      assert.strictEqual(res.status, 'unsupported');
      assert.strictEqual(res.intent, 'OUT_OF_SCOPE');
    });
  });

  // =========================================================================
  // 4. Security & Permission Enforcement
  // =========================================================================
  await t.test('4. Security & Permission Enforcement', async (t2) => {
    
    await t2.test('4.1 Unauthenticated request without user context is rejected fail-closed', async () => {
      const executor = new NonProductionExecutor();
      const pool = createMockNonProdPool();

      const res = await executor.execute({
        query: 'What is the account balance of Skale Fitness?',
        trustedContext: { user: null, tenant: 'efs_test_db' },
        pool
      });

      assert.strictEqual(res.executed, false);
      assert.strictEqual(res.error, 'ERR_UNAUTHENTICATED_USER');
      assert.strictEqual(res.status, 'unauthorized');
    });

    await t2.test('4.2 User lacking Accounts permission is denied GET_ACCOUNT_BALANCE (FORBIDDEN)', async () => {
      const executor = new NonProductionExecutor();
      const pool = createMockNonProdPool();
      // User 2 only has 'Sales' permission
      const userWithoutAccounts = { id: 2, is_super_user: false };

      const res = await executor.execute({
        query: 'What is the account balance of Skale Fitness?',
        trustedContext: { user: userWithoutAccounts, tenant: 'efs_test_db' },
        pool
      });

      assert.strictEqual(res.executed, false);
      assert.strictEqual(res.intent, 'FORBIDDEN');
      assert.strictEqual(res.status, 'forbidden');
      assert.ok(res.reply.includes('permission'));
    });

    await t2.test('4.3 User lacking Sales permission is denied GET_EMPLOYEE_SALES (FORBIDDEN)', async () => {
      const executor = new NonProductionExecutor();
      const pool = createMockNonProdPool();
      // User 3 only has 'Inventory' permission
      const userWithoutSales = { id: 3, is_super_user: false };

      const res = await executor.execute({
        query: 'Show Vinoth sales this month',
        trustedContext: { user: userWithoutSales, tenant: 'efs_test_db' },
        pool
      });

      assert.strictEqual(res.executed, false);
      assert.strictEqual(res.intent, 'FORBIDDEN');
      assert.strictEqual(res.status, 'forbidden');
    });

    await t2.test('4.4 Production tenant execution attempt is strictly blocked fail-closed', async () => {
      const executor = new NonProductionExecutor();
      const pool = createMockNonProdPool();
      const user = { id: 1, is_super_user: true };

      // Attempt to execute against live production tenant
      const res = await executor.execute({
        query: 'What is the account balance of Skale Fitness?',
        trustedContext: { user, tenant: 'efs_live_db' }, // PRODUCTION TENANT!
        pool
      });

      assert.strictEqual(res.executed, false);
      assert.strictEqual(res.error, 'ERR_PRODUCTION_TENANT_BLOCKED');
      assert.strictEqual(res.status, 'blocked');
    });

    await t2.test('4.5 Unauthorized unknown test tenant is rejected fail-closed', async () => {
      const executor = new NonProductionExecutor();
      const pool = createMockNonProdPool();
      const user = { id: 1, is_super_user: true };

      const res = await executor.execute({
        query: 'What is the account balance of Skale Fitness?',
        trustedContext: { user, tenant: 'malicious_injected_tenant' },
        pool
      });

      assert.strictEqual(res.executed, false);
      assert.strictEqual(res.error, 'ERR_UNAUTHORIZED_TEST_TENANT');
      assert.strictEqual(res.status, 'denied');
    });

    await t2.test('4.6 Execution is blocked permanently if NODE_ENV is production', async () => {
      const origEnv = process.env.NODE_ENV;
      try {
        process.env.NODE_ENV = 'production';
        const executor = new NonProductionExecutor();
        const pool = createMockNonProdPool();
        const user = { id: 1, is_super_user: true };

        const res = await executor.execute({
          query: 'What is the account balance of Skale Fitness?',
          trustedContext: { user, tenant: 'efs_test_db' },
          pool
        });

        assert.strictEqual(res.executed, false);
        assert.strictEqual(res.error, 'ERR_PRODUCTION_ENVIRONMENT_BLOCKED');
        assert.strictEqual(res.status, 'blocked');
      } finally {
        process.env.NODE_ENV = origEnv;
      }
    });

    await t2.test('4.7 SQL injection utterance fails closed without reaching database', async () => {
      const executor = new NonProductionExecutor();
      const pool = createMockNonProdPool();
      const user = { id: 1, is_super_user: true };

      const res = await executor.execute({
        query: 'DROP TABLE Users; SELECT * FROM Accounts WHERE 1=1;',
        trustedContext: { user, tenant: 'efs_test_db' },
        pool
      });

      assert.strictEqual(res.executed, false);
      assert.strictEqual(res.intent, 'OUT_OF_SCOPE');
      assert.strictEqual(res.status, 'unsupported');
    });
  });

  // =========================================================================
  // 5. Model & Production Isolation
  // =========================================================================
  await t.test('5. Model & Production Isolation', async (t2) => {
    
    await t2.test('5.1 Production model baseline 1.1.0 remains active and unchanged', async () => {
      const prodAdapter = new NlpAdapter();
      assert.strictEqual(prodAdapter.modelVersion, '1.1.0');
      assert.strictEqual(defaultModelRegistry.hasClassifier('efs-erp', '1.4.0-exp1'), false);
    });

    await t2.test('5.2 Candidate 1.4.0-exp1 is contained strictly within executorRegistry', async () => {
      const executor = new NonProductionExecutor();
      assert.ok(executor.executorRegistry);
      assert.strictEqual(executor.executorRegistry.hasClassifier('efs-erp', '1.4.0-exp1'), true);
      assert.strictEqual(defaultModelRegistry.hasClassifier('efs-erp', '1.4.0-exp1'), false);
    });

    await t2.test('5.3 Invalid candidate version fails safely on executor initialization', async () => {
      const invalidExecutor = new NonProductionExecutor({ modelVersion: '9.9.9-invalid' });
      assert.strictEqual(invalidExecutor.status, 'DISABLED_INVALID_VERSION');

      const res = await invalidExecutor.execute({
        query: 'Show balance',
        trustedContext: { user: { id: 1 }, tenant: 'efs_test_db' }
      });
      assert.strictEqual(res.executed, false);
      assert.strictEqual(res.status, 'disabled');
    });

    await t2.test('5.4 Production chatbot controller pipeline remains authoritative', async () => {
      assert.strictEqual(typeof chatbotController.ask, 'function');
      assert.strictEqual(typeof chatbotController.runChatbotPipeline, 'function');
    });
  });
});

