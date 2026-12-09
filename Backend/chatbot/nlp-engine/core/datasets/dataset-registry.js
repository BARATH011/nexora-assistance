/**
 * Domain Dataset Registry
 * Phase 5.5.2 Implementation
 * 
 * Manages versioned, domain-isolated datasets.
 * Enforces schema validation at registration, prevents duplicate registrations,
 * prevents cross-domain contamination, and exposes read-only metadata.
 */

'use strict';

const crypto = require('crypto');
const { validateDatasetRecords } = require('./dataset-validator');

class DatasetRegistry {
  constructor() {
    /**
     * Map<`${domainId}:${datasetVersion}`, { records: Array<object>, metadata: object }>
     * @private
     */
    this._datasets = new Map();
  }

  /**
   * Register a validated dataset into the registry.
   * 
   * @param {object} params
   * @param {string} params.domainId 
   * @param {string} params.datasetVersion 
   * @param {Array<object>} params.records 
   * @param {object} params.domainPack 
   * @param {string} [params.description]
   * @returns {object} Read-only dataset metadata
   */
  registerDataset(params) {
    if (!params || typeof params !== 'object') {
      const err = new Error('registerDataset requires a parameters object');
      err.code = 'ERR_INVALID_DATASET_PARAMS';
      throw err;
    }

    const { domainId, datasetVersion, records, domainPack, description = '' } = params;

    if (typeof domainId !== 'string' || domainId.trim().length === 0) {
      const err = new Error('domainId must be a non-empty string');
      err.code = 'ERR_INVALID_DOMAIN_ID';
      throw err;
    }

    if (typeof datasetVersion !== 'string' || datasetVersion.trim().length === 0) {
      const err = new Error('datasetVersion must be a non-empty string');
      err.code = 'ERR_INVALID_DATASET_VERSION';
      throw err;
    }

    if (!domainPack || domainPack.id !== domainId) {
      const err = new Error(
        `Domain pack mismatch: Provided pack ID '${domainPack?.id}' does not match domainId '${domainId}'`
      );
      err.code = 'ERR_DOMAIN_MISMATCH';
      throw err;
    }

    const key = `${domainId}:${datasetVersion}`;
    if (this._datasets.has(key)) {
      const err = new Error(`Dataset '${key}' is already registered in DatasetRegistry`);
      err.code = 'ERR_DUPLICATE_DATASET_REGISTRATION';
      throw err;
    }

    // Strict validation of all records against the domain pack
    const validation = validateDatasetRecords(records, domainPack);
    if (!validation.isValid) {
      const err = new Error(
        `Dataset validation failed for '${key}' with ${validation.errors.length} error(s). First error: ${validation.errors[0]?.message}`
      );
      err.code = 'ERR_DATASET_VALIDATION_FAILED';
      err.validationErrors = validation.errors;
      throw err;
    }

    // Compute distributions and metadata
    const intentDistribution = {};
    const languageDistribution = {};
    const queryFamilies = new Set();
    const templateFamilies = new Set();

    for (const r of records) {
      intentDistribution[r.intent] = (intentDistribution[r.intent] || 0) + 1;
      languageDistribution[r.language] = (languageDistribution[r.language] || 0) + 1;
      queryFamilies.add(r.queryFamilyId);
      templateFamilies.add(r.templateFamilyId);
    }

    const checksum = crypto
      .createHash('sha256')
      .update(JSON.stringify(records))
      .digest('hex');

    const metadata = Object.freeze({
      domainId,
      datasetVersion,
      description,
      recordCount: records.length,
      intentDistribution: Object.freeze(intentDistribution),
      languageDistribution: Object.freeze(languageDistribution),
      uniqueQueryFamilies: queryFamilies.size,
      uniqueTemplateFamilies: templateFamilies.size,
      checksum,
      registeredAt: new Date().toISOString()
    });

    // Store immutable copy
    this._datasets.set(key, {
      records: Object.freeze([...records]),
      metadata
    });

    return metadata;
  }

  /**
   * Check if a dataset exists.
   * 
   * @param {string} domainId 
   * @param {string} datasetVersion 
   * @returns {boolean}
   */
  hasDataset(domainId, datasetVersion) {
    if (!domainId || !datasetVersion) return false;
    return this._datasets.has(`${domainId}:${datasetVersion}`);
  }

  /**
   * Get records for a registered dataset.
   * 
   * @param {string} domainId 
   * @param {string} datasetVersion 
   * @returns {Array<object>} Read-only records
   */
  getDataset(domainId, datasetVersion) {
    const key = `${domainId}:${datasetVersion}`;
    const entry = this._datasets.get(key);
    if (!entry) {
      const err = new Error(`Dataset '${key}' not found in DatasetRegistry`);
      err.code = 'ERR_DATASET_NOT_FOUND';
      throw err;
    }
    return entry.records;
  }

  /**
   * Get read-only metadata for a registered dataset.
   * Does not expose confidential query strings.
   * 
   * @param {string} domainId 
   * @param {string} datasetVersion 
   * @returns {object}
   */
  getDatasetMetadata(domainId, datasetVersion) {
    const key = `${domainId}:${datasetVersion}`;
    const entry = this._datasets.get(key);
    if (!entry) {
      const err = new Error(`Dataset '${key}' not found in DatasetRegistry`);
      err.code = 'ERR_DATASET_NOT_FOUND';
      throw err;
    }
    return entry.metadata;
  }

  /**
   * List all registered dataset metadata, optionally filtered by domain.
   * 
   * @param {string} [domainId] 
   * @returns {Array<object>}
   */
  listDatasets(domainId) {
    const list = [];
    for (const [key, entry] of this._datasets.entries()) {
      if (!domainId || key.startsWith(`${domainId}:`)) {
        list.push(entry.metadata);
      }
    }
    return list;
  }

  /**
   * Clear all registered datasets.
   */
  clearRegistry() {
    this._datasets.clear();
  }

  /**
   * Number of registered datasets.
   * @returns {number}
   */
  get size() {
    return this._datasets.size;
  }
}

const defaultDatasetRegistry = new DatasetRegistry();

module.exports = {
  DatasetRegistry,
  defaultDatasetRegistry
};

