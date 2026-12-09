/**
 * Comprehensive Regression & Intelligence Test Suite
 * Covers Sections 13 A-G:
 *  A. Same-Intent Equivalence & "All Employees" Bug Regression (English, Typos, Tamil, Tanglish)
 *  B. Spelling & Typo Tolerance across Sales, Purchase, Inventory & Finance
 *  C. Entity Extraction & Keyword Collision Protection (e.g. SKALE FITNESS, Doc Nos, Dates)
 *  D. Unsupported, Ambiguous, Invalid Dates & Missing-Entity Clarification
 *  E. Universal Date Format Equivalence Inside Intent Execution
 *  F. Multi-Turn Follow-Up Chains & Standalone Context Isolation
 *  G. Module Coverage & Fail-Closed RBAC Permission Enforcement
 *
 * Strictly offline (mocked DB pool, mocked model helpers, CHATBOT_LLM_MODE=off).
 */
process.env.CHATBOT_LLM_MODE = 'off';

const assert = require('assert');
const nluCore = require('../../../chatbot/nlu-core');
const { normalizeUserQuery } = require('../../../chatbot/normalizer');
const { matchSpecByKeywords } = require('../../../chatbot/keywordFallback');
const { compileAndExecuteSpec } = require('../../../chatbot/specCompiler');
const memory = require('../../../chatbot/memory');
const { formatDate } = require('../../../chatbot/dateResolver');
const SalesInvoice = require('../../../server/models/SalesInvoice');
const Target = require('../../../server/models/Target');

// Stub Express-header-coupled model helpers with safe offline mocks
SalesInvoice.getCustomerAging = async () => ({
  summary: { totalOutstanding: 5000, bucket0_30: 5000, bucket31_60: 0, bucket61_90: 0, bucket90Plus: 0 },
  invoices: [{ invoice_no: 'INV-100', balance: 5000 }]
});

Target.getTargetReport = async () => ({
  reportRows: [
    {
      employee_id: 2,
      employee_name: 'Arun K',
      target_amount: 500000,
      achieved_amount: 325000,
      achievement_pct: 65
    }
  ]
});

function createMockPool({ denyPermissions = false } = {}) {
  const capturedQueries = [];

  const pool = {
    capturedQueries,
    request() {
      const inputs = {};
      return {
        input(name, typeOrVal, maybeVal) {
          inputs[name] = maybeVal !== undefined ? maybeVal : typeOrVal;
          return this;
        },
        async query(sqlText) {
          capturedQueries.push({ sql: sqlText, inputs: { ...inputs } });

          if (/users?_menu_access|menu_settings|role_permissions|menu_permissions/i.test(sqlText)) {
            return { recordset: denyPermissions ? [] : [{ has_access: 1, can_view: 1 }] };
          }
          if (/businesspartners/i.test(sqlText)) {
            const joined = Object.values(inputs).join(' ');
            if (/V0030/i.test(joined) || /VENDOR/i.test(joined)) {
              return { recordset: [{ id: 11, code: 'V0030', name: 'VENDOR ONE', type: 'Vendor', balance: 2500, phone: '888', email: 'v@b.com' }] };
            }
            if (/ARUN/i.test(joined)) {
              return { recordset: [] };
            }
            return { recordset: [{ id: 10, code: 'C8604', name: 'SKALE FITNESS', type: 'Customer', balance: 5000, phone: '999', email: 'a@b.com' }] };
          }
          if (/FROM\s+employee\b/i.test(sqlText) || /\bemployee\b/i.test(sqlText)) {
            const joined = Object.values(inputs).join(' ');
            if (/All Employees/i.test(joined)) {
              throw new Error('BUG: resolveEmployee must NEVER be called for sentinel "All Employees"');
            }
            if (/Chennai branch/i.test(joined)) {
              throw new Error('BUG: resolveEmployee must NEVER be called for "Chennai branch"');
            }
            if (/VinothKumar/i.test(joined)) {
              return { recordset: [{ id: 1, first_name: 'VinothKumar', last_name: '', code: 'E001', name: 'VinothKumar', total_count: 1 }] };
            }
            return { recordset: [{ id: 2, first_name: 'Arun', last_name: 'K', code: 'E002', name: 'Arun K', total_count: 5 }] };
          }
          if (/items\b/i.test(sqlText)) {
            return { recordset: [{ id: 3, item_code: 'IT01', name: 'Treadmill', qty: 12, stock: 12, on_hand: 12, warehouse_name: 'Main' }] };
          }
          if (/sales_invoice/i.test(sqlText)) {
            return { recordset: [{ total_sales: 250000, invoice_count: 8, month_label: '2026-11', status: 'Open', count: 8, total_val: 250000 }] };
          }
          if (/purchase_orders|purchase_invoice/i.test(sqlText)) {
            return { recordset: [{ total_purchase: 120000, po_count: 4 }] };
          }
          if (/incoming_payments/i.test(sqlText)) {
            return { recordset: [{ total_received: 75000, receipt_count: 6 }] };
          }
          if (/outgoing_payments/i.test(sqlText)) {
            return { recordset: [{ total_paid: 45000, payment_count: 3 }] };
          }
          return {
            recordset: [{
              total_count: 5,
              count: 5,
              total_val: 10000,
              status: 'Open',
              doc_type: 'Sales Invoice',
              doc_no: 'INV-26-11-26',
              doc_date: new Date('2026-11-26'),
              total: 10000,
              partner_name: 'SKALE FITNESS'
            }]
          };
        }
      };
    }
  };
  return pool;
}

async function runAsk(queryText, { convId = 'ui-test', user = { id: 1, name: 'Admin', is_super_user: 1 }, pool }) {
  const norm = normalizeUserQuery(queryText);
  const cleanMsg = norm.normalized || queryText;
  const understandRes = await nluCore.understand(cleanMsg, 'energy-fitness', {
    pool,
    user,
    userId: user.id,
    convId
  });
  if (understandRes.isHandled) {
    return { norm, understandRes, execRes: understandRes.response };
  }
  if (understandRes.spec) {
    const execRes = await compileAndExecuteSpec(understandRes.spec, { pool, user, rawQuery: queryText });
    return { norm, understandRes, execRes };
  }
  return { norm, understandRes, execRes: null };
}

(async () => {
  console.log('\n====================================================================');
  console.log('  UNIVERSAL INTELLIGENCE & ZERO-REGRESSION TEST SUITE');
  console.log('====================================================================\n');

  const today = new Date();
  const yest = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
  const dayBeforeYest = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 2);
  const yestYmd = formatDate(yest);
  const dayBeforeYestYmd = formatDate(dayBeforeYest);

  // ------------------------------------------------------------------
  // A. "yesterday sale value" Bug Fix + Same-Intent Equivalence
  // ------------------------------------------------------------------
  console.log('A. Bug Reproduction Fix ("All Employees") & Sales Value Equivalence:');
  {
    const pool = createMockPool();
    const convId = 'test-all-emp-poison';
    memory.clear(convId);
    // Replicate exact pre-bug state saved in session/DB from prior All-Employees query
    memory.addEntry(convId, {
      role: 'user',
      message: 'total sales this month',
      spec: {
        task: 'aggregate',
        intent: 'GET_EMPLOYEE_SALES',
        entity: 'employee',
        entityRef: 'All Employees',
        resolvedId: null,
        metrics: ['sales_invoiced_total']
      }
    });

    const { execRes } = await runAsk('yesterday sale value', { convId, pool });
    assert.strictEqual(execRes.intent, 'GET_EMPLOYEE_SALES');
    assert(!/couldn't find an employee matching 'All Employees'/i.test(execRes.reply), `Bug reproduced! Reply: ${execRes.reply}`);
    assert.strictEqual(execRes.data.fromDate, yestYmd);
    assert.strictEqual(execRes.data.toDate, yestYmd);
    assert.strictEqual(execRes.spec.entityRef, null);
    console.log('  ✓ Poisoned "All Employees" history no longer breaks "yesterday sale value"');
  }

  const salesEquivalents = [
    'yesterday sale value',
    'Yesterday sales amount',
    'How much did we sell yesterday?',
    "What is yesterday's turnover?",
    'Show yesterday revenue',
    'Sales total for yesterday',
    'Yestarday sale ammount',
    'Yesterday sales evlo?',
    'Nethu sales amount sollu',
    'நேற்று விற்பனை எவ்வளவு?'
  ];
  for (const phrase of salesEquivalents) {
    const pool = createMockPool();
    const convId = 'test-sales-eq';
    memory.clear(convId);
    const { understandRes, execRes } = await runAsk(phrase, { convId, pool });
    assert.strictEqual(understandRes.spec.entityRef, null, `Unexpected entityRef for "${phrase}": ${understandRes.spec.entityRef}`);
    assert.strictEqual(execRes.intent, 'GET_EMPLOYEE_SALES', `Unexpected intent for "${phrase}"`);
    assert.strictEqual(execRes.data.fromDate, yestYmd, `fromDate mismatch for "${phrase}"`);
    assert.strictEqual(execRes.data.toDate, yestYmd, `toDate mismatch for "${phrase}"`);
    assert(/2,50,000|All Employees/i.test(execRes.reply), `Unexpected reply for "${phrase}": ${execRes.reply}`);
    console.log(`  ✓ "${phrase}" -> GET_EMPLOYEE_SALES (${yestYmd})`);
  }

  // ------------------------------------------------------------------
  // B. Spelling Tolerance & Multilingual Across Modules
  // ------------------------------------------------------------------
  console.log('\nB. Spelling & Typo Tolerance Across Modules:');
  {
    const typoCases = [
      { q: 'pendng sales orders', expectedIntent: 'GET_PENDING_ORDERS' },
      { q: 'purchse total this month', expectedIntent: 'GET_PURCHASE_TOTAL' },
      { q: 'inventry of Treadmill', expectedIntent: 'GET_STOCK_LEVEL' },
      { q: 'avilable stock of Treadmill', expectedIntent: 'GET_STOCK_LEVEL' },
      { q: 'suppiler balnce of V0030', expectedIntent: 'GET_ACCOUNT_BALANCE' },
      { q: 'recivable aging of C8604', expectedIntent: 'GET_CUSTOMER_AGING' },
      { q: 'total paymnts this month', expectedIntent: 'GET_PAYMENTS_TOTAL' },
      { q: 'total receipts this month', expectedIntent: 'GET_RECEIPTS_TOTAL' },
      { q: 'how many invoices this month', expectedIntent: 'GET_INVOICE_COUNT' },
      { q: 'target of Arun', expectedIntent: 'GET_EMPLOYEE_TARGET' },
      { q: 'ledgr of C8604', expectedIntent: 'GET_LEDGER' },
      { q: 'nethu kolmuthal evlo', expectedIntent: 'GET_PURCHASE_TOTAL' },
      { q: 'நேற்று கொள்முதல் எவ்வளவு?', expectedIntent: 'GET_PURCHASE_TOTAL' }
    ];
    for (const tc of typoCases) {
      const pool = createMockPool();
      memory.clear('test-typo');
      const { execRes } = await runAsk(tc.q, { convId: 'test-typo', pool });
      assert.strictEqual(execRes.intent, tc.expectedIntent, `Typo/multilingual query "${tc.q}" resolved to ${execRes.intent} instead of ${tc.expectedIntent}`);
      console.log(`  ✓ "${tc.q}" -> ${execRes.intent}`);
    }
  }

  // ------------------------------------------------------------------
  // C. Entity Extraction & Collision Protection
  // ------------------------------------------------------------------
  console.log('\nC. Entity Extraction & Collision Protection:');
  {
    const normSkale = normalizeUserQuery('how much does SKALE FITNESS owe');
    assert(normSkale.normalized.includes('SKALE'), `SKALE corrupted to "${normSkale.normalized}"`);

    const pool = createMockPool();
    memory.clear('test-col');

    const r1 = await runAsk('how much does SKALE FITNESS owe', { convId: 'test-col', pool });
    assert.strictEqual(r1.understandRes.spec.entityRef, 'SKALE FITNESS');
    assert.strictEqual(r1.execRes.intent, 'GET_ACCOUNT_BALANCE');

    const r2 = await runAsk('Sales total for 26-11-2026', { convId: 'test-col', pool });
    assert.strictEqual(r2.understandRes.spec.entityRef, null);
    assert.strictEqual(r2.execRes.data.fromDate, '2026-11-26');
    assert.strictEqual(r2.execRes.data.toDate, '2026-11-26');

    const r3 = await runAsk('Status of invoice INV-26-11-26', { convId: 'test-col', pool });
    assert.strictEqual(r3.understandRes.spec.docNo, 'INV-26-11-26');
    assert.strictEqual(r3.execRes.intent, 'GET_DOCUMENT_STATUS');

    const r4 = matchSpecByKeywords('sales of VinothKumar in June');
    assert.strictEqual(r4.entityRef, 'VinothKumar');
    assert.strictEqual(r4.period, 'June');

    console.log('  ✓ Proper noun "SKALE FITNESS", date-in-sentence, invoice no INV-26-11-26, and employee VinothKumar preserved cleanly');
  }

  // ------------------------------------------------------------------
  // D. Invalid Dates, Unclear & Unsupported Guards
  // ------------------------------------------------------------------
  console.log('\nD. Invalid Dates, Unclear & Unsupported Guards:');
  {
    const pool = createMockPool();
    memory.clear('test-guards');

    const invDate = await runAsk('29-02-2026 sales value', { convId: 'test-guards', pool });
    assert(/Invalid date "29-02-2026"|February 2026 only has 28 days/i.test(invDate.execRes.reply), `Expected invalid date block, got: ${invDate.execRes.reply}`);
    assert(!pool.capturedQueries.some(q => /sales_invoice/i.test(q.sql)), 'Invalid date must NEVER query sales_invoice SQL');

    const unclear = await runAsk('sales', { convId: 'test-guards', pool });
    assert.strictEqual(unclear.execRes.intent, 'UNCLEAR');

    const unsup1 = await runAsk('top vendors by purchases', { convId: 'test-guards', pool });
    assert.strictEqual(unsup1.understandRes.spec.task, 'unsupported');
    assert(/I can't do ranking vendors by purchases/i.test(unsup1.execRes.reply));

    const unsup2 = await runAsk('how many sales orders for C8604 this month', { convId: 'test-guards', pool });
    assert.strictEqual(unsup2.understandRes.spec.task, 'unsupported');
    assert(/I can't do sales order counts for a specific customer/i.test(unsup2.execRes.reply));

    console.log('  ✓ Invalid calendar date blocked, single-word unclear & unsupported checks preserved');
  }

  // ------------------------------------------------------------------
  // E. Date Format Equivalence End-to-End Through Intent Pipeline
  // ------------------------------------------------------------------
  console.log('\nE. Date Format Consistency Through Full Intent Pipeline:');
  {
    const singleDateQueries = [
      '26-11-2026 sales value',
      '26/11/2026 sales value',
      '2026-11-26 sales value',
      '26-Nov-2026 sales value',
      'Nov 26, 2026 sales value'
    ];
    for (const q of singleDateQueries) {
      const pool = createMockPool();
      memory.clear('test-dates');
      const { execRes } = await runAsk(q, { convId: 'test-dates', pool });
      assert.strictEqual(execRes.data.fromDate, '2026-11-26');
      assert.strictEqual(execRes.data.toDate, '2026-11-26');
    }

    const rangeQueries = [
      'sales revenue from 01-06-2026 to 31-10-2026',
      'sales value between 01-Jun-2026 and 31-Oct-2026',
      'June 1, 2026 to October 31, 2026 sales amount'
    ];
    for (const q of rangeQueries) {
      const pool = createMockPool();
      memory.clear('test-dates');
      const { execRes } = await runAsk(q, { convId: 'test-dates', pool });
      assert.strictEqual(execRes.data.fromDate, '2026-06-01');
      assert.strictEqual(execRes.data.toDate, '2026-10-31');
    }
    console.log('  ✓ Single dates and multi-format ranges normalize identically to SQL boundaries');
  }

  // ------------------------------------------------------------------
  // F. Section 7 Multi-Turn Follow-Up & Context Isolation
  // ------------------------------------------------------------------
  console.log('\nF. Multi-Turn Follow-Up Conversation & Context Isolation:');
  {
    const pool = createMockPool();
    const conv7 = 'test-chain-7';
    memory.clear(conv7);

    const t1 = await runAsk("Show yesterday's sales.", { convId: conv7, pool });
    assert.strictEqual(t1.execRes.intent, 'GET_EMPLOYEE_SALES');
    assert.strictEqual(t1.execRes.data.fromDate, yestYmd);
    assert.strictEqual(t1.execRes.spec.entityRef, null);
    memory.addEntry(conv7, { role: 'assistant', message: "Show yesterday's sales.", spec: t1.execRes.spec });

    const t2 = await runAsk('What about the previous day?', { convId: conv7, pool });
    assert.strictEqual(t2.execRes.intent, 'GET_EMPLOYEE_SALES');
    assert.strictEqual(t2.execRes.data.fromDate, dayBeforeYestYmd);
    assert.strictEqual(t2.execRes.data.toDate, dayBeforeYestYmd);
    assert.strictEqual(t2.execRes.spec.entityRef, null);
    memory.addEntry(conv7, { role: 'assistant', message: 'What about the previous day?', spec: t2.execRes.spec });

    const t3 = await runAsk('Show the same for Chennai branch.', { convId: conv7, pool });
    assert.strictEqual(t3.execRes.intent, 'UNSUPPORTED');
    assert(/branch/i.test(t3.execRes.reply));

    const t4 = await runAsk('Compare it with last week.', { convId: conv7, pool });
    assert.strictEqual(t4.execRes.intent, 'UNSUPPORTED');
    assert(/comparison|last week/i.test(t4.execRes.reply));

    // Context isolation: standalone query after employee query must NOT leak VinothKumar
    const convIso = 'test-iso';
    memory.clear(convIso);
    const empTurn = await runAsk('sales of VinothKumar in June', { convId: convIso, pool });
    assert.strictEqual(empTurn.execRes.spec.entityRef, 'VinothKumar');
    memory.addEntry(convIso, { role: 'assistant', message: 'sales of VinothKumar in June', spec: empTurn.execRes.spec });

    const standaloneTurn = await runAsk('yesterday sale value', { convId: convIso, pool });
    assert.strictEqual(standaloneTurn.execRes.spec.entityRef, null, 'Standalone company sales leaked prior employee!');
    assert.strictEqual(standaloneTurn.execRes.data.fromDate, yestYmd);
    console.log('  ✓ Follow-up chain ("previous day", branch notice, comparison notice) + context isolation passed');
  }

  // ------------------------------------------------------------------
  // G. Fail-Closed Security & RBAC Permission Checks
  // ------------------------------------------------------------------
  console.log('\nG. Fail-Closed Security & RBAC Permission Checks:');
  {
    const deniedPool = createMockPool({ denyPermissions: true });
    const limitedUser = { id: 999, name: 'Limited', is_super_user: 0 };
    for (const q of ['yesterday sale value', 'purchse total this month', 'total receipts this month', 'inventry of Treadmill']) {
      memory.clear('test-rbac');
      const { execRes } = await runAsk(q, { convId: 'test-rbac', user: limitedUser, pool: deniedPool });
      assert.strictEqual(execRes.intent, 'FORBIDDEN', `Unauthorized user was NOT blocked for "${q}"`);
    }
    assert(!deniedPool.capturedQueries.some(x => /(sales_invoice|purchase_orders|incoming_payments|items)/i.test(x.sql)),
      'Unauthorized user triggered business SQL query!');

    // Unauthenticated null user fail-closed
    const noUserRes = await compileAndExecuteSpec(
      { task: 'aggregate', entity: 'employee', entityRef: null, metrics: ['sales_invoiced_total'], period: 'yesterday' },
      { pool: deniedPool, user: null }
    );
    assert.strictEqual(noUserRes.intent, 'FORBIDDEN');
    console.log('  ✓ RBAC & unauthenticated fail-closed checks blocked all restricted modules before SQL');
  }

  console.log('\n====================================================================');
  console.log('ALL UNIVERSAL INTELLIGENCE TESTS PASSED!');
  console.log('====================================================================\n');
})();
