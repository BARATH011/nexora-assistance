/**
 * Unit Tests for Multilingual Comparison Extractor (Phase 4)
 */

const { extractComparison } = require('../core/comparison-extractor');

function runTests() {
  console.log('\n--- Running Comparison Extractor Tests (Phase 4) ---');
  let passed = 0;
  let total = 0;

  function assert(name, condition, details = '') {
    total++;
    if (condition) {
      console.log(`  ✓ ${name}`);
      passed++;
    } else {
      console.error(`  ✗ FAIL: ${name} ${details}`);
    }
  }

  // 1. English Operators
  const c1 = extractComparison('customers with balance greater than 50,000');
  assert('English GT (greater than 50,000)', c1 && c1.operator === 'GT' && c1.values[0] === 50000 && c1.isComplete === true);

  const c2 = extractComparison('orders more than 1 lakh');
  assert('English GT (more than 1 lakh)', c2 && c2.operator === 'GT' && c2.values[0] === 100000);

  const c3 = extractComparison('sales at least 25,000');
  assert('English GTE (at least 25,000)', c3 && c3.operator === 'GTE' && c3.values[0] === 25000);

  const c4 = extractComparison('balance less than 10,000');
  assert('English LT (less than 10,000)', c4 && c4.operator === 'LT' && c4.values[0] === 10000);

  const c5 = extractComparison('stock below 50');
  assert('English LT (below 50)', c5 && c5.operator === 'LT' && c5.values[0] === 50);

  const c6 = extractComparison('at most 50k balance');
  assert('English LTE (at most 50k)', c6 && c6.operator === 'LTE' && c6.values[0] === 50000);

  const c7 = extractComparison('target equal to 1 crore');
  assert('English EQ (equal to 1 crore)', c7 && c7.operator === 'EQ' && c7.values[0] === 10000000);

  // 2. English BETWEEN (complete vs incomplete)
  const bComplete = extractComparison('balance between 25,000 and 50,000');
  assert('English BETWEEN Complete (25,000 to 50,000)', bComplete && bComplete.operator === 'BETWEEN' && bComplete.values.length === 2 && bComplete.values[0] === 25000 && bComplete.values[1] === 50000 && bComplete.isComplete === true);

  const bIncomplete = extractComparison('balance between 50k');
  assert('English BETWEEN Incomplete (only 50k)', bIncomplete && bIncomplete.operator === 'BETWEEN' && bIncomplete.values.length === 1 && bIncomplete.isComplete === false);

  // 3. Tanglish Operators
  const t1 = extractComparison('2.5 lakh mela irukkura customers kaatu');
  assert('Tanglish GT (2.5 lakh mela)', t1 && t1.operator === 'GT' && t1.values[0] === 250000);

  const t2 = extractComparison('50k vida athigama sales');
  assert('Tanglish GT (vida athigama)', t2 && t2.operator === 'GT' && t2.values[0] === 50000);

  const t3 = extractComparison('10k vida kammiya balance');
  assert('Tanglish LT (vida kammiya)', t3 && t3.operator === 'LT' && t3.values[0] === 10000);

  const t4 = extractComparison('stock 20 keela irukku');
  assert('Tanglish LT (keela)', t4 && t4.operator === 'LT' && t4.values[0] === 20);

  const t5 = extractComparison('25000 kum 50000 kum nadula');
  assert('Tanglish BETWEEN (nadula)', t5 && t5.operator === 'BETWEEN' && t5.values.length === 2 && t5.isComplete === true);

  // 4. Tamil Unicode Operators
  const ta1 = extractComparison('25 ஆயிரம் விட அதிகமாக உள்ள வாடிக்கையாளர்கள்');
  assert('Tamil GT (விட அதிகமாக)', ta1 && ta1.operator === 'GT' && ta1.values[0] === 25000);

  const ta2 = extractComparison('50,000 குறைவாக உள்ள இருப்பு');
  assert('Tamil LT (குறைவாக)', ta2 && ta2.operator === 'LT' && ta2.values[0] === 50000);

  const ta3 = extractComparison('குறைந்தபட்சம் 1 லட்சம் விற்பனை');
  assert('Tamil GTE (குறைந்தபட்சம்)', ta3 && ta3.operator === 'GTE' && ta3.values[0] === 100000);

  const ta4 = extractComparison('25 ஆயிரம் மற்றும் 50 ஆயிரம் இடையில்');
  assert('Tamil BETWEEN (இடையில்)', ta4 && ta4.operator === 'BETWEEN' && ta4.values.length === 2 && ta4.isComplete === true);

  // 5. Negative cases
  const none = extractComparison('Show customer balance');
  assert('No comparison operator returns null', none === null);

  console.log(`Comparison Extractor Results: ${passed}/${total} passed.`);
  return { passed, total };
}

if (require.main === module) {
  runTests();
}

module.exports = { runTests };
