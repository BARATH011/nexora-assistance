/**
 * Multilingual Slot Resolver for Nexora ERP NLP Engine
 * 
 * Aggregates:
 * - Entity Extraction (Customer, Employee, Product, Warehouse, Branch)
 * - Date Slot Resolution (Relative & Absolute Date Ranges, Indian Fiscal Year)
 * - Amount Slot Resolution (Standard Numbers, Indian Multipliers, Currency)
 * - Comparison Operator Extraction (GT, GTE, LT, LTE, EQ, BETWEEN)
 * 
 * Provides an isolated, pure-function slot resolution interface contract.
 * Does not perform database lookups or execute business logic.
 */

const { extractEntities } = require('./entity-extractor');
const { resolveDateSlot } = require('./date-slot-resolver');
const { resolveAmountSlot } = require('./amount-slot-resolver');
const { extractComparison } = require('./comparison-extractor');

/**
 * Resolve all entities and structured slots from a user query.
 * 
 * @param {string} query - Natural language query
 * @param {object} [options] - Configuration options
 * @param {Date|string} [options.refDate=new Date()] - Explicit reference date for date calculations
 * @param {string} [options.detectedLanguage] - Optional pre-detected language
 * @param {string} [options.intent] - Optional pre-classified intent
 * @param {boolean} [options.needsClarification] - Optional classification clarification flag
 * @returns {{
 *   language: string|null,
 *   intent: string|null,
 *   entities: {
 *     customer: object|null,
 *     employee: object|null,
 *     product: object|null,
 *     warehouse: object|null,
 *     branch: object|null
 *   },
 *   slots: {
 *     date: object|null,
 *     amount: object|null,
 *     comparison: object|null
 *   },
 *   needsClarification: boolean
 * }}
 */
function resolveSlots(query, options = {}) {
  const safeQuery = typeof query === 'string' ? query : '';
  const refDate = options.refDate || new Date();

  // 1. Extract Entities
  const entities = extractEntities(safeQuery, {
    detectedLanguage: options.detectedLanguage,
    domainPack: options.domainPack
  });

  // 2. Resolve Date Slot
  const dateSlot = resolveDateSlot(safeQuery, { refDate });
  const hasValidDate = dateSlot && (dateSlot.dateExpression !== null || dateSlot.isResolved);

  // 3. Resolve Amount Slot
  const amountSlot = resolveAmountSlot(safeQuery);

  // 4. Extract Comparison Operator
  const comparisonSlot = extractComparison(safeQuery, amountSlot);

  // Ambiguity determination on slot level
  let slotClarification = Boolean(options.needsClarification);

  // If comparison operator is BETWEEN but is incomplete, flag for clarification
  if (comparisonSlot && comparisonSlot.operator === 'BETWEEN' && !comparisonSlot.isComplete) {
    slotClarification = true;
  }

  // If date was detected but has error (e.g. invalid calendar date or conflict), flag for clarification
  if (dateSlot && dateSlot.error) {
    slotClarification = true;
  }

  return {
    language: options.detectedLanguage || null,
    intent: options.intent || null,
    entities,
    slots: {
      date: hasValidDate ? dateSlot : null,
      amount: amountSlot,
      comparison: comparisonSlot
    },
    needsClarification: slotClarification
  };
}

module.exports = {
  resolveSlots
};
