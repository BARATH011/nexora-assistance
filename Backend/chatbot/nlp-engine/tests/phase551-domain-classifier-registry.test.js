/**
 * Phase 5.5.1 Comprehensive Test Suite
 * Multi-Domain Classifier Interface, Adapters, and Model Registry Verification
 */

'use strict';

const assert = require('assert');
const path = require('path');
const {
  processQuery,
  processDomainQuery,
  IDomainClassifier,
  CLASSIFIER_TYPES,
  CLASSIFICATION_STATUS,
  validateClassifierContract,
  createClassificationResult,
  DomainModelRegistry,
  defaultModelRegistry,
  EfsClassifierAdapter,
  RetailRuleClassifierAdapter,
  DomainRegistry,
  defaultDomainRegistry,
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
console.log('  STARTING PHASE 5.5.1 DOMAIN CLASSIFIER & REGISTRY TESTS');
console.log('======================================================\n');

// ---------------------------------------------------------------------------
// SUITE 1: Classifier Contract & Validation
// ---------------------------------------------------------------------------
console.log('--- 1. Classifier Contract & Result Normalization ---');

runTest('1.1 CLASSIFIER_TYPES enum contains TRAINED_MODEL and RULE_BASED', () => {
  assert.strictEqual(CLASSIFIER_TYPES.TRAINED_MODEL, 'TRAINED_MODEL');
  assert.strictEqual(CLASSIFIER_TYPES.RULE_BASED, 'RULE_BASED');
  assert.strictEqual(Object.isFrozen(CLASSIFIER_TYPES), true);
});

runTest('1.2 CLASSIFICATION_STATUS enum is frozen and contains standard statuses', () => {
  assert.strictEqual(CLASSIFICATION_STATUS.CONFIDENT, 'CONFIDENT');
  assert.strictEqual(CLASSIFICATION_STATUS.AMBIGUOUS, 'AMBIGUOUS');
  assert.strictEqual(CLASSIFICATION_STATUS.LOW_CONFIDENCE, 'LOW_CONFIDENCE');
  assert.strictEqual(CLASSIFICATION_STATUS.OUT_OF_SCOPE, 'OUT_OF_SCOPE');
  assert.strictEqual(CLASSIFICATION_STATUS.UNKNOWN, 'UNKNOWN');
  assert.strictEqual(Object.isFrozen(CLASSIFICATION_STATUS), true);
});

runTest('1.3 IDomainClassifier base class instantiation and contract defaults', () => {
  const base = new IDomainClassifier({
    domainId: 'test-domain',
    classifierId: 'test-cls',
    classifierType: CLASSIFIER_TYPES.TRAINED_MODEL,
    modelVersion: '1.0.0',
    classes: ['INTENT_A', 'INTENT_B']
  });

  assert.strictEqual(base.domainId, 'test-domain');
  assert.strictEqual(base.classifierId, 'test-cls');
  assert.strictEqual(base.classifierType, 'TRAINED_MODEL');
  assert.strictEqual(base.modelVersion, '1.0.0');
  assert.deepStrictEqual(base.classes, ['INTENT_A', 'INTENT_B']);
  assert.throws(() => base.predict('test'), /predict\(\) must be implemented/);
});

runTest('1.4 validateClassifierContract accepts fully compliant classifier', () => {
  const validCls = {
    domainId: 'domain-x',
    classifierId: 'cls-x',
    classifierType: CLASSIFIER_TYPES.RULE_BASED,
    modelVersion: '0.1.0',
    classes: ['INTENT_1'],
    predict: () => ({})
  };
  assert.strictEqual(validateClassifierContract(validCls), true);
});

runTest('1.5 validateClassifierContract rejects null or non-object', () => {
  assert.throws(() => validateClassifierContract(null), { code: 'ERR_INVALID_CLASSIFIER_CONTRACT' });
  assert.throws(() => validateClassifierContract('invalid'), { code: 'ERR_INVALID_CLASSIFIER_CONTRACT' });
});

runTest('1.6 validateClassifierContract rejects invalid domainId or classifierId', () => {
  assert.throws(() => validateClassifierContract({
    domainId: '',
    classifierId: 'cls',
    classifierType: CLASSIFIER_TYPES.RULE_BASED,
    modelVersion: '1.0',
    classes: ['A'],
    predict: () => ({})
  }), { code: 'ERR_INVALID_CLASSIFIER_CONTRACT' });

  assert.throws(() => validateClassifierContract({
    domainId: 'd',
    classifierId: '',
    classifierType: CLASSIFIER_TYPES.RULE_BASED,
    modelVersion: '1.0',
    classes: ['A'],
    predict: () => ({})
  }), { code: 'ERR_INVALID_CLASSIFIER_CONTRACT' });
});

runTest('1.7 validateClassifierContract rejects invalid classifierType', () => {
  assert.throws(() => validateClassifierContract({
    domainId: 'd',
    classifierId: 'c',
    classifierType: 'NEURAL_NETWORK_UNKNOWN',
    modelVersion: '1.0',
    classes: ['A'],
    predict: () => ({})
  }), { code: 'ERR_INVALID_CLASSIFIER_CONTRACT' });
});

runTest('1.8 validateClassifierContract rejects empty or invalid classes', () => {
  assert.throws(() => validateClassifierContract({
    domainId: 'd',
    classifierId: 'c',
    classifierType: CLASSIFIER_TYPES.TRAINED_MODEL,
    modelVersion: '1.0',
    classes: [],
    predict: () => ({})
  }), { code: 'ERR_INVALID_CLASSIFIER_CONTRACT' });

  assert.throws(() => validateClassifierContract({
    domainId: 'd',
    classifierId: 'c',
    classifierType: CLASSIFIER_TYPES.TRAINED_MODEL,
    modelVersion: '1.0',
    classes: ['A', ''],
    predict: () => ({})
  }), { code: 'ERR_INVALID_CLASSIFIER_CONTRACT' });
});

runTest('1.9 validateClassifierContract rejects non-function predict', () => {
  assert.throws(() => validateClassifierContract({
    domainId: 'd',
    classifierId: 'c',
    classifierType: CLASSIFIER_TYPES.TRAINED_MODEL,
    modelVersion: '1.0',
    classes: ['A'],
    predict: 'not-a-fn'
  }), { code: 'ERR_INVALID_CLASSIFIER_CONTRACT' });
});

runTest('1.10 createClassificationResult builds normalized frozen contract for TRAINED_MODEL', () => {
  const res = createClassificationResult({
    domainId: 'efs-erp',
    classifierId: 'efs-trained-logistic',
    classifierType: CLASSIFIER_TYPES.TRAINED_MODEL,
    modelVersion: '1.1.0',
    intent: 'GET_ACCOUNT_BALANCE',
    confidence: 0.98,
    rawConfidence: 0.98,
    calibratedConfidence: 0.98,
    topIntent: 'GET_ACCOUNT_BALANCE',
    secondBestIntent: 'OUT_OF_SCOPE',
    margin: 0.96,
    classificationStatus: 'CONFIDENT',
    alternatives: [{ intent: 'OUT_OF_SCOPE', score: 0.02 }],
    needsClarification: false,
    isFallback: false,
    matchStrength: null,
    probabilities: [{ intent: 'GET_ACCOUNT_BALANCE', score: 0.98 }]
  });

  assert.strictEqual(res.domainId, 'efs-erp');
  assert.strictEqual(res.classifierType, 'TRAINED_MODEL');
  assert.strictEqual(res.isFallback, false);
  assert.strictEqual(res.matchStrength, null);
  assert.strictEqual(res.confidence, 0.98);
  assert.strictEqual(Object.isFrozen(res), true);
});

runTest('1.11 createClassificationResult builds normalized frozen contract for RULE_BASED fallback', () => {
  const res = createClassificationResult({
    domainId: 'retail-pos',
    classifierId: 'retail-deterministic-rules',
    classifierType: CLASSIFIER_TYPES.RULE_BASED,
    modelVersion: '1.0.0-rules',
    intent: 'CHECK_PRICE',
    confidence: 0.95,
    rawConfidence: 0.95,
    calibratedConfidence: 0.95,
    topIntent: 'CHECK_PRICE',
    secondBestIntent: 'OUT_OF_SCOPE',
    margin: 0.90,
    classificationStatus: 'CONFIDENT',
    alternatives: [{ intent: 'CHECK_PRICE', score: 0.95 }],
    needsClarification: false,
    isFallback: true,
    matchStrength: 0.95,
    probabilities: [{ intent: 'CHECK_PRICE', score: 0.95 }]
  });

  assert.strictEqual(res.domainId, 'retail-pos');
  assert.strictEqual(res.classifierType, 'RULE_BASED');
  assert.strictEqual(res.isFallback, true);
  assert.strictEqual(res.matchStrength, 0.95);
  assert.strictEqual(res.confidence, 0.95);
  assert.strictEqual(Object.isFrozen(res), true);
});

// ---------------------------------------------------------------------------
// SUITE 2: EFS Trained Classifier Adapter
// ---------------------------------------------------------------------------
console.log('\n--- 2. EFS Trained Classifier Adapter Tests ---');

runTest('2.1 EfsClassifierAdapter implements IDomainClassifier with correct properties', () => {
  const adapter = new EfsClassifierAdapter();
  assert.strictEqual(adapter instanceof IDomainClassifier, true);
  assert.strictEqual(adapter.domainId, 'efs-erp');
  assert.strictEqual(adapter.classifierId, 'efs-trained-logistic');
  assert.strictEqual(adapter.classifierType, CLASSIFIER_TYPES.TRAINED_MODEL);
  assert.strictEqual(adapter.modelVersion, '1.1.0');
  assert.deepStrictEqual([...adapter.classes].sort(), [
    'GET_ACCOUNT_BALANCE',
    'GET_EMPLOYEE_SALES',
    'GET_STOCK_LEVEL',
    'OUT_OF_SCOPE'
  ].sort());
  assert.strictEqual(validateClassifierContract(adapter), true);
});

runTest('2.2 EfsClassifierAdapter predicts GET_ACCOUNT_BALANCE for balance queries', () => {
  const adapter = new EfsClassifierAdapter();
  const res = adapter.predict('Show customer balance for C8604', { domainId: 'efs-erp' });
  assert.strictEqual(res.domainId, 'efs-erp');
  assert.strictEqual(res.classifierType, 'TRAINED_MODEL');
  assert.strictEqual(res.isFallback, false);
  assert.strictEqual(res.matchStrength, null);
  assert.strictEqual(res.intent, 'GET_ACCOUNT_BALANCE');
  assert.ok(res.confidence >= 0.85);
});

runTest('2.3 EfsClassifierAdapter predicts GET_EMPLOYEE_SALES for sales queries', () => {
  const adapter = new EfsClassifierAdapter();
  const res = adapter.predict('Vinoth sales this month', { domainId: 'efs-erp' });
  assert.strictEqual(res.intent, 'GET_EMPLOYEE_SALES');
  assert.strictEqual(res.classifierType, 'TRAINED_MODEL');
  assert.strictEqual(res.isFallback, false);
  assert.ok(res.confidence >= 0.85);
});

runTest('2.4 EfsClassifierAdapter predicts GET_STOCK_LEVEL for inventory queries', () => {
  const adapter = new EfsClassifierAdapter();
  const res = adapter.predict('Available stock of Treadmill IC2021', { domainId: 'efs-erp' });
  assert.strictEqual(res.intent, 'GET_STOCK_LEVEL');
  assert.strictEqual(res.classifierType, 'TRAINED_MODEL');
  assert.strictEqual(res.isFallback, false);
  assert.ok(res.confidence >= 0.85);
});

runTest('2.5 EfsClassifierAdapter isolates domain: throws ERR_DOMAIN_CLASSIFIER_MISMATCH for retail-pos', () => {
  const adapter = new EfsClassifierAdapter();
  assert.throws(
    () => adapter.predict('Check price of SKU-100234', { domainId: 'retail-pos' }),
    { code: 'ERR_DOMAIN_CLASSIFIER_MISMATCH' }
  );
});

// ---------------------------------------------------------------------------
// SUITE 3: Retail Deterministic Rule Classifier Adapter
// ---------------------------------------------------------------------------
console.log('\n--- 3. Retail Deterministic Rule Classifier Adapter Tests ---');

runTest('3.1 RetailRuleClassifierAdapter implements IDomainClassifier with correct properties', () => {
  const adapter = new RetailRuleClassifierAdapter();
  assert.strictEqual(adapter instanceof IDomainClassifier, true);
  assert.strictEqual(adapter.domainId, 'retail-pos');
  assert.strictEqual(adapter.classifierId, 'retail-deterministic-rules');
  assert.strictEqual(adapter.classifierType, CLASSIFIER_TYPES.RULE_BASED);
  assert.strictEqual(adapter.modelVersion, '1.0.0-rules');
  assert.deepStrictEqual([...adapter.classes].sort(), [
    'CHECK_PRICE',
    'GET_CUSTOMER_LOYALTY',
    'CHECK_INVENTORY',
    'GET_STORE_SALES',
    'GET_CUSTOMER_ORDER',
    'OUT_OF_SCOPE'
  ].sort());
  assert.strictEqual(validateClassifierContract(adapter), true);
});

runTest('3.2 RetailRuleClassifierAdapter classifies CHECK_PRICE with isFallback=true', () => {
  const adapter = new RetailRuleClassifierAdapter();
  const res = adapter.predict('What is the price of barcode SKU-100234?', { domainId: 'retail-pos' });
  assert.strictEqual(res.domainId, 'retail-pos');
  assert.strictEqual(res.classifierType, 'RULE_BASED');
  assert.strictEqual(res.isFallback, true);
  assert.strictEqual(res.matchStrength, 0.95);
  assert.strictEqual(res.intent, 'CHECK_PRICE');
  assert.strictEqual(res.confidence, 0.95);
});

runTest('3.3 RetailRuleClassifierAdapter classifies GET_CUSTOMER_LOYALTY', () => {
  const adapter = new RetailRuleClassifierAdapter();
  const res = adapter.predict('How many reward points does loyalty member LOY-9021 have?', { domainId: 'retail-pos' });
  assert.strictEqual(res.intent, 'GET_CUSTOMER_LOYALTY');
  assert.strictEqual(res.isFallback, true);
  assert.strictEqual(res.matchStrength, 0.95);
});

runTest('3.4 RetailRuleClassifierAdapter classifies CHECK_INVENTORY', () => {
  const adapter = new RetailRuleClassifierAdapter();
  const res = adapter.predict('Check shelf stock availability for item SKU-55443', { domainId: 'retail-pos' });
  assert.strictEqual(res.intent, 'CHECK_INVENTORY');
  assert.strictEqual(res.isFallback, true);
  assert.strictEqual(res.matchStrength, 0.95);
});

runTest('3.5 RetailRuleClassifierAdapter classifies GET_STORE_SALES', () => {
  const adapter = new RetailRuleClassifierAdapter();
  const res = adapter.predict('Show register counter sales for store STR-001', { domainId: 'retail-pos' });
  assert.strictEqual(res.intent, 'GET_STORE_SALES');
  assert.strictEqual(res.isFallback, true);
  assert.strictEqual(res.matchStrength, 0.95);
});

runTest('3.6 RetailRuleClassifierAdapter classifies GET_CUSTOMER_ORDER', () => {
  const adapter = new RetailRuleClassifierAdapter();
  const res = adapter.predict('Status of pickup order ORD-99281', { domainId: 'retail-pos' });
  assert.strictEqual(res.intent, 'GET_CUSTOMER_ORDER');
  assert.strictEqual(res.isFallback, true);
  assert.strictEqual(res.matchStrength, 0.95);
});

runTest('3.7 RetailRuleClassifierAdapter defaults to OUT_OF_SCOPE for irrelevant queries', () => {
  const adapter = new RetailRuleClassifierAdapter();
  const res = adapter.predict('What is the weather in Chennai today?', { domainId: 'retail-pos' });
  assert.strictEqual(res.intent, 'OUT_OF_SCOPE');
  assert.strictEqual(res.isFallback, true);
  assert.strictEqual(res.matchStrength, 0.90);
});

runTest('3.8 RetailRuleClassifierAdapter isolates domain: throws ERR_DOMAIN_CLASSIFIER_MISMATCH for efs-erp', () => {
  const adapter = new RetailRuleClassifierAdapter();
  assert.throws(
    () => adapter.predict('Show customer balance', { domainId: 'efs-erp' }),
    { code: 'ERR_DOMAIN_CLASSIFIER_MISMATCH' }
  );
});

// ---------------------------------------------------------------------------
// SUITE 4: Domain Model Registry Lifecycle & Resolution
// ---------------------------------------------------------------------------
console.log('\n--- 4. Domain Model Registry Tests ---');

runTest('4.1 Registry registers and retrieves classifiers by domainId and version', () => {
  const reg = new DomainModelRegistry();
  const dummyCls = new IDomainClassifier({
    domainId: 'domain-a',
    classifierId: 'cls-a',
    classifierType: CLASSIFIER_TYPES.TRAINED_MODEL,
    modelVersion: '2.0.0',
    classes: ['INT_1', 'INT_2']
  });
  dummyCls.predict = () => ({});

  const key = reg.registerClassifier(dummyCls);
  assert.strictEqual(key, 'domain-a:2.0.0');
  assert.strictEqual(reg.hasClassifier('domain-a'), true);
  assert.strictEqual(reg.hasClassifier('domain-a', '2.0.0'), true);
  assert.strictEqual(reg.hasClassifier('domain-a', '9.9.9'), false);
  assert.strictEqual(reg.getClassifier('domain-a'), dummyCls);
  assert.strictEqual(reg.getClassifier('domain-a', '2.0.0'), dummyCls);
  assert.strictEqual(reg.getClassifier('unknown-domain'), null);
});

runTest('4.2 Registry resolves EFS classifier adapter for efs-erp pack', () => {
  const reg = new DomainModelRegistry();
  const cls = reg.resolveClassifier(EFS_DOMAIN_PACK);
  assert.strictEqual(cls instanceof EfsClassifierAdapter, true);
  assert.strictEqual(cls.domainId, 'efs-erp');
  assert.strictEqual(cls.classifierType, CLASSIFIER_TYPES.TRAINED_MODEL);
  assert.strictEqual(reg.hasClassifier('efs-erp', '1.1.0'), true);

  // Subsequent call returns cached singleton instance
  const cls2 = reg.resolveClassifier(EFS_DOMAIN_PACK);
  assert.strictEqual(cls, cls2);
});

runTest('4.3 Registry resolves Retail rule adapter for retail-pos pack', () => {
  const reg = new DomainModelRegistry();
  const cls = reg.resolveClassifier(SAMPLE_RETAIL_PACK);
  assert.strictEqual(cls instanceof RetailRuleClassifierAdapter, true);
  assert.strictEqual(cls.domainId, 'retail-pos');
  assert.strictEqual(cls.classifierType, CLASSIFIER_TYPES.RULE_BASED);
  assert.strictEqual(reg.hasClassifier('retail-pos', '1.0.0-rules'), true);

  // Subsequent call returns cached instance
  const cls2 = reg.resolveClassifier(SAMPLE_RETAIL_PACK);
  assert.strictEqual(cls, cls2);
});

runTest('4.4 Registry throws ERR_DOMAIN_MODEL_MISMATCH if classifier domain does not match pack', () => {
  const reg = new DomainModelRegistry();
  const efsAdapter = new EfsClassifierAdapter();
  assert.throws(
    () => reg.validateCompatibility(SAMPLE_RETAIL_PACK, efsAdapter),
    { code: 'ERR_DOMAIN_MODEL_MISMATCH' }
  );
});

runTest('4.5 Registry throws ERR_MODEL_CLASS_MISMATCH if classes do not match modelArtifact', () => {
  const reg = new DomainModelRegistry();
  const mismatchedCls = new IDomainClassifier({
    domainId: 'efs-erp',
    classifierId: 'mismatched-efs',
    classifierType: CLASSIFIER_TYPES.TRAINED_MODEL,
    modelVersion: '1.0.0',
    classes: ['ONLY_ONE_CLASS']
  });
  mismatchedCls.predict = () => ({});

  assert.throws(
    () => reg.validateCompatibility(EFS_DOMAIN_PACK, mismatchedCls),
    { code: 'ERR_MODEL_CLASS_MISMATCH' }
  );
});

runTest('4.6 Registry throws ERR_DOMAIN_MODEL_MISSING when fallbackPolicy is FAIL_CLOSED', () => {
  const reg = new DomainModelRegistry();
  const strictPack = {
    id: 'strict-domain',
    name: 'Strict Domain Pack',
    fallbackPolicy: 'FAIL_CLOSED',
    modelArtifact: { path: 'non-existent-model.json', classes: ['INTENT_A'] }
  };
  assert.throws(
    () => reg.resolveClassifier(strictPack),
    { code: 'ERR_DOMAIN_MODEL_MISSING' }
  );
});

runTest('4.7 Registry clearCache empties cache completely', () => {
  const reg = new DomainModelRegistry();
  reg.resolveClassifier(EFS_DOMAIN_PACK);
  reg.resolveClassifier(SAMPLE_RETAIL_PACK);
  assert.ok(reg.size >= 2);
  reg.clearCache();
  assert.strictEqual(reg.size, 0);
  assert.strictEqual(reg.hasClassifier('efs-erp'), false);
  assert.strictEqual(reg.hasClassifier('retail-pos'), false);
});

// ---------------------------------------------------------------------------
// SUITE 5: Cross-Domain Concurrency and Isolation
// ---------------------------------------------------------------------------
console.log('\n--- 5. Cross-Domain Concurrency & Isolation Tests ---');

// Ensure SAMPLE_RETAIL_PACK is registered in defaultDomainRegistry for testing
if (!defaultDomainRegistry.hasDomainPack(SAMPLE_RETAIL_PACK.id)) {
  defaultDomainRegistry.registerDomainPack(SAMPLE_RETAIL_PACK);
}

runTest('5.1 Alternating queries across EFS and Retail preserve complete domain separation', () => {
  const efsQuery = 'Show customer balance for C8604';
  const retailQuery = 'What is the price of barcode SKU-100234?';

  for (let i = 0; i < 20; i++) {
    const efsRes = processDomainQuery(efsQuery, { domainId: 'efs-erp', domainPack: EFS_DOMAIN_PACK });
    assert.strictEqual(efsRes.intent, 'GET_ACCOUNT_BALANCE');
    assert.strictEqual(efsRes.domainId, 'efs-erp');

    const retRes = processDomainQuery(retailQuery, { domainId: 'retail-pos', domainPack: SAMPLE_RETAIL_PACK });
    assert.strictEqual(retRes.intent, 'CHECK_PRICE');
    assert.strictEqual(retRes.domainId, 'retail-pos');
  }
});

runTest('5.2 EFS query routed through Retail pack strictly yields OUT_OF_SCOPE', () => {
  const res = processDomainQuery('How much did Vinoth sell this month?', { domainId: 'retail-pos', domainPack: SAMPLE_RETAIL_PACK });
  assert.strictEqual(res.intent, 'OUT_OF_SCOPE');
  assert.strictEqual(res.domainId, 'retail-pos');
});

runTest('5.3 Retail query routed through EFS pack strictly yields OUT_OF_SCOPE', () => {
  const res = processDomainQuery('What is the price of barcode SKU-100234?', { domainId: 'efs-erp', domainPack: EFS_DOMAIN_PACK });
  assert.strictEqual(res.intent, 'OUT_OF_SCOPE');
  assert.strictEqual(res.domainId, 'efs-erp');
});

// ---------------------------------------------------------------------------
// SUITE 6: Backward Compatibility & Contract Preservation
// ---------------------------------------------------------------------------
console.log('\n--- 6. Backward Compatibility & Public Export Tests ---');

runTest('6.1 processQuery legacy invocations maintain 100% output schema parity', () => {
  const res = processQuery('Show customer balance for C8604');
  assert.strictEqual(res.intent, 'GET_ACCOUNT_BALANCE');
  assert.ok(res.confidence >= 0.85);

  const requiredProps = [
    'originalQuery',
    'detectedLanguage',
    'tokens',
    'normalizedQuery',
    'protectedEntities',
    'isValid',
    'intent',
    'confidence',
    'rawConfidence',
    'calibratedConfidence',
    'topIntent',
    'secondBestIntent',
    'margin',
    'classificationStatus',
    'alternatives',
    'needsClarification',
    'entities',
    'slots',
    'ast'
  ];

  for (const prop of requiredProps) {
    assert.ok(prop in res, `Missing expected property: ${prop}`);
  }
});

runTest('6.2 All public exports exist and are valid functions or objects', () => {
  const nlp = require('../index');
  assert.strictEqual(typeof nlp.processQuery, 'function');
  assert.strictEqual(typeof nlp.processDomainQuery, 'function');
  assert.strictEqual(typeof nlp.getClassifier, 'function');
  assert.strictEqual(typeof nlp.IDomainClassifier, 'function');
  assert.strictEqual(typeof nlp.CLASSIFIER_TYPES, 'object');
  assert.strictEqual(typeof nlp.CLASSIFICATION_STATUS, 'object');
  assert.strictEqual(typeof nlp.validateClassifierContract, 'function');
  assert.strictEqual(typeof nlp.createClassificationResult, 'function');
  assert.strictEqual(typeof nlp.DomainModelRegistry, 'function');
  assert.strictEqual(typeof nlp.defaultModelRegistry, 'object');
  assert.strictEqual(typeof nlp.EfsClassifierAdapter, 'function');
  assert.strictEqual(typeof nlp.RetailRuleClassifierAdapter, 'function');
});

console.log('\n======================================================');
console.log(`  PHASE 5.5.1 TEST RESULTS: ${passedTests}/${totalTests} PASSED (100.0%)`);
console.log('======================================================\n');
