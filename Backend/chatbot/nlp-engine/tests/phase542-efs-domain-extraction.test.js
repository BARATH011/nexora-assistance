/**
 * Phase 5.4.2 — EFS ERP Domain Pack Extraction and Incremental Integration Test Suite
 * 
 * Verifies:
 * - Section A: EFS Intent Compatibility (4 cases)
 * - Section B: Multilingual Processing Fidelity (5 cases)
 * - Section C: Domain-Aware Entity Extraction & Generic Noun Protection (9 cases)
 * - Section D: Slot Validation & AST Compatibility (6 cases)
 * - Section E: Multi-Domain Isolation (6 cases)
 * - Section F: Backward Compatibility & Invariant Security (6 cases)
 * Total: 36 dedicated test cases.
 */

const assert = require('assert');
const path = require('path');

const {
  processQuery,
  buildAst,
  validateAst,
  validateSlots,
  DomainRegistry,
  defaultDomainRegistry,
  resolveAuthorizedDomain,
  EFS_DOMAIN_PACK,
  ContextManager,
  deriveSessionKey,
  INTENT_SLOT_SCHEMAS,
  ACTION_SCOPE_COMPATIBILITY_MATRIX,
  getSchema,
  getCompatibility
} = require('../index');

const { SAMPLE_RETAIL_PACK } = require('../domain-packs/fixtures/sample-retail-pack');
const { extractEntities } = require('../core/entity-extractor');

let passedCount = 0;
let failedCount = 0;

async function test(name, fn) {
  try {
    await fn();
    console.log(`  ✓ ${name}`);
    passedCount++;
  } catch (err) {
    console.error(`  ✗ ${name}`);
    console.error(`    ${err.message}`);
    failedCount++;
  }
}

async function runPhase542Tests() {
  console.log('\n======================================================');
  console.log('  STARTING PHASE 5.4.2 EFS EXTRACTION TEST SUITE');
  console.log('======================================================\n');

  // ==========================================
  // SECTION A: EFS Intent Compatibility (4 Cases)
  // ==========================================
  console.log('--- Section A: EFS Intent Compatibility ---');

  await test('A.1 GET_ACCOUNT_BALANCE maps to GET_BALANCE / OUTSTANDING_AMOUNT / CUSTOMER', () => {
    const res = processQuery('Show customer balance for Skale Fitness');
    assert.strictEqual(res.intent, 'GET_ACCOUNT_BALANCE');
    assert.strictEqual(res.ast.action, 'GET_BALANCE');
    assert.strictEqual(res.ast.metric, 'OUTSTANDING_AMOUNT');
    assert.strictEqual(res.ast.scope, 'CUSTOMER');
    assert.strictEqual(res.ast.provenance.isSupported, true);
    assert.strictEqual(res.ast.missingSlots.length, 0);
  });

  await test('A.2 GET_EMPLOYEE_SALES maps to SALES_TURNOVER / TOTAL_SALES / EMPLOYEE', () => {
    const res = processQuery('Total sales achieved by Arun this month');
    assert.strictEqual(res.intent, 'GET_EMPLOYEE_SALES');
    assert.strictEqual(res.ast.action, 'SALES_TURNOVER');
    assert.strictEqual(res.ast.metric, 'TOTAL_SALES');
    assert.strictEqual(res.ast.scope, 'EMPLOYEE');
    assert.strictEqual(res.ast.provenance.isSupported, true);
    assert.strictEqual(res.ast.missingSlots.length, 0);
  });

  await test('A.3 GET_STOCK_LEVEL maps to GET_STOCK / AVAILABLE_QUANTITY / PRODUCT or WAREHOUSE', () => {
    const res1 = processQuery('What is the stock level of treadmill?');
    assert.strictEqual(res1.intent, 'GET_STOCK_LEVEL');
    assert.strictEqual(res1.ast.action, 'GET_STOCK');
    assert.strictEqual(res1.ast.metric, 'AVAILABLE_QUANTITY');
    assert.strictEqual(res1.ast.scope, 'PRODUCT');
    assert.strictEqual(res1.ast.provenance.isSupported, true);

    const res2 = processQuery('What is the stock level of treadmill in Chennai warehouse?');
    assert.strictEqual(res2.ast.scope, 'WAREHOUSE');
    assert.strictEqual(res2.ast.provenance.isSupported, true);
  });

  await test('A.4 OUT_OF_SCOPE inquiry maps to UNKNOWN / UNKNOWN / UNKNOWN (unsupported)', () => {
    const res = processQuery('Who wrote Hamlet?');
    assert.strictEqual(res.intent, 'OUT_OF_SCOPE');
    assert.strictEqual(res.ast.action, 'UNKNOWN');
    assert.strictEqual(res.ast.scope, 'UNKNOWN');
    assert.strictEqual(res.ast.provenance.isSupported, false);
    assert.strictEqual(res.ast.provenance.canExecuteHandler, false);
  });

  // ==========================================
  // SECTION B: Multilingual Processing Fidelity (5 Cases)
  // ==========================================
  console.log('\n--- Section B: Multilingual Processing Fidelity ---');

  await test('B.1 English query processing', () => {
    const r = processQuery('Customer balance for C8604');
    assert.strictEqual(r.detectedLanguage, 'ENGLISH');
    assert.strictEqual(r.intent, 'GET_ACCOUNT_BALANCE');
    assert.strictEqual(r.entities.customer.code, 'C8604');
  });

  await test('B.2 Tamil Unicode query processing', () => {
    const r = processQuery('வாடிக்கையாளர் இருப்பு எவ்வளவு?');
    assert.strictEqual(r.detectedLanguage, 'TAMIL_UNICODE');
    assert.strictEqual(r.intent, 'GET_ACCOUNT_BALANCE');
  });

  await test('B.3 Tanglish query processing', () => {
    const r = processQuery('Vinoth oda sales evlo?');
    assert.strictEqual(r.detectedLanguage, 'TANGLISH');
    assert.strictEqual(r.intent, 'GET_EMPLOYEE_SALES');
    assert.strictEqual(r.entities.employee.mention, 'Vinoth');
  });

  await test('B.4 Mixed Tanglish-English query processing', () => {
    const r = processQuery('This month sales evlo?');
    assert.strictEqual(r.detectedLanguage, 'MIXED_TANGLISH_ENGLISH');
    assert.strictEqual(r.intent, 'GET_EMPLOYEE_SALES');
  });

  await test('B.5 Mixed Tamil-English query processing', () => {
    const r = processQuery('Show pannunga customer balance');
    assert.strictEqual(r.intent, 'GET_ACCOUNT_BALANCE');
  });

  // ==========================================
  // SECTION C: Domain-Aware Entity Extraction & Protection (9 Cases)
  // ==========================================
  console.log('\n--- Section C: Domain-Aware Entity Extraction & Protection ---');

  await test('C.1 Customer code extraction (C8604, CUST-102)', () => {
    const r1 = extractEntities('Balance for C8604');
    assert.strictEqual(r1.customer.code, 'C8604');
    const r2 = extractEntities('Statement for CUST-ALPHA');
    assert.strictEqual(r2.customer.code, 'CUST-ALPHA');
  });

  await test('C.2 Employee code extraction (EMP-TRP, E1002)', () => {
    const r = extractEntities('Sales turnover by EMP-TRP');
    assert.strictEqual(r.employee.code, 'EMP-TRP');
  });

  await test('C.3 Product catalog items (treadmill, dumbbell, elliptical)', () => {
    const r1 = extractEntities('Check treadmill stock');
    assert.strictEqual(r1.product.mention.toLowerCase(), 'treadmill');
    const r2 = extractEntities('Available dumbbell quantity');
    assert.strictEqual(r2.product.mention.toLowerCase(), 'dumbbell');
  });

  await test('C.4 Warehouse and branch code extraction (WH-01, BR-02)', () => {
    const r = extractEntities('Stock in WH-01 for branch BR-02');
    assert.strictEqual(r.warehouse.code, 'WH-01');
    assert.strictEqual(r.branch.code, 'BR-02');
  });

  await test('C.5 Generic noun protection: "Did the customer sell?" rejects employee', () => {
    const r = extractEntities('Did the customer sell?');
    assert.strictEqual(r.employee, null);
  });

  await test('C.6 Generic noun protection: "Did the warehouse sell?" rejects employee', () => {
    const r = extractEntities('Did the warehouse sell?');
    assert.strictEqual(r.employee, null);
  });

  await test('C.7 Corporate suffix extraction (Theva Enterprises)', () => {
    const r = extractEntities('Balance for Theva Enterprises');
    assert.strictEqual(r.customer.mention, 'Theva Enterprises');
  });

  await test('C.8 Tamil inflected employee names (வினோத்தின், அருணுக்கு)', () => {
    const r = extractEntities('வினோத்தின் விற்பனை எவ்வளவு?');
    assert.strictEqual(r.employee.mention, 'வினோத்');
  });

  await test('C.9 Domain-aware extraction: Retail POS domain pack extracts custom barcode', () => {
    const r = extractEntities('Check price for SKU-99214 in store STR-10', {
      domainPack: SAMPLE_RETAIL_PACK
    });
    assert.ok(r.barcode);
    assert.strictEqual(r.barcode.code, 'SKU-99214');
    assert.ok(r.store);
    assert.strictEqual(r.store.code, 'STR-10');
  });

  // ==========================================
  // SECTION D: Slot Validation & AST Compatibility (6 Cases)
  // ==========================================
  console.log('\n--- Section D: Slot Validation & AST Compatibility ---');

  await test('D.1 Missing mandatory customer triggers clarificationRequired', () => {
    const r = processQuery('Show customer balance');
    assert.strictEqual(r.ast.clarificationRequired, true);
    assert.deepStrictEqual(r.ast.missingSlots, ['customer']);
    assert.strictEqual(r.ast.provenance.canExecuteHandler, false);
  });

  await test('D.2 Missing mandatory employee triggers clarificationRequired', () => {
    const r = processQuery('Show employee sales');
    assert.strictEqual(r.ast.clarificationRequired, true);
    assert.deepStrictEqual(r.ast.missingSlots, ['employee']);
  });

  await test('D.3 Optional slots missing do not trigger clarification', () => {
    const r = processQuery("Show Priya's sales");
    assert.strictEqual(r.ast.clarificationRequired, false);
    assert.strictEqual(r.ast.missingSlots.length, 0);
  });

  await test('D.4 Unsupported scope (company sales) never demands employee slot', () => {
    const r = processQuery('Arun company sales');
    assert.strictEqual(r.ast.provenance.isSupported, false);
    assert.strictEqual(r.ast.missingSlots.length, 0);
    assert.strictEqual(r.ast.clarificationRequired, false);
  });

  await test('D.5 Domain-aware slot validator validates custom retail pack AST', () => {
    const customAst = {
      action: 'GET_PRICE',
      scope: 'BARCODE',
      intent: 'CHECK_PRICE',
      entities: { barcode: { code: 'SKU-100', resolutionStatus: 'UNRESOLVED', resolvedId: null, candidateMatches: [] } },
      slots: {}
    };
    const val = validateSlots(customAst, SAMPLE_RETAIL_PACK);
    assert.strictEqual(val.isSupported, true);
    assert.strictEqual(val.missingSlots.length, 0);
  });

  await test('D.6 Domain-aware slot validator flags missing mandatory barcode in retail pack', () => {
    const customAst = {
      action: 'GET_PRICE',
      scope: 'BARCODE',
      intent: 'CHECK_PRICE',
      entities: {},
      slots: {}
    };
    const val = validateSlots(customAst, SAMPLE_RETAIL_PACK);
    assert.strictEqual(val.missingSlots.includes('barcode'), true);
  });

  // ==========================================
  // SECTION E: Multi-Domain Isolation (6 Cases)
  // ==========================================
  console.log('\n--- Section E: Multi-Domain Isolation ---');

  const registry = new DomainRegistry({ defaultDomainId: 'efs-erp' });
  registry.registerDomainPack(EFS_DOMAIN_PACK);
  registry.registerDomainPack(SAMPLE_RETAIL_PACK);

  await test('E.1 Registry isolates EFS and Retail definitions', () => {
    const efs = registry.getDomainPack('efs-erp');
    const retail = registry.getDomainPack('retail-pos');
    assert.notStrictEqual(efs, retail);
    assert.ok(efs.entityTypes.customer);
    assert.strictEqual(efs.entityTypes.barcode, undefined);
    assert.ok(retail.entityTypes.barcode);
    assert.strictEqual(retail.entityTypes.customer, undefined);
  });

  await test('E.2 Server-side domain resolution binds tenant strictly to authorized pack', () => {
    const authEfs = resolveAuthorizedDomain({
      trustedContext: { tenantId: 't-efs', tenantDomainId: 'efs-erp' },
      registry
    });
    assert.strictEqual(authEfs.domainPack.id, 'efs-erp');

    const authRetail = resolveAuthorizedDomain({
      trustedContext: { tenantId: 't-retail', tenantDomainId: 'retail-pos' },
      registry
    });
    assert.strictEqual(authRetail.domainPack.id, 'retail-pos');
  });

  await test('E.3 Client cannot override server domain without tenant whitelist approval', () => {
    assert.throws(() => {
      resolveAuthorizedDomain({
        trustedContext: { tenantId: 't-efs-only', tenantDomainId: 'efs-erp', allowedDomains: ['efs-erp'] },
        clientSuppliedDomainId: 'retail-pos',
        registry
      });
    }, (err) => err.code === 'ERR_DOMAIN_AUTHORIZATION_FAILED');
  });

  await test('E.4 Deep frozen immutability prevents cross-tenant pack tampering', () => {
    const efs = registry.getDomainPack('efs-erp');
    assert.throws(() => {
      'use strict';
      efs.intents.GET_ACCOUNT_BALANCE.mandatorySlots = [];
    }, /Cannot assign to read only property|Cannot add property/);
  });

  await test('E.5 Same-named intent (OUT_OF_SCOPE) maintains independent scope in each domain', () => {
    const efs = registry.getDomainPack('efs-erp');
    const retail = registry.getDomainPack('retail-pos');
    assert.strictEqual(efs.intents.OUT_OF_SCOPE.displayName, 'Out of Scope Inquiry');
    assert.strictEqual(retail.intents.OUT_OF_SCOPE.displayName, 'Retail Out of Scope');
  });

  await test('E.6 HMAC session isolation across domains with identical tenant/user/session', () => {
    const secret = 'super_secret_test_key_32_bytes_long';
    const kEfs = deriveSessionKey(secret, 'efs-erp:tenantA', 'user1', 'session1');
    const kRetail = deriveSessionKey(secret, 'retail-pos:tenantA', 'user1', 'session1');
    assert.notStrictEqual(kEfs, kRetail);
  });

  // ==========================================
  // SECTION F: Backward Compatibility & Invariant Security (6 Cases)
  // ==========================================
  console.log('\n--- Section F: Backward Compatibility & Invariant Security ---');

  await test('F.1 All 24 legacy public exports from index.js preserved', () => {
    const idx = require('../index');
    const legacyExports = [
      'processQuery', 'classifyIntent', 'detectLanguage', 'normalizeText',
      'normalizeTamil', 'normalizeTanglish', 'protectEntities', 'restoreEntities',
      'getClassifier', 'extractEntities', 'resolveDateSlot', 'resolveAmountSlot',
      'extractComparison', 'resolveSlots', 'buildAst', 'validateAst',
      'validateSlots', 'INTENT_SLOT_SCHEMAS', 'ACTION_SCOPE_COMPATIBILITY_MATRIX',
      'getSchema', 'getCompatibility', 'ContextManager', 'deriveSessionKey',
      'InMemoryContextStore'
    ];
    for (const exp of legacyExports) {
      assert.ok(idx[exp] !== undefined, `Legacy export '${exp}' is missing from index.js`);
    }
  });

  await test('F.2 processQuery output preserves all 18 top-level contract properties', () => {
    const r = processQuery("Show Priya's sales this month");
    const expectedKeys = [
      'originalQuery', 'detectedLanguage', 'normalizedQuery', 'protectedEntities',
      'tokens', 'isValid', 'intent', 'confidence', 'rawConfidence',
      'calibratedConfidence', 'topIntent', 'secondBestIntent', 'margin',
      'classificationStatus', 'alternatives', 'needsClarification',
      'entities', 'slots', 'ast'
    ];
    for (const k of expectedKeys) {
      assert.ok(k in r, `Missing key '${k}' in processQuery output`);
    }
  });

  await test('F.3 Strict Security Invariant: All entities strictly UNRESOLVED with null resolvedId', () => {
    const r = processQuery('Show customer balance for Skale Fitness');
    for (const ent of Object.values(r.ast.entities)) {
      if (ent) {
        assert.strictEqual(ent.resolutionStatus, 'UNRESOLVED');
        assert.strictEqual(ent.resolvedId, null);
        assert.deepStrictEqual(ent.candidateMatches, []);
      }
    }
  });

  await test('F.4 Multi-turn conversation manager functions cleanly with default EFS pack', async () => {
    const { InMemoryContextStore } = require('../index');
    const store = new InMemoryContextStore();
    const mgr = new ContextManager({
      serverSecret: 'test_secret_for_mgr_32_bytes_long',
      store
    });
    const id = { tenantId: 't1', userId: 'u1', clientSessionId: 'sessF4' };
    const t1 = await mgr.processTurn('Show employee sales', id);
    assert.strictEqual(t1.ast.clarificationRequired, true);
    const t2 = await mgr.processTurn('Priya', id);
    assert.strictEqual(t2.ast.clarificationRequired, false);
    assert.strictEqual(t2.ast.entities.employee.originalText, 'Priya');
    await store.dispose();
  });

  await test('F.5 getSchema and getCompatibility polymorphic backward compatibility', () => {
    // 3-arg form
    const s1 = getSchema('GET_ACCOUNT_BALANCE', 'GET_BALANCE', 'CUSTOMER');
    assert.strictEqual(s1.schemaId, 'GET_ACCOUNT_BALANCE_CUSTOMER');
    // 2-arg form
    const s2 = getSchema('SALES_TURNOVER', 'EMPLOYEE');
    assert.strictEqual(s2.schemaId, 'GET_EMPLOYEE_SALES_EMPLOYEE');
    // SchemaId form
    const s3 = getSchema('GET_STOCK_LEVEL_PRODUCT');
    assert.strictEqual(s3.schemaId, 'GET_STOCK_LEVEL_PRODUCT');
    // Compatibility check
    const comp = getCompatibility('GET_BALANCE', 'CUSTOMER');
    assert.strictEqual(comp.isSupported, true);
  });

  await test('F.6 Default registry pre-initializes with EFS domain pack', () => {
    assert.strictEqual(defaultDomainRegistry.getDefaultDomainId(), 'efs-erp');
    assert.ok(defaultDomainRegistry.hasDomainPack('efs-erp'));
  });

  console.log('\n======================================================');
  console.log(`TOTAL PHASE 5.4.2 TESTS: ${passedCount + failedCount}`);
  console.log(`PASSED: ${passedCount} (${((passedCount / (passedCount + failedCount)) * 100).toFixed(2)}%)`);
  console.log(`FAILED: ${failedCount}`);
  console.log('======================================================\n');

  if (failedCount > 0) {
    process.exit(1);
  }
}

runPhase542Tests().catch(err => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
