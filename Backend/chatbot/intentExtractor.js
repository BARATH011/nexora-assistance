const { cleanSearchTerm } = require('./entityResolver');
const { extractAndRemoveDateRange } = require('./dateResolver');

function extractLocally(message) {
  const dateRes = extractAndRemoveDateRange(message);
  if (dateRes.hasError) {
    return {
      intent: 'FALLBACK',
      isError: true,
      errorReply: dateRes.errorReply,
      needsClarification: Boolean(dateRes.needsClarification)
    };
  }
  const text = (dateRes.cleanText || message || '').trim();
  const lower = text.toLowerCase();

  const result = {
    intent: 'FALLBACK',
    customerCode: undefined,
    customerName: undefined,
    vendorName: undefined,
    employeeName: undefined,
    itemName: undefined,
    itemCode: undefined,
    docNo: undefined,
    docType: undefined,
    period: dateRes.dateRange ? dateRes.dateRange.formattedSpan : undefined,
    fromDate: dateRes.dateRange ? dateRes.dateRange.fromDate : undefined,
    toDate: dateRes.dateRange ? dateRes.dateRange.toDate : undefined,
    limit: undefined
  };

  // 1. Extract Customer / Vendor codes like C8604, V1002, BP-001
  const bpCodeMatch = text.match(/\b([cCvV]\d{3,6}|[bB][pP]-?\d+)\b/);
  if (bpCodeMatch) {
    const code = bpCodeMatch[1].toUpperCase();
    if (code.startsWith('V')) {
      result.customerCode = code; // Can be vendor or customer
    } else {
      result.customerCode = code;
    }
  }

  // 2. Extract Document Numbers (e.g. SO-1001, INV/26/001, PO-500, 1234)
  const docMatch = text.match(/\b((?:SO|INV|PO|QT|ENQ)[-/]\d+[-/\w]*|\b(?:order|invoice|po|quotation)\s+(?:no\.?|#)?\s*([A-Za-z0-9/-]+))\b/i);
  if (docMatch) {
    result.docNo = (docMatch[2] || docMatch[1]).trim();
  }

  // 3. Extract Item Code / Name if mentioned
  const itemMatch = text.match(/\b(?:stock|inventory|quantity|qty)\s+(?:of|for)?\s+([A-Za-z0-9\s_-]+?)(?:\s+(?:in|at|this|today)|$)/i);
  if (itemMatch && itemMatch[1]) {
    const clean = cleanSearchTerm(itemMatch[1].trim(), 'item');
    if (clean && !/^(the|a|all|our|current|item|items)$/i.test(clean)) {
      result.itemName = clean;
      result.itemCode = clean;
    }
  }

  // 4. Extract relative period
  if (/\b(this|current)\s+month\b/i.test(text)) {
    result.period = 'this month';
  } else if (/\blast\s+month\b/i.test(text)) {
    result.period = 'last month';
  } else if (/\b(this|current)\s+week\b/i.test(text)) {
    result.period = 'this week';
  } else if (/\blast\s+week\b/i.test(text)) {
    result.period = 'last week';
  } else if (/\btoday\b/i.test(text)) {
    result.period = 'today';
  } else if (/\byesterday\b/i.test(text)) {
    result.period = 'yesterday';
  } else if (/\b(this|current)\s+quarter\b/i.test(text)) {
    result.period = 'this quarter';
  } else if (/\blast\s+quarter\b/i.test(text)) {
    result.period = 'last quarter';
  } else if (/\b(this|current)\s+(financial\s+year|fy)\b/i.test(text) || /\b(this|current)\s+year\b/i.test(text)) {
    result.period = 'current financial year';
  } else if (/\blast\s+(financial\s+year|fy|year)\b/i.test(text) || /\bprevious\s+year\b/i.test(text)) {
    result.period = 'last financial year';
  } else if (/\btill\s+date\b/i.test(text) || /\bto\s+date\b/i.test(text)) {
    result.period = 'till date';
  } else {
    // Explicit date range e.g. "from 1 June to 16 Oct" or "June to October"
    const rangeMatch = text.match(/\b(?:from\s+)?(\d{1,2}\s+[a-zA-Z]+|[a-zA-Z]+)\s+to\s+(\d{1,2}\s+[a-zA-Z]+|[a-zA-Z]+)\b/i);
    if (rangeMatch) {
      result.period = `${rangeMatch[1]} to ${rangeMatch[2]}`;
    } else {
      const singleMonthMatch = text.match(/\b(?:for|in)?\s*(january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec)\b/i);
      if (singleMonthMatch) {
        result.period = singleMonthMatch[1];
      }
    }
  }

  // 5. Extract limit for "top N"
  const topMatch = text.match(/\btop\s+(\d+)\b/i);
  if (topMatch) {
    result.limit = parseInt(topMatch[1], 10);
  }

  // 6. Intent Classification (ordered by specificity)

  // Document Status
  if (/\b(status\s+of|check\s+status|track)\b/i.test(lower) && /\b(order|invoice|po|quotation|delivery)\b/i.test(lower)) {
    result.intent = 'GET_DOCUMENT_STATUS';
    return result;
  }

  // Pending / Open / Overdue Purchase Orders
  if (/\b(pending|open|unfulfilled|overdue)\s+(purchase\s+order|po)s?\b/i.test(lower) || (/\b(purchase\s+order|po)s?\b/i.test(lower) && /\b(pending|overdue)\b/i.test(lower))) {
    result.intent = 'GET_PENDING_PURCHASE_ORDERS';
    extractEntitiesFromText(text, result);
    return result;
  }

  // Pending / Open / Overdue Sales Orders & Overdue Deliveries
  const isOverdueOrders = /\boverdue\b/i.test(lower) && /\b(orders?|pending|so|sales\s*orders?|deliveries|delivery)\b/i.test(lower) && !/\b(invoices?|bills?|payments?|receivables?|payables?|purchase\s*order|po)\b/i.test(lower);
  const isPendingSales = (/\b(pending|open|unfulfilled)\s+(sales\s+order|order)s?\b/i.test(lower) || /\boverdue\s+deliveries\b/i.test(lower) || /\boverdue\s+delivery\b/i.test(lower) || /\b(pending|open)\s+sales\b/i.test(lower)) && !/\b(purchase\s+order|po)s?\b/i.test(lower);

  if (isOverdueOrders || isPendingSales) {
    result.intent = 'GET_PENDING_ORDERS';
    extractEntitiesFromText(text, result);
    return result;
  }

  // Stock / Inventory Level
  if (/\b(stock|inventory|qty|quantity\s+available|stock\s+level)\b/i.test(lower) && !/\baging\b/i.test(lower)) {
    result.intent = 'GET_STOCK_LEVEL';
    return result;
  }

  // Receipts / Collections Total
  if (/\b(receipt|collection|incoming\s+payment)s?\s*(total|amount|summary)?\b/i.test(lower) || /\btotal\s+(receipts|collections)\b/i.test(lower)) {
    result.intent = 'GET_RECEIPTS_TOTAL';
    extractEntitiesFromText(text, result);
    return result;
  }

  // Payments / Vendor Payments Total
  if (/\b(vendor\s+payment|outgoing\s+payment|payment)s?\s*(total|amount|summary)?\b/i.test(lower) || /\btotal\s+payments\b/i.test(lower)) {
    result.intent = 'GET_PAYMENTS_TOTAL';
    extractEntitiesFromText(text, result);
    return result;
  }

  // Purchase Total
  if (/\b(purchase|purchases|purchase\s+spend|buying)\s*(total|amount)?\b/i.test(lower) && !/\border\b/i.test(lower)) {
    result.intent = 'GET_PURCHASE_TOTAL';
    extractEntitiesFromText(text, result);
    return result;
  }

  // Vendor Balance
  if (/\b(vendor\s+balance|supplier\s+balance|how\s+much\s+(do\s+we\s+)?owe\s+vendor)\b/i.test(lower) || (result.customerCode && result.customerCode.startsWith('V'))) {
    result.intent = 'GET_VENDOR_BALANCE';
    extractEntitiesFromText(text, result);
    return result;
  }

  // BP Details (contact number, sales employee, branch, credit limit, payment terms)
  if (/\b(contact|phone|mobile|email|address|credit\s+limit|payment\s+term|details\s+of|sales\s+person\s+for|sales\s+employee\s+for|info\s+of)\b/i.test(lower)) {
    result.intent = 'GET_BP_DETAILS';
    extractEntitiesFromText(text, result);
    return result;
  }

  // BP History (recent documents / transactions)
  if (/\b(recent\s+(invoices|orders|payments|transactions)|history\s+of|last\s+transactions)\b/i.test(lower)) {
    result.intent = 'GET_BP_HISTORY';
    extractEntitiesFromText(text, result);
    return result;
  }

  // Outstanding Summary / Top Debtors
  if (/\b(top\s+\d+|outstanding\s+summary|top\s+customers|highest\s+outstanding|who\s+owes\s+most|who\s+owes\s+us\s+most)\b/i.test(lower)) {
    result.intent = 'GET_OUTSTANDING_SUMMARY';
    if (!result.limit) result.limit = 10;
    return result;
  }

  // Customer Aging / Overdue Invoices / Outstanding of party
  // "overdue" together with invoices, payments, receivables, customers or outstanding still means aging
  const isAgingKeyword = /\b(aging|ageing|receivable\s+aging)\b/i.test(lower);
  const isOverdueAging = /\boverdue\b/i.test(lower) && (/\b(invoices?|bills?|payments?|receivables?|customers?|vendors?|suppliers?|outstanding)\b/i.test(lower) || result.customerCode);
  const isPartyOutstanding = /\boutstanding\b/i.test(lower) && (result.customerCode || /\b(?:of|for)\s+[a-zA-Z0-9]/i.test(lower)) && !/\b(top|summary|highest)\b/i.test(lower);
  if (isAgingKeyword || isOverdueAging || isPartyOutstanding) {
    result.intent = 'GET_CUSTOMER_AGING';
    extractEntitiesFromText(text, result);
    return result;
  }

  // Account Balance / "how much does X owe"
  if (/\b(account\s+balance|balance\s+of|balance\s+for|current\s+balance|bp\s+balance|how\s+much\s+does\s+.*?owe)\b/i.test(lower) || (result.customerCode && /\bbalance\b/i.test(lower))) {
    result.intent = 'GET_ACCOUNT_BALANCE';
    extractEntitiesFromText(text, result);
    return result;
  }

  // Enquiry Count
  if (/\b(enquir(y|ies)|sales\s+enquir(y|ies))\b/i.test(lower)) {
    result.intent = 'GET_ENQUIRY_COUNT';
    extractEntitiesFromText(text, result);
    return result;
  }

  // Quotation Count
  if (/\b(quotation|quotations|quote|quotes)\b/i.test(lower)) {
    result.intent = 'GET_QUOTATION_COUNT';
    extractEntitiesFromText(text, result);
    return result;
  }

  // Order Count
  if (/\b(order\s+count|total\s+orders|number\s+of\s+orders)\b/i.test(lower)) {
    result.intent = 'GET_ORDER_COUNT';
    extractEntitiesFromText(text, result);
    return result;
  }

  // Invoice Count
  if (/\b(invoice\s+count|total\s+invoices|number\s+of\s+invoices)\b/i.test(lower)) {
    result.intent = 'GET_INVOICE_COUNT';
    extractEntitiesFromText(text, result);
    return result;
  }

  // Employee Target / Target vs Achievement
  if (/\b(target|sales\s+target|achievement|quota)\b/i.test(lower)) {
    result.intent = 'GET_EMPLOYEE_TARGET';
    extractEmployeeFromText(text, result);
    return result;
  }

  // Employee Sales (e.g. "Varun total sales this month", "sales of Varun", "my sales")
  extractEmployeeFromText(text, result);
  if (result.employeeName && /\bsales\b/i.test(lower)) {
    result.intent = 'GET_EMPLOYEE_SALES';
    return result;
  }
  if (/\b(sales\s+of|sales\s+by|my\s+sales|employee\s+sales)\b/i.test(lower)) {
    result.intent = 'GET_EMPLOYEE_SALES';
    return result;
  }

  // General Sales Total
  if (/\b(total\s+sales|overall\s+sales|company\s+sales|sales\s+total)\b/i.test(lower)) {
    result.intent = 'GET_SALES_TOTAL';
    extractEntitiesFromText(text, result);
    return result;
  }

  // General Ledger
  if (/\b(ledger|general\s+ledger|statement\s+of\s+account|soa)\b/i.test(lower)) {
    result.intent = 'GET_LEDGER';
    extractEntitiesFromText(text, result);
    return result;
  }

  return result;
}

function extractEntitiesFromText(text, result) {
  if (result.customerCode) return;

  // Patterns like "balance of SKALE FITNESS", "enquiries for SKALE FITNESS", "how much does SKALE owe"
  const mOwe = text.match(/how\s+much\s+does\s+([A-Za-z0-9\s&._-]+?)\s+owe/i);
  if (mOwe && mOwe[1]) {
    const clean = cleanSearchTerm(mOwe[1].trim(), 'customer');
    if (clean) result.customerName = clean;
    return;
  }

  const m = text.match(/\b(?:of|for|about)\s+([A-Za-z0-9\s&._-]+?)(?:\s+(?:this|last|from|for|in|between|\d{4})|$)/i);
  if (m && m[1]) {
    const clean = cleanSearchTerm(m[1].trim(), 'customer');
    if (clean && !/^(the|a|an|customer|vendor|this|current|month|year|today|yesterday)$/i.test(clean)) {
      const codeMatch = clean.match(/^([cCvV]\d{3,6})$/);
      if (codeMatch) {
        result.customerCode = codeMatch[1].toUpperCase();
      } else {
        result.customerName = clean;
      }
    }
  }
}

function extractEmployeeFromText(text, result) {
  if (/\bmy\b/i.test(text)) {
    result.employeeName = 'my';
    return;
  }

  const m1 = text.match(/\b(?:of|for)\s+([A-Za-z]+)(?:\s+(?:this|last|for|in|\d{4})|$)/i);
  if (m1 && m1[1] && !/^(the|a|this|last|current|all)$/i.test(m1[1])) {
    result.employeeName = m1[1].trim();
    return;
  }

  const m2 = text.match(/\b([A-Za-z]+)\s+(?:total\s+sales|sales|target)\b/i);
  if (m2 && m2[1] && !/^(my|the|total|employee|annual|all)$/i.test(m2[1])) {
    result.employeeName = m2[1].trim();
  }
}

async function extractIntentAndParams(message) {
  return extractLocally(message);
}

module.exports = {
  extractLocally,
  extractIntentAndParams
};

