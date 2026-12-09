/**
 * Multilingual Amount Slot Resolver for Nexora ERP NLP Engine
 * 
 * Supports standard numeric currency formats, Indian naming notation
 * (lakh, crore, k, thousand), Tanglish suffixes, and Tamil Unicode amounts.
 * Resolves to integer/float numbers, extracts currency, and returns multiplier.
 */

// Multiplier definitions
const MULTIPLIERS = {
  // English & Tanglish
  k: 1000,
  thousand: 1000,
  thousands: 1000,
  lakh: 100000,
  lakhs: 100000,
  lac: 100000,
  lacs: 100000,
  crore: 10000000,
  crores: 10000000,
  cr: 10000000,
  // Tamil Unicode
  'ஆயிரம்': 1000,
  'லட்சம்': 100000,
  'இலட்சம்': 100000,
  'கோடி': 10000000
};

/**
 * Resolve an amount from natural language queries.
 * 
 * @param {string} text - Query string
 * @returns {{
 *   originalValue: string,
 *   normalizedValue: number,
 *   currency: 'INR'|null,
 *   multiplier: number,
 *   isResolved: boolean
 * }|null}
 */
function resolveAmountSlot(text) {
  if (!text || typeof text !== 'string') return null;

  const trimmed = text.trim();

  // Currency presence check
  const hasInrMarker = /[₹]|(?:rs\.?|inr|rupees?|ரூபாய்)/i.test(trimmed);

  // 1. Compound Indian amount: e.g., "2 lakh 50 thousand" or "1 crore 25 lakh"
  const compoundRegex = /(?:^|\s)(\d+(?:\.\d+)?)\s*(lakhs?|lacs?|crores?|cr|கோடி|லட்சம்)\s*(?:and\s+)?(\d+(?:\.\d+)?)\s*(thousands?|k|lakhs?|lacs?|ஆயிரம்|லட்சம்)(?:$|\s|[.,?!])/i;
  const compoundMatch = trimmed.match(compoundRegex);
  if (compoundMatch) {
    const val1 = parseFloat(compoundMatch[1]);
    const mult1 = MULTIPLIERS[compoundMatch[2].toLowerCase()] || 1;
    const val2 = parseFloat(compoundMatch[3]);
    const mult2 = MULTIPLIERS[compoundMatch[4].toLowerCase()] || 1;
    const total = (val1 * mult1) + (val2 * mult2);

    return {
      originalValue: compoundMatch[0].trim(),
      normalizedValue: total,
      currency: hasInrMarker || mult1 >= 100000 ? 'INR' : null,
      multiplier: mult1,
      isResolved: true
    };
  }

  // 2. Unit-based amount: e.g., "2.5 lakh", "50k", "1 crore", "25 ஆயிரம்", "2.5 லட்சம்", "1 கோடி"
  // Handles Tamil without ASCII \b
  const unitRegex = /(?:^|\s)(?:[₹]|(?:inr|rs\.?|ரூபாய்)\s*)?(\d+(?:,\d{2,3})*(?:\.\d+)?)\s*(lakhs?|lacs?|crores?|cr|k(?![a-zA-Z])|thousands?|ஆயிரம்|லட்சம்|இலட்சம்|கோடி)(?:$|\s|[.,?!])/i;
  const unitMatch = trimmed.match(unitRegex);
  if (unitMatch) {
    const rawNumStr = unitMatch[1].replace(/,/g, '');
    const numVal = parseFloat(rawNumStr);
    const unitKey = unitMatch[2].toLowerCase();
    const multiplier = MULTIPLIERS[unitKey] || 1;
    const normalizedValue = numVal * multiplier;
    const currency = hasInrMarker || multiplier >= 100000 || unitKey === 'ஆயிரம்' ? 'INR' : null;

    return {
      originalValue: unitMatch[0].trim(),
      normalizedValue,
      currency,
      multiplier,
      isResolved: true
    };
  }

  // 3. Currency symbol / prefix / suffix with standard number: e.g. "₹25,000", "Rs. 25000", "25000 rupees"
  const currencyNumRegex = /(?:^|\s)(?:(?:[₹]|(?:rs\.?|inr|ரூபாய்)\s*)(\d+(?:,\d{2,3})*(?:\.\d+)?)|(\d+(?:,\d{2,3})*(?:\.\d+)?)\s*(?:rupees?|inr|ரூபாய்))(?:$|\s|[.,?!])/i;
  const currMatch = trimmed.match(currencyNumRegex);
  if (currMatch) {
    const rawNumStr = (currMatch[1] || currMatch[2]).replace(/,/g, '');
    const numVal = parseFloat(rawNumStr);
    return {
      originalValue: currMatch[0].trim(),
      normalizedValue: numVal,
      currency: 'INR',
      multiplier: 1,
      isResolved: true
    };
  }

  // 4. Formatted number with commas: e.g., "25,000"
  const commaNumRegex = /(?:^|\s)(\d{1,3}(?:,\d{2,3})+(?:\.\d+)?)(?:$|\s|[.,?!])/;
  const commaMatch = trimmed.match(commaNumRegex);
  if (commaMatch) {
    const rawNumStr = commaMatch[1].replace(/,/g, '');
    const numVal = parseFloat(rawNumStr);
    return {
      originalValue: commaMatch[0].trim(),
      normalizedValue: numVal,
      currency: hasInrMarker ? 'INR' : null,
      multiplier: 1,
      isResolved: true
    };
  }

  return null;
}

/**
 * Extract multiple amount slots if present (for range queries)
 * @param {string} text 
 * @returns {Array<{ originalValue: string, normalizedValue: number, currency: string|null, multiplier: number, isResolved: boolean }>}
 */
function extractAllAmounts(text) {
  if (!text || typeof text !== 'string') return [];
  const results = [];

  // Match all numbers with optional currency prefix or unit multiplier
  const regex = /(?:[₹]|(?:rs\.?|inr|ரூபாய்)\s*)?(\d+(?:,\d{2,3})*(?:\.\d+)?)\s*(lakhs?|lacs?|crores?|cr|k(?![a-zA-Z])|thousands?|ஆயிரம்|லட்சம்|இலட்சம்|கோடி)?(?:\s*(?:rupees?|ரூபாய்))?/gi;
  let match;

  while ((match = regex.exec(text)) !== null) {
    const full = match[0].trim();
    if (!full || full === '₹' || full.toLowerCase() === 'rs' || full.toLowerCase() === 'rs.') continue;
    // Ensure there is actually a digit in match
    if (!/\d/.test(full)) continue;
    const resolved = resolveAmountSlot(full);
    if (resolved && !isNaN(resolved.normalizedValue)) {
      results.push(resolved);
    }
  }

  return results;
}

module.exports = {
  resolveAmountSlot,
  extractAllAmounts,
  MULTIPLIERS
};
