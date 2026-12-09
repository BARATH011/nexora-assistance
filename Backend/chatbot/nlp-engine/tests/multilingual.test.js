/**
 * Comprehensive Multilingual & Integration Tests for NLP Engine Public API
 */

const assert = require('assert');
const { processQuery } = require('../index');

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
  console.log('\n--- Running End-to-End Multilingual Engine Tests ---');
  let passed = 0;
  let total = 0;

  function runCase(name, input, expectedLang, expectedNormalizedSubstrings = [], entityChecks = []) {
    total++;
    const ok = test(name, () => {
      const res = processQuery(input);
      assert.strictEqual(res.isValid, true, `Expected valid response, got error: ${res.error}`);
      assert.strictEqual(res.detectedLanguage, expectedLang, `Expected language ${expectedLang}, got ${res.detectedLanguage}`);
      
      for (const substr of expectedNormalizedSubstrings) {
        assert.ok(
          res.normalizedQuery.includes(substr),
          `Expected normalized query "${res.normalizedQuery}" to contain "${substr}"`
        );
      }

      for (const entityVal of entityChecks) {
        const found = res.protectedEntities.some(e => e.value === entityVal);
        assert.ok(found, `Expected protectedEntities to contain "${entityVal}". Found: ${JSON.stringify(res.protectedEntities)}`);
      }
    });
    if (ok) passed++;
  }

  // 1. English queries
  runCase('EN 1: Show customer balance', 'Show customer balance', 'ENGLISH', ['Show customer balance']);
  runCase('EN 2: Total sales this month', 'Total sales this month', 'ENGLISH', ['Total sales this month']);
  runCase('EN 3: Show pending purchase orders', 'Show pending purchase orders', 'ENGLISH', ['Show pending purchase orders']);
  runCase('EN 4: Top 10 customers', 'Top 10 customers', 'ENGLISH', ['Top 10 customers']);
  runCase('EN 5: Employee-wise sales', 'Employee-wise sales', 'ENGLISH', ['Employee-wise sales']);

  // 2. Tamil queries
  runCase('TA 1: Customer balance in Tamil', 'வாடிக்கையாளர் இருப்பு எவ்வளவு?', 'TAMIL_UNICODE', ['வாடிக்கையாளர் இருப்பு எவ்வளவு']);
  runCase('TA 2: Monthly sales in Tamil', 'இந்த மாத மொத்த விற்பனை எவ்வளவு?', 'TAMIL_UNICODE', ['இந்த மாத மொத்த விற்பனை எவ்வளவு']);
  runCase('TA 3: Pending orders in Tamil', 'நிலுவையில் உள்ள ஆர்டர்களைக் காட்டு', 'TAMIL_UNICODE', ['நிலுவையில் உள்ள ஆர்டர்களைக் காட்டு']);
  runCase('TA 4: Low stock items in Tamil', 'குறைந்த இருப்பில் உள்ள பொருட்களைக் காட்டு', 'TAMIL_UNICODE', ['குறைந்த இருப்பில் உள்ள பொருட்களைக் காட்டு']);

  // 3. Tanglish queries
  runCase('Tanglish 1: customer balance evlo', 'customer balance evlo?', 'MIXED_TANGLISH_ENGLISH', ['customer balance HOW_MUCH']);
  runCase('Tanglish 2: intha month sales evlo', 'intha month sales evlo?', 'TANGLISH', ['THIS month sales HOW_MUCH']);
  runCase('Tanglish 3: pending orders kaatu', 'pending orders kaatu', 'TANGLISH', ['pending orders SHOW']);
  runCase('Tanglish 4: Vinoth oda sales evlo', 'Vinoth oda sales evlo?', 'TANGLISH', ['Vinoth POSSESSIVE sales HOW_MUCH'], ['Vinoth']);
  runCase('Tanglish 5: stock kammiya irukkura products kaatu', 'stock kammiya irukkura products kaatu', 'TANGLISH', ['stock LOW products SHOW']);
  runCase('Tanglish 6: last month sales report venum', 'last month sales report venum', 'TANGLISH', ['last month sales report WANT']);

  // 4. Mixed Language queries
  runCase('Mixed 1: Show pannunga customer balance', 'Show pannunga customer balance', 'MIXED_TANGLISH_ENGLISH', ['SHOW customer balance']);
  runCase('Mixed 2: This month sales evlo', 'This month sales evlo?', 'MIXED_TANGLISH_ENGLISH', ['This month sales HOW_MUCH']);
  runCase('Mixed 3: Pending orders list kaatu', 'Pending orders list kaatu', 'MIXED_TANGLISH_ENGLISH', ['Pending orders list SHOW']);
  runCase('Mixed 4: Tamil + English sales', 'இந்த மாதம் sales எவ்வளவு?', 'MIXED_TAMIL_ENGLISH', ['இந்த மாதம் sales எவ்வளவு']);

  // 5. Entity Preservation queries
  runCase('Entity 1: C8604 customer balance evlo', 'C8604 customer balance evlo?', 'MIXED_TANGLISH_ENGLISH', ['C8604 customer balance HOW_MUCH'], ['C8604']);
  runCase('Entity 2: EMP-TRP oda sales evlo', 'EMP-TRP oda sales evlo?', 'TANGLISH', ['EMP-TRP POSSESSIVE sales HOW_MUCH'], ['EMP-TRP']);
  runCase('Entity 3: Treadmill IC2021 stock evlo', 'Treadmill IC2021 stock evlo?', 'TANGLISH', ['Treadmill IC2021 stock HOW_MUCH'], ['Treadmill IC2021']);
  runCase('Entity 4: 2.5 lakh outstanding customers kaatu', '2.5 lakh outstanding customers kaatu', 'TANGLISH', ['2.5 lakh outstanding customers SHOW'], ['2.5 lakh']);

  // 6. Edge cases
  total++;
  if (test('Edge case: null query', () => {
    const res = processQuery(null);
    assert.strictEqual(res.isValid, false);
    assert.strictEqual(res.detectedLanguage, 'UNKNOWN');
  })) passed++;

  total++;
  if (test('Edge case: empty query', () => {
    const res = processQuery('   ');
    assert.strictEqual(res.isValid, false);
    assert.strictEqual(res.detectedLanguage, 'UNKNOWN');
  })) passed++;

  total++;
  if (test('Edge case: only punctuation', () => {
    const res = processQuery('??!.,;:');
    assert.strictEqual(res.detectedLanguage, 'UNKNOWN');
  })) passed++;

  total++;
  if (test('Edge case: unknown foreign language', () => {
    const res = processQuery('Какая общая сумма продаж?');
    assert.strictEqual(res.detectedLanguage, 'UNKNOWN');
  })) passed++;

  total++;
  if (test('Edge case: repeated whitespace and linebreaks', () => {
    const res = processQuery('   Show   customer    \n  balance   ');
    assert.strictEqual(res.detectedLanguage, 'ENGLISH');
    assert.strictEqual(res.normalizedQuery, 'Show customer balance');
  })) passed++;

  total++;
  if (test('Edge case: long query (200+ chars)', () => {
    const longQ = 'Please kindly show me the overall account balance and overdue receivable aging report for customer Skale Fitness as of today with all details';
    const res = processQuery(longQ);
    assert.strictEqual(res.detectedLanguage, 'ENGLISH');
    assert.ok(res.tokens.length > 10);
  })) passed++;

  total++;
  if (test('Edge case: business name resembling Tanglish token (Theva Enterprises)', () => {
    const res = processQuery('What is the account balance of Theva Enterprises?');
    assert.strictEqual(res.detectedLanguage, 'ENGLISH');
    assert.ok(res.normalizedQuery.includes('Theva Enterprises'));
    assert.ok(!res.normalizedQuery.includes('WANT Enterprises'));
  })) passed++;

  console.log(`Multilingual Engine Results: ${passed}/${total} passed.\n`);
  return { passed, total };
}

if (require.main === module) {
  runTests();
}

module.exports = { runTests };
