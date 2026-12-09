/**
 * Conversation Context Store & Pluggable Storage Abstraction
 * 
 * Implements:
 * 1. IContextStore (Abstract Interface)
 * 2. InMemoryContextStore (Process-local Map with sliding TTL and active cleanup sweeper)
 * 3. DistributedContextStoreAdapter (Contract for external Redis/Memcached providers)
 * 
 * Strict Security Invariants:
 * - Isolation: Keys are strictly partitioned.
 * - Safe disposal: Unref'd timers and explicit disposal methods prevent unhandled background timers.
 * - Entity immutability: Context objects returned are cloned to prevent shared mutation.
 */

const { LIMITS, validateContextSchema, cloneContext } = require('./context-schema');

/**
 * Abstract Base Class for Context Stores
 */
class IContextStore {
  async get(key) {
    throw new Error('IContextStore.get() must be implemented.');
  }

  async set(key, context, ttlSeconds) {
    throw new Error('IContextStore.set() must be implemented.');
  }

  async delete(key) {
    throw new Error('IContextStore.delete() must be implemented.');
  }

  async has(key) {
    throw new Error('IContextStore.has() must be implemented.');
  }

  async clear() {
    throw new Error('IContextStore.clear() must be implemented.');
  }

  async dispose() {
    // Optional hook for cleanup
  }
}

/**
 * High-Performance In-Memory Context Store with Sliding Expiration
 */
class InMemoryContextStore extends IContextStore {
  /**
   * @param {object} [options]
   * @param {number} [options.defaultTtlSeconds=900] - Default TTL in seconds
   * @param {number} [options.cleanupIntervalMs=60000] - Interval to sweep expired keys
   * @param {boolean} [options.enableSlidingExpiration=true] - If true, get() refreshes expiresAt
   * @param {boolean} [options.startCleanupTimer=true] - Set to false in short-lived tests
   */
  constructor(options = {}) {
    super();
    this.defaultTtlSeconds = options.defaultTtlSeconds || LIMITS.DEFAULT_TTL_SECONDS;
    this.cleanupIntervalMs = options.cleanupIntervalMs || 60000;
    this.enableSlidingExpiration = options.enableSlidingExpiration !== false;
    this.store = new Map();

    this.cleanupTimer = null;
    if (options.startCleanupTimer !== false) {
      this.startCleanupTimer();
    }
  }

  /**
   * Start periodic sweeper for expired sessions.
   * Timer is unref'd to prevent keeping Node process alive.
   */
  startCleanupTimer() {
    if (this.cleanupTimer) return;
    this.cleanupTimer = setInterval(() => {
      this.pruneExpired();
    }, this.cleanupIntervalMs);

    if (this.cleanupTimer.unref) {
      this.cleanupTimer.unref();
    }
  }

  /**
   * Stop cleanup sweeper.
   */
  stopCleanupTimer() {
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer);
      this.cleanupTimer = null;
    }
  }

  /**
   * Prune all expired sessions from memory.
   * @returns {number} Count of pruned records
   */
  pruneExpired() {
    const now = Date.now();
    let prunedCount = 0;

    for (const [key, record] of this.store.entries()) {
      if (record.expiresAtMs <= now) {
        this.store.delete(key);
        prunedCount++;
      }
    }

    return prunedCount;
  }

  /**
   * Fetch context by storage key.
   * Returns a deep clone, or null if expired or missing.
   * 
   * @param {string} key 
   * @returns {Promise<object|null>}
   */
  async get(key) {
    if (!key || typeof key !== 'string') return null;

    const record = this.store.get(key);
    if (!record) return null;

    const now = Date.now();
    if (record.expiresAtMs <= now) {
      this.store.delete(key);
      return null;
    }

    // Refresh sliding expiration if enabled
    if (this.enableSlidingExpiration) {
      const ttlSec = record.context.ttlSeconds || this.defaultTtlSeconds;
      record.expiresAtMs = now + (ttlSec * 1000);
      record.context.expiresAt = new Date(record.expiresAtMs).toISOString();
      record.context.updatedAt = new Date(now).toISOString();
    }

    return cloneContext(record.context);
  }

  /**
   * Save context to store.
   * 
   * @param {string} key - Derived storage key
   * @param {object} context - Valid ConversationContext
   * @param {number} [ttlSeconds] - Override TTL in seconds
   * @returns {Promise<boolean>}
   */
  async set(key, context, ttlSeconds) {
    if (!key || typeof key !== 'string') {
      throw new Error('InMemoryContextStore.set(): Storage key must be a non-empty string.');
    }

    const valRes = validateContextSchema(context);
    if (!valRes.isValid) {
      throw new Error(`InMemoryContextStore.set(): Invalid context schema: ${valRes.errors.join('; ')}`);
    }

    const safeTtl = Math.max(
      LIMITS.MIN_TTL_SECONDS,
      Math.min(LIMITS.MAX_TTL_SECONDS, ttlSeconds || context.ttlSeconds || this.defaultTtlSeconds)
    );

    const now = Date.now();
    const expiresAtMs = now + (safeTtl * 1000);

    const cloned = cloneContext(context);
    cloned.updatedAt = new Date(now).toISOString();
    cloned.expiresAt = new Date(expiresAtMs).toISOString();
    cloned.ttlSeconds = safeTtl;

    this.store.set(key, {
      context: cloned,
      expiresAtMs
    });

    return true;
  }

  /**
   * Delete context by key.
   * 
   * @param {string} key 
   * @returns {Promise<boolean>}
   */
  async delete(key) {
    if (!key) return false;
    return this.store.delete(key);
  }

  /**
   * Check if active context exists for key.
   * 
   * @param {string} key 
   * @returns {Promise<boolean>}
   */
  async has(key) {
    if (!key) return false;
    const record = this.store.get(key);
    if (!record) return false;
    if (record.expiresAtMs <= Date.now()) {
      this.store.delete(key);
      return false;
    }
    return true;
  }

  /**
   * Clear all sessions.
   * 
   * @returns {Promise<void>}
   */
  async clear() {
    this.store.clear();
  }

  /**
   * Return number of active (non-expired) records in store.
   * 
   * @returns {number}
   */
  size() {
    this.pruneExpired();
    return this.store.size;
  }

  /**
   * Clean up all timers and memory resources.
   */
  async dispose() {
    this.stopCleanupTimer();
    this.store.clear();
  }
}

/**
 * Interface contract for external distributed cache providers (e.g., Redis).
 * Production applications can wrap an existing Redis client using this adapter.
 */
class DistributedContextStoreAdapter extends IContextStore {
  /**
   * @param {object} client - Redis/Memcached client instance with get/setex/del/exists
   * @param {object} [options]
   */
  constructor(client, options = {}) {
    super();
    if (!client) {
      throw new Error('DistributedContextStoreAdapter requires a valid client instance.');
    }
    this.client = client;
    this.prefix = options.prefix || 'efs:nlp:ctx:';
    this.defaultTtlSeconds = options.defaultTtlSeconds || LIMITS.DEFAULT_TTL_SECONDS;
  }

  toKey(rawKey) {
    return `${this.prefix}${rawKey}`;
  }

  async get(key) {
    const rawData = await this.client.get(this.toKey(key));
    if (!rawData) return null;
    try {
      const parsed = typeof rawData === 'string' ? JSON.parse(rawData) : rawData;
      return cloneContext(parsed);
    } catch (e) {
      return null;
    }
  }

  async set(key, context, ttlSeconds) {
    const safeTtl = ttlSeconds || context.ttlSeconds || this.defaultTtlSeconds;
    const serialized = JSON.stringify(context);
    if (typeof this.client.setex === 'function') {
      await this.client.setex(this.toKey(key), safeTtl, serialized);
    } else if (typeof this.client.set === 'function') {
      await this.client.set(this.toKey(key), serialized, 'EX', safeTtl);
    }
    return true;
  }

  async delete(key) {
    await this.client.del(this.toKey(key));
    return true;
  }

  async has(key) {
    const count = await this.client.exists(this.toKey(key));
    return Boolean(count);
  }

  async clear() {
    // Requires pattern deletion or namespace clearing in Redis
    throw new Error('clear() should be performed via Redis namespace flush in production.');
  }
}

module.exports = {
  IContextStore,
  InMemoryContextStore,
  DistributedContextStoreAdapter
};

