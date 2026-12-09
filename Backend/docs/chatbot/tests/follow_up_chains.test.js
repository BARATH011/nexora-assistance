/**
 * Follow-up Chains Test (as specs)
 * Runnable with node, no network calls.
 */
const assert = require('assert');
const conversationMemory = require('../../../chatbot/memory');
const { matchSpecByKeywords } = require('../../../chatbot/keywordFallback');

console.log('Running follow_up_chains.test.js...');

// 1. "what about V4 FITNESS?" after aging gives aging of V4 FITNESS (keep task, swap entity)
const conv1 = 'chain-test-1';
conversationMemory.clear(conv1);
conversationMemory.addEntry(conv1, {
  role: 'user',
  message: 'aging of C8604',
  spec: {
    task: 'aging',
    intent: 'GET_CUSTOMER_AGING',
    entity: 'customer',
    entityRef: 'C8604',
    resolvedId: 9583,
    resolvedCode: 'C8604',
    resolvedName: 'SKALE FITNESS - NEW ORDER',
    metrics: ['customer_receivable_aging'],
    period: '01-Jun-2026 to 22-Oct-2026'
  }
});

(async () => {
  const f1 = await conversationMemory.detectAndResolveFollowUp(conv1, 'what about V4 FITNESS?', null);
  assert(f1, 'Must detect follow-up for what about V4 FITNESS?');
  assert.strictEqual(f1.task, 'aging', 'Task must remain aging');
  assert.strictEqual(f1.entityRef, 'V4 FITNESS', 'EntityRef must swap to V4 FITNESS');
  assert.strictEqual(f1.customerCode, undefined, 'Old customer code must be removed');
  console.log('✅ 1. "what about V4 FITNESS?" after aging test passed.');

  // 2. "what about Arun?" then "and last month?" reuses the resolved Arun
  const conv2 = 'chain-test-2';
  conversationMemory.clear(conv2);
  conversationMemory.addEntry(conv2, {
    role: 'user',
    message: 'sales of VinothKumar this year',
    spec: {
      task: 'aggregate',
      intent: 'GET_EMPLOYEE_SALES',
      entity: 'employee',
      entityRef: 'VinothKumar',
      resolvedId: 545,
      resolvedCode: 'CHE COM',
      resolvedName: 'VinothKumar',
      metrics: ['sales_invoiced_total'],
      period: 'this year'
    }
  });

  const f2a = await conversationMemory.detectAndResolveFollowUp(conv2, 'what about Arun?', null);
  assert(f2a, 'Must detect follow-up for what about Arun?');
  assert.strictEqual(f2a.entityRef, 'Arun');

  conversationMemory.addEntry(conv2, {
    role: 'user',
    message: 'what about Arun?',
    spec: f2a
  });

  const f2b = await conversationMemory.detectAndResolveFollowUp(conv2, 'and last month?', null);
  assert(f2b, 'Must detect follow-up for and last month?');
  assert.strictEqual(f2b.entityRef, 'Arun', 'Must reuse Arun');
  assert.strictEqual(f2b.period, 'last month', 'Period must update to last month');
  console.log('✅ 2. "what about Arun?" then "and last month?" test passed.');

  // 3. Pronouns: him, her, it, its, them, this customer
  const conv3 = 'chain-test-3';
  conversationMemory.clear(conv3);
  conversationMemory.addEntry(conv3, {
    role: 'user',
    message: 'balance of C8604',
    spec: {
      task: 'aggregate',
      intent: 'GET_ACCOUNT_BALANCE',
      entity: 'customer',
      entityRef: 'C8604',
      resolvedCode: 'C8604',
      resolvedName: 'SKALE FITNESS'
    }
  });

  const f3 = await conversationMemory.detectAndResolveFollowUp(conv3, 'aging for this customer', null);
  assert(f3, 'Must resolve pronoun this customer');
  assert.strictEqual(f3.task, 'aging');
  assert.strictEqual(f3.entityRef, 'C8604');
  console.log('✅ 3. Pronoun resolution test passed.');

  // 4. "ledger for September" after a customer answer uses that customer
  const conv4 = 'chain-test-4';
  conversationMemory.clear(conv4);
  conversationMemory.addEntry(conv4, {
    role: 'user',
    message: 'balance of C8604',
    spec: {
      task: 'aggregate',
      intent: 'GET_ACCOUNT_BALANCE',
      entity: 'customer',
      entityRef: 'C8604',
      resolvedCode: 'C8604'
    }
  });

  const rawLedger = matchSpecByKeywords('ledger for September');
  const enrichedLedger = await conversationMemory.enrichFromHistory(conv4, rawLedger, 'ledger for September', null);
  assert.strictEqual(enrichedLedger.task, 'ledger');
  assert.strictEqual(enrichedLedger.entityRef, 'C8604', 'Must inherit customer from previous turn');
  assert.strictEqual(enrichedLedger.period, 'September');
  console.log('✅ 4. "ledger for September" after customer test passed.');

  // 5. Pending-order list modifiers: "only overdue", "for CN ENTERPRISES", "now show 20"
  const conv5 = 'chain-test-5';
  conversationMemory.clear(conv5);
  conversationMemory.addEntry(conv5, {
    role: 'user',
    message: 'pending sales orders',
    spec: {
      task: 'report',
      intent: 'GET_PENDING_ORDERS',
      entity: 'sales_order',
      metrics: ['sales_order_count'],
      limit: 10
    }
  });

  const modOverdue = await conversationMemory.detectAndResolveFollowUp(conv5, 'only overdue', null);
  assert.strictEqual(modOverdue.filters?.overdue, true);

  const modCN = await conversationMemory.detectAndResolveFollowUp(conv5, 'for CN ENTERPRISES', null);
  assert.strictEqual(modCN.entityRef, 'CN ENTERPRISES');

  const mod20 = await conversationMemory.detectAndResolveFollowUp(conv5, 'now show 20', null);
  assert.strictEqual(mod20.limit, 20);
  console.log('✅ 5. Pending-order list modifiers test passed.');

  // 6. With no context, ask what to check
  const conv6 = 'chain-test-6';
  conversationMemory.clear(conv6);
  const noCtx = await conversationMemory.detectAndResolveFollowUp(conv6, 'and last month?', null);
  assert(noCtx && noCtx.noContext, 'Must return polite noContext when no history exists');
  console.log('✅ 6. No-context safety check passed.');

  console.log('ALL FOLLOW-UP CHAIN TESTS PASSED!\n');
})().catch(err => {
  console.error(err);
  process.exit(1);
});
