/**
 * Multi-Turn Conversation Context Manager & Orchestrator
 * 
 * High-level coordinator that manages:
 * 1. Cryptographic HMAC session-key derivation with tenant & user isolation.
 * 2. Deterministic follow-up categorization.
 * 3. AST and context state merging.
 * 4. Double-gate validation with atomic rollback on failure.
 * 5. Complete isolation from live databases and production execution.
 */

const crypto = require('crypto');
const { InMemoryContextStore } = require('./context-store');
const { resolveFollowUpCategory, CATEGORIES } = require('./context-resolver');
const { mergeContextAndAst } = require('./context-merger');
const { validateMergedState } = require('./context-validator');
const { LIMITS } = require('./context-schema');

/**
 * Derive an isolated, collision-resistant storage key.
 * Format: HMAC-SHA256(serverSecret, v1:<len>:<tenantId>:<len>:<userId>:<len>:<clientSessionId>)
 * 
 * @param {string} serverSecret - Server-side secret key (minimum 16 chars)
 * @param {string} tenantId - Authenticated tenant identifier
 * @param {string} userId - Authenticated user identifier
 * @param {string} clientSessionId - Ephemeral client session ID
 * @returns {string} Hex-encoded derived storage key
 */
function deriveSessionKey(serverSecret, tenantId, userId, clientSessionId, domainId = null) {
  if (!serverSecret || typeof serverSecret !== 'string' || serverSecret.length < 16) {
    throw new Error('deriveSessionKey: serverSecret must be a non-empty string with at least 16 characters.');
  }
  if (!tenantId || typeof tenantId !== 'string') {
    throw new Error('deriveSessionKey: tenantId must be a non-empty string.');
  }
  if (!userId || typeof userId !== 'string') {
    throw new Error('deriveSessionKey: userId must be a non-empty string.');
  }
  if (!clientSessionId || typeof clientSessionId !== 'string') {
    throw new Error('deriveSessionKey: clientSessionId must be a non-empty string.');
  }

  // Canonical serialization avoiding concatenation collisions
  let payload = `v1:${tenantId.length}:${tenantId}:${userId.length}:${userId}:${clientSessionId.length}:${clientSessionId}`;
  if (domainId && typeof domainId === 'string') {
    payload += `:${domainId.length}:${domainId}`;
  }
  const hmac = crypto.createHmac('sha256', serverSecret);
  hmac.update(payload, 'utf8');
  return `ctx_key_${hmac.digest('hex')}`;
}

/**
 * Hash identifier for inclusion in context metadata (non-reversible).
 */
function hashIdentifier(serverSecret, identifier) {
  const hmac = crypto.createHmac('sha256', serverSecret);
  hmac.update(identifier, 'utf8');
  return hmac.digest('hex').substring(0, 16);
}

class ContextManager {
  /**
   * @param {object} options
   * @param {string} options.serverSecret - Server secret for HMAC derivation
   * @param {object} [options.store] - Context store instance (defaults to InMemoryContextStore)
   * @param {number} [options.defaultTtlSeconds=900] - Default TTL in seconds
   * @param {function} [options.processQueryFn] - Reference to index.js processQuery function
   */
  constructor(options = {}) {
    if (!options.serverSecret || typeof options.serverSecret !== 'string' || options.serverSecret.length < 16) {
      throw new Error('ContextManager requires options.serverSecret (minimum 16 characters).');
    }
    this.serverSecret = options.serverSecret;
    this.defaultTtlSeconds = options.defaultTtlSeconds || (options.store && options.store.defaultTtlSeconds) || LIMITS.DEFAULT_TTL_SECONDS;
    this.store = options.store || new InMemoryContextStore({
      defaultTtlSeconds: this.defaultTtlSeconds
    });
    this.processQueryFn = options.processQueryFn || require('../../index').processQuery;
  }

  /**
   * Process a query turn within an isolated conversation context.
   * 
   * @param {string} query - The user query string
   * @param {object} identity - Authenticated identity metadata
   * @param {string} identity.tenantId - Tenant ID
   * @param {string} identity.userId - User ID
   * @param {string} identity.clientSessionId - Ephemeral client session ID
   * @param {object} [options] - Additional query options
   * @returns {Promise<object>} Augmented processQuery result with merged AST and context
   */
  async processTurn(query, identity, options = {}) {
    // 1. Identity validation
    if (!identity || typeof identity !== 'object') {
      throw new Error('ContextManager.processTurn: identity metadata object is required.');
    }
    const { tenantId, userId, clientSessionId } = identity;
    const activeDomainId = identity.domainId || options.domainId || (options.domainPack && options.domainPack.id) || null;
    const storageKey = deriveSessionKey(this.serverSecret, tenantId, userId, clientSessionId, activeDomainId);

    let queryOptions = { ...options };
    if (!queryOptions.domainPack && activeDomainId) {
      try {
        const { defaultDomainRegistry } = require('../domain/domain-registry');
        const pack = defaultDomainRegistry.getDomainPack(activeDomainId);
        if (pack) {
          queryOptions.domainPack = pack;
        }
      } catch (_) {}
    }

    // 2. Load active context from store
    let priorContext = await this.store.get(storageKey);

    // Domain Boundary Guard: Verify prior context does not belong to a different domain
    if (priorContext && priorContext.domainId && activeDomainId && priorContext.domainId !== activeDomainId) {
      // Cross-domain context boundary isolation: do not reuse context from another domain
      priorContext = null;
    }

    // 3. Process current turn query statelessly through standard NLP pipeline
    const currentTurnResult = this.processQueryFn(query, queryOptions);

    // 4. Categorize follow-up query against prior context
    const resolution = resolveFollowUpCategory(currentTurnResult, priorContext);

    // 5. Merge AST and context state
    const { mergedContext, mergedAst } = mergeContextAndAst(priorContext, currentTurnResult, resolution);

    // Populate metadata hashes on new contexts
    if (!mergedContext.tenantIdHash) {
      mergedContext.tenantIdHash = `ten_${hashIdentifier(this.serverSecret, tenantId)}`;
    }
    if (!mergedContext.userIdHash) {
      mergedContext.userIdHash = `usr_${hashIdentifier(this.serverSecret, userId)}`;
    }
    if (!mergedContext.sessionId) {
      mergedContext.sessionId = `ctx_${hashIdentifier(this.serverSecret, clientSessionId)}`;
    }
    mergedContext.domainId = activeDomainId || (priorContext && priorContext.domainId) || 'efs-erp';
    mergedContext.ttlSeconds = this.defaultTtlSeconds;

    // 6. Double-Gate Validation with Atomic Rollback Gating
    const validation = validateMergedState(mergedAst, mergedContext, queryOptions);

    if (validation.isValid) {
      // Gate passed: commit updated context to storage
      await this.store.set(storageKey, mergedContext, this.defaultTtlSeconds);
      mergedAst.validation = validation.slotValidationResult;

      return {
        ...currentTurnResult,
        intent: mergedAst.intent,
        ast: mergedAst,
        context: {
          sessionId: mergedContext.sessionId,
          turnId: mergedContext.turnId,
          previousTurnId: mergedContext.previousTurnId,
          domainId: mergedContext.domainId,
          category: resolution.category,
          categoryDetails: resolution.details,
          isContextMerged: resolution.category !== CATEGORIES.NEW_QUERY,
          clarificationStatus: mergedContext.clarificationState.status
        }
      };
    } else {
      // Gate failed: atomic rollback (do NOT save mergedContext)
      // If prior context exists, keep it in store untouched
      const rollbackErrors = [
        ...validation.astErrors,
        ...validation.slotErrors,
        ...validation.contextErrors
      ];

      return {
        ...currentTurnResult,
        context: {
          sessionId: priorContext ? priorContext.sessionId : null,
          turnId: priorContext ? priorContext.turnId : null,
          domainId: priorContext ? priorContext.domainId : (activeDomainId || 'efs-erp'),
          category: resolution.category,
          isContextMerged: false,
          rollbackOccurred: true,
          validationErrors: rollbackErrors
        }
      };
    }
  }

  /**
   * Clear an active conversation session.
   * 
   * @param {object} identity - Authenticated identity
   * @returns {Promise<boolean>}
   */
  async clearSession(identity) {
    if (!identity) return false;
    const { tenantId, userId, clientSessionId } = identity;
    const storageKey = deriveSessionKey(this.serverSecret, tenantId, userId, clientSessionId, identity.domainId);
    return this.store.delete(storageKey);
  }

  /**
   * Fetch current context state for inspection.
   * 
   * @param {object} identity 
   * @returns {Promise<object|null>}
   */
  async getSessionContext(identity) {
    if (!identity) return null;
    const { tenantId, userId, clientSessionId } = identity;
    const storageKey = deriveSessionKey(this.serverSecret, tenantId, userId, clientSessionId, identity.domainId);
    return this.store.get(storageKey);
  }

  /**
   * Dispose store and resources.
   */
  async dispose() {
    if (this.store && typeof this.store.dispose === 'function') {
      await this.store.dispose();
    }
  }
}

module.exports = {
  deriveSessionKey,
  ContextManager
};
