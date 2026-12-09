/**
 * Multilingual NLP Engine - Public API
 * 
 * Main entry point for Language Detection, Entity Preservation, Normalization,
 * and Intent Classification.
 * Operates 100% in-process, synchronously, without database access or external LLM dependencies.
 */

const fs = require('fs');
const path = require('path');
const { protectEntities, restoreEntities } = require('./core/entity-preserver');
const { detectLanguage } = require('./core/language-detector');
const { normalizeText, cleanWhitespaceAndPunctuation } = require('./core/text-normalizer');
const { normalizeTamil } = require('./core/tamil-normalizer');
const { normalizeTanglish } = require('./core/tanglish-normalizer');
const { IntentClassifier } = require('./core/intent-classifier');
const { evaluateConfidence } = require('./core/confidence-manager');
const { extractEntities } = require('./core/entity-extractor');
const { resolveDateSlot } = require('./core/date-slot-resolver');
const { resolveAmountSlot } = require('./core/amount-slot-resolver');
const { extractComparison } = require('./core/comparison-extractor');
const { resolveSlots } = require('./core/slot-resolver');
const { buildAst, validateAst } = require('./core/ast-builder');
const { validateSlots } = require('./core/slot-validator');
const { INTENT_SLOT_SCHEMAS, ACTION_SCOPE_COMPATIBILITY_MATRIX, getSchema, getCompatibility } = require('./core/intent-slot-schemas');
const { ContextManager, deriveSessionKey } = require('./core/context/context-manager');
const { InMemoryContextStore, DistributedContextStoreAdapter } = require('./core/context/context-store');
const { createEmptyContext, validateContextSchema, cloneContext, LIMITS: CONTEXT_LIMITS } = require('./core/context/context-schema');
const { resolveFollowUpCategory, CATEGORIES: CONTEXT_CATEGORIES } = require('./core/context/context-resolver');
const { mergeContextAndAst, createUnresolvedEntity } = require('./core/context/context-merger');
const { validateMergedState } = require('./core/context/context-validator');
const { DomainRegistry, defaultDomainRegistry } = require('./core/domain/domain-registry');
const { validateDomainPack } = require('./core/domain/domain-pack-validator');
const { resolveAuthorizedDomain } = require('./core/domain/domain-resolver');
const { EFS_DOMAIN_PACK } = require('./domain-packs/efs-compatibility-pack');
const { IDomainClassifier, CLASSIFIER_TYPES, CLASSIFICATION_STATUS, validateClassifierContract, createClassificationResult } = require('./core/classifier/classifier-contract');
const { DomainModelRegistry, defaultModelRegistry } = require('./core/classifier/model-registry');
const { EfsClassifierAdapter } = require('./core/classifier/efs-classifier-adapter');
const { RetailRuleClassifierAdapter } = require('./core/classifier/retail-rule-classifier');
const {
  DATASET_SCHEMA_VERSION,
  REVIEW_STATUSES,
  DATASET_SOURCES,
  SUPPORTED_DATASET_LANGUAGES,
  MANDATORY_RECORD_FIELDS,
  createDatasetRecord
} = require('./core/datasets/dataset-contract');
const { validateDatasetRecord, validateDatasetRecords, CONFIDENTIAL_PATTERNS } = require('./core/datasets/dataset-validator');
const { DatasetRegistry, defaultDatasetRegistry } = require('./core/datasets/dataset-registry');
const { extractTemplate, UNIVERSAL_DATE_PATTERNS } = require('./core/datasets/template-normalizer');
const { detectDuplicates, jaccardSimilarity } = require('./core/datasets/duplicate-detector');
const { groupedSplit } = require('./core/datasets/grouped-splitter');
const { DEFAULT_TRAINING_CONFIG, createTrainingConfig } = require('./training/domain-training-config');
const { generateDatasetQualityReport } = require('./core/datasets/dataset-reporter');

// Register default EFS domain pack into the singleton registry
if (!defaultDomainRegistry.hasDomainPack(EFS_DOMAIN_PACK.id)) {
  defaultDomainRegistry.registerDomainPack(EFS_DOMAIN_PACK);
}

const MODEL_PATH = path.join(__dirname, 'models/intent-model.json');

// Lazy-loaded cached classifier instance
let cachedClassifier = null;

function getClassifier() {
  if (cachedClassifier) return cachedClassifier;
  if (fs.existsSync(MODEL_PATH)) {
    try {
      const data = JSON.parse(fs.readFileSync(MODEL_PATH, 'utf8'));
      cachedClassifier = IntentClassifier.fromJSON(data);
    } catch (err) {
      console.warn('[NLP Engine] Warning: Failed to load intent model:', err.message);
    }
  }
  return cachedClassifier;
}

/**
 * Process a natural language query through the multilingual normalization, classification,
 * entity extraction, and slot resolution pipeline.
 * 
 * @param {string} query - Raw input question or command
 * @param {object} [options] - Optional processing flags
 * @param {boolean} [options.canonicalizeTamil=false] - If true, converts Tamil words to canonical tokens in normalizedQuery
 * @param {boolean} [options.classify=true] - If true, attaches intent classification results
 * @param {Date|string} [options.refDate=new Date()] - Explicit reference date for slot resolution
 * @returns {{
 *   originalQuery: string,
 *   detectedLanguage: 'ENGLISH' | 'TAMIL_UNICODE' | 'TANGLISH' | 'MIXED_TANGLISH_ENGLISH' | 'MIXED_TAMIL_ENGLISH' | 'UNKNOWN',
 *   normalizedQuery: string,
 *   protectedEntities: Array<{ placeholder: string, value: string, type: string }>,
 *   tokens: string[],
 *   isValid: boolean,
 *   intent?: string,
 *   confidence?: number,
 *   alternatives?: Array<{ intent: string, score: number }>,
 *   needsClarification?: boolean,
 *   entities?: {
 *     customer: object|null,
 *     employee: object|null,
 *     product: object|null,
 *     warehouse: object|null,
 *     branch: object|null
 *   },
 *   slots?: {
 *     date: object|null,
 *     amount: object|null,
 *     comparison: object|null
 *   },
 *   error?: string
 * }}
 */
function processQuery(query, options = {}) {
  const shouldClassify = options.classify !== false;

  // Domain Resolution & Enforcement
  let activeDomainPack = null;
  let isExplicitDomain = false;

  if (options.trustedContext) {
    isExplicitDomain = true;
    const authRes = resolveAuthorizedDomain({
      trustedContext: options.trustedContext,
      clientSuppliedDomainId: options.clientSuppliedDomainId,
      registry: options.registry || defaultDomainRegistry
    });
    activeDomainPack = authRes.domainPack;
  } else if (options.domainId) {
    isExplicitDomain = true;
    const reg = options.registry || defaultDomainRegistry;
    if (!reg.hasDomainPack(options.domainId)) {
      const err = new Error(`ERR_DOMAIN_NOT_FOUND: Domain "${options.domainId}" is not registered in the Domain Registry.`);
      err.code = 'ERR_DOMAIN_NOT_FOUND';
      throw err;
    }
    activeDomainPack = reg.getDomainPack(options.domainId);
  } else if (options.domainPack) {
    isExplicitDomain = true;
    activeDomainPack = options.domainPack;
    const validation = validateDomainPack(activeDomainPack);
    if (!validation.isValid) {
      const err = new Error(`ERR_DOMAIN_PACK_INVALID: Domain pack "${activeDomainPack?.id}" is invalid: ${validation.errors.join('; ')}`);
      err.code = 'ERR_DOMAIN_PACK_INVALID';
      err.validationErrors = validation.errors;
      throw err;
    }
  } else if (options.strictDomain) {
    const err = new Error('ERR_DOMAIN_CONTEXT_REQUIRED: Strict domain-aware execution requires trusted domain context.');
    err.code = 'ERR_DOMAIN_CONTEXT_REQUIRED';
    throw err;
  } else {
    // Legacy compatibility mode: preserve exact legacy execution when domain-pack options are omitted
    activeDomainPack = null;
  }

  const effectiveOptions = activeDomainPack ? {
    ...options,
    domainPack: activeDomainPack
  } : { ...options };

  const emptyEntities = {
    customer: null,
    employee: null,
    product: null,
    warehouse: null,
    branch: null
  };
  const emptySlots = {
    date: null,
    amount: null,
    comparison: null
  };

  // 1. Input Validation
  if (query === null || query === undefined) {
    const errRes = {
      originalQuery: '',
      detectedLanguage: 'UNKNOWN',
      normalizedQuery: '',
      protectedEntities: [],
      tokens: [],
      isValid: false,
      intent: 'UNKNOWN',
      confidence: 0,
      alternatives: [],
      needsClarification: false,
      entities: emptyEntities,
      slots: emptySlots,
      error: 'Query cannot be null or undefined.',
      domainId: activeDomainPack ? activeDomainPack.id : 'efs-erp',
      executionMode: isExplicitDomain ? 'DOMAIN_AWARE' : 'LEGACY_COMPATIBILITY'
    };
    errRes.ast = buildAst(errRes, effectiveOptions);
    return errRes;
  }

  if (typeof query !== 'string') {
    const errRes = {
      originalQuery: String(query),
      detectedLanguage: 'UNKNOWN',
      normalizedQuery: '',
      protectedEntities: [],
      tokens: [],
      isValid: false,
      intent: 'UNKNOWN',
      confidence: 0,
      alternatives: [],
      needsClarification: false,
      entities: emptyEntities,
      slots: emptySlots,
      error: 'Query must be a string.',
      domainId: activeDomainPack ? activeDomainPack.id : 'efs-erp',
      executionMode: isExplicitDomain ? 'DOMAIN_AWARE' : 'LEGACY_COMPATIBILITY'
    };
    errRes.ast = buildAst(errRes, effectiveOptions);
    return errRes;
  }

  const trimmed = query.trim();
  if (trimmed.length === 0) {
    const errRes = {
      originalQuery: query,
      detectedLanguage: 'UNKNOWN',
      normalizedQuery: '',
      protectedEntities: [],
      tokens: [],
      isValid: false,
      intent: 'UNKNOWN',
      confidence: 0,
      alternatives: [],
      needsClarification: false,
      entities: emptyEntities,
      slots: emptySlots,
      error: 'Query is empty.',
      domainId: activeDomainPack ? activeDomainPack.id : 'efs-erp',
      executionMode: isExplicitDomain ? 'DOMAIN_AWARE' : 'LEGACY_COMPATIBILITY'
    };
    errRes.ast = buildAst(errRes, effectiveOptions);
    return errRes;
  }

  // 2. Protect Entities (Codes, Amounts, Proper Names)
  const { maskedText, protectedEntities } = protectEntities(trimmed);

  // 3. Detect Language
  const detectedLanguage = detectLanguage(maskedText, protectedEntities);

  // 4. Language-specific Normalization on masked text
  let normalizedMasked = '';

  switch (detectedLanguage) {
    case 'TAMIL_UNICODE':
    case 'MIXED_TAMIL_ENGLISH':
      normalizedMasked = normalizeTamil(maskedText, {
        canonicalize: Boolean(options.canonicalizeTamil)
      });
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

  // 5. Restore Protected Entities
  const normalizedQuery = restoreEntities(normalizedMasked, protectedEntities);

  // 6. Token Generation
  const tokens = normalizedQuery.split(/\s+/).filter(Boolean);

  // 7. Intent Classification (if enabled and model is loaded)
  let intent = 'UNKNOWN';
  let confidence = 0;
  let rawConfidence = 0;
  let calibratedConfidence = 0;
  let topIntent = 'UNKNOWN';
  let secondBestIntent = null;
  let margin = 0;
  let classificationStatus = 'UNKNOWN';
  let alternatives = [];
  let needsClarification = false;

  if (shouldClassify) {
    const pack = activeDomainPack || EFS_DOMAIN_PACK;

    // For classification feature extraction, if Tamil, use canonical Tamil tokens
    let textForClassifier = normalizedQuery;
    if (detectedLanguage === 'TAMIL_UNICODE' || detectedLanguage === 'MIXED_TAMIL_ENGLISH') {
      const canonicalTamilMasked = normalizeTamil(maskedText, { canonicalize: true });
      textForClassifier = restoreEntities(canonicalTamilMasked, protectedEntities);
    }

    try {
      const registry = options.modelRegistry || defaultModelRegistry;
      const classifier = options.classifier || registry.resolveClassifier(pack, { modelVersion: options.modelVersion });
      if (classifier) {
        const result = classifier.predict(textForClassifier, {
          domainId: pack.id,
          originalQuery: query,
          detectedLanguage,
          normalizedQuery
        });

        intent = result.intent;
        confidence = result.confidence;
        rawConfidence = result.rawConfidence;
        calibratedConfidence = result.calibratedConfidence;
        topIntent = result.topIntent;
        secondBestIntent = result.secondBestIntent;
        margin = result.margin;
        classificationStatus = result.classificationStatus;
        alternatives = result.alternatives;
        needsClarification = result.needsClarification;
      }
    } catch (err) {
      if (pack.fallbackPolicy === 'FAIL_CLOSED') {
        throw err;
      }
      intent = 'OUT_OF_SCOPE';
      confidence = 0.90;
      rawConfidence = 0.90;
      calibratedConfidence = 0.90;
      topIntent = 'OUT_OF_SCOPE';
      classificationStatus = 'CONFIDENT';
    }

    // Strict Domain Intent Boundary Enforcement:
    // Predictions outside the active domain's intents must NEVER be interpreted as valid intents
    // Note: AMBIGUOUS and UNKNOWN are meta-classification states, preserved for clarification workflows
    if (pack && pack.intents) {
      const allowedIntents = Object.keys(pack.intents);
      if (!allowedIntents.includes(intent) && intent !== 'UNKNOWN' && intent !== 'AMBIGUOUS') {
        intent = 'OUT_OF_SCOPE';
        confidence = 0.90;
        rawConfidence = 0.90;
        calibratedConfidence = 0.90;
        topIntent = 'OUT_OF_SCOPE';
        classificationStatus = 'CONFIDENT';
        alternatives = [{ intent: 'OUT_OF_SCOPE', score: 0.90 }];
      }
    }
  }

  // 8. Slot & Entity Resolution (Phase 4)
  const slotData = resolveSlots(query, {
    refDate: options.refDate,
    detectedLanguage,
    intent,
    needsClarification,
    domainPack: activeDomainPack
  });

  const result = {
    originalQuery: query,
    detectedLanguage,
    normalizedQuery,
    protectedEntities: protectedEntities.map(e => ({
      value: e.value,
      type: e.type,
      placeholder: e.placeholder
    })),
    tokens,
    isValid: true,
    intent,
    confidence,
    rawConfidence,
    calibratedConfidence,
    topIntent,
    secondBestIntent,
    margin,
    classificationStatus,
    alternatives,
    needsClarification: slotData.needsClarification,
    entities: slotData.entities,
    slots: slotData.slots,
    domainId: activeDomainPack ? activeDomainPack.id : 'efs-erp',
    executionMode: isExplicitDomain ? 'DOMAIN_AWARE' : 'LEGACY_COMPATIBILITY'
  };

  // 9. Build Strongly Typed Abstract Syntax Tree (Phase 5.1)
  result.ast = buildAst(result, effectiveOptions);

  return result;
}

/**
 * Convenience function to classify intent directly.
 */
function classifyIntent(query, options = {}) {
  return processQuery(query, { ...options, classify: true });
}

/**
 * Explicit domain-aware query processing interface.
 * Resolves and validates the active domain pack strictly from trusted server-side context.
 * 
 * @param {string} query - Raw user query
 * @param {object} domainContext - Trusted server-side context or registered domain specification
 * @param {object} [domainContext.trustedContext] - Verified server-side tenant context
 * @param {string} [domainContext.clientSuppliedDomainId] - Untrusted client hint (strictly whitelist-checked)
 * @param {string} [domainContext.domainId] - Explicit registered domain ID
 * @param {DomainRegistry} [domainContext.registry] - Optional domain registry override
 * @param {object} [options] - Additional processing options
 * @returns {object} Full NLP result
 */
function processDomainQuery(query, domainContext = {}, options = {}) {
  if (!domainContext || typeof domainContext !== 'object') {
    const err = new Error('ERR_DOMAIN_CONTEXT_REQUIRED: processDomainQuery requires a trusted domain context object.');
    err.code = 'ERR_DOMAIN_CONTEXT_REQUIRED';
    throw err;
  }

  if (!domainContext.trustedContext && !domainContext.domainId) {
    const err = new Error('ERR_DOMAIN_CONTEXT_REQUIRED: Must provide either trustedContext or domainId.');
    err.code = 'ERR_DOMAIN_CONTEXT_REQUIRED';
    throw err;
  }

  const reg = domainContext.registry || defaultDomainRegistry;
  let resolvedDomainPack = null;

  if (domainContext.trustedContext) {
    const authRes = resolveAuthorizedDomain({
      trustedContext: domainContext.trustedContext,
      clientSuppliedDomainId: domainContext.clientSuppliedDomainId,
      registry: reg
    });
    resolvedDomainPack = authRes.domainPack;
  } else if (domainContext.domainId) {
    if (!reg.hasDomainPack(domainContext.domainId)) {
      const err = new Error(`ERR_DOMAIN_NOT_FOUND: Domain "${domainContext.domainId}" is not registered in the Domain Registry.`);
      err.code = 'ERR_DOMAIN_NOT_FOUND';
      throw err;
    }
    resolvedDomainPack = reg.getDomainPack(domainContext.domainId);
  }

  const v = validateDomainPack(resolvedDomainPack);
  if (!v.isValid) {
    const err = new Error(`ERR_DOMAIN_PACK_INVALID: Domain pack "${resolvedDomainPack?.id}" is invalid: ${v.errors.join('; ')}`);
    err.code = 'ERR_DOMAIN_PACK_INVALID';
    err.validationErrors = v.errors;
    throw err;
  }

  return processQuery(query, {
    ...options,
    domainPack: resolvedDomainPack,
    strictDomain: true,
    executionMode: 'DOMAIN_AWARE'
  });
}

module.exports = {
  processQuery,
  processDomainQuery,
  classifyIntent,
  detectLanguage,
  normalizeText,
  normalizeTamil,
  normalizeTanglish,
  protectEntities,
  restoreEntities,
  getClassifier,
  extractEntities,
  resolveDateSlot,
  resolveAmountSlot,
  extractComparison,
  resolveSlots,
  buildAst,
  validateAst,
  validateSlots,
  INTENT_SLOT_SCHEMAS,
  ACTION_SCOPE_COMPATIBILITY_MATRIX,
  getSchema,
  getCompatibility,
  ContextManager,
  deriveSessionKey,
  InMemoryContextStore,
  DistributedContextStoreAdapter,
  createEmptyContext,
  validateContextSchema,
  cloneContext,
  CONTEXT_LIMITS,
  resolveFollowUpCategory,
  CONTEXT_CATEGORIES,
  mergeContextAndAst,
  createUnresolvedEntity,
  validateMergedState,
  DomainRegistry,
  defaultDomainRegistry,
  validateDomainPack,
  resolveAuthorizedDomain,
  EFS_DOMAIN_PACK,
  IDomainClassifier,
  CLASSIFIER_TYPES,
  CLASSIFICATION_STATUS,
  validateClassifierContract,
  createClassificationResult,
  DomainModelRegistry,
  defaultModelRegistry,
  EfsClassifierAdapter,
  RetailRuleClassifierAdapter,
  DATASET_SCHEMA_VERSION,
  REVIEW_STATUSES,
  DATASET_SOURCES,
  SUPPORTED_DATASET_LANGUAGES,
  MANDATORY_RECORD_FIELDS,
  createDatasetRecord,
  validateDatasetRecord,
  validateDatasetRecords,
  CONFIDENTIAL_PATTERNS,
  DatasetRegistry,
  defaultDatasetRegistry,
  extractTemplate,
  UNIVERSAL_DATE_PATTERNS,
  detectDuplicates,
  jaccardSimilarity,
  groupedSplit,
  DEFAULT_TRAINING_CONFIG,
  createTrainingConfig,
  get trainDomainModel() { return require('./training/domain-training-pipeline').trainDomainModel; },
  get EFS_PRODUCTION_MODEL_PATH() { return require('./training/domain-training-pipeline').EFS_PRODUCTION_MODEL_PATH; },
  get evaluateCalibration() { return require('./training/calibration-evaluator').evaluateCalibration; },
  get evaluateDomainClassifier() { return require('./training/domain-evaluator').evaluateDomainClassifier; },
  generateDatasetQualityReport,
  preprocessQuery: require('./core/unified-preprocessor').preprocessQuery,
  preprocessTextForClassifier: require('./core/unified-preprocessor').preprocessTextForClassifier,
  UNIFIED_PREPROCESSING_CONTRACT: require('./core/unified-preprocessor').UNIFIED_PREPROCESSING_CONTRACT
};
