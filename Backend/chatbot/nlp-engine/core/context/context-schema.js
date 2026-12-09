/**
 * Conversation Context Schema & State Specification
 * 
 * Defines the strongly typed, versioned conversation context state structure,
 * validation invariants, and state factory for the EFS Nexora ERP NLP Engine.
 * 
 * Strict Security Invariant:
 * Every entity stored in context strictly maintains:
 * - resolutionStatus: "UNRESOLVED"
 * - resolvedId: null
 * - candidateMatches: []
 */

const SCHEMA_VERSION = '1.0.0';

// Configurable resource ceilings (Phase 5.3.0 Blueprint Section 12)
const LIMITS = {
  DEFAULT_TTL_SECONDS: 900,       // 15 minutes
  MIN_TTL_SECONDS: 60,            // 1 minute
  MAX_TTL_SECONDS: 3600,          // 60 minutes
  MAX_RETAINED_TURNS: 5,          // 5 turns FIFO history
  MAX_CONTEXT_BYTES: 32768,       // 32 KB serialized limit
  MAX_ENTITIES: 8,                // max distinct entity items
  MAX_FILTERS: 6                  // max active filters
};

const ALLOWED_CLARIFICATION_STATUSES = [
  'NONE',
  'PENDING',
  'ANSWERED',
  'EXPIRED',
  'CANCELLED',
  'AMBIGUOUS'
];

const ALLOWED_INTENTS = [
  'GET_ACCOUNT_BALANCE',
  'GET_EMPLOYEE_SALES',
  'GET_STOCK_LEVEL',
  'OUT_OF_SCOPE',
  'UNKNOWN'
];

/**
 * Create a fresh, empty ConversationContext object.
 * 
 * @param {object} params
 * @param {string} params.sessionId - Canonical session identifier
 * @param {string} params.tenantIdHash - Cryptographic hash of tenant ID
 * @param {string} params.userIdHash - Cryptographic hash of user ID
 * @param {number} [params.ttlSeconds=900] - Time to live in seconds
 * @returns {object} Canonical ConversationContext object
 */
function createEmptyContext({ sessionId, tenantIdHash, userIdHash, ttlSeconds = LIMITS.DEFAULT_TTL_SECONDS, domainId = 'efs-erp' }) {
  const now = new Date();
  const safeTtl = Math.max(LIMITS.MIN_TTL_SECONDS, Math.min(LIMITS.MAX_TTL_SECONDS, ttlSeconds || LIMITS.DEFAULT_TTL_SECONDS));
  const expiresAt = new Date(now.getTime() + safeTtl * 1000);

  return {
    schemaVersion: SCHEMA_VERSION,
    domainId: domainId || 'efs-erp',
    sessionId: sessionId || '',
    tenantIdHash: tenantIdHash || '',
    userIdHash: userIdHash || '',
    turnId: 'turn_00',
    previousTurnId: null,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
    expiresAt: expiresAt.toISOString(),
    ttlSeconds: safeTtl,

    semanticState: {
      activeIntent: 'UNKNOWN',
      activeAction: 'UNKNOWN',
      activeMetric: 'UNKNOWN',
      activeScope: 'UNKNOWN',
      isSupported: false,

      entities: {
        customer: null,
        employee: null,
        product: null,
        warehouse: null,
        branch: null,
        vendor: null,
        company: null
      },

      temporal: {
        dateRange: null
      },

      numeric: {
        amount: null
      },

      comparison: null,
      filters: [],
      groupBy: [],
      sorting: null
    },

    clarificationState: {
      status: 'NONE',
      promptCode: null,
      missingSlot: null,
      targetSchema: null,
      initiatedTurnId: null
    },

    provenance: {
      lastTurnQuery: '',
      detectedLanguage: 'UNKNOWN',
      mergeHistory: []
    }
  };
}

/**
 * Validate the structure, types, size limits, and security invariants of a ConversationContext object.
 * 
 * @param {object} context - The context object to validate
 * @returns {{ isValid: boolean, errors: string[] }}
 */
function validateContextSchema(context, options = {}) {
  const errors = [];

  if (!context || typeof context !== 'object' || Array.isArray(context)) {
    return { isValid: false, errors: ['Context must be a non-null object.'] };
  }

  // 1. Schema Version & Identifiers
  if (context.schemaVersion !== SCHEMA_VERSION) {
    errors.push(`Invalid schemaVersion: expected '${SCHEMA_VERSION}', got '${context.schemaVersion}'`);
  }
  if (context.domainId !== undefined && (typeof context.domainId !== 'string' || context.domainId.trim() === '')) {
    errors.push('domainId must be a non-empty string if specified.');
  }
  if (!context.sessionId || typeof context.sessionId !== 'string') {
    errors.push('Missing or invalid sessionId: must be a non-empty string.');
  }
  if (!context.tenantIdHash || typeof context.tenantIdHash !== 'string') {
    errors.push('Missing or invalid tenantIdHash: must be a non-empty string.');
  }
  if (!context.userIdHash || typeof context.userIdHash !== 'string') {
    errors.push('Missing or invalid userIdHash: must be a non-empty string.');
  }
  if (!context.turnId || typeof context.turnId !== 'string') {
    errors.push('Missing or invalid turnId: must be a non-empty string.');
  }

  // 2. Timestamps & TTL
  if (!context.createdAt || isNaN(Date.parse(context.createdAt))) {
    errors.push('Invalid createdAt timestamp.');
  }
  if (!context.updatedAt || isNaN(Date.parse(context.updatedAt))) {
    errors.push('Invalid updatedAt timestamp.');
  }
  if (!context.expiresAt || isNaN(Date.parse(context.expiresAt))) {
    errors.push('Invalid expiresAt timestamp.');
  }
  if (typeof context.ttlSeconds !== 'number' || context.ttlSeconds < LIMITS.MIN_TTL_SECONDS || context.ttlSeconds > LIMITS.MAX_TTL_SECONDS) {
    errors.push(`ttlSeconds must be between ${LIMITS.MIN_TTL_SECONDS} and ${LIMITS.MAX_TTL_SECONDS}.`);
  }

  // 3. Semantic State
  const s = context.semanticState;
  if (!s || typeof s !== 'object') {
    errors.push('Missing or invalid semanticState object.');
  } else {
    let validIntents = ALLOWED_INTENTS;
    if (options && options.domainPack && options.domainPack.intents) {
      validIntents = [...Object.keys(options.domainPack.intents), 'UNKNOWN', 'OUT_OF_SCOPE'];
    } else if (context.domainId && context.domainId !== 'efs-erp') {
      try {
        const { defaultDomainRegistry } = require('../domain/domain-registry');
        const pack = defaultDomainRegistry.getDomainPack(context.domainId);
        if (pack && pack.intents) {
          validIntents = [...Object.keys(pack.intents), 'UNKNOWN', 'OUT_OF_SCOPE'];
        }
      } catch (_) {}
    }

    if (!validIntents.includes(s.activeIntent)) {
      errors.push(`Invalid activeIntent: '${s.activeIntent}'.`);
    }
    if (typeof s.isSupported !== 'boolean') {
      errors.push('semanticState.isSupported must be a boolean.');
    }

    // 4. Strict Entity Security Invariants
    const entities = s.entities || {};
    let entityCount = 0;
    for (const [key, ent] of Object.entries(entities)) {
      if (ent) {
        entityCount++;
        if (ent.resolutionStatus !== 'UNRESOLVED') {
          errors.push(`Security violation: Entity '${key}' resolutionStatus must be strictly 'UNRESOLVED', got '${ent.resolutionStatus}'.`);
        }
        if (ent.resolvedId !== null && ent.resolvedId !== undefined) {
          errors.push(`Security violation: Entity '${key}' resolvedId must be strictly null, got '${ent.resolvedId}'.`);
        }
        if (!Array.isArray(ent.candidateMatches) || ent.candidateMatches.length > 0) {
          errors.push(`Security violation: Entity '${key}' candidateMatches must be empty array in this phase.`);
        }
      }
    }
    if (entityCount > LIMITS.MAX_ENTITIES) {
      errors.push(`Entity count exceeds maximum allowed (${LIMITS.MAX_ENTITIES}).`);
    }

    // Filters limit
    if (Array.isArray(s.filters) && s.filters.length > LIMITS.MAX_FILTERS) {
      errors.push(`Filter count exceeds maximum allowed (${LIMITS.MAX_FILTERS}).`);
    }
  }

  // 5. Clarification State
  const c = context.clarificationState;
  if (!c || typeof c !== 'object') {
    errors.push('Missing or invalid clarificationState object.');
  } else if (!ALLOWED_CLARIFICATION_STATUSES.includes(c.status)) {
    errors.push(`Invalid clarification status: '${c.status}'.`);
  }

  // 6. Provenance & Merge History limits
  const p = context.provenance;
  if (p && Array.isArray(p.mergeHistory) && p.mergeHistory.length > LIMITS.MAX_RETAINED_TURNS) {
    errors.push(`mergeHistory exceeds maximum allowed turns (${LIMITS.MAX_RETAINED_TURNS}).`);
  }

  // 7. Byte Size Limit
  try {
    const bytes = Buffer.byteLength(JSON.stringify(context), 'utf8');
    if (bytes > LIMITS.MAX_CONTEXT_BYTES) {
      errors.push(`Context serialized size (${bytes} bytes) exceeds limit of ${LIMITS.MAX_CONTEXT_BYTES} bytes.`);
    }
  } catch (err) {
    errors.push(`Failed to serialize context: ${err.message}`);
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Create a deep, immutable clone of a ConversationContext object.
 * 
 * @param {object} context 
 * @returns {object} Cloned context
 */
function cloneContext(context) {
  if (!context) return null;
  return JSON.parse(JSON.stringify(context));
}

module.exports = {
  SCHEMA_VERSION,
  LIMITS,
  ALLOWED_CLARIFICATION_STATUSES,
  ALLOWED_INTENTS,
  createEmptyContext,
  validateContextSchema,
  cloneContext
};

