/**
 * Phase 5.5.19 Test Suite: MSSQL Connection-Pool Lifecycle Management & Tenant Isolation
 *
 * Verifies Workstream C:
 * 1. Safe, tenant-isolated connection pool caching & reuse.
 * 2. Cross-tenant isolation (Tenant A and Tenant B receive separate pools).
 * 3. Concurrent initialization mutex / promise deduplication.
 * 4. Error recovery and pending state cleanup.
 * 5. Dead/closed pool detection and safe recreation.
 * 6. Elimination of secondary pool creation in request handling and short-circuit via req.pool/req.db.
 * 7. Protection against legacy pool.close() destroying shared tenant pools.
 * 8. Graceful shutdown (closeAllPools drains and closes all active pools).
 * 9. Fail-closed tenant validation and secure pool configuration.
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const getConnection = require('../../../server/server');

// Helper to create mock pool instances
function createMockPool(tenant, config = {}) {
  let isConnected = true;
  let isClosing = false;
  let closeCallCount = 0;
  let forceCloseCallCount = 0;

  const mockPool = {
    tenant,
    config,
    get connected() {
      return isConnected;
    },
    set connected(val) {
      isConnected = val;
    },
    get _closing() {
      return isClosing;
    },
    set _closing(val) {
      isClosing = val;
    },
    closeCallCount: () => closeCallCount,
    forceCloseCallCount: () => forceCloseCallCount,
    request: () => ({
      input: () => ({ query: async () => ({ recordset: [] }) }),
      query: async () => ({ recordset: [] }),
    }),
    close: async () => {
      closeCallCount++;
      isConnected = false;
    },
    on: (evt, fn) => {},
  };

  return mockPool;
}

test('PHASE 5.5.19: MSSQL Connection-Pool Lifecycle & Tenant Isolation', async (t) => {

  t.beforeEach(async () => {
    // Reset pool manager state before each test
    await getConnection.resetPoolsForTesting();
  });

  t.after(async () => {
    // Clean up after all tests
    await getConnection.resetPoolsForTesting();
  });

  await t.test('1. Pool Reuse & Tenant Partitioning', async (t2) => {
    let poolCreationCount = 0;
    await getConnection.resetPoolsForTesting({
      mockPoolCreator: async (settings, db) => {
        poolCreationCount++;
        return createMockPool(db, settings);
      }
    });

    await t2.test('1.1 Multiple calls for the same tenant return identical cached pool instance', async () => {
      const pool1 = await getConnection('efs_live_db');
      const pool2 = await getConnection('efs_live_db');
      const pool3 = await getConnection({ tenant: 'efs_live_db' });
      const pool4 = await getConnection({ headers: { 'x-database': 'efs_live_db' } });

      assert.strictEqual(pool1, pool2, 'Second call must return identical pool instance');
      assert.strictEqual(pool1, pool3, 'Request object with tenant must return cached pool');
      assert.strictEqual(pool1, pool4, 'Request object with headers must return cached pool');
      assert.strictEqual(poolCreationCount, 1, 'Mock pool creator must only be invoked once for same tenant');
    });

    await t2.test('1.2 Separate tenants receive strictly isolated, independent pools', async () => {
      poolCreationCount = 0;
      const poolA = await getConnection('efs_live_db');
      const poolB = await getConnection('efs_test_db');

      assert.notStrictEqual(poolA, poolB, 'Tenants must not share connection pools');
      assert.strictEqual(poolA.tenant, 'efs_live_db');
      assert.strictEqual(poolB.tenant, 'efs_test_db');
      assert.strictEqual(poolCreationCount, 2, 'Two distinct pools must be created for two tenants');

      const stats = getConnection.getPoolStats();
      assert.strictEqual(stats.activePoolsCount, 2);
      assert.ok(stats.tenants.includes('efs_live_db'));
      assert.ok(stats.tenants.includes('efs_test_db'));
    });

    await t2.test('1.3 Case and whitespace variations resolve to the canonical cached pool', async () => {
      poolCreationCount = 0;
      const poolStandard = await getConnection('efs_live_db');
      const poolUpper = await getConnection('EFS_LIVE_DB');
      const poolSpaced = await getConnection('  efs_live_db  ');

      assert.strictEqual(poolUpper, poolStandard, 'Uppercase tenant must resolve to canonical pool');
      assert.strictEqual(poolSpaced, poolStandard, 'Trimmed tenant must resolve to canonical pool');
      assert.strictEqual(poolCreationCount, 1, 'Only one pool must be created across formatting variants');
    });
  });

  await t.test('2. Concurrency Safety & Mutex Deduplication', async (t2) => {
    let creationCalls = 0;
    await getConnection.resetPoolsForTesting({
      mockPoolCreator: async (settings, db) => {
        creationCalls++;
        // Simulate async network latency during connection handshake
        await new Promise((resolve) => setTimeout(resolve, 30));
        return createMockPool(db, settings);
      }
    });

    await t2.test('2.1 Concurrent calls for the same tenant share a single initialization Promise', async () => {
      const concurrency = 10;
      const requests = Array.from({ length: concurrency }, () => getConnection('efs_live_db'));
      const results = await Promise.all(requests);

      assert.strictEqual(creationCalls, 1, 'Only one connection attempt should be made for concurrent requests');
      for (let i = 1; i < results.length; i++) {
        assert.strictEqual(results[i], results[0], `Concurrent request ${i} must receive the exact same pool`);
      }

      const stats = getConnection.getPoolStats();
      assert.strictEqual(stats.pendingConnectionsCount, 0, 'Pending map must be cleared after resolution');
    });

    await t2.test('2.2 Concurrent multi-tenant requests initialize strictly 1 pool per tenant', async () => {
      creationCalls = 0;
      const reqsA = Array.from({ length: 5 }, () => getConnection('efs_live_db'));
      const reqsB = Array.from({ length: 5 }, () => getConnection('efs_test_db'));

      const [resA, resB] = await Promise.all([Promise.all(reqsA), Promise.all(reqsB)]);

      assert.strictEqual(creationCalls, 2, 'Must create exactly 2 pools across two distinct tenants');
      for (const pool of resA) assert.strictEqual(pool, resA[0]);
      for (const pool of resB) assert.strictEqual(pool, resB[0]);
      assert.notStrictEqual(resA[0], resB[0], 'Tenant A and Tenant B must not share pool');
    });

    await t2.test('2.3 Concurrent failure rejects all in-flight callers and clears pending map', async () => {
      let failCount = 0;
      await getConnection.resetPoolsForTesting({
        mockPoolCreator: async (settings, db) => {
          failCount++;
          await new Promise((r) => setTimeout(r, 20));
          throw new Error('Concurrent Handshake Network Error');
        }
      });

      const reqs = Array.from({ length: 5 }, () => getConnection('efs_live_db'));
      const results = await Promise.allSettled(reqs);

      assert.strictEqual(failCount, 1, 'Only one failed connection attempt should have executed');
      for (const res of results) {
        assert.strictEqual(res.status, 'rejected');
        assert.ok(res.reason.message.includes('Concurrent Handshake Network Error'));
      }
      assert.strictEqual(getConnection.getPoolStats().pendingConnectionsCount, 0);
    });
  });

  await t.test('3. Error Recovery & Dead Pool Handling', async (t2) => {
    let shouldFail = true;
    let attempts = 0;

    await getConnection.resetPoolsForTesting({
      mockPoolCreator: async (settings, db) => {
        attempts++;
        if (shouldFail) {
          throw new Error('ETIMEOUT: Failed to connect to MSSQL Server');
        }
        return createMockPool(db, settings);
      }
    });

    await t2.test('3.1 Failed connection clears pending state and allows subsequent retry', async () => {
      // First attempt fails
      await assert.rejects(
        async () => { await getConnection('efs_live_db'); },
        /Failed to connect to MSSQL Server/
      );
      assert.strictEqual(attempts, 1);
      assert.strictEqual(getConnection.getPoolStats().pendingConnectionsCount, 0);

      // Now server is back online
      shouldFail = false;
      const pool = await getConnection('efs_live_db');
      assert.ok(pool, 'Pool should be successfully acquired on retry');
      assert.strictEqual(pool.tenant, 'efs_live_db');
      assert.strictEqual(attempts, 2, 'New connection attempt must be executed');
    });

    await t2.test('3.2 Disconnected or dead pool is detected and safely recreated', async () => {
      const healthyPool = await getConnection('efs_live_db');
      assert.ok(healthyPool.connected);

      // Simulate network drop / socket closure
      healthyPool.connected = false;

      const newPool = await getConnection('efs_live_db');
      assert.notStrictEqual(newPool, healthyPool, 'Dead pool must be replaced with fresh pool');
      assert.strictEqual(newPool.connected, true, 'Fresh pool must be connected');
    });
  });

  await t.test('4. Secondary Pool Elimination & Short-Circuiting', async (t2) => {
    let creatorCount = 0;
    await getConnection.resetPoolsForTesting({
      mockPoolCreator: async (settings, db) => {
        creatorCount++;
        return createMockPool(db, settings);
      }
    });

    await t2.test('4.1 Request with attached req.pool reuses pool directly without pool manager lookup', async () => {
      const mockExisting = createMockPool('efs_live_db');
      const req = {
        tenant: 'efs_live_db',
        pool: mockExisting,
      };

      const resolved = await getConnection(req);
      assert.strictEqual(resolved, mockExisting, 'Must return req.pool directly');
      assert.strictEqual(creatorCount, 0, 'No pool creation should occur');
    });

    await t2.test('4.2 Request with attached req.db reuses db pool directly', async () => {
      const mockDb = createMockPool('efs_live_db');
      const req = {
        tenant: 'efs_live_db',
        db: mockDb,
      };

      const resolved = await getConnection(req);
      assert.strictEqual(resolved, mockDb, 'Must return req.db directly');
      assert.strictEqual(creatorCount, 0, 'No pool creation should occur');
    });

    await t2.test('4.3 Chatbot turn reuses pool across controller and User.getById', async () => {
      const req = {
        user: { id: 1, tenant: 'efs_live_db' },
        tenant: 'efs_live_db',
        headers: { 'x-database': 'efs_live_db' },
      };

      // In chatbot controller:
      const pool = await getConnection(req);
      req.pool = pool;

      // In User.getById:
      const secondaryLookupPool = await getConnection(req);

      assert.strictEqual(secondaryLookupPool, pool, 'User.getById must receive identical pool');
      assert.strictEqual(creatorCount, 1, 'Only 1 pool must be created for entire chat message turn');
    });

    await t2.test('4.4 Request with mismatched attached pool does not cross tenant boundary', async () => {
      creatorCount = 0;
      const poolA = createMockPool('efs_live_db');
      const req = {
        tenant: 'efs_test_db',
        pool: poolA, // Mismatched pool for tenant A
      };

      const resolved = await getConnection(req);
      assert.notStrictEqual(resolved, poolA, 'Must not return mismatched pool for a different tenant');
      assert.strictEqual(resolved.tenant, 'efs_test_db');
      assert.strictEqual(creatorCount, 1);
    });
  });

  await t.test('5. Lifecycle Protection & Safe No-Op close()', async (t2) => {
    await getConnection.resetPoolsForTesting({
      mockPoolCreator: async (settings, db) => createMockPool(db, settings)
    });

    await t2.test('5.1 Legacy model calling await pool.close() does not destroy shared tenant pool', async () => {
      const pool = await getConnection('efs_live_db');
      assert.strictEqual(pool.connected, true);

      // Simulate legacy model code: finally { if (pool) await pool.close(); }
      await pool.close();

      // Shared pool must remain connected and operational
      assert.strictEqual(pool.connected, true, 'Shared pool must remain connected after request-level close()');

      // Next request still receives the active shared pool
      const nextPool = await getConnection('efs_live_db');
      assert.strictEqual(nextPool, pool, 'Subsequent request must reuse unbroken shared pool');
    });

    await t2.test('5.2 Application shutdown closeAllPools force-closes all active pools', async () => {
      const pool1 = await getConnection('efs_live_db');
      const pool2 = await getConnection('efs_test_db');

      assert.strictEqual(getConnection.getPoolStats().activePoolsCount, 2);

      await getConnection.closeAllPools();

      assert.strictEqual(getConnection.getPoolStats().activePoolsCount, 0);
      assert.strictEqual(pool1.connected, false, 'Pool 1 must be closed by force close');
      assert.strictEqual(pool2.connected, false, 'Pool 2 must be closed by force close');
    });
  });

  await t.test('6. Fail-Closed Tenant Validation & Configuration Security', async (t2) => {
    await t2.test('6.1 Unwhitelisted tenant string is rejected fail-closed', async () => {
      await assert.rejects(
        async () => { await getConnection('malicious_drop_database'); },
        /Invalid or unauthorized database selection/
      );
    });

    await t2.test('6.2 SQL injection attempt in tenant name is rejected fail-closed', async () => {
      await assert.rejects(
        async () => { await getConnection("efs_live_db; DROP TABLE users;--"); },
        /Invalid or unauthorized database selection/
      );
    });

    await t2.test('6.3 Default settings contain secure pooling limits', () => {
      const settings = getConnection.getSqlSettings('efs_live_db');
      assert.strictEqual(settings.database, 'efs_live_db');
      assert.strictEqual(settings.pool.max, 10, 'Default pool max should be 10');
      assert.strictEqual(settings.pool.min, 0, 'Default pool min should be 0');
      assert.strictEqual(settings.pool.idleTimeoutMillis, 30000, 'Default idle timeout should be 30000ms');
      assert.strictEqual(settings.connectionTimeout, 30000, 'Connection timeout should be 30000ms');
      assert.strictEqual(settings.requestTimeout, 60000, 'Request timeout should be 60000ms');
      assert.ok(settings.options.trustServerCertificate !== undefined);
      assert.ok(settings.options.encrypt !== undefined);
    });
  });
});
