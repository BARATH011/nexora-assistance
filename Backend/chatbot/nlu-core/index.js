/**
 * NLU Core Entry Point
 * Orchestrates dialogue routing, intent understanding, and execution parameterised by domain packs.
 */
const axios = require('axios');
const normalizer = require('./normalizer');
const amountParser = require('./amountParser');
const dateResolver = require('./dateResolver');
const formatters = require('./formatters');
const reportMatcher = require('./reportMatcher');
const reportRunner = require('./reportRunner');
const { DataAdapter } = require('./dataAdapter.interface');

// Existing domain modules for backward-compatible routing delegation
const { routeByFastRules, handleNonDbCategory } = require('../messageRouter');
const { handleOutOfScopeMessage, generateDynamicExamples, detectScopeCategory } = require('../outOfScopeManager');
const { logChatbotExecution } = require('../logger');
const conversationMemory = require('../memory');
const { matchSpecByKeywords } = require('../keywordFallback');
const { parseSemanticQuery, scoreKeywordMatchConfidence } = require('./semanticIntentParser');
const { validateSpec: validateSpecCatalogue } = require('../specValidator');
const { detectUnsupportedQuery, checkSpecFidelity } = require('../fidelityGuard');
const { buildSemanticSystemPrompt } = require('../semanticPrompt');

/**
 * Resolve domain pack by identifier or object reference.
 * Defaults to 'energy-fitness' pack if omitted.
 */
function resolveDomainPack(pack = 'energy-fitness') {
  if (typeof pack === 'string') {
    try {
      return require(`../domain-packs/${pack}`);
    } catch (e) {
      return require('../domain-packs/energy-fitness');
    }
  }
  return pack || require('../domain-packs/energy-fitness');
}

/**
 * Normalize natural language input using active domain pack configuration.
 */
function normalize(text, domainPack = 'energy-fitness') {
  const pack = resolveDomainPack(domainPack);
  return normalizer.normalizeUserQuery(text, pack.config);
}

/**
 * Check if the phrase matches protected domain expressions.
 */
function isProtectedExistingPhrase(cleanMessage, domainPack = 'energy-fitness') {
  const pack = resolveDomainPack(domainPack);
  if (typeof pack.isProtectedExistingPhrase === 'function') {
    return pack.isProtectedExistingPhrase(cleanMessage);
  }
  return false;
}

/**
 * Route non-DB categories: checks greetings, help, thanks, goodbye, smalltalk, out-of-scope.
 * Returns { category, intent, params } or null if domain query / unhandled.
 */
function routeNonDbCategory(cleanMessage, domainPack = 'energy-fitness') {
  const pack = resolveDomainPack(domainPack);
  const fastRoute = routeByFastRules(cleanMessage);
  if (fastRoute && fastRoute.category !== 'ERP_QUERY') {
    return fastRoute;
  }
  return null;
}

/**
 * Process greeting, thanks, goodbye, help, smalltalk, and out-of-scope routing.
 * Returns structured response if non-DB, or null if domain query.
 */
async function processNonDb(cleanMessage, domainPack = 'energy-fitness', context = {}) {
  const pack = resolveDomainPack(domainPack);
  const { pool, user, userId, convId, startTime = Date.now() } = context;

  const fastRoute = routeNonDbCategory(cleanMessage, pack);
  if (!fastRoute) {
    return null;
  }

  if (fastRoute.category === 'OUT_OF_SCOPE') {
    const oosResult = await handleOutOfScopeMessage({
      pool,
      user,
      userId,
      conversationId: convId,
      cleanMessage,
      scopeResult: fastRoute.params
    });

    await logChatbotExecution({
      pool,
      userId,
      intent: oosResult.intent || 'OUT_OF_SCOPE',
      params: { message: cleanMessage, category: fastRoute.params?.category },
      durationMs: Date.now() - startTime,
      status: 'success'
    });

    return {
      reply: oosResult.reply,
      intent: oosResult.intent,
      category: oosResult.category,
      needsClarification: false,
      options: oosResult.options || null,
      suggestions: oosResult.suggestions || null,
      table: null,
      keyMetrics: null,
      data: null,
      spec: null
    };
  }

  const dynExamples = await generateDynamicExamples(pool, userId, user, convId, 3);
  const nonDbResponse = handleNonDbCategory(fastRoute.category, user, dynExamples, fastRoute.params);
  if (nonDbResponse) {
    await logChatbotExecution({
      pool,
      userId,
      intent: fastRoute.category,
      params: { message: cleanMessage },
      durationMs: Date.now() - startTime,
      status: 'success'
    });

    const suggestions = nonDbResponse.suggestions || (nonDbResponse.options ? nonDbResponse.options.map(o => o.value || o.label || o) : null);
    return {
      reply: nonDbResponse.reply,
      intent: nonDbResponse.intent,
      category: nonDbResponse.category,
      needsClarification: false,
      options: nonDbResponse.options || null,
      suggestions,
      table: null,
      keyMetrics: null,
      data: null,
      spec: null
    };
  }

  return null;
}

/**
 * Handle out of scope messages directly
 */
async function handleOutOfScope(params, domainPack = 'energy-fitness', context = {}) {
  const pack = resolveDomainPack(domainPack);
  return await handleOutOfScopeMessage({ ...context, scopeResult: params });
}

/**
 * Parse structured spec via LLM with strict 10s timeout
 */
async function parseSpecWithLlm(cleanMessage, domainPack = 'energy-fitness') {
  const apiKey = process.env.LLM_API_KEY || process.env.OPENAI_API_KEY;
  const model = process.env.LLM_MODEL || 'gpt-4o-mini';

  if (!apiKey) return null;

  try {
    const pack = resolveDomainPack(domainPack);
    const prompt = typeof pack.buildSemanticSystemPrompt === 'function'
      ? pack.buildSemanticSystemPrompt()
      : buildSemanticSystemPrompt();

    const response = await axios.post(
      'https://api.openai.com/v1/chat/completions',
      {
        model,
        messages: [
          { role: 'system', content: prompt },
          { role: 'user', content: cleanMessage }
        ],
        response_format: { type: 'json_object' },
        temperature: 0.0
      },
      {
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        },
        timeout: 10000 // Strict 10-second timeout
      }
    );

    const raw = response.data?.choices?.[0]?.message?.content;
    if (raw) {
      return JSON.parse(raw);
    }
  } catch (err) {
    console.warn('[NLU Core] LLM Understanding call failed/timed out, falling back to keyword matcher:', err.message);
  }
  return null;
}

/**
 * Multi-turn follow up resolution
 */
async function resolveFollowUp(convId, cleanMessage, pool, domainPack = 'energy-fitness') {
  return await conversationMemory.detectAndResolveFollowUp(convId, cleanMessage, pool);
}

/**
 * Spec validation against active domain catalogue and fidelity checks
 */
function validateSpec(spec, domainPack = 'energy-fitness') {
  return validateSpecCatalogue(spec);
}

/**
 * Core NLU Understanding Pipeline
 * 
 * Order:
 * 1. Fast Rules (greetings, thanks, out-of-scope, help, smalltalk)
 * 2. Follow-up memory resolution
 * 3. Spec parsing (Entity choice OR LLM mode: off | fallback | primary)
 * 4. Spec validation & Fidelity guard
 * 5. History slot enrichment
 */
async function understand(cleanMessage, domainPack = 'energy-fitness', context = {}) {
  const pack = resolveDomainPack(domainPack);
  const {
    pool,
    user,
    userId,
    convId,
    startTime = Date.now(),
    isEntityChoice = false,
    choiceEntity = null,
    choiceCode = null,
    choicePendingSpec = null
  } = context;

  // 1. FAST RULES (Greetings, Thanks, Standalone ?, Out-of-Scope)
  if (!isEntityChoice) {
    const nonDbResult = await processNonDb(cleanMessage, pack, context);
    if (nonDbResult) {
      return { isHandled: true, response: nonDbResult };
    }
  }

  // 2. FOLLOW-UP MEMORY RESOLUTION
  let spec = null;
  let isFollowUp = false;
  let parserUsed = 'keywordFallback';

  if (!isEntityChoice) {
    const followUpSpec = await resolveFollowUp(convId, cleanMessage, pool, pack);
    if (followUpSpec) {
      if (followUpSpec.unsupportedFollowUp) {
        return {
          isHandled: true,
          response: {
            reply: followUpSpec.reply,
            intent: followUpSpec.intent || 'UNSUPPORTED',
            category: 'UNSUPPORTED',
            needsClarification: false,
            table: null,
            keyMetrics: null,
            data: null,
            meta: { parser: 'followUpMemory', unsupported: true }
          },
          spec: null,
          isFollowUp: true
        };
      }
      if (followUpSpec.noContext) {
        return {
          isHandled: true,
          response: {
            reply: followUpSpec.reply,
            intent: 'FALLBACK',
            category: 'ERP_QUERY',
            needsClarification: false,
            table: null,
            keyMetrics: null,
            data: null,
            suggestions: null,
            spec: null
          }
        };
      }
      spec = followUpSpec;
      isFollowUp = true;
      parserUsed = 'memoryFollowUp';
    }
  }

  // 3. SPEC EXTRACTION (ENTITY CHOICE OR LLM / KEYWORD FALLBACK)
  if (!spec) {
    if (isEntityChoice) {
      const baseSpec = choicePendingSpec?.params || choicePendingSpec || {};
      spec = {
        ...baseSpec,
        entity: choiceEntity || baseSpec.entity || (choiceCode && /^[vV]\d/i.test(choiceCode) ? 'vendor' : 'customer'),
        entityRef: choiceCode
      };

      if (!spec.task) spec.task = 'aggregate';
      if (!spec.metrics || spec.metrics.length === 0) {
        if (choicePendingSpec?.intent === 'GET_ACCOUNT_BALANCE' || baseSpec.metrics) {
          spec.metrics = baseSpec.metrics || (spec.entity === 'vendor' ? ['vendor_account_balance'] : ['customer_account_balance']);
        } else if (choicePendingSpec?.intent === 'GET_CUSTOMER_AGING' || spec.task === 'aging') {
          spec.task = 'aging';
          spec.metrics = [spec.entity === 'vendor' ? 'supplier_payable_aging' : 'customer_receivable_aging'];
        } else if (choicePendingSpec?.intent === 'GET_STOCK_LEVEL' || spec.entity === 'item') {
          spec.metrics = ['stock_available'];
        } else {
          spec.metrics = spec.entity === 'vendor' ? ['vendor_account_balance'] : ['customer_account_balance'];
        }
      }
      parserUsed = 'entityChoice';
    } else {
      const llmMode = process.env.CHATBOT_LLM_MODE || 'fallback';
      const protectedPhrase = isProtectedExistingPhrase(cleanMessage, pack);
      if (llmMode === 'off') {
        spec = matchSpecByKeywords(cleanMessage);
        parserUsed = 'keywordFallback';
      } else if (llmMode === 'fallback') {
        spec = matchSpecByKeywords(cleanMessage);
        parserUsed = 'keywordFallback';
        if (!spec || typeof spec !== 'object') {
          spec = await parseSpecWithLlm(cleanMessage, pack);
          parserUsed = 'llm';
        }
      } else { // 'primary'
        spec = await parseSpecWithLlm(cleanMessage, pack);
        parserUsed = 'llm';
        if (!spec || typeof spec !== 'object') {
          spec = matchSpecByKeywords(cleanMessage);
          parserUsed = 'keywordFallback';
        }
      }

      // Confidence-gated semantic reconsideration:
      // If keywordFallback returned null OR a weak/hijacked match (and not a protected phrase),
      // use the reusable semantic parser to interpret unseen phrasing/Tanglish/Tamil/typos.
      if (!protectedPhrase && (!spec || (parserUsed === 'keywordFallback' && scoreKeywordMatchConfidence(cleanMessage, spec) < 0.7))) {
        const semanticCandidate = parseSemanticQuery(cleanMessage, pack?.config || {});
        if (semanticCandidate && semanticCandidate.confidence >= 0.75) {
          // Prefer enabled financial reports when matched cleanly
          const enabledReports = (pack.reports?.catalog || []).filter(r => r.enabled);
          const repMatch = enabledReports.length > 0 ? reportMatcher.matchReport(cleanMessage, enabledReports) : null;
          if (!repMatch?.matched && !repMatch?.isAmbiguous) {
            spec = semanticCandidate;
            parserUsed = 'semanticIntentParser';
          }
        }
      }

      if (spec?.isError) {
        return {
          isHandled: true,
          response: {
            reply: spec.errorReply || spec.reply,
            intent: 'FALLBACK',
            category: 'ERP_QUERY',
            needsClarification: false,
            table: null,
            keyMetrics: null,
            data: null,
            suggestions: null,
            spec: null
          }
        };
      }

      if (spec && typeof spec === 'object') {
        spec.rawQuery = cleanMessage;
      }
    }
  }

  // 4. ENRICH FROM CONVERSATION MEMORY (if not already a resolved follow-up)
  if (!isFollowUp && spec) {
    spec = await conversationMemory.enrichFromHistory(convId, spec, cleanMessage, pool);
  }

  // 4b. REPORT: GENERAL LEDGER (when no customer specified and not screen)
  const packDateOpts = {
    fyStartMonth: pack.config?.fiscalYear?.startMonth || 4,
    dateConvention: dateResolver.resolveDateConvention(pack.config)
  };
  if (spec?.task === 'ledger' && !spec.entityRef && process.env.CHATBOT_REPORTS_ENABLED === 'true' && !/\bscreen\b/i.test(cleanMessage)) {
    const glReport = (pack.reports?.catalog || []).find(r => r.id === 'general_ledger' && r.enabled);
    if (glReport) {
      const dates = dateResolver.resolveDates(cleanMessage, null, null, new Date(), 'month', packDateOpts.fyStartMonth, packDateOpts);
      if (dates && (dates.needsClarification || dates.hasError)) {
        return {
          isHandled: true,
          response: {
            reply: dates.clarificationMessage || dates.errorReply || 'Please clarify the period.',
            intent: 'CLARIFY_PERIOD',
            category: 'ERP_QUERY',
            needsClarification: true,
            table: null,
            suggestions: ['This month', 'Last month', 'This financial year', 'As of today']
          }
        };
      }
      const filters = {
        startDate: dates.fromDate,
        endDate: dates.toDate
      };
      const reportResult = await reportRunner.executeReport(glReport, filters, {
        ...context,
        pack
      });
      if (reportResult?.intent === 'FORBIDDEN') {
        await logChatbotExecution({
          pool,
          userId,
          intent: 'FORBIDDEN',
          params: { message: cleanMessage, reportId: 'general_ledger', filters },
          durationMs: Date.now() - startTime,
          status: 'forbidden'
        });
        return { isHandled: true, response: reportResult };
      }
      conversationMemory.addEntry(convId, {
        role: 'user',
        message: cleanMessage,
        spec: { task: 'report', reportId: 'general_ledger', filters },
        task: 'report'
      });
      await logChatbotExecution({
        pool,
        userId,
        intent: reportResult.intent || 'ERP_REPORT',
        params: { message: cleanMessage, reportId: 'general_ledger', filters },
        durationMs: Date.now() - startTime,
        status: 'success'
      });
      return { isHandled: true, response: reportResult };
    }
  }

  // Bypass legacy spec catalogue validator for resolved semantic_plan / generic_query follow-ups
  if (spec && (spec.task === 'semantic_plan' || spec.task === 'generic_query')) {
    return {
      isHandled: false,
      spec,
      isFollowUp,
      parserUsed
    };
  }

  // 5. ENTITY & SPEC VALIDATION + FIDELITY GUARD
  const validation = validateSpec(spec, pack);
  if (!validation.valid) {
    if (process.env.CHATBOT_REPORTS_ENABLED === 'true') {
      const enabledReports = (pack.reports?.catalog || []).filter(r => r.enabled);
      const reportMatch = reportMatcher.matchReport(cleanMessage, enabledReports);

      if (reportMatch.isAmbiguous && reportMatch.candidates.length > 0) {
        return {
          isHandled: true,
          response: {
            reply: `Did you mean one of these reports?\n\n${reportMatch.candidates.map(c => `• ${c.display_name}`).join('\n')}`,
            intent: 'REPORT_AMBIGUOUS',
            category: 'ERP_QUERY',
            needsClarification: true,
            options: reportMatch.candidates.map(c => ({
              label: c.display_name,
              value: c.display_name
            }))
          }
        };
      }

      if (reportMatch.matched) {
        const dates = dateResolver.resolveDates(cleanMessage, null, null, new Date(), 'month', packDateOpts.fyStartMonth, packDateOpts);
        if (dates && (dates.needsClarification || dates.hasError)) {
          return {
            isHandled: true,
            response: {
              reply: dates.clarificationMessage || dates.errorReply || 'Please clarify the period.',
              intent: 'CLARIFY_PERIOD',
              category: 'ERP_QUERY',
              needsClarification: true,
              table: null,
              suggestions: ['This month', 'Last month', 'This financial year', 'As of today']
            }
          };
        }
        const filters = {
          startDate: dates.fromDate,
          endDate: dates.toDate,
          level: 5
        };

        if (typeof pack.reports.resolveBranch === 'function') {
          const br = await pack.reports.resolveBranch(cleanMessage, pool);
          if (br) {
            filters.branchId = br.branchId;
            filters.branchName = br.branchName;
          }
        }

        const reportResult = await reportRunner.executeReport(reportMatch.matched, filters, {
          ...context,
          pack
        });

        if (reportResult?.intent === 'FORBIDDEN') {
          await logChatbotExecution({
            pool,
            userId,
            intent: 'FORBIDDEN',
            params: { message: cleanMessage, reportId: reportMatch.matched.id, filters },
            durationMs: Date.now() - startTime,
            status: 'forbidden'
          });
          return {
            isHandled: true,
            response: reportResult
          };
        }

        conversationMemory.addEntry(convId, {
          role: 'user',
          message: cleanMessage,
          spec: { task: 'report', reportId: reportMatch.matched.id, filters },
          task: 'report'
        });

        await logChatbotExecution({
          pool,
          userId,
          intent: reportResult.intent || 'ERP_REPORT',
          params: { message: cleanMessage, reportId: reportMatch.matched.id, filters },
          durationMs: Date.now() - startTime,
          status: 'success'
        });

        return {
          isHandled: true,
          response: reportResult
        };
      }

      // Check disabled reports in catalog if user explicitly asked for a report
      if (/\breport\b/i.test(cleanMessage) && !/\b(count|number\s+of|show\s+\d+|list|order|orders|register)\b/i.test(cleanMessage)) {
        const allMatch = reportMatcher.matchReport(cleanMessage, pack.reports?.catalog || []);
        if (allMatch.matched && !allMatch.matched.enabled) {
          const unsupportedRes = await reportRunner.executeReport(allMatch.matched, {}, { ...context, pack });
          return {
            isHandled: true,
            response: unsupportedRes
          };
        }
      }
    }
    const isProtected = isProtectedExistingPhrase(cleanMessage, pack);
    if (process.env.CHATBOT_GENERIC_QUERY_ENABLED === 'true' && !isProtected) {
      const { handleGenericQuery } = require('../generic/genericQueryHandler');
      const plan = spec?.plan ? { ...spec.plan, limit: spec.limit || spec.plan.limit } : null;
      const genericResult = await handleGenericQuery(cleanMessage, { req: context?.req, pool, user, userId, convId, startTime, plan });
      if (genericResult && genericResult.intent !== 'FALLBACK') {
        conversationMemory.addEntry(convId, {
          role: 'user',
          message: cleanMessage,
          spec: genericResult.spec || { task: 'generic_query' },
          task: 'generic_query'
        });
        await logChatbotExecution({
          pool,
          userId,
          intent: genericResult.intent,
          params: { message: cleanMessage },
          durationMs: Date.now() - startTime,
          status: 'success'
        });
        return { isHandled: true, response: genericResult };
      }
    }

    await logChatbotExecution({
      pool,
      userId,
      intent: 'VALIDATION_FAILED',
      params: { message: cleanMessage, spec, reason: validation.reason },
      durationMs: Date.now() - startTime,
      status: 'invalid_spec'
    });

    return {
      isHandled: true,
      response: {
        reply: validation.message,
        intent: 'FALLBACK',
        category: 'ERP_QUERY',
        needsClarification: false,
        table: null,
        keyMetrics: null,
        data: null,
        suggestions: null,
        spec: null
      }
    };
  }

  spec = validation.spec;

  return {
    isHandled: false,
    spec,
    isFollowUp,
    parserUsed
  };
}

/**
 * Main NLU Core process entry point.
 */
async function processMessage(message, domainPack = 'energy-fitness', context = {}) {
  return await understand(message, domainPack, context);
}

module.exports = {
  process: processMessage,
  understand,
  normalize,
  processNonDb,
  routeNonDbCategory,
  handleNonDbCategory,
  handleOutOfScope,
  parseSpecWithLlm,
  resolveFollowUp,
  validateSpec,
  isProtectedExistingPhrase,
  resolveDomainPack,
  // Core utility re-exports
  normalizer,
  amountParser,
  dateResolver,
  formatters,
  reportMatcher,
  reportRunner,
  DataAdapter
};
