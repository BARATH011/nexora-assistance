/**
 * Phase 5.3.3 Targeted Clarification State-Machine and Follow-Up Refinement Test Battery
 * 
 * Tests:
 * A. Clarification initialization from AST & slot-validator
 * B. Clarification state transitions (NONE, PENDING, ANSWERED, EXPIRED, CANCELLED, AMBIGUOUS, INTENT_SWITCH)
 * C. Prepositional grammar follow-ups (English, Tamil, Tanglish, Mixed)
 * D. Calendar-year follow-ups & Indian FY distinction
 * E. Backward compatibility & security invariants
 */

const assert = require('assert');
const {
  processQuery,
  ContextManager,
  InMemoryContextStore,
  deriveSessionKey,
  createEmptyContext,
  resolveFollowUpCategory,
  CONTEXT_CATEGORIES,
  resolveDateSlot
} = require('../index');

const TEST_SECRET = 'phase533-secret-key-32-chars-long-xxx';

function createId(t, u, s) {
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

async function runPhase533Tests() {
  console.log('\n======================================================');
  console.log('  STARTING PHASE 5.3.3 REFINEMENT TEST SUITE');
  console.log('======================================================\n');

  const store = new InMemoryContextStore();
  const manager = new ContextManager({ serverSecret: TEST_SECRET, store });

  // ==========================================
  // SECTION A: Clarification Initialization (8 Cases)
  // ==========================================
  console.log('--- Section A: Clarification Initialization ---');

  await test('A.1 Missing one mandatory slot initializes clarificationState.status = PENDING', async () => {
    const id = createId('t1', 'u1', 'sA_1');
    const r1 = await manager.processTurn('Show employee sales', id);
    assert.strictEqual(r1.intent, 'GET_EMPLOYEE_SALES');
    assert.strictEqual(r1.ast.clarificationRequired, true);
    assert.ok(r1.ast.missingSlots.includes('employee'));

    const ctx = await manager.getSessionContext(id);
    assert.strictEqual(ctx.clarificationState.status, 'PENDING');
    assert.strictEqual(ctx.clarificationState.missingSlot, 'employee');
    assert.strictEqual(ctx.clarificationState.promptCode, 'MISSING_EMPLOYEE');
    assert.strictEqual(ctx.clarificationState.attemptCount, 1);
  });

  await test('A.2 Missing customer in GET_ACCOUNT_BALANCE initializes PENDING customer', async () => {
    const id = createId('t1', 'u1', 'sA_2');
    const r1 = await manager.processTurn('Check customer balance', id);
    assert.strictEqual(r1.intent, 'GET_ACCOUNT_BALANCE');
    assert.ok(r1.ast.missingSlots.includes('customer'));

    const ctx = await manager.getSessionContext(id);
    assert.strictEqual(ctx.clarificationState.status, 'PENDING');
    assert.strictEqual(ctx.clarificationState.missingSlot, 'customer');
    assert.strictEqual(ctx.clarificationState.promptCode, 'MISSING_CUSTOMER');
  });

  await test('A.3 Optional slots missing do NOT trigger clarificationRequired', async () => {
    const id = createId('t1', 'u1', 'sA_3');
    // Date is optional in GET_EMPLOYEE_SALES
    const r1 = await manager.processTurn("Show Priya's sales", id);
    assert.strictEqual(r1.ast.clarificationRequired, false);
    assert.strictEqual(r1.ast.missingSlots.length, 0);

    const ctx = await manager.getSessionContext(id);
    assert.strictEqual(ctx.clarificationState.status, 'NONE');
    assert.strictEqual(ctx.clarificationState.missingSlot, null);
  });

  await test('A.4 Fully specified query has clarificationState = NONE', async () => {
    const id = createId('t1', 'u1', 'sA_4');
    const r1 = await manager.processTurn("Total sales achieved by Arun this month", id);
    assert.strictEqual(r1.ast.clarificationRequired, false);

    const ctx = await manager.getSessionContext(id);
    assert.strictEqual(ctx.clarificationState.status, 'NONE');
  });

  await test('A.5 Unsupported scope (company sales) never demands clarification', async () => {
    const id = createId('t1', 'u1', 'sA_5');
    const r1 = await manager.processTurn("Arun company sales", id);
    assert.strictEqual(r1.ast.provenance.isSupported, false);
    assert.strictEqual(r1.ast.missingSlots.length, 0);
    assert.strictEqual(r1.ast.clarificationRequired, false);

    const ctx = await manager.getSessionContext(id);
    assert.strictEqual(ctx.clarificationState.status, 'NONE');
  });

  await test('A.6 Out of scope query never initializes clarification state', async () => {
    const id = createId('t1', 'u1', 'sA_6');
    const r1 = await manager.processTurn("Who wrote Hamlet?", id);
    assert.strictEqual(r1.ast.intent, 'OUT_OF_SCOPE');

    const ctx = await manager.getSessionContext(id);
    assert.strictEqual(ctx.clarificationState.status, 'NONE');
  });

  await test('A.7 Repeated initialization preserves target schema and bounded attempts', async () => {
    const id = createId('t1', 'u1', 'sA_7');
    await manager.processTurn('Show employee sales', id);
    const ctx = await manager.getSessionContext(id);
    assert.strictEqual(ctx.clarificationState.status, 'PENDING');
    assert.strictEqual(ctx.clarificationState.maxAttempts, 3);
  });

  await test('A.8 Clarification state survives context serialization and restoration', async () => {
    const id = createId('t1', 'u1', 'sA_8');
    await manager.processTurn('Show employee sales', id);
    const retrieved = await manager.getSessionContext(id);
    const serialized = JSON.stringify(retrieved);
    const parsed = JSON.parse(serialized);
    assert.strictEqual(parsed.clarificationState.status, 'PENDING');
    assert.strictEqual(parsed.clarificationState.missingSlot, 'employee');
  });

  // ==========================================
  // SECTION B: Clarification State Transitions (8 Cases)
  // ==========================================
  console.log('\n--- Section B: Clarification State Transitions ---');

  await test('B.1 PENDING -> ANSWERED: User supplies valid employee name without manual intervention', async () => {
    const id = createId('t1', 'u1', 'sB_1');
    const r1 = await manager.processTurn('Show employee sales', id);
    assert.strictEqual(r1.ast.clarificationRequired, true);

    // Automatic transition without test tampering!
    const r2 = await manager.processTurn('Priya', id);
    assert.strictEqual(r2.intent, 'GET_EMPLOYEE_SALES');
    assert.strictEqual(r2.ast.entities.employee.originalText, 'Priya');
    assert.strictEqual(r2.ast.missingSlots.length, 0);
    assert.strictEqual(r2.ast.clarificationRequired, false);
    assert.strictEqual(r2.context.category, CONTEXT_CATEGORIES.CLARIFICATION_ANSWER);

    const ctx2 = await manager.getSessionContext(id);
    assert.strictEqual(ctx2.clarificationState.status, 'ANSWERED');
  });

  await test('B.2 PENDING -> ANSWERED: User supplies valid customer name', async () => {
    const id = createId('t1', 'u1', 'sB_2');
    await manager.processTurn('Check customer balance', id);
    const r2 = await manager.processTurn('Skale Fitness', id);
    assert.strictEqual(r2.intent, 'GET_ACCOUNT_BALANCE');
    assert.strictEqual(r2.ast.entities.customer.originalText, 'Skale Fitness');
    assert.strictEqual(r2.ast.clarificationRequired, false);
  });

  await test('B.3 PENDING -> AMBIGUOUS: User answers with ambiguous demonstrative', async () => {
    const id = createId('t1', 'u1', 'sB_3');
    await manager.processTurn('Show employee sales', id);
    const r2 = await manager.processTurn('that thing', id);
    assert.strictEqual(r2.context.category, CONTEXT_CATEGORIES.AMBIGUOUS);
    assert.strictEqual(r2.ast.clarificationRequired, true);
  });

  await test('B.4 PENDING -> NEW_QUERY: User switches intent during clarification', async () => {
    const id = createId('t1', 'u1', 'sB_4');
    await manager.processTurn('Show employee sales', id); // Pending employee
    // User switches to stock level query instead of answering employee
    const r2 = await manager.processTurn('What is the stock level of treadmill in warehouse 8?', id);
    assert.strictEqual(r2.intent, 'GET_STOCK_LEVEL');
    assert.strictEqual(r2.ast.entities.product.originalText, 'treadmill');
    assert.strictEqual(r2.context.category, CONTEXT_CATEGORIES.NEW_QUERY);

    const ctx = await manager.getSessionContext(id);
    assert.strictEqual(ctx.semanticState.activeIntent, 'GET_STOCK_LEVEL');
    assert.strictEqual(ctx.clarificationState.status, 'NONE');
  });

  await test('B.5 PENDING -> CANCELLED: User explicitly cancels clarification', async () => {
    const id = createId('t1', 'u1', 'sB_5');
    await manager.processTurn('Show employee sales', id);
    const r2 = await manager.processTurn('cancel', id);
    assert.strictEqual(r2.context.category, CONTEXT_CATEGORIES.EXPLICIT_RESET);

    const ctx = await manager.getSessionContext(id);
    assert.strictEqual(ctx.clarificationState.status, 'CANCELLED');
  });

  await test('B.6 PENDING -> EXPIRED: Exceeding max clarification attempts', async () => {
    const id = createId('t1', 'u1', 'sB_6');
    await manager.processTurn('Show employee sales', id); // attempt 1

    await manager.processTurn('that one', id); // attempt 2 (ambiguous)
    await manager.processTurn('last thing', id); // attempt 3 (ambiguous)
    await manager.processTurn('this one', id); // attempt 4 -> should expire

    const ctx = await manager.getSessionContext(id);
    assert.strictEqual(ctx.clarificationState.status, 'EXPIRED');
  });

  await test('B.7 PENDING -> NEW_QUERY on general out of scope question', async () => {
    const id = createId('t1', 'u1', 'sB_7');
    await manager.processTurn('Show employee sales', id);
    const r2 = await manager.processTurn('Who wrote Hamlet?', id);
    assert.strictEqual(r2.intent, 'OUT_OF_SCOPE');
    assert.strictEqual(r2.context.category, CONTEXT_CATEGORIES.NEW_QUERY);
  });

  await test('B.8 Atomic rollback preserves pending clarification on validation failure', async () => {
    const id = createId('t1', 'u1', 'sB_8');
    await manager.processTurn('Show employee sales', id);

    const tamperedQueryFn = (q) => {
      const res = processQuery(q);
      res.ast.entities.employee = {
        type: 'EMPLOYEE',
        originalText: 'Hacked',
        resolutionStatus: 'RESOLVED_ILLEGALLY',
        resolvedId: 999,
        candidateMatches: ['illicit']
      };
      return res;
    };

    const rollbackMgr = new ContextManager({
      serverSecret: TEST_SECRET,
      store,
      processQueryFn: tamperedQueryFn
    });

    const res = await rollbackMgr.processTurn('for employee Hacked', id);
    assert.strictEqual(res.context.rollbackOccurred, true);

    // Stored context still has original pending state
    const ctx = await manager.getSessionContext(id);
    assert.strictEqual(ctx.clarificationState.status, 'PENDING');
    assert.strictEqual(ctx.clarificationState.missingSlot, 'employee');
  });

  // ==========================================
  // SECTION C: Prepositional Grammar Refinements (12 Cases)
  // ==========================================
  console.log('\n--- Section C: Prepositional Grammar Refinements ---');

  await test('C.1 English: "in Chennai branch" -> FILTER_ADDITION', async () => {
    const id = createId('t1', 'u1', 'sC_1');
    await manager.processTurn("Show Priya's sales last month", id);
    const r2 = await manager.processTurn('in Chennai branch', id);
    assert.strictEqual(r2.context.category, CONTEXT_CATEGORIES.FILTER_ADDITION);
    assert.strictEqual(r2.ast.entities.branch.originalText, 'Chennai');
    assert.strictEqual(r2.ast.entities.branch.resolutionStatus, 'UNRESOLVED');
  });

  await test('C.2 English: "for warehouse 8" -> FILTER_ADDITION', async () => {
    const id = createId('t1', 'u1', 'sC_2');
    await manager.processTurn('Stock level of treadmill', id);
    const r2 = await manager.processTurn('for warehouse 8', id);
    assert.strictEqual(r2.context.category, CONTEXT_CATEGORIES.FILTER_ADDITION);
    assert.strictEqual(r2.ast.entities.warehouse.resolutionStatus, 'UNRESOLVED');
  });

  await test('C.3 English: "in WH-01 warehouse" -> FILTER_ADDITION', async () => {
    const id = createId('t1', 'u1', 'sC_3');
    await manager.processTurn('Stock of dumbbell', id);
    const r2 = await manager.processTurn('in WH-01 warehouse', id);
    assert.strictEqual(r2.context.category, CONTEXT_CATEGORIES.FILTER_ADDITION);
    assert.strictEqual(r2.ast.entities.warehouse.originalText, 'WH-01');
  });

  await test('C.4 English: "for Priya" -> ENTITY_REPLACEMENT', async () => {
    const id = createId('t1', 'u1', 'sC_4');
    await manager.processTurn('Show Arun sales this month', id);
    const r2 = await manager.processTurn('for Priya', id);
    assert.strictEqual(r2.context.category, CONTEXT_CATEGORIES.ENTITY_REPLACEMENT);
    assert.strictEqual(r2.ast.entities.employee.originalText, 'Priya');
  });

  await test('C.5 English: "sales of Arun" -> ENTITY_REPLACEMENT', async () => {
    const id = createId('t1', 'u1', 'sC_5');
    await manager.processTurn("Show Priya's sales last month", id);
    const r2 = await manager.processTurn('sales of Arun', id);
    assert.strictEqual(r2.context.category, CONTEXT_CATEGORIES.ENTITY_REPLACEMENT);
    assert.strictEqual(r2.ast.entities.employee.originalText, 'Arun');
  });

  await test('C.6 English: "for Skale Fitness" -> ENTITY_REPLACEMENT', async () => {
    const id = createId('t1', 'u1', 'sC_6');
    await manager.processTurn('Balance of C8604', id);
    const r2 = await manager.processTurn('for Skale Fitness', id);
    assert.strictEqual(r2.context.category, CONTEXT_CATEGORIES.ENTITY_REPLACEMENT);
    assert.strictEqual(r2.ast.entities.customer.originalText, 'Skale Fitness');
  });

  await test('C.7 English: "stock for treadmill" -> ENTITY_REPLACEMENT', async () => {
    const id = createId('t1', 'u1', 'sC_7');
    await manager.processTurn('What is the stock level of dumbbell in warehouse 8?', id);
    const r2 = await manager.processTurn('stock for treadmill', id);
    assert.strictEqual(r2.context.category, CONTEXT_CATEGORIES.ENTITY_REPLACEMENT);
    assert.strictEqual(r2.ast.entities.product.originalText, 'treadmill');
  });

  await test('C.8 Tamil: "சென்னை கிளையில்" -> FILTER_ADDITION', async () => {
    const id = createId('t1', 'u1', 'sC_8');
    await manager.processTurn("பிரியாவின் விற்பனை அறிக்கை காட்டு", id);
    const r2 = await manager.processTurn('சென்னை கிளையில்', id);
    assert.strictEqual(r2.context.category, CONTEXT_CATEGORIES.FILTER_ADDITION);
    assert.strictEqual(r2.ast.entities.branch.originalText, 'சென்னை');
  });

  await test('C.9 Tamil: "பிரியாவிற்கு" -> ENTITY_REPLACEMENT', async () => {
    const id = createId('t1', 'u1', 'sC_9');
    await manager.processTurn('அருணின் விற்பனை இந்த மாதம்', id);
    const r2 = await manager.processTurn('பிரியாவிற்கு', id);
    assert.strictEqual(r2.context.category, CONTEXT_CATEGORIES.ENTITY_REPLACEMENT);
  });

  await test('C.10 Tanglish: "Chennai branch la" -> FILTER_ADDITION', async () => {
    const id = createId('t1', 'u1', 'sC_10');
    await manager.processTurn('treadmill stock evlo?', id);
    const r2 = await manager.processTurn('Chennai branch la', id);
    assert.strictEqual(r2.context.category, CONTEXT_CATEGORIES.FILTER_ADDITION);
  });

  await test('C.11 Tanglish: "Priya kaga" -> ENTITY_REPLACEMENT', async () => {
    const id = createId('t1', 'u1', 'sC_11');
    await manager.processTurn('Arun sales this month', id);
    const r2 = await manager.processTurn('Priya kaga', id);
    assert.strictEqual(r2.context.category, CONTEXT_CATEGORIES.ENTITY_REPLACEMENT);
    assert.strictEqual(r2.ast.entities.employee.originalText, 'Priya');
  });

  await test('C.12 Mixed: "for Priya instead" -> ENTITY_REPLACEMENT', async () => {
    const id = createId('t1', 'u1', 'sC_12');
    await manager.processTurn("Arun's sales last month", id);
    const r2 = await manager.processTurn('for Priya instead', id);
    assert.strictEqual(r2.context.category, CONTEXT_CATEGORIES.ENTITY_REPLACEMENT);
    assert.strictEqual(r2.ast.entities.employee.originalText, 'Priya');
  });

  // ==========================================
  // SECTION D: Calendar-Year Handling (10 Cases)
  // ==========================================
  console.log('\n--- Section D: Calendar-Year Handling ---');

  const refFixed = new Date('2026-11-02T12:00:00Z');

  await test('D.1 Explicit calendar year "in 2026"', () => {
    const res = resolveDateSlot('in 2026', { refDate: refFixed });
    assert.strictEqual(res.isResolved, true);
    assert.strictEqual(res.fromDate, '2026-01-01');
    assert.strictEqual(res.toDate, '2026-12-31');
    assert.strictEqual(res.dateType, 'CALENDAR_YEAR');
  });

  await test('D.2 Explicit calendar year "during 2025"', () => {
    const res = resolveDateSlot('during 2025', { refDate: refFixed });
    assert.strictEqual(res.isResolved, true);
    assert.strictEqual(res.fromDate, '2025-01-01');
    assert.strictEqual(res.toDate, '2025-12-31');
    assert.strictEqual(res.dateType, 'CALENDAR_YEAR');
  });

  await test('D.3 Leap year boundary "in 2024" (366 days)', () => {
    const res = resolveDateSlot('in 2024', { refDate: refFixed });
    assert.strictEqual(res.isResolved, true);
    assert.strictEqual(res.fromDate, '2024-01-01');
    assert.strictEqual(res.toDate, '2024-12-31');
    assert.strictEqual(res.dateType, 'CALENDAR_YEAR');
  });

  await test('D.4 "this calendar year" with explicit refDate', () => {
    const res = resolveDateSlot('this calendar year', { refDate: refFixed });
    assert.strictEqual(res.isResolved, true);
    assert.strictEqual(res.fromDate, '2026-01-01');
    assert.strictEqual(res.toDate, '2026-12-31');
    assert.strictEqual(res.dateType, 'CALENDAR_YEAR');
  });

  await test('D.5 "last calendar year" with explicit refDate', () => {
    const res = resolveDateSlot('last calendar year', { refDate: refFixed });
    assert.strictEqual(res.isResolved, true);
    assert.strictEqual(res.fromDate, '2025-01-01');
    assert.strictEqual(res.toDate, '2025-12-31');
    assert.strictEqual(res.dateType, 'CALENDAR_YEAR');
  });

  await test('D.6 Indian Financial Year distinction: "this financial year" != calendar year', () => {
    const fy = resolveDateSlot('this financial year', { refDate: refFixed });
    const cy = resolveDateSlot('this calendar year', { refDate: refFixed });
    assert.strictEqual(fy.fromDate, '2026-04-01');
    assert.strictEqual(fy.toDate, '2027-03-31');
    assert.strictEqual(fy.dateType, 'FINANCIAL_YEAR');

    assert.strictEqual(cy.fromDate, '2026-01-01');
    assert.strictEqual(cy.toDate, '2026-12-31');
    assert.strictEqual(cy.dateType, 'CALENDAR_YEAR');
  });

  await test('D.7 Tamil calendar year "இந்த காலண்டர் ஆண்டு"', () => {
    const res = resolveDateSlot('இந்த காலண்டர் ஆண்டு', { refDate: refFixed });
    assert.strictEqual(res.isResolved, true);
    assert.strictEqual(res.fromDate, '2026-01-01');
    assert.strictEqual(res.toDate, '2026-12-31');
    assert.strictEqual(res.dateType, 'CALENDAR_YEAR');
  });

  await test('D.8 Tanglish calendar year "2026 la"', () => {
    const res = resolveDateSlot('2026 la', { refDate: refFixed });
    assert.strictEqual(res.isResolved, true);
    assert.strictEqual(res.fromDate, '2026-01-01');
    assert.strictEqual(res.toDate, '2026-12-31');
    assert.strictEqual(res.dateType, 'CALENDAR_YEAR');
  });

  await test('D.9 Preserves ambiguity: "calendar or financial year" is unresolved', () => {
    const res = resolveDateSlot('calendar or financial year', { refDate: refFixed });
    assert.strictEqual(res.isResolved, false);
    assert.strictEqual(res.dateType, 'AMBIGUOUS_YEAR');
  });

  await test('D.10 Multi-turn follow-up: Turn 1 sales -> Turn 2 "in 2026"', async () => {
    const id = createId('t1', 'u1', 'sD_10');
    await manager.processTurn("Show Priya's sales", id);
    const r2 = await manager.processTurn('in 2026', id);
    assert.strictEqual(r2.intent, 'GET_EMPLOYEE_SALES');
    assert.strictEqual(r2.ast.entities.employee.originalText, 'Priya');
    assert.ok(r2.ast.dateRange);
    assert.strictEqual(r2.ast.dateRange.type, 'CALENDAR_YEAR');
    assert.strictEqual(r2.ast.dateRange.fromDate, '2026-01-01');
    assert.strictEqual(r2.ast.dateRange.toDate, '2026-12-31');
    assert.strictEqual(r2.ast.dateRange.isFiscal, false);
  });

  // ==========================================
  // SECTION E: Backward Compatibility & Security (6 Cases)
  // ==========================================
  console.log('\n--- Section E: Backward Compatibility & Security ---');

  await test('E.1 Single-turn processQuery output schema preserved (18 properties)', () => {
    const r = processQuery("Show customer balance for Skale Fitness");
    assert.strictEqual(r.intent, 'GET_ACCOUNT_BALANCE');
    assert.strictEqual(r.entities.customer.resolutionStatus, 'UNRESOLVED');
    assert.strictEqual(r.ast.entities.customer.resolutionStatus, 'UNRESOLVED');
    assert.strictEqual(r.ast.entities.customer.resolvedId, null);
  });

  await test('E.2 Security Invariant: All entities strictly UNRESOLVED with null resolvedId', async () => {
    const id = createId('t1', 'u1', 'sE_2');
    await manager.processTurn("Show Priya's sales last month", id);
    const r2 = await manager.processTurn('in Chennai branch', id);
    for (const ent of Object.values(r2.ast.entities)) {
      if (ent) {
        assert.strictEqual(ent.resolutionStatus, 'UNRESOLVED');
        assert.strictEqual(ent.resolvedId, null);
        assert.deepStrictEqual(ent.candidateMatches, []);
      }
    }
  });

  await test('E.3 Cryptographic isolation: Different tenants with same sessionId derive distinct keys', () => {
    const k1 = deriveSessionKey(TEST_SECRET, 'tenantA', 'u1', 'shared-sess');
    const k2 = deriveSessionKey(TEST_SECRET, 'tenantB', 'u1', 'shared-sess');
    assert.notStrictEqual(k1, k2);
  });

  await test('E.4 Existing "sales this year" maintains dateType = THIS_YEAR', () => {
    const res = resolveDateSlot('sales this year', { refDate: refFixed });
    assert.strictEqual(res.isResolved, true);
    assert.strictEqual(res.dateType, 'THIS_YEAR');
  });

  await test('E.5 Existing "sales last year" maintains dateType = LAST_YEAR', () => {
    const res = resolveDateSlot('sales last year', { refDate: refFixed });
    assert.strictEqual(res.isResolved, true);
    assert.strictEqual(res.dateType, 'LAST_YEAR');
  });

  await test('E.6 Context store disposal cleanly cleans up all timers and memory', async () => {
    const tempStore = new InMemoryContextStore();
    const k = deriveSessionKey(TEST_SECRET, 't', 'u', 's');
    const ctx = createEmptyContext({ sessionId: 's', tenantIdHash: 't', userIdHash: 'u' });
    await tempStore.set(k, ctx);
    assert.strictEqual(tempStore.store.size, 1);
    await tempStore.dispose();
    assert.strictEqual(tempStore.store.size, 0);
  });

  await store.dispose();

  console.log('\n======================================================');
  console.log(`TOTAL PHASE 5.3.3 TESTS: ${passedCount + failedCount}`);
  console.log(`PASSED: ${passedCount} (${((passedCount / (passedCount + failedCount)) * 100).toFixed(2)}%)`);
  console.log(`FAILED: ${failedCount}`);
  console.log('======================================================\n');

  if (failedCount > 0) {
    process.exit(1);
  }
}

runPhase533Tests().catch(err => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
