/**
 * Reusable Query Normaliser for NLU Core
 * 
 * Shared across Router, Rule Matcher, and Spec Compiler.
 * Parameterised by domain pack config (code patterns, business keywords, gentle reply).
 */

const PRESERVED_TOKENS = new Set([
  'not', 'excluding', 'before', 'after', 'overdue', 'pending',
  'only', 'above', 'below', 'between', 'all'
]);

const DEFAULT_BUSINESS_KEYWORDS = [
  'pending', 'overdue', 'sales', 'orders', 'order', 'customers', 'customer',
  'vendors', 'vendor', 'suppliers', 'supplier', 'balance', 'stock', 'items', 'item',
  'invoice', 'invoices', 'purchase', 'receivable', 'receivables',
  'payable', 'payables', 'aging', 'ageing', 'ledger', 'employees', 'employee',
  'target', 'targets', 'details', 'receipts', 'receipt', 'payments', 'payment',
  'business', 'partners', 'partner', 'quotations', 'quotation', 'enquiries', 'enquiry',
  'show', 'list', 'display', 'fetch', 'view'
];

function levenshtein(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const row = [];
  for (let i = 0; i <= b.length; i++) row[i] = i;
  for (let i = 1; i <= a.length; i++) {
    let prev = i;
    for (let j = 1; j <= b.length; j++) {
      const val = a[i - 1] === b[j - 1] ? row[j - 1] : Math.min(row[j - 1], row[j], prev) + 1;
      row[j - 1] = prev;
      prev = val;
    }
    row[b.length] = prev;
  }
  return row[b.length];
}

function isProtectedWord(token) {
  if (!token) return true;
  const lower = token.toLowerCase();
  if (PRESERVED_TOKENS.has(lower)) return true;

  // Code patterns: C8604, V0030, E001, CUST-10, EMP-TRP, etc.
  if (/^[cv][0-9]{3,6}$/i.test(token) || /^[e][0-9]{2,6}$/i.test(token)) return true;
  if (/^[a-z]+-[0-9a-z]+/i.test(token)) return true;

  // Amount / digit patterns
  if (/[0-9]/.test(token)) return true;

  // Month names
  if (/^(january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec)$/i.test(lower)) return true;

  // Common question words, determiners, and natural date tokens
  if (/^(how|who|what|where|when|why|which|is|are|was|were|do|does|did|of|for|in|to|at|by|on|with|from|and|or|the|a|an|this|that|these|those|last|past|my|our|his|her|their|its|much|many|any|some|all|owe|owes|due|dues|today|yesterday|tomorrow|previous|start|beginning|end|until|through|thru|monday|tuesday|wednesday|thursday|friday|saturday|sunday)$/i.test(lower)) {
    return true;
  }

  return false;
}

function correctTypoToken(token, businessKeywords = DEFAULT_BUSINESS_KEYWORDS, typoDict = {}) {
  if (isProtectedWord(token)) return token;
  // Never run fuzzy matching on non-ASCII (Tamil Unicode) tokens
  if (/[^\x00-\x7F]/.test(token)) return token;

  const lower = token.toLowerCase();

  if (typoDict[lower]) return typoDict[lower];
  if (businessKeywords.includes(lower)) return lower;

  // Never fuzzy-rewrite pure ALL-CAPS proper-noun tokens (e.g. SKALE, ARUN) or short (<5 char) words
  if (/^[A-Z]{2,}$/.test(token) || lower.length < 5) {
    return token;
  }

  const maxDist = lower.length >= 8 ? 2 : 1;
  let bestMatch = null;
  let bestDist = maxDist + 1;

  for (const kw of businessKeywords) {
    // Only fuzzy-match keywords of length >= 5 (and require kw >= 8 for distance 2) to protect short proper nouns
    if (kw.length < 5) continue;
    if (Math.abs(kw.length - lower.length) > maxDist) continue;
    const dist = levenshtein(lower, kw);
    if (dist === 2 && kw.length < 8) continue;
    if (dist <= maxDist && dist < bestDist) {
      bestDist = dist;
      bestMatch = kw;
    }
  }

  return bestMatch || token;
}

function stripFillerPrefixes(text) {
  let s = text.trim();
  const fillerRegex = /^(?:please|kindly|can\s+you|could\s+you|i\s+need(\s+a)?|show\s+me|give\s+me|plz|tell\s+me|get\s+me|fetch\s+me|display\s+me|look\s+up)\s+/i;
  let prev = '';
  while (s !== prev) {
    prev = s;
    s = s.replace(fillerRegex, '').trim();
  }
  return s;
}

function normalizeUserQuery(rawText, packConfig = {}) {
  if (!rawText || typeof rawText !== 'string') {
    return {
      raw: '',
      clean: '',
      normalized: '',
      isQuestionOnly: false,
      isGreeting: false,
      isBareCode: false,
      bareCode: null,
      bareEntityType: null
    };
  }

  const raw = rawText.trim().replace(/\s+/g, ' ');

  if (/^[\s?]+$/.test(raw)) {
    const gentleReply = packConfig.messages?.gentleReply ||
      'Please ask me a question about your Nexora ERP data, such as "pending sales orders" or "balance of a customer".';
    return {
      raw,
      clean: '?',
      normalized: '?',
      isQuestionOnly: true,
      isGreeting: false,
      isBareCode: false,
      bareCode: null,
      bareEntityType: null,
      gentleReply
    };
  }

  let clean = raw.replace(/^[\s.:?!,;]+|[\s.:?!,;]+$/g, '').trim();

  // Bare code detection from config or default C/V regex
  const codePatterns = packConfig.entities?.codePatterns || [
    { type: 'customer', regex: /^[cC]\d{3,6}$/i },
    { type: 'vendor', regex: /^[vV]\d{3,6}$/i }
  ];

  for (const cp of codePatterns) {
    if (cp.regex.test(clean)) {
      const code = clean.toUpperCase();
      return {
        raw,
        clean,
        normalized: `balance of ${code}`,
        isQuestionOnly: false,
        isGreeting: false,
        isBareCode: true,
        bareCode: code,
        bareEntityType: cp.type
      };
    }
  }

  const lowerClean = clean.toLowerCase();
  const isGreeting = /^(hi|hii|hey|hello|vanakkam|good\s*(morning|afternoon|evening))\b/i.test(lowerClean) &&
    (lowerClean.length < 35 || /^(hi|hii|hey|hello|vanakkam)\b/i.test(lowerClean));

  const multilingualPrepped = normalizeMultilingualTokens(clean);
  let textAfterFiller = stripFillerPrefixes(multilingualPrepped);
  textAfterFiller = textAfterFiller.replace(/^[\s.:?!,;]+|[\s.:?!,;]+$/g, '').trim();

  const businessKeywords = packConfig.vocabulary?.businessKeywords || packConfig.businessKeywords || DEFAULT_BUSINESS_KEYWORDS;
  const typoDict = packConfig.typoDictionary || {};

  const tokens = textAfterFiller.split(/\s+/).filter(Boolean);
  const normalizedTokens = tokens.map(tok => {
    const cleanedTok = tok.replace(/^[.:?!,;]+|[.:?!,;]+$/g, '');
    if (!cleanedTok) return tok;
    return correctTypoToken(cleanedTok, businessKeywords, typoDict);
  });

  const normalized = normalizedTokens.join(' ');

  return {
    raw,
    clean,
    normalized,
    isQuestionOnly: false,
    isGreeting,
    isBareCode: false,
    bareCode: null,
    bareEntityType: null
  };
}

/**
 * Multilingual Tamil Unicode, Tanglish, and unambiguous ERP abbreviation canonicalizer.
 * Reuses existing NLP dictionary vocabulary while leaving pure English text untouched.
 */
const MULTILINGUAL_TOKEN_MAP = {
  // Tamil Unicode — temporal & natural dates
  'நேற்று': 'yesterday',
  'இன்று': 'today',
  'இன்றைக்கு': 'today',
  'நாளை': 'tomorrow',
  'முந்தின': 'previous',
  'கடந்த': 'last',
  'இந்த': 'this',
  'மாதம்': 'month',
  'மாசம்': 'month',
  'ஆண்டு': 'year',
  'வருடம்': 'year',
  'வாரம்': 'week',
  'நாள்': 'day',
  // Tamil Unicode — question & command words
  'எவ்வளவு': 'how much',
  'எத்தனை': 'how many',
  'என்ன': 'what',
  'யார்': 'who',
  'எங்கே': 'where',
  'சொல்லு': 'show',
  'சொல்லுங்க': 'show',
  'காட்டு': 'show',
  'காட்டுங்க': 'show',
  'கொடு': 'get',
  'கொடுங்க': 'get',
  'வேண்டும்': 'show',
  // Tamil Unicode — ERP business nouns
  'விற்பனை': 'sales',
  'கொள்முதல்': 'purchase',
  'இருப்பு': 'stock',
  'கையிருப்பு': 'stock',
  'நிலுவை': 'pending',
  'பாக்கி': 'pending',
  'கணக்கு': 'account',
  'பணம்': 'amount',
  'தொகை': 'amount',
  'விலை': 'value',
  'மதிப்பு': 'value',
  'மொத்தம்': 'total',
  'வரவு': 'receipts',
  'செலவு': 'payments',
  'வாடிக்கையாளர்': 'customer',
  'சப்ளையர்': 'vendor',
  'விற்பனையாளர்': 'vendor',
  'பொருள்': 'item',
  'கிடைக்கும்': 'available',
  'விலைப்பட்டியல்': 'invoice',
  'ரசீது': 'invoice',
  'ஆர்டர்': 'order',
  'ஊழியர்': 'employee',
  'கிளை': 'branch',
  'கிடங்கு': 'warehouse',
  // Tanglish — temporal & natural dates
  'nethu': 'yesterday',
  'neethu': 'yesterday',
  'naitu': 'yesterday',
  'innaiku': 'today',
  'iniku': 'today',
  'inniku': 'today',
  'naalaiku': 'tomorrow',
  'naleku': 'tomorrow',
  'munthana': 'previous',
  'mundhanai': 'previous',
  'pona': 'last',
  'kadantha': 'last',
  'intha': 'this',
  'indha': 'this',
  'maasam': 'month',
  'masam': 'month',
  'varusham': 'year',
  'varudam': 'year',
  'vaaram': 'week',
  'naal': 'day',
  // Tanglish — question & command words
  'evlo': 'how much',
  'evalo': 'how much',
  'evvalavu': 'how much',
  'ethana': 'how many',
  'ethanai': 'how many',
  'enna': 'what',
  'yaaru': 'who',
  'enga': 'where',
  'sollu': 'show',
  'sollunga': 'show',
  'kaatu': 'show',
  'kaattu': 'show',
  'kaatunga': 'show',
  'kudu': 'get',
  'kudunga': 'get',
  'venum': 'show',
  'vendum': 'show',
  // Tanglish — ERP business nouns
  'virpanai': 'sales',
  'kolmuthal': 'purchase',
  'iruppu': 'stock',
  'kaiyiruppu': 'stock',
  'paaki': 'pending',
  'baaki': 'pending',
  'niluvai': 'pending',
  'kanakku': 'account',
  'panam': 'amount',
  'thogai': 'amount',
  'vilai': 'value',
  'mathippu': 'value',
  'motham': 'total',
  'moththam': 'total',
  'varavu': 'receipts',
  'selavu': 'payments',
  'vaadikayalar': 'customer',
  'porul': 'item',
  'kidaikkum': 'available',
  'kilai': 'branch',
  'kudown': 'warehouse',
  // Unambiguous ERP shorthand (never expand English words like 'so', 'in', 'or', 'on')
  'qty': 'quantity',
  'amt': 'amount',
  'bal': 'balance',
  'cust': 'customer'
};

function normalizeMultilingualTokens(text) {
  if (!text || typeof text !== 'string') return '';
  const tokens = text.split(/\s+/).filter(Boolean);
  const out = [];
  for (const tok of tokens) {
    const core = tok.replace(/^[.:?!,;]+|[.:?!,;]+$/g, '');
    const lower = core.toLowerCase();
    const mapped = MULTILINGUAL_TOKEN_MAP[core] || MULTILINGUAL_TOKEN_MAP[lower];
    if (mapped) {
      for (const part of mapped.split(/\s+/)) {
        if (out[out.length - 1] !== part) out.push(part);
      }
    } else {
      out.push(tok);
    }
  }
  return out.join(' ');
}

module.exports = {
  normalizeUserQuery,
  normalizeMultilingualTokens,
  correctTypoToken,
  stripFillerPrefixes,
  levenshtein,
  PRESERVED_TOKENS,
  BUSINESS_KEYWORDS: DEFAULT_BUSINESS_KEYWORDS
};
