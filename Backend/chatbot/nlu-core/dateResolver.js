/**
 * Date Resolver for Nexora Chatbot
 * Resolves numeric, month-name, and natural-language date expressions into strict YYYY-MM-DD strings.
 * Avoids unrestricted `new Date(userInput)` parsing; validates real calendar dates (including leap years).
 */

function getCurrentFinancialYear(refDate = new Date(), fyStartMonth = 4) {
  const month = refDate.getMonth() + 1; // 1 - 12
  const year = refDate.getFullYear();
  const startYear = month >= fyStartMonth ? year : year - 1;
  const endYear = startYear + 1;

  return {
    name: `${startYear}-${endYear}`,
    startYear,
    endYear,
    startDate: `${startYear}-${String(fyStartMonth).padStart(2, '0')}-01`,
    endDate: `${endYear}-${String(fyStartMonth === 1 ? 12 : fyStartMonth - 1).padStart(2, '0')}-${String(new Date(endYear, fyStartMonth === 1 ? 12 : fyStartMonth - 1, 0).getDate()).padStart(2, '0')}`
  };
}

function formatDate(d) {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatYMD(y, m, d) {
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

/**
 * Explicitly defined 2-digit year expansion rule:
 * 00-69 -> 2000-2069, 70-99 -> 1970-1999.
 */
function expandTwoDigitYear(yy) {
  return yy <= 69 ? 2000 + yy : 1900 + yy;
}

/**
 * Derive numeric date order ('DMY' | 'MDY' | null) from domain pack / application config.
 * Returns null when no reliable convention is configured (so ambiguous dates ask for clarification).
 */
function resolveDateConvention(packConfig = null) {
  if (!packConfig || typeof packConfig !== 'object') return null;

  if (packConfig.dateConvention === 'DMY' || packConfig.dateConvention === 'MDY') {
    return packConfig.dateConvention;
  }
  if (packConfig.dateConvention === null) {
    return null;
  }

  const fmt = String(packConfig.dateFormat?.input || packConfig.dateFormat?.display || '').toUpperCase().trim();
  if (fmt) {
    if (/^MM[-/.]DD/.test(fmt)) return 'MDY';
    if (/^DD[-/.](?:MM|MMM)/.test(fmt)) return 'DMY';
  }

  const locale = String(packConfig.locale || '').trim();
  if (locale) {
    if (/^en[-_]US$/i.test(locale)) return 'MDY';
    if (/^(?:en[-_](?:IN|GB|AU|NZ|IE|SG|AE|ZA)|ta[-_]IN|hi[-_]IN)$/i.test(locale)) return 'DMY';
  }

  return null;
}

function extractDateConvention(options, fallback = null) {
  if (typeof options === 'string') return options === 'DMY' || options === 'MDY' ? options : fallback;
  if (options && typeof options === 'object') {
    if ('dateConvention' in options) {
      return options.dateConvention === 'DMY' || options.dateConvention === 'MDY' ? options.dateConvention : null;
    }
    if (options.packConfig) {
      return resolveDateConvention(options.packConfig);
    }
  }
  return fallback;
}

const MONTH_NAMES = {
  jan: 1, january: 1,
  feb: 2, february: 2,
  mar: 3, march: 3,
  apr: 4, april: 4,
  may: 5,
  jun: 6, june: 6,
  jul: 7, july: 7,
  aug: 8, august: 8,
  sep: 9, sept: 9, september: 9,
  oct: 10, october: 10,
  nov: 11, november: 11,
  dec: 12, december: 12
};

const WEEKDAY_NAMES = {
  sun: 0, sunday: 0,
  mon: 1, monday: 1,
  tue: 2, tues: 2, tuesday: 2,
  wed: 3, wednesday: 3,
  thu: 4, thur: 4, thurs: 4, thursday: 4,
  fri: 5, friday: 5,
  sat: 6, saturday: 6
};

const MONTH_PATTERN_PART = '(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
const WEEKDAY_PATTERN_PART = '(?:sun(?:day)?|mon(?:day)?|tue(?:s(?:day)?)?|wed(?:nesday)?|thu(?:r(?:s(?:day)?)?)?|fri(?:day)?|sat(?:urday)?)';

function getYearForMonthInFY(monthNum, startYear, endYear, fyStartMonth = 4) {
  return monthNum >= fyStartMonth ? startYear : endYear;
}

/**
 * Date formatting helpers
 */
const MONTH_ABBR = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatDisplayDate(dateStr) {
  if (!dateStr) return '';
  if (dateStr instanceof Date) {
    const y = dateStr.getFullYear();
    const m = dateStr.getMonth();
    const d = String(dateStr.getDate()).padStart(2, '0');
    return `${d}-${MONTH_ABBR[m]}-${y}`;
  }
  const parts = String(dateStr).split('-');
  if (parts.length === 3) {
    const y = parts[0];
    const m = parseInt(parts[1], 10);
    const d = parts[2];
    return `${d}-${MONTH_ABBR[m - 1] || parts[1]}-${y}`;
  }
  return String(dateStr);
}

function isValidCalendarDate(y, m, d) {
  if (!Number.isInteger(y) || !Number.isInteger(m) || !Number.isInteger(d)) return false;
  if (y < 1900 || y > 2999) return false;
  if (m < 1 || m > 12) return false;
  if (d < 1) return false;
  const isLeap = (y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0));
  const maxDays = [31, isLeap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return d <= maxDays[m - 1];
}

function getMaxDaysInMonth(y, m) {
  const isLeap = (y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0));
  const maxDays = [31, isLeap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return maxDays[m - 1] || 31;
}

const MONTH_FULL_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

function formatInvalidDateMessage(inv) {
  if (inv.month < 1 || inv.month > 12) {
    return `Invalid date "${inv.raw}": month ${inv.month} is not valid (must be 1-12). Please check the date and try again.`;
  }
  const mName = MONTH_FULL_NAMES[inv.month - 1];
  const maxDays = getMaxDaysInMonth(inv.year, inv.month);
  return `Invalid date "${inv.raw}": ${mName} ${inv.year} only has ${maxDays} days. Please check the date and try again.`;
}

function formatAmbiguousDateMessage(amb) {
  return `The date "${amb.raw}" is ambiguous (could be ${formatDisplayDate(amb.dmyDate)} or ${formatDisplayDate(amb.mdyDate)}). Please clarify the format (DD/MM/YYYY vs MM/DD/YYYY) or write the month name.`;
}

function resolveSingleNaturalDate(str, refDate = new Date(), currentFY = null, fyStartMonth = 4) {
  const lower = (str || '').toLowerCase().replace(/'s\b/g, '').replace(/\s+/g, ' ').trim();
  if (!lower) return null;

  const fy = currentFY || getCurrentFinancialYear(refDate, fyStartMonth);

  if (lower === 'today') {
    return formatDate(refDate);
  }
  if (lower === 'day before yesterday') {
    const d = new Date(refDate.getFullYear(), refDate.getMonth(), refDate.getDate() - 2);
    return formatDate(d);
  }
  if (lower === 'yesterday' || lower === 'previous day' || lower === 'the previous day' || lower === 'day before') {
    const d = new Date(refDate.getFullYear(), refDate.getMonth(), refDate.getDate() - 1);
    return formatDate(d);
  }
  if (lower === 'tomorrow') {
    const d = new Date(refDate.getFullYear(), refDate.getMonth(), refDate.getDate() + 1);
    return formatDate(d);
  }

  const weekdayMatch = lower.match(new RegExp(`^(this|last|previous|next)\\s+(${WEEKDAY_PATTERN_PART})$`, 'i'));
  if (weekdayMatch) {
    const mod = weekdayMatch[1].toLowerCase();
    const targetDay = WEEKDAY_NAMES[weekdayMatch[2].toLowerCase()];
    if (targetDay !== undefined) {
      const refMonOffset = (refDate.getDay() + 6) % 7; // Mon=0 .. Sun=6
      const targetMonOffset = (targetDay + 6) % 7;
      const weekShift = (mod === 'last' || mod === 'previous') ? -7 : (mod === 'next' ? 7 : 0);
      const d = new Date(
        refDate.getFullYear(),
        refDate.getMonth(),
        refDate.getDate() - refMonOffset + weekShift + targetMonOffset
      );
      return formatDate(d);
    }
  }

  const monthBoundMatch = lower.match(/^(?:the\s+)?(start|beginning|end)\s+of\s+(?:the\s+)?(this|current|last|previous)\s+month$/i);
  if (monthBoundMatch) {
    const edge = monthBoundMatch[1].toLowerCase();
    const which = monthBoundMatch[2].toLowerCase();
    const monthOffset = (which === 'last' || which === 'previous') ? -1 : 0;
    const targetMonth = refDate.getMonth() + monthOffset;
    const d = edge === 'end'
      ? new Date(refDate.getFullYear(), targetMonth + 1, 0)
      : new Date(refDate.getFullYear(), targetMonth, 1);
    return formatDate(d);
  }

  const yearBoundMatch = lower.match(/^(?:the\s+)?(start|beginning|end)\s+of\s+(?:the\s+)?(this|current|last|previous)\s+(financial\s+year|calendar\s+year|fy|year)$/i);
  if (yearBoundMatch) {
    const edge = yearBoundMatch[1].toLowerCase();
    const which = yearBoundMatch[2].toLowerCase();
    const kind = yearBoundMatch[3].toLowerCase();
    const yearOffset = (which === 'last' || which === 'previous') ? -1 : 0;

    if (kind === 'calendar year') {
      const calY = refDate.getFullYear() + yearOffset;
      return edge === 'end' ? `${calY}-12-31` : `${calY}-01-01`;
    }

    const startY = fy.startYear + yearOffset;
    const refInTargetFy = new Date(startY, fyStartMonth - 1, 1);
    const targetFy = getCurrentFinancialYear(refInTargetFy, fyStartMonth);
    return edge === 'end' ? targetFy.endDate : targetFy.startDate;
  }

  return null;
}

function parseSingleDateToken(token, refDate = new Date(), currentFY = null, options = {}) {
  if (!token || typeof token !== 'string') return null;
  const str = token.trim().replace(/[:.,;!?]+$/, '').replace(/\s+/g, ' ').trim();
  if (!str) return null;

  const fyStartMonth = (options && typeof options === 'object' && options.fyStartMonth) || 4;
  const fy = currentFY || getCurrentFinancialYear(refDate, fyStartMonth);
  const dateConvention = extractDateConvention(options, null);

  // 0. Natural-language single date (today, yesterday, tomorrow, last monday, start of this month, etc.)
  const naturalSingle = resolveSingleNaturalDate(str, refDate, fy, fyStartMonth);
  if (naturalSingle) {
    return naturalSingle;
  }

  // 1. ISO / Year-first: YYYY-MM-DD or YYYY/MM/DD or YYYY.MM.DD
  const isoMatch = str.match(/^(\d{4})([-/.])(\d{1,2})\2(\d{1,2})$/);
  if (isoMatch) {
    const y = parseInt(isoMatch[1], 10);
    const m = parseInt(isoMatch[3], 10);
    const d = parseInt(isoMatch[4], 10);
    if (!isValidCalendarDate(y, m, d)) {
      return { isInvalidDate: true, raw: str, year: y, month: m, day: d };
    }
    return formatYMD(y, m, d);
  }

  // 2. Day-first Month-Name: 26-Nov-2026, 26 November 2026, 26 Nov 26, 1st June 2026, 26 Nov, 2026, 26-Nov
  const dMmmMatch = str.match(/^(\d{1,2})(?:st|nd|rd|th)?(?:\s*[./-]\s*|\s+)([a-zA-Z]+)(?:(?:,?\s+|\s*[./-]\s*)(\d{4}|\d{2}))?$/);
  if (dMmmMatch) {
    const d = parseInt(dMmmMatch[1], 10);
    const mStr = dMmmMatch[2].toLowerCase();
    const m = MONTH_NAMES[mStr];
    if (m) {
      let y;
      if (dMmmMatch[3]) {
        const rawY = dMmmMatch[3];
        y = rawY.length === 2 ? expandTwoDigitYear(parseInt(rawY, 10)) : parseInt(rawY, 10);
      } else {
        y = getYearForMonthInFY(m, fy.startYear, fy.endYear, fyStartMonth);
      }
      if (!isValidCalendarDate(y, m, d)) {
        return { isInvalidDate: true, raw: str, year: y, month: m, day: d };
      }
      return formatYMD(y, m, d);
    }
  }

  // 3. Month-first Month-Name: Nov 26, 2026, November 26, 2026, June 1, 2026, Nov-26-2026, Nov 26, 26, Nov 26
  const mDddMatch = str.match(/^([a-zA-Z]+)(?:\s*[./-]\s*|\s+)(\d{1,2})(?:st|nd|rd|th)?(?:(?:,?\s+|\s*[./-]\s*)(\d{4}|\d{2}))?$/);
  if (mDddMatch) {
    const mStr = mDddMatch[1].toLowerCase();
    const m = MONTH_NAMES[mStr];
    const d = parseInt(mDddMatch[2], 10);
    if (m) {
      let y;
      if (mDddMatch[3]) {
        const rawY = mDddMatch[3];
        y = rawY.length === 2 ? expandTwoDigitYear(parseInt(rawY, 10)) : parseInt(rawY, 10);
      } else {
        y = getYearForMonthInFY(m, fy.startYear, fy.endYear, fyStartMonth);
      }
      if (!isValidCalendarDate(y, m, d)) {
        return { isInvalidDate: true, raw: str, year: y, month: m, day: d };
      }
      return formatYMD(y, m, d);
    }
  }

  // 4. Numeric Day/Month with 2- or 4-digit year:
  //    DD-MM-YYYY, DD/MM/YYYY, DD.MM.YYYY, MM-DD-YYYY, MM/DD/YYYY, DD-MM-YY, etc.
  const numMatch = str.match(/^(\d{1,2})([-/.])(\d{1,2})\2(\d{4}|\d{2})$/);
  if (numMatch) {
    const p1 = parseInt(numMatch[1], 10);
    const p2 = parseInt(numMatch[3], 10);
    const rawY = numMatch[4];
    const y = rawY.length === 2 ? expandTwoDigitYear(parseInt(rawY, 10)) : parseInt(rawY, 10);

    if (p1 < 1 || p2 < 1 || (p1 > 12 && p2 > 12)) {
      return { isInvalidDate: true, raw: str, year: y, month: p2, day: p1 };
    }

    // Unambiguously DMY (p1 > 12, p2 <= 12)
    if (p1 > 12 && p2 <= 12) {
      if (!isValidCalendarDate(y, p2, p1)) {
        return { isInvalidDate: true, raw: str, year: y, month: p2, day: p1 };
      }
      return formatYMD(y, p2, p1);
    }

    // Unambiguously MDY (p2 > 12, p1 <= 12)
    if (p2 > 12 && p1 <= 12) {
      if (!isValidCalendarDate(y, p1, p2)) {
        return { isInvalidDate: true, raw: str, year: y, month: p1, day: p2 };
      }
      return formatYMD(y, p1, p2);
    }

    // Both p1 and p2 are 1..12
    if (p1 === p2) {
      if (!isValidCalendarDate(y, p2, p1)) {
        return { isInvalidDate: true, raw: str, year: y, month: p2, day: p1 };
      }
      return formatYMD(y, p2, p1);
    }

    // Genuinely ambiguous (e.g. 05/06/2026)
    if (dateConvention === 'DMY') {
      if (!isValidCalendarDate(y, p2, p1)) {
        return { isInvalidDate: true, raw: str, year: y, month: p2, day: p1 };
      }
      return formatYMD(y, p2, p1);
    }
    if (dateConvention === 'MDY') {
      if (!isValidCalendarDate(y, p1, p2)) {
        return { isInvalidDate: true, raw: str, year: y, month: p1, day: p2 };
      }
      return formatYMD(y, p1, p2);
    }

    // No reliable convention configured -> do not guess silently
    const dmyDate = formatYMD(y, p2, p1);
    const mdyDate = formatYMD(y, p1, p2);
    const amb = { isAmbiguousDate: true, raw: str, year: y, dmyDate, mdyDate };
    amb.clarificationMessage = formatAmbiguousDateMessage(amb);
    return amb;
  }

  return null;
}

// Reusable bounded token patterns (avoid swallowing invoice numbers like INV-26-11-26 or words after the date)
const SINGLE_DATE_EXPR_PART = [
  '\\d{4}[-/.]\\d{1,2}[-/.]\\d{1,2}',
  '\\d{1,2}[-/.]\\d{1,2}[-/.](?:\\d{4}|\\d{2})',
  `\\d{1,2}(?:st|nd|rd|th)?(?:\\s*[./-]\\s*|\\s+)${MONTH_PATTERN_PART}(?:(?:,?\\s+|\\s*[./-]\\s*)(?:\\d{4}|\\d{2}))?`,
  `${MONTH_PATTERN_PART}(?:\\s*[./-]\\s*|\\s+)\\d{1,2}(?:st|nd|rd|th)?(?:(?:,?\\s+|\\s*[./-]\\s*)(?:\\d{4}|\\d{2}))?`,
  `today|yesterday|tomorrow|(?:this|last|previous|next)\\s+${WEEKDAY_PATTERN_PART}`,
  `(?:the\\s+)?(?:start|beginning|end)\\s+of\\s+(?:the\\s+)?(?:this|current|last|previous)\\s+(?:financial\\s+year|calendar\\s+year|fy|month|year)`
].join('|');

const RANGE_ENDPOINT_PART = `(?:${SINGLE_DATE_EXPR_PART}|${MONTH_PATTERN_PART})`;
const LEFT_BOUND = '(?<![A-Za-z0-9/.\\-])';
const RIGHT_BOUND = '(?![A-Za-z0-9/\\-]|\\.\\d)';

function parseExplicitDateRange(text, refDate = new Date(), currentFY = null, options = {}) {
  if (!text || typeof text !== 'string') return null;

  const fyStartMonth = (options && typeof options === 'object' && options.fyStartMonth) || 4;
  const fy = currentFY || getCurrentFinancialYear(refDate, fyStartMonth);
  const fyName = fy.name;

  const patterns = [
    // 1. "between <X> and <Y>"
    new RegExp(`${LEFT_BOUND}between\\s+(${RANGE_ENDPOINT_PART})\\s+and\\s+(${RANGE_ENDPOINT_PART})${RIGHT_BOUND}`, 'i'),
    // 2. "from <X> to/till/until/through/thru/-/–/— <Y>"
    new RegExp(`${LEFT_BOUND}from\\s+(${RANGE_ENDPOINT_PART})\\s+(?:to|till|until|through|thru|–|—|-)\\s+(${RANGE_ENDPOINT_PART})${RIGHT_BOUND}`, 'i'),
    // 3. "<X> to/till/until/through/thru/–/— <Y>" (with spaces or dash variants)
    new RegExp(`${LEFT_BOUND}(${RANGE_ENDPOINT_PART})\\s*(?:\\b(?:to|till|until|through|thru)\\b|–|—)\\s*(${RANGE_ENDPOINT_PART})${RIGHT_BOUND}`, 'i'),
    // 4. "<X> - <Y>" (whitespace-padded hyphen between dates)
    new RegExp(`${LEFT_BOUND}(${SINGLE_DATE_EXPR_PART})\\s+-\\s+(${SINGLE_DATE_EXPR_PART})${RIGHT_BOUND}`, 'i'),
    // 5. "<X>-<Y>" (unspaced hyphen when endpoints use / or .)
    new RegExp(`${LEFT_BOUND}(\\d{1,2}[/.]\\d{1,2}[/.](?:\\d{4}|\\d{2}))-(\\d{1,2}[/.]\\d{1,2}[/.](?:\\d{4}|\\d{2}))${RIGHT_BOUND}`, 'i')
  ];

  let rawFrom = null;
  let rawTo = null;
  let matchedFullPhrase = null;

  for (const pat of patterns) {
    const match = text.match(pat);
    if (match) {
      rawFrom = match[1].trim();
      rawTo = match[2].trim();
      matchedFullPhrase = match[0];
      break;
    }
  }

  // Fallback for broken/unparseable explicit "from X to Y" / "between X and Y" ranges (e.g. "from 01-JUN-2026 to notADate")
  if (!rawFrom || !rawTo) {
    const fallbackBrokenPatterns = [
      /\bbetween\s+([a-zA-Z0-9\/\-.,\s]+?)\s+and\s+([a-zA-Z0-9\/\-.,\s]+?)(?:$|[:.,;!?]+(?:\s+|$)|(?:\s+[:.,;!?]*)(?:for|as\s+of|with|by)\b)/i,
      /\bfrom\s+([a-zA-Z0-9\/\-.,\s]+?)\s+(?:to|till|until|through|thru|\s+-\s+)\s+([a-zA-Z0-9\/\-.,\s]+?)(?:$|[:.,;!?]+(?:\s+|$)|(?:\s+[:.,;!?]*)(?:for|as\s+of|with|by)\b)/i
    ];
    for (const pat of fallbackBrokenPatterns) {
      const m = text.match(pat);
      if (m) {
        const candFrom = m[1].trim().replace(/[:.,;!?]+$/, '').trim();
        const candTo = m[2].trim().replace(/[:.,;!?]+$/, '').trim();
        if (/\b(lakhs?|lacs?|crores?|cr|thousands?|₹|rs\.?|inr)\b/i.test(candFrom) || /\b(lakhs?|lacs?|crores?|cr|thousands?|₹|rs\.?|inr)\b/i.test(candTo)) {
          return null;
        }
        const pFrom = parseSingleDateToken(candFrom, refDate, fy, options);
        const pTo = parseSingleDateToken(candTo, refDate, fy, options);
        if (pFrom?.isInvalidDate) {
          return {
            needsClarification: true,
            hasError: true,
            clarificationMessage: formatInvalidDateMessage(pFrom),
            errorReply: formatInvalidDateMessage(pFrom)
          };
        }
        if (pTo?.isInvalidDate) {
          return {
            needsClarification: true,
            hasError: true,
            clarificationMessage: formatInvalidDateMessage(pTo),
            errorReply: formatInvalidDateMessage(pTo)
          };
        }
        if (pFrom || pTo) {
          return {
            needsClarification: true,
            hasError: true,
            clarificationMessage: "Could not parse date range. Try: from 01-Jun-2026 to 31-Oct-2026.",
            errorReply: "Could not parse date range. Try: from 01-Jun-2026 to 31-Oct-2026."
          };
        }
      }
    }
    return null;
  }

  // Clean trailing punctuation (: . , ; ? !)
  rawFrom = rawFrom.replace(/[:.,;!?]+$/, '').trim();
  rawTo = rawTo.replace(/[:.,;!?]+$/, '').trim();

  // Ignore if this is clearly an amount range: e.g. "between 1 lakh and 5 lakh"
  if (/\b(lakhs?|lacs?|crores?|cr|thousands?|₹|rs\.?|inr)\b/i.test(rawFrom) || /\b(lakhs?|lacs?|crores?|cr|thousands?|₹|rs\.?|inr)\b/i.test(rawTo)) {
    return null;
  }

  // Case A: Pure Month-to-Month Range: e.g. "June to October" / "from June to October" (current financial year)
  const m1 = MONTH_NAMES[rawFrom.toLowerCase()];
  const m2 = MONTH_NAMES[rawTo.toLowerCase()];
  if (m1 && m2) {
    const y1 = getYearForMonthInFY(m1, fy.startYear, fy.endYear, fyStartMonth);
    const y2 = getYearForMonthInFY(m2, fy.startYear, fy.endYear, fyStartMonth);
    const firstDay = new Date(y1, m1 - 1, 1);
    const lastDay = new Date(y2, m2, 0);
    const fromStr = formatDate(firstDay);
    const toStr = formatDate(lastDay);

    if (fromStr > toStr) {
      return {
        needsClarification: true,
        clarificationMessage: `The start month (${rawFrom}) cannot be after the end month (${rawTo}). Please specify a valid date range.`
      };
    }
    return {
      fromDate: fromStr,
      toDate: toStr,
      financialYear: fyName,
      isAssumed: false,
      periodLabel: `from ${formatDisplayDate(fromStr)} to ${formatDisplayDate(toStr)}`,
      formattedSpan: `${formatDisplayDate(fromStr)} to ${formatDisplayDate(toStr)}`,
      matchedPhrase: matchedFullPhrase
    };
  }

  // Case B: Specific Dates
  const parsedFrom = parseSingleDateToken(rawFrom, refDate, fy, options);
  const parsedTo = parseSingleDateToken(rawTo, refDate, fy, options);

  if (parsedFrom?.isAmbiguousDate) {
    return {
      needsClarification: true,
      hasError: true,
      isAmbiguous: true,
      clarificationMessage: parsedFrom.clarificationMessage,
      errorReply: parsedFrom.clarificationMessage
    };
  }
  if (parsedTo?.isAmbiguousDate) {
    return {
      needsClarification: true,
      hasError: true,
      isAmbiguous: true,
      clarificationMessage: parsedTo.clarificationMessage,
      errorReply: parsedTo.clarificationMessage
    };
  }
  if (parsedFrom?.isInvalidDate) {
    return {
      needsClarification: true,
      hasError: true,
      clarificationMessage: formatInvalidDateMessage(parsedFrom),
      errorReply: formatInvalidDateMessage(parsedFrom)
    };
  }
  if (parsedTo?.isInvalidDate) {
    return {
      needsClarification: true,
      hasError: true,
      clarificationMessage: formatInvalidDateMessage(parsedTo),
      errorReply: formatInvalidDateMessage(parsedTo)
    };
  }

  if (typeof parsedFrom === 'string' && typeof parsedTo === 'string') {
    if (parsedFrom > parsedTo) {
      return {
        needsClarification: true,
        hasError: true,
        clarificationMessage: `The start date (${formatDisplayDate(parsedFrom)}) cannot be after the end date (${formatDisplayDate(parsedTo)}). Please specify a valid date range.`,
        errorReply: `The start date (${formatDisplayDate(parsedFrom)}) cannot be after the end date (${formatDisplayDate(parsedTo)}). Please specify a valid date range.`
      };
    }
    return {
      fromDate: parsedFrom,
      toDate: parsedTo,
      financialYear: fyName,
      isAssumed: false,
      periodLabel: `from ${formatDisplayDate(parsedFrom)} to ${formatDisplayDate(parsedTo)}`,
      formattedSpan: `${formatDisplayDate(parsedFrom)} to ${formatDisplayDate(parsedTo)}`,
      matchedPhrase: matchedFullPhrase
    };
  }

  // If one date parsed and the other failed, or both failed in an explicit "from ... to ..." phrase
  if (parsedFrom || parsedTo || /\b(from|between)\b/i.test(text)) {
    return {
      needsClarification: true,
      hasError: true,
      clarificationMessage: "Could not parse date range. Try: from 01-Jun-2026 to 31-Oct-2026.",
      errorReply: "Could not parse date range. Try: from 01-Jun-2026 to 31-Oct-2026."
    };
  }

  return null;
}

/**
 * Find and parse a single explicit date token (numeric or month-name) in free text.
 * Guards against invoice/order numbers (INV-26-11-26), IP addresses, and amounts.
 */
function extractSingleExplicitDate(text, refDate = new Date(), currentFY = null, options = {}) {
  if (!text || typeof text !== 'string') return null;

  const fyStartMonth = (options && typeof options === 'object' && options.fyStartMonth) || 4;
  const fy = currentFY || getCurrentFinancialYear(refDate, fyStartMonth);

  const singleDateCandidates = [
    // ISO / Year-first
    new RegExp(`${LEFT_BOUND}(\\d{4}[-/.]\\d{1,2}[-/.]\\d{1,2})${RIGHT_BOUND}`),
    // Numeric DD-MM-YYYY / MM-DD-YYYY / DD/MM/YYYY / DD.MM.YYYY / DD-MM-YY
    new RegExp(`${LEFT_BOUND}(\\d{1,2}[-/.]\\d{1,2}[-/.](?:\\d{4}|\\d{2}))${RIGHT_BOUND}`),
    // Day-first Month-Name with year or separator (e.g. 26-Nov-2026, 26 November 2026, 26 Nov 26, 1st June 2026)
    new RegExp(`${LEFT_BOUND}(\\d{1,2}(?:st|nd|rd|th)?(?:\\s*[./-]\\s*|\\s+)${MONTH_PATTERN_PART}(?:,?\\s+|\\s*[./-]\\s*)(?:\\d{4}|\\d{2}))${RIGHT_BOUND}`, 'i'),
    // Month-first Month-Name with year (e.g. Nov 26, 2026, November 26, 2026, Nov 26 26)
    new RegExp(`${LEFT_BOUND}(${MONTH_PATTERN_PART}(?:\\s*[./-]\\s*|\\s+)\\d{1,2}(?:st|nd|rd|th)?(?:,?\\s+|\\s*[./-]\\s*)(?:\\d{4}|\\d{2}))${RIGHT_BOUND}`, 'i'),
    // Day-first Month-Name without year (e.g. 26-Nov, 26th Nov, 26 November — avoid matching lowercase "10 may")
    new RegExp(`${LEFT_BOUND}(\\d{1,2}(?:st|nd|rd|th)?\\s*[./-]\\s*${MONTH_PATTERN_PART}|\\d{1,2}(?:st|nd|rd|th)\\s+${MONTH_PATTERN_PART}|\\d{1,2}\\s+(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|May|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?))${RIGHT_BOUND}`, 'i'),
    // Month-first Month-Name without year (e.g. Nov 26, November 26 — avoid matching lowercase "may 10" unless capitalized or ordinal)
    new RegExp(`${LEFT_BOUND}(?:(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|May|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)(?:\\s*[./-]\\s*|\\s+)\\d{1,2}(?:st|nd|rd|th)?)${RIGHT_BOUND}`, 'i')
  ];

  for (let i = 0; i < singleDateCandidates.length; i++) {
    const pat = singleDateCandidates[i];
    const match = text.match(pat);
    if (!match) continue;
    const matchedStr = (match[1] || match[0]).trim();

    // Extra guard for un-yeared "10 may" / "may 10" when "may" is lowercase English modal verb
    if (i >= 4 && /\bmay\b/.test(matchedStr) && !/[./-]|(?:st|nd|rd|th)\b/i.test(matchedStr)) {
      continue;
    }

    const parsed = parseSingleDateToken(matchedStr, refDate, fy, options);
    if (!parsed) continue;

    if (parsed.isAmbiguousDate) {
      return {
        hasError: true,
        isAmbiguous: true,
        needsClarification: true,
        clarificationMessage: parsed.clarificationMessage,
        errorReply: parsed.clarificationMessage,
        matchedPhrase: matchedStr
      };
    }

    if (parsed.isInvalidDate) {
      const msg = formatInvalidDateMessage(parsed);
      return {
        hasError: true,
        needsClarification: true,
        clarificationMessage: msg,
        errorReply: msg,
        matchedPhrase: matchedStr
      };
    }

    if (typeof parsed === 'string') {
      const disp = formatDisplayDate(parsed);
      return {
        dateRange: {
          fromDate: parsed,
          toDate: parsed,
          financialYear: fy.name,
          isAssumed: false,
          isSingleDate: true,
          periodLabel: `for ${disp}`,
          formattedSpan: disp,
          matchedPhrase: matchedStr
        },
        matchedPhrase: matchedStr
      };
    }
  }

  return null;
}

/**
 * Resolve multi-word natural-language date expressions that are safe to extract upfront
 * or resolve in resolveDates.
 */
function resolveNaturalPhraseInText(text, refDate, currentFY, fyStartMonth, includeCoreRelative = true) {
  const lower = (text || '').toLowerCase();

  // Core relative expressions (resolved in resolveDates; kept intact by extractAndRemoveDateRange when includeCoreRelative=false)
  if (includeCoreRelative) {
    if (/\btoday(?:'?s)?\b/.test(lower)) {
      const todayStr = formatDate(refDate);
      const disp = formatDisplayDate(todayStr);
      return {
        matchedPhrase: text.match(/\btoday(?:'?s)?\b/i)[0],
        dateRange: {
          fromDate: todayStr,
          toDate: todayStr,
          financialYear: currentFY.name,
          isAssumed: false,
          periodLabel: `for today (${disp})`,
          formattedSpan: disp
        }
      };
    }
    if (/\bday\s+before\s+yesterday\b/.test(lower)) {
      const dby = new Date(refDate.getFullYear(), refDate.getMonth(), refDate.getDate() - 2);
      const dbyStr = formatDate(dby);
      const disp = formatDisplayDate(dbyStr);
      return {
        matchedPhrase: text.match(/\bday\s+before\s+yesterday\b/i)[0],
        dateRange: {
          fromDate: dbyStr,
          toDate: dbyStr,
          financialYear: currentFY.name,
          isAssumed: false,
          periodLabel: `for ${disp}`,
          formattedSpan: disp
        }
      };
    }
    if (/\byesterday(?:'s)?\b/.test(lower)) {
      const yest = new Date(refDate.getFullYear(), refDate.getMonth(), refDate.getDate() - 1);
      const yestStr = formatDate(yest);
      const disp = formatDisplayDate(yestStr);
      return {
        matchedPhrase: text.match(/\byesterday(?:'s)?\b/i)[0],
        dateRange: {
          fromDate: yestStr,
          toDate: yestStr,
          financialYear: currentFY.name,
          isAssumed: false,
          periodLabel: `for yesterday (${disp})`,
          formattedSpan: disp
        }
      };
    }
    if (/\b(?:the\s+)?(?:previous\s+day|day\s+before)\b/.test(lower)) {
      const yest = new Date(refDate.getFullYear(), refDate.getMonth(), refDate.getDate() - 1);
      const yestStr = formatDate(yest);
      const disp = formatDisplayDate(yestStr);
      return {
        matchedPhrase: text.match(/\b(?:the\s+)?(?:previous\s+day|day\s+before)\b/i)[0],
        dateRange: {
          fromDate: yestStr,
          toDate: yestStr,
          financialYear: currentFY.name,
          isAssumed: false,
          periodLabel: `for ${disp}`,
          formattedSpan: disp
        }
      };
    }
  }

  // Start / beginning / end of month or year (check BEFORE bare "this month" / "this year")
  const monthBoundRx = /\b(?:the\s+)?(start|beginning|end)\s+of\s+(?:the\s+)?(this|current|last|previous)\s+month\b/i;
  const monthBoundMatch = text.match(monthBoundRx);
  if (monthBoundMatch) {
    const resolved = resolveSingleNaturalDate(monthBoundMatch[0], refDate, currentFY, fyStartMonth);
    if (resolved) {
      const disp = formatDisplayDate(resolved);
      return {
        matchedPhrase: monthBoundMatch[0],
        dateRange: {
          fromDate: resolved,
          toDate: resolved,
          financialYear: currentFY.name,
          isAssumed: false,
          isSingleDate: true,
          periodLabel: `for ${monthBoundMatch[0].toLowerCase()} (${disp})`,
          formattedSpan: disp
        }
      };
    }
  }

  const yearBoundRx = /\b(?:the\s+)?(start|beginning|end)\s+of\s+(?:the\s+)?(this|current|last|previous)\s+(financial\s+year|calendar\s+year|fy|year)\b/i;
  const yearBoundMatch = text.match(yearBoundRx);
  if (yearBoundMatch) {
    const resolved = resolveSingleNaturalDate(yearBoundMatch[0], refDate, currentFY, fyStartMonth);
    if (resolved) {
      const disp = formatDisplayDate(resolved);
      return {
        matchedPhrase: yearBoundMatch[0],
        dateRange: {
          fromDate: resolved,
          toDate: resolved,
          financialYear: currentFY.name,
          isAssumed: false,
          isSingleDate: true,
          periodLabel: `for ${yearBoundMatch[0].toLowerCase()} (${disp})`,
          formattedSpan: disp
        }
      };
    }
  }

  // Tomorrow
  const tomorrowMatch = text.match(/\btomorrow\b/i);
  if (tomorrowMatch) {
    const tomStr = resolveSingleNaturalDate('tomorrow', refDate, currentFY, fyStartMonth);
    const disp = formatDisplayDate(tomStr);
    return {
      matchedPhrase: tomorrowMatch[0],
      dateRange: {
        fromDate: tomStr,
        toDate: tomStr,
        financialYear: currentFY.name,
        isAssumed: false,
        isSingleDate: true,
        periodLabel: `for tomorrow (${disp})`,
        formattedSpan: disp
      }
    };
  }

  // Last/this/previous/next <weekday>
  const weekdayRx = new RegExp(`\\b(this|last|previous|next)\\s+(${WEEKDAY_PATTERN_PART})\\b`, 'i');
  const weekdayMatch = text.match(weekdayRx);
  if (weekdayMatch) {
    const dayStr = resolveSingleNaturalDate(weekdayMatch[0], refDate, currentFY, fyStartMonth);
    if (dayStr) {
      const disp = formatDisplayDate(dayStr);
      return {
        matchedPhrase: weekdayMatch[0],
        dateRange: {
          fromDate: dayStr,
          toDate: dayStr,
          financialYear: currentFY.name,
          isAssumed: false,
          isSingleDate: true,
          periodLabel: `for ${weekdayMatch[0].toLowerCase()} (${disp})`,
          formattedSpan: disp
        }
      };
    }
  }

  // "previous month" (exact phrase; "last month" is preserved for snapshot compatibility when includeCoreRelative=false)
  const prevMonthMatch = text.match(/\bprevious\s+month\b/i);
  if (prevMonthMatch) {
    const year = refDate.getFullYear();
    const month = refDate.getMonth() - 1;
    const from = formatDate(new Date(year, month, 1));
    const to = formatDate(new Date(year, month + 1, 0));
    return {
      matchedPhrase: prevMonthMatch[0],
      dateRange: {
        fromDate: from,
        toDate: to,
        financialYear: currentFY.name,
        isAssumed: false,
        periodLabel: `for previous month (${formatDisplayDate(from)} to ${formatDisplayDate(to)})`,
        formattedSpan: `${formatDisplayDate(from)} to ${formatDisplayDate(to)}`
      }
    };
  }

  return null;
}

/**
 * Strips matched date phrase cleanly from query text without leaving dangling prepositions.
 */
function stripMatchedDatePhrase(text, phrase) {
  if (!phrase) return text;
  const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  let clean = text
    .replace(new RegExp(`(?:\\b(?:on|dated)\\s+)?${escaped}`, 'i'), ' ')
    .replace(/\s+/g, ' ')
    .replace(/[:.,;!?]+$/, '')
    .trim();
  clean = clean.replace(/\s+\b(?:for|on|dated|as\s+of|at)$/i, '').trim();
  return clean;
}

/**
 * Extracts and removes a date range or single date phrase from natural text BEFORE entity extraction.
 * Guarantees that entity extraction only sees the entity name/code.
 */
function extractAndRemoveDateRange(rawText, refDate = new Date(), fyStartMonth = 4, options = {}) {
  if (!rawText || typeof rawText !== 'string') {
    return { cleanText: rawText || '', dateRange: null };
  }

  const currentFY = getCurrentFinancialYear(refDate, fyStartMonth);
  const text = rawText.trim();
  const opts = (options && typeof options === 'object') ? { ...options, fyStartMonth } : { fyStartMonth };

  // 1. Check relative date phrases
  const relPatterns = [
    {
      regex: /\b(?:for\s+)?(?:the\s+)?last\s+30\s+days\b/i,
      handler: () => {
        const d = new Date(refDate);
        d.setDate(d.getDate() - 30);
        const from = formatDate(d);
        const to = formatDate(refDate);
        return {
          fromDate: from,
          toDate: to,
          financialYear: currentFY.name,
          isAssumed: false,
          periodLabel: `for last 30 days (${formatDisplayDate(from)} to ${formatDisplayDate(to)})`,
          formattedSpan: `${formatDisplayDate(from)} to ${formatDisplayDate(to)}`
        };
      }
    },
    {
      regex: /\b(?:for\s+)?(?:the\s+)?last\s+3\s+months\b/i,
      handler: () => {
        const d = new Date(refDate);
        d.setMonth(d.getMonth() - 3);
        const from = formatDate(d);
        const to = formatDate(refDate);
        return {
          fromDate: from,
          toDate: to,
          financialYear: currentFY.name,
          isAssumed: false,
          periodLabel: `for last 3 months (${formatDisplayDate(from)} to ${formatDisplayDate(to)})`,
          formattedSpan: `${formatDisplayDate(from)} to ${formatDisplayDate(to)}`
        };
      }
    },
    {
      regex: /\b(?:till|to|up\s+to)\s+(?:date|today)\b/i,
      handler: () => {
        const to = formatDate(refDate);
        return {
          isTillDate: true,
          fromDate: currentFY.startDate,
          toDate: to,
          financialYear: currentFY.name,
          isAssumed: false,
          periodLabel: 'till date',
          formattedSpan: `till ${formatDisplayDate(to)}`
        };
      }
    },
    {
      regex: /\b(?:for\s+)?(?:in\s+)?this\s+quarter\b/i,
      handler: () => {
        const m = refDate.getMonth() + 1;
        const y = refDate.getFullYear();
        let qStartMonth, qEndMonth, qYear;
        if (m >= 4 && m <= 6) { qStartMonth = 4; qEndMonth = 6; qYear = y; }
        else if (m >= 7 && m <= 9) { qStartMonth = 7; qEndMonth = 9; qYear = y; }
        else if (m >= 10 && m <= 12) { qStartMonth = 10; qEndMonth = 12; qYear = y; }
        else { qStartMonth = 1; qEndMonth = 3; qYear = y; }
        const firstDay = new Date(qYear, qStartMonth - 1, 1);
        const lastDay = new Date(qYear, qEndMonth, 0);
        const from = formatDate(firstDay);
        const to = formatDate(lastDay);
        return {
          fromDate: from,
          toDate: to,
          financialYear: currentFY.name,
          isAssumed: false,
          periodLabel: `for this quarter (${formatDisplayDate(from)} to ${formatDisplayDate(to)})`,
          formattedSpan: `${formatDisplayDate(from)} to ${formatDisplayDate(to)}`
        };
      }
    }
  ];

  for (const rel of relPatterns) {
    const match = text.match(rel.regex);
    if (match) {
      const clean = text.replace(match[0], ' ').replace(/\s+/g, ' ').trim();
      return {
        cleanText: clean,
        dateRange: rel.handler(),
        matchedPhrase: match[0]
      };
    }
  }

  // 2. Explicit date range (checked before single natural dates so "from start of this month to today" parses as a range)
  const explicit = parseExplicitDateRange(text, refDate, currentFY, opts);
  if (explicit) {
    if (explicit.hasError) {
      return {
        cleanText: text,
        hasError: true,
        isAmbiguous: Boolean(explicit.isAmbiguous),
        needsClarification: Boolean(explicit.needsClarification),
        errorReply: explicit.errorReply || explicit.clarificationMessage
      };
    }
    const phrase = explicit.matchedPhrase;
    const clean = stripMatchedDatePhrase(text, phrase);
    return {
      cleanText: clean,
      dateRange: explicit,
      matchedPhrase: phrase
    };
  }

  // 3. Natural-language dates (tomorrow, last/this weekday, previous month, start/end of month/year)
  const nat = resolveNaturalPhraseInText(text, refDate, currentFY, fyStartMonth, false);
  if (nat) {
    const clean = stripMatchedDatePhrase(text, nat.matchedPhrase);
    return {
      cleanText: clean,
      dateRange: nat.dateRange,
      matchedPhrase: nat.matchedPhrase
    };
  }

  // 4. Single explicit date (numeric or month-name) -> normalized into a one-day range
  const singleExplicit = extractSingleExplicitDate(text, refDate, currentFY, opts);
  if (singleExplicit) {
    if (singleExplicit.hasError) {
      return {
        cleanText: text,
        hasError: true,
        isAmbiguous: Boolean(singleExplicit.isAmbiguous),
        needsClarification: Boolean(singleExplicit.needsClarification),
        errorReply: singleExplicit.errorReply || singleExplicit.clarificationMessage
      };
    }
    const clean = stripMatchedDatePhrase(text, singleExplicit.matchedPhrase);
    return {
      cleanText: clean,
      dateRange: singleExplicit.dateRange,
      matchedPhrase: singleExplicit.matchedPhrase
    };
  }

  // 5. Fallback: check if text contains residual unparsed date-like patterns (excluding doc codes like INV-26-11-26)
  const dateLikePattern = new RegExp(
    `${LEFT_BOUND}\\d{1,2}[-/.]\\d{1,2}[-/.]\\d{2,4}${RIGHT_BOUND}|` +
    `${LEFT_BOUND}\\d{4}[-/.]\\d{1,2}[-/.]\\d{1,2}${RIGHT_BOUND}|` +
    `${LEFT_BOUND}\\d{1,2}(?:st|nd|rd|th)?\\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*${RIGHT_BOUND}`,
    'i'
  );
  if (dateLikePattern.test(text)) {
    return {
      cleanText: text,
      hasError: true,
      errorReply: "I couldn't read that date range. Try: from 01-Jun-2026 to 31-Oct-2026."
    };
  }

  return { cleanText: text, dateRange: null };
}

function levenshteinDistance(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const matrix = [];
  for (let i = 0; i <= b.length; i++) matrix[i] = [i];
  for (let j = 0; j <= a.length; j++) matrix[0][j] = j;
  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }
  return matrix[b.length][a.length];
}

const CANONICAL_PERIOD_TARGETS = [
  { target: 'as of today', words: 3 },
  { target: 'this quarter', words: 2 },
  { target: 'last quarter', words: 2 },
  { target: 'this month', words: 2 },
  { target: 'last month', words: 2 },
  { target: 'this year', words: 2 },
  { target: 'last year', words: 2 },
  { target: 'yesterday', words: 1 },
  { target: 'today', words: 1 }
];

function fuzzyNormalizePeriodWords(rawText) {
  if (!rawText || typeof rawText !== 'string') return rawText;
  let text = rawText.toLowerCase();

  for (const { target, words } of CANONICAL_PERIOD_TARGETS) {
    if (text.includes(target)) continue;
    const tokens = text.split(/\s+/);
    // Multi-token window check
    for (let i = 0; i <= tokens.length - words; i++) {
      const ngram = tokens.slice(i, i + words).join(' ');
      if (levenshteinDistance(ngram, target) <= 1) {
        text = text.replace(ngram, target);
        break;
      }
    }
    // Single-token run-together check (e.g. "astmonth" -> "last month")
    const targetNoSpace = target.replace(/\s+/g, '');
    for (let i = 0; i < tokens.length; i++) {
      if (levenshteinDistance(tokens[i], targetNoSpace) <= 1) {
        text = text.replace(tokens[i], target);
        break;
      }
    }
  }
  return text;
}

/**
 * Resolve relative or natural language date expressions into fromDate and toDate.
 */
function resolveDates(rawText = '', extractedFromDate = null, extractedToDate = null, refDate = new Date(), defaultScope = 'month', fyStartMonth = 4, options = {}) {
  const normalizedText = fuzzyNormalizePeriodWords(rawText || '');
  const text = normalizedText.toLowerCase().trim();
  const currentFY = getCurrentFinancialYear(refDate, fyStartMonth);
  const opts = (options && typeof options === 'object') ? { ...options, fyStartMonth } : { fyStartMonth };

  // If explicit YYYY-MM-DD dates were already provided and valid
  if (extractedFromDate && extractedToDate && /^\d{4}-\d{2}-\d{2}$/.test(extractedFromDate) && /^\d{4}-\d{2}-\d{2}$/.test(extractedToDate)) {
    const [fy1, fm1, fd1] = extractedFromDate.split('-').map(Number);
    const [fy2, fm2, fd2] = extractedToDate.split('-').map(Number);
    if (isValidCalendarDate(fy1, fm1, fd1) && isValidCalendarDate(fy2, fm2, fd2) && extractedFromDate <= extractedToDate) {
      if (extractedFromDate === extractedToDate) {
        const disp = formatDisplayDate(extractedFromDate);
        return {
          fromDate: extractedFromDate,
          toDate: extractedToDate,
          financialYear: currentFY.name,
          isAssumed: false,
          isSingleDate: true,
          periodLabel: `for ${disp}`,
          formattedSpan: disp
        };
      }
      return {
        fromDate: extractedFromDate,
        toDate: extractedToDate,
        financialYear: currentFY.name,
        isAssumed: false,
        periodLabel: `from ${formatDisplayDate(extractedFromDate)} to ${formatDisplayDate(extractedToDate)}`,
        formattedSpan: `${formatDisplayDate(extractedFromDate)} to ${formatDisplayDate(extractedToDate)}`
      };
    }
  }

  // 0. "As of today" / "as of date" / "till date" / "up to today"
  if (/\b(?:as\s+of|till|to|up\s+to)\s+(?:today|date)\b/i.test(text)) {
    const todayStr = formatDate(refDate);
    const disp = formatDisplayDate(todayStr);
    return {
      isTillDate: true,
      fromDate: currentFY.startDate,
      toDate: todayStr,
      financialYear: currentFY.name,
      isAssumed: false,
      periodLabel: `as of ${disp} (${formatDisplayDate(currentFY.startDate)} to ${disp})`,
      formattedSpan: `${formatDisplayDate(currentFY.startDate)} to ${disp}`
    };
  }

  // 0b. "As of <date>"
  const asOfMatch = (rawText || text).match(/\bas\s+of\s+([a-zA-Z0-9\/\-.,\s]+?)(?:$|[:.;!?]+(?:\s+|$)|(?:\s+[:.,;!?]*)(?:for|with|by)\b)/i);
  if (asOfMatch) {
    const parsed = parseSingleDateToken(asOfMatch[1], refDate, currentFY, opts);
    if (parsed?.isAmbiguousDate) {
      return {
        needsClarification: true,
        hasError: true,
        isAmbiguous: true,
        clarificationMessage: parsed.clarificationMessage,
        errorReply: parsed.clarificationMessage
      };
    }
    if (parsed?.isInvalidDate) {
      const msg = formatInvalidDateMessage(parsed);
      return {
        needsClarification: true,
        hasError: true,
        clarificationMessage: msg,
        errorReply: msg
      };
    }
    if (typeof parsed === 'string') {
      const disp = formatDisplayDate(parsed);
      return {
        isTillDate: true,
        fromDate: currentFY.startDate,
        toDate: parsed,
        financialYear: currentFY.name,
        isAssumed: false,
        periodLabel: `as of ${disp} (${formatDisplayDate(currentFY.startDate)} to ${disp})`,
        formattedSpan: `${formatDisplayDate(currentFY.startDate)} to ${disp}`
      };
    }
  }

  // Explicit date range check FIRST (so "from start of this month to today" or "June 1, 2026 to October 31, 2026" is handled as a range)
  const explicitRange = parseExplicitDateRange(rawText || text, refDate, currentFY, opts);
  if (explicitRange) {
    return explicitRange;
  }

  // 1. "Today" (including "today's" and "todays")
  if (/\btoday(?:'?s)?\b/.test(text)) {
    const todayStr = formatDate(refDate);
    const disp = formatDisplayDate(todayStr);
    return {
      fromDate: todayStr,
      toDate: todayStr,
      financialYear: currentFY.name,
      isAssumed: false,
      periodLabel: `for today (${disp})`,
      formattedSpan: disp
    };
  }

  // 2. "Yesterday"
  if (/\byesterday\b/.test(text)) {
    const yest = new Date(refDate);
    yest.setDate(yest.getDate() - 1);
    const yestStr = formatDate(yest);
    const disp = formatDisplayDate(yestStr);
    return {
      fromDate: yestStr,
      toDate: yestStr,
      financialYear: currentFY.name,
      isAssumed: false,
      periodLabel: `for yesterday (${disp})`,
      formattedSpan: disp
    };
  }

  // 2b. Extended natural-language single dates and boundaries
  //     (tomorrow, last/this weekday, start/end of this/last month/year, previous month)
  //     Must run BEFORE "this year" / "this month" so "start of this month" isn't swallowed as "this month".
  const naturalPhrase = resolveNaturalPhraseInText(rawText || text, refDate, currentFY, fyStartMonth, false);
  if (naturalPhrase) {
    return naturalPhrase.dateRange;
  }

  // 3. "This week"
  if (/\bthis\s+week\b/.test(text)) {
    const curr = new Date(refDate);
    const first = curr.getDate() - curr.getDay() + (curr.getDay() === 0 ? -6 : 1); // Monday
    const firstDay = new Date(curr.setDate(first));
    const from = formatDate(firstDay);
    const to = formatDate(refDate);
    return {
      fromDate: from,
      toDate: to,
      financialYear: currentFY.name,
      isAssumed: false,
      periodLabel: `for this week (${formatDisplayDate(from)} to ${formatDisplayDate(to)})`,
      formattedSpan: `${formatDisplayDate(from)} to ${formatDisplayDate(to)}`
    };
  }

  // 4. "Last week" / "Previous week"
  if (/\b(last|previous)\s+week\b/.test(text)) {
    const curr = new Date(refDate);
    const first = curr.getDate() - curr.getDay() - 6;
    const last = first + 6;
    const firstDay = new Date(curr.setDate(first));
    const lastDay = new Date(curr.setDate(last));
    const from = formatDate(firstDay);
    const to = formatDate(lastDay);
    return {
      fromDate: from,
      toDate: to,
      financialYear: currentFY.name,
      isAssumed: false,
      periodLabel: `for last week (${formatDisplayDate(from)} to ${formatDisplayDate(to)})`,
      formattedSpan: `${formatDisplayDate(from)} to ${formatDisplayDate(to)}`
    };
  }

  // 5. "This calendar year" / "current calendar year"
  if (/\b(this|current)\s+calendar\s+year\b/.test(text)) {
    const calYear = refDate.getFullYear();
    const from = `${calYear}-01-01`;
    const to = `${calYear}-12-31`;
    return {
      fromDate: from,
      toDate: to,
      financialYear: currentFY.name,
      isAssumed: false,
      periodLabel: `for this calendar year (${formatDisplayDate(from)} to ${formatDisplayDate(to)})`,
      formattedSpan: `${formatDisplayDate(from)} to ${formatDisplayDate(to)}`
    };
  }

  // 6. "Last calendar year" / "previous calendar year"
  if (/\b(last|previous)\s+calendar\s+year\b/.test(text)) {
    const calYear = refDate.getFullYear() - 1;
    const from = `${calYear}-01-01`;
    const to = `${calYear}-12-31`;
    return {
      fromDate: from,
      toDate: to,
      financialYear: currentFY.name,
      isAssumed: false,
      periodLabel: `for last calendar year (${formatDisplayDate(from)} to ${formatDisplayDate(to)})`,
      formattedSpan: `${formatDisplayDate(from)} to ${formatDisplayDate(to)}`
    };
  }

  // 7. "This financial year" / "this year" / "current fy" / "current year"
  if (/\b(this|current)\s+(financial\s+year|fy)\b/.test(text) || /\b(this|current)\s+year\b/.test(text)) {
    const from = currentFY.startDate;
    const to = currentFY.endDate;
    return {
      fromDate: from,
      toDate: to,
      financialYear: currentFY.name,
      isAssumed: false,
      periodLabel: `for this financial year (${formatDisplayDate(from)} to ${formatDisplayDate(to)})`,
      formattedSpan: `${formatDisplayDate(from)} to ${formatDisplayDate(to)}`
    };
  }

  // 8. "Last financial year" / "previous financial year" / "last year" / "last fy"
  if (/\b(last|previous)\s+(financial\s+year|fy|year)\b/.test(text)) {
    const prevStartYear = currentFY.startYear - 1;
    const prevEndYear = currentFY.startYear;
    const from = `${prevStartYear}-04-01`;
    const to = `${prevEndYear}-03-31`;
    return {
      fromDate: from,
      toDate: to,
      financialYear: `${prevStartYear}-${prevEndYear}`,
      isAssumed: false,
      periodLabel: `for last financial year (${formatDisplayDate(from)} to ${formatDisplayDate(to)})`,
      formattedSpan: `${formatDisplayDate(from)} to ${formatDisplayDate(to)}`
    };
  }

  // 9. "This quarter" (Indian Fiscal Quarter)
  if (/\bthis\s+quarter\b/.test(text)) {
    const m = refDate.getMonth() + 1; // 1-12
    const y = refDate.getFullYear();
    let qStartMonth, qEndMonth, qYear;
    if (m >= 4 && m <= 6) { qStartMonth = 4; qEndMonth = 6; qYear = y; }
    else if (m >= 7 && m <= 9) { qStartMonth = 7; qEndMonth = 9; qYear = y; }
    else if (m >= 10 && m <= 12) { qStartMonth = 10; qEndMonth = 12; qYear = y; }
    else { qStartMonth = 1; qEndMonth = 3; qYear = y; }
    const firstDay = new Date(qYear, qStartMonth - 1, 1);
    const lastDay = new Date(qYear, qEndMonth, 0);
    const from = formatDate(firstDay);
    const to = formatDate(lastDay);
    return {
      fromDate: from,
      toDate: to,
      financialYear: currentFY.name,
      isAssumed: false,
      periodLabel: `for this quarter (${formatDisplayDate(from)} to ${formatDisplayDate(to)})`,
      formattedSpan: `${formatDisplayDate(from)} to ${formatDisplayDate(to)}`
    };
  }

  // 10. "Last quarter" (Indian Fiscal Quarter)
  if (/\blast\s+quarter\b/.test(text)) {
    const m = refDate.getMonth() + 1;
    const y = refDate.getFullYear();
    let qStartMonth, qEndMonth, qYear;
    if (m >= 4 && m <= 6) { qStartMonth = 1; qEndMonth = 3; qYear = y; }
    else if (m >= 7 && m <= 9) { qStartMonth = 4; qEndMonth = 6; qYear = y; }
    else if (m >= 10 && m <= 12) { qStartMonth = 7; qEndMonth = 9; qYear = y; }
    else { qStartMonth = 10; qEndMonth = 12; qYear = y - 1; }
    const firstDay = new Date(qYear, qStartMonth - 1, 1);
    const lastDay = new Date(qYear, qEndMonth, 0);
    const from = formatDate(firstDay);
    const to = formatDate(lastDay);
    return {
      fromDate: from,
      toDate: to,
      financialYear: currentFY.name,
      isAssumed: false,
      periodLabel: `for last quarter (${formatDisplayDate(from)} to ${formatDisplayDate(to)})`,
      formattedSpan: `${formatDisplayDate(from)} to ${formatDisplayDate(to)}`
    };
  }

  // 11. "This month"
  if (/\bthis\s+month\b/.test(text)) {
    const year = refDate.getFullYear();
    const month = refDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const from = formatDate(firstDay);
    const to = formatDate(lastDay);
    return {
      fromDate: from,
      toDate: to,
      financialYear: currentFY.name,
      isAssumed: false,
      periodLabel: `for this month (${formatDisplayDate(from)} to ${formatDisplayDate(to)})`,
      formattedSpan: `${formatDisplayDate(from)} to ${formatDisplayDate(to)}`
    };
  }

  // 12. "Last month"
  if (/\blast\s+month\b/.test(text)) {
    const year = refDate.getFullYear();
    const month = refDate.getMonth() - 1;
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const from = formatDate(firstDay);
    const to = formatDate(lastDay);
    return {
      fromDate: from,
      toDate: to,
      financialYear: currentFY.name,
      isAssumed: false,
      periodLabel: `for last month (${formatDisplayDate(from)} to ${formatDisplayDate(to)})`,
      formattedSpan: `${formatDisplayDate(from)} to ${formatDisplayDate(to)}`
    };
  }

  // 13. "Till date" / "to date"
  if (/\b(till|to|up\s+to)\s+(date|today)\b/.test(text)) {
    const to = formatDate(refDate);
    return {
      isTillDate: true,
      fromDate: currentFY.startDate,
      toDate: to,
      financialYear: currentFY.name,
      isAssumed: false,
      periodLabel: 'till date',
      formattedSpan: `till ${formatDisplayDate(to)}`
    };
  }

  // 14. Explicit day-month range: e.g. "from 1 June to 16 Oct" or "1 June to 16 October"
  const dayMonthMatch = text.match(/\b(?:from\s+)?(\d{1,2})\s+([a-zA-Z]+)\s+(?:to|till|until)\s+(\d{1,2})\s+([a-zA-Z]+)\b/);
  if (dayMonthMatch) {
    const d1 = parseInt(dayMonthMatch[1], 10);
    const m1Str = dayMonthMatch[2].toLowerCase();
    const d2 = parseInt(dayMonthMatch[3], 10);
    const m2Str = dayMonthMatch[4].toLowerCase();

    if (MONTH_NAMES[m1Str] && MONTH_NAMES[m2Str]) {
      const m1 = MONTH_NAMES[m1Str];
      const m2 = MONTH_NAMES[m2Str];
      const y1 = getYearForMonthInFY(m1, currentFY.startYear, currentFY.endYear, fyStartMonth);
      const y2 = getYearForMonthInFY(m2, currentFY.startYear, currentFY.endYear, fyStartMonth);

      if (!isValidCalendarDate(y1, m1, d1)) {
        const msg = formatInvalidDateMessage({ raw: `${d1} ${dayMonthMatch[2]}`, year: y1, month: m1, day: d1 });
        return { needsClarification: true, hasError: true, clarificationMessage: msg, errorReply: msg };
      }
      if (!isValidCalendarDate(y2, m2, d2)) {
        const msg = formatInvalidDateMessage({ raw: `${d2} ${dayMonthMatch[4]}`, year: y2, month: m2, day: d2 });
        return { needsClarification: true, hasError: true, clarificationMessage: msg, errorReply: msg };
      }

      const fromD = new Date(y1, m1 - 1, d1);
      const toD = new Date(y2, m2 - 1, d2);
      const from = formatDate(fromD);
      const to = formatDate(toD);
      return {
        fromDate: from,
        toDate: to,
        financialYear: currentFY.name,
        isAssumed: false,
        periodLabel: `from ${formatDisplayDate(from)} to ${formatDisplayDate(to)}`,
        formattedSpan: `${formatDisplayDate(from)} to ${formatDisplayDate(to)}`
      };
    }
  }

  // 15. Month Range: e.g. "from June to October" or "June to October"
  const rangeMatch = text.match(/\b(?:from\s+)?([a-z]+)\s+(?:to|till|until)\s+([a-z]+)\b/);
  if (rangeMatch) {
    const m1Str = rangeMatch[1];
    const m2Str = rangeMatch[2];
    if (MONTH_NAMES[m1Str] && MONTH_NAMES[m2Str]) {
      const m1 = MONTH_NAMES[m1Str];
      const m2 = MONTH_NAMES[m2Str];
      const y1 = getYearForMonthInFY(m1, currentFY.startYear, currentFY.endYear, fyStartMonth);
      const y2 = getYearForMonthInFY(m2, currentFY.startYear, currentFY.endYear, fyStartMonth);

      const firstDay = new Date(y1, m1 - 1, 1);
      const lastDay = new Date(y2, m2, 0);
      const from = formatDate(firstDay);
      const to = formatDate(lastDay);
      return {
        fromDate: from,
        toDate: to,
        financialYear: currentFY.name,
        isAssumed: false,
        periodLabel: `from ${formatDisplayDate(from)} to ${formatDisplayDate(to)}`,
        formattedSpan: `${formatDisplayDate(from)} to ${formatDisplayDate(to)}`
      };
    }
  }

  // 15b. Single explicit date (must run BEFORE single-month Rule 16 so "26 November 2026" is a 1-day range, not the whole month)
  const singleExplicit = extractSingleExplicitDate(rawText || text, refDate, currentFY, opts);
  if (singleExplicit) {
    if (singleExplicit.hasError) {
      return {
        needsClarification: true,
        hasError: true,
        isAmbiguous: Boolean(singleExplicit.isAmbiguous),
        clarificationMessage: singleExplicit.clarificationMessage || singleExplicit.errorReply,
        errorReply: singleExplicit.errorReply || singleExplicit.clarificationMessage
      };
    }
    return singleExplicit.dateRange;
  }

  // 16. Single Month: e.g. "for September" or "in September" or "September"
  for (const [mName, mNum] of Object.entries(MONTH_NAMES)) {
    if (mName === 'may') {
      if (!/\b(?:in|for)\s+may\b/i.test(text) && !/\bmay\s+\d{4}\b/i.test(text) && text.trim().toLowerCase() !== 'may') {
        continue;
      }
    }
    const regex = new RegExp(`\\b(?:in|for)?\\s*${mName}\\b`);
    if (regex.test(text)) {
      const yearMatch = text.match(new RegExp(`${mName}\\s+(\\d{4})`));
      const currentCalMonth = refDate.getMonth() + 1;
      const currentCalYear = refDate.getFullYear();
      let year;
      let isPreviousYear = false;

      if (yearMatch) {
        year = parseInt(yearMatch[1], 10);
      } else {
        if (mNum <= currentCalMonth) {
          year = currentCalYear;
        } else {
          year = currentCalYear - 1;
          isPreviousYear = true;
        }
      }

      const firstDay = new Date(year, mNum - 1, 1);
      const lastDay = new Date(year, mNum, 0);
      const from = formatDate(firstDay);
      const to = formatDate(lastDay);
      const mCap = mName.charAt(0).toUpperCase() + mName.slice(1);
      const yearSuffix = isPreviousYear ? ` (${mCap} ${year})` : '';

      return {
        fromDate: from,
        toDate: to,
        financialYear: currentFY.name,
        isAssumed: false,
        periodLabel: `for ${formatDisplayDate(from)} to ${formatDisplayDate(to)}${yearSuffix}`,
        formattedSpan: `${formatDisplayDate(from)} to ${formatDisplayDate(to)}`
      };
    }
  }

  // 17. Default handling (state assumption)
  if (defaultScope === 'fy') {
    const from = currentFY.startDate;
    const to = currentFY.endDate;
    return {
      fromDate: from,
      toDate: to,
      financialYear: currentFY.name,
      isAssumed: true,
      periodLabel: `for current Financial Year (${formatDisplayDate(from)} to ${formatDisplayDate(to)})`,
      formattedSpan: `${formatDisplayDate(from)} to ${formatDisplayDate(to)}`
    };
  }

  // Check if question contained a period word or cutoff that could not be parsed
  const unparsedPeriodPattern = /\b(month|months|year|years|quarter|quarters|today|yesterday|period|dates?|quarterly|monthly|yearly|annual|fy|mont|monht|qtr|qurter|tod|yest|wk|wekk)\b/i;
  if (unparsedPeriodPattern.test(rawText)) {
    return {
      needsClarification: true,
      hasError: true,
      clarificationMessage: "I couldn't understand the period in your request. Please specify a period like today, yesterday, this month, last month, this year, or a date range (e.g. from 01-Sep-2026 to 30-Sep-2026).",
      errorReply: "I couldn't understand the period in your request. Please specify a period like today, yesterday, this month, last month, this year, or a date range (e.g. from 01-Sep-2026 to 30-Sep-2026)."
    };
  }

  // Default to current month
  const year = refDate.getFullYear();
  const month = refDate.getMonth();
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const from = formatDate(firstDay);
  const to = formatDate(lastDay);
  return {
    fromDate: from,
    toDate: to,
    financialYear: currentFY.name,
    isAssumed: true,
    periodLabel: `for this month (${formatDisplayDate(from)} to ${formatDisplayDate(to)})`,
    formattedSpan: `${formatDisplayDate(from)} to ${formatDisplayDate(to)}`
  };
}

module.exports = {
  getCurrentFinancialYear,
  formatDate,
  formatDisplayDate,
  resolveDates,
  parseSingleDateToken,
  parseExplicitDateRange,
  extractAndRemoveDateRange,
  extractSingleExplicitDate,
  resolveDateConvention,
  expandTwoDigitYear,
  MONTH_NAMES,
  isValidCalendarDate
};

