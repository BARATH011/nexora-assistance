/**
 * Phase 4.7 Test Suite: Classifier Robustness, Ambiguity Protection, and Independent Generalization
 */

const assert = require('assert');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { processQuery, classifyIntent, getClassifier } = require('../index');
const { extractTemplate, clusteredSplit } = require('../training/dataset-splitter');
const { LOCKED_ORIGINAL_RED_TEAM, UNSEEN_INDEPENDENT_RED_TEAM, checkCorpusOverlap } = require('../evaluation/red-team-corpus');

function runPhase47Tests() {
  console.log('\n--- Running Phase 4.7 Robustness & Ambiguity Protection Tests ---');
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

  // 1. Bare Single-Word ERP Keyword Ambiguity Safeguards
  test('Ambiguity 1: Bare "Balance" routed to AMBIGUOUS with needsClarification=true', () => {
    const res = processQuery('Balance');
    assert.strictEqual(res.intent, 'AMBIGUOUS');
    assert.strictEqual(res.needsClarification, true);
    assert.strictEqual(res.classificationStatus, 'AMBIGUOUS');
  });

  test('Ambiguity 2: Bare "Sales" routed to AMBIGUOUS with needsClarification=true', () => {
    const res = processQuery('Sales');
    assert.strictEqual(res.intent, 'AMBIGUOUS');
    assert.strictEqual(res.needsClarification, true);
    assert.strictEqual(res.classificationStatus, 'AMBIGUOUS');
  });

  test('Ambiguity 3: Bare "Stock" routed to AMBIGUOUS with needsClarification=true', () => {
    const res = processQuery('Stock');
    assert.strictEqual(res.intent, 'AMBIGUOUS');
    assert.strictEqual(res.needsClarification, true);
    assert.strictEqual(res.classificationStatus, 'AMBIGUOUS');
  });

  test('Ambiguity 4: Bare "Inventory" routed to AMBIGUOUS with needsClarification=true', () => {
    const res = processQuery('Inventory');
    assert.strictEqual(res.intent, 'AMBIGUOUS');
    assert.strictEqual(res.needsClarification, true);
    assert.strictEqual(res.classificationStatus, 'AMBIGUOUS');
  });

  test('Ambiguity 5: Bare Tamil "விற்பனை" routed to AMBIGUOUS', () => {
    const res = processQuery('விற்பனை');
    assert.strictEqual(res.intent, 'AMBIGUOUS');
    assert.strictEqual(res.needsClarification, true);
  });

  test('Ambiguity 6: Bare Tamil "இருப்பு" routed to AMBIGUOUS', () => {
    const res = processQuery('இருப்பு');
    assert.strictEqual(res.intent, 'AMBIGUOUS');
    assert.strictEqual(res.needsClarification, true);
  });

  // 2. Legitimate Short Queries with Context Preserved
  test('Short Query 1: "C8604 balance" preserved as GET_ACCOUNT_BALANCE', () => {
    const res = processQuery('C8604 balance');
    assert.strictEqual(res.intent, 'GET_ACCOUNT_BALANCE');
  });

  test('Short Query 2: "Vinoth sales" preserved as GET_EMPLOYEE_SALES', () => {
    const res = processQuery('Vinoth sales');
    assert.strictEqual(res.intent, 'GET_EMPLOYEE_SALES');
  });

  test('Short Query 3: "Treadmill stock" preserved as GET_STOCK_LEVEL', () => {
    const res = processQuery('Treadmill stock');
    assert.strictEqual(res.intent, 'GET_STOCK_LEVEL');
  });

  test('Short Query 4: "Stock evlo?" preserved as GET_STOCK_LEVEL', () => {
    const res = processQuery('Stock evlo?');
    assert.strictEqual(res.intent, 'GET_STOCK_LEVEL');
  });

  // 3. Stock Semantic Meanings & Unfamiliar Product Names
  test('Stock Synonyms 1: "units available in warehouse" -> GET_STOCK_LEVEL', () => {
    const res = processQuery('Check how many units we have in the warehouse');
    assert.strictEqual(res.intent, 'GET_STOCK_LEVEL');
  });

  test('Stock Synonyms 2: "quantity remaining" -> GET_STOCK_LEVEL', () => {
    const res = processQuery('What is the quantity remaining for this item?');
    assert.strictEqual(res.intent, 'GET_STOCK_LEVEL');
  });

  test('Stock Synonyms 3: "quantity on hand" -> GET_STOCK_LEVEL', () => {
    const res = processQuery('Show on hand quantity of products');
    assert.strictEqual(res.intent, 'GET_STOCK_LEVEL');
  });

  test('Stock Synonyms 4: "current stock count in inventory" -> GET_STOCK_LEVEL', () => {
    const res = processQuery('Provide the current stock count in inventory');
    assert.strictEqual(res.intent, 'GET_STOCK_LEVEL');
  });

  test('Stock Synonyms 5: "product availability" -> GET_STOCK_LEVEL', () => {
    const res = processQuery('Check product availability for Treadmill');
    assert.strictEqual(res.intent, 'GET_STOCK_LEVEL');
  });

  test('Stock Unfamiliar Product: "Available stock for Kevlar Ply Belt" -> GET_STOCK_LEVEL', () => {
    const res = processQuery('Available stock for Kevlar Ply Belt');
    assert.strictEqual(res.intent, 'GET_STOCK_LEVEL');
  });

  test('Stock Unfamiliar Product: "Pneumatic Cylinder 50mm stock" -> GET_STOCK_LEVEL', () => {
    const res = processQuery('Current stock level of Pneumatic Cylinder 50mm');
    assert.strictEqual(res.intent, 'GET_STOCK_LEVEL');
  });

  // 4. Multilingual Gaps: Tamil நிலுவை and Tanglish
  test('Multilingual Tamil: "இந்த வாடிக்கையாளருக்கு எவ்வளவு நிலுவை உள்ளது?" -> GET_ACCOUNT_BALANCE', () => {
    const res = processQuery('இந்த வாடிக்கையாளருக்கு எவ்வளவு நிலுவை உள்ளது?');
    assert.strictEqual(res.intent, 'GET_ACCOUNT_BALANCE');
  });

  test('Multilingual Tanglish: "stock balance sollunga" handled safely', () => {
    const res = processQuery('stock balance sollunga');
    // Conflicting keywords stock vs balance without entity routes to AMBIGUOUS or GET_STOCK_LEVEL
    assert.ok(res.intent === 'AMBIGUOUS' || res.intent === 'GET_STOCK_LEVEL');
  });

  test('Multilingual Tanglish: "intha item available ah warehouse la?" -> GET_STOCK_LEVEL', () => {
    const res = processQuery('item available ah warehouse la?');
    assert.strictEqual(res.intent, 'GET_STOCK_LEVEL');
  });

  // 5. Query-Family Canonicalization & Clustered Split Isolation
  test('Template Canonicalization: Base template matches entity-extended template', () => {
    const t1 = extractTemplate('Sales order details');
    const t2 = extractTemplate('Sales order details for SO-1024');
    assert.strictEqual(t1, t2, 'Base template and entity-extended template must produce identical canonical template');
  });

  test('Split Isolation: Zero template leakage across Train, Val, and Test', () => {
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
    const trainTemplates = new Set(split.trainSet.map(r => extractTemplate(r.query || r.text || '')));
    const valTemplates = new Set(split.valSet.map(r => extractTemplate(r.query || r.text || '')));
    const testTemplates = new Set(split.testSet.map(r => extractTemplate(r.query || r.text || '')));

    let leakage = 0;
    for (const t of valTemplates) {
      if (t && trainTemplates.has(t)) leakage++;
    }
    for (const t of testTemplates) {
      if (t && (trainTemplates.has(t) || valTemplates.has(t))) leakage++;
    }
    assert.strictEqual(leakage, 0, `Detected ${leakage} leaking templates across partitions`);
  });

  // 6. Independent Red-Team Overlap Verification
  test('Red-Team Verification: Unseen Independent Corpus has zero Train/Val overlap', () => {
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
    const overlap = checkCorpusOverlap(UNSEEN_INDEPENDENT_RED_TEAM, split.trainSet, split.valSet);
    assert.strictEqual(overlap.cleanCount, UNSEEN_INDEPENDENT_RED_TEAM.length, 'All unseen red-team queries must have zero train/val overlap');
  });

  // 7. Model Checksum and Artifact Consistency
  test('Model Artifact: Serialized model checksum matches active dataset hash', () => {
    const modelPath = path.join(__dirname, '..', 'models', 'intent-model.json');
    const modelData = JSON.parse(fs.readFileSync(modelPath, 'utf8'));

    const intents = ['account-balance', 'employee-sales', 'stock-level', 'out-of-scope'];
    const allRecords = [];
    for (const it of intents) {
      const p = path.join(__dirname, '..', 'datasets', 'intents', `${it}.jsonl`);
      const lines = fs.readFileSync(p, 'utf8').trim().split('\n');
      for (const l of lines) {
        if (l.trim()) allRecords.push(JSON.parse(l));
      }
    }
    const hash = crypto.createHash('sha256').update(JSON.stringify(allRecords)).digest('hex');
    assert.strictEqual(modelData.datasetChecksum, hash, 'Model datasetChecksum must match active dataset SHA-256');
    assert.ok(modelData.temperature > 0, 'Temperature must be positive');
  });

  console.log(`Phase 4.7 Robustness Results: ${passed}/${total} passed.\n`);
  return { passed, total };
}

if (require.main === module) {
  runPhase47Tests();
}

module.exports = { runPhase47Tests };
