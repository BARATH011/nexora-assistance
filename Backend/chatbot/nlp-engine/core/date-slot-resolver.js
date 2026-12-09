/**
 * Multilingual Date Slot Resolver for Nexora ERP NLP Engine
 * 
 * Supports English, Tamil Unicode, and Tanglish date expressions.
 * Computes deterministic fromDate and toDate adhering to Indian Financial Year (April 1 to March 31).
 * Accepts an explicit reference date (`refDate`) for reproducible evaluation.
 */

const path = require('path');
const dateDictionary = require('../dictionaries/date-expressions.json');

/**
 * Format a Date object as YYYY-MM-DD
 * @param {Date} date 
 * @returns {string}
 */
function formatDate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Validate that year, month (1-12), and day form a real calendar date.
 * @param {number} year 
 * @param {number} month 
 * @param {number} day 
 * @returns {boolean}
 */
function isValidCalendarDate(year, month, day) {
  if (month < 1 || month > 12) return false;
  if (day < 1 || day > 31) return false;
  const daysInMonth = new Date(year, month, 0).getDate();
  return day <= daysInMonth;
}

/**
 * Calculate Indian Financial Year boundaries (April 1 to March 31)
 * @param {Date} refDate 
 * @param {number} [offsetYears=0] 0 for current, -1 for previous FY
 * @returns {{ fromDate: string, toDate: string, startYear: number, endYear: number }}
 */
function getIndianFinancialYear(refDate, offsetYears = 0) {
  const month = refDate.getMonth() + 1; // 1-12
  const currentYear = refDate.getFullYear();
  const baseStartYear = month >= 4 ? currentYear : currentYear - 1;
  const startYear = baseStartYear + offsetYears;
  const endYear = startYear + 1;

  return {
    fromDate: `${startYear}-04-01`,
    toDate: `${endYear}-03-31`,
    startYear,
    endYear
  };
}

/**
 * Resolve relative and absolute date expressions into structured slot data.
 * 
 * @param {string} text - Raw or normalized query text
 * @param {object} [options] - Options
 * @param {Date|string} [options.refDate=new Date()] - Explicit reference date
 * @returns {{
 *   dateExpression: string|null,
 *   fromDate: string|null,
 *   toDate: string|null,
 *   dateType: string|null,
 *   isResolved: boolean,
 *   error?: string
 * }}
 */
function resolveDateSlot(text, options = {}) {
  const emptyResult = {
    dateExpression: null,
    fromDate: null,
    toDate: null,
    dateType: null,
    isResolved: false
  };

  if (!text || typeof text !== 'string') {
    return emptyResult;
  }

  // Parse reference date
  let refDate = new Date();
  if (options.refDate) {
    refDate = options.refDate instanceof Date ? options.refDate : new Date(options.refDate);
    if (isNaN(refDate.getTime())) {
      refDate = new Date();
    }
  }

  const queryLower = text.toLowerCase().trim();

  // 1. Check for Custom Date Range Patterns
  // Pattern A: "between <day> <month> [year] and <day> <month> <year>"
  const betweenWordRegex = /\b(?:between|from)\s+(\d{1,2})\s+([a-zA-Z\u0B80-\u0BFF]+)(?:\s+(\d{4}))?\s+(?:and|to|mudhal|varai|வரை|முதல்)\s+(\d{1,2})\s+([a-zA-Z\u0B80-\u0BFF]+)\s+(\d{4})\b/i;
  const wordRangeMatch = queryLower.match(betweenWordRegex);
  if (wordRangeMatch) {
    const d1 = parseInt(wordRangeMatch[1], 10);
    const m1Str = wordRangeMatch[2].toLowerCase();
    const d2 = parseInt(wordRangeMatch[4], 10);
    const m2Str = wordRangeMatch[5].toLowerCase();
    const y2 = parseInt(wordRangeMatch[6], 10);
    const y1 = wordRangeMatch[3] ? parseInt(wordRangeMatch[3], 10) : y2;

    const m1 = dateDictionary.english.months[m1Str] || dateDictionary.tamil.months[m1Str];
    const m2 = dateDictionary.english.months[m2Str] || dateDictionary.tamil.months[m2Str];

    if (!m1 || !m2) {
      return {
        dateExpression: wordRangeMatch[0],
        fromDate: null,
        toDate: null,
        dateType: 'CUSTOM_RANGE',
        isResolved: false,
        error: `Unrecognized month in expression: ${m1Str} or ${m2Str}`
      };
    }

    if (!isValidCalendarDate(y1, m1, d1) || !isValidCalendarDate(y2, m2, d2)) {
      return {
        dateExpression: wordRangeMatch[0],
        fromDate: null,
        toDate: null,
        dateType: 'CUSTOM_RANGE',
        isResolved: false,
        error: 'Invalid calendar date in range'
      };
    }

    const fromDateStr = `${y1}-${String(m1).padStart(2, '0')}-${String(d1).padStart(2, '0')}`;
    const toDateStr = `${y2}-${String(m2).padStart(2, '0')}-${String(d2).padStart(2, '0')}`;

    return {
      dateExpression: wordRangeMatch[0],
      fromDate: fromDateStr,
      toDate: toDateStr,
      dateType: 'CUSTOM_RANGE',
      isResolved: true
    };
  }

  // Pattern B: Numeric date ranges (DD-MM-YYYY or YYYY-MM-DD)
  // "from 01-10-2026 to 15-10-2026" or "between 01-10-2026 and 15-10-2026"
  const numericRangeRegex = /(?:between|from)?\s*(\d{1,4}[-\/]\d{1,2}[-\/]\d{2,4})\s*(?:to|and|-|mudhal|varai|முதல்|வரை)\s*(\d{1,4}[-\/]\d{1,2}[-\/]\d{2,4})/i;
  const numRangeMatch = queryLower.match(numericRangeRegex);
  if (numRangeMatch) {
    const parseDateStr = (raw) => {
      const parts = raw.split(/[-\/]/).map(p => parseInt(p, 10));
      if (parts.length !== 3) return null;
      let y, m, d;
      if (parts[0] > 1000) {
        // YYYY-MM-DD
        [y, m, d] = parts;
      } else {
        // DD-MM-YYYY
        [d, m, y] = parts;
      }
      if (!isValidCalendarDate(y, m, d)) return null;
      return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    };

    const d1 = parseDateStr(numRangeMatch[1]);
    const d2 = parseDateStr(numRangeMatch[2]);

    if (d1 && d2) {
      return {
        dateExpression: numRangeMatch[0].trim(),
        fromDate: d1,
        toDate: d2,
        dateType: 'CUSTOM_RANGE',
        isResolved: true
      };
    } else {
      return {
        dateExpression: numRangeMatch[0].trim(),
        fromDate: null,
        toDate: null,
        dateType: 'CUSTOM_RANGE',
        isResolved: false,
        error: 'Invalid date boundaries in numeric range'
      };
    }
  }

  // 2. Conflict Detection across standard intervals
  // Check for ambiguous calendar vs financial year specification
  if (/\b(?:calendar\s+(?:or|\/)\s*(?:financial|fiscal)|(?:financial|fiscal)\s+(?:or|\/)\s*calendar|fy\s+(?:or|\/)\s*cy|cy\s+(?:or|\/)\s*fy)\s*years?\b/i.test(queryLower)) {
    return {
      dateExpression: text.trim(),
      fromDate: null,
      toDate: null,
      dateType: 'AMBIGUOUS_YEAR',
      isResolved: false,
      error: 'Ambiguous year specification between calendar year and financial year'
    };
  }

  // Explicit calendar year keywords ("this calendar year", "last calendar year")
  if (/\b(?:this|current)\s+calendar\s+year\b/i.test(queryLower) || /இந்த\s+காலண்டர்\s+ஆண்டு/i.test(queryLower)) {
    const y = refDate.getFullYear();
    return {
      dateExpression: 'this calendar year',
      fromDate: `${y}-01-01`,
      toDate: `${y}-12-31`,
      dateType: 'CALENDAR_YEAR',
      isResolved: true
    };
  }

  if (/\b(?:last|previous|past)\s+calendar\s+year\b/i.test(queryLower) || /கடந்த\s+காலண்டர்\s+ஆண்டு/i.test(queryLower)) {
    const y = refDate.getFullYear() - 1;
    return {
      dateExpression: 'last calendar year',
      fromDate: `${y}-01-01`,
      toDate: `${y}-12-31`,
      dateType: 'CALENDAR_YEAR',
      isResolved: true
    };
  }

  // Explicit 4-digit calendar year (e.g. "in 2026", "during 2025", "for 2024", "in 2024", "2026 la", "2026 இல்", "2026 ஆம் ஆண்டில்")
  const explicitYearMatch = queryLower.match(/(?:^|\b)(?:in|during|for|year|ஆண்டு|வருடம்)?\s*(20\d{2})\s*(?:la|le|il|இல்|ஆம்\s*ஆண்டில்|விற்பனை)?(?:\b|[?.!]|$)/i);
  if (explicitYearMatch) {
    const hasMonth = Object.keys(dateDictionary.english.months).concat(Object.keys(dateDictionary.tamil.months)).some(m => queryLower.includes(m));
    const isFinancialYear = /\b(?:fy|financial|fiscal|நிதியாண்டு)\b/i.test(queryLower);

    if (!hasMonth && !isFinancialYear) {
      const yr = parseInt(explicitYearMatch[1], 10);
      return {
        dateExpression: explicitYearMatch[0].trim(),
        fromDate: `${yr}-01-01`,
        toDate: `${yr}-12-31`,
        dateType: 'CALENDAR_YEAR',
        isResolved: true
      };
    }
  }

  const detectedIntervals = [];

  const checkCategory = (typeKey, candidates) => {
    for (const phrase of candidates) {
      const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`(^|\\s)${escaped}($|\\s|[?,.])`, 'i');
      if (regex.test(queryLower)) {
        return { type: typeKey, phrase };
      }
    }
    return null;
  };

  const categories = [
    { key: 'TODAY', sets: [dateDictionary.english.today, dateDictionary.tanglish.today, dateDictionary.tamil.today] },
    { key: 'YESTERDAY', sets: [dateDictionary.english.yesterday, dateDictionary.tanglish.yesterday, dateDictionary.tamil.yesterday] },
    { key: 'THIS_WEEK', sets: [dateDictionary.english.this_week, dateDictionary.tanglish.this_week, dateDictionary.tamil.this_week] },
    { key: 'LAST_WEEK', sets: [dateDictionary.english.last_week, dateDictionary.tanglish.last_week, dateDictionary.tamil.last_week] },
    { key: 'THIS_MONTH', sets: [dateDictionary.english.this_month, dateDictionary.tanglish.this_month, dateDictionary.tamil.this_month] },
    { key: 'LAST_MONTH', sets: [dateDictionary.english.last_month, dateDictionary.tanglish.last_month, dateDictionary.tamil.last_month] },
    { key: 'FINANCIAL_YEAR', sets: [dateDictionary.english.this_financial_year, dateDictionary.tanglish.this_financial_year, dateDictionary.tamil.this_financial_year] },
    { key: 'LAST_FINANCIAL_YEAR', sets: [dateDictionary.english.last_financial_year, dateDictionary.tanglish.last_financial_year, dateDictionary.tamil.last_financial_year] },
    { key: 'THIS_YEAR', sets: [dateDictionary.english.this_year, dateDictionary.tanglish.this_year, dateDictionary.tamil.this_year] },
    { key: 'LAST_YEAR', sets: [dateDictionary.english.last_year, dateDictionary.tanglish.last_year, dateDictionary.tamil.last_year] }
  ];

  for (const cat of categories) {
    const allPhrases = cat.sets.flat();
    const found = checkCategory(cat.key, allPhrases);
    if (found) {
      // Prioritize FINANCIAL_YEAR over THIS_YEAR if matching phrase is financial year
      if (cat.key === 'THIS_YEAR' && detectedIntervals.some(i => i.type === 'FINANCIAL_YEAR')) {
        continue;
      }
      if (cat.key === 'LAST_YEAR' && detectedIntervals.some(i => i.type === 'LAST_FINANCIAL_YEAR')) {
        continue;
      }
      detectedIntervals.push(found);
    }
  }

  // Detect explicit conflict (e.g. "today and yesterday", "this month and last month")
  if (detectedIntervals.length > 1) {
    // If one is sub-phrase of another, keep the longer one
    const sorted = [...detectedIntervals].sort((a, b) => b.phrase.length - a.phrase.length);
    if (sorted[0].phrase.includes(sorted[1].phrase)) {
      detectedIntervals.splice(1);
    } else {
      return {
        dateExpression: detectedIntervals.map(i => i.phrase).join(' / '),
        fromDate: null,
        toDate: null,
        dateType: null,
        isResolved: false,
        error: 'Conflicting date expressions detected'
      };
    }
  }

  if (detectedIntervals.length === 0) {
    return emptyResult;
  }

  const match = detectedIntervals[0];
  const expr = match.phrase;

  switch (match.type) {
    case 'TODAY': {
      const dateStr = formatDate(refDate);
      return {
        dateExpression: expr,
        fromDate: dateStr,
        toDate: dateStr,
        dateType: 'TODAY',
        isResolved: true
      };
    }

    case 'YESTERDAY': {
      const yDate = new Date(refDate);
      yDate.setDate(yDate.getDate() - 1);
      const dateStr = formatDate(yDate);
      return {
        dateExpression: expr,
        fromDate: dateStr,
        toDate: dateStr,
        dateType: 'YESTERDAY',
        isResolved: true
      };
    }

    case 'THIS_WEEK': {
      const day = refDate.getDay(); // 0 is Sun, 1 is Mon
      const diffToMonday = (day === 0 ? -6 : 1) - day;
      const mon = new Date(refDate);
      mon.setDate(refDate.getDate() + diffToMonday);
      const sun = new Date(mon);
      sun.setDate(mon.getDate() + 6);

      return {
        dateExpression: expr,
        fromDate: formatDate(mon),
        toDate: formatDate(sun),
        dateType: 'THIS_WEEK',
        isResolved: true
      };
    }

    case 'LAST_WEEK': {
      const day = refDate.getDay();
      const diffToMonday = (day === 0 ? -6 : 1) - day - 7;
      const mon = new Date(refDate);
      mon.setDate(refDate.getDate() + diffToMonday);
      const sun = new Date(mon);
      sun.setDate(mon.getDate() + 6);

      return {
        dateExpression: expr,
        fromDate: formatDate(mon),
        toDate: formatDate(sun),
        dateType: 'LAST_WEEK',
        isResolved: true
      };
    }

    case 'THIS_MONTH': {
      const y = refDate.getFullYear();
      const m = refDate.getMonth();
      const firstDay = new Date(y, m, 1);
      const lastDay = new Date(y, m + 1, 0);

      return {
        dateExpression: expr,
        fromDate: formatDate(firstDay),
        toDate: formatDate(lastDay),
        dateType: 'THIS_MONTH',
        isResolved: true
      };
    }

    case 'LAST_MONTH': {
      const y = refDate.getFullYear();
      const m = refDate.getMonth() - 1;
      const firstDay = new Date(y, m, 1);
      const lastDay = new Date(y, m + 1, 0);

      return {
        dateExpression: expr,
        fromDate: formatDate(firstDay),
        toDate: formatDate(lastDay),
        dateType: 'LAST_MONTH',
        isResolved: true
      };
    }

    case 'THIS_YEAR': {
      const y = refDate.getFullYear();
      return {
        dateExpression: expr,
        fromDate: `${y}-01-01`,
        toDate: `${y}-12-31`,
        dateType: 'THIS_YEAR',
        isResolved: true
      };
    }

    case 'LAST_YEAR': {
      const y = refDate.getFullYear() - 1;
      return {
        dateExpression: expr,
        fromDate: `${y}-01-01`,
        toDate: `${y}-12-31`,
        dateType: 'LAST_YEAR',
        isResolved: true
      };
    }

    case 'FINANCIAL_YEAR': {
      const fy = getIndianFinancialYear(refDate, 0);
      return {
        dateExpression: expr,
        fromDate: fy.fromDate,
        toDate: fy.toDate,
        dateType: 'FINANCIAL_YEAR',
        isResolved: true
      };
    }

    case 'LAST_FINANCIAL_YEAR': {
      const fy = getIndianFinancialYear(refDate, -1);
      return {
        dateExpression: expr,
        fromDate: fy.fromDate,
        toDate: fy.toDate,
        dateType: 'LAST_FINANCIAL_YEAR',
        isResolved: true
      };
    }

    default:
      return emptyResult;
  }
}

module.exports = {
  resolveDateSlot,
  formatDate,
  isValidCalendarDate,
  getIndianFinancialYear
};
