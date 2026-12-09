/**
 * Reusable Amount & Number Roles Parser for NLU Core
 * 
 * Handles number roles (distinguishes limits vs amounts, word numbers, comparisons).
 * Parameterised by currency units and entity keywords from domain pack config.
 */

const NUMBER_WORDS = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17,
  eighteen: 18, nineteen: 19, twenty: 20
};

const DEFAULT_UNITS = {
  k: 1e3,
  thousand: 1e3,
  thousands: 1e3,
  th: 1e3,
  lakh: 1e5,
  lakhs: 1e5,
  lac: 1e5,
  lacs: 1e5,
  l: 1e5,
  crore: 1e7,
  crores: 1e7,
  cr: 1e7
};

const DEFAULT_CLEAN_REGEX = /[₹$]|(?:inr|rs\.?)\s*/gi;

/**
 * Parse an amount string into a raw numeric value.
 * Supports units from config (e.g. crore, lakh, k, thousand) and digit groupings.
 * 
 * @param {string} text - Raw amount text (e.g. "5 lakh", "2.5 crore", "50k", "1,00,000", "₹5000")
 * @param {object} currencyConfig - Currency configuration from domain pack
 * @returns {number|null}
 */
function parseAmount(text, currencyConfig = {}) {
  if (!text || typeof text !== 'string') return null;

  const cleanRegex = currencyConfig.cleanRegex || DEFAULT_CLEAN_REGEX;
  const units = currencyConfig.units || DEFAULT_UNITS;

  // Clean currency symbols and commas
  let clean = text.replace(cleanRegex, '').trim();

  // Pattern: <num> (crore|cr|lakh|lac|l|k|thousand)
  const unitMatch = clean.match(/^([\d,]+(?:\.\d+)?)\s*([a-zA-Z]+)\b/i);
  if (unitMatch) {
    const rawNum = parseFloat(unitMatch[1].replace(/,/g, ''));
    if (isNaN(rawNum)) return null;

    const unitKey = unitMatch[2].toLowerCase();
    if (units[unitKey] !== undefined) {
      return rawNum * units[unitKey];
    }
    // Prefix fallback: cr -> crore, la -> lakh, th/k -> thousand
    if (unitKey.startsWith('cr') && units.crore) return rawNum * units.crore;
    if ((unitKey.startsWith('la') || unitKey === 'l') && units.lakh) return rawNum * units.lakh;
    if ((unitKey.startsWith('k') || unitKey.startsWith('th')) && units.k) return rawNum * units.k;
  }

  // Plain number with optional grouping commas
  const plainMatch = clean.match(/^[\d,]+(?:\.\d+)?$/);
  if (plainMatch) {
    const rawNum = parseFloat(clean.replace(/,/g, ''));
    return isNaN(rawNum) ? null : rawNum;
  }

  return null;
}

/**
 * Extract comparison amount filters from query (e.g. "greater than 5 lakh", "between 1 lakh and 5 lakh", "below 5")
 * 
 * @param {string} text
 * @param {object} currencyConfig
 * @returns {Array<{ operator: string, value: number, raw: string }>}
 */
function extractAmountComparisons(text, currencyConfig = {}) {
  if (!text || typeof text !== 'string') return [];
  const results = [];

  // Between pattern: between X and Y
  const betweenMatch = text.match(/\bbetween\s+([₹\w\d.,\s]+?)\s+and\s+([₹\w\d.,\s]+?)(?:\s+(?:customers?|vendors?|items?|products?|invoices?)|$)/i);
  if (betweenMatch) {
    const minVal = parseAmount(betweenMatch[1], currencyConfig);
    const maxVal = parseAmount(betweenMatch[2], currencyConfig);
    if (minVal !== null && maxVal !== null) {
      results.push({
        op: 'BETWEEN',
        min: Math.min(minVal, maxVal),
        max: Math.max(minVal, maxVal),
        raw: betweenMatch[0].trim()
      });
      return results;
    }
  }

  // Comparison pattern: > / < / >= / <= / greater than / less than
  const compRegex = /\b(greater\s+than|more\s+than|above|over|not\s+less\s+than|at\s+least|minimum|>=|>|less\s+than|below|under|at\s+most|up\s+to|<=|<|=)\s+([₹$]?(?:(?:inr|rs\.?)\s*)?[\d,]+(?:\.\d+)?(?:\s*(?:crores?|cr|lakhs?|lacs?|l|k|thousands?))?)\b/gi;
  let match;
  while ((match = compRegex.exec(text)) !== null) {
    const opStr = match[1].toLowerCase().replace(/\s+/g, ' ');
    const amtStr = match[2];
    const val = parseAmount(amtStr, currencyConfig);

    if (val !== null) {
      let op = '=';
      let opLabel = 'equal';
      if (/^(greater than|more than|above|over|>)$/.test(opStr)) {
        op = '>';
        opLabel = 'above';
      } else if (/^(not less than|at least|minimum|>=)$/.test(opStr)) {
        op = '>=';
        opLabel = 'at least';
      } else if (/^(less than|below|under|<)$/.test(opStr)) {
        op = '<';
        opLabel = 'below';
      } else if (/^(at most|up to|<=)$/.test(opStr)) {
        op = '<=';
        opLabel = 'at most';
      }

      results.push({
        op,
        opLabel,
        value: val,
        raw: match[0].trim()
      });
    }
  }

  return results;
}

/**
 * Extract user-requested limit/top N from query.
 * 
 * Rules:
 * 1. "top N", "first N", "latest N", "list N" -> limit N, isTop: true
 * 2. "N <entity>" (e.g. "10 customers", "5 items", "ten items") -> limit N, isTop: false
 * 3. "now show N" -> limit N, isTop: false
 * 4. Default: limit 10, specified: false
 * 
 * @param {string} text
 * @param {string[]} entityKeywords - Entity words accepted for N <entity> form
 * @returns {{ limit: number, specified: boolean, isTop: boolean }}
 */
function extractRowLimit(text, entityKeywords = []) {
  if (!text || typeof text !== 'string') {
    return { limit: 10, specified: false, isTop: false };
  }

  const lower = text.toLowerCase();

  // 1. Check explicit "top / first / last / latest / list / show / get N"
  const topMatch = lower.match(/\b(?:top|first|last|latest|list|show|get)\s+(\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty)\b/i);
  if (topMatch) {
    const token = topMatch[1].toLowerCase();
    const num = NUMBER_WORDS[token] !== undefined ? NUMBER_WORDS[token] : parseInt(token, 10);
    if (!isNaN(num) && num > 0 && num <= 500) {
      const isTop = /\b(?:top|first|highest|leading)\b/i.test(topMatch[0]);
      return { limit: num, specified: true, isTop };
    }
  }

  // 2. Check suffix entity form: "N <entity>"
  const entityPattern = entityKeywords.length > 0
    ? `(?:${entityKeywords.join('|')})`
    : `(?:customers?|vendors?|suppliers?|items?|products?|employees?|salesm[ae]n|staff|branches?|users?|warehouses?|partners?|orders?|invoices?)`;

  const regex = new RegExp(`\\b(\\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty)\\s+${entityPattern}\\b`, 'i');
  const entityMatch = lower.match(regex);
  if (entityMatch) {
    const matchIdx = entityMatch.index;
    const precedingText = lower.slice(Math.max(0, matchIdx - 20), matchIdx);
    if (!/\b(above|below|greater|less|more|than|>|<|>=|<=)\s*$/i.test(precedingText)) {
      const token = entityMatch[1].toLowerCase();
      const num = NUMBER_WORDS[token] !== undefined ? NUMBER_WORDS[token] : parseInt(token, 10);
      if (!isNaN(num) && num > 0 && num <= 500) {
        return { limit: num, specified: true, isTop: false };
      }
    }
  }

  // 3. "now show N" follow-up form
  const followUpMatch = lower.match(/\b(?:now\s+show|show\s+me)\s+(\d+)\b/i);
  if (followUpMatch) {
    const num = parseInt(followUpMatch[1], 10);
    if (!isNaN(num) && num > 0 && num <= 500) {
      return { limit: num, specified: true, isTop: false };
    }
  }

  return { limit: 10, specified: false, isTop: false };
}

module.exports = {
  parseAmount,
  extractAmountComparisons,
  extractRowLimit,
  NUMBER_WORDS
};
