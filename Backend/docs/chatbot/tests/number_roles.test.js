/**
 * Number roles & amount parser tests
 * Runnable with node, no network calls.
 */
const assert = require('assert');
const { parseIndianAmount, extractAmountComparisons, extractRowLimit } = require('../../../chatbot/amountParser');

console.log('Running number_roles.test.js...');

// 1. Amount parsing (Indian numbering system & optional rupee sign)
assert.strictEqual(parseIndianAmount('5 lakh'), 500000);
assert.strictEqual(parseIndianAmount('5 lac'), 500000);
assert.strictEqual(parseIndianAmount('1.5 crore'), 15000000);
assert.strictEqual(parseIndianAmount('50k'), 50000);
assert.strictEqual(parseIndianAmount('1,00,000'), 100000);
assert.strictEqual(parseIndianAmount('₹5,00,000'), 500000);
assert.strictEqual(parseIndianAmount('Rs. 25,000'), 25000);
assert.strictEqual(parseIndianAmount('INR 10000'), 10000);
console.log('✅ Amount parsing with Indian digit grouping and currency symbols passed.');

// 2. Limit vs Amount: "5 lakh" is strictly NOT a limit
const limitCheck1 = extractRowLimit('customers with balance greater than 5 lakh');
assert.strictEqual(limitCheck1.specified, false, '"5 lakh" must NOT be extracted as a limit');
assert.strictEqual(limitCheck1.limit, 10, 'Default limit must be retained');

// 3. Limit vs Comparison: "below 5" is strictly NOT a limit
const limitCheck2 = extractRowLimit('items with stock below 5');
assert.strictEqual(limitCheck2.specified, false, '"below 5" must NOT be extracted as a limit');

// 4. Genuine limits in form top/first/last/list/show N or N <entity>
const limitTop10 = extractRowLimit('top 10 customers');
assert.strictEqual(limitTop10.specified, true);
assert.strictEqual(limitTop10.limit, 10);

const limitWordTen = extractRowLimit('show ten business partners');
assert.strictEqual(limitWordTen.specified, true);
assert.strictEqual(limitWordTen.limit, 10);

const limitSuffixFive = extractRowLimit('5 employees in Chennai');
assert.strictEqual(limitSuffixFive.specified, true);
assert.strictEqual(limitSuffixFive.limit, 5);

// 5. Code vs Amount: "C8604", "V0030" must never be parsed as amounts or limits
const limitCode = extractRowLimit('balance of C8604');
assert.strictEqual(limitCode.specified, false);

// 6. Year in date phrase is not a limit: "sales in 2026"
const limitYear = extractRowLimit('sales in 2026');
assert.strictEqual(limitYear.specified, false);

// 8. Strict amount operator mapping unit tests:
// "greater than / above / more than / over" = strictly greater (>)
['greater than 5 lakh', 'above 5 lakh', 'more than 5 lakh', 'over 5 lakh'].forEach(phrase => {
  const c = extractAmountComparisons(`customers with balance ${phrase}`);
  assert.strictEqual(c.length, 1, `Failed to match phrase: "${phrase}"`);
  assert.strictEqual(c[0].op, '>', `Operator mismatch for phrase "${phrase}"`);
  assert.strictEqual(c[0].value, 500000);
});

// "at least / minimum / not less than" = >=
['at least 5 lakh', 'minimum 5 lakh', 'not less than 5 lakh'].forEach(phrase => {
  const c = extractAmountComparisons(`customers with balance ${phrase}`);
  assert.strictEqual(c.length, 1, `Failed to match phrase: "${phrase}"`);
  assert.strictEqual(c[0].op, '>=', `Operator mismatch for phrase "${phrase}"`);
  assert.strictEqual(c[0].value, 500000);
});

// "less than / below / under" = strictly less (<)
['less than 2 lakh', 'below 2 lakh', 'under 2 lakh'].forEach(phrase => {
  const c = extractAmountComparisons(`customers with balance ${phrase}`);
  assert.strictEqual(c.length, 1, `Failed to match phrase: "${phrase}"`);
  assert.strictEqual(c[0].op, '<', `Operator mismatch for phrase "${phrase}"`);
  assert.strictEqual(c[0].value, 200000);
});

// "at most / up to" = <=
['at most 10 lakh', 'up to 10 lakh'].forEach(phrase => {
  const c = extractAmountComparisons(`customers with balance ${phrase}`);
  assert.strictEqual(c.length, 1, `Failed to match phrase: "${phrase}"`);
  assert.strictEqual(c[0].op, '<=', `Operator mismatch for phrase "${phrase}"`);
  assert.strictEqual(c[0].value, 1000000);
});

console.log('✅ Strict operator mapping tests passed (>, >=, <, <=).');
console.log('✅ Limit vs amount vs code vs year vs comparison tests passed.');
console.log('ALL NUMBER ROLES TESTS PASSED!\n');
