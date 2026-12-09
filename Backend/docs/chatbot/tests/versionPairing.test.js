/**
 * Version Pairing Unit Test for Nexora Chatbot
 * Location: docs/chatbot/tests/versionPairing.test.js
 * Run: node docs/chatbot/tests/versionPairing.test.js
 */
require('dotenv').config({ path: require('path').resolve(__dirname, '../../../.env') });
const assert = require('assert');
const sql = require('mssql');
const {
  ensureConversation,
  saveMessage,
  getConversationById,
  setActiveMessageVersion
} = require('../../../chatbot/conversationStorage');

async function getPool() {
  return await sql.connect({
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    server: process.env.DB_SERVER,
    database: process.env.DB_NAME,
    options: { encrypt: false, trustServerCertificate: true },
    requestTimeout: 60000
  });
}

console.log('Running Version Pairing & Switching Unit Tests...\n');

async function runVersionTests() {
  let pool;
  try {
    pool = await getPool();
  } catch (err) {
    console.warn(`[WARN] Skipping DB-backed version test: ${err.message}`);
    return;
  }

  const userId = 1;
  const testConvTitle = 'Test Version Pairing - ' + Date.now();
  const { convId } = await ensureConversation(pool, userId, null, testConvTitle);
  console.log(`  ✓ Created test conversation: ${convId}`);

  try {
    // 1. Q1: Ask "total employee in commercial sales department"
    const q1Id = 'usr_test_' + Date.now() + '_1';
    await saveMessage(pool, {
      id: q1Id,
      conversationId: convId,
      userId,
      role: 'user',
      content: 'total employee in commercial sales department',
      version: 1,
      isCurrent: 0
    });

    const a1Id = 'bot_test_' + Date.now() + '_1';
    await saveMessage(pool, {
      id: a1Id,
      conversationId: convId,
      userId,
      role: 'assistant',
      content: 'There are currently 8 active employees in Commercial Sales (department).',
      parentMessageId: q1Id,
      version: 1,
      isCurrent: 0
    });
    console.log('  ✓ Stored Q1 and Reply A1');

    // 2. Q2 (Edit Q1): Edit to "total employee in BPO department"
    const q2Id = 'usr_test_' + Date.now() + '_2';
    await saveMessage(pool, {
      id: q2Id,
      conversationId: convId,
      userId,
      role: 'user',
      content: 'total employee in BPO department',
      version: 2,
      parentMessageId: q1Id,
      isCurrent: 1
    });

    const a2Id = 'bot_test_' + Date.now() + '_2';
    await saveMessage(pool, {
      id: a2Id,
      conversationId: convId,
      userId,
      role: 'assistant',
      content: 'There are currently 5 active employees in BPO (department).',
      parentMessageId: q2Id,
      version: 1,
      isCurrent: 1
    });
    console.log('  ✓ Stored edited Q2 (version 2) and Reply A2');

    // 3. GET conversation - assert active version is Q2 with A2
    const convData1 = await getConversationById(pool, userId, convId);
    assert(convData1, 'Expected conversation data');
    const userMsg1 = convData1.messages.find(m => m.role === 'user');
    const botMsg1 = convData1.messages.find(m => m.role === 'assistant');

    assert(userMsg1, 'User message must exist');
    assert(botMsg1, 'Assistant message must exist');
    assert.strictEqual(userMsg1.content, 'total employee in BPO department');
    assert.strictEqual(botMsg1.content, 'There are currently 5 active employees in BPO (department).');
    assert(userMsg1.versions && userMsg1.versions.length === 2, 'User message should have 2 versions');
    console.log('  ✓ GET conversation returns active version 2 with Q2 and A2');

    // Count messages in DB before switching
    const countBeforeReq = pool.request();
    countBeforeReq.input('convId', convId);
    const countBeforeRes = await countBeforeReq.query('SELECT COUNT(*) AS total FROM chatbot_messages WHERE conversationId = @convId');
    const countBefore = countBeforeRes.recordset[0].total;

    // 4. Switch to Version 1 (q1Id)
    await setActiveMessageVersion(pool, userId, q1Id);
    console.log('  ✓ Called setActiveMessageVersion to switch back to Version 1');

    // 5. GET conversation after switch - assert active version is Q1 with A1
    const convData2 = await getConversationById(pool, userId, convId);
    const userMsg2 = convData2.messages.find(m => m.role === 'user');
    const botMsg2 = convData2.messages.find(m => m.role === 'assistant');

    assert.strictEqual(userMsg2.content, 'total employee in commercial sales department');
    assert.strictEqual(botMsg2.content, 'There are currently 8 active employees in Commercial Sales (department).');
    console.log('  ✓ GET conversation now returns switched version 1 with Q1 and A1');

    // 6. Assert switching does NOT create new messages
    const countAfterReq = pool.request();
    countAfterReq.input('convId', convId);
    const countAfterRes = await countAfterReq.query('SELECT COUNT(*) AS total FROM chatbot_messages WHERE conversationId = @convId');
    const countAfter = countAfterRes.recordset[0].total;
    assert.strictEqual(countBefore, countAfter, 'Switching versions must not create new messages');
    console.log(`  ✓ Total messages verified unchanged (${countBefore} == ${countAfter})`);

  } finally {
    // Clean up test data
    try {
      const delReq = pool.request();
      delReq.input('convId', convId);
      await delReq.query('DELETE FROM chatbot_messages WHERE conversationId = @convId');
      await delReq.query('DELETE FROM chatbot_conversations WHERE id = @convId');
      console.log('  ✓ Cleaned up test conversation data');
      await pool.close();
    } catch (cleanErr) {
      console.warn('Cleanup warning:', cleanErr.message);
    }
  }

  console.log('\nAll Version Pairing Tests PASSED successfully!\n');
  process.exit(0);
}

runVersionTests().catch(err => {
  console.error('Version test suite failed:', err);
  process.exit(1);
});
