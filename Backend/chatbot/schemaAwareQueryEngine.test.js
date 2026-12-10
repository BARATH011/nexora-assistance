/**
 * Unit tests for schemaAwareQueryEngine.js
 * Tests schema analysis, table/column scoring, empty-table fallback,
 * aggregated TOP N rankings, auto-JOINs, scalar totals, and parameterized filters.
 */

'use strict';

const assert = require('assert');
const { trySchemaAwareQuery, scoreCandidateTables } = require('./schemaAwareQueryEngine');

function makeObj(name, cols, type = 'TABLE', domain = 'General') {
  return {
    object_name: name,
    schema_name: 'dbo',
    object_type: type,
    domain,
    process: 'Operations',
    role: 'DIMENSION',
    columns_json: JSON.stringify(cols)
  };
}

function createMockPool(queryHandler) {
  const executed = [];
  return {
    executed,
    request() {
      const bound = {};
      const req = {
        input(name, _type, val) {
          bound[name] = val;
          return req;
        },
        async query(sqlText) {
          executed.push({ sql: sqlText, params: { ...bound } });
          return queryHandler(sqlText, bound);
        }
      };
      return req;
    }
  };
}

async function runTests() {
  const efsLikeObjects = [
    makeObj('customer_complaint', [
      { name: 'id', type: 'int' },
      { name: 'customer_code', type: 'varchar' },
      { name: 'customer_name', type: 'nvarchar' },
      { name: 'complaint_status', type: 'varchar' }
    ]),
    makeObj('businesspartners', [
      { name: 'id', type: 'int' },
      { name: 'card_code', type: 'varchar' },
      { name: 'card_name', type: 'nvarchar' },
      { name: 'bp_type', type: 'varchar' },
      { name: 'account_balance', type: 'decimal' }
    ]),
    makeObj('batches_sales', [
      { name: 'id', type: 'int' },
      { name: 'qty', type: 'decimal' },
      { name: 'item_id', type: 'int' },
      { name: 'batch_id', type: 'int' }
    ]),
    makeObj('sales_invoice', [
      { name: 'id', type: 'int' },
      { name: 'invoice_no', type: 'varchar' },
      { name: 'doc_date', type: 'datetime' },
      { name: 'customer_code', type: 'varchar' },
      { name: 'customer_name', type: 'nvarchar' },
      { name: 'net_total', type: 'decimal' },
      { name: 'status', type: 'varchar' }
    ]),
    makeObj('sales_orders', [
      { name: 'id', type: 'int' },
      { name: 'order_no', type: 'varchar' },
      { name: 'order_date', type: 'datetime' },
      { name: 'customer_id', type: 'int' },
      { name: 'grand_total', type: 'decimal' },
      { name: 'status', type: 'varchar' }
    ])
  ];

  // 1. "Top 10 customer" should pick businesspartners (not customer_complaint) and filter bp_type
  {
    const candidates = scoreCandidateTables('Top 10 customer', efsLikeObjects);
    assert.strictEqual(candidates[0].obj.object_name, 'businesspartners', 'Should rank businesspartners above customer_complaint');

    const pool = createMockPool((sqlText) => {
      if (/COUNT\(\*\)/i.test(sqlText)) return { recordset: [{ cnt: 25 }] };
      return {
        recordset: [
          { id: 1, card_code: 'C001', card_name: 'Acme Corp', bp_type: 'C', account_balance: 50000 }
        ]
      };
    });

    const res = await trySchemaAwareQuery(pool, pool, 1, 'Top 10 customer', efsLikeObjects, { user: { id: 1, is_super_user: 1 } });
    assert(res, 'Should return a result');
    assert.strictEqual(res.intent, 'SCHEMA_AWARE_QUERY');
    assert(res.generatedQuery.includes('[dbo].[businesspartners]'), 'Should query businesspartners');
    assert(res.generatedQuery.includes('TOP 10'), 'Should apply TOP 10');
    assert(res.generatedQuery.includes("IN ('c', 'customer', 'both')"), 'Should filter for customers in businesspartners');
    assert(res.generatedQuery.includes('ORDER BY [account_balance] DESC'), 'Should order by account_balance');
  }

  // 2. "sales top 10 customers" should pick sales_invoice (not batches_sales) and GROUP BY customer
  {
    const candidates = scoreCandidateTables('sales top 10 customers', efsLikeObjects);
    assert.strictEqual(candidates[0].obj.object_name, 'sales_invoice', 'Should rank sales_invoice above batches_sales');

    const pool = createMockPool(() => ({
      recordset: [
        { customer_code: 'C001', customer_name: 'Acme Corp', record_count: 12, total_net_total: 150000 }
      ]
    }));

    const res = await trySchemaAwareQuery(pool, pool, 1, 'sales top 10 customers', efsLikeObjects, { user: { id: 1, is_super_user: 1 } });
    assert(res, 'Should return a result');
    assert.strictEqual(res.intent, 'SCHEMA_AWARE_AGGREGATE');
    assert(res.generatedQuery.includes('[dbo].[sales_invoice]'), 'Should query sales_invoice');
    assert(res.generatedQuery.includes('GROUP BY f.[customer_code], f.[customer_name]'), 'Should group by customer');
    assert(res.generatedQuery.includes('SUM(ISNULL(f.[net_total], 0))'), 'Should sum net_total');
    assert(res.generatedQuery.includes('TOP 10'), 'Should apply TOP 10');
  }

  // 3. Auto-JOIN when fact table only has customer_id FK (custom non-EFS DB)
  {
    const customDbObjects = [
      makeObj('customers', [
        { name: 'id', type: 'int' },
        { name: 'code', type: 'varchar' },
        { name: 'name', type: 'nvarchar' }
      ]),
      makeObj('orders', [
        { name: 'id', type: 'int' },
        { name: 'order_date', type: 'date' },
        { name: 'customer_id', type: 'int' },
        { name: 'total_amount', type: 'decimal' },
        { name: 'status', type: 'varchar' }
      ])
    ];

    const pool = createMockPool(() => ({
      recordset: [
        { code: 'CUST1', name: 'Global Tech', record_count: 5, total_total_amount: 92000 }
      ]
    }));

    const res = await trySchemaAwareQuery(pool, pool, 2, 'top 5 customers by order amount this month', customDbObjects, { user: { id: 1, is_super_user: 1 } });
    assert(res, 'Should return result for custom DB');
    assert.strictEqual(res.intent, 'SCHEMA_AWARE_AGGREGATE');
    assert(res.generatedQuery.includes('LEFT JOIN [dbo].[customers] d ON f.[customer_id] = d.[id]'), 'Should auto-join customers');
    assert(res.generatedQuery.includes('TOP 5'), 'Should apply TOP 5');
    assert(res.generatedQuery.includes('@fromDate'), 'Should parameterize date filter');
  }

  // 4. Scalar total query ("total sales this year")
  {
    const pool = createMockPool(() => ({
      recordset: [{ record_count: 42, total_value: 250000, average_value: 5952.38 }]
    }));

    const res = await trySchemaAwareQuery(pool, pool, 1, 'total sales this year', efsLikeObjects, { user: { id: 1, is_super_user: 1 } });
    assert(res, 'Should return scalar total');
    assert.strictEqual(res.intent, 'SCHEMA_AWARE_TOTAL');
    assert(res.generatedQuery.includes('SUM(ISNULL([net_total], 0))'), 'Should sum net_total');
    assert(res.reply.includes('2,50,000') || res.reply.includes('250,000'), 'Should format total in reply');
  }

  // 5. Schema metadata query ("list tables")
  {
    const pool = createMockPool(() => ({ recordset: [] }));
    const res = await trySchemaAwareQuery(pool, pool, 1, 'what tables are in this database?', efsLikeObjects, { user: { id: 1, is_super_user: 1 } });
    assert(res, 'Should return schema list');
    assert.strictEqual(res.intent, 'SCHEMA_LIST_TABLES');
    assert.strictEqual(res.table.rows.length, 5);
  }

  // 6. Empty table fallback: if #1 candidate has 0 rows, try #2 candidate
  {
    const twoTableObjects = [
      makeObj('customer_feedback', [
        { name: 'id', type: 'int' },
        { name: 'customer_name', type: 'nvarchar' }
      ]),
      makeObj('customers', [
        { name: 'id', type: 'int' },
        { name: 'customer_name', type: 'nvarchar' }
      ])
    ];
    const pool = createMockPool((sqlText) => {
      if (sqlText.includes('customer_feedback')) return { recordset: [{ total_count: 0, cnt: 0 }] };
      if (/COUNT\(\*\)/i.test(sqlText)) return { recordset: [{ total_count: 3, cnt: 3 }] };
      return { recordset: [{ id: 1, customer_name: 'Alpha' }] };
    });

    const res = await trySchemaAwareQuery(pool, pool, 3, 'how many customer', twoTableObjects, { user: { id: 1, is_super_user: 1 } });
    assert(res, 'Should fall back to populated table');
    assert(res.reply.includes('customers'), 'Should report count from customers instead of empty customer_feedback');
  }

  // 7. Phase G.1 Defect 1: Overall stock uses COUNT(DISTINCT f.[item_id]) and preserves available_stock
  {
    const stockObjects = [
      makeObj('stocks', [
        { name: 'id', type: 'int' },
        { name: 'item_id', type: 'int' },
        { name: 'warehouse_id', type: 'int' },
        { name: 'in_qty', type: 'decimal' },
        { name: 'out_qty', type: 'decimal' }
      ]),
      makeObj('items', [
        { name: 'id', type: 'int' },
        { name: 'item_no', type: 'varchar' },
        { name: 'name', type: 'nvarchar' }
      ])
    ];
    const stockPool = createMockPool((sqlText) => {
      if (sqlText.includes('total_groups')) {
        assert(sqlText.includes('COUNT(DISTINCT f.[item_id])'), 'Must count distinct f.[item_id], not d.[item_no]');
        return { recordset: [{ total_groups: 1914, total_in: 40598, total_out: 20156, available_stock: 20442 }] };
      }
      return { recordset: [{ item_no: 'Q9', name: 'LAT PULL', total_in: 10, total_out: 2, available_stock: 8 }] };
    });
    const res = await trySchemaAwareQuery(stockPool, stockPool, 1, 'overall stock', stockObjects, { user: { id: 1, is_super_user: 1 } });
    assert.strictEqual(res.intent, 'SCHEMA_AWARE_STOCK_SUMMARY');
    assert.strictEqual(res.keyMetrics.find(m => m.label === 'Total Items').value, '1914');
    assert.strictEqual(res.keyMetrics.find(m => m.label === 'Available Stock').value, '20,442');
  }

  // 8. Phase G.1 Defect 2: Payroll header (payroll_process) vs line/employee (payroll_process_items)
  {
    const payrollObjects = [
      makeObj('payroll_process', [
        { name: 'id', type: 'int' },
        { name: 'process_no', type: 'varchar' },
        { name: 'document_date', type: 'date' },
        { name: 'status', type: 'varchar' }
      ]),
      makeObj('payroll_process_items', [
        { name: 'id', type: 'int' },
        { name: 'parent_id', type: 'int' },
        { name: 'employee_id', type: 'int' },
        { name: 'net_salary', type: 'decimal' }
      ])
    ];
    const zeroPool = createMockPool((sqlText) => {
      if (/COUNT\(\*\)/i.test(sqlText)) return { recordset: [{ total_count: 0, cnt: 0 }] };
      return { recordset: [] };
    });

    const countRes = await trySchemaAwareQuery(zeroPool, zeroPool, 1, 'How many payroll processes?', payrollObjects, { user: { id: 1, is_super_user: 1 } });
    assert.strictEqual(countRes.spec.table, 'payroll_process', 'Count must prefer payroll_process header even when 0 rows');

    const hdrRes = await trySchemaAwareQuery(zeroPool, zeroPool, 1, 'Show payroll process details', payrollObjects, { user: { id: 1, is_super_user: 1 } });
    assert.strictEqual(hdrRes.spec.table, 'payroll_process', 'Payroll process details should select payroll_process');

    const empRes = await trySchemaAwareQuery(zeroPool, zeroPool, 1, 'Show payroll employee-wise details', payrollObjects, { user: { id: 1, is_super_user: 1 } });
    assert.strictEqual(empRes.spec.table, 'payroll_process_items', 'Employee-wise payroll details should select payroll_process_items');
  }

  console.log('All 8 schemaAwareQueryEngine tests passed!');
}

runTests().catch((err) => {
  console.error('Test failed:', err);
  process.exit(1);
});
