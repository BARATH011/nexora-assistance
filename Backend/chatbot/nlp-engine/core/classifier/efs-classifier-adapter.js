/**
 * EFS Trained Classifier Adapter
 * Phase 5.5.1 Implementation
 * 
 * Adapts the trained Multinomial Logistic Regression model (models/intent-model.json)
 * to the generic IDomainClassifier interface.
 * Strictly enforces domain isolation: rejects prediction requests for non-EFS domains.
 */

'use strict';

const fs = require('fs');
const path = require('path');
const { IDomainClassifier, CLASSIFIER_TYPES, createClassificationResult } = require('./classifier-contract');
const { IntentClassifier } = require('../intent-classifier');
const { evaluateConfidence } = require('../confidence-manager');

const DEFAULT_MODEL_PATH = path.join(__dirname, '../../models/intent-model.json');

class EfsClassifierAdapter extends IDomainClassifier {
  /**
   * @param {object} [options]
   * @param {string} [options.modelPath]
   * @param {object} [options.modelData]
   */
  constructor(options = {}) {
    const modelPath = options.modelPath || DEFAULT_MODEL_PATH;
    let modelData = options.modelData;

    if (!modelData) {
      if (!fs.existsSync(modelPath)) {
        const err = new Error(`EFS intent model file not found at: ${modelPath}`);
        err.code = 'ERR_DOMAIN_MODEL_MISSING';
        throw err;
      }
      modelData = JSON.parse(fs.readFileSync(modelPath, 'utf8'));
    }

    const version = modelData.version || '1.1.0';
    const classes = modelData.classes || [
      'GET_ACCOUNT_BALANCE',
      'GET_EMPLOYEE_SALES',
      'GET_STOCK_LEVEL',
      'OUT_OF_SCOPE'
    ];

    super({
      domainId: 'efs-erp',
      classifierId: 'efs-trained-logistic',
      classifierType: CLASSIFIER_TYPES.TRAINED_MODEL,
      modelVersion: version,
      classes: classes
    });

    this.modelPath = modelPath;
    this.datasetChecksum = modelData.datasetChecksum || null;
    this.boundaryHardening = options.enableBoundaryHardening ?? (
      modelData.boundaryHardening === true ||
      (typeof modelData.version === 'string' && modelData.version.startsWith('1.4'))
    );
    this.innerClassifier = IntentClassifier.fromJSON(modelData);
  }

  /**
   * Predict intent for normalized text within the EFS domain.
   * 
   * @param {string} normalizedText 
   * @param {object} [context]
   * @returns {object} Normalized classification result
   */
  predict(normalizedText, context = {}) {
    // Domain isolation invariant: reject prediction if requested for foreign domain
    if (context.domainId && context.domainId !== 'efs-erp') {
      const err = new Error(`Domain classifier mismatch: EfsClassifierAdapter cannot process domain '${context.domainId}'`);
      err.code = 'ERR_DOMAIN_CLASSIFIER_MISMATCH';
      throw err;
    }

    const originalQuery = context.originalQuery || normalizedText || '';
    const textToClassify = typeof normalizedText === 'string' ? normalizedText : '';

    const prediction = this.innerClassifier.predict(textToClassify);
    const hardening = context.enableBoundaryHardening !== undefined
      ? Boolean(context.enableBoundaryHardening)
      : this.boundaryHardening;
    const confRes = evaluateConfidence(prediction, originalQuery, {
      enableBoundaryHardening: hardening,
      isExpandedModel: this.classes.length > 4
    });

    return createClassificationResult({
      domainId: this.domainId,
      classifierId: this.classifierId,
      classifierType: this.classifierType,
      modelVersion: this.modelVersion,
      intent: confRes.intent,
      confidence: confRes.confidence,
      rawConfidence: confRes.rawConfidence,
      calibratedConfidence: confRes.calibratedConfidence,
      topIntent: confRes.topIntent,
      secondBestIntent: confRes.secondBestIntent,
      margin: confRes.margin,
      classificationStatus: confRes.classificationStatus,
      alternatives: confRes.alternatives,
      needsClarification: confRes.needsClarification,
      isFallback: false,
      matchStrength: null,
      probabilities: prediction.classProbabilities
    });
  }
}

module.exports = {
  EfsClassifierAdapter,
  DEFAULT_MODEL_PATH
};

