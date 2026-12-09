/**
 * Automated Unit Tests for Tanglish Phonetic Normalizer
 */

const assert = require('assert');
const { normalizeTanglish } = require('../core/tanglish-normalizer');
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
  console.log('\n--- Running Tanglish Normalizer Tests ---');
  let passed = 0;
  let total = 0;

  function runCase(name, input, expected) {
    total++;
    const ok = test(name, () => {
      const { maskedText, protectedEntities } = protectEntities(input);
      const normalized = normalizeTanglish(maskedText);
      const restored = restoreEntities(normalized, protectedEntities);
      assert.strictEqual(restored, expected, `Expected "${expected}" but got "${restored}"`);
    });
    if (ok) passed++;
  }

  runCase('Normalize single Tanglish token evlo', 'customer balance evlo?', 'customer balance HOW_MUCH');
  runCase('Normalize alternate spelling evalo', 'customer balance evalo', 'customer balance HOW_MUCH');
  runCase('Normalize alternate spelling evvalavu', 'customer balance evvalavu', 'customer balance HOW_MUCH');
  runCase('Normalize intha and evlo', 'intha month sales evlo?', 'THIS month sales HOW_MUCH');
  runCase('Normalize directive kaatu', 'pending orders kaatu', 'pending orders SHOW');
  runCase('Normalize directive venum', 'last month sales report venum', 'last month sales report WANT');
  runCase('Normalize possessive oda with preserved name', 'Vinoth oda sales evlo?', 'Vinoth POSSESSIVE sales HOW_MUCH');
  runCase('Normalize multi-word phrase kammiya irukkura', 'stock kammiya irukkura products kaatu', 'stock LOW products SHOW');
  runCase('Normalize multi-word phrase show pannunga', 'Show pannunga customer balance', 'SHOW customer balance');
  runCase('Normalize directive kudu', 'employee wise sales kudu', 'employee wise sales GIVE');

  console.log(`Tanglish Normalizer Results: ${passed}/${total} passed.\n`);
  return { passed, total };
}

if (require.main === module) {
  runTests();
}

module.exports = { runTests };
