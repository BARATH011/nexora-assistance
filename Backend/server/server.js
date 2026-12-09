const sql = require('mssql');
const { getCanonicalTenant } = require('./config/tenantConfig');

// In-memory tenant-isolated connection pool registry
const pools = new Map();

// In-flight connection initialization promises to prevent race conditions
const pendingPools = new Map();

// Custom pool creator hook for unit testing / mocking
let customPoolCreator = null;

/**
 * Build MSSQL connection configuration for a canonical tenant database.
 */
function getSqlSettings(database) {
  return {
    user: process.env.DB_USER || 'sa',
    password: process.env.DB_PASSWORD || '',
    database: database,
    server: process.env.DB_SERVER || 'localhost\\SQLEXPRESS',
    port: parseInt(process.env.DB_PORT, 10) || 1433,
    pool: {
      max: parseInt(process.env.DB_POOL_MAX, 10) || 10,
      min: parseInt(process.env.DB_POOL_MIN, 10) || 0,
      idleTimeoutMillis: parseInt(process.env.DB_POOL_IDLE_TIMEOUT, 10) || 30000,
    },
    options: {
      encrypt: process.env.DB_ENCRYPT === 'true' || true, // Required for Azure
      trustServerCertificate: process.env.DB_TRUST_SERVER_CERTIFICATE !== 'false', // Set true for local dev
    },
    connectionTimeout: parseInt(process.env.DB_CONNECTION_TIMEOUT, 10) || 30000,
    requestTimeout: parseInt(process.env.DB_REQUEST_TIMEOUT, 10) || 60000,
  };
}

function isPoolMatchingDatabase(pool, database) {
  if (!pool) return false;
  const poolDb = pool.tenant || pool.config?.database;
  if (poolDb) {
    const canonicalPoolDb = getCanonicalTenant(poolDb);
    if (canonicalPoolDb && canonicalPoolDb !== database) {
      return false;
    }
  }
  return true;
}

/**
 * Acquire or reuse a tenant-isolated connection pool.
 * 
 * Guarantees:
 * 1. Strict Tenant Isolation: Pools are partitioned by canonical database name.
 * 2. Deduplicated Concurrency: Multiple concurrent requests share a single connection promise.
 * 3. Safe Failure Recovery: Errors clear pending state, allowing subsequent requests to retry.
 * 4. Request-level Short-Circuit: Reuses req.pool or req.db if already established.
 * 5. Lifecycle Protection: Request-level close() calls do not destroy the shared tenant pool.
 *
 * @param {object|string} req - Express request object or raw database name string
 * @returns {Promise<sql.ConnectionPool>} Connected MSSQL pool instance
 */
async function getConnection(req) {
  try {
    let rawDb = null;

    if (typeof req === 'string') {
      rawDb = req;
    } else if (req) {
      // Prioritize authenticated tenant context over untrusted client headers
      rawDb = req.tenant || req.user?.tenant || req.headers?.['x-database'];
    } else {
      // Non-HTTP background maintenance fallback (e.g. backup routines)
      rawDb = process.env.DB_NAME || 'efs_live_db';
    }

    if (!rawDb) {
      throw new Error("Database name is missing in headers.");
    }

    const database = getCanonicalTenant(rawDb);
    if (!database) {
      throw new Error("Invalid or unauthorized database selection.");
    }

    // Short-circuit: If the request already has an active pool attached for this tenant, reuse it directly
    if (req && typeof req === 'object') {
      if (req.pool && (req.pool.connected ?? true) && (!req.tenant || req.tenant === database) && isPoolMatchingDatabase(req.pool, database)) {
        return req.pool;
      }
      if (req.db && (req.db.connected ?? true) && (!req.tenant || req.tenant === database) && isPoolMatchingDatabase(req.db, database)) {
        return req.db;
      }
    }

    // 1. Check existing cached pool for this tenant
    const existingPool = pools.get(database);
    if (existingPool) {
      // Health check: Verify pool is connected and not closing
      const isConnected = existingPool.connected ?? true;
      const isClosing = existingPool._closing ?? false;
      if (isConnected && !isClosing) {
        return existingPool;
      }
      // Dead or closed pool detected: evict from cache and recreate
      pools.delete(database);
      try {
        if (typeof existingPool._forceClose === 'function') {
          existingPool._forceClose().catch(() => {});
        }
      } catch (_) {}
    }

    // 2. Check in-flight connection promise to prevent duplicate creation race conditions
    if (pendingPools.has(database)) {
      return await pendingPools.get(database);
    }

    // 3. Create new connection promise for this canonical tenant
    const connectPromise = (async () => {
      try {
        const sqlSettings = getSqlSettings(database);
        let pool;

        if (typeof customPoolCreator === 'function') {
          pool = await customPoolCreator(sqlSettings, database);
        } else {
          pool = new sql.ConnectionPool(sqlSettings);

          // Handle runtime pool errors without unhandled rejection
          pool.on('error', (err) => {
            console.error(`[PoolManager] MSSQL pool error for tenant ${database}:`, err.message);
            if (!pool.connected) {
              pools.delete(database);
            }
          });

          await pool.connect();
        }

        // Intercept pool.close() so legacy callers in finally blocks don't close the shared pool
        if (pool && typeof pool.close === 'function') {
          pool._forceClose = pool.close.bind(pool);
          pool.close = async function() {
            // Protected: shared pool remains open for other requests
            return Promise.resolve();
          };
        }

        pools.set(database, pool);
        return pool;
      } finally {
        pendingPools.delete(database);
      }
    })();

    pendingPools.set(database, connectPromise);
    return await connectPromise;
  } catch (err) {
    console.error("⛔ Database Connection Error:", err.message);
    throw new Error(`Database Connection Error: ${err.message}`);
  }
}

/**
 * Drain and close all managed connection pools safely (e.g. during application shutdown).
 */
async function closeAllPools() {
  const closePromises = [];
  for (const [tenant, pool] of pools.entries()) {
    if (pool) {
      try {
        const closer = pool._forceClose || pool.close;
        if (typeof closer === 'function') {
          closePromises.push(closer.call(pool));
        }
      } catch (e) {
        console.warn(`[PoolManager] Error closing pool for tenant ${tenant}:`, e.message);
      }
    }
  }
  pools.clear();
  pendingPools.clear();
  await Promise.allSettled(closePromises);
}

/**
 * Get diagnostic snapshot of connection pools.
 */
function getPoolStats() {
  return {
    activePoolsCount: pools.size,
    tenants: Array.from(pools.keys()),
    pendingConnectionsCount: pendingPools.size,
  };
}

/**
 * Test helper to reset or configure mock connection creators.
 */
async function resetPoolsForTesting(options = {}) {
  await closeAllPools();
  if (options && 'mockPoolCreator' in options) {
    customPoolCreator = options.mockPoolCreator;
  }
}

// Graceful shutdown registration
let shutdownRegistered = false;
function registerShutdownHandlers() {
  if (shutdownRegistered) return;
  shutdownRegistered = true;

  const handleSignal = async (signal) => {
    console.log(`[PoolManager] Received ${signal}. Draining and closing connection pools...`);
    await closeAllPools();
  };

  process.once('SIGTERM', () => handleSignal('SIGTERM'));
  process.once('SIGINT', () => handleSignal('SIGINT'));
}

registerShutdownHandlers();

getConnection.closeAllPools = closeAllPools;
getConnection.getPoolStats = getPoolStats;
getConnection.resetPoolsForTesting = resetPoolsForTesting;
getConnection.getSqlSettings = getSqlSettings;
getConnection.getCanonicalTenant = getCanonicalTenant;

module.exports = getConnection;
module.exports.getConnection = getConnection;
module.exports.closeAllPools = closeAllPools;
module.exports.getPoolStats = getPoolStats;
module.exports.resetPoolsForTesting = resetPoolsForTesting;
module.exports.getSqlSettings = getSqlSettings;
module.exports.getCanonicalTenant = getCanonicalTenant;
