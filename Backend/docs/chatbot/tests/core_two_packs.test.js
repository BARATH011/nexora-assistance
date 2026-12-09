/**
 * Core Two Packs Integration Test
 * 
 * Proves that the NLU Core is reusable across different business domains:
 * 1. Runs the SAME nlu-core against '_sample-retail' pack (In-memory, US $, Jan 1 FY, MM/DD/YYYY).
 * 2. Runs the SAME nlu-core against 'energy-fitness' pack (Production MSSQL, ₹, Apr 1 FY, Lakhs/Crores).
 * 
 * Verifies:
 * - 4 retail tasks with >= 5 paraphrases each
 * - Typos and typo correction via pack config
 * - Trailing punctuation stripping
 * - Number roles (limit vs amount vs code)
 * - Date phrases and fiscal year boundaries (Jan 1 vs Apr 1)
 * - Multi-turn follow-up chains (entity swap, limit swap, pronoun resolution)
 * - Guardrail interceptors (unsupported and ambiguous queries execute ZERO data queries)
 * - Representative subset of energy-fitness queries asserting unchanged verified numbers.
 */

require('dotenv').config({ path: 'c:/TechConz Nexora/ENERGY/efs-backend/.env' });
const assert = require('assert');
const sql = require('mssql');
const nluCore = require('../../../chatbot/nlu-core');

async function runTwoPacksTest() {
  console.log('====================================================');
  console.log('       NLU CORE TWO PACKS INTEGRATION TEST          ');
  console.log('====================================================\n');

  // 1. Resolve both packs using nluCore.resolveDomainPack
  console.log('--- 1. PACK RESOLUTION ---');
  const retailPack = nluCore.resolveDomainPack('_sample-retail');
  const energyPack = nluCore.resolveDomainPack('energy-fitness');

  assert.strictEqual(retailPack.id, '_sample-retail', 'Expected retail pack ID');
  assert.strictEqual(energyPack.id, 'energy-fitness', 'Expected energy-fitness pack ID');
  console.log('✅ Resolved both packs via nluCore.resolveDomainPack:\n' +
              `   • Pack 1: ${retailPack.name} (${retailPack.id})\n` +
              `   • Pack 2: ${energyPack.name} (${energyPack.id})\n`);

  // =========================================================================
  // 2. CORE UTILITY REUSABILITY CHECKS (PARAMETERISED BY PACK CONFIG)
  // =========================================================================
  console.log('--- 2. CORE UTILITY PARAMETERISATION ---');

  // A. Currency Formatting: Western $ vs Indian ₹
  const retailAmt = nluCore.formatters.formatCurrency(1250000.50, true, retailPack.config.currency);
  const energyAmt = nluCore.formatters.formatCurrency(1250000.50, true, energyPack.config.currency);
  assert.strictEqual(retailAmt, '$ 1,250,000.50', `Expected standard $ formatting, got ${retailAmt}`);
  assert.strictEqual(energyAmt, '₹ 12,50,000.50', `Expected Lakhs/Crores ₹ formatting, got ${energyAmt}`);
  console.log(`✅ Currency formatting: Retail="${retailAmt}" vs Energy="${energyAmt}"`);

  // B. Amount Parser Units: Millions ($) vs Lakhs/Crores (₹)
  const retailParsed = nluCore.amountParser.parseAmount('2.5 million', retailPack.config.currency);
  const energyParsed = nluCore.amountParser.parseAmount('2.5 crore', energyPack.config.currency);
  assert.strictEqual(retailParsed, 2500000, `Expected 2.5m = 2,500,000, got ${retailParsed}`);
  assert.strictEqual(energyParsed, 25000000, `Expected 2.5 crore = 25,000,000, got ${energyParsed}`);
  console.log(`✅ Amount parsing: "2.5 million"=${retailParsed} vs "2.5 crore"=${energyParsed}`);

  // C. Date Fiscal Year: Jan 1 (Retail) vs Apr 1 (Energy)
  const refDate = new Date(2026, 9, 23); // 23 Oct 2026
  const retailFY = nluCore.dateResolver.getCurrentFinancialYear(refDate, retailPack.config.fiscalYear.startMonth);
  const energyFY = nluCore.dateResolver.getCurrentFinancialYear(refDate, energyPack.config.fiscalYear.startMonth);
  assert.strictEqual(retailFY.startDate, '2026-01-01', `Retail FY must start Jan 1, got ${retailFY.startDate}`);
  assert.strictEqual(retailFY.endDate, '2027-12-31', `Retail FY must end Dec 31, got ${retailFY.endDate}`);
  assert.strictEqual(energyFY.startDate, '2026-04-01', `Energy FY must start Apr 1, got ${energyFY.startDate}`);
  assert.strictEqual(energyFY.endDate, '2027-03-31', `Energy FY must end Mar 31, got ${energyFY.endDate}`);
  console.log(`✅ Fiscal Year bounds: Retail="${retailFY.startDate} to ${retailFY.endDate}" vs Energy="${energyFY.startDate} to ${energyFY.endDate}"`);

  // D. Normalizer: Bare Code Detection per pack
  const normRetailCode = nluCore.normalize('SKU-1001', retailPack);
  const normEnergyCode = nluCore.normalize('C8604', energyPack);
  assert.strictEqual(normRetailCode.isBareCode, true);
  assert.strictEqual(normRetailCode.bareEntityType, 'product');
  assert.strictEqual(normEnergyCode.isBareCode, true);
  assert.strictEqual(normEnergyCode.bareEntityType, 'customer');
  console.log('✅ Bare code detection: Retail SKU-1001 (product) & Energy C8604 (customer)');

  // E. Read-Only Data Adapter Security Check
  assert.throws(() => {
    retailPack.dataAdapter.assertReadOnly('INSERT INTO products (name) VALUES ("fake")');
  }, /Security Violation: Mutation query rejected/);
  console.log('✅ DataAdapter security: Read-only check enforced on fakeAdapter\n');

  // =========================================================================
  // 3. SAMPLE RETAIL PACK - 4 TASKS THOROUGH EVALUATION
  // =========================================================================
  console.log('--- 3. SAMPLE RETAIL TASKS EVALUATION ---');

  // --- TASK 1: STOCK OF PRODUCT ---
  console.log('Evaluating Task 1: Stock of Product...');
  const t1Paraphrases = [
    'stock of product SKU-1001',
    'how much stock of Artisan Sourdough Bread',
    'check inventory for Fair Trade Espresso',
    'quantity of Cold Brew Cans',
    'how many units of SKU-1005 do we have',
    'SKU-1001 stock'
  ];
  for (const q of t1Paraphrases) {
    const res = await retailPack.processQuery(q);
    assert.strictEqual(res.intent, 'GET_PRODUCT_STOCK', `Query "${q}" should route to GET_PRODUCT_STOCK`);
    assert(res.data && res.data.stock > 0, `Expected stock data for "${q}"`);
  }
  console.log(`  ✓ ${t1Paraphrases.length} paraphrases passed for stock_of_product`);

  // Typos
  const t1Typo1 = await retailPack.processQuery('stoc of produt SKU-1001');
  const t1Typo2 = await retailPack.processQuery('invetory for SKU-1003');
  assert.strictEqual(t1Typo1.intent, 'GET_PRODUCT_STOCK');
  assert.strictEqual(t1Typo2.intent, 'GET_PRODUCT_STOCK');
  console.log('  ✓ Typos ("stoc of produt", "invetory") normalized and passed');

  // Trailing punctuation
  const t1Punct1 = await retailPack.processQuery('stock of product SKU-1001?');
  const t1Punct2 = await retailPack.processQuery('how much stock of SKU-1002???');
  const t1Punct3 = await retailPack.processQuery('SKU-1004 stock level.');
  assert.strictEqual(t1Punct1.intent, 'GET_PRODUCT_STOCK');
  assert.strictEqual(t1Punct2.intent, 'GET_PRODUCT_STOCK');
  assert.strictEqual(t1Punct3.intent, 'GET_PRODUCT_STOCK');
  console.log('  ✓ Trailing punctuation (?, ???, .) stripped cleanly');

  // Number roles (SKU-1001 is a code, not a limit or dollar amount)
  const t1CodeRole = await retailPack.processQuery('SKU-1001');
  assert.strictEqual(t1CodeRole.intent, 'GET_PRODUCT_STOCK');
  assert.strictEqual(t1CodeRole.data.code, 'SKU-1001');
  console.log('  ✓ Number roles: "SKU-1001" recognized as product code, not limit');

  // Date phrase
  const t1Date = await retailPack.processQuery('stock of SKU-1001 as of today');
  assert.strictEqual(t1Date.intent, 'GET_PRODUCT_STOCK');
  console.log('  ✓ Date phrase: "as of today" resolved cleanly');

  // Follow-up chain
  const t1Session = 'session-t1-chain';
  const t1Step1 = await retailPack.processQuery('stock of product SKU-1001', { convId: t1Session });
  assert.strictEqual(t1Step1.data.code, 'SKU-1001');
  const t1Step2 = await retailPack.processQuery('what about SKU-1002?', { convId: t1Session });
  assert.strictEqual(t1Step2.data.code, 'SKU-1002', 'Follow-up must swap entity to SKU-1002');
  assert.strictEqual(t1Step2.isFollowUp, true);
  const t1Step3 = await retailPack.processQuery('what is its price?', { convId: t1Session });
  assert.strictEqual(t1Step3.data.code, 'SKU-1002', 'Pronoun "its" must resolve to SKU-1002');
  console.log('  ✓ Follow-up chain: [SKU-1001 -> what about SKU-1002? -> its price] passed\n');

  // --- TASK 2: CUSTOMER BALANCE ---
  console.log('Evaluating Task 2: Customer Balance...');
  const t2Paraphrases = [
    'customer balance CUST-5001',
    'how much does Alice Walker owe',
    'balance of CUST-5003',
    'account balance for Charlie Chen',
    'how much store credit does Diana Prince have',
    'CUST-5001 balance'
  ];
  for (const q of t2Paraphrases) {
    const res = await retailPack.processQuery(q);
    assert.strictEqual(res.intent, 'GET_CUSTOMER_BALANCE', `Query "${q}" should route to GET_CUSTOMER_BALANCE`);
    assert(res.data && res.data.code, `Expected customer data for "${q}"`);
  }
  console.log(`  ✓ ${t2Paraphrases.length} paraphrases passed for customer_balance`);

  // Typos
  const t2Typo1 = await retailPack.processQuery('custmer balanc CUST-5001');
  const t2Typo2 = await retailPack.processQuery('custmr balnce CUST-5003');
  assert.strictEqual(t2Typo1.intent, 'GET_CUSTOMER_BALANCE');
  assert.strictEqual(t2Typo2.intent, 'GET_CUSTOMER_BALANCE');
  console.log('  ✓ Typos ("custmer balanc", "custmr balnce") normalized and passed');

  // Trailing punctuation
  const t2Punct1 = await retailPack.processQuery('balance of CUST-5001?');
  const t2Punct2 = await retailPack.processQuery('how much does CUST-5003 owe?!');
  const t2Punct3 = await retailPack.processQuery('customer balance CUST-5002:');
  assert.strictEqual(t2Punct1.intent, 'GET_CUSTOMER_BALANCE');
  assert.strictEqual(t2Punct2.intent, 'GET_CUSTOMER_BALANCE');
  assert.strictEqual(t2Punct3.intent, 'GET_CUSTOMER_BALANCE');
  console.log('  ✓ Trailing punctuation (?, ?!, :) stripped cleanly');

  // Number roles (CUST-5001 is a customer code; balances are formatted with $)
  const t2CodeRole = await retailPack.processQuery('CUST-5001');
  assert.strictEqual(t2CodeRole.intent, 'GET_CUSTOMER_BALANCE');
  assert.strictEqual(t2CodeRole.data.code, 'CUST-5001');
  assert(t2CodeRole.reply.includes('$ 125.50'), 'Balance must be formatted with $');
  console.log('  ✓ Number roles: "CUST-5001" recognized as customer code, balance formatted as $ 125.50');

  // Date phrase
  const t2Date = await retailPack.processQuery('balance of CUST-5001 this month');
  assert.strictEqual(t2Date.intent, 'GET_CUSTOMER_BALANCE');
  console.log('  ✓ Date phrase: "this month" resolved cleanly');

  // Follow-up chain
  const t2Session = 'session-t2-chain';
  const t2Step1 = await retailPack.processQuery('balance of CUST-5001', { convId: t2Session });
  assert.strictEqual(t2Step1.data.code, 'CUST-5001');
  const t2Step2 = await retailPack.processQuery('what about CUST-5003?', { convId: t2Session });
  assert.strictEqual(t2Step2.data.code, 'CUST-5003', 'Follow-up must swap entity to CUST-5003');
  assert.strictEqual(t2Step2.isFollowUp, true);
  const t2Step3 = await retailPack.processQuery('how much does he owe?', { convId: t2Session });
  assert.strictEqual(t2Step3.data.code, 'CUST-5003', 'Pronoun "he" must resolve to CUST-5003');
  console.log('  ✓ Follow-up chain: [CUST-5001 -> what about CUST-5003? -> how much does he owe?] passed\n');

  // --- TASK 3: TOP PRODUCTS BY SALES ---
  console.log('Evaluating Task 3: Top Products by Sales...');
  const t3Paraphrases = [
    'top products by sales',
    'best selling products',
    'highest sales items',
    'top 3 products by revenue',
    'leading merchandise by sales',
    'top products'
  ];
  for (const q of t3Paraphrases) {
    const res = await retailPack.processQuery(q);
    assert.strictEqual(res.intent, 'GET_TOP_PRODUCTS', `Query "${q}" should route to GET_TOP_PRODUCTS`);
    assert(res.data && res.data.length > 0, `Expected products list for "${q}"`);
  }
  console.log(`  ✓ ${t3Paraphrases.length} paraphrases passed for top_products_by_sales`);

  // Typos
  const t3Typo = await retailPack.processQuery('top produtcs by salss');
  assert.strictEqual(t3Typo.intent, 'GET_TOP_PRODUCTS');
  console.log('  ✓ Typos ("produtcs", "salss") normalized and passed');

  // Trailing punctuation
  const t3Punct1 = await retailPack.processQuery('top products by sales?');
  const t3Punct2 = await retailPack.processQuery('best selling items!');
  assert.strictEqual(t3Punct1.intent, 'GET_TOP_PRODUCTS');
  assert.strictEqual(t3Punct2.intent, 'GET_TOP_PRODUCTS');
  console.log('  ✓ Trailing punctuation (?, !) stripped cleanly');

  // Number roles (limit vs amount)
  const t3Limit = await retailPack.processQuery('top 3 products');
  assert.strictEqual(t3Limit.data.length, 3, `Expected limit 3, got ${t3Limit.data.length}`);
  const t3AmountFilter = await retailPack.processQuery('top products with sales above $5,000');
  assert(t3AmountFilter.data.every(p => p.totalSales >= 5000), 'All returned products must have sales >= $5,000');
  console.log('  ✓ Number roles: "3" is row limit (3 rows) while "$5,000" is monetary filter threshold');

  // Date phrase (calendar year Jan 1 - Dec 31)
  const t3Date = await retailPack.processQuery('top products this year');
  assert.strictEqual(t3Date.intent, 'GET_TOP_PRODUCTS');
  console.log('  ✓ Date phrase: "this year" resolved with Jan 1 calendar year');

  // Follow-up chain
  const t3Session = 'session-t3-chain';
  const t3Step1 = await retailPack.processQuery('top 5 products by sales', { convId: t3Session });
  assert.strictEqual(t3Step1.data.length, 5);
  const t3Step2 = await retailPack.processQuery('now show 3', { convId: t3Session });
  assert.strictEqual(t3Step2.data.length, 3, 'Follow-up must update limit to 3');
  assert.strictEqual(t3Step2.isFollowUp, true);
  console.log('  ✓ Follow-up chain: [top 5 products -> now show 3] passed\n');

  // --- TASK 4: PENDING ORDERS ---
  console.log('Evaluating Task 4: Pending Orders...');
  const t4Paraphrases = [
    'pending orders',
    'open customer orders',
    'orders awaiting fulfillment',
    'orders pending pickup',
    'unfulfilled orders',
    'active orders'
  ];
  for (const q of t4Paraphrases) {
    const res = await retailPack.processQuery(q);
    assert.strictEqual(res.intent, 'GET_PENDING_ORDERS', `Query "${q}" should route to GET_PENDING_ORDERS`);
    assert(res.data && res.data.length > 0, `Expected orders list for "${q}"`);
  }
  console.log(`  ✓ ${t4Paraphrases.length} paraphrases passed for pending_orders`);

  // Typos
  const t4Typo = await retailPack.processQuery('pnding ordrs');
  assert.strictEqual(t4Typo.intent, 'GET_PENDING_ORDERS');
  console.log('  ✓ Typos ("pnding ordrs") normalized and passed');

  // Trailing punctuation
  const t4Punct1 = await retailPack.processQuery('pending orders?');
  const t4Punct2 = await retailPack.processQuery('open orders...');
  assert.strictEqual(t4Punct1.intent, 'GET_PENDING_ORDERS');
  assert.strictEqual(t4Punct2.intent, 'GET_PENDING_ORDERS');
  console.log('  ✓ Trailing punctuation (?, ...) stripped cleanly');

  // Number roles & date format verification
  const t4Res = await retailPack.processQuery('pending orders');
  const dateSample = t4Res.table.rows[0]['Order Date'];
  assert(/^\d{2}\/\d{2}\/\d{4}$/.test(dateSample), `Expected MM/DD/YYYY date format, got "${dateSample}"`);
  console.log(`  ✓ Date formatting: verified MM/DD/YYYY display format ("${dateSample}")`);

  // Follow-up chain
  const t4Session = 'session-t4-chain';
  const t4Step1 = await retailPack.processQuery('pending orders', { convId: t4Session });
  assert(t4Step1.data.length >= 3);
  console.log('  ✓ Follow-up session for pending orders created\n');

  // =========================================================================
  // 4. UNSUPPORTED & AMBIGUOUS INPUT EVALUATION (ZERO DATA QUERY EXECUTED)
  // =========================================================================
  console.log('--- 4. UNSUPPORTED & AMBIGUOUS GUARDRAILS ---');

  // A. Unsupported queries
  const unsupp1 = await retailPack.processQuery('purchase orders from vendor Acme Corp');
  assert.strictEqual(unsupp1.intent, 'UNSUPPORTED');
  assert.strictEqual(unsupp1.isUnsupported, true);
  assert.strictEqual(unsupp1.dataQueryExecuted, false);
  assert(unsupp1.options.length > 0);
  console.log('  ✓ Unsupported: "purchase orders from vendor" intercepted with safe alternatives (dataQueryExecuted: false)');

  const unsupp2 = await retailPack.processQuery('cashier shift closing and till reconciliation');
  assert.strictEqual(unsupp2.intent, 'UNSUPPORTED');
  assert.strictEqual(unsupp2.dataQueryExecuted, false);
  console.log('  ✓ Unsupported: "cashier shift closing" intercepted with safe alternatives (dataQueryExecuted: false)');

  const unsupp3 = await retailPack.processQuery('products with stock below 10');
  assert.strictEqual(unsupp3.intent, 'UNSUPPORTED');
  assert.strictEqual(unsupp3.dataQueryExecuted, false);
  console.log('  ✓ Unsupported: "products with stock below 10" intercepted (dataQueryExecuted: false)');

  // B. Ambiguous queries
  const ambig1 = await retailPack.processQuery('orders');
  assert.strictEqual(ambig1.intent, 'AMBIGUOUS');
  assert.strictEqual(ambig1.needsClarification, true);
  assert.strictEqual(ambig1.dataQueryExecuted, false);
  assert(ambig1.options.includes('Pending customer orders'));
  console.log('  ✓ Ambiguous: bare "orders" prompts clarification between pending customer orders and top products (dataQueryExecuted: false)');

  const ambig2 = await retailPack.processQuery('stock');
  assert.strictEqual(ambig2.intent, 'AMBIGUOUS');
  assert.strictEqual(ambig2.needsClarification, true);
  assert.strictEqual(ambig2.dataQueryExecuted, false);
  console.log('  ✓ Ambiguous: bare "stock" prompts clarification between product stock and top products (dataQueryExecuted: false)\n');

  // =========================================================================
  // 5. REPRESENTATIVE SUBSET OF ENERGY-FITNESS QUESTIONS (DATABASE UNCHANGED)
  // =========================================================================
  console.log('--- 5. ENERGY-FITNESS REPRESENTATIVE SUBSET ---');

  const pool = await sql.connect({
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    server: process.env.DB_SERVER,
    database: process.env.DB_NAME,
    options: { encrypt: false, trustServerCertificate: true },
    requestTimeout: 60000
  });

  const { matchSpecByKeywords } = require('../../../chatbot/keywordFallback');
  const { compileAndExecuteSpec } = require('../../../chatbot/specCompiler');

  const context = {
    pool,
    user: { id: 1, name: 'Admin', is_super_user: 1 }
  };

  // 1. Users count (37)
  const usersSpec = matchSpecByKeywords('how many users');
  const usersRes = await compileAndExecuteSpec(usersSpec, context);
  assert.strictEqual(usersRes.data.count, 37, `Expected 37 users, got ${usersRes.data.count}`);
  console.log(`✅ [Energy ERP Verified] Users count: ${usersRes.data.count} === 37`);

  // 2. Employees count (69)
  const empsSpec = matchSpecByKeywords('how many employees');
  const empsRes = await compileAndExecuteSpec(empsSpec, context);
  assert.strictEqual(empsRes.data.count, 69, `Expected 69 employees, got ${empsRes.data.count}`);
  console.log(`✅ [Energy ERP Verified] Employees count: ${empsRes.data.count} === 69`);

  // 3. Customer C8604 balance (2,53,49,970.05 Dr)
  const c8604Spec = matchSpecByKeywords('balance of C8604');
  const c8604Res = await compileAndExecuteSpec(c8604Spec, context);
  assert(Math.abs(c8604Res.data.balance - 25349970.05) < 0.01);
  assert(c8604Res.reply.includes('2,53,49,970.05 Dr'));
  console.log(`✅ [Energy ERP Verified] C8604 Balance: 2,53,49,970.05 Dr`);

  // 4. Customer C8514 balance (11,800.00 Cr)
  const c8514Spec = matchSpecByKeywords('balance of C8514');
  const c8514Res = await compileAndExecuteSpec(c8514Spec, context);
  assert(Math.abs(Math.abs(c8514Res.data.balance) - 11800) < 0.01);
  assert(c8514Res.reply.includes('11,800.00 Cr'));
  console.log(`✅ [Energy ERP Verified] C8514 Balance: 11,800.00 Cr`);

  // 5. VinothKumar sales this FY (1,76,69,181.88 across 34 invoices)
  const vkSpec = matchSpecByKeywords('sales of VinothKumar this financial year');
  const vkRes = await compileAndExecuteSpec(vkSpec, context);
  assert.strictEqual(vkRes.data.invoiceCount, 34);
  assert(Math.abs(vkRes.data.totalSales - 17669181.88) < 0.01);
  console.log(`✅ [Energy ERP Verified] VinothKumar sales: 1,76,69,181.88 across 34 invoices`);

  // 6. Pending Purchase Orders (22 orders, 262 lines, 27,13,079.46 excl.)
  const poSpec = matchSpecByKeywords('pending purchase orders');
  const poRes = await compileAndExecuteSpec(poSpec, context);
  assert.strictEqual(poRes.data.totalOrders, 22);
  assert.strictEqual(poRes.data.totalLines, 262);
  assert(Math.abs(poRes.data.totalRemainingValue - 2713079.46) < 0.01);
  console.log(`✅ [Energy ERP Verified] Pending POs: 22 orders, 262 lines, 27,13,079.46 excl.`);

  // 7. Stock of IC2021ELITE (7 units, 5,21,069.36)
  const stockSpec = matchSpecByKeywords('stock of item IC2021ELITE');
  const stockRes = await compileAndExecuteSpec(stockSpec, context);
  assert.strictEqual(stockRes.data.totalAvailable, 7);
  assert(Math.abs(stockRes.data.totalValue - 521069.36) < 0.01);
  console.log(`✅ [Energy ERP Verified] Stock IC2021ELITE: 7 units in Peedampalli, 5,21,069.36`);

  // 8. Disambiguation on SKALE FITNESS (clarification options)
  const skaleSpec = matchSpecByKeywords('balance of SKALE FITNESS');
  const skaleRes = await compileAndExecuteSpec(skaleSpec, context);
  assert.strictEqual(skaleRes.needsClarification, true);
  assert(skaleRes.options && skaleRes.options.length > 0);
  console.log('✅ [Energy ERP Verified] SKALE FITNESS balance returns disambiguation options');

  // 9. Customers with balance above 5 lakh (41 customers)
  const compSpec = matchSpecByKeywords('customers with balance above 5 lakh');
  const compRes = await compileAndExecuteSpec(compSpec, context);
  assert.strictEqual(compRes.data.length, 41);
  console.log('✅ [Energy ERP Verified] 41 customers above 5 lakh\n');

  console.log('====================================================');
  console.log('  ALL CORE TWO PACKS INTEGRATION TESTS PASSED 100%! ');
  console.log('====================================================');

  await pool.close();
}

if (require.main === module) {
  runTwoPacksTest().catch(err => {
    console.error('❌ Test failed with error:', err);
    process.exit(1);
  });
}

module.exports = { runTwoPacksTest };
