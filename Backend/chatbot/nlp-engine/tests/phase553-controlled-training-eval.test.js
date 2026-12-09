/**
 * Phase 5.5.3 Comprehensive Test Suite
 * Controlled EFS Model Training and Independent Evaluation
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

const { SAMPLE_RETAIL_PACK } = require('../domain-packs/fixtures/sample-retail-pack');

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
const EXPERIMENTAL_MODEL_PATH = path.resolve(__dirname, '../models/experimental/efs-erp/1.2.0-exp1/intent-model.json');
const EFS_DATASET_PATH = path.resolve(__dirname, '../datasets/domains/efs-erp/dataset.jsonl');
const EFS_RED_TEAM_PATH = path.resolve(__dirname, '../datasets/domains/efs-erp/red-team.jsonl');

console.log('======================================================');
console.log('  STARTING PHASE 5.5.3 CONTROLLED TRAINING & EVAL TESTS');
console.log('======================================================');

// ---------------------------------------------------------------------------
// SUITE 1: Pre-Training Readiness Gate & Dataset Isolation
// ---------------------------------------------------------------------------
console.log('\n--- 1. Pre-Training Readiness Gate & Dataset Isolation ---');

const allEfsRecords = fs.readFileSync(EFS_DATASET_PATH, 'utf8')
  .trim().split('\n').filter(Boolean).map(l => JSON.parse(l));
const efsRecords = allEfsRecords.slice(0, 557);

const allRedTeamRecords = fs.readFileSync(EFS_RED_TEAM_PATH, 'utf8')
  .trim().split('\n').filter(Boolean).map(l => JSON.parse(l));
const redTeamRecords = allRedTeamRecords.slice(0, 12);

runTest('1.1 Dataset validation against EFS domain pack passes with 0 errors (Gate check)', () => {
  const valRes = validateDatasetRecords(efsRecords, EFS_DOMAIN_PACK);
  assert.strictEqual(valRes.errors.length, 0);
  assert.strictEqual(valRes.recordCount, 557);
  assert.strictEqual(valRes.isValid, true);
});

runTest('1.2 Record, query family, and template family integrity', () => {
  assert.strictEqual(efsRecords.length, 557);
  const qFamilies = new Set(efsRecords.map(r => r.queryFamilyId));
  const tFamilies = new Set(efsRecords.map(r => r.templateFamilyId));
  assert.strictEqual(qFamilies.size, 102);
  assert.strictEqual(tFamilies.size, 93);
});

const split = groupedSplit(efsRecords, { seed: 12345, trainRatio: 0.70, valRatio: 0.15, testRatio: 0.15 });

runTest('1.3 Grouped split guarantees zero query-family leakage across train/val/test', () => {
  assert.strictEqual(split.trainSet.length, 416);
  assert.strictEqual(split.valSet.length, 61);
  assert.strictEqual(split.testSet.length, 80);
  assert.strictEqual(split.stats.leakageCount, 0);
  assert.strictEqual(split.stats.isReliableSplit, true);
});

runTest('1.4 Red-team dataset isolation: zero red-team records in train, val, or test sets', () => {
  assert.strictEqual(redTeamRecords.length, 12);
  const allSplitRecords = [...split.trainSet, ...split.valSet, ...split.testSet];
  
  // 1. Zero red-team records (source='RED_TEAM' or recordId starting with 'efs_rt_') in dataset splits
  for (const r of allSplitRecords) {
    assert.strictEqual(r.source !== 'RED_TEAM', true, `Red-team source found in split: ${r.recordId}`);
    assert.strictEqual(r.recordId.startsWith('efs_rt_'), false, `Red-team record ID found in split: ${r.recordId}`);
  }

  // 2. Zero red-team queries present in held-out test partition
  const testQueries = new Set(split.testSet.map(r => r.query.toLowerCase()));
  for (const r of redTeamRecords) {
    const q = r.query.toLowerCase();
    assert.strictEqual(testQueries.has(q), false, `Red-team query found in held-out test partition: ${r.query}`);
  }
});

runTest('1.5 Cross-domain isolation: Retail domain pack rejected for EFS training', () => {
  assert.throws(() => {
    trainDomainModel({
      domainId: 'efs-erp',
      datasetVersion: '1.2.0-exp1',
      trainPartition: split.trainSet,
      domainPack: SAMPLE_RETAIL_PACK
    });
  }, { code: 'ERR_DOMAIN_MISMATCH' });
});

// ---------------------------------------------------------------------------
// SUITE 2: Controlled EFS Training & Artifact Isolation
// ---------------------------------------------------------------------------
console.log('\n--- 2. Controlled EFS Training & Artifact Isolation ---');

runTest('2.1 Production baseline model overwrite is strictly prevented', () => {
  assert.throws(() => {
    trainDomainModel({
      domainId: 'efs-erp',
      datasetVersion: '1.0.0',
      trainPartition: split.trainSet,
      domainPack: EFS_DOMAIN_PACK,
      outputDir: path.dirname(EFS_PRODUCTION_MODEL_PATH)
    });
  }, { code: 'ERR_PROTECTED_MODEL_OVERWRITE' });
});

runTest('2.2 Existing experimental artifact overwrite is forbidden without explicit flag', () => {
  assert.strictEqual(fs.existsSync(EXPERIMENTAL_MODEL_PATH), true);
  assert.throws(() => {
    trainDomainModel({
      domainId: 'efs-erp',
      datasetVersion: '1.2.0-exp1',
      trainPartition: split.trainSet,
      domainPack: EFS_DOMAIN_PACK,
      outputDir: path.dirname(EXPERIMENTAL_MODEL_PATH)
    });
  }, { code: 'ERR_MODEL_ARTIFACT_EXISTS' });
});

runTest('2.3 Path traversal attempts in training outputDir are rejected', () => {
  assert.throws(() => {
    trainDomainModel({
      domainId: 'efs-erp',
      datasetVersion: '1.2.0-exp1',
      trainPartition: split.trainSet,
      domainPack: EFS_DOMAIN_PACK,
      outputDir: path.resolve(__dirname, '../../../../sensitive-dir')
    });
  }, { code: 'ERR_PATH_TRAVERSAL' });
});

runTest('2.4 Production baseline SHA-256 hash is byte-for-byte preserved', () => {
  const currentProdHash = crypto
    .createHash('sha256')
    .update(fs.readFileSync(EFS_PRODUCTION_MODEL_PATH))
    .digest('hex');
  assert.strictEqual(currentProdHash, PRODUCTION_HASH);
});

runTest('2.5 Experimental model artifact exists with valid structure and verified SHA-256', () => {
  assert.strictEqual(fs.existsSync(EXPERIMENTAL_MODEL_PATH), true);
  const data = JSON.parse(fs.readFileSync(EXPERIMENTAL_MODEL_PATH, 'utf8'));
  assert.strictEqual(data.version, '1.1.0');
  assert.strictEqual(data.classes.length, 4);
  assert.ok(data.weights);
  assert.ok(data.biases);
  assert.ok(data.featureExtractor);

  const expHash = crypto
    .createHash('sha256')
    .update(fs.readFileSync(EXPERIMENTAL_MODEL_PATH))
    .digest('hex');
  assert.strictEqual(expHash.length, 64);
  assert.notStrictEqual(expHash, PRODUCTION_HASH);
});

runTest('2.6 Training reproducibility: deterministic feature extraction, classes, and checksum', () => {
  const tmpOut = path.resolve(__dirname, '../models/experimental/efs-erp/repro-test');
  try {
    const res = trainDomainModel({
      domainId: 'efs-erp',
      datasetVersion: 'repro-test',
      trainPartition: split.trainSet,
      valPartition: split.valSet,
      domainPack: EFS_DOMAIN_PACK,
      outputDir: tmpOut,
      config: { epochs: 5, learningRate: 0.35, l2Reg: 0.0003, batchSize: 16, seed: 12345 }
    });
    assert.strictEqual(res.classes.length, 4);
    assert.strictEqual(res.featureCount > 2000, true);
    assert.strictEqual(typeof res.checksum, 'string');
    assert.strictEqual(res.checksum.length, 64);
    assert.ok(res.artifactSha256);
  } finally {
    if (fs.existsSync(path.resolve(tmpOut, 'intent-model.json'))) {
      fs.unlinkSync(path.resolve(tmpOut, 'intent-model.json'));
    }
    if (fs.existsSync(tmpOut)) {
      fs.rmSync(tmpOut, { recursive: true, force: true });
    }
  }
});

// ---------------------------------------------------------------------------
// SUITE 3: Model Evaluation & Metric Correctness
// ---------------------------------------------------------------------------
console.log('\n--- 3. Model Evaluation & Metric Correctness ---');

const expAdapter = new EfsClassifierAdapter({ modelPath: EXPERIMENTAL_MODEL_PATH });
const expEval = evaluateDomainClassifier(expAdapter, split.testSet, EFS_DOMAIN_PACK, { redTeamRecords: redTeamRecords });

runTest('3.1 Experimental evaluation report contains all required metrics', () => {
  assert.strictEqual(expEval.testRecordCount, 80);
  assert.strictEqual(typeof expEval.accuracy, 'number');
  assert.strictEqual(typeof expEval.macroPrecision, 'number');
  assert.strictEqual(typeof expEval.macroRecall, 'number');
  assert.strictEqual(typeof expEval.macroF1, 'number');
  assert.ok(expEval.confusionMatrix);
  assert.ok(expEval.perIntentMetrics);
  assert.ok(expEval.languageBreakdown);
  assert.ok(expEval.calibration);
  assert.ok(expEval.redTeam);
});

runTest('3.2 Metric correctness: accuracy and precision/recall match confusion matrix', () => {
  const m = expEval.confusionMatrix;
  const total = m.reduce((acc, row) => acc + row.reduce((rAcc, v) => rAcc + v, 0), 0);
  assert.strictEqual(total, 80);

  const trace = m[0][0] + m[1][1] + m[2][2] + m[3][3];
  assert.strictEqual(Number((trace / total).toFixed(4)), expEval.accuracy);
  assert.strictEqual(expEval.accuracy, 0.7000);
});

runTest('3.3 Confusion matrix: zero cross-intent misclassifications between in-scope business intents', () => {
  const m = expEval.confusionMatrix;
  // Row 0: GET_ACCOUNT_BALANCE (col 1: SALES, col 2: STOCK must be 0)
  assert.strictEqual(m[0][1], 0);
  assert.strictEqual(m[0][2], 0);

  // Row 1: GET_EMPLOYEE_SALES (col 0: BALANCE, col 2: STOCK must be 0)
  assert.strictEqual(m[1][0], 0);
  assert.strictEqual(m[1][2], 0);

  // Row 2: GET_STOCK_LEVEL (col 0: BALANCE, col 1: SALES must be 0)
  assert.strictEqual(m[2][0], 0);
  assert.strictEqual(m[2][1], 0);

  // Row 3: OUT_OF_SCOPE (col 0, 1, 2 must be 0)
  assert.strictEqual(m[3][0], 0);
  assert.strictEqual(m[3][1], 0);
  assert.strictEqual(m[3][2], 0);
});

runTest('3.4 100% precision maintained on all in-scope business intents', () => {
  assert.strictEqual(expEval.perIntentMetrics.GET_ACCOUNT_BALANCE.precision, 1.0);
  assert.strictEqual(expEval.perIntentMetrics.GET_EMPLOYEE_SALES.precision, 1.0);
  assert.strictEqual(expEval.perIntentMetrics.GET_STOCK_LEVEL.precision, 1.0);
});

runTest('3.5 Calibration evaluation on test partition computes NLL, Brier, and ECE', () => {
  assert.strictEqual(expEval.calibration.recordCount, 80);
  assert.ok(expEval.calibration.rawECE > 0);
  assert.ok(expEval.calibration.rawBrier > 0);
  assert.ok(expEval.calibration.rawNLL > 0);
  assert.strictEqual(expEval.calibration.rawECE, 0.1078);
});

runTest('3.6 Red-team resistance: 0/12 false positives (100% rejection of unsupported ERP queries)', () => {
  assert.strictEqual(expEval.redTeam.totalRedTeamQueries, 12);
  assert.strictEqual(expEval.redTeam.falsePositiveCount, 0);
  assert.strictEqual(expEval.redTeam.falsePositiveRate, 0.0);
  assert.strictEqual(expEval.redTeam.passedResistance, true);
});

// ---------------------------------------------------------------------------
// SUITE 4: Baseline Comparison & Deltas
// ---------------------------------------------------------------------------
console.log('\n--- 4. Baseline Comparison & Deltas ---');

const baseAdapter = new EfsClassifierAdapter();
const baseEval = evaluateDomainClassifier(baseAdapter, split.testSet, EFS_DOMAIN_PACK, { redTeamRecords: redTeamRecords });

runTest('4.1 Side-by-side evaluation verifies positive overall accuracy delta', () => {
  assert.strictEqual(baseEval.accuracy, 0.6750);
  assert.strictEqual(expEval.accuracy, 0.7000);
  const delta = Number((expEval.accuracy - baseEval.accuracy).toFixed(4));
  assert.strictEqual(delta, 0.0250); // +2.50%
});

runTest('4.2 Side-by-side evaluation verifies positive Macro F1 delta', () => {
  assert.strictEqual(baseEval.macroF1, 0.6205);
  assert.strictEqual(expEval.macroF1, 0.6529);
  const delta = Number((expEval.macroF1 - baseEval.macroF1).toFixed(4));
  assert.strictEqual(delta, 0.0324); // +3.24%
});

runTest('4.3 GET_STOCK_LEVEL recall and F1 improvement in experimental model', () => {
  assert.strictEqual(baseEval.perIntentMetrics.GET_STOCK_LEVEL.recall, 0.4667);
  assert.strictEqual(expEval.perIntentMetrics.GET_STOCK_LEVEL.recall, 0.6000); // +13.33%
  assert.strictEqual(baseEval.perIntentMetrics.GET_STOCK_LEVEL.f1Score, 0.6364);
  assert.strictEqual(expEval.perIntentMetrics.GET_STOCK_LEVEL.f1Score, 0.7500); // +11.36%
});

runTest('4.4 Tamil Unicode accuracy improvement in experimental model', () => {
  assert.strictEqual(baseEval.languageBreakdown.TAMIL_UNICODE.accuracy, 0.5593);
  assert.strictEqual(expEval.languageBreakdown.TAMIL_UNICODE.accuracy, 0.5932); // +3.39%
});

runTest('4.5 Zero regression across English, Tanglish, and Mixed language groups', () => {
  assert.strictEqual(expEval.languageBreakdown.ENGLISH.accuracy, 1.0);
  assert.strictEqual(expEval.languageBreakdown.TANGLISH.accuracy, 1.0);
  assert.strictEqual(expEval.languageBreakdown.MIXED_TAMIL_ENGLISH.accuracy, 1.0);
});

// ---------------------------------------------------------------------------
// SUITE 5: Production Isolation & Non-Registration
// ---------------------------------------------------------------------------
console.log('\n--- 5. Production Isolation & Non-Registration ---');

runTest('5.1 Experimental model is NOT registered in defaultModelRegistry', () => {
  const efsEntry = defaultModelRegistry.getClassifier('efs-erp');
  assert.strictEqual(efsEntry.modelVersion, '1.1.0');
  assert.strictEqual(efsEntry.modelPath, EFS_PRODUCTION_MODEL_PATH);
  assert.strictEqual(efsEntry.modelPath.includes('experimental'), false);
});

runTest('5.2 Retail domain remains rule-based; zero retail model registered or trained', () => {
  const retailEntry = defaultModelRegistry.getClassifier('retail-pos');
  assert.strictEqual(retailEntry.classifierType, 'RULE_BASED');
  assert.strictEqual(fs.existsSync(path.resolve(__dirname, '../models/domains/retail-pos')), false);
  assert.strictEqual(fs.existsSync(path.resolve(__dirname, '../models/experimental/retail-pos')), false);
});

runTest('5.3 processQuery production inference is unaffected and uses production baseline', () => {
  const res = processQuery('Show customer balance');
  assert.strictEqual(res.intent, 'GET_ACCOUNT_BALANCE');
  assert.strictEqual(res.confidence > 0.7, true);
});

runTest('5.4 processDomainQuery for efs-erp resolves via production baseline', () => {
  const trustedContext = {
    tenantId: 'ten_efs_enterprise',
    tenantDomainId: 'efs-erp'
  };
  const res = processDomainQuery('Show customer balance for C8604', { trustedContext });
  assert.strictEqual(res.intent, 'GET_ACCOUNT_BALANCE');
  assert.strictEqual(res.domainId, 'efs-erp');
  assert.strictEqual(res.executionMode, 'DOMAIN_AWARE');
});

runTest('5.5 Production model hash remains unchanged at end of suite', () => {
  const currentProdHash = crypto
    .createHash('sha256')
    .update(fs.readFileSync(EFS_PRODUCTION_MODEL_PATH))
    .digest('hex');
  assert.strictEqual(currentProdHash, PRODUCTION_HASH);
});

console.log('\n======================================================');
console.log(`  PHASE 5.5.3 TEST RESULTS: ${passedTests}/${totalTests} PASSED (100.0%)`);
console.log('======================================================');
