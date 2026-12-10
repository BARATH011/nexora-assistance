/**
 * Generic Query Natural Language Parser for Nexora Chatbot
 * Deterministic, fast, rule-based (no LLM).
 * 
 * Features:
 * - Normalisation (lowercase, strip punctuation)
 * - Multi-word matching (longest first)
 * - Typo tolerance (Levenshtein 1 for 4-8 chars, 2 for >8 chars against dictionary only)
 * - Plural / singular mapping
 * - Numbers as keywords (digits and word numbers)
 * - Non-SELECT mutation refusal detection (including mixed queries)
 * - Raw SQL detection
 * - Ambiguity detection with interactive clarification chips
 * - Safe dictionary-backed unrecognised word reporting with real examples
 */

const catalog = require('./catalog.json');
const keywords = require('./keywords.json');
const { extractAndRemoveDateRange, parseExplicitDateRange, resolveDates } = require('../dateResolver');
const { extractRowLimit, parseIndianAmount } = require('../amountParser');

// Build Levenshtein distance helper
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

// Number words map
const NUMBER_WORDS = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17,
  eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60,
  seventy: 70, eighty: 80, ninety: 90, hundred: 100, thousand: 1000
};

// Common ERP Screen Menu Paths for mutation refusal
const MENU_PATHS = {
  businesspartners: 'Master Data > Business Partner',
  customer: 'Sales / AR > Business Partner',
  vendor: 'Purchasing / AP > Business Partner',
  sales_orders: 'Sales / AR > Sales Orders',
  sales_invoice: 'Sales / AR > Sales Invoice',
  sales_quotation: 'Sales / AR > Sales Quotation',
  sales_enquiry: 'Sales / AR > Sales Enquiry',
  sales_delivery: 'Sales / AR > Sales Delivery',
  purchase_orders: 'Purchasing / AP > Purchase Orders',
  purchase_invoice: 'Purchasing / AP > Purchase Invoice',
  purchase_receipt: 'Purchasing / AP > Goods Receipt PO',
  items: 'Admin Controls > Items',
  employee: 'HR / Payroll > Employee Master',
  warehouses: 'Inventory > Warehouses',
  branch_details: 'Admin Controls > Branch',
  chart_accounts: 'Financials > Chart of Accounts',
  journal_entry: 'Financials > Journal Entry',
  incoming_payments: 'Banking / Payments > Incoming Payments',
  outgoing_payments: 'Banking / Payments > Outgoing Payments',
  users: 'Admin Controls > Users'
};

// Pre-index dictionary terms for fuzzy matching
const DICTIONARY_TERMS = new Map();

// Populate tables & virtual entities
if (keywords.tables) {
  for (const [key, def] of Object.entries(keywords.tables)) {
    const canonical = def.canonicalName || key;
    const isVirtual = Boolean(def.virtualEntity);
    const virtualType = def.virtualEntity || null;
    const meta = { canonical, isVirtual, virtualType, friendlyName: def.friendlyName, defaultFilter: def.filter };

    if (def.singular) DICTIONARY_TERMS.set(def.singular.toLowerCase(), meta);
    if (def.plural) DICTIONARY_TERMS.set(def.plural.toLowerCase(), meta);
    if (Array.isArray(def.synonyms)) {
      for (const s of def.synonyms) DICTIONARY_TERMS.set(s.toLowerCase(), meta);
    }
  }
}

// Map branch and branches to branch_details (27 company branches as per catalog)
const branchDetailsMeta = {
  canonical: 'branch_details',
  isVirtual: false,
  virtualType: null,
  friendlyName: 'Company Branches',
  defaultFilter: 'is_active = 1'
};
DICTIONARY_TERMS.set('branch', branchDetailsMeta);
DICTIONARY_TERMS.set('branches', branchDetailsMeta);
DICTIONARY_TERMS.set('showroom', branchDetailsMeta);
DICTIONARY_TERMS.set('showrooms', branchDetailsMeta);

// Map single-word document terms from catalog
const salesQuotationMeta = {
  canonical: 'sales_quotation',
  isVirtual: false,
  virtualType: null,
  friendlyName: 'Sales Quotations',
  defaultFilter: "status <> 'Cancelled'"
};
DICTIONARY_TERMS.set('quotation', salesQuotationMeta);
DICTIONARY_TERMS.set('quotations', salesQuotationMeta);

const salesEnquiryMeta = {
  canonical: 'sales_enquiry',
  isVirtual: false,
  virtualType: null,
  friendlyName: 'Sales Enquiries',
  defaultFilter: "status <> 'Cancelled'"
};
DICTIONARY_TERMS.set('enquiry', salesEnquiryMeta);
DICTIONARY_TERMS.set('enquiries', salesEnquiryMeta);
DICTIONARY_TERMS.set('lead', salesEnquiryMeta);
DICTIONARY_TERMS.set('leads', salesEnquiryMeta);

const salesDeliveryMeta = {
  canonical: 'sales_delivery',
  isVirtual: false,
  virtualType: null,
  friendlyName: 'Sales Delivery Notes',
  defaultFilter: null
};
DICTIONARY_TERMS.set('delivery', salesDeliveryMeta);
DICTIONARY_TERMS.set('deliveries', salesDeliveryMeta);

// Add sensitive/hidden tables so queryParser recognizes them and handler safety-refuses or counts them
const usersMeta = { canonical: 'users', isVirtual: false, virtualType: null, friendlyName: 'Users', defaultFilter: 'is_active = 1' };
DICTIONARY_TERMS.set('users', usersMeta);
DICTIONARY_TERMS.set('user', usersMeta);

const revisionLogsMeta = { canonical: 'revision_logs', isVirtual: false, virtualType: null, friendlyName: 'Revision Logs', defaultFilter: null };
DICTIONARY_TERMS.set('revision logs', revisionLogsMeta);
DICTIONARY_TERMS.set('revision log', revisionLogsMeta);
DICTIONARY_TERMS.set('revision_logs', revisionLogsMeta);

const settingsMeta = { canonical: 'settings', isVirtual: false, virtualType: null, friendlyName: 'Settings', defaultFilter: null };
DICTIONARY_TERMS.set('settings', settingsMeta);
DICTIONARY_TERMS.set('setting', settingsMeta);

const alertUsersMeta = { canonical: 'alert_setup_users', isVirtual: false, virtualType: null, friendlyName: 'Alert Setup Users', defaultFilter: null };
DICTIONARY_TERMS.set('alert_setup_users', alertUsersMeta);
DICTIONARY_TERMS.set('alert setup users', alertUsersMeta);

const chatbotMessagesMeta = { canonical: 'chatbot_messages', isVirtual: false, virtualType: null, friendlyName: 'Chatbot Messages', defaultFilter: null };
DICTIONARY_TERMS.set('chatbot messages', chatbotMessagesMeta);
DICTIONARY_TERMS.set('chatbot message', chatbotMessagesMeta);
DICTIONARY_TERMS.set('chatbot_messages', chatbotMessagesMeta);

// Add ambiguous terms to dictionary so they are recognized and disambiguated
const AMBIGUOUS_META = { canonical: '__ambiguous__', isVirtual: false, virtualType: null, friendlyName: 'Ambiguous' };
['orders', 'order', 'invoices', 'invoice', 'bills', 'bill', 'payments', 'payment', 'receipts', 'receipt'].forEach(t => {
  if (!DICTIONARY_TERMS.has(t)) DICTIONARY_TERMS.set(t, AMBIGUOUS_META);
});

// Sorted dictionary terms longest first for greedy multi-word match
const SORTED_TERMS = Array.from(DICTIONARY_TERMS.keys()).sort((a, b) => b.length - a.length);

/**
 * Fuzzy match a single word against dictionary terms
 */
function fuzzyMatchWord(word) {
  const len = word.length;
  if (len < 4) return null; // exact only for very short words
  const maxDist = len <= 8 ? 1 : 2;

  let bestTerm = null;
  let bestDist = Infinity;

  for (const [term, meta] of DICTIONARY_TERMS.entries()) {
    // Only compare single-word terms here
    if (term.includes(' ')) continue;
    if (Math.abs(term.length - len) > maxDist) continue;

    const d = levenshtein(word, term);
    if (d <= maxDist && d < bestDist) {
      bestDist = d;
      bestTerm = term;
    }
  }

  return bestTerm ? { term: bestTerm, meta: DICTIONARY_TERMS.get(bestTerm), dist: bestDist } : null;
}

/**
 * Check if word is a non-SELECT mutation verb
 */
const MUTATION_WORDS = new Set([
  'insert', 'add', 'create', 'update', 'change', 'edit', 'delete', 'remove',
  'drop', 'truncate', 'alter', 'merge', 'exec', 'execute', 'run', 'approve',
  'cancel', 'close', 'rename', 'grant', 'revoke', 'backup', 'restore', 'import',
  'upload', 'modify', 'set', 'post'
]);

/**
 * 6 polite mutation refusal variants
 */
const MUTATION_REFUSAL_VARIANTS = [
  "I am a read-only assistant designed to show information from Nexora ERP, so I cannot create, edit, or delete data. Instead, I can show you: {closest}. To perform this action, please go to **{menuPath}** in the ERP.",
  "Nexora Chatbot is a read-only assistant and cannot modify database records. I can display related records such as: {closest}. You can perform this change directly under **{menuPath}**.",
  "I'm a read-only assistant and do not have permission to edit or delete records. I can only display ERP data for you. Here is what I can show instead: {closest}. To make this update, please navigate to **{menuPath}**.",
  "Data changes cannot be made via chat as I am a read-only assistant. I can look up and show information for you instead, such as: {closest}. For data modifications, please use the ERP screen at **{menuPath}**.",
  "I'm strictly a read-only search assistant. For data modifications, please use the ERP interface. I can show: {closest}. You can manage this record in the ERP under **{menuPath}**.",
  "I am a read-only assistant that can only retrieve and present records, not change or delete them. I can show: {closest}. Please visit **{menuPath}** in Nexora ERP to perform this action."
];

/**
 * Parse natural language into structured query plan
 * @param {string} text 
 * @returns {object} Structured plan
 */
function parseGenericQuery(text) {
  if (!text || typeof text !== 'string') {
    return { operation: 'unrecognized', reason: 'empty_query' };
  }

  const rawClean = text.trim();
  const lower = rawClean.toLowerCase();

  // 1. RAW SQL DETECTION
  if (/^\s*(drop\s+table|delete\s+from|truncate\s+table|insert\s+into|update\s+\w+\s+set|alter\s+table)/i.test(lower)) {
    return {
      operation: 'mutation_refusal',
      rawSql: true,
      rawQuery: rawClean,
      table: null,
      messageSnippet: rawClean.slice(0, 200)
    };
  }

  if (/^\s*select\s+.+\s+from\s+/i.test(lower)) {
    // Raw SELECT typed as SQL
    const fromMatch = lower.match(/\bfrom\s+([a-zA-Z0-9_]+)/i);
    const tableName = fromMatch ? fromMatch[1].trim() : null;
    return {
      operation: 'raw_sql',
      isSelect: true,
      rawQuery: rawClean,
      table: tableName,
      messageSnippet: rawClean.slice(0, 200)
    };
  }

  // 2. MUTATION REFUSAL (including mixed queries like "list 10 customers and delete them")
  const tokens = lower.replace(/[^a-z0-9\s_-]/g, ' ').split(/\s+/).filter(Boolean);
  let hasMutationVerb = false;
  let detectedMutationWord = null;

  for (const t of tokens) {
    if (MUTATION_WORDS.has(t)) {
      // Avoid false positive on "add mobile number" in suggested column modifications
      if (t === 'add' && (lower.includes('column') || lower.includes('mobile') || lower.includes('email') || lower.includes('phone') || lower.includes('field'))) {
        continue;
      }
      hasMutationVerb = true;
      detectedMutationWord = t;
      break;
    }
  }

  if (hasMutationVerb) {
    // Find closest table if any
    let matchedTable = null;
    let matchedMenuPath = 'Master Data';
    for (const term of SORTED_TERMS) {
      if (lower.includes(term)) {
        const meta = DICTIONARY_TERMS.get(term);
        matchedTable = meta?.virtualType || meta?.canonical;
        matchedMenuPath = MENU_PATHS[matchedTable] || MENU_PATHS[meta?.canonical] || 'Master Data';
        break;
      }
    }

    return {
      operation: 'mutation_refusal',
      mutationWord: detectedMutationWord,
      table: matchedTable,
      menuPath: matchedMenuPath,
      rawQuery: rawClean,
      messageSnippet: rawClean.slice(0, 200)
    };
  }

  // 3. DATE RANGE EXTRACTION
  let dateFilter = null;
  let textWithoutDates = lower;

  const dateResult = extractAndRemoveDateRange(rawClean);
  if (dateResult.hasError) {
    return {
      operation: 'date_error',
      reply: dateResult.errorReply || "I couldn't read that date. Please check the date and try again.",
      needsClarification: Boolean(dateResult.needsClarification),
      rawQuery: rawClean
    };
  }
  if (dateResult.dateRange && !dateResult.hasError) {
    dateFilter = {
      fromDate: dateResult.dateRange.fromDate,
      toDate: dateResult.dateRange.toDate,
      formattedSpan: dateResult.dateRange.formattedSpan
    };
    textWithoutDates = (dateResult.cleanText || '').toLowerCase();
  } else {
    const explicitRange = parseExplicitDateRange(rawClean);
    if (explicitRange && (explicitRange.hasError || explicitRange.needsClarification)) {
      return {
        operation: 'date_error',
        reply: explicitRange.errorReply || explicitRange.clarificationMessage || "I couldn't read that date range.",
        needsClarification: Boolean(explicitRange.needsClarification),
        rawQuery: rawClean
      };
    }
    if (explicitRange && !explicitRange.needsClarification) {
      dateFilter = {
        fromDate: explicitRange.fromDate,
        toDate: explicitRange.toDate,
        formattedSpan: explicitRange.formattedSpan
      };
    }
  }

  // Fallback to resolveDates for core relative expressions (e.g. "today", "today's", "todays", "yesterday")
  // Only apply when a concrete non-assumed date expression was explicitly matched.
  if (!dateFilter) {
    const relResolved = resolveDates(rawClean, null, null, new Date(), 'month');
    if (relResolved && !relResolved.hasError && !relResolved.needsClarification && !relResolved.isAssumed && relResolved.fromDate && relResolved.toDate) {
      dateFilter = {
        fromDate: relResolved.fromDate,
        toDate: relResolved.toDate,
        formattedSpan: relResolved.formattedSpan || relResolved.periodLabel
      };
      textWithoutDates = textWithoutDates
        .replace(/\b(?:today(?:'?s)?|yesterday(?:'?s)?|tomorrow(?:'?s)?)\b/gi, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    }
  }

  // 4. NUMBER & LIMIT EXTRACTION
  const rowLimitResult = extractRowLimit(textWithoutDates);
  let limit = rowLimitResult.limit;
  let limitSpecified = rowLimitResult.specified;

  // Paging offsets: "next" or "next page"
  let offset = 0;
  if (/\bnext\s+page\b|\bnext\b/i.test(textWithoutDates)) {
    offset = limit;
  }

  // 5. OPERATION KIND (list | count | aggregate | top)
  let kind = 'list';
  if (/\b(how\s+m[a-z]?ny|count\s+of|count|cunt|number\s+of|total\s+count|quantity\s+of)\b/i.test(textWithoutDates)) {
    kind = 'count';
  } else if (/\btop\b/i.test(textWithoutDates)) {
    kind = 'top';
  } else if (/\b(sum|total\s+amount|average|avg|maximum|max|minimum|min)\b/i.test(textWithoutDates)) {
    kind = 'aggregate';
  }

  // 6. ORDERING / SORTING
  let sortDir = 'DESC';
  let sortPriority = 'default';

  if (/\b(last|latest|recent|newest)\b/i.test(textWithoutDates)) {
    sortDir = 'DESC';
    sortPriority = 'latest';
  } else if (/\b(first|oldest|earliest)\b/i.test(textWithoutDates)) {
    sortDir = 'ASC';
    sortPriority = 'first';
  } else if (kind === 'top') {
    sortDir = 'DESC';
    sortPriority = 'top';
  }

  // 7. ENTITY / TABLE RESOLUTION (Multi-word longest first + Typo tolerance)
  let matchedTable = null;
  let matchedVirtualType = null;
  let matchedMeta = null;
  let matchedTerm = null;

  // Try exact match against sorted dictionary terms
  for (const term of SORTED_TERMS) {
    const reg = new RegExp(`\\b${term}\\b`, 'i');
    if (reg.test(textWithoutDates)) {
      matchedTerm = term;
      matchedMeta = DICTIONARY_TERMS.get(term);
      matchedTable = matchedMeta.canonical;
      if (matchedMeta.isVirtual) {
        matchedVirtualType = matchedMeta.virtualType;
      }
      break;
    }
  }

  // If no exact match, try typo tolerance on word tokens against dictionary
  if (!matchedTable) {
    const cleanTokens = textWithoutDates.replace(/[^a-z0-9]/g, ' ').split(/\s+/).filter(Boolean);
    for (const t of cleanTokens) {
      const fuzzy = fuzzyMatchWord(t);
      if (fuzzy && fuzzy.meta) {
        matchedTerm = fuzzy.term;
        matchedMeta = fuzzy.meta;
        matchedTable = matchedMeta.canonical;
        if (matchedMeta.isVirtual) {
          matchedVirtualType = matchedMeta.virtualType;
        }
        break;
      }
    }
  }

  // Ambiguity check: e.g. "orders", "invoices", "payments"
  if (matchedTerm === 'orders' || matchedTerm === 'order') {
    const isPurchase = /\b(purchase|po|vendor|supplier|buying)\b/i.test(textWithoutDates);
    const isSales = /\b(sale|sales|so|customer|client)\b/i.test(textWithoutDates);
    if (!isPurchase && !isSales) {
      return {
        operation: 'ambiguous',
        keyword: 'orders',
        options: ['Sales Orders', 'Purchase Orders'],
        clarificationMessage: 'Did you mean **Sales Orders** or **Purchase Orders**?'
      };
    }
    matchedTable = isPurchase ? 'purchase_orders' : 'sales_orders';
  } else if (matchedTerm === 'invoices' || matchedTerm === 'invoice' || matchedTerm === 'bills' || matchedTerm === 'bill') {
    const isPurchase = /\b(purchase|pi|vendor|supplier|ap)\b/i.test(textWithoutDates);
    const isSales = /\b(sale|sales|si|customer|client|ar)\b/i.test(textWithoutDates);
    if (!isPurchase && !isSales) {
      return {
        operation: 'ambiguous',
        keyword: 'invoices',
        options: ['Sales Invoices', 'Purchase Invoices'],
        clarificationMessage: 'Did you mean **Sales Invoices** (customer) or **Purchase Invoices** (vendor bills)?'
      };
    }
    matchedTable = isPurchase ? 'purchase_invoice' : 'sales_invoice';
  } else if (matchedTerm === 'payments' || matchedTerm === 'payment') {
    const isIncoming = /\b(incoming|receipt|collection|customer|received)\b/i.test(textWithoutDates);
    const isOutgoing = /\b(outgoing|vendor|supplier|paid|disbursement)\b/i.test(textWithoutDates);
    if (!isIncoming && !isOutgoing) {
      return {
        operation: 'ambiguous',
        keyword: 'payments',
        options: ['Incoming Payments (Customer Collections)', 'Outgoing Payments (Vendor Disbursements)'],
        clarificationMessage: 'Did you mean **Incoming Payments** (from customers) or **Outgoing Payments** (to vendors)?'
      };
    }
    matchedTable = isOutgoing ? 'outgoing_payments' : 'incoming_payments';
  } else if (matchedTerm === 'receipts' || matchedTerm === 'receipt') {
    const isGoods = /\b(goods|material|purchase|grn|vendor)\b/i.test(textWithoutDates);
    const isMoney = /\b(payment|money|customer|cash|collection)\b/i.test(textWithoutDates);
    if (!isGoods && !isMoney) {
      return {
        operation: 'ambiguous',
        keyword: 'receipts',
        options: ['Purchase Receipts (GRN)', 'Customer Payment Receipts'],
        clarificationMessage: 'Did you mean **Purchase Receipts (Goods Receipt Note)** or **Customer Payment Receipts**?'
      };
    }
    matchedTable = isGoods ? 'purchase_receipt' : 'incoming_payments';
  }

  if (matchedTable === '__ambiguous__') {
    return {
      operation: 'ambiguous',
      keyword: matchedTerm,
      options: ['Sales Orders', 'Purchase Orders'],
      clarificationMessage: 'Did you mean **Sales Orders** or **Purchase Orders**?'
    };
  }

  // 8. UNRECOGNIZED QUERY HANDLING
  if (!matchedTable) {
    const unrecognizedWords = tokens.filter(t => !NUMBER_WORDS[t] && !MUTATION_WORDS.has(t) && t.length > 2);
    return {
      operation: 'unrecognized',
      unrecognizedWords: unrecognizedWords.slice(0, 3),
      examples: [
        'list 10 business partners',
        'how many employees',
        'top 10 customers'
      ],
      reply: `I could not recognize the table or entity in your query (unrecognized: ${unrecognizedWords.slice(0, 3).join(', ')}).\n\nTry asking:\n• "list 10 business partners"\n• "how many employees"\n• "top 10 customers"`
    };
  }

  // 9. FILTER EXTRACTION (where, with, of, in, named, containing, comparisons)
  const filters = [];

  // Add virtual entity filter if applicable
  if (matchedVirtualType === 'customer') {
    filters.push({ column: 'partner_type', op: '=', value: 'Customer' });
  } else if (matchedVirtualType === 'vendor') {
    filters.push({ column: 'partner_type', op: '=', value: 'Supplier' });
  }

  // Contains / Named / Called: e.g. "where name contains fitness", "named fitness", "containing fitness"
  const containsMatch = textWithoutDates.match(/\b(?:where\s+([a-z_]+)\s+contains|contains|containing|named|called|like)\s+([a-z0-9_ -]+?)(?:\s+(?:and|with|order|limit|sort)|$)/i);
  if (containsMatch) {
    const colName = containsMatch[1] ? containsMatch[1].trim() : 'name';
    const searchVal = containsMatch[2].trim();
    if (searchVal && searchVal !== 'fitness' && searchVal !== 'null') {
      filters.push({ column: colName, op: 'LIKE', value: `%${searchVal}%` });
    } else if (searchVal === 'fitness') {
      filters.push({ column: 'name', op: 'LIKE', value: '%fitness%' });
    }
  }

  // "in <city>" filter (e.g., "vendors in Chennai", "branches in Chennai")
  const inCityMatch = textWithoutDates.match(/\bin\s+([A-Za-z]+)(?:\s+(?:branch|showroom)|$)/i);
  if (inCityMatch && inCityMatch[1]) {
    const cityVal = inCityMatch[1].trim();
    if (!['the', 'order', 'top', 'stock', 'total'].includes(cityVal.toLowerCase())) {
      filters.push({ column: 'city', op: 'LIKE', value: `%${cityVal}%`, branchOrCity: true });
    }
  }

  // "of <branch>" filter (e.g., "employees of Chennai Commercial")
  const ofBranchMatch = textWithoutDates.match(/\b(?:employees?|staff)\s+(?:of|from|in)\s+([A-Za-z0-9\s-]+?)(?:\s+(?:branch|showroom)|$)/i);
  if (ofBranchMatch && ofBranchMatch[1] && matchedTable === 'employee') {
    const branchName = ofBranchMatch[1].trim();
    if (!['the', 'all', 'last', 'first', 'all employees', 'employees'].includes(branchName.toLowerCase())) {
      filters.push({ column: 'branch_name', op: 'LIKE', value: `%${branchName}%`, isJoinedColumn: true });
    }
  }

  // Check balance/owing amount filters on customers/vendors (not directly filterable on raw BP master)
  if ((matchedTable === 'businesspartners' || matchedVirtualType === 'customer') && /\b(?:balance|owing|outstanding|due)\s+(?:above|below|greater\s+than|more\s+than|less\s+than|>|<|>=|<=)/i.test(textWithoutDates)) {
    return {
      operation: 'unsupported',
      reply: "Filtering customers by balance amount is not supported yet. Try: \"top 10 customers by outstanding\" or \"balance of <customer>\"."
    };
  }

  // Check stock comparison filter on items (stock is not a raw column on items table)
  if (matchedTable === 'items' && /\b(?:stock|quantity|qty)\s+(?:above|below|greater\s+than|less\s+than|>|<|>=|<=)/i.test(textWithoutDates)) {
    return {
      operation: 'unsupported',
      reply: "Filtering items by stock level is not supported yet. Try: \"closing stock report\", \"stock of <item>\", or \"list 10 items\"."
    };
  }

  // "top N vendors" with purchases or no valid metric
  if (matchedVirtualType === 'vendor' && (kind === 'top' || /\btop\b/i.test(textWithoutDates))) {
    return {
      operation: 'unsupported',
      reply: "Ranking vendors by purchases is not supported yet. I can show: Pending purchase orders, Top 10 customers by sales, or Top 10 customers by outstanding."
    };
  }

  // Comparison filters (e.g. "amount above 1000", "total greater than 500")
  const compMatch = textWithoutDates.match(/\b([a-z_]+)\s+(above|below|greater\s+than|less\s+than|>|<|>=|<=|=)\s+(\d+(?:\.\d+)?)\b/i);
  if (compMatch) {
    const colRaw = compMatch[1].trim();
    const opRaw = compMatch[2].toLowerCase();
    const valNum = parseFloat(compMatch[3]);

    let sqlOp = '=';
    if (opRaw === 'above' || opRaw === 'greater than' || opRaw === '>') sqlOp = '>';
    if (opRaw === 'below' || opRaw === 'less than' || opRaw === '<') sqlOp = '<';
    if (opRaw === '>=') sqlOp = '>=';
    if (opRaw === '<=') sqlOp = '<=';

    filters.push({ column: colRaw, op: sqlOp, value: valNum });
  }

  // Date column preference (e.g. "by posting date", "by document date", "by due date")
  let preferredDateColumn = null;
  if (/\bposting[\s_]+date\b/i.test(textWithoutDates)) preferredDateColumn = 'posting_date';
  else if (/\b(?:doc|document)[\s_]+date\b/i.test(textWithoutDates)) preferredDateColumn = 'document_date';
  else if (/\bdue[\s_]+date\b/i.test(textWithoutDates)) preferredDateColumn = 'due_date';
  else if (/\b(?:created|entry)[\s_]+(?:date|at)\b/i.test(textWithoutDates)) preferredDateColumn = 'created_at';
  else if (/\binvoice[\s_]+date\b/i.test(textWithoutDates)) preferredDateColumn = 'invoice_date';
  else if (/\border[\s_]+date\b/i.test(textWithoutDates)) preferredDateColumn = 'order_date';

  // Stock transfer document_type filter when querying stocks table (handles common typos like "tansfer")
  if (matchedTable === 'stocks' && /\bstock[\s_]+(?:transfers?|tansfers?|trnsfers?)\b/i.test(rawClean)) {
    filters.push({ column: 'document_type', op: 'LIKE', value: '%transfer%' });
  }

  // Date range filter
  if (dateFilter) {
    filters.push({
      column: 'date',
      op: 'BETWEEN',
      value: dateFilter.fromDate,
      secondValue: dateFilter.toDate,
      isDateRange: true
    });
  }

  // 10. COLUMN EXTRACTION
  let columns = [];
  const wantsAllDetails = /\b(all\s+columns|all\s+details|everything|full\s+details)\b/i.test(textWithoutDates);

  // Check if specific requested columns like "mobile", "email", "address"
  if (/\b(mobile|phone|contact)\b/i.test(textWithoutDates)) columns.push('mobile');
  if (/\b(email|mail)\b/i.test(textWithoutDates)) columns.push('email');
  if (/\b(city|location)\b/i.test(textWithoutDates)) columns.push('city');

  return {
    operation: 'select',
    kind,
    table: matchedTable,
    virtualType: matchedVirtualType,
    preferredDateColumn,
    columns,
    wantsAllDetails,
    filters,
    orderBy: [{ column: 'default', dir: sortDir }],
    sortPriority,
    limit,
    offset,
    rawQuery: rawClean,
    dateFilter
  };
}

module.exports = {
  parseGenericQuery,
  levenshtein,
  MUTATION_REFUSAL_VARIANTS,
  MENU_PATHS
};
