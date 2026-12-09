/**
 * Register Query Parser for Nexora Chatbot
 * Deterministically parses natural language document and register queries
 * into structured register execution plans.
 */

const { SCREEN_REGISTRY } = require('./screenRegistry');
const {
  extractAndRemoveDateRange,
  parseExplicitDateRange,
  parseSingleDateToken,
  getCurrentFinancialYear,
  formatDisplayDate,
  resolveDates
} = require('../../../dateResolver');

// Prepare sorted list of all screen keywords longest first
const ALL_SCREEN_KEYWORDS = [];
for (const screen of Object.values(SCREEN_REGISTRY)) {
  for (const kw of screen.keywords) {
    ALL_SCREEN_KEYWORDS.push({
      keyword: kw.toLowerCase(),
      screenId: screen.id,
      length: kw.length
    });
  }
}
ALL_SCREEN_KEYWORDS.sort((a, b) => b.length - a.length);

// Levenshtein helper for typos
function levenshtein(a, b) {
  const m = a.length;
  const n = b.length;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
    }
  }
  return dp[m][n];
}

function matchScreen(text) {
  const lower = text.toLowerCase();

  // 1. Exact substring matching (longest first)
  for (const item of ALL_SCREEN_KEYWORDS) {
    const rx = new RegExp(`\\b${item.keyword.replace(/\s+/g, '\\s+')}\\b`, 'i');
    if (rx.test(lower)) {
      return {
        screenId: item.screenId,
        matchedKeyword: item.keyword,
        screen: SCREEN_REGISTRY[item.screenId]
      };
    }
  }

  // 2. Typo tolerance on word tokens against screen keywords
  const tokens = lower.split(/[^a-z0-9]+/i).filter(Boolean);
  for (const token of tokens) {
    if (token.length < 5) continue;
    const maxDist = token.length <= 8 ? 1 : 2;

    for (const item of ALL_SCREEN_KEYWORDS) {
      if (item.keyword.includes(' ')) continue; // single-word typo check
      if (Math.abs(token.length - item.keyword.length) <= maxDist) {
        if (levenshtein(token, item.keyword) <= maxDist) {
          return {
            screenId: item.screenId,
            matchedKeyword: item.keyword,
            screen: SCREEN_REGISTRY[item.screenId]
          };
        }
      }
    }
  }

  return null;
}

const D_TOK = '(?:\\d{1,2}[-/.]\\d{1,2}[-/.]\\d{2,4}|\\d{4}[-/.]\\d{1,2}[-/.]\\d{1,2}|\\d{1,2}(?:st|nd|rd|th)?[-/\\s]+[a-zA-Z]+(?:[-/\\s]+\\d{2,4})?|[a-zA-Z]+)';
const P_FROM_TO = new RegExp(`\\bfrom\\s+(${D_TOK})\\s+(?:to|till|\\s+-\\s+)\\s+(${D_TOK})\\b`, 'i');
const P_BETWEEN = new RegExp(`\\bbetween\\s+(${D_TOK})\\s+and\\s+(${D_TOK})\\b`, 'i');

function extractDatePrefix(text) {
  const explicit = parseExplicitDateRange(text);
  if (explicit && !explicit.hasError && !explicit.needsClarification) {
    return explicit;
  }
  const m = text.match(P_FROM_TO) || text.match(P_BETWEEN);
  if (m) {
    const rawFrom = m[1].trim();
    const rawTo = m[2].trim();
    const fy = getCurrentFinancialYear();
    const fromDate = parseSingleDateToken(rawFrom, new Date(), fy);
    const toDate = parseSingleDateToken(rawTo, new Date(), fy);
    if (typeof fromDate === 'string' && typeof toDate === 'string') {
      return {
        fromDate,
        toDate,
        financialYear: fy.name,
        isAssumed: false,
        periodLabel: `from ${formatDisplayDate(fromDate)} to ${formatDisplayDate(toDate)}`,
        formattedSpan: `${formatDisplayDate(fromDate)} to ${formatDisplayDate(toDate)}`,
        matchedPhrase: m[0]
      };
    }
  }
  return null;
}

/**
 * Parse document / register query into a structured execution plan
 */
function parseRegisterQuery(rawMessage) {
  if (!rawMessage || typeof rawMessage !== 'string') return null;

  // 1. Extract and remove date range using shared date parser
  let dateRange = null;
  let cleanText = rawMessage.trim();

  // Try prefix/bounded date range first
  const prefixDate = extractDatePrefix(cleanText);
  if (prefixDate && prefixDate.matchedPhrase) {
    dateRange = prefixDate;
    cleanText = cleanText.replace(prefixDate.matchedPhrase, ' ').replace(/\s+/g, ' ').trim();
  } else {
    const dateExtraction = extractAndRemoveDateRange(cleanText);
    if (dateExtraction.hasError) {
      return {
        isError: true,
        errorReply: dateExtraction.errorReply,
        needsClarification: Boolean(dateExtraction.needsClarification)
      };
    }
    cleanText = (dateExtraction.cleanText || cleanText).trim();
    dateRange = dateExtraction.dateRange;
  }

  // 2. Check for single month mention e.g. "in June"
  if (!dateRange) {
    const monthMatch = cleanText.match(/\b(?:in|for)\s+(january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec)\b/i);
    if (monthMatch) {
      const monthResolved = resolveDates(monthMatch[1]);
      if (monthResolved && !monthResolved.needsClarification) {
        dateRange = monthResolved;
        cleanText = cleanText.replace(monthMatch[0], ' ').replace(/\s+/g, ' ').trim();
      }
    }
  }

  // 3. Match Screen Keyword (longest first, e.g. "sales enquiry" != "sales")
  const screenMatch = matchScreen(cleanText);
  if (!screenMatch) return null;

  const screen = screenMatch.screen;
  let remainingText = cleanText.replace(new RegExp(`\\b${screenMatch.matchedKeyword.replace(/\s+/g, '\\s+')}\\b`, 'gi'), ' ').replace(/\s+/g, ' ').trim();

  // 4. Operation Kind
  let kind = 'list';
  const lower = cleanText.toLowerCase();
  if (/\b(how\s+many|count|count\s+of|number\s+of)\b/i.test(lower)) {
    kind = 'count';
  } else if (/\b(total\s+value|total\s+amount|sum\s+of|total)\b/i.test(lower) && !/\b(top|first|last)\b/i.test(lower)) {
    kind = 'total';
  } else if (/\btop\b/i.test(lower)) {
    kind = 'top';
  }

  // 5. Limit / Top N
  let limit = 10;
  const topMatch = cleanText.match(/\b(?:top|first|last|latest)\s+(\d+)\b/i);
  if (topMatch) {
    limit = Math.min(parseInt(topMatch[1], 10), 500);
  }

  // 6. Direction / Sorting
  let sortDirection = 'DESC';
  if (/\b(first|earliest|oldest)\b/i.test(lower)) {
    sortDirection = 'ASC';
  }

  // 7. Extract Entity Candidates from remaining text
  const entityCandidate = {
    customer: null,
    vendor: null,
    employee: null,
    branch: null,
    warehouse: null,
    item: null,
    status: null,
    docNo: null,
    amountCondition: null,
    rawPartyOrBranch: null
  };

  // Status filter (Open, Closed, Pending, Cancelled)
  const statusMatch = remainingText.match(/\b(open|closed|pending|cancelled|active)\b/i);
  if (statusMatch) {
    const rawSt = statusMatch[1].toLowerCase();
    entityCandidate.status = rawSt.charAt(0).toUpperCase() + rawSt.slice(1);
    remainingText = remainingText.replace(statusMatch[0], ' ').trim();
  }

  // Document Number
  const docNoMatch = remainingText.match(/\b([A-Za-z]{2,5}[-/]\d+[-/\w]*)\b/i);
  if (docNoMatch) {
    entityCandidate.docNo = docNoMatch[1];
    remainingText = remainingText.replace(docNoMatch[0], ' ').trim();
  }

  // Customer or Vendor Code (C... or V...)
  const bpCodeMatch = remainingText.match(/\b([cCvV]\d{3,6})\b/);
  if (bpCodeMatch) {
    const code = bpCodeMatch[1].toUpperCase();
    if (code.startsWith('V')) {
      entityCandidate.vendor = code;
    } else {
      entityCandidate.customer = code;
    }
    remainingText = remainingText.replace(bpCodeMatch[0], ' ').trim();
  }

  // Explicit type words: customer, employee, branch, vendor, warehouse, item
  const custExplicit = remainingText.match(/\b(?:customer|client)\s+([a-zA-Z0-9\s._-]+?)(?:\s+(?:of|for|in|from|with|by)|$)/i);
  if (custExplicit && custExplicit[1]) {
    entityCandidate.customer = custExplicit[1].trim();
    remainingText = remainingText.replace(custExplicit[0], ' ').trim();
  }

  const empExplicit = remainingText.match(/\b(?:employee|sales\s+employee|salesman|staff)\s+([a-zA-Z0-9\s._-]+?)(?:\s+(?:of|for|in|from|with|by)|$)/i);
  if (empExplicit && empExplicit[1]) {
    entityCandidate.employee = empExplicit[1].trim();
    remainingText = remainingText.replace(empExplicit[0], ' ').trim();
  }

  const branchExplicit = remainingText.match(/\b(?:branch|showroom)\s+([a-zA-Z0-9\s._-]+?)(?:\s+(?:of|for|in|from|with|by)|$)/i);
  if (branchExplicit && branchExplicit[1]) {
    entityCandidate.branch = branchExplicit[1].trim();
    remainingText = remainingText.replace(branchExplicit[0], ' ').trim();
  }

  const vendorExplicit = remainingText.match(/\b(?:vendor|supplier)\s+([a-zA-Z0-9\s._-]+?)(?:\s+(?:of|for|in|from|with|by)|$)/i);
  if (vendorExplicit && vendorExplicit[1]) {
    entityCandidate.vendor = vendorExplicit[1].trim();
    remainingText = remainingText.replace(vendorExplicit[0], ' ').trim();
  }

  const whExplicit = remainingText.match(/\b(?:warehouse|godown|store)\s+([a-zA-Z0-9\s._-]+?)(?:\s+(?:of|for|in|from|with|by)|$)/i);
  if (whExplicit && whExplicit[1]) {
    entityCandidate.warehouse = whExplicit[1].trim();
    remainingText = remainingText.replace(whExplicit[0], ' ').trim();
  }

  const itemExplicit = remainingText.match(/\b(?:item|product|part|sku)\s+([a-zA-Z0-9\s._-]+?)(?:\s+(?:of|for|in|from|with|by)|$)/i);
  if (itemExplicit && itemExplicit[1]) {
    entityCandidate.item = itemExplicit[1].trim();
    remainingText = remainingText.replace(itemExplicit[0], ' ').trim();
  }

  // Prepositional match e.g. "of Mathiyalagan", "of branch Madurai Commercial", "of customer C7466", "for C8604"
  const ofMatch = remainingText.match(/\b(?:of|for|by)\s+([a-zA-Z0-9\s._-]+)$/i);
  if (ofMatch && ofMatch[1]) {
    const cand = ofMatch[1].trim();
    if (!/^(the|a|an|all|our|this|last|today|month|year)$/i.test(cand)) {
      if (!entityCandidate.employee && !entityCandidate.customer && !entityCandidate.branch && !entityCandidate.vendor) {
        entityCandidate.rawPartyOrBranch = cand;
      }
    }
  }

  // Check unsupported filters requested on this screen
  const unsupportedFilters = [];
  if (entityCandidate.employee && !screen.supportedFilters.includes('employee')) {
    unsupportedFilters.push({ filter: 'employee', value: entityCandidate.employee });
  }
  if (entityCandidate.branch && !screen.supportedFilters.includes('branch')) {
    unsupportedFilters.push({ filter: 'branch', value: entityCandidate.branch });
  }
  if (entityCandidate.warehouse && !screen.supportedFilters.includes('warehouse')) {
    unsupportedFilters.push({ filter: 'warehouse', value: entityCandidate.warehouse });
  }
  if (entityCandidate.item && !screen.supportedFilters.includes('item')) {
    unsupportedFilters.push({ filter: 'item', value: entityCandidate.item });
  }

  return {
    isRegisterQuery: true,
    screenId: screen.id,
    screen,
    kind,
    limit,
    sortDirection,
    dateRange,
    rawText: rawMessage,
    cleanText,
    entityCandidate,
    unsupportedFilters
  };
}

module.exports = {
  matchScreen,
  parseRegisterQuery
};
