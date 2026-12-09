/**
 * AST Builder for Multilingual ERP NLP Engine
 * 
 * Constructs a strongly typed, deterministic Abstract Syntax Tree (AST)
 * from normalized linguistic extraction and classification outputs.
 * 
 * Key Principles:
 * 1. Pure Interpretation Layer: Consumes outputs from existing NLP modules without executing SQL or DB lookups.
 * 2. Immutable Entity State: All entities strictly marked resolutionStatus: "UNRESOLVED", resolvedId: null.
 * 3. Scope & Metric Mapping: Maps intents to semantic action, metric, and scope dimensions.
 * 4. Boundary Protection: Validates mandatory slots and shields unsupported queries from execution.
 */

const crypto = require('crypto');
const { validateSlots } = require('./slot-validator');

const SCHEMA_VERSION = '1.0.0';
const ENGINE_VERSION = '5.1.0';

const ALLOWED_LANGUAGES = [
  'ENGLISH',
  'TAMIL_UNICODE',
  'TANGLISH',
  'MIXED_TANGLISH_ENGLISH',
  'MIXED_TAMIL_ENGLISH',
  'UNKNOWN'
];

const ALLOWED_INTENTS = [
  'GET_ACCOUNT_BALANCE',
  'GET_BP_DETAILS',
  'GET_LEDGER',
  'GET_CUSTOMER_AGING',
  'GET_OUTSTANDING_SUMMARY',
  'GET_TOP_CUSTOMERS_BY_SALES',
  'GET_BP_HISTORY',
  'GET_VENDOR_BALANCE',
  'GET_ENQUIRY_COUNT',
  'GET_QUOTATION_COUNT',
  'GET_ORDER_COUNT',
  'GET_INVOICE_COUNT',
  'GET_SALES_TOTAL',
  'GET_EMPLOYEE_SALES',
  'GET_EMPLOYEE_TARGET',
  'GET_PENDING_ORDERS',
  'GET_PENDING_PURCHASE_ORDERS',
  'GET_PURCHASE_TOTAL',
  'GET_STOCK_LEVEL',
  'GET_DOCUMENT_STATUS',
  'GET_RECEIPTS_TOTAL',
  'GET_PAYMENTS_TOTAL',
  'OUT_OF_SCOPE',
  'UNKNOWN'
];

const ALLOWED_ENTITY_TYPES = [
  'CUSTOMER',
  'EMPLOYEE',
  'PRODUCT',
  'WAREHOUSE',
  'BRANCH',
  'VENDOR',
  'COMPANY',
  'DOCUMENT'
];

/**
 * Generate a cryptographically secure or pseudo-random UUID for queryId
 */
function generateQueryId() {
  if (typeof crypto.randomUUID === 'function') {
    return 'ast_' + crypto.randomUUID();
  }
  return 'ast_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 9);
}

/**
 * Estimate language detection confidence based on detected language type
 */
function calculateLanguageConfidence(language) {
  switch (language) {
    case 'ENGLISH':
    case 'TAMIL_UNICODE':
      return 1.0;
    case 'TANGLISH':
      return 0.95;
    case 'MIXED_TANGLISH_ENGLISH':
    case 'MIXED_TAMIL_ENGLISH':
      return 0.90;
    case 'UNKNOWN':
    default:
      return 0.50;
  }
}

/**
 * Normalize an entity mention into the standardized AST entity structure.
 * Guaranteed: resolutionStatus is "UNRESOLVED", resolvedId is null, candidateMatches is [].
 */
function formatEntity(rawEntity, defaultType) {
  if (!rawEntity || typeof rawEntity !== 'object') {
    return null;
  }

  const mention = rawEntity.mention || rawEntity.value || '';
  const entityType = rawEntity.entityType || defaultType || 'UNKNOWN';

  return {
    type: entityType,
    originalText: mention,
    normalizedText: (typeof mention === 'string' ? mention.trim() : ''),
    code: rawEntity.code || null,
    confidence: typeof rawEntity.confidence === 'number' ? rawEntity.confidence : 0.95,
    source: rawEntity.source || 'UNKNOWN',
    resolutionStatus: 'UNRESOLVED',
    resolvedId: null,
    candidateMatches: []
  };
}

/**
 * Build a structured AST from the output of processQuery.
 * 
 * @param {object} nlpResult - Output of processQuery
 * @param {object} [options] - Optional overrides or configuration
 * @returns {object} Validated AST Object
 */
function buildAst(nlpResult, options = {}) {
  const safeResult = nlpResult || {};
  const query = safeResult.originalQuery || '';
  const queryLower = query.toLowerCase().trim();
  const detectedLanguage = safeResult.detectedLanguage || 'UNKNOWN';
  const languageConfidence = calculateLanguageConfidence(detectedLanguage);
  const intent = safeResult.intent || 'UNKNOWN';
  const intentConfidence = typeof safeResult.confidence === 'number' ? safeResult.confidence : 0;
  const classificationStatus = safeResult.classificationStatus || 'UNKNOWN';

  // 1. Process Extracted Entities
  const isEfs = !options || !options.domainPack || options.domainPack.id === 'efs-erp';
  const rawEntities = safeResult.entities || {};
  let entities = {};

  if (isEfs) {
    entities = {
      customer: formatEntity(rawEntities.customer, 'CUSTOMER'),
      employee: formatEntity(rawEntities.employee, 'EMPLOYEE'),
      product: formatEntity(rawEntities.product, 'PRODUCT'),
      warehouse: formatEntity(rawEntities.warehouse, 'WAREHOUSE'),
      branch: formatEntity(rawEntities.branch, 'BRANCH'),
      vendor: formatEntity(rawEntities.vendor, 'VENDOR'),
      company: formatEntity(rawEntities.company, 'COMPANY')
    };

    // Augment entities with any custom domain-pack entities
    for (const [k, v] of Object.entries(rawEntities)) {
      if (!entities[k] && v) {
        entities[k] = formatEntity(v, (v.entityType || k).toUpperCase());
      }
    }
  } else {
    for (const [k, v] of Object.entries(rawEntities)) {
      entities[k] = v ? formatEntity(v, (v.entityType || k).toUpperCase()) : null;
    }
  }

  // 2. Process Dates
  let dateRange = null;
  if (safeResult.slots && safeResult.slots.date && safeResult.slots.date.isResolved) {
    const d = safeResult.slots.date;
    dateRange = {
      fromDate: d.fromDate,
      toDate: d.toDate,
      type: d.dateType || 'EXACT',
      expression: d.dateExpression || '',
      isFiscal: Boolean(d.dateType === 'FINANCIAL_YEAR' || d.dateType === 'LAST_FINANCIAL_YEAR')
    };
  }

  // 3. Process Amounts
  let amount = null;
  if (safeResult.slots && safeResult.slots.amount && safeResult.slots.amount.isResolved) {
    const a = safeResult.slots.amount;
    amount = {
      originalValue: a.originalValue || '',
      normalizedValue: a.normalizedValue,
      currency: a.currency || 'INR',
      multiplier: a.multiplier || 1
    };
  }

  // 4. Process Comparisons
  let comparison = null;
  if (safeResult.slots && safeResult.slots.comparison && safeResult.slots.comparison.operator) {
    const c = safeResult.slots.comparison;
    comparison = {
      operator: c.operator,
      operatorText: c.operatorText || '',
      values: Array.isArray(c.values) ? c.values : [],
      isComplete: Boolean(c.isComplete)
    };
  }

  // 5. Ambiguity Handling
  let isAmbiguous = Boolean(safeResult.needsClarification) || classificationStatus === 'AMBIGUOUS';
  let ambiguityReason = 'NONE';
  if (isAmbiguous) {
    if (safeResult.margin !== undefined && safeResult.margin < 0.15 && intentConfidence < 0.85) {
      ambiguityReason = 'LOW_MARGIN';
    } else if (intentConfidence < 0.35) {
      ambiguityReason = 'LOW_CONFIDENCE';
    } else {
      ambiguityReason = 'AMBIGUOUS_QUERY';
    }
  }

  const candidateIntents = Array.isArray(safeResult.alternatives) ? safeResult.alternatives : [];

  // 6. Action, Metric, Scope Mapping & Boundary Interception
  let action = 'UNKNOWN';
  let metric = 'UNKNOWN';
  let scope = 'UNKNOWN';
  let isSupported = false;
  let unsupportedReason = null;
  let missingSlots = [];
  let clarificationRequired = isAmbiguous;
  let groupBy = [];
  let filters = [];
  let sorting = null;

  if (!isEfs) {
    // Non-EFS domain pack: Purely declarative schema mapping
    if (options && options.domainPack && options.domainPack.intents && options.domainPack.intents[intent]) {
      const dIntent = options.domainPack.intents[intent];
      action = dIntent.action || 'UNKNOWN';
      metric = dIntent.metric || 'UNKNOWN';
      scope = dIntent.scope || 'UNKNOWN';
      isSupported = Boolean(dIntent.isSupported);
      const mandatory = dIntent.mandatorySlots || [];
      for (const mSlot of mandatory) {
        if (!entities[mSlot]) {
          missingSlots.push(mSlot);
          clarificationRequired = true;
        }
      }
    } else {
      action = 'UNKNOWN';
      metric = 'UNKNOWN';
      scope = 'OUT_OF_SCOPE';
      isSupported = false;
      unsupportedReason = 'This inquiry is not within the supported domain intents.';
    }
  } else {
    // Interception for Known Boundary Scenarios (EFS ERP)
  const isBranchComparison = Boolean(
    queryLower.match(/\b(?:between\s+branches|branch\s+comparison|across\s+branches|branches\s+sales|sales\s+comparison\s+between\s+branches)\b/i) ||
    (queryLower.includes('branch') && (queryLower.includes('compare') || queryLower.includes('comparison')))
  );

  const isTargetAchievementReport = Boolean(
    queryLower.match(/\b(?:target\s+achievement|sales\s+target|achievement\s+report|target\s+report)\b/i) &&
    !entities.employee
  );

  const isCompanyWideSales = Boolean(
    (queryLower.match(/\b(?:overall\s+business\s+sales|business\s+sales|overall\s+sales|company\s+sales|entire\s+company|all\s+employees|total\s+sales)\b/i) &&
    !entities.employee) ||
    Boolean(entities.company)
  );

  const isVerbalEmployeeSales = Boolean(
    !entities.customer && !entities.company && entities.employee &&
    queryLower.match(/\b(?:sell|sold|close|generate|book|achieve)\b/i)
  );

  const isCustomerSales = Boolean(
    (entities.customer && queryLower.match(/\b(?:sell|sold|close|generate|book|achieve)\b/i)) ||
    queryLower.match(/\b(?:customer\s+sales|customer\s+turnover|customer\s+volume|sales\s+to\s+customer|client\s+sales)\b/i) ||
    queryLower.includes('வாடிக்கையாளர் விற்பனை')
  );

  const isCompanyVerbalSales = Boolean(
    entities.company && queryLower.match(/\b(?:sell|sold|close|generate|book|achieve|sales|turnover)\b/i)
  );

  const isWarehouseMovement = Boolean(
    queryLower.match(/\b(?:warehouse\s+movement|movement\s+history|stock\s+ledger|movement\s+register)\b/i)
  );

  if (isBranchComparison) {
    action = 'COMPARE';
    metric = 'SALES_TURNOVER';
    scope = 'BRANCH';
    groupBy = ['BRANCH'];
    isSupported = false;
    unsupportedReason = 'Comparative sales analysis across branches is not supported in the conversational interface.';
    clarificationRequired = false;
  } else if (isTargetAchievementReport) {
    action = 'TARGET_ACHIEVEMENT';
    metric = 'TARGET_VS_ACTUAL';
    scope = 'GENERIC_REPORT';
    isSupported = false;
    unsupportedReason = 'Sales target achievement reports are not supported without a specific employee or sales representative.';
    missingSlots = []; // BUG-5.1-01: Company/generic reports must not ask for missing employee slot
    clarificationRequired = false;
  } else if (isCompanyVerbalSales || isCompanyWideSales) {
    action = 'SALES_TURNOVER';
    metric = 'TOTAL_SALES';
    scope = 'COMPANY';
    isSupported = false;
    unsupportedReason = 'Company-wide sales analytics are not supported in the conversational interface. Inquiries must target a specific employee.';
    missingSlots = []; // BUG-5.1-01: Company turnover is unsupported scope, not an incomplete employee query
    clarificationRequired = false;
  } else if (isVerbalEmployeeSales) {
    action = 'SALES_TURNOVER';
    metric = 'TOTAL_SALES';
    scope = 'EMPLOYEE';
    // Even if classifier marked OUT_OF_SCOPE, AST represents the semantic structure faithfully
    isSupported = false;
    unsupportedReason = 'Verbal predicate employee sales inquiries are outside current intent classification training scope.';
    clarificationRequired = true;
  } else if (isCustomerSales) {
    action = 'SALES_TURNOVER';
    metric = 'TOTAL_SALES';
    scope = 'CUSTOMER';
    isSupported = false;
    unsupportedReason = 'Customer sales turnover analytics are not supported. Supported inquiries include Customer Account Balance.';
    missingSlots = [];
    clarificationRequired = false;
  } else if (isWarehouseMovement) {
    action = 'GET_MOVEMENT_HISTORY';
    metric = 'STOCK_MOVEMENT';
    scope = 'WAREHOUSE';
    isSupported = false;
    unsupportedReason = 'Warehouse movement history and stock ledgers are not supported.';
    missingSlots = [];
    clarificationRequired = false;
    unsupportedReason = 'Warehouse movement history and stock ledgers are not supported.';
  } else {
    // Standard Supported Intent Mapping
    switch (intent) {
      case 'GET_ACCOUNT_BALANCE':
        action = 'GET_BALANCE';
        metric = 'OUTSTANDING_AMOUNT';
        scope = entities.vendor ? 'VENDOR' : 'CUSTOMER';
        isSupported = true;
        const hasSpecificCustomer = entities.customer && entities.customer.source !== 'GENERIC_MENTION';
        const hasSpecificVendor = entities.vendor && entities.vendor.source !== 'GENERIC_MENTION';
        if (!hasSpecificCustomer && !hasSpecificVendor) {
          missingSlots.push('customer');
          clarificationRequired = true;
        }
        break;

      case 'GET_EMPLOYEE_SALES':
        action = 'SALES_TURNOVER';
        metric = 'TOTAL_SALES';
        scope = 'EMPLOYEE';
        isSupported = true;
        if (!entities.employee) {
          missingSlots.push('employee');
          clarificationRequired = true;
        }
        break;

      case 'GET_STOCK_LEVEL':
        action = 'GET_STOCK';
        metric = 'AVAILABLE_QUANTITY';
        scope = entities.warehouse ? 'WAREHOUSE' : 'PRODUCT';
        if (entities.warehouse) {
          groupBy = ['WAREHOUSE'];
        }
        isSupported = true;
        break;

      case 'OUT_OF_SCOPE':
      default:
        if (options && options.domainPack && options.domainPack.intents && options.domainPack.intents[intent]) {
          const dIntent = options.domainPack.intents[intent];
          action = dIntent.action || 'UNKNOWN';
          metric = dIntent.metric || 'UNKNOWN';
          scope = dIntent.scope || 'UNKNOWN';
          isSupported = Boolean(dIntent.isSupported);
          const mandatory = dIntent.mandatorySlots || [];
          for (const mSlot of mandatory) {
            if (!entities[mSlot]) {
              missingSlots.push(mSlot);
              clarificationRequired = true;
            }
          }
        } else {
          action = 'UNKNOWN';
          metric = 'UNKNOWN';
          scope = 'UNKNOWN';
          isSupported = false;
          unsupportedReason = 'This inquiry is not within the supported ERP chatbot intents.';
        }
        break;
    }
  }
  }

  // Execution safety: Can execute handler ONLY if:
  // 1. Intent is supported
  // 2. Not ambiguous
  // 3. No missing mandatory slots
  // 4. Classification is confident
  const canExecuteHandler = Boolean(
    isSupported &&
    !isAmbiguous &&
    missingSlots.length === 0 &&
    classificationStatus === 'CONFIDENT'
  );

  const ast = {
    schemaVersion: SCHEMA_VERSION,
    queryId: generateQueryId(),
    originalQuery: query,
    normalizedQuery: safeResult.normalizedQuery || query,
    language: detectedLanguage,
    languageConfidence,
    intent,
    intentConfidence,
    classificationStatus,
    ambiguity: {
      isAmbiguous,
      reason: ambiguityReason,
      candidateIntents
    },
    action,
    metric,
    scope,
    entities,
    dateRange,
    amount,
    comparison,
    filters,
    groupBy,
    sorting,
    missingSlots,
    clarificationRequired,
    provenance: {
      engineVersion: ENGINE_VERSION,
      timestamp: new Date().toISOString(),
      isSupported,
      unsupportedReason,
      canExecuteHandler
    }
  };

  ast.validation = validateSlots(ast);

  return ast;
}

/**
 * Validate the structure and integrity of an AST object.
 * Returns { isValid: boolean, errors: string[] }
 * 
 * @param {object} ast - The AST object to validate
 * @returns {{ isValid: boolean, errors: string[] }}
 */
function validateAst(ast, options = {}) {
  const errors = [];

  if (!ast || typeof ast !== 'object') {
    return { isValid: false, errors: ['AST must be a non-null object.'] };
  }

  // 1. Root Field Validation
  if (ast.schemaVersion !== SCHEMA_VERSION) {
    errors.push(`Invalid schemaVersion: expected '${SCHEMA_VERSION}', got '${ast.schemaVersion}'`);
  }
  if (!ast.queryId || typeof ast.queryId !== 'string') {
    errors.push('Missing or invalid queryId: must be a non-empty string.');
  }
  if (typeof ast.originalQuery !== 'string') {
    errors.push('Missing or invalid originalQuery: must be a string.');
  }
  if (typeof ast.normalizedQuery !== 'string') {
    errors.push('Missing or invalid normalizedQuery: must be a string.');
  }
  if (!ALLOWED_LANGUAGES.includes(ast.language)) {
    errors.push(`Invalid language: '${ast.language}' not in allowed set.`);
  }
  if (typeof ast.languageConfidence !== 'number' || ast.languageConfidence < 0 || ast.languageConfidence > 1) {
    errors.push(`Invalid languageConfidence: must be a number between 0 and 1, got ${ast.languageConfidence}`);
  }
  const isEfsPack = !options || !options.domainPack || options.domainPack.id === 'efs-erp';
  const validIntents = !isEfsPack
    ? [...Object.keys(options.domainPack.intents || {}), 'UNKNOWN', 'OUT_OF_SCOPE']
    : (options && options.domainPack && options.domainPack.intents
        ? [...ALLOWED_INTENTS, ...Object.keys(options.domainPack.intents)]
        : ALLOWED_INTENTS);

  if (!validIntents.includes(ast.intent)) {
    errors.push(`Invalid intent: '${ast.intent}' not in allowed set.`);
  }
  if (typeof ast.intentConfidence !== 'number' || ast.intentConfidence < 0 || ast.intentConfidence > 1) {
    errors.push(`Invalid intentConfidence: must be a number between 0 and 1, got ${ast.intentConfidence}`);
  }
  if (typeof ast.classificationStatus !== 'string') {
    errors.push('Missing or invalid classificationStatus.');
  }

  // 2. Ambiguity Structure
  if (!ast.ambiguity || typeof ast.ambiguity !== 'object') {
    errors.push('Missing ambiguity object.');
  } else {
    if (typeof ast.ambiguity.isAmbiguous !== 'boolean') {
      errors.push('ambiguity.isAmbiguous must be a boolean.');
    }
    if (!Array.isArray(ast.ambiguity.candidateIntents)) {
      errors.push('ambiguity.candidateIntents must be an array.');
    }
  }

  // 3. Action, Metric, Scope
  if (typeof ast.action !== 'string') errors.push('Missing or invalid action.');
  if (typeof ast.metric !== 'string') errors.push('Missing or invalid metric.');
  if (typeof ast.scope !== 'string') errors.push('Missing or invalid scope.');

  // 4. Entity Safety Validation (CRITICAL)
  if (!ast.entities || typeof ast.entities !== 'object') {
    errors.push('Missing entities container.');
  } else {
    for (const [key, ent] of Object.entries(ast.entities)) {
      if (ent !== null) {
        if (typeof ent !== 'object') {
          errors.push(`Entity '${key}' must be null or an object.`);
          continue;
        }
        const validEntityTypes = !isEfsPack
          ? [...Object.keys(options.domainPack.entityTypes || {}).map(k => k.toUpperCase()), 'UNKNOWN']
          : (options && options.domainPack && options.domainPack.entityTypes
              ? [...ALLOWED_ENTITY_TYPES, ...Object.keys(options.domainPack.entityTypes).map(k => k.toUpperCase())]
              : ALLOWED_ENTITY_TYPES);

        if (!validEntityTypes.includes(ent.type)) {
          errors.push(`Entity '${key}' has invalid type: '${ent.type}'`);
        }
        // Strict Security Invariant: Must remain UNRESOLVED
        if (ent.resolutionStatus !== 'UNRESOLVED') {
          errors.push(`Security violation: entity '${key}' resolutionStatus must be strictly 'UNRESOLVED', got '${ent.resolutionStatus}'`);
        }
        if (ent.resolvedId !== null) {
          errors.push(`Security violation: entity '${key}' resolvedId must be strictly null, got '${ent.resolvedId}'`);
        }
        if (!Array.isArray(ent.candidateMatches) || ent.candidateMatches.length !== 0) {
          errors.push(`Entity '${key}' candidateMatches must be an empty array in this phase.`);
        }
      }
    }
  }

  // 5. Date Structure
  if (ast.dateRange !== null) {
    if (typeof ast.dateRange !== 'object') {
      errors.push('dateRange must be null or an object.');
    } else {
      if (typeof ast.dateRange.fromDate !== 'string' || typeof ast.dateRange.toDate !== 'string') {
        errors.push('dateRange must contain fromDate and toDate strings.');
      } else if (ast.dateRange.fromDate > ast.dateRange.toDate) {
        errors.push(`Date range inverted: fromDate '${ast.dateRange.fromDate}' must be <= toDate '${ast.dateRange.toDate}'`);
      }
      if (typeof ast.dateRange.isFiscal !== 'boolean') {
        errors.push('dateRange.isFiscal must be a boolean.');
      }
    }
  }

  // 6. Amount Structure
  if (ast.amount !== null) {
    if (typeof ast.amount !== 'object') {
      errors.push('amount must be null or an object.');
    } else {
      if (typeof ast.amount.normalizedValue !== 'number') {
        errors.push('amount.normalizedValue must be a number.');
      }
    }
  }

  // 7. Comparison Structure
  if (ast.comparison !== null) {
    if (typeof ast.comparison !== 'object') {
      errors.push('comparison must be null or an object.');
    } else {
      if (typeof ast.comparison.operator !== 'string') {
        errors.push('comparison.operator must be a string.');
      }
      if (!Array.isArray(ast.comparison.values)) {
        errors.push('comparison.values must be an array.');
      }
      if (typeof ast.comparison.isComplete !== 'boolean') {
        errors.push('comparison.isComplete must be a boolean.');
      }
      if (ast.comparison.isComplete) {
        if (ast.comparison.operator === 'BETWEEN' && ast.comparison.values.length !== 2) {
          errors.push(`'BETWEEN' comparison operator requires exactly 2 values, got ${ast.comparison.values.length}`);
        } else if (ast.comparison.operator !== 'BETWEEN' && ast.comparison.values.length < 1) {
          errors.push(`Comparison operator '${ast.comparison.operator}' requires at least 1 value.`);
        }
      }
      if (ast.provenance && ast.provenance.canExecuteHandler && !ast.comparison.isComplete) {
        errors.push('Execution safety violation: Incomplete comparison cannot be executed.');
      }
    }
  }

  // 8. Missing Slots & Clarification
  if (!Array.isArray(ast.missingSlots)) {
    errors.push('missingSlots must be an array.');
  }
  if (typeof ast.clarificationRequired !== 'boolean') {
    errors.push('clarificationRequired must be a boolean.');
  }
  if (Array.isArray(ast.missingSlots) && ast.missingSlots.length > 0 && !ast.clarificationRequired) {
    errors.push('Clarification must be required when there are missing mandatory slots.');
  }

  // 9. Provenance Structure
  if (!ast.provenance || typeof ast.provenance !== 'object') {
    errors.push('Missing provenance object.');
  } else {
    if (ast.provenance.engineVersion !== ENGINE_VERSION) {
      errors.push(`Invalid engineVersion in provenance: expected '${ENGINE_VERSION}', got '${ast.provenance.engineVersion}'`);
    }
    if (typeof ast.provenance.isSupported !== 'boolean') {
      errors.push('provenance.isSupported must be a boolean.');
    }
    if (typeof ast.provenance.canExecuteHandler !== 'boolean') {
      errors.push('provenance.canExecuteHandler must be a boolean.');
    }
    if (!ast.provenance.isSupported && ast.provenance.canExecuteHandler) {
      errors.push('Contradictory provenance: canExecuteHandler cannot be true when isSupported is false.');
    }
    if (ast.action === 'SALES_TURNOVER' && ast.scope === 'EMPLOYEE' && ast.provenance.canExecuteHandler) {
      if (!ast.entities || !ast.entities.employee) {
        errors.push('Execution safety violation: Employee turnover action requires employee entity.');
      }
    }
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

module.exports = {
  buildAst,
  validateAst,
  SCHEMA_VERSION,
  ENGINE_VERSION,
  ALLOWED_LANGUAGES,
  ALLOWED_INTENTS,
  ALLOWED_ENTITY_TYPES
};
