const assert = require('assert');
const { DataAdapter } = require('../../../chatbot/nlu-core/dataAdapter.interface');

// Concrete test subclass to test assertReadOnly without DB connection
class TestAdapter extends DataAdapter {
  constructor() {
    super();
  }
  async query(sqlText, params = {}) {
    this.assertReadOnly(sqlText);
    return { recordset: [], rowsAffected: [] };
  }
}

async function testReadOnlyGuard() {
  console.log('Running adapter_readonly.test.js...');
  const adapter = new TestAdapter();

  // 1. Valid read-only queries with column names containing mutation words as substrings
  const validQueries = [
    'SELECT created_at, updated_by FROM users',
    'SELECT u.created_at, u.updated_by, u.created_by FROM users u WHERE u.created_at IS NOT NULL',
    'SELECT id, updated_at FROM business_partners WHERE is_active = 1',
    'SELECT count(*) as total_created FROM orders',
    'SELECT updater_id, creator_name FROM audit_log'
  ];

  for (const q of validQueries) {
    try {
      await adapter.query(q);
      console.log(`  ✓ Allowed legitimate column: "${q}"`);
    } catch (err) {
      assert.fail(`Legitimate query should NOT be rejected: "${q}", error: ${err.message}`);
    }
  }

  // 2. Real mutation statements that MUST be rejected
  const mutationQueries = [
    'INSERT INTO users (username) VALUES (\'test\')',
    'UPDATE users SET is_active = 0 WHERE id = 1',
    'DELETE FROM users WHERE id = 1',
    'DROP TABLE users',
    'ALTER TABLE users ADD column_xyz INT',
    'CREATE TABLE test (id INT)',
    'TRUNCATE TABLE users',
    'SELECT 1; DROP TABLE users',
    '/* comment */ DELETE FROM users WHERE 1=1',
    '-- comment\nUPDATE users SET name = \'x\''
  ];

  for (const mq of mutationQueries) {
    let rejected = false;
    try {
      await adapter.query(mq);
    } catch (err) {
      rejected = true;
      assert(err.message.includes('Security Violation'), `Error message should mention Security Violation, got: ${err.message}`);
      console.log(`  ✓ Successfully rejected mutation: "${mq}"`);
    }
    assert(rejected, `Mutation should be rejected: "${mq}"`);
  }

  console.log('All adapter write-keyword check tests passed!\n');
}

testReadOnlyGuard().catch(err => {
  console.error('Test failed:', err);
  process.exit(1);
});
