/**
 * Domain Model Registry
 * Phase 5.5.1 Implementation
 * 
 * Manages domain-aware classifier lifecycle:
 * 1. Safe registration and contract validation.
 * 2. Request-scoped model resolution and lookup.
 * 3. Domain and class compatibility verification.
 * 4. Composite key cache isolation: Map<`${domainId}:${modelVersion}`, IDomainClassifier>.
 * 5. Strict rejection of cross-domain classifier reuse or contamination.
 */

'use strict';

const fs = require('fs');
const path = require('path');
const { IDomainClassifier, CLASSIFIER_TYPES, validateClassifierContract } = require('./classifier-contract');
const { EfsClassifierAdapter, DEFAULT_MODEL_PATH: EFS_DEFAULT_MODEL_PATH } = require('./efs-classifier-adapter');
const { RetailRuleClassifierAdapter } = require('./retail-rule-classifier');

class DomainModelRegistry {
  constructor() {
    /**
     * Internal classifier cache: Map<`${domainId}:${modelVersion}`, IDomainClassifier>
     * @private
     */
    this._cache = new Map();
  }

  /**
   * Register a classifier into the registry.
   * 
   * @param {IDomainClassifier} classifier 
   * @returns {string} Cache key under which the classifier was registered
   */
  registerClassifier(classifier) {
    validateClassifierContract(classifier);

    const cacheKey = `${classifier.domainId}:${classifier.modelVersion}`;
    this._cache.set(cacheKey, classifier);
    return cacheKey;
  }

  /**
   * Check if a classifier is registered for a domain and optional version.
   * 
   * @param {string} domainId 
   * @param {string} [modelVersion] 
   * @returns {boolean}
   */
  hasClassifier(domainId, modelVersion) {
    if (!domainId || typeof domainId !== 'string') return false;

    if (modelVersion) {
      return this._cache.has(`${domainId}:${modelVersion}`);
    }

    for (const key of this._cache.keys()) {
      if (key.startsWith(`${domainId}:`)) {
        return true;
      }
    }
    return false;
  }

  /**
   * Retrieve a registered classifier by domain and optional version.
   * 
   * @param {string} domainId 
   * @param {string} [modelVersion] 
   * @returns {IDomainClassifier|null}
   */
  getClassifier(domainId, modelVersion) {
    if (!domainId || typeof domainId !== 'string') return null;

    if (modelVersion) {
      return this._cache.get(`${domainId}:${modelVersion}`) || null;
    }

    for (const [key, classifier] of this._cache.entries()) {
      if (key.startsWith(`${domainId}:`)) {
        return classifier;
      }
    }
    return null;
  }

  /**
   * Validate that a classifier is compatible with a target domain pack.
   * 
   * @param {object} domainPack 
   * @param {IDomainClassifier} classifier 
   * @throws {Error} ERR_DOMAIN_MODEL_MISMATCH or ERR_MODEL_CLASS_MISMATCH
   */
  validateCompatibility(domainPack, classifier) {
    if (!domainPack || typeof domainPack.id !== 'string') {
      const err = new Error('Invalid domain pack: domainPack.id is required');
      err.code = 'ERR_INVALID_DOMAIN_PACK';
      throw err;
    }

    // 1. Strict Domain Identifier Match
    if (classifier.domainId !== domainPack.id) {
      const err = new Error(
        `Domain mismatch: Classifier for '${classifier.domainId}' cannot be used for domain '${domainPack.id}'`
      );
      err.code = 'ERR_DOMAIN_MODEL_MISMATCH';
      throw err;
    }

    // 2. Class List Validation if declared on domain pack modelArtifact
    if (domainPack.modelArtifact && Array.isArray(domainPack.modelArtifact.classes)) {
      const declaredClasses = [...domainPack.modelArtifact.classes].sort();
      const classifierClasses = [...classifier.classes].sort();

      const isExactMatch = declaredClasses.length === classifierClasses.length &&
        declaredClasses.every((cls, idx) => cls === classifierClasses[idx]);

      if (!isExactMatch) {
        const err = new Error(
          `Class mismatch: Domain pack '${domainPack.id}' declared classes [${declaredClasses.join(', ')}] ` +
          `do not match classifier classes [${classifierClasses.join(', ')}]`
        );
        err.code = 'ERR_MODEL_CLASS_MISMATCH';
        throw err;
      }
    }
    return true;
  }

  /**
   * Resolve and return a suitable classifier for a domain pack.
   * Leverages request-scoped cache by `${domainId}:${modelVersion}`.
   * 
   * @param {object} domainPack 
   * @param {object} [options]
   * @returns {IDomainClassifier}
   */
  resolveClassifier(domainPack, options = {}) {
    if (!domainPack || typeof domainPack !== 'object' || !domainPack.id) {
      const err = new Error('Invalid domain pack provided to resolveClassifier');
      err.code = 'ERR_INVALID_DOMAIN_PACK';
      throw err;
    }

    const domainId = domainPack.id;
    const requestedVersion = options.modelVersion || (domainPack.modelArtifact && domainPack.modelArtifact.version);

    // 1. Check cache first
    const existing = this.getClassifier(domainId, requestedVersion);
    if (existing) {
      this.validateCompatibility(domainPack, existing);
      return existing;
    }

    // 2. Specialized Resolution for EFS Nexora ERP
    if (domainId === 'efs-erp') {
      const modelPath = (domainPack.modelArtifact && domainPack.modelArtifact.path) || EFS_DEFAULT_MODEL_PATH;
      const adapter = new EfsClassifierAdapter({ modelPath });
      this.validateCompatibility(domainPack, adapter);
      this.registerClassifier(adapter);
      return adapter;
    }

    // 3. Specialized Resolution for Sample Retail POS
    if (domainId === 'retail-pos') {
      let modelPath = domainPack.modelArtifact && domainPack.modelArtifact.path;
      if (modelPath && !path.isAbsolute(modelPath)) {
        modelPath = path.join(__dirname, '../../', modelPath);
      }

      // If a trained model file exists on disk, we would load it.
      // Retail POS currently does not have a trained model file on disk:
      if (modelPath && fs.existsSync(modelPath)) {
        try {
          const modelData = JSON.parse(fs.readFileSync(modelPath, 'utf8'));
          // In future phases, instantiate trained retail adapter
        } catch (_) {}
      }

      // Safe deterministic fallback to RetailRuleClassifierAdapter
      const ruleAdapter = new RetailRuleClassifierAdapter();
      this.validateCompatibility(domainPack, ruleAdapter);
      this.registerClassifier(ruleAdapter);
      return ruleAdapter;
    }

    // 4. Generic Domain Pack Resolution
    if (domainPack.modelArtifact && domainPack.modelArtifact.path) {
      let resolvedPath = domainPack.modelArtifact.path;
      if (!path.isAbsolute(resolvedPath)) {
        resolvedPath = path.join(__dirname, '../../', resolvedPath);
      }

      if (fs.existsSync(resolvedPath)) {
        const modelData = JSON.parse(fs.readFileSync(resolvedPath, 'utf8'));
        const genericAdapter = new IDomainClassifier({
          domainId: domainId,
          classifierId: `${domainId}-trained-model`,
          classifierType: CLASSIFIER_TYPES.TRAINED_MODEL,
          modelVersion: modelData.version || '1.0.0',
          classes: modelData.classes || Object.keys(domainPack.intents || {})
        });
        this.validateCompatibility(domainPack, genericAdapter);
        this.registerClassifier(genericAdapter);
        return genericAdapter;
      }
    }

    // 5. Fallback Policy Handling
    if (domainPack.fallbackPolicy === 'FAIL_CLOSED') {
      const err = new Error(`Domain model missing for '${domainId}' and fallback policy is FAIL_CLOSED`);
      err.code = 'ERR_DOMAIN_MODEL_MISSING';
      throw err;
    }

    // Default safe fallback classifier
    const fallbackClasses = domainPack.intents ? Object.keys(domainPack.intents) : ['OUT_OF_SCOPE'];
    const fallbackClassifier = new RetailRuleClassifierAdapter({
      domainId: domainId,
      classifierId: `${domainId}-default-fallback`,
      modelVersion: '1.0.0-fallback',
      classes: fallbackClasses
    });

    this.registerClassifier(fallbackClassifier);
    return fallbackClassifier;
  }

  /**
   * Clear all cached classifiers.
   */
  clearCache() {
    this._cache.clear();
  }

  /**
   * Return total count of cached classifiers.
   * @returns {number}
   */
  get size() {
    return this._cache.size;
  }
}

// Global Default Singleton Registry
const defaultModelRegistry = new DomainModelRegistry();

// Pre-register standard adapters
try {
  defaultModelRegistry.resolveClassifier({ id: 'efs-erp' });
} catch (_) {}

try {
  defaultModelRegistry.resolveClassifier({ id: 'retail-pos' });
} catch (_) {}

module.exports = {
  DomainModelRegistry,
  defaultModelRegistry
};

