/**
 * Domain-Aware Template Normalizer
 * Phase 5.5.2 Implementation
 * 
 * Extracts canonical structural query templates by masking domain-specific entities,
 * codes, temporal expressions, currency amounts, and proper names without removing
 * intent-bearing vocabulary.
 */

'use strict';

const { protectEntities } = require('../entity-preserver');

// Universal relative date patterns (English, Tamil, Tanglish)
const UNIVERSAL_DATE_PATTERNS = [
  'this month', 'last month', 'this year', 'last year', 'this financial year', 'today', 'yesterday',
  'intha month', 'pona month', 'indha year', 'pona year', 'intha financial year', 'innaiku', 'nethu',
  'இந்த மாதம்', 'கடந்த மாதம்', 'இந்த ஆண்டு', 'கடந்த ஆண்டு', 'இந்த நிதியாண்டு', 'இன்று', 'நேற்று'
];

/**
 * Extract canonical structural template parameterized by domainPack.
 * 
 * @param {string} query - Raw query text
 * @param {object} [domainPack] - Active domain pack with entityTypes
 * @returns {string} Normalized structural template
 */
function extractTemplate(query, domainPack = null) {
  if (!query || typeof query !== 'string') return '';
  let q = query.trim();

  // 1. Mask protected entities from EntityPreserver (codes, proper names, amounts)
  const { maskedText } = protectEntities(q);
  let template = maskedText.toLowerCase();

  // 2. Canonicalize common entity placeholder patterns
  template = template.replace(/__entity_\d+__/gi, '<ENTITY>');

  // 3. Domain-specific entity codes and patterns from domainPack
  if (domainPack && domainPack.entityTypes) {
    for (const [entityName, config] of Object.entries(domainPack.entityTypes)) {
      const tag = `<${entityName.toUpperCase()}>`;

      // Mask by codeRegex if available
      if (config.codeRegex) {
        try {
          const rx = new RegExp(config.codeRegex, 'gi');
          template = template.replace(rx, tag);
        } catch (_) {}
      }

      // Mask by codePrefixes (e.g. SKU, STR, ORD, LOY, C, EMP, W)
      if (Array.isArray(config.codePrefixes)) {
        for (const prefix of config.codePrefixes) {
          const prefixRx = new RegExp(`\\b${prefix}[-_]?[A-Za-z0-9]+\\b`, 'gi');
          template = template.replace(prefixRx, tag);
        }
      }
    }
  }

  // 4. Universal numeric amounts and currency values
  template = template.replace(/(?:rs\.?|inr|₹|\$)\s*\d+(?:[.,]\d+)?(?:\s*(?:k|lakhs?|lac|crores?|cr|m|b))?\b/gi, '<AMOUNT>');
  template = template.replace(/\b\d+(?:[.,]\d+)?\s*(?:lakhs?|lac|crores?|cr|thousand)\b/gi, '<AMOUNT>');
  template = template.replace(/\b\d{4,}\b/g, '<NUM>');

  // 5. Universal relative date terms
  for (const d of UNIVERSAL_DATE_PATTERNS) {
    const rx = new RegExp(`(^|\\s|[.,?])${d}([.,?]|\\s|$)`, 'gi');
    template = template.replace(rx, '$1<DATE>$2');
  }

  // 6. Generic code pattern fallback (e.g. ABC-1234, SKU-100234)
  template = template.replace(/\b[A-Za-z]{2,5}-\d{2,8}\b/g, '<CODE>');

  // 7. Canonicalize trailing possessive suffixes in Tamil and Tanglish
  template = template.replace(/(?:<[A-Z_]+>)\s*(?:oda|udaya|aala|kaga|in|ku|ின்|வின்|யின்|க்கு|க்கான)/gi, '<ENTITY>');

  // 8. Clean whitespace and punctuation
  template = template.replace(/[^\w\u0B80-\u0BFF<>\s]/g, ' ').replace(/\s+/g, ' ').trim();

  return template;
}

module.exports = {
  extractTemplate,
  UNIVERSAL_DATE_PATTERNS
};

