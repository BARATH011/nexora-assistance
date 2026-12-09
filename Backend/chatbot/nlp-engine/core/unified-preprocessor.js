/**
 * Unified Multilingual Preprocessing Pipeline
 * Phase 5.5.10 Implementation
 * 
 * Provides deterministic, idempotent, and language-aware preprocessing parity across:
 * 1. Production runtime inference (index.js)
 * 2. Model training partition preparation (domain-training-pipeline.js)
 * 3. Validation and calibration evaluation
 * 4. Benchmark evaluation harnesses (domain-evaluator.js)
 * 5. Red-team adversarial testing
 * 6. Independent generalization evaluation
 */

'use strict';

const { protectEntities, restoreEntities } = require('./entity-preserver');
const { detectLanguage } = require('./language-detector');
const { normalizeTamil } = require('./tamil-normalizer');
const { normalizeTanglish } = require('./tanglish-normalizer');
const { normalizeText, cleanWhitespaceAndPunctuation } = require('./text-normalizer');

/**
 * Preprocessing contract specification and metadata.
 */
const UNIFIED_PREPROCESSING_CONTRACT = Object.freeze({
  version: '1.0.0',
  stageOrder: [
    'INPUT_SANITIZATION',
    'ENTITY_PROTECTION',
    'LANGUAGE_DETECTION',
    'LANGUAGE_SPECIFIC_NORMALIZATION',
    'ENTITY_RESTORATION',
    'TOKEN_GENERATION'
  ],
  canonicalizeTamilDefault: true,
  tanglishPhoneticMapping: true,
  idempotent: true
});

/**
 * Preprocess an incoming query into a structured preprocessed contract.
 * 
 * @param {string} query - Raw user query
 * @param {object} [options]
 * @param {boolean} [options.canonicalizeTamil=true] - Force canonical Tamil mapping for classifier parity
 * @returns {object} Preprocessed query object with language, tokens, and classifier-ready text
 */
function preprocessQuery(query, options = {}) {
  const originalQuery = typeof query === 'string' ? query : '';
  const trimmed = originalQuery.trim();

  if (!trimmed) {
    return {
      preprocessedText: '',
      detectedLanguage: 'UNKNOWN',
      maskedText: '',
      protectedEntities: [],
      tokens: [],
      originalQuery
    };
  }

  // Stage 1: Protect Entities (Codes, Amounts, Proper Names)
  const { maskedText, protectedEntities } = protectEntities(trimmed);

  // Stage 2: Detect Language on masked text to avoid name bias
  const detectedLanguage = detectLanguage(maskedText, protectedEntities);

  // Stage 3: Language-specific Normalization
  // Strict Parity Invariant: Classification pipeline always enables canonicalizeTamil: true
  const canonicalizeTamil = options.canonicalizeTamil !== undefined ? Boolean(options.canonicalizeTamil) : true;

  let normalizedMasked = '';

  switch (detectedLanguage) {
    case 'TAMIL_UNICODE':
    case 'MIXED_TAMIL_ENGLISH':
      normalizedMasked = normalizeTamil(maskedText, { canonicalize: canonicalizeTamil });
      break;

    case 'TANGLISH':
    case 'MIXED_TANGLISH_ENGLISH':
      normalizedMasked = normalizeTanglish(maskedText);
      break;

    case 'ENGLISH':
      normalizedMasked = normalizeText(maskedText);
      break;

    case 'UNKNOWN':
    default:
      normalizedMasked = cleanWhitespaceAndPunctuation(maskedText);
      break;
  }

  // Stage 4: Restore Protected Entities
  const preprocessedText = restoreEntities(normalizedMasked, protectedEntities);

  // Stage 5: Token Generation
  const tokens = preprocessedText.split(/\s+/).filter(Boolean);

  return {
    preprocessedText,
    detectedLanguage,
    maskedText,
    protectedEntities,
    tokens,
    originalQuery
  };
}

/**
 * Convenience helper returning classifier-ready preprocessed text string directly.
 * 
 * @param {string} query - Raw user query
 * @param {object} [options]
 * @returns {string} Preprocessed string ready for feature extraction & classification
 */
function preprocessTextForClassifier(query, options = {}) {
  const result = preprocessQuery(query, options);
  return result.preprocessedText;
}

module.exports = {
  preprocessQuery,
  preprocessTextForClassifier,
  UNIFIED_PREPROCESSING_CONTRACT
};

