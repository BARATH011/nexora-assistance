/**
 * reportMatcher.js
 * Generic report matcher using token overlap and character n-grams.
 * Core is domain-agnostic: matches against any provided report catalog.
 */

// Common English filler words to remove during token normalization
const STOP_WORDS = new Set([
  'show', 'get', 'give', 'me', 'the', 'what', 'is', 'are', 'for', 'this', 'last',
  'month', 'year', 'today', 'as', 'of', 'financial', 'fy', 'please', 'can', 'you',
  'in', 'on', 'at', 'to', 'from', 'a', 'an', 'and', 'with', 'by', 'company',
  'statement', 'statements', 'report', 'reports'
]);

/**
 * Tokenize string into significant word tokens
 */
function tokenize(text) {
  if (!text) return [];
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(t => t.length > 1 && !STOP_WORDS.has(t));
}

/**
 * Generate character n-grams of a given size
 */
function getNGrams(text, n = 2) {
  const clean = (text || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const ngrams = [];
  for (let i = 0; i <= clean.length - n; i++) {
    ngrams.push(clean.slice(i, i + n));
  }
  return ngrams;
}

/**
 * Jaccard token similarity
 */
function tokenSimilarity(tokensA, tokensB) {
  if (tokensA.length === 0 || tokensB.length === 0) return 0;
  const setA = new Set(tokensA);
  const setB = new Set(tokensB);
  let intersection = 0;
  for (const t of setA) {
    if (setB.has(t)) intersection++;
  }
  const union = new Set([...setA, ...setB]).size;
  return union === 0 ? 0 : intersection / union;
}

/**
 * Dice coefficient over character n-grams
 */
function ngramSimilarity(textA, textB, n = 2) {
  const ngramsA = getNGrams(textA, n);
  const ngramsB = getNGrams(textB, n);
  if (ngramsA.length === 0 || ngramsB.length === 0) return 0;

  const countB = {};
  for (const ng of ngramsB) {
    countB[ng] = (countB[ng] || 0) + 1;
  }

  let matches = 0;
  for (const ng of ngramsA) {
    if (countB[ng] && countB[ng] > 0) {
      matches++;
      countB[ng]--;
    }
  }

  return (2 * matches) / (ngramsA.length + ngramsB.length);
}

/**
 * Fuzzy token match: checks token overlap with harmonic mean of recall and precision
 */
function fuzzyTokenMatch(queryTokens, targetTokens) {
  if (targetTokens.length === 0 || queryTokens.length === 0) return 0;
  let matchedTarget = 0;
  for (const tToken of targetTokens) {
    let best = 0;
    for (const qToken of queryTokens) {
      if (qToken === tToken) {
        best = 1.0;
        break;
      }
      const sim = ngramSimilarity(qToken, tToken, 2);
      if (sim > best) best = sim;
    }
    matchedTarget += best;
  }
  const recall = matchedTarget / targetTokens.length;
  const precision = matchedTarget / queryTokens.length;
  if (recall + precision === 0) return 0;
  return (2 * recall * precision) / (recall + precision);
}

/**
 * Calculate similarity between query and a single target phrase
 */
function calculatePhraseScore(query, target) {
  const cleanQuery = (query || '').toLowerCase().trim();
  const cleanTarget = (target || '').toLowerCase().trim();

  if (!cleanQuery || !cleanTarget) return 0;

  // Exact match
  if (cleanQuery === cleanTarget) return 1.0;

  // Substring inclusion check (with boundaries, weighted by coverage)
  const regex = new RegExp(`(^|\\b)${cleanTarget.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&')}(\\b|$)`, 'i');
  if (regex.test(cleanQuery)) {
    const coverage = Math.min(1.0, cleanTarget.length / cleanQuery.length);
    return 0.70 + (0.25 * coverage);
  }

  // Token similarity
  const queryTokens = tokenize(cleanQuery);
  const targetTokens = tokenize(cleanTarget);
  const tokSim = tokenSimilarity(queryTokens, targetTokens);

  // Bigram and trigram similarities
  const bigramSim = ngramSimilarity(cleanQuery, cleanTarget, 2);
  const trigramSim = ngramSimilarity(cleanQuery, cleanTarget, 3);
  const charSim = (bigramSim * 0.5) + (trigramSim * 0.5);

  // Fuzzy token similarity for typos
  const fuzzyTok = fuzzyTokenMatch(queryTokens, targetTokens);

  // Weighted combination
  const combined = (tokSim * 0.6) + (charSim * 0.4);
  return Math.max(combined, fuzzyTok * 0.9);
}

/**
 * Match user query against report catalog
 * 
 * @param {string} query - Cleaned user message
 * @param {Array<object>} catalog - Array of report objects from catalog
 * @param {object} options
 * @param {number} options.minScore - Minimum threshold to match (default 0.45)
 * @param {number} options.margin - Minimum margin over runner-up (default 0.10)
 * @returns {object} { matched: object|null, score: number, isAmbiguous: boolean, candidates: Array }
 */
function matchReport(query, catalog = [], options = {}) {
  const minScore = options.minScore !== undefined ? options.minScore : 0.45;
  const margin = options.margin !== undefined ? options.margin : 0.10;

  if (!query || !catalog || catalog.length === 0) {
    return { matched: null, score: 0, isAmbiguous: false, candidates: [] };
  }

  const scores = [];

  for (const report of catalog) {
    // Only match enabled or requested reports
    const phrasesToTest = [
      report.display_name,
      report.id.replace(/_/g, ' '),
      ...(report.aliases || []),
      ...(report.natural_phrases || [])
    ];

    let bestScore = 0;
    for (const phrase of phrasesToTest) {
      const score = calculatePhraseScore(query, phrase);
      if (score > bestScore) {
        bestScore = score;
      }
    }

    scores.push({ report, score: bestScore });
  }

  // Sort descending by score
  scores.sort((a, b) => b.score - a.score);

  // If enabled reports match with minScore, prioritize enabled pool
  const enabledScores = scores.filter(s => s.report.enabled && s.score >= minScore);
  const targetScores = enabledScores.length > 0 ? enabledScores : scores;

  const top = targetScores[0];
  const runnerUp = targetScores[1];

  if (!top || top.score < minScore) {
    return { matched: null, score: top ? top.score : 0, isAmbiguous: false, candidates: [] };
  }

  // Check ambiguity
  if (runnerUp && (top.score - runnerUp.score) < margin && runnerUp.score >= minScore * 0.8) {
    return {
      matched: null,
      score: top.score,
      isAmbiguous: true,
      candidates: [top.report, runnerUp.report]
    };
  }

  return {
    matched: top.report,
    score: top.score,
    isAmbiguous: false,
    candidates: [top.report]
  };
}

module.exports = {
  matchReport,
  calculatePhraseScore,
  tokenize,
  ngramSimilarity
};
