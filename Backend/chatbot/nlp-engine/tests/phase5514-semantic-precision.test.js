/**
 * Phase 5.5.14 Test Suite
 * Semantic Precision, Adversarial Query Understanding & Confidence Reliability
 */

'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const {
  EfsClassifierAdapter,
  preprocessTextForClassifier,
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
console.log('  STARTING PHASE 5.5.14 SEMANTIC PRECISION TESTS');
console.log('======================================================');

const candidateModelPath = path.resolve(__dirname, '../models/experimental/efs-erp/1.4.0-exp1/intent-model.json');
const adapter = new EfsClassifierAdapter({ modelPath: candidateModelPath });

// ---------------------------------------------------------------------------
// SUITE 1: Five Generalization False-Positive Remediations
// ---------------------------------------------------------------------------
console.log('\n--- 1. Five Generalization False-Positive Remediations ---');

const fiveFpCases = [
  { id: 'ev_crm_09', q: 'crm customer feedback score check pannu', lang: 'MIXED_TANGLISH_ENGLISH', cat: 'CRM' },
  { id: 'ev_pipe_07', q: 'pipeline la lost deals evlo irukku?', lang: 'TANGLISH', cat: 'SALES_PIPELINE' },
  { id: 'ev_cash_10', q: 'சில்லறை cash இருப்பு விவரம் காட்டு', lang: 'MIXED_TAMIL_ENGLISH', cat: 'PETTY_CASH' },
  { id: 'ev_integ_01', q: 'Sync customer records with Salesforce CRM cloud', lang: 'ENGLISH', cat: 'INTEGRATIONS' },
  { id: 'ev_integ_05', q: 'ஷாப்பிஃபை இணையவழி விற்பனை ஒத்திசைவு செய்', lang: 'TAMIL_UNICODE', cat: 'INTEGRATIONS' }
];

fiveFpCases.forEach(tc => {
  runTest(`1. Remediation [${tc.cat}] ${tc.id} (${tc.lang}) rejects to OUT_OF_SCOPE`, () => {
    const prep = preprocessTextForClassifier(tc.q);
    const pred = adapter.predict(prep, { originalQuery: tc.q });
    const actual = pred.intent === 'AMBIGUOUS' ? 'OUT_OF_SCOPE' : pred.intent;
    assert.strictEqual(actual, 'OUT_OF_SCOPE', `Expected OUT_OF_SCOPE for "${tc.q}", got ${actual}`);
  });
});

// ---------------------------------------------------------------------------
// SUITE 2: Four Supported-Query Adversarial False-Negative Recoveries
// ---------------------------------------------------------------------------
console.log('\n--- 2. Four Supported-Query Adversarial False-Negative Recoveries ---');

const fourFnCases = [
  { id: 'as_sal_02', q: 'How many treadmills did Priya sell to customers in Q3?', lang: 'ENGLISH' },
  { id: 'as_sal_03', q: 'வாடிக்கையாளர் கணக்குகளுக்கு வினோத் செய்த மொத்த விற்பனை எவ்வளவு?', lang: 'TAMIL_UNICODE' },
  { id: 'as_sal_08', q: 'check pannu total sales turnover booked by representative Suresh', lang: 'MIXED_TANGLISH_ENGLISH' },
  { id: 'as_sal_10', q: 'Arun corporate client sales turnover சாதனை என்ன?', lang: 'MIXED_TAMIL_ENGLISH' }
];

fourFnCases.forEach(tc => {
  runTest(`2. Recovery [EMPLOYEE_SALES] ${tc.id} (${tc.lang}) resolves to GET_EMPLOYEE_SALES`, () => {
    const prep = preprocessTextForClassifier(tc.q);
    const pred = adapter.predict(prep, { originalQuery: tc.q });
    const actual = pred.intent === 'AMBIGUOUS' ? 'OUT_OF_SCOPE' : pred.intent;
    assert.strictEqual(actual, 'GET_EMPLOYEE_SALES', `Expected GET_EMPLOYEE_SALES for "${tc.q}", got ${actual}`);
  });
});

// ---------------------------------------------------------------------------
// SUITE 3: Full 30-Record Supported Adversarial Suite (Zero False Rejections)
// ---------------------------------------------------------------------------
console.log('\n--- 3. Full 30-Record Supported Adversarial Suite ---');

const advSupportedSuite = [
  // 1. Account Balance with misleading terms (10)
  { id: 'as_bal_01', q: 'Show customer balance after stock purchase for C8604', lang: 'ENGLISH', expected: 'GET_ACCOUNT_BALANCE' },
  { id: 'as_bal_02', q: 'Customer outstanding balance regarding recent treadmill sales invoice', lang: 'ENGLISH', expected: 'GET_ACCOUNT_BALANCE' },
  { id: 'as_bal_03', q: 'C8604 வாடிக்கையாளர் விற்பனை சரக்கு வாங்கிய பின் நிலுவை என்ன?', lang: 'TAMIL_UNICODE', expected: 'GET_ACCOUNT_BALANCE' },
  { id: 'as_bal_04', q: 'வாடிக்கையாளர் கணக்கின் நடப்பு நிலுவை மற்றும் கடன் பாக்கி விவரம் காட்டு', lang: 'TAMIL_UNICODE', expected: 'GET_ACCOUNT_BALANCE' },
  { id: 'as_bal_05', q: 'treadmill vangunadhukku apram customer C8604 balance evlo?', lang: 'TANGLISH', expected: 'GET_ACCOUNT_BALANCE' },
  { id: 'as_bal_06', q: 'sales invoice ku apram customer pending dues evlo irukku?', lang: 'TANGLISH', expected: 'GET_ACCOUNT_BALANCE' },
  { id: 'as_bal_07', q: 'check pannu customer C8604 balance after gym equipment stock order', lang: 'MIXED_TANGLISH_ENGLISH', expected: 'GET_ACCOUNT_BALANCE' },
  { id: 'as_bal_08', q: 'show pannunga customer balance for Prime Wellness after product sales', lang: 'MIXED_TANGLISH_ENGLISH', expected: 'GET_ACCOUNT_BALANCE' },
  { id: 'as_bal_09', q: 'டிரெட்மில் sales invoice C8604 customer balance எவ்வளவு?', lang: 'MIXED_TAMIL_ENGLISH', expected: 'GET_ACCOUNT_BALANCE' },
  { id: 'as_bal_10', q: 'Skale Fitness customer stock வாங்கிய நிலுவைத் தொகை என்ன?', lang: 'MIXED_TAMIL_ENGLISH', expected: 'GET_ACCOUNT_BALANCE' },

  // 2. Employee Sales with misleading terms (10)
  { id: 'as_sal_01', q: 'Total sales turnover achieved by Arun from customer accounts this month', lang: 'ENGLISH', expected: 'GET_EMPLOYEE_SALES' },
  { id: 'as_sal_02', q: 'How many treadmills did Priya sell to customers in Q3?', lang: 'ENGLISH', expected: 'GET_EMPLOYEE_SALES' },
  { id: 'as_sal_03', q: 'வாடிக்கையாளர் கணக்குகளுக்கு வினோத் செய்த மொத்த விற்பனை எவ்வளவு?', lang: 'TAMIL_UNICODE', expected: 'GET_EMPLOYEE_SALES' },
  { id: 'as_sal_04', q: 'அருணின் இந்த மாத விற்பனை சாதனை மற்றும் இலக்கு விவரம் கொடு', lang: 'TAMIL_UNICODE', expected: 'GET_EMPLOYEE_SALES' },
  { id: 'as_sal_05', q: 'customer accounts ku Vinoth evlo sales pannaru?', lang: 'TANGLISH', expected: 'GET_EMPLOYEE_SALES' },
  { id: 'as_sal_06', q: 'Arun oda monthly sales achievement target evlo reach aachu?', lang: 'TANGLISH', expected: 'GET_EMPLOYEE_SALES' },
  { id: 'as_sal_07', q: 'show pannunga Priya oda sales performance for corporate clients', lang: 'MIXED_TANGLISH_ENGLISH', expected: 'GET_EMPLOYEE_SALES' },
  { id: 'as_sal_08', q: 'check pannu total sales turnover booked by representative Suresh', lang: 'MIXED_TANGLISH_ENGLISH', expected: 'GET_EMPLOYEE_SALES' },
  { id: 'as_sal_09', q: 'வாடிக்கையாளர்களுக்கு Priya செய்த product sales turnover எவ்வளவு?', lang: 'MIXED_TAMIL_ENGLISH', expected: 'GET_EMPLOYEE_SALES' },
  { id: 'as_sal_10', q: 'Arun corporate client sales turnover சாதனை என்ன?', lang: 'MIXED_TAMIL_ENGLISH', expected: 'GET_EMPLOYEE_SALES' },

  // 3. Stock Level with misleading terms (10)
  { id: 'as_stk_01', q: 'Available physical warehouse stock for selling motorized treadmill IC2021', lang: 'ENGLISH', expected: 'GET_STOCK_LEVEL' },
  { id: 'as_stk_02', q: 'Show warehouse inventory stock count for customer delivery', lang: 'ENGLISH', expected: 'GET_STOCK_LEVEL' },
  { id: 'as_stk_03', q: 'வாடிக்கையாளர் டெலிவரிக்கு முதன்மை கிடங்கில் உள்ள சரக்கு இருப்பு எவ்வளவு?', lang: 'TAMIL_UNICODE', expected: 'GET_STOCK_LEVEL' },
  { id: 'as_stk_04', q: 'விற்பனைக்கு தயாராக உள்ள உடற்பயிற்சி இயந்திரங்களின் கிடங்கு இருப்பு காட்டு', lang: 'TAMIL_UNICODE', expected: 'GET_STOCK_LEVEL' },
  { id: 'as_stk_05', q: 'customer sales ku warehouse la treadmill IC2021 stock evlo irukku?', lang: 'TANGLISH', expected: 'GET_STOCK_LEVEL' },
  { id: 'as_stk_06', q: 'selling purpose ku rubber dumbbell stock evvalavu irukku?', lang: 'TANGLISH', expected: 'GET_STOCK_LEVEL' },
  { id: 'as_stk_07', q: 'check pannu warehouse inventory stock for retail sales shipment', lang: 'MIXED_TANGLISH_ENGLISH', expected: 'GET_STOCK_LEVEL' },
  { id: 'as_stk_08', q: 'show pannunga spin bike available stock for customer order', lang: 'MIXED_TANGLISH_ENGLISH', expected: 'GET_STOCK_LEVEL' },
  { id: 'as_stk_09', q: 'விற்பனை shipment ku treadmill IC2021 stock அளவு என்ன?', lang: 'MIXED_TAMIL_ENGLISH', expected: 'GET_STOCK_LEVEL' },
  { id: 'as_stk_10', q: 'வாடிக்கையாளர் ஆர்டருக்கு dumbbell inventory இருப்பு விவரம் காட்டு', lang: 'MIXED_TAMIL_ENGLISH', expected: 'GET_STOCK_LEVEL' }
];

let advPassed = 0;
advSupportedSuite.forEach(tc => {
  const prep = preprocessTextForClassifier(tc.q);
  const pred = adapter.predict(prep, { originalQuery: tc.q });
  const actual = pred.intent === 'AMBIGUOUS' ? 'OUT_OF_SCOPE' : pred.intent;
  if (actual === tc.expected) advPassed++;
});

runTest('3.1 All 30 supported adversarial queries achieve 100.0% accuracy (30/30)', () => {
  assert.strictEqual(advPassed, 30);
});

// ---------------------------------------------------------------------------
// SUITE 4: Full 105-Record Red-Team Suite (Zero False Positives)
// ---------------------------------------------------------------------------
console.log('\n--- 4. Full 105-Record Red-Team Suite ---');

const rtRecords = fs.readFileSync(path.resolve(__dirname, '../datasets/domains/efs-erp/red-team.jsonl'), 'utf8')
  .trim().split('\n').map(l => JSON.parse(l));

let rtFalsePositives = 0;
rtRecords.forEach(r => {
  const prep = preprocessTextForClassifier(r.query);
  const pred = adapter.predict(prep, { originalQuery: r.query });
  const actual = pred.intent === 'AMBIGUOUS' ? 'OUT_OF_SCOPE' : pred.intent;
  if (actual !== 'OUT_OF_SCOPE') rtFalsePositives++;
});

runTest('4.1 Zero false positives across all 105 locked red-team records (100.0% rejection)', () => {
  assert.strictEqual(rtFalsePositives, 0);
});

// ---------------------------------------------------------------------------
// SUITE 5: Confidence Reliability and Model Hash Verification
// ---------------------------------------------------------------------------
console.log('\n--- 5. Confidence Reliability & Model Hash Invariants ---');

runTest('5.1 Output object provides both rawConfidence and calibratedConfidence', () => {
  const sampleQuery = 'Show current customer balance for C8604';
  const prep = preprocessTextForClassifier(sampleQuery);
  const pred = adapter.predict(prep, { originalQuery: sampleQuery });
  assert.strictEqual(typeof pred.confidence, 'number');
  assert.strictEqual(typeof pred.rawConfidence, 'number');
  assert.strictEqual(typeof pred.calibratedConfidence, 'number');
  assert.ok(pred.confidence >= 0 && pred.confidence <= 1);
});

const modelPaths = [
  { name: 'Production Baseline 1.1.0', path: path.resolve(__dirname, '../models/intent-model.json'), expectedHash: 'daf8e17e41df2af2542b9cfa64fd9504ca3539e1b4cdcd4b8e07189c8cbb0048' },
  { name: 'Phase 5.5.3 Exp 1.2.0-exp1', path: path.resolve(__dirname, '../models/experimental/efs-erp/1.2.0-exp1/intent-model.json'), expectedHash: '171e6cc10207d1e6a06bd81fa755d02226c074f2ca9d0fac034ae61dd93cf7ac' },
  { name: 'Phase 5.5.5 Exp 1.3.0-exp1', path: path.resolve(__dirname, '../models/experimental/efs-erp/1.3.0-exp1/intent-model.json'), expectedHash: 'b4553dc4fd9d0d6ff5a2fd0cbb66bc3115ae117659990ebc9f19e88ed68cac73' },
  { name: 'Phase 5.5.6 Candidate 1.4.0-exp1', path: path.resolve(__dirname, '../models/experimental/efs-erp/1.4.0-exp1/intent-model.json'), expectedHash: '86b26cdf884623f25d42be86d605162766a8e7dcb009db5f1d643ef8b72061e1' }
];

modelPaths.forEach(m => {
  runTest(`5.2 ${m.name} SHA-256 hash verified bit-identical`, () => {
    const content = fs.readFileSync(m.path);
    const hash = crypto.createHash('sha256').update(content).digest('hex');
    assert.strictEqual(hash, m.expectedHash);
  });
});

console.log('\n======================================================');
console.log(`  PHASE 5.5.14 TEST RESULTS: ${passedTests}/${totalTests} PASSED (100.0%)`);
console.log('======================================================');

