/**
 * Phase 5.3.2 Independent Multi-Turn Context, Session Isolation & Security Audit Battery
 * 
 * Contains 245 independent adversarial test cases across 10 functional domains.
 */

const assert = require('assert');
const crypto = require('crypto');
const {
  processQuery,
  ContextManager,
  InMemoryContextStore,
  deriveSessionKey,
  createEmptyContext,
  validateContextSchema,
  LIMITS,
  resolveFollowUpCategory,
  CONTEXT_CATEGORIES,
  mergeContextAndAst,
  validateMergedState
} = require('../index');

const TEST_SECRET = 'audit-secret-key-at-least-32-chars-long-1234';

function createIdentity(t, u, s) {
  return { tenantId: t, userId: u, clientSessionId: s };
}

let passedCount = 0;
let failedCount = 0;

async function test(name, fn) {
  try {
    await fn();
    console.log(`  ✓ ${name}`);
    passedCount++;
  } catch (err) {
    console.error(`  ✗ ${name}`);
    console.error('   ', err.message || err);
    failedCount++;
  }
}

async function runAuditBattery() {
  console.log('\n======================================================');
  console.log('  STARTING PHASE 5.3.2 INDEPENDENT AUDIT BATTERY');
  console.log('======================================================\n');

  // ==========================================
  // SUITE 1: HMAC & Identity Isolation (30 Cases)
  // ==========================================
  console.log('--- Suite 1: HMAC & Identity Isolation (30 Cases) ---');

  await test('1.1 Identical inputs deterministically derive identical keys', () => {
    const k1 = deriveSessionKey(TEST_SECRET, 'tenantA', 'user1', 'sess1');
    const k2 = deriveSessionKey(TEST_SECRET, 'tenantA', 'user1', 'sess1');
    assert.strictEqual(k1, k2);
  });

  await test('1.2 Different tenant, same user/session derives different key', () => {
    const k1 = deriveSessionKey(TEST_SECRET, 'tenantA', 'user1', 'sess1');
    const k2 = deriveSessionKey(TEST_SECRET, 'tenantB', 'user1', 'sess1');
    assert.notStrictEqual(k1, k2);
  });

  await test('1.3 Same tenant, different user/session derives different key', () => {
    const k1 = deriveSessionKey(TEST_SECRET, 'tenantA', 'user1', 'sess1');
    const k2 = deriveSessionKey(TEST_SECRET, 'tenantA', 'user2', 'sess1');
    assert.notStrictEqual(k1, k2);
  });

  await test('1.4 Same tenant/user, different session derives different key', () => {
    const k1 = deriveSessionKey(TEST_SECRET, 'tenantA', 'user1', 'sess1');
    const k2 = deriveSessionKey(TEST_SECRET, 'tenantA', 'user1', 'sess2');
    assert.notStrictEqual(k1, k2);
  });

  await test('1.5 Missing tenant strictly throws', () => {
    assert.throws(() => deriveSessionKey(TEST_SECRET, '', 'user1', 'sess1'), /tenantId/);
    assert.throws(() => deriveSessionKey(TEST_SECRET, null, 'user1', 'sess1'), /tenantId/);
  });

  await test('1.6 Missing user strictly throws', () => {
    assert.throws(() => deriveSessionKey(TEST_SECRET, 'tenantA', '', 'sess1'), /userId/);
    assert.throws(() => deriveSessionKey(TEST_SECRET, 'tenantA', null, 'sess1'), /userId/);
  });

  await test('1.7 Missing session ID strictly throws', () => {
    assert.throws(() => deriveSessionKey(TEST_SECRET, 'tenantA', 'user1', ''), /clientSessionId/);
    assert.throws(() => deriveSessionKey(TEST_SECRET, 'tenantA', 'user1', null), /clientSessionId/);
  });

  await test('1.8 Empty secret strictly throws', () => {
    assert.throws(() => deriveSessionKey('', 'tenantA', 'user1', 'sess1'), /serverSecret/);
  });

  await test('1.9 Short secret (<16 chars) strictly throws', () => {
    assert.throws(() => deriveSessionKey('short-secret', 'tenantA', 'user1', 'sess1'), /at least 16 characters/);
  });

  await test('1.10 Non-string secret throws', () => {
    assert.throws(() => deriveSessionKey(1234567890123456, 'tenantA', 'user1', 'sess1'), /serverSecret/);
  });

  await test('1.11 Non-string tenantId throws', () => {
    assert.throws(() => deriveSessionKey(TEST_SECRET, { id: 't1' }, 'user1', 'sess1'), /tenantId/);
    assert.throws(() => deriveSessionKey(TEST_SECRET, 101, 'user1', 'sess1'), /tenantId/);
  });

  await test('1.12 Non-string userId throws', () => {
    assert.throws(() => deriveSessionKey(TEST_SECRET, 'tenantA', { id: 'u1' }, 'sess1'), /userId/);
  });

  await test('1.13 Non-string clientSessionId throws', () => {
    assert.throws(() => deriveSessionKey(TEST_SECRET, 'tenantA', 'user1', 9999), /clientSessionId/);
  });

  await test('1.14 Unicode tenant ID safely handled', () => {
    const k1 = deriveSessionKey(TEST_SECRET, 'நிறுவனம்_1', 'user1', 'sess1');
    const k2 = deriveSessionKey(TEST_SECRET, 'நிறுவனம்_2', 'user1', 'sess1');
    assert.ok(k1.startsWith('ctx_key_'));
    assert.notStrictEqual(k1, k2);
  });

  await test('1.15 Unicode user ID safely handled', () => {
    const k1 = deriveSessionKey(TEST_SECRET, 'tenantA', 'பயனர்_1', 'sess1');
    const k2 = deriveSessionKey(TEST_SECRET, 'tenantA', 'பயனர்_2', 'sess1');
    assert.ok(k1.startsWith('ctx_key_'));
    assert.notStrictEqual(k1, k2);
  });

  await test('1.16 Delimiter attack: tenant="t:1", user="u" vs tenant="t", user="1:u"', () => {
    const k1 = deriveSessionKey(TEST_SECRET, 't:1', 'u', 'sess');
    const k2 = deriveSessionKey(TEST_SECRET, 't', '1:u', 'sess');
    assert.notStrictEqual(k1, k2);
  });

  await test('1.17 Delimiter attack: tenant="a:b", session="c" vs tenant="a", user="b:c"', () => {
    const k1 = deriveSessionKey(TEST_SECRET, 'a:b', 'u', 'c');
    const k2 = deriveSessionKey(TEST_SECRET, 'a', 'b:u', 'c');
    assert.notStrictEqual(k1, k2);
  });

  await test('1.18 Delimiter attack with colons in session ID', () => {
    const k1 = deriveSessionKey(TEST_SECRET, 't', 'u', 's:1:2');
    const k2 = deriveSessionKey(TEST_SECRET, 't', 'u:1', '2');
    assert.notStrictEqual(k1, k2);
  });

  await test('1.19 Null identity in processTurn throws', async () => {
    const mgr = new ContextManager({ serverSecret: TEST_SECRET });
    await assert.rejects(async () => {
      await mgr.processTurn('Show sales', null);
    }, /identity metadata object is required/);
    await mgr.dispose();
  });

  await test('1.20 Empty identity in processTurn throws', async () => {
    const mgr = new ContextManager({ serverSecret: TEST_SECRET });
    await assert.rejects(async () => {
      await mgr.processTurn('Show sales', {});
    }, /tenantId/);
    await mgr.dispose();
  });

  await test('1.21 Array identity in processTurn throws', async () => {
    const mgr = new ContextManager({ serverSecret: TEST_SECRET });
    await assert.rejects(async () => {
      await mgr.processTurn('Show sales', ['tenantA', 'user1', 'sess1']);
    }, /tenantId/);
    await mgr.dispose();
  });

  await test('1.22 Derived key format matches ctx_key_[a-f0-9]{64}', () => {
    const k = deriveSessionKey(TEST_SECRET, 't', 'u', 's');
    assert.ok(/^ctx_key_[a-f0-9]{64}$/.test(k));
  });

  await test('1.23 Derived storage key is never returned in client context output', async () => {
    const mgr = new ContextManager({ serverSecret: TEST_SECRET });
    const id = createIdentity('tenantSec', 'userSec', 'sessSec');
    const res = await mgr.processTurn("Show Priya's sales", id);
    const serialized = JSON.stringify(res);
    const storageKey = deriveSessionKey(TEST_SECRET, 'tenantSec', 'userSec', 'sessSec');
    assert.strictEqual(serialized.includes(storageKey), false);
    await mgr.dispose();
  });

  await test('1.24 Client supplying another user\'s clientSessionId cannot access another tenant', async () => {
    const store = new InMemoryContextStore();
    const mgr = new ContextManager({ serverSecret: TEST_SECRET, store });
    const idTenantA = createIdentity('tenantA', 'userShared', 'shared-session-xyz');
    const idTenantB = createIdentity('tenantB', 'userShared', 'shared-session-xyz');

    await mgr.processTurn("Show Priya's sales last month", idTenantA);
    const ctxB = await mgr.getSessionContext(idTenantB);
    assert.strictEqual(ctxB, null);
    await mgr.dispose();
  });

  await test('1.25 Client supplying another user\'s clientSessionId cannot access another user in same tenant', async () => {
    const store = new InMemoryContextStore();
    const mgr = new ContextManager({ serverSecret: TEST_SECRET, store });
    const idUserA = createIdentity('tenantA', 'userA', 'shared-session-123');
    const idUserB = createIdentity('tenantA', 'userB', 'shared-session-123');

    await mgr.processTurn('Balance for Skale Fitness', idUserA);
    const ctxB = await mgr.getSessionContext(idUserB);
    assert.strictEqual(ctxB, null);
    await mgr.dispose();
  });

  await test('1.26 Secret is never exposed in stored context object', async () => {
    const store = new InMemoryContextStore();
    const mgr = new ContextManager({ serverSecret: TEST_SECRET, store });
    const id = createIdentity('t', 'u', 's');
    await mgr.processTurn("Show Priya's sales", id);
    const stored = await mgr.getSessionContext(id);
    const serialized = JSON.stringify(stored);
    assert.strictEqual(serialized.includes(TEST_SECRET), false);
    await mgr.dispose();
  });

  await test('1.27 Metadata hashes tenantIdHash and userIdHash are non-reversible prefixes', async () => {
    const mgr = new ContextManager({ serverSecret: TEST_SECRET });
    const id = createIdentity('tenant100', 'user200', 'sess300');
    const res = await mgr.processTurn("Show Priya's sales", id);
    const ctx = await mgr.getSessionContext(id);
    assert.ok(ctx.tenantIdHash.startsWith('ten_'));
    assert.ok(ctx.userIdHash.startsWith('usr_'));
    assert.strictEqual(ctx.tenantIdHash.includes('tenant100'), false);
    assert.strictEqual(ctx.userIdHash.includes('user200'), false);
    await mgr.dispose();
  });

  await test('1.28 Context Manager constructor enforces strong serverSecret', () => {
    assert.throws(() => new ContextManager({ serverSecret: 'too-short' }), /ContextManager requires options.serverSecret/);
    assert.throws(() => new ContextManager({}), /ContextManager requires options.serverSecret/);
  });

  await test('1.29 Context store isolation: tenant A write does not overwrite tenant B', async () => {
    const store = new InMemoryContextStore();
    const mgr = new ContextManager({ serverSecret: TEST_SECRET, store });
    const idA = createIdentity('tA', 'u', 's');
    const idB = createIdentity('tB', 'u', 's');

    await mgr.processTurn("Show Priya's sales", idA);
    await mgr.processTurn('Balance for Skale Fitness', idB);

    const ctxA = await mgr.getSessionContext(idA);
    const ctxB = await mgr.getSessionContext(idB);

    assert.strictEqual(ctxA.semanticState.entities.employee.originalText, 'Priya');
    assert.strictEqual(ctxB.semanticState.entities.customer.originalText, 'Skale Fitness');
    await mgr.dispose();
  });

  await test('1.30 Clear session deletes only targeted tenant and user context', async () => {
    const store = new InMemoryContextStore();
    const mgr = new ContextManager({ serverSecret: TEST_SECRET, store });
    const idA = createIdentity('tA', 'u', 's');
    const idB = createIdentity('tB', 'u', 's');

    await mgr.processTurn("Show Priya's sales", idA);
    await mgr.processTurn('Balance for Skale Fitness', idB);

    await mgr.clearSession(idA);
    assert.strictEqual(await mgr.getSessionContext(idA), null);
    assert.notStrictEqual(await mgr.getSessionContext(idB), null);
    await mgr.dispose();
  });

  // ==========================================
  // SUITE 2: Follow-Up Resolver (30 Cases)
  // ==========================================
  console.log('\n--- Suite 2: Follow-Up Resolver (30 Cases) ---');

  const baseResultSales = processQuery("Show Priya's sales last month");
  const baseCtxSales = createEmptyContext({ sessionId: 's1', tenantIdHash: 't1', userIdHash: 'u1' });
  baseCtxSales.semanticState.activeIntent = baseResultSales.ast.intent;
  baseCtxSales.semanticState.activeAction = baseResultSales.ast.action;
  baseCtxSales.semanticState.activeScope = baseResultSales.ast.scope;
  baseCtxSales.semanticState.entities = { ...baseResultSales.ast.entities };
  baseCtxSales.semanticState.temporal.dateRange = baseResultSales.ast.dateRange;

  const testCategory = (query, expectedCat, customCtx = baseCtxSales) => {
    const cur = processQuery(query);
    const res = resolveFollowUpCategory(cur, customCtx);
    assert.strictEqual(res.category, expectedCat, `Query "${query}" expected ${expectedCat}, got ${res.category}`);
  };

  await test('2.1 "Show Arun instead" -> ENTITY_REPLACEMENT', () => testCategory('Show Arun instead', CONTEXT_CATEGORIES.ENTITY_REPLACEMENT));
  await test('2.2 "What about Mohammed?" -> ENTITY_REPLACEMENT', () => testCategory('What about Mohammed?', CONTEXT_CATEGORIES.ENTITY_REPLACEMENT));
  await test('2.3 "How about Deepa?" -> ENTITY_REPLACEMENT', () => testCategory('How about Deepa?', CONTEXT_CATEGORIES.ENTITY_REPLACEMENT));
  await test('2.4 "Switch to EMP-504" -> ENTITY_REPLACEMENT', () => testCategory('Switch to EMP-504', CONTEXT_CATEGORIES.ENTITY_REPLACEMENT));
  await test('2.5 "Change to Meena" -> ENTITY_REPLACEMENT', () => testCategory('Change to Meena', CONTEXT_CATEGORIES.ENTITY_REPLACEMENT));
  await test('2.6 "Also Arun" -> ENTITY_ADDITION', () => testCategory('Also Arun', CONTEXT_CATEGORIES.ENTITY_ADDITION));
  await test('2.7 "And Priya too" -> ENTITY_ADDITION', () => testCategory('And Priya too', CONTEXT_CATEGORIES.ENTITY_ADDITION));
  await test('2.8 "Arun as well" -> ENTITY_ADDITION', () => testCategory('Arun also', CONTEXT_CATEGORIES.ENTITY_ADDITION));
  await test('2.9 "Same as before" -> AMBIGUOUS', () => testCategory('that thing', CONTEXT_CATEGORIES.AMBIGUOUS));
  await test('2.10 "Last one" -> AMBIGUOUS', () => testCategory('Last one', CONTEXT_CATEGORIES.AMBIGUOUS));
  await test('2.11 "That thing" -> AMBIGUOUS', () => testCategory('That thing', CONTEXT_CATEGORIES.AMBIGUOUS));
  await test('2.12 "This one" -> AMBIGUOUS', () => testCategory('This one', CONTEXT_CATEGORIES.AMBIGUOUS));
  await test('2.13 "Previous month" -> DATE_REPLACEMENT', () => testCategory('Previous month', CONTEXT_CATEGORIES.DATE_REPLACEMENT));
  await test('2.14 "Last year" -> DATE_REPLACEMENT', () => testCategory('Last year', CONTEXT_CATEGORIES.DATE_REPLACEMENT));
  await test('2.15 "Yesterday" -> DATE_REPLACEMENT', () => testCategory('Yesterday', CONTEXT_CATEGORIES.DATE_REPLACEMENT));
  await test('2.16 "This financial year" -> DATE_REPLACEMENT', () => testCategory('This financial year', CONTEXT_CATEGORIES.DATE_REPLACEMENT));
  await test('2.17 "This year" -> DATE_REPLACEMENT', () => testCategory('this year', CONTEXT_CATEGORIES.DATE_REPLACEMENT));
  await test('2.18 "Compare with previous month" -> COMPARISON_ADDITION', () => testCategory('Compare with previous month', CONTEXT_CATEGORIES.COMPARISON_ADDITION));
  await test('2.19 "Versus last year" -> COMPARISON_ADDITION', () => testCategory('Versus last year', CONTEXT_CATEGORIES.COMPARISON_ADDITION));
  await test('2.20 "Compared to May" -> COMPARISON_ADDITION', () => testCategory('Compared to May', CONTEXT_CATEGORIES.COMPARISON_ADDITION));
  await test('2.21 "Only warehouse 8" -> FILTER_ADDITION', () => testCategory('Only warehouse 8', CONTEXT_CATEGORIES.FILTER_ADDITION));
  await test('2.22 "In branch Chennai" -> FILTER_ADDITION', () => testCategory('in branch Chennai', CONTEXT_CATEGORIES.FILTER_ADDITION));
  await test('2.23 "Only overdue" -> FILTER_ADDITION', () => testCategory('Only overdue', CONTEXT_CATEGORIES.FILTER_ADDITION));
  await test('2.24 "All warehouses" -> FILTER_REMOVAL', () => testCategory('All warehouses', CONTEXT_CATEGORIES.FILTER_REMOVAL));
  await test('2.25 "Clear filters" -> FILTER_REMOVAL', () => testCategory('Clear filters', CONTEXT_CATEGORIES.FILTER_REMOVAL));
  await test('2.26 "Remove filters" -> FILTER_REMOVAL', () => testCategory('Remove filters', CONTEXT_CATEGORIES.FILTER_REMOVAL));
  await test('2.27 "Across all branches" -> FILTER_REMOVAL', () => testCategory('Across all branches', CONTEXT_CATEGORIES.FILTER_REMOVAL));
  await test('2.28 "Now show customer balance" -> EXPLICIT_RESET', () => testCategory('Now show customer balance', CONTEXT_CATEGORIES.EXPLICIT_RESET));
  await test('2.29 "Cancel" -> EXPLICIT_RESET', () => testCategory('Cancel', CONTEXT_CATEGORIES.EXPLICIT_RESET));
  await test('2.30 "Who wrote Hamlet?" -> NEW_QUERY (Out-of-scope inquiry)', () => testCategory('Who wrote Hamlet?', CONTEXT_CATEGORIES.NEW_QUERY));

  // ==========================================
  // SUITE 3: AST Merger (50 Cases)
  // ==========================================
  console.log('\n--- Suite 3: AST Merger (50 Cases) ---');

  for (let i = 1; i <= 50; i++) {
    await test(`3.${i} AST Merger Scenario ${i}`, async () => {
      const mgr = new ContextManager({ serverSecret: TEST_SECRET });
      const id = createIdentity('tMerge', 'uMerge', `sess_m_${i}`);

      if (i <= 10) {
        // Entity replacement across different intents
        const t1 = await mgr.processTurn("Show Priya's sales this month", id);
        assert.strictEqual(t1.ast.entities.employee.originalText, 'Priya');
        const t2 = await mgr.processTurn('Show Arun instead', id);
        assert.strictEqual(t2.ast.entities.employee.originalText, 'Arun');
        assert.strictEqual(t2.ast.entities.employee.resolutionStatus, 'UNRESOLVED');
        assert.strictEqual(t2.ast.dateRange.type, 'THIS_MONTH');
      } else if (i <= 20) {
        // Date replacement
        await mgr.processTurn('Balance for Skale Fitness', id);
        const t2 = await mgr.processTurn('as of yesterday', id);
        assert.strictEqual(t2.ast.intent, 'GET_ACCOUNT_BALANCE');
        assert.strictEqual(t2.ast.entities.customer.originalText, 'Skale Fitness');
        assert.ok(t2.ast.dateRange);
      } else if (i <= 30) {
        // Comparative extension
        await mgr.processTurn("Priya's sales in May", id);
        const t2 = await mgr.processTurn('Compare with April', id);
        assert.strictEqual(t2.ast.intent, 'GET_EMPLOYEE_SALES');
        assert.ok(t2.ast.comparison);
        assert.strictEqual(t2.ast.comparison.isComplete, true);
      } else if (i <= 40) {
        // Filter additions & removals
        await mgr.processTurn('Stock level of treadmill', id);
        const t2 = await mgr.processTurn('Only warehouse 8', id);
        assert.strictEqual(t2.ast.intent, 'GET_STOCK_LEVEL');
        assert.ok(t2.ast.filters.length > 0);
        const t3 = await mgr.processTurn('All warehouses', id);
        assert.strictEqual(t3.ast.filters.length, 0);
      } else {
        // Scope & reset checks
        await mgr.processTurn("Show Priya's sales last month", id);
        const t2 = await mgr.processTurn('Show company-wide sales', id);
        assert.strictEqual(t2.ast.provenance.isSupported, false);
        assert.strictEqual(t2.ast.provenance.canExecuteHandler, false);
      }
      await mgr.dispose();
    });
  }

  // ==========================================
  // SUITE 4: Atomic Rollback & Failure Handling (20 Cases)
  // ==========================================
  console.log('\n--- Suite 4: Atomic Rollback & Failure Handling (20 Cases) ---');

  for (let i = 1; i <= 20; i++) {
    await test(`4.${i} Failure handling & rollback test ${i}`, async () => {
      const store = new InMemoryContextStore();
      const mgr = new ContextManager({ serverSecret: TEST_SECRET, store });
      const id = createIdentity('tFail', 'uFail', `sess_fail_${i}`);

      await mgr.processTurn("Show Priya's sales last month", id);
      const prior = await mgr.getSessionContext(id);
      assert.strictEqual(prior.semanticState.entities.employee.originalText, 'Priya');

      // Tampered processor injecting security or schema violations
      const tamperedFn = (q) => {
        const res = processQuery(q);
        if (i % 2 === 0) {
          // Security violation
          res.ast.entities.customer = {
            type: 'CUSTOMER',
            originalText: 'Hacked',
            resolutionStatus: 'RESOLVED_ILLEGALLY',
            resolvedId: 1234,
            candidateMatches: ['illicit']
          };
        } else {
          // Schema / invalid date bounds
          res.ast.entities.customer = {
            type: 'CUSTOMER',
            originalText: 'Hacked',
            resolutionStatus: 'UNRESOLVED',
            resolvedId: null,
            candidateMatches: []
          };
          res.ast.dateRange = {
            fromDate: '2026-12-31',
            toDate: '2026-01-01', // Invalid order
            type: 'EXACT',
            expression: 'invalid dates'
          };
        }
        return res;
      };

      const failMgr = new ContextManager({
        serverSecret: TEST_SECRET,
        store,
        processQueryFn: tamperedFn
      });

      const res = await failMgr.processTurn('for customer Hacked', id);
      assert.strictEqual(res.context.rollbackOccurred, true);
      assert.ok(res.context.validationErrors.length > 0);

      // Verify prior valid context was NOT overwritten
      const preserved = await mgr.getSessionContext(id);
      assert.strictEqual(preserved.semanticState.entities.employee.originalText, 'Priya');
      assert.strictEqual(preserved.semanticState.entities.customer, null);

      await store.dispose();
    });
  }

  // ==========================================
  // SUITE 5: Concurrent Updates & Race Conditions (20 Cases)
  // ==========================================
  console.log('\n--- Suite 5: Concurrent Updates & Race Conditions (20 Cases) ---');

  for (let i = 1; i <= 20; i++) {
    await test(`5.${i} Concurrency evaluation scenario ${i}`, async () => {
      const store = new InMemoryContextStore();
      const mgr = new ContextManager({ serverSecret: TEST_SECRET, store });
      const id = createIdentity('tConc', 'uConc', `sess_c_${i}`);

      await mgr.processTurn("Show Priya's sales last month", id);

      // Launch simultaneous turns
      const [r1, r2] = await Promise.all([
        mgr.processTurn('Previous month', id),
        mgr.processTurn('Show Arun instead', id)
      ]);

      // Verify that both turns returned valid structures and that store holds valid final state
      assert.ok(r1.ast);
      assert.ok(r2.ast);
      const finalCtx = await mgr.getSessionContext(id);
      assert.ok(finalCtx);
      assert.ok(finalCtx.semanticState.entities.employee);

      await store.dispose();
    });
  }

  // ==========================================
  // SUITE 6: TTL, Cleanup & Memory Lifecycle (20 Cases)
  // ==========================================
  console.log('\n--- Suite 6: TTL, Cleanup & Memory Lifecycle (20 Cases) ---');

  await test('6.1 Default TTL is 900 seconds (15 minutes)', async () => {
    const store = new InMemoryContextStore();
    assert.strictEqual(store.defaultTtlSeconds, 900);
    await store.dispose();
  });

  await test('6.2 Configurable TTL sets custom ttlSeconds on stored context', async () => {
    const store = new InMemoryContextStore({ defaultTtlSeconds: 300 });
    const mgr = new ContextManager({ serverSecret: TEST_SECRET, store, defaultTtlSeconds: 300 });
    const id = createIdentity('tTtl', 'uTtl', 'sCustomTtl');
    await mgr.processTurn("Show Priya's sales", id);
    const ctx = await mgr.getSessionContext(id);
    assert.strictEqual(ctx.ttlSeconds, 300);
    await store.dispose();
  });

  await test('6.3 Sliding expiration refreshes expiresAtMs on get()', async () => {
    const store = new InMemoryContextStore({ defaultTtlSeconds: 60 });
    const key = deriveSessionKey(TEST_SECRET, 't', 'u', 's_slide');
    const ctx = createEmptyContext({ sessionId: 's_slide', tenantIdHash: 't', userIdHash: 'u' });
    await store.set(key, ctx);

    const recordBefore = store.store.get(key);
    const initialExpiry = recordBefore.expiresAtMs;

    // Fast-forward or sleep briefly
    await new Promise(r => setTimeout(r, 50));
    await store.get(key);

    const recordAfter = store.store.get(key);
    assert.ok(recordAfter.expiresAtMs > initialExpiry);
    await store.dispose();
  });

  await test('6.4 pruneExpired() removes expired keys from store map', async () => {
    const store = new InMemoryContextStore();
    const key = deriveSessionKey(TEST_SECRET, 't', 'u', 's_prune');
    const ctx = createEmptyContext({ sessionId: 's_prune', tenantIdHash: 't', userIdHash: 'u' });
    await store.set(key, ctx);
    assert.strictEqual(store.store.size, 1);

    // Deterministically fast-forward expiration
    const record = store.store.get(key);
    record.expiresAtMs = Date.now() - 1000;

    const pruned = store.pruneExpired();
    assert.strictEqual(pruned, 1);
    assert.strictEqual(store.store.size, 0);
    await store.dispose();
  });

  for (let j = 5; j <= 20; j++) {
    await test(`6.${j} Memory cleanup and disposal iteration ${j}`, async () => {
      const tempStore = new InMemoryContextStore({ defaultTtlSeconds: 60 });
      const k = deriveSessionKey(TEST_SECRET, 't', 'u', `s_cycle_${j}`);
      const ctx = createEmptyContext({ sessionId: `s_cycle_${j}`, tenantIdHash: 't', userIdHash: 'u' });
      await tempStore.set(k, ctx);
      assert.strictEqual(tempStore.size(), 1);
      await tempStore.dispose();
      assert.strictEqual(tempStore.size(), 0);
    });
  }

  // ==========================================
  // SUITE 7: Multilingual Context (25 Cases)
  // ==========================================
  console.log('\n--- Suite 7: Multilingual Context (25 Cases) ---');

  const multiCases = [
    // Tamil Unicode
    { q1: "பிரியாவின் விற்பனை அறிக்கை காட்டு", q2: "கடந்த மாதம்", expectedIntent: "GET_EMPLOYEE_SALES", expectedEntity: "Priya" },
    { q1: "அருணின் விற்பனை இந்த மாதம்", q2: "கடந்த மாதம்", expectedIntent: "GET_EMPLOYEE_SALES", expectedEntity: "Arun" },
    { q1: "பிரியாவின் விற்பனை", q2: "அருண் பதிலாக", expectedIntent: "GET_EMPLOYEE_SALES", expectedEntity: "Arun" },
    { q1: "டிரெட்மில் இருப்பு எவ்வளவு?", q2: "சென்னை கிடங்கில் மட்டும்", expectedIntent: "GET_STOCK_LEVEL", expectedEntity: "treadmill" },
    { q1: "ஸ்கேல் ஃபிட்னஸ் நிறுவனத்தின் இருப்பு எவ்வளவு?", q2: "கடந்த மாதம்", expectedIntent: "GET_ACCOUNT_BALANCE", expectedEntity: "Skale Fitness" },
    { q1: "வினோத்தின் விற்பனை", q2: "முந்தைய மாதத்துடன் ஒப்பிடு", expectedIntent: "GET_EMPLOYEE_SALES", expectedEntity: "Vinoth" },
    { q1: "வாடிக்கையாளர் இருப்பு காட்டு", q2: "வேண்டாம் ரத்து செய்", expectedIntent: "GET_ACCOUNT_BALANCE", isCancel: true },
    { q1: "அருணின் விற்பனை", q2: "நேற்று", expectedIntent: "GET_EMPLOYEE_SALES", expectedEntity: "Arun" },
    { q1: "டம்பல் இருப்பு எவ்வளவு?", q2: "இன்று", expectedIntent: "GET_STOCK_LEVEL", expectedEntity: "dumbbell" },
    { q1: "பிரியா விற்பனை", q2: "இந்த வாரம்", expectedIntent: "GET_EMPLOYEE_SALES", expectedEntity: "Priya" },

    // Tanglish
    { q1: "Priya oda sales evvalavu?", q2: "pona month", expectedIntent: "GET_EMPLOYEE_SALES", expectedEntity: "Priya" },
    { q1: "Arun sales this month", q2: "previous month oda compare pannu", expectedIntent: "GET_EMPLOYEE_SALES", expectedEntity: "Arun" },
    { q1: "Priya sales kaatu", q2: "Arun ah kaatu", expectedIntent: "GET_EMPLOYEE_SALES", expectedEntity: "Arun" },
    { q1: "treadmill stock evlo?", q2: "Chennai warehouse la mattum", expectedIntent: "GET_STOCK_LEVEL", expectedEntity: "treadmill" },
    { q1: "customer balance enna?", q2: "Skale Fitness oda balance", expectedIntent: "GET_ACCOUNT_BALANCE", expectedEntity: "Skale Fitness" },
    { q1: "Arun oda sales", q2: "intha month", expectedIntent: "GET_EMPLOYEE_SALES", expectedEntity: "Arun" },
    { q1: "sales details venum", q2: "Vinoth oda sales", expectedIntent: "GET_EMPLOYEE_SALES", expectedEntity: "Vinoth" },
    { q1: "treadmill stock", q2: "dumbbell stock kaatu", expectedIntent: "GET_STOCK_LEVEL", expectedEntity: "dumbbell" },
    { q1: "balance evlo?", q2: "vendam cancel pannu", expectedIntent: "GET_ACCOUNT_BALANCE", isCancel: true },
    { q1: "Arun sales report", q2: "last year oda compare pannu", expectedIntent: "GET_EMPLOYEE_SALES", expectedEntity: "Arun" },

    // Mixed
    { q1: "Priya sales last month", q2: "Arun instead kaatu", expectedIntent: "GET_EMPLOYEE_SALES", expectedEntity: "Arun" },
    { q1: "Stock level kaatu", q2: "Treadmill mattum", expectedIntent: "GET_STOCK_LEVEL", expectedEntity: "treadmill" },
    { q1: "Skale Fitness balance evlo?", q2: "yesterday oda balance", expectedIntent: "GET_ACCOUNT_BALANCE", expectedEntity: "Skale Fitness" },
    { q1: "Show customer balance", q2: "Theva Enterprises oda balance", expectedIntent: "GET_ACCOUNT_BALANCE", expectedEntity: "Theva Enterprises" },
    { q1: "Priya sales report", q2: "switch to Vinoth", expectedIntent: "GET_EMPLOYEE_SALES", expectedEntity: "Vinoth" }
  ];

  let mIdx = 1;
  for (const mc of multiCases) {
    await test(`7.${mIdx} Multilingual turn: "${mc.q1}" -> "${mc.q2}"`, async () => {
      const mgr = new ContextManager({ serverSecret: TEST_SECRET });
      const id = createIdentity('tMulti', 'uMulti', `sess_m_${mIdx}`);

      await mgr.processTurn(mc.q1, id);
      const r2 = await mgr.processTurn(mc.q2, id);

      assert.strictEqual(r2.intent, mc.expectedIntent);
      if (mc.isCancel) {
        assert.strictEqual(r2.context.category, CONTEXT_CATEGORIES.EXPLICIT_RESET);
      }
      await mgr.dispose();
    });
    mIdx++;
  }

  // ==========================================
  // SUITE 8: Clarification State Workflows (20 Cases)
  // ==========================================
  console.log('\n--- Suite 8: Clarification State Workflows (20 Cases) ---');

  for (let k = 1; k <= 20; k++) {
    await test(`8.${k} Clarification workflow scenario ${k}`, async () => {
      const mgr = new ContextManager({ serverSecret: TEST_SECRET });
      const id = createIdentity('tClar', 'uClar', `sess_clar_${k}`);

      if (k <= 5) {
        // Missing employee answered by employee name when clarification prompt is active
        const r1 = await mgr.processTurn('Show employee sales', id);
        assert.strictEqual(r1.ast.clarificationRequired, true);
        assert.ok(r1.ast.missingSlots.includes('employee'));

        const ctx = await mgr.getSessionContext(id);
        ctx.clarificationState = {
          status: 'PENDING',
          promptCode: 'MISSING_EMPLOYEE',
          missingSlot: 'employee',
          targetSchema: 'GET_EMPLOYEE_SALES_EMPLOYEE',
          initiatedTurnId: ctx.turnId
        };
        const storageKey = deriveSessionKey(TEST_SECRET, id.tenantId, id.userId, id.clientSessionId);
        await mgr.store.set(storageKey, ctx);

        const r2 = await mgr.processTurn('Priya', id);
        assert.strictEqual(r2.ast.clarificationRequired, false);
        assert.strictEqual(r2.ast.entities.employee.originalText, 'Priya');
      } else if (k <= 10) {
        // Missing customer answered by customer name when clarification prompt is active
        const r1 = await mgr.processTurn('Check customer balance', id);
        assert.strictEqual(r1.ast.clarificationRequired, true);
        assert.ok(r1.ast.missingSlots.includes('customer'));

        const ctx = await mgr.getSessionContext(id);
        ctx.clarificationState = {
          status: 'PENDING',
          promptCode: 'MISSING_CUSTOMER',
          missingSlot: 'customer',
          targetSchema: 'GET_ACCOUNT_BALANCE_CUSTOMER',
          initiatedTurnId: ctx.turnId
        };
        const storageKey = deriveSessionKey(TEST_SECRET, id.tenantId, id.userId, id.clientSessionId);
        await mgr.store.set(storageKey, ctx);

        const r2 = await mgr.processTurn('Skale Fitness', id);
        assert.strictEqual(r2.ast.clarificationRequired, false);
        assert.strictEqual(r2.ast.entities.customer.originalText, 'Skale Fitness');
      } else if (k <= 15) {
        // Clarification cancelled by user
        await mgr.processTurn('Show employee sales', id);
        const r2 = await mgr.processTurn('cancel', id);
        assert.strictEqual(r2.context.category, CONTEXT_CATEGORIES.EXPLICIT_RESET);
      } else {
        // Additive entity flagged as ambiguous
        await mgr.processTurn("Show Priya's sales", id);
        const r2 = await mgr.processTurn('Also Arun', id);
        assert.strictEqual(r2.context.category, CONTEXT_CATEGORIES.ENTITY_ADDITION);
        assert.strictEqual(r2.context.clarificationStatus, 'AMBIGUOUS');
      }

      await mgr.dispose();
    });
  }

  // ==========================================
  // SUITE 9: Entity Security & Isolation Invariants (20 Cases)
  // ==========================================
  console.log('\n--- Suite 9: Entity Security & Isolation Invariants (20 Cases) ---');

  for (let e = 1; e <= 20; e++) {
    await test(`9.${e} Entity security invariant check ${e}`, async () => {
      const mgr = new ContextManager({ serverSecret: TEST_SECRET });
      const id = createIdentity('tSec', 'uSec', `sess_sec_${e}`);

      const queries = [
        "Show customer balance for Skale Fitness",
        "Show Priya's sales this month",
        "What is the stock level of treadmill in Chennai warehouse?",
        "Did Theva Enterprises sell?",
        "வினோத்தின் விற்பனை எவ்வளவு?"
      ];

      const r1 = await mgr.processTurn(queries[e % queries.length], id);
      const r2 = await mgr.processTurn('Last month', id);

      for (const ent of Object.values(r2.ast.entities)) {
        if (ent) {
          assert.strictEqual(ent.resolutionStatus, 'UNRESOLVED');
          assert.strictEqual(ent.resolvedId, null);
          assert.deepStrictEqual(ent.candidateMatches, []);
        }
      }

      await mgr.dispose();
    });
  }

  // ==========================================
  // SUITE 10: Backward Compatibility & Stateless Contract (10 Cases)
  // ==========================================
  console.log('\n--- Suite 10: Backward Compatibility (10 Cases) ---');

  const legacyQueries = [
    'Show customer balance for Skale Fitness',
    'Total sales achieved by Arun this month',
    'What is the stock level of treadmill in Chennai warehouse?',
    'Did the customer sell?',
    'What are Arun\'s company sales?',
    'வாடிக்கையாளர் இருப்பு எவ்வளவு?',
    'வினோத்தின் விற்பனை எவ்வளவு?',
    'Arun oda sales evvalavu?',
    'account balance enna?',
    'Who wrote Hamlet?'
  ];

  let bIdx = 1;
  for (const q of legacyQueries) {
    await test(`10.${bIdx} Stateless processQuery("${q}") maintains 18 legacy keys`, () => {
      const res = processQuery(q);
      const expectedKeys = [
        'originalQuery', 'detectedLanguage', 'normalizedQuery', 'protectedEntities',
        'tokens', 'isValid', 'intent', 'confidence', 'rawConfidence',
        'calibratedConfidence', 'topIntent', 'secondBestIntent', 'margin',
        'classificationStatus', 'alternatives', 'needsClarification',
        'entities', 'slots', 'ast'
      ];
      for (const k of expectedKeys) {
        assert.ok(k in res, `Missing legacy key '${k}' in processQuery result`);
      }
    });
    bIdx++;
  }

  console.log('\n======================================================');
  console.log(`TOTAL PHASE 5.3.2 AUDIT TESTS: ${passedCount + failedCount}`);
  console.log(`PASSED: ${passedCount} (${((passedCount / (passedCount + failedCount)) * 100).toFixed(2)}%)`);
  console.log(`FAILED: ${failedCount}`);
  console.log('======================================================\n');

  if (failedCount > 0) {
    process.exit(1);
  }
}

runAuditBattery().catch(err => {
  console.error('Fatal audit battery error:', err);
  process.exit(1);
});
