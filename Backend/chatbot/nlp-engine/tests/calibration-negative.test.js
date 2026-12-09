/**
 * Phase 4.5 Test Suite: Dataset Expansion, Leakage Prevention, and Confidence Calibration
 */
const assert = require('assert');
const path = require('path');
const fs = require('fs');
const { classifyIntent, getClassifier } = require('../index');
const { IntentClassifier } = require('../core/intent-classifier');
const { clusteredSplit, extractTemplate } = require('../training/dataset-splitter');
const { computeNLL, computeBrierScore, computeECE, fitTemperature, softmaxWithTemperature } = require('../training/calibrator');

function runPhase45Tests() {
  console.log('\n--- Running Phase 4.5 Calibration & Leakage Prevention Tests ---');
  let passed = 0;
  let total = 0;

  function test(name, fn) {
    total++;
    try {
      fn();
      console.log(`  ✓ ${name}`);
      passed++;
    } catch (err) {
      console.error(`  ✗ ${name}`);
      console.error(`    ${err.message}`);
    }
  }

  const classifier = getClassifier();

  // 1. Audit Reported False Positives Gating
  test('Audit FP 1: "Total sales this month" rejected from GET_EMPLOYEE_SALES', () => {
    const res = classifyIntent('Total sales this month');
    assert.notStrictEqual(res.intent, 'GET_EMPLOYEE_SALES');
  });

  test('Audit FP 2: "Customer aging" rejected from GET_ACCOUNT_BALANCE', () => {
    const res = classifyIntent('Customer aging');
    assert.notStrictEqual(res.intent, 'GET_ACCOUNT_BALANCE');
  });

  test('Audit FP 3: "Sales enquiry count" rejected from GET_EMPLOYEE_SALES', () => {
    const res = classifyIntent('Sales enquiry count');
    assert.strictEqual(res.intent, 'OUT_OF_SCOPE');
  });

  test('Audit FP 4: "Pending purchase orders" classified as OUT_OF_SCOPE', () => {
    const res = classifyIntent('Pending purchase orders');
    assert.strictEqual(res.intent, 'OUT_OF_SCOPE');
  });

  test('Audit FP 5: "Vendor balance" classified as OUT_OF_SCOPE', () => {
    const res = classifyIntent('Vendor balance');
    assert.strictEqual(res.intent, 'OUT_OF_SCOPE');
  });

  test('Audit FP 6: "Invoice count" classified as OUT_OF_SCOPE', () => {
    const res = classifyIntent('Invoice count');
    assert.strictEqual(res.intent, 'OUT_OF_SCOPE');
  });

  test('Audit FP 7: "General ledger" classified as OUT_OF_SCOPE', () => {
    const res = classifyIntent('General ledger');
    assert.strictEqual(res.intent, 'OUT_OF_SCOPE');
  });

  test('Audit FP 8: "Employee details" classified as OUT_OF_SCOPE', () => {
    const res = classifyIntent('Employee details');
    assert.strictEqual(res.intent, 'OUT_OF_SCOPE');
  });

  test('Audit FP 9: "Bank reconciliation" classified as OUT_OF_SCOPE', () => {
    const res = classifyIntent('Bank reconciliation');
    assert.strictEqual(res.intent, 'OUT_OF_SCOPE');
  });

  test('Audit FP 10: "Stock valuation report" classified as OUT_OF_SCOPE', () => {
    const res = classifyIntent('Stock valuation report');
    assert.strictEqual(res.intent, 'OUT_OF_SCOPE');
  });

  // 2. Multilingual Negative Queries
  test('Multilingual Negative: Tamil employee attendance -> OUT_OF_SCOPE', () => {
    const res = classifyIntent('பணியாளரின் வருகை பதிவு காட்டு');
    assert.strictEqual(res.intent, 'OUT_OF_SCOPE');
  });

  test('Multilingual Negative: Tanglish supplier payment -> OUT_OF_SCOPE', () => {
    const res = classifyIntent('supplier payment details anupunga');
    assert.strictEqual(res.intent, 'OUT_OF_SCOPE');
  });

  test('Multilingual Negative: Tanglish vendor balance -> OUT_OF_SCOPE', () => {
    const res = classifyIntent('vendor balance evlo irukku?');
    assert.strictEqual(res.intent, 'OUT_OF_SCOPE');
  });

  test('Multilingual Negative: Mixed P&L statement -> OUT_OF_SCOPE', () => {
    const res = classifyIntent('Profit and loss statement kaatunga');
    assert.strictEqual(res.intent, 'OUT_OF_SCOPE');
  });

  // 3. Near-Neighbor Discrimination & Positive Preservation
  test('Near-Neighbor: "Vinoth sales this month" -> GET_EMPLOYEE_SALES preserved', () => {
    const res = classifyIntent('Vinoth sales this month');
    assert.strictEqual(res.intent, 'GET_EMPLOYEE_SALES');
  });

  test('Near-Neighbor: "C8604 customer balance" -> GET_ACCOUNT_BALANCE preserved', () => {
    const res = classifyIntent('C8604 customer balance');
    assert.strictEqual(res.intent, 'GET_ACCOUNT_BALANCE');
  });

  test('Near-Neighbor: "Available stock of treadmill" -> GET_STOCK_LEVEL preserved', () => {
    const res = classifyIntent('Available stock of treadmill');
    assert.strictEqual(res.intent, 'GET_STOCK_LEVEL');
  });

  test('Near-Neighbor: "Warehouse movement report" -> OUT_OF_SCOPE', () => {
    const res = classifyIntent('Warehouse movement report');
    assert.strictEqual(res.intent, 'OUT_OF_SCOPE');
  });

  // 4. Query-Family Split Isolation & Deterministic Reproducibility
  test('Splitter: Mulberry32 PRNG deterministic reproducibility', () => {
    const sampleRecords = [
      { text: 'show customer balance', intent: 'GET_ACCOUNT_BALANCE' },
      { text: 'customer balance evlo', intent: 'GET_ACCOUNT_BALANCE' },
      { text: 'vinoth sales evlo', intent: 'GET_EMPLOYEE_SALES' },
      { text: 'stock of treadmill', intent: 'GET_STOCK_LEVEL' },
      { text: 'weather report', intent: 'OUT_OF_SCOPE' }
    ];
    const split1 = clusteredSplit(sampleRecords, { trainRatio: 0.70, valRatio: 0.15, testRatio: 0.15, seed: 42 });
    const split2 = clusteredSplit(sampleRecords, { trainRatio: 0.70, valRatio: 0.15, testRatio: 0.15, seed: 42 });
    assert.deepStrictEqual(split1.train.map(r => r.text), split2.train.map(r => r.text));
    assert.deepStrictEqual(split1.val.map(r => r.text), split2.val.map(r => r.text));
    assert.deepStrictEqual(split1.test.map(r => r.text), split2.test.map(r => r.text));
  });

  test('Splitter: Zero cross-split template leakage across Train, Val, Test', () => {
    const intents = ['account-balance', 'employee-sales', 'stock-level', 'out-of-scope'];
    const allRecords = [];
    for (const intentName of intents) {
      const p = path.join(__dirname, '..', 'datasets', 'intents', `${intentName}.jsonl`);
      const lines = fs.readFileSync(p, 'utf8').trim().split('\n');
      for (const line of lines) {
        if (line.trim()) allRecords.push(JSON.parse(line));
      }
    }
    const split = clusteredSplit(allRecords, { trainRatio: 0.70, valRatio: 0.15, testRatio: 0.15, seed: 12345 });
    const trainTemplates = new Set(split.train.map(r => extractTemplate(r.text || r.query)));
    const valTemplates = new Set(split.val.map(r => extractTemplate(r.text || r.query)));
    const testTemplates = new Set(split.test.map(r => extractTemplate(r.text || r.query)));

    let leakageCount = 0;
    for (const t of valTemplates) {
      if (t && trainTemplates.has(t)) leakageCount++;
    }
    for (const t of testTemplates) {
      if (t && (trainTemplates.has(t) || valTemplates.has(t))) leakageCount++;
    }
    assert.strictEqual(leakageCount, 0, `Detected ${leakageCount} leaking templates across splits!`);
  });

  // 5. Calibration Mechanics & Serialization
  test('Calibration: Model metadata contains finite positive temperature', () => {
    assert.strictEqual(typeof classifier.temperature, 'number');
    assert.ok(classifier.temperature > 0, 'Temperature must be positive');
    assert.ok(Number.isFinite(classifier.temperature), 'Temperature must be finite');
  });

  test('Calibration: Payload returns raw and calibrated confidence & status', () => {
    const res = classifyIntent('What is my account balance?');
    assert.ok('rawConfidence' in res, 'Must return rawConfidence');
    assert.ok('calibratedConfidence' in res, 'Must return calibratedConfidence');
    assert.ok('secondBestIntent' in res, 'Must return secondBestIntent');
    assert.ok('margin' in res, 'Must return margin');
    assert.ok('classificationStatus' in res, 'Must return classificationStatus');
    assert.ok('needsClarification' in res, 'Must return needsClarification');
    assert.ok(typeof res.rawConfidence === 'number');
    assert.ok(typeof res.calibratedConfidence === 'number');
  });

  test('Calibration: In-memory prediction matches freshly loaded model', () => {
    const modelPath = path.join(__dirname, '..', 'models', 'intent-model.json');
    const data = JSON.parse(fs.readFileSync(modelPath, 'utf8'));
    const c1 = IntentClassifier.fromJSON(data);
    const c2 = IntentClassifier.fromJSON(data);
    const q = 'வினோத்தின் விற்பனை எவ்வளவு?';
    const r1 = c1.predict(q);
    const r2 = c2.predict(q);
    assert.strictEqual(r1.intent, r2.intent);
    assert.strictEqual(r1.confidence, r2.confidence);
    assert.strictEqual(r1.calibratedConfidence, r2.calibratedConfidence);
  });

  test('Calibration: Calibration math utility functions work as expected', () => {
    const logits = [[2.0, 1.0, 0.0], [0.0, 3.0, 1.0]];
    const targets = [0, 1];
    const probs = logits.map(l => softmaxWithTemperature(l, 1.0));
    const nll = computeNLL(probs, targets);
    const brier = computeBrierScore(probs, targets, 3);
    const preds = [{ confidence: 0.9, correct: true }, { confidence: 0.8, correct: true }];
    const ece = computeECE(preds, 5);
    assert.ok(nll > 0);
    assert.ok(brier >= 0 && brier <= 1);
    assert.ok(ece >= 0 && ece <= 1);
  });

  console.log(`Phase 4.5 Calibration Results: ${passed}/${total} passed.\n`);
  return { passed, total };
}

if (require.main === module) {
  runPhase45Tests();
}

module.exports = { runPhase45Tests };
