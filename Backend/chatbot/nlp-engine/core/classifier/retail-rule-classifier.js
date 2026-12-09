/**
 * Retail Deterministic Rule Classifier Adapter
 * Phase 5.5.1 Implementation
 * 
 * Implements a bounded, deterministic rule-based classifier adapter for Sample Retail POS.
 * Serves as the explicit fallback until a trained Retail ML model artifact exists.
 * Strictly enforces domain isolation: rejects prediction requests for non-Retail domains.
 */

'use strict';

const { IDomainClassifier, CLASSIFIER_TYPES, CLASSIFICATION_STATUS, createClassificationResult } = require('./classifier-contract');

const RETAIL_CLASSES = Object.freeze([
  'CHECK_PRICE',
  'GET_CUSTOMER_LOYALTY',
  'CHECK_INVENTORY',
  'GET_STORE_SALES',
  'GET_CUSTOMER_ORDER',
  'OUT_OF_SCOPE'
]);

class RetailRuleClassifierAdapter extends IDomainClassifier {
  /**
   * @param {object} [options]
   * @param {string} [options.domainId]
   * @param {string} [options.classifierId]
   * @param {string} [options.modelVersion]
   * @param {string[]} [options.classes]
   */
  constructor(options = {}) {
    super({
      domainId: options.domainId || 'retail-pos',
      classifierId: options.classifierId || 'retail-deterministic-rules',
      classifierType: CLASSIFIER_TYPES.RULE_BASED,
      modelVersion: options.modelVersion || '1.0.0-rules',
      classes: options.classes || RETAIL_CLASSES
    });
  }

  /**
   * Predict intent using bounded declarative keyword rules.
   * 
   * @param {string} normalizedText 
   * @param {object} [context]
   * @returns {object} Normalized classification result
   */
  predict(normalizedText, context = {}) {
    // Domain isolation invariant: reject prediction if requested for foreign domain
    if (context.domainId && context.domainId !== this.domainId) {
      const err = new Error(`Domain classifier mismatch: RetailRuleClassifierAdapter cannot process domain '${context.domainId}'`);
      err.code = 'ERR_DOMAIN_CLASSIFIER_MISMATCH';
      throw err;
    }

    const qLower = (typeof normalizedText === 'string' ? normalizedText : '').toLowerCase();
    const matches = [];

    // Rule 1: CHECK_PRICE
    if (/\b(?:price|cost|rate|how\s+much\s+is|check\s+price)\b/i.test(qLower)) {
      matches.push({ intent: 'CHECK_PRICE', score: 0.95 });
    }

    // Rule 2: GET_CUSTOMER_LOYALTY
    if (/\b(?:loyalty|points|reward|club\s+member|member\s+points)\b/i.test(qLower)) {
      matches.push({ intent: 'GET_CUSTOMER_LOYALTY', score: 0.95 });
    }

    // Rule 3: CHECK_INVENTORY
    if (/\b(?:stock|inventory|availability|on\s+shelf|quantity\s+available)\b/i.test(qLower)) {
      matches.push({ intent: 'CHECK_INVENTORY', score: 0.95 });
    }

    // Rule 4: GET_STORE_SALES
    if (
      /\b(?:store\s+sales|register\s+sales|counter\s+sales|outlet\s+sales)\b/i.test(qLower) ||
      (/\b(?:sales|revenue|turnover)\b/i.test(qLower) && /\b(?:store|outlet|shop|register|counter|STR-\d+)\b/i.test(qLower))
    ) {
      matches.push({ intent: 'GET_STORE_SALES', score: 0.95 });
    }

    // Rule 5: GET_CUSTOMER_ORDER
    if (/\b(?:order|receipt|pickup\s+order)\b/i.test(qLower)) {
      matches.push({ intent: 'GET_CUSTOMER_ORDER', score: 0.95 });
    }

    let topIntent = 'OUT_OF_SCOPE';
    let status = CLASSIFICATION_STATUS.CONFIDENT;
    let confidence = 0.90;
    let rawConfidence = 0.90;
    let secondBestIntent = null;
    let margin = 0.90;
    let needsClarification = false;
    let alternatives = [{ intent: 'OUT_OF_SCOPE', score: 0.90 }];

    if (matches.length === 1) {
      topIntent = matches[0].intent;
      confidence = matches[0].score;
      rawConfidence = matches[0].score;
      secondBestIntent = 'OUT_OF_SCOPE';
      alternatives = [
        { intent: topIntent, score: confidence },
        { intent: 'OUT_OF_SCOPE', score: 0.05 }
      ];
    } else if (matches.length > 1) {
      // Conflict between multiple retail rules
      topIntent = matches[0].intent;
      secondBestIntent = matches[1].intent;
      confidence = matches[0].score;
      rawConfidence = matches[0].score;
      margin = 0.0;
      status = CLASSIFICATION_STATUS.AMBIGUOUS;
      needsClarification = true;
      alternatives = matches.map(m => ({ intent: m.intent, score: m.score }));
    }

    // Build synthetic probability distribution over all retail classes
    const probabilities = this.classes.map(cls => {
      if (cls === topIntent) return { intent: cls, score: confidence };
      if (cls === secondBestIntent) return { intent: cls, score: Number((1.0 - confidence).toFixed(2)) };
      return { intent: cls, score: 0.01 };
    }).sort((a, b) => b.score - a.score);

    return createClassificationResult({
      domainId: this.domainId,
      classifierId: this.classifierId,
      classifierType: this.classifierType,
      modelVersion: this.modelVersion,
      intent: topIntent,
      confidence: confidence,
      rawConfidence: rawConfidence,
      calibratedConfidence: confidence,
      topIntent: topIntent,
      secondBestIntent: secondBestIntent,
      margin: margin,
      classificationStatus: status,
      alternatives: alternatives,
      needsClarification: needsClarification,
      isFallback: true,
      matchStrength: confidence,
      probabilities: probabilities
    });
  }
}

module.exports = {
  RetailRuleClassifierAdapter,
  RETAIL_CLASSES
};

