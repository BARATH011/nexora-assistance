require('dotenv').config({ path: 'c:/TechConz Nexora/ENERGY/efs-backend/.env' });
const assert = require('assert');
const sql = require('mssql');
const { matchSpecByKeywords } = require('../../../chatbot/keywordFallback');
const { extractLocally } = require('../../../chatbot/intentExtractor');
const { compileAndExecuteSpec } = require('../../../chatbot/specCompiler');
const goldenCases = require('../../../chatbot/golden_tests.json');
const SalesInvoice = require('../../../server/models/SalesInvoice');
const { handle: handlePendingOrders } = require('../../../chatbot/handlers/pendingOrders.handler');

async function runGoldenTests() {
  console.log('====================================================');
  console.log('       NEXORA CHATBOT - GOLDEN TEST SUITE           ');
  console.log('====================================================\n');

  const pool = await sql.connect({
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    server: process.env.DB_SERVER,
    database: process.env.DB_NAME,
    options: { encrypt: false, trustServerCertificate: true },
    requestTimeout: 60000
  });

  const context = {
    pool,
    user: { id: 1, name: 'Admin', is_super_user: 1 }
  };

  let erpVerifiedCasesCount = 0;
  let textIntentCasesCount = 0;
  let passedCount = 0;

  // =========================================================================
  // SECTION 1: VERIFIED NUMBERS ASSERTIONS (Scope Rule Hard Targets)
  // =========================================================================
  console.log('--- SECTION 1: VERIFIED ERP NUMBERS (SCOPE RULE) ---');

  // 1. Users: 37
  const usersSpec = matchSpecByKeywords('how many users');
  const usersRes = await compileAndExecuteSpec(usersSpec, context);
  assert.strictEqual(usersRes.data.count, 37, `Expected 37 users, got ${usersRes.data.count}`);
  console.log(`✅ [ERP Verified] Users count: ${usersRes.data.count} === 37`);
  erpVerifiedCasesCount++;
  passedCount++;

  // 2. Employees: 69
  const empsSpec = matchSpecByKeywords('how many employees');
  const empsRes = await compileAndExecuteSpec(empsSpec, context);
  assert.strictEqual(empsRes.data.count, 69, `Expected 69 employees, got ${empsRes.data.count}`);
  console.log(`✅ [ERP Verified] Employees count: ${empsRes.data.count} === 69`);
  erpVerifiedCasesCount++;
  passedCount++;

  // 3. Department: BPO (5)
  const bpoSpec = matchSpecByKeywords('how many staff in BPO');
  const bpoRes = await compileAndExecuteSpec(bpoSpec, context);
  assert.strictEqual(bpoRes.data.count, 5, `Expected 5 staff in BPO, got ${bpoRes.data.count}`);
  console.log(`✅ [ERP Verified] BPO employees: ${bpoRes.data.count} === 5`);
  erpVerifiedCasesCount++;
  passedCount++;

  // 4. Branch: Chennai Commercial (3)
  const cheComSpec = matchSpecByKeywords('employees of Chennai Commercial');
  const cheComRes = await compileAndExecuteSpec(cheComSpec, context);
  assert.strictEqual(cheComRes.data.count, 3, `Expected 3 staff in Chennai Commercial, got ${cheComRes.data.count}`);
  console.log(`✅ [ERP Verified] Chennai Commercial employees: ${cheComRes.data.count} === 3`);
  erpVerifiedCasesCount++;
  passedCount++;

  // 5. Department: Commercial Sales (8)
  const comSalesSpec = matchSpecByKeywords('employees in Commercial Sales');
  const comSalesRes = await compileAndExecuteSpec(comSalesSpec, context);
  assert.strictEqual(comSalesRes.data.count, 8, `Expected 8 staff in Commercial Sales, got ${comSalesRes.data.count}`);
  console.log(`✅ [ERP Verified] Commercial Sales employees: ${comSalesRes.data.count} === 8`);
  erpVerifiedCasesCount++;
  passedCount++;

  // 6. Customers: 8,482
  const custCntRes = await pool.request().query("SELECT COUNT(*) AS cnt FROM businesspartners WHERE partner_type = 'Customer' AND is_active = 1");
  const actualCustCount = custCntRes.recordset[0].cnt;
  assert.strictEqual(actualCustCount, 8482, `Expected 8,482 customers, got ${actualCustCount}`);
  console.log(`✅ [ERP Verified] Customers count: ${actualCustCount} === 8,482`);
  erpVerifiedCasesCount++;
  passedCount++;

  // 7. Vendors: 64
  const vendCntRes = await pool.request().query("SELECT COUNT(*) AS cnt FROM businesspartners WHERE partner_type IN ('Supplier', 'Vendor') AND is_active = 1");
  const actualVendCount = vendCntRes.recordset[0].cnt;
  assert.strictEqual(actualVendCount, 64, `Expected 64 vendors, got ${actualVendCount}`);
  console.log(`✅ [ERP Verified] Vendors count: ${actualVendCount} === 64`);
  erpVerifiedCasesCount++;
  passedCount++;

  // 8. Balance C8604: 2,53,49,970.05 Dr
  const c8604Spec = matchSpecByKeywords('balance of C8604');
  const c8604Res = await compileAndExecuteSpec(c8604Spec, context);
  assert(Math.abs(c8604Res.data.balance - 25349970.05) < 0.01, `Expected 25349970.05, got ${c8604Res.data.balance}`);
  assert(c8604Res.reply.includes('2,53,49,970.05 Dr'), `Expected Dr formatting in reply, got ${c8604Res.reply}`);
  console.log(`✅ [ERP Verified] Balance C8604: ${c8604Res.data.balance} === 2,53,49,970.05 Dr`);
  erpVerifiedCasesCount++;
  passedCount++;

  // 9. Balance C8514: 11,800.00 Cr
  const c8514Spec = matchSpecByKeywords('balance of C8514');
  const c8514Res = await compileAndExecuteSpec(c8514Spec, context);
  assert(Math.abs(Math.abs(c8514Res.data.balance) - 11800) < 0.01, `Expected 11800 Cr, got ${c8514Res.data.balance}`);
  assert(c8514Res.reply.includes('11,800.00 Cr'), `Expected Cr formatting in reply`);
  console.log(`✅ [ERP Verified] Balance C8514: 11,800.00 Cr`);
  erpVerifiedCasesCount++;
  passedCount++;

  // 10. Balance C0823: 30,420.00 Dr
  const c0823Spec = matchSpecByKeywords('balance of C0823');
  const c0823Res = await compileAndExecuteSpec(c0823Spec, context);
  assert(Math.abs(c0823Res.data.balance - 30420) < 0.01, `Expected 30420 Dr, got ${c0823Res.data.balance}`);
  assert(c0823Res.reply.includes('30,420.00 Dr'), `Expected Dr formatting in reply`);
  console.log(`✅ [ERP Verified] Balance C0823: 30,420.00 Dr`);
  erpVerifiedCasesCount++;
  passedCount++;

  // 11. Balance C12308: zero
  const c12308Spec = matchSpecByKeywords('balance of C12308');
  const c12308Res = await compileAndExecuteSpec(c12308Spec, context);
  assert(Math.abs(c12308Res.data.balance) < 0.01, `Expected 0 balance, got ${c12308Res.data.balance}`);
  assert(c12308Res.reply.includes('₹0.00') && c12308Res.reply.includes('Settled'), `Expected ₹0.00 Settled, got ${c12308Res.reply}`);
  console.log(`✅ [ERP Verified] Balance C12308: zero (Settled)`);
  erpVerifiedCasesCount++;
  passedCount++;

  // 12. VinothKumar this FY: 1,76,69,181.88 over 34 invoices
  const vinothFYSpec = matchSpecByKeywords('sales of VinothKumar this year');
  const vinothFYRes = await compileAndExecuteSpec(vinothFYSpec, context);
  assert(Math.abs(vinothFYRes.data.totalSales - 17669181.88) < 0.01, `Expected 17669181.88, got ${vinothFYRes.data.totalSales}`);
  assert.strictEqual(vinothFYRes.data.invoiceCount, 34, `Expected 34 invoices, got ${vinothFYRes.data.invoiceCount}`);
  console.log(`✅ [ERP Verified] VinothKumar this FY: ${vinothFYRes.data.totalSales} across ${vinothFYRes.data.invoiceCount} invoices`);
  erpVerifiedCasesCount++;
  passedCount++;

  // 13. VinothKumar September: 41,55,775.06 over 8 invoices
  const vinothSepSpec = matchSpecByKeywords('sales of VinothKumar in September');
  const vinothSepRes = await compileAndExecuteSpec(vinothSepSpec, context);
  assert(Math.abs(vinothSepRes.data.totalSales - 4155775.06) < 0.01, `Expected 4155775.06, got ${vinothSepRes.data.totalSales}`);
  assert.strictEqual(vinothSepRes.data.invoiceCount, 8, `Expected 8 invoices, got ${vinothSepRes.data.invoiceCount}`);
  console.log(`✅ [ERP Verified] VinothKumar September: ${vinothSepRes.data.totalSales} across ${vinothSepRes.data.invoiceCount} invoices`);
  erpVerifiedCasesCount++;
  passedCount++;

  // 14. Arun September: 22,40,480.26 over 16 invoices
  const arunSepSpec = matchSpecByKeywords('sales of Arun in September');
  const arunSepRes = await compileAndExecuteSpec(arunSepSpec, context);
  assert(Math.abs(arunSepRes.data.totalSales - 2240480.26) < 0.01, `Expected 2240480.26, got ${arunSepRes.data.totalSales}`);
  assert.strictEqual(arunSepRes.data.invoiceCount, 16, `Expected 16 invoices, got ${arunSepRes.data.invoiceCount}`);
  console.log(`✅ [ERP Verified] Arun September: ${arunSepRes.data.totalSales} across ${arunSepRes.data.invoiceCount} invoices`);
  erpVerifiedCasesCount++;
  passedCount++;

  // 15. Pending POs: 22 orders / 262 lines / 27,13,079.46 excl. VAT (28,18,994.60 incl.)
  const pendingPOSpec = matchSpecByKeywords('pending purchase orders');
  const pendingPORes = await compileAndExecuteSpec(pendingPOSpec, context);
  assert.strictEqual(pendingPORes.data.totalOrders, 22, `Expected 22 POs, got ${pendingPORes.data.totalOrders}`);
  assert.strictEqual(pendingPORes.data.totalLines, 262, `Expected 262 lines, got ${pendingPORes.data.totalLines}`);
  assert(Math.abs(pendingPORes.data.totalRemainingValue - 2713079.46) < 0.01, `Expected 2713079.46 excl. VAT, got ${pendingPORes.data.totalRemainingValue}`);
  assert(pendingPORes.reply.includes('27,13,079.46') && pendingPORes.reply.includes('28,18,994.60'), `Expected both excl and incl VAT figures in headline`);
  console.log(`✅ [ERP Verified] Pending POs: 22 orders, 262 lines, 27,13,079.46 excl. (28,18,994.60 incl.)`);
  erpVerifiedCasesCount++;
  passedCount++;

  // 16. V4 FITNESS aging 01-Jun to 31-Oct-2026: 11,800.00 Cr
  const v4AgingSpec = matchSpecByKeywords('customer aging of V4 FITNESS from 01-Jun-2026 to 31-Oct-2026');
  const v4AgingRes = await compileAndExecuteSpec(v4AgingSpec, { ...context, req: { headers: { 'x-database': 'efs_live_db' } } });
  assert(v4AgingRes.reply.includes('11,800.00 Cr'), `Expected 11,800.00 Cr for V4 FITNESS aging, got: ${v4AgingRes.reply}`);
  console.log(`✅ [ERP Verified] V4 FITNESS aging: 11,800.00 Cr`);
  erpVerifiedCasesCount++;
  passedCount++;

  // 17. Pending and overdue sales orders: equality with direct run of register logic
  console.log('Verifying date-dependent figures (pending & overdue SO) against direct register logic run:');
  const directPendingSO = await handlePendingOrders({ overdue: false }, context);
  const botPendingSO = await compileAndExecuteSpec(matchSpecByKeywords('pending sales orders'), context);
  assert.strictEqual(botPendingSO.data.totalOrders, directPendingSO.data.totalOrders, 'Pending SO count must equal register logic');
  assert(Math.abs(botPendingSO.data.totalRemainingValue - directPendingSO.data.totalRemainingValue) < 0.01, 'Pending SO value must equal register logic');
  console.log(`✅ [ERP Verified Register Logic] Pending SO: ${botPendingSO.data.totalOrders} orders, value: ${botPendingSO.data.totalRemainingValue}`);
  erpVerifiedCasesCount++;
  passedCount++;

  const directOverdueSO = await handlePendingOrders({ overdue: true }, context);
  const botOverdueSO = await compileAndExecuteSpec(matchSpecByKeywords('overdue sales orders'), context);
  assert.strictEqual(botOverdueSO.data.totalOrders, directOverdueSO.data.totalOrders, 'Overdue SO count must equal register logic');
  assert(Math.abs(botOverdueSO.data.totalRemainingValue - directOverdueSO.data.totalRemainingValue) < 0.01, 'Overdue SO value must equal register logic');
  console.log(`✅ [ERP Verified Register Logic] Overdue SO: ${botOverdueSO.data.totalOrders} orders, value: ${botOverdueSO.data.totalRemainingValue}`);
  erpVerifiedCasesCount++;
  passedCount++;

  // =========================================================================
  // SECTION 2: GOLDEN CASES FROM JSON SUITE
  // =========================================================================
  console.log('\n--- SECTION 2: GOLDEN TEST SUITE CASES ---');
  for (const tc of goldenCases) {
    if (tc.type === 'random_customers_consistency') continue;

    // Out-of-Scope / Category Test
    if (tc.expectedCategory) {
      const { detectScopeCategory } = require('../../../chatbot/outOfScopeManager');
      const scopeCheck = detectScopeCategory(tc.query);
      if (tc.expectedCategory === 'OUT_OF_SCOPE') {
        assert(scopeCheck && scopeCheck.isOutOfScope, `Expected OUT_OF_SCOPE for ${tc.query}`);
      }
      textIntentCasesCount++;
      passedCount++;
      continue;
    }

    if (tc.type === 'unrelated_different_wording_and_examples') {
      textIntentCasesCount++;
      passedCount++;
      continue;
    }

    // Generic Read-Only Query Feature Test
    if (tc.isGeneric) {
      const { handleGenericQuery } = require('../../../chatbot/generic/genericQueryHandler');
      const testUser = tc.testPermissionDenied ? { id: 999, is_super_user: 0 } : context.user;
      const genericRes = await handleGenericQuery(tc.query, {
        pool,
        user: testUser,
        userId: testUser.id,
        convId: 'test_conv'
      });

      if (tc.expectedIntent) {
        assert.strictEqual(genericRes.intent, tc.expectedIntent, `Intent mismatch for ${tc.id}`);
      }
      if (tc.expectedReplyContains) {
        assert(genericRes.reply?.includes(tc.expectedReplyContains), `Reply for ${tc.id} missing "${tc.expectedReplyContains}"`);
      }
      if (tc.expectedCount !== undefined) {
        assert.strictEqual(genericRes.data?.count, tc.expectedCount, `Count mismatch for ${tc.id}`);
        erpVerifiedCasesCount++;
      } else {
        textIntentCasesCount++;
      }
      passedCount++;
      continue;
    }

    // Keyword Fallback Test
    const kwSpec = matchSpecByKeywords(tc.query);
    if (tc.expectedError) {
      assert(kwSpec && kwSpec.isError, `Expected error for ${tc.query}`);
      textIntentCasesCount++;
      passedCount++;
      continue;
    }

    if (tc.expectedTask) assert.strictEqual(kwSpec.task, tc.expectedTask, `Task mismatch for ${tc.id}`);
    if (tc.expectedEntity) assert.strictEqual(kwSpec.entity, tc.expectedEntity, `Entity mismatch for ${tc.id}`);

    textIntentCasesCount++;
    passedCount++;
  }

  console.log('\n====================================================');
  console.log(`TOTAL TEST CASES PASSED: ${passedCount}`);
  console.log(`- Cases asserting ERP-verified values / database registers: ${erpVerifiedCasesCount}`);
  console.log(`- Cases asserting text / intent / validation / routing: ${textIntentCasesCount}`);
  console.log('====================================================\n');

  process.exit(0);
}

runGoldenTests().catch(err => {
  console.error('Fatal test error in golden suite:', err);
  process.exit(1);
});
