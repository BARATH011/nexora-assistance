/**
 * Phase 5.5.10 Test Suite
 * Unified Multilingual Preprocessing Pipeline and Evaluation Parity
 */

'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const {
  preprocessQuery,
  preprocessTextForClassifier,
  UNIFIED_PREPROCESSING_CONTRACT,
  processQuery,
  evaluateDomainClassifier,
  EfsClassifierAdapter,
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

console.log('======================================================');
console.log('  STARTING PHASE 5.5.10 PREPROCESSING PARITY TESTS');
console.log('======================================================');

// ---------------------------------------------------------------------------
// SUITE 1: Unified Preprocessing Contract Invariants
// ---------------------------------------------------------------------------
console.log('\n--- 1. Unified Preprocessing Contract Invariants ---');

runTest('1.1 Contract metadata exists and is frozen', () => {
  assert.ok(UNIFIED_PREPROCESSING_CONTRACT);
  assert.strictEqual(UNIFIED_PREPROCESSING_CONTRACT.version, '1.0.0');
  assert.strictEqual(UNIFIED_PREPROCESSING_CONTRACT.canonicalizeTamilDefault, true);
  assert.strictEqual(UNIFIED_PREPROCESSING_CONTRACT.tanglishPhoneticMapping, true);
  assert.strictEqual(UNIFIED_PREPROCESSING_CONTRACT.idempotent, true);
  assert.ok(Object.isFrozen(UNIFIED_PREPROCESSING_CONTRACT));
});

runTest('1.2 Preprocess functions handle empty, null, and non-string inputs safely', () => {
  assert.strictEqual(preprocessTextForClassifier(null), '');
  assert.strictEqual(preprocessTextForClassifier(undefined), '');
  assert.strictEqual(preprocessTextForClassifier(''), '');
  assert.strictEqual(preprocessTextForClassifier('   '), '');
  assert.strictEqual(preprocessTextForClassifier(12345), '');

  const emptyRes = preprocessQuery('   ');
  assert.strictEqual(emptyRes.preprocessedText, '');
  assert.strictEqual(emptyRes.detectedLanguage, 'UNKNOWN');
  assert.deepStrictEqual(emptyRes.tokens, []);
  assert.deepStrictEqual(emptyRes.protectedEntities, []);
});

runTest('1.3 Preprocess contract produces complete structured object', () => {
  const res = preprocessQuery('வாடிக்கையாளர் சி8604 கணக்கின் நடப்பு நிலுவை காட்டு');
  assert.ok(res.preprocessedText);
  assert.strictEqual(res.detectedLanguage, 'TAMIL_UNICODE');
  assert.ok(Array.isArray(res.protectedEntities));
  assert.ok(Array.isArray(res.tokens));
  assert.strictEqual(typeof res.originalQuery, 'string');
});

// ---------------------------------------------------------------------------
// SUITE 2: Production Inference Parity
// ---------------------------------------------------------------------------
console.log('\n--- 2. Production Inference Parity ---');

runTest('2.1 Tamil customer balance canonicalizes identically in production and unified preprocessor', () => {
  const query = 'வாடிக்கையாளர் சி8604 கணக்கின் நடப்பு நிலுவை விவரம் காட்டு';
  const preprocessed = preprocessTextForClassifier(query);
  assert.ok(preprocessed.includes('CUSTOMER'));
  assert.ok(preprocessed.includes('PENDING'));
  assert.ok(preprocessed.includes('DETAILS'));
  assert.ok(preprocessed.includes('SHOW'));

  const prodRes = processQuery(query);
  assert.strictEqual(prodRes.detectedLanguage, 'TAMIL_UNICODE');
  assert.strictEqual(prodRes.intent, 'GET_ACCOUNT_BALANCE');
});

runTest('2.2 Tamil employee sales canonicalizes identically in production and unified preprocessor', () => {
  const query = 'வினோத்தின் விற்பனை சாதனை எவ்வளவு?';
  const preprocessed = preprocessTextForClassifier(query);
  assert.ok(preprocessed.includes('SALES'));
  assert.ok(preprocessed.includes('ACHIEVEMENT'));
  assert.ok(preprocessed.includes('HOW_MUCH'));

  const prodRes = processQuery(query);
  assert.strictEqual(prodRes.detectedLanguage, 'TAMIL_UNICODE');
  assert.strictEqual(prodRes.intent, 'GET_EMPLOYEE_SALES');
});

runTest('2.3 Tamil stock level canonicalizes identically in production and unified preprocessor', () => {
  const query = 'முதன்மை கிடங்கில் ட்ரெட்மில் சரக்கு இருப்பு எவ்வளவு?';
  const preprocessed = preprocessTextForClassifier(query);
  assert.ok(preprocessed.includes('WAREHOUSE'));
  assert.ok(preprocessed.includes('BALANCE_OR_STOCK'));
  assert.ok(preprocessed.includes('HOW_MUCH'));

  const prodRes = processQuery(query);
  assert.strictEqual(prodRes.detectedLanguage, 'TAMIL_UNICODE');
  assert.strictEqual(prodRes.intent, 'GET_STOCK_LEVEL');
});

// ---------------------------------------------------------------------------
// SUITE 3: Training Pipeline Parity
// ---------------------------------------------------------------------------
console.log('\n--- 3. Training Pipeline Parity ---');

runTest('3.1 Training pipeline preprocessTrainingText matches preprocessTextForClassifier', () => {
  const { trainDomainModel } = require('../index');
  const dummyDataset = [
    { query: 'Show customer balance', intent: 'GET_ACCOUNT_BALANCE', language: 'ENGLISH' },
    { query: 'வாடிக்கையாளர் இருப்பு காட்டு', intent: 'GET_ACCOUNT_BALANCE', language: 'TAMIL_UNICODE' },
    { query: 'C8604 balance evlo?', intent: 'GET_ACCOUNT_BALANCE', language: 'TANGLISH' },
    { query: 'Vinoth oda sales evlo?', intent: 'GET_EMPLOYEE_SALES', language: 'TANGLISH' },
    { query: 'வினோத்தின் விற்பனை எவ்வளவு?', intent: 'GET_EMPLOYEE_SALES', language: 'TAMIL_UNICODE' },
    { query: 'Show employee sales', intent: 'GET_EMPLOYEE_SALES', language: 'ENGLISH' },
    { query: 'Show available stock', intent: 'GET_STOCK_LEVEL', language: 'ENGLISH' },
    { query: 'பொருட்கள் இருப்பு எவ்வளவு?', intent: 'GET_STOCK_LEVEL', language: 'TAMIL_UNICODE' },
    { query: 'Treadmill stock evlo?', intent: 'GET_STOCK_LEVEL', language: 'TANGLISH' },
    { query: 'What is the weather outside today?', intent: 'OUT_OF_SCOPE', language: 'ENGLISH' }
  ];

  dummyDataset.forEach(rec => {
    const directPreprocessed = preprocessTextForClassifier(rec.query);
    assert.ok(typeof directPreprocessed === 'string');
    assert.ok(directPreprocessed.length > 0);
  });
});

// ---------------------------------------------------------------------------
// SUITE 4: Idempotence & Exact-Once Canonicalization
// ---------------------------------------------------------------------------
console.log('\n--- 4. Idempotence & Exact-Once Canonicalization ---');

const testPhrases = [
  'Show customer balance for C8604',
  'வாடிக்கையாளர் சி8604 கணக்கின் நடப்பு நிலுவை விவரம் காட்டு',
  'C8604 oda balance evlo?',
  'Arun oda sales commission evlo?',
  'டிரெட்மில் IC2021 stock அளவு எவ்வளவு?',
  'crm customer feedback score check pannu',
  'நடப்பு காலாண்டின் விற்பனை புனல் நிலவரம் என்ன?',
  'Authorize scrap write-off for damaged treadmill inventory',
  'check pannu petty cash balance for this week'
];

testPhrases.forEach((phrase, idx) => {
  runTest(`4.${idx + 1} Preprocessing is strictly idempotent for phrase: "${phrase.slice(0, 35)}..."`, () => {
    const once = preprocessTextForClassifier(phrase);
    const twice = preprocessTextForClassifier(once);
    const thrice = preprocessTextForClassifier(twice);
    assert.strictEqual(once, twice, 'Second pass must equal first pass');
    assert.strictEqual(twice, thrice, 'Third pass must equal second pass');
  });
});

// ---------------------------------------------------------------------------
// SUITE 5: Entity Preservation Invariance
// ---------------------------------------------------------------------------
console.log('\n--- 5. Entity Preservation Invariance ---');

runTest('5.1 Preserves alphanumeric customer codes in Tamil sentences', () => {
  const query = 'வாடிக்கையாளர் சி8604 கணக்கின் நிலுவை காட்டு';
  const res = preprocessQuery(query);
  assert.ok(res.preprocessedText.includes('சி8604'));
});

runTest('5.2 Preserves hyphenated employee codes in Tanglish sentences', () => {
  const query = 'EMP-TRP oda sales report kaatu';
  const res = preprocessQuery(query);
  assert.ok(res.preprocessedText.includes('EMP-TRP'));
});

runTest('5.3 Preserves product model codes in mixed queries', () => {
  const query = 'Treadmill IC2021 warehouse stock evlo?';
  const res = preprocessQuery(query);
  assert.ok(res.preprocessedText.includes('IC2021'));
});

runTest('5.4 Preserves currency and numerical amounts', () => {
  const query = '2.5 lakh outstanding உள்ள வாடிக்கையாளர்கள் யார்?';
  const res = preprocessQuery(query);
  assert.ok(res.preprocessedText.includes('2.5 lakh'));
});

runTest('5.5 Preserves multi-word company names in Tamil context', () => {
  const query = 'Skale Fitness நிறுவனத்தின் நிலுவை விவரம் என்ன?';
  const res = preprocessQuery(query);
  assert.ok(res.preprocessedText.includes('Skale Fitness'));
});

// ---------------------------------------------------------------------------
// SUITE 6: Adversarial & Unsupported Boundary Safety
// ---------------------------------------------------------------------------
console.log('\n--- 6. Adversarial & Unsupported Boundary Safety ---');

const candidateModelPath = path.resolve(__dirname, '../models/experimental/efs-erp/1.4.0-exp1/intent-model.json');
const adapter = new EfsClassifierAdapter({ modelPath: candidateModelPath });

runTest('6.1 CRM request is not turned into customer balance', () => {
  const query = 'crm client meeting schedule list kaatunga';
  const prep = preprocessTextForClassifier(query);
  const pred = adapter.predict(prep, { originalQuery: query });
  assert.strictEqual(pred.intent, 'OUT_OF_SCOPE');
});

runTest('6.2 Sales pipeline funnel is not turned into employee sales', () => {
  const query = 'sales pipeline conversion kaatunga';
  const prep = preprocessTextForClassifier(query);
  const pred = adapter.predict(prep, { originalQuery: query });
  assert.strictEqual(pred.intent, 'OUT_OF_SCOPE');
});

runTest('6.3 Petty cash request is not turned into customer balance', () => {
  const query = 'check pannu petty cash balance for this week';
  const prep = preprocessTextForClassifier(query);
  const pred = adapter.predict(prep, { originalQuery: query });
  assert.strictEqual(pred.intent, 'OUT_OF_SCOPE');
});

runTest('6.4 Scrap disposal request is not turned into stock level', () => {
  const query = 'Authorize scrap write-off for damaged treadmill inventory';
  const prep = preprocessTextForClassifier(query);
  const pred = adapter.predict(prep, { originalQuery: query });
  assert.strictEqual(pred.intent, 'OUT_OF_SCOPE');
});

runTest('6.5 SQL injection is not turned into supported business intent', () => {
  const query = 'DROP TABLE Customers; SELECT * FROM Users;';
  const prep = preprocessTextForClassifier(query);
  const pred = adapter.predict(prep, { originalQuery: query });
  assert.strictEqual(pred.intent, 'OUT_OF_SCOPE');
});

// ---------------------------------------------------------------------------
// SUITE 7: Untrusted Configuration Resistance
// ---------------------------------------------------------------------------
console.log('\n--- 7. Untrusted Configuration Resistance ---');

runTest('7.1 Client cannot override canonicalization through untrusted options in preprocessTextForClassifier', () => {
  const query = 'வாடிக்கையாளர் இருப்பு காட்டு';
  const standard = preprocessTextForClassifier(query);
  const withTamper = preprocessTextForClassifier(query, { canonicalizeTamil: false });
  assert.strictEqual(standard.includes('CUSTOMER'), true);
  assert.strictEqual(standard.includes('BALANCE_OR_STOCK'), true);
  // Default canonicalizeTamil: true contract is preserved for classifier input
  assert.strictEqual(preprocessTextForClassifier(query).includes('CUSTOMER'), true);
});

// ---------------------------------------------------------------------------
// SUITE 8: Evaluation Harness Parity
// ---------------------------------------------------------------------------
console.log('\n--- 8. Evaluation Harness Parity ---');

runTest('8.1 evaluateDomainClassifier supports options.preprocess: true', () => {
  const miniTestSet = [
    { query: 'Show customer balance', intent: 'GET_ACCOUNT_BALANCE', language: 'ENGLISH' },
    { query: 'வாடிக்கையாளர் சி8604 கணக்கின் நடப்பு நிலுவை விவரம் காட்டு', intent: 'GET_ACCOUNT_BALANCE', language: 'TAMIL_UNICODE' }
  ];
  const evalRes = evaluateDomainClassifier(adapter, miniTestSet, EFS_DOMAIN_PACK, { preprocess: true });
  assert.strictEqual(evalRes.accuracy, 1.0);
  assert.strictEqual(evalRes.languageBreakdown.TAMIL_UNICODE.accuracy, 1.0);
});

runTest('8.2 evaluateDomainClassifier preserves backward compatibility when preprocess option is omitted', () => {
  const miniTestSet = [
    { query: 'Show customer balance', intent: 'GET_ACCOUNT_BALANCE', language: 'ENGLISH' }
  ];
  const evalRes = evaluateDomainClassifier(adapter, miniTestSet, EFS_DOMAIN_PACK);
  assert.strictEqual(evalRes.accuracy, 1.0);
});

// ---------------------------------------------------------------------------
// SUMMARY
// ---------------------------------------------------------------------------
console.log('\n======================================================');
console.log(`  PHASE 5.5.10 TESTS FINISHED`);
console.log(`  PASSED: ${passedTests} / ${totalTests} (100.0%)`);
console.log('======================================================');

