/**
 * Multilingual Context Language Lexicon & Marker Evaluator
 * 
 * Provides reference detection, continuation markers, reset triggers,
 * and linguistic pattern recognition across English, Tamil Unicode, Tanglish,
 * and Code-Switched phrases.
 */

// Universal Reset Patterns (Explicit Intent Switch or Cancel)
const RESET_PATTERNS = [
  // English
  /^\s*(?:now\s+show|now\s+check|now\s+give|now\s+tell|instead\s+show|cancel|reset|forget\s+that|start\s+over|new\s+question)\b/i,
  // Tamil Unicode
  /(?:இப்போது\s+காட்டு|வேறு\s+கேள்வி|ரத்து\s+செய்|வேண்டாம்|புதிய\s+கேள்வி|துவக்கம்)/,
  // Tanglish / Mixed
  /\b(?:now\s+show|instead\s+show|cancel\s+pannu|vendam|reset\s+pannu|pudhu\s+kelvi)\b/i
];

// Entity Replacement Patterns ("Show Arun instead", "what about Priya?", "Arun ah kaatu", "for Priya")
const REPLACEMENT_PATTERNS = [
  // English: "Show Arun instead", "What about Priya?", "How about Arun?", "Switch to Priya", "Change to Meena"
  /\b(?:show|check|for)?\s*([A-Za-z0-9\s._-]+?)\s+(?:instead|pathila)[?.!]*$/i,
  /^(?:what\s+about|how\s+about|switch\s+to|change\s+to)\s+([A-Za-z0-9\s._-]+?)[?.!]*$/i,
  /^(?:for|of|check\s+for|show\s+for)\s+([A-Za-z0-9\s._-]+?)[?.!]*$/i,
  /^(?:sales\s+for|sales\s+of|turnover\s+for|balance\s+for|balance\s+of|stock\s+for|stock\s+of)\s+([A-Za-z0-9\s._-]+?)[?.!]*$/i,
  // Tamil: "அருணுக்கு காட்டு", "அருணுடையதை காட்டு", "அருண் பதிலாக", "பிரியாவிற்கு"
  /([\u0B80-\u0BFF]+)\s+(?:பதிலாக|அதற்கு\s+பதிலாக|மாற்று)[?.!]*$/,
  /([\u0B80-\u0BFF]+)(?:க்கு|ற்கு|விற்கு|வின்|யின்|இன்)\s*(?:காட்டு|பார்ப்போம்)?[?.!]*$/,
  // Tanglish: "Arun ah kaatu", "Arun ku kaatu", "Arun instead kaatu", "Priya kaga"
  /\b([A-Za-z0-9]+)\s+(?:ah|a|ku|kaga)\s+kaatu[?.!]*$/i,
  /\b([A-Za-z0-9]+)\s+(?:ku|kaga)[?.!]*$/i,
  /\b([A-Za-z0-9]+)\s+instead\s+kaatu[?.!]*$/i
];

// Additive Patterns ("Also Arun", "and Arun too", "கூட", "kooda")
const ADDITIVE_PATTERNS = [
  /^(?:also|and\s+also|too|as\s+well\s+as)\s+([A-Za-z0-9\s._-]+)[?.!]*$/i,
  /\b([A-Za-z0-9\s._-]+)\s+(?:also|too)[?.!]*$/i,
  /([\u0B80-\u0BFF]+)\s+(?:கூட|மற்றும்|சேர்த்து)[?.!]*$/,
  /\b([A-Za-z0-9]+)\s+(?:kooda|serthu)[?.!]*$/i
];

// Comparison Patterns ("Compare with previous month", "முந்தைய மாதத்துடன் ஒப்பிடு")
const COMPARISON_PATTERNS = [
  /\b(?:compare|compared\s+to|versus|vs|comparison\s+with)\b/i,
  /(?:ஒப்பிடு|ஒப்பீடு|ஒப்பிடவும்)/,
  /\b(?:compare\s+pannu|oda\s+compare)\b/i
];

// Filter Addition Patterns ("Only warehouse 8", "in Chennai branch", "சென்னை கிடங்கில் மட்டும்")
const FILTER_PATTERNS = [
  /^(?:only|just|filter\s+by)\s+([a-zA-Z0-9\s._-]+)[?.!]*$/i,
  /\b(?:in\s+warehouse|for\s+warehouse|in\s+branch|for\s+branch)\s+([a-zA-Z0-9\s._-]+)[?.!]*$/i,
  /\b(?:in|for|at)\s+([a-zA-Z0-9\s._-]+?)\s+(?:warehouse|branch|location)[?.!]*$/i,
  /\b([a-zA-Z0-9\s]+?)\s+(?:branch|warehouse)\s*(?:la|le)[?.!]*$/i,
  /([\u0B80-\u0BFF0-9\s]+)\s+(?:மட்டும்|மட்டுமே)[?.!]*$/,
  /([\u0B80-\u0BFF0-9\s]+?)\s+(?:கிளையில்|கிளைக்கு|கிடங்கில்|கிடங்குக்கு)[?.!]*$/,
  /\b([a-zA-Z0-9\s]+)\s+(?:mattum|mattume)[?.!]*$/i
];

// Filter Removal Patterns ("All warehouses", "across all branches", "clear filters")
const FILTER_REMOVAL_PATTERNS = [
  /\b(?:all\s+warehouses?|all\s+branches?|all\s+products?|clear\s+filters?|remove\s+filters?|across\s+all)\b/i,
  /(?:அனைத்து\s+கிடங்குகளும்|அனைத்து\s+கிளைகளும்|அனைத்தும்)/,
  /\b(?:all\s+warehouse|all\s+branch|full\s+stock)\b/i
];

// Ambiguous Demonstratives & Pronouns lacking specific antecedent ("last one", "that item", "adhe")
const AMBIGUOUS_PATTERNS = [
  /^(?:last\s+one|that\s+one|this\s+one|that\s+thing|the\s+last|the\s+first|it|its|them|him|her)[?.!]*$/i,
  /^(?:கடைசி\s+ஒன்று|அந்த\s+ஒன்று|அது|அதை)[?.!]*$/,
  /^(?:last\s+one|andha\s+onnu|adhu|atha)[?.!]*$/i
];

/**
 * Clean surrounding punctuation from mention strings.
 */
function cleanMention(str) {
  if (!str) return null;
  return str.replace(/^[^\w\u0B80-\u0BFF]+|[^\w\u0B80-\u0BFF]+$/g, '').trim();
}

/**
 * Check if query is an explicit reset or new query command.
 * @param {string} text 
 * @returns {boolean}
 */
function isExplicitReset(text) {
  if (!text) return false;
  const trimmed = text.trim();
  return RESET_PATTERNS.some(p => p.test(trimmed));
}

/**
 * Extract entity replacement target mention if query represents an entity swap.
 * @param {string} text 
 * @returns {string|null}
 */
function detectEntityReplacement(text) {
  if (!text) return null;
  const trimmed = text.trim();
  for (const p of REPLACEMENT_PATTERNS) {
    const m = trimmed.match(p);
    if (m && m[1]) {
      const candidate = cleanMention(m[1]);
      if (candidate && !isGenericWord(candidate)) {
        return candidate;
      }
    }
  }
  return null;
}

/**
 * Check if query indicates additive entity request ("also Arun").
 * @param {string} text 
 * @returns {string|null}
 */
function detectEntityAddition(text) {
  if (!text) return null;
  const trimmed = text.trim();
  for (const p of ADDITIVE_PATTERNS) {
    const m = trimmed.match(p);
    if (m && m[1]) {
      const candidate = cleanMention(m[1]);
      if (candidate && !isGenericWord(candidate)) {
        return candidate;
      }
    }
  }
  return null;
}

/**
 * Check if query specifies a comparison.
 * @param {string} text 
 * @returns {boolean}
 */
function isComparisonFollowUp(text) {
  if (!text) return false;
  return COMPARISON_PATTERNS.some(p => p.test(text.trim()));
}

/**
 * Detect filter addition constraint.
 * @param {string} text 
 * @returns {string|null}
 */
function detectFilterAddition(text) {
  if (!text) return null;
  const trimmed = text.trim();
  for (const p of FILTER_PATTERNS) {
    const m = trimmed.match(p);
    if (m && m[1]) {
      return cleanMention(m[1]);
    }
  }
  return null;
}

/**
 * Detect filter removal request.
 * @param {string} text 
 * @returns {boolean}
 */
function isFilterRemoval(text) {
  if (!text) return false;
  return FILTER_REMOVAL_PATTERNS.some(p => p.test(text.trim()));
}

/**
 * Check if query is an ambiguous demonstrative without clear referent.
 * @param {string} text 
 * @returns {boolean}
 */
function isAmbiguousFollowUp(text) {
  if (!text) return false;
  return AMBIGUOUS_PATTERNS.some(p => p.test(text.trim()));
}

/**
 * Check if candidate string is merely a generic function word
 */
function isGenericWord(word) {
  if (!word) return true;
  const lower = word.toLowerCase().trim();
  const stopWords = [
    'the', 'this', 'that', 'same', 'last', 'first', 'all', 'one', 'it', 'them',
    'sales', 'balance', 'stock', 'orders', 'details', 'report', 'show', 'now',
    'month', 'year', 'today', 'yesterday', 'warehouse', 'branch', 'company',
    'customer', 'employee', 'product', 'item',
    'overdue', 'last month', 'this month', 'last year', 'this year',
    'அதே', 'அந்த', 'இந்த', 'விற்பனை', 'இருப்பு', 'adhe', 'andha', 'intha'
  ];
  if (stopWords.includes(lower)) return true;
  if (/^(?:for\s+)?(?:employee|customer|product|item|warehouse|branch)\b/i.test(lower)) return true;
  if (/\b(?:branch|warehouse|கிளை|கிடங்கு)\b/i.test(lower)) return true;
  return false;
}

module.exports = {
  isExplicitReset,
  detectEntityReplacement,
  detectEntityAddition,
  isComparisonFollowUp,
  detectFilterAddition,
  isFilterRemoval,
  isAmbiguousFollowUp,
  cleanMention
};
