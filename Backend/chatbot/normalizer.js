/**
 * Normalizer Re-exporter (Backwards Compatibility Layer)
 * 
 * Re-exports from chatbot/nlu-core/normalizer parameterised by energy-fitness pack config.
 */

const coreNormalizer = require('./nlu-core/normalizer');
const config = require('./domain-packs/energy-fitness/config');

function normalizeUserQuery(rawText) {
  return coreNormalizer.normalizeUserQuery(rawText, config);
}

module.exports = {
  normalizeUserQuery,
  correctTypoToken: coreNormalizer.correctTypoToken,
  stripFillerPrefixes: coreNormalizer.stripFillerPrefixes,
  levenshtein: coreNormalizer.levenshtein,
  PRESERVED_TOKENS: coreNormalizer.PRESERVED_TOKENS,
  BUSINESS_KEYWORDS: coreNormalizer.BUSINESS_KEYWORDS
};
