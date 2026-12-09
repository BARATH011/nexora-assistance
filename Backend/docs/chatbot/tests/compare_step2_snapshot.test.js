const fs = require('fs');
const path = require('path');
const assert = require('assert');

const dateResolver = require('../../../chatbot/dateResolver');
const amountParser = require('../../../chatbot/amountParser');
const formatters = require('../../../chatbot/formatters');
const normalizer = require('../../../chatbot/normalizer');

function runSnapshotCompare() {
  console.log('Running compare_step2_snapshot.test.js...');
  const snapshotPath = path.join(__dirname, 'step2_function_snapshot.json');
  if (!fs.existsSync(snapshotPath)) {
    throw new Error(`Snapshot file not found: ${snapshotPath}`);
  }

  const snapshot = JSON.parse(fs.readFileSync(snapshotPath, 'utf8'));

  // 1. Date Resolver Comparison
  const testDates = [
    { label: '22-Oct-2026', date: new Date('2026-10-22T12:00:00Z') },
    { label: '05-Apr-2027', date: new Date('2027-04-05T12:00:00Z') },
    { label: '31-Mar-2027', date: new Date('2027-03-31T12:00:00Z') }
  ];

  const dateInputs = [
    'today',
    'yesterday',
    'this month',
    'last month',
    'this quarter',
    'this FY',
    'last FY',
    'past 30 days',
    'September',
    'June',
    '01-Jun-2026 to 31-Oct-2026',
    '01-06-2026',
    '31-02-2026',
    '31-Oct-2026 to 01-Jun-2026'
  ];

  for (const td of testDates) {
    const expectedFY = snapshot.dateResolver[td.label].currentFY;
    const actualFY = dateResolver.getCurrentFinancialYear(td.date);
    assert.deepStrictEqual(actualFY, expectedFY, `CurrentFY mismatch for ${td.label}`);

    for (const inp of dateInputs) {
      const expRes = snapshot.dateResolver[td.label].resolveDates[inp];
      const actRes = dateResolver.resolveDates(inp, null, null, td.date);
      assert.deepStrictEqual(actRes, expRes, `resolveDates mismatch for ${td.label} / "${inp}"`);

      const expExtract = snapshot.dateResolver[td.label].extractAndRemoveDateRange[inp];
      const actExtract = dateResolver.extractAndRemoveDateRange(inp, td.date);
      assert.deepStrictEqual(actExtract, expExtract, `extractAndRemoveDateRange mismatch for ${td.label} / "${inp}"`);
    }
  }
  console.log('  ✓ DateResolver snapshot comparison passed (all 3 FY boundary dates and 14 inputs identical)');

  // 2. Amount Parser Comparison
  const amountInputs = ['5 lakh', '2.5 crore', '50k', '1,00,000', '₹5000'];
  for (const a of amountInputs) {
    const exp = snapshot.amountParser.parseIndianAmount[a];
    const act = amountParser.parseIndianAmount(a);
    assert.strictEqual(act, exp, `parseIndianAmount mismatch for "${a}"`);
  }

  const compInputs = ['greater than 5 lakh', 'between 1 lakh and 5 lakh', 'below 5'];
  for (const c of compInputs) {
    const exp = snapshot.amountParser.extractAmountComparisons[c];
    const act = amountParser.extractAmountComparisons(c);
    assert.deepStrictEqual(act, exp, `extractAmountComparisons mismatch for "${c}"`);
  }

  const limitInputs = ['top 10', 'list 10 customers', 'ten items', 'below 5'];
  for (const l of limitInputs) {
    const exp = snapshot.amountParser.extractRowLimit[l];
    const act = amountParser.extractRowLimit(l);
    assert.deepStrictEqual(act, exp, `extractRowLimit mismatch for "${l}"`);
  }
  console.log('  ✓ AmountParser snapshot comparison passed (amounts, limits, and comparisons identical)');

  // 3. Formatters Comparison
  const currencyInputs = [0, 11800, 25349970.05, -15000.5, null];
  for (const c of currencyInputs) {
    const expSym = snapshot.formatters.formatCurrencyWithSymbol[String(c)];
    const actSym = formatters.formatCurrency(c, true);
    assert.strictEqual(actSym, expSym, `formatCurrency (withSymbol) mismatch for "${c}"`);

    const expNoSym = snapshot.formatters.formatCurrencyNoSymbol[String(c)];
    const actNoSym = formatters.formatCurrency(c, false);
    assert.strictEqual(actNoSym, expNoSym, `formatCurrency (noSymbol) mismatch for "${c}"`);
  }
  console.log('  ✓ Formatters snapshot comparison passed (rupee currency formatting identical)');

  // 4. Normalizer Comparison
  const normInputs = [
    'Hello, world! How are you?',
    'C8604.',
    'C8604?',
    '?',
    'pendng sales orders',
    'c8604:',
    'v0030.'
  ];
  for (const n of normInputs) {
    const exp = snapshot.normalizer.normalizeUserQuery[n];
    const act = normalizer.normalizeUserQuery(n);
    assert.deepStrictEqual(act, exp, `normalizeUserQuery mismatch for "${n}"`);
  }
  console.log('  ✓ Normalizer snapshot comparison passed (bare codes, punctuation, typo pendng identical)');

  console.log('\n✅ ALL STEP 2 FUNCTION SNAPSHOT COMPARISONS MATCHED 100% IDENTICALLY.\n');
}

runSnapshotCompare();
