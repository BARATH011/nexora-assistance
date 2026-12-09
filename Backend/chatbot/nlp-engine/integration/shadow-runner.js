/**
 * Controlled Shadow-Mode NLP Runner
 * Phase 5.5.23 Implementation
 * 
 * Provides an isolated, non-blocking, non-executing shadow processing pipeline
 * for evaluating experimental NLP models (1.4.0-exp1) alongside production.
 * 
 * Guarantees:
 * 1. Zero Database Access: Never connects to DB or executes SQL.
 * 2. Zero Business Execution: Never invokes ERP handlers or modifies state.
 * 3. Zero Production Interference: Does not block, alter, or delay production responses.
 * 4. Model Isolation: Candidate model runs in an isolated registry; defaultModelRegistry is untouched.
 * 5. Bounded Resources: Bounded concurrency, timeout guards, and memory-capped telemetry ring buffer.
 * 6. Privacy Protection: Hashed tenant reference, zero raw message storage, zero PII/financial entities logged.
 */

'use strict';

const crypto = require('crypto');
const path = require('path');
const fs = require('fs');
const { NlpAdapter } = require('./nlp-adapter');
const { DomainModelRegistry } = require('../core/classifier/model-registry');
const { EfsClassifierAdapter } = require('../core/classifier/efs-classifier-adapter');
const { ALLOWED_EXPERIMENTAL_MODEL_VERSIONS } = require('./integration-contract');

// Default candidate model file path
const DEFAULT_CANDIDATE_MODEL_PATH = path.resolve(
  __dirname,
  '../models/experimental/efs-erp/1.4.0-exp1/intent-model.json'
);

class ShadowRunner {
  /**
   * @param {object} [options]
   * @param {boolean} [options.enabled] - Force enable/disable (defaults to env-driven)
   * @param {string} [options.modelVersion='1.4.0-exp1'] - Experimental candidate model
   * @param {string} [options.domainId='efs-erp'] - Domain identifier
   * @param {string} [options.modelPath] - Path to model artifact
   * @param {number} [options.samplingRate=1.0] - Sampling rate (0.0 to 1.0)
   * @param {number} [options.timeoutMs=500] - Execution timeout in ms
   * @param {number} [options.maxConcurrency=10] - Concurrency ceiling
   * @param {number} [options.maxTelemetryEntries=100] - Telemetry ring buffer capacity
   */
  constructor(options = {}) {
    this.maxConcurrency = options.maxConcurrency || parseInt(process.env.CHATBOT_SHADOW_MAX_CONCURRENCY, 10) || 10;
    this.timeoutMs = options.timeoutMs || parseInt(process.env.CHATBOT_SHADOW_TIMEOUT_MS, 10) || 500;
    this.samplingRate = typeof options.samplingRate === 'number'
      ? Math.max(0, Math.min(1, options.samplingRate))
      : (process.env.CHATBOT_SHADOW_SAMPLING_RATE ? parseFloat(process.env.CHATBOT_SHADOW_SAMPLING_RATE) : 1.0);
    this.domainId = options.domainId || 'efs-erp';
    this.modelVersion = options.modelVersion || '1.4.0-exp1';
    this.modelPath = options.modelPath || DEFAULT_CANDIDATE_MODEL_PATH;
    this.maxTelemetryEntries = options.maxTelemetryEntries || 100;

    // Environmental Gate: Must be explicitly enabled AND strictly non-production by default
    const isExplicitlyEnabled = options.enabled !== undefined
      ? Boolean(options.enabled)
      : (process.env.CHATBOT_SHADOW_MODE_ENABLED === 'true' && process.env.NODE_ENV !== 'production');

    this.enabled = isExplicitlyEnabled;
    this.activeTasksCount = 0;
    this.telemetryRingBuffer = [];
    this.status = this.enabled ? 'INITIALIZING' : 'DISABLED';

    // Isolated Registry and Adapter
    this.shadowRegistry = null;
    this.shadowAdapter = null;

    if (this.enabled) {
      this._initializeShadowAdapter();
    }
  }

  /**
   * Initialize candidate model in an isolated private registry
   * @private
   */
  _initializeShadowAdapter() {
    try {
      // Validate candidate version whitelist
      if (!ALLOWED_EXPERIMENTAL_MODEL_VERSIONS.includes(this.modelVersion)) {
        this.enabled = false;
        this.status = 'DISABLED_INVALID_VERSION';
        console.warn(`[ShadowRunner] Candidate version "${this.modelVersion}" is not an allowed experimental version.`);
        return;
      }

      // Check model artifact on disk
      if (!fs.existsSync(this.modelPath)) {
        this.enabled = false;
        this.status = 'DISABLED_MISSING_MODEL_FILE';
        console.warn(`[ShadowRunner] Model artifact not found at "${this.modelPath}". Shadow mode disabled.`);
        return;
      }

      // Load isolated candidate classifier into private registry
      const candidateClassifier = new EfsClassifierAdapter({ modelPath: this.modelPath });
      this.shadowRegistry = new DomainModelRegistry();
      this.shadowRegistry.registerClassifier(candidateClassifier);

      // Create isolated adapter instance
      this.shadowAdapter = new NlpAdapter({
        domainId: this.domainId,
        modelVersion: this.modelVersion,
        allowExperimental: true,
        modelRegistry: this.shadowRegistry
      });

      this.status = 'READY';
    } catch (err) {
      this.enabled = false;
      this.status = 'DISABLED_INIT_ERROR';
      console.error('[ShadowRunner] Failed to initialize shadow adapter:', err.message);
    }
  }

  /**
   * Configure or reconfigure shadow runner at runtime
   * @param {object} opts
   */
  configure(opts = {}) {
    if (opts.enabled !== undefined) this.enabled = Boolean(opts.enabled);
    if (opts.maxConcurrency !== undefined) this.maxConcurrency = opts.maxConcurrency;
    if (opts.timeoutMs !== undefined) this.timeoutMs = opts.timeoutMs;
    if (opts.samplingRate !== undefined) this.samplingRate = Math.max(0, Math.min(1, opts.samplingRate));
    if (opts.modelVersion !== undefined) this.modelVersion = opts.modelVersion;
    if (opts.modelPath !== undefined) this.modelPath = opts.modelPath;
    if (opts.domainId !== undefined) this.domainId = opts.domainId;

    if (this.enabled) {
      this._initializeShadowAdapter();
    } else {
      this.status = 'DISABLED';
    }
    return this.getStatus();
  }

  /**
   * Non-blocking entry point called from chatbot controller.
   * Immediately dispatches shadow evaluation in background without awaiting.
   * 
   * @param {object} params
   * @param {string} params.cleanMessage - Sanitized query string
   * @param {object} [params.trustedContext] - Authenticated context (tenant, user)
   * @param {object} [params.productionResult] - Completed production result for comparison
   * @returns {boolean} Whether task was dispatched
   */
  dispatch({ cleanMessage, trustedContext = {}, productionResult = null } = {}) {
    // 1. Gate check: must be enabled and ready
    if (!this.enabled || this.status !== 'READY' || !this.shadowAdapter) {
      return false;
    }

    // 2. Reject if cleanMessage is missing or invalid
    if (!cleanMessage || typeof cleanMessage !== 'string') {
      return false;
    }

    // 3. Sampling evaluation
    if (this.samplingRate < 1.0 && Math.random() > this.samplingRate) {
      return false;
    }

    // 4. Concurrency ceiling check
    if (this.activeTasksCount >= this.maxConcurrency) {
      this._recordTelemetry({
        correlationId: crypto.randomUUID ? crypto.randomUUID() : crypto.randomBytes(16).toString('hex'),
        timestamp: new Date().toISOString(),
        tenantRef: this._hashTenant(trustedContext),
        modelVersion: this.modelVersion,
        domainId: this.domainId,
        detectedLanguage: 'UNKNOWN',
        predictedIntent: 'DROPPED',
        confidence: 0,
        isAmbiguous: false,
        missingSlots: [],
        processingLatencyMs: 0,
        status: 'DROPPED_CONCURRENCY_LIMIT',
        productionIntent: productionResult?.intent || null,
        intentAgreement: false,
        errorCode: 'ERR_CONCURRENCY_LIMIT_REACHED'
      });
      return false;
    }

    // Synchronously increment active tasks counter to protect concurrency window
    this.activeTasksCount++;

    // 5. Asynchronous, Non-Blocking Execution via setImmediate
    setImmediate(() => {
      this._executeShadow({ cleanMessage, trustedContext, productionResult }).catch(err => {
        // Safe global boundary: zero unhandled rejection
        console.error('[ShadowRunner] Uncaught shadow execution error:', err.message);
      });
    });

    return true;
  }

  /**
   * Internal asynchronous shadow processing execution
   * @private
   */
  async _executeShadow({ cleanMessage, trustedContext, productionResult }) {
    const startTime = Date.now();
    const correlationId = crypto.randomUUID ? crypto.randomUUID() : crypto.randomBytes(16).toString('hex');
    const tenantRef = this._hashTenant(trustedContext);

    try {
      // Execute adapter with timeout guard
      const result = await Promise.race([
        this.shadowAdapter.process(cleanMessage, trustedContext),
        new Promise((_, reject) => {
          setTimeout(() => {
            const err = new Error('Shadow processing exceeded timeout window');
            err.code = 'ERR_SHADOW_TIMEOUT';
            reject(err);
          }, this.timeoutMs);
        })
      ]);

      const latencyMs = Date.now() - startTime;
      const isSuccess = result && result.success !== false;
      const prodIntent = productionResult?.intent || null;
      const shadowIntent = result.intent || 'UNKNOWN';

      this._recordTelemetry({
        correlationId,
        timestamp: new Date().toISOString(),
        tenantRef,
        modelVersion: this.modelVersion,
        domainId: this.domainId,
        detectedLanguage: result.detectedLanguage || 'UNKNOWN',
        predictedIntent: shadowIntent,
        confidence: result.confidence || 0,
        isAmbiguous: result.needsClarification === true || shadowIntent === 'AMBIGUOUS',
        missingSlots: Array.isArray(result.spec?.missingSlots) ? result.spec.missingSlots : [],
        processingLatencyMs: latencyMs,
        status: isSuccess ? 'SUCCESS' : 'ADAPTER_FAILURE',
        productionIntent: prodIntent,
        intentAgreement: Boolean(prodIntent && prodIntent === shadowIntent),
        errorCode: isSuccess ? null : (result.code || 'ERR_ADAPTER_ERROR')
      });
    } catch (err) {
      const latencyMs = Date.now() - startTime;
      const isTimeout = err.code === 'ERR_SHADOW_TIMEOUT';

      this._recordTelemetry({
        correlationId,
        timestamp: new Date().toISOString(),
        tenantRef,
        modelVersion: this.modelVersion,
        domainId: this.domainId,
        detectedLanguage: 'UNKNOWN',
        predictedIntent: 'ERROR',
        confidence: 0,
        isAmbiguous: false,
        missingSlots: [],
        processingLatencyMs: latencyMs,
        status: isTimeout ? 'TIMEOUT' : 'ERROR',
        productionIntent: productionResult?.intent || null,
        intentAgreement: false,
        errorCode: err.code || 'ERR_INTERNAL_SHADOW_ERROR'
      });
    } finally {
      this.activeTasksCount = Math.max(0, this.activeTasksCount - 1);
    }
  }

  /**
   * Generates a privacy-preserving keyed HMAC-SHA256 hash for tenant telemetry reference.
   * Phase 5.5.28 Remediation:
   * 1. Requires cryptographically secure salt via CHATBOT_TELEMETRY_SALT (minimum 16 characters).
   * 2. Uses native crypto.createHmac('sha256', salt).
   * 3. Zero raw tenant ID stored or emitted.
   * 4. If salt is missing, empty, or weak (< 16 chars): fails safely by returning null,
   *    disabling tenant-linked telemetry without disrupting main execution.
   * 
   * @param {object} [trustedContext] - Authenticated context { tenantId, tenant }
   * @returns {string|null} 16-character HMAC hex string or null if unlinked/salt unavailable
   * @private
   */
  _hashTenant(trustedContext) {
    const raw = trustedContext?.tenantId || trustedContext?.tenant;
    if (!raw || typeof raw !== 'string' || raw.trim().length === 0) {
      return null;
    }

    const salt = process.env.CHATBOT_TELEMETRY_SALT;
    // Strict salt validation: must be a non-empty string with minimum strength (16+ chars)
    if (!salt || typeof salt !== 'string' || salt.trim().length < 16) {
      return null;
    }

    try {
      return crypto
        .createHmac('sha256', salt.trim())
        .update(raw.trim())
        .digest('hex')
        .substring(0, 16);
    } catch {
      return null;
    }
  }

  /**
   * Records privacy-preserving evaluation telemetry into memory ring buffer
   * @private
   */
  _recordTelemetry(entry) {
    if (this.telemetryRingBuffer.length >= this.maxTelemetryEntries) {
      this.telemetryRingBuffer.shift();
    }
    this.telemetryRingBuffer.push(entry);
  }

  /**
   * Diagnostic Telemetry Query
   * @param {object} [filter]
   * @returns {Array<object>}
   */
  getTelemetry(filter = {}) {
    let records = [...this.telemetryRingBuffer];
    if (filter.status) {
      records = records.filter(r => r.status === filter.status);
    }
    if (filter.intent) {
      records = records.filter(r => r.predictedIntent === filter.intent);
    }
    return records;
  }

  /**
   * Clear telemetry ring buffer
   */
  clearTelemetry() {
    this.telemetryRingBuffer = [];
  }

  /**
   * Get diagnostic status
   */
  getStatus() {
    return {
      enabled: this.enabled,
      status: this.status,
      activeTasksCount: this.activeTasksCount,
      maxConcurrency: this.maxConcurrency,
      timeoutMs: this.timeoutMs,
      samplingRate: this.samplingRate,
      modelVersion: this.modelVersion,
      domainId: this.domainId,
      modelPath: this.modelPath,
      telemetryRecordsCount: this.telemetryRingBuffer.length
    };
  }

  /**
   * Reset runner state for automated testing
   */
  resetForTesting(options = {}) {
    this.clearTelemetry();
    this.activeTasksCount = 0;
    this.configure({
      enabled: options.enabled !== undefined ? options.enabled : false,
      maxConcurrency: options.maxConcurrency || 10,
      timeoutMs: options.timeoutMs || 500,
      samplingRate: options.samplingRate !== undefined ? options.samplingRate : 1.0,
      modelVersion: options.modelVersion || '1.4.0-exp1',
      modelPath: options.modelPath || DEFAULT_CANDIDATE_MODEL_PATH,
      domainId: options.domainId || 'efs-erp'
    });
  }
}

// Singleton shadow runner instance
const shadowRunner = new ShadowRunner();

module.exports = {
  ShadowRunner,
  shadowRunner,
  DEFAULT_CANDIDATE_MODEL_PATH
};
