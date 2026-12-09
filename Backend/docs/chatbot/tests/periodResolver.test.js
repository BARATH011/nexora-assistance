/**
 * Unit Tests for Nexora Chatbot Date / Period Resolver
 * Location: docs/chatbot/tests/periodResolver.test.js
 * Run without login / database: node docs/chatbot/tests/periodResolver.test.js
 */
const assert = require('assert');
const { resolveDates } = require('../../../chatbot/dateResolver');

// Reference fixed date: 2026-10-20
const refDate = new Date('2026-10-20T12:00:00');

console.log('Running Date / Period Resolver Unit Tests...\n');
let passedCount = 0;
let totalCount = 0;

function runTest(name, fn) {
  totalCount++;
  try {
    fn();
    console.log(`  ✓ ${name}`);
    passedCount++;
  } catch (err) {
    console.error(`  ✗ ${name}`);
    console.error(`    ${err.message}`);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// PART 1: NEW FORMATS (DD-MMM-YYYY, DD-MM-YYYY, Month-to-Month, Ranges)
// ─────────────────────────────────────────────────────────────────────────────

runTest('1.1: 01-JUN-2026 to 31-OCT-2026 (case-insensitive month abbreviations and full names)', () => {
  const r1 = resolveDates('from 01-JUN-2026 to 31-OCT-2026', null, null, refDate);
  assert.strictEqual(r1.fromDate, '2026-06-01');
  assert.strictEqual(r1.toDate, '2026-10-31');

  const r2 = resolveDates('from 01-Jun-2026 to 31-Oct-2026', null, null, refDate);
  assert.strictEqual(r2.fromDate, '2026-06-01');
  assert.strictEqual(r2.toDate, '2026-10-31');

  const r3 = resolveDates('1-jun-2026 to 31-oct-2026', null, null, refDate);
  assert.strictEqual(r3.fromDate, '2026-06-01');
  assert.strictEqual(r3.toDate, '2026-10-31');
});

runTest('1.2: DD-MM-YYYY, DD/MM/YYYY, and ISO YYYY-MM-DD', () => {
  const r1 = resolveDates('01-06-2026 to 31-10-2026', null, null, refDate);
  assert.strictEqual(r1.fromDate, '2026-06-01');
  assert.strictEqual(r1.toDate, '2026-10-31');

  const r2 = resolveDates('01/06/2026 to 31/10/2026', null, null, refDate);
  assert.strictEqual(r2.fromDate, '2026-06-01');
  assert.strictEqual(r2.toDate, '2026-10-31');

  const r3 = resolveDates('2026-06-01 to 2026-10-31', null, null, refDate);
  assert.strictEqual(r3.fromDate, '2026-06-01');
  assert.strictEqual(r3.toDate, '2026-10-31');
});

runTest('1.3: Range connectors ("from X to Y", "between X and Y", "X to Y", "X - Y")', () => {
  const rFromTo = resolveDates('from 01-JUN-2026 to 31-OCT-2026', null, null, refDate);
  assert.strictEqual(rFromTo.fromDate, '2026-06-01');
  assert.strictEqual(rFromTo.toDate, '2026-10-31');

  const rBetween = resolveDates('between 01-06-2026 and 31-10-2026', null, null, refDate);
  assert.strictEqual(rBetween.fromDate, '2026-06-01');
  assert.strictEqual(rBetween.toDate, '2026-10-31');

  const rHyphen = resolveDates('01-06-2026 - 31-10-2026', null, null, refDate);
  assert.strictEqual(rHyphen.fromDate, '2026-06-01');
  assert.strictEqual(rHyphen.toDate, '2026-10-31');

  const rDirectTo = resolveDates('01-Jun-2026 to 31-Oct-2026', null, null, refDate);
  assert.strictEqual(rDirectTo.fromDate, '2026-06-01');
  assert.strictEqual(rDirectTo.toDate, '2026-10-31');
});

runTest('1.4: "1 June 2026 to 31 October 2026" (Full month name with spaces)', () => {
  const r = resolveDates('1 June 2026 to 31 October 2026', null, null, refDate);
  assert.strictEqual(r.fromDate, '2026-06-01');
  assert.strictEqual(r.toDate, '2026-10-31');
});

runTest('1.5: "June to October" / "from June to October" (current year; start of first to end of last)', () => {
  const r1 = resolveDates('June to October', null, null, refDate);
  assert.strictEqual(r1.fromDate, '2026-06-01');
  assert.strictEqual(r1.toDate, '2026-10-31');

  const r2 = resolveDates('from June to October', null, null, refDate);
  assert.strictEqual(r2.fromDate, '2026-06-01');
  assert.strictEqual(r2.toDate, '2026-10-31');
});

runTest('1.6: Backward dates: from > to asks clarification', () => {
  const r = resolveDates('from 31-OCT-2026 to 01-JUN-2026', null, null, refDate);
  assert.strictEqual(r.needsClarification, true);
  assert.ok(r.clarificationMessage.includes('cannot be after'));
});

runTest('1.7: Broken/unparseable range asks clarification instead of guessing', () => {
  const r = resolveDates('from 01-JUN-2026 to notADate', null, null, refDate);
  assert.strictEqual(r.needsClarification, true);
  assert.ok(r.clarificationMessage.includes('Could not parse date range'));
});

// ─────────────────────────────────────────────────────────────────────────────
// PART 2: REGRESSION TESTS (Existing Formats Must Return Same Values)
// ─────────────────────────────────────────────────────────────────────────────

runTest('2.1: "today" returns current server date', () => {
  const r = resolveDates('today', null, null, refDate);
  assert.strictEqual(r.fromDate, '2026-10-20');
  assert.strictEqual(r.toDate, '2026-10-20');
  assert.strictEqual(r.isAssumed, false);
});

runTest('2.2: "yesterday" returns day before server date', () => {
  const r = resolveDates('yesterday', null, null, refDate);
  assert.strictEqual(r.fromDate, '2026-10-19');
  assert.strictEqual(r.toDate, '2026-10-19');
  assert.strictEqual(r.isAssumed, false);
});

runTest('2.3: "this month" returns 1st to last day of current month', () => {
  const r = resolveDates('this month', null, null, refDate);
  assert.strictEqual(r.fromDate, '2026-10-01');
  assert.strictEqual(r.toDate, '2026-10-31');
  assert.strictEqual(r.isAssumed, false);
});

runTest('2.4: "last month" returns 1st to last day of previous month', () => {
  const r = resolveDates('last month', null, null, refDate);
  assert.strictEqual(r.fromDate, '2026-09-01');
  assert.strictEqual(r.toDate, '2026-09-30');
  assert.strictEqual(r.isAssumed, false);
});

runTest('2.5: "this FY" / "this year" returns April 1 to March 31 of current FY', () => {
  const r1 = resolveDates('this year', null, null, refDate);
  assert.strictEqual(r1.fromDate, '2026-04-01');
  assert.strictEqual(r1.toDate, '2027-03-31');
  assert.strictEqual(r1.isAssumed, false);

  const r2 = resolveDates('this fy', null, null, refDate);
  assert.strictEqual(r2.fromDate, '2026-04-01');
  assert.strictEqual(r2.toDate, '2027-03-31');
});

runTest('2.6: "September" returns 1st to last day of September in current FY', () => {
  const r = resolveDates('September', null, null, refDate);
  assert.strictEqual(r.fromDate, '2026-09-01');
  assert.strictEqual(r.toDate, '2026-09-30');
  assert.strictEqual(r.isAssumed, false);
});

runTest('2.7: "till date" returns FY start date to today', () => {
  const r = resolveDates('till date', null, null, refDate);
  assert.strictEqual(r.fromDate, '2026-04-01');
  assert.strictEqual(r.toDate, '2026-10-20');
  assert.strictEqual(r.isAssumed, false);
});

runTest('2.8: Default without date phrase returns current month (isAssumed = true)', () => {
  const r = resolveDates('', null, null, refDate);
  assert.strictEqual(r.fromDate, '2026-10-01');
  assert.strictEqual(r.toDate, '2026-10-31');
  assert.strictEqual(r.isAssumed, true);
});

console.log(`\n========================================`);
console.log(`Results: ${passedCount} / ${totalCount} tests passed.`);
console.log(`========================================`);

if (passedCount !== totalCount) {
  process.exit(1);
} else {
  process.exit(0);
}
