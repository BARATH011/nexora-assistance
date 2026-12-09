/**
 * Tanglish Phonetic Normalizer
 * 
 * Maps colloquial Tanglish spelling variations to uppercase canonical tokens
 * (e.g. evlo -> HOW_MUCH, kaatu -> SHOW, intha -> THIS).
 * 
 * Applies phrase replacement first, followed by word-boundary token replacement,
 * avoiding recursive substitutions or entity corruption.
 */

const tanglishLexicon = require('../dictionaries/tanglish-lexicon.json');
const { cleanWhitespaceAndPunctuation } = require('./text-normalizer');

/**
 * Normalize Tanglish text into a canonical tokenized string.
 * 
 * @param {string} text - Entity-masked text string
 * @returns {string} Normalized string with canonical tokens
 */
function normalizeTanglish(text) {
  if (!text || typeof text !== 'string') return '';

  let normalized = cleanWhitespaceAndPunctuation(text);

  // 1. Multi-word phrase substitutions (sorted by length descending to match longest phrase first)
  const sortedPhrases = Object.keys(tanglishLexicon.phrases).sort((a, b) => b.length - a.length);
  for (const phrase of sortedPhrases) {
    const canonical = tanglishLexicon.phrases[phrase];
    const phraseRx = new RegExp(`\\b${phrase}\\b`, 'gi');
    normalized = normalized.replace(phraseRx, canonical);
  }

  // 2. Tokenize into words while keeping entity placeholders intact
  const tokens = normalized.split(/\s+/);
  const mappedTokens = tokens.map(tok => {
    // If it's a placeholder (e.g. __ENTITY_0__), leave untouched
    if (/^__ENTITY_\d+__$/.test(tok)) {
      return tok;
    }

    // If it's already an uppercase canonical token from phrase replacement, leave untouched
    if (/^[A-Z_]{3,}$/.test(tok)) {
      return tok;
    }

    // Strip surrounding punctuation for dictionary lookup
    const match = tok.match(/^([.,?!:;'"~`]*)(.*?)([.,?!:;'"~`]*)$/);
    if (!match) return tok;

    const prefix = match[1];
    const core = match[2];
    const suffix = match[3];

    const lowerCore = core.toLowerCase();
    if (tanglishLexicon.words[lowerCore]) {
      return `${prefix}${tanglishLexicon.words[lowerCore]}${suffix}`;
    }

    return tok;
  });

  return cleanWhitespaceAndPunctuation(mappedTokens.join(' '));
}

module.exports = {
  normalizeTanglish
};
