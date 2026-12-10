/**
 * Dynamic Semantic Intent & Slot Parser for NLU Core (Phase A)
 * Interprets previously unseen natural-language ERP questions without per-sentence
 * hardcoded rules. Works offline (using nlu-core/normalizer.js for English, Tanglish,
 * Tamil Unicode, and typo correction) and pairs with optional LLM parsing when configured.
 */

'use strict';

const normalizer = require('./normalizer');

const QUESTION_AND_FILLER_WORDS = new Set([
  'show', 'list', 'give', 'get', 'find', 'fetch', 'display', 'tell', 'check', 'view',
  'see', 'what', 'which', 'who', 'where', 'when', 'why', 'how', 'many', 'much',
  'is', 'are', 'was', 'were', 'do', 'does', 'did', 'can', 'could', 'please', 'pls',
  'me', 'my', 'our', 'the', 'an', 'this', 'that', 'these', 'those', 'all',
  'any', 'some', 'inna', 'enna', 'evlo', 'evalavu', 'sollu', 'kaatu', 'kudu', 'ta',
  'la', 'ku', 'irundhu', 'pona', 'vandha', 'pannirukanga', 'details', 'detail',
  'summary', 'report', 'history', 'records', 'info', 'information', 'data', 'status'
]);

const DOMAIN_SIGNALS = [
  {
    domain: 'inventory_transfer',
    module: 'Inventory',
    re: /\b(?:material[\s_-]*transfers?|stock[\s_-]*transfers?|transfers?|tansfers?|trnsfers?|moved|move(?:d)?\s+(?:stock|items?|materials?)|(?:materials?|stock|items?|goods)\s+(?:was\s+|were\s+|have\s+been\s+)?(?:sent|dispatched|moved|shifted|transferred)|relocat(?:e|ed)|shifted|between\s+(?:warehouses?|godowns?)|(?:from\s+)?(?:warehouse|godown)\s+[a-z0-9_-]+\s+(?:send|sent|to)\s+(?:to\s+)?(?:warehouse|godown)\b|(?:warehouse|godown)?\s*[a-z0-9_-]+\s+la\s+irundhu\s+[a-z0-9_-]+\s+ku)\b/i,
    weight: 0.92
  },
  {
    domain: 'inventory_issue',
    module: 'Inventory',
    re: /\b(?:material[\s_-]*issues?|stock[\s_-]*issues?|goods[\s_-]*issues?|issued\s+(?:items?|materials?|stock))\b/i,
    weight: 0.88
  },
  {
    domain: 'inventory_receipt',
    module: 'Inventory',
    re: /\b(?:material[\s_-]*receipts?|stock[\s_-]*receipts?|goods[\s_-]*receipts?|grn|received\s+(?:items?|materials?))\b/i,
    weight: 0.88
  },
  {
    domain: 'inventory_stock',
    module: 'Inventory',
    re: /\b(?:stock|stok|inventory|godown|warehouse|low\s+stock|out\s+of\s+stock|zero\s+stock|reorder|closing\s+stock|opening\s+stock|available\s+qty)\b/i,
    weight: 0.82
  },
  {
    domain: 'sales',
    module: 'Sales',
    re: /\b(?:sales?|revenue|turnover|invoiced?|billing|sales[\s_-]*orders?|sales[\s_-]*quotations?|quotations?|enquir(?:y|ies)|deliver(?:y|ies)|sales[\s_-]*returns?|credit[\s_-]*memos?)\b/i,
    weight: 0.85
  },
  {
    domain: 'purchase',
    module: 'Purchase',
    re: /\b(?:purchases?|procurements?|purchase[\s_-]*orders?|po\b|purchase[\s_-]*invoices?|purchase[\s_-]*returns?|purchase[\s_-]*receipts?|suppliers?|vendors?)\b/i,
    weight: 0.85
  },
  {
    domain: 'finance',
    module: 'Accounts',
    re: /\b(?:balance|outstanding|receivable|payable|aging|ageing|ledger|journal|trial\s+balance|profit\s+and\s+loss|p&l|balance\s+sheet|payments?|receipts?|contra|bank|expenses?)\b/i,
    weight: 0.85
  },
  {
    domain: 'payroll',
    module: 'HR',
    re: /\b(?:payroll|salary|salaries|wages?|payslip|allowance|deduction|pay[\s_-]*period|pay[\s_-]*elements?)\b/i,
    weight: 0.86
  },
  {
    domain: 'hr_attendance',
    module: 'HR',
    re: /\b(?:attendance|present|absent|leave|leaves|leave[\s_-]*applications?|shift|holidays?|employees?|staff|departments?)\b/i,
    weight: 0.82
  }
];

function extractWarehousePair(text) {
  // English & Tanglish: "from warehouse A to warehouse B", "Warehouse A la irundhu B ku"
  const tanglishPair = text.match(/\b(?:warehouse|godown)?\s*([a-zA-Z0-9_-]+)\s+la\s+irundhu\s+(?:warehouse|godown)?\s*([a-zA-Z0-9_-]+)\s+ku\b/i);
  if (tanglishPair) {
    return {
      fromWarehouse: QUESTION_AND_FILLER_WORDS.has(tanglishPair[1].toLowerCase()) ? null : tanglishPair[1].trim(),
      toWarehouse: QUESTION_AND_FILLER_WORDS.has(tanglishPair[2].toLowerCase()) ? null : tanglishPair[2].trim()
    };
  }

  const enPair = text.match(/\b(?:from\s+)?(?:warehouse|godown|store)\s+([a-zA-Z0-9_-]{1,30})\s+(?:send\s+to|sent\s+to|to)\s+(?:warehouse|godown|store)?\s*([a-zA-Z0-9\s_-]{1,30}?)(?:\s+(?:this|last|in|on|for|during)|$)/i)
    || text.match(/\bfrom\s+(?:warehouse|godown|store)?\s*([a-zA-Z0-9\s_-]{1,30}?)\s+to\s+(?:warehouse|godown|store)?\s*([a-zA-Z0-9\s_-]{1,30}?)(?:\s+(?:this|last|in|on|for|during)|$)/i);
  if (enPair) {
    const fw = enPair[1].trim();
    const tw = enPair[2].trim();
    return {
      fromWarehouse: QUESTION_AND_FILLER_WORDS.has(fw.toLowerCase()) ? null : fw,
      toWarehouse: QUESTION_AND_FILLER_WORDS.has(tw.toLowerCase()) ? null : tw
    };
  }

  const fromOnly = text.match(/\bfrom\s+(?:warehouse|godown|store)\s+([a-zA-Z0-9_-]+)/i);
  const toOnly = text.match(/\b(?:to|into)\s+(?:warehouse|godown|store)\s+([a-zA-Z0-9_-]+)/i);
  return {
    fromWarehouse: fromOnly && !QUESTION_AND_FILLER_WORDS.has(fromOnly[1].toLowerCase()) ? fromOnly[1].trim() : null,
    toWarehouse: toOnly && !QUESTION_AND_FILLER_WORDS.has(toOnly[1].toLowerCase()) ? toOnly[1].trim() : null
  };
}

function extractGroupBy(lower) {
  if (/\b(?:item\s*[-]?\s*wise|by\s+items?|per\s+item|each\s+item|group(?:ed)?\s+by\s+items?)\b/i.test(lower)) return 'item';
  if (/\b(?:warehouse\s*[-]?\s*wise|by\s+warehouses?|per\s+warehouse|each\s+warehouse|between\s+godowns?|between\s+warehouses?|group(?:ed)?\s+by\s+warehouses?)\b/i.test(lower)) return 'warehouse';
  if (/\b(?:customer\s*[-]?\s*wise|by\s+customers?|per\s+customer|group(?:ed)?\s+by\s+customers?)\b/i.test(lower)) return 'customer';
  if (/\b(?:supplier\s*[-]?\s*wise|vendor\s*[-]?\s*wise|by\s+(?:suppliers?|vendors?)|per\s+(?:supplier|vendor))\b/i.test(lower)) return 'vendor';
  if (/\b(?:employee\s*[-]?\s*wise|by\s+employees?|per\s+employee)\b/i.test(lower)) return 'employee';
  if (/\b(?:branch\s*[-]?\s*wise|by\s+branch(?:es)?|per\s+branch)\b/i.test(lower)) return 'branch';
  if (/\b(?:department\s*[-]?\s*wise|by\s+departments?)\b/i.test(lower)) return 'department';
  if (/\b(?:status\s*[-]?\s*wise|by\s+status)\b/i.test(lower)) return 'status';
  if (/\b(?:month\s*[-]?\s*wise|monthly|by\s+month|date\s*[-]?\s*wise|by\s+date)\b/i.test(lower)) return 'period';
  return null;
}

function extractOperation(lower, groupBy) {
  if (/\b(how\s+many|count\s+of|number\s+of|total\s+count)\b/i.test(lower)) return 'count';
  if (/\b(top\s+\d+|highest|most|best|largest|lowest|least|bottom|worst|smallest)\b/i.test(lower)) return 'ranking';
  if (/\b(compare|comparison|vs\.?|versus)\b/i.test(lower)) return 'comparison';
  if (groupBy || /\b(summary|summarize|summarise|total|sum|average|avg)\b/i.test(lower)) return 'summary';
  return 'detail';
}

function extractStatus(lower) {
  if (/\b(pending|awaiting\s+approval|open|unpaid|overdue)\b/i.test(lower)) return 'pending';
  if (/\b(approved)\b/i.test(lower)) return 'approved';
  if (/\b(completed|closed|delivered|settled|paid)\b/i.test(lower)) return 'completed';
  if (/\b(rejected)\b/i.test(lower)) return 'rejected';
  if (/\b(cancelled|canceled|void)\b/i.test(lower)) return 'cancelled';
  return null;
}

function extractPreferredDateCol(lower) {
  if (/\bposting[\s_]+date\b/i.test(lower)) return 'posting_date';
  if (/\b(?:doc|document)[\s_]+date\b/i.test(lower)) return 'document_date';
  if (/\btransfer[\s_]+date\b/i.test(lower)) return 'transfer_date';
  if (/\bdue[\s_]+date\b/i.test(lower)) return 'due_date';
  if (/\b(?:created|entry)[\s_]+(?:date|at)\b/i.test(lower)) return 'created_at';
  return null;
}

/**
 * Parse natural language into a structured semantic plan.
 * Returns null if no recognizable ERP domain is found.
 */
function parseSemanticQuery(cleanMessage, domainConfig = {}) {
  if (!cleanMessage || typeof cleanMessage !== 'string') return null;

  const normResult = normalizer.normalizeUserQuery(cleanMessage, domainConfig);
  const normalized = (normResult?.normalized || cleanMessage).trim();
  const lower = normalized.toLowerCase();

  // Score domains
  let bestDomain = null;
  let bestScore = 0;
  for (const sig of DOMAIN_SIGNALS) {
    if (sig.re.test(lower)) {
      if (sig.weight > bestScore) {
        bestScore = sig.weight;
        bestDomain = sig;
      }
    }
  }

  if (!bestDomain || bestScore < 0.75) {
    return null;
  }

  const groupBy = extractGroupBy(lower);
  const operation = extractOperation(lower, groupBy);
  const status = extractStatus(lower);
  const preferredDateColumn = extractPreferredDateCol(lower);
  const whPair = extractWarehousePair(normalized);
  const topMatch = lower.match(/\btop\s+(\d+)\b/i);
  const limit = topMatch ? Math.min(Math.max(parseInt(topMatch[1], 10), 1), 100) : (operation === 'ranking' ? 10 : 50);
  const sortDirection = /\b(lowest|least|bottom|worst|smallest)\b/i.test(lower) ? 'ASC' : 'DESC';

  return {
    task: 'semantic_plan',
    domain: bestDomain.domain,
    module: bestDomain.module,
    operation,
    groupBy,
    status,
    preferredDateColumn,
    fromWarehouse: whPair.fromWarehouse,
    toWarehouse: whPair.toWarehouse,
    limit,
    sortDirection,
    confidence: bestScore,
    normalizedQuery: normalized,
    rawQuery: cleanMessage
  };
}

/**
 * Evaluate whether a keywordFallback spec is genuinely confident or a false/weak hijack.
 */
function scoreKeywordMatchConfidence(cleanMessage, spec) {
  if (!spec || typeof spec !== 'object') return 0;
  const lower = (cleanMessage || '').toLowerCase();

  // Weak/hijacked GET_STOCK_LEVEL: e.g. "Which items were transferred?" or "stock transfer" or entityRef is a question word
  if (spec.intent === 'GET_STOCK_LEVEL') {
    if (/\b(transfer|transfers|tansfer|trnsfer|moved|move|relocat|shifted|issue|issued|receipt|received|between\s+(?:warehouses?|godowns?))\b/i.test(lower)) {
      return 0.2;
    }
    const ref = String(spec.entityRef || '').trim().toLowerCase();
    if (!ref || QUESTION_AND_FILLER_WORDS.has(ref)) {
      return 0.25;
    }
  }

  // Weak/hijacked employee sales when user asked for another domain or grouping
  if (spec.entity === 'employee' && spec.metrics?.includes('sales_invoiced_total') && !spec.entityRef) {
    if (/\b(transfer|moved|warehouse|godown|payroll|salary|attendance|leave)\b/i.test(lower)) {
      return 0.2;
    }
  }

  // Generic/incomplete aggregate with no entityRef on ambiguous phrasing
  if (spec.entity && !spec.entityRef && spec.task === 'aggregate' && /\b(which|what|show|give|enna|evlo)\b/i.test(lower)) {
    return 0.4;
  }

  return 0.9;
}

module.exports = {
  parseSemanticQuery,
  scoreKeywordMatchConfidence,
  QUESTION_AND_FILLER_WORDS
};
