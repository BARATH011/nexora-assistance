/**
 * SPEC-level equivalence groups test
 * Runnable with node, no network calls.
 */
const assert = require('assert');
const { matchSpecByKeywords } = require('../../../chatbot/keywordFallback');
const { parseGenericQuery } = require('../../../chatbot/generic/queryParser');
const { normalizeUserQuery } = require('../../../chatbot/normalizer');

console.log('Running spec_equivalence.test.js...');

// 1. Business partner listing equivalence
const bpQueries = [
  'list 10 business partners',
  'show 10 business partners',
  'display 10 business partners',
  'get the first 10 business partners',
  'I need a list of ten business partners'
];

for (const q of bpQueries) {
  const plan = parseGenericQuery(q);
  assert.strictEqual(plan.operation, 'select', `Expected select operation for "${q}"`);
  assert.strictEqual(plan.kind, 'list', `Expected kind list for "${q}"`);
  assert.strictEqual(plan.table, 'businesspartners', `Expected table businesspartners for "${q}"`);
  assert.strictEqual(plan.limit, 10, `Expected limit 10 for "${q}"`);
}
console.log('✅ Group 1: Business partner listing equivalence passed (5 variations).');

// 2. Balance wordings equivalence (incl. C8604., C8604?, how much does C8604 owe)
const balanceQueries = [
  'balance of C8604',
  'balance of C8604.',
  'C8604?',
  'C8604:',
  'how much does C8604 owe',
  'C8604 balance'
];

for (const q of balanceQueries) {
  const spec = matchSpecByKeywords(q);
  assert(spec, `Expected spec for "${q}"`);
  assert.strictEqual(spec.task, 'aggregate', `Expected task aggregate for "${q}"`);
  assert.strictEqual(spec.entityRef, 'C8604', `Expected entityRef C8604 for "${q}"`);
  assert(spec.metrics && (spec.metrics.includes('customer_account_balance') || spec.metrics.includes('vendor_account_balance')), `Expected balance metric for "${q}"`);
}
console.log('✅ Group 2: Balance wordings equivalence passed (6 variations).');

// 3. Employee count wordings equivalence
const empCountQueries = [
  'how many employees',
  'count of employees',
  'employee count',
  'total employees'
];

for (const q of empCountQueries) {
  const spec = matchSpecByKeywords(q);
  assert(spec, `Expected spec for "${q}"`);
  assert.strictEqual(spec.task, 'count', `Expected task count for "${q}"`);
  assert.strictEqual(spec.entity, 'employee', `Expected entity employee for "${q}"`);
}
console.log('✅ Group 3: Employee count wordings equivalence passed (4 variations).');

// 4. Pending orders typos equivalence
const pendingOrderQueries = [
  'pending sales orders',
  'pendng sales orders',
  'pending sales ordrs',
  'pending sales order'
];

for (const q of pendingOrderQueries) {
  const spec = matchSpecByKeywords(q);
  assert(spec, `Expected spec for "${q}"`);
  assert.strictEqual(spec.task, 'report', `Expected task report for "${q}"`);
  assert.strictEqual(spec.entity, 'sales_order', `Expected entity sales_order for "${q}"`);
  assert.strictEqual(spec.filters?.status, 'Open', `Expected status Open for "${q}"`);
}
console.log('✅ Group 4: Pending orders typo equivalence passed (4 variations).');

// 5. Fields that should differ must differ (limit, period)
const spec10 = parseGenericQuery('show 10 customers');
const spec25 = parseGenericQuery('show 25 customers');
assert.strictEqual(spec10.limit, 10);
assert.strictEqual(spec25.limit, 25);
assert.notStrictEqual(spec10.limit, spec25.limit, 'Limits must differ between queries asking for 10 vs 25');

const specSep = matchSpecByKeywords('sales of VinothKumar in September');
const specJune = matchSpecByKeywords('sales of VinothKumar in June');
assert.strictEqual(specSep.period, 'September');
assert.strictEqual(specJune.period, 'June');
assert.notStrictEqual(specSep.period, specJune.period, 'Periods must differ between September and June');

console.log('✅ Field differentiation tests passed (limits and periods differ correctly).');
console.log('ALL SPEC EQUIVALENCE TESTS PASSED!\n');
