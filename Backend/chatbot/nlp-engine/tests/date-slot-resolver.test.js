/**
 * Unit Tests for Multilingual Date Slot Resolver (Phase 4)
 * Uses explicit fixed reference dates for 100% reproducible testing.
 */

const { resolveDateSlot } = require('../core/date-slot-resolver');

function runTests() {
  console.log('\n--- Running Date Slot Resolver Tests (Phase 4) ---');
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

  // Fixed reference date: 2026-10-15 (Thursday)
  const refDate = new Date('2026-10-15T10:00:00Z');

  // 1. English Dates
  const d1 = resolveDateSlot('sales today', { refDate });
  assert('English Today', d1.isResolved && d1.fromDate === '2026-10-15' && d1.toDate === '2026-10-15' && d1.dateType === 'TODAY');

  const d2 = resolveDateSlot('sales yesterday', { refDate });
  assert('English Yesterday', d2.isResolved && d2.fromDate === '2026-10-14' && d2.toDate === '2026-10-14' && d2.dateType === 'YESTERDAY');

  const d3 = resolveDateSlot('orders this week', { refDate });
  assert('English This Week', d3.isResolved && d3.fromDate === '2026-10-12' && d3.toDate === '2026-10-18' && d3.dateType === 'THIS_WEEK');

  const d4 = resolveDateSlot('orders last week', { refDate });
  assert('English Last Week', d4.isResolved && d4.fromDate === '2026-10-05' && d4.toDate === '2026-10-11' && d4.dateType === 'LAST_WEEK');

  const d5 = resolveDateSlot('sales this month', { refDate });
  assert('English This Month', d5.isResolved && d5.fromDate === '2026-10-01' && d5.toDate === '2026-10-31' && d5.dateType === 'THIS_MONTH');

  const d6 = resolveDateSlot('sales last month', { refDate });
  assert('English Last Month', d6.isResolved && d6.fromDate === '2026-09-01' && d6.toDate === '2026-09-30' && d6.dateType === 'LAST_MONTH');

  const d7 = resolveDateSlot('sales this year', { refDate });
  assert('English This Year (Calendar)', d7.isResolved && d7.fromDate === '2026-01-01' && d7.toDate === '2026-12-31' && d7.dateType === 'THIS_YEAR');

  const d8 = resolveDateSlot('sales last year', { refDate });
  assert('English Last Year (Calendar)', d8.isResolved && d8.fromDate === '2025-01-01' && d8.toDate === '2025-12-31' && d8.dateType === 'LAST_YEAR');

  // 2. Indian Financial Year (April 1 to March 31)
  const d9 = resolveDateSlot('sales this financial year', { refDate });
  assert('Indian FY current (Oct 2026 -> 2026-04-01 to 2027-03-31)', d9.isResolved && d9.fromDate === '2026-04-01' && d9.toDate === '2027-03-31' && d9.dateType === 'FINANCIAL_YEAR');

  // In Q4 (Feb 2026), current FY should be 2025-04-01 to 2026-03-31
  const refDateQ4 = new Date('2026-02-15T10:00:00Z');
  const d10 = resolveDateSlot('sales this financial year', { refDate: refDateQ4 });
  assert('Indian FY in Q4 (Feb 2026 -> 2025-04-01 to 2026-03-31)', d10.isResolved && d10.fromDate === '2025-04-01' && d10.toDate === '2026-03-31');

  const d11 = resolveDateSlot('sales last financial year', { refDate });
  assert('Indian Last FY (Oct 2026 -> 2025-04-01 to 2026-03-31)', d11.isResolved && d11.fromDate === '2025-04-01' && d11.toDate === '2026-03-31' && d11.dateType === 'LAST_FINANCIAL_YEAR');

  // 3. Tanglish Dates
  const dt1 = resolveDateSlot('innaiku sales evlo?', { refDate });
  assert('Tanglish Today (innaiku)', dt1.isResolved && dt1.fromDate === '2026-10-15');

  const dt2 = resolveDateSlot('nethu collection evlo?', { refDate });
  assert('Tanglish Yesterday (nethu)', dt2.isResolved && dt2.fromDate === '2026-10-14');

  const dt3 = resolveDateSlot('indha week performance kaatu', { refDate });
  assert('Tanglish This Week (indha week)', dt3.isResolved && dt3.fromDate === '2026-10-12' && dt3.toDate === '2026-10-18');

  const dt4 = resolveDateSlot('intha month sales report venum', { refDate });
  assert('Tanglish This Month (intha month)', dt4.isResolved && dt4.fromDate === '2026-10-01' && dt4.toDate === '2026-10-31');

  const dt5 = resolveDateSlot('pona month sales evlo?', { refDate });
  assert('Tanglish Last Month (pona month)', dt5.isResolved && dt5.fromDate === '2026-09-01' && dt5.toDate === '2026-09-30');

  const dt6 = resolveDateSlot('indha financial year sales evlo?', { refDate });
  assert('Tanglish Financial Year (indha financial year)', dt6.isResolved && dt6.fromDate === '2026-04-01' && dt6.toDate === '2027-03-31');

  // 4. Tamil Unicode Dates
  const dta1 = resolveDateSlot('இன்று விற்பனை எவ்வளவு?', { refDate });
  assert('Tamil Today (இன்று)', dta1.isResolved && dta1.fromDate === '2026-10-15');

  const dta2 = resolveDateSlot('நேற்று வசூல் விவரம்', { refDate });
  assert('Tamil Yesterday (நேற்று)', dta2.isResolved && dta2.fromDate === '2026-10-14');

  const dta3 = resolveDateSlot('இந்த மாதம் விற்பனை எவ்வளவு?', { refDate });
  assert('Tamil This Month (இந்த மாதம்)', dta3.isResolved && dta3.fromDate === '2026-10-01' && dta3.toDate === '2026-10-31');

  const dta4 = resolveDateSlot('கடந்த மாதம் விற்பனை அறிக்கை', { refDate });
  assert('Tamil Last Month (கடந்த மாதம்)', dta4.isResolved && dta4.fromDate === '2026-09-01' && dta4.toDate === '2026-09-30');

  const dta5 = resolveDateSlot('இந்த நிதியாண்டு விற்பனை', { refDate });
  assert('Tamil Financial Year (இந்த நிதியாண்டு)', dta5.isResolved && dta5.fromDate === '2026-04-01' && dta5.toDate === '2027-03-31');

  // 5. Custom Date Ranges
  const r1 = resolveDateSlot('between 1 October and 15 October 2026', { refDate });
  assert('Custom Word Range (between 1 October and 15 October 2026)', r1.isResolved && r1.fromDate === '2026-10-01' && r1.toDate === '2026-10-15' && r1.dateType === 'CUSTOM_RANGE');

  const r2 = resolveDateSlot('from 01-10-2026 to 15-10-2026', { refDate });
  assert('Custom Numeric Range (from 01-10-2026 to 15-10-2026)', r2.isResolved && r2.fromDate === '2026-10-01' && r2.toDate === '2026-10-15');

  // 6. Invalid Dates & Conflicts
  const inv1 = resolveDateSlot('between 31 February and 15 March 2026', { refDate });
  assert('Invalid Calendar Date (31 Feb)', inv1.isResolved === false && Boolean(inv1.error));

  const inv2 = resolveDateSlot('from 32-10-2026 to 15-10-2026', { refDate });
  assert('Invalid Day in Numeric Range (32-10-2026)', inv2.isResolved === false && Boolean(inv2.error));

  const conf = resolveDateSlot('today and yesterday sales details', { refDate });
  assert('Conflicting Date Expressions (today and yesterday)', conf.isResolved === false && conf.error.includes('Conflicting'));

  console.log(`Date Slot Resolver Results: ${passed}/${total} passed.`);
  return { passed, total };
}

if (require.main === module) {
  runTests();
}

module.exports = { runTests };
