/**
 * Context & AST Validator with Atomic Rollback Gating
 * 
 * Enforces double-gate validation on merged conversational output:
 * Gate 1: validateAst(ast) - AST structural, type, and field integrity.
 * Gate 2: validateSlots(ast) - Schema compatibility, mandatory slots, date order, operand bounds.
 * Gate 3: validateContextSchema(context) - State limits, TTL, byte size, entity invariants.
 * 
 * Atomic Rollback:
 * If any gate rejects the merged output, the proposed update is aborted,
 * the previous valid context is preserved intact, and structured errors are returned.
 */

const { validateAst } = require('../ast-builder');
const { validateSlots } = require('../slot-validator');
const { validateContextSchema } = require('./context-schema');

/**
 * Validate a candidate merged context and AST.
 * 
 * @param {object} candidateAst - The merged AST to validate
 * @param {object} candidateContext - The proposed updated ConversationContext
 * @returns {{
 *   isValid: boolean,
 *   astErrors: string[],
 *   slotErrors: string[],
 *   contextErrors: string[],
 *   slotValidationResult: object|null
 * }}
 */
function validateMergedState(candidateAst, candidateContext, options = {}) {
  const astErrors = [];
  const slotErrors = [];
  const contextErrors = [];

  // Gate 1: AST Structural Validation
  const astVal = validateAst(candidateAst, options);
  if (!astVal.isValid) {
    astErrors.push(...(astVal.errors || []));
  }

  // Gate 2: Semantic Slot & Invariant Validation
  const schemaRegistry = options && (options.domainPack || options.schemaRegistry);
  const slotVal = validateSlots(candidateAst, schemaRegistry);
  if (!slotVal.isValid) {
    slotErrors.push(...(slotVal.validationErrors || []));
  }

  // Gate 3: Context Schema & Security Invariant Validation
  const ctxVal = validateContextSchema(candidateContext, options);
  if (!ctxVal.isValid) {
    contextErrors.push(...(ctxVal.errors || []));
  }

  // Strict Security Invariant Verification on all entities
  const entities = candidateAst.entities || {};
  for (const [key, ent] of Object.entries(entities)) {
    if (ent) {
      if (ent.resolutionStatus !== 'UNRESOLVED') {
        slotErrors.push(`Security violation: entity '${key}' resolutionStatus must be strictly 'UNRESOLVED', got '${ent.resolutionStatus}'.`);
      }
      if (ent.resolvedId !== null && ent.resolvedId !== undefined) {
        slotErrors.push(`Security violation: entity '${key}' resolvedId must be strictly null, got '${ent.resolvedId}'.`);
      }
      if (!Array.isArray(ent.candidateMatches) || ent.candidateMatches.length > 0) {
        slotErrors.push(`Security violation: entity '${key}' candidateMatches must be empty array.`);
      }
    }
  }

  const isValid = astErrors.length === 0 && slotErrors.length === 0 && contextErrors.length === 0;

  return {
    isValid,
    astErrors,
    slotErrors,
    contextErrors,
    slotValidationResult: slotVal
  };
}

module.exports = {
  validateMergedState
};

