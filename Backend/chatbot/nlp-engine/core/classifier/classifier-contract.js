/**
 * Multi-Domain Classifier Contract & Interfaces
 * Phase 5.5.1 Implementation
 * 
 * Defines:
 * 1. CLASSIFIER_TYPES enumeration (TRAINED_MODEL, RULE_BASED).
 * 2. CLASSIFICATION_STATUS enumeration.
 * 3. IDomainClassifier base interface / contract.
 * 4. validateClassifierContract verification helper.
 * 5. createClassificationResult normalized result contract.
 */

'use strict';

/**
 * Classifier Type Enumeration
 */
const CLASSIFIER_TYPES = Object.freeze({
  TRAINED_MODEL: 'TRAINED_MODEL',
  RULE_BASED: 'RULE_BASED'
});

/**
 * Classification Status Enumeration
 */
const CLASSIFICATION_STATUS = Object.freeze({
  CONFIDENT: 'CONFIDENT',
  AMBIGUOUS: 'AMBIGUOUS',
  LOW_CONFIDENCE: 'LOW_CONFIDENCE',
  OUT_OF_SCOPE: 'OUT_OF_SCOPE',
  UNKNOWN: 'UNKNOWN'
});

/**
 * Base IDomainClassifier Interface Specification
 */
class IDomainClassifier {
  /**
   * @param {object} params
   * @param {string} params.domainId - Domain identifier this classifier is bound to
   * @param {string} params.classifierId - Unique identifier of this classifier implementation
   * @param {string} params.classifierType - TRAINED_MODEL or RULE_BASED
   * @param {string} params.modelVersion - Semantic version or rule identifier of the model
   * @param {string[]} params.classes - Array of supported intent class names
   */
  constructor({ domainId, classifierId, classifierType, modelVersion, classes } = {}) {
    this.domainId = domainId;
    this.classifierId = classifierId;
    this.classifierType = classifierType;
    this.modelVersion = modelVersion;
    this.classes = Array.isArray(classes) ? Object.freeze([...classes]) : Object.freeze([]);
  }

  /**
   * Predict intent for normalized query text
   * @param {string} normalizedText 
   * @param {object} [context] 
   * @returns {object} Normalized classification result
   */
  predict(normalizedText, context = {}) {
    throw new Error(`predict() must be implemented by subclass ${this.constructor.name}`);
  }
}

/**
 * Validates that an object conforms to the IDomainClassifier contract.
 * @param {any} classifier 
 * @throws {Error} ERR_INVALID_CLASSIFIER_CONTRACT if contract is violated
 */
function validateClassifierContract(classifier) {
  if (!classifier || typeof classifier !== 'object') {
    const err = new Error('Classifier must be a non-null object implementing IDomainClassifier');
    err.code = 'ERR_INVALID_CLASSIFIER_CONTRACT';
    throw err;
  }

  if (typeof classifier.domainId !== 'string' || classifier.domainId.trim().length === 0) {
    const err = new Error('Classifier domainId must be a non-empty string');
    err.code = 'ERR_INVALID_CLASSIFIER_CONTRACT';
    throw err;
  }

  if (typeof classifier.classifierId !== 'string' || classifier.classifierId.trim().length === 0) {
    const err = new Error('Classifier classifierId must be a non-empty string');
    err.code = 'ERR_INVALID_CLASSIFIER_CONTRACT';
    throw err;
  }

  if (!Object.values(CLASSIFIER_TYPES).includes(classifier.classifierType)) {
    const err = new Error(`Classifier classifierType must be one of: ${Object.values(CLASSIFIER_TYPES).join(', ')}`);
    err.code = 'ERR_INVALID_CLASSIFIER_CONTRACT';
    throw err;
  }

  if (typeof classifier.modelVersion !== 'string' || classifier.modelVersion.trim().length === 0) {
    const err = new Error('Classifier modelVersion must be a non-empty string');
    err.code = 'ERR_INVALID_CLASSIFIER_CONTRACT';
    throw err;
  }

  if (!Array.isArray(classifier.classes) || classifier.classes.length === 0) {
    const err = new Error('Classifier classes must be a non-empty array of strings');
    err.code = 'ERR_INVALID_CLASSIFIER_CONTRACT';
    throw err;
  }

  for (const cls of classifier.classes) {
    if (typeof cls !== 'string' || cls.trim().length === 0) {
      const err = new Error(`Classifier class item must be a non-empty string, found: ${cls}`);
      err.code = 'ERR_INVALID_CLASSIFIER_CONTRACT';
      throw err;
    }
  }

  if (typeof classifier.predict !== 'function') {
    const err = new Error('Classifier must implement a predict(normalizedText, context) function');
    err.code = 'ERR_INVALID_CLASSIFIER_CONTRACT';
    throw err;
  }

  return true;
}

/**
 * Factory for creating a normalized classification result.
 * Strictly distinguishes between trained model probabilities and rule-based fallback match strengths.
 * 
 * @param {object} params
 * @returns {object} Normalized classification result
 */
function createClassificationResult(params) {
  const {
    domainId,
    classifierId,
    classifierType,
    modelVersion,
    intent,
    confidence,
    rawConfidence,
    calibratedConfidence,
    topIntent,
    secondBestIntent = null,
    margin = 0,
    classificationStatus = CLASSIFICATION_STATUS.CONFIDENT,
    alternatives = [],
    needsClarification = false,
    isFallback = false,
    matchStrength = null,
    probabilities = []
  } = params || {};

  return Object.freeze({
    domainId: domainId || 'unknown',
    classifierId: classifierId || 'unknown',
    classifierType: classifierType || CLASSIFIER_TYPES.RULE_BASED,
    modelVersion: modelVersion || '0.0.0',
    intent: intent || 'UNKNOWN',
    confidence: typeof confidence === 'number' ? confidence : 0,
    rawConfidence: typeof rawConfidence === 'number' ? rawConfidence : (confidence || 0),
    calibratedConfidence: typeof calibratedConfidence === 'number' ? calibratedConfidence : (confidence || 0),
    topIntent: topIntent || intent || 'UNKNOWN',
    secondBestIntent: secondBestIntent,
    margin: typeof margin === 'number' ? margin : 0,
    classificationStatus: classificationStatus,
    alternatives: Array.isArray(alternatives) ? alternatives : [],
    needsClarification: Boolean(needsClarification),
    isFallback: Boolean(isFallback),
    matchStrength: matchStrength !== null && typeof matchStrength === 'number' ? matchStrength : null,
    probabilities: Array.isArray(probabilities) ? probabilities : []
  });
}

module.exports = {
  CLASSIFIER_TYPES,
  CLASSIFICATION_STATUS,
  IDomainClassifier,
  validateClassifierContract,
  createClassificationResult
};

