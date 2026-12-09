/**
 * Entity Preserver for Multilingual NLP Engine
 * 
 * Detects and shields ERP business identifiers, codes, numbers, and proper names
 * before text normalization. Replaces each with a temporary placeholder (__ENTITY_N__)
 * and restores them after language normalization.
 */

const erpVocabulary = require('../dictionaries/erp-vocabulary.json');

// Multi-word proper names & product models (e.g., "Skale Fitness", "Treadmill IC2021", "Theva Enterprises", "V4 Fitness")
const PROPER_NAME_REGEX = /\b[A-Z][a-zA-Z0-9&.-]+(?:\s+[A-Z0-9&.-][a-zA-Z0-9&.-]*)+\b/g;

// Tamil corporate names: e.g. "அபெக்ஸ் லாஜிஸ்டிக்ஸ்", "சன் என்டர்பிரைசஸ்", "ஸ்கேல் ஃபிட்னஸ்"
const TAMIL_CORP_REGEX = /([\u0B80-\u0BFF]+(?:\s+[\u0B80-\u0BFF]+)*\s+(?:லாஜிஸ்டிக்ஸ்|என்டர்பிரைசஸ்|எண்டர்பிரைசஸ்|பிரைவேட்\s+லிமிடெட்|லிமிடெட்|சொல்யூஷன்ஸ்|டெக்னாலஜிஸ்|ஃபிட்னஸ்|இண்டஸ்ட்ரீஸ்|நிறுவனம்|நிறுவனத்தின்))(?=$|[\s,?.!])/gu;

// Tamil inflected person names before employee context: e.g. "பிரியாவின் விற்பனை", "அருணின் சாதனை"
const TAMIL_PERSON_POSSESSIVE_REGEX = /([\u0B80-\u0BFF]+(?:வின்|யின்|இன்|ன்|உடைய|ஓட))\s+(?=(?:விற்பனை|சாதனை|இலக்கு|செயல்திறன்|அறிக்கை|விவரம்))/gu;

// Code patterns: C8604, V0030, E042, EMP-TRP, CUST-10, PO-500, INV-2024, IC2021, etc.
const ERP_CODE_REGEX = /\b(?:[cCvVeE]\d{3,6}|(?:EMP|CUST|VEND|SUPP|INV|SO|PO|QUOT|ENQ)-[A-Za-z0-9]+|(?:INV|SO|PO)\/[\w\d\/-]+|[A-Za-z]{2,6}\d{3,6}[A-Za-z0-9]*)\b/g;

// Numeric amounts with optional South Asian units: 2.5 lakh, 50,000, 5k, ₹500, 1.5 crore
const AMOUNT_UNIT_REGEX = /(?:[₹$]|(?:inr|rs\.?)\s*)?\b\d{1,3}(?:,\d{2,3})*(?:\.\d+)?\s*(?:lakhs?|lacs?|crores?|cr|k|thousands?)\b/gi;

// Standard numbers: 50,000, 1000, 10, etc. (standalone numbers)
const NUMERIC_REGEX = /\b\d{1,3}(?:,\d{2,3})+(?:\.\d+)?\b/g;

// Single capitalized name followed by Tanglish possessive or ERP role: "Vinoth oda", "Arun customer"
const NAME_WITH_PARTICLE_REGEX = /\b([A-Z][a-zA-Z0-9]+)\s+(?=(?:oda|udaya|aala|customer|vendor|supplier|employee|rep)\b)/g;

/**
 * Identify and shield protected entities in the input text.
 * 
 * @param {string} text - Raw input text
 * @returns {{ maskedText: string, protectedEntities: Array<{ placeholder: string, value: string, type: string, index: number }> }}
 */
function protectEntities(text) {
  if (!text || typeof text !== 'string') {
    return { maskedText: '', protectedEntities: [] };
  }

  const protectedEntities = [];
  let currentMasked = text;
  let entityCounter = 0;

  function registerEntity(value, type) {
    const placeholder = `__ENTITY_${entityCounter++}__`;
    protectedEntities.push({
      placeholder,
      value,
      type
    });
    return placeholder;
  }

  // 1. Protect Amounts with Units first (e.g. 2.5 lakh, 50k, ₹5000)
  currentMasked = currentMasked.replace(AMOUNT_UNIT_REGEX, (match) => {
    return registerEntity(match, 'AMOUNT_WITH_UNIT');
  });

  // 2. Protect Standard Grouped Numbers (e.g. 50,000)
  currentMasked = currentMasked.replace(NUMERIC_REGEX, (match) => {
    return registerEntity(match, 'NUMBER');
  });

  // 3. Protect Multi-word Proper Names & Product Models (e.g. "Skale Fitness", "Theva Enterprises", "Treadmill IC2021")
  currentMasked = currentMasked.replace(PROPER_NAME_REGEX, (match) => {
    // Check if the entire multi-word is just English business words like "Customer Balance"
    const words = match.toLowerCase().split(/\s+/);
    const allBusinessWords = words.every(w => 
      erpVocabulary.entities.includes(w) || 
      erpVocabulary.metrics.includes(w) || 
      erpVocabulary.modifiers.includes(w)
    );
    if (allBusinessWords) return match;
    return registerEntity(match, 'PROPER_NAME');
  });

  // 3b. Protect Tamil Corporate Names (e.g. "அபெக்ஸ் லாஜிஸ்டிக்ஸ்", "சன் என்டர்பிரைசஸ்")
  currentMasked = currentMasked.replace(TAMIL_CORP_REGEX, (match) => {
    return registerEntity(match, 'TAMIL_CORPORATE_NAME');
  });

  // 3c. Protect Tamil Inflected Person Names (e.g. "பிரியாவின்", "அருணின்")
  currentMasked = currentMasked.replace(TAMIL_PERSON_POSSESSIVE_REGEX, (match, name) => {
    const placeholder = registerEntity(name, 'TAMIL_PERSON_NAME');
    return `${placeholder} `;
  });

  // 4. Protect Standalone ERP Codes (e.g. C8604, EMP-TRP, IC2021)
  currentMasked = currentMasked.replace(ERP_CODE_REGEX, (match) => {
    // Avoid masking purely generic short words that happen to match like 'SO'
    if (match.length <= 2 && /^[a-zA-Z]+$/.test(match)) return match;
    return registerEntity(match, 'ERP_CODE');
  });

  // 5. Protect Single Capitalized Names with Tanglish possessive particle (e.g. "Vinoth oda")
  currentMasked = currentMasked.replace(NAME_WITH_PARTICLE_REGEX, (match, name) => {
    // Do not mask common English sentence starters like "Show oda" if they are business words
    if (erpVocabulary.metrics.includes(name.toLowerCase()) || erpVocabulary.entities.includes(name.toLowerCase())) {
      return match;
    }
    const placeholder = registerEntity(name, 'ENTITY_NAME');
    return `${placeholder} `;
  });

  return {
    maskedText: currentMasked,
    protectedEntities
  };
}

/**
 * Restore protected entity placeholders in a text string.
 * 
 * @param {string} text - Text containing placeholders
 * @param {Array<{ placeholder: string, value: string }>} protectedEntities
 * @returns {string} Restored text
 */
function restoreEntities(text, protectedEntities = []) {
  if (!text || typeof text !== 'string') return '';
  let restored = text;
  for (const entity of protectedEntities) {
    restored = restored.replace(new RegExp(entity.placeholder, 'g'), entity.value);
  }
  return restored;
}

module.exports = {
  protectEntities,
  restoreEntities
};
