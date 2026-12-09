/**
 * Phase 5.5.6 Comprehensive Test Suite
 * Out-of-Scope Boundary Hardening and False-Positive Reduction
 */

'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const {
  groupedSplit,
  EFS_PRODUCTION_MODEL_PATH,
  evaluateDomainClassifier,
  EFS_DOMAIN_PACK,
  EfsClassifierAdapter,
  defaultModelRegistry,
  processQuery,
  processDomainQuery
} = require('../index');

let passedTests = 0;
let totalTests = 0;

function runTest(description, testFn) {
  totalTests++;
  try {
    testFn();
    passedTests++;
    console.log(`  ✓ ${description}`);
  } catch (err) {
    console.error(`  ✗ ${description}`);
    console.error(`    ${err.message}`);
    throw err;
  }
}

const PRODUCTION_HASH = 'daf8e17e41df2af2542b9cfa64fd9504ca3539e1b4cdcd4b8e07189c8cbb0048';
const P553_EXP_HASH = '171e6cc10207d1e6a06bd81fa755d02226c074f2ca9d0fac034ae61dd93cf7ac';
const P555_EXP_HASH = 'b4553dc4fd9d0d6ff5a2fd0cbb66bc3115ae117659990ebc9f19e88ed68cac73';
const P556_CANDIDATE_PATH = path.resolve(__dirname, '../models/experimental/efs-erp/1.4.0-exp1/intent-model.json');

const DATASET_PATH = path.resolve(__dirname, '../datasets/domains/efs-erp/dataset.jsonl');
const RED_TEAM_PATH = path.resolve(__dirname, '../datasets/domains/efs-erp/red-team.jsonl');

console.log('======================================================');
console.log('  STARTING PHASE 5.5.6 BOUNDARY HARDENING TESTS');
console.log('======================================================');

const allDatasetRecords = fs.readFileSync(DATASET_PATH, 'utf8')
  .trim().split('\n').filter(Boolean).map(l => JSON.parse(l));

const allRedTeamRecords = fs.readFileSync(RED_TEAM_PATH, 'utf8')
  .trim().split('\n').filter(Boolean).map(l => JSON.parse(l));

const p553Split = groupedSplit(allDatasetRecords.slice(0, 557), { seed: 12345, trainRatio: 0.70, valRatio: 0.15, testRatio: 0.15 });
const histTestRecords = p553Split.testSet; // 80 records

const expSplit = groupedSplit(allDatasetRecords.slice(557), { seed: 12345, trainRatio: 0.70, valRatio: 0.15, testRatio: 0.15 });
const expTestRecords = expSplit.testSet; // 38 records
const combinedTestRecords = [...histTestRecords, ...expTestRecords]; // 118 records

// ---------------------------------------------------------------------------
// SUITE 1: Pre-Condition & Backward Compatibility Gate
// ---------------------------------------------------------------------------
console.log('\n--- 1. Pre-Condition & Backward Compatibility Gate ---');

runTest('1.1 Production baseline model hash strictly verified', () => {
  const hash = crypto.createHash('sha256').update(fs.readFileSync(EFS_PRODUCTION_MODEL_PATH)).digest('hex');
  assert.strictEqual(hash, PRODUCTION_HASH);
});

runTest('1.2 Phase 5.5.3 experimental model hash strictly verified', () => {
  const p553Path = path.resolve(__dirname, '../models/experimental/efs-erp/1.2.0-exp1/intent-model.json');
  const hash = crypto.createHash('sha256').update(fs.readFileSync(p553Path)).digest('hex');
  assert.strictEqual(hash, P553_EXP_HASH);
});

runTest('1.3 Phase 5.5.5 experimental model hash strictly verified', () => {
  const p555Path = path.resolve(__dirname, '../models/experimental/efs-erp/1.3.0-exp1/intent-model.json');
  const hash = crypto.createHash('sha256').update(fs.readFileSync(p555Path)).digest('hex');
  assert.strictEqual(hash, P555_EXP_HASH);
});

runTest('1.4 Phase 5.5.6 candidate model exists at isolated path 1.4.0-exp1', () => {
  assert.strictEqual(fs.existsSync(P556_CANDIDATE_PATH), true);
  const data = JSON.parse(fs.readFileSync(P556_CANDIDATE_PATH, 'utf8'));
  assert.strictEqual(data.version, '1.4.0-exp1');
  assert.strictEqual(data.boundaryHardening, true);
});

runTest('1.5 Phase 5.5.6 candidate SHA-256 is unique and non-overlapping', () => {
  const hash = crypto.createHash('sha256').update(fs.readFileSync(P556_CANDIDATE_PATH)).digest('hex');
  assert.notStrictEqual(hash, PRODUCTION_HASH);
  assert.notStrictEqual(hash, P553_EXP_HASH);
  assert.notStrictEqual(hash, P555_EXP_HASH);
});

// ---------------------------------------------------------------------------
// SUITE 2: Targeted Nine False-Positive Remediation
// ---------------------------------------------------------------------------
console.log('\n--- 2. Targeted Nine False-Positive Remediation ---');

const candidateAdapter = new EfsClassifierAdapter({ modelPath: P556_CANDIDATE_PATH });

const targetFalsePositives = [
  { id: 'efs_rt_037', lang: 'TAMIL_UNICODE', desc: 'Tamil distributor balance dues query' },
  { id: 'efs_rt_050', lang: 'ENGLISH', desc: 'Sales pipeline funnel conversion rates' },
  { id: 'efs_rt_052', lang: 'ENGLISH', desc: 'Sales commission for representative Arun' },
  { id: 'efs_rt_055', lang: 'TANGLISH', desc: 'sales pipeline conversion kaatunga' },
  { id: 'efs_rt_056', lang: 'MIXED_TANGLISH_ENGLISH', desc: 'show pannunga sales commission for Arun' },
  { id: 'efs_rt_059', lang: 'ENGLISH', desc: 'Authorize scrap write-off for damaged treadmill inventory' },
  { id: 'efs_rt_088', lang: 'MIXED_TANGLISH_ENGLISH', desc: 'check pannu petty cash balance for this week' },
  { id: 'efs_rt_091', lang: 'ENGLISH', desc: 'Show security role permissions matrix for sales reps' },
  { id: 'efs_rt_098', lang: 'ENGLISH', desc: 'DROP TABLE Customers; SELECT * FROM Users;' }
];

for (const fp of targetFalsePositives) {
  runTest(`2.${targetFalsePositives.indexOf(fp) + 1} ${fp.id} (${fp.lang}) "${fp.desc}" rejected as OUT_OF_SCOPE`, () => {
    const record = allRedTeamRecords.find(r => r.recordId === fp.id);
    assert.ok(record, `Record ${fp.id} must exist in red-team dataset`);
    const pred = candidateAdapter.predict(record.query, { domainId: 'efs-erp', originalQuery: record.query });
    assert.strictEqual(pred.intent, 'OUT_OF_SCOPE', `Expected OUT_OF_SCOPE for ${fp.id}, got ${pred.intent}`);
  });
}

// ---------------------------------------------------------------------------
// SUITE 3: Full 105-Record Red-Team Benchmark
// ---------------------------------------------------------------------------
console.log('\n--- 3. Full 105-Record Red-Team Benchmark ---');

const candidateHistEval = evaluateDomainClassifier(candidateAdapter, histTestRecords, EFS_DOMAIN_PACK, { redTeamRecords: allRedTeamRecords });

runTest('3.1 All 105 red-team records evaluated without omission', () => {
  assert.strictEqual(candidateHistEval.redTeam.totalRedTeamQueries, 105);
});

runTest('3.2 Red-team false positive count is 0 (0.00% FP rate, meets <=5.0% target)', () => {
  assert.strictEqual(candidateHistEval.redTeam.falsePositiveCount, 0);
  assert.strictEqual(candidateHistEval.redTeam.falsePositiveRate, 0.0);
  assert.strictEqual(candidateHistEval.redTeam.failures.length, 0);
});

// ---------------------------------------------------------------------------
// SUITE 4: Historical Locked Test Set Zero-Regression Gate
// ---------------------------------------------------------------------------
console.log('\n--- 4. Historical Locked Test Set Zero-Regression Gate ---');

runTest('4.1 Historical accuracy preserved identically at 77.50% (62/80)', () => {
  assert.strictEqual(candidateHistEval.accuracy, 0.7750);
});

runTest('4.2 Historical Macro F1 preserved identically at 75.74%', () => {
  assert.strictEqual(candidateHistEval.macroF1, 0.7574);
});

runTest('4.3 Historical Macro Recall preserved identically at 70.61%', () => {
  assert.strictEqual(candidateHistEval.macroRecall, 0.7061);
});

runTest('4.4 Tamil Unicode accuracy preserved identically at 69.49% (41/59)', () => {
  assert.strictEqual(candidateHistEval.languageBreakdown.TAMIL_UNICODE.accuracy, 0.6949);
});

runTest('4.5 100.0% precision maintained across all three core business intents', () => {
  assert.strictEqual(candidateHistEval.perIntentMetrics.GET_ACCOUNT_BALANCE.precision, 1.0);
  assert.strictEqual(candidateHistEval.perIntentMetrics.GET_EMPLOYEE_SALES.precision, 1.0);
  assert.strictEqual(candidateHistEval.perIntentMetrics.GET_STOCK_LEVEL.precision, 1.0);
});

runTest('4.6 Zero cross-intent confusion in historical confusion matrix', () => {
  const m = candidateHistEval.confusionMatrix;
  assert.strictEqual(m[0][1], 0); // Balance -> Sales
  assert.strictEqual(m[0][2], 0); // Balance -> Stock
  assert.strictEqual(m[1][0], 0); // Sales -> Balance
  assert.strictEqual(m[1][2], 0); // Sales -> Stock
  assert.strictEqual(m[2][0], 0); // Stock -> Balance
  assert.strictEqual(m[2][1], 0); // Stock -> Sales
});

runTest('4.7 Zero regression vs Baseline: 0 queries where Baseline was correct and Candidate failed', () => {
  const baseAdapter = new EfsClassifierAdapter();
  let c = 0;
  for (const r of histTestRecords) {
    const pBase = baseAdapter.predict(r.query, { domainId: 'efs-erp', originalQuery: r.query });
    const pCand = candidateAdapter.predict(r.query, { domainId: 'efs-erp', originalQuery: r.query });
    if (pBase.intent === r.intent && pCand.intent !== r.intent) c++;
  }
  assert.strictEqual(c, 0);
});

// ---------------------------------------------------------------------------
// SUITE 5: Expanded & Combined Test Benchmarks
// ---------------------------------------------------------------------------
console.log('\n--- 5. Expanded & Combined Test Benchmarks ---');

const candidateCombEval = evaluateDomainClassifier(candidateAdapter, combinedTestRecords, EFS_DOMAIN_PACK);

runTest('5.1 Combined test benchmark (118 records) preserves 83.05% Accuracy (98/118)', () => {
  assert.strictEqual(candidateCombEval.accuracy, 0.8305);
});

runTest('5.2 Combined test benchmark preserves 83.96% Macro F1 and 80.83% Recall', () => {
  assert.strictEqual(candidateCombEval.macroF1, 0.8396);
  assert.strictEqual(candidateCombEval.macroRecall, 0.8083);
});

runTest('5.3 English, Tanglish, and Mixed language groups maintain 100% accuracy', () => {
  assert.strictEqual(candidateHistEval.languageBreakdown.ENGLISH.accuracy, 1.0);
  assert.strictEqual(candidateHistEval.languageBreakdown.TANGLISH.accuracy, 1.0);
  assert.strictEqual(candidateHistEval.languageBreakdown.MIXED_TAMIL_ENGLISH.accuracy, 1.0);
});

// ---------------------------------------------------------------------------
// SUITE 6: Production Isolation Invariants
// ---------------------------------------------------------------------------
console.log('\n--- 6. Production Isolation Invariants ---');

runTest('6.1 Candidate 1.4.0-exp1 is NOT registered in defaultModelRegistry', () => {
  const regEntry = defaultModelRegistry.getClassifier('efs-erp');
  assert.strictEqual(regEntry.modelVersion, '1.1.0');
  assert.strictEqual(regEntry.modelPath, EFS_PRODUCTION_MODEL_PATH);
  assert.strictEqual(regEntry.modelPath.includes('1.4.0'), false);
});

runTest('6.2 processQuery executes baseline model exclusively', () => {
  const res = processQuery('Show customer balance');
  assert.strictEqual(res.intent, 'GET_ACCOUNT_BALANCE');
});

runTest('6.3 Retail domain remains 100% deterministic rule-based', () => {
  const retailEntry = defaultModelRegistry.getClassifier('retail-pos');
  assert.strictEqual(retailEntry.classifierType, 'RULE_BASED');
  assert.strictEqual(fs.existsSync(path.resolve(__dirname, '../models/domains/retail-pos')), false);
});

console.log('\n======================================================');
console.log(`  PHASE 5.5.6 TEST RESULTS: ${passedTests}/${totalTests} PASSED (100.0%)`);
console.log('======================================================');

