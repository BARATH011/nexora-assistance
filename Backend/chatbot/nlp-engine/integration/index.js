/**
 * Multilingual NLP Integration Module
 * Phase 5.5.22 Implementation
 */

'use strict';

const { NlpAdapter } = require('./nlp-adapter');
const { convertAstToSpec } = require('./ast-to-spec-adapter');
const { ShadowRunner, shadowRunner } = require('./shadow-runner');
const { NonProductionExecutor, nonProductionExecutor } = require('./non-production-executor');
const { CanaryRunner, canaryRunner } = require('./canary-runner');
const {
  validateQuery,
  validateTrustedContext,
  validateDomainId,
  validateModelVersion,
  validateIntegrationAst
} = require('./integration-validator');
const {
  CONTRACT_VERSION,
  SUPPORTED_LANGUAGES,
  SUPPORTED_INTENTS,
  SUPPORTED_ENTITY_TYPES,
  ALLOWED_DOMAINS,
  ALLOWED_MODEL_VERSIONS,
  QUERY_CONSTRAINTS
} = require('./integration-contract');
const { ERROR_CODES, IntegrationError } = require('./integration-errors');

module.exports = {
  NlpAdapter,
  convertAstToSpec,
  ShadowRunner,
  shadowRunner,
  NonProductionExecutor,
  nonProductionExecutor,
  CanaryRunner,
  canaryRunner,
  integrationValidator: {
    validateQuery,
    validateTrustedContext,
    validateDomainId,
    validateModelVersion,
    validateIntegrationAst
  },
  integrationContract: {
    CONTRACT_VERSION,
    SUPPORTED_LANGUAGES,
    SUPPORTED_INTENTS,
    SUPPORTED_ENTITY_TYPES,
    ALLOWED_DOMAINS,
    ALLOWED_MODEL_VERSIONS,
    QUERY_CONSTRAINTS
  },
  integrationErrors: {
    ERROR_CODES,
    IntegrationError
  }
};

