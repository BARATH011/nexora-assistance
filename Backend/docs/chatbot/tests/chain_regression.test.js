/**
 * Chain Regression Test Suite
 * Tests multi-turn conversation chains against the live /api/chatbot/ask pipeline.
 *
 * Chains covered:
 * 1. [balance of C8604, and its aging, what about V4 FITNESS?]
 * 2. [VinothKumar total sales this year, and for September?, what about Arun?, and last month?]
 * 3. [list 10 business partners, now show 20] + limit modifiers ('show 5', 'top 5', 'only 5')
 */
require('dotenv').config({ path: 'c:/TechConz Nexora/ENERGY/efs-backend/.env' });
const assert = require('assert');
const sql = require('mssql');
const chatbotController = require('../../../server/controllers/chatbot.controller');

function testAsk(message, conversationId = null) {
  return new Promise((resolve, reject) => {
    let statusCode = 200;
    const req = {
      body: { message, conversationId },
      user: { id: 1, name: 'Admin', is_super_user: 1 },
      headers: { 'x-database': 'efs_live_db' }
    };
    const res = {
      status(code) {
        statusCode = code;
        return this;
      },
      json(data) {
        resolve({ statusCode, data });
      }
    };
    chatbotController.ask(req, res).catch(reject);
  });
}

function getRowCount(resData) {
  if (resData.table && Array.isArray(resData.table.rows)) {
    return resData.table.rows.length;
  }
  if (resData.data) {
    if (Array.isArray(resData.data.rows)) return resData.data.rows.length;
    if (resData.data.count !== undefined) return resData.data.count;
    if (resData.data.totalOrders !== undefined) return resData.data.totalOrders;
    if (resData.data.totalEmployees !== undefined) return resData.data.totalEmployees;
    if (resData.data.totalItems !== undefined) return resData.data.totalItems;
  }
  return 0;
}

async function runChainRegressionTests() {
  console.log('====================================================');
  console.log('        CHATBOT MULTI-TURN CHAIN REGRESSION TESTS    ');
  console.log('====================================================\n');

  let passedTests = 0;
  let totalTests = 0;

  // ─────────────────────────────────────────────────────────
  // CHAIN 1: [balance of C8604, and its aging, what about V4 FITNESS?]
  // ─────────────────────────────────────────────────────────
  console.log('--- Chain 1: [balance of C8604, and its aging, what about V4 FITNESS?] ---');
  let conv1 = null;

  // Step 1.1: balance of C8604
  totalTests++;
  const c1s1 = await testAsk('balance of C8604');
  conv1 = c1s1.data.conversationId;
  const c1s1Rows = getRowCount(c1s1.data);
  assert.strictEqual(c1s1.data.intent, 'GET_ACCOUNT_BALANCE', 'Step 1 intent must be GET_ACCOUNT_BALANCE');
  assert.strictEqual(c1s1Rows, 2, 'Step 1 row count must be 2');
  assert(
    /^The account balance for Customer \*\*SKALE FITNESS - NEW ORDER\*\* \(C8604\) as of \d{1,2}-[A-Za-z]{3}-\d{4} is \*\*₹ 2,53,49,970\.05 Dr\*\* \(Outstanding Receivable\)\.$/.test(c1s1.data.reply),
    `Step 1 reply mismatch: "${c1s1.data.reply}"`
  );
  console.log('  ✅ Step 1: "balance of C8604" -> exact expected balance reply (2,53,49,970.05 Dr, 2 rows)');
  passedTests++;

  // Step 1.2: and its aging
  totalTests++;
  const c1s2 = await testAsk('and its aging', conv1);
  const c1s2Rows = getRowCount(c1s2.data);
  assert.strictEqual(c1s2.data.intent, 'GET_CUSTOMER_AGING', 'Step 2 intent must be GET_CUSTOMER_AGING');
  assert.strictEqual(c1s2Rows, 1, 'Step 2 row count must be 1');
  assert(
    c1s2.data.reply.includes('Customer **SKALE FITNESS - NEW ORDER** (C8604) has an outstanding balance of **₹2,53,49,970.05 Dr**'),
    `Step 2 header mismatch: "${c1s2.data.reply}"`
  );
  assert(c1s2.data.reply.includes('2 open items: 1 opening balance, 1 outgoing payment'), 'Step 2 reply must include 2 open items');
  assert(c1s2.data.reply.includes('Opening Balance:** ₹2,44,79,970.05 Dr'), 'Step 2 reply must include opening balance');
  assert(c1s2.data.reply.includes('Debit Amount:** ₹8,70,000.00 Dr'), 'Step 2 reply must include debit amount');
  assert(c1s2.data.reply.includes('Closing Balance:** ₹2,53,49,970.05 Dr'), 'Step 2 reply must include closing balance');
  assert(c1s2.data.reply.includes('91-120 Days: ₹8,70,000.00 Dr'), 'Step 2 reply must include 91-120 bucket');
  assert(c1s2.data.reply.includes('121-150 Days: ₹2,44,79,970.05 Dr'), 'Step 2 reply must include 121-150 bucket');
  console.log('  ✅ Step 2: "and its aging" -> exact customer aging of C8604 (2 open items, 2,53,49,970.05 Dr, 1 row)');
  passedTests++;

  // Step 1.3: what about V4 FITNESS?
  totalTests++;
  const c1s3 = await testAsk('what about V4 FITNESS?', conv1);
  const c1s3Rows = getRowCount(c1s3.data);
  assert.strictEqual(c1s3.data.intent, 'GET_CUSTOMER_AGING', 'Step 3 intent must be GET_CUSTOMER_AGING');
  assert.strictEqual(c1s3Rows, 1, 'Step 3 row count must be 1');
  assert(
    c1s3.data.reply.includes('Customer **V4 FITNESS** (C8514) has a credit balance of **₹11,800.00 Cr**'),
    `Step 3 header mismatch: "${c1s3.data.reply}"`
  );
  assert(c1s3.data.reply.includes('with 1 open item: opening balance'), 'Step 3 reply must report 1 open item');
  assert(c1s3.data.reply.includes('Opening Balance:** ₹11,800.00 Cr'), 'Step 3 reply must report opening balance');
  assert(c1s3.data.reply.includes('Closing Balance:** ₹11,800.00 Cr'), 'Step 3 reply must report closing balance');
  assert(c1s3.data.reply.includes('121-150 Days: ₹11,800.00 Cr'), 'Step 3 reply must report 121-150 bucket');
  console.log('  ✅ Step 3: "what about V4 FITNESS?" -> exact customer aging of V4 FITNESS (11,800.00 Cr, 1 row)');
  passedTests++;

  // ─────────────────────────────────────────────────────────
  // CHAIN 2: [VinothKumar total sales this year, and for September?, what about Arun?, and last month?]
  // ─────────────────────────────────────────────────────────
  console.log('\n--- Chain 2: [VinothKumar total sales this year, and for September?, what about Arun?, and last month?] ---');
  let conv2 = null;

  // Step 2.1: VinothKumar total sales this year
  totalTests++;
  const c2s1 = await testAsk('VinothKumar total sales this year');
  conv2 = c2s1.data.conversationId;
  const c2s1Rows = getRowCount(c2s1.data);
  assert.strictEqual(c2s1.data.intent, 'GET_EMPLOYEE_SALES', 'Step 1 intent must be GET_EMPLOYEE_SALES');
  assert.strictEqual(c2s1Rows, 6, 'Step 1 row count must be 6 months');
  assert.strictEqual(
    c2s1.data.reply,
    'Total invoiced sales for **VinothKumar** (Chennai Commercial) for 01-Apr-2026 to 31-Mar-2027: **₹ 1,76,69,181.88** across 34 invoices in 5 months.',
    'Step 1 exact reply mismatch'
  );
  console.log('  ✅ Step 1: "VinothKumar total sales this year" -> exact reply (1,76,69,181.88, 6 rows, 34 invoices)');
  passedTests++;

  // Step 2.2: and for September?
  totalTests++;
  const c2s2 = await testAsk('and for September?', conv2);
  const c2s2Rows = getRowCount(c2s2.data);
  assert.strictEqual(c2s2.data.intent, 'GET_EMPLOYEE_SALES', 'Step 2 intent must be GET_EMPLOYEE_SALES');
  assert.strictEqual(c2s2Rows, 2, 'Step 2 row count must be 2');
  assert.strictEqual(
    c2s2.data.reply,
    'Total invoiced sales for **VinothKumar** (Chennai Commercial) for 01-Sep-2026 to 30-Sep-2026: **₹ 41,55,775.06** across 8 invoices.',
    'Step 2 exact reply mismatch'
  );
  console.log('  ✅ Step 2: "and for September?" -> exact reply (41,55,775.06, 2 rows, 8 invoices)');
  passedTests++;

  // Step 2.3: what about Arun?
  totalTests++;
  const c2s3 = await testAsk('what about Arun?', conv2);
  const c2s3Rows = getRowCount(c2s3.data);
  assert.strictEqual(c2s3.data.intent, 'GET_EMPLOYEE_SALES', 'Step 3 intent must be GET_EMPLOYEE_SALES');
  assert.strictEqual(c2s3Rows, 2, 'Step 3 row count must be 2');
  assert.strictEqual(
    c2s3.data.reply,
    'Total invoiced sales for **Arun** (Tiruppur Showroom) for 01-Sep-2026 to 30-Sep-2026: **₹ 22,40,480.26** across 16 invoices.',
    'Step 3 exact reply mismatch'
  );
  console.log('  ✅ Step 3: "what about Arun?" -> exact reply (22,40,480.26, 2 rows, 16 invoices)');
  passedTests++;

  // Step 2.4: and last month?
  totalTests++;
  const c2s4 = await testAsk('and last month?', conv2);
  const c2s4Rows = getRowCount(c2s4.data);
  assert.strictEqual(c2s4.data.intent, 'GET_EMPLOYEE_SALES', 'Step 4 intent must be GET_EMPLOYEE_SALES');
  assert.strictEqual(c2s4Rows, 2, 'Step 4 row count must be 2');
  assert.strictEqual(
    c2s4.data.reply,
    'Total invoiced sales for **Arun** (Tiruppur Showroom) for 01-Sep-2026 to 30-Sep-2026: **₹ 22,40,480.26** across 16 invoices.',
    'Step 4 exact reply mismatch'
  );
  console.log('  ✅ Step 4: "and last month?" -> exact reply (22,40,480.26, 2 rows, 16 invoices)');
  passedTests++;

  // ─────────────────────────────────────────────────────────
  // CHAIN 3: [list 10 business partners, now show 20] + Limit Modifiers
  // ─────────────────────────────────────────────────────────
  console.log('\n--- Chain 3: [list 10 business partners, now show 20] + limit modifiers ---');
  let conv3 = null;

  // Step 3.1: list 10 business partners
  totalTests++;
  const c3s1 = await testAsk('list 10 business partners');
  conv3 = c3s1.data.conversationId;
  const c3s1Rows = getRowCount(c3s1.data);
  assert.strictEqual(c3s1.data.intent, 'GENERIC_LIST', 'Step 1 intent must be GENERIC_LIST');
  assert.strictEqual(c3s1Rows, 10, 'Step 1 row count must be 10');
  assert.strictEqual(
    c3s1.data.reply,
    'Showing the 10 most recent business partners (active only).\n\nThis is a raw list; for business reports try e.g. "pending sales orders" or "customer aging of <code>".',
    'Step 1 exact reply mismatch'
  );
  console.log('  ✅ Step 1: "list 10 business partners" -> exact reply (10 rows)');
  passedTests++;

  // Step 3.2: now show 20
  totalTests++;
  const c3s2 = await testAsk('now show 20', conv3);
  const c3s2Rows = getRowCount(c3s2.data);
  assert.strictEqual(c3s2.data.intent, 'GENERIC_LIST', 'Step 2 intent must be GENERIC_LIST');
  assert.strictEqual(c3s2Rows, 20, 'Step 2 row count must be 20');
  assert.strictEqual(
    c3s2.data.reply,
    'Showing the 20 most recent business partners (active only).\n\nThis is a raw list; for business reports try e.g. "pending sales orders" or "customer aging of <code>".',
    'Step 2 exact reply mismatch'
  );
  console.log('  ✅ Step 2: "now show 20" -> exact reply (20 rows)');
  passedTests++;

  // Step 3.3: show 5
  totalTests++;
  const c3s3 = await testAsk('show 5', conv3);
  const c3s3Rows = getRowCount(c3s3.data);
  assert.strictEqual(c3s3.data.intent, 'GENERIC_LIST', 'Step 3 intent must be GENERIC_LIST');
  assert.strictEqual(c3s3Rows, 5, 'Step 3 row count must be 5');
  assert.strictEqual(
    c3s3.data.reply,
    'Showing the 5 most recent business partners (active only).\n\nThis is a raw list; for business reports try e.g. "pending sales orders" or "customer aging of <code>".',
    'Step 3 exact reply mismatch'
  );
  console.log('  ✅ Step 3: "show 5" -> exact reply (5 rows)');
  passedTests++;

  // Step 3.4: top 5
  totalTests++;
  const c3s4 = await testAsk('top 5', conv3);
  const c3s4Rows = getRowCount(c3s4.data);
  assert.strictEqual(c3s4.data.intent, 'GENERIC_LIST', 'Step 4 intent must be GENERIC_LIST');
  assert.strictEqual(c3s4Rows, 5, 'Step 4 row count must be 5');
  assert.strictEqual(
    c3s4.data.reply,
    'Showing the 5 most recent business partners (active only).\n\nThis is a raw list; for business reports try e.g. "pending sales orders" or "customer aging of <code>".',
    'Step 4 exact reply mismatch'
  );
  console.log('  ✅ Step 4: "top 5" -> exact reply (5 rows)');
  passedTests++;

  // Step 3.5: only 5
  totalTests++;
  const c3s5 = await testAsk('only 5', conv3);
  const c3s5Rows = getRowCount(c3s5.data);
  assert.strictEqual(c3s5.data.intent, 'GENERIC_LIST', 'Step 5 intent must be GENERIC_LIST');
  assert.strictEqual(c3s5Rows, 5, 'Step 5 row count must be 5');
  assert.strictEqual(
    c3s5.data.reply,
    'Showing the 5 most recent business partners (active only).\n\nThis is a raw list; for business reports try e.g. "pending sales orders" or "customer aging of <code>".',
    'Step 5 exact reply mismatch'
  );
  console.log('  ✅ Step 5: "only 5" -> exact reply (5 rows)');
  passedTests++;

  console.log('\n====================================================');
  console.log(`RESULTS: ${passedTests}/${totalTests} chain regression steps passed.`);
  console.log('====================================================');
  process.exit(0);
}

runChainRegressionTests().catch(err => {
  console.error('Fatal error in chain_regression.test.js:', err);
  process.exit(1);
});
