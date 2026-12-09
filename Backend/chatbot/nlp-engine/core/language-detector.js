/**
 * Language Detector for Multilingual ERP NLP Engine
 * 
 * Deterministically classifies input queries into:
 * - ENGLISH
 * - TAMIL_UNICODE
 * - TANGLISH
 * - MIXED_TANGLISH_ENGLISH
 * - MIXED_TAMIL_ENGLISH
 * - UNKNOWN
 */

const tanglishLexicon = require('../dictionaries/tanglish-lexicon.json');
const erpVocabulary = require('../dictionaries/erp-vocabulary.json');

// Tamil Unicode character block: U+0B80 to U+0BFF
const TAMIL_UNICODE_REGEX = /[\u0B80-\u0BFF]/;

// Common English function words and connectors
const COMMON_ENGLISH_WORDS = new Set([
  'show', 'give', 'list', 'fetch', 'view', 'display', 'get', 'what', 'is', 'the',
  'are', 'how', 'much', 'many', 'of', 'for', 'in', 'at', 'to', 'from', 'this',
  'that', 'these', 'those', 'last', 'previous', 'current', 'only', 'all', 'by',
  'with', 'and', 'or', 'above', 'below', 'between', 'greater', 'less', 'than',
  'details', 'summary', 'report', 'compare', 'month', 'year', 'today', 'yesterday'
]);

// Set of Tanglish tokens from lexicon
const TANGLISH_TOKENS = new Set([
  ...Object.keys(tanglishLexicon.words),
  'pannu', 'pannunga', 'irukku', 'irukkura', 'irukkum', 'kudunga', 'kodunga', 'kaatunga'
]);

// Multi-word Tanglish phrases
const TANGLISH_PHRASES = Object.keys(tanglishLexicon.phrases);

/**
 * Detect language of a query.
 * 
 * @param {string} text - Raw or entity-masked text
 * @param {Array} protectedEntities - Optional array of protected entities extracted
 * @returns {string} Detected language code
 */
function detectLanguage(text, protectedEntities = []) {
  if (!text || typeof text !== 'string') {
    return 'UNKNOWN';
  }

  const clean = text.trim();
  if (!clean || /^[\s.,?!:;'"\-_/\\#@$%^&*()+=[\]{}|<>~`]+$/.test(clean)) {
    return 'UNKNOWN';
  }

  // 1. Check for Tamil Unicode
  const hasTamil = TAMIL_UNICODE_REGEX.test(clean);
  if (hasTamil) {
    // Check if there are substantive English words (excluding protected entities & placeholders)
    const textWithoutPlaceholders = clean.replace(/__ENTITY_\d+__/g, ' ');
    const latinTokens = textWithoutPlaceholders.match(/\b[a-zA-Z]{2,}\b/g) || [];

    const substantiveEnglishTokens = latinTokens.filter(tok => {
      const lower = tok.toLowerCase();
      return erpVocabulary.entities.includes(lower) ||
             erpVocabulary.metrics.includes(lower) ||
             erpVocabulary.modifiers.includes(lower) ||
             COMMON_ENGLISH_WORDS.has(lower);
    });

    if (substantiveEnglishTokens.length > 0) {
      return 'MIXED_TAMIL_ENGLISH';
    }
    return 'TAMIL_UNICODE';
  }

  // 2. Pure ASCII / Latin script path
  // Strip placeholders before tokenization
  let textForAnalysis = clean;
  for (const entity of protectedEntities) {
    textForAnalysis = textForAnalysis.replace(new RegExp(entity.placeholder, 'g'), ' ');
  }
  textForAnalysis = textForAnalysis.replace(/__ENTITY_\d+__/g, ' ');

  const lowerText = textForAnalysis.toLowerCase();

  // Check for multi-word Tanglish phrases (e.g. "show pannu", "show pannunga", "compare pannunga")
  let hasTanglishPhrase = false;
  for (const phrase of TANGLISH_PHRASES) {
    if (lowerText.includes(phrase)) {
      hasTanglishPhrase = true;
      break;
    }
  }

  // Extract individual words
  const rawWords = lowerText.match(/\b[a-z]{2,}\b/g) || [];
  if (rawWords.length === 0) {
    if (/\d/.test(clean)) return 'ENGLISH';
    return 'UNKNOWN';
  }

  let tanglishCount = 0;
  let englishCount = 0;
  let englishBusinessCount = 0;

  for (const w of rawWords) {
    const isTanglish = TANGLISH_TOKENS.has(w);
    const isEnglishBusiness = erpVocabulary.entities.includes(w) ||
                              erpVocabulary.metrics.includes(w) ||
                              erpVocabulary.modifiers.includes(w);
    const isEnglishCommon = COMMON_ENGLISH_WORDS.has(w);

    if (isTanglish) {
      tanglishCount++;
    }
    if (isEnglishBusiness) {
      englishBusinessCount++;
      englishCount++;
    } else if (isEnglishCommon) {
      englishCount++;
    }
  }

  // Check if foreign non-Latin / non-Tamil characters are present (e.g. Cyrillic)
  if (/[^\u0000-\u007F\u0B80-\u0BFF\s\d.,?!:;'"\-_/\\#@$%^&*()+=[\]{}|<>~`₹]/.test(clean)) {
    return 'UNKNOWN';
  }

  // Zero Tanglish found
  if (tanglishCount === 0 && !hasTanglishPhrase) {
    if (englishCount > 0 || rawWords.length > 0) {
      if (englishCount === 0 && !rawWords.some(w => /^[a-z0-9]+$/i.test(w))) {
        return 'UNKNOWN';
      }
      return 'ENGLISH';
    }
    return 'UNKNOWN';
  }

  // Tanglish is detected. Now distinguish between TANGLISH and MIXED_TANGLISH_ENGLISH:
  // MIXED_TANGLISH_ENGLISH:
  // 1. Mixed verb constructions: e.g. "show pannu", "show pannunga", "compare pannunga"
  // 2. English clause starters with English demonstratives/determiners: e.g. "this month", "this year"
  // 3. Explicit English compound noun phrases: "customer balance", "orders list", "sales list"
  //
  // TANGLISH:
  // Everyday colloquial ERP requests with loan nouns:
  // e.g. "pending orders kaatu", "Vinoth oda sales evlo?", "intha month sales evlo?",
  // "stock kammiya irukkura products kaatu", "last month sales report venum"

  const hasMixedVerbConstruction = /\b(?:show|compare|check|calculate)\s+pannu(?:nga)?\b/i.test(lowerText);
  const hasEnglishDeterminers = /\b(?:this\s+month|this\s+year|current\s+month|current\s+year)\b/i.test(lowerText);
  const hasEnglishCompoundNoun = /\b(?:customer\s+balance|orders\s+list|sales\s+list|customer\s+list)\b/i.test(lowerText);

  if (hasMixedVerbConstruction || hasEnglishDeterminers || hasEnglishCompoundNoun) {
    return 'MIXED_TANGLISH_ENGLISH';
  }

  return 'TANGLISH';
}

module.exports = {
  detectLanguage
};
