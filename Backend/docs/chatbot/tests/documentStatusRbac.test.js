/**
 * Security & Regression Tests for GET_DOCUMENT_STATUS RBAC Enforcement
 * Strictly offline (mocked DB pools, CHATBOT_LLM_MODE=off).
 */
process.env.CHATBOT_LLM_MODE = 'off';

const assert = require('assert');
const nluCore = require('../../../chatbot/nlu-core');
const { normalizeUserQuery } = require('../../../chatbot/normalizer');
const { compileAndExecuteSpec } = require('../../../chatbot/specCompiler');
const { handle: handleDocumentStatus } = require('../../../chatbot/domain-packs/energy-fitness/handlers/documentStatus.handler');
const memory = require('../../../chatbot/memory');

function createTenantPool({ allowedModules = [], tenantTag = 'TenantA', docs = {} } = {}) {
  const capturedQueries = [];

  const defaultDocs = {
    'SO-100': { doc_type: 'Sales Order', doc_no: 'SO-100', doc_date: new Date('2026-11-25'), total: 15000, status: 'Open', partner_name: `${tenantTag} Customer` },
    'INV-26-11-26': { doc_type: 'Sales Invoice', doc_no: 'INV-26-11-26', doc_date: new Date('2026-11-26'), total: 22000, status: 'Paid', partner_name: `${tenantTag} Customer` },
    'QT-100': { doc_type: 'Sales Quotation', doc_no: 'QT-100', doc_date: new Date('2026-11-24'), total: 9000, status: 'Open', partner_name: `${tenantTag} Customer` },
    'PO-500': { doc_type: 'Purchase Order', doc_no: 'PO-500', doc_date: new Date('2026-11-26'), total: 48000, status: 'Pending', partner_name: `${tenantTag} Vendor` },
    ...docs
  };

  return {
    capturedQueries,
    request() {
      const inputs = {};
      return {
        input(k, t, v) {
          inputs[k] = v !== undefined ? v : t;
          return this;
        },
        async query(sqlText) {
          capturedQueries.push({ sql: sqlText, inputs: { ...inputs } });

          if (/users?_menu_access/i.test(sqlText)) {
            const urlInputs = Object.entries(inputs)
              .filter(([k]) => k.startsWith('url'))
              .map(([, v]) => String(v).replace(/^\/+|\/+$/g, '').toLowerCase());
            const salesUrls = ['sales/orders', 'sales/invoice', 'sales/quotation'];
            const purchUrls = ['purchase/orders'];
            const modsLower = allowedModules.map(m => m.toLowerCase());
            const ok =
              (modsLower.includes('sales') && urlInputs.some(u => salesUrls.includes(u))) ||
              (modsLower.includes('purchase') && urlInputs.some(u => purchUrls.includes(u)));
            return { recordset: ok ? [{ id: 1, is_list: 1, is_view: 1, is_fullaccess: 1 }] : [] };
          }

          const docNo = String(inputs.docNo || '').trim();
          const row = defaultDocs[docNo];

          if (/FROM\s+sales_orders/i.test(sqlText)) {
            return { recordset: row && row.doc_type === 'Sales Order' ? [row] : [] };
          }
          if (/FROM\s+sales_invoice/i.test(sqlText)) {
            return { recordset: row && row.doc_type === 'Sales Invoice' ? [row] : [] };
          }
          if (/FROM\s+purchase_orders/i.test(sqlText)) {
            return { recordset: row && row.doc_type === 'Purchase Order' ? [row] : [] };
          }
          if (/FROM\s+sales_quotation/i.test(sqlText)) {
            return { recordset: row && row.doc_type === 'Sales Quotation' ? [row] : [] };
          }

          return { recordset: [] };
        }
      };
    }
  };
}

async function runStatusQuery(queryText, { user, pool }) {
  const convId = `doc-status-${user?.id || 'anon'}`;
  memory.clear(convId);
  const norm = normalizeUserQuery(queryText);
  const u = await nluCore.understand(norm.normalized || queryText, 'energy-fitness', {
    pool,
    user,
    userId: user?.id,
    convId
  });
  if (u.isHandled) return u.response;
  return await compileAndExecuteSpec(u.spec, { pool, user, rawQuery: queryText });
}

(async () => {
  console.log('\n====================================================================');
  console.log('  GET_DOCUMENT_STATUS RBAC & SCOPING TEST SUITE');
  console.log('====================================================================\n');

  const superUser = { id: 1, name: 'Admin', is_super_user: 1 };
  const salesOnlyUser = { id: 50, name: 'SalesUser', is_super_user: 0 };
  const purchaseOnlyUser = { id: 51, name: 'PurchaseUser', is_super_user: 0 };
  const bothUser = { id: 52, name: 'BothUser', is_super_user: 0 };
  const unrelatedUser = { id: 53, name: 'FinanceUser', is_super_user: 0 };

  const matrix = [
    { label: 'Sales only | Sales Order', user: salesOnlyUser, mods: ['Sales'], query: 'status of sales order SO-100', expect: 'ALLOW', expectedType: 'Sales Order', expectedDoc: 'SO-100' },
    { label: 'Sales only | Purchase Order', user: salesOnlyUser, mods: ['Sales'], query: 'status of purchase order PO-500', expect: 'DENY' },
    { label: 'Purchase only | Sales Order', user: purchaseOnlyUser, mods: ['Purchase'], query: 'status of sales order SO-100', expect: 'DENY' },
    { label: 'Purchase only | Purchase Order', user: purchaseOnlyUser, mods: ['Purchase'], query: 'status of purchase order PO-500', expect: 'ALLOW', expectedType: 'Purchase Order', expectedDoc: 'PO-500' },
    { label: 'Sales + Purchase | Sales Order', user: bothUser, mods: ['Sales', 'Purchase'], query: 'status of order SO-100', expect: 'ALLOW', expectedType: 'Sales Order', expectedDoc: 'SO-100' },
    { label: 'Sales + Purchase | Purchase Order', user: bothUser, mods: ['Sales', 'Purchase'], query: 'status of PO-500', expect: 'ALLOW', expectedType: 'Purchase Order', expectedDoc: 'PO-500' },
    { label: 'Superuser | Sales Order', user: superUser, mods: [], query: 'status of order SO-100', expect: 'ALLOW', expectedType: 'Sales Order', expectedDoc: 'SO-100' },
    { label: 'Superuser | Purchase Order', user: superUser, mods: [], query: 'status of purchase order PO-500', expect: 'ALLOW', expectedType: 'Purchase Order', expectedDoc: 'PO-500' },
    { label: 'No relevant perm | Sales Order', user: unrelatedUser, mods: ['Accounts', 'Inventory'], query: 'status of order SO-100', expect: 'DENY' },
    { label: 'No relevant perm | Purchase Order', user: unrelatedUser, mods: ['Accounts', 'Inventory'], query: 'status of PO-500', expect: 'DENY' },
    { label: 'Unknown doc type | Superuser', user: superUser, mods: [], query: 'status of document DOC-999', expect: 'DENY' },
    { label: 'Unknown doc type | Sales user', user: salesOnlyUser, mods: ['Sales'], query: 'status of document SO-100', expect: 'DENY' }
  ];

  for (const row of matrix) {
    const pool = createTenantPool({ allowedModules: row.mods });
    const res = await runStatusQuery(row.query, { user: row.user, pool });

    if (row.expect === 'ALLOW') {
      assert.strictEqual(res.intent, 'GET_DOCUMENT_STATUS', `Expected ALLOW for [${row.label}], got ${res.intent}: ${res.reply}`);
      assert.strictEqual(res.data?.doc_type, row.expectedType);
      assert.strictEqual(res.data?.doc_no, row.expectedDoc);
      assert(res.table && Array.isArray(res.table.rows) && res.table.rows.length === 1);
      console.log(`  ✓ ALLOW  | ${row.label} -> ${res.data.doc_type} #${res.data.doc_no}`);
    } else {
      assert.strictEqual(res.intent, 'FORBIDDEN', `Expected FORBIDDEN for [${row.label}], got ${res.intent}: ${res.reply}`);
      assert.strictEqual(res.data, undefined, `Denied response must NOT contain document data for [${row.label}]`);
      assert.strictEqual(res.table, undefined, `Denied response must NOT contain document table for [${row.label}]`);
      assert(!/TenantA|SO-100|PO-500|48,000|15,000/i.test(res.reply || ''), `Denied reply leaked document details: ${res.reply}`);
      const docSqlQueries = pool.capturedQueries.filter(q => /(sales_orders|sales_invoice|purchase_orders|sales_quotation)/i.test(q.sql));
      assert.strictEqual(docSqlQueries.length, 0, `Denied check executed document SQL for [${row.label}]`);
      console.log(`  ✓ DENY   | ${row.label} -> FORBIDDEN (0 document SQL queries executed)`);
    }
  }

  // Keyword spoofing check: Sales-only user asking "status of order PO-500" must NOT query purchase_orders
  {
    const pool = createTenantPool({ allowedModules: ['Sales'] });
    const spoofRes = await runStatusQuery('status of order PO-500', { user: salesOnlyUser, pool });
    assert(!pool.capturedQueries.some(q => /purchase_orders/i.test(q.sql)), 'Sales-only query queried purchase_orders!');
    assert(!spoofRes.data, 'Spoofed PO-500 under "order" returned PO data!');
    console.log('  ✓ SPOOF  | "status of order PO-500" by Sales-only user never touches purchase_orders');
  }

  // Direct handler defense-in-depth (bypassing specCompiler)
  {
    const poolSales = createTenantPool({ allowedModules: ['Sales'] });
    const directPoBySales = await handleDocumentStatus({ docNo: 'PO-500', docType: 'purchase_order' }, { pool: poolSales, user: salesOnlyUser });
    assert.strictEqual(directPoBySales.intent, 'FORBIDDEN');
    assert.strictEqual(poolSales.capturedQueries.filter(q => /purchase_orders/i.test(q.sql)).length, 0);

    const poolPurch = createTenantPool({ allowedModules: ['Purchase'] });
    const directSoByPurch = await handleDocumentStatus({ docNo: 'SO-100', docType: 'sales_order' }, { pool: poolPurch, user: purchaseOnlyUser });
    assert.strictEqual(directSoByPurch.intent, 'FORBIDDEN');

    const directUnknown = await handleDocumentStatus({ docNo: 'PO-500' }, { pool: poolPurch, user: superUser });
    assert.strictEqual(directUnknown.intent, 'FORBIDDEN');
    console.log('  ✓ DIRECT | Direct handler calls enforce module RBAC and fail closed on unknown docType');
  }

  // Tenant isolation: Tenant B pool never sees Tenant A documents
  {
    const poolTenantB = createTenantPool({
      allowedModules: ['Sales', 'Purchase'],
      tenantTag: 'TenantB',
      docs: {
        'PO-B999': { doc_type: 'Purchase Order', doc_no: 'PO-B999', doc_date: new Date('2026-11-26'), total: 1200, status: 'Open', partner_name: 'TenantB Vendor' }
      }
    });
    const crossTenant = await runStatusQuery('status of purchase order PO-A111', { user: bothUser, pool: poolTenantB });
    assert.strictEqual(crossTenant.data, undefined);
    assert(/couldn't find any document matching/i.test(crossTenant.reply));
    console.log('  ✓ TENANT | Tenant-scoped pool isolation verified (no cross-tenant leakage)');
  }

  console.log('\n====================================================================');
  console.log('ALL GET_DOCUMENT_STATUS RBAC TESTS PASSED!');
  console.log('====================================================================\n');
})();
