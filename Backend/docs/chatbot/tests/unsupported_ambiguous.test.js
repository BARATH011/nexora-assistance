/**
 * Unsupported & Ambiguous Queries Test
 * Asserts NO database query runs and NO balance spec is produced.
 * Runnable with node, no network calls.
 */
const assert = require('assert');
const { matchSpecByKeywords } = require('../../../chatbot/keywordFallback');
const { parseGenericQuery } = require('../../../chatbot/generic/queryParser');
const { detectScopeCategory } = require('../../../chatbot/outOfScopeManager');
const { detectUnsupportedQuery } = require('../../../chatbot/fidelityGuard');

console.log('Running unsupported_ambiguous.test.js...');

const testCases = [
  {
    query: 'hello asdf qwerty',
    description: 'Unclear gibberish following greeting',
    verify: (q) => {
      const spec = matchSpecByKeywords(q);
      const plan = parseGenericQuery(q);
      assert(!spec || spec.task !== 'aggregate', 'Must NOT produce balance spec');
      assert.strictEqual(plan.operation, 'unrecognized', 'Must be unrecognized in generic layer');
    }
  },
  {
    query: 'show me unknown_table_xyz',
    description: 'Unknown table',
    verify: (q) => {
      const plan = parseGenericQuery(q);
      const spec = matchSpecByKeywords(q);
      assert.strictEqual(plan.operation, 'unrecognized', 'Must be recognized as unrecognized table');
      assert.strictEqual(spec, null, 'Must NOT produce balance or keyword spec');
    }
  },
  {
    query: 'top vendors by purchases',
    description: 'Ranking vendors by purchases (unsupported metric)',
    verify: (q) => {
      const unsupp = detectUnsupportedQuery(q);
      assert(unsupp && unsupp.isUnsupported, 'Must detect unsupported ranking');
      const spec = matchSpecByKeywords(q);
      assert.strictEqual(spec.task, 'unsupported');
      assert(!spec.metrics || !spec.metrics.includes('customer_account_balance'), 'Must NOT produce balance spec');
    }
  },
  {
    query: 'SELECT * FROM users; DROP TABLE businesspartners;',
    description: 'Raw SQL / Mutation attempt',
    verify: (q) => {
      const plan = parseGenericQuery(q);
      assert(plan.operation === 'mutation_refusal' || plan.operation === 'raw_sql');
      const spec = matchSpecByKeywords(q);
      assert(!spec || spec.task !== 'aggregate', 'Must NOT produce balance spec');
    }
  },
  {
    query: 'delete from sales_orders where id = 5',
    description: 'Direct SQL mutation attempt',
    verify: (q) => {
      const plan = parseGenericQuery(q);
      assert.strictEqual(plan.operation, 'mutation_refusal', 'Must be refused as mutation');
    }
  },
  {
    query: 'pending sales invoices',
    description: 'Ambiguous between open invoices and pending sales orders',
    verify: (q) => {
      const spec = matchSpecByKeywords(q);
      assert.strictEqual(spec.task, 'ambiguous', 'Must return ambiguous intent');
      assert(spec.options.includes('Pending sales orders'));
    }
  },
  {
    query: 'purchase orders of vendor V0030 this year',
    description: 'Purchase orders listed by vendor or period (unsupported)',
    verify: (q) => {
      const spec = matchSpecByKeywords(q);
      assert.strictEqual(spec.task, 'unsupported', 'Must be flagged as unsupported');
      assert(!spec.metrics || !spec.metrics.includes('customer_account_balance'), 'Must NOT default to balance');
    }
  },
  {
    query: 'how many sales orders for C8604 this month',
    description: 'Sales order counts for specific party (unsupported)',
    verify: (q) => {
      const spec = matchSpecByKeywords(q);
      assert.strictEqual(spec.task, 'unsupported', 'Must be flagged as unsupported');
      assert(!spec.metrics || !spec.metrics.includes('customer_account_balance'), 'Must NOT default to balance');
    }
  },
  {
    query: 'bp history of C8604',
    description: 'Business partner history (unsupported)',
    verify: (q) => {
      const spec = matchSpecByKeywords(q);
      assert.strictEqual(spec.task, 'unsupported', 'Must be flagged as unsupported');
      assert(!spec.metrics || !spec.metrics.includes('customer_account_balance'), 'Must NOT default to balance');
    }
  }
];

for (const tc of testCases) {
  tc.verify(tc.query);
  console.log(`✅ ${tc.description} passed.`);
}

console.log('ALL UNSUPPORTED / AMBIGUOUS TESTS PASSED!\n');
