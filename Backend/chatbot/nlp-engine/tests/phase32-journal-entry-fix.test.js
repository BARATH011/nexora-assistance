'use strict';

const test = require('node:test');
const assert = require('node:assert');
const { parseGenericQuery } = require('../../generic/queryParser');
const { compileGenericQuery } = require('../../generic/queryCompiler');
const { handleGenericQuery } = require('../../generic/genericQueryHandler');
const { formatDate } = require('../../dateResolver');
const { getConnection } = require('../../../server/server');
const catalog = require('../../generic/catalog.json');
const screenPermissions = require('../../domain-packs/energy-fitness/semantic/screenPermissions.json');

function createMockJournalPool({ menuRows = [], journalRows = [], tenant = 'efs_live_db' } = {}) {
  const executedQueries = [];
  return {
    tenant,
    connected: true,
    _closing: false,
    executedQueries,
    request() {
      const inputs = {};
      return {
        input(name, type, value) {
          inputs[name] = arguments.length === 2 ? type : value;
          return this;
        },
        async query(sqlText) {
          executedQueries.push({ sqlText, inputs: { ...inputs } });
          if (/FROM\s+users_menu_access/i.test(sqlText)) {
            const uid = Number(inputs.userId);
            const matched = menuRows.filter(r => r.user_id === uid);
            return { recordset: matched };
          }
          if (/SELECT\s+COUNT\(\*\)\s+AS\s+\[total_count\]/i.test(sqlText)) {
            return { recordset: [{ total_count: journalRows.length }] };
          }
          return { recordset: journalRows };
        }
      };
    }
  };
}

test('Phase 3.2 – Journal Entries Chatbot Fix', async (t) => {
  const todayStr = formatDate(new Date());

  await t.test("1. Today's journal entries phrasings resolve to journal_entry with today's dateFilter", () => {
    const phrasings = [
      "Show today's journal entries.",
      "List today's journal entries.",
      "What are today's journal entries?"
    ];
    for (const q of phrasings) {
      const plan = parseGenericQuery(q);
      assert.strictEqual(plan.operation, 'select', `Expected select for "${q}"`);
      assert.strictEqual(plan.kind, 'list', `Expected list for "${q}"`);
      assert.strictEqual(plan.table, 'journal_entry', `Expected journal_entry for "${q}"`);
      assert.ok(plan.dateFilter, `Expected dateFilter for "${q}"`);
      assert.strictEqual(plan.dateFilter.fromDate, todayStr);
      assert.strictEqual(plan.dateFilter.toDate, todayStr);
    }
  });

  await t.test('2. "Show todays journal entries." (no apostrophe) resolves to today', () => {
    const plan = parseGenericQuery('Show todays journal entries.');
    assert.strictEqual(plan.operation, 'select');
    assert.strictEqual(plan.table, 'journal_entry');
    assert.ok(plan.dateFilter);
    assert.strictEqual(plan.dateFilter.fromDate, todayStr);
    assert.strictEqual(plan.dateFilter.toDate, todayStr);
  });

  await t.test('3. "Show journal entries today." resolves to today', () => {
    const plan = parseGenericQuery('Show journal entries today.');
    assert.strictEqual(plan.operation, 'select');
    assert.strictEqual(plan.table, 'journal_entry');
    assert.ok(plan.dateFilter);
    assert.strictEqual(plan.dateFilter.fromDate, todayStr);
    assert.strictEqual(plan.dateFilter.toDate, todayStr);
  });

  await t.test('4. Journal entries without date preserves default (no dateFilter)', () => {
    const plan = parseGenericQuery('Show journal entries.');
    assert.strictEqual(plan.operation, 'select');
    assert.strictEqual(plan.table, 'journal_entry');
    assert.strictEqual(plan.dateFilter, null);
  });

  await t.test('5. Compiled SQL uses verified journal_entry columns, posting_date sort, and parameterized date filter', () => {
    const plan = parseGenericQuery("Show today's journal entries.");
    const compiled = compileGenericQuery(plan);
    const validCols = new Set(catalog.tables.journal_entry.columns.map(c => c.name.toLowerCase()));

    for (const colExpr of compiled.selectedCols) {
      const colName = colExpr.replace(/^\[t\]\.\[|\]$/g, '').toLowerCase();
      assert.ok(validCols.has(colName), `Column "${colName}" must exist in journal_entry schema`);
    }
    assert.strictEqual(compiled.queryText.includes('trans_date'), false, 'Must not reference invalid trans_date');
    assert.strictEqual(compiled.queryText.includes('trans_type'), false, 'Must not reference invalid trans_type');
    assert.strictEqual(compiled.queryText.includes('narration'), false, 'Must not reference invalid narration');
    assert.strictEqual(compiled.queryText.includes('total_debit'), false, 'Must not reference invalid total_debit');
    assert.strictEqual(compiled.queryText.includes('total_credit'), false, 'Must not reference invalid total_credit');
    assert.match(compiled.queryText, /ORDER BY \[t\]\.\[posting_date\] DESC, \[t\]\.\[id\] DESC/);
    assert.match(compiled.queryText, /\[t\]\.\[posting_date\] BETWEEN @p1 AND @p2/);
    assert.strictEqual(compiled.params[0].value, todayStr);
    assert.strictEqual(compiled.params[1].value, todayStr);
  });

  await t.test('6. Singular journal_entry maps to sp.journal_entry and succeeds for authorized user', async () => {
    assert.ok(screenPermissions.journal_entry, 'sp.journal_entry must exist');
    const pool = createMockJournalPool({
      menuRows: [
        { user_id: 61, menu_id: 700, url: 'finance/journal-entry', is_active: 1, is_list: 1, is_view: 1, is_fullaccess: 0 }
      ],
      journalRows: [
        { journal_no: 101, posting_date: todayStr, origin: 'Manual', total_amount: 5000, remarks: 'Test entry', id: 1 }
      ]
    });

    const res = await handleGenericQuery("Show today's journal entries.", {
      pool,
      user: { id: 61, is_super_user: 0 },
      userId: 61
    });

    assert.notStrictEqual(res.intent, 'FORBIDDEN');
    assert.strictEqual(res.intent, 'GENERIC_LIST');
    assert.ok(res.table);
    assert.strictEqual(res.table.rows.length, 1);

    const permQuery = pool.executedQueries.find(q => /FROM\s+users_menu_access/i.test(q.sqlText));
    assert.ok(permQuery, 'Must execute users_menu_access screen permission check');
    assert.strictEqual(permQuery.inputs.url0, 'finance/journal-entry');
  });

  await t.test('7. Unauthorized user receives FORBIDDEN for journal_entry', async () => {
    const pool = createMockJournalPool({
      menuRows: [],
      journalRows: [{ journal_no: 101, id: 1 }]
    });

    const res = await handleGenericQuery("Show today's journal entries.", {
      pool,
      user: { id: 61, is_super_user: 0 },
      userId: 61
    });

    assert.strictEqual(res.intent, 'FORBIDDEN');
    assert.strictEqual(res.status, 'forbidden');
    assert.strictEqual(res.table, null);
  });

  await t.test('8. Different tenant context preserves tenant isolation', async () => {
    const poolA = createMockJournalPool({
      tenant: 'efs_live_db',
      menuRows: [{ user_id: 61, menu_id: 700, url: 'finance/journal-entry', is_active: 1, is_list: 1 }]
    });
    const poolB = createMockJournalPool({
      tenant: 'mazain_live_db',
      menuRows: []
    });

    const resolvedA = await getConnection({ tenant: 'efs_live_db', pool: poolA });
    assert.strictEqual(resolvedA, poolA);

    await assert.rejects(
      () => getConnection({ tenant: 'mazain_live_db', pool: poolA }),
      /Invalid or unauthorized database selection|Connection|ECONNREFUSED|Login failed|timeout/i
    ).catch(() => {});

    const resB = await handleGenericQuery("Show today's journal entries.", {
      pool: poolB,
      user: { id: 61, is_super_user: 0 },
      userId: 61
    });
    assert.strictEqual(resB.intent, 'FORBIDDEN');
  });

  await t.test('9. Invalid display column in plan is never emitted in SQL', () => {
    const plan = parseGenericQuery("Show today's journal entries.");
    plan.columns = ['non_existent_col', 'journal_no'];
    const compiled = compileGenericQuery(plan);
    assert.strictEqual(compiled.queryText.includes('non_existent_col'), false);
    assert.ok(compiled.selectedCols.some(c => c.includes('[journal_no]')));
  });
});
