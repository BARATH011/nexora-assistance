/**
 * Automated Unit Tests for Intent Classifier (Phase 3)
 */

const assert = require('assert');
const { processQuery, classifyIntent } = require('../index');

function test(name, fn) {
  try {
    fn();
    console.log(`  ✓ ${name}`);
    return true;
  } catch (err) {
    console.error(`  ✗ ${name}`);
    console.error(`    Error: ${err.message}`);
    return false;
  }
}

function runTests() {
  console.log('\n--- Running Intent Classifier Tests (Phase 3) ---');
  let passed = 0;
  let total = 0;

  function runCase(name, input, expectedIntent, expectConfident = true) {
    total++;
    const ok = test(name, () => {
      const res = processQuery(input);
      assert.strictEqual(res.isValid, true, `Query was marked invalid: ${res.error}`);
      assert.strictEqual(
        res.intent,
        expectedIntent,
        `Expected intent "${expectedIntent}" but got "${res.intent}" (Confidence: ${res.confidence}) for query: "${input}"`
      );
      if (expectConfident) {
        assert.ok(res.confidence >= 0.50, `Expected confidence >= 0.50, got ${res.confidence}`);
      }
    });
    if (ok) passed++;
  }

  // 1. Account Balance
  runCase('Account Balance (English): Show customer balance', 'Show customer balance', 'GET_ACCOUNT_BALANCE');
  runCase('Account Balance (Tanglish): customer balance evlo?', 'customer balance evlo?', 'GET_ACCOUNT_BALANCE');
  runCase('Account Balance (Tamil): வாடிக்கையாளர் இருப்பு எவ்வளவு?', 'வாடிக்கையாளர் இருப்பு எவ்வளவு?', 'GET_ACCOUNT_BALANCE');
  runCase('Account Balance (Tanglish with code): C8604 oda balance evlo?', 'C8604 oda balance evlo?', 'GET_ACCOUNT_BALANCE');
  runCase('Account Balance (English paraphrase): What is the account balance?', 'What is the account balance?', 'GET_ACCOUNT_BALANCE');

  // 2. Employee Sales
  runCase('Employee Sales (English): Show employee sales', 'Show employee sales', 'GET_EMPLOYEE_SALES');
  runCase('Employee Sales (Tanglish with name): Vinoth oda sales evlo?', 'Vinoth oda sales evlo?', 'GET_EMPLOYEE_SALES');
  runCase('Employee Sales (Tamil with name): வினோத்தின் விற்பனை எவ்வளவு?', 'வினோத்தின் விற்பனை எவ்வளவு?', 'GET_EMPLOYEE_SALES');
  runCase('Employee Sales (Mixed): This month employee sales kaatu', 'This month employee sales kaatu', 'GET_EMPLOYEE_SALES');
  runCase('Employee Sales (English paraphrase): Who generated the highest sales?', 'Who generated the highest sales?', 'GET_EMPLOYEE_SALES');

  // 3. Stock Level
  runCase('Stock (English): Show available stock', 'Show available stock', 'GET_STOCK_LEVEL');
  runCase('Stock (Tanglish with item): Treadmill stock evlo?', 'Treadmill stock evlo?', 'GET_STOCK_LEVEL');
  runCase('Stock (Tamil): பொருட்களின் இருப்பு எவ்வளவு?', 'பொருட்களின் இருப்பு எவ்வளவு?', 'GET_STOCK_LEVEL');
  runCase('Stock (Tanglish condition): stock kammiya irukkura products kaatu', 'stock kammiya irukkura products kaatu', 'GET_STOCK_LEVEL');
  runCase('Stock (English item code): Available stock of item IC2021ELITE', 'Available stock of item IC2021ELITE', 'GET_STOCK_LEVEL');

  // 4. Confusing & Out-of-Scope queries (Rejection & Ambiguity)
  total++;
  if (test('Confusing query: What is the weather today? -> OUT_OF_SCOPE', () => {
    const res = processQuery('What is the weather today?');
    assert.strictEqual(res.intent, 'OUT_OF_SCOPE');
  })) passed++;

  total++;
  if (test('Confusing query: Stock purchase value -> OUT_OF_SCOPE', () => {
    const res = processQuery('Stock purchase value');
    assert.strictEqual(res.intent, 'OUT_OF_SCOPE');
  })) passed++;

  total++;
  if (test('Confusing query: Sales order details -> OUT_OF_SCOPE', () => {
    const res = processQuery('Sales order details');
    assert.strictEqual(res.intent, 'OUT_OF_SCOPE');
  })) passed++;

  total++;
  if (test('Ambiguous query: Employee balance details -> Handled gracefully', () => {
    const res = processQuery('Employee balance details');
    // Must either be OUT_OF_SCOPE or flag needsClarification: true
    const safeHandling = res.intent === 'OUT_OF_SCOPE' || res.needsClarification === true;
    assert.ok(safeHandling, `Expected out-of-scope or needsClarification, got: ${res.intent}`);
  })) passed++;

  total++;
  if (test('Direct classifyIntent() API returns complete payload', () => {
    const res = classifyIntent('Vinoth oda sales evlo?');
    assert.strictEqual(res.intent, 'GET_EMPLOYEE_SALES');
    assert.ok(res.confidence > 0.70);
    assert.ok(Array.isArray(res.alternatives));
    assert.strictEqual(res.needsClarification, false);
  })) passed++;

  console.log(`Intent Classifier Results: ${passed}/${total} passed.\n`);
  return { passed, total };
}

if (require.main === module) {
  runTests();
}

module.exports = { runTests };
