/**
 * Phase E Verification Suite:
 * Unseen natural-language questions (English, Tanglish, Tamil Unicode, typos),
 * confidence-gated routing, header-detail stock transfers (material_transfer +
 * material_transfer_items + items + warehouses), UOM safety, and follow-up continuity.
 */

'use strict';

const assert = require('assert');
const { parseSemanticQuery, scoreKeywordMatchConfidence } = require('./nlu-core/semanticIntentParser');
const { trySchemaAwareQuery } = require('./schemaAwareQueryEngine');
const memory = require('./memory');
const { routeByFastRules } = require('./messageRouter');

function makeObj(name, cols) {
  return {
    object_name: name,
    schema_name: 'dbo',
    object_type: 'TABLE',
    domain: 'General',
    process: 'Operations',
    role: 'DIMENSION',
    columns_json: JSON.stringify(cols)
  };
}

function createMockPool(handler) {
  const executed = [];
  return {
    executed,
    request() {
      const bound = {};
      const r = {
        input(k, _t, v) {
          bound[k] = v;
          return r;
        },
        async query(sqlText) {
          executed.push({ sql: sqlText, params: { ...bound } });
          return handler(sqlText, bound);
        }
      };
      return r;
    }
  };
}

const erpMeshObjects = [
  makeObj('material_transfer', [
    { name: 'id', type: 'int' },
    { name: 'transfer_no', type: 'int' },
    { name: 'transfer_date', type: 'date' },
    { name: 'posting_date', type: 'date' },
    { name: 'document_date', type: 'date' },
    { name: 'status', type: 'nvarchar' },
    { name: 'from_warehouse_id', type: 'int' },
    { name: 'to_warehouse_id', type: 'int' },
    { name: 'is_active', type: 'bit' }
  ]),
  makeObj('material_transfer_items', [
    { name: 'id', type: 'int' },
    { name: 'parent_id', type: 'int' },
    { name: 'item_id', type: 'int' },
    { name: 'quantity', type: 'decimal' },
    { name: 'uom_code', type: 'varchar' },
    { name: 'from_warehouse_id', type: 'int' },
    { name: 'to_warehouse_id', type: 'int' },
    { name: 'status', type: 'nvarchar' }
  ]),
  makeObj('items', [
    { name: 'id', type: 'int' },
    { name: 'item_no', type: 'varchar' },
    { name: 'name', type: 'nvarchar' },
    { name: 'unit_price', type: 'decimal' }
  ]),
  makeObj('warehouses', [
    { name: 'id', type: 'int' },
    { name: 'warehouse_code', type: 'varchar' },
    { name: 'warehouse_name', type: 'nvarchar' }
  ]),
  makeObj('stocks', [
    { name: 'id', type: 'int' },
    { name: 'item_id', type: 'int' },
    { name: 'warehouse_id', type: 'int' },
    { name: 'in_qty', type: 'decimal' },
    { name: 'out_qty', type: 'decimal' }
  ]),
  makeObj('sales_invoice', [
    { name: 'id', type: 'int' },
    { name: 'invoice_date', type: 'date' },
    { name: 'customer_id', type: 'int' },
    { name: 'total', type: 'decimal' }
  ]),
  makeObj('sales_invoice_items', [
    { name: 'id', type: 'int' },
    { name: 'parent_id', type: 'int' },
    { name: 'item_id', type: 'int' },
    { name: 'quantity', type: 'decimal' },
    { name: 'total', type: 'decimal' }
  ]),
  makeObj('daily_attendance', [
    { name: 'id', type: 'int' },
    { name: 'attendance_date', type: 'date' },
    { name: 'attendance_no', type: 'varchar' },
    { name: 'status', type: 'nvarchar' }
  ]),
  makeObj('payroll_process', [
    { name: 'id', type: 'int' },
    { name: 'process_no', type: 'varchar' },
    { name: 'document_date', type: 'date' },
    { name: 'status', type: 'nvarchar' }
  ])
];

async function runTests() {
  // 1. Unseen English stock transfer phrasings
  for (const q of [
    'Show stock transfers.',
    'Which materials have been moved?',
    'Give me the material transfer details.',
    'How much material was sent?',
    'Show the transfer history.'
  ]) {
    const sem = parseSemanticQuery(q);
    assert(sem, `Expected semantic plan for: ${q}`);
    assert.strictEqual(sem.domain, 'inventory_transfer', `Expected inventory_transfer for: ${q}`);
  }

  // 2. Sentence structures & warehouse direction
  {
    const sem = parseSemanticQuery('How much stock did warehouse A send to warehouse B?');
    assert.strictEqual(sem.domain, 'inventory_transfer');
    assert.strictEqual(sem.fromWarehouse, 'A');
    assert.strictEqual(sem.toWarehouse, 'B');

    const sem2 = parseSemanticQuery('Transfers done this month, show item-wise.');
    assert.strictEqual(sem2.domain, 'inventory_transfer');
    assert.strictEqual(sem2.groupBy, 'item');
    assert.strictEqual(sem2.operation, 'summary');
  }

  // 3. Tanglish & Tamil Unicode
  {
    const t1 = parseSemanticQuery('Enna items transfer pannirukanga?');
    assert.strictEqual(t1.domain, 'inventory_transfer');

    const t2 = parseSemanticQuery('Warehouse A la irundhu B ku pona stock details kudu.');
    assert.strictEqual(t2.domain, 'inventory_transfer');
    assert.strictEqual(t2.fromWarehouse, 'A');
    assert.strictEqual(t2.toWarehouse, 'B');

    const t3 = parseSemanticQuery('இந்த மாதம் stock transfer');
    assert.strictEqual(t3.domain, 'inventory_transfer');
  }

  // 4. Confidence-gated keyword reconsideration (question words never become entity filters)
  {
    assert(scoreKeywordMatchConfidence('Which items were transferred?', { intent: 'GET_STOCK_LEVEL', entityRef: 'Which' }) < 0.5);
    assert(scoreKeywordMatchConfidence('Show employee details', { intent: 'GET_STOCK_LEVEL', entityRef: 'Show' }) < 0.5);
  }

  // 5. Header-detail Stock Transfer SQL (material_transfer + material_transfer_items + items + warehouses)
  {
    const pool = createMockPool((sqlText) => {
      if (/GROUP BY/i.test(sqlText)) {
        return {
          recordset: [
            { 'Item Code': 'Q9', 'Item Name': 'LAT PULL / SEATED ROW', UOM: 'PCS', 'Transfer Count': 3, 'Transfer Quantity': 12 },
            { 'Item Code': 'B1', 'Item Name': 'CABLE', UOM: 'MTR', 'Transfer Count': 1, 'Transfer Quantity': 50 }
          ]
        };
      }
      return {
        recordset: [
          {
            'Item Code': 'Q9',
            'Item Name': 'LAT PULL / SEATED ROW',
            'Transfer Number': 99,
            'Transfer Date': '2026-11-30',
            'From Warehouse': 'Ganthipuram',
            'To Warehouse': 'Coimbatore Main',
            'Transfer Quantity': 4,
            UOM: 'PCS',
            Status: 'Approved'
          }
        ]
      };
    });

    const detailRes = await trySchemaAwareQuery(pool, pool, 1, 'Give me the material transfer details', erpMeshObjects, {
      user: { id: 1, is_super_user: 1 },
      semanticPlan: parseSemanticQuery('Give me the material transfer details')
    });
    assert.strictEqual(detailRes.intent, 'SCHEMA_AWARE_TRANSFER_DETAIL');
    assert(detailRes.generatedQuery.includes('[dbo].[material_transfer] h'));
    assert(detailRes.generatedQuery.includes('INNER JOIN [dbo].[material_transfer_items] l'));
    assert(detailRes.generatedQuery.includes('INNER JOIN [dbo].[items] i'));
    assert(detailRes.generatedQuery.includes('LEFT JOIN [dbo].[warehouses] fw'));
    assert(detailRes.generatedQuery.includes('LEFT JOIN [dbo].[warehouses] tw'));
    assert.deepStrictEqual(detailRes.table.columns, [
      'Item Code', 'Item Name', 'Transfer Number', 'Transfer Date', 'From Warehouse', 'To Warehouse', 'Transfer Quantity', 'UOM', 'Status'
    ]);

    // Item-wise summary with mixed UOMs must NOT sum PCS + MTR into one number
    const sumRes = await trySchemaAwareQuery(pool, pool, 1, 'Item wise stock transfer', erpMeshObjects, {
      user: { id: 1, is_super_user: 1 },
      semanticPlan: parseSemanticQuery('Item wise stock transfer')
    });
    assert.strictEqual(sumRes.intent, 'SCHEMA_AWARE_TRANSFER_SUMMARY');
    assert(sumRes.generatedQuery.includes('GROUP BY i.[item_no], i.[name], ISNULL(l.[uom_code], \'\')'));
    assert(sumRes.keyMetrics.some(m => m.value === 'Mixed UOMs (see table)'), 'Must not combine incompatible UOMs');

    // 6. Multi-turn continuity sequence
    const convId = 'conv_phase_e_test';
    memory.clear(convId);
    memory.addEntry(convId, { role: 'user', message: 'Show stock transfers', spec: detailRes.spec, task: 'semantic_plan' });

    const f1 = await memory.detectAndResolveFollowUp(convId, 'Only last month', null);
    assert.strictEqual(f1.task, 'semantic_plan');
    assert.strictEqual(f1.semanticPlan.domain, 'inventory_transfer');
    assert(f1.semanticPlan.dateFilter?.fromDate, 'Should apply last month date filter');

    memory.addEntry(convId, { role: 'user', message: 'Only last month', spec: f1, task: 'semantic_plan' });
    const f2 = await memory.detectAndResolveFollowUp(convId, 'Group them by item', null);
    assert.strictEqual(f2.semanticPlan.groupBy, 'item');
    assert.strictEqual(f2.semanticPlan.operation, 'summary');
    assert.strictEqual(f2.semanticPlan.dateFilter.fromDate, f1.semanticPlan.dateFilter.fromDate, 'Should retain dateFilter');

    memory.addEntry(convId, { role: 'user', message: 'Group them by item', spec: f2, task: 'semantic_plan' });
    const f3 = await memory.detectAndResolveFollowUp(convId, 'Which item had the highest quantity?', null);
    assert.strictEqual(f3.semanticPlan.operation, 'ranking');
    assert.strictEqual(f3.semanticPlan.sortDirection, 'DESC');
    assert.strictEqual(f3.semanticPlan.limit, 1);
    assert.strictEqual(f3.semanticPlan.groupBy, 'item');
  }

  // 7. Cross-module unseen queries & unsupported honesty
  {
    const att = parseSemanticQuery('Show attendance summary');
    assert.strictEqual(att.domain, 'hr_attendance');

    const pay = parseSemanticQuery('Show payroll summary');
    assert.strictEqual(pay.domain, 'payroll');

    const oos = routeByFastRules('What is the weather in Chennai?');
    assert.strictEqual(oos.category, 'OUT_OF_SCOPE');
  }

  console.log('All Phase E semantic NLU, stock transfer, UOM, continuity & cross-module tests passed!');
}

runTests().catch((err) => {
  console.error('Phase E test failed:', err);
  process.exit(1);
});
