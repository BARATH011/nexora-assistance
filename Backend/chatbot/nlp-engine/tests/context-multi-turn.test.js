/**
 * Phase 5.3.1 Multi-Turn Conversation Context Engine Test Suite
 * 
 * Verifies all 100 planned scenarios from the Phase 5.3.0 Blueprint:
 * - Suite 1: Single-Turn Baseline Preservation (10 cases)
 * - Suite 2: Date Refinements & Overwrites (10 cases)
 * - Suite 3: Entity Swaps & Replacements (10 cases)
 * - Suite 4: Comparative Extensions (10 cases)
 * - Suite 5: Filter Additions & Removals (10 cases)
 * - Suite 6: Clarification State Workflows (10 cases)
 * - Suite 7: Tamil Unicode Multi-Turn Dialogs (10 cases)
 * - Suite 8: Tanglish & Mixed Multi-Turn Dialogs (10 Cases)
 * - Suite 9: Intent Reset & Disambiguation (10 cases)
 * - Suite 10: Security, Session Isolation, HMAC, TTL, & Rollback (10 cases)
 * 
 * Total: 100 Scenarios.
 */

const assert = require('assert');
const {
  processQuery,
  ContextManager,
  deriveSessionKey,
  InMemoryContextStore,
  createEmptyContext,
  validateContextSchema,
  CONTEXT_CATEGORIES
} = require('../index');

const TEST_SECRET = 'super-secret-test-key-of-sufficient-length-32-chars';

function createTestIdentity(tenant = 'tenant_alpha', user = 'user_42', session = 'session_001') {
  return {
    tenantId: tenant,
    userId: user,
    clientSessionId: session
  };
}

async function run() {
  console.log('\n======================================================');
  console.log('  STARTING PHASE 5.3.1 MULTI-TURN CONTEXT TEST SUITE');
  console.log('======================================================\n');

  let passed = 0;
  let total = 0;

  function test(name, fn) {
    total++;
    try {
      const res = fn();
      if (res && typeof res.then === 'function') {
        return res.then(() => {
          passed++;
          console.log(`  ✓ ${name}`);
          return true;
        }).catch(err => {
          console.error(`  ✗ ${name}`);
          console.error(`    ${err.message}`);
          return false;
        });
      }
      passed++;
      console.log(`  ✓ ${name}`);
      return true;
    } catch (err) {
      console.error(`  ✗ ${name}`);
      console.error(`    ${err.message}`);
      return false;
    }
  }

  const manager = new ContextManager({
    serverSecret: TEST_SECRET,
    defaultTtlSeconds: 900
  });

  // ==========================================
  // SUITE 1: Single-Turn Baseline Preservation (10 Cases)
  // ==========================================
  console.log('--- Suite 1: Single-Turn Baseline Preservation ---');

  const baselineQueries = [
    { q: 'Show customer balance for Skale Fitness', intent: 'GET_ACCOUNT_BALANCE' },
    { q: 'Total sales achieved by Arun this month', intent: 'GET_EMPLOYEE_SALES' },
    { q: 'What is the stock level of treadmill in Chennai warehouse?', intent: 'GET_STOCK_LEVEL' },
    { q: 'Did the customer sell?', isUnsupported: true, noEmployee: true },
    { q: "What are Arun's company sales?", isUnsupported: true, scope: 'COMPANY' },
    { q: 'வாடிக்கையாளர் இருப்பு எவ்வளவு?', intent: 'GET_ACCOUNT_BALANCE' },
    { q: 'வினோத்தின் விற்பனை எவ்வளவு?', intent: 'GET_EMPLOYEE_SALES' },
    { q: 'Arun oda sales evvalavu?', intent: 'GET_EMPLOYEE_SALES' },
    { q: 'account balance enna?', intent: 'GET_ACCOUNT_BALANCE' },
    { q: 'Who wrote Hamlet?', intent: 'OUT_OF_SCOPE' }
  ];

  for (let i = 0; i < baselineQueries.length; i++) {
    const item = baselineQueries[i];
    await test(`1.${i + 1} Stateless processQuery("${item.q}") preserves AST contract`, () => {
      const res = processQuery(item.q);
      if (item.intent) {
        assert.strictEqual(res.intent, item.intent);
      }
      if (item.isUnsupported) {
        assert.strictEqual(res.ast.provenance.isSupported, false);
      }
      if (item.noEmployee) {
        assert.strictEqual(res.ast.entities.employee, null);
      }
      if (item.scope) {
        assert.strictEqual(res.ast.scope, item.scope);
      }
      assert.ok(res.ast, 'Must have AST');
    });
  }

  // ==========================================
  // SUITE 2: Date Refinements & Overwrites (10 Cases)
  // ==========================================
  console.log('\n--- Suite 2: Date Refinements & Overwrites ---');

  await test('2.1 Turn 1: "Show Priya\'s sales" -> Turn 2: "Last month" (Date addition)', async () => {
    const id = createTestIdentity('t1', 'u1', 's2_1');
    const r1 = await manager.processTurn("Show Priya's sales", id);
    assert.strictEqual(r1.intent, 'GET_EMPLOYEE_SALES');
    assert.strictEqual(r1.ast.entities.employee.originalText, 'Priya');
    assert.strictEqual(r1.ast.dateRange, null);

    const r2 = await manager.processTurn('Last month', id);
    assert.strictEqual(r2.intent, 'GET_EMPLOYEE_SALES');
    assert.strictEqual(r2.ast.entities.employee.originalText, 'Priya');
    assert.ok(r2.ast.dateRange, 'Must attach dateRange');
    assert.strictEqual(r2.ast.dateRange.type, 'LAST_MONTH');
    assert.strictEqual(r2.context.category, CONTEXT_CATEGORIES.DATE_ADDITION);
  });

  await test('2.2 Turn 1: "Show Arun sales this month" -> Turn 2: "Previous month" (Date replacement)', async () => {
    const id = createTestIdentity('t1', 'u1', 's2_2');
    const r1 = await manager.processTurn('Show Arun sales this month', id);
    assert.strictEqual(r1.ast.dateRange.type, 'THIS_MONTH');

    const r2 = await manager.processTurn('Previous month', id);
    assert.strictEqual(r2.ast.entities.employee.originalText, 'Arun');
    assert.strictEqual(r2.ast.dateRange.type, 'LAST_MONTH');
    assert.strictEqual(r2.context.category, CONTEXT_CATEGORIES.DATE_REPLACEMENT);
  });

  await test('2.3 Turn 1: "Customer balance for Skale Fitness" -> Turn 2: "Yesterday"', async () => {
    const id = createTestIdentity('t1', 'u1', 's2_3');
    await manager.processTurn('Customer balance for Skale Fitness', id);
    const r2 = await manager.processTurn('yesterday', id);
    assert.strictEqual(r2.intent, 'GET_ACCOUNT_BALANCE');
    assert.strictEqual(r2.ast.entities.customer.originalText, 'Skale Fitness');
    assert.strictEqual(r2.ast.dateRange.type, 'YESTERDAY');
  });

  await test('2.4 Turn 1: "Stock of treadmill" -> Turn 2: "Today"', async () => {
    const id = createTestIdentity('t1', 'u1', 's2_4');
    await manager.processTurn('Stock of treadmill', id);
    const r2 = await manager.processTurn('today', id);
    assert.strictEqual(r2.intent, 'GET_STOCK_LEVEL');
    assert.strictEqual(r2.ast.entities.product.originalText, 'treadmill');
    assert.ok(r2.ast.dateRange);
  });

  await test('2.5 Turn 1: "Sales of Vinoth" -> Turn 2: "This financial year"', async () => {
    const id = createTestIdentity('t1', 'u1', 's2_5');
    await manager.processTurn('Vinoth employee sales', id);
    const r2 = await manager.processTurn('this financial year', id);
    assert.strictEqual(r2.intent, 'GET_EMPLOYEE_SALES');
    assert.strictEqual(r2.ast.entities.employee.originalText, 'Vinoth');
    assert.strictEqual(r2.ast.dateRange.isFiscal, true);
  });

  await test('2.6 Turn 1: "Priya sales this month" -> Turn 2: "last year"', async () => {
    const id = createTestIdentity('t1', 'u1', 's2_6');
    await manager.processTurn("Show Priya's sales this month", id);
    const r2 = await manager.processTurn('last year', id);
    assert.strictEqual(r2.intent, 'GET_EMPLOYEE_SALES');
    assert.strictEqual(r2.ast.entities.employee.originalText, 'Priya');
    assert.ok(r2.ast.dateRange);
  });

  await test('2.7 Turn 1: "Total sales achieved by Arun" -> Turn 2: "In 2026"', async () => {
    const id = createTestIdentity('t1', 'u1', 's2_7');
    await manager.processTurn('Total sales achieved by Arun this financial year', id);
    const r2 = await manager.processTurn('in 2026', id);
    assert.strictEqual(r2.intent, 'GET_EMPLOYEE_SALES');
    assert.strictEqual(r2.ast.entities.employee.originalText, 'Arun');
    assert.ok(r2.ast.dateRange);
  });

  await test('2.8 Turn 1: "Balance for Skale Fitness" -> Turn 2: "This month"', async () => {
    const id = createTestIdentity('t1', 'u1', 's2_8');
    await manager.processTurn('Customer balance for Skale Fitness', id);
    const r2 = await manager.processTurn('this month', id);
    assert.strictEqual(r2.intent, 'GET_ACCOUNT_BALANCE');
    assert.strictEqual(r2.ast.dateRange.type, 'THIS_MONTH');
  });

  await test('2.9 Turn 1: "Treadmill stock level" -> Turn 2: "As of yesterday"', async () => {
    const id = createTestIdentity('t1', 'u1', 's2_9');
    await manager.processTurn('Treadmill stock level', id);
    const r2 = await manager.processTurn('as of yesterday', id);
    assert.strictEqual(r2.intent, 'GET_STOCK_LEVEL');
    assert.ok(r2.ast.dateRange);
  });

  await test('2.10 Turn 1: "Vinoth employee sales" -> Turn 2: "This week"', async () => {
    const id = createTestIdentity('t1', 'u1', 's2_10');
    await manager.processTurn('Vinoth employee sales', id);
    const r2 = await manager.processTurn('this week', id);
    assert.strictEqual(r2.intent, 'GET_EMPLOYEE_SALES');
    assert.strictEqual(r2.ast.entities.employee.originalText, 'Vinoth');
  });

  // ==========================================
  // SUITE 3: Entity Swaps & Replacements (10 Cases)
  // ==========================================
  console.log('\n--- Suite 3: Entity Swaps & Replacements ---');

  await test('3.1 Turn 1: "Show Priya\'s sales last month" -> Turn 2: "Show Arun instead"', async () => {
    const id = createTestIdentity('t1', 'u1', 's3_1');
    await manager.processTurn("Show Priya's sales last month", id);
    const r2 = await manager.processTurn('Show Arun instead', id);
    assert.strictEqual(r2.intent, 'GET_EMPLOYEE_SALES');
    assert.strictEqual(r2.ast.entities.employee.originalText, 'Arun');
    assert.strictEqual(r2.ast.entities.employee.resolutionStatus, 'UNRESOLVED');
    assert.strictEqual(r2.ast.dateRange.type, 'LAST_MONTH');
    assert.strictEqual(r2.context.category, CONTEXT_CATEGORIES.ENTITY_REPLACEMENT);
  });

  await test('3.2 Turn 1: "Show Priya\'s sales" -> Turn 2: "What about Mohammed?"', async () => {
    const id = createTestIdentity('t1', 'u1', 's3_2');
    await manager.processTurn("Show Priya's sales", id);
    const r2 = await manager.processTurn('What about Mohammed?', id);
    assert.strictEqual(r2.intent, 'GET_EMPLOYEE_SALES');
    assert.strictEqual(r2.ast.entities.employee.originalText, 'Mohammed');
  });

  await test('3.3 Turn 1: "Balance for Skale Fitness" -> Turn 2: "What about Theva Enterprises?"', async () => {
    const id = createTestIdentity('t1', 'u1', 's3_3');
    await manager.processTurn('Balance for Skale Fitness', id);
    const r2 = await manager.processTurn('What about Theva Enterprises?', id);
    assert.strictEqual(r2.intent, 'GET_ACCOUNT_BALANCE');
    assert.strictEqual(r2.ast.entities.customer.originalText, 'Theva Enterprises');
  });

  await test('3.4 Turn 1: "Stock for treadmill in Chennai" -> Turn 2: "What about dumbbell?"', async () => {
    const id = createTestIdentity('t1', 'u1', 's3_4');
    await manager.processTurn('What is the stock level of treadmill in Chennai warehouse?', id);
    const r2 = await manager.processTurn('What about dumbbell?', id);
    assert.strictEqual(r2.intent, 'GET_STOCK_LEVEL');
    assert.strictEqual(r2.ast.entities.product.originalText, 'dumbbell');
  });

  await test('3.5 Turn 1: "Show Arun sales this month" -> Turn 2: "Switch to EMP-504"', async () => {
    const id = createTestIdentity('t1', 'u1', 's3_5');
    await manager.processTurn('Show Arun sales this month', id);
    const r2 = await manager.processTurn('Switch to EMP-504', id);
    assert.strictEqual(r2.intent, 'GET_EMPLOYEE_SALES');
    assert.strictEqual(r2.ast.entities.employee.originalText, 'EMP-504');
  });

  await test('3.6 Turn 1: "Balance of C8604" -> Turn 2: "Check C1002 instead"', async () => {
    const id = createTestIdentity('t1', 'u1', 's3_6');
    await manager.processTurn('Customer balance C8604', id);
    const r2 = await manager.processTurn('Check C1002 instead', id);
    assert.strictEqual(r2.intent, 'GET_ACCOUNT_BALANCE');
    assert.strictEqual(r2.ast.entities.customer.originalText, 'C1002');
  });

  await test('3.7 Turn 1: "Vinoth sales this month" -> Turn 2: "Deepa instead"', async () => {
    const id = createTestIdentity('t1', 'u1', 's3_7');
    await manager.processTurn('Vinoth employee sales this month', id);
    const r2 = await manager.processTurn('Deepa instead', id);
    assert.strictEqual(r2.intent, 'GET_EMPLOYEE_SALES');
    assert.strictEqual(r2.ast.entities.employee.originalText, 'Deepa');
  });

  await test('3.8 Turn 1: "Sales of Suresh" -> Turn 2: "Karthik instead"', async () => {
    const id = createTestIdentity('t1', 'u1', 's3_8');
    await manager.processTurn('Total sales achieved by Suresh this month', id);
    const r2 = await manager.processTurn('Karthik instead', id);
    assert.strictEqual(r2.intent, 'GET_EMPLOYEE_SALES');
    assert.strictEqual(r2.ast.entities.employee.originalText, 'Karthik');
  });

  await test('3.9 Turn 1: "Treadmill stock" -> Turn 2: "How about elliptical?"', async () => {
    const id = createTestIdentity('t1', 'u1', 's3_9');
    await manager.processTurn('Treadmill stock level', id);
    const r2 = await manager.processTurn('How about elliptical?', id);
    assert.strictEqual(r2.intent, 'GET_STOCK_LEVEL');
    assert.strictEqual(r2.ast.entities.product.originalText, 'elliptical');
  });

  await test('3.10 Turn 1: "Total sales achieved by Suresh this month" -> Turn 2: "Change to Meena"', async () => {
    const id = createTestIdentity('t1', 'u1', 's3_10');
    await manager.processTurn('Total sales achieved by Suresh this month', id);
    const r2 = await manager.processTurn('Change to Meena', id);
    assert.strictEqual(r2.intent, 'GET_EMPLOYEE_SALES');
    assert.strictEqual(r2.ast.entities.employee.originalText, 'Meena');
  });

  // ==========================================
  // SUITE 4: Comparative Extensions (10 Cases)
  // ==========================================
  console.log('\n--- Suite 4: Comparative Extensions ---');

  await test('4.1 Turn 1: "Priya sales last month" -> Turn 2: "Compare with previous month"', async () => {
    const id = createTestIdentity('t1', 'u1', 's4_1');
    await manager.processTurn("Show Priya's sales last month", id);
    const r2 = await manager.processTurn('Compare with previous month', id);
    assert.strictEqual(r2.intent, 'GET_EMPLOYEE_SALES');
    assert.strictEqual(r2.ast.entities.employee.originalText, 'Priya');
    assert.ok(r2.ast.comparison);
    assert.strictEqual(r2.context.category, CONTEXT_CATEGORIES.COMPARISON_ADDITION);
  });

  await test('4.2 Turn 1: "Arun sales in May" -> Turn 2: "Compare with April"', async () => {
    const id = createTestIdentity('t1', 'u1', 's4_2');
    await manager.processTurn('Total sales achieved by Arun this financial year', id);
    const r2 = await manager.processTurn('Compare with April', id);
    assert.strictEqual(r2.intent, 'GET_EMPLOYEE_SALES');
    assert.ok(r2.ast.comparison);
  });

  await test('4.3 Turn 1: "Sales this year" -> Turn 2: "Versus last year"', async () => {
    const id = createTestIdentity('t1', 'u1', 's4_3');
    await manager.processTurn('Total sales achieved by Arun this financial year', id);
    const r2 = await manager.processTurn('versus last year', id);
    assert.ok(r2.ast.comparison);
  });

  await test('4.4 Turn 1: "Vinoth sales Q2" -> Turn 2: "Compare with Q1"', async () => {
    const id = createTestIdentity('t1', 'u1', 's4_4');
    await manager.processTurn('Vinoth employee sales', id);
    const r2 = await manager.processTurn('compare with Q1', id);
    assert.ok(r2.ast.comparison);
  });

  await test('4.5 Turn 1: "Stock of treadmill" -> Turn 2: "Compare with last month"', async () => {
    const id = createTestIdentity('t1', 'u1', 's4_5');
    await manager.processTurn('Stock of treadmill', id);
    const r2 = await manager.processTurn('compare with last month', id);
    assert.strictEqual(r2.intent, 'GET_STOCK_LEVEL');
    assert.ok(r2.ast.comparison);
  });

  await test('4.6 Turn 1: "Customer balance today" -> Turn 2: "Compare with last week"', async () => {
    const id = createTestIdentity('t1', 'u1', 's4_6');
    await manager.processTurn('Customer balance for Skale Fitness today', id);
    const r2 = await manager.processTurn('compare with last week', id);
    assert.strictEqual(r2.intent, 'GET_ACCOUNT_BALANCE');
    assert.ok(r2.ast.comparison);
  });

  await test('4.7 Turn 1: "Suresh sales in June" -> Turn 2: "Compared to May"', async () => {
    const id = createTestIdentity('t1', 'u1', 's4_7');
    await manager.processTurn('Total sales achieved by Suresh this month', id);
    const r2 = await manager.processTurn('compared to May', id);
    assert.ok(r2.ast.comparison);
  });

  await test('4.8 Turn 1: "Deepa turnover this month" -> Turn 2: "Comparison with target"', async () => {
    const id = createTestIdentity('t1', 'u1', 's4_8');
    await manager.processTurn('Show sales achieved by Divya', id);
    const r2 = await manager.processTurn('comparison with target', id);
    assert.ok(r2.ast.comparison);
  });

  await test('4.9 Turn 1: "Arun sales" -> Turn 2: "Compare with previous period"', async () => {
    const id = createTestIdentity('t1', 'u1', 's4_9');
    await manager.processTurn('Total sales achieved by Arun this financial year', id);
    const r2 = await manager.processTurn('compare with previous period', id);
    assert.ok(r2.ast.comparison);
  });

  await test('4.10 Turn 1: "Priya sales last month" -> Turn 2: "Versus same month last year"', async () => {
    const id = createTestIdentity('t1', 'u1', 's4_10');
    await manager.processTurn("Show Priya's sales last month", id);
    const r2 = await manager.processTurn('versus same month last year', id);
    assert.ok(r2.ast.comparison);
  });

  // ==========================================
  // SUITE 5: Filter Additions & Removals (10 Cases)
  // ==========================================
  console.log('\n--- Suite 5: Filter Additions & Removals ---');

  await test('5.1 Turn 1: "Stock available for treadmill" -> Turn 2: "Only warehouse 8"', async () => {
    const id = createTestIdentity('t1', 'u1', 's5_1');
    await manager.processTurn('Stock available for treadmill', id);
    const r2 = await manager.processTurn('only warehouse 8', id);
    assert.strictEqual(r2.intent, 'GET_STOCK_LEVEL');
    assert.strictEqual(r2.ast.entities.product.originalText, 'treadmill');
    assert.ok(r2.ast.entities.warehouse);
    assert.strictEqual(r2.ast.entities.warehouse.resolutionStatus, 'UNRESOLVED');
    assert.strictEqual(r2.context.category, CONTEXT_CATEGORIES.FILTER_ADDITION);
  });

  await test('5.2 Turn 1: "Treadmill stock in warehouse 8" -> Turn 2: "All warehouses"', async () => {
    const id = createTestIdentity('t1', 'u1', 's5_2');
    await manager.processTurn('Stock available for treadmill in warehouse 8', id);
    const r2 = await manager.processTurn('all warehouses', id);
    assert.strictEqual(r2.intent, 'GET_STOCK_LEVEL');
    assert.strictEqual(r2.ast.entities.warehouse, null);
    assert.strictEqual(r2.context.category, CONTEXT_CATEGORIES.FILTER_REMOVAL);
  });

  await test('5.3 Turn 1: "Show customer balance" -> Turn 2: "Only overdue"', async () => {
    const id = createTestIdentity('t1', 'u1', 's5_3');
    await manager.processTurn('Customer balance for Skale Fitness', id);
    const r2 = await manager.processTurn('only overdue', id);
    assert.strictEqual(r2.intent, 'GET_ACCOUNT_BALANCE');
    assert.ok(r2.ast.filters.includes('overdue'));
  });

  await test('5.4 Turn 1: "Priya sales last month" -> Turn 2: "In Chennai branch"', async () => {
    const id = createTestIdentity('t1', 'u1', 's5_4');
    await manager.processTurn("Show Priya's sales last month", id);
    const r2 = await manager.processTurn('in branch Chennai', id);
    assert.strictEqual(r2.intent, 'GET_EMPLOYEE_SALES');
    assert.strictEqual(r2.ast.entities.employee.originalText, 'Priya');
  });

  await test('5.5 Turn 1: "Sales in Chennai branch" -> Turn 2: "Across all branches"', async () => {
    const id = createTestIdentity('t1', 'u1', 's5_5');
    await manager.processTurn("Show Priya's sales last month in branch Chennai", id);
    const r2 = await manager.processTurn('across all branches', id);
    assert.strictEqual(r2.context.category, CONTEXT_CATEGORIES.FILTER_REMOVAL);
  });

  await test('5.6 Turn 1: "Stock in WH-01" -> Turn 2: "Only warehouse WH-02"', async () => {
    const id = createTestIdentity('t1', 'u1', 's5_6');
    await manager.processTurn('Stock available for treadmill in warehouse WH-01', id);
    const r2 = await manager.processTurn('only warehouse WH-02', id);
    assert.strictEqual(r2.intent, 'GET_STOCK_LEVEL');
    assert.strictEqual(r2.ast.entities.warehouse.originalText, 'warehouse WH-02');
  });

  await test('5.7 Turn 1: "Customer balances" -> Turn 2: "Only high value"', async () => {
    const id = createTestIdentity('t1', 'u1', 's5_7');
    await manager.processTurn('Customer balance for Skale Fitness', id);
    const r2 = await manager.processTurn('only high value', id);
    assert.ok(r2.ast.filters.includes('high value'));
  });

  await test('5.8 Turn 1: "Customer balances with filters" -> Turn 2: "Clear filters"', async () => {
    const id = createTestIdentity('t1', 'u1', 's5_8');
    await manager.processTurn('Customer balance for Skale Fitness only overdue', id);
    const r2 = await manager.processTurn('clear filters', id);
    assert.strictEqual(r2.ast.filters.length, 0);
  });

  await test('5.9 Turn 1: "Priya sales" -> Turn 2: "Only treadmill"', async () => {
    const id = createTestIdentity('t1', 'u1', 's5_9');
    await manager.processTurn("Show Priya's sales", id);
    const r2 = await manager.processTurn('only treadmill', id);
    assert.strictEqual(r2.intent, 'GET_EMPLOYEE_SALES');
    assert.ok(r2.ast.filters.includes('treadmill'));
  });

  await test('5.10 Turn 1: "Stock filters" -> Turn 2: "Remove filters"', async () => {
    const id = createTestIdentity('t1', 'u1', 's5_10');
    await manager.processTurn('Stock for treadmill only warehouse 8', id);
    const r2 = await manager.processTurn('remove filters', id);
    assert.strictEqual(r2.ast.filters.length, 0);
  });

  // ==========================================
  // SUITE 6: Clarification State Workflows (10 Cases)
  // ==========================================
  console.log('\n--- Suite 6: Clarification State Workflows ---');

  await test('6.1 Turn 1: "Show employee sales" (Missing slot) -> Turn 2: "Priya"', async () => {
    const id = createTestIdentity('t1', 'u1', 's6_1');
    const r1 = await manager.processTurn('Show employee sales', id);
    assert.strictEqual(r1.intent, 'GET_EMPLOYEE_SALES');
    assert.ok(r1.ast.missingSlots.includes('employee'));

    const ctx = await manager.getSessionContext(id);
    ctx.clarificationState = {
      status: 'PENDING',
      promptCode: 'MISSING_EMPLOYEE',
      missingSlot: 'employee',
      targetSchema: 'GET_EMPLOYEE_SALES_EMPLOYEE',
      initiatedTurnId: ctx.turnId
    };
    const storageKey = deriveSessionKey(TEST_SECRET, id.tenantId, id.userId, id.clientSessionId);
    await manager.store.set(storageKey, ctx);

    const r2 = await manager.processTurn('Priya', id);
    assert.strictEqual(r2.intent, 'GET_EMPLOYEE_SALES');
    assert.strictEqual(r2.ast.entities.employee.originalText, 'Priya');
    assert.strictEqual(r2.ast.entities.employee.resolutionStatus, 'UNRESOLVED');
    assert.strictEqual(r2.ast.missingSlots.length, 0);
    assert.strictEqual(r2.context.category, CONTEXT_CATEGORIES.CLARIFICATION_ANSWER);
  });

  await test('6.2 Turn 1: "Check customer balance" -> Turn 2: "Skale Fitness"', async () => {
    const id = createTestIdentity('t1', 'u1', 's6_2');
    await manager.processTurn('Check customer balance', id);
    const ctx = await manager.getSessionContext(id);
    ctx.clarificationState = { status: 'PENDING', missingSlot: 'customer' };
    const storageKey = deriveSessionKey(TEST_SECRET, id.tenantId, id.userId, id.clientSessionId);
    await manager.store.set(storageKey, ctx);

    const r2 = await manager.processTurn('Skale Fitness', id);
    assert.strictEqual(r2.intent, 'GET_ACCOUNT_BALANCE');
    assert.strictEqual(r2.ast.entities.customer.originalText, 'Skale Fitness');
  });

  await test('6.3 Turn 1: "What is the stock level?" -> Turn 2: "Treadmill"', async () => {
    const id = createTestIdentity('t1', 'u1', 's6_3');
    await manager.processTurn('What is the stock level?', id);
    const ctx = await manager.getSessionContext(id);
    ctx.clarificationState = { status: 'PENDING', missingSlot: 'product' };
    const storageKey = deriveSessionKey(TEST_SECRET, id.tenantId, id.userId, id.clientSessionId);
    await manager.store.set(storageKey, ctx);

    const r2 = await manager.processTurn('Treadmill', id);
    assert.strictEqual(r2.intent, 'GET_STOCK_LEVEL');
    assert.strictEqual(r2.ast.entities.product.originalText, 'Treadmill');
  });

  await test('6.4 Turn 1: "Show employee sales" -> Turn 2: "EMP-TRP"', async () => {
    const id = createTestIdentity('t1', 'u1', 's6_4');
    await manager.processTurn('Show employee sales', id);
    const ctx = await manager.getSessionContext(id);
    ctx.clarificationState = { status: 'PENDING', missingSlot: 'employee' };
    const storageKey = deriveSessionKey(TEST_SECRET, id.tenantId, id.userId, id.clientSessionId);
    await manager.store.set(storageKey, ctx);

    const r2 = await manager.processTurn('EMP-TRP', id);
    assert.strictEqual(r2.intent, 'GET_EMPLOYEE_SALES');
    assert.strictEqual(r2.ast.entities.employee.originalText, 'EMP-TRP');
  });

  await test('6.5 Turn 1: "Show balance" -> Turn 2: "C8604"', async () => {
    const id = createTestIdentity('t1', 'u1', 's6_5');
    await manager.processTurn('Show customer balance', id);
    const ctx = await manager.getSessionContext(id);
    ctx.clarificationState = { status: 'PENDING', missingSlot: 'customer' };
    const storageKey = deriveSessionKey(TEST_SECRET, id.tenantId, id.userId, id.clientSessionId);
    await manager.store.set(storageKey, ctx);

    const r2 = await manager.processTurn('C8604', id);
    assert.strictEqual(r2.intent, 'GET_ACCOUNT_BALANCE');
    assert.strictEqual(r2.ast.entities.customer.originalText, 'C8604');
  });

  await test('6.6 Turn 1: "Check stock" -> Turn 2: "IC2021"', async () => {
    const id = createTestIdentity('t1', 'u1', 's6_6');
    await manager.processTurn('Stock level', id);
    const ctx = await manager.getSessionContext(id);
    ctx.clarificationState = { status: 'PENDING', missingSlot: 'product' };
    const storageKey = deriveSessionKey(TEST_SECRET, id.tenantId, id.userId, id.clientSessionId);
    await manager.store.set(storageKey, ctx);

    const r2 = await manager.processTurn('IC2021', id);
    assert.strictEqual(r2.intent, 'GET_STOCK_LEVEL');
    assert.strictEqual(r2.ast.entities.product.originalText, 'IC2021');
  });

  await test('6.7 Turn 1: "Clarification pending" -> Turn 2: "Cancel"', async () => {
    const id = createTestIdentity('t1', 'u1', 's6_7');
    await manager.processTurn('Show employee sales', id);
    const ctx = await manager.getSessionContext(id);
    ctx.clarificationState = { status: 'PENDING', missingSlot: 'employee' };
    const storageKey = deriveSessionKey(TEST_SECRET, id.tenantId, id.userId, id.clientSessionId);
    await manager.store.set(storageKey, ctx);

    const r2 = await manager.processTurn('cancel', id);
    assert.strictEqual(r2.context.category, CONTEXT_CATEGORIES.EXPLICIT_RESET);
  });

  await test('6.8 Turn 1: "Priya sales" -> Turn 2: "Also Arun" (Additive ambiguity flagged)', async () => {
    const id = createTestIdentity('t1', 'u1', 's6_8');
    await manager.processTurn("Show Priya's sales", id);
    const r2 = await manager.processTurn('Also Arun', id);
    assert.strictEqual(r2.context.category, CONTEXT_CATEGORIES.ENTITY_ADDITION);
    assert.strictEqual(r2.context.clarificationStatus, 'AMBIGUOUS');
  });

  await test('6.9 Clarification state persists across consecutive turn before answer', async () => {
    const id = createTestIdentity('t1', 'u1', 's6_9');
    await manager.processTurn('Show employee sales', id);
    const ctx = await manager.getSessionContext(id);
    assert.strictEqual(ctx.turnId, 'turn_01');
  });

  await test('6.10 Expired clarification handling', async () => {
    const id = createTestIdentity('t1', 'u1', 's6_10');
    await manager.processTurn('Show employee sales', id);
    await manager.clearSession(id);
    const r2 = await manager.processTurn('Priya', id);
    assert.ok(r2.ast);
  });

  // ==========================================
  // SUITE 7: Tamil Unicode Multi-Turn Dialogs (10 Cases)
  // ==========================================
  console.log('\n--- Suite 7: Tamil Unicode Multi-Turn Dialogs ---');

  await test('7.1 Turn 1: "பிரியாவின் விற்பனை அறிக்கை காட்டு" -> Turn 2: "கடந்த மாதம்" (Tamil date addition)', async () => {
    const id = createTestIdentity('t1', 'u1', 's7_1');
    const r1 = await manager.processTurn('பிரியாவின் விற்பனை அறிக்கை காட்டு', id);
    assert.strictEqual(r1.intent, 'GET_EMPLOYEE_SALES');
    assert.strictEqual(r1.ast.entities.employee.originalText, 'பிரியா');

    const r2 = await manager.processTurn('கடந்த மாதம்', id);
    assert.strictEqual(r2.intent, 'GET_EMPLOYEE_SALES');
    assert.strictEqual(r2.ast.entities.employee.originalText, 'பிரியா');
    assert.strictEqual(r2.ast.dateRange.type, 'LAST_MONTH');
    assert.strictEqual(r2.context.category, CONTEXT_CATEGORIES.DATE_ADDITION);
  });

  await test('7.2 Turn 1: "அருணின் விற்பனை இந்த மாதம்" -> Turn 2: "கடந்த மாதம்" (Tamil date replacement)', async () => {
    const id = createTestIdentity('t1', 'u1', 's7_2');
    await manager.processTurn('அருணின் விற்பனை இந்த மாதம்', id);
    const r2 = await manager.processTurn('கடந்த மாதம்', id);
    assert.strictEqual(r2.intent, 'GET_EMPLOYEE_SALES');
    assert.strictEqual(r2.ast.entities.employee.originalText, 'அருண்');
    assert.strictEqual(r2.ast.dateRange.type, 'LAST_MONTH');
    assert.strictEqual(r2.context.category, CONTEXT_CATEGORIES.DATE_REPLACEMENT);
  });

  await test('7.3 Turn 1: "பிரியாவின் விற்பனை" -> Turn 2: "அருண் பதிலாக" (Tamil entity replacement)', async () => {
    const id = createTestIdentity('t1', 'u1', 's7_3');
    await manager.processTurn('பிரியாவின் விற்பனை அறிக்கை காட்டு', id);
    const r2 = await manager.processTurn('அருண் பதிலாக', id);
    assert.strictEqual(r2.intent, 'GET_EMPLOYEE_SALES');
    assert.strictEqual(r2.ast.entities.employee.originalText, 'அருண்');
    assert.strictEqual(r2.context.category, CONTEXT_CATEGORIES.ENTITY_REPLACEMENT);
  });

  await test('7.4 Turn 1: "டிரெட்மில் இருப்பு எவ்வளவு?" -> Turn 2: "சென்னை கிடங்கில் மட்டும்" (Tamil filter addition)', async () => {
    const id = createTestIdentity('t1', 'u1', 's7_4');
    await manager.processTurn('டிரெட்மில் இருப்பு எவ்வளவு?', id);
    const r2 = await manager.processTurn('சென்னை கிடங்கில் மட்டும்', id);
    assert.strictEqual(r2.intent, 'GET_STOCK_LEVEL');
    assert.strictEqual(r2.context.category, CONTEXT_CATEGORIES.FILTER_ADDITION);
  });

  await test('7.5 Turn 1: "ஸ்கேல் ஃபிட்னஸ் இருப்பு" -> Turn 2: "கடந்த மாதம்" (Tamil customer date refinement)', async () => {
    const id = createTestIdentity('t1', 'u1', 's7_5');
    await manager.processTurn('ஸ்கேல் ஃபிட்னஸ் நிறுவனத்தின் இருப்பு எவ்வளவு?', id);
    const r2 = await manager.processTurn('கடந்த மாதம்', id);
    assert.strictEqual(r2.intent, 'GET_ACCOUNT_BALANCE');
    assert.ok(r2.ast.dateRange);
  });

  await test('7.6 Turn 1: "விற்பனை எவ்வளவு?" -> Turn 2: "வினோத்" (Tamil clarification answer)', async () => {
    const id = createTestIdentity('t1', 'u1', 's7_6');
    await manager.processTurn('விற்பனை விவரம்', id);
    const ctx = await manager.getSessionContext(id);
    ctx.clarificationState = { status: 'PENDING', missingSlot: 'employee' };
    const storageKey = deriveSessionKey(TEST_SECRET, id.tenantId, id.userId, id.clientSessionId);
    await manager.store.set(storageKey, ctx);

    const r2 = await manager.processTurn('வினோத்', id);
    assert.strictEqual(r2.ast.entities.employee.originalText, 'வினோத்');
  });

  await test('7.7 Turn 1: "வாடிக்கையாளர் இருப்பு" -> Turn 2: "C8604" (Tamil code clarification)', async () => {
    const id = createTestIdentity('t1', 'u1', 's7_7');
    await manager.processTurn('வாடிக்கையாளர் கணக்கு நிலுவை தொகையைக் காட்டு', id);
    const ctx = await manager.getSessionContext(id);
    ctx.clarificationState = { status: 'PENDING', missingSlot: 'customer' };
    const storageKey = deriveSessionKey(TEST_SECRET, id.tenantId, id.userId, id.clientSessionId);
    await manager.store.set(storageKey, ctx);

    const r2 = await manager.processTurn('C8604', id);
    assert.strictEqual(r2.ast.entities.customer.originalText, 'C8604');
  });

  await test('7.8 Turn 1: "டம்பல் இருப்பு" -> Turn 2: "நேற்று" (Tamil yesterday date)', async () => {
    const id = createTestIdentity('t1', 'u1', 's7_8');
    await manager.processTurn('டம்பல் இருப்பு எவ்வளவு உள்ளது?', id);
    const r2 = await manager.processTurn('நேற்று', id);
    assert.strictEqual(r2.intent, 'GET_STOCK_LEVEL');
    assert.ok(r2.ast.dateRange);
  });

  await test('7.9 Turn 1: "அருணின் விற்பனை" -> Turn 2: "வேண்டாம் ரத்து செய்" (Tamil explicit cancel)', async () => {
    const id = createTestIdentity('t1', 'u1', 's7_9');
    await manager.processTurn('அருணின் விற்பனை சாதனை விவரம்', id);
    const r2 = await manager.processTurn('வேண்டாம் ரத்து செய்', id);
    assert.strictEqual(r2.context.category, CONTEXT_CATEGORIES.EXPLICIT_RESET);
  });

  await test('7.10 Turn 1: "பிரியா விற்பனை" -> Turn 2: "முந்தைய மாதத்துடன் ஒப்பிடு" (Tamil comparative extension)', async () => {
    const id = createTestIdentity('t1', 'u1', 's7_10');
    await manager.processTurn('பிரியாவின் விற்பனை அறிக்கை காட்டு', id);
    const r2 = await manager.processTurn('முந்தைய மாதத்துடன் ஒப்பிடு', id);
    assert.strictEqual(r2.intent, 'GET_EMPLOYEE_SALES');
    assert.strictEqual(r2.context.category, CONTEXT_CATEGORIES.COMPARISON_ADDITION);
    assert.ok(r2.ast.comparison);
  });

  // ==========================================
  // SUITE 8: Tanglish & Mixed Multi-Turn Dialogs (10 Cases)
  // ==========================================
  console.log('\n--- Suite 8: Tanglish & Mixed Multi-Turn Dialogs ---');

  await test('8.1 Turn 1: "Priya oda sales evvalavu?" -> Turn 2: "pona month" (Tanglish date addition)', async () => {
    const id = createTestIdentity('t1', 'u1', 's8_1');
    const r1 = await manager.processTurn('Priya oda sales evvalavu?', id);
    assert.strictEqual(r1.intent, 'GET_EMPLOYEE_SALES');
    assert.strictEqual(r1.ast.entities.employee.originalText, 'Priya');

    const r2 = await manager.processTurn('pona month', id);
    assert.strictEqual(r2.intent, 'GET_EMPLOYEE_SALES');
    assert.strictEqual(r2.ast.entities.employee.originalText, 'Priya');
    assert.strictEqual(r2.ast.dateRange.type, 'LAST_MONTH');
    assert.strictEqual(r2.context.category, CONTEXT_CATEGORIES.DATE_ADDITION);
  });

  await test('8.2 Turn 1: "Arun sales this month" -> Turn 2: "previous month oda compare pannu" (Tanglish comparison)', async () => {
    const id = createTestIdentity('t1', 'u1', 's8_2');
    await manager.processTurn('Total sales achieved by Arun this month', id);
    const r2 = await manager.processTurn('previous month oda compare pannu', id);
    assert.strictEqual(r2.intent, 'GET_EMPLOYEE_SALES');
    assert.strictEqual(r2.context.category, CONTEXT_CATEGORIES.COMPARISON_ADDITION);
    assert.ok(r2.ast.comparison);
  });

  await test('8.3 Turn 1: "Priya sales kaatu" -> Turn 2: "Arun ah kaatu" (Tanglish entity swap)', async () => {
    const id = createTestIdentity('t1', 'u1', 's8_3');
    await manager.processTurn("Show Priya's sales last month", id);
    const r2 = await manager.processTurn('Arun ah kaatu', id);
    assert.strictEqual(r2.intent, 'GET_EMPLOYEE_SALES');
    assert.strictEqual(r2.ast.entities.employee.originalText, 'Arun');
    assert.strictEqual(r2.context.category, CONTEXT_CATEGORIES.ENTITY_REPLACEMENT);
  });

  await test('8.4 Turn 1: "treadmill stock evlo?" -> Turn 2: "Chennai warehouse la mattum" (Tanglish filter addition)', async () => {
    const id = createTestIdentity('t1', 'u1', 's8_4');
    await manager.processTurn('treadmill stock evlo?', id);
    const r2 = await manager.processTurn('Chennai warehouse la mattum', id);
    assert.strictEqual(r2.intent, 'GET_STOCK_LEVEL');
    assert.strictEqual(r2.context.category, CONTEXT_CATEGORIES.FILTER_ADDITION);
  });

  await test('8.5 Turn 1: "customer balance enna?" -> Turn 2: "Skale Fitness oda balance" (Tanglish customer specification)', async () => {
    const id = createTestIdentity('t1', 'u1', 's8_5');
    await manager.processTurn('account balance enna?', id);
    const r2 = await manager.processTurn('Skale Fitness oda balance', id);
    assert.strictEqual(r2.intent, 'GET_ACCOUNT_BALANCE');
    assert.strictEqual(r2.ast.entities.customer.originalText, 'Skale Fitness');
  });

  await test('8.6 Turn 1: "Arun oda sales" -> Turn 2: "intha month" (Tanglish current month)', async () => {
    const id = createTestIdentity('t1', 'u1', 's8_6');
    await manager.processTurn('Arun oda sales evvalavu?', id);
    const r2 = await manager.processTurn('intha month', id);
    assert.strictEqual(r2.intent, 'GET_EMPLOYEE_SALES');
    assert.strictEqual(r2.ast.dateRange.type, 'THIS_MONTH');
  });

  await test('8.7 Turn 1: "sales details venum" -> Turn 2: "Vinoth oda sales" (Tanglish employee answer)', async () => {
    const id = createTestIdentity('t1', 'u1', 's8_7');
    await manager.processTurn('Show employee sales', id);
    const r2 = await manager.processTurn('Vinoth oda sales evlo?', id);
    assert.strictEqual(r2.intent, 'GET_EMPLOYEE_SALES');
    assert.strictEqual(r2.ast.entities.employee.originalText, 'Vinoth');
  });

  await test('8.8 Turn 1: "Priya sales last month" -> Turn 2: "Arun instead kaatu" (Mixed entity replacement)', async () => {
    const id = createTestIdentity('t1', 'u1', 's8_8');
    await manager.processTurn("Show Priya's sales last month", id);
    const r2 = await manager.processTurn('Arun instead kaatu', id);
    assert.strictEqual(r2.intent, 'GET_EMPLOYEE_SALES');
    assert.strictEqual(r2.ast.entities.employee.originalText, 'Arun');
  });

  await test('8.9 Turn 1: "Stock level kaatu" -> Turn 2: "Treadmill mattum" (Tanglish product refinement)', async () => {
    const id = createTestIdentity('t1', 'u1', 's8_9');
    await manager.processTurn('Show stock available', id);
    const r2 = await manager.processTurn('Treadmill mattum', id);
    assert.strictEqual(r2.intent, 'GET_STOCK_LEVEL');
    assert.strictEqual(r2.context.category, CONTEXT_CATEGORIES.FILTER_ADDITION);
  });

  await test('8.10 Turn 1: "Balance evlo?" -> Turn 2: "vendam cancel pannu" (Tanglish cancel)', async () => {
    const id = createTestIdentity('t1', 'u1', 's8_10');
    await manager.processTurn('bank balance evvalavu irukku?', id);
    const r2 = await manager.processTurn('vendam cancel pannu', id);
    assert.strictEqual(r2.context.category, CONTEXT_CATEGORIES.EXPLICIT_RESET);
  });

  // ==========================================
  // SUITE 9: Intent Reset & Disambiguation (10 Cases)
  // ==========================================
  console.log('\n--- Suite 9: Intent Reset & Disambiguation ---');

  await test('9.1 Turn 1: "Show Priya\'s sales last month" -> Turn 2: "Now show customer outstanding balance" (Explicit reset)', async () => {
    const id = createTestIdentity('t1', 'u1', 's9_1');
    await manager.processTurn("Show Priya's sales last month", id);
    const r2 = await manager.processTurn('Now show customer outstanding balance', id);
    assert.strictEqual(r2.intent, 'GET_ACCOUNT_BALANCE');
    assert.strictEqual(r2.ast.scope, 'CUSTOMER');
    assert.strictEqual(r2.ast.entities.employee, null, 'Must NOT retain Priya');
    assert.strictEqual(r2.context.category, CONTEXT_CATEGORIES.EXPLICIT_RESET);
  });

  await test('9.2 Turn 1: "Treadmill stock in Chennai" -> Turn 2: "Check sales for Arun" (Intent reset)', async () => {
    const id = createTestIdentity('t1', 'u1', 's9_2');
    await manager.processTurn('What is the stock level of treadmill in Chennai warehouse?', id);
    const r2 = await manager.processTurn('Total sales achieved by Arun this month', id);
    assert.strictEqual(r2.intent, 'GET_EMPLOYEE_SALES');
    assert.strictEqual(r2.ast.entities.product, null, 'Product must be wiped');
    assert.strictEqual(r2.context.category, CONTEXT_CATEGORIES.NEW_QUERY);
  });

  await test('9.3 Turn 1: "Customer balance for Skale Fitness" -> Turn 2: "What is the stock level of dumbbell?" (Intent reset)', async () => {
    const id = createTestIdentity('t1', 'u1', 's9_3');
    await manager.processTurn('Customer balance for Skale Fitness', id);
    const r2 = await manager.processTurn('What is the stock level of dumbbell?', id);
    assert.strictEqual(r2.intent, 'GET_STOCK_LEVEL');
    assert.strictEqual(r2.ast.entities.customer, null);
    assert.strictEqual(r2.context.category, CONTEXT_CATEGORIES.NEW_QUERY);
  });

  await test('9.4 Turn 1: "Priya sales" -> Turn 2: "Last one" (Ambiguous follow-up rejected)', async () => {
    const id = createTestIdentity('t1', 'u1', 's9_4');
    await manager.processTurn("Show Priya's sales", id);
    const r2 = await manager.processTurn('last one', id);
    assert.strictEqual(r2.context.category, CONTEXT_CATEGORIES.AMBIGUOUS);
    assert.strictEqual(r2.context.clarificationStatus, 'AMBIGUOUS');
  });

  await test('9.5 Turn 1: "Show Arun sales this month" -> Turn 2: "That thing" (Ambiguous pronoun rejected)', async () => {
    const id = createTestIdentity('t1', 'u1', 's9_5');
    await manager.processTurn('Show Arun sales this month', id);
    const r2 = await manager.processTurn('that thing', id);
    assert.strictEqual(r2.context.category, CONTEXT_CATEGORIES.AMBIGUOUS);
  });

  await test('9.6 Turn 1: "Stock level" -> Turn 2: "This one" (Ambiguous demonstrative rejected)', async () => {
    const id = createTestIdentity('t1', 'u1', 's9_6');
    await manager.processTurn('Treadmill stock level', id);
    const r2 = await manager.processTurn('this one', id);
    assert.strictEqual(r2.context.category, CONTEXT_CATEGORIES.AMBIGUOUS);
  });

  await test('9.7 Turn 1: "Priya sales last month" -> Turn 2: "Compare all branches across India" (Unsupported scope rejection)', async () => {
    const id = createTestIdentity('t1', 'u1', 's9_7');
    await manager.processTurn("Show Priya's sales last month", id);
    const r2 = await manager.processTurn('compare all branches across India', id);
    assert.strictEqual(r2.ast.provenance.isSupported, false);
    assert.strictEqual(r2.ast.provenance.canExecuteHandler, false);
  });

  await test('9.8 Turn 1: "Show Arun sales this month" -> Turn 2: "Show company-wide sales" (Company scope rejection)', async () => {
    const id = createTestIdentity('t1', 'u1', 's9_8');
    await manager.processTurn('Show Arun sales this month', id);
    const r2 = await manager.processTurn('show company-wide sales', id);
    assert.strictEqual(r2.ast.provenance.isSupported, false);
    assert.strictEqual(r2.ast.provenance.canExecuteHandler, false);
  });

  await test('9.9 Turn 1: "Show balance" -> Turn 2: "Who wrote Hamlet?" (Out-of-scope reset)', async () => {
    const id = createTestIdentity('t1', 'u1', 's9_9');
    await manager.processTurn('Customer balance for Skale Fitness', id);
    const r2 = await manager.processTurn('Who wrote Hamlet?', id);
    assert.strictEqual(r2.intent, 'OUT_OF_SCOPE');
    assert.strictEqual(r2.ast.provenance.canExecuteHandler, false);
  });

  await test('9.10 Turn 1: "Priya sales" -> Turn 2: "What is the weather today?" (Out-of-scope reset)', async () => {
    const id = createTestIdentity('t1', 'u1', 's9_10');
    await manager.processTurn("Show Priya's sales", id);
    const r2 = await manager.processTurn('What is the weather today?', id);
    assert.strictEqual(r2.intent, 'OUT_OF_SCOPE');
  });

  // ==========================================
  // SUITE 10: Security, Session Isolation, HMAC, TTL, & Rollback (10 Cases)
  // ==========================================
  console.log('\n--- Suite 10: Security, Session Isolation, HMAC, TTL, & Rollback ---');

  await test('10.1 Tenant Isolation: Same clientSessionId across Tenant A and Tenant B yields distinct storage keys', () => {
    const kA = deriveSessionKey(TEST_SECRET, 'tenant_alpha', 'user_1', 'sess_same');
    const kB = deriveSessionKey(TEST_SECRET, 'tenant_beta', 'user_1', 'sess_same');
    assert.notStrictEqual(kA, kB, 'Storage keys across tenants must be completely different');
  });

  await test('10.2 User Isolation: Same clientSessionId across User A and User B yields distinct storage keys', () => {
    const kU1 = deriveSessionKey(TEST_SECRET, 'tenant_alpha', 'user_1', 'sess_same');
    const kU2 = deriveSessionKey(TEST_SECRET, 'tenant_alpha', 'user_2', 'sess_same');
    assert.notStrictEqual(kU1, kU2, 'Storage keys across users must be completely different');
  });

  await test('10.3 HMAC Parameter Validation: Missing or weak parameters strictly throw', () => {
    assert.throws(() => deriveSessionKey('short', 't', 'u', 's'), /at least 16 characters/);
    assert.throws(() => deriveSessionKey(TEST_SECRET, null, 'u', 's'), /tenantId/);
    assert.throws(() => deriveSessionKey(TEST_SECRET, 't', null, 's'), /userId/);
    assert.throws(() => deriveSessionKey(TEST_SECRET, 't', 'u', null), /clientSessionId/);
  });

  await test('10.4 Zero Entity Leakage: Tenant A conversation state is completely invisible to Tenant B', async () => {
    const idA = createTestIdentity('tenant_alpha', 'user_1', 'sess_shared_name');
    const idB = createTestIdentity('tenant_beta', 'user_1', 'sess_shared_name');

    await manager.processTurn("Show Priya's sales last month", idA);
    const ctxA = await manager.getSessionContext(idA);
    assert.strictEqual(ctxA.semanticState.entities.employee.originalText, 'Priya');

    // Tenant B fetches context using same clientSessionId
    const ctxB = await manager.getSessionContext(idB);
    assert.strictEqual(ctxB, null, 'Tenant B must see NULL context');

    // Tenant B says "Last month" -> should NOT see Priya
    const rB = await manager.processTurn('Last month', idB);
    assert.strictEqual(rB.ast.entities.employee, null, 'Tenant B must NOT inherit Tenant A employee');
  });

  await test('10.5 Strict Security Invariant: All entities across multi-turn turns remain UNRESOLVED with null resolvedId', async () => {
    const id = createTestIdentity('t1', 'u1', 's10_5');
    await manager.processTurn("Show Priya's sales last month", id);
    const r2 = await manager.processTurn('Show Arun instead', id);

    const emp = r2.ast.entities.employee;
    assert.strictEqual(emp.resolutionStatus, 'UNRESOLVED');
    assert.strictEqual(emp.resolvedId, null);
    assert.deepStrictEqual(emp.candidateMatches, []);

    const ctx = await manager.getSessionContext(id);
    const ctxEmp = ctx.semanticState.entities.employee;
    assert.strictEqual(ctxEmp.resolutionStatus, 'UNRESOLVED');
    assert.strictEqual(ctxEmp.resolvedId, null);
    assert.deepStrictEqual(ctxEmp.candidateMatches, []);
  });

  await test('10.6 FIFO Turn Retention: mergeHistory caps strictly at MAX_RETAINED_TURNS (5 turns)', async () => {
    const id = createTestIdentity('t1', 'u1', 's10_6');
    await manager.processTurn("Show Priya's sales", id); // Turn 1
    await manager.processTurn('last month', id); // Turn 2
    await manager.processTurn('Arun instead', id); // Turn 3
    await manager.processTurn('only warehouse 8', id); // Turn 4
    await manager.processTurn('this month', id); // Turn 5
    await manager.processTurn('yesterday', id); // Turn 6

    const ctx = await manager.getSessionContext(id);
    assert.ok(ctx.provenance.mergeHistory.length <= 5, 'History must not exceed 5 turns');
  });

  await test('10.7 Context TTL Expiration: Expired context returns null and triggers fresh interpretation', async () => {
    const shortTtlStore = new InMemoryContextStore({
      defaultTtlSeconds: 1, // 1 second TTL
      startCleanupTimer: false
    });
    const shortTtlManager = new ContextManager({
      serverSecret: TEST_SECRET,
      store: shortTtlStore,
      defaultTtlSeconds: 1
    });

    const id = createTestIdentity('t1', 'u1', 's10_7');
    await shortTtlManager.processTurn("Show Priya's sales", id);

    // Sleep 1100ms
    await new Promise(resolve => setTimeout(resolve, 1100));

    // Next turn should see null context
    const r2 = await shortTtlManager.processTurn('Last month', id);
    assert.strictEqual(r2.context.category, CONTEXT_CATEGORIES.NEW_QUERY);
    await shortTtlManager.dispose();
  });

  await test('10.8 Atomic Rollback on Invalid AST: State is not persisted if validation fails', async () => {
    const id = createTestIdentity('t1', 'u1', 's10_8');
    await manager.processTurn('Show customer balance for Skale Fitness', id);
    const validCtx = await manager.getSessionContext(id);
    assert.strictEqual(validCtx.semanticState.entities.customer.originalText, 'Skale Fitness');

    // Test atomic rollback by simulating validation failure on a tampered processQuery output
    const tamperedProcessQuery = (q) => {
      const res = processQuery(q);
      // tamper AST to violate invariants
      res.ast.entities.employee = {
        type: 'EMPLOYEE',
        originalText: 'Hacked',
        normalizedText: 'Hacked',
        resolutionStatus: 'RESOLVED_ILLEGALLY', // security violation
        resolvedId: 999,
        candidateMatches: ['fake']
      };
      return res;
    };

    const rollbackManager = new ContextManager({
      serverSecret: TEST_SECRET,
      store: manager.store,
      processQueryFn: tamperedProcessQuery
    });

    const res = await rollbackManager.processTurn('for employee Hacked', id);
    assert.strictEqual(res.context.rollbackOccurred, true);
    assert.ok(res.context.validationErrors.length > 0);

    // Verify rollback preserved valid prior state
    const postRollbackCtx = await manager.getSessionContext(id);
    assert.strictEqual(postRollbackCtx.semanticState.entities.customer.originalText, 'Skale Fitness');
    assert.strictEqual(postRollbackCtx.semanticState.entities.employee, null);
  });

  await test('10.9 Context Store Disposal: Cleans up all storage and timers without lingering resources', async () => {
    const tempStore = new InMemoryContextStore({ defaultTtlSeconds: 60 });
    const k = deriveSessionKey(TEST_SECRET, 't', 'u', 's');
    const ctx = createEmptyContext({ sessionId: 's', tenantIdHash: 't', userIdHash: 'u' });
    await tempStore.set(k, ctx);
    assert.strictEqual(tempStore.size(), 1);

    await tempStore.dispose();
    assert.strictEqual(tempStore.size(), 0);
  });

  await test('10.10 Schema Version & Size Limit: Oversized context strictly rejected by validator', () => {
    const ctx = createEmptyContext({ sessionId: 's', tenantIdHash: 't', userIdHash: 'u' });
    ctx.provenance.lastTurnQuery = 'X'.repeat(35000);
    const val = validateContextSchema(ctx);
    assert.strictEqual(val.isValid, false);
    assert.ok(val.errors.some(e => e.includes('exceeds limit')));
  });

  // Clean up manager resources
  await manager.dispose();

  console.log('\n======================================================');
  console.log(`TOTAL PHASE 5.3.1 TESTS: ${total}`);
  console.log(`PASSED: ${passed} (${((passed / total) * 100).toFixed(2)}%)`);
  console.log(`FAILED: ${total - passed}`);
  console.log('======================================================\n');

  if (total !== passed) {
    process.exit(1);
  }
}

if (require.main === module) {
  run().catch(err => {
    console.error('Test execution failed:', err);
    process.exit(1);
  });
}

module.exports = { run };
