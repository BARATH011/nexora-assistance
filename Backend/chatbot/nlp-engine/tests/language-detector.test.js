/**
 * Automated Unit Tests for Language Detector
 */

const assert = require('assert');
const { detectLanguage } = require('../core/language-detector');
const { protectEntities } = require('../core/entity-preserver');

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
  console.log('\n--- Running Language Detector Tests ---');
  let passed = 0;
  let total = 0;

  function runCase(name, input, expected) {
    total++;
    const ok = test(name, () => {
      const { maskedText, protectedEntities } = protectEntities(input);
      const actual = detectLanguage(maskedText, protectedEntities);
      assert.strictEqual(actual, expected, `Expected ${expected} but got ${actual} for input: "${input}"`);
    });
    if (ok) passed++;
  }

  // English
  runCase('Detect English query 1', 'Show customer balance', 'ENGLISH');
  runCase('Detect English query 2', 'What is the total sales this month?', 'ENGLISH');
  runCase('Detect English query 3', 'Show pending purchase orders', 'ENGLISH');
  runCase('Detect English query 4', 'Top 10 customers', 'ENGLISH');
  runCase('Detect English greeting', 'Hello', 'ENGLISH');

  // Tamil Unicode
  runCase('Detect Tamil Unicode query 1', 'வாடிக்கையாளர் இருப்பு எவ்வளவு?', 'TAMIL_UNICODE');
  runCase('Detect Tamil Unicode query 2', 'இந்த மாத மொத்த விற்பனை எவ்வளவு?', 'TAMIL_UNICODE');
  runCase('Detect Tamil Unicode query 3', 'நிலுவையில் உள்ள கொள்முதல் ஆர்டர்களைக் காட்டு', 'TAMIL_UNICODE');
  runCase('Detect Tamil Unicode greeting', 'வணக்கம்', 'TAMIL_UNICODE');

  // Tanglish
  runCase('Detect Tanglish query 1', 'Vinoth oda sales evlo?', 'TANGLISH');
  runCase('Detect Tanglish query 2', 'intha month sales evlo?', 'TANGLISH');
  runCase('Detect Tanglish query 3', 'pending orders kaatu', 'TANGLISH');
  runCase('Detect Tanglish query 4', 'stock kammiya irukkura products kaatu', 'TANGLISH');
  runCase('Detect Tanglish query 5', 'last month sales report venum', 'TANGLISH');

  // Mixed Tanglish + English
  runCase('Detect Mixed Tanglish-English query 1', 'customer balance evlo?', 'MIXED_TANGLISH_ENGLISH');
  runCase('Detect Mixed Tanglish-English query 2', 'Show pannunga customer balance', 'MIXED_TANGLISH_ENGLISH');
  runCase('Detect Mixed Tanglish-English query 3', 'This month sales evlo?', 'MIXED_TANGLISH_ENGLISH');
  runCase('Detect Mixed Tanglish-English query 4', 'Pending orders list kaatu', 'MIXED_TANGLISH_ENGLISH');

  // Mixed Tamil + English
  runCase('Detect Mixed Tamil-English query 1', 'இந்த மாதம் sales எவ்வளவு?', 'MIXED_TAMIL_ENGLISH');
  runCase('Detect Mixed Tamil-English query 2', 'வாடிக்கையாளர் customer balance எவ்வளவு?', 'MIXED_TAMIL_ENGLISH');

  // Edge cases & unknown
  runCase('Detect Unknown on empty string', '', 'UNKNOWN');
  runCase('Detect Unknown on whitespace', '   ', 'UNKNOWN');
  runCase('Detect Unknown on only punctuation', '??!?? ..', 'UNKNOWN');
  runCase('Detect Unknown on foreign characters', 'Привет мир', 'UNKNOWN');
  runCase('Avoid false positive on company name resembling Tanglish token', 'Theva Enterprises balance report', 'ENGLISH');

  console.log(`Language Detector Results: ${passed}/${total} passed.\n`);
  return { passed, total };
}

if (require.main === module) {
  runTests();
}

module.exports = { runTests };
