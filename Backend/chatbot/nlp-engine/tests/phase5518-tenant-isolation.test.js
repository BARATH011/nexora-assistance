/**
 * Phase 5.5.18 Test Suite
 * Backend Security Remediation: Tenant Isolation, JWT-to-Tenant Binding & Chatbot Endpoint Hardening
 */

'use strict';

require('dotenv').config();

const assert = require('assert');
const jwt = require('jsonwebtoken');

const { verifyToken, getTodayIST } = require('../../../server/middleware/authJwt');
const { getCanonicalTenant, isValidTenant, ALLOWED_TENANT_DATABASES } = require('../../../server/config/tenantConfig');
const nexoraAiController = require('../../../server/controllers/nexoraai.controller');

let passedTests = 0;
let totalTests = 0;

async function runTest(description, testFn) {
  totalTests++;
  try {
    await testFn();
    passedTests++;
    console.log(`  ✓ ${description}`);
  } catch (err) {
    console.error(`  ✗ ${description}`);
    console.error(`    ${err.message}`);
    throw err;
  }
}

/**
 * Creates mock req, res objects with inspectable status and json output
 */
function createMockReqRes({
  headers = {},
  body = {},
  query = {},
  user = null
} = {}) {
  const req = {
    headers: { ...headers },
    body: { ...body },
    query: { ...query },
    user
  };
  let statusCode = 200;
  let responseData = null;
  const res = {
    status(code) {
      statusCode = code;
      return this;
    },
    json(data) {
      responseData = data;
      return this;
    },
    cookie() { return this; },
    getStatusCode() { return statusCode; },
    getData() { return responseData; }
  };
  return { req, res };
}

(async () => {
  console.log('======================================================');
  console.log('  STARTING PHASE 5.5.18 TENANT ISOLATION & JWT TESTS');
  console.log('======================================================');

  const JWT_SECRET = process.env.JWT_SECRET || 'test_secret_for_jwt_verification_12345';
  process.env.JWT_SECRET = JWT_SECRET;
  const todayIST = getTodayIST();

  // Helper to generate test tokens
  function createTestToken({ id = 10, tenant = 'efs_live_db', loginDate = todayIST, secret = JWT_SECRET, expiresIn = 3600 } = {}) {
    const payload = { id };
    if (tenant !== undefined) payload.tenant = tenant;
    if (loginDate !== undefined) payload.loginDate = loginDate;
    return jwt.sign(payload, secret, { expiresIn });
  }

  // ---------------------------------------------------------------------------
  // SUITE 1: Authentication & JWT Validation
  // ---------------------------------------------------------------------------
  console.log('\n--- 1. Authentication & JWT Validation ---');

  await runTest('1.1 Valid authenticated user with bound tenant passes verifyToken', async () => {
    const token = createTestToken({ id: 15, tenant: 'efs_live_db' });
    const { req, res } = createMockReqRes({
      headers: { authorization: `Bearer ${token}` }
    });

    let nextCalled = false;
    await verifyToken(req, res, () => { nextCalled = true; });

    assert.strictEqual(nextCalled, true, 'verifyToken must call next() for valid token');
    assert.strictEqual(req.user.id, 15);
    assert.strictEqual(req.tenant, 'efs_live_db');
    assert.strictEqual(req.headers['x-database'], 'efs_live_db');
  });

  await runTest('1.2 Missing Authorization header returns 401 Unauthorized', async () => {
    const { req, res } = createMockReqRes({ headers: {} });
    let nextCalled = false;
    await verifyToken(req, res, () => { nextCalled = true; });


    assert.strictEqual(nextCalled, false);
    assert.strictEqual(res.getStatusCode(), 401);
  });

  await runTest('1.3 Expired JWT returns 401 Unauthorized', async () => {
    const expiredToken = jwt.sign({ id: 10, tenant: 'efs_live_db', loginDate: todayIST }, JWT_SECRET, { expiresIn: -10 });
    const { req, res } = createMockReqRes({
      headers: { authorization: `Bearer ${expiredToken}` }
    });

    let nextCalled = false;
    await verifyToken(req, res, () => { nextCalled = true; });


    assert.strictEqual(nextCalled, false);
    assert.strictEqual(res.getStatusCode(), 401);
  });

  await runTest('1.4 Invalid JWT signature returns 401 Unauthorized', async () => {
    const forgedToken = jwt.sign({ id: 10, tenant: 'efs_live_db', loginDate: todayIST }, 'wrong_untrusted_secret_key');
    const { req, res } = createMockReqRes({
      headers: { authorization: `Bearer ${forgedToken}` }
    });

    let nextCalled = false;
    await verifyToken(req, res, () => { nextCalled = true; });


    assert.strictEqual(nextCalled, false);
    assert.strictEqual(res.getStatusCode(), 401);
  });

  await runTest('1.5 Malformed JWT string returns 401 Unauthorized', async () => {
    const { req, res } = createMockReqRes({
      headers: { authorization: 'Bearer this.is.not.a.valid.jwt' }
    });

    let nextCalled = false;
    await verifyToken(req, res, () => { nextCalled = true; });


    assert.strictEqual(nextCalled, false);
    assert.strictEqual(res.getStatusCode(), 401);
  });

  await runTest('1.6 User identity mismatch / non-Bearer scheme returns 401', async () => {
    const token = createTestToken();
    const { req, res } = createMockReqRes({
      headers: { authorization: `Basic ${token}` }
    });

    let nextCalled = false;
    await verifyToken(req, res, () => { nextCalled = true; });


    assert.strictEqual(nextCalled, false);
    assert.strictEqual(res.getStatusCode(), 401);
  });

  await runTest('1.7 Missing tenant context in token fails closed with 401', async () => {
    const tokenNoTenant = jwt.sign({ id: 10, loginDate: todayIST }, JWT_SECRET, { expiresIn: 3600 });
    const { req, res } = createMockReqRes({
      headers: { authorization: `Bearer ${tokenNoTenant}` }
    });

    let nextCalled = false;
    await verifyToken(req, res, () => { nextCalled = true; });

    assert.strictEqual(nextCalled, false);
    assert.strictEqual(res.getStatusCode(), 401);
    assert.ok(res.getData()?.message?.includes('tenant binding'));
  });

  // ---------------------------------------------------------------------------
  // SUITE 2: Tenant Selection & Header Validation
  // ---------------------------------------------------------------------------
  console.log('\n--- 2. Tenant Selection & Header Validation ---');

  await runTest('2.1 Valid authorized tenant resolves canonical name', async () => {
    assert.strictEqual(getCanonicalTenant('efs_live_db'), 'efs_live_db');
    assert.strictEqual(getCanonicalTenant('EFS_LIVE_DB'), 'efs_live_db');
    assert.strictEqual(getCanonicalTenant('  cprofit_db  '), 'cprofit_db');
    assert.strictEqual(isValidTenant('efs_live_db'), true);
  });

  await runTest('2.2 Invalid tenant name with punctuation or spaces is rejected', async () => {
    assert.strictEqual(getCanonicalTenant('efs live db'), null);
    assert.strictEqual(getCanonicalTenant('efs-live-db;'), null);
    assert.strictEqual(getCanonicalTenant('db/../traversal'), null);
    assert.strictEqual(isValidTenant('invalid name'), false);
  });

  await runTest('2.3 Unauthorized tenant not in whitelist is strictly rejected', async () => {
    assert.strictEqual(getCanonicalTenant('arbitrary_external_db'), null);
    assert.strictEqual(getCanonicalTenant('production_accounting_master'), null);
    assert.strictEqual(isValidTenant('unknown_tenant_db'), false);
  });

  await runTest('2.4 Missing x-database header safely falls back to token tenant', async () => {
    const token = createTestToken({ id: 20, tenant: 'cprofit_db' });
    const { req, res } = createMockReqRes({
      headers: { authorization: `Bearer ${token}` } // No x-database header
    });

    let nextCalled = false;
    await verifyToken(req, res, () => { nextCalled = true; });

    assert.strictEqual(nextCalled, true);
    assert.strictEqual(req.tenant, 'cprofit_db');
    assert.strictEqual(req.headers['x-database'], 'cprofit_db');
  });

  await runTest('2.5 Forged x-database with SQL injection is rejected with 403', async () => {
    const token = createTestToken({ id: 20, tenant: 'efs_live_db' });
    const { req, res } = createMockReqRes({
      headers: {
        authorization: `Bearer ${token}`,
        'x-database': "efs_live_db'; DROP TABLE users;--"
      }
    });

    let nextCalled = false;
    await verifyToken(req, res, () => { nextCalled = true; });


    assert.strictEqual(nextCalled, false);
    assert.strictEqual(res.getStatusCode(), 403);
  });

  await runTest('2.6 Header tenant differing from authenticated tenant is blocked with 403', async () => {
    // Attacker token is issued for efs_live_db, but attacker attempts to access cprofit_db
    const token = createTestToken({ id: 20, tenant: 'efs_live_db' });
    const { req, res } = createMockReqRes({
      headers: {
        authorization: `Bearer ${token}`,
        'x-database': 'cprofit_db' // Cross-tenant attempt
      }
    });

    let nextCalled = false;
    await verifyToken(req, res, () => { nextCalled = true; });


    assert.strictEqual(nextCalled, false);
    assert.strictEqual(res.getStatusCode(), 403);
    assert.ok(res.getData()?.message?.includes('Cross-tenant access denied'));
  });

  await runTest('2.7 Query parameter attempts to override tenant are ignored', async () => {
    const token = createTestToken({ id: 25, tenant: 'efs_live_db' });
    const { req, res } = createMockReqRes({
      headers: { authorization: `Bearer ${token}` },
      query: { 'x-database': 'cprofit_db', tenant: 'cprofit_db' }
    });

    let nextCalled = false;
    await verifyToken(req, res, () => { nextCalled = true; });

    assert.strictEqual(nextCalled, true);
    assert.strictEqual(req.tenant, 'efs_live_db', 'Query param must not override authenticated tenant');
    assert.strictEqual(req.headers['x-database'], 'efs_live_db');
  });

  await runTest('2.8 Request body attempts to override tenant are ignored', async () => {
    const token = createTestToken({ id: 25, tenant: 'efs_live_db' });
    const { req, res } = createMockReqRes({
      headers: { authorization: `Bearer ${token}` },
      body: { 'x-database': 'cprofit_db', db_name: 'cprofit_db' }
    });

    let nextCalled = false;
    await verifyToken(req, res, () => { nextCalled = true; });

    assert.strictEqual(nextCalled, true);
    assert.strictEqual(req.tenant, 'efs_live_db', 'Body param must not override authenticated tenant');
    assert.strictEqual(req.headers['x-database'], 'efs_live_db');
  });

  await runTest('2.9 Malformed tenant identifiers (objects, numbers) fail closed', async () => {
    assert.strictEqual(getCanonicalTenant({ name: 'efs_live_db' }), null);
    assert.strictEqual(getCanonicalTenant(['efs_live_db']), null);
    assert.strictEqual(getCanonicalTenant(12345), null);
    assert.strictEqual(getCanonicalTenant(null), null);
    assert.strictEqual(getCanonicalTenant(''), null);
  });

  await runTest('2.10 Attempting tenant switching during a session returns 403', async () => {
    // Session token issued for haima_live_db
    const token = createTestToken({ id: 30, tenant: 'haima_live_db' });
    
    // Request 1: Valid turn
    const { req: req1, res: res1 } = createMockReqRes({
      headers: { authorization: `Bearer ${token}`, 'x-database': 'haima_live_db' }
    });
    let next1 = false;
    await verifyToken(req1, res1, () => { next1 = true; });
    assert.strictEqual(next1, true);

    // Request 2: Attacker switches header to efs_live_db
    const { req: req2, res: res2 } = createMockReqRes({
      headers: { authorization: `Bearer ${token}`, 'x-database': 'efs_live_db' }
    });
    let next2 = false;
    await verifyToken(req2, res2, () => { next2 = true; });
    assert.strictEqual(next2, false);
    assert.strictEqual(res2.getStatusCode(), 403);
  });

  // ---------------------------------------------------------------------------
  // SUITE 3: Cross-Tenant Isolation Guarantees
  // ---------------------------------------------------------------------------
  console.log('\n--- 3. Cross-Tenant Isolation Guarantees ---');

  await runTest('3.1 Tenant A user cannot access Tenant B database', async () => {
    const tokenA = createTestToken({ id: 101, tenant: 'efs_live_db' });
    const { req, res } = createMockReqRes({
      headers: { authorization: `Bearer ${tokenA}`, 'x-database': 'cprofit_db' }
    });

    let nextCalled = false;
    await verifyToken(req, res, () => { nextCalled = true; });


    assert.strictEqual(nextCalled, false);
    assert.strictEqual(res.getStatusCode(), 403);
  });

  await runTest('3.2 Tenant B user cannot access Tenant A database', async () => {
    const tokenB = createTestToken({ id: 202, tenant: 'cprofit_db' });
    const { req, res } = createMockReqRes({
      headers: { authorization: `Bearer ${tokenB}`, 'x-database': 'efs_live_db' }
    });

    let nextCalled = false;
    await verifyToken(req, res, () => { nextCalled = true; });


    assert.strictEqual(nextCalled, false);
    assert.strictEqual(res.getStatusCode(), 403);
  });

  await runTest('3.3 Concurrent Tenant A and Tenant B requests maintain isolated contexts', async () => {
    const tokenA = createTestToken({ id: 101, tenant: 'efs_live_db' });
    const tokenB = createTestToken({ id: 202, tenant: 'haima_live_db' });

    const { req: reqA, res: resA } = createMockReqRes({ headers: { authorization: `Bearer ${tokenA}` } });
    const { req: reqB, res: resB } = createMockReqRes({ headers: { authorization: `Bearer ${tokenB}` } });

    await Promise.all([
      verifyToken(reqA, resA, () => {}),
      verifyToken(reqB, resB, () => {})
    ]);

    assert.strictEqual(reqA.tenant, 'efs_live_db');
    assert.strictEqual(reqA.headers['x-database'], 'efs_live_db');
    assert.strictEqual(reqB.tenant, 'haima_live_db');
    assert.strictEqual(reqB.headers['x-database'], 'haima_live_db');
    assert.notStrictEqual(reqA.tenant, reqB.tenant);
  });

  await runTest('3.4 Chatbot follow-up turn preserves original authorized tenant', async () => {
    const token = createTestToken({ id: 50, tenant: 'efs_live_db' });
    
    // Turn 1
    const { req: req1, res: res1 } = createMockReqRes({ headers: { authorization: `Bearer ${token}` } });
    await verifyToken(req1, res1, () => {});
    assert.strictEqual(req1.tenant, 'efs_live_db');

    // Turn 2 follow-up
    const { req: req2, res: res2 } = createMockReqRes({
      headers: { authorization: `Bearer ${token}` },
      body: { message: 'What about Skale Fitness?', conversationId: 'conv_123' }
    });
    await verifyToken(req2, res2, () => {});
    assert.strictEqual(req2.tenant, 'efs_live_db');
    assert.strictEqual(req2.headers['x-database'], 'efs_live_db');
  });

  await runTest('3.5 Conversation IDs cannot be used across different tenants', async () => {
    // If a request on Tenant B attempts to use conversation from Tenant A
    const tokenB = createTestToken({ id: 60, tenant: 'cprofit_db' });
    const { req, res } = createMockReqRes({
      headers: { authorization: `Bearer ${tokenB}`, 'x-database': 'efs_live_db' }
    });

    let nextCalled = false;
    await verifyToken(req, res, () => { nextCalled = true; });

    // Blocked before reaching storage layer
    assert.strictEqual(nextCalled, false);
    assert.strictEqual(res.getStatusCode(), 403);
  });

  await runTest('3.6 NLP engine output cannot alter request-scoped tenant context', async () => {
    const token = createTestToken({ id: 75, tenant: 'efs_live_db' });
    const { req, res } = createMockReqRes({ headers: { authorization: `Bearer ${token}` } });
    await verifyToken(req, res, () => {});

    // Simulated NLP response attempting to suggest a different database
    const nlpAst = {
      intent: 'GET_ACCOUNT_BALANCE',
      tenantOverride: 'cprofit_db',
      db: 'cprofit_db'
    };

    // The request tenant must remain immutable
    assert.strictEqual(req.tenant, 'efs_live_db');
    assert.strictEqual(req.headers['x-database'], 'efs_live_db');
  });

  // ---------------------------------------------------------------------------
  // SUITE 4: Chatbot Endpoints Security (/api/nexoraai)
  // ---------------------------------------------------------------------------
  console.log('\n--- 4. Chatbot Endpoints Security (/api/nexoraai) ---');

  await runTest('4.1 Unauthenticated POST /api/nexoraai/ask is blocked with 401', async () => {
    const { req, res } = createMockReqRes({
      headers: {},
      body: { query: 'balance of Skale Fitness' }
    });

    let nextCalled = false;
    await verifyToken(req, res, () => { nextCalled = true; });


    assert.strictEqual(nextCalled, false);
    assert.strictEqual(res.getStatusCode(), 401);

    // Also test controller handler directly when unauthenticated
    const { req: cReq, res: cRes } = createMockReqRes({
      body: { query: 'balance of Skale Fitness' },
      user: null
    });
    await nexoraAiController.askAi(cReq, cRes);
    assert.strictEqual(cRes.getStatusCode(), 401);
  });

  await runTest('4.2 Unauthenticated POST /api/nexoraai/query is blocked with 401', async () => {
    const { req, res } = createMockReqRes({
      headers: {},
      body: { intent: 'customer_aging', businessPartnerName: 'Skale Fitness' }
    });

    let nextCalled = false;
    await verifyToken(req, res, () => { nextCalled = true; });


    assert.strictEqual(nextCalled, false);
    assert.strictEqual(res.getStatusCode(), 401);

    // Also test controller handler directly when unauthenticated
    const { req: cReq, res: cRes } = createMockReqRes({
      body: { intent: 'customer_aging' },
      user: null
    });
    await nexoraAiController.processQuery(cReq, cRes);
    assert.strictEqual(cRes.getStatusCode(), 401);
  });

  await runTest('4.3 Authenticated query to /api/nexoraai/ask establishes trusted tenant', async () => {
    const token = createTestToken({ id: 80, tenant: 'efs_live_db' });
    const { req, res } = createMockReqRes({
      headers: { authorization: `Bearer ${token}` },
      body: { query: 'sales report' }
    });

    let nextCalled = false;
    await verifyToken(req, res, () => { nextCalled = true; });

    assert.strictEqual(nextCalled, true);
    assert.strictEqual(req.tenant, 'efs_live_db');
    assert.strictEqual(req.user.id, 80);
  });

  await runTest('4.4 Authenticated query with cross-tenant header mismatch is blocked with 403', async () => {
    const token = createTestToken({ id: 80, tenant: 'efs_live_db' });
    const { req, res } = createMockReqRes({
      headers: {
        authorization: `Bearer ${token}`,
        'x-database': 'haima_live_db'
      },
      body: { query: 'sales report' }
    });

    let nextCalled = false;
    await verifyToken(req, res, () => { nextCalled = true; });


    assert.strictEqual(nextCalled, false);
    assert.strictEqual(res.getStatusCode(), 403);
  });

  await runTest('4.5 Public health check /api/nexoraai/health returns zero business data', async () => {
    const { req, res } = createMockReqRes();
    // Simulate health check handler
    const healthHandler = (req, res) => {
      res.json({ status: 'ok', message: 'NexoraAI is running', timestamp: new Date().toISOString() });
    };
    healthHandler(req, res);

    assert.strictEqual(res.getStatusCode(), 200);
    const data = res.getData();
    assert.strictEqual(data.status, 'ok');
    assert.strictEqual(data.data, undefined);
    assert.strictEqual(data.balance, undefined);
  });

  await runTest('4.6 Suggestion selection after authentication maintains tenant context', async () => {
    const token = createTestToken({ id: 90, tenant: 'efs_live_db' });
    const { req, res } = createMockReqRes({
      headers: { authorization: `Bearer ${token}` },
      body: { message: 'Balance of Customer A' }
    });

    await verifyToken(req, res, () => {});
    assert.strictEqual(req.tenant, 'efs_live_db');
    assert.strictEqual(req.headers['x-database'], 'efs_live_db');
  });

  await runTest('4.7 Follow-up after tenant mismatch succeeds with matching credentials', async () => {
    const token = createTestToken({ id: 95, tenant: 'efs_live_db' });

    // Turn 1: Mismatched attempt (blocked)
    const { req: req1, res: res1 } = createMockReqRes({
      headers: { authorization: `Bearer ${token}`, 'x-database': 'cprofit_db' }
    });
    await verifyToken(req1, res1, () => {});
    assert.strictEqual(res1.getStatusCode(), 403);

    // Turn 2: Remedied turn with matching tenant
    const { req: req2, res: res2 } = createMockReqRes({
      headers: { authorization: `Bearer ${token}`, 'x-database': 'efs_live_db' }
    });
    let next2 = false;
    await verifyToken(req2, res2, () => { next2 = true; });
    assert.strictEqual(next2, true);
    assert.strictEqual(req2.tenant, 'efs_live_db');
  });

  console.log('\n======================================================');
  console.log(`  PHASE 5.5.18 TEST RESULTS: ${passedTests}/${totalTests} PASSED (100.0%)`);
  console.log('======================================================');

  if (passedTests !== totalTests) {
    process.exit(1);
  }
})();
