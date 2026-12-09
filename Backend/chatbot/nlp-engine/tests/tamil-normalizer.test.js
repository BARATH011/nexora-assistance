/**
 * Automated Unit Tests for Tamil Unicode Normalizer
 */

const assert = require('assert');
const { normalizeTamil } = require('../core/tamil-normalizer');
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
  console.log('\n--- Running Tamil Normalizer Tests ---');
  let passed = 0;
  let total = 0;

  function runCase(name, input, expected, options = { canonicalize: false }) {
    total++;
    const ok = test(name, () => {
      const { maskedText, protectedEntities } = protectEntities(input);
      const normalized = normalizeTamil(maskedText, options);
      const restored = restoreEntities(normalized, protectedEntities);
      assert.strictEqual(restored, expected, `Expected "${expected}" but got "${restored}"`);
    });
    if (ok) passed++;
  }

  // Preservation tests (NFC + Punctuation cleanup without corrupting Tamil)
  runCase('Preserve Tamil characters & clean question mark', 'வாடிக்கையாளர் இருப்பு எவ்வளவு?', 'வாடிக்கையாளர் இருப்பு எவ்வளவு');
  runCase('Preserve Tamil sentence with spaces', 'இந்த   மாத   மொத்த   விற்பனை   எவ்வளவு??', 'இந்த மாத மொத்த விற்பனை எவ்வளவு');
  runCase('Preserve mixed Tamil and English words', 'இந்த மாதம் sales எவ்வளவு?', 'இந்த மாதம் sales எவ்வளவு');
  runCase('Preserve Tamil order query', 'நிலுவையில் உள்ள கொள்முதல் ஆர்டர்களைக் காட்டு', 'நிலுவையில் உள்ள கொள்முதல் ஆர்டர்களைக் காட்டு');

  // Canonical tokenization mode test
  runCase('Canonicalize Tamil query when enabled', 'வாடிக்கையாளர் இருப்பு எவ்வளவு', 'CUSTOMER BALANCE_OR_STOCK HOW_MUCH', { canonicalize: true });

  console.log(`Tamil Normalizer Results: ${passed}/${total} passed.\n`);
  return { passed, total };
}

if (require.main === module) {
  runTests();
}

module.exports = { runTests };
