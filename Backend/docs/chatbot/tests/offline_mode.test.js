/**
 * Offline Mode Parser Tests
 * Run with CHATBOT_LLM_MODE=off and LLM stubbed to throw.
 * Asserts no network calls and local parser answers every supported question.
 */
const assert = require('assert');
process.env.CHATBOT_LLM_MODE = 'off';

const axios = require('axios');
// Stub axios.post to throw an error immediately if called
axios.post = async () => {
  throw new Error('NETWORK CALL DETECTED! Offline mode must make zero external network calls.');
};

const { matchSpecByKeywords } = require('../../../chatbot/keywordFallback');
const { parseGenericQuery } = require('../../../chatbot/generic/queryParser');
const { routeByFastRules } = require('../../../chatbot/messageRouter');

console.log('Running offline_mode.test.js with CHATBOT_LLM_MODE=off and axios stubbed to throw...');

const supportedQueries = [
  { q: 'balance of C8604', check: s => s.task === 'aggregate' && s.entityRef === 'C8604' },
  { q: 'C8604?', check: s => s.task === 'aggregate' && s.entityRef === 'C8604' },
  { q: 'how much does SKALE FITNESS owe', check: s => s.task === 'aggregate' && s.entityRef === 'SKALE FITNESS' },
  { q: 'sales of VinothKumar in June', check: s => s.entityRef === 'VinothKumar' && s.period === 'June' },
  { q: 'sales of Arun in September', check: s => s.entityRef === 'Arun' && s.period === 'September' },
  { q: 'pending sales orders', check: s => s.task === 'report' && s.entity === 'sales_order' },
  { q: 'pendng sales orders', check: s => s.task === 'report' && s.entity === 'sales_order' },
  { q: 'pending purchase orders', check: s => s.task === 'report' && s.entity === 'purchase_order' },
  { q: 'customer aging of C8604', check: s => s.task === 'aging' && s.entityRef === 'C8604' },
  { q: 'ledger of C8604', check: s => s.task === 'ledger' && s.entityRef === 'C8604' },
  { q: 'Arun details', check: s => s.task === 'details' && s.entityRef === 'Arun' },
  { q: 'how many employees', check: s => s.task === 'count' && s.entity === 'employee' },
  { q: 'target of Arun', check: s => s.intent === 'GET_EMPLOYEE_TARGET' && s.entityRef === 'Arun' },
  { q: 'stock of treadmill', check: s => s.task === 'aggregate' && s.entity === 'item' }
];

for (const item of supportedQueries) {
  const spec = matchSpecByKeywords(item.q);
  assert(spec, `Expected spec for "${item.q}"`);
  assert(item.check(spec), `Check failed for "${item.q}": ${JSON.stringify(spec)}`);
  console.log(`✅ Offline supported query passed: "${item.q}"`);
}

// Router offline tests
const routerQueries = [
  { q: 'hi', category: 'GREETING' },
  { q: '?', category: 'HELP' },
  { q: 'thanks', category: 'THANKS' },
  { q: 'goodbye', category: 'GOODBYE' }
];

for (const item of routerQueries) {
  const route = routeByFastRules(item.q);
  assert.strictEqual(route.category, item.category);
  console.log(`✅ Offline fast router passed: "${item.q}" -> ${item.category}`);
}

console.log('ALL OFFLINE MODE TESTS PASSED! ZERO NETWORK CALLS MADE.\n');
