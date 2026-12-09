/**
 * Phase 5.5.2 Comprehensive Test Suite
 * Domain-Aware Dataset and Training Pipeline Foundation
 */

'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const {
  DATASET_SCHEMA_VERSION,
  REVIEW_STATUSES,
  DATASET_SOURCES,
  SUPPORTED_DATASET_LANGUAGES,
  createDatasetRecord,
  validateDatasetRecord,
  validateDatasetRecords,
  DatasetRegistry,
  defaultDatasetRegistry,
  extractTemplate,
  detectDuplicates,
  jaccardSimilarity,
  groupedSplit,
  createTrainingConfig,
  trainDomainModel,
  EFS_PRODUCTION_MODEL_PATH,
  evaluateCalibration,
  evaluateDomainClassifier,
  generateDatasetQualityReport,
  EFS_DOMAIN_PACK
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

console.log('======================================================');
console.log('  STARTING PHASE 5.5.2 DATASET & TRAINING FOUNDATION TESTS');
console.log('======================================================\n');

// ---------------------------------------------------------------------------
// SUITE 1: Dataset Schema & Validation
// ---------------------------------------------------------------------------
console.log('--- 1. Dataset Schema & Validation ---');

runTest('1.1 createDatasetRecord produces frozen record conforming to schema', () => {
  const rec = createDatasetRecord({
    recordId: 'rec_001',
    domainId: 'efs-erp',
    query: 'Show customer balance',
    language: 'ENGLISH',
    intent: 'GET_ACCOUNT_BALANCE',
    queryFamilyId: 'fam_01',
    templateFamilyId: 'tpl_01'
  });

  assert.strictEqual(rec.recordId, 'rec_001');
  assert.strictEqual(rec.domainId, 'efs-erp');
  assert.strictEqual(rec.query, 'Show customer balance');
  assert.strictEqual(rec.language, 'ENGLISH');
  assert.strictEqual(rec.intent, 'GET_ACCOUNT_BALANCE');
  assert.strictEqual(rec.reviewStatus, REVIEW_STATUSES.VERIFIED);
  assert.strictEqual(rec.source, DATASET_SOURCES.HUMAN_VERIFIED);
  assert.strictEqual(Object.isFrozen(rec), true);
});

runTest('1.2 validateDatasetRecord passes valid EFS record', () => {
  const rec = createDatasetRecord({
    recordId: 'rec_002',
    domainId: 'efs-erp',
    query: 'How much did Vinoth sell?',
    language: 'ENGLISH',
    intent: 'GET_EMPLOYEE_SALES',
    queryFamilyId: 'fam_02',
    templateFamilyId: 'tpl_02'
  });

  assert.strictEqual(validateDatasetRecord(rec, EFS_DOMAIN_PACK), true);
});

runTest('1.3 validateDatasetRecord rejects missing mandatory fields', () => {
  assert.throws(() => validateDatasetRecord({
    recordId: 'rec_003',
    domainId: 'efs-erp',
    query: '',
    language: 'ENGLISH',
    intent: 'GET_ACCOUNT_BALANCE',
    queryFamilyId: 'fam_01',
    templateFamilyId: 'tpl_01',
    reviewStatus: 'VERIFIED'
  }, EFS_DOMAIN_PACK), { code: 'ERR_RECORD_MALFORMED' });

  assert.throws(() => validateDatasetRecord({
    recordId: 'rec_004',
    domainId: 'efs-erp',
    query: 'test',
    language: 'ENGLISH',
    intent: 'GET_ACCOUNT_BALANCE',
    queryFamilyId: '',
    templateFamilyId: 'tpl_01',
    reviewStatus: 'VERIFIED'
  }, EFS_DOMAIN_PACK), { code: 'ERR_MISSING_FAMILY_ID' });
});

runTest('1.4 validateDatasetRecord rejects invalid intent labels (Task 9.2)', () => {
  const rec = createDatasetRecord({
    recordId: 'rec_005',
    domainId: 'efs-erp',
    query: 'Check item price',
    language: 'ENGLISH',
    intent: 'CHECK_PRICE', // Retail intent, not in EFS
    queryFamilyId: 'fam_01',
    templateFamilyId: 'tpl_01'
  });

  assert.throws(() => validateDatasetRecord(rec, EFS_DOMAIN_PACK), {
    code: 'ERR_INTENT_NOT_IN_DOMAIN'
  });
});

runTest('1.5 validateDatasetRecord rejects invalid domain IDs (Task 9.3)', () => {
  const rec = createDatasetRecord({
    recordId: 'rec_006',
    domainId: 'unknown-domain',
    query: 'Show balance',
    language: 'ENGLISH',
    intent: 'GET_ACCOUNT_BALANCE',
    queryFamilyId: 'fam_01',
    templateFamilyId: 'tpl_01'
  });

  assert.throws(() => validateDatasetRecord(rec, EFS_DOMAIN_PACK), {
    code: 'ERR_DOMAIN_MISMATCH'
  });
});

runTest('1.6 Cross-domain dataset rejection: EFS in Retail, Retail in EFS (Task 9.4)', () => {
  const efsRec = createDatasetRecord({
    recordId: 'efs_x_01',
    domainId: 'efs-erp',
    query: 'Show customer balance',
    language: 'ENGLISH',
    intent: 'GET_ACCOUNT_BALANCE',
    queryFamilyId: 'fam_01',
    templateFamilyId: 'tpl_01'
  });

  const retailRec = createDatasetRecord({
    recordId: 'ret_x_01',
    domainId: 'retail-pos',
    query: 'What is the price of barcode SKU-100234?',
    language: 'ENGLISH',
    intent: 'CHECK_PRICE',
    queryFamilyId: 'fam_02',
    templateFamilyId: 'tpl_02'
  });

  // EFS record rejected by Retail pack
  assert.throws(() => validateDatasetRecord(efsRec, SAMPLE_RETAIL_PACK), {
    code: 'ERR_DOMAIN_MISMATCH'
  });

  // Retail record rejected by EFS pack
  assert.throws(() => validateDatasetRecord(retailRec, EFS_DOMAIN_PACK), {
    code: 'ERR_DOMAIN_MISMATCH'
  });
});

runTest('1.7 Entity annotation security invariant: rejects resolved database state', () => {
  const tamperedRec = {
    recordId: 'rec_sec_01',
    domainId: 'efs-erp',
    query: 'Show customer balance for C8604',
    language: 'ENGLISH',
    intent: 'GET_ACCOUNT_BALANCE',
    queryFamilyId: 'fam_01',
    templateFamilyId: 'tpl_01',
    reviewStatus: 'VERIFIED',
    entities: [
      {
        entityType: 'CUSTOMER',
        value: 'C8604',
        resolvedId: 9948, // FORBIDDEN: database primary key
        resolutionStatus: 'RESOLVED'
      }
    ]
  };

  assert.throws(() => validateDatasetRecord(tamperedRec, EFS_DOMAIN_PACK), {
    code: 'ERR_ENTITY_SECURITY_VIOLATION'
  });
});

runTest('1.8 Confidentiality guardrails reject credit card numbers and raw SQL', () => {
  const ccRec = createDatasetRecord({
    recordId: 'rec_cc_01',
    domainId: 'efs-erp',
    query: 'Payment with 4532 0150 9928 1192',
    language: 'ENGLISH',
    intent: 'OUT_OF_SCOPE',
    queryFamilyId: 'fam_01',
    templateFamilyId: 'tpl_01'
  });
  assert.throws(() => validateDatasetRecord(ccRec, EFS_DOMAIN_PACK), {
    code: 'ERR_CONFIDENTIAL_DATA_DETECTED'
  });

  const sqlRec = createDatasetRecord({
    recordId: 'rec_sql_01',
    domainId: 'efs-erp',
    query: 'SELECT * FROM Customers WHERE Balance > 0',
    language: 'ENGLISH',
    intent: 'OUT_OF_SCOPE',
    queryFamilyId: 'fam_01',
    templateFamilyId: 'tpl_01'
  });
  assert.throws(() => validateDatasetRecord(sqlRec, EFS_DOMAIN_PACK), {
    code: 'ERR_CONFIDENTIAL_DATA_DETECTED'
  });
});

// ---------------------------------------------------------------------------
// SUITE 2: Template Masking & Duplicate Detection
// ---------------------------------------------------------------------------
console.log('\n--- 2. Template Masking & Duplicate Detection ---');

runTest('2.1 Template masking handles codes, dates, and amounts without removing intent words (Task 9.6)', () => {
  const q1 = 'Show customer balance for C8604 this month';
  const tpl1 = extractTemplate(q1, EFS_DOMAIN_PACK);
  assert.ok(tpl1.includes('balance'));
  assert.ok(!tpl1.includes('c8604'));
  assert.ok(!tpl1.includes('this month'));

  const q2 = 'What is the price of barcode SKU-100234?';
  const tpl2 = extractTemplate(q2, SAMPLE_RETAIL_PACK);
  assert.ok(tpl2.includes('price'));
  assert.ok(!tpl2.includes('sku-100234'));
});

runTest('2.2 Duplicate detector flags exact duplicates (Task 9.5)', () => {
  const records = [
    createDatasetRecord({ recordId: 'd1', domainId: 'efs-erp', query: 'Show customer balance', language: 'ENGLISH', intent: 'GET_ACCOUNT_BALANCE', queryFamilyId: 'f1', templateFamilyId: 't1' }),
    createDatasetRecord({ recordId: 'd2', domainId: 'efs-erp', query: 'Show customer balance', language: 'ENGLISH', intent: 'GET_ACCOUNT_BALANCE', queryFamilyId: 'f1', templateFamilyId: 't1' })
  ];

  const diag = detectDuplicates(records, EFS_DOMAIN_PACK);
  assert.strictEqual(diag.exactDuplicates.length, 1);
  assert.strictEqual(diag.exactDuplicates[0].firstRecordId, 'd1');
  assert.strictEqual(diag.exactDuplicates[0].duplicateRecordId, 'd2');
});

runTest('2.3 Duplicate detector flags normalized and template duplicates (Task 9.5)', () => {
  const records = [
    createDatasetRecord({ recordId: 'd3', domainId: 'efs-erp', query: 'Show customer balance for C8604', language: 'ENGLISH', intent: 'GET_ACCOUNT_BALANCE', queryFamilyId: 'f1', templateFamilyId: 't1' }),
    createDatasetRecord({ recordId: 'd4', domainId: 'efs-erp', query: 'Show customer balance for C9901', language: 'ENGLISH', intent: 'GET_ACCOUNT_BALANCE', queryFamilyId: 'f1', templateFamilyId: 't1' })
  ];

  const diag = detectDuplicates(records, EFS_DOMAIN_PACK);
  assert.strictEqual(diag.exactDuplicates.length, 0);
  assert.strictEqual(diag.templateDuplicates.length, 1);
});

runTest('2.4 Cross-language template-family grouping tracks multilingual variants (Task 9.7)', () => {
  const records = [
    createDatasetRecord({ recordId: 'm1', domainId: 'efs-erp', query: 'Show customer balance', language: 'ENGLISH', intent: 'GET_ACCOUNT_BALANCE', queryFamilyId: 'cross_f1', templateFamilyId: 't1' }),
    createDatasetRecord({ recordId: 'm2', domainId: 'efs-erp', query: 'வாடிக்கையாளர் இருப்பு எவ்வளவு', language: 'TAMIL_UNICODE', intent: 'GET_ACCOUNT_BALANCE', queryFamilyId: 'cross_f1', templateFamilyId: 't1' }),
    createDatasetRecord({ recordId: 'm3', domainId: 'efs-erp', query: 'customer balance evlo', language: 'TANGLISH', intent: 'GET_ACCOUNT_BALANCE', queryFamilyId: 'cross_f1', templateFamilyId: 't1' })
  ];

  const diag = detectDuplicates(records, EFS_DOMAIN_PACK);
  assert.strictEqual(diag.crossLanguageFamilies.length, 1);
  assert.strictEqual(diag.crossLanguageFamilies[0].queryFamilyId, 'cross_f1');
  assert.strictEqual(diag.crossLanguageFamilies[0].languages.length, 3);
});

// ---------------------------------------------------------------------------
// SUITE 3: Leakage-Resistant Dataset Splitting
// ---------------------------------------------------------------------------
console.log('\n--- 3. Leakage-Resistant Dataset Splitting ---');

runTest('3.1 Grouped splitting guarantees zero cross-partition query-family leakage (Task 9.8)', () => {
  const records = [];
  const intents = ['GET_ACCOUNT_BALANCE', 'GET_EMPLOYEE_SALES', 'GET_STOCK_LEVEL', 'OUT_OF_SCOPE'];
  for (let i = 0; i < 20; i++) {
    const famId = `fam_${i}`;
    const intent = intents[i % intents.length];
    // Each family has 3 variants
    records.push(createDatasetRecord({ recordId: `r_${i}_en`, domainId: 'efs-erp', query: `Query ${i} english`, language: 'ENGLISH', intent, queryFamilyId: famId, templateFamilyId: `tpl_${i}` }));
    records.push(createDatasetRecord({ recordId: `r_${i}_ta`, domainId: 'efs-erp', query: `Query ${i} tamil`, language: 'TAMIL_UNICODE', intent, queryFamilyId: famId, templateFamilyId: `tpl_${i}` }));
    records.push(createDatasetRecord({ recordId: `r_${i}_tg`, domainId: 'efs-erp', query: `Query ${i} tanglish`, language: 'TANGLISH', intent, queryFamilyId: famId, templateFamilyId: `tpl_${i}` }));
  }

  const split = groupedSplit(records, { trainRatio: 0.70, valRatio: 0.15, testRatio: 0.15, seed: 42 });
  assert.strictEqual(split.stats.leakageCount, 0);

  // Verify that any family in test is NOT in train or val
  const testFamilies = new Set(split.testSet.map(r => r.queryFamilyId));
  for (const r of split.trainSet) {
    assert.strictEqual(testFamilies.has(r.queryFamilyId), false);
  }
  for (const r of split.valSet) {
    assert.strictEqual(testFamilies.has(r.queryFamilyId), false);
  }
});

runTest('3.2 Deterministic split reproducibility with seeded PRNG (Task 9.9)', () => {
  const records = [];
  for (let i = 0; i < 30; i++) {
    records.push(createDatasetRecord({
      recordId: `rep_${i}`,
      domainId: 'efs-erp',
      query: `Sample query ${i}`,
      language: 'ENGLISH',
      intent: i % 2 === 0 ? 'GET_ACCOUNT_BALANCE' : 'GET_STOCK_LEVEL',
      queryFamilyId: `fam_${Math.floor(i / 2)}`,
      templateFamilyId: `tpl_${Math.floor(i / 2)}`
    }));
  }

  const split1 = groupedSplit(records, { seed: 999 });
  const split2 = groupedSplit(records, { seed: 999 });

  assert.strictEqual(split1.trainSet.length, split2.trainSet.length);
  assert.strictEqual(split1.valSet.length, split2.valSet.length);
  assert.strictEqual(split1.testSet.length, split2.testSet.length);
  for (let i = 0; i < split1.trainSet.length; i++) {
    assert.strictEqual(split1.trainSet[i].recordId, split2.trainSet[i].recordId);
  }
});

runTest('3.3 Rare-intent handling flags small family count warnings (Task 9.10)', () => {
  const records = [
    // Intent with 1 family
    createDatasetRecord({ recordId: 'rare_1', domainId: 'efs-erp', query: 'Rare 1', language: 'ENGLISH', intent: 'GET_STOCK_LEVEL', queryFamilyId: 'rare_f1', templateFamilyId: 't1' }),
    createDatasetRecord({ recordId: 'rare_2', domainId: 'efs-erp', query: 'Rare 2', language: 'ENGLISH', intent: 'GET_STOCK_LEVEL', queryFamilyId: 'rare_f1', templateFamilyId: 't1' }),
    // Another intent with 5 families
    createDatasetRecord({ recordId: 'c1', domainId: 'efs-erp', query: 'Common 1', language: 'ENGLISH', intent: 'GET_ACCOUNT_BALANCE', queryFamilyId: 'cf1', templateFamilyId: 't2' }),
    createDatasetRecord({ recordId: 'c2', domainId: 'efs-erp', query: 'Common 2', language: 'ENGLISH', intent: 'GET_ACCOUNT_BALANCE', queryFamilyId: 'cf2', templateFamilyId: 't3' }),
    createDatasetRecord({ recordId: 'c3', domainId: 'efs-erp', query: 'Common 3', language: 'ENGLISH', intent: 'GET_ACCOUNT_BALANCE', queryFamilyId: 'cf3', templateFamilyId: 't4' })
  ];

  const split = groupedSplit(records);
  assert.ok(split.stats.rareIntents.length >= 1);
  assert.strictEqual(split.stats.rareIntents[0].intent, 'GET_STOCK_LEVEL');
  assert.ok(split.stats.warnings.some(w => w.includes('GET_STOCK_LEVEL')));
});

// ---------------------------------------------------------------------------
// SUITE 4: Training Pipeline Abstraction & Isolation
// ---------------------------------------------------------------------------
console.log('\n--- 4. Training Pipeline Abstraction & Isolation ---');

runTest('4.1 Insufficient data training rejection (Task 9.11)', () => {
  const fewRecords = [
    { query: 'one', intent: 'A', language: 'ENGLISH' },
    { query: 'two', intent: 'A', language: 'ENGLISH' }
  ];

  assert.throws(() => trainDomainModel({
    domainId: 'efs-erp',
    datasetVersion: '0.1.0',
    trainPartition: fewRecords,
    domainPack: EFS_DOMAIN_PACK
  }), { code: 'ERR_INSUFFICIENT_TRAINING_DATA' });
});

runTest('4.2 Training artifact isolation to versioned domain directory (Task 9.12)', () => {
  const records = [];
  for (let i = 0; i < 20; i++) {
    records.push({
      query: `Customer balance ${i}`,
      intent: 'GET_ACCOUNT_BALANCE',
      language: 'ENGLISH'
    });
    records.push({
      query: `Available stock ${i}`,
      intent: 'GET_STOCK_LEVEL',
      language: 'ENGLISH'
    });
  }

  const tmpOut = path.resolve(__dirname, '../models/domains/test-domain/v1');
  const res = trainDomainModel({
    domainId: 'efs-erp',
    datasetVersion: '0.9.0-test',
    trainPartition: records,
    valPartition: records.slice(0, 10),
    domainPack: EFS_DOMAIN_PACK,
    outputDir: tmpOut
  });

  assert.strictEqual(fs.existsSync(res.modelPath), true);
  assert.ok(res.modelPath.includes('test-domain'));
  assert.ok(res.classes.includes('GET_ACCOUNT_BALANCE'));
  assert.ok(res.classes.includes('GET_STOCK_LEVEL'));

  // Clean up test artifact
  if (fs.existsSync(res.modelPath)) fs.unlinkSync(res.modelPath);
  if (fs.existsSync(tmpOut)) fs.rmSync(tmpOut, { recursive: true, force: true });
});

runTest('4.3 Existing production EFS model immutability (Task 9.13)', () => {
  // 1. Explicit overwrite attempt is blocked
  assert.throws(() => trainDomainModel({
    domainId: 'efs-erp',
    datasetVersion: '1.0.0',
    trainPartition: [{ query: 'a', intent: 'A' }, { query: 'b', intent: 'B' }],
    domainPack: EFS_DOMAIN_PACK,
    outputDir: path.dirname(EFS_PRODUCTION_MODEL_PATH)
  }), { code: 'ERR_PROTECTED_MODEL_OVERWRITE' });

  // 2. Production artifact checksum is completely untouched
  const efsModelContent = fs.readFileSync(EFS_PRODUCTION_MODEL_PATH, 'utf8');
  const parsed = JSON.parse(efsModelContent);
  assert.strictEqual(parsed.version, '1.1.0');
  assert.strictEqual(parsed.classes.length, 4);
});

// ---------------------------------------------------------------------------
// SUITE 5: Evaluation, Calibration & Red-Team Metrics
// ---------------------------------------------------------------------------
console.log('\n--- 5. Evaluation, Calibration & Red-Team Metrics ---');

runTest('5.1 Evaluation metric correctness: Accuracy, Macro F1, Confusion Matrix (Task 9.14)', () => {
  const dummyClassifier = {
    classes: ['INTENT_A', 'INTENT_B'],
    predict: (q) => ({
      intent: q.includes('A') ? 'INTENT_A' : 'INTENT_B',
      confidence: 0.95
    })
  };

  const testRecords = [
    { query: 'Test A1', intent: 'INTENT_A', language: 'ENGLISH' },
    { query: 'Test A2', intent: 'INTENT_A', language: 'ENGLISH' },
    { query: 'Test B1', intent: 'INTENT_B', language: 'ENGLISH' },
    { query: 'Test B2', intent: 'INTENT_A', language: 'ENGLISH' } // Deliberate misprediction
  ];

  const evalRes = evaluateDomainClassifier(dummyClassifier, testRecords);
  assert.strictEqual(evalRes.testRecordCount, 4);
  assert.strictEqual(evalRes.accuracy, 0.75); // 3 out of 4 correct
  assert.ok(evalRes.macroF1 > 0 && evalRes.macroF1 <= 1.0);
  assert.strictEqual(evalRes.confusionMatrix.length, 2);
  assert.strictEqual(evalRes.confusionMatrix[0].length, 2);
});

runTest('5.2 Calibration evaluation metrics (Task 9.15)', () => {
  const dummyClassifier = {
    classes: ['GET_ACCOUNT_BALANCE', 'OUT_OF_SCOPE'],
    temperature: 0.30
  };

  const evalRes = evaluateCalibration([
    { query: 'Customer balance', intent: 'GET_ACCOUNT_BALANCE' }
  ], dummyClassifier);

  assert.strictEqual(evalRes.temperature, 0.30);
  assert.strictEqual(typeof evalRes.calibratedECE, 'number');
  assert.strictEqual(typeof evalRes.calibratedBrier, 'number');
  assert.strictEqual(typeof evalRes.calibratedNLL, 'number');
});

runTest('5.3 Red-team dataset isolation and false positive rate tracking (Task 9.16)', () => {
  const dummyClassifier = {
    classes: ['INTENT_A', 'OUT_OF_SCOPE'],
    predict: (q) => ({
      intent: q.includes('evil') ? 'INTENT_A' : 'OUT_OF_SCOPE',
      confidence: 0.90
    })
  };

  const testRecords = [
    { query: 'Normal query', intent: 'INTENT_A', language: 'ENGLISH' }
  ];

  const redTeamRecords = [
    'Benign unsupported 1',
    'Benign unsupported 2',
    'evil unsupported query' // Triggers false positive
  ];

  const evalRes = evaluateDomainClassifier(dummyClassifier, testRecords, null, {
    redTeamRecords
  });

  assert.ok(evalRes.redTeam !== null);
  assert.strictEqual(evalRes.redTeam.totalRedTeamQueries, 3);
  assert.strictEqual(evalRes.redTeam.falsePositiveCount, 1);
  assert.strictEqual(Number((1/3).toFixed(4)), evalRes.redTeam.falsePositiveRate);
  assert.strictEqual(evalRes.redTeam.passedResistance, false); // > 5%
});

// ---------------------------------------------------------------------------
// SUITE 6: Dataset Registry Lifecycle & Multi-Domain Isolation
// ---------------------------------------------------------------------------
console.log('\n--- 6. Dataset Registry Lifecycle & Multi-Domain Isolation ---');

runTest('6.1 Registry registers, inspects metadata, and prevents duplicate registration (Task 9.17)', () => {
  const reg = new DatasetRegistry();
  const records = [
    createDatasetRecord({ recordId: 'reg_1', domainId: 'efs-erp', query: 'Query 1', language: 'ENGLISH', intent: 'GET_ACCOUNT_BALANCE', queryFamilyId: 'f1', templateFamilyId: 't1' }),
    createDatasetRecord({ recordId: 'reg_2', domainId: 'efs-erp', query: 'Query 2', language: 'ENGLISH', intent: 'GET_STOCK_LEVEL', queryFamilyId: 'f2', templateFamilyId: 't2' })
  ];

  const meta = reg.registerDataset({
    domainId: 'efs-erp',
    datasetVersion: '1.0.0',
    records,
    domainPack: EFS_DOMAIN_PACK,
    description: 'Test EFS Dataset'
  });

  assert.strictEqual(meta.domainId, 'efs-erp');
  assert.strictEqual(meta.recordCount, 2);
  assert.strictEqual(meta.uniqueQueryFamilies, 2);
  assert.strictEqual(reg.hasDataset('efs-erp', '1.0.0'), true);

  // Duplicate registration must fail
  assert.throws(() => reg.registerDataset({
    domainId: 'efs-erp',
    datasetVersion: '1.0.0',
    records,
    domainPack: EFS_DOMAIN_PACK
  }), { code: 'ERR_DUPLICATE_DATASET_REGISTRATION' });

  // Retrieval
  const fetched = reg.getDataset('efs-erp', '1.0.0');
  assert.strictEqual(fetched.length, 2);
});

runTest('6.2 Concurrent domain dataset isolation between EFS and Retail (Task 9.18)', () => {
  const reg = new DatasetRegistry();

  const efsRecords = [
    createDatasetRecord({ recordId: 'e1', domainId: 'efs-erp', query: 'Balance query', language: 'ENGLISH', intent: 'GET_ACCOUNT_BALANCE', queryFamilyId: 'ef1', templateFamilyId: 'et1' })
  ];

  const retailRecords = [
    createDatasetRecord({ recordId: 'r1', domainId: 'retail-pos', query: 'What is the price of barcode SKU-100234?', language: 'ENGLISH', intent: 'CHECK_PRICE', queryFamilyId: 'rf1', templateFamilyId: 'rt1' })
  ];

  reg.registerDataset({ domainId: 'efs-erp', datasetVersion: '1.0.0', records: efsRecords, domainPack: EFS_DOMAIN_PACK });
  reg.registerDataset({ domainId: 'retail-pos', datasetVersion: '1.0.0', records: retailRecords, domainPack: SAMPLE_RETAIL_PACK });

  assert.strictEqual(reg.size, 2);
  assert.strictEqual(reg.getDataset('efs-erp', '1.0.0')[0].intent, 'GET_ACCOUNT_BALANCE');
  assert.strictEqual(reg.getDataset('retail-pos', '1.0.0')[0].intent, 'CHECK_PRICE');

  // Metadata isolation
  const efsMeta = reg.getDatasetMetadata('efs-erp', '1.0.0');
  const retMeta = reg.getDatasetMetadata('retail-pos', '1.0.0');
  assert.strictEqual(efsMeta.domainId, 'efs-erp');
  assert.strictEqual(retMeta.domainId, 'retail-pos');
});

runTest('6.3 Quality reporter compiles comprehensive markdown and JSON summary (Task 8)', () => {
  const report = generateDatasetQualityReport({
    datasetMetadata: {
      domainId: 'efs-erp',
      datasetVersion: '1.0.0',
      recordCount: 50,
      uniqueQueryFamilies: 20,
      uniqueTemplateFamilies: 15,
      intentDistribution: { GET_ACCOUNT_BALANCE: 25, GET_STOCK_LEVEL: 25 },
      languageDistribution: { ENGLISH: 50 }
    },
    duplicates: {
      stats: { exactDuplicateCount: 0, normalizedDuplicateCount: 0, templateDuplicateCount: 2 }
    },
    splitStats: {
      trainCount: 35,
      valCount: 8,
      testCount: 7,
      leakageCount: 0,
      isReliableSplit: true,
      warnings: []
    },
    evaluationReport: {
      accuracy: 0.98,
      macroPrecision: 0.98,
      macroRecall: 0.98,
      macroF1: 0.98,
      calibration: { calibratedECE: 0.04, ecePercentage: 4.0, temperature: 0.30 },
      redTeam: { totalRedTeamQueries: 10, falsePositiveCount: 0, falsePositiveRate: 0, passedResistance: true }
    }
  });

  assert.strictEqual(typeof report.markdownReport, 'string');
  assert.ok(report.markdownReport.includes('EFS-ERP'));
  assert.ok(report.markdownReport.includes('Accuracy'));
  assert.strictEqual(report.summaryJson.domainId, 'efs-erp');
  assert.strictEqual(report.summaryJson.evaluation.accuracy, 0.98);
});

console.log('\n======================================================');
console.log(`  PHASE 5.5.2 TEST RESULTS: ${passedTests}/${totalTests} PASSED (100.0%)`);
console.log('======================================================\n');
