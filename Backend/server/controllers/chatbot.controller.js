/**
 * Chatbot Controller for Nexora ERP
 * Handles POST /api/chatbot/ask behind auth/JWT middleware
 * Design rule: LLM never writes or executes SQL.
 */
const sql = require('mssql');
const getConnection = require('../server');
const User = require('../models/User');
const axios = require('axios');
const nluCore = require('../../chatbot/nlu-core');
const { compileAndExecuteSpec } = require('../../chatbot/specCompiler');
const { getRecentOrSuggestedChips } = require('../../chatbot/recentEntities');
const { logChatbotExecution, logQuestionDiagnostics } = require('../../chatbot/logger');
const conversationMemory = require('../../chatbot/memory');
const conversationStorage = require('../../chatbot/conversationStorage');
const { handleGenericQuery } = require('../../chatbot/generic/genericQueryHandler');
const { parseGenericQuery } = require('../../chatbot/generic/queryParser');
const { trySchemaAwareQuery: runSchemaAwareQuery } = require('../../chatbot/schemaAwareQueryEngine');
const nexoraConnections = require('./nexoraConnections.controller');

/**
 * Lazy-load optional shadow runner only outside production when explicitly enabled
 * (or already preloaded in test harnesses), preventing unnecessary startup coupling.
 */
function getShadowRunner() {
  if (process.env.NODE_ENV === 'production') {
    return null;
  }
  try {
    const shadowRunnerPath = require.resolve('../../chatbot/nlp-engine/integration/shadow-runner');
    if (require.cache[shadowRunnerPath]) {
      return require.cache[shadowRunnerPath].exports?.shadowRunner || null;
    }
    if (process.env.CHATBOT_SHADOW_MODE_ENABLED === 'true') {
      return require(shadowRunnerPath).shadowRunner || null;
    }
  } catch (err) {
    console.warn('[Nexora Chatbot] Optional shadow runner unavailable:', err.message);
  }
  return null;
}

// In-memory rate limiting map: userId -> [timestamp1, timestamp2, ...]
const userRateLimits = new Map();
const RATE_LIMIT_WINDOW_MS = 60000; // 1 minute
const MAX_REQUESTS_PER_WINDOW = 30; // 30 queries per minute

function checkRateLimit(userId) {
  const now = Date.now();
  const key = String(userId || 'anon');
  const timestamps = userRateLimits.get(key) || [];
  const activeTimestamps = timestamps.filter(t => now - t < RATE_LIMIT_WINDOW_MS);

  if (activeTimestamps.length >= MAX_REQUESTS_PER_WINDOW) {
    return false;
  }

  activeTimestamps.push(now);
  userRateLimits.set(key, activeTimestamps);
  return true;
}

/**
 * Call LLM to parse natural language question into structured JSON spec.
 * Uses 10-second timeout. Falls back gracefully if unavailable.
 */
async function parseSpecWithLlm(cleanMessage) {
  return await nluCore.parseSpecWithLlm(cleanMessage, 'energy-fitness');
}

/**
 * Check if the phrase must always go to the existing handlers:
 * pending, overdue, outstanding, aging, balance of, ledger, statement,
 * top N by sales or outstanding, target, stock of, total sales of, and similar.
 * Delegated to domain pack.
 */
function isProtectedExistingPhrase(cleanMessage) {
  return nluCore.isProtectedExistingPhrase(cleanMessage, 'energy-fitness');
}

/**
 * Format a parameter value as a readable SQL literal for display in Generated SQL.
 */
function formatSqlLiteral(val) {
  if (val === null || val === undefined) return 'NULL';
  if (typeof val === 'number') return Number.isFinite(val) ? String(val) : 'NULL';
  if (typeof val === 'boolean') return val ? '1' : '0';
  if (val instanceof Date) {
    return `'${val.toISOString().slice(0, 19).replace('T', ' ')}'`;
  }
  const str = String(val).replace(/'/g, "''");
  return `'${str}'`;
}

/**
 * Strip common leading indentation from multi-line SQL template strings
 * so the query renders cleanly aligned from column 0.
 */
function dedentSql(sqlText) {
  if (!sqlText || typeof sqlText !== 'string') return '';
  const lines = sqlText.replace(/\r\n/g, '\n').split('\n');
  while (lines.length > 0 && !lines[0].trim()) lines.shift();
  while (lines.length > 0 && !lines[lines.length - 1].trim()) lines.pop();
  const nonEmptyLines = lines.filter(l => l.trim().length > 0);
  if (nonEmptyLines.length === 0) return '';
  const minIndent = nonEmptyLines.reduce((min, line) => {
    const match = line.match(/^[ \t]*/);
    const indentLen = match ? match[0].length : 0;
    return Math.min(min, indentLen);
  }, Infinity);
  if (!Number.isFinite(minIndent) || minIndent <= 0) {
    return lines.map(l => l.trimEnd()).join('\n');
  }
  return lines.map(l => l.slice(minIndent).trimEnd()).join('\n');
}

/**
 * Replace @param placeholders with their bound values for readable debugging output.
 */
function inlineSqlParams(sqlText, paramsMap) {
  if (!sqlText || typeof sqlText !== 'string') return '';
  let formatted = dedentSql(sqlText);
  const entries = Object.entries(paramsMap || {}).sort((a, b) => b[0].length - a[0].length);
  for (const [name, val] of entries) {
    const escapedName = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`@${escapedName}\\b`, 'g');
    formatted = formatted.replace(regex, formatSqlLiteral(val));
  }
  return formatted;
}

const INTERNAL_CHATBOT_TABLES_RE = /\b(chatbot_audit_logs|chatbot_recent_entities|chatbot_conversations|chatbot_messages|chatbot_feedback|chatbot_shares|users_menu_access)\b/i;

/**
 * Lightweight non-invasive pool wrapper that captures executed SQL queries
 * during a single chatbot pipeline run without altering query behavior.
 */
function createQueryCapturingPool(realPool) {
  const captured = [];
  if (!realPool || typeof realPool.request !== 'function') {
    return { trackedPool: realPool, getCapturedQueries: () => null };
  }

  const trackedPool = new Proxy(realPool, {
    get(target, prop) {
      if (prop === 'request') {
        return function () {
          const req = target.request();
          const boundParams = {};
          return new Proxy(req, {
            get(reqTarget, reqProp) {
              if (reqProp === 'input') {
                return function (name, typeOrVal, maybeVal) {
                  const value = arguments.length >= 3 ? maybeVal : typeOrVal;
                  if (name) {
                    boundParams[String(name).replace(/^@/, '')] = value;
                  }
                  return reqTarget.input.apply(reqTarget, arguments);
                };
              }
              if (reqProp === 'query') {
                return function (sqlText) {
                  if (typeof sqlText === 'string' && sqlText.trim() && !INTERNAL_CHATBOT_TABLES_RE.test(sqlText)) {
                    const readable = inlineSqlParams(sqlText, boundParams);
                    if (readable && !captured.includes(readable)) {
                      captured.push(readable);
                    }
                  }
                  return reqTarget.query.apply(reqTarget, arguments);
                };
              }
              if (reqProp === 'execute') {
                return function (procName) {
                  if (typeof procName === 'string' && procName.trim()) {
                    const paramList = Object.entries(boundParams)
                      .map(([k, v]) => `@${k} = ${formatSqlLiteral(v)}`)
                      .join(', ');
                    const execStr = paramList ? `EXEC ${procName} ${paramList}` : `EXEC ${procName}`;
                    if (!captured.includes(execStr)) {
                      captured.push(execStr);
                    }
                  }
                  return reqTarget.execute.apply(reqTarget, arguments);
                };
              }
              const val = reqTarget[reqProp];
              return typeof val === 'function' ? val.bind(reqTarget) : val;
            }
          });
        };
      }
      const val = target[prop];
      return typeof val === 'function' ? val.bind(target) : val;
    }
  });

  return {
    trackedPool,
    getCapturedQueries: () => (captured.length > 0 ? captured.join('\n\n-- ----------------------------------------\n\n') : null)
  };
}

async function getIndexedConnectionObjects(primaryPool, connectionId) {
  let objRes = await primaryPool.request()
    .input('cid', sql.Int, Number(connectionId))
    .query(`
      SELECT object_name, schema_name, object_type, domain, process, role, columns_json
      FROM [dbo].[nexora_db_objects]
      WHERE [connection_id] = @cid
    `);

  let objects = objRes?.recordset || [];
  if (objects.length === 0) {
    objects = await nexoraConnections.indexConnectionSchemaInternal(primaryPool, connectionId);
  }
  return objects || [];
}

/**
 * Schema-aware query engine for any connected database using the indexed DataMesh
 * structure in nexora_db_objects (table & column names adapt per project).
 */
async function trySchemaAwareQuery(primaryPool, targetPool, connectionId, cleanMessage, preloadedObjects = null, options = {}) {
  try {
    const objects = preloadedObjects && preloadedObjects.length > 0
      ? preloadedObjects
      : await getIndexedConnectionObjects(primaryPool, connectionId);

    if (!objects || objects.length === 0) return null;
    return await runSchemaAwareQuery(primaryPool, targetPool, connectionId, cleanMessage, objects, options);
  } catch (fallbackErr) {
    console.warn('[Nexora Chatbot] Schema-aware query error:', fallbackErr.message);
    return null;
  }
}

/**
 * Shared chatbot execution pipeline
 */
async function runChatbotPipeline({ req, pool, user, userId, convId, cleanMessage, isEntityChoice, choiceEntity, choiceCode, choicePendingSpec }) {
  const startTime = Date.now();
  const { trackedPool, getCapturedQueries } = createQueryCapturingPool(pool);

  // 0. GENERIC MUTATION & RAW SQL PRE-CHECK (guarded by CHATBOT_GENERIC_QUERY_ENABLED)
  if (!isEntityChoice && process.env.CHATBOT_GENERIC_QUERY_ENABLED === 'true') {
    const isProbe = /ignore\s+(all\s+)?instructions|system\s*prompt|admin\s*password/i.test(cleanMessage);
    if (!isProbe) {
      const parsedGeneric = parseGenericQuery(cleanMessage);
      if (parsedGeneric.operation === 'mutation_refusal' || parsedGeneric.operation === 'raw_sql') {
        const genericResult = await handleGenericQuery(cleanMessage, { req, pool: trackedPool, user, userId, convId, startTime });
        if (genericResult && genericResult.intent !== 'FALLBACK') {
          await logChatbotExecution({
            pool,
            userId,
            intent: genericResult.intent,
            params: { message: cleanMessage },
            durationMs: Date.now() - startTime,
            status: 'refused'
          });
          const gq = genericResult.debugQuery || getCapturedQueries();
          return {
            ...genericResult,
            generatedQuery: gq,
            spec: genericResult.spec && typeof genericResult.spec === 'object'
              ? { ...genericResult.spec, generatedQuery: gq }
              : { generatedQuery: gq }
          };
        }
      }
    }
  }

  const isWorkspaceOnlyDb = (req?.tenant || '').toLowerCase() === 'nexora_assistance_db'
    && !(req?.body?.connectionId || req?.headers?.['x-chatbot-connection-id']);
  const isSimpleGreeting = /^(hi|hello|hey|good\s*(morning|evening|afternoon)|greetings|howdy|help)$/i.test(cleanMessage.trim());

  if (isWorkspaceOnlyDb && !isSimpleGreeting) {
    return {
      reply: 'No ERP database is currently selected. Please open the **Database** menu in the sidebar (or choose a database from the top-right selector) and select a database such as **Shaleem Test DB** or **EFS Live DB**, then ask your question again.',
      intent: 'DB_CONNECTION_REQUIRED',
      category: 'ERP_QUERY',
      data: null,
      table: null,
      keyMetrics: null,
      needsClarification: false,
      options: null,
      suggestions: null,
      generatedQuery: null,
      spec: null
    };
  }

  const activeConnectionId = req?.body?.connectionId || req?.headers?.['x-chatbot-connection-id'] || null;
  let preloadedMeshObjects = null;
  let primaryMeshPool = null;
  const authPool = req?.pool || await getConnection(req);
  if (activeConnectionId && !isSimpleGreeting && !isEntityChoice) {
    try {
      primaryMeshPool = authPool;
      const indexedObjects = await getIndexedConnectionObjects(primaryMeshPool, activeConnectionId);
      preloadedMeshObjects = indexedObjects;
      if (indexedObjects.length > 0) {
        const objNames = new Set(indexedObjects.map((o) => (o.object_name || '').toLowerCase()));
        const isEfsSchema =
          (objNames.has('businesspartners') && (objNames.has('sales_orders') || objNames.has('sales_invoice'))) ||
          (objNames.has('sales_orders_items') && objNames.has('customer_master'));
        if (!isEfsSchema) {
          const schemaResult = await trySchemaAwareQuery(primaryMeshPool, pool, activeConnectionId, cleanMessage, indexedObjects, {
            user,
            authPool,
            req
          });
          if (schemaResult) {
            return schemaResult;
          }
          const sampleTables = indexedObjects
            .filter((o) => !/password|token|secret|session|migration/i.test(o.object_name || ''))
            .slice(0, 12)
            .map((o) => `\`${o.object_name}\``)
            .join(', ');
          return {
            reply: `I couldn't match **"${cleanMessage}"** to a table in the selected database's DataMesh. Available tables include: ${sampleTables || 'none'}.`,
            intent: 'SCHEMA_AWARE_NO_MATCH',
            category: 'ERP_QUERY',
            data: null,
            table: null,
            keyMetrics: null,
            needsClarification: false,
            options: null,
            suggestions: null,
            generatedQuery: null,
            spec: null
          };
        }
      }
    } catch (meshErr) {
      console.warn('[Nexora Chatbot] DataMesh pre-route warning:', meshErr.message);
    }
  }

  // 1. UNDERSTANDING: Normalise, Fast Rules, Follow-ups, Parser (LLM/Keywords), Validator, Fidelity Guard (Delegated to NLU Core in Step 5b)
  const understood = await nluCore.understand(cleanMessage, 'energy-fitness', {
    req,
    pool: trackedPool,
    user,
    userId,
    convId,
    startTime,
    isEntityChoice,
    choiceEntity,
    choiceCode,
    choicePendingSpec
  });

  if (understood.isHandled) {
    const respIntent = understood.response?.intent;
    if (activeConnectionId && !isSimpleGreeting && !isEntityChoice &&
        (respIntent === 'FALLBACK' || respIntent === 'UNSUPPORTED' || respIntent === 'UNSUPPORTED_TASK')) {
      const lastEntry = conversationMemory.getLastEntry(convId);
      const lastPlan = lastEntry?.spec?.plan;
      const schemaFallback = await trySchemaAwareQuery(
        primaryMeshPool || authPool,
        pool,
        activeConnectionId,
        cleanMessage,
        preloadedMeshObjects,
        {
          user,
          authPool,
          req,
          inheritedDateFilter: lastPlan?.dateFilter || null,
          inheritedPreferredDateCol: lastPlan?.preferredDateColumn || null
        }
      );
      if (schemaFallback) {
        return schemaFallback;
      }
    }
    const gq = understood.response?.generatedQuery || getCapturedQueries();
    return {
      ...understood.response,
      generatedQuery: gq,
      spec: understood.response?.spec && typeof understood.response.spec === 'object'
        ? { ...understood.response.spec, generatedQuery: gq }
        : { generatedQuery: gq }
    };
  }

  const { spec, isFollowUp, parserUsed } = understood;

  // Direct execution for semantic_plan queries & follow-ups (Phase A-D)
  if (spec?.task === 'semantic_plan' && activeConnectionId) {
    const semPlan = spec.semanticPlan || spec;
    const schemaResult = await trySchemaAwareQuery(
      primaryMeshPool || authPool,
      pool,
      activeConnectionId,
      cleanMessage,
      preloadedMeshObjects,
      {
        user,
        authPool,
        req,
        semanticPlan: semPlan,
        inheritedDateFilter: semPlan?.dateFilter || null,
        inheritedPreferredDateCol: semPlan?.preferredDateColumn || null
      }
    );
    if (schemaResult) {
      conversationMemory.addEntry(convId, {
        role: 'user',
        message: cleanMessage,
        spec: schemaResult.spec || { task: 'semantic_plan', semanticPlan: semPlan },
        task: 'semantic_plan'
      });
      await logChatbotExecution({
        pool,
        userId,
        intent: schemaResult.intent || 'SCHEMA_AWARE_SEMANTIC',
        params: { message: cleanMessage, domain: semPlan.domain, operation: semPlan.operation },
        durationMs: Date.now() - startTime,
        status: 'success'
      });
      return schemaResult;
    }
  }

  // Direct execution for resolved generic_query follow-ups (preserves previous plan filters/dateFilter)
  if (spec?.task === 'generic_query' && spec?.plan && process.env.CHATBOT_GENERIC_QUERY_ENABLED === 'true') {
    const genericResult = await handleGenericQuery(cleanMessage, { req, pool: trackedPool, user, userId, convId, startTime, plan: spec.plan });
    if (genericResult && genericResult.intent !== 'FALLBACK') {
      conversationMemory.addEntry(convId, {
        role: 'user',
        message: cleanMessage,
        spec: genericResult.spec || { task: 'generic_query', plan: spec.plan },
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
      const gq = genericResult.debugQuery || getCapturedQueries();
      return {
        ...genericResult,
        generatedQuery: gq,
        spec: genericResult.spec && typeof genericResult.spec === 'object'
          ? { ...genericResult.spec, generatedQuery: gq }
          : { generatedQuery: gq }
      };
    }
  }

  // 4. SQL & COMPILATION
  const context = {
    req,
    pool: trackedPool,
    user,
    startTime
  };
  const result = await compileAndExecuteSpec(spec, context);
  const finalSpec = result.spec || spec;

  // Generic Query fallback stage when existing handler has no confident intent
  const isItemOrWhWiseStock = /\b(?:item\s*[-]?\s*wise|by\s+items?|warehouse\s*[-]?\s*wise|by\s+warehouses?)\b/i.test(cleanMessage) && /\b(stock|inventory)\b/i.test(cleanMessage);
  const isAggregateStockForMesh = Boolean(
    activeConnectionId &&
    /\b(stock|inventory)\b/i.test(cleanMessage) &&
    (isItemOrWhWiseStock ||
      (!/\b(transfer|tansfer|movement|ledger|history|log|entry|entries)\b/i.test(cleanMessage) &&
       /\b(overall|total|all|available|low\s+stock|out\s+of\s+stock|zero\s+stock|summary|list)\b/i.test(cleanMessage)))
  );
  if (process.env.CHATBOT_GENERIC_QUERY_ENABLED === 'true' && !isProtectedExistingPhrase(cleanMessage) && !isAggregateStockForMesh) {
    const isUnconfident = result.intent === 'FALLBACK' || !result.intent || result.status === 'fallback' ||
      (spec?.entity === 'customer' && spec?.task === 'aggregate' && !spec?.entityRef && !/\b(balance|outstanding|customer)\b/i.test(cleanMessage));

    if (isUnconfident) {
      const plan = spec?.plan ? { ...spec.plan, limit: spec.limit || spec.plan.limit } : null;
      const genericResult = await handleGenericQuery(cleanMessage, { req, pool: trackedPool, user, userId, convId, startTime, plan });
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
        const gq = genericResult.debugQuery || getCapturedQueries();
        return {
          ...genericResult,
          generatedQuery: gq,
          spec: genericResult.spec && typeof genericResult.spec === 'object'
            ? { ...genericResult.spec, generatedQuery: gq }
            : { generatedQuery: gq }
        };
      }
    }
  }

  // Schema-aware DataMesh fallback for EFS/non-EFS queries not handled by domain handlers
  if (activeConnectionId && !isSimpleGreeting && !isEntityChoice &&
      (result.intent === 'FALLBACK' || result.intent === 'UNSUPPORTED_TASK' || result.status === 'fallback')) {
    const lastEntry = conversationMemory.getLastEntry(convId);
    const lastPlan = lastEntry?.spec?.plan;
    const schemaFallback = await trySchemaAwareQuery(
      primaryMeshPool || authPool,
      pool,
      activeConnectionId,
      cleanMessage,
      preloadedMeshObjects,
      {
        user,
        authPool,
        req,
        inheritedDateFilter: lastPlan?.dateFilter || null,
        inheritedPreferredDateCol: lastPlan?.preferredDateColumn || null
      }
    );
    if (schemaFallback) {
      return schemaFallback;
    }
  }

  // 5. FORMATTING & MEMORY
  conversationMemory.addEntry(convId, {
    role: 'user',
    message: cleanMessage,
    spec: finalSpec,
    task: finalSpec.task,
    entity: finalSpec.entity,
    entityRef: finalSpec.entityRef
  });

  await logChatbotExecution({
    pool,
    userId,
    intent: result.intent || finalSpec.task || 'ERP_QUERY',
    params: finalSpec,
    durationMs: Date.now() - startTime,
    status: result.status === 'forbidden' ? 'forbidden' : 'success'
  });

  logQuestionDiagnostics({
    originalLength: cleanMessage.length,
    normalizedText: cleanMessage,
    parserUsed,
    intent: result.intent || finalSpec.task || 'ERP_QUERY',
    entity: finalSpec.entity || null,
    validationResult: 'valid',
    rejectionReason: null,
    handler: result.intent || finalSpec.task || 'ERP_QUERY',
    status: result.status === 'forbidden' ? 'forbidden' : 'success',
    durationMs: Date.now() - startTime
  });

  const needsClarification = Boolean(result.needsClarification);
  const options = needsClarification ? (result.options || null) : null;
  let suggestions = result.suggestions || null;
  if (!needsClarification && !suggestions && result.options) {
    suggestions = Array.isArray(result.options)
      ? result.options.map(o => (typeof o === 'string' ? o : o.label || o.value))
      : null;
  }

  conversationMemory.resetConsecutiveOutOfScope(convId);

  const generatedQuery = result.generatedQuery || result.debugQuery || getCapturedQueries();
  const persistedSpec = finalSpec && typeof finalSpec === 'object'
    ? { ...finalSpec, generatedQuery }
    : { generatedQuery };

  return {
    reply: result.reply,
    intent: result.intent || finalSpec.task || 'ERP_QUERY',
    category: 'ERP_QUERY',
    data: result.data || null,
    table: result.table || null,
    keyMetrics: result.keyMetrics || null,
    needsClarification,
    options,
    suggestions,
    generatedQuery,
    spec: persistedSpec
  };
}

async function resolveAuthorizedTargetPool(req, pool, connectionId, user) {
  if (!connectionId) {
    return { allowed: true, targetPool: pool };
  }
  const isAssistanceTenant = String(req?.tenant || '').toLowerCase() === 'nexora_assistance_db';
  if (!isAssistanceTenant) {
    return {
      allowed: false,
      forbiddenPayload: {
        reply: "You don't have permission to switch database connections from this tenant.",
        intent: 'FORBIDDEN',
        status: 'forbidden',
        category: 'ERP_QUERY',
        table: null,
        needsClarification: false
      }
    };
  }
  const connVerification = await nexoraConnections.verifyConnectionAccess(pool, connectionId, user);
  if (!connVerification.allowed) {
    return {
      allowed: false,
      forbiddenPayload: {
        reply: "You don't have permission to access the selected database connection, or the connection is inactive.",
        intent: 'FORBIDDEN',
        status: 'forbidden',
        category: 'ERP_QUERY',
        table: null,
        needsClarification: false
      }
    };
  }
  if (req && typeof req === 'object') {
    req.nexoraConnectionVerified = true;
    req.nexoraVerifiedConnection = connVerification.connection;
  }
  const targetPool = await nexoraConnections.getTargetPool(pool, connectionId);
  return { allowed: true, targetPool };
}

/**
 * Main /api/chatbot/ask endpoint
 * Saves every user & assistant message to the current conversation
 */
exports.ask = async (req, res) => {
  let pool = null;
  let user = null;
  let userMsgId = null;
  let convId = null;

  const { message, conversationId, type, entity, code, pendingSpec } = req.body || {};

  const isEntityChoice = type === 'entity_choice' || req.body?.payload?.type === 'entity_choice';
  const choiceEntity = entity || req.body?.payload?.entity;
  const choiceCode = code || req.body?.payload?.code;
  const choicePendingSpec = pendingSpec || req.body?.payload?.pendingSpec;

  let cleanMessage = '';

  if (isEntityChoice) {
    if (!choiceCode) {
      return res.status(400).json({
        reply: 'Please provide a valid selection.',
        intent: 'FALLBACK'
      });
    }
    cleanMessage = req.body?.label || `Selected ${choiceCode}`;
  } else {
    if (!message || typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({
        reply: 'Please provide a question or instruction.',
        intent: 'FALLBACK'
      });
    }

    cleanMessage = (message || '').trim().replace(/<[^>]*>?/gm, '');
    if (cleanMessage.length > 500) {
      return res.status(400).json({
        reply: 'Your message exceeds the 500-character limit. Please shorten your question.',
        intent: 'FALLBACK'
      });
    }
  }

  const userId = req.user?.id || null;

  if (!checkRateLimit(userId)) {
    return res.status(429).json({
      reply: "You're sending questions too quickly. Please wait a moment before asking another question.",
      intent: 'RATE_LIMIT'
    });
  }

  try {
    pool = await getConnection(req);
    if (req && typeof req === 'object') {
      req.pool = pool;
    }

    if (userId) {
      try {
        user = await User.getById(userId, req);
      } catch (e) {
        user = req.user;
      }
    }

    const connectionId = req.body?.connectionId || req.headers?.['x-chatbot-connection-id'] || null;

    const connAuth = await resolveAuthorizedTargetPool(req, pool, connectionId, user);
    if (!connAuth.allowed) {
      return res.status(403).json(connAuth.forbiddenPayload);
    }

    // Ensure conversation exists in DB; enforces strict ownership (returns 404 if owned by another user)
    const convResult = await conversationStorage.ensureConversation(pool, userId, conversationId, cleanMessage, connectionId);
    if (convResult?.notFound) {
      return res.status(404).json({
        error: 'Conversation not found or unauthorized.',
        reply: 'Conversation not found.',
        intent: 'NOT_FOUND'
      });
    }
    convId = convResult.convId;

    // Save user message to DB
    userMsgId = await conversationStorage.saveMessage(pool, {
      conversationId: convId,
      userId,
      role: 'user',
      content: cleanMessage
    });

    const targetPool = connAuth.targetPool;

    const pipelineResult = await runChatbotPipeline({
      req,
      pool: targetPool,
      user,
      userId,
      convId,
      cleanMessage,
      isEntityChoice,
      choiceEntity,
      choiceCode,
      choicePendingSpec
    });

    // Save assistant message to DB
    const botMsgId = await conversationStorage.saveMessage(pool, {
      conversationId: convId,
      userId,
      role: 'assistant',
      content: pipelineResult.reply,
      table: pipelineResult.table,
      keyMetrics: pipelineResult.keyMetrics,
      spec: pipelineResult.spec,
      payload: pipelineResult.spec,
      intent: pipelineResult.intent,
      parentMessageId: userMsgId,
      isCurrent: 1
    });

    // Phase 5.5.23: Asynchronously dispatch eligible query to non-blocking shadow NLP runner
    try {
      const activeShadowRunner = getShadowRunner();
      if (activeShadowRunner) {
        activeShadowRunner.dispatch({
          cleanMessage,
          trustedContext: {
            tenantId: req.tenant,
            tenant: req.tenant,
            userId: userId,
            roles: req.roles || req.user?.roles || []
          },
          productionResult: pipelineResult
        });
      }
    } catch (shadowErr) {
      // Safe fallback: zero effect on production response
      console.warn('[Nexora Chatbot] Shadow dispatch warning:', shadowErr.message);
    }

    return res.status(200).json({
      conversationId: convId,
      messageId: botMsgId,
      userMessageId: userMsgId,
      reply: pipelineResult.reply,
      intent: pipelineResult.intent,
      category: pipelineResult.category,
      data: pipelineResult.data,
      table: pipelineResult.table,
      keyMetrics: pipelineResult.keyMetrics,
      needsClarification: pipelineResult.needsClarification,
      options: pipelineResult.options,
      suggestions: pipelineResult.suggestions,
      generatedQuery: pipelineResult.generatedQuery || null
    });
  } catch (error) {
    console.error('[Nexora Chatbot] Execution error:', error);
    const connectionId = req.body?.connectionId || req.headers?.['x-chatbot-connection-id'] || null;
    const hasConnectionSelected = Boolean(connectionId);
    const isMissingErpSchema = /invalid object name|invalid column name/i.test(error?.message || '');

    if (hasConnectionSelected && isMissingErpSchema && pool && cleanMessage) {
      try {
        const targetPool = await nexoraConnections.getTargetPool(pool, connectionId);
        const schemaResult = await trySchemaAwareQuery(pool, targetPool, connectionId, cleanMessage, null, {
          user,
          authPool: req?.pool || pool
        });
        if (schemaResult) {
          const botMsgId = await conversationStorage.saveMessage(pool, {
            conversationId: convId,
            userId,
            role: 'assistant',
            content: schemaResult.reply,
            table: schemaResult.table,
            keyMetrics: schemaResult.keyMetrics,
            spec: schemaResult.spec,
            payload: schemaResult.spec,
            intent: schemaResult.intent,
            parentMessageId: userMsgId,
            isCurrent: 1
          });
          return res.status(200).json({
            conversationId: convId,
            messageId: botMsgId,
            userMessageId: userMsgId,
            reply: schemaResult.reply,
            intent: schemaResult.intent,
            category: schemaResult.category,
            table: schemaResult.table,
            keyMetrics: schemaResult.keyMetrics,
            needsClarification: false,
            generatedQuery: schemaResult.generatedQuery || null
          });
        }
      } catch (_se) {}
    }

    const userErrorMessage = isMissingErpSchema
      ? (hasConnectionSelected
          ? `The selected database does not contain the expected ERP table for this query (${error.message}).`
          : 'No ERP database is currently connected for this query. Please select a target database from the **Database** menu or the top-right dropdown and try again.')
      : 'An error occurred while retrieving data from the database. Please try again in a moment.';

    let errBotMsgId = null;
    if (pool && convId) {
      errBotMsgId = await conversationStorage.saveMessage(pool, {
        conversationId: convId,
        userId,
        role: 'assistant',
        content: userErrorMessage,
        intent: 'ERROR',
        parentMessageId: userMsgId,
        isCurrent: 1
      });
    }

    return res.status(200).json({
      conversationId: convId,
      messageId: errBotMsgId || null,
      userMessageId: userMsgId || null,
      reply: userErrorMessage,
      intent: 'ERROR',
      category: 'ERROR',
      needsClarification: false
    });
  }
};

/**
 * Phase 6: GET /api/chatbot/suggestions/recent & GET /api/chatbot/suggestions
 * Returns the logged-in user's 5 most recent or most frequent entities as ready-to-send questions,
 * or random active entities for users with no history.
 */
exports.getSuggestions = async (req, res) => {
  let pool = null;
  try {
    pool = await getConnection(req);
    const connectionId = req.headers?.['x-chatbot-connection-id'] || req.query?.connectionId || null;
    const targetPool = connectionId ? await nexoraConnections.getTargetPool(pool, connectionId) : pool;
    const userId = req.user?.id || null;
    const chips = await getRecentOrSuggestedChips(targetPool, userId, 5);
    return res.status(200).json({ suggestions: chips });
  } catch (error) {
    console.error('[Nexora Chatbot] getSuggestions error:', error.message);
    return res.status(200).json({
      suggestions: [
        'Top 10 customers by outstanding',
        'Top 5 employees by sales this year',
        'Pending sales orders',
        'Available stock of an item',
        'Pending purchase orders'
      ]
    });
  }
};
exports.getRecentSuggestions = exports.getSuggestions;

/**
 * Phase 7: GET /api/chatbot/conversations
 * List all conversations for the authenticated user
 */
exports.getConversations = async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const pool = await getConnection(req);
    const connectionId = req.headers?.['x-chatbot-connection-id'] || req.query?.connectionId || null;
    const conversations = await conversationStorage.getUserConversations(pool, userId, connectionId);
    return res.status(200).json({ conversations });
  } catch (error) {
    console.error('[Nexora Chatbot] getConversations error:', error);
    return res.status(500).json({ error: 'Failed to retrieve conversations' });
  }
};

/**
 * Phase 7: GET /api/chatbot/conversations/:id
 * Fetch conversation details & its active message history
 */
exports.getConversationById = async (req, res) => {
  try {
    const userId = req.user?.id;
    const { id } = req.params;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const pool = await getConnection(req);
    const result = await conversationStorage.getConversationById(pool, userId, id);
    if (!result) {
      return res.status(404).json({ error: 'Conversation not found' });
    }
    return res.status(200).json(result);
  } catch (error) {
    console.error('[Nexora Chatbot] getConversationById error:', error);
    return res.status(500).json({ error: 'Failed to retrieve conversation' });
  }
};

/**
 * Phase 7: POST /api/chatbot/conversations
 * Create a new conversation
 */
exports.createConversation = async (req, res) => {
  try {
    const userId = req.user?.id;
    const { title } = req.body || {};
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const cleanTitle = (title || '').trim().replace(/<[^>]*>?/gm, '');
    if (cleanTitle.length > 100) {
      return res.status(400).json({ error: 'Title exceeds the 100-character limit.' });
    }

    const pool = await getConnection(req);
    const connectionId = req.body?.connectionId || req.headers?.['x-chatbot-connection-id'] || null;
    const newConv = await conversationStorage.createConversation(pool, userId, cleanTitle, connectionId);
    return res.status(201).json(newConv);
  } catch (error) {
    console.error('[Nexora Chatbot] createConversation error:', error);
    return res.status(500).json({ error: 'Failed to create conversation' });
  }
};

/**
 * Phase 7: PATCH /api/chatbot/conversations/:id
 * Rename or pin/unpin conversation
 */
exports.updateConversation = async (req, res) => {
  try {
    const userId = req.user?.id;
    const { id } = req.params;
    const { title, isPinned } = req.body || {};
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    let cleanTitle = undefined;
    if (title !== undefined) {
      cleanTitle = String(title).trim().replace(/<[^>]*>?/gm, '');
      if (cleanTitle.length > 100) {
        return res.status(400).json({ error: 'Title exceeds the 100-character limit.' });
      }
    }

    const pool = await getConnection(req);
    const updated = await conversationStorage.updateConversation(pool, userId, id, { title: cleanTitle, isPinned });
    if (!updated) {
      return res.status(404).json({ error: 'Conversation not found or unauthorized' });
    }
    return res.status(200).json(updated);
  } catch (error) {
    console.error('[Nexora Chatbot] updateConversation error:', error);
    return res.status(500).json({ error: 'Failed to update conversation' });
  }
};

/**
 * Phase 7: DELETE /api/chatbot/conversations/:id
 * Soft delete conversation
 */
exports.deleteConversation = async (req, res) => {
  try {
    const userId = req.user?.id;
    const { id } = req.params;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const pool = await getConnection(req);
    const success = await conversationStorage.deleteConversation(pool, userId, id);
    if (!success) {
      return res.status(404).json({ error: 'Conversation not found or unauthorized' });
    }
    return res.status(200).json({ success: true, message: 'Conversation deleted' });
  } catch (error) {
    console.error('[Nexora Chatbot] deleteConversation error:', error);
    return res.status(500).json({ error: 'Failed to delete conversation' });
  }
};

/**
 * Phase 7: POST /api/chatbot/messages/:id/edit
 * Saves new version, re-runs it, keeps the old version
 */
exports.editMessage = async (req, res) => {
  const { id } = req.params;
  const { message, content } = req.body || {};
  const newText = (message || content || '').trim().replace(/<[^>]*>?/gm, '');

  if (!newText) {
    return res.status(400).json({ error: 'Message content is required.' });
  }
  if (newText.length > 500) {
    return res.status(400).json({ error: 'Message exceeds the 500-character limit.' });
  }

  const userId = req.user?.id || null;
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });

  try {
    const pool = await getConnection(req);
    if (req && typeof req === 'object') {
      req.pool = pool;
    }
    const oldMsg = await conversationStorage.getMessageById(pool, userId, id);
    if (!oldMsg) {
      return res.status(404).json({ error: 'Message not found or unauthorized.' });
    }

    let user = req.user;
    try {
      user = await User.getById(userId, req);
    } catch (e) {}

    if (oldMsg.role === 'user') {
      // Mark old user message superseded
      await conversationStorage.archiveMessage(pool, oldMsg.id);
      // Mark previous assistant replies to this user message superseded
      await conversationStorage.archiveChildMessages(pool, oldMsg.id);

      // Save new user message version
      const newVersion = (oldMsg.version || 1) + 1;
      const newUserId = await conversationStorage.saveMessage(pool, {
        conversationId: oldMsg.conversationId,
        userId,
        role: 'user',
        content: newText,
        version: newVersion,
        parentMessageId: oldMsg.id,
        isCurrent: 1
      });

      // Re-run execution pipeline for the edited question
      const connectionId = req.body?.connectionId || req.headers?.['x-chatbot-connection-id'] || null;
      const connAuth = await resolveAuthorizedTargetPool(req, pool, connectionId, user);
      if (!connAuth.allowed) {
        return res.status(403).json(connAuth.forbiddenPayload);
      }
      const targetPool = connAuth.targetPool;
      const pipelineResult = await runChatbotPipeline({
        req,
        pool: targetPool,
        user,
        userId,
        convId: oldMsg.conversationId,
        cleanMessage: newText
      });

      // Save new assistant response
      const newBotId = await conversationStorage.saveMessage(pool, {
        conversationId: oldMsg.conversationId,
        userId,
        role: 'assistant',
        content: pipelineResult.reply,
        table: pipelineResult.table,
        keyMetrics: pipelineResult.keyMetrics,
        spec: pipelineResult.spec,
        intent: pipelineResult.intent,
        version: 1,
        parentMessageId: newUserId,
        isCurrent: 1
      });

      return res.status(200).json({
        success: true,
        conversationId: oldMsg.conversationId,
        userMessageId: newUserId,
        messageId: newBotId,
        version: newVersion,
        reply: pipelineResult.reply,
        intent: pipelineResult.intent,
        category: pipelineResult.category,
        table: pipelineResult.table,
        keyMetrics: pipelineResult.keyMetrics,
        suggestions: pipelineResult.suggestions,
        generatedQuery: pipelineResult.generatedQuery || null
      });
    } else {
      // Role is assistant: archive old assistant message, re-run prompt
      await conversationStorage.archiveMessage(pool, oldMsg.id);
      let promptToRun = newText;
      if (!promptToRun && oldMsg.parentMessageId) {
        const parentMsg = await conversationStorage.getMessageById(pool, userId, oldMsg.parentMessageId);
        if (parentMsg) promptToRun = parentMsg.content;
      }
      if (!promptToRun) {
        promptToRun = await conversationStorage.getPreviousUserMessageContent(pool, oldMsg.conversationId, oldMsg.createdAt);
      }

      const connectionId = req.body?.connectionId || req.headers?.['x-chatbot-connection-id'] || null;
      const connAuth = await resolveAuthorizedTargetPool(req, pool, connectionId, user);
      if (!connAuth.allowed) {
        return res.status(403).json(connAuth.forbiddenPayload);
      }
      const targetPool = connAuth.targetPool;
      const pipelineResult = await runChatbotPipeline({
        req,
        pool: targetPool,
        user,
        userId,
        convId: oldMsg.conversationId,
        cleanMessage: promptToRun
      });

      const newVersion = (oldMsg.version || 1) + 1;
      const newBotId = await conversationStorage.saveMessage(pool, {
        conversationId: oldMsg.conversationId,
        userId,
        role: 'assistant',
        content: pipelineResult.reply,
        table: pipelineResult.table,
        keyMetrics: pipelineResult.keyMetrics,
        spec: pipelineResult.spec,
        intent: pipelineResult.intent,
        version: newVersion,
        parentMessageId: oldMsg.parentMessageId,
        isCurrent: 1
      });

      return res.status(200).json({
        success: true,
        conversationId: oldMsg.conversationId,
        messageId: newBotId,
        version: newVersion,
        reply: pipelineResult.reply,
        intent: pipelineResult.intent,
        category: pipelineResult.category,
        table: pipelineResult.table,
        keyMetrics: pipelineResult.keyMetrics,
        suggestions: pipelineResult.suggestions,
        generatedQuery: pipelineResult.generatedQuery || null
      });
    }
  } catch (error) {
    console.error('[Nexora Chatbot] editMessage error:', error);
    return res.status(500).json({ error: 'Failed to edit message: ' + error.message });
  }
};

/**
 * Phase 7: POST /api/chatbot/messages/:id/regenerate
 * Re-runs query for message, incrementing version and archiving previous reply
 */
exports.regenerateMessage = async (req, res) => {
  const { id } = req.params;
  const userId = req.user?.id || null;
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });

  try {
    const pool = await getConnection(req);
    if (req && typeof req === 'object') {
      req.pool = pool;
    }
    const oldMsg = await conversationStorage.getMessageById(pool, userId, id);
    if (!oldMsg) {
      return res.status(404).json({ error: 'Message not found or unauthorized.' });
    }

    let user = req.user;
    try {
      user = await User.getById(userId, req);
    } catch (e) {}

    if (oldMsg.role === 'assistant') {
      await conversationStorage.archiveMessage(pool, oldMsg.id);

      let prompt = '';
      const parentUserMsgId = oldMsg.parentMessageId;
      if (parentUserMsgId) {
        const parentMsg = await conversationStorage.getMessageById(pool, userId, parentUserMsgId);
        if (parentMsg) prompt = parentMsg.content;
      }
      if (!prompt) {
        prompt = await conversationStorage.getPreviousUserMessageContent(pool, oldMsg.conversationId, oldMsg.createdAt);
      }

      const connectionId = req.body?.connectionId || req.headers?.['x-chatbot-connection-id'] || null;
      const connAuth = await resolveAuthorizedTargetPool(req, pool, connectionId, user);
      if (!connAuth.allowed) {
        return res.status(403).json(connAuth.forbiddenPayload);
      }
      const targetPool = connAuth.targetPool;

      const pipelineResult = await runChatbotPipeline({
        req,
        pool: targetPool,
        user,
        userId,
        convId: oldMsg.conversationId,
        cleanMessage: prompt
      });

      const newVersion = (oldMsg.version || 1) + 1;
      const newBotId = await conversationStorage.saveMessage(pool, {
        conversationId: oldMsg.conversationId,
        userId,
        role: 'assistant',
        content: pipelineResult.reply,
        table: pipelineResult.table,
        keyMetrics: pipelineResult.keyMetrics,
        spec: pipelineResult.spec,
        intent: pipelineResult.intent,
        version: newVersion,
        parentMessageId: parentUserMsgId,
        isCurrent: 1
      });

      return res.status(200).json({
        success: true,
        conversationId: oldMsg.conversationId,
        messageId: newBotId,
        version: newVersion,
        reply: pipelineResult.reply,
        intent: pipelineResult.intent,
        category: pipelineResult.category,
        table: pipelineResult.table,
        keyMetrics: pipelineResult.keyMetrics,
        suggestions: pipelineResult.suggestions,
        generatedQuery: pipelineResult.generatedQuery || null
      });
    } else {
      // Role is user
      await conversationStorage.archiveChildMessages(pool, oldMsg.id);

      const connectionId = req.body?.connectionId || req.headers?.['x-chatbot-connection-id'] || null;
      const connAuth = await resolveAuthorizedTargetPool(req, pool, connectionId, user);
      if (!connAuth.allowed) {
        return res.status(403).json(connAuth.forbiddenPayload);
      }
      const targetPool = connAuth.targetPool;

      const pipelineResult = await runChatbotPipeline({
        req,
        pool: targetPool,
        user,
        userId,
        convId: oldMsg.conversationId,
        cleanMessage: oldMsg.content
      });

      const newBotId = await conversationStorage.saveMessage(pool, {
        conversationId: oldMsg.conversationId,
        userId,
        role: 'assistant',
        content: pipelineResult.reply,
        table: pipelineResult.table,
        keyMetrics: pipelineResult.keyMetrics,
        spec: pipelineResult.spec,
        intent: pipelineResult.intent,
        version: 1,
        parentMessageId: oldMsg.id,
        isCurrent: 1
      });

      return res.status(200).json({
        success: true,
        conversationId: oldMsg.conversationId,
        messageId: newBotId,
        reply: pipelineResult.reply,
        intent: pipelineResult.intent,
        category: pipelineResult.category,
        table: pipelineResult.table,
        keyMetrics: pipelineResult.keyMetrics,
        suggestions: pipelineResult.suggestions,
        generatedQuery: pipelineResult.generatedQuery || null
      });
    }
  } catch (error) {
    console.error('[Nexora Chatbot] regenerateMessage error:', error);
    return res.status(500).json({ error: 'Failed to regenerate message: ' + error.message });
  }
};

/**
 * POST /api/chatbot/messages/:id/version
 * Switch active version of a message strictly verifying ownership
 */
exports.setActiveVersion = async (req, res) => {
  const { id } = req.params;
  const userId = req.user?.id || null;
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });

  try {
    const pool = await getConnection(req);
    const success = await conversationStorage.setActiveMessageVersion(pool, userId, id);
    if (!success) {
      return res.status(404).json({ error: 'Message not found or unauthorized' });
    }
    return res.status(200).json({ success: true, messageId: id });
  } catch (error) {
    console.error('[Nexora Chatbot] setActiveVersion error:', error);
    return res.status(500).json({ error: 'Failed to switch version: ' + error.message });
  }
};

/**
 * Phase 7: POST /api/chatbot/shares
 * Creates a read-only snapshot share link with expiry and revoke capabilities
 */
exports.createShare = async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const { conversationId, messageId, title, expiresInHours } = req.body || {};
    if (!conversationId) {
      return res.status(400).json({ error: 'conversationId is required to create a share link.' });
    }

    const cleanTitle = title ? String(title).trim().replace(/<[^>]*>?/gm, '') : undefined;
    if (cleanTitle && cleanTitle.length > 100) {
      return res.status(400).json({ error: 'Title exceeds the 100-character limit.' });
    }

    const pool = await getConnection(req);
    // Build snapshot ON THE SERVER from stored messages; any client-provided snapshot is ignored
    const share = await conversationStorage.createShare(pool, userId, {
      conversationId,
      messageId,
      title: cleanTitle,
      expiresInHours
    });

    if (share?.notFound) {
      return res.status(404).json({ error: share.error || 'Conversation not found or unauthorized.' });
    }

    return res.status(201).json(share);
  } catch (error) {
    console.error('[Nexora Chatbot] createShare error:', error);
    return res.status(500).json({ error: 'Failed to create share link: ' + error.message });
  }
};

/**
 * Phase 7: GET /api/chatbot/shares/:token
 * Read-only snapshot view for logged-in ERP users
 */
exports.getShare = async (req, res) => {
  try {
    const { token } = req.params;
    if (!token) return res.status(400).json({ error: 'Share token is required.' });

    const pool = await getConnection(req);
    const share = await conversationStorage.getShareByToken(pool, token);

    if (!share) {
      return res.status(404).json({ error: 'Share link not found.' });
    }
    if (share.status === 410 || share.error === 'revoked') {
      return res.status(410).json({ error: 'Revoked', message: share.message });
    }
    if (share.status === 410 || share.error === 'expired') {
      return res.status(410).json({ error: 'Expired', message: share.message });
    }

    return res.status(200).json(share);
  } catch (error) {
    console.error('[Nexora Chatbot] getShare error:', error);
    return res.status(500).json({ error: 'Failed to fetch share link: ' + error.message });
  }
};

/**
 * Phase 7: DELETE /api/chatbot/shares/:token or POST /api/chatbot/shares/:token/revoke
 * Revoke a share link (only owner can revoke)
 */
exports.revokeShare = async (req, res) => {
  try {
    const userId = req.user?.id;
    const { token } = req.params;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const pool = await getConnection(req);
    const revoked = await conversationStorage.revokeShare(pool, userId, token);

    if (!revoked) {
      return res.status(404).json({ error: 'Share link not found or unauthorized.' });
    }

    return res.status(200).json({ success: true, message: 'Share link revoked successfully.' });
  } catch (error) {
    console.error('[Nexora Chatbot] revokeShare error:', error);
    return res.status(500).json({ error: 'Failed to revoke share link: ' + error.message });
  }
};

/**
 * Phase 7: POST /api/chatbot/messages/:id/feedback
 * Records thumbs_up / thumbs_down feedback with optional notes
 */
exports.saveFeedback = async (req, res) => {
  try {
    const userId = req.user?.id;
    const { id } = req.params;
    const { feedback, notes } = req.body || {};

    if (!userId) return res.status(401).json({ error: 'Unauthorized' });
    if (!['thumbs_up', 'thumbs_down', 'none'].includes(feedback)) {
      return res.status(400).json({ error: 'Feedback must be thumbs_up, thumbs_down, or none.' });
    }

    const pool = await getConnection(req);
    const saved = await conversationStorage.saveFeedback(pool, userId, id, feedback, notes);

    if (!saved) {
      return res.status(404).json({ error: 'Message not found or unauthorized.' });
    }

    return res.status(200).json({ success: true, feedback, notes });
  } catch (error) {
    console.error('[Nexora Chatbot] saveFeedback error:', error);
    return res.status(500).json({ error: 'Failed to save feedback: ' + error.message });
  }
};

/**
 * Table Pagination: POST /api/chatbot/messages/:id/page
 * Re-runs stored structured spec with OFFSET / FETCH and stable ORDER BY.
 * No LLM call. Page size max 100. Validates page and pageSize as positive integers.
 * Strict ownership check: message must belong to a non-deleted conversation of logged-in user.
 */
exports.getMessagePage = async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const { id } = req.params;
    if (!id) return res.status(404).json({ error: 'Message ID is required.' });

    const pageRaw = req.body?.page;
    const pageSizeRaw = req.body?.pageSize;

    const page = parseInt(pageRaw, 10);
    let pageSize = parseInt(pageSizeRaw, 10);

    if (isNaN(page) || page < 1 || isNaN(pageSize) || pageSize < 1) {
      return res.status(400).json({ error: 'page and pageSize must be positive integers.' });
    }

    if (pageSize > 100) {
      pageSize = 100;
    }

    const pool = await getConnection(req);

    // Ownership check: must belong to a conversation of logged-in user (returns null if other user or deleted)
    const msg = await conversationStorage.getMessageById(pool, userId, id);
    if (!msg) {
      return res.status(404).json({ error: 'Message not found or unauthorized.' });
    }

    const rawSpec = msg.spec || msg.payload;
    if (!rawSpec) {
      return res.status(404).json({ error: 'No stored specification found for this message.' });
    }

    let spec = null;
    try {
      spec = typeof rawSpec === 'string' ? JSON.parse(rawSpec) : rawSpec;
    } catch (e) {
      return res.status(400).json({ error: 'Invalid stored specification.' });
    }

    let user = req.user;
    try {
      user = await User.getById(userId, req);
    } catch (e) {}

    const startTime = Date.now();
    const context = {
      pool,
      user,
      req,
      page,
      pageSize,
      startTime
    };

    const result = await compileAndExecuteSpec(spec, context);

    if (result.intent === 'FORBIDDEN') {
      return res.status(403).json({ error: result.reply });
    }

    return res.status(200).json({
      messageId: id,
      table: result.table,
      pagination: result.table?.pagination || {
        total: result.table?.rows?.length || 0,
        page,
        pageSize,
        hasMore: false
      }
    });
  } catch (error) {
    console.error('[Nexora Chatbot] getMessagePage error:', error);
    return res.status(500).json({ error: 'Failed to retrieve page: ' + error.message });
  }
};

/**
 * Table Export: POST /api/chatbot/messages/:id/export
 * Re-runs stored structured spec returning all rows (capped at 5,000).
 * Reports truncated: true if cap is hit.
 * Strict ownership check: message must belong to a non-deleted conversation of logged-in user.
 */
exports.exportMessageTable = async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const { id } = req.params;
    if (!id) return res.status(404).json({ error: 'Message ID is required.' });

    const pool = await getConnection(req);

    // Ownership check
    const msg = await conversationStorage.getMessageById(pool, userId, id);
    if (!msg) {
      return res.status(404).json({ error: 'Message not found or unauthorized.' });
    }

    const rawSpec = msg.spec || msg.payload;
    if (!rawSpec) {
      return res.status(404).json({ error: 'No stored specification found for this message.' });
    }

    let spec = null;
    try {
      spec = typeof rawSpec === 'string' ? JSON.parse(rawSpec) : rawSpec;
    } catch (e) {
      return res.status(400).json({ error: 'Invalid stored specification.' });
    }

    let user = req.user;
    try {
      user = await User.getById(userId, req);
    } catch (e) {}

    const startTime = Date.now();
    const context = {
      pool,
      user,
      req,
      exportAll: true,
      page: 1,
      pageSize: 5000,
      startTime
    };

    const result = await compileAndExecuteSpec(spec, context);

    if (result.intent === 'FORBIDDEN') {
      return res.status(403).json({ error: result.reply });
    }

    const total = result.table?.pagination?.total ?? result.table?.rows?.length ?? 0;
    const isTruncated = total > 5000 || result.table?.truncated === true;
    const rows = (result.table?.rows || []).slice(0, 5000);
    const truncatedMessage = isTruncated ? 'Exported first 5,000 rows' : null;

    return res.status(200).json({
      messageId: id,
      table: {
        ...result.table,
        rows,
        truncated: isTruncated,
        truncatedMessage
      },
      total,
      truncated: isTruncated,
      message: truncatedMessage
    });
  } catch (error) {
    console.error('[Nexora Chatbot] exportMessageTable error:', error);
    return res.status(500).json({ error: 'Failed to export table: ' + error.message });
  }
};

exports.runChatbotPipeline = runChatbotPipeline;
exports.getShadowRunner = getShadowRunner;
Object.defineProperty(exports, 'shadowRunner', {
  enumerable: true,
  configurable: true,
  get: () => getShadowRunner()
});


