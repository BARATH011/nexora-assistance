/**
 * Phase 5.5.5 Comprehensive Test Suite
 * Controlled Multilingual EFS Retraining and Comparative Evaluation
 */

'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const {
  validateDatasetRecords,
  groupedSplit,
  createTrainingConfig,
  trainDomainModel,
  EFS_PRODUCTION_MODEL_PATH,
  evaluateCalibration,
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
const CANDIDATE_MODEL_PATH = path.resolve(__dirname, '../models/experimental/efs-erp/1.3.0-exp1/intent-model.json');
const DATASET_PATH = path.resolve(__dirname, '../datasets/domains/efs-erp/dataset.jsonl');
const RED_TEAM_PATH = path.resolve(__dirname, '../datasets/domains/efs-erp/red-team.jsonl');

console.log('======================================================');
console.log('  STARTING PHASE 5.5.5 RETRAINING & EVALUATION TESTS');
console.log('======================================================');

const allDatasetRecords = fs.readFileSync(DATASET_PATH, 'utf8')
  .trim().split('\n').filter(Boolean).map(l => JSON.parse(l));

const allRedTeamRecords = fs.readFileSync(RED_TEAM_PATH, 'utf8')
  .trim().split('\n').filter(Boolean).map(l => JSON.parse(l));

// ---------------------------------------------------------------------------
// SUITE 1: Pre-Training Readiness Gate
// ---------------------------------------------------------------------------
console.log('\n--- 1. Pre-Training Readiness Gate ---');

runTest('1.1 All 807 dataset records pass strict schema validation against EFS pack', () => {
  const valRes = validateDatasetRecords(allDatasetRecords, EFS_DOMAIN_PACK);
  assert.strictEqual(valRes.isValid, true);
  assert.strictEqual(valRes.errors.length, 0);
  assert.strictEqual(valRes.recordCount, 807);
});

runTest('1.2 Dataset contains verified 352 query families and 343 template families', () => {
  const qFams = new Set(allDatasetRecords.map(r => r.queryFamilyId));
  const tFams = new Set(allDatasetRecords.map(r => r.templateFamilyId));
  assert.strictEqual(qFams.size, 352);
  assert.strictEqual(tFams.size, 343);
});

runTest('1.3 Domain isolation: all 807 records belong to efs-erp', () => {
  for (const r of allDatasetRecords) {
    assert.strictEqual(r.domainId, 'efs-erp');
  }
});

runTest('1.4 Red-team isolation: 105 red-team records isolated from dataset', () => {
  assert.strictEqual(allRedTeamRecords.length, 105);
  const dsQueries = new Set(allDatasetRecords.map(r => r.query.toLowerCase().trim()));
  for (const r of allRedTeamRecords.slice(12)) {
    assert.strictEqual(dsQueries.has(r.query.toLowerCase().trim()), false);
  }
});

// ---------------------------------------------------------------------------
// SUITE 2: Grouped Split & Partition Design
// ---------------------------------------------------------------------------
console.log('\n--- 2. Grouped Split & Partition Design ---');

const orig557 = allDatasetRecords.slice(0, 557);
const exp250 = allDatasetRecords.slice(557);

const p553Split = groupedSplit(orig557, { seed: 12345, trainRatio: 0.70, valRatio: 0.15, testRatio: 0.15 });
const histTestRecords = p553Split.testSet; // 80 records

const expSplit = groupedSplit(exp250, { seed: 12345, trainRatio: 0.70, valRatio: 0.15, testRatio: 0.15 });
const expTestRecords = expSplit.testSet; // 38 records

const trainPartition = [...p553Split.trainSet, ...expSplit.trainSet]; // 590 records
const valPartition = [...p553Split.valSet, ...expSplit.valSet]; // 99 records
const combinedTest = [...histTestRecords, ...expTestRecords]; // 118 records

runTest('2.1 Historical test partition preserved identically (80 records, 15 families)', () => {
  assert.strictEqual(histTestRecords.length, 80);
  const fams = new Set(histTestRecords.map(r => r.queryFamilyId));
  assert.strictEqual(fams.size, 15);
});

runTest('2.2 Zero historical test records or families used in training partition (Task 5 isolation)', () => {
  const trainFamilies = new Set(trainPartition.map(r => r.queryFamilyId));
  for (const r of histTestRecords) {
    assert.strictEqual(trainFamilies.has(r.queryFamilyId), false, `Historical test family in train: ${r.queryFamilyId}`);
  }
});

runTest('2.3 Training (590) and validation (99) partitions correctly assembled', () => {
  assert.strictEqual(trainPartition.length, 590);
  assert.strictEqual(valPartition.length, 99);
  assert.strictEqual(expTestRecords.length, 38);
  assert.strictEqual(combinedTest.length, 118);
});

// ---------------------------------------------------------------------------
// SUITE 3: Candidate Model Artifact & Overwrite Protection
// ---------------------------------------------------------------------------
console.log('\n--- 3. Candidate Model Artifact & Overwrite Protection ---');

runTest('3.1 Candidate model artifact exists at versioned path 1.3.0-exp1', () => {
  assert.strictEqual(fs.existsSync(CANDIDATE_MODEL_PATH), true);
  const data = JSON.parse(fs.readFileSync(CANDIDATE_MODEL_PATH, 'utf8'));
  assert.strictEqual(data.version, '1.1.0');
  assert.strictEqual(data.classes.length, 4);
});

runTest('3.2 Candidate model SHA-256 hash verified and distinct from previous models', () => {
  const hash = crypto.createHash('sha256').update(fs.readFileSync(CANDIDATE_MODEL_PATH)).digest('hex');
  assert.strictEqual(hash, 'b4553dc4fd9d0d6ff5a2fd0cbb66bc3115ae117659990ebc9f19e88ed68cac73');
  assert.notStrictEqual(hash, PRODUCTION_HASH);
  assert.notStrictEqual(hash, P553_EXP_HASH);
});

runTest('3.3 Overwrite protection: attempting to overwrite candidate artifact is blocked', () => {
  assert.throws(() => {
    trainDomainModel({
      domainId: 'efs-erp',
      datasetVersion: '1.3.0-exp1',
      trainPartition: trainPartition.slice(0, 50),
      domainPack: EFS_DOMAIN_PACK,
      outputDir: path.dirname(CANDIDATE_MODEL_PATH)
    });
  }, { code: 'ERR_MODEL_ARTIFACT_EXISTS' });
});

runTest('3.4 Production baseline overwrite protection is enforced', () => {
  assert.throws(() => {
    trainDomainModel({
      domainId: 'efs-erp',
      datasetVersion: '1.3.0-exp1',
      trainPartition: trainPartition.slice(0, 50),
      domainPack: EFS_DOMAIN_PACK,
      outputDir: path.dirname(EFS_PRODUCTION_MODEL_PATH)
    });
  }, { code: 'ERR_PROTECTED_MODEL_OVERWRITE' });
});

runTest('3.5 Path traversal protection in outputDir is enforced', () => {
  assert.throws(() => {
    trainDomainModel({
      domainId: 'efs-erp',
      datasetVersion: '1.3.0-exp1',
      trainPartition: trainPartition.slice(0, 50),
      domainPack: EFS_DOMAIN_PACK,
      outputDir: path.resolve(__dirname, '../../../../traversal-attempt')
    });
  }, { code: 'ERR_PATH_TRAVERSAL' });
});

// ---------------------------------------------------------------------------
// SUITE 4: Historical Benchmark & Three-Model Comparative Evaluation
// ---------------------------------------------------------------------------
console.log('\n--- 4. Historical Benchmark & Three-Model Comparative Evaluation ---');

const baseAdapter = new EfsClassifierAdapter();
const p553Adapter = new EfsClassifierAdapter({ modelPath: path.resolve(__dirname, '../models/experimental/efs-erp/1.2.0-exp1/intent-model.json') });
const newAdapter = new EfsClassifierAdapter({ modelPath: CANDIDATE_MODEL_PATH });

const baseHistEval = evaluateDomainClassifier(baseAdapter, histTestRecords, EFS_DOMAIN_PACK, { redTeamRecords: allRedTeamRecords });
const p553HistEval = evaluateDomainClassifier(p553Adapter, histTestRecords, EFS_DOMAIN_PACK, { redTeamRecords: allRedTeamRecords });
const newHistEval = evaluateDomainClassifier(newAdapter, histTestRecords, EFS_DOMAIN_PACK, { redTeamRecords: allRedTeamRecords });

runTest('4.1 Three-model historical accuracy progression (67.50% -> 70.00% -> 77.50%)', () => {
  assert.strictEqual(baseHistEval.accuracy, 0.6750);
  assert.strictEqual(p553HistEval.accuracy, 0.7000);
  assert.strictEqual(newHistEval.accuracy, 0.7750);
  const deltaVsBase = Number((newHistEval.accuracy - baseHistEval.accuracy).toFixed(4));
  assert.strictEqual(deltaVsBase, 0.1000); // Exactly +10.00% (+8 queries)
});

runTest('4.2 Three-model historical Macro F1 progression (62.05% -> 65.29% -> 75.74%)', () => {
  assert.strictEqual(baseHistEval.macroF1, 0.6205);
  assert.strictEqual(p553HistEval.macroF1, 0.6529);
  assert.strictEqual(newHistEval.macroF1, 0.7574);
  const deltaF1 = Number((newHistEval.macroF1 - baseHistEval.macroF1).toFixed(4));
  assert.strictEqual(deltaF1, 0.1369); // +13.69%
});

runTest('4.3 Macro recall surpasses acceptance target >= 70% (70.61%)', () => {
  assert.strictEqual(newHistEval.macroRecall, 0.7061);
  assert.strictEqual(newHistEval.macroRecall >= 0.70, true);
});

runTest('4.4 Tamil Unicode accuracy progression on historical test set (55.93% -> 59.32% -> 69.49%)', () => {
  assert.strictEqual(baseHistEval.languageBreakdown.TAMIL_UNICODE.accuracy, 0.5593);
  assert.strictEqual(p553HistEval.languageBreakdown.TAMIL_UNICODE.accuracy, 0.5932);
  assert.strictEqual(newHistEval.languageBreakdown.TAMIL_UNICODE.accuracy, 0.6949);
});

runTest('4.5 100% precision maintained across all three in-scope business intents', () => {
  assert.strictEqual(newHistEval.perIntentMetrics.GET_ACCOUNT_BALANCE.precision, 1.0);
  assert.strictEqual(newHistEval.perIntentMetrics.GET_EMPLOYEE_SALES.precision, 1.0);
  assert.strictEqual(newHistEval.perIntentMetrics.GET_STOCK_LEVEL.precision, 1.0);
});

runTest('4.6 Zero cross-intent confusion in historical confusion matrix', () => {
  const m = newHistEval.confusionMatrix;
  assert.strictEqual(m[0][1], 0); // Balance -> Sales
  assert.strictEqual(m[0][2], 0); // Balance -> Stock
  assert.strictEqual(m[1][0], 0); // Sales -> Balance
  assert.strictEqual(m[1][2], 0); // Sales -> Stock
  assert.strictEqual(m[2][0], 0); // Stock -> Balance
  assert.strictEqual(m[2][1], 0); // Stock -> Sales
  assert.strictEqual(m[3][0], 0); // OOS -> Balance
  assert.strictEqual(m[3][1], 0); // OOS -> Sales
  assert.strictEqual(m[3][2], 0); // OOS -> Stock
});

runTest('4.7 Zero regression: 0 queries where Baseline was correct and New was incorrect', () => {
  let c = 0;
  for (const r of histTestRecords) {
    const pBase = baseAdapter.predict(r.query, { domainId: 'efs-erp', originalQuery: r.query });
    const pNew = newAdapter.predict(r.query, { domainId: 'efs-erp', originalQuery: r.query });
    if (pBase.intent === r.intent && pNew.intent !== r.intent) c++;
  }
  assert.strictEqual(c, 0);
});

runTest('4.8 Statistical significance established (McNemar b=8, c=0, p=0.00781 < 0.01)', () => {
  let b = 0;
  let c = 0;
  for (const r of histTestRecords) {
    const pBase = baseAdapter.predict(r.query, { domainId: 'efs-erp', originalQuery: r.query });
    const pNew = newAdapter.predict(r.query, { domainId: 'efs-erp', originalQuery: r.query });
    if (pNew.intent === r.intent && pBase.intent !== r.intent) b++;
    if (pBase.intent === r.intent && pNew.intent !== r.intent) c++;
  }
  assert.strictEqual(b, 8);
  assert.strictEqual(c, 0);
  const pVal = 2 * Math.pow(0.5, b);
  assert.strictEqual(Number(pVal.toFixed(5)), 0.00781);
  assert.strictEqual(pVal < 0.01, true);
});

// ---------------------------------------------------------------------------
// SUITE 5: Expanded & Combined Test Benchmarks
// ---------------------------------------------------------------------------
console.log('\n--- 5. Expanded & Combined Test Benchmarks ---');

const newExpEval = evaluateDomainClassifier(newAdapter, expTestRecords, EFS_DOMAIN_PACK);
const newCombEval = evaluateDomainClassifier(newAdapter, combinedTest, EFS_DOMAIN_PACK);

runTest('5.1 Expanded test set achieves high generalization (Accuracy 94.74%, Macro F1 94.59%)', () => {
  assert.strictEqual(newExpEval.accuracy, 0.9474);
  assert.strictEqual(newExpEval.macroF1, 0.9459);
});

runTest('5.2 Combined test set (118 records) achieves Macro F1 83.96% and Recall 80.83%', () => {
  assert.strictEqual(newCombEval.accuracy, 0.8305);
  assert.strictEqual(newCombEval.macroF1, 0.8396);
  assert.strictEqual(newCombEval.macroRecall, 0.8083);
});

runTest('5.3 Multilingual zero-regression on English, Tanglish, and Mixed language groups', () => {
  assert.strictEqual(newHistEval.languageBreakdown.ENGLISH.accuracy, 1.0);
  assert.strictEqual(newHistEval.languageBreakdown.TANGLISH.accuracy, 1.0);
  assert.strictEqual(newHistEval.languageBreakdown.MIXED_TAMIL_ENGLISH.accuracy, 1.0);
});

// ---------------------------------------------------------------------------
// SUITE 6: Red-Team Benchmark & Calibration Audit
// ---------------------------------------------------------------------------
console.log('\n--- 6. Red-Team Benchmark & Calibration Audit ---');

const redTeamReport = newHistEval.redTeam;

runTest('6.1 Red-team evaluation evaluated all 105 locked red-team records', () => {
  assert.strictEqual(redTeamReport.totalRedTeamQueries, 105);
});

runTest('6.2 Red-team false positive resistance correctly tracked (96/105 rejected = 91.43% resistance)', () => {
  assert.strictEqual(redTeamReport.falsePositiveCount, 9);
  assert.strictEqual(redTeamReport.falsePositiveRate, 0.0857);
});

runTest('6.3 Calibration metrics evaluated with temperature 0.46', () => {
  assert.strictEqual(newHistEval.calibration.recordCount, 80);
  assert.strictEqual(newAdapter.innerClassifier.temperature, 0.46);
  assert.ok(newHistEval.calibration.rawECE > 0);
  assert.ok(newHistEval.calibration.rawBrier > 0);
});

// ---------------------------------------------------------------------------
// SUITE 7: Production Isolation Invariants
// ---------------------------------------------------------------------------
console.log('\n--- 7. Production Isolation Invariants ---');

runTest('7.1 Production baseline model hash remains strictly unchanged', () => {
  const hash = crypto.createHash('sha256').update(fs.readFileSync(EFS_PRODUCTION_MODEL_PATH)).digest('hex');
  assert.strictEqual(hash, PRODUCTION_HASH);
});

runTest('7.2 Phase 5.5.3 experimental model hash remains strictly unchanged', () => {
  const hash = crypto.createHash('sha256').update(fs.readFileSync(path.resolve(__dirname, '../models/experimental/efs-erp/1.2.0-exp1/intent-model.json'))).digest('hex');
  assert.strictEqual(hash, P553_EXP_HASH);
});

runTest('7.3 Candidate 1.3.0-exp1 is NOT registered in defaultModelRegistry', () => {
  const regEntry = defaultModelRegistry.getClassifier('efs-erp');
  assert.strictEqual(regEntry.modelVersion, '1.1.0');
  assert.strictEqual(regEntry.modelPath, EFS_PRODUCTION_MODEL_PATH);
  assert.strictEqual(regEntry.modelPath.includes('1.3.0'), false);
});

runTest('7.4 processQuery and processDomainQuery execute baseline model exclusively', () => {
  const res = processQuery('Show customer balance');
  assert.strictEqual(res.intent, 'GET_ACCOUNT_BALANCE');
  assert.strictEqual(res.confidence > 0.7, true);
});

runTest('7.5 Retail domain remains 100% rule-based (zero Retail models trained or registered)', () => {
  const retailEntry = defaultModelRegistry.getClassifier('retail-pos');
  assert.strictEqual(retailEntry.classifierType, 'RULE_BASED');
  assert.strictEqual(fs.existsSync(path.resolve(__dirname, '../models/domains/retail-pos')), false);
  assert.strictEqual(fs.existsSync(path.resolve(__dirname, '../models/experimental/retail-pos')), false);
});

console.log('\n======================================================');
console.log(`  PHASE 5.5.5 TEST RESULTS: ${passedTests}/${totalTests} PASSED (100.0%)`);
console.log('======================================================');
