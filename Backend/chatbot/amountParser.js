/**
 * Amount Parser Re-exporter (Backwards Compatibility Layer)
 * 
 * Re-exports from chatbot/nlu-core/amountParser parameterised by energy-fitness pack config.
 */

const coreAmountParser = require('./nlu-core/amountParser');
const config = require('./domain-packs/energy-fitness/config');

function parseIndianAmount(text) {
  return coreAmountParser.parseAmount(text, config.currency);
}

function extractAmountComparisons(text) {
  return coreAmountParser.extractAmountComparisons(text, config.currency);
}

function extractRowLimit(text) {
  return coreAmountParser.extractRowLimit(text, config.entities?.entityKeywords);
}

module.exports = {
  parseIndianAmount,
  extractAmountComparisons,
  extractRowLimit,
  NUMBER_WORDS: coreAmountParser.NUMBER_WORDS
};
