/**
 * Domain Pack Contract Specification & Limits
 * 
 * Defines the formal specification, property types, and resource bounds
 * for pluggable ERP Domain Packs in the EFS Nexora Multilingual NLP Engine.
 * 
 * Reference: Phase 5.4.0 Reusable ERP Domain Packs Architecture Blueprint
 */

const CONTRACT_VERSION = '1.0.0';

const DOMAIN_LIMITS = {
  MAX_DOMAIN_ID_LENGTH: 64,
  MAX_DISPLAY_NAME_LENGTH: 128,
  MAX_DESCRIPTION_LENGTH: 512,
  MAX_PACK_BYTES: 262144, // 256 KB max serialized config size
  MAX_ENTITY_TYPES: 50,
  MAX_INTENTS: 50,
  MAX_SLOTS_PER_INTENT: 20,
  MAX_KEYWORDS_PER_ENTITY: 200,
  MAX_GUARDWORDS: 500,
  MAX_PREFIXES_PER_ENTITY: 20
};

const DOMAIN_ID_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SEMVER_REGEX = /^\d+\.\d+\.\d+(?:-[a-zA-Z0-9.-]+)?$/;

const SUPPORTED_LANGUAGES = [
  'ENGLISH',
  'TAMIL_UNICODE',
  'TANGLISH',
  'MIXED_TANGLISH_ENGLISH',
  'MIXED_TAMIL_ENGLISH'
];

const STANDARD_PRIMITIVE_SLOTS = [
  'date',
  'dateRange',
  'amount',
  'comparison'
];

module.exports = {
  CONTRACT_VERSION,
  DOMAIN_LIMITS,
  DOMAIN_ID_REGEX,
  SEMVER_REGEX,
  SUPPORTED_LANGUAGES,
  STANDARD_PRIMITIVE_SLOTS
};

