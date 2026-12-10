/**
 * Conversation Memory for Nexora Chatbot
 * Stores recent context (last 5 messages) per conversationId to resolve follow-up questions.
 * 
 * Rules:
 * 1. Saved spec stores: resolved entity (type, id, code, display name), task, resolved period.
 * 2. "what about V4 FITNESS?" after aging gives aging of V4 FITNESS (keep task, swap entity).
 * 3. "what about Arun?" then "and last month?" reuses the resolved Arun without re-prompting.
 * 4. Pronouns (him, her, it, its, them, this customer) refer to the last resolved entity of a compatible type.
 * 5. "ledger for September" after a customer answer uses that customer.
 * 6. Pending-order lists save spec so "only overdue", "for CN ENTERPRISES", "largest first", "top 5", "this month" modify it.
 * 7. "now show 20" changes the limit of the last list.
 * 8. With no context, ask what to check. Never reuse previous entity for an unrelated new question.
 */

class ConversationMemory {
  constructor() {
    this.sessions = new Map();
    this.consecutiveOutOfScope = new Map();
    this.lastVariants = new Map();
    this.shownExamplesHistory = new Map();
  }

  getHistory(conversationId) {
    if (!conversationId) return [];
    return this.sessions.get(conversationId) || [];
  }

  getLastEntry(conversationId) {
    const hist = this.getHistory(conversationId);
    return hist.length > 0 ? hist[hist.length - 1] : null;
  }

  addEntry(conversationId, entry) {
    if (!conversationId) return;
    const hist = this.sessions.get(conversationId) || [];

    // Ensure resolved entity fields are captured
    const spec = entry.spec || {};
    const resolvedEntity = entry.resolvedEntity || spec.resolvedEntity || {
      type: spec.entity || entry.entity,
      id: spec.resolvedId || entry.resolvedId,
      code: spec.resolvedCode || entry.resolvedCode,
      name: spec.resolvedName || entry.resolvedName
    };

    hist.push({
      ...entry,
      resolvedEntity,
      timestamp: new Date()
    });

    // Retain only last 5 messages
    if (hist.length > 5) {
      hist.shift();
    }
    this.sessions.set(conversationId, hist);
  }

  getConsecutiveOutOfScope(conversationId) {
    if (!conversationId) return 0;
    return this.consecutiveOutOfScope.get(conversationId) || 0;
  }

  incrementConsecutiveOutOfScope(conversationId) {
    if (!conversationId) return 1;
    const current = this.getConsecutiveOutOfScope(conversationId);
    const next = current + 1;
    this.consecutiveOutOfScope.set(conversationId, next);
    return next;
  }

  resetConsecutiveOutOfScope(conversationId) {
    if (conversationId) {
      this.consecutiveOutOfScope.set(conversationId, 0);
    }
  }

  getLastVariantIndex(conversationId, category) {
    if (!conversationId || !category) return -1;
    const key = `${conversationId}:${category}`;
    return this.lastVariants.has(key) ? this.lastVariants.get(key) : -1;
  }

  setLastVariantIndex(conversationId, category, index) {
    if (!conversationId || !category) return;
    this.lastVariants.set(`${conversationId}:${category}`, index);
  }

  getLastShownExamples(conversationId) {
    if (!conversationId) return [];
    const history = this.shownExamplesHistory.get(conversationId) || [];
    const flattened = [];
    for (const h of history) {
      if (Array.isArray(h.examples)) {
        flattened.push(...h.examples);
      }
    }
    return flattened;
  }

  recordShownExamples(conversationId, examples) {
    if (!conversationId || !Array.isArray(examples) || examples.length === 0) return;
    const history = this.shownExamplesHistory.get(conversationId) || [];
    history.push({ timestamp: new Date(), examples: [...examples] });
    while (history.length > 3) {
      history.shift();
    }
    this.shownExamplesHistory.set(conversationId, history);
  }

  clear(conversationId) {
    if (conversationId) {
      this.sessions.delete(conversationId);
      this.consecutiveOutOfScope.delete(conversationId);
      for (const key of this.lastVariants.keys()) {
        if (key.startsWith(`${conversationId}:`)) {
          this.lastVariants.delete(key);
        }
      }
      this.shownExamplesHistory.delete(conversationId);
    }
  }

  /**
   * Check if cleanMessage is a follow-up question.
   */
  async detectAndResolveFollowUp(conversationId, cleanMessage, pool) {
    if (!cleanMessage || typeof cleanMessage !== 'string') return null;
    const clean = cleanMessage.trim().replace(/[?!.]+$/, '').trim();
    const lower = clean.toLowerCase();

    // 1. Check Period follow-up:
    // e.g. "and for September", "for September", "in September", "what about last month", "and last month"
    const isSentinelRef = (ref) => /^(all\s*employees?|everyone|all|company|overall|nil|none)$/i.test(String(ref || '').trim());

    const isPeriodFollowUp = /^(and\s+)?(for|in|what\s+about|how\s+about|same\s+for)\s+(january|february|march|april|may|june|july|august|september|october|november|december|this\s+month|last\s+month|previous\s+month|this\s+year|last\s+year|this\s+week|last\s+week|previous\s+week|this\s+quarter|last\s+quarter|today|yesterday|tomorrow|(?:the\s+)?previous\s+day|(?:the\s+)?day\s+before(?:\s+yesterday)?|(?:this|last|previous|next)\s+(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)|(?:start|beginning|end)\s+of\s+(?:this|current|last|previous)\s+(?:month|year|financial\s+year|fy)|\d{4})$/i.test(lower)
      || /^(and\s+)?(september|october|november|december|january|february|march|april|may|june|july|august|this\s+month|last\s+month|previous\s+month|this\s+year|last\s+year|this\s+week|last\s+week|previous\s+week|today|yesterday|tomorrow|(?:the\s+)?previous\s+day|(?:the\s+)?day\s+before(?:\s+yesterday)?)$/i.test(lower);

    // 1b. Multi-period comparison follow-up ("Compare it with last week.")
    const compareFollowUpMatch = clean.match(/^compar(?:e|ing)\s+(?:it|this|that|sales|purchases?|orders?)?\s*(?:with|to|against|vs\.?|versus)\s+(.+)$/i);

    // 1c. "Show the same for <entity|branch>" follow-up
    const sameForMatch = clean.match(/^(?:show\s+)?(?:the\s+)?same\s+(?:for|in)\s+([a-zA-Z0-9\s._-]+)$/i);
    const isBranchSameFollowUp = Boolean(sameForMatch && /\bbranch\b/i.test(sameForMatch[1]));

    // 2. Check Pending-order list modifiers:
    // e.g. "only overdue", "for CN ENTERPRISES", "largest first", "top 5", "now show 20", "show 20"
    const isOverdueModifier = /^(only\s+overdue|overdue|most\s+overdue)$/i.test(lower);
    const isLargestModifier = /^(largest\s+first|by\s+value|highest\s+first|biggest\s+first)$/i.test(lower);
    const partyFilterMatch = clean.match(/^(?:for|of)\s+([a-zA-Z0-9\s._-]+)$/i);
    const isLimitModifier = /^(?:now\s+show|show|top|first|only)\s+(\d+)$/i.test(lower);

    const isListModifier = isOverdueModifier || isLargestModifier || Boolean(partyFilterMatch && !isPeriodFollowUp) || isLimitModifier;

    // 3. Pronoun / Metric follow-up:
    // e.g. "his target?", "target for him?", "aging for him", "his balance", "what about outstanding?", "show aging", "view ledger", "and its aging", "its aging"
    const isMetricFollowUp = /^(?:and\s+)?(?:his|her|their|its)\s+(?:target|sales|balance|aging|orders|invoices)$/i.test(lower)
      || /^(?:and\s+)?(?:target|aging|ledger|balance)\s+(?:for\s+)?(?:him|her|them|it|this\s+customer)$/i.test(lower)
      || /^(?:and\s+)?(?:show\s+aging|view\s+ledger|show\s+balance|what\s+about\s+outstanding)$/i.test(lower)
      || /^(?:and\s+)?(?:its\s+aging|aging)$/i.test(lower);

    // 4. Check Entity swap follow-up:
    // e.g. "what about V4 FITNESS?", "what about Arun?", "and Arun?", "how about Varun?", "Show the same for V4 FITNESS"
    const entityMatch = clean.match(/^(?:what\s+about|how\s+about|and)\s+([a-zA-Z0-9\s._/&()+:,#-]+)$/i)
      || (!isBranchSameFollowUp ? sameForMatch : null);
    const isEntityFollowUp = Boolean(
      entityMatch &&
      !isPeriodFollowUp &&
      !isListModifier &&
      !isMetricFollowUp &&
      !compareFollowUpMatch &&
      !isBranchSameFollowUp &&
      !/^(the|this|that|last|next|all|more|help|hi|hello|september|october|november|december|january|february|march|april|may|june|july|august|this\s+month|last\s+month|this\s+week|last\s+week|its\s+aging|his\s+aging|aging|(?:the\s+)?previous\s+day|(?:the\s+)?day\s+before)$/i.test(entityMatch[1].trim())
    );

    // Load spec from DB or memory (needed both for explicit follow-ups and direct clarification answers like "Q9" / "IFpro")
    let lastSpec = null;
    if (pool && conversationId) {
      try {
        const { getLastTurnFromDb } = require('./conversationStorage');
        const dbTurn = await getLastTurnFromDb(pool, conversationId);
        if (dbTurn?.spec) {
          lastSpec = dbTurn.spec;
        }
      } catch (e) {}
    }
    if (!lastSpec) {
      const inMem = this.getLastEntry(conversationId);
      if (inMem?.spec) lastSpec = inMem.spec;
    }

    // 5. Direct clarification reply when previous turn was missing an entityRef (e.g. bot asked "Please specify an item code or name." and user replied "Q9" or "IFpro")
    const isStandaloneQuestionWord = /\b(how\s+many|what\s+is|show|list|give|get|pending|overdue|top\s+\d+|total|count|stock|sales|balance|aging|ledger|orders?|invoices?|tables?|schema|hi|hello|hey|help|thanks?)\b/i.test(lower);
    const wordCount = clean.split(/\s+/).filter(Boolean).length;
    const prevMissingEntity = Boolean(
      lastSpec &&
      !lastSpec.entityRef &&
      !lastSpec.resolvedId &&
      !lastSpec.resolvedCode &&
      ['GET_STOCK_LEVEL', 'GET_ACCOUNT_BALANCE', 'GET_CUSTOMER_AGING', 'GET_LEDGER', 'GET_EMPLOYEE_SALES', 'GET_EMPLOYEE_TARGET'].includes(lastSpec.intent || '')
    );
    const isDirectClarificationAnswer = Boolean(
      prevMissingEntity &&
      clean.length >= 1 &&
      clean.length <= 80 &&
      wordCount <= 6 &&
      !isStandaloneQuestionWord &&
      !isPeriodFollowUp &&
      !isListModifier &&
      !isMetricFollowUp &&
      !compareFollowUpMatch &&
      !isBranchSameFollowUp
    );

    // 5b. Date-column switch follow-up on a previous generic_query (e.g. "Stock transfer by posting date", "by document date")
    const hasExplicitDateInFollowUp = /\b(jan|january|feb|february|mar|march|apr|april|may|jun|june|jul|july|aug|august|sep|sept|september|oct|october|nov|november|dec|december|this\s+month|last\s+month|this\s+year|last\s+year|this\s+week|last\s+week|today|yesterday|20\d{2})\b/i.test(lower);
    let requestedDateCol = null;
    if (/\bposting[\s_]+date\b/i.test(lower)) requestedDateCol = 'posting_date';
    else if (/\b(?:doc|document)[\s_]+date\b/i.test(lower)) requestedDateCol = 'document_date';
    else if (/\bdue[\s_]+date\b/i.test(lower)) requestedDateCol = 'due_date';
    else if (/\b(?:created|entry)[\s_]+(?:date|at)\b/i.test(lower)) requestedDateCol = 'created_at';
    const isDateColFollowUp = Boolean(
      requestedDateCol &&
      !hasExplicitDateInFollowUp &&
      /\b(?:filter\s+)?(?:by\s+)?(?:posting|doc|document|due|created|entry)[\s_]+date\b/i.test(lower)
    );

    // 5c. Semantic plan follow-ups ("Only last month", "Group them by item", "Which item had the highest quantity?", "Only pending")
    const isOnlyPeriodFollowUp = /^(?:only\s+)?(?:this\s+month|last\s+month|previous\s+month|this\s+year|last\s+year|this\s+week|last\s+week|today|yesterday|last\s+\d+\s+days?)$/i.test(lower);
    const isGroupByFollowUp = /\b(?:group\s+(?:them\s+)?by|by|wise)\s*(items?|warehouses?|customers?|vendors?|suppliers?|employees?|branch(?:es)?)\b/i.test(lower)
      || /\b(items?|warehouses?|customers?|vendors?|suppliers?)\s*[-]?\s*wise\b/i.test(lower);
    const isHighestFollowUp = /\b(?:which\s+(?:item|one|warehouse|customer)\s+(?:had|has)\s+(?:the\s+)?(?:highest|most|largest|lowest|least)|(?:highest|lowest|largest|smallest)\s+(?:quantity|amount|first))\b/i.test(lower);
    const isStatusOnlyFollowUp = /^(?:only\s+)?(pending|open|approved|completed|closed|rejected|cancelled)$/i.test(lower);
    const isSemanticPlanFollowUp = Boolean(
      lastSpec &&
      (lastSpec.task === 'semantic_plan' || lastSpec.semanticPlan) &&
      (isPeriodFollowUp || isOnlyPeriodFollowUp || isGroupByFollowUp || isHighestFollowUp || isStatusOnlyFollowUp || isLimitModifier || isDateColFollowUp)
    );

    if (!isPeriodFollowUp && !isListModifier && !isEntityFollowUp && !isMetricFollowUp && !compareFollowUpMatch && !isBranchSameFollowUp && !isDirectClarificationAnswer && !isDateColFollowUp && !isSemanticPlanFollowUp) {
      return null;
    }

    // If no context exists, ask what to check
    if (!lastSpec) {
      return {
        noContext: true,
        reply: "Which employee, customer, or report would you like to check?"
      };
    }

    if (compareFollowUpMatch) {
      const compPeriod = compareFollowUpMatch[1].trim();
      return {
        unsupportedFollowUp: true,
        intent: 'UNSUPPORTED',
        reply: `Side-by-side comparison with **${compPeriod}** is not supported in a single query yet, though I can show you the figures for **${compPeriod}** on its own if you ask directly.`
      };
    }

    if (isBranchSameFollowUp && !(lastSpec.task === 'count' && lastSpec.entity === 'employee')) {
      return {
        unsupportedFollowUp: true,
        intent: 'UNSUPPORTED',
        reply: `Branch-wise filtering is not currently supported on this summary query. You can request company-wide totals or an individual employee's sales instead.`
      };
    }

    // Case 0b: Semantic plan follow-up (preserves domain, warehouse filters, dateFilter, groupBy across turns)
    if (isSemanticPlanFollowUp) {
      const basePlan = { ...(lastSpec.semanticPlan || lastSpec) };
      const { extractDateFilter } = require('./schemaAwareQueryEngine');
      if (isPeriodFollowUp || isOnlyPeriodFollowUp) {
        const df = extractDateFilter(lower);
        if (df) basePlan.dateFilter = df;
      }
      if (isGroupByFollowUp) {
        if (/\bitem/i.test(lower)) basePlan.groupBy = 'item';
        else if (/\bwarehouse/i.test(lower)) basePlan.groupBy = 'warehouse';
        else if (/\bcustomer/i.test(lower)) basePlan.groupBy = 'customer';
        else if (/\b(vendor|supplier)/i.test(lower)) basePlan.groupBy = 'vendor';
        basePlan.operation = 'summary';
      }
      if (isHighestFollowUp) {
        basePlan.operation = 'ranking';
        basePlan.sortDirection = /\b(lowest|least|smallest)\b/i.test(lower) ? 'ASC' : 'DESC';
        if (!basePlan.groupBy && basePlan.domain === 'inventory_transfer') basePlan.groupBy = 'item';
        if (/\bwhich\s+/i.test(lower)) basePlan.limit = 1;
      }
      if (isStatusOnlyFollowUp) {
        basePlan.status = lower.replace(/^only\s+/i, '').trim();
      }
      if (isLimitModifier) {
        const limM = lower.match(/(\d+)/);
        if (limM) basePlan.limit = Math.min(Math.max(parseInt(limM[1], 10), 1), 100);
      }
      if (isDateColFollowUp && requestedDateCol) {
        basePlan.preferredDateColumn = requestedDateCol;
      }
      basePlan.rawQuery = clean;
      return {
        task: 'semantic_plan',
        table: lastSpec.table,
        semanticPlan: basePlan
      };
    }

    // Case 0: Date-column switch on a previous generic_query (preserves Sept/etc. dateFilter & filters)
    if (isDateColFollowUp && (lastSpec.task === 'generic_query' || lastSpec.intent === 'GENERIC_LIST') && lastSpec.plan) {
      const updatedPlan = {
        ...lastSpec.plan,
        preferredDateColumn: requestedDateCol,
        rawQuery: clean
      };
      return {
        task: 'generic_query',
        intent: 'GENERIC_LIST',
        table: lastSpec.table,
        limit: lastSpec.limit || updatedPlan.limit,
        plan: updatedPlan
      };
    }

    const merged = { ...lastSpec };
    if (isSentinelRef(merged.entityRef)) {
      merged.entityRef = null;
      merged.resolvedId = null;
      merged.resolvedCode = null;
      merged.resolvedName = null;
    }

    // Case 1: Period follow-up ("and last month?", "for September", "what about the previous day?")
    if (isPeriodFollowUp) {
      if (/(?:the\s+)?(?:previous\s+day|day\s+before)\b/i.test(lower) && !/day\s+before\s+yesterday/i.test(lower)) {
        const { resolveDates, formatDate, formatDisplayDate } = require('./dateResolver');
        let anchorYmd = (lastSpec.fromDate && (!lastSpec.toDate || lastSpec.fromDate === lastSpec.toDate))
          ? lastSpec.fromDate
          : null;
        if (!anchorYmd && lastSpec.period) {
          const prevRes = resolveDates(lastSpec.period, null, null, new Date(), 'month');
          if (prevRes && prevRes.fromDate && prevRes.fromDate === prevRes.toDate) {
            anchorYmd = prevRes.fromDate;
          }
        }
        if (anchorYmd && /^\d{4}-\d{2}-\d{2}$/.test(anchorYmd)) {
          const [ay, am, ad] = anchorYmd.split('-').map(Number);
          const prevD = new Date(ay, am - 1, ad - 1);
          const shiftedYmd = formatDate(prevD);
          merged.fromDate = shiftedYmd;
          merged.toDate = shiftedYmd;
          merged.period = formatDisplayDate(shiftedYmd);
          merged.rawQuery = clean;
          return merged;
        }
      }

      const { extractPeriodText } = require('./keywordFallback');
      let extracted = extractPeriodText ? extractPeriodText(clean) : null;
      if (!extracted) {
        for (const m of ['january','february','march','april','may|may','june','july','august','september','october','november','december']) {
          if (lower.includes(m)) {
            extracted = m.charAt(0).toUpperCase() + m.slice(1);
            break;
          }
        }
      }
      merged.period = extracted || clean.replace(/^(and\s+)?(for|in|what\s+about|how\s+about|same\s+for)\s+/i, '').trim();
      delete merged.fromDate;
      delete merged.toDate;
      merged.rawQuery = clean;
      // KEEP resolvedId, resolvedCode, resolvedName, entity, task, metrics
      return merged;
    }

    // Case 2: Metric follow-up ("his target", "aging for him", "and its aging", "view ledger", "his balance")
    if (isMetricFollowUp) {
      if (/\b(target)\b/i.test(lower)) {
        merged.task = 'aggregate';
        merged.metrics = ['employee_target'];
        merged.intent = 'GET_EMPLOYEE_TARGET';
      } else if (/\b(aging)\b/i.test(lower)) {
        merged.task = 'aging';
        merged.metrics = [merged.entity === 'vendor' ? 'supplier_payable_aging' : 'customer_receivable_aging'];
        merged.intent = 'GET_CUSTOMER_AGING';
      } else if (/\b(ledger)\b/i.test(lower)) {
        merged.task = 'ledger';
        merged.metrics = ['general_ledger'];
        merged.intent = 'GET_LEDGER';
      } else if (/\b(balance|outstanding)\b/i.test(lower)) {
        merged.task = 'aggregate';
        merged.metrics = [merged.entity === 'vendor' ? 'vendor_account_balance' : 'customer_account_balance'];
        merged.intent = 'GET_ACCOUNT_BALANCE';
      }
      merged.rawQuery = clean;
      return merged;
    }

    // Case 3: Entity swap follow-up ("what about V4 FITNESS?", "what about Arun?") OR direct clarification answer ("Q9", "IFpro")
    if ((isEntityFollowUp && entityMatch) || isDirectClarificationAnswer) {
      const newRef = isDirectClarificationAnswer ? clean : entityMatch[1].trim();
      merged.entityRef = newRef;
      merged.resolvedId = null;
      merged.resolvedCode = null;
      merged.resolvedName = null;
      delete merged.customerCode;
      delete merged.customerName;
      delete merged.customer;
      delete merged.vendorCode;
      delete merged.vendorName;
      delete merged.vendor;
      delete merged.employeeName;
      delete merged.employeeCode;
      if (merged.entity === 'item' || merged.intent === 'GET_STOCK_LEVEL') {
        merged.itemCode = newRef;
        merged.itemName = newRef;
      } else {
        delete merged.itemCode;
        delete merged.itemName;
      }
      delete merged.empId;
      merged.rawQuery = clean;
      // Keep task (e.g. aging, employee_sales, account_balance), period, metrics
      return merged;
    }

    // Case 4: List modifier on pending orders or reports
    if (isListModifier) {
      if (isOverdueModifier) {
        merged.filters = { ...(merged.filters || {}), overdue: true };
        merged.overdue = true;
        merged.sort = { field: 'due_date', direction: 'ASC' };
        merged.rawQuery = `${merged.rawQuery || ''} overdue`;
        return merged;
      }
      if (isLargestModifier) {
        merged.sort = { field: 'value', direction: 'DESC' };
        merged.sortBy = 'value';
        merged.rawQuery = `${merged.rawQuery || ''} largest`;
        return merged;
      }
      if (isLimitModifier) {
        const numMatch = lower.match(/\b(\d+)\b/);
        if (numMatch) {
          const newLimit = parseInt(numMatch[1], 10);
          merged.limit = newLimit;
          merged.pageSize = newLimit;
          if (merged.plan) {
            merged.plan = { ...merged.plan, limit: newLimit };
          }
          merged.rawQuery = clean;
          return merged;
        }
      }
      if (partyFilterMatch) {
        const candidateParty = partyFilterMatch[1].trim();
        merged.entityRef = candidateParty;
        delete merged.customerCode;
        delete merged.customerName;
        delete merged.customer;
        delete merged.vendorCode;
        delete merged.vendorName;
        delete merged.vendor;
        merged.rawQuery = `${merged.rawQuery || ''} for ${candidateParty}`;
        return merged;
      }
      if (/\b(this\s+month|this\s+year|last\s+month|today)\b/i.test(lower)) {
        merged.period = lower.match(/\b(this\s+month|this\s+year|last\s+month|today)\b/i)[1];
        merged.rawQuery = `${merged.rawQuery || ''} ${merged.period}`;
        return merged;
      }
    }

    return merged;
  }

  /**
   * Merge missing entities from previous turn if user asks an elliptical follow-up
   */
  async enrichFromHistory(conversationId, currentExtraction, rawMessage = '', pool = null) {
    let last = this.getLastEntry(conversationId);
    if (!last && pool) {
      try {
        const { getLastTurnFromDb } = require('./conversationStorage');
        const dbTurn = await getLastTurnFromDb(pool, conversationId);
        if (dbTurn?.spec) {
          last = dbTurn.spec;
        }
      } catch (e) {}
    }
    if (!last) return currentExtraction;

    const lastSpec = last.spec || last;
    const lower = (rawMessage || '').toLowerCase();
    const enriched = { ...currentExtraction };

    // Do NOT override if the current query explicitly mentions an entity
    const mentionsEntity = /\b(customers?|vendors?|suppliers?|employees?|salesm[ae]n|staff|items?|products?|orders?|invoices?|users?)\b/i.test(lower);
    if (mentionsEntity && enriched.entity && enriched.entityRef) {
      return enriched;
    }

    const isSentinelRef = (ref) => /^(all\s*employees?|everyone|all|company|overall|nil|none)$/i.test(String(ref || '').trim());
    const hasPronoun = /\b(him|her|them|his|their|he|she|it|its|this\s+customer)\b/i.test(lower);
    const isLedgerFollowUp = enriched.task === 'ledger' && !enriched.entityRef;
    const isEllipticalConnector = /^(and|what\s+about|how\s+about|same|only|for|in)\b/i.test(lower.trim());
    const hasExplicitMetric = Array.isArray(enriched.metrics) && enriched.metrics.length > 0;
    const isDateFollowUp = (enriched.period || /\b(for|in|and|same|what\s+about)\b/i.test(lower)) &&
      !enriched.entityRef && !enriched.customerCode && !enriched.customerName && !enriched.employeeName && !mentionsEntity &&
      (isEllipticalConnector || !hasExplicitMetric);

    if (isDateFollowUp || hasPronoun || isLedgerFollowUp) {
      const prevEntity = lastSpec.entity || last.resolvedEntity?.type || last.entity;
      let prevRef = lastSpec.entityRef || lastSpec.resolvedCode || last.resolvedEntity?.code || last.resolvedEntity?.name || last.entityRef;
      const prevId = lastSpec.resolvedId || last.resolvedEntity?.id || last.resolvedId;
      const prevCode = lastSpec.resolvedCode || last.resolvedEntity?.code || last.resolvedCode;
      const prevName = lastSpec.resolvedName || last.resolvedEntity?.name || last.resolvedName;

      if (isSentinelRef(prevRef)) {
        prevRef = null;
      }

      const entityCompatible = !enriched.entity || !prevEntity || enriched.entity === prevEntity || isLedgerFollowUp || hasPronoun;
      if (!enriched.entity && prevEntity) enriched.entity = prevEntity;
      if (!enriched.entityRef && prevRef && entityCompatible) {
        enriched.entityRef = prevRef;
        if (prevId) enriched.resolvedId = prevId;
        if (prevCode) enriched.resolvedCode = prevCode;
        if (prevName && !isSentinelRef(prevName)) enriched.resolvedName = prevName;
      }
      if (lastSpec.task && (!enriched.task || enriched.task === 'unknown')) enriched.task = lastSpec.task;
      if (lastSpec.metrics && (!enriched.metrics || enriched.metrics.length === 0)) enriched.metrics = [...lastSpec.metrics];
      if (!enriched.intent && lastSpec.intent) enriched.intent = lastSpec.intent;
    }

    return enriched;
  }
}

module.exports = new ConversationMemory();
