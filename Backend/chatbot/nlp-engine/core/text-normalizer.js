/**
 * General Text Normalizer for NLP Engine
 * 
 * Cleans whitespace, safe punctuation, case folding, while preserving
 * numbers, ERP codes, proper names, and entity placeholders.
 */

/**
 * Normalize whitespace and punctuation safely.
 * 
 * @param {string} text - Input text
 * @returns {string} Cleaned text
 */
function cleanWhitespaceAndPunctuation(text) {
  if (!text || typeof text !== 'string') return '';

  let cleaned = text.trim();

  // Normalize Unicode spaces
  cleaned = cleaned.replace(/[\u00A0\u1680\u2000-\u200B\u202F\u205F\u3000\uFEFF]/g, ' ');

  // Collapse repeated whitespace
  cleaned = cleaned.replace(/\s+/g, ' ');

  // Strip trailing & leading conversational punctuation (? ! . , ; :), but preserve decimals in numbers (e.g. 2.5)
  cleaned = cleaned.replace(/^[\s.,?!:;'"~`]+|[\s.,?!:;'"~`]+$/g, '').trim();

  // Replace internal multiple question marks or exclamation marks with single space
  cleaned = cleaned.replace(/[?!]{2,}/g, ' ');

  return cleaned;
}

/**
 * Main normalize function for general text.
 * 
 * @param {string} text - Input query
 * @returns {string} Normalized string
 */
function normalizeText(text) {
  return cleanWhitespaceAndPunctuation(text);
}

module.exports = {
  cleanWhitespaceAndPunctuation,
  normalizeText
};
