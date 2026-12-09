require('dotenv').config({ path: 'c:/TechConz Nexora/ENERGY/efs-backend/.env' });
const assert = require('assert');
const sql = require('mssql');
const { matchReport } = require('../../../chatbot/nlu-core/reportMatcher');
const { executeReport } = require('../../../chatbot/nlu-core/reportRunner');
const { resolveDates } = require('../../../chatbot/nlu-core/dateResolver');
const energyPack = require('../../../chatbot/domain-packs/energy-fitness');
const { runChatbotPipeline } = require('../../../server/controllers/chatbot.controller');

/**
 * Phase 3 Test Suite: Reports Catalog, Matching, Execution, Disclaimers, and Feature Flag
 */
async function runReportsTests() {
  console.log('====================================================');
  console.log('       NEXORA CHATBOT - REPORTS CATALOG TEST SUITE   ');
  console.log('====================================================\n');

  const catalog = energyPack.reports.catalog;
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

  // 1. Catalog integrity
  console.log('1. Catalog Integrity & Constraint Checks:');
  test('Catalog has exactly 69 total reports', () => {
    assert.strictEqual(catalog.length, 69, `Expected 69 catalog entries, got ${catalog.length}`);
  });

  const enabledReports = catalog.filter(r => r.enabled);
  test('Exactly 6 reports are enabled', () => {
    assert.strictEqual(enabledReports.length, 6, `Expected 6 enabled reports, got ${enabledReports.length}`);
    const expectedIds = [
      'trial_balance',
      'profit_and_loss_statement',
      'balance_sheet',
      'expenditure_consolidate_report',
      'expenditure_branch_wise_consolidate_report',
      'general_ledger'
    ];
    for (const id of expectedIds) {
      assert.ok(enabledReports.some(r => r.id === id), `Expected ${id} to be enabled`);
    }
  });

  test('All 63 other reports remain disabled (enabled: false)', () => {
    const disabled = catalog.filter(r => !r.enabled);
    assert.strictEqual(disabled.length, 63, `Expected 63 disabled reports, got ${disabled.length}`);
  });

  test('All 69 reports have verified: false', () => {
    for (const r of catalog) {
      assert.strictEqual(r.verified, false, `Report ${r.id} must have verified: false`);
    }
  });

  test('Trial Balance, P&L, Balance Sheet, and General Ledger have accepts_branch: false', () => {
    const tb = catalog.find(r => r.id === 'trial_balance');
    const pl = catalog.find(r => r.id === 'profit_and_loss_statement');
    const bs = catalog.find(r => r.id === 'balance_sheet');
    const gl = catalog.find(r => r.id === 'general_ledger');
    assert.strictEqual(tb.accepts_branch, false);
    assert.strictEqual(pl.accepts_branch, false);
    assert.strictEqual(bs.accepts_branch, false);
    assert.strictEqual(gl.accepts_branch, false);
  });

  test('Expenditure Consolidate Report has accepts_branch: true', () => {
    const ec = catalog.find(r => r.id === 'expenditure_consolidate_report');
    assert.strictEqual(ec.accepts_branch, true);
  });

  // 2. Report Matcher (5+ paraphrases per report, typos, trailing punctuation)
  console.log('\n2. Report Matcher Paraphrases, Typos, and Variants:');
  const paraphrases = [
    // Trial Balance
    { q: 'trial balance for last month', id: 'trial_balance' },
    { q: 'show trial balance', id: 'trial_balance' },
    { q: 'trial balance statement', id: 'trial_balance' },
    { q: 'tb report for this month?', id: 'trial_balance' },
    { q: 'can you give me the trial balance', id: 'trial_balance' },
    { q: 'triel balnce for last month', id: 'trial_balance' }, // Typo test

    // Profit and Loss
    { q: 'company profit and loss last month', id: 'profit_and_loss_statement' },
    { q: 'profit and loss statement', id: 'profit_and_loss_statement' },
    { q: 'p&l statement for this year', id: 'profit_and_loss_statement' },
    { q: 'income and expenditure statement', id: 'profit_and_loss_statement' },
    { q: 'show pnl statement', id: 'profit_and_loss_statement' },
    { q: 'profit and los statement', id: 'profit_and_loss_statement' }, // Typo test

    // Balance Sheet
    { q: 'balance sheet as of today', id: 'balance_sheet' },
    { q: 'show company balance sheet', id: 'balance_sheet' },
    { q: 'balance sheet statement as of 31-Oct-2026', id: 'balance_sheet' },
    { q: 'financial position balance sheet', id: 'balance_sheet' },
    { q: 'balence sheet as of today', id: 'balance_sheet' }, // Typo test

    // Expenditure Consolidate
    { q: 'expenditure consolidate report this month', id: 'expenditure_consolidate_report' },
    { q: 'expenditure consolidate', id: 'expenditure_consolidate_report' },
    { q: 'consolidated expenses report', id: 'expenditure_consolidate_report' },
    { q: 'consolidate expenditure for last month', id: 'expenditure_consolidate_report' },
    { q: 'last month expense for Chennai Showroom branch', id: 'expenditure_consolidate_report' },

    // Expenditure Branch Wise Consolidate
    { q: 'expenditure branch wise consolidate report last month', id: 'expenditure_branch_wise_consolidate_report' },
    { q: 'branch wise expenditure consolidate', id: 'expenditure_branch_wise_consolidate_report' },
    { q: 'branchwise expense consolidate report', id: 'expenditure_branch_wise_consolidate_report' },
    { q: 'expenditure branchwise consolidate', id: 'expenditure_branch_wise_consolidate_report' },

    // General Ledger
    { q: 'general ledger for last month', id: 'general_ledger' },
    { q: 'show general ledger report', id: 'general_ledger' },
    { q: 'gl report this month', id: 'general_ledger' },
    { q: 'general ledger transactions', id: 'general_ledger' }
  ];

  for (const item of paraphrases) {
    test(`Query "${item.q}" matches report "${item.id}"`, () => {
      const match = matchReport(item.q, catalog);
      assert.ok(match.matched, `Expected match for "${item.q}"`);
      assert.strictEqual(match.matched.id, item.id, `Expected ${item.id}, got ${match.matched.id}`);
      assert.ok(match.score >= 0.45, `Expected score >= 0.45, got ${match.score}`);
    });
  }

  // 3. Ambiguity handling
  console.log('\n3. Ambiguity Handling:');
  test('Ambiguous query "expenditure report" returns isAmbiguous: true', () => {
    const match = matchReport('expenditure report', catalog);
    assert.strictEqual(match.isAmbiguous, true);
    assert.ok(match.candidates.length >= 2);
    assert.strictEqual(match.matched, null);
  });

  // 4. Non-matching / random text
  console.log('\n4. Non-matching / Out of Scope Text:');
  test('Random gibberish "asdfghjk qwerty" does not match any report', () => {
    const match = matchReport('asdfghjk qwerty', catalog);
    assert.strictEqual(match.matched, null);
    assert.strictEqual(match.isAmbiguous, false);
  });

  test('Customer balance query "balance of C8604" does not match Balance Sheet', () => {
    const match = matchReport('balance of C8604', catalog);
    assert.strictEqual(match.matched, null);
  });

  // 5. Live DB Execution & Totals Integrity
  console.log('\n5. Live DB Report Execution & Verification Disclaimers:');
  const pool = await sql.connect({
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    server: process.env.DB_SERVER,
    database: process.env.DB_NAME,
    options: { encrypt: process.env.DB_ENCRYPT === 'true', trustServerCertificate: true },
    requestTimeout: 60000
  });

  const user = { id: 1, name: 'Admin', is_super_user: 1 };
  const context = { pool, user, userId: 1, pack: energyPack };

  // Test 1: Trial Balance
  await testAsync('Trial Balance executes and includes unverified disclaimer', async () => {
    const match = matchReport('trial balance for last month', catalog);
    const dates = resolveDates('trial balance for last month');
    const res = await executeReport(match.matched, { startDate: dates.fromDate, endDate: dates.toDate, level: 5 }, context);
    assert.ok(res.reply.includes('Trial Balance'));
    assert.ok(res.reply.includes('⚠️ *This report answer is not yet verified against the report screen.*'));
    assert.ok(res.table.rows.length > 0);
    assert.ok(res.table.totals);
    assert.strictEqual(res.table.totals.Debit, '₹ 16,64,14,495.35');
    assert.strictEqual(res.table.totals.Credit, '₹ 19,14,13,545.41');
  });

  // Test 2: Trial Balance with branch filter names branch and states company-wide result
  await testAsync('Trial Balance with branch requested states not filtered by branch and returns company-wide numbers', async () => {
    const match = matchReport('trial balance for Chennai Showroom branch', catalog);
    const dates = resolveDates('last month');
    const res = await executeReport(match.matched, {
      startDate: dates.fromDate,
      endDate: dates.toDate,
      level: 5,
      branchId: 1,
      branchName: 'Chennai Showroom'
    }, context);
    assert.ok(res.reply.includes('*(Note: Trial Balance is not filtered by branch (Chennai Showroom). Showing the company-wide result.)*'));
    assert.ok(res.reply.includes('⚠️ *This report answer is not yet verified against the report screen.*'));
    assert.strictEqual(res.table.totals.Debit, '₹ 16,64,14,495.35');
  });

  // Test 3: Profit & Loss with branch requested states not filtered by branch
  await testAsync('Profit and Loss Statement with branch requested states not filtered by branch', async () => {
    const match = matchReport('company profit and loss for Chennai Showroom branch last month', catalog);
    const dates = resolveDates('last month');
    const res = await executeReport(match.matched, {
      startDate: dates.fromDate,
      endDate: dates.toDate,
      level: 5,
      branchId: 1,
      branchName: 'Chennai Showroom'
    }, context);
    assert.ok(res.reply.includes('*(Note: Profit and Loss Statement is not filtered by branch (Chennai Showroom). Showing the company-wide result.)*'));
    assert.ok(res.reply.includes('⚠️ *This report answer is not yet verified against the report screen.*'));
    assert.strictEqual(res.table.totals['Account Name'], 'Net Loss');
    assert.strictEqual(res.table.totals.Balance, '-₹ 2,27,14,895.41');
  });

  // Test 4: Expenditure Consolidate with branch filter
  await testAsync('Expenditure Consolidate applies branch filter ID 1', async () => {
    const match = matchReport('last month expense for Chennai Showroom branch', catalog);
    const dates = resolveDates('last month');
    const res = await executeReport(match.matched, {
      startDate: dates.fromDate,
      endDate: dates.toDate,
      level: 5,
      branchId: 1,
      branchName: 'Chennai Showroom'
    }, context);
    assert.ok(res.reply.includes('Expenditure Consolidate Report'));
    assert.ok(res.reply.includes('Branch: Chennai Showroom - Ashok Nagar'));
    assert.ok(res.reply.includes('⚠️ *This report answer is not yet verified against the report screen.*'));
    assert.strictEqual(res.table.totals.Total, '₹ 2,91,248.46');
  });

  // Test 5: Expenditure Branch-wise Consolidate
  await testAsync('Expenditure Branch-wise Consolidate displays grand total', async () => {
    const match = matchReport('expenditure branch wise consolidate report last month', catalog);
    const dates = resolveDates('last month');
    const res = await executeReport(match.matched, {
      startDate: dates.fromDate,
      endDate: dates.toDate,
      level: 5
    }, context);
    assert.ok(res.reply.includes('Expenditure Branch Wise Consolidate Report'));
    assert.ok(res.reply.includes('⚠️ *This report answer is not yet verified against the report screen.*'));
    assert.strictEqual(res.table.totals.Total, '₹ 2,15,99,785.39');
  });

  // Test 6: General Ledger transactions
  await testAsync('General Ledger executes and caps rows at 500 with total count', async () => {
    const match = matchReport('general ledger for last month', catalog);
    const dates = resolveDates('last month');
    const res = await executeReport(match.matched, {
      startDate: dates.fromDate,
      endDate: dates.toDate
    }, context);
    assert.ok(res.reply.includes('General Ledger'));
    assert.ok(res.reply.includes('Showing the first 500 of 710 total rows'));
    assert.strictEqual(res.table.rows.length, 500);
    assert.strictEqual(res.table.totals.Debit, '₹ 9,56,96,354.57');
    assert.strictEqual(res.table.totals.Credit, '₹ 6,79,52,459.16');
  });

  // Test 7: Unsupported report returns clean message
  await testAsync('Disabled report in catalog returns unsupported message', async () => {
    const bankTransfer = catalog.find(r => r.id === 'bank_transfer_reports');
    assert.ok(bankTransfer);
    assert.strictEqual(bankTransfer.enabled, false);
    const res = await executeReport(bankTransfer, {}, context);
    assert.strictEqual(res.intent, 'UNSUPPORTED_REPORT');
    assert.ok(res.reply.includes('Bank Transfer Reports') && res.reply.includes('not supported yet'));
  });

  // 6. End-to-End Pipeline through runChatbotPipeline
  console.log('\n6. End-to-End Pipeline & Flag Verification:');
  // Flag OFF:
  process.env.CHATBOT_REPORTS_ENABLED = 'false';
  await testAsync('With CHATBOT_REPORTS_ENABLED=false, "expenditure consolidate report this month" is not intercepted', async () => {
    const res = await runChatbotPipeline({
      pool,
      user,
      userId: 1,
      convId: 'test-flag-off',
      cleanMessage: 'expenditure consolidate report this month'
    });
    assert.notStrictEqual(res.intent, 'ERP_REPORT', 'Should not run report when flag is off');
  });

  // Flag ON:
  process.env.CHATBOT_REPORTS_ENABLED = 'true';
  await testAsync('With CHATBOT_REPORTS_ENABLED=true, "trial balance for last month" runs through /ask pipeline', async () => {
    const res = await runChatbotPipeline({
      pool,
      user,
      userId: 1,
      convId: 'test-flag-on',
      cleanMessage: 'trial balance for last month'
    });
    assert.strictEqual(res.intent, 'ERP_REPORT');
    assert.ok(res.reply.includes('Trial Balance'));
    assert.strictEqual(res.table.totals.Debit, '₹ 16,64,14,495.35');
  });

  await testAsync('With CHATBOT_REPORTS_ENABLED=true, "general ledger screen" still returns GET_LEDGER baseline behaviour', async () => {
    const res = await runChatbotPipeline({
      pool,
      user,
      userId: 1,
      convId: 'test-gl-screen',
      cleanMessage: 'general ledger screen'
    });
    assert.strictEqual(res.intent, 'GET_LEDGER');
    assert.ok(res.reply.includes('Please specify the customer code or name to fetch the ledger'));
  });

  await pool.close();

  console.log('\n====================================================');
  console.log(`REPORT TEST SUITE COMPLETE: ${passed} / ${total} tests passed.`);
  console.log('====================================================\n');

  process.exit(0);
}

runReportsTests().catch(err => {
  console.error('Fatal error running reports test suite:', err);
  process.exit(1);
});
