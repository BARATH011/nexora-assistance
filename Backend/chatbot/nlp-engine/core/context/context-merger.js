/**
 * Deterministic Context & AST Merger
 * 
 * Implements deterministic context merging across all 12 follow-up categories.
 * Preserves existing valid context, applies precise slot/entity replacements,
 * supports clarification workflows, and produces a strongly typed AST.
 * 
 * Strict Security Invariant:
 * Every entity merged into context or AST strictly maintains:
 * - resolutionStatus: "UNRESOLVED"
 * - resolvedId: null
 * - candidateMatches: []
 */

const { cloneContext, createEmptyContext, LIMITS } = require('./context-schema');
const { CATEGORIES } = require('./context-resolver');
const { cleanMention } = require('./context-language');
const { extractEntities } = require('../entity-extractor');
const { resolveDateSlot } = require('../date-slot-resolver');
const { extractComparison } = require('../comparison-extractor');
const { getSchema } = require('../intent-slot-schemas');

/**
 * Format an entity mention into canonical unresolved entity object.
 */
function createUnresolvedEntity(mention, type, source = 'CONTEXT_FOLLOW_UP') {
  if (!mention) return null;
  return {
    type: type || 'UNKNOWN',
    originalText: mention,
    normalizedText: typeof mention === 'string' ? mention.trim() : '',
    code: null,
    confidence: 0.95,
    source,
    resolutionStatus: 'UNRESOLVED',
    resolvedId: null,
    candidateMatches: []
  };
}

/**
 * Merge an incoming turn result into active context according to category rules.
 * 
 * @param {object|null} priorContext - Existing ConversationContext
 * @param {object} currentTurnResult - Result of processQuery() for current turn
 * @param {{ category: string, details: object }} resolution - Output of resolveFollowUpCategory
 * @returns {{ mergedContext: object, mergedAst: object }}
 */
function mergeContextAndAst(priorContext, currentTurnResult, resolution) {
  const query = currentTurnResult ? currentTurnResult.originalQuery || '' : '';
  const now = new Date().toISOString();

  // If no prior context or category is NEW_QUERY
  if (!priorContext || resolution.category === CATEGORIES.NEW_QUERY) {
    const rawAst = currentTurnResult.ast;
    const newContext = createEmptyContext({
      sessionId: priorContext ? priorContext.sessionId : 'ctx_' + Date.now().toString(16),
      tenantIdHash: priorContext ? priorContext.tenantIdHash : 'ten_default',
      userIdHash: priorContext ? priorContext.userIdHash : 'usr_default'
    });

    newContext.turnId = 'turn_01';
    newContext.semanticState.activeIntent = rawAst.intent;
    newContext.semanticState.activeAction = rawAst.action;
    newContext.semanticState.activeMetric = rawAst.metric;
    newContext.semanticState.activeScope = rawAst.scope;
    newContext.semanticState.isSupported = Boolean(rawAst.provenance && rawAst.provenance.isSupported);
    newContext.semanticState.entities = { ...(rawAst.entities || {}) };
    newContext.semanticState.temporal.dateRange = rawAst.dateRange || null;
    newContext.semanticState.numeric.amount = rawAst.amount || null;
    newContext.semanticState.comparison = rawAst.comparison || null;
    newContext.semanticState.filters = Array.isArray(rawAst.filters) ? [...rawAst.filters] : [];
    newContext.semanticState.groupBy = Array.isArray(rawAst.groupBy) ? [...rawAst.groupBy] : [];
    newContext.semanticState.sorting = rawAst.sorting || null;

    newContext.provenance.lastTurnQuery = query;
    newContext.provenance.detectedLanguage = currentTurnResult.detectedLanguage || 'UNKNOWN';
    newContext.provenance.mergeHistory.push({
      turn: 1,
      category: CATEGORIES.NEW_QUERY,
      query,
      intent: rawAst.intent
    });

    // Automatic Clarification State Initialization for Turn 1
    if (rawAst.provenance?.isSupported !== false && rawAst.missingSlots && rawAst.missingSlots.length > 0) {
      const targetSlot = rawAst.missingSlots[0];
      newContext.clarificationState = {
        status: 'PENDING',
        promptCode: `MISSING_${targetSlot.toUpperCase()}`,
        missingSlot: targetSlot,
        targetSchema: rawAst.validation?.appliedSchema || rawAst.intent,
        initiatedTurnId: newContext.turnId,
        attemptCount: 1,
        maxAttempts: 3
      };
    }

    return { mergedContext: newContext, mergedAst: rawAst };
  }

  // Work on a deep clone of the prior context
  const nextContext = cloneContext(priorContext);
  const nextTurnNum = (nextContext.provenance.mergeHistory.length || 0) + 1;
  nextContext.previousTurnId = nextContext.turnId;
  nextContext.turnId = `turn_0${nextTurnNum}`;
  nextContext.updatedAt = now;
  nextContext.provenance.lastTurnQuery = query;
  nextContext.provenance.detectedLanguage = currentTurnResult.detectedLanguage || 'UNKNOWN';

  const s = nextContext.semanticState;

  switch (resolution.category) {
    case CATEGORIES.EXPLICIT_RESET: {
      // If reset contains a new query (e.g. "Now show customer balance")
      if (currentTurnResult.intent && currentTurnResult.intent !== 'UNKNOWN' && currentTurnResult.intent !== 'OUT_OF_SCOPE') {
        const rawAst = currentTurnResult.ast;
        s.activeIntent = rawAst.intent;
        s.activeAction = rawAst.action;
        s.activeMetric = rawAst.metric;
        s.activeScope = rawAst.scope;
        s.isSupported = Boolean(rawAst.provenance && rawAst.provenance.isSupported);
        s.entities = { ...(rawAst.entities || {}) };
        s.temporal.dateRange = rawAst.dateRange || null;
        s.comparison = null;
        s.filters = [];
      } else {
        // Bare reset/cancel: clear entities and temporal constraints
        s.entities = { customer: null, employee: null, product: null, warehouse: null, branch: null, vendor: null, company: null };
        s.temporal.dateRange = null;
        s.comparison = null;
        s.filters = [];
        nextContext.clarificationState.status = 'CANCELLED';
      }
      break;
    }

    case CATEGORIES.ENTITY_REPLACEMENT: {
      const mention = resolution.details.replacementMention;
      // Determine target entity slot from activeScope
      if (s.activeScope === 'EMPLOYEE' || s.activeIntent === 'GET_EMPLOYEE_SALES') {
        s.entities.employee = createUnresolvedEntity(mention, 'EMPLOYEE', 'CONTEXT_REPLACEMENT');
      } else if (s.activeScope === 'CUSTOMER' || s.activeIntent === 'GET_ACCOUNT_BALANCE') {
        s.entities.customer = createUnresolvedEntity(mention, 'CUSTOMER', 'CONTEXT_REPLACEMENT');
      } else if (s.activeScope === 'PRODUCT' || s.activeIntent === 'GET_STOCK_LEVEL') {
        s.entities.product = createUnresolvedEntity(mention, 'PRODUCT', 'CONTEXT_REPLACEMENT');
      } else {
        // Fallback: check extracted entity type in current turn
        if (currentTurnResult.ast?.entities?.employee) s.entities.employee = currentTurnResult.ast.entities.employee;
        else if (currentTurnResult.ast?.entities?.customer) s.entities.customer = currentTurnResult.ast.entities.customer;
        else if (currentTurnResult.ast?.entities?.product) s.entities.product = currentTurnResult.ast.entities.product;
      }
      break;
    }

    case CATEGORIES.ENTITY_ADDITION: {
      // Additive entity: e.g. "Also Arun"
      // Single-employee queries cannot hold multiple employees in schema GET_EMPLOYEE_SALES_EMPLOYEE
      nextContext.clarificationState = {
        status: 'AMBIGUOUS',
        promptCode: 'CLARIFY_ADDITIVE_ENTITY',
        missingSlot: null,
        targetSchema: s.activeIntent,
        initiatedTurnId: nextContext.turnId
      };
      break;
    }

    case CATEGORIES.DATE_REPLACEMENT:
    case CATEGORIES.DATE_ADDITION: {
      const dateSlot = resolution.details.dateSlot || currentTurnResult.slots?.date;
      if (dateSlot && dateSlot.isResolved) {
        s.temporal.dateRange = {
          fromDate: dateSlot.fromDate,
          toDate: dateSlot.toDate,
          type: dateSlot.dateType || 'EXACT',
          expression: dateSlot.dateExpression || query,
          isFiscal: Boolean(dateSlot.dateType === 'FINANCIAL_YEAR' || dateSlot.dateType === 'LAST_FINANCIAL_YEAR')
        };
      }
      break;
    }

    case CATEGORIES.COMPARISON_ADDITION: {
      const comp = extractComparison(query);
      const targetPeriod = query.replace(/^(?:compare|compared\s+to|versus|vs|with|to)\s+/i, '').trim();
      const valArr = (comp && Array.isArray(comp.values) && comp.values.length > 0)
        ? comp.values
        : [targetPeriod || 'PREVIOUS_PERIOD'];

      s.comparison = {
        operator: (comp && comp.operator) || 'COMPARE_PERIOD',
        operatorText: (comp && comp.operatorText) || query,
        values: valArr,
        isComplete: true
      };
      break;
    }

    case CATEGORIES.FILTER_ADDITION: {
      const filterMention = resolution.details.filterMention;
      if (filterMention) {
        if (!s.filters.includes(filterMention)) {
          s.filters.push(filterMention);
        }
        // If filter specifies warehouse (e.g. "warehouse 8" or "Chennai warehouse" or "WH-01")
        if (/warehouse|கிடங்கு/i.test(filterMention) || /warehouse|கிடங்கு/i.test(query) || /WH-\d+/i.test(filterMention)) {
          s.entities.warehouse = createUnresolvedEntity(filterMention, 'WAREHOUSE', 'FILTER_ADDITION');
        }
        // If filter specifies branch (e.g. "Chennai branch" or "in Chennai branch")
        if (/branch|கிளை/i.test(filterMention) || /\bbranch\b|கிளை/i.test(query)) {
          s.entities.branch = createUnresolvedEntity(filterMention, 'BRANCH', 'FILTER_ADDITION');
        }
      }
      break;
    }

    case CATEGORIES.FILTER_REMOVAL: {
      s.filters = [];
      s.entities.warehouse = null;
      s.entities.branch = null;
      break;
    }

    case CATEGORIES.CLARIFICATION_ANSWER: {
      const missingSlot = resolution.details.missingSlot;
      const answer = resolution.details.answerQuery;

      // Prefer extracted entity from current turn NLP result if present
      const extractedEnt = currentTurnResult.ast?.entities?.[missingSlot];
      if (extractedEnt) {
        s.entities[missingSlot] = extractedEnt;
      } else {
        const cleanAns = cleanMention(answer) || answer;
        if (missingSlot === 'employee') {
          s.entities.employee = createUnresolvedEntity(cleanAns, 'EMPLOYEE', 'CLARIFICATION_ANSWER');
        } else if (missingSlot === 'customer') {
          s.entities.customer = createUnresolvedEntity(cleanAns, 'CUSTOMER', 'CLARIFICATION_ANSWER');
        } else if (missingSlot === 'product') {
          s.entities.product = createUnresolvedEntity(cleanAns, 'PRODUCT', 'CLARIFICATION_ANSWER');
        }
      }

      nextContext.clarificationState = {
        status: 'ANSWERED',
        promptCode: null,
        missingSlot: null,
        targetSchema: null,
        initiatedTurnId: null,
        attemptCount: 0,
        maxAttempts: 3
      };
      break;
    }

    case CATEGORIES.AMBIGUOUS: {
      const priorCount = nextContext.clarificationState?.attemptCount || 0;
      const priorSlot = nextContext.clarificationState?.missingSlot || null;
      const priorSchema = nextContext.clarificationState?.targetSchema || s.activeIntent;
      const priorTurn = nextContext.clarificationState?.initiatedTurnId || nextContext.turnId;
      const maxAttempts = nextContext.clarificationState?.maxAttempts || 3;
      const newCount = priorCount + 1;
      const isExpired = newCount >= maxAttempts;

      nextContext.clarificationState = {
        status: isExpired ? 'EXPIRED' : 'AMBIGUOUS',
        promptCode: isExpired ? 'CLARIFICATION_MAX_ATTEMPTS_EXCEEDED' : 'CLARIFY_AMBIGUOUS_FOLLOW_UP',
        missingSlot: priorSlot,
        targetSchema: priorSchema,
        initiatedTurnId: priorTurn,
        attemptCount: newCount,
        maxAttempts
      };
      break;
    }

    case CATEGORIES.UNSUPPORTED_FOLLOW_UP: {
      s.isSupported = false;
      if (query.toLowerCase().includes('company-wide') || query.toLowerCase().includes('company sales')) {
        s.activeScope = 'COMPANY';
      }
      break;
    }

    case CATEGORIES.FOLLOW_UP:
    default: {
      // Merge any newly detected entities without overwriting existing ones
      const currEnt = currentTurnResult.ast?.entities || {};
      for (const [key, ent] of Object.entries(currEnt)) {
        if (ent && !s.entities[key]) {
          s.entities[key] = ent;
        }
      }
      // Merge date if present and not already set
      if (!s.temporal.dateRange && currentTurnResult.ast?.dateRange) {
        s.temporal.dateRange = currentTurnResult.ast.dateRange;
      }
      break;
    }
  }

  // Update merge history (capped to MAX_RETAINED_TURNS)
  nextContext.provenance.mergeHistory.push({
    turn: nextTurnNum,
    category: resolution.category,
    query,
    intent: s.activeIntent
  });

  while (nextContext.provenance.mergeHistory.length > LIMITS.MAX_RETAINED_TURNS) {
    nextContext.provenance.mergeHistory.shift();
  }

  // Construct the updated strongly typed AST
  const schema = getSchema(s.activeIntent, s.activeAction, s.activeScope);
  const isSupported = Boolean(schema && schema.isSupported && s.isSupported);

  // Evaluate missing slots against schema
  const missingSlots = [];
  if (isSupported && schema && schema.mandatorySlots) {
    for (const slotName of schema.mandatorySlots) {
      if (slotName === 'customer' && !s.entities.customer) missingSlots.push('customer');
      if (slotName === 'employee' && !s.entities.employee) missingSlots.push('employee');
      if (slotName === 'product' && !s.entities.product) missingSlots.push('product');
    }
  }

  // Update clarification state deterministically
  if (isSupported && missingSlots.length > 0) {
    if (nextContext.clarificationState.status === 'PENDING') {
      if (resolution.category === CATEGORIES.CLARIFICATION_ANSWER) {
        nextContext.clarificationState.missingSlot = missingSlots[0];
        nextContext.clarificationState.promptCode = `MISSING_${missingSlots[0].toUpperCase()}`;
        nextContext.clarificationState.attemptCount = 1;
      } else {
        nextContext.clarificationState.attemptCount = (nextContext.clarificationState.attemptCount || 1) + 1;
        if (nextContext.clarificationState.attemptCount >= (nextContext.clarificationState.maxAttempts || 3)) {
          nextContext.clarificationState.status = 'EXPIRED';
        }
      }
    } else if (nextContext.clarificationState.status === 'NONE') {
      const targetSlot = missingSlots[0];
      nextContext.clarificationState = {
        status: 'PENDING',
        promptCode: `MISSING_${targetSlot.toUpperCase()}`,
        missingSlot: targetSlot,
        targetSchema: schema.schemaId || s.activeIntent,
        initiatedTurnId: nextContext.turnId,
        attemptCount: 1,
        maxAttempts: 3
      };
    }
  } else if (missingSlots.length === 0) {
    if (nextContext.clarificationState.status === 'PENDING') {
      nextContext.clarificationState.status = 'ANSWERED';
      nextContext.clarificationState.promptCode = null;
      nextContext.clarificationState.missingSlot = null;
    }
  }

  const isClarificationReq = missingSlots.length > 0 || nextContext.clarificationState.status === 'AMBIGUOUS' || nextContext.clarificationState.status === 'PENDING';

  const mergedAst = {
    schemaVersion: '1.0.0',
    queryId: `ast_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 8)}`,
    originalQuery: query,
    normalizedQuery: currentTurnResult.normalizedQuery || query,
    language: currentTurnResult.detectedLanguage || 'UNKNOWN',
    languageConfidence: 1.0,
    intent: s.activeIntent,
    intentConfidence: 0.95,
    classificationStatus: 'CONFIDENT',
    ambiguity: {
      isAmbiguous: nextContext.clarificationState.status === 'AMBIGUOUS',
      reason: nextContext.clarificationState.status === 'AMBIGUOUS' ? 'AMBIGUOUS_FOLLOW_UP' : 'NONE',
      candidateIntents: []
    },
    action: s.activeAction,
    metric: s.activeMetric,
    scope: s.activeScope,
    entities: { ...s.entities },
    dateRange: s.temporal.dateRange,
    amount: s.numeric.amount,
    comparison: s.comparison,
    filters: [...s.filters],
    groupBy: [...s.groupBy],
    sorting: s.sorting,
    missingSlots,
    clarificationRequired: isClarificationReq,
    provenance: {
      engineVersion: '5.1.0',
      timestamp: now,
      isSupported,
      unsupportedReason: isSupported ? null : 'Operation or scope not supported in conversational interface.',
      canExecuteHandler: isSupported && missingSlots.length === 0 && !isClarificationReq
    }
  };

  return { mergedContext: nextContext, mergedAst };
}

module.exports = {
  createUnresolvedEntity,
  mergeContextAndAst
};
