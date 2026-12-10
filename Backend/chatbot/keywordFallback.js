/**
 * Fast Keyword & Synonym Spec Matcher for Nexora Chatbot
 * Triggered if the LLM call times out (10s), is disabled, or fails.
 * Guarantees zero downtime and never returns a generic error.
 * 
 * Rules:
 * - Keyword fallback NEVER defaults to a balance spec.
 * - Extracts employee and month accurately for employee sales.
 * - Resolves bare months to month of current year or previous year.
 * - Prevents employee count regex from swallowing employee sales queries.
 */
const { getEntities, getMetrics, matchCodePattern } = require('./semantic');
const { cleanSearchTerm } = require('./entityResolver');
const { extractAndRemoveDateRange, MONTH_NAMES } = require('./dateResolver');
const { normalizeUserQuery } = require('./normalizer');
const { detectUnsupportedQuery } = require('./fidelityGuard');

function extractPeriodText(text) {
  const lower = (text || '').toLowerCase();
  const boundMatch = lower.match(/\b(?:the\s+)?(?:start|beginning|end)\s+of\s+(?:the\s+)?(?:this|current|last|previous)\s+(?:financial\s+year|calendar\s+year|fy|month|year)\b/i);
  if (boundMatch) return boundMatch[0].trim();
  const weekdayMatch = lower.match(/\b(?:this|last|previous|next)\s+(?:sun(?:day)?|mon(?:day)?|tue(?:s(?:day)?)?|wed(?:nesday)?|thu(?:r(?:s(?:day)?)?)?|fri(?:day)?|sat(?:urday)?)\b/i);
  if (weekdayMatch) return weekdayMatch[0].trim();

  if (/\b(this|current)\s+calendar\s+year\b/i.test(lower)) return 'this calendar year';
  if (/\b(last|previous)\s+calendar\s+year\b/i.test(lower)) return 'last calendar year';
  if (/\b(this|current)\s+(financial\s+year|fy)\b/i.test(lower) || /\bthis\s+year\b/i.test(lower) || /\bcurrent\s+year\b/i.test(lower)) return 'this year';
  if (/\b(last|previous)\s+(financial\s+year|fy|year)\b/i.test(lower)) return 'last year';
  if (/\bthis\s+quarter\b/i.test(lower)) return 'this quarter';
  if (/\blast\s+quarter\b/i.test(lower)) return 'last quarter';
  if (/\bprevious\s+month\b/i.test(lower)) return 'previous month';
  if (/\blast\s+month\b/i.test(lower)) return 'last month';
  if (/\bthis\s+month\b/i.test(lower)) return 'this month';
  if (/\b(till|to|up\s+to)\s+(date|today)\b/i.test(lower)) return 'till date';
  if (/\btomorrow\b/i.test(lower)) return 'tomorrow';
  if (/\btoday\b/i.test(lower)) return 'today';
  if (/\byesterday\b/i.test(lower)) return 'yesterday';

  const { parseExplicitDateRange, extractSingleExplicitDate } = require('./dateResolver');
  const explicitRange = parseExplicitDateRange(text);
  if (explicitRange && !explicitRange.needsClarification) {
    return explicitRange.formattedSpan;
  }
  const singleExplicit = extractSingleExplicitDate ? extractSingleExplicitDate(text) : null;
  if (singleExplicit && singleExplicit.dateRange && !singleExplicit.hasError) {
    return singleExplicit.dateRange.formattedSpan;
  }
  const rangeMatch = text.match(/\b(?:from\s+)?([a-zA-Z]+|\d{1,2}\s+[a-zA-Z]+)\s+(?:to|till|until)\s+([a-zA-Z]+|\d{1,2}\s+[a-zA-Z]+)\b/i);
  if (rangeMatch) return `${rangeMatch[1]} to ${rangeMatch[2]}`;

  // Bare month extraction: e.g. "in June", "for September", "June", "September"
  for (const mName of Object.keys(MONTH_NAMES)) {
    if (mName === 'may' && !/\b(?:in|for)\s+may\b/i.test(lower) && lower.trim() !== 'may') {
      continue;
    }
    const mRegex = new RegExp(`\\b(?:in|for)?\\s*${mName}\\b`, 'i');
    if (mRegex.test(lower)) {
      return mName.charAt(0).toUpperCase() + mName.slice(1);
    }
  }

  return null;
}

function extractEmployeeFilterTerm(clean) {
  if (!clean || typeof clean !== 'string') return null;
  const lower = clean.toLowerCase().trim();

  // If query is pure total/count with no filter:
  if (/^(?:what\s+is\s+the\s+)?(?:total\s+employees?|number\s+of\s+employees?|employee\s+count|employees\s+count|how\s+many\s+employees?|count\s+of\s+employees?)$/i.test(lower)) {
    return null;
  }

  let rawCandidate = null;

  // 1. After in / of / for / from / under / at followed by text
  const prepMatch = clean.match(/\b(?:in|of|at|from|under|for)\s+([a-zA-Z0-9\s._-]+)$/i);
  if (prepMatch && prepMatch[1]) {
    rawCandidate = prepMatch[1].trim();
  } else {
    // 2. Prefix format: "BPO staff", "BPO dept", "BPO team", "BPO employees"
    const prefixMatch = clean.match(/^([a-zA-Z0-9\s._-]+?)\s+(?:staff|employees?|department|dept|team|division|branch)\b/i);
    if (prefixMatch && prefixMatch[1]) {
      rawCandidate = prefixMatch[1].trim();
    }
  }

  if (!rawCandidate) return null;

  // Strip filler words: department, dept, branch, team, section, division, designation, role, the, employees, staff
  let cand = rawCandidate;
  const fillerRx = /\b(?:department|dept|branch|team|section|division|designation|role|the|employees?|staff)\b/gi;
  cand = cand.replace(fillerRx, ' ').replace(/\s+/g, ' ').trim();

  // "number of / total / count of" are never a filter
  const nonFilterRx = /\b(?:number\s+of|count\s+of|total|all|our|how\s+many)\b/gi;
  cand = cand.replace(nonFilterRx, ' ').replace(/\s+/g, ' ').trim();

  if (!cand || /^(the|our|all|company|organization|number|count|total)$/i.test(cand)) {
    return null;
  }

  return cand;
}

function matchSpecByKeywords(text) {
  // Check unsupported queries first
  const unsupportedCheck = detectUnsupportedQuery(text);
  if (unsupportedCheck) {
    if (unsupportedCheck.isAmbiguous) {
      return {
        task: 'ambiguous',
        reply: unsupportedCheck.reply,
        needsClarification: true,
        options: unsupportedCheck.options
      };
    }
    return {
      task: 'unsupported',
      reply: unsupportedCheck.reply,
      needsClarification: false,
      alternatives: unsupportedCheck.alternatives
    };
  }

  const normResult = normalizeUserQuery(text);
  const normalizedText = normResult.normalized || text;

  // Standalone ? handler
  if (normResult.isQuestionOnly) {
    return {
      task: 'greeting_help',
      reply: 'Please ask me a question about your ERP data, such as customer balances, sales figures, pending orders, stock levels, or employee targets.',
      needsClarification: false
    };
  }

  // Bare code handler (e.g. "C8604", "V0030", "c8604.")
  if (normResult.isBareCode) {
    const isVendor = normResult.bareEntityType === 'vendor';
    return {
      task: 'aggregate',
      entity: normResult.bareEntityType,
      entityRef: normResult.bareCode,
      metrics: [isVendor ? 'vendor_account_balance' : 'customer_account_balance'],
      rawQuery: normalizedText
    };
  }

  const dateResult = extractAndRemoveDateRange(normalizedText);
  if (dateResult.hasError) {
    return {
      isError: true,
      errorReply: dateResult.errorReply,
      reply: dateResult.errorReply,
      needsClarification: false
    };
  }

  const clean = (dateResult.cleanText || '').trim();
  const lower = clean.toLowerCase();
  let extractedPeriod = dateResult.dateRange ? dateResult.dateRange.formattedSpan : extractPeriodText(clean);
  const fromDate = dateResult.dateRange ? dateResult.dateRange.fromDate : null;
  const toDate = dateResult.dateRange ? dateResult.dateRange.toDate : null;
  const isTillDate = Boolean(dateResult.dateRange?.isTillDate);

  // Check code patterns from clean text tokens first (V... for vendor, C... for customer, E... for employee)
  const tokens = clean.split(/[\s,]+/);
  let matchedCode = null;
  let codeEntityType = null;

  for (const t of tokens) {
    const normToken = t.replace(/^['"]+|['"]+$/g, '');
    if (/^[vV]\d{3,6}$/i.test(normToken) || /^[sS][uU][pP][pP]-?\d+$/i.test(normToken)) {
      matchedCode = normToken.toUpperCase();
      codeEntityType = 'vendor';
      break;
    } else if (/^[cC]\d{3,6}$/i.test(normToken) || /^[cC][uU][sS][tT]-?\d+$/i.test(normToken)) {
      matchedCode = normToken.toUpperCase();
      codeEntityType = 'customer';
      break;
    } else if (/^[eE]\d{3,6}$/i.test(normToken) || /^[eE][mM][pP]-?\d+$/i.test(normToken)) {
      matchedCode = normToken.toUpperCase();
      codeEntityType = 'employee';
      break;
    }
  }

  // 1. User count
  if (/\b(user|users|system user|logins?)\b/i.test(lower) && (/\b(count|how many|total|number of)\b/i.test(lower) || /^(user count|users count|total users)$/i.test(lower))) {
    return {
      task: 'count',
      entity: 'user'
    };
  }

  // 2. Employee count (MUST NOT match if sales, revenue, turnover, target, or orders are mentioned)
  const isDeptOrBranchSales = /\b(commercial\s+sales|sales\s+department|sales\s+dept|sales\s+team)\b/i.test(lower);
  const hasSalesKeyword = !isDeptOrBranchSales && /\b(sales|revenue|turnover|invoiced?|target|targets)\b/i.test(lower);
  const hasEmpWord = /\b(employee|employees|staff|salesman|salesmen|sales person|worker|emplyee|emplyees)\b/i.test(lower);
  const hasCountWord = /\b(count|how many|total|number of)\b/i.test(lower);
  const isDirectEmpPhrase = /^(employee count|staff count|total employees?|number of employees?)$/i.test(lower);

  const isEmpCount = (!hasSalesKeyword || isDeptOrBranchSales) && ((hasEmpWord && hasCountWord) || isDirectEmpPhrase
    || (/\b([a-zA-Z0-9\s._-]+?)\s+(?:staff|employees?)\b/i.test(lower) && !/\b(top|orders?|invoices?|target|delivery|deliveries)\b/i.test(lower))
    || (/\b(?:employees?|staff)\s+(?:of|at|from|in|under|for)\s+([a-zA-Z0-9\s._-]+)\b/i.test(lower) && !/\b(top|orders?|invoices?|target|delivery|deliveries)\b/i.test(lower)));

  if (isEmpCount && !/\btop\b/i.test(lower) && !/\b(orders?|invoices?|target|deliver(?:y|ies))\b/i.test(lower)) {
    const filterTerm = extractEmployeeFilterTerm(clean);
    return {
      task: 'count',
      entity: 'employee',
      filterTerm: filterTerm || null
    };
  }

  // 3. Top N employees by sales OR employee-wise sales breakdown
  const topEmpMatch = lower.match(/\btop\s*(\d+)?\s*(employees?|salesm[ae]n?|sales\s*persons?|staff)\b/i);
  const empWiseSales = /\b(sales?|revenue|turnover|billing)\b/i.test(lower)
    && (/\b(?:by|per|each)\s+(?:employees?|salesm[ae]n?|sales\s*persons?|staff)(?:\s+wise)?\b/i.test(lower)
      || /\b(?:employees?|salesm[ae]n?|sales\s*persons?|staff)\s*[-]?\s*wise\b/i.test(lower));
  if (topEmpMatch || empWiseSales || (/\btop\b/i.test(lower) && /\b(salesm[ae]n|salesperson|employees?)\b/i.test(lower) && /\b(sales|revenue)\b/i.test(lower))) {
    const limit = topEmpMatch && topEmpMatch[1] ? parseInt(topEmpMatch[1], 10) : (empWiseSales ? 50 : 10);
    return {
      task: 'report',
      entity: 'employee',
      metrics: ['sales_invoiced_total'],
      sort: { field: 'sales', direction: 'DESC' },
      limit: Math.min(limit, 50),
      period: extractedPeriod || (empWiseSales ? 'this month' : 'this year'),
      ...(fromDate && toDate ? { fromDate, toDate } : {})
    };
  }

  // 4. Amount comparison on outstanding / balance (e.g. "customers with balance greater than 5 lakh", "owing more than 1,00,000", "between 1 lakh and 5 lakh")
  const { extractAmountComparisons, extractRowLimit } = require('./amountParser');
  const amountComps = extractAmountComparisons(clean);
  if (amountComps.length > 0 && /\b(customers?|clients?|debtors?)\b/i.test(lower) && /\b(balance|outstanding|due|dues|owe|owes)\b/i.test(lower)) {
    const comp = amountComps[0];
    let minAmount = null;
    let maxAmount = null;
    if (comp.op === '>') minAmount = comp.value;
    else if (comp.op === '>=') minAmount = comp.value;
    else if (comp.op === '<') maxAmount = comp.value;
    else if (comp.op === '<=') maxAmount = comp.value;
    else if (comp.op === 'BETWEEN') {
      minAmount = comp.min;
      maxAmount = comp.max;
    }
    const rowLimit = extractRowLimit(clean);
    const userSpecifiedLimit = Boolean(rowLimit && rowLimit.specified);
    const limit = userSpecifiedLimit ? rowLimit.limit : null;

    let userOpWord = comp.opLabel;
    const matchWord = clean.match(/\b(greater than|more than|above|over|not less than|at least|minimum|less than|below|under|at most|up to|between)\b/i);
    if (matchWord) userOpWord = matchWord[1].toLowerCase();

    return {
      task: 'report',
      intent: 'GET_OUTSTANDING_SUMMARY',
      entity: 'customer',
      metrics: ['customer_account_balance'],
      sort: { field: 'balance', direction: 'DESC' },
      limit,
      userSpecifiedLimit,
      amountOp: comp.op,
      amountOpLabel: userOpWord || comp.opLabel,
      amountValue: comp.value,
      minAmount,
      maxAmount
    };
  }

  // 5. Top N customers by outstanding or sales, OR customer-wise sales breakdown
  const topCustMatch = lower.match(/\btop\s*(\d+)?\s*(customers?|debtors?|clients?)\b/i);
  const custWiseSales = /\b(sales?|revenue|turnover|invoiced?|billing)\b/i.test(lower)
    && (/\b(?:by|per|each)\s+(?:customers?|debtors?|clients?)(?:\s+wise)?\b/i.test(lower)
      || /\b(?:customers?|debtors?|clients?)\s*[-]?\s*wise\b/i.test(lower));
  if (topCustMatch || custWiseSales) {
    const limit = topCustMatch && topCustMatch[1] ? parseInt(topCustMatch[1], 10) : (custWiseSales ? 50 : 10);
    const isSales = custWiseSales || /\b(sales?|revenue|turnover|invoiced?|billing)\b/i.test(lower);
    return {
      task: 'report',
      intent: isSales ? 'GET_TOP_CUSTOMERS_BY_SALES' : 'GET_OUTSTANDING_SUMMARY',
      entity: 'customer',
      metrics: isSales ? ['sales_invoiced_total'] : ['customer_account_balance'],
      sort: { field: isSales ? 'sales' : 'balance', direction: 'DESC' },
      limit: Math.min(limit, 50),
      period: isSales ? (extractedPeriod || (custWiseSales ? 'this month' : 'this year')) : null,
      ...(isSales && fromDate && toDate ? { fromDate, toDate } : {})
    };
  }

  // 5. Single employee details (e.g. "Arun details", "details about Arun", "details of Alfred Kiran", "who is Manoj")
  if (/\b(?:details\s+(?:of|for|about)?|profile\s+(?:of|for)?|contact\s+(?:of|for)?|info\s+(?:of|for)?|who\s+is)\s+(?:employee|salesman|staff)?\s*([a-zA-Z0-9\s._-]+)/i.test(clean) && !/\b(customer|vendor|item|order|invoice)\b/i.test(lower)) {
    const match = clean.match(/\b(?:details\s+(?:of|for|about)?|profile\s+(?:of|for)?|contact\s+(?:of|for)?|info\s+(?:of|for)?|who\s+is)\s+(?:employee|salesman|staff)?\s*([a-zA-Z0-9\s._-]+)/i);
    let ref = match && match[1] ? match[1].trim() : null;
    if (ref) {
      ref = ref.replace(/^(employee|salesman|staff)\s+/i, '').trim();
      return {
        task: 'details',
        entity: 'employee',
        entityRef: ref
      };
    }
  }

  // Suffix form: "Arun details", "Manoj profile"
  const suffixDetailsMatch = clean.match(/^([a-zA-Z0-9._-]+)\s+(?:details|profile|contact|info)\b/i);
  if (suffixDetailsMatch && suffixDetailsMatch[1] && !/\b(customer|vendor|item|order|invoice)\b/i.test(lower)) {
    return {
      task: 'details',
      entity: 'employee',
      entityRef: suffixDetailsMatch[1].trim()
    };
  }

  // 6. Pending / Overdue Purchase Orders
  if (/\b(pending|open|overdue)\b/i.test(lower) && /\b(purchase\s*orders?|pos?)\b/i.test(lower)) {
    const isLargest = /\b(largest|highest|biggest|value|amount)\b/i.test(lower);
    const isOverdue = /\boverdue\b/i.test(lower);
    let targetRef = (matchedCode && codeEntityType === 'vendor') ? matchedCode : null;
    if (!targetRef) {
      const forMatch = clean.match(/\b(?:for|of)\s+([a-zA-Z0-9\s._-]+)$/i);
      if (forMatch && forMatch[1]) {
        const candidate = forMatch[1].trim();
        const STOP_FILTER_WORDS = /^(all|our|my|this|last|today|month|year|me|us)$/i;
        if (!STOP_FILTER_WORDS.test(candidate)) targetRef = candidate;
      }
    }
    return {
      task: 'report',
      entity: 'purchase_order',
      entityRef: targetRef,
      metrics: ['purchase_order_total'],
      sort: isLargest
        ? { field: 'value', direction: 'DESC' }
        : isOverdue
          ? { field: 'due_date', direction: 'ASC' }
          : { field: 'date', direction: 'DESC' },
      filters: {
        status: 'Open',
        ...(isOverdue ? { overdue: true } : {})
      },
      rawQuery: clean
    };
  }

  // 7. Open / Pending / Overdue Sales Orders & Overdue Deliveries
  const isOverdueOrders = /\boverdue\b/i.test(lower) && /\b(orders?|pending|so|sales\s*orders?|deliveries|delivery)\b/i.test(lower) && !/\b(invoices?|bills?|payments?|receivables?|payables?|purchase\s*orders?|pos?)\b/i.test(lower);
  const isPendingSalesOrders = (/\b(pending|open)\s+(?:so|sales\s*ord(?:er)?s?|ord(?:er)?s?)\b/i.test(lower) || /\b(pending\s+orders?|open\s+orders?)\b/i.test(lower) || /^(pending|open)\s+sales\s+orders?\b/i.test(lower) || /\b(pending\s+sales\s+ord(?:er)?s?)\b/i.test(lower) || /\b(overdue\s+deliveries|overdue\s+delivery)\b/i.test(lower)) && !/\b(purchase\s*orders?|pos?|invoices?)\b/i.test(lower);

  if (isOverdueOrders || isPendingSalesOrders) {
    const isLargest = /\b(largest|highest|biggest|value|amount)\b/i.test(lower);
    const isOverdue = /\boverdue\b/i.test(lower);

    let targetRef = null;
    const forMatch = clean.match(/\b(?:for|of)\s+([a-zA-Z0-9\s._-]+)$/i);
    if (forMatch && forMatch[1]) {
      const candidate = forMatch[1].trim();
      const STOP_FILTER_WORDS = /^(all|our|my|this|last|today|month|year|me|us)$/i;
      if (!STOP_FILTER_WORDS.test(candidate)) {
        targetRef = candidate;
      }
    }

    return {
      task: 'report',
      entity: 'sales_order',
      entityRef: targetRef,
      metrics: ['sales_order_count'],
      sort: isLargest
        ? { field: 'value', direction: 'DESC' }
        : isOverdue
          ? { field: 'due_date', direction: 'ASC' }
          : { field: 'date', direction: 'DESC' },
      filters: {
        status: 'Open',
        ...(isOverdue ? { overdue: true } : {})
      },
      rawQuery: clean
    };
  }

  // 8. Aging for customer / vendor
  const isAgingKeyword = /\b(aging|ageing|receivable\s*aging|payable\s*aging)\b/i.test(lower);
  const isOverdueAging = /\boverdue\b/i.test(lower) && (/\b(invoices?|bills?|payments?|receivables?|customers?|vendors?|suppliers?|outstanding)\b/i.test(lower) || matchedCode);
  const isPartyOutstanding = /\boutstanding\b/i.test(lower) && (matchedCode || /\b(?:of|for)\s+[a-zA-Z0-9]/i.test(lower)) && !/\b(top|summary|highest)\b/i.test(lower);

  if (isAgingKeyword || isOverdueAging || isPartyOutstanding) {
    let partyRef = matchedCode || null;
    let isSupplier = codeEntityType === 'vendor' || /\b(supplier|vendor)\b/i.test(lower);

    if (!partyRef) {
      const match = clean.match(/\b(?:aging|ageing|overdue(?:\s+invoices?)?|outstanding)\s+(?:of|for)?\s+(?:customer|client|party|vendor|supplier)?\s*([a-zA-Z0-9\s._-]+?)(?:\s+(?:from|for|in|this|last)|$)/i);
      if (match && match[1]) {
        partyRef = cleanSearchTerm(match[1].trim(), isSupplier ? 'vendor' : 'customer');
      }
    }

    return {
      task: 'aging',
      entity: isSupplier ? 'vendor' : 'customer',
      entityRef: partyRef,
      metrics: [isSupplier ? 'supplier_payable_aging' : 'customer_receivable_aging'],
      period: extractedPeriod,
      fromDate,
      toDate,
      overdue: isOverdueAging,
      isTillDate,
      rawQuery: (text || '').trim()
    };
  }

  // 9. General ledger
  if (/\b(ledger|statement\s+of\s+account|gl\s*report)\b/i.test(lower)) {
    let partyRef = matchedCode || null;
    if (!partyRef) {
      const match = clean.match(/\b(?:ledger|statement\s+of\s+account)\s+(?:of|for)?\s*([a-zA-Z0-9\s._-]+?)(?:\s+(?:from|for|in|this|last)|$)/i);
      if (match && match[1]) {
        const candidate = match[1].trim();
        const isPeriodName = /^(january|february|march|april|may|june|july|august|september|october|november|december|this\s+month|last\s+month|this\s+year|last\s+year|today|yesterday|q[1-4])$/i.test(candidate);
        if (!isPeriodName) {
          partyRef = candidate;
        }
      }
    }
    return {
      task: 'ledger',
      entity: codeEntityType || 'customer',
      entityRef: partyRef,
      metrics: ['general_ledger'],
      period: extractedPeriod,
      ...(fromDate && toDate ? { fromDate, toDate } : {})
    };
  }

  // 10. Customer / Vendor balance (including owes, owe, dues)
  if (/\b(balance|balnce|outstanding|due|dues|owe|owes)\b/i.test(lower) && !/\b(trial\s+balance|balance\s+sheet)\b/i.test(lower)) {
    const hasVendorWord = /\b(vendor|supplier)\b/i.test(lower);
    const hasCustomerWord = /\b(customer|client|debtor)\b/i.test(lower);
    let entity = null;
    if (codeEntityType === 'vendor' || hasVendorWord) {
      entity = 'vendor';
    } else if (codeEntityType === 'customer' || hasCustomerWord) {
      entity = 'customer';
    }

    let partyRef = matchedCode || null;
    if (!partyRef) {
      // Check owes pattern: "how much does SKALE FITNESS owe"
      const owesMatch = clean.match(/\bhow\s+much\s+does\s+([a-zA-Z0-9._\s-]+?)\s+owe\b/i);
      if (owesMatch && owesMatch[1]) {
        partyRef = cleanSearchTerm(owesMatch[1].trim(), entity || 'customer');
      } else {
        const match = clean.match(/\b(?:balance|balnce|outstanding|due|dues)\s+(?:of|for)?\s+(?:customer|client|party|vendor|supplier)?\s*([a-zA-Z0-9\s._-]+?)(?:\s+(?:in|at|this|today)|$)/i);
        if (match && match[1]) {
          partyRef = cleanSearchTerm(match[1].trim(), entity || 'customer');
        }
      }
    }

    const metrics = entity === 'vendor'
      ? ['vendor_account_balance']
      : entity === 'customer'
        ? ['customer_account_balance']
        : ['customer_account_balance', 'vendor_account_balance'];

    return {
      task: 'aggregate',
      entity: entity || 'customer',
      entityRef: partyRef,
      metrics
    };
  }

  // 11. Stock / Inventory of item (GET_STOCK_LEVEL)
  // Skip overall / item-wise / warehouse-wise / low-stock / out-of-stock queries so they route to aggregated stock summary
  const hasSpecificItemPrep = /\b(?:stock|stok|inventory|quantity|qty)\s+(?:of|for)\s+(?!all\b|overall\b|total\b|every\b|each\b|items?\b)[a-zA-Z0-9]/i.test(lower);
  const isAggregateStockQuery = /\b(?:item\s*[-]?\s*wise|by\s+items?|per\s+item|all\s+items?|each\s+item|warehouse\s*[-]?\s*wise|by\s+warehouses?|per\s+warehouse|each\s+warehouse|low\s+stock|out\s+of\s+stock|zero\s+stock|stock\s+below)\b/i.test(lower)
    || (!hasSpecificItemPrep && /\b(?:overall|total|all|available|current)\s+(?:stock|stok|inventory)\b/i.test(lower))
    || (!hasSpecificItemPrep && /\b(?:stock|stok|inventory)\s+(?:summary|overview|report|list|levels?)\b/i.test(lower));
  if (!isAggregateStockQuery && /\b(stock|stok|inventory|quantity\s+available|available\s+stock|how\s+much\s+stock|quantity\s+of|qty)\b/i.test(lower) && !/\b(closing\s+stock\s+report|stock\s+ledger|transfers?|tansfers?|trnsfers?|movements?)\b/i.test(lower)) {
    let itemRef = null;
    let warehouseFilter = null;
    let showAllWarehouses = false;

    if (/\b(all\s+warehouses?|each\s+warehouse|warehouse[- ]wise|across\s+warehouses?|every\s+warehouse)\b/i.test(lower)) {
      showAllWarehouses = true;
    }

    // Check specific warehouse filter vs general breakdown request
    const whMatch = clean.match(/\b(?:in|at)\s+([a-zA-Z0-9\s_-]+?)(?:\s*(?:warehouse|godown|store)|$)/i);
    if (whMatch && whMatch[1]) {
      const candidate = whMatch[1].trim();
      if (/^(each|all|any|every|the|this|our|warehouse|warehouses|warehouse-wise|warehouse wise)$/i.test(candidate)) {
        showAllWarehouses = true;
      } else {
        warehouseFilter = candidate;
      }
    }

    const textWithoutWh = clean
      .replace(/\b(?:in|at)\s+[a-zA-Z0-9\s_-]+?(?:\s*(?:warehouse|godown|store)|$)/i, '')
      .replace(/\b(warehouse-wise|warehouse wise|in each warehouse|in all warehouses)\b/i, '')
      .trim();

    // Pattern 1: stock phrase before item code/name (supports '/', '&', '(', ')', '+', ':', ',')
    // e.g. "stock of item IC2021ELITE", "Stock of LAT PULL / SEATED ROW", "available stock of IC2021ELITE"
    const prefixMatch = textWithoutWh.match(/\b(?:how\s+much\s+)?(?:available\s+)?(?:stock|stok|inventory|quantity|qty)(?:\s+(?:available|level))?(?:\s+(?:of|for|in))?(?:\s+(?:the|an?))?(?:\s+(?:item|product|material))?\s+([a-zA-Z0-9._\s/&()+:,#-]+)$/i);
    if (prefixMatch && prefixMatch[1]) {
      itemRef = cleanSearchTerm(prefixMatch[1].trim(), 'item');
    } else {
      // Pattern 2: item code/name before stock phrase
      // e.g. "IC2021ELITE stock", "LAT PULL / SEATED ROW available stock", "treadmill stock"
      const suffixMatch = textWithoutWh.match(/^([a-zA-Z0-9._\s/&()+:,#-]+?)\s+(?:available\s+)?(?:stock|stok|inventory|quantity|qty)\b/i);
      if (suffixMatch && suffixMatch[1]) {
        itemRef = cleanSearchTerm(suffixMatch[1].trim(), 'item');
      }
    }

    const filters = warehouseFilter ? { warehouse: warehouseFilter } : {};

    return {
      task: 'aggregate',
      intent: 'GET_STOCK_LEVEL',
      entity: 'item',
      entityRef: itemRef,
      itemCode: itemRef,
      itemName: itemRef,
      metrics: ['stock_available'],
      filters,
      showAllWarehouses,
      rawQuery: clean
    };
  }

  // 11b. Document Status (e.g. "Status of order 1234", "Status of purchase order PO-500", "Track invoice INV-001")
  const resolveDocStatusMeta = (rawKind, docNoStr) => {
    const k = (rawKind || '').toLowerCase().replace(/\s+/g, ' ').trim();
    if (k === 'purchase order' || k === 'po') {
      return { entity: 'purchase_order', docType: 'purchase_order' };
    }
    if (k === 'sales invoice' || k === 'invoice') {
      return { entity: 'sales_invoice', docType: 'sales_invoice' };
    }
    if (k === 'sales quotation' || k === 'quotation' || k === 'quote') {
      return { entity: 'sales_quotation', docType: 'sales_quotation' };
    }
    if (k === 'sales order' || k === 'order' || k === 'so') {
      return { entity: 'sales_order', docType: 'sales_order' };
    }
    if (!k && docNoStr) {
      if (/^po[-/_]/i.test(docNoStr)) return { entity: 'purchase_order', docType: 'purchase_order' };
      if (/^so[-/_]/i.test(docNoStr)) return { entity: 'sales_order', docType: 'sales_order' };
      if (/^inv[-/_]/i.test(docNoStr)) return { entity: 'sales_invoice', docType: 'sales_invoice' };
      if (/^qt[-/_]/i.test(docNoStr)) return { entity: 'sales_quotation', docType: 'sales_quotation' };
    }
    // Ambiguous / unknown document type (e.g. "status of document 1234"): do NOT guess
    return { entity: null, docType: null };
  };

  const docStatusKwPrefix = clean.match(/\b(?:status\s+of|track|check\s+status\s+of)\s+(purchase\s+order|sales\s+order|sales\s+invoice|sales\s+quotation|order|invoice|quotation|quote|po|so|document)\s+#?([a-zA-Z0-9/_-]+)\b/i);
  const docStatusKwSuffix = !docStatusKwPrefix && clean.match(/\b(purchase\s+order|sales\s+order|sales\s+invoice|sales\s+quotation|order|invoice|quotation|quote|po|so|document)\s+#?([a-zA-Z0-9/_-]+)\s+status\b/i);
  const docStatusPrefixNo = !docStatusKwPrefix && !docStatusKwSuffix && clean.match(/\b(?:status\s+of|track|check\s+status\s+of)\s+#?((?:po|so|inv|qt)[-/_][a-zA-Z0-9/_-]+)\b/i);

  if (docStatusKwPrefix || docStatusKwSuffix || docStatusPrefixNo) {
    const matchedKind = docStatusKwPrefix ? docStatusKwPrefix[1] : (docStatusKwSuffix ? docStatusKwSuffix[1] : null);
    const matchedDocNo = (docStatusKwPrefix ? docStatusKwPrefix[2] : (docStatusKwSuffix ? docStatusKwSuffix[2] : docStatusPrefixNo[1])).trim();
    const { entity, docType } = resolveDocStatusMeta(matchedKind, matchedDocNo);
    return {
      task: 'status',
      intent: 'GET_DOCUMENT_STATUS',
      entity,
      docType,
      docNo: matchedDocNo,
      metrics: []
    };
  }

  // 11c. Document Counts (Invoices, Orders, Quotations) — keep per-party SO counts flowing through fidelityGuard
  const docCountMatch = clean.match(/\b(?:how\s+many|count\s+(?:of)?|number\s+of|total\s+count\s+of)\s+(?:the\s+)?(sales\s+invoices?|invoices?|sales\s+orders?|orders?|sales\s+quotations?|quotations?|quotes?)\b/i)
    || clean.match(/\b(sales\s+invoices?|invoices?|sales\s+orders?|orders?|quotations?|quotes?)\s+count\b/i);
  if (docCountMatch && !/\b(pending|overdue|open|unfulfilled)\b/i.test(lower)) {
    const docPhrase = docCountMatch[1].toLowerCase();
    const partyMatch = clean.match(/\b(?:for|of)\s+([a-zA-Z0-9._-]+(?:\s+[a-zA-Z0-9._-]+)?)(?:\s+(?:this|last|previous|in|for|from|on|today|yesterday)|\s*$)/i);
    const ignoredParty = /^(this|last|previous|next|all|month|year|week|quarter|today|yesterday|tomorrow|january|february|march|april|may|june|july|august|september|october|november|december|\d.*)$/i;
    const partyRef = (partyMatch && partyMatch[1] && !ignoredParty.test(partyMatch[1].trim())) ? partyMatch[1].trim() : null;
    if (/quotation|quote/.test(docPhrase)) {
      return {
        task: 'aggregate',
        intent: 'GET_QUOTATION_COUNT',
        entity: 'sales_quotation',
        entityRef: partyRef,
        metrics: [],
        period: extractedPeriod || 'this year',
        ...(fromDate && toDate ? { fromDate, toDate } : {})
      };
    }
    if (/invoice/.test(docPhrase)) {
      return {
        task: 'aggregate',
        intent: 'GET_INVOICE_COUNT',
        entity: 'sales_invoice',
        entityRef: partyRef,
        metrics: [],
        period: extractedPeriod || 'this year',
        ...(fromDate && toDate ? { fromDate, toDate } : {})
      };
    }
    if (/order/.test(docPhrase)) {
      return {
        task: 'aggregate',
        intent: 'GET_ORDER_COUNT',
        entity: 'sales_order',
        entityRef: partyRef,
        metrics: ['sales_order_count'],
        period: extractedPeriod || 'this year',
        ...(fromDate && toDate ? { fromDate, toDate } : {})
      };
    }
  }

  // 11d. Total Purchase / Procurement Spend (preserving top vendors & PO vendor listing unsupported checks)
  if (/\b(purchases?|purchasing|procurement)\b/i.test(lower) &&
      !/\b(purchase\s*orders?|pos?\b|pending|open|overdue|top\s+\d*\s*vendors?)\b/i.test(lower)) {
    const vendMatch = clean.match(/\b(?:for|from|of)\s+(?:vendor\s+|supplier\s+)?([a-zA-Z0-9._-]+)(?:\s+(?:this|last|previous|in|on|today|yesterday)|\s*$)/i);
    const ignoredVend = /^(this|last|previous|next|all|total|value|amount|spend|month|year|week|quarter|today|yesterday|tomorrow|january|february|march|april|may|june|july|august|september|october|november|december|from|between|\d.*)$/i;
    const vendorRef = (vendMatch && vendMatch[1] && !ignoredVend.test(vendMatch[1].trim())) ? vendMatch[1].trim() : null;
    return {
      task: 'aggregate',
      intent: 'GET_PURCHASE_TOTAL',
      entity: 'purchase_order',
      entityRef: vendorRef,
      metrics: ['purchase_order_total'],
      period: extractedPeriod || 'this year',
      ...(fromDate && toDate ? { fromDate, toDate } : {})
    };
  }

  // 11e. Receipts / Customer Collections Total
  if (/\b(receipts?|collections?|incoming\s*payments?|money\s+received)\b/i.test(lower) &&
      !/\b(purchase\s*receipts?|goods?\s*receipts?|grn)\b/i.test(lower)) {
    const custMatch = clean.match(/\b(?:for|from|of)\s+(?:customer\s+)?([a-zA-Z0-9._-]+)(?:\s+(?:this|last|previous|in|on|today|yesterday)|\s*$)/i);
    const ignoredCust = /^(this|last|previous|next|all|total|value|amount|month|year|week|quarter|today|yesterday|tomorrow|january|february|march|april|may|june|july|august|september|october|november|december|customers?|from|between|\d.*)$/i;
    const custRef = (custMatch && custMatch[1] && !ignoredCust.test(custMatch[1].trim())) ? custMatch[1].trim() : null;
    return {
      task: 'aggregate',
      intent: 'GET_RECEIPTS_TOTAL',
      entity: 'incoming_payment',
      entityRef: custRef,
      metrics: [],
      period: extractedPeriod || 'this month',
      ...(fromDate && toDate ? { fromDate, toDate } : {})
    };
  }

  // 11f. Payments / Outgoing Vendor Payments Total
  if (/\b(outgoing\s*payments?|vendor\s*payments?|payments?\s+(?:total|made|paid|value|amount)|total\s+payments?)\b/i.test(lower) &&
      !/\b(pending|overdue|incoming)\b/i.test(lower)) {
    const vendMatch = clean.match(/\b(?:for|to|of)\s+(?:vendor\s+|supplier\s+)?([a-zA-Z0-9._-]+)(?:\s+(?:this|last|previous|in|on|today|yesterday)|\s*$)/i);
    const ignoredVend = /^(this|last|previous|next|all|total|value|amount|month|year|week|quarter|today|yesterday|tomorrow|january|february|march|april|may|june|july|august|september|october|november|december|vendors?|suppliers?|from|between|\d.*)$/i;
    const vendRef = (vendMatch && vendMatch[1] && !ignoredVend.test(vendMatch[1].trim())) ? vendMatch[1].trim() : null;
    return {
      task: 'aggregate',
      intent: 'GET_PAYMENTS_TOTAL',
      entity: 'outgoing_payment',
      entityRef: vendRef,
      metrics: [],
      period: extractedPeriod || 'this month',
      ...(fromDate && toDate ? { fromDate, toDate } : {})
    };
  }

  // 12. Employee Sales / Total Sales (e.g. "sales of VinothKumar in June", "yesterday sale value", "how much did we sell yesterday?")
  // Skip if user explicitly asked for a non-employee dimension breakdown (e.g. "sales by branch wise", "item wise sales")
  const hasOtherDimBreakdown = /\b(?:by|per|each)\s+(?:customer|client|vendor|supplier|item|product|branch|warehouse|category|city|region|status)s?\b/i.test(lower)
    || /\b(?:customer|client|vendor|supplier|item|product|branch|warehouse|category|city|region|status)s?\s*[-]?\s*wise\b/i.test(lower);
  if (!hasOtherDimBreakdown && /\b(sales?|revenue|turnover|sell|sold|billing)\b/i.test(lower) && !/\b(sales?\s*(?:orders?|quotations?|enquir(?:y|ies)|deliver(?:y|ies)|return)|orders?|aging|ageing|ledger)\b/i.test(lower)) {
    const isMy = /\b(my|mine|i)\b/i.test(lower);
    let empRef = isMy ? 'my' : null;

    const excludedWords = /^(the|a|an|all|our|this|last|previous|next|total|what|how|show|get|fetch|give|tell|pending|top|open|my|month|year|week|quarter|fy|day|days|today|today's|yesterday|yesterday's|tomorrow|tomorrow's|start|beginning|end|from|to|between|until|through|monday|tuesday|wednesday|thursday|friday|saturday|sunday|mon|tue|tues|wed|thu|thur|thurs|fri|sat|sun|jan|january|feb|february|mar|march|apr|april|may|jun|june|jul|july|aug|august|sep|sept|september|oct|october|nov|november|dec|december|sale|sales|value|amount|revenue|turnover|sell|sold|billing|did|we|us|me|much|evlo|sollu|kaatu|register|report|customers?|employees?|items?|orders?|invoices?|company|everyone|overall|branch|showroom)$/i;
    const isDateLikeToken = (tok) => {
      if (!tok) return true;
      const t = tok.replace(/'s$/i, '').trim();
      if (!t || excludedWords.test(t)) return true;
      if (/^\d+(?:[-/.]\d+)*$/.test(t)) return true;
      if (/^\d{1,2}(?:st|nd|rd|th)?$/i.test(t)) return true;
      return false;
    };

    // Strip resolved date range phrases and temporal possessives before inspecting for an employee name
    const cleanForEmp = extractAndRemoveDateRange(clean).cleanText
      .replace(/\b(today|yesterday|tomorrow)'s\b/gi, '$1')
      .replace(/\s+/g, ' ')
      .trim();

    if (!isMy) {
      // Check prefix name first: "ZZZ employee total sales this year", "VinothKumar total sales this month"
      const prefixMatch = cleanForEmp.match(/^([a-zA-Z0-9._-]+)\s+(?:employee\s+)?(?:total\s+)?(?:sales?|revenue|turnover)\b/i);
      if (prefixMatch && prefixMatch[1] && !isDateLikeToken(prefixMatch[1])) {
        empRef = prefixMatch[1].trim();
      } else {
        // "sales of VinothKumar in June", "sales of Arun in September"
        const match = cleanForEmp.match(/\b(?:sales?\s+(?:of|for)|(?:of|for))\s+([a-zA-Z0-9._-]+)(?:\s+(?:in|for)\s+([a-zA-Z]+)|\s+(?:this|last|previous|today|yesterday|tomorrow)|\s*$)/i);
        if (match && match[1] && !isDateLikeToken(match[1])) {
          empRef = match[1].trim();
          if (match[2] && !isDateLikeToken(match[2])) {
            extractedPeriod = match[2].trim();
          }
        }
      }
    }

    // Explicit check for "All Employees" / Company / Everyone
    const isAllEmployees = /\b(all\s+employees?|everyone|all|company|overall)\b/i.test(lower);
    if (isAllEmployees) {
      empRef = null;
    }

    return {
      task: 'aggregate',
      entity: 'employee',
      entityRef: empRef,
      metrics: ['sales_invoiced_total'],
      period: extractedPeriod || 'this month',
      ...(fromDate && toDate ? { fromDate, toDate } : {})
    };
  }

  // 13. Enquiries / Leads count
  if (/\b(enquir(?:y|ies)|leads?)\b/i.test(lower)) {
    return {
      task: 'count',
      entity: 'sales_enquiry',
      metrics: ['sales_enquiry_count'],
      period: extractedPeriod || 'this year',
      ...(fromDate && toDate ? { fromDate, toDate } : {})
    };
  }

  // 14. Target of Employee (e.g. "target of Arun", "Arun target")
  if (/\btargets?\b/i.test(lower)) {
    let empRef = null;
    const targetMatch = clean.match(/\btargets?\s+(?:of|for)?\s*([a-zA-Z0-9._-]+)/i) || clean.match(/^([a-zA-Z0-9._-]+)\s+targets?\b/i);
    if (targetMatch && targetMatch[1]) {
      empRef = targetMatch[1].trim();
    }
    return {
      task: 'aggregate',
      entity: 'employee',
      entityRef: empRef,
      metrics: ['employee_target'],
      intent: 'GET_EMPLOYEE_TARGET'
    };
  }

  // 15. Fallback to matched code pattern if query is asking for balance, details, or just the code
  const hasConflictingTaskWord = /\b(orders?|history|invoices?|bills?|enquir|quotation|deliver|items?|stock|payments?|receipts?)\b/i.test(lower);
  if (!hasConflictingTaskWord) {
    if (matchedCode) {
      if (codeEntityType === 'vendor') {
        return { task: 'aggregate', entity: 'vendor', entityRef: matchedCode, metrics: ['vendor_account_balance'] };
      } else if (codeEntityType === 'customer') {
        return { task: 'aggregate', entity: 'customer', entityRef: matchedCode, metrics: ['customer_account_balance'] };
      } else if (codeEntityType === 'employee') {
        return { task: 'details', entity: 'employee', entityRef: matchedCode };
      }
    }

    // Fallback to customer code pattern check
    const codeCheck = matchCodePattern(clean);
    if (codeCheck) {
      if (codeCheck.key === 'customer') {
        return { task: 'aggregate', entity: 'customer', entityRef: clean, metrics: ['customer_account_balance'] };
      } else if (codeCheck.key === 'vendor') {
        return { task: 'aggregate', entity: 'vendor', entityRef: clean, metrics: ['vendor_account_balance'] };
      } else if (codeCheck.key === 'employee') {
        return { task: 'details', entity: 'employee', entityRef: clean };
      }
    }
  }

  // Do NOT default to customer balance! Return null so controller can use generic query or report unrecognized.
  return null;
}

module.exports = {
  extractPeriodText,
  matchSpecByKeywords,
  extractEmployeeFilterTerm
};
