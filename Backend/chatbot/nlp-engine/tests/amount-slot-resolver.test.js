/**
 * Unit Tests for Multilingual Amount Slot Resolver (Phase 4)
 */

const { resolveAmountSlot } = require('../core/amount-slot-resolver');

function runTests() {
  console.log('\n--- Running Amount Slot Resolver Tests (Phase 4) ---');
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

  // 1. Standard Currency Formats
  const a1 = resolveAmountSlot('Balance ₹25,000');
  assert('Rupee Symbol (₹25,000)', a1 && a1.normalizedValue === 25000 && a1.currency === 'INR');

  const a2 = resolveAmountSlot('Pending Rs. 25000');
  assert('Rs Prefix (Rs. 25000)', a2 && a2.normalizedValue === 25000 && a2.currency === 'INR');

  const a3 = resolveAmountSlot('25000 rupees due');
  assert('Rupees Suffix (25000 rupees)', a3 && a3.normalizedValue === 25000 && a3.currency === 'INR');

  // 2. Indian Units (Lakh, Crore, Thousand, K)
  const a4 = resolveAmountSlot('customer balance 2.5 lakh');
  assert('Decimal Lakh (2.5 lakh)', a4 && a4.normalizedValue === 250000 && a4.multiplier === 100000 && a4.currency === 'INR');

  const a5 = resolveAmountSlot('5 lakhs outstanding');
  assert('Plural Lakhs (5 lakhs)', a5 && a5.normalizedValue === 500000 && a5.multiplier === 100000);

  const a6 = resolveAmountSlot('1 crore target');
  assert('Crore (1 crore)', a6 && a6.normalizedValue === 10000000 && a6.multiplier === 10000000 && a6.currency === 'INR');

  const a7 = resolveAmountSlot('1.25 crore sales');
  assert('Decimal Crore (1.25 crore)', a7 && a7.normalizedValue === 12500000 && a7.multiplier === 10000000);

  const a8 = resolveAmountSlot('50k due amount');
  assert('K Multiplier (50k)', a8 && a8.normalizedValue === 50000 && a8.multiplier === 1000);

  const a9 = resolveAmountSlot('2 lakh 50 thousand balance');
  assert('Compound Amount (2 lakh 50 thousand)', a9 && a9.normalizedValue === 250000);

  // 3. Tanglish Expressions
  const at1 = resolveAmountSlot('2.5 lakh evlo?');
  assert('Tanglish Question (2.5 lakh evlo)', at1 && at1.normalizedValue === 250000);

  const at2 = resolveAmountSlot('50k mela irukkura balance');
  assert('Tanglish Suffix (50k mela)', at2 && at2.normalizedValue === 50000);

  const at3 = resolveAmountSlot('1 crore varaikum sales');
  assert('Tanglish Boundary (1 crore varaikum)', at3 && at3.normalizedValue === 10000000);

  // 4. Tamil Unicode Expressions
  const ata1 = resolveAmountSlot('25 ஆயிரம் இருப்பு');
  assert('Tamil Thousand (25 ஆயிரம்)', ata1 && ata1.normalizedValue === 25000 && ata1.multiplier === 1000);

  const ata2 = resolveAmountSlot('2.5 லட்சம் விற்பனை');
  assert('Tamil Lakh (2.5 லட்சம்)', ata2 && ata2.normalizedValue === 250000 && ata2.multiplier === 100000);

  const ata3 = resolveAmountSlot('1 கோடி இலக்கு');
  assert('Tamil Crore (1 கோடி)', ata3 && ata3.normalizedValue === 10000000 && ata3.multiplier === 10000000);

  // 5. Negative & Edge Cases
  const none = resolveAmountSlot('Show customer balance');
  assert('No amount returns null', none === null);

  const empty = resolveAmountSlot('');
  assert('Empty query returns null', empty === null);

  console.log(`Amount Slot Resolver Results: ${passed}/${total} passed.`);
  return { passed, total };
}

if (require.main === module) {
  runTests();
}

module.exports = { runTests };
