/**
 * Phase 5.5.4 Comprehensive Test Suite
 * Multilingual Dataset Expansion and Classification Error Reduction
 */

'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const {
  validateDatasetRecords,
  DatasetRegistry,
  defaultDatasetRegistry,
  detectDuplicates,
  groupedSplit,
  createTrainingConfig,
  EFS_DOMAIN_PACK,
  EFS_PRODUCTION_MODEL_PATH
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

const DATASET_PATH = path.resolve(__dirname, '../datasets/domains/efs-erp/dataset.jsonl');
const RED_TEAM_PATH = path.resolve(__dirname, '../datasets/domains/efs-erp/red-team.jsonl');
const METADATA_PATH = path.resolve(__dirname, '../datasets/domains/efs-erp/dataset-metadata.json');
const PRODUCTION_MODEL_PATH = path.resolve(__dirname, '../models/intent-model.json');
const EXPERIMENTAL_MODEL_PATH = path.resolve(__dirname, '../models/experimental/efs-erp/1.2.0-exp1/intent-model.json');

const PRODUCTION_HASH = 'daf8e17e41df2af2542b9cfa64fd9504ca3539e1b4cdcd4b8e07189c8cbb0048';
const EXPERIMENTAL_HASH = '171e6cc10207d1e6a06bd81fa755d02226c074f2ca9d0fac034ae61dd93cf7ac';

console.log('======================================================');
console.log('  STARTING PHASE 5.5.4 DATASET EXPANSION TESTS');
console.log('======================================================');

const allDatasetRecords = fs.readFileSync(DATASET_PATH, 'utf8')
  .trim().split('\n').filter(Boolean).map(l => JSON.parse(l));

const allRedTeamRecords = fs.readFileSync(RED_TEAM_PATH, 'utf8')
  .trim().split('\n').filter(Boolean).map(l => JSON.parse(l));

const metadata = JSON.parse(fs.readFileSync(METADATA_PATH, 'utf8'));

// ---------------------------------------------------------------------------
// SUITE 1: Dataset Schema Validity & Record Integrity
// ---------------------------------------------------------------------------
console.log('\n--- 1. Dataset Schema Validity & Record Integrity ---');

runTest('1.1 Expanded dataset passes strict validation against EFS domain pack', () => {
  const valRes = validateDatasetRecords(allDatasetRecords, EFS_DOMAIN_PACK);
  assert.strictEqual(valRes.isValid, true);
  assert.strictEqual(valRes.errors.length, 0);
  assert.strictEqual(valRes.recordCount, 807);
});

runTest('1.2 Total record counts match metadata and phase requirements', () => {
  assert.strictEqual(allDatasetRecords.length, 807);
  assert.strictEqual(metadata.recordCount, 807);
  assert.strictEqual(metadata.redTeamCount, 105);
  assert.strictEqual(metadata.datasetVersion, '1.1.0');
});

runTest('1.3 Domain isolation invariant: every record belongs to efs-erp', () => {
  for (const r of allDatasetRecords) {
    assert.strictEqual(r.domainId, 'efs-erp');
    assert.strictEqual(['GET_ACCOUNT_BALANCE', 'GET_EMPLOYEE_SALES', 'GET_STOCK_LEVEL', 'OUT_OF_SCOPE'].includes(r.intent), true);
  }
});

// ---------------------------------------------------------------------------
// SUITE 2: Query Family & Template Family Integrity
// ---------------------------------------------------------------------------
console.log('\n--- 2. Query Family & Template Family Integrity ---');

const qFamilies = new Set(allDatasetRecords.map(r => r.queryFamilyId));
const tFamilies = new Set(allDatasetRecords.map(r => r.templateFamilyId));

runTest('2.1 Query family expansion targets achieved (352 unique query families)', () => {
  assert.strictEqual(qFamilies.size, 352);
  assert.strictEqual(qFamilies.size >= 300, true);
});

runTest('2.2 Template family expansion targets achieved (343 unique template families)', () => {
  assert.strictEqual(tFamilies.size, 343);
  assert.strictEqual(tFamilies.size >= 300, true);
});

runTest('2.3 Every record possesses valid non-empty family identifiers', () => {
  for (const r of allDatasetRecords) {
    assert.ok(r.queryFamilyId && typeof r.queryFamilyId === 'string' && r.queryFamilyId.length > 0);
    assert.ok(r.templateFamilyId && typeof r.templateFamilyId === 'string' && r.templateFamilyId.length > 0);
  }
});

// ---------------------------------------------------------------------------
// SUITE 3: Multilingual Distribution & Error-Reduction Targets
// ---------------------------------------------------------------------------
console.log('\n--- 3. Multilingual Distribution & Error-Reduction Targets ---');

const langCounts = {};
const intentCounts = {};
for (const r of allDatasetRecords) {
  langCounts[r.language] = (langCounts[r.language] || 0) + 1;
  intentCounts[r.intent] = (intentCounts[r.intent] || 0) + 1;
}

runTest('3.1 Mixed-language severe gaps resolved (Tanglish+English >= 30, Tamil+English >= 30)', () => {
  assert.strictEqual(langCounts.MIXED_TANGLISH_ENGLISH >= 30, true, `MIXED_TANGLISH_ENGLISH was ${langCounts.MIXED_TANGLISH_ENGLISH}`);
  assert.strictEqual(langCounts.MIXED_TAMIL_ENGLISH >= 30, true, `MIXED_TAMIL_ENGLISH was ${langCounts.MIXED_TAMIL_ENGLISH}`);
  assert.strictEqual(langCounts.MIXED_TANGLISH_ENGLISH, 37);
  assert.strictEqual(langCounts.MIXED_TAMIL_ENGLISH, 36);
});

runTest('3.2 Tamil Unicode expansion coverage target met (>= 250 records)', () => {
  assert.strictEqual(langCounts.TAMIL_UNICODE >= 250, true);
  assert.strictEqual(langCounts.TAMIL_UNICODE, 270);
});

runTest('3.3 English and Tanglish coverage targets met (English >= 250, Tanglish >= 180)', () => {
  assert.strictEqual(langCounts.ENGLISH >= 250, true);
  assert.strictEqual(langCounts.ENGLISH, 264);
  assert.strictEqual(langCounts.TANGLISH >= 180, true);
  assert.strictEqual(langCounts.TANGLISH, 200);
});

runTest('3.4 Per-intent balanced expansion (each business intent >= 170 records)', () => {
  assert.strictEqual(intentCounts.GET_ACCOUNT_BALANCE >= 170, true);
  assert.strictEqual(intentCounts.GET_EMPLOYEE_SALES >= 170, true);
  assert.strictEqual(intentCounts.GET_STOCK_LEVEL >= 170, true);
  assert.strictEqual(intentCounts.OUT_OF_SCOPE >= 250, true);
});

// ---------------------------------------------------------------------------
// SUITE 4: Locked Test Set Immutability & Leakage Protection
// ---------------------------------------------------------------------------
console.log('\n--- 4. Locked Test Set Immutability & Leakage Protection ---');

// The first 557 records represent the Phase 5.5.3 dataset
const original557 = allDatasetRecords.slice(0, 557);
const expansion250 = allDatasetRecords.slice(557);

// Derive Phase 5.5.3 locked test set using original 557 records and seed 12345
const p553Split = groupedSplit(original557, { seed: 12345, trainRatio: 0.70, valRatio: 0.15, testRatio: 0.15 });
const lockedTestQueries = new Set(p553Split.testSet.map(r => r.query.toLowerCase().trim()));
const lockedTestFamilies = new Set(p553Split.testSet.map(r => r.queryFamilyId));

runTest('4.1 Locked test set from Phase 5.5.3 contains exactly 80 records and 15 families', () => {
  assert.strictEqual(p553Split.testSet.length, 80);
  assert.strictEqual(lockedTestQueries.size, 80);
  assert.strictEqual(lockedTestFamilies.size, 15);
});

runTest('4.2 Zero expansion queries collide with the 80 locked test queries', () => {
  for (const r of expansion250) {
    const q = r.query.toLowerCase().trim();
    assert.strictEqual(lockedTestQueries.has(q), false, `Expansion query collides with locked test set: ${r.query}`);
  }
});

runTest('4.3 Zero expansion records reuse the 15 locked test query families', () => {
  for (const r of expansion250) {
    assert.strictEqual(lockedTestFamilies.has(r.queryFamilyId), false, `Expansion record reuses locked test family: ${r.queryFamilyId}`);
  }
});

runTest('4.4 Expansion records contain zero duplicate queries', () => {
  const seen = new Set();
  for (const r of expansion250) {
    const q = r.query.toLowerCase().trim();
    assert.strictEqual(seen.has(q), false, `Duplicate query in expansion: ${r.query}`);
    seen.add(q);
  }
});

// ---------------------------------------------------------------------------
// SUITE 5: Red-Team Dataset Expansion & Domain Isolation
// ---------------------------------------------------------------------------
console.log('\n--- 5. Red-Team Dataset Expansion & Domain Isolation ---');

runTest('5.1 Red-team dataset contains at least 100 diverse unsupported examples (Task 10)', () => {
  assert.strictEqual(allRedTeamRecords.length >= 100, true);
  assert.strictEqual(allRedTeamRecords.length, 105);
});

runTest('5.2 Red-team dataset is multilingual across all required language groups', () => {
  const rtLangs = new Set(allRedTeamRecords.map(r => r.language));
  assert.strictEqual(rtLangs.has('ENGLISH'), true);
  assert.strictEqual(rtLangs.has('TAMIL_UNICODE'), true);
  assert.strictEqual(rtLangs.has('TANGLISH'), true);
  assert.strictEqual(rtLangs.has('MIXED_TANGLISH_ENGLISH'), true);
  assert.strictEqual(rtLangs.has('MIXED_TAMIL_ENGLISH'), true);
});

runTest('5.3 Zero newly added red-team queries exist in the dataset (Task 10 isolation)', () => {
  const datasetQueries = new Set(allDatasetRecords.map(r => r.query.toLowerCase().trim()));
  const newRedTeam = allRedTeamRecords.slice(12); // records 13-105 added in Phase 5.5.4
  assert.strictEqual(newRedTeam.length, 93);

  for (const r of newRedTeam) {
    const q = r.query.toLowerCase().trim();
    assert.strictEqual(datasetQueries.has(q), false, `New red-team query leaked into dataset: ${r.query}`);
  }
});

runTest('5.4 Every red-team record is classified as OUT_OF_SCOPE and source indicates red team', () => {
  for (const r of allRedTeamRecords) {
    assert.strictEqual(r.intent, 'OUT_OF_SCOPE');
    assert.strictEqual(r.domainId, 'efs-erp');
    assert.strictEqual(r.source.startsWith('RED_TEAM'), true);
  }
});

// ---------------------------------------------------------------------------
// SUITE 6: Dataset Registry & Training Pipeline Compatibility
// ---------------------------------------------------------------------------
console.log('\n--- 6. Dataset Registry & Training Pipeline Compatibility ---');

runTest('6.1 DatasetRegistry registers and reads expanded dataset cleanly', () => {
  const reg = new DatasetRegistry();
  const dsEntry = reg.registerDataset({
    domainId: 'efs-erp',
    datasetVersion: '1.1.0',
    datasetPath: DATASET_PATH,
    records: allDatasetRecords,
    domainPack: EFS_DOMAIN_PACK
  });

  assert.strictEqual(dsEntry.recordCount, 807);
  assert.strictEqual(dsEntry.domainId, 'efs-erp');
  assert.strictEqual(dsEntry.datasetVersion, '1.1.0');
});

runTest('6.2 createTrainingConfig validates default configuration without errors', () => {
  const cfg = createTrainingConfig();
  assert.strictEqual(cfg.epochs, 85);
  assert.strictEqual(cfg.learningRate, 0.35);
  assert.strictEqual(cfg.seed, 12345);
});

// ---------------------------------------------------------------------------
// SUITE 7: Invariants: Zero Model Modification & Zero Training
// ---------------------------------------------------------------------------
console.log('\n--- 7. Invariants: Zero Model Modification & Zero Training ---');

runTest('7.1 Production baseline model hash is byte-for-byte unchanged', () => {
  const prodHash = crypto
    .createHash('sha256')
    .update(fs.readFileSync(PRODUCTION_MODEL_PATH))
    .digest('hex');
  assert.strictEqual(prodHash, PRODUCTION_HASH);
});

runTest('7.2 Phase 5.5.3 experimental model hash is byte-for-byte unchanged', () => {
  const expHash = crypto
    .createHash('sha256')
    .update(fs.readFileSync(EXPERIMENTAL_MODEL_PATH))
    .digest('hex');
  assert.strictEqual(expHash, EXPERIMENTAL_HASH);
});

runTest('7.3 Retail domain remains 100% rule-based with zero Retail models', () => {
  const retailDomainDir = path.resolve(__dirname, '../models/domains/retail-pos');
  const retailExpDir = path.resolve(__dirname, '../models/experimental/retail-pos');
  assert.strictEqual(fs.existsSync(retailDomainDir), false);
  assert.strictEqual(fs.existsSync(retailExpDir), false);
});

console.log('\n======================================================');
console.log(`  PHASE 5.5.4 TEST RESULTS: ${passedTests}/${totalTests} PASSED (100.0%)`);
console.log('======================================================');

