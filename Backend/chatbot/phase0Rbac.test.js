/**
 * Phase 0 RBAC Security Test Suite
 * Proves all 10 mandatory authorization, fail-closed, superuser, and tenant-isolation requirements.
 */

'use strict';

const assert = require('assert');
const { checkUserPermission, checkScreenPermission, enforceHandlerScreenAccess } = require('./permissionChecker');
const { trySchemaAwareQuery } = require('./schemaAwareQueryEngine');
const { handleGenericQuery } = require('./generic/genericQueryHandler');
const { handle: handleStockLevel } = require('./domain-packs/energy-fitness/handlers/stockLevel.handler');
const { runReport } = require('./domain-packs/energy-fitness/reports/runner');
const screenPermissions = require('./domain-packs/energy-fitness/semantic/screenPermissions.json');

function createAuthPool(menuRows = []) {
  const queries = [];
  return {
    queries,
    request() {
      const bound = {};
      const r = {
        input(k, typeOrVal, maybeVal) {
          bound[k] = arguments.length >= 3 ? maybeVal : typeOrVal;
          return r;
        },
        async query(sqlText) {
          queries.push({ sql: sqlText, bound: { ...bound } });
          if (/users_menu_access/i.test(sqlText)) {
            const matched = menuRows.filter(row => {
              if (Number(row.user_id) !== Number(bound.userId)) return false;
              if (Number(row.is_active) !== 1) return false;
              const urlMatch = Object.keys(bound)
                .filter(k => k.startsWith('menuUrl_'))
                .some(k => String(row.url || '').trim().toLowerCase() === String(bound[k]).trim().toLowerCase());
              const idMatch = Object.keys(bound)
                .filter(k => k.startsWith('menuId_'))
                .some(k => Number(row.menu_id) === Number(bound[k]));
              return urlMatch || idMatch;
            });
            return { recordset: matched };
          }
          return { recordset: [] };
        }
      };
      return r;
    }
  };
}

function createBusinessPool() {
  const businessQueries = [];
  return {
    businessQueries,
    request() {
      const r = {
        input() { return r; },
        async query(sqlText) {
          businessQueries.push(sqlText);
          if (/COUNT\(\*\)/i.test(sqlText)) return { recordset: [{ cnt: 5, total_count: 5 }] };
          return { recordset: [{ id: 1, invoice_no: 'INV-1', total: 1000 }] };
        }
      };
      return r;
    }
  };
}

const sampleObjects = [
  {
    object_name: 'sales_invoice',
    schema_name: 'dbo',
    object_type: 'TABLE',
    columns_json: JSON.stringify([
      { name: 'id', type: 'int' },
      { name: 'invoice_no', type: 'varchar' },
      { name: 'invoice_date', type: 'date' },
      { name: 'total', type: 'decimal' }
    ])
  },
  {
    object_name: 'material_transfer',
    schema_name: 'dbo',
    object_type: 'TABLE',
    columns_json: JSON.stringify([
      { name: 'id', type: 'int' },
      { name: 'transfer_no', type: 'int' },
      { name: 'transfer_date', type: 'date' },
      { name: 'is_active', type: 'bit' }
    ])
  },
  {
    object_name: 'material_transfer_items',
    schema_name: 'dbo',
    object_type: 'TABLE',
    columns_json: JSON.stringify([
      { name: 'id', type: 'int' },
      { name: 'parent_id', type: 'int' },
      { name: 'item_id', type: 'int' },
      { name: 'quantity', type: 'decimal' },
      { name: 'uom_code', type: 'varchar' }
    ])
  },
  {
    object_name: 'items',
    schema_name: 'dbo',
    object_type: 'TABLE',
    columns_json: JSON.stringify([
      { name: 'id', type: 'int' },
      { name: 'item_no', type: 'varchar' },
      { name: 'name', type: 'nvarchar' }
    ])
  },
  {
    object_name: 'unmapped_custom_table',
    schema_name: 'dbo',
    object_type: 'TABLE',
    columns_json: JSON.stringify([{ name: 'id', type: 'int' }, { name: 'secret_note', type: 'nvarchar' }])
  }
];

async function runTests() {
  const normalUser = { id: 42, is_super_user: 0 };
  const superUser = { id: 1, is_super_user: 1 };

  // 1. Authorized non-superuser can query an authorized screen
  {
    const authPool = createAuthPool([
      { user_id: 42, menu_id: 10, url: 'sales/invoice', is_active: 1, is_list: 1, is_view: 0, is_fullaccess: 0 }
    ]);
    const bizPool = createBusinessPool();
    const res = await trySchemaAwareQuery(authPool, bizPool, 1, 'list sales invoices', sampleObjects, {
      user: normalUser,
      authPool
    });
    assert.strictEqual(res.intent, 'SCHEMA_AWARE_QUERY');
    assert(bizPool.businessQueries.length > 0, 'Authorized user should execute business query');
  }

  // 2. Unauthorized non-superuser receives FORBIDDEN and executes ZERO business SQL
  {
    const authPool = createAuthPool([
      { user_id: 42, menu_id: 10, url: 'sales/invoice', is_active: 1, is_list: 0, is_view: 0, is_fullaccess: 0 }
    ]);
    const bizPool = createBusinessPool();
    const res = await trySchemaAwareQuery(authPool, bizPool, 1, 'list sales invoices', sampleObjects, {
      user: normalUser,
      authPool
    });
    assert.strictEqual(res.intent, 'FORBIDDEN');
    assert.strictEqual(bizPool.businessQueries.length, 0, 'Denied request must execute ZERO business SQL');
  }

  // 3. Inactive menu (is_active = 0) is denied
  {
    const authPool = createAuthPool([
      { user_id: 42, menu_id: 10, url: 'sales/invoice', is_active: 0, is_list: 1, is_view: 1, is_fullaccess: 1 }
    ]);
    const allowed = await checkScreenPermission(normalUser, screenPermissions.sales_invoice, authPool, { accessType: 'list' });
    assert.strictEqual(allowed, false, 'Inactive menu must be denied');
  }

  // 4. Missing grant (no row in users_menu_access) is denied
  {
    const authPool = createAuthPool([]);
    const allowed = await checkScreenPermission(normalUser, screenPermissions.sales_invoice, authPool, { accessType: 'list' });
    assert.strictEqual(allowed, false, 'Missing grant must be denied');
  }

  // 5. Missing screen mapping (material_transfer & unmapped table) is denied for non-superuser
  {
    const authPool = createAuthPool([
      { user_id: 42, menu_id: 99, url: 'masters/items', is_active: 1, is_list: 1, is_view: 1, is_fullaccess: 1 }
    ]);
    const bizPool = createBusinessPool();
    const trRes = await trySchemaAwareQuery(authPool, bizPool, 1, 'show stock transfers', sampleObjects, {
      user: normalUser,
      authPool,
      semanticPlan: { task: 'semantic_plan', domain: 'inventory_transfer', operation: 'detail' }
    });
    assert.strictEqual(trRes.intent, 'FORBIDDEN', 'material_transfer must be denied for non-superusers');
    assert.strictEqual(bizPool.businessQueries.length, 0);

    const unmappedRes = await trySchemaAwareQuery(authPool, bizPool, 1, 'list unmapped_custom_table', sampleObjects, {
      user: normalUser,
      authPool
    });
    assert.strictEqual(unmappedRes.intent, 'FORBIDDEN', 'Unmapped table must be denied for non-superusers');
    assert.strictEqual(bizPool.businessQueries.length, 0);
  }

  // 6. Superuser retains unrestricted access to valid chatbot data paths
  {
    const authPool = createAuthPool([]);
    const bizPool = createBusinessPool();
    const trRes = await trySchemaAwareQuery(authPool, bizPool, 1, 'show stock transfers', sampleObjects, {
      user: superUser,
      authPool,
      semanticPlan: { task: 'semantic_plan', domain: 'inventory_transfer', operation: 'detail' }
    });
    assert.strictEqual(trRes.intent, 'SCHEMA_AWARE_TRANSFER_DETAIL');
    assert(bizPool.businessQueries.length > 0);
  }

  // 7. Chatbot access is NOT blocked by unrelated missing menu grants
  {
    const emptyAuthPool = createAuthPool([]);
    const canUseSales = await checkUserPermission(normalUser, 'Sales', emptyAuthPool);
    const canUseHR = await checkUserPermission(normalUser, 'HR', emptyAuthPool);
    assert.strictEqual(canUseSales, true);
    assert.strictEqual(canUseHR, true);
  }

  // 8 & 9. Generic query, Report runner, and Domain handler all enforce screen permissions with zero business SQL on denial
  {
    const authPool = createAuthPool([]);
    const genRes = await handleGenericQuery('list sales invoices', { pool: authPool, user: normalUser, userId: 42 });
    assert.strictEqual(genRes.intent, 'FORBIDDEN');
    assert(authPool.queries.every(q => /users_menu_access/i.test(q.sql)), 'Generic handler must execute zero business SQL when denied');

    const handlerRes = await handleStockLevel({ itemCode: 'Q9' }, { pool: authPool, user: normalUser });
    assert.strictEqual(handlerRes.intent, 'FORBIDDEN');
    assert(authPool.queries.every(q => /users_menu_access/i.test(q.sql)), 'Domain handler must execute zero business SQL when denied');

    await assert.rejects(
      () => runReport({ id: 'balance_sheet', enabled: true, status: 'TRACED', menu_id: 109, frontend_route: 'reports/balance-sheets', display_name: 'Balance Sheet' }, {}, {
        pool: authPool,
        user: normalUser,
        req: { tenant: 'efs_live_db' }
      }),
      /Permission denied/i
    );
  }

  // 10. Tenant permission data cannot be mixed across connections (authPool vs targetPool)
  {
    // Target external DB has a fake grant for user 42, but authenticated tenant authPool has NO grant -> must DENY
    const authPool = createAuthPool([]);
    const externalTargetPool = createAuthPool([
      { user_id: 42, menu_id: 10, url: 'sales/invoice', is_active: 1, is_list: 1, is_view: 1, is_fullaccess: 1 }
    ]);
    const res = await trySchemaAwareQuery(externalTargetPool, externalTargetPool, 2, 'list sales invoices', sampleObjects, {
      user: normalUser,
      authPool
    });
    assert.strictEqual(res.intent, 'FORBIDDEN', 'Must check authPool (authenticated tenant), never targetPool');
  }

  console.log('All 10 Phase 0 RBAC security tests passed!');
}

runTests().catch((err) => {
  console.error('Phase 0 RBAC test failed:', err);
  process.exit(1);
});
