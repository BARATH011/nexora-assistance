/**
 * Tamil Unicode Normalizer
 * 
 * Handles Unicode NFC normalization, Tamil character preservation,
 * and canonical slot mapping using the Tamil lexicon dictionary.
 */

const tamilLexicon = require('../dictionaries/tamil-lexicon.json');
const { cleanWhitespaceAndPunctuation } = require('./text-normalizer');

/**
 * Normalize Tamil text safely.
 * 
 * @param {string} text - Input Tamil or mixed Tamil-English text
 * @param {object} options - Options { canonicalize: boolean }
 * @returns {string} Normalized string
 */
function normalizeTamil(text, options = { canonicalize: false }) {
  if (!text || typeof text !== 'string') return '';

  // 1. Unicode NFC normalization
  let normalized = text.normalize('NFC');

  // 2. Clean whitespace and punctuation safely
  normalized = cleanWhitespaceAndPunctuation(normalized);

  // If canonical mapping is not requested, return NFC cleaned text preserving Tamil script
  if (!options.canonicalize) {
    return normalized;
  }

  // 3. Multi-word phrase mapping from tamil-lexicon
  for (const [phrase, token] of Object.entries(tamilLexicon.phrases)) {
    const rx = new RegExp(phrase, 'gu');
    normalized = normalized.replace(rx, token);
  }

  // 4. Word-level token mapping
  const words = normalized.split(/\s+/);
  const mappedWords = words.map(word => {
    // Strip trailing punctuation from word for lookup
    const cleanWord = word.replace(/^[.,?!:;'"~`]+|[.,?!:;'"~`]+$/gu, '');
    if (tamilLexicon.words[cleanWord]) {
      return tamilLexicon.words[cleanWord];
    }
    return word;
  });

  return cleanWhitespaceAndPunctuation(mappedWords.join(' '));
}

module.exports = {
  normalizeTamil
};
