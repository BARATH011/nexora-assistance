/**
 * Sample Retail Domain Pack - Entry Point
 * 
 * Implements the Domain Pack Contract for a retail business.
 * Fully parameterised to run against the reusable NLU Core.
 */

const config = require('./config');
const fakeAdapter = require('./adapter/fakeAdapter');
const entities = require('./entities');
const tasks = require('./tasks');
const synonyms = require('./semantic/synonyms');
const greetingsMsg = require('./messages/greetings.json');
const helpMsg = require('./messages/help.json');
const outOfScopeMsg = require('./messages/outOfScope.json');
const unsupportedRules = require('./messages/unsupported.json');

const stockOfProductHandler = require('./handlers/stockOfProduct.handler');
const customerBalanceHandler = require('./handlers/customerBalance.handler');
const topProductsBySalesHandler = require('./handlers/topProductsBySales.handler');
const pendingOrdersHandler = require('./handlers/pendingOrders.handler');

const { normalizeUserQuery } = require('../../nlu-core/normalizer');
const { extractRowLimit, extractAmountComparisons } = require('../../nlu-core/amountParser');
const { resolveDates } = require('../../nlu-core/dateResolver');

const handlers = {
  stockOfProduct: stockOfProductHandler.handle,
  customerBalance: customerBalanceHandler.handle,
  topProductsBySales: topProductsBySalesHandler.handle,
  pendingOrders: pendingOrdersHandler.handle
};

/**
 * Check if the phrase matches protected retail expressions
 */
function isProtectedExistingPhrase(cleanMessage) {
  const lower = (cleanMessage || '').toLowerCase();
  for (const taskKey of Object.keys(tasks)) {
    const task = tasks[taskKey];
    for (const phrase of task.protectedPhrases || []) {
      if (lower.includes(phrase.toLowerCase())) return true;
    }
  }
  return false;
}

/**
 * In-memory conversation state for multi-turn testing
 */
const retailMemory = new Map();

/**
 * High-level NLU Query Pipeline for Sample Retail
 * Demonstrates 100% reuse of NLU core utilities (normalizer, amountParser, dateResolver, formatters, DataAdapter).
 */
async function processQuery(rawQuery, context = {}) {
  const convId = context.convId || 'default-retail-session';
  const mem = retailMemory.get(convId) || { lastTask: null, lastEntity: null, lastRef: null };

  // 1. Normalize with Retail Pack Config
  const norm = normalizeUserQuery(rawQuery, config);
  const clean = norm.normalized || norm.clean || '';
  const lower = clean.toLowerCase();

  // 2. Question-only check
  if (norm.isQuestionOnly) {
    return {
      reply: config.messages.gentleReply,
      intent: 'HELP',
      category: 'HELP',
      needsClarification: false,
      suggestions: helpMsg.examples,
      table: null,
      data: null
    };
  }

  // 3. Greeting / Help / Fast Rules
  if (norm.isGreeting || /^(hi|hello|hey|good\s*(morning|afternoon|evening))\b/i.test(lower)) {
    return {
      reply: greetingsMsg.template,
      intent: 'GREETING',
      category: 'GREETING',
      needsClarification: false,
      suggestions: greetingsMsg.suggestions,
      table: null,
      data: null
    };
  }

  if (/^(help|what\s+can\s+you\s+do|commands|capabilities)\b/i.test(lower)) {
    return {
      reply: `${helpMsg.summary}\n• ` + helpMsg.capabilities.join('\n• '),
      intent: 'HELP',
      category: 'HELP',
      needsClarification: false,
      suggestions: helpMsg.examples,
      table: null,
      data: null
    };
  }

  if (/^(thanks|thank\s*you|thx)\b/i.test(lower)) {
    return {
      reply: 'You are welcome! Let me know if you need help with anything else in RetailStore ERP.',
      intent: 'THANKS',
      category: 'THANKS',
      needsClarification: false,
      table: null,
      data: null
    };
  }

  if (/^(bye|goodbye|see\s*you)\b/i.test(lower)) {
    return {
      reply: 'Goodbye! Have a great retail day. 👋',
      intent: 'GOODBYE',
      category: 'GOODBYE',
      needsClarification: false,
      table: null,
      data: null
    };
  }

  // 4. Unsupported query check (Guardrail - NO data query executed)
  for (const rule of unsupportedRules) {
    const rx = new RegExp(rule.pattern, 'i');
    if (rx.test(clean)) {
      return {
        reply: rule.reply,
        intent: 'UNSUPPORTED',
        category: 'OUT_OF_SCOPE',
        needsClarification: false,
        isUnsupported: true,
        dataQueryExecuted: false,
        options: rule.alternatives,
        suggestions: rule.alternatives,
        table: null,
        data: null
      };
    }
  }

  // 5. Ambiguous query check (Clarification - NO data query executed)
  if (/^(?:orders?|show\s+orders?|orders\s+list)$/i.test(lower)) {
    return {
      reply: 'Did you mean **pending customer orders** or **top products by sales**?',
      intent: 'AMBIGUOUS',
      category: 'CLARIFICATION',
      needsClarification: true,
      dataQueryExecuted: false,
      options: ['Pending customer orders', 'Top products by sales'],
      suggestions: ['Pending customer orders', 'Top products by sales'],
      table: null,
      data: null
    };
  }

  if (/^(?:inventory|stock|products?|items?)$/i.test(lower)) {
    return {
      reply: 'Did you mean **stock of a specific product** or **top products by sales**?',
      intent: 'AMBIGUOUS',
      category: 'CLARIFICATION',
      needsClarification: true,
      dataQueryExecuted: false,
      options: ['Stock of product SKU-1001', 'Top products by sales'],
      suggestions: ['Stock of product SKU-1001', 'Top products by sales'],
      table: null,
      data: null
    };
  }

  // 6. Follow-up memory resolution
  const isFollowUpPrompt = /^(?:what\s+about|how\s+about|and|now\s+show|show)\s+(.+)/i.exec(lower);
  if (isFollowUpPrompt && mem.lastTask) {
    const followUpTarget = isFollowUpPrompt[1].trim();

    // Check if target is a limit number: "now show 3"
    const limitMatch = followUpTarget.match(/^(\d+|one|two|three|four|five|ten)$/i);
    if (limitMatch && mem.lastTask === 'top_products_by_sales') {
      const result = await handlers.topProductsBySales({ rawQuery: clean, limit: parseInt(limitMatch[1], 10) });
      return { ...result, isFollowUp: true, task: 'top_products_by_sales' };
    }

    // Check if target matches SKU/Product
    const prodMatch = followUpTarget.match(/(?:SKU|PROD)-[0-9]{3,5}/i);
    if (prodMatch) {
      mem.lastRef = prodMatch[0].toUpperCase();
      retailMemory.set(convId, mem);
      const result = await handlers.stockOfProduct({ productRef: mem.lastRef });
      return { ...result, isFollowUp: true, task: 'stock_of_product' };
    }

    // Check if target matches Customer
    const custMatch = followUpTarget.match(/CUST-[0-9]{4,5}/i);
    if (custMatch) {
      mem.lastRef = custMatch[0].toUpperCase();
      retailMemory.set(convId, mem);
      const result = await handlers.customerBalance({ customerRef: mem.lastRef });
      return { ...result, isFollowUp: true, task: 'customer_balance' };
    }

    // Check if name of product in memory
    const knownProd = fakeAdapter.findProduct(followUpTarget);
    if (knownProd && mem.lastTask === 'stock_of_product') {
      mem.lastRef = knownProd.code;
      retailMemory.set(convId, mem);
      const result = await handlers.stockOfProduct({ productRef: knownProd.code });
      return { ...result, isFollowUp: true, task: 'stock_of_product' };
    }

    // Check if name of customer in memory
    const knownCust = fakeAdapter.findCustomer(followUpTarget);
    if (knownCust && mem.lastTask === 'customer_balance') {
      mem.lastRef = knownCust.code;
      retailMemory.set(convId, mem);
      const result = await handlers.customerBalance({ customerRef: knownCust.code });
      return { ...result, isFollowUp: true, task: 'customer_balance' };
    }
  }

  // 7. Pronoun resolution: "how much does he owe?", "what is its stock?"
  if (/\b(he|she|they|him|her|them)\b/i.test(lower) && mem.lastEntity === 'customer' && mem.lastRef) {
    const result = await handlers.customerBalance({ customerRef: mem.lastRef });
    return { ...result, isFollowUp: true, task: 'customer_balance' };
  }
  if (/\b(it|its)\b/i.test(lower) && mem.lastEntity === 'product' && mem.lastRef) {
    const result = await handlers.stockOfProduct({ productRef: mem.lastRef });
    return { ...result, isFollowUp: true, task: 'stock_of_product' };
  }

  // 8. Intent & Slot Extraction
  // A. Bare code handling
  if (norm.isBareCode && norm.bareCode) {
    if (/^(?:SKU|PROD)-/i.test(norm.bareCode)) {
      mem.lastTask = 'stock_of_product';
      mem.lastEntity = 'product';
      mem.lastRef = norm.bareCode;
      retailMemory.set(convId, mem);
      return await handlers.stockOfProduct({ productRef: norm.bareCode });
    }
    if (/^CUST-/i.test(norm.bareCode)) {
      mem.lastTask = 'customer_balance';
      mem.lastEntity = 'customer';
      mem.lastRef = norm.bareCode;
      retailMemory.set(convId, mem);
      return await handlers.customerBalance({ customerRef: norm.bareCode });
    }
  }

  // B. Customer Balance Task
  if (/\b(?:balance|credit|owing|owe|owes)\b/i.test(lower) && !/\b(top|sales)\b/i.test(lower)) {
    // Extract customer code or name
    const codeMatch = clean.match(/CUST-[0-9]{4,5}/i);
    let customerRef = codeMatch ? codeMatch[0] : null;

    if (!customerRef) {
      // Check customer names in database
      for (const c of fakeAdapter.customers) {
        if (lower.includes(c.name.toLowerCase())) {
          customerRef = c.code;
          break;
        }
      }
    }

    if (customerRef) {
      mem.lastTask = 'customer_balance';
      mem.lastEntity = 'customer';
      mem.lastRef = customerRef;
      retailMemory.set(convId, mem);
      return await handlers.customerBalance({ customerRef });
    }
  }

  // C. Stock of Product Task
  if ((/\b(?:stock|inventory|qty|quantity|units?)\b/i.test(lower) || /(?:SKU|PROD)-[0-9]{3,5}/i.test(clean)) && !/\b(?:top|below|under|greater|less|pending|orders?)\b/i.test(lower)) {
    const codeMatch = clean.match(/(?:SKU|PROD)-[0-9]{3,5}/i);
    let productRef = codeMatch ? codeMatch[0] : null;

    if (!productRef) {
      for (const p of fakeAdapter.products) {
        const baseName = p.name.toLowerCase().replace(/\s+\d+[a-z]+$/i, '').trim();
        if (lower.includes(baseName) || lower.includes(p.name.toLowerCase())) {
          productRef = p.code;
          break;
        }
      }
    }

    if (productRef) {
      mem.lastTask = 'stock_of_product';
      mem.lastEntity = 'product';
      mem.lastRef = productRef;
      retailMemory.set(convId, mem);
      return await handlers.stockOfProduct({ productRef });
    }
  }

  // D. Top Products by Sales Task
  if (/\b(?:top|best\s*selling|highest\s*sales|leading)\b/i.test(lower) && /\b(?:products?|items?|merchandise|goods|skus?|sellers?)\b/i.test(lower)) {
    mem.lastTask = 'top_products_by_sales';
    mem.lastEntity = 'product';
    retailMemory.set(convId, mem);
    return await handlers.topProductsBySales({ rawQuery: clean });
  }

  // E. Pending Orders Task
  if (/\b(?:pending|open|unfulfilled|active)\b.*\borders?\b/i.test(lower) || /\borders?\s+(?:pending|awaiting)\b/i.test(lower)) {
    mem.lastTask = 'pending_orders';
    mem.lastEntity = 'order';
    retailMemory.set(convId, mem);
    return await handlers.pendingOrders({ rawQuery: clean });
  }

  // Fallback
  return {
    reply: `I didn't quite catch that. ${config.messages.gentleReply}`,
    intent: 'FALLBACK',
    category: 'RETAIL_QUERY',
    needsClarification: false,
    suggestions: helpMsg.examples,
    table: null,
    data: null
  };
}

module.exports = {
  id: '_sample-retail',
  name: 'Sample Retail Store ERP',
  config,
  entities,
  tasks,
  handlers,
  semantic: { synonyms },
  messages: {
    greetings: greetingsMsg,
    help: helpMsg,
    outOfScope: outOfScopeMsg,
    unsupported: unsupportedRules
  },
  adapter: fakeAdapter,
  dataAdapter: fakeAdapter,
  isProtectedExistingPhrase,
  processQuery,
  retailMemory
};
