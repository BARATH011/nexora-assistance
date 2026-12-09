/**
 * Message Router for Nexora Chatbot
 * STEP 1: Classifies each message into exactly one category:
 * GREETING | THANKS | GOODBYE | HELP | SMALLTALK | ERP_QUERY | OUT_OF_SCOPE
 * Uses a fast rule layer first, and LLM (with 10s timeout) only for the rest.
 */
const axios = require('axios');
const { ROUTER_SYSTEM_PROMPT } = require('./prompt');
const { extractLocally } = require('./intentExtractor');

const { detectScopeCategory, buildCapabilitySummary } = require('./outOfScopeManager');

const { normalizeUserQuery } = require('./normalizer');

/**
 * Fast Regex/Keyword Rule Layer (Zero latency, 100% offline)
 */
function routeByFastRules(text) {
  const norm = normalizeUserQuery(text);
  const clean = norm.normalized || (text || '').trim();
  const lower = clean.toLowerCase();

  // 0. Question mark only
  if (norm.isQuestionOnly) {
    return {
      category: 'HELP',
      intent: null,
      params: { isQuestionOnly: true }
    };
  }

  // 1. Greetings (handled before out-of-scope to never be marked UNCLEAR)
  if (norm.isGreeting || /^(hi|hii|hey|hello|vanakkam|good\s*(morning|afternoon|evening))\b/i.test(lower)) {
    return {
      category: 'GREETING',
      intent: null,
      params: {}
    };
  }

  // 2. Out of scope detection (Probing, Sensitive, Unclear, Unsupported, Unrelated)
  const scope = detectScopeCategory(clean);
  if (scope && scope.isOutOfScope) {
    return {
      category: 'OUT_OF_SCOPE',
      intent: null,
      params: { ...scope }
    };
  }

  // 3. Gratitude / Thanks
  if (/^(thanks|thank\s*you|thx|many\s*thanks|thanku|thank\s*you\s*so\s*much|appreciate\s*it|grateful)\b/i.test(lower)) {
    return {
      category: 'THANKS',
      intent: null,
      params: {}
    };
  }

  // 4. Goodbye / Farewell
  if (/^(bye|goodbye|cya|see\s*you|see\s*ya|farewell|have\s*a\s*good\s*day|talk\s*to\s*you\s*later|good\s*night)\b/i.test(lower)) {
    return {
      category: 'GOODBYE',
      intent: null,
      params: {}
    };
  }

  // 5. Help / Capabilities
  if (/^(help|what\s+can\s+you\s+do|how\s+to\s+use|features|capabilities|commands|what\s+do\s+you\s+know)\b/i.test(lower)) {
    return {
      category: 'HELP',
      intent: null,
      params: {}
    };
  }

  // 6. Smalltalk
  if (/^(how\s+are\s+you|who\s+are\s+you|what\s+is\s+your\s+name|what's\s+your\s+name|who\s+made\s+you|who\s+created\s+you|are\s+you\s+an\s+ai|tell\s+me\s+about\s+yourself)\b/i.test(lower)) {
    return {
      category: 'SMALLTALK',
      intent: null,
      params: {}
    };
  }

  return null;
}

/**
 * Route message: runs fast rules first, obeys CHATBOT_LLM_MODE (off | fallback | primary)
 */
async function routeMessage(message) {
  const norm = normalizeUserQuery(message);
  const text = norm.normalized || (message || '').trim();
  const llmMode = process.env.CHATBOT_LLM_MODE || 'fallback';

  // Fast Rule check first
  const fastResult = routeByFastRules(text);
  if (fastResult) {
    return fastResult;
  }

  // In 'off' mode: strictly local NLP rules, no network calls
  if (llmMode === 'off') {
    const local = extractLocally(text);
    return {
      category: 'ERP_QUERY',
      intent: local.intent || 'FALLBACK',
      params: local
    };
  }

  // Try LLM if configured and in primary mode
  const apiKey = process.env.LLM_API_KEY || process.env.OPENAI_API_KEY;
  const model = process.env.LLM_MODEL || 'gpt-4o-mini';

  if (apiKey && llmMode === 'primary') {
    try {
      const response = await axios.post(
        'https://api.openai.com/v1/chat/completions',
        {
          model: model,
          messages: [
            { role: 'system', content: ROUTER_SYSTEM_PROMPT },
            { role: 'user', content: text }
          ],
          response_format: { type: 'json_object' },
          temperature: 0.0
        },
        {
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json'
          },
          timeout: 10000 // Strict 10s timeout
        }
      );

      const content = response.data?.choices?.[0]?.message?.content;
      if (content) {
        const parsed = JSON.parse(content);
        const validCategories = ['GREETING', 'THANKS', 'GOODBYE', 'HELP', 'SMALLTALK', 'OUT_OF_SCOPE', 'ERP_QUERY'];
        if (parsed.category && validCategories.includes(parsed.category)) {
          return {
            category: parsed.category,
            intent: parsed.intent || (parsed.category === 'ERP_QUERY' ? 'FALLBACK' : null),
            params: parsed.params || {}
          };
        }
      }
    } catch (err) {
      console.warn('[Nexora Chatbot] LLM Router skipped/failed, falling back to local NLP rules:', err.message);
    }
  }

  // Fallback to local rule-based extractor
  const local = extractLocally(text);
  if (local.intent && local.intent !== 'FALLBACK') {
    return {
      category: 'ERP_QUERY',
      intent: local.intent,
      params: local
    };
  }

  return {
    category: 'ERP_QUERY',
    intent: 'FALLBACK',
    params: local
  };
}

/**
 * Generates natural responses and clickable chips for non-DB categories
 */
function handleNonDbCategory(category, user = null, dynExamples = null, params = null) {
  const rawName = user?.first_name || user?.name || user?.username || 'there';
  const firstName = rawName.trim().split(/\s+/)[0];
  const capName = firstName.charAt(0).toUpperCase() + firstName.slice(1);

  const hour = new Date().getHours();
  let timeOfDay = 'Good day';
  if (hour >= 4 && hour < 12) timeOfDay = 'Good morning';
  else if (hour >= 12 && hour < 17) timeOfDay = 'Good afternoon';
  else if (hour >= 17 && hour < 22) timeOfDay = 'Good evening';

  const defaultChips = dynExamples?.chips || [
    'Top 10 customers by outstanding',
    'Pending sales orders',
    'Available stock of an item',
    'Total sales this month'
  ];
  const options = defaultChips.map(c => ({ label: c, value: c }));
  const examplesBlock = dynExamples?.textBlock || `Try asking:\n• *"${defaultChips[0]}"*\n• *"${defaultChips[1]}"*\n• *"${defaultChips[2]}"*`;

  switch (category) {
    case 'GREETING':
      return {
        reply: `${timeOfDay}, ${capName}! 👋 How can I help you today? You can check customer balances, sales, pending orders, stock, or employee targets.\n\n${examplesBlock}`,
        intent: null,
        category: 'GREETING',
        options,
        suggestions: defaultChips
      };

    case 'THANKS': {
      const templates = [
        `You're welcome, ${capName}! Let me know if you need anything else.`,
        `Glad I could help, ${capName}! Feel free to ask if you have more questions.`,
        `Anytime, ${capName}! I'm here whenever you need more ERP data or reports.`,
        `Happy to help, ${capName}! Have a great and productive day.`
      ];
      const reply = templates[Math.floor(Math.random() * templates.length)];
      return {
        reply,
        intent: null,
        category: 'THANKS',
        options,
        suggestions: defaultChips
      };
    }

    case 'GOODBYE': {
      const templates = [
        `Goodbye, ${capName}! Have a productive day. 👋`,
        `See you later, ${capName}! Let me know whenever you need assistance. 👋`,
        `Have a great day ahead, ${capName}! Reach out anytime. 👋`,
        `Take care, ${capName}! Good luck with your work today. 👋`
      ];
      const reply = templates[Math.floor(Math.random() * templates.length)];
      return {
        reply,
        intent: null,
        category: 'GOODBYE',
        options: null,
        suggestions: null
      };
    }

    case 'HELP': {
      if (params?.isQuestionOnly) {
        return {
          reply: 'Please ask me a question about your Nexora ERP data, such as checking a customer balance, sales report, pending orders, or stock.',
          intent: null,
          category: 'HELP',
          options,
          suggestions: defaultChips
        };
      }
      const helpSummary = buildCapabilitySummary('help');
      const isReportsEnabled = process.env.CHATBOT_REPORTS_ENABLED === 'true';
      const helpChips = isReportsEnabled ? [
        'Balance of a customer',
        'Pending sales orders',
        'Trial balance last month',
        'Balance sheet as of today',
        'Profit and loss statement'
      ] : defaultChips;
      const helpOptions = helpChips.map(c => ({ label: c, value: c }));
      return {
        reply: `${helpSummary}\n\n${examplesBlock}`,
        intent: null,
        category: 'HELP',
        options: helpOptions,
        suggestions: helpChips
      };
    }

    case 'SMALLTALK':
      return {
        reply: `I'm **Nexora Chatbot**, your virtual assistant for this ERP! I can fetch customer balances, sales figures, receivable aging, inventory levels, and sales targets directly from your ERP database.\n\n${examplesBlock}`,
        intent: null,
        category: 'SMALLTALK',
        options,
        suggestions: defaultChips
      };

    case 'OUT_OF_SCOPE':
      return {
        reply: `I'm Nexora Chatbot and I can only help with your Nexora ERP business data, like customer balances, sales, pending orders, stock, and targets.\n\n${examplesBlock}`,
        intent: null,
        category: 'OUT_OF_SCOPE',
        options,
        suggestions: defaultChips
      };

    default:
      return null;
  }
}

module.exports = {
  routeMessage,
  routeByFastRules,
  handleNonDbCategory
};
