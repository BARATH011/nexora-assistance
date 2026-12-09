/**
 * Phase 5.4.3 Test Battery — Multi-Domain Runtime Integration and Isolation Verification
 * 
 * Verifies:
 * - A. Runtime Domain Selection (Authorized EFS/Retail, missing, unknown, unregistered, invalid, untrusted client hint, no fallback)
 * - B. Pipeline Consistency (single domain throughout, no hidden fallback, no mixed AST, no mixed entity definitions)
 * - C. Classifier Isolation (EFS intent, EFS-only under Retail, Retail intent, Retail-only under EFS, unsupported, missing metadata, out-of-scope)
 * - D. Entity and Slot Isolation (domain-specific entities, same-named entities, domain-specific slot schemas, invalid cross-domain slots, unknown entity types)
 * - E. Context and Clarification Isolation (separate conversations, cross-domain access attempt, cross-domain clarification attempt, intent switching, expiry, restoration)
 * - F. Concurrent Requests & Shared State (simultaneous requests, alternating requests, repeated switching, shared-state immutability)
 * - G. Backward Compatibility (legacy processQuery, public exports, 18 return properties, EFS intent behavior, context and clarification)
 */

const assert = require('assert');
const path = require('path');
const {
  processQuery,
  processDomainQuery,
  classifyIntent,
  buildAst,
  validateAst,
  validateSlots,
  ContextManager,
  deriveSessionKey,
  InMemoryContextStore,
  DomainRegistry,
  defaultDomainRegistry,
  validateDomainPack,
  resolveAuthorizedDomain,
  EFS_DOMAIN_PACK
} = require('../index');

const { SAMPLE_RETAIL_PACK } = require('../domain-packs/fixtures/sample-retail-pack');

// Ensure Retail POS domain pack is registered in defaultDomainRegistry for tests
if (!defaultDomainRegistry.hasDomainPack(SAMPLE_RETAIL_PACK.id)) {
  defaultDomainRegistry.registerDomainPack(SAMPLE_RETAIL_PACK);
}

let passed = 0;
let failed = 0;

function runTest(name, fn) {
  try {
    fn();
    console.log(`  ✓ ${name}`);
    passed++;
  } catch (err) {
    console.error(`  ✗ ${name}`);
    console.error(`    ${err.message}`);
    failed++;
  }
}

async function runAsyncTest(name, fn) {
  try {
    await fn();
    console.log(`  ✓ ${name}`);
    passed++;
  } catch (err) {
    console.error(`  ✗ ${name}`);
    console.error(`    ${err.message}`);
    failed++;
  }
}

async function runTestSuite() {
  console.log('\n======================================================');
  console.log('  STARTING PHASE 5.4.3 MULTI-DOMAIN RUNTIME ISOLATION SUITE');
  console.log('======================================================\n');

  // ========================================================
  // Section A: Runtime Domain Selection
  // ========================================================
  console.log('--- Section A: Runtime Domain Selection ---');

  runTest('A.1 Authorized EFS domain resolution via trustedContext', () => {
    const trustedContext = {
      tenantId: 'ten_efs_enterprise',
      tenantDomainId: 'efs-erp'
    };
    const res = processDomainQuery('Show customer balance for C8604', { trustedContext });
    assert.strictEqual(res.domainId, 'efs-erp');
    assert.strictEqual(res.executionMode, 'DOMAIN_AWARE');
    assert.strictEqual(res.intent, 'GET_ACCOUNT_BALANCE');
    assert.strictEqual(res.ast.action, 'GET_BALANCE');
  });

  runTest('A.2 Authorized Retail domain resolution via trustedContext', () => {
    const trustedContext = {
      tenantId: 'ten_retail_superstore',
      tenantDomainId: 'retail-pos'
    };
    const res = processDomainQuery('Check price of barcode SKU-100234', { trustedContext });
    assert.strictEqual(res.domainId, 'retail-pos');
    assert.strictEqual(res.executionMode, 'DOMAIN_AWARE');
    assert.strictEqual(res.intent, 'CHECK_PRICE');
    assert.strictEqual(res.ast.action, 'GET_PRICE');
    assert.strictEqual(res.ast.scope, 'BARCODE');
  });

  runTest('A.3 Missing domain context when strict execution requested throws', () => {
    assert.throws(() => {
      processDomainQuery('Show balance', {});
    }, (err) => {
      return err.code === 'ERR_DOMAIN_CONTEXT_REQUIRED';
    });

    assert.throws(() => {
      processQuery('Show balance', { strictDomain: true });
    }, (err) => {
      return err.code === 'ERR_DOMAIN_CONTEXT_REQUIRED';
    });
  });

  runTest('A.4 Unknown domain ID throws ERR_DOMAIN_NOT_FOUND', () => {
    assert.throws(() => {
      processDomainQuery('Check price', { domainId: 'unknown-domain-xyz' });
    }, (err) => {
      return err.code === 'ERR_DOMAIN_NOT_FOUND';
    });

    assert.throws(() => {
      processQuery('Check price', { domainId: 'unknown-domain-xyz' });
    }, (err) => {
      return err.code === 'ERR_DOMAIN_NOT_FOUND';
    });
  });

  runTest('A.5 Unregistered domain in tenant trustedContext throws ERR_AUTHORIZED_DOMAIN_NOT_FOUND', () => {
    const trustedContext = {
      tenantId: 'ten_pharma_co',
      tenantDomainId: 'pharma-erp-unregistered'
    };
    assert.throws(() => {
      processDomainQuery('Show batch', { trustedContext });
    }, (err) => {
      return err.code === 'ERR_AUTHORIZED_DOMAIN_NOT_FOUND';
    });
  });

  runTest('A.6 Invalid domain pack definition throws ERR_DOMAIN_PACK_INVALID', () => {
    const invalidPack = {
      id: 'broken-pack',
      version: 'invalid_semver',
      name: 'Broken'
    };
    assert.throws(() => {
      processQuery('Test query', { domainPack: invalidPack });
    }, (err) => {
      return err.code === 'ERR_DOMAIN_PACK_INVALID';
    });
  });

  runTest('A.7 Untrusted client hint not in tenant whitelist throws ERR_DOMAIN_AUTHORIZATION_FAILED', () => {
    const trustedContext = {
      tenantId: 'ten_efs_only',
      tenantDomainId: 'efs-erp',
      allowedDomains: ['efs-erp']
    };
    assert.throws(() => {
      processDomainQuery('Check price', {
        trustedContext,
        clientSuppliedDomainId: 'retail-pos'
      });
    }, (err) => {
      return err.code === 'ERR_DOMAIN_AUTHORIZATION_FAILED';
    });
  });

  runTest('A.8 Explicit invalid domain never silently falls back to EFS', () => {
    assert.throws(() => {
      processQuery('Show customer balance for C8604', { domainId: 'non-existent-domain' });
    }, (err) => {
      assert.strictEqual(err.code, 'ERR_DOMAIN_NOT_FOUND');
      return true;
    });
  });

  // ========================================================
  // Section B: Pipeline Consistency
  // ========================================================
  console.log('\n--- Section B: Pipeline Consistency ---');

  runTest('B.1 All stages receive active domain pack (Retail POS)', () => {
    const res = processDomainQuery('Check price of barcode SKU-100234 at store STR-001', {
      domainId: 'retail-pos'
    });
    assert.strictEqual(res.domainId, 'retail-pos');
    assert.strictEqual(res.executionMode, 'DOMAIN_AWARE');
    assert.strictEqual(res.intent, 'CHECK_PRICE');
    assert.strictEqual(res.ast.intent, 'CHECK_PRICE');
    assert.strictEqual(res.ast.action, 'GET_PRICE');
    assert.strictEqual(res.ast.scope, 'BARCODE');
    assert.ok(res.entities.barcode, 'Must extract barcode entity');
    assert.ok(res.entities.store, 'Must extract store entity');
  });

  runTest('B.2 No hidden EFS fallback: EFS employee query under Retail resolves OUT_OF_SCOPE', () => {
    const res = processDomainQuery('Show sales for Vinoth this month', {
      domainId: 'retail-pos'
    });
    // In Retail, employee sales does NOT exist. Must fail safely to OUT_OF_SCOPE.
    assert.strictEqual(res.intent, 'OUT_OF_SCOPE');
    assert.strictEqual(res.ast.action, 'UNKNOWN');
    assert.strictEqual(res.ast.scope, 'OUT_OF_SCOPE');
    assert.strictEqual(res.ast.provenance.isSupported, false);
    // Entity extractor must NOT extract Vinoth as an EFS employee!
    assert.strictEqual(res.entities.employee, undefined);
  });

  runTest('B.3 No mixed-domain AST: Retail query produces purely Retail AST', () => {
    const res = processDomainQuery('Scan BAR-987654 at outlet STR-12', {
      domainId: 'retail-pos'
    });
    assert.strictEqual(res.ast.entities.customer, undefined);
    assert.strictEqual(res.ast.entities.employee, undefined);
    assert.strictEqual(res.ast.entities.product, undefined);
    assert.strictEqual(res.ast.entities.warehouse, undefined);
    assert.ok(res.ast.entities.barcode);
    assert.ok(res.ast.entities.store);
  });

  runTest('B.4 No mixed-domain entity definitions: EFS codes ignored in Retail', () => {
    const res = processDomainQuery('What is stock of IC2021ELITE in WH-01?', {
      domainId: 'retail-pos'
    });
    // IC2021ELITE and WH-01 are EFS codes; Retail only recognizes SKU/BAR/STR/ORD/LOY
    assert.strictEqual(res.entities.product, undefined);
    assert.strictEqual(res.entities.warehouse, undefined);
    assert.strictEqual(res.entities.barcode, null);
    assert.strictEqual(res.entities.store, null);
  });

  runTest('B.5 No mixed-domain entity definitions: Retail codes ignored in EFS', () => {
    const res = processDomainQuery('Scan BAR-987654 at outlet STR-12', {
      domainId: 'efs-erp'
    });
    assert.strictEqual(res.entities.barcode, undefined);
    assert.strictEqual(res.entities.store, undefined);
    assert.strictEqual(res.entities.customer, null);
    assert.strictEqual(res.entities.employee, null);
  });

  runTest('B.6 AST validation enforces domain pack consistency', () => {
    const retailRes = processDomainQuery('Check price of SKU-100234', { domainId: 'retail-pos' });
    const astVal = validateAst(retailRes.ast, { domainPack: SAMPLE_RETAIL_PACK });
    assert.strictEqual(astVal.isValid, true);
    assert.strictEqual(astVal.errors.length, 0);

    // Validating a Retail AST against EFS domain pack must strictly reject Retail intent and entities
    const efsVal = validateAst(retailRes.ast, { domainPack: EFS_DOMAIN_PACK });
    assert.strictEqual(efsVal.isValid, false);
    assert.ok(efsVal.errors.some(e => e.includes('Invalid intent')));
  });

  // ========================================================
  // Section C: Classifier Isolation
  // ========================================================
  console.log('\n--- Section C: Classifier Isolation ---');

  runTest('C.1 EFS intent under EFS: GET_ACCOUNT_BALANCE correctly classified', () => {
    const res = processDomainQuery('Show customer balance for Skale Fitness', {
      domainId: 'efs-erp'
    });
    assert.strictEqual(res.intent, 'GET_ACCOUNT_BALANCE');
    assert.strictEqual(res.classificationStatus, 'CONFIDENT');
  });

  runTest('C.2 EFS-only intent under Retail: Mapped to OUT_OF_SCOPE', () => {
    const res = processDomainQuery('What is the account balance of customer C8604?', {
      domainId: 'retail-pos'
    });
    assert.strictEqual(res.intent, 'OUT_OF_SCOPE');
    assert.strictEqual(res.domainId, 'retail-pos');
  });

  runTest('C.3 Retail intent under Retail: CHECK_PRICE correctly resolved', () => {
    const res = processDomainQuery('What is the price of barcode SKU-100234?', {
      domainId: 'retail-pos'
    });
    assert.strictEqual(res.intent, 'CHECK_PRICE');
    assert.strictEqual(res.ast.action, 'GET_PRICE');
    assert.strictEqual(res.ast.provenance.isSupported, true);
  });

  runTest('C.4 Retail intent under Retail: GET_CUSTOMER_LOYALTY correctly resolved', () => {
    const res = processDomainQuery('How many loyalty points for member LOY-4001?', {
      domainId: 'retail-pos'
    });
    assert.strictEqual(res.intent, 'GET_CUSTOMER_LOYALTY');
    assert.strictEqual(res.ast.action, 'GET_POINTS');
    assert.strictEqual(res.ast.provenance.isSupported, true);
  });

  runTest('C.5 Retail intent under Retail: CHECK_INVENTORY correctly resolved', () => {
    const res = processDomainQuery('Check stock availability for SKU-100234 on shelf', {
      domainId: 'retail-pos'
    });
    assert.strictEqual(res.intent, 'CHECK_INVENTORY');
    assert.strictEqual(res.ast.action, 'CHECK_STOCK');
    assert.strictEqual(res.ast.metric, 'ON_SHELF_QTY');
  });

  runTest('C.6 Retail-only intent under EFS: Mapped to OUT_OF_SCOPE', () => {
    const res = processDomainQuery('How many loyalty points for member LOY-4001?', {
      domainId: 'efs-erp'
    });
    // EFS does not have loyalty points
    assert.strictEqual(res.intent, 'OUT_OF_SCOPE');
    assert.strictEqual(res.domainId, 'efs-erp');
  });

  runTest('C.7 Unsupported intent in both domains resolves OUT_OF_SCOPE', () => {
    const resEfs = processDomainQuery('Who wrote Hamlet?', { domainId: 'efs-erp' });
    assert.strictEqual(resEfs.intent, 'OUT_OF_SCOPE');

    const resRetail = processDomainQuery('Who wrote Hamlet?', { domainId: 'retail-pos' });
    assert.strictEqual(resRetail.intent, 'OUT_OF_SCOPE');
  });

  runTest('C.8 Missing model metadata fails safely without uncaught exception', () => {
    const packWithoutModel = {
      ...SAMPLE_RETAIL_PACK,
      id: 'retail-no-model',
      modelArtifact: undefined
    };
    const reg = new DomainRegistry({ defaultDomainId: 'retail-no-model' });
    reg.registerDomainPack(packWithoutModel);

    const res = processQuery('What is the price of barcode SKU-100234?', {
      domainPack: packWithoutModel,
      registry: reg
    });
    assert.strictEqual(res.domainId, 'retail-no-model');
    assert.strictEqual(res.intent, 'CHECK_PRICE');
    assert.strictEqual(res.isValid, true);
  });

  // ========================================================
  // Section D: Entity and Slot Isolation
  // ========================================================
  console.log('\n--- Section D: Entity and Slot Isolation ---');

  runTest('D.1 Domain-specific entities extracted exclusively for Retail', () => {
    const res = processDomainQuery('Check price of barcode SKU-88899 at outlet STR-401', {
      domainId: 'retail-pos'
    });
    assert.ok(res.entities.barcode);
    assert.strictEqual(res.entities.barcode.code, 'SKU-88899');
    assert.ok(res.entities.store);
    assert.strictEqual(res.entities.store.code, 'STR-401');
    assert.strictEqual(res.entities.customer, undefined);
    assert.strictEqual(res.entities.employee, undefined);
  });

  runTest('D.2 Same-named entity labels remain independently interpreted', () => {
    // EFS 'store' vs Retail 'store': In EFS 'store' is a generic noun, in Retail it is an entity type
    const resRetail = processDomainQuery('Sales at store STR-10', { domainId: 'retail-pos' });
    assert.ok(resRetail.entities.store);
    assert.strictEqual(resRetail.entities.store.entityType, 'STORE');

    const resEfs = processDomainQuery('Sales at store STR-10', { domainId: 'efs-erp' });
    // In EFS STR-10 is not an EFS branch (BR-...) or warehouse (WH-...)
    assert.strictEqual(resEfs.entities.store, undefined);
  });

  runTest('D.3 Retail slot schema validates Retail intent mandatory slots', () => {
    const resWithSlot = processDomainQuery('Check price of SKU-12345', { domainId: 'retail-pos' });
    const slotValWith = validateSlots(resWithSlot.ast, SAMPLE_RETAIL_PACK);
    assert.strictEqual(slotValWith.isValid, true);
    assert.strictEqual(slotValWith.missingSlots.length, 0);

    // Missing mandatory barcode
    const resMissingSlot = processDomainQuery('Check price please', { domainId: 'retail-pos' });
    const slotValMissing = validateSlots(resMissingSlot.ast, SAMPLE_RETAIL_PACK);
    assert.strictEqual(slotValMissing.missingSlots.includes('barcode'), true);
    assert.strictEqual(slotValMissing.clarificationRequired, true);
  });

  runTest('D.4 EFS slot schema cannot validate Retail intent', () => {
    const resRetail = processDomainQuery('Check price of SKU-12345', { domainId: 'retail-pos' });
    // Validating against EFS slot schemas
    const slotVal = validateSlots(resRetail.ast, EFS_DOMAIN_PACK);
    // EFS schema does not have CHECK_PRICE
    assert.strictEqual(slotVal.isSupported, false);
    assert.notStrictEqual(slotVal.appliedSchema, 'CHECK_PRICE');
  });

  runTest('D.5 Retail slot schema cannot validate EFS intent', () => {
    const resEfs = processDomainQuery('Show customer balance for C8604', { domainId: 'efs-erp' });
    // Validating against Retail slot schemas
    const slotVal = validateSlots(resEfs.ast, SAMPLE_RETAIL_PACK);
    // Retail schema does not have GET_ACCOUNT_BALANCE
    assert.strictEqual(slotVal.isSupported, false);
    assert.strictEqual(slotVal.appliedSchema, null);
  });

  runTest('D.6 Invalid cross-domain slot references rejected by validator', () => {
    const badAst = {
      ...buildAst({ originalQuery: 'Check price', intent: 'CHECK_PRICE', entities: {} }, { domainPack: SAMPLE_RETAIL_PACK }),
      entities: {
        customer: {
          type: 'CUSTOMER',
          originalText: 'C8604',
          resolutionStatus: 'UNRESOLVED',
          resolvedId: null,
          candidateMatches: []
        }
      }
    };
    const val = validateAst(badAst, { domainPack: SAMPLE_RETAIL_PACK });
    assert.strictEqual(val.isValid, false);
    assert.ok(val.errors.some(e => e.includes('CUSTOMER')));
  });

  runTest('D.7 Unknown entity types fail safely', () => {
    const res = processDomainQuery('Unknown entity inquiry XYZ-999', { domainId: 'retail-pos' });
    assert.strictEqual(res.isValid, true);
    assert.strictEqual(res.intent, 'OUT_OF_SCOPE');
  });

  runTest('D.8 Strict entity security invariant across domains (UNRESOLVED, null, [])', () => {
    const efsRes = processDomainQuery('Show customer balance for C8604', { domainId: 'efs-erp' });
    assert.strictEqual(efsRes.ast.entities.customer.resolutionStatus, 'UNRESOLVED');
    assert.strictEqual(efsRes.ast.entities.customer.resolvedId, null);
    assert.deepStrictEqual(efsRes.ast.entities.customer.candidateMatches, []);

    const retailRes = processDomainQuery('Check price of barcode SKU-100234', { domainId: 'retail-pos' });
    assert.strictEqual(retailRes.ast.entities.barcode.resolutionStatus, 'UNRESOLVED');
    assert.strictEqual(retailRes.ast.entities.barcode.resolvedId, null);
    assert.deepStrictEqual(retailRes.ast.entities.barcode.candidateMatches, []);
  });

  // ========================================================
  // Section E: Context and Clarification Isolation
  // ========================================================
  console.log('\n--- Section E: Context and Clarification Isolation ---');

  await runAsyncTest('E.1 Separate EFS and Retail conversations maintain distinct state', async () => {
    const cm = new ContextManager({ serverSecret: 'super-secure-secret-key-phase543-isolated' });

    const efsId = {
      tenantId: 'tenant_efs_corp',
      userId: 'user_1',
      clientSessionId: 'session_alpha',
      domainId: 'efs-erp'
    };

    const retailId = {
      tenantId: 'tenant_retail_corp',
      userId: 'user_1',
      clientSessionId: 'session_alpha',
      domainId: 'retail-pos'
    };

    // Turn 1 EFS
    const turn1Efs = await cm.processTurn('Show employee sales for Arun this month', efsId, { domainId: 'efs-erp' });
    assert.strictEqual(turn1Efs.intent, 'GET_EMPLOYEE_SALES');
    assert.strictEqual(turn1Efs.context.domainId, 'efs-erp');

    // Turn 1 Retail
    const turn1Retail = await cm.processTurn('Check price of barcode SKU-123456', retailId, { domainId: 'retail-pos' });
    assert.strictEqual(turn1Retail.intent, 'CHECK_PRICE');
    assert.strictEqual(turn1Retail.context.domainId, 'retail-pos');

    // Turn 2 EFS follow-up
    const turn2Efs = await cm.processTurn('Last month', efsId, { domainId: 'efs-erp' });
    assert.strictEqual(turn2Efs.intent, 'GET_EMPLOYEE_SALES');
    assert.strictEqual(turn2Efs.context.domainId, 'efs-erp');
    assert.strictEqual(turn2Efs.context.isContextMerged, true);

    // Verify Retail context state is isolated and untouched by EFS turn
    const retailCtx = await cm.getSessionContext(retailId);
    assert.strictEqual(retailCtx.domainId, 'retail-pos');
    assert.strictEqual(retailCtx.semanticState.activeIntent, 'CHECK_PRICE');

    await cm.dispose();
  });

  await runAsyncTest('E.2 Cross-domain context access attempt fails to retrieve state', async () => {
    const cm = new ContextManager({ serverSecret: 'super-secure-secret-key-phase543-isolated' });

    const identityEfs = {
      tenantId: 'tenant_shared',
      userId: 'user_same',
      clientSessionId: 'sess_1',
      domainId: 'efs-erp'
    };

    const identityRetail = {
      tenantId: 'tenant_shared',
      userId: 'user_same',
      clientSessionId: 'sess_1',
      domainId: 'retail-pos'
    };

    // Populate EFS context
    await cm.processTurn('Show customer balance for Skale Fitness', identityEfs, { domainId: 'efs-erp' });

    // Request with same tenant, user, session but under Retail domain
    const retailCtx = await cm.getSessionContext(identityRetail);
    // Key derivation incorporates domainId, so retail context is completely null
    assert.strictEqual(retailCtx, null);

    await cm.dispose();
  });

  await runAsyncTest('E.3 Cross-domain clarification attempt cannot cross domain boundary', async () => {
    const cm = new ContextManager({ serverSecret: 'super-secure-secret-key-phase543-isolated' });

    const identityEfs = {
      tenantId: 'tenant_1',
      userId: 'u_1',
      clientSessionId: 'sess_clar',
      domainId: 'efs-erp'
    };

    const identityRetail = {
      tenantId: 'tenant_1',
      userId: 'u_1',
      clientSessionId: 'sess_clar',
      domainId: 'retail-pos'
    };

    // EFS triggers clarification for missing employee
    const turn1 = await cm.processTurn('Show employee sales', identityEfs, { domainId: 'efs-erp' });
    assert.strictEqual(turn1.context.clarificationStatus, 'PENDING');

    // Retail user sends query under Retail domain
    const turn2Retail = await cm.processTurn('SKU-12345', identityRetail, { domainId: 'retail-pos' });
    // Retail request does NOT answer EFS clarification!
    assert.notStrictEqual(turn2Retail.context.category, 'CLARIFICATION_ANSWER');
    assert.strictEqual(turn2Retail.context.domainId, 'retail-pos');

    await cm.dispose();
  });

  await runAsyncTest('E.4 Intent switching inside domain preserves domain boundary', async () => {
    const cm = new ContextManager({ serverSecret: 'super-secure-secret-key-phase543-isolated' });
    const identityRetail = {
      tenantId: 'tenant_ret',
      userId: 'u_1',
      clientSessionId: 'sess_switch',
      domainId: 'retail-pos'
    };

    await cm.processTurn('Check price of barcode SKU-12345', identityRetail, { domainId: 'retail-pos' });
    const resSwitch = await cm.processTurn('How many loyalty points for member LOY-4001?', identityRetail, { domainId: 'retail-pos' });

    assert.strictEqual(resSwitch.intent, 'GET_CUSTOMER_LOYALTY');
    assert.strictEqual(resSwitch.context.domainId, 'retail-pos');

    await cm.dispose();
  });

  await runAsyncTest('E.5 Context expiry does not restore context under another domain', async () => {
    const store = new InMemoryContextStore({ defaultTtlSeconds: 1 });
    const cm = new ContextManager({
      serverSecret: 'super-secure-secret-key-phase543-isolated',
      store,
      defaultTtlSeconds: 1
    });

    const id1 = {
      tenantId: 't1',
      userId: 'u1',
      clientSessionId: 's1',
      domainId: 'efs-erp'
    };

    await cm.processTurn('Show balance for Skale Fitness', id1, { domainId: 'efs-erp' });

    // Wait for TTL expiration (1.1s)
    await new Promise(resolve => setTimeout(resolve, 1100));

    const ctx = await cm.getSessionContext(id1);
    assert.strictEqual(ctx, null, 'Expired context must be null');

    const id2 = {
      tenantId: 't1',
      userId: 'u1',
      clientSessionId: 's1',
      domainId: 'retail-pos'
    };
    const ctx2 = await cm.getSessionContext(id2);
    assert.strictEqual(ctx2, null, 'Cross-domain lookup on expired context must be null');

    await cm.dispose();
  });

  await runAsyncTest('E.6 Domain changes cannot revive old context', async () => {
    const cm = new ContextManager({ serverSecret: 'super-secure-secret-key-phase543-isolated' });

    const identity1 = {
      tenantId: 'tenant_dual',
      userId: 'u1',
      clientSessionId: 's_dual',
      domainId: 'efs-erp'
    };

    const identity2 = {
      tenantId: 'tenant_dual',
      userId: 'u1',
      clientSessionId: 's_dual',
      domainId: 'retail-pos'
    };

    await cm.processTurn('Show Priya sales this month', identity1, { domainId: 'efs-erp' });
    // Switch to Retail domain with same session ID
    const turnRetail = await cm.processTurn('What about yesterday?', identity2, { domainId: 'retail-pos' });

    // Must NOT merge Priya's sales into Retail domain!
    assert.strictEqual(turnRetail.context.domainId, 'retail-pos');
    assert.strictEqual(turnRetail.context.isContextMerged, false);

    await cm.dispose();
  });

  // ========================================================
  // Section F: Concurrency and Shared State
  // ========================================================
  console.log('\n--- Section F: Concurrency and Shared State ---');

  await runAsyncTest('F.1 Simultaneous EFS and Retail requests execute concurrently without crosstalk', async () => {
    const efsPromises = Array.from({ length: 50 }, (_, i) => {
      return Promise.resolve(processDomainQuery(`Show customer balance for C860${i % 9}`, {
        domainId: 'efs-erp'
      }));
    });

    const retailPromises = Array.from({ length: 50 }, (_, i) => {
      return Promise.resolve(processDomainQuery(`Check price of barcode SKU-10023${i % 9}`, {
        domainId: 'retail-pos'
      }));
    });

    const results = await Promise.all([...efsPromises, ...retailPromises]);
    assert.strictEqual(results.length, 100);

    const efsResults = results.slice(0, 50);
    const retailResults = results.slice(50);

    for (const r of efsResults) {
      assert.strictEqual(r.domainId, 'efs-erp');
      assert.strictEqual(r.intent, 'GET_ACCOUNT_BALANCE');
      assert.strictEqual(r.entities.barcode, undefined);
    }

    for (const r of retailResults) {
      assert.strictEqual(r.domainId, 'retail-pos');
      assert.strictEqual(r.intent, 'CHECK_PRICE');
      assert.strictEqual(r.entities.customer, undefined);
    }
  });

  runTest('F.2 Alternating requests between domains maintain request-scoped state', () => {
    for (let i = 0; i < 20; i++) {
      const efs = processDomainQuery('Show employee sales for Arun', { domainId: 'efs-erp' });
      const retail = processDomainQuery('Check price of barcode SKU-100234', { domainId: 'retail-pos' });

      assert.strictEqual(efs.domainId, 'efs-erp');
      assert.strictEqual(efs.intent, 'GET_EMPLOYEE_SALES');
      assert.strictEqual(retail.domainId, 'retail-pos');
      assert.strictEqual(retail.intent, 'CHECK_PRICE');
    }
  });

  runTest('F.3 Shared-state mutation attempts are thwarted by deep-freeze', () => {
    const pack = defaultDomainRegistry.getDomainPack('retail-pos');
    assert.ok(Object.isFrozen(pack), 'Registered pack must be frozen');

    // Attempting to mutate registered pack must throw in strict mode or fail silently
    assert.throws(() => {
      'use strict';
      pack.newProperty = 'leak';
    }, TypeError);

    assert.throws(() => {
      'use strict';
      pack.intents.CHECK_PRICE.action = 'MUTATED';
    }, TypeError);
  });

  runTest('F.4 Request-scoped domain selection never changes global default domain', () => {
    const beforeDefault = defaultDomainRegistry.getDefaultDomainId();
    assert.strictEqual(beforeDefault, 'efs-erp');

    processDomainQuery('Check price of barcode SKU-100234', { domainId: 'retail-pos' });

    const afterDefault = defaultDomainRegistry.getDefaultDomainId();
    assert.strictEqual(afterDefault, 'efs-erp', 'Default domain must remain efs-erp');
  });

  // ========================================================
  // Section G: Backward Compatibility
  // ========================================================
  console.log('\n--- Section G: Backward Compatibility ---');

  runTest('G.1 Legacy processQuery() without domain options executes 100% compatibly', () => {
    const res = processQuery('Show customer balance for Skale Fitness');
    assert.strictEqual(res.intent, 'GET_ACCOUNT_BALANCE');
    assert.strictEqual(res.domainId, 'efs-erp');
    assert.strictEqual(res.executionMode, 'LEGACY_COMPATIBILITY');
    assert.strictEqual(res.isValid, true);
    assert.strictEqual(res.ast.provenance.isSupported, true);
  });

  runTest('G.2 Existing 24 legacy public exports remain available from index.js', () => {
    const expectedExports = [
      'processQuery',
      'classifyIntent',
      'detectLanguage',
      'normalizeText',
      'normalizeTamil',
      'normalizeTanglish',
      'protectEntities',
      'restoreEntities',
      'getClassifier',
      'extractEntities',
      'resolveDateSlot',
      'resolveAmountSlot',
      'extractComparison',
      'resolveSlots',
      'buildAst',
      'validateAst',
      'validateSlots',
      'INTENT_SLOT_SCHEMAS',
      'ACTION_SCOPE_COMPATIBILITY_MATRIX',
      'getSchema',
      'getCompatibility',
      'ContextManager',
      'deriveSessionKey',
      'InMemoryContextStore'
    ];

    const idx = require('../index');
    for (const exp of expectedExports) {
      assert.ok(idx[exp] !== undefined, `Export "${exp}" must be defined`);
    }
  });

  runTest('G.3 All 18 return properties preserved on processQuery output', () => {
    const res = processQuery('Show customer balance for C8604');
    const expectedProps = [
      'originalQuery',
      'detectedLanguage',
      'normalizedQuery',
      'protectedEntities',
      'tokens',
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
      'slots'
    ];

    for (const prop of expectedProps) {
      assert.ok(prop in res, `Property "${prop}" must exist on processQuery output`);
    }
  });

  runTest('G.4 Existing EFS intent behavior and clarification workflows preserved', () => {
    const missingSlotRes = processQuery('Show employee sales');
    assert.strictEqual(missingSlotRes.intent, 'GET_EMPLOYEE_SALES');
    assert.strictEqual(missingSlotRes.ast.clarificationRequired, true);
    assert.ok(missingSlotRes.ast.missingSlots.includes('employee'));
  });

  runTest('G.5 Existing deriveSessionKey maintains identical 4-parameter HMAC output', () => {
    const secret = 'super-secret-key-16-chars-min';
    const key1 = deriveSessionKey(secret, 'tenant_1', 'user_1', 'session_1');
    assert.ok(key1.startsWith('ctx_key_'));

    // Optional 5th parameter provides isolated key when domainId is specified
    const keyWithDomain = deriveSessionKey(secret, 'tenant_1', 'user_1', 'session_1', 'retail-pos');
    assert.notStrictEqual(key1, keyWithDomain, 'Specifying domainId must yield distinct storage key');
  });

  runTest('G.6 Multi-domain exports processDomainQuery and EFS_DOMAIN_PACK available', () => {
    const idx = require('../index');
    assert.strictEqual(typeof idx.processDomainQuery, 'function');
    assert.strictEqual(typeof idx.EFS_DOMAIN_PACK, 'object');
    assert.strictEqual(idx.EFS_DOMAIN_PACK.id, 'efs-erp');
  });

  // Summary
  console.log('\n======================================================');
  console.log(`TOTAL PHASE 5.4.3 TESTS: ${passed + failed}`);
  console.log(`PASSED: ${passed} (${((passed / (passed + failed)) * 100).toFixed(2)}%)`);
  console.log(`FAILED: ${failed}`);
  console.log('======================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runTestSuite().catch(err => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
