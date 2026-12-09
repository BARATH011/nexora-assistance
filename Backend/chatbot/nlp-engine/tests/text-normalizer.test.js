/**
 * Automated Unit Tests for English & General Text Normalizer
 */

const assert = require('assert');
const { normalizeText, cleanWhitespaceAndPunctuation } = require('../core/text-normalizer');
const { protectEntities, restoreEntities } = require('../core/entity-preserver');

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
  console.log('\n--- Running Text Normalizer Tests ---');
  let passed = 0;
  let total = 0;

  function runCase(name, input, expected) {
    total++;
    const ok = test(name, () => {
      const { maskedText, protectedEntities } = protectEntities(input);
      const normalized = normalizeText(maskedText);
      const restored = restoreEntities(normalized, protectedEntities);
      assert.strictEqual(restored, expected, `Expected "${expected}" but got "${restored}"`);
    });
    if (ok) passed++;
  }

  runCase('Trim leading and trailing whitespace', '   Show customer balance   ', 'Show customer balance');
  runCase('Collapse multiple spaces', 'Show    pending    purchase   orders', 'Show pending purchase orders');
  runCase('Safely strip trailing question mark', 'What is the total sales this month?', 'What is the total sales this month');
  runCase('Safely strip multiple punctuation', 'Show top 10 customers!?!', 'Show top 10 customers');
  runCase('Preserve numbers and decimal values', 'Customers with balance above 2.5 lakh', 'Customers with balance above 2.5 lakh');
  runCase('Preserve formatted currency amount', 'Balance exceeding 50,000 in accounts', 'Balance exceeding 50,000 in accounts');
  runCase('Preserve ERP code in sentence', 'Account balance of C8604 please', 'Account balance of C8604 please');
  runCase('Preserve employee hyphenated code', 'Sales for EMP-TRP this financial year', 'Sales for EMP-TRP this financial year');

  console.log(`Text Normalizer Results: ${passed}/${total} passed.\n`);
  return { passed, total };
}

if (require.main === module) {
  runTests();
}

module.exports = { runTests };
