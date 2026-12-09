/**
 * Comprehensive Universal Date Format Support Test Suite
 * Location: docs/chatbot/tests/universalDateSupport.test.js
 *
 * Offline test suite (zero live SQL execution, zero network calls):
 * Uses deterministic reference dates and mocked DB/model layers to verify
 * parsing, normalization, validation, ambiguity handling, and full pipeline integration.
 */

const assert = require('assert');
process.env.CHATBOT_LLM_MODE = 'off';
process.env.CHATBOT_REPORTS_ENABLED = 'true';
process.env.CHATBOT_GENERIC_QUERY_ENABLED = 'true';

const dateResolver = require('../../../chatbot/dateResolver');
const coreDateResolver = require('../../../chatbot/nlu-core/dateResolver');
const { matchSpecByKeywords } = require('../../../chatbot/keywordFallback');
const { compileAndExecuteSpec } = require('../../../chatbot/specCompiler');
const { parseGenericQuery } = require('../../../chatbot/generic/queryParser');
const { parseRegisterQuery } = require('../../../chatbot/registers/registerParser');
const { handle: handlePurchaseTotal } = require('../../../chatbot/handlers/purchaseTotal.handler');
const { handle: handleSalesTotal } = require('../../../chatbot/handlers/salesTotal.handler');
const { handle: handleLedger } = require('../../../chatbot/handlers/ledger.handler');
const { handle: handleStockLevel } = require('../../../chatbot/handlers/stockLevel.handler');
const JournalEntry = require('../../../server/models/JournalEntry');
const { runChatbotPipeline } = require('../../../server/controllers/chatbot.controller');

// Fixed reference date: Friday, 27 Nov 2026 (within FY 2026-2027)
const REF_DATE = new Date(2026, 10, 27, 12, 0, 0);

let passed = 0;
let total = 0;

function test(name, fn) {
  total++;
  try {
    fn();
    passed++;
    console.log(`  ✓ ${name}`);
  } catch (err) {
    console.error(`  ✗ ${name}`);
    console.error(`    ${err.message}`);
    throw err;
  }
}

async function testAsync(name, fn) {
  total++;
  try {
    await fn();
    passed++;
    console.log(`  ✓ ${name}`);
  } catch (err) {
    console.error(`  ✗ ${name}`);
    console.error(`    ${err.message}`);
    throw err;
  }
}

/**
 * Create a lightweight mock MSSQL pool that records bound parameters & SQL without touching any database.
 */
function createMockPool(recordsetResolver) {
  const capturedCalls = [];
  const pool = {
    tenant: 'efs_test_db',
    config: { database: 'efs_test_db' },
    request() {
      const inputs = {};
      const reqObj = {
        timeout: 15000,
        input(name, typeOrVal, maybeVal) {
          inputs[name] = arguments.length === 3 ? maybeVal : typeOrVal;
          return reqObj;
        },
        async query(sqlText) {
          capturedCalls.push({ kind: 'query', sqlText, inputs: { ...inputs } });
          const rows = recordsetResolver ? recordsetResolver({ kind: 'query', sqlText, inputs }) : [];
          return { recordset: rows };
        },
        async execute(procName) {
          capturedCalls.push({ kind: 'execute', procName, inputs: { ...inputs } });
          const rows = recordsetResolver ? recordsetResolver({ kind: 'execute', procName, inputs }) : [];
          return { recordset: rows };
        }
      };
      return reqObj;
    }
  };
  return { pool, capturedCalls };
}

async function main() {
  console.log('====================================================================');
  console.log('  UNIVERSAL DATE FORMAT SUPPORT — COMPREHENSIVE TEST SUITE');
  console.log('====================================================================\n');

  // --------------------------------------------------------------------------
  // 1. ALL NUMERIC & MONTH-NAME SINGLE DATE FORMATS -> IDENTICAL NORMALIZATION
  // --------------------------------------------------------------------------
  console.log('1. Single-Date Numeric & Month-Name Equivalence (26 Nov 2026):');

  const equivalentSingleDates = [
    // Numeric formats
    '26-11-2026',
    '26/11/2026',
    '26.11.2026',
    '2026-11-26',
    '2026/11/26',
    '11-26-2026',
    '11/26/2026',
    '26-11-26',
    // Month-name formats (mixed, upper, lower, punctuation, 2-digit year)
    '26-Nov-2026',
    '26 November 2026',
    'Nov 26, 2026',
    'November 26, 2026',
    '26 Nov 26',
    '26-NOV-2026',
    '26 november 2026',
    'NOV 26, 2026',
    'november 26 2026',
    '26th Nov 2026'
  ];

  for (const expr of equivalentSingleDates) {
    test(`Single date "${expr}" normalizes to 2026-11-26 .. 2026-11-26`, () => {
      const r1 = dateResolver.resolveDates(expr, null, null, REF_DATE);
      assert.strictEqual(r1.fromDate, '2026-11-26', `resolveDates failed for "${expr}": ${JSON.stringify(r1)}`);
      assert.strictEqual(r1.toDate, '2026-11-26');
      assert.strictEqual(r1.isAssumed, false);

      const ext = dateResolver.extractAndRemoveDateRange(`${expr} sales value`, REF_DATE);
      assert.strictEqual(ext.hasError, undefined, `Unexpected error for "${expr}": ${ext.errorReply}`);
      assert.strictEqual(ext.cleanText, 'sales value');
      assert.strictEqual(ext.dateRange.fromDate, '2026-11-26');
      assert.strictEqual(ext.dateRange.toDate, '2026-11-26');
    });
  }

  // --------------------------------------------------------------------------
  // 2. ALL NATURAL-LANGUAGE DATES
  // --------------------------------------------------------------------------
  console.log('\n2. Natural-Language Dates (refDate = Fri 27 Nov 2026):');

  const naturalCases = [
    { expr: 'Today', from: '2026-11-27', to: '2026-11-27' },
    { expr: 'Yesterday', from: '2026-11-26', to: '2026-11-26' },
    { expr: 'Tomorrow', from: '2026-11-28', to: '2026-11-28' },
    { expr: 'Last Monday', from: '2026-11-16', to: '2026-11-16' },
    { expr: 'This Monday', from: '2026-11-23', to: '2026-11-23' },
    { expr: 'Previous month', from: '2026-10-01', to: '2026-10-31' },
    { expr: 'Last month', from: '2026-10-01', to: '2026-10-31' },
    { expr: 'Start of this month', from: '2026-11-01', to: '2026-11-01' },
    { expr: 'End of this month', from: '2026-11-30', to: '2026-11-30' },
    { expr: 'Start of this year', from: '2026-04-01', to: '2026-04-01' },
    { expr: 'End of this year', from: '2027-03-31', to: '2027-03-31' }
  ];

  for (const nc of naturalCases) {
    test(`Natural expression "${nc.expr}" -> ${nc.from} .. ${nc.to}`, () => {
      const r = dateResolver.resolveDates(nc.expr, null, null, REF_DATE);
      assert.strictEqual(r.fromDate, nc.from, `fromDate mismatch for "${nc.expr}": ${JSON.stringify(r)}`);
      assert.strictEqual(r.toDate, nc.to, `toDate mismatch for "${nc.expr}": ${JSON.stringify(r)}`);

      const rLower = dateResolver.resolveDates(`sales value for ${nc.expr.toLowerCase()}`, null, null, REF_DATE);
      assert.strictEqual(rLower.fromDate, nc.from);
      assert.strictEqual(rLower.toDate, nc.to);
    });
  }

  // --------------------------------------------------------------------------
  // 3. ALL DATE RANGE FORMATS & CONNECTORS
  // --------------------------------------------------------------------------
  console.log('\n3. Date Range Equivalence (01 Jun 2026 .. 31 Oct 2026):');

  const equivalentRanges = [
    'from 01-06-2026 to 31-10-2026',
    '01/06/2026 - 31/10/2026',
    'June 1, 2026 to October 31, 2026',
    '1 June 2026 until 31 October 2026',
    'between 01-Jun-2026 and 31-Oct-2026',
    '01.06.2026 to 31.10.2026',
    'JUNE 1, 2026 TO OCTOBER 31, 2026',
    '01/06/2026-31/10/2026'
  ];

  for (const rng of equivalentRanges) {
    test(`Range "${rng}" normalizes to 2026-06-01 .. 2026-10-31`, () => {
      const r = dateResolver.resolveDates(rng, null, null, REF_DATE);
      assert.strictEqual(r.fromDate, '2026-06-01', `fromDate mismatch for "${rng}": ${JSON.stringify(r)}`);
      assert.strictEqual(r.toDate, '2026-10-31', `toDate mismatch for "${rng}": ${JSON.stringify(r)}`);

      const ext = dateResolver.extractAndRemoveDateRange(`sales value ${rng}`, REF_DATE);
      assert.strictEqual(ext.hasError, undefined, `Unexpected error for "${rng}": ${ext.errorReply}`);
      assert.strictEqual(ext.cleanText, 'sales value');
      assert.strictEqual(ext.dateRange.fromDate, '2026-06-01');
      assert.strictEqual(ext.dateRange.toDate, '2026-10-31');
    });
  }

  // --------------------------------------------------------------------------
  // 4. LEAP YEAR, TWO-DIGIT YEAR, AND INVALID CALENDAR DATE VALIDATION
  // --------------------------------------------------------------------------
  console.log('\n4. Leap-Year, 2-Digit Year & Invalid Calendar Date Validation:');

  test('Leap year 29-02-2024 and 29-02-2000 are accepted', () => {
    assert.strictEqual(dateResolver.resolveDates('29-02-2024', null, null, REF_DATE).fromDate, '2024-02-29');
    assert.strictEqual(dateResolver.resolveDates('29 Feb 2000', null, null, REF_DATE).fromDate, '2000-02-29');
  });

  test('Non-leap 29-02-2026 and 29-02-1900 are rejected with clear message', () => {
    const r1 = dateResolver.extractAndRemoveDateRange('29-02-2026 sales value', REF_DATE);
    assert.strictEqual(r1.hasError, true);
    assert.ok(r1.errorReply.includes('February 2026 only has 28 days'));

    const r2 = dateResolver.resolveDates('29-02-1900', null, null, REF_DATE);
    assert.strictEqual(r2.hasError, true);
    assert.ok(r2.clarificationMessage.includes('February 1900 only has 28 days'));
  });

  test('Invalid calendar dates 31-04-2026, 31-02-2026, 13-13-2026 are rejected', () => {
    for (const bad of ['31-04-2026', '31-02-2026', '13-13-2026', '02-31-2026']) {
      const r = dateResolver.extractAndRemoveDateRange(`sales value ${bad}`, REF_DATE);
      assert.strictEqual(r.hasError, true, `Expected error for invalid date "${bad}"`);
    }
  });

  test('Two-digit year rule: 00-69 -> 20xx, 70-99 -> 19xx', () => {
    assert.strictEqual(dateResolver.parseSingleDateToken('26-11-26', REF_DATE), '2026-11-26');
    assert.strictEqual(dateResolver.parseSingleDateToken('26 Nov 26', REF_DATE), '2026-11-26');
    assert.strictEqual(dateResolver.parseSingleDateToken('15-08-99', REF_DATE), '1999-08-15');
  });

  // --------------------------------------------------------------------------
  // 5. AMBIGUOUS DATE HANDLING (DMY vs MDY vs Unconfigured Ask)
  // --------------------------------------------------------------------------
  console.log('\n5. Ambiguous Date Handling:');

  test('Ambiguous dates 05/06/2026 and 06/07/2026 follow configured DMY (en-IN) vs MDY (en-US)', () => {
    // EFS (en-IN -> DMY)
    const dmy1 = dateResolver.resolveDates('05/06/2026', null, null, REF_DATE);
    assert.strictEqual(dmy1.fromDate, '2026-06-05');
    const dmy2 = dateResolver.resolveDates('06/07/2026', null, null, REF_DATE);
    assert.strictEqual(dmy2.fromDate, '2026-07-06');

    // Retail (en-US -> MDY)
    const retailConfig = require('../../../chatbot/domain-packs/_sample-retail/config');
    const retailConv = coreDateResolver.resolveDateConvention(retailConfig);
    assert.strictEqual(retailConv, 'MDY');
    const mdy1 = coreDateResolver.resolveDates('05/06/2026', null, null, REF_DATE, 'month', 1, { dateConvention: retailConv });
    assert.strictEqual(mdy1.fromDate, '2026-05-06');
    const mdy2 = coreDateResolver.resolveDates('06/07/2026', null, null, REF_DATE, 'month', 1, { dateConvention: retailConv });
    assert.strictEqual(mdy2.fromDate, '2026-06-07');
  });

  test('When NO reliable convention is configured, ambiguous dates ask for clarification instead of guessing', () => {
    const unconf1 = coreDateResolver.resolveDates('05/06/2026', null, null, REF_DATE, 'month', 4, { dateConvention: null });
    assert.strictEqual(unconf1.needsClarification, true);
    assert.strictEqual(unconf1.isAmbiguous, true);
    assert.ok(unconf1.clarificationMessage.includes('ambiguous'));

    const unconf2 = coreDateResolver.extractAndRemoveDateRange('06/07/2026 sales value', REF_DATE, 4, { dateConvention: null });
    assert.strictEqual(unconf2.hasError, true);
    assert.strictEqual(unconf2.isAmbiguous, true);
    assert.strictEqual(unconf2.needsClarification, true);
  });

  test('Same day/month (06/06/2026) and >12 day (11/26/2026) are unambiguous even without convention', () => {
    const same = coreDateResolver.resolveDates('06/06/2026', null, null, REF_DATE, 'month', 4, { dateConvention: null });
    assert.strictEqual(same.fromDate, '2026-06-06');

    const usUnambig = coreDateResolver.resolveDates('11/26/2026', null, null, REF_DATE, 'month', 4, { dateConvention: null });
    assert.strictEqual(usUnambig.fromDate, '2026-11-26');
  });

  // --------------------------------------------------------------------------
  // 6. MISSING DATES & NON-DATE NUMBERS (INVOICES, AMOUNTS, CODES)
  // --------------------------------------------------------------------------
  console.log('\n6. Missing Dates & Non-Date Numeric Entities:');

  test('Missing dates preserve default current-month / FY assumptions', () => {
    const rMonth = dateResolver.resolveDates('sales value', null, null, REF_DATE, 'month');
    assert.strictEqual(rMonth.isAssumed, true);
    assert.strictEqual(rMonth.fromDate, '2026-11-01');
    assert.strictEqual(rMonth.toDate, '2026-11-30');

    const rFy = dateResolver.resolveDates('purchase', null, null, REF_DATE, 'fy');
    assert.strictEqual(rFy.isAssumed, true);
    assert.strictEqual(rFy.fromDate, '2026-04-01');
    assert.strictEqual(rFy.toDate, '2027-03-31');
  });

  test('Invoice numbers, amounts, IP-like numbers, and codes are NOT mistaken for dates', () => {
    const nonDates = [
      'Status of invoice INV/26/001',
      'Status of invoice INV-26-11-26',
      'Status of PO-2026-001',
      'customers with balance above ₹5,00,000',
      'customers with balance between 1 lakh and 5 lakh',
      'stock of item IC2021ELITE',
      'balance of C8604',
      'sales invoice total above 25000.50'
    ];
    for (const q of nonDates) {
      const ext = dateResolver.extractAndRemoveDateRange(q, REF_DATE);
      assert.strictEqual(ext.hasError, undefined, `False date error for "${q}": ${ext.errorReply}`);
      assert.strictEqual(ext.dateRange, null, `False date extracted for "${q}": ${JSON.stringify(ext.dateRange)}`);
    }
  });

  // --------------------------------------------------------------------------
  // 7. INTEGRATION TESTS ACROSS ALL 5 REQUIRED REPORT AREAS (MOCKED DB)
  // --------------------------------------------------------------------------
  console.log('\n7. Integration Tests Across Sales Value, Sales Register, Purchase Register, Stock/Inventory & Finance:');

  // 7A. Sales Value (via keywordFallback -> specCompiler AND salesTotal.handler)
  await testAsync('Sales Value: "26-11-2026 sales value" & equivalent formats pass 2026-11-26 to SQL params', async () => {
    const queries = [
      '26-11-2026 sales value',
      '11/26/2026 sales value',
      'Nov 26, 2026 sales value',
      'sales value 26 Nov 26'
    ];
    for (const q of queries) {
      const { pool, capturedCalls } = createMockPool(() => [{ total_sales: 125000, invoice_count: 3 }]);
      const spec = matchSpecByKeywords(q);
      assert.ok(spec && !spec.isError, `Expected valid spec for "${q}": ${JSON.stringify(spec)}`);
      assert.strictEqual(spec.fromDate, '2026-11-26');
      assert.strictEqual(spec.toDate, '2026-11-26');

      const res = await compileAndExecuteSpec(spec, { pool, user: { id: 1, is_super_user: 1 } });
      assert.ok(res.data, `Expected data for "${q}"`);
      assert.strictEqual(res.data.fromDate, '2026-11-26');
      assert.strictEqual(res.data.toDate, '2026-11-26');
      assert.ok(capturedCalls.some(c => c.inputs.fromDate === '2026-11-26' && c.inputs.toDate === '2026-11-26'));
    }

    // Also verify salesTotal.handler directly with range
    const { pool, capturedCalls } = createMockPool(() => [{ invoice_count: 2, total_sales: 50000, total_collected: 50000, total_balance: 0 }]);
    const res = await handleSalesTotal({ period: '1 June 2026 until 31 October 2026' }, { pool, user: { id: 1 } });
    assert.strictEqual(res.intent, 'GET_SALES_TOTAL');
    assert.strictEqual(capturedCalls[0].inputs.fromDate, '2026-06-01');
    assert.strictEqual(capturedCalls[0].inputs.toDate, '2026-10-31');
  });

  // 7B. Sales Register (via registerParser, generic/queryParser, and runChatbotPipeline)
  await testAsync('Sales Register: registerParser, queryParser, and pipeline handle single dates, ranges, and invalid dates', async () => {
    const regSingle = parseRegisterQuery('sales invoice 26-11-2026');
    assert.strictEqual(regSingle.screenId, 'sales_invoice');
    assert.strictEqual(regSingle.dateRange.fromDate, '2026-11-26');
    assert.strictEqual(regSingle.dateRange.toDate, '2026-11-26');

    const regRange = parseRegisterQuery('sales invoice June 1, 2026 to October 31, 2026');
    assert.strictEqual(regRange.screenId, 'sales_invoice');
    assert.strictEqual(regRange.dateRange.fromDate, '2026-06-01');
    assert.strictEqual(regRange.dateRange.toDate, '2026-10-31');

    const regInvalid = parseRegisterQuery('sales invoice 31-02-2026');
    assert.strictEqual(regInvalid.isError, true);

    const genPlan = parseGenericQuery('sales invoices 01.06.2026 to 31.10.2026');
    assert.strictEqual(genPlan.operation, 'select');
    assert.strictEqual(genPlan.table, 'sales_invoice');
    assert.strictEqual(genPlan.dateFilter.fromDate, '2026-06-01');
    assert.strictEqual(genPlan.dateFilter.toDate, '2026-10-31');

    // Pipeline test for "sales register 26-11-2026"
    const { pool, capturedCalls } = createMockPool(() => [{ total_sales: 90000, invoice_count: 1 }]);
    const pipeRes = await runChatbotPipeline({
      pool,
      user: { id: 1, name: 'Admin', is_super_user: 1 },
      userId: 1,
      convId: 'test-sales-reg',
      cleanMessage: 'sales register 26-11-2026'
    });
    assert.strictEqual(pipeRes.data.fromDate, '2026-11-26');
    assert.strictEqual(pipeRes.data.toDate, '2026-11-26');
    assert.ok(capturedCalls.some(c => c.inputs.fromDate === '2026-11-26'));
  });

  // 7C. Purchase Register (via purchaseTotal.handler, registerParser, queryParser)
  await testAsync('Purchase Register: handles single dates, ranges, and rejects invalid dates', async () => {
    const regPurchase = parseRegisterQuery('purchase invoice between 01-Jun-2026 and 31-Oct-2026');
    assert.strictEqual(regPurchase.screenId, 'purchase_invoice');
    assert.strictEqual(regPurchase.dateRange.fromDate, '2026-06-01');
    assert.strictEqual(regPurchase.dateRange.toDate, '2026-10-31');

    const genPurchase = parseGenericQuery('purchase invoices 26.11.2026');
    assert.strictEqual(genPurchase.table, 'purchase_invoice');
    assert.strictEqual(genPurchase.dateFilter.fromDate, '2026-11-26');
    assert.strictEqual(genPurchase.dateFilter.toDate, '2026-11-26');

    const genPurchaseBad = parseGenericQuery('purchase invoices 29-02-2026');
    assert.strictEqual(genPurchaseBad.operation, 'date_error');

    const { pool, capturedCalls } = createMockPool(() => [{ po_count: 4, total_purchase: 42000 }]);
    const pRes = await handlePurchaseTotal({ period: '26-11-2026' }, { pool });
    assert.strictEqual(pRes.intent, 'GET_PURCHASE_TOTAL');
    assert.strictEqual(capturedCalls[0].inputs.fromDate, '2026-11-26');
    assert.strictEqual(capturedCalls[0].inputs.toDate, '2026-11-26');
  });

  // 7D. Stock / Inventory Reports (via queryParser, stockLevel.handler, and pipeline error check)
  await testAsync('Stock / Inventory: handles date filters and blocks invalid dates without DB execution', async () => {
    const stockPlan = parseGenericQuery('stock movement 01/06/2026 - 31/10/2026');
    assert.strictEqual(stockPlan.dateFilter.fromDate, '2026-06-01');
    assert.strictEqual(stockPlan.dateFilter.toDate, '2026-10-31');

    const stockSingle = parseGenericQuery('closing stock report 26 Nov 26');
    assert.strictEqual(stockSingle.dateFilter.fromDate, '2026-11-26');
    assert.strictEqual(stockSingle.dateFilter.toDate, '2026-11-26');

    const { pool, capturedCalls } = createMockPool(() => []);
    const badStock = await runChatbotPipeline({
      pool,
      user: { id: 1, name: 'Admin', is_super_user: 1 },
      userId: 1,
      convId: 'test-stock-invalid',
      cleanMessage: 'closing stock report 31-04-2026'
    });
    assert.ok(badStock.reply.includes('April 2026 only has 30 days'));
    assert.strictEqual(capturedCalls.length, 0, 'Invalid date must execute ZERO DB queries');

    // Valid stock query with item code containing digits must still resolve item cleanly
    const stockMock = createMockPool(({ sqlText }) => {
      if (sqlText.includes('FROM items')) {
        return [{ id: 10, item_no: 'IC2021ELITE', item_code: 'IC2021ELITE', name: 'Indoor Cycle', unit_price: 50000, is_active: 1 }];
      }
      return [{ warehouse_id: 1, warehouse_name: 'Main', available_qty: 5 }];
    });
    const itemRes = await handleStockLevel({ itemCode: 'IC2021ELITE' }, { pool: stockMock.pool });
    assert.strictEqual(itemRes.intent, 'GET_STOCK_LEVEL');
    assert.strictEqual(itemRes.data.totalAvailable, 5);
  });

  // 7E. Finance Reports (Trial Balance, Profit & Loss, Balance Sheet, General Ledger)
  await testAsync('Finance Reports: Trial Balance, P&L, Balance Sheet, and General Ledger receive normalized dates', async () => {
    const origTB = JournalEntry.getTrialBalance;
    const origPL = JournalEntry.getProfitLossStatement;
    const origBS = JournalEntry.getBalanceSheet;
    const origGL = JournalEntry.getGeneralLedger;

    const capturedFilters = [];
    JournalEntry.getTrialBalance = async (f) => { capturedFilters.push({ report: 'tb', ...f }); return []; };
    JournalEntry.getProfitLossStatement = async (f) => { capturedFilters.push({ report: 'pl', ...f }); return []; };
    JournalEntry.getBalanceSheet = async (f) => { capturedFilters.push({ report: 'bs', ...f }); return []; };
    JournalEntry.getGeneralLedger = async (f) => { capturedFilters.push({ report: 'gl', ...f }); return []; };

    try {
      const { pool, capturedCalls } = createMockPool(() => []);
      const user = { id: 1, name: 'Admin', is_super_user: 1 };

      // 1. Trial Balance with single date
      await runChatbotPipeline({ pool, user, userId: 1, convId: 'fin-1', cleanMessage: 'trial balance 26-11-2026' });
      assert.deepStrictEqual(capturedFilters[0], { report: 'tb', startDate: '2026-11-26', endDate: '2026-11-26', level: 5 });

      // 2. Profit & Loss with natural-language month-name range
      await runChatbotPipeline({ pool, user, userId: 1, convId: 'fin-2', cleanMessage: 'profit and loss June 1, 2026 to October 31, 2026' });
      assert.deepStrictEqual(capturedFilters[1], { report: 'pl', startDate: '2026-06-01', endDate: '2026-10-31', level: 5 });

      // 3. Balance Sheet as of single date (as-of starts from FY start 01-Apr to 26-Nov-2026)
      await runChatbotPipeline({ pool, user, userId: 1, convId: 'fin-3', cleanMessage: 'balance sheet as of Nov 26, 2026' });
      assert.deepStrictEqual(capturedFilters[2], { report: 'bs', startDate: '2026-04-01', endDate: '2026-11-26', level: 5 });

      // 4. General Ledger with invalid date -> blocked with ZERO report execution
      const glBad = await runChatbotPipeline({ pool, user, userId: 1, convId: 'fin-4', cleanMessage: 'general ledger 29-02-2026' });
      assert.ok(glBad.reply.includes('February 2026 only has 28 days'));
      assert.strictEqual(capturedFilters.length, 3, 'Invalid date must NOT execute General Ledger');

      // 5. Partner Ledger handler directly with invalid date -> blocked before SP execution
      const ledgerMock = createMockPool(({ sqlText }) => {
        if (sqlText.includes('FROM businesspartners')) return [{ id: 42, code: 'C8604', name: 'Test Customer', partner_type: 'Customer' }];
        return [];
      });
      const glHandlerBad = await handleLedger({ customerCode: 'C8604', period: '31-04-2026' }, { pool: ledgerMock.pool });
      assert.strictEqual(glHandlerBad.needsClarification, true);
      assert.ok(glHandlerBad.reply.includes('April 2026 only has 30 days'));
      assert.ok(!ledgerMock.capturedCalls.some(c => c.kind === 'execute'), 'Invalid date must NOT execute sp_GetGeneralLedgerReport');
    } finally {
      JournalEntry.getTrialBalance = origTB;
      JournalEntry.getProfitLossStatement = origPL;
      JournalEntry.getBalanceSheet = origBS;
      JournalEntry.getGeneralLedger = origGL;
    }
  });

  console.log('\n====================================================================');
  console.log(`ALL UNIVERSAL DATE TESTS COMPLETE: ${passed} / ${total} passed.`);
  console.log('====================================================================\n');
}

main().catch(err => {
  console.error('Fatal test failure:', err);
  process.exit(1);
});
