/**
 * Slot & Semantic AST Validator for Multilingual ERP NLP Engine
 * 
 * Reusable, schema-driven validation module that enforces:
 * 1. Scope-Aware Missing-Slot Requirements (BUG-5.1-01 fix: Unsupported company queries do NOT require employee slot).
 * 2. Semantic AST Validation (BUG-5.1-02 fix: Date order, BETWEEN operand counts, confidence range, provenance integrity).
 * 3. Strict Entity Security Invariants: UNRESOLVED resolutionStatus, null resolvedId, empty candidateMatches.
 * 
 * Operates purely offline without database lookups.
 */

const { getCompatibility, getSchema, INTENT_SLOT_SCHEMAS } = require('./intent-slot-schemas');

/**
 * Validate slots and semantic constraints of an AST against schema rules.
 * 
 * @param {object} ast - The AST object to validate
 * @param {object} [schemaRegistry] - Optional custom schema registry
 * @returns {{
 *   isValid: boolean,
 *   isSupported: boolean,
 *   canExecuteHandler: boolean,
 *   missingSlots: string[],
 *   invalidSlots: string[],
 *   clarificationRequired: boolean,
 *   validationErrors: string[],
 *   validationWarnings: string[],
 *   appliedSchema: string | null,
 *   errorCodes: string[]
 * }}
 */
function validateSlots(ast, schemaRegistry = INTENT_SLOT_SCHEMAS) {
  const validationErrors = [];
  const validationWarnings = [];
  const errorCodes = [];
  const missingSlots = [];
  const invalidSlots = [];

  if (!ast || typeof ast !== 'object' || (!ast.action && !ast.intent && !ast.scope)) {
    return {
      isValid: false,
      isSupported: false,
      canExecuteHandler: false,
      missingSlots: [],
      invalidSlots: [],
      clarificationRequired: false,
      validationErrors: ['AST must be a non-null object with valid action, intent, or scope.'],
      validationWarnings: [],
      appliedSchema: null,
      errorCodes: ['ERR_INVALID_AST_OBJECT']
    };
  }

  const action = ast.action || 'UNKNOWN';
  const scope = ast.scope || 'UNKNOWN';
  const intent = ast.intent || 'UNKNOWN';

  // 1. Check Action/Scope Compatibility & Schema Resolution
  let compatibility = null;
  let appliedSchemaObj = null;

  const isDomainPack = schemaRegistry && typeof schemaRegistry === 'object' && (schemaRegistry.actionScopeMatrix || schemaRegistry.intents);
  if (isDomainPack) {
    if (schemaRegistry.id && schemaRegistry.id !== 'efs-erp') {
      // Non-EFS domain pack: Strict domain isolation, NEVER fall back to EFS schemas
      if (schemaRegistry.actionScopeMatrix && schemaRegistry.actionScopeMatrix[action] && schemaRegistry.actionScopeMatrix[action][scope]) {
        compatibility = schemaRegistry.actionScopeMatrix[action][scope];
      } else {
        compatibility = null;
      }

      if (schemaRegistry.intents && schemaRegistry.intents[intent]) {
        appliedSchemaObj = schemaRegistry.intents[intent];
      } else {
        appliedSchemaObj = null;
      }
    } else {
      // EFS Domain Pack
      if (schemaRegistry.actionScopeMatrix && schemaRegistry.actionScopeMatrix[action] && schemaRegistry.actionScopeMatrix[action][scope]) {
        compatibility = schemaRegistry.actionScopeMatrix[action][scope];
      } else {
        compatibility = getCompatibility(action, scope);
      }

      if (schemaRegistry.intents && schemaRegistry.intents[intent]) {
        appliedSchemaObj = schemaRegistry.intents[intent];
      } else {
        appliedSchemaObj = getSchema(intent, action, scope);
      }
    }
  } else {
    compatibility = getCompatibility(action, scope);
    appliedSchemaObj = getSchema(intent, action, scope);
  }

  const isSupported = Boolean(compatibility && compatibility.isSupported);
  const appliedSchema = appliedSchemaObj ? (appliedSchemaObj.schemaId || intent) : null;

  // 2. Scope-Aware Missing-Slot Evaluation (BUG-5.1-01 Fix)
  // If the action/scope is NOT supported (e.g. COMPANY sales or BRANCH comparison),
  // missingSlots MUST be empty. We never demand employee for company-wide sales!
  if (isSupported && appliedSchemaObj) {
    const mandatory = appliedSchemaObj.mandatorySlots || [];

    for (const slotName of mandatory) {
      if (slotName === 'customer') {
        // Must have specific customer entity (not just generic word "customer")
        const hasSpecificCustomer = Boolean(
          ast.entities &&
          ast.entities.customer &&
          ast.entities.customer.source !== 'GENERIC_MENTION'
        );
        const hasSpecificVendor = Boolean(
          ast.entities &&
          ast.entities.vendor &&
          ast.entities.vendor.source !== 'GENERIC_MENTION'
        );
        if (!hasSpecificCustomer && !hasSpecificVendor) {
          missingSlots.push('customer');
        }
      } else if (slotName === 'vendor') {
        const hasSpecificVendor = Boolean(
          ast.entities &&
          ast.entities.vendor &&
          ast.entities.vendor.source !== 'GENERIC_MENTION'
        );
        if (!hasSpecificVendor) {
          missingSlots.push('vendor');
        }
      } else if (slotName === 'employee') {
        // Must have an employee entity
        const hasEmployee = Boolean(ast.entities && ast.entities.employee);
        if (!hasEmployee) {
          missingSlots.push('employee');
        }
      } else if (slotName === 'product') {
        const hasProduct = Boolean(ast.entities && ast.entities.product);
        if (!hasProduct) {
          missingSlots.push('product');
        }
      } else if (slotName === 'document') {
        const hasDocument = Boolean(
          (ast.entities && ast.entities.document) ||
          ast.docNo ||
          (ast.slots && ast.slots.docNo && ast.slots.docNo.isResolved) ||
          (ast.slots && ast.slots.document && ast.slots.document.isResolved)
        );
        if (!hasDocument) {
          missingSlots.push('document');
        }
      } else {
        // Generic domain-pack entity or primitive slot evaluation
        const hasSlotEntity = Boolean(ast.entities && ast.entities[slotName]);
        const hasSlotPrimitive = Boolean(ast.slots && ast.slots[slotName] && ast.slots[slotName].isResolved);
        if (!hasSlotEntity && !hasSlotPrimitive) {
          missingSlots.push(slotName);
        }
      }
    }
  }

  // 3. Clarification Determination
  const isAmbiguous = Boolean(ast.ambiguity && ast.ambiguity.isAmbiguous);
  let clarificationRequired = isAmbiguous || missingSlots.length > 0;

  if (missingSlots.length > 0) {
    errorCodes.push('ERR_MISSING_MANDATORY_SLOT');
    validationWarnings.push(`Missing mandatory slots for schema ${appliedSchema}: ${missingSlots.join(', ')}`);
  }
  if (isAmbiguous) {
    errorCodes.push('ERR_AMBIGUOUS_QUERY');
    validationWarnings.push(`Query is ambiguous: ${ast.ambiguity ? ast.ambiguity.reason : 'AMBIGUOUS'}`);
  }

  // 4. Execution Eligibility
  const isConfident = ast.classificationStatus === 'CONFIDENT';
  const canExecuteHandler = Boolean(
    isSupported &&
    !isAmbiguous &&
    missingSlots.length === 0 &&
    isConfident
  );

  // 5. Semantic Invariant Validation (BUG-5.1-02 Fix)

  // 5.1 Date Range Invariant: fromDate cannot exceed toDate
  if (ast.dateRange && typeof ast.dateRange === 'object') {
    const { fromDate, toDate } = ast.dateRange;
    if (typeof fromDate === 'string' && typeof toDate === 'string') {
      if (fromDate > toDate) {
        validationErrors.push(`Date range start date (${fromDate}) cannot exceed end date (${toDate}).`);
        errorCodes.push('ERR_DATE_RANGE_INVERTED');
        invalidSlots.push('dateRange');
      }
    }
  }

  // 5.2 Comparison Invariant: BETWEEN requires exactly 2 values; others require >= 1
  if (ast.comparison && typeof ast.comparison === 'object') {
    const { operator, values, isComplete } = ast.comparison;
    const valArr = Array.isArray(values) ? values : [];

    if (operator === 'BETWEEN') {
      if (valArr.length !== 2) {
        validationErrors.push(`BETWEEN comparison requires exactly 2 operand values, got ${valArr.length}.`);
        errorCodes.push('ERR_BETWEEN_OPERAND_COUNT');
        invalidSlots.push('comparison');
      }
    } else if (['GT', 'GTE', 'LT', 'LTE', 'EQ'].includes(operator)) {
      if (valArr.length < 1) {
        validationErrors.push(`Comparison operator ${operator} requires at least one operand value.`);
        errorCodes.push('ERR_COMPARISON_MISSING_OPERAND');
        invalidSlots.push('comparison');
      }
    }
  }

  // 5.3 Confidence Scores Range (0.0 to 1.0)
  if (typeof ast.intentConfidence === 'number') {
    if (ast.intentConfidence < 0 || ast.intentConfidence > 1) {
      validationErrors.push(`Intent confidence out of bounds: must be between 0 and 1, got ${ast.intentConfidence}.`);
      errorCodes.push('ERR_CONFIDENCE_OUT_OF_BOUNDS');
    }
  }
  if (typeof ast.languageConfidence === 'number') {
    if (ast.languageConfidence < 0 || ast.languageConfidence > 1) {
      validationErrors.push(`Language confidence out of bounds: must be between 0 and 1, got ${ast.languageConfidence}.`);
      errorCodes.push('ERR_CONFIDENCE_OUT_OF_BOUNDS');
    }
  }

  // 5.4 Contradictory Provenance Invariants
  if (ast.provenance && typeof ast.provenance === 'object') {
    // Invariant: Unsupported action cannot be executable
    if (!isSupported && ast.provenance.canExecuteHandler) {
      validationErrors.push('Contradictory provenance: isSupported is false but canExecuteHandler is true.');
      errorCodes.push('ERR_UNSUPPORTED_ACTION_EXECUTABLE');
    }
    // Invariant: Missing slot cannot be executable
    if (isSupported && missingSlots.length > 0 && ast.provenance.canExecuteHandler) {
      validationErrors.push('Contradictory provenance: missing mandatory slots but canExecuteHandler is true.');
      errorCodes.push('ERR_MISSING_SLOT_EXECUTABLE');
    }
    // Invariant: Ambiguity cannot be executable
    if (isAmbiguous && ast.provenance.canExecuteHandler) {
      validationErrors.push('Contradictory provenance: query is ambiguous but canExecuteHandler is true.');
      errorCodes.push('ERR_AMBIGUOUS_ACTION_EXECUTABLE');
    }
    // Invariant: Unknown action cannot be supported
    if (action === 'UNKNOWN' && ast.provenance.isSupported) {
      validationErrors.push('Contradictory provenance: action is UNKNOWN but isSupported is true.');
      errorCodes.push('ERR_UNKNOWN_ACTION_SUPPORTED');
    }
    // Invariant: Missing slot clarification contradiction
    if (typeof ast.clarificationRequired === 'boolean' && !ast.clarificationRequired && (missingSlots.length > 0 || (Array.isArray(ast.missingSlots) && ast.missingSlots.length > 0))) {
      validationErrors.push('Contradictory clarification state: missing mandatory slots require clarificationRequired to be true.');
      errorCodes.push('ERR_CLARIFICATION_CONTRADICTION');
    }
  }

  // 5.5 Action / Entity Semantic Prerequisites
  if (action === 'SALES_TURNOVER' && scope === 'EMPLOYEE' && ast.provenance && ast.provenance.canExecuteHandler) {
    if (!ast.entities || !ast.entities.employee) {
      validationErrors.push('Employee-specific sales turnover action cannot execute without an employee entity.');
      errorCodes.push('ERR_EMPLOYEE_ACTION_WITHOUT_EMPLOYEE');
    }
  }

  // 5.6 Entity Security Invariants
  if (ast.entities && typeof ast.entities === 'object') {
    for (const [key, ent] of Object.entries(ast.entities)) {
      if (ent !== null && typeof ent === 'object') {
        if (ent.resolutionStatus !== 'UNRESOLVED') {
          validationErrors.push(`Security violation: entity '${key}' resolutionStatus must be strictly 'UNRESOLVED', got '${ent.resolutionStatus}'.`);
          errorCodes.push('ERR_ENTITY_SECURITY_VIOLATION');
        }
        if (ent.resolvedId !== null) {
          validationErrors.push(`Security violation: entity '${key}' resolvedId must be strictly null, got '${ent.resolvedId}'.`);
          errorCodes.push('ERR_ENTITY_SECURITY_VIOLATION');
        }
        if (!Array.isArray(ent.candidateMatches) || ent.candidateMatches.length !== 0) {
          validationErrors.push(`Entity '${key}' candidateMatches must be an empty array in this phase.`);
          errorCodes.push('ERR_ENTITY_SECURITY_VIOLATION');
        }
      }
    }
  }

  // 5.7 Clarification Consistency
  if (ast.clarificationRequired && !isAmbiguous && missingSlots.length === 0 && (!ast.provenance || !ast.provenance.unsupportedReason)) {
    validationErrors.push('clarificationRequired is true but no explanation, ambiguity, or missing slots are specified.');
    errorCodes.push('ERR_UNEXPLAINED_CLARIFICATION');
  }

  const isValid = validationErrors.length === 0;

  return {
    isValid,
    isSupported,
    canExecuteHandler: isValid ? canExecuteHandler : false,
    missingSlots,
    invalidSlots,
    clarificationRequired,
    validationErrors,
    validationWarnings,
    appliedSchema,
    errorCodes
  };
}

module.exports = {
  validateSlots
};
