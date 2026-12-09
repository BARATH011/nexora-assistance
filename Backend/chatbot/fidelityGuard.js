/**
 * Fidelity Guard & Unsupported Registry for Nexora Chatbot
 * 
 * Rules:
 * 1. Keyword fallback NEVER defaults to a balance spec silently.
 * 2. Every entity mention, party type, branch, period, month, and amount in the question
 *    MUST be consumed by the spec.
 * 3. If unconsumed terms or unsupported tasks are detected, clarify with options or say:
 *    "I can't do <X> yet. I can do: <2-3 supported things>".
 * 4. Extends the unsupported registry with:
 *    - sales enquiry/quotation/delivery registers
 *    - purchase orders listed by vendor or period
 *    - credit memos
 *    - journal entries by customer
 *    - spare requests
 *    - bp history
 *    - item history
 *    - top vendors by purchases
 *    - customer/month sales order counts
 */

const UNSUPPORTED_FEATURES = [
  {
    pattern: /\b(bp\s*history|partner\s*history|history\s+of\s+(?:bp|customer|vendor|[cv]\d+))\b/i,
    feature: 'business partner history',
    alternatives: ['Customer account balance', 'Customer aging report', 'General ledger']
  },
  {
    pattern: /\b(?:how\s+many|count\s+of)\s+sales\s*orders?\s+(?:for|of)\s+[a-zA-Z0-9]/i,
    feature: 'sales order counts for a specific customer or period',
    alternatives: ['Customer account balance', 'Customer aging report', 'Overall pending sales orders']
  },
  {
    pattern: /\bpurchase\s*orders?\s+of\s+vendor\s+[a-zA-Z0-9]/i,
    feature: 'listing purchase orders by vendor or period',
    alternatives: ['Overall pending purchase orders', 'Vendor account balance']
  },
  {
    pattern: /\btop\s+(?:\d+\s+)?vendors?\s+(?:by\s+)?(purchases?|buying|volume)\b/i,
    feature: 'ranking vendors by purchases',
    alternatives: ['Top 10 customers by sales', 'Top 10 customers by outstanding', 'Pending purchase orders']
  },
  {
    pattern: /\b(credit\s*memos?|credit\s*notes?)\b/i,
    feature: 'sales credit memos',
    alternatives: ['Customer account balance', 'Customer aging report']
  },
  {
    pattern: /\bjournal\s*entries?\s+(?:by|for|of)\s+(?:customer|vendor|[cv]\d+)/i,
    feature: 'journal entries by customer',
    alternatives: ['General ledger of customer', 'Customer account balance']
  },
  {
    pattern: /\b(spare\s*requests?|spares?\s*request)\b/i,
    feature: 'spare requests',
    alternatives: ['Available stock of items', 'Pending sales orders']
  },
  {
    pattern: /\b(?:items?|products?|stock)\s+(?:with\s+stock\s+)?(?:below|under|less\s+than|above|greater\s+than)\s+\d+/i,
    feature: 'filtering items by stock threshold',
    alternatives: ['Available stock of an item', 'Pending sales orders']
  },
  {
    pattern: /\b(item\s*history|product\s*history|stock\s*movement\s*history)\b/i,
    feature: 'item transaction history',
    alternatives: ['Available stock in warehouse', 'Item catalog price']
  },
  {
    pattern: /\b(?:list|show|display)\s+(?:all\s+)?(?:sales\s+enquir(?:y|ies)|enquiry\s+register)\b/i,
    feature: 'sales enquiry registers',
    alternatives: ['Total sales enquiry count', 'Pending sales orders']
  },
  {
    pattern: /\b(?:list|show|display)\s+(?:all\s+)?(?:sales\s+quotations?|quotation\s+register)\b/i,
    feature: 'sales quotation registers',
    alternatives: ['Pending sales orders', 'Total sales this month']
  },
  {
    pattern: /\b(?:list|show|display)\s+(?:all\s+)?(?:sales\s+deliver(?:y|ies)|delivery\s+register)\b/i,
    feature: 'sales delivery registers',
    alternatives: ['Overdue deliveries (pending orders)', 'Customer aging report']
  }
];

/**
 * Check if the query asks for an explicitly unsupported feature
 */
function detectUnsupportedQuery(rawQuery) {
  if (!rawQuery || typeof rawQuery !== 'string') return null;

  for (const item of UNSUPPORTED_FEATURES) {
    if (item.pattern.test(rawQuery)) {
      return {
        isUnsupported: true,
        feature: item.feature,
        alternatives: item.alternatives,
        reply: `I can't do ${item.feature} yet. I can do: ${item.alternatives.join(', ')}.`
      };
    }
  }

  // "pending sales invoices" check -> ambiguous between open invoices and pending sales orders
  if (/\bpending\s+(?:sales\s+)?invoices?\b/i.test(rawQuery)) {
    return {
      isAmbiguous: true,
      options: ['Overdue / open sales items', 'Pending sales orders'],
      reply: 'Did you mean **overdue / open sales items** or **pending sales orders**?'
    };
  }

  return null;
}

/**
 * Verify fidelity between raw question and compiled spec.
 * Ensures the spec does not silently ignore key question components.
 */
function checkSpecFidelity(rawQuery, spec) {
  if (!rawQuery || !spec) return { pass: true };
  const lower = rawQuery.toLowerCase();

  // If question was for history, count of SO, or general POs, but spec became customer balance:
  if (spec.task === 'aggregate' && spec.metrics?.includes('customer_account_balance')) {
    if (/\b(history|sales\s*orders?|so|purchase\s*orders?|po|invoices?|stock)\b/i.test(lower) && !/\b(balance|outstanding|due|owe|owes)\b/i.test(lower)) {
      const unsupported = detectUnsupportedQuery(rawQuery);
      if (unsupported) {
        return { pass: false, response: unsupported };
      }
      return {
        pass: false,
        response: {
          reply: `I can't do that report yet. I can do: Customer balance, Customer aging, or Pending sales orders.`,
          alternatives: ['Customer balance', 'Customer aging report', 'Pending sales orders']
        }
      };
    }
  }

  // Top vendors with no valid metric:
  if (spec.entity === 'vendor' && (spec.task === 'report' || spec.kind === 'top')) {
    if (/\b(by\s+)?(purchases?|buying|volume)\b/i.test(lower) || !spec.metrics || spec.metrics.length === 0) {
      return {
        pass: false,
        response: {
          reply: `I can't rank vendors by purchases yet. I can do: Top 10 customers by sales, Top 10 customers by outstanding, or Pending purchase orders.`,
          alternatives: ['Top 10 customers by sales', 'Top 10 customers by outstanding', 'Pending purchase orders']
        }
      };
    }
  }

  return { pass: true };
}

module.exports = {
  detectUnsupportedQuery,
  checkSpecFidelity,
  UNSUPPORTED_FEATURES
};
