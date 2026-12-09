/**
 * Deterministic Follow-Up Query Categorizer & Context Resolver
 * 
 * Classifies an incoming query in relation to prior context into one of
 * the 12 canonical follow-up categories defined in the Phase 5.3.0 Blueprint.
 */

const {
  isExplicitReset,
  detectEntityReplacement,
  detectEntityAddition,
  isComparisonFollowUp,
  detectFilterAddition,
  isFilterRemoval,
  isAmbiguousFollowUp
} = require('./context-language');

const CATEGORIES = {
  NEW_QUERY: 'NEW_QUERY',
  FOLLOW_UP: 'FOLLOW_UP',
  ENTITY_REPLACEMENT: 'ENTITY_REPLACEMENT',
  ENTITY_ADDITION: 'ENTITY_ADDITION',
  DATE_REPLACEMENT: 'DATE_REPLACEMENT',
  DATE_ADDITION: 'DATE_ADDITION',
  COMPARISON_ADDITION: 'COMPARISON_ADDITION',
  FILTER_ADDITION: 'FILTER_ADDITION',
  FILTER_REMOVAL: 'FILTER_REMOVAL',
  CLARIFICATION_ANSWER: 'CLARIFICATION_ANSWER',
  EXPLICIT_RESET: 'EXPLICIT_RESET',
  AMBIGUOUS: 'AMBIGUOUS',
  UNSUPPORTED_FOLLOW_UP: 'UNSUPPORTED_FOLLOW_UP'
};

/**
 * Check if an out-of-scope query is an independent general inquiry rather than an elliptical follow-up.
 */
function isIndependentGeneralQuery(query) {
  if (!query) return false;
  const lower = query.toLowerCase().trim();
  // Never consider entity replacement/addition questions as general independent queries
  if (/^(?:what\s+about|how\s+about|who\s+about)\b/i.test(lower)) return false;
  const generalPatterns = [
    /^(?:who\s+wrote|what\s+is\s+the\s+weather|what\s+is\s+weather|tell\s+me\s+a\s+joke|how\s+far\s+is|who\s+is\s+the\s+president)/i,
    /\b(?:weather|joke|shakespeare|hamlet|moon|sun|capital\s+of)\b/i
  ];
  return generalPatterns.some(p => p.test(lower));
}

/**
 * Determine the follow-up category of an incoming query given existing context.
 * 
 * @param {object} currentTurnResult - The processQuery() result for current turn
 * @param {object|null} context - The existing ConversationContext or null
 * @returns {{ category: string, details: object }}
 */
function resolveFollowUpCategory(currentTurnResult, context) {
  const query = currentTurnResult ? currentTurnResult.originalQuery || '' : '';
  const queryLower = query.toLowerCase().trim();
  const currentIntent = currentTurnResult ? currentTurnResult.intent : 'UNKNOWN';

  // 1. If no previous context or prior intent was UNKNOWN, strictly NEW_QUERY
  if (!context || !context.semanticState || context.semanticState.activeIntent === 'UNKNOWN') {
    return {
      category: CATEGORIES.NEW_QUERY,
      details: { reason: 'NO_PREVIOUS_CONTEXT' }
    };
  }

  // 2. Check Explicit Reset / Cancel
  if (isExplicitReset(query)) {
    return {
      category: CATEGORIES.EXPLICIT_RESET,
      details: { query }
    };
  }

  // 3. General Out-Of-Scope inquiries (e.g. "Who wrote Hamlet?", "What is the weather today?")
  if (currentIntent === 'OUT_OF_SCOPE' && isIndependentGeneralQuery(query)) {
    return {
      category: CATEGORIES.NEW_QUERY,
      details: { reason: 'INDEPENDENT_GENERAL_QUERY' }
    };
  }

  // 4. Check Pending Clarification Answer
  const clar = context.clarificationState;
  if (clar && clar.status === 'PENDING') {
    // 4a. Check Ambiguous Demonstrative / Pronoun during clarification
    if (isAmbiguousFollowUp(query)) {
      return {
        category: CATEGORIES.AMBIGUOUS,
        details: { reason: 'UNRESOLVABLE_PRONOUN_OR_DEMONSTRATIVE', query }
      };
    }

    // 4b. Check if user switched to an entirely different intent
    if (currentTurnResult && currentTurnResult.intent !== 'OUT_OF_SCOPE' && currentTurnResult.intent !== 'UNKNOWN') {
      const activeIntent = context.semanticState && context.semanticState.activeIntent;
      if (activeIntent && currentTurnResult.intent !== activeIntent) {
        return {
          category: CATEGORIES.NEW_QUERY,
          details: { reason: 'INTENT_SWITCH_DURING_CLARIFICATION', previousIntent: activeIntent, newIntent: currentTurnResult.intent }
        };
      }
    }

    if (query.trim().length > 0) {
      return {
        category: CATEGORIES.CLARIFICATION_ANSWER,
        details: { missingSlot: clar.missingSlot, targetSchema: clar.targetSchema, answerQuery: query }
      };
    }
  }

  // 5. Check Ambiguous Demonstrative / Pronoun
  if (isAmbiguousFollowUp(query)) {
    return {
      category: CATEGORIES.AMBIGUOUS,
      details: { reason: 'UNRESOLVABLE_PRONOUN_OR_DEMONSTRATIVE', query }
    };
  }

  // 6. Check Unsupported Follow-Up early (e.g. branch comparison, company-wide sales)
  if (queryLower.includes('compare all branches') || queryLower.includes('company-wide sales') || queryLower.includes('company sales')) {
    return {
      category: CATEGORIES.UNSUPPORTED_FOLLOW_UP,
      details: { query }
    };
  }

  // 7. Check Filter Addition ("Only warehouse 8", "in Chennai branch", "சென்னை கிடங்கில் மட்டும்")
  const filterTarget = detectFilterAddition(query);
  if (filterTarget) {
    return {
      category: CATEGORIES.FILTER_ADDITION,
      details: { filterMention: filterTarget }
    };
  }

  // 8. Check Filter Removal ("All warehouses", "clear filters")
  if (isFilterRemoval(query)) {
    return {
      category: CATEGORIES.FILTER_REMOVAL,
      details: { query }
    };
  }

  // 9. Check Explicit Entity Swap ("Show Arun instead", "what about Priya?", "for Priya", "Arun ah kaatu")
  const replacementTarget = detectEntityReplacement(query);
  if (replacementTarget) {
    return {
      category: CATEGORIES.ENTITY_REPLACEMENT,
      details: { replacementMention: replacementTarget }
    };
  }

  // 10. Check Additive Entity Request ("Also Arun", "Arun kooda")
  const additionTarget = detectEntityAddition(query);
  if (additionTarget) {
    return {
      category: CATEGORIES.ENTITY_ADDITION,
      details: { additiveMention: additionTarget }
    };
  }

  // 11. Check Comparison Follow-Up ("Compare with previous month", "முந்தைய மாதத்துடன் ஒப்பிடு")
  if (isComparisonFollowUp(query)) {
    return {
      category: CATEGORIES.COMPARISON_ADDITION,
      details: { query }
    };
  }

  // 12. Check Temporal Refinements (Date Replacement vs Date Addition)
  const currentTurnDate = currentTurnResult.slots && currentTurnResult.slots.date && currentTurnResult.slots.date.isResolved
    ? currentTurnResult.slots.date
    : null;

  const priorHasDate = Boolean(context.semanticState.temporal && context.semanticState.temporal.dateRange);

  if (currentTurnDate) {
    const hasNewCoreIntent = currentTurnResult.intent &&
      currentTurnResult.intent !== 'OUT_OF_SCOPE' &&
      currentTurnResult.intent !== context.semanticState.activeIntent &&
      currentTurnResult.classificationStatus === 'CONFIDENT';

    if (!hasNewCoreIntent) {
      if (priorHasDate) {
        return {
          category: CATEGORIES.DATE_REPLACEMENT,
          details: { dateSlot: currentTurnDate }
        };
      } else {
        return {
          category: CATEGORIES.DATE_ADDITION,
          details: { dateSlot: currentTurnDate }
        };
      }
    }
  }

  // 13. Check Independent Query with Confident Different Intent
  const isConfident = currentTurnResult.classificationStatus === 'CONFIDENT';
  const isDifferentIntent = currentIntent && currentIntent !== context.semanticState.activeIntent;

  if (isConfident && isDifferentIntent && currentIntent !== 'OUT_OF_SCOPE') {
    return {
      category: CATEGORIES.NEW_QUERY,
      details: { newIntent: currentIntent, previousIntent: context.semanticState.activeIntent }
    };
  }

  // 14. Default: Contextual Follow-Up
  return {
    category: CATEGORIES.FOLLOW_UP,
    details: { query }
  };
}

module.exports = {
  CATEGORIES,
  resolveFollowUpCategory
};
