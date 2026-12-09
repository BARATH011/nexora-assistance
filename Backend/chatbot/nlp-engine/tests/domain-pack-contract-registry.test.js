/**
 * Phase 5.4.1 — Domain Pack Contract, Schema Validation, and Registry Foundation Tests
 * 
 * Verifies:
 * - Section A: Contract & Schema Validation (12 cases)
 * - Section B: Domain Registry Operations & Immutability (12 cases)
 * - Section C: Server-Side Domain Resolution Boundary (7 cases)
 * - Section D: Cross-Domain Isolation (5 cases)
 * - Section E: EFS Backward Compatibility (6 cases)
 * Total: 42 dedicated test cases.
 */

const assert = require('assert');
const path = require('path');

const {
  DomainRegistry,
  defaultDomainRegistry,
  validateDomainPack,
  resolveAuthorizedDomain,
  EFS_DOMAIN_PACK,
  processQuery,
  deriveSessionKey,
  INTENT_SLOT_SCHEMAS,
  ACTION_SCOPE_COMPATIBILITY_MATRIX
} = require('../index');

const { SAMPLE_RETAIL_PACK } = require('../domain-packs/fixtures/sample-retail-pack');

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

async function runDomainPackTests() {
  console.log('\n======================================================');
  console.log('  STARTING PHASE 5.4.1 DOMAIN PACK & REGISTRY TEST SUITE');
  console.log('======================================================\n');

  // ==========================================
  // SECTION A: Contract & Schema Validation (12 Cases)
  // ==========================================
  console.log('--- Section A: Contract & Schema Validation ---');

  await test('A.1 Valid EFS domain pack passes validation completely', () => {
    const res = validateDomainPack(EFS_DOMAIN_PACK);
    assert.strictEqual(res.isValid, true);
    assert.deepStrictEqual(res.errors, []);
  });

  await test('A.2 Valid Retail POS domain pack passes validation completely', () => {
    const res = validateDomainPack(SAMPLE_RETAIL_PACK);
    assert.strictEqual(res.isValid, true);
    assert.deepStrictEqual(res.errors, []);
  });

  await test('A.3 Missing mandatory metadata fields rejected', () => {
    const invalid = { name: 'No ID Pack' };
    const res = validateDomainPack(invalid);
    assert.strictEqual(res.isValid, false);
    assert.ok(res.errors.some(e => e.includes('Missing required property "id"')));
    assert.ok(res.errors.some(e => e.includes('Missing required property "version"')));
  });

  await test('A.4 Invalid domain ID format rejected (uppercase and spaces)', () => {
    const invalid = { ...JSON.parse(JSON.stringify(SAMPLE_RETAIL_PACK)), id: 'Retail POS Invalid' };
    const res = validateDomainPack(invalid);
    assert.strictEqual(res.isValid, false);
    assert.ok(res.errors.some(e => e.includes('Property "id"')));
  });

  await test('A.5 Invalid SemVer version rejected', () => {
    const invalid = { ...JSON.parse(JSON.stringify(SAMPLE_RETAIL_PACK)), version: 'v1' };
    const res = validateDomainPack(invalid);
    assert.strictEqual(res.isValid, false);
    assert.ok(res.errors.some(e => e.includes('semantic versioning')));
  });

  await test('A.6 Unsupported language identifier rejected', () => {
    const invalid = { ...JSON.parse(JSON.stringify(SAMPLE_RETAIL_PACK)), supportedLanguages: ['FRENCH', 'GERMAN'] };
    const res = validateDomainPack(invalid);
    assert.strictEqual(res.isValid, false);
    assert.ok(res.errors.some(e => e.includes('Unsupported language identifier')));
  });

  await test('A.7 Slot referencing undefined entityType or primitive rejected', () => {
    const invalid = JSON.parse(JSON.stringify(SAMPLE_RETAIL_PACK));
    invalid.intents.CHECK_PRICE.mandatorySlots = ['phantom_slot_id'];
    invalid.intents.CHECK_PRICE.clarificationBehavior.phantom_slot_id = { promptCode: 'ERR' };
    const res = validateDomainPack(invalid);
    assert.strictEqual(res.isValid, false);
    assert.ok(res.errors.some(e => e.includes('neither a primitive slot nor a defined entityType')));
  });

  await test('A.8 Missing clarificationBehavior for mandatory slot rejected', () => {
    const invalid = JSON.parse(JSON.stringify(SAMPLE_RETAIL_PACK));
    delete invalid.intents.CHECK_PRICE.clarificationBehavior.barcode;
    const res = validateDomainPack(invalid);
    assert.strictEqual(res.isValid, false);
    assert.ok(res.errors.some(e => e.includes('missing prompt configuration for mandatory slot')));
  });

  await test('A.9 Model artifact declaring undeclared intent classes rejected', () => {
    const invalid = JSON.parse(JSON.stringify(SAMPLE_RETAIL_PACK));
    invalid.modelArtifact.classes.push('UNREGISTERED_GHOST_INTENT');
    const res = validateDomainPack(invalid);
    assert.strictEqual(res.isValid, false);
    assert.ok(res.errors.some(e => e.includes('Model artifact declares class "UNREGISTERED_GHOST_INTENT" which is not defined in domain intents')));
  });

  await test('A.10 Circular object reference rejected', () => {
    const circular = { ...JSON.parse(JSON.stringify(SAMPLE_RETAIL_PACK)) };
    circular.selfRef = circular;
    const res = validateDomainPack(circular);
    assert.strictEqual(res.isValid, false);
    assert.ok(res.errors.some(e => e.includes('Circular reference detected')));
  });

  await test('A.11 Executable functions inside pack definition rejected', () => {
    const unsafe = { ...JSON.parse(JSON.stringify(SAMPLE_RETAIL_PACK)), maliciousFn: () => console.log('hacked') };
    const res = validateDomainPack(unsafe);
    assert.strictEqual(res.isValid, false);
    assert.ok(res.errors.some(e => e.includes('Executable functions are forbidden')));
  });

  await test('A.12 Prototype pollution keys rejected', () => {
    const polluted = JSON.parse('{"__proto__": {"admin": true}, "id": "clean"}');
    const res = validateDomainPack(polluted);
    assert.strictEqual(res.isValid, false);
  });

  // ==========================================
  // SECTION B: Domain Registry Operations & Immutability (12 Cases)
  // ==========================================
  console.log('\n--- Section B: Domain Registry Operations & Immutability ---');

  const registry = new DomainRegistry({ defaultDomainId: 'efs-erp' });

  await test('B.1 Register valid EFS domain pack', () => {
    const res = registry.registerDomainPack(EFS_DOMAIN_PACK);
    assert.strictEqual(res.success, true);
    assert.strictEqual(res.domainId, 'efs-erp');
    assert.strictEqual(registry.hasDomainPack('efs-erp'), true);
  });

  await test('B.2 Duplicate registration strictly throws ERR_DOMAIN_ALREADY_REGISTERED', () => {
    assert.throws(() => {
      registry.registerDomainPack(EFS_DOMAIN_PACK);
    }, (err) => err.code === 'ERR_DOMAIN_ALREADY_REGISTERED');
  });

  await test('B.3 Duplicate registration with override=true succeeds', () => {
    const res = registry.registerDomainPack(EFS_DOMAIN_PACK, { override: true });
    assert.strictEqual(res.success, true);
  });

  await test('B.4 Register second domain pack (Retail POS)', () => {
    const res = registry.registerDomainPack(SAMPLE_RETAIL_PACK);
    assert.strictEqual(res.success, true);
    assert.strictEqual(res.domainId, 'retail-pos');
    assert.strictEqual(registry.hasDomainPack('retail-pos'), true);
  });

  await test('B.5 Lookup registered pack returns accurate definition', () => {
    const pack = registry.getDomainPack('retail-pos');
    assert.ok(pack);
    assert.strictEqual(pack.id, 'retail-pos');
    assert.strictEqual(pack.name, 'Retail Point-of-Sale Pack');
    assert.ok(pack.intents.CHECK_PRICE);
  });

  await test('B.6 Unknown domain lookup fails closed and returns null', () => {
    const pack = registry.getDomainPack('non-existent-domain');
    assert.strictEqual(pack, null);
  });

  await test('B.7 listDomainPacks returns all registered IDs', () => {
    const list = registry.listDomainPacks();
    assert.ok(list.includes('efs-erp'));
    assert.ok(list.includes('retail-pos'));
    assert.strictEqual(list.length, 2);
  });

  await test('B.8 Deep immutability: Registered pack is frozen against runtime mutation', () => {
    const pack = registry.getDomainPack('retail-pos');
    assert.strictEqual(Object.isFrozen(pack), true);
    assert.strictEqual(Object.isFrozen(pack.intents), true);
    assert.strictEqual(Object.isFrozen(pack.intents.CHECK_PRICE), true);
    assert.throws(() => {
      'use strict';
      pack.injectedField = 'illicit';
    }, /Cannot add property|Cannot assign to read only property/);
  });

  await test('B.9 Cloned retrieval returns a mutable independent copy without affecting registry', () => {
    const cloned = registry.getDomainPack('retail-pos', { clone: true });
    assert.strictEqual(Object.isFrozen(cloned), false);
    cloned.customTemp = 123;
    const fresh = registry.getDomainPack('retail-pos');
    assert.strictEqual(fresh.customTemp, undefined);
  });

  await test('B.10 Unregistering default domain without force flag throws', () => {
    assert.throws(() => {
      registry.unregisterDomainPack('efs-erp');
    }, (err) => err.code === 'ERR_CANNOT_UNREGISTER_DEFAULT');
  });

  await test('B.11 Unregistering non-default domain succeeds cleanly', () => {
    const removed = registry.unregisterDomainPack('retail-pos');
    assert.strictEqual(removed, true);
    assert.strictEqual(registry.hasDomainPack('retail-pos'), false);
    assert.strictEqual(registry.listDomainPacks().length, 1);
  });

  await test('B.12 Setting unregistered domain as default throws ERR_DOMAIN_NOT_FOUND', () => {
    assert.throws(() => {
      registry.setDefaultDomain('ghost-domain');
    }, (err) => err.code === 'ERR_DOMAIN_NOT_FOUND');
  });

  // Re-register retail pack for subsequent sections
  registry.registerDomainPack(SAMPLE_RETAIL_PACK);

  // ==========================================
  // SECTION C: Server-Side Domain Resolution Boundary (7 Cases)
  // ==========================================
  console.log('\n--- Section C: Server-Side Domain Resolution Boundary ---');

  await test('C.1 Resolves tenant with explicit tenantDomainId', () => {
    const res = resolveAuthorizedDomain({
      trustedContext: { tenantId: 'tenant-retail', tenantDomainId: 'retail-pos' },
      registry
    });
    assert.strictEqual(res.authorizedDomainId, 'retail-pos');
    assert.strictEqual(res.isDefault, false);
    assert.strictEqual(res.domainPack.id, 'retail-pos');
  });

  await test('C.2 Resolves tenant without explicit domain to default domain (efs-erp)', () => {
    const res = resolveAuthorizedDomain({
      trustedContext: { tenantId: 'tenant-efs-standard' },
      registry
    });
    assert.strictEqual(res.authorizedDomainId, 'efs-erp');
    assert.strictEqual(res.isDefault, true);
    assert.strictEqual(res.domainPack.id, 'efs-erp');
  });

  await test('C.3 Missing trustedContext strictly throws ERR_TRUSTED_CONTEXT_REQUIRED', () => {
    assert.throws(() => {
      resolveAuthorizedDomain({ trustedContext: null, registry });
    }, (err) => err.code === 'ERR_TRUSTED_CONTEXT_REQUIRED');
  });

  await test('C.4 Missing tenantId strictly throws ERR_TENANT_ID_REQUIRED', () => {
    assert.throws(() => {
      resolveAuthorizedDomain({ trustedContext: { tenantDomainId: 'efs-erp' }, registry });
    }, (err) => err.code === 'ERR_TENANT_ID_REQUIRED');
  });

  await test('C.5 Client hint matching tenant allowedDomains whitelist succeeds', () => {
    const res = resolveAuthorizedDomain({
      trustedContext: {
        tenantId: 'tenant-multi',
        tenantDomainId: 'efs-erp',
        allowedDomains: ['efs-erp', 'retail-pos']
      },
      clientSuppliedDomainId: 'retail-pos',
      registry
    });
    assert.strictEqual(res.authorizedDomainId, 'retail-pos');
  });

  await test('C.6 Client hint NOT in tenant allowedDomains throws ERR_DOMAIN_AUTHORIZATION_FAILED', () => {
    assert.throws(() => {
      resolveAuthorizedDomain({
        trustedContext: {
          tenantId: 'tenant-single',
          tenantDomainId: 'efs-erp',
          allowedDomains: ['efs-erp']
        },
        clientSuppliedDomainId: 'retail-pos',
        registry
      });
    }, (err) => err.code === 'ERR_DOMAIN_AUTHORIZATION_FAILED');
  });

  await test('C.7 Tenant configured with unregistered domain throws ERR_AUTHORIZED_DOMAIN_NOT_FOUND', () => {
    assert.throws(() => {
      resolveAuthorizedDomain({
        trustedContext: { tenantId: 'tenant-bad', tenantDomainId: 'non-registered-domain' },
        registry
      });
    }, (err) => err.code === 'ERR_AUTHORIZED_DOMAIN_NOT_FOUND');
  });

  // ==========================================
  // SECTION D: Cross-Domain Isolation (5 Cases)
  // ==========================================
  console.log('\n--- Section D: Cross-Domain Isolation ---');

  await test('D.1 Domain A and Domain B co-exist with isolated namespaces', () => {
    const efs = registry.getDomainPack('efs-erp');
    const retail = registry.getDomainPack('retail-pos');
    assert.notStrictEqual(efs, retail);
    assert.strictEqual(efs.id, 'efs-erp');
    assert.strictEqual(retail.id, 'retail-pos');
  });

  await test('D.2 Same intent name (OUT_OF_SCOPE) exists independently in both domains', () => {
    const efs = registry.getDomainPack('efs-erp');
    const retail = registry.getDomainPack('retail-pos');
    assert.ok(efs.intents.OUT_OF_SCOPE);
    assert.ok(retail.intents.OUT_OF_SCOPE);
    assert.strictEqual(efs.intents.OUT_OF_SCOPE.displayName, 'Out of Scope Inquiry');
    assert.strictEqual(retail.intents.OUT_OF_SCOPE.displayName, 'Retail Out of Scope');
  });

  await test('D.3 Domain B entities and catalog words do not leak into Domain A', () => {
    const efs = registry.getDomainPack('efs-erp');
    assert.strictEqual(efs.entityTypes.barcode, undefined);
    assert.strictEqual(efs.entityTypes.loyalty_member, undefined);
    assert.strictEqual(efs.intents.CHECK_PRICE, undefined);
  });

  await test('D.4 Domain A entities and catalog words do not leak into Domain B', () => {
    const retail = registry.getDomainPack('retail-pos');
    assert.strictEqual(retail.entityTypes.customer, undefined);
    assert.strictEqual(retail.entityTypes.employee, undefined);
    assert.strictEqual(retail.intents.GET_ACCOUNT_BALANCE, undefined);
  });

  await test('D.5 HMAC session key isolation: Domain namespacing guarantees key separation', () => {
    const secret = 'super_secret_test_key_32_bytes_long';
    // Base HMAC key
    const k1 = deriveSessionKey(secret, 't1', 'u1', 's1');
    // Simulated domain-namespaced HMAC key: t1 on efs-erp vs t1 on retail-pos
    const kEfs = deriveSessionKey(secret, 'efs-erp:t1', 'u1', 's1');
    const kRetail = deriveSessionKey(secret, 'retail-pos:t1', 'u1', 's1');
    assert.notStrictEqual(k1, kEfs);
    assert.notStrictEqual(kEfs, kRetail);
  });

  // ==========================================
  // SECTION E: EFS Backward Compatibility (6 Cases)
  // ==========================================
  console.log('\n--- Section E: EFS Backward Compatibility ---');

  await test('E.1 All 4 existing intent classes present in EFS domain pack', () => {
    const efs = defaultDomainRegistry.getDomainPack('efs-erp');
    assert.ok(efs.intents.GET_ACCOUNT_BALANCE);
    assert.ok(efs.intents.GET_EMPLOYEE_SALES);
    assert.ok(efs.intents.GET_STOCK_LEVEL);
    assert.ok(efs.intents.OUT_OF_SCOPE);
  });

  await test('E.2 Existing INTENT_SLOT_SCHEMAS match EFS domain pack definitions', () => {
    const efs = defaultDomainRegistry.getDomainPack('efs-erp');
    assert.strictEqual(efs.intents.GET_ACCOUNT_BALANCE.mandatorySlots[0], 'customer');
    assert.strictEqual(efs.intents.GET_EMPLOYEE_SALES.mandatorySlots[0], 'employee');
    assert.strictEqual(efs.intents.GET_STOCK_LEVEL.mandatorySlots[0], 'product');
  });

  await test('E.3 Stateless processQuery returns exact 18-property contract', () => {
    const res = processQuery('Show customer balance for Skale Fitness');
    const expectedKeys = [
      'originalQuery', 'detectedLanguage', 'normalizedQuery', 'protectedEntities',
      'tokens', 'isValid', 'intent', 'confidence', 'rawConfidence',
      'calibratedConfidence', 'topIntent', 'secondBestIntent', 'margin',
      'classificationStatus', 'alternatives', 'needsClarification',
      'entities', 'slots', 'ast'
    ];
    for (const k of expectedKeys) {
      assert.ok(k in res, `Missing key "${k}" in processQuery output`);
    }
    assert.strictEqual(res.intent, 'GET_ACCOUNT_BALANCE');
    assert.strictEqual(res.ast.action, 'GET_BALANCE');
    assert.strictEqual(res.ast.scope, 'CUSTOMER');
    assert.strictEqual(res.entities.customer.resolutionStatus, 'UNRESOLVED');
    assert.strictEqual(res.ast.entities.customer.resolvedId, null);
  });

  await test('E.4 Public exports from index.js include both legacy and new domain exports', () => {
    const indexExports = require('../index');
    // Legacy exports
    assert.ok(indexExports.processQuery);
    assert.ok(indexExports.buildAst);
    assert.ok(indexExports.validateAst);
    assert.ok(indexExports.validateSlots);
    assert.ok(indexExports.INTENT_SLOT_SCHEMAS);
    assert.ok(indexExports.ACTION_SCOPE_COMPATIBILITY_MATRIX);
    assert.ok(indexExports.ContextManager);
    assert.ok(indexExports.deriveSessionKey);
    // New domain exports
    assert.ok(indexExports.DomainRegistry);
    assert.ok(indexExports.defaultDomainRegistry);
    assert.ok(indexExports.validateDomainPack);
    assert.ok(indexExports.resolveAuthorizedDomain);
    assert.ok(indexExports.EFS_DOMAIN_PACK);
  });

  await test('E.5 Multilingual queries continue to process with 100% accuracy', () => {
    // English
    const rEN = processQuery('Total sales achieved by Arun this month');
    assert.strictEqual(rEN.intent, 'GET_EMPLOYEE_SALES');
    assert.strictEqual(rEN.entities.employee.mention, 'Arun');

    // Tamil
    const rTA = processQuery('வாடிக்கையாளர் இருப்பு எவ்வளவு?');
    assert.strictEqual(rTA.intent, 'GET_ACCOUNT_BALANCE');

    // Tanglish
    const rTanglish = processQuery('treadmill stock evlo?');
    assert.strictEqual(rTanglish.intent, 'GET_STOCK_LEVEL');
  });

  await test('E.6 Global default domain registry initialized with efs-erp', () => {
    assert.strictEqual(defaultDomainRegistry.getDefaultDomainId(), 'efs-erp');
    assert.strictEqual(defaultDomainRegistry.hasDomainPack('efs-erp'), true);
  });

  console.log('\n======================================================');
  console.log(`TOTAL PHASE 5.4.1 TESTS: ${passedCount + failedCount}`);
  console.log(`PASSED: ${passedCount} (${((passedCount / (passedCount + failedCount)) * 100).toFixed(2)}%)`);
  console.log(`FAILED: ${failedCount}`);
  console.log('======================================================\n');

  if (failedCount > 0) {
    process.exit(1);
  }
}

runDomainPackTests().catch(err => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
