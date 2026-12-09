/**
 * Multilingual Comparison & Filter Operator Extractor for Nexora ERP NLP Engine
 * 
 * Supports English, Tanglish, and Tamil comparison operators.
 * Extracts: GT, GTE, LT, LTE, EQ, BETWEEN.
 * Strictly enforces that BETWEEN requires two valid values without inventing the missing one.
 */

const compLexicon = require('../dictionaries/comparison-lexicon.json');
const { extractAllAmounts } = require('./amount-slot-resolver');

/**
 * Extract comparison operator and associated values from text.
 * 
 * @param {string} text - Query string
 * @param {object} [amountSlot] - Pre-resolved single amount slot (optional)
 * @returns {{
 *   operator: 'GT'|'GTE'|'LT'|'LTE'|'EQ'|'BETWEEN'|null,
 *   operatorText: string|null,
 *   values: number[],
 *   isComplete: boolean
 * }|null}
 */
function extractComparison(text, amountSlot = null) {
  if (!text || typeof text !== 'string') return null;

  const queryLower = text.toLowerCase();
  let matchedOp = null;
  let matchedPhrase = null;

  // Search in priority order: GTE, LTE, BETWEEN, GT, LT, EQ
  const priorityOrder = ['GTE', 'LTE', 'BETWEEN', 'GT', 'LT', 'EQ'];

  for (const opKey of priorityOrder) {
    const langSets = compLexicon.operators[opKey];
    if (!langSets) continue;

    const allPhrases = [
      ...(langSets.english || []),
      ...(langSets.tanglish || []),
      ...(langSets.tamil || [])
    ];

    // Sort phrases by descending length to match longest phrase first
    allPhrases.sort((a, b) => b.length - a.length);

    for (const phrase of allPhrases) {
      const phraseLower = phrase.toLowerCase();
      // Match with word boundaries or spaces
      const escaped = phraseLower.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`(^|\\s|[.,])${escaped}($|\\s|[.,?])`, 'i');
      if (regex.test(queryLower)) {
        matchedOp = opKey;
        matchedPhrase = phrase;
        break;
      }
    }

    if (matchedOp) break;
  }

  if (!matchedOp) {
    return null;
  }

  // Extract values
  const allAmounts = extractAllAmounts(text);
  const values = allAmounts.map(a => a.normalizedValue);

  // If no amount matched with units, check for standalone numbers
  if (values.length === 0) {
    const rawNumMatches = text.match(/\b\d+(?:\.\d+)?\b/g);
    if (rawNumMatches) {
      rawNumMatches.forEach(numStr => {
        const parsed = parseFloat(numStr);
        if (!isNaN(parsed)) values.push(parsed);
      });
    }
  }

  if (amountSlot && amountSlot.normalizedValue && !values.includes(amountSlot.normalizedValue)) {
    values.unshift(amountSlot.normalizedValue);
  }

  // Strict check for BETWEEN operator
  if (matchedOp === 'BETWEEN') {
    const isComplete = values.length >= 2;
    return {
      operator: 'BETWEEN',
      operatorText: matchedPhrase,
      values: isComplete ? [values[0], values[1]] : values,
      isComplete
    };
  }

  // Single-value operators (GT, GTE, LT, LTE, EQ)
  const isComplete = values.length >= 1;
  return {
    operator: matchedOp,
    operatorText: matchedPhrase,
    values: isComplete ? [values[0]] : [],
    isComplete
  };
}

module.exports = {
  extractComparison
};
