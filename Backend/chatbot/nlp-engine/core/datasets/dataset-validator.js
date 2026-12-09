/**
 * Domain Dataset Validator
 * Phase 5.5.2 Implementation
 * 
 * Strict validation of JSONL dataset records against domain pack schemas,
 * language taxonomies, entity invariants, and confidentiality guardrails.
 */

'use strict';

const {
  MANDATORY_RECORD_FIELDS,
  SUPPORTED_DATASET_LANGUAGES,
  REVIEW_STATUSES
} = require('./dataset-contract');

// Patterns for preventing confidential production data in datasets
const CONFIDENTIAL_PATTERNS = [
  /\b(?:\d{4}[-\s]?){3}\d{4}\b/, // Credit card numbers
  /\b\d{4}\s\d{4}\s\d{4}\b/,     // Aadhaar numbers
  /\bpassword\s*[:=]\s*\S+/i,    // Passwords
  /\b(?:SELECT\s+.+\s+FROM|INSERT\s+INTO|DROP\s+TABLE|DELETE\s+FROM|UPDATE\s+\w+\s+SET)\b/i // SQL queries
];

/**
 * Validate a single dataset record against a target domain pack.
 * 
 * @param {object} record 
 * @param {object} domainPack 
 * @throws {Error} Descriptive error with specific code on violation
 * @returns {boolean} True if valid
 */
function validateDatasetRecord(record, domainPack) {
  if (!record || typeof record !== 'object') {
    const err = new Error('Dataset record must be a non-null object');
    err.code = 'ERR_RECORD_MALFORMED';
    throw err;
  }

  if (!domainPack || typeof domainPack.id !== 'string') {
    const err = new Error('DomainPack with valid id is required for validation');
    err.code = 'ERR_INVALID_DOMAIN_PACK';
    throw err;
  }

  // 1. Mandatory Fields Check
  for (const field of MANDATORY_RECORD_FIELDS) {
    if (typeof record[field] !== 'string' || record[field].trim().length === 0) {
      const err = new Error(`Record missing mandatory string field: ${field}`);
      err.code = field.endsWith('FamilyId') ? 'ERR_MISSING_FAMILY_ID' : 'ERR_RECORD_MALFORMED';
      err.field = field;
      throw err;
    }
  }

  // 2. Strict Domain ID Match
  if (record.domainId !== domainPack.id) {
    const err = new Error(
      `Domain mismatch: Record domainId '${record.domainId}' does not match domain pack '${domainPack.id}'`
    );
    err.code = 'ERR_DOMAIN_MISMATCH';
    err.recordDomainId = record.domainId;
    err.expectedDomainId = domainPack.id;
    throw err;
  }

  // 3. Intent Existence in Domain Pack
  const allowedIntents = domainPack.intents ? Object.keys(domainPack.intents) : [];
  if (!allowedIntents.includes(record.intent)) {
    const err = new Error(
      `Intent '${record.intent}' is not declared in domain pack '${domainPack.id}'. Allowed: [${allowedIntents.join(', ')}]`
    );
    err.code = 'ERR_INTENT_NOT_IN_DOMAIN';
    err.intent = record.intent;
    err.allowedIntents = allowedIntents;
    throw err;
  }

  // 4. Language Taxonomy Validation
  if (!SUPPORTED_DATASET_LANGUAGES.includes(record.language)) {
    const err = new Error(
      `Language '${record.language}' is not in supported engine taxonomy: [${SUPPORTED_DATASET_LANGUAGES.join(', ')}]`
    );
    err.code = 'ERR_LANGUAGE_UNSUPPORTED';
    throw err;
  }

  if (Array.isArray(domainPack.supportedLanguages) && !domainPack.supportedLanguages.includes(record.language)) {
    const err = new Error(
      `Language '${record.language}' is not supported by domain pack '${domainPack.id}'. Supported: [${domainPack.supportedLanguages.join(', ')}]`
    );
    err.code = 'ERR_LANGUAGE_UNSUPPORTED';
    throw err;
  }

  // 5. Review Status Check
  if (!Object.values(REVIEW_STATUSES).includes(record.reviewStatus)) {
    const err = new Error(
      `Invalid reviewStatus '${record.reviewStatus}'. Must be one of: [${Object.values(REVIEW_STATUSES).join(', ')}]`
    );
    err.code = 'ERR_INVALID_REVIEW_STATUS';
    throw err;
  }

  // 6. Entities Annotations Invariant
  if (record.entities) {
    if (!Array.isArray(record.entities)) {
      const err = new Error('Record entities must be an array');
      err.code = 'ERR_RECORD_MALFORMED';
      throw err;
    }

    for (const ent of record.entities) {
      if (!ent || typeof ent !== 'object' || typeof ent.entityType !== 'string' || typeof ent.value !== 'string') {
        const err = new Error('Entity annotation must contain entityType and value strings');
        err.code = 'ERR_RECORD_MALFORMED';
        throw err;
      }

      // Security invariant: Entity annotations must NEVER contain database primary keys or resolution status
      if (ent.resolvedId !== undefined || ent.resolutionStatus === 'RESOLVED') {
        const err = new Error('Entity annotation contains forbidden resolved database state');
        err.code = 'ERR_ENTITY_SECURITY_VIOLATION';
        throw err;
      }
    }
  }

  // 7. Confidential Production Data Check
  const queryText = record.query;
  for (const pattern of CONFIDENTIAL_PATTERNS) {
    if (pattern.test(queryText)) {
      const err = new Error('Record query violates confidentiality guardrails (contains sensitive pattern or raw SQL)');
      err.code = 'ERR_CONFIDENTIAL_DATA_DETECTED';
      throw err;
    }
  }

  return true;
}

/**
 * Validate an entire collection of records against a domain pack.
 * 
 * @param {Array<object>} records 
 * @param {object} domainPack 
 * @returns {{ isValid: boolean, recordCount: number, errors: Array<object> }}
 */
function validateDatasetRecords(records, domainPack) {
  if (!Array.isArray(records)) {
    return {
      isValid: false,
      recordCount: 0,
      errors: [{ code: 'ERR_RECORD_MALFORMED', message: 'Records must be an array' }]
    };
  }

  const errors = [];
  for (let idx = 0; idx < records.length; idx++) {
    const rec = records[idx];
    try {
      validateDatasetRecord(rec, domainPack);
    } catch (err) {
      errors.push({
        lineIndex: idx + 1,
        recordId: rec && rec.recordId ? rec.recordId : `index_${idx}`,
        code: err.code || 'ERR_VALIDATION_FAILED',
        message: err.message
      });
    }
  }

  return {
    isValid: errors.length === 0,
    recordCount: records.length,
    errors
  };
}

module.exports = {
  validateDatasetRecord,
  validateDatasetRecords,
  CONFIDENTIAL_PATTERNS
};

