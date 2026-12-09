/**
 * Domain Dataset Contract & Schema Specification
 * Phase 5.5.2 Implementation
 * 
 * Defines standard JSONL dataset record contract, enumerations,
 * and immutable record creation utilities.
 */

'use strict';

const DATASET_SCHEMA_VERSION = '1.0.0';

const REVIEW_STATUSES = Object.freeze({
  VERIFIED: 'VERIFIED',
  REVIEW_PENDING: 'REVIEW_PENDING',
  REJECTED: 'REJECTED'
});

const DATASET_SOURCES = Object.freeze({
  HUMAN_VERIFIED: 'HUMAN_VERIFIED',
  SYNTHETIC_GENERATOR: 'SYNTHETIC_GENERATOR',
  RED_TEAM: 'RED_TEAM'
});

const SUPPORTED_DATASET_LANGUAGES = Object.freeze([
  'ENGLISH',
  'TAMIL_UNICODE',
  'TANGLISH',
  'MIXED_TANGLISH_ENGLISH',
  'MIXED_TAMIL_ENGLISH'
]);

const MANDATORY_RECORD_FIELDS = Object.freeze([
  'recordId',
  'domainId',
  'query',
  'language',
  'intent',
  'queryFamilyId',
  'templateFamilyId',
  'reviewStatus'
]);

/**
 * Creates a normalized, immutable dataset record.
 * 
 * @param {object} params
 * @returns {object} Frozen dataset record
 */
function createDatasetRecord(params) {
  const {
    recordId,
    domainId,
    query,
    language,
    intent,
    queryFamilyId,
    templateFamilyId,
    entities = [],
    expectedSlots = {},
    expectedScope = null,
    source = DATASET_SOURCES.HUMAN_VERIFIED,
    reviewStatus = REVIEW_STATUSES.VERIFIED
  } = params || {};

  return Object.freeze({
    recordId: typeof recordId === 'string' ? recordId.trim() : '',
    domainId: typeof domainId === 'string' ? domainId.trim() : '',
    query: typeof query === 'string' ? query.trim() : '',
    language: typeof language === 'string' ? language.trim() : '',
    intent: typeof intent === 'string' ? intent.trim() : '',
    queryFamilyId: typeof queryFamilyId === 'string' ? queryFamilyId.trim() : '',
    templateFamilyId: typeof templateFamilyId === 'string' ? templateFamilyId.trim() : '',
    entities: Array.isArray(entities) ? Object.freeze(entities.map(e => Object.freeze({ ...e }))) : Object.freeze([]),
    expectedSlots: expectedSlots && typeof expectedSlots === 'object' ? Object.freeze({ ...expectedSlots }) : Object.freeze({}),
    expectedScope: typeof expectedScope === 'string' ? expectedScope.trim() : null,
    source: typeof source === 'string' ? source.trim() : DATASET_SOURCES.HUMAN_VERIFIED,
    reviewStatus: typeof reviewStatus === 'string' ? reviewStatus.trim() : REVIEW_STATUSES.VERIFIED
  });
}

module.exports = {
  DATASET_SCHEMA_VERSION,
  REVIEW_STATUSES,
  DATASET_SOURCES,
  SUPPORTED_DATASET_LANGUAGES,
  MANDATORY_RECORD_FIELDS,
  createDatasetRecord
};

