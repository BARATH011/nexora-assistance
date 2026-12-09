/**
 * Controlled Non-Production NLP Execution Engine
 * Phase 5.5.25 Implementation
 * 
 * Orchestrates controlled, authorized execution of candidate multilingual NLP models
 * against approved read-only EFS Nexora ERP business handlers in non-production environments.
 * 
 * Guarantees:
 * 1. Non-Production Gating: Execution is strictly prohibited in production and against production tenants.
 * 2. Model Isolation: Candidate model runs in an isolated private registry; defaultModelRegistry is untouched.
 * 3. Scope Restriction: Strictly limited to three read-only intents:
 *    - GET_ACCOUNT_BALANCE
 *    - GET_EMPLOYEE_SALES
 *    - GET_STOCK_LEVEL
 * 4. Zero Direct SQL: NLP engine never writes or executes SQL directly; all execution passes through
 *    existing backend authorization and compileAndExecuteSpec handlers.
 * 5. Strict Read-Only SQL: Only read-only SELECT reporting queries execute; zero DDL, DML, or write operations.
 * 6. Tenant & Permission Enforcement: Enforces Phase 5.5.17 permissions and Phase 5.5.18 tenant isolation.
 */

'use strict';

const path = require('path');
const fs = require('fs');
const { NlpAdapter } = require('./nlp-adapter');
const { DomainModelRegistry } = require('../core/classifier/model-registry');
const { EfsClassifierAdapter } = require('../core/classifier/efs-classifier-adapter');
const { compileAndExecuteSpec } = require('../../specCompiler');
const { checkUserPermission } = require('../../permissionChecker');
const { getCanonicalTenant } = require('../../../server/config/tenantConfig');
const { ALLOWED_EXPERIMENTAL_MODEL_VERSIONS } = require('./integration-contract');
const { ERROR_CODES, IntegrationError } = require('./integration-errors');

// Canonical list of approved non-production test tenants
const ALLOWED_NON_PROD_TENANTS = Object.freeze(new Set([
  'efs_test_db',
  'cprofit_db',
  'test_tenant',
  'demo_db',
  'efs_demo_db'
]));

// Explicit list of production database tenants that must NEVER be executed against
const DISALLOWED_PROD_TENANTS = Object.freeze(new Set([
  'efs_live_db',
  'haima_live_db',
  'energy_live_db',
  'live_db'
]));

// Approved read-only intents permitted for non-production execution
const ALLOWED_EXECUTION_INTENTS = Object.freeze(new Set([
  'GET_ACCOUNT_BALANCE',
  'GET_EMPLOYEE_SALES',
  'GET_STOCK_LEVEL'
]));

// Mapping from intent to authoritative ERP module permission
const INTENT_PERMISSION_MAP = Object.freeze({
  'GET_ACCOUNT_BALANCE': 'Accounts',
  'GET_EMPLOYEE_SALES': 'Sales',
  'GET_STOCK_LEVEL': 'Inventory'
});

// Default candidate model file path
const DEFAULT_CANDIDATE_MODEL_PATH = path.resolve(
  __dirname,
  '../models/experimental/efs-erp/1.4.0-exp1/intent-model.json'
);

class NonProductionExecutor {
  /**
   * @param {object} [config]
   * @param {string} [config.domainId='efs-erp'] - Target domain
   * @param {string} [config.modelVersion='1.4.0-exp1'] - Experimental model version
   * @param {string} [config.modelPath] - Path to model artifact
   * @param {Set<string>} [config.allowedTenants] - Whitelisted non-production tenants
   * @param {Set<string>} [config.disallowedTenants] - Blacklisted production tenants
   */
  constructor(config = {}) {
    this.domainId = config.domainId || 'efs-erp';
    this.modelVersion = config.modelVersion || '1.4.0-exp1';
    this.modelPath = config.modelPath || DEFAULT_CANDIDATE_MODEL_PATH;
    this.allowedTenants = config.allowedTenants || ALLOWED_NON_PROD_TENANTS;
    this.disallowedTenants = config.disallowedTenants || DISALLOWED_PROD_TENANTS;
    this.status = 'INITIALIZING';

    this.executorRegistry = null;
    this.adapter = null;

    this._initializeExecutor();
  }

  /**
   * Initialize candidate model in an isolated private registry
   * @private
   */
  _initializeExecutor() {
    try {
      // 1. Validate candidate model version
      if (!ALLOWED_EXPERIMENTAL_MODEL_VERSIONS.includes(this.modelVersion)) {
        this.status = 'DISABLED_INVALID_VERSION';
        return;
      }

      // 2. Check model artifact existence
      if (!fs.existsSync(this.modelPath)) {
        this.status = 'DISABLED_MISSING_MODEL_FILE';
        return;
      }

      // 3. Load isolated classifier into dedicated private registry
      const candidateClassifier = new EfsClassifierAdapter({ modelPath: this.modelPath });
      this.executorRegistry = new DomainModelRegistry();
      this.executorRegistry.registerClassifier(candidateClassifier);

      // 4. Instantiate isolated NLP adapter
      this.adapter = new NlpAdapter({
        domainId: this.domainId,
        modelVersion: this.modelVersion,
        allowExperimental: true,
        modelRegistry: this.executorRegistry
      });

      this.status = 'READY';
    } catch (err) {
      this.status = 'DISABLED_INIT_ERROR';
      console.error('[NonProductionExecutor] Initialization error:', err.message);
    }
  }

  /**
   * Execute a natural language query through the full authorized pipeline:
   * NLP Interpretation -> AST Conversion -> Permission Check -> Read-Only Business Handler.
   * 
   * @param {object} params
   * @param {string} params.query - Natural language utterance
   * @param {object} params.trustedContext - Authenticated context { user, tenant, token }
   * @param {object} params.pool - Active tenant database connection pool (or mock)
   * @param {object} [params.options] - Optional execution options
   * @returns {Promise<object>} Structured execution result
   */
  async execute({ query, trustedContext = {}, pool = null, options = {} } = {}) {
    const startTime = Date.now();

    // 1. Environment & Non-Production Gate Enforcement
    if (process.env.NODE_ENV === 'production') {
      return {
        executed: false,
        error: 'ERR_PRODUCTION_ENVIRONMENT_BLOCKED',
        reply: 'Controlled experimental execution is permanently disabled in production environments.',
        status: 'blocked'
      };
    }

    if (this.status !== 'READY' || !this.adapter) {
      return {
        executed: false,
        error: 'ERR_EXECUTOR_NOT_READY',
        reply: 'Non-production executor is not ready or candidate model is unavailable.',
        status: 'disabled'
      };
    }

    // 2. Tenant Validation & Isolation (Fail-Closed)
    const rawTenant = trustedContext?.tenantId || trustedContext?.tenant;
    if (!rawTenant || typeof rawTenant !== 'string') {
      return {
        executed: false,
        error: 'ERR_TENANT_REQUIRED',
        reply: 'A valid tenant context is required for non-production execution.',
        status: 'denied'
      };
    }

    const canonicalTenant = getCanonicalTenant(rawTenant) || rawTenant.trim().toLowerCase();

    // Strict Production Tenant Blacklist
    if (this.disallowedTenants.has(canonicalTenant)) {
      return {
        executed: false,
        error: 'ERR_PRODUCTION_TENANT_BLOCKED',
        reply: `Execution against production tenant "${canonicalTenant}" is strictly prohibited.`,
        status: 'blocked'
      };
    }

    // Strict Non-Production Tenant Whitelist
    if (!this.allowedTenants.has(canonicalTenant)) {
      return {
        executed: false,
        error: 'ERR_UNAUTHORIZED_TEST_TENANT',
        reply: `Tenant "${canonicalTenant}" is not an authorized non-production test tenant.`,
        status: 'denied'
      };
    }

    // 3. Authenticated User Identity Validation
    const user = trustedContext.user;
    if (!user || typeof user !== 'object' || !user.id || user.id <= 0) {
      return {
        executed: false,
        error: 'ERR_UNAUTHENTICATED_USER',
        reply: 'An authenticated test user is required for business handler execution.',
        status: 'unauthorized'
      };
    }

    // 4. Semantic NLP Interpretation via Isolated Candidate Adapter
    const nlpResult = await this.adapter.process(query, {
      ...trustedContext,
      tenantId: canonicalTenant
    });

    if (!nlpResult || !nlpResult.success) {
      return {
        executed: false,
        error: nlpResult?.code || 'ERR_ADAPTER_ERROR',
        reply: nlpResult?.reply || 'Failed to interpret natural language query.',
        status: 'failed'
      };
    }

    const intent = nlpResult.intent;

    // 5. Approved Intent Whitelist Enforcement
    if (!ALLOWED_EXECUTION_INTENTS.has(intent)) {
      return {
        executed: false,
        intent: intent || 'OUT_OF_SCOPE',
        spec: nlpResult.spec || null,
        needsClarification: Boolean(nlpResult.needsClarification),
        reply: nlpResult.unsupportedReason || "I can't do that yet. Only account balance, employee sales, and stock inquiries are supported in non-production.",
        status: 'unsupported'
      };
    }

    // 6. AST Executability & Invariant Verification
    if (!nlpResult.isExecutable || !nlpResult.spec) {
      return {
        executed: false,
        intent,
        spec: nlpResult.spec,
        needsClarification: Boolean(nlpResult.needsClarification),
        reply: nlpResult.spec?.reply || nlpResult.unsupportedReason || 'Clarification required before executing this query.',
        status: 'clarification_required'
      };
    }

    const spec = nlpResult.spec;

    // 7. Authoritative Permission Verification Gate (Fail-Closed)
    const requiredModule = INTENT_PERMISSION_MAP[intent];
    const isAuthorized = await checkUserPermission(user, requiredModule, pool);

    if (!isAuthorized) {
      return {
        executed: false,
        intent: 'FORBIDDEN',
        spec,
        status: 'forbidden',
        reply: `You do not have permission to view **${requiredModule}** data. Please contact your system administrator.`
      };
    }

    // 8. Database Pool Verification
    if (!pool) {
      return {
        executed: false,
        intent,
        spec,
        status: 'error',
        reply: 'Database connection pool is not available for execution.'
      };
    }

    // 9. Execute Approved Read-Only Business Handler via compileAndExecuteSpec
    try {
      const handlerContext = {
        pool,
        user,
        userId: user.id,
        req: {
          tenant: canonicalTenant,
          user
        },
        startTime
      };

      const executionResult = await compileAndExecuteSpec(spec, handlerContext);

      return {
        executed: true,
        intent,
        spec,
        status: 'success',
        result: executionResult,
        reply: executionResult.reply,
        table: executionResult.table || null,
        keyMetrics: executionResult.keyMetrics || null,
        data: executionResult.data || null,
        needsClarification: Boolean(executionResult.needsClarification),
        options: executionResult.options || null,
        auditMetadata: {
          durationMs: Date.now() - startTime,
          tenant: canonicalTenant,
          userId: user.id,
          modelVersion: this.modelVersion,
          domainId: this.domainId,
          readOnly: true
        }
      };
    } catch (handlerErr) {
      console.error('[NonProductionExecutor] Handler execution error:', handlerErr.message);
      return {
        executed: false,
        intent,
        spec,
        error: 'ERR_HANDLER_EXECUTION_FAILED',
        reply: 'An error occurred while executing the business handler.',
        status: 'error',
        details: handlerErr.message
      };
    }
  }

  /**
   * Diagnostic status snapshot
   */
  getStatus() {
    return {
      status: this.status,
      domainId: this.domainId,
      modelVersion: this.modelVersion,
      modelPath: this.modelPath,
      allowedTenants: Array.from(this.allowedTenants),
      disallowedTenants: Array.from(this.disallowedTenants),
      allowedIntents: Array.from(ALLOWED_EXECUTION_INTENTS)
    };
  }
}

// Singleton executor instance for non-production environments
const nonProductionExecutor = new NonProductionExecutor();

module.exports = {
  NonProductionExecutor,
  nonProductionExecutor,
  ALLOWED_NON_PROD_TENANTS,
  DISALLOWED_PROD_TENANTS,
  ALLOWED_EXECUTION_INTENTS,
  INTENT_PERMISSION_MAP
};

