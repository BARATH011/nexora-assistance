/**
 * Integration Validator for Multilingual NLP Engine
 * Phase 5.5.22 Implementation
 * 
 * Enforces strict input validation, security boundaries, and AST integrity invariants.
 */

'use strict';

const {
  QUERY_CONSTRAINTS,
  ALLOWED_DOMAINS,
  SUPPORTED_INTENTS,
  ALLOWED_MODEL_VERSIONS,
  ALLOWED_EXPERIMENTAL_MODEL_VERSIONS
} = require('./integration-contract');
const { ERROR_CODES, IntegrationError } = require('./integration-errors');

/**
 * Validate incoming natural language query string
 * @param {*} query - Raw input from caller
 */
function validateQuery(query) {
  if (query === null || query === undefined) {
    throw new IntegrationError(
      ERROR_CODES.ERR_EMPTY_QUERY,
      'Query input cannot be null or undefined.'
    );
  }

  if (typeof query !== 'string') {
    throw new IntegrationError(
      ERROR_CODES.ERR_INVALID_REQUEST,
      `Query input must be a string, received ${typeof query}.`
    );
  }

  const trimmed = query.trim();
  if (trimmed.length < QUERY_CONSTRAINTS.MIN_LENGTH) {
    throw new IntegrationError(
      ERROR_CODES.ERR_EMPTY_QUERY,
      'Query string cannot be empty or pure whitespace.'
    );
  }

  if (trimmed.length > QUERY_CONSTRAINTS.MAX_LENGTH) {
    throw new IntegrationError(
      ERROR_CODES.ERR_OVERSIZED_QUERY,
      `Query exceeds maximum allowed length of ${QUERY_CONSTRAINTS.MAX_LENGTH} characters (length: ${trimmed.length}).`
    );
  }

  return trimmed;
}

/**
 * Validate trusted server-side context and reject unauthorized overrides
 * @param {object} trustedContext - Server-side authenticated request context
 * @param {object} [clientOptions] - Client-supplied options to inspect for spoofing
 */
function validateTrustedContext(trustedContext, clientOptions = {}) {
  // 1. Guard against client-supplied tenant or permission spoofing in options
  if (clientOptions && typeof clientOptions === 'object') {
    if ('tenant' in clientOptions || 'tenantId' in clientOptions || 'database' in clientOptions) {
      throw new IntegrationError(
        ERROR_CODES.ERR_TENANT_SECURITY_VIOLATION,
        'Security Violation: Client input attempted to supply or override tenant identity.'
      );
    }
    if ('permissions' in clientOptions || 'roles' in clientOptions || 'isSuperUser' in clientOptions) {
      throw new IntegrationError(
        ERROR_CODES.ERR_PERMISSION_SECURITY_VIOLATION,
        'Security Violation: Client input attempted to supply or override authorization permissions.'
      );
    }
  }

  // 2. Validate trusted context object if provided
  if (trustedContext !== null && trustedContext !== undefined) {
    if (typeof trustedContext !== 'object' || Array.isArray(trustedContext)) {
      throw new IntegrationError(
        ERROR_CODES.ERR_INVALID_REQUEST,
        'Trusted context must be a valid object.'
      );
    }
  }

  return true;
}

/**
 * Validate server-side domain identifier
 * @param {string} domainId - Target domain
 */
function validateDomainId(domainId) {
  if (!domainId || typeof domainId !== 'string') {
    throw new IntegrationError(
      ERROR_CODES.ERR_INVALID_DOMAIN_CONTEXT,
      'Domain identifier is required and must be a string.'
    );
  }

  const clean = domainId.trim().toLowerCase();
  if (!ALLOWED_DOMAINS.includes(clean)) {
    throw new IntegrationError(
      ERROR_CODES.ERR_INVALID_DOMAIN_CONTEXT,
      `Unauthorized or unknown domain identifier: "${domainId}". Whitelisted domains: [${ALLOWED_DOMAINS.join(', ')}].`
    );
  }

  return clean;
}

/**
 * Validate model version selection
 * @param {string} modelVersion 
 * @param {boolean} [allowExperimental=false] - Whether experimental non-production models are permitted
 */
function validateModelVersion(modelVersion, allowExperimental = false) {
  if (!modelVersion || typeof modelVersion !== 'string') {
    return '1.1.0'; // Default safe production baseline
  }

  const clean = modelVersion.trim();
  if (allowExperimental && ALLOWED_EXPERIMENTAL_MODEL_VERSIONS.includes(clean)) {
    return clean;
  }

  if (!ALLOWED_MODEL_VERSIONS.includes(clean)) {
    throw new IntegrationError(
      ERROR_CODES.ERR_MODEL_UNAVAILABLE,
      `Requested model version "${clean}" is not approved or available in production registry.`
    );
  }

  return clean;
}

/**
 * Enforce strict AST invariants and verify unresolved entity security states
 * @param {object} ast - Abstract Syntax Tree produced by ast-builder
 */
function validateIntegrationAst(ast) {
  if (!ast || typeof ast !== 'object') {
    throw new IntegrationError(
      ERROR_CODES.ERR_INVALID_AST,
      'AST output must be a valid non-null object.'
    );
  }

  if (!ast.schemaVersion || !ast.queryId || !ast.intent) {
    throw new IntegrationError(
      ERROR_CODES.ERR_INVALID_AST,
      'AST missing mandatory header fields (schemaVersion, queryId, intent).'
    );
  }

  if (!SUPPORTED_INTENTS.includes(ast.intent)) {
    throw new IntegrationError(
      ERROR_CODES.ERR_INVALID_AST,
      `AST contains unrecognized intent: "${ast.intent}".`
    );
  }

  // Enforce entity security invariants
  if (ast.entities && typeof ast.entities === 'object') {
    for (const [key, ent] of Object.entries(ast.entities)) {
      if (ent) {
        if (ent.resolutionStatus !== 'UNRESOLVED') {
          throw new IntegrationError(
            ERROR_CODES.ERR_ENTITY_SECURITY_VIOLATION,
            `Entity security invariant violation: Entity "${key}" has invalid resolutionStatus "${ent.resolutionStatus}". Expected "UNRESOLVED".`
          );
        }
        if (ent.resolvedId !== null && ent.resolvedId !== undefined) {
          throw new IntegrationError(
            ERROR_CODES.ERR_ENTITY_SECURITY_VIOLATION,
            `Entity security invariant violation: Entity "${key}" contains pre-resolved ID (${ent.resolvedId}). Resolved IDs strictly forbidden at interpretation layer.`
          );
        }
      }
    }
  }

  return true;
}

module.exports = {
  validateQuery,
  validateTrustedContext,
  validateDomainId,
  validateModelVersion,
  validateIntegrationAst
};

