/**
 * Multilingual NLP Adapter Foundation
 * Phase 5.5.22 Implementation
 * 
 * Provides an isolated, secure technical integration boundary connecting
 * the multilingual NLP engine (nlp-engine) to the EFS Nexora ERP chatbot.
 * 
 * Guarantees:
 * 1. Zero Database Access: Operates 100% in-process with no DB connections or queries.
 * 2. Zero Execution Authority: Never executes SQL, stored procedures, or business handlers.
 * 3. Strict Context Isolation: Rejects any client-supplied tenant or permission overrides.
 * 4. Model Isolation: Strictly defaults to production model 1.1.0; candidate 1.4.0-exp1 remains isolated.
 * 5. Production Isolation: Does not replace or alter production chatbot routing.
 */

'use strict';

const nlpEngine = require('../index');
const {
  validateQuery,
  validateTrustedContext,
  validateDomainId,
  validateModelVersion,
  validateIntegrationAst
} = require('./integration-validator');
const { convertAstToSpec } = require('./ast-to-spec-adapter');
const { ERROR_CODES, IntegrationError } = require('./integration-errors');

class NlpAdapter {
  /**
   * @param {object} [config] - Server-side configuration only
   * @param {string} [config.domainId='efs-erp'] - Target ERP domain
   * @param {string} [config.modelVersion='1.1.0'] - Model version (strictly validated against approved list)
   * @param {boolean} [config.canonicalizeTamil=true] - Enforce Phase 5.5.10 preprocessing parity
   */
  constructor(config = {}) {
    this.domainId = validateDomainId(config.domainId || 'efs-erp');
    this.allowExperimental = config.allowExperimental === true;
    this.modelVersion = validateModelVersion(config.modelVersion || '1.1.0', this.allowExperimental);
    this.canonicalizeTamil = config.canonicalizeTamil !== false;
    this.engineVersion = '5.5.22';
    this.modelRegistry = config.modelRegistry || null;
  }

  /**
   * Process a natural language query through the multilingual NLP pipeline
   * and convert to a validated specification format.
   * 
   * @param {string} query - Raw input query text
   * @param {object} [trustedContext] - Server-side authenticated context (e.g. req.user, req.tenant)
   * @param {object} [options] - Additional processing options (strictly validated against client overrides)
   * @returns {Promise<object>} Structured adapter interpretation response
   */
  async process(query, trustedContext = {}, options = {}) {
    const startTime = Date.now();

    try {
      // 1. Enforce Input Validation
      const cleanQuery = validateQuery(query);

      // 2. Enforce Security Boundaries (rejection of client-supplied tenant/permission overrides)
      validateTrustedContext(trustedContext, options);

      // 3. Prepare Domain Context (normalize tenantId if present in trusted context)
      let engineTrustedContext = null;
      if (trustedContext && typeof trustedContext === 'object') {
        const tenant = trustedContext.tenantId || trustedContext.tenant;
        if (tenant) {
          engineTrustedContext = {
            ...trustedContext,
            tenantId: tenant
          };
        }
      }

      // 4. Invoke Multilingual NLP Engine
      const nlpResult = nlpEngine.processQuery(cleanQuery, {
        domainId: this.domainId,
        modelVersion: this.modelVersion,
        canonicalizeTamil: this.canonicalizeTamil,
        trustedContext: engineTrustedContext,
        modelRegistry: this.modelRegistry
      });

      if (!nlpResult || !nlpResult.ast) {
        throw new IntegrationError(
          ERROR_CODES.ERR_INVALID_AST,
          'NLP engine failed to return a valid AST structure.'
        );
      }

      const ast = nlpResult.ast;

      // 4. Validate AST Invariants
      validateIntegrationAst(ast);

      // 5. Adapt AST to Chatbot Spec Format
      const conversion = convertAstToSpec(ast);

      // 6. Return Clean Interpretation Result (Zero SQL / Zero DB)
      return {
        success: true,
        queryId: ast.queryId,
        originalQuery: cleanQuery,
        detectedLanguage: nlpResult.detectedLanguage,
        intent: nlpResult.intent,
        confidence: nlpResult.confidence,
        rawConfidence: nlpResult.rawConfidence,
        ast,
        spec: conversion.spec,
        isExecutable: conversion.isExecutable,
        unsupportedReason: conversion.unsupportedReason || null,
        needsClarification: conversion.needsClarification || false,
        metrics: {
          durationMs: Date.now() - startTime,
          domainId: this.domainId,
          modelVersion: this.modelVersion,
          engineVersion: this.engineVersion
        }
      };
    } catch (err) {
      if (err instanceof IntegrationError) {
        return err.toSafeClientResponse();
      }

      console.error('[NlpAdapter] Unexpected processing error:', err.message);
      const safeError = new IntegrationError(
        ERROR_CODES.ERR_INTERNAL_ADAPTER_ERROR,
        err.message
      );
      return safeError.toSafeClientResponse();
    }
  }

  /**
   * Diagnostic configuration details
   */
  getDetails() {
    return {
      domainId: this.domainId,
      modelVersion: this.modelVersion,
      canonicalizeTamil: this.canonicalizeTamil,
      engineVersion: this.engineVersion,
      isConfigured: true
    };
  }
}

module.exports = {
  NlpAdapter
};
