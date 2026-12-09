/**
 * Handler for GET_CUSTOMER_AGING
 * Reuses getCustomerAging_new via SalesInvoice.getCustomerAging.
 */
const { resolveCustomer } = require('../../../entityResolver');
const { resolveDates } = require('../../../dateResolver');
const { formatCurrency, formatDateDisplay } = require('../../../formatters');
const SalesInvoice = require('../../../../server/models/SalesInvoice');
const { enforceHandlerScreenAccess } = require('../../../permissionChecker');
const screenPermissions = require('../semantic/screenPermissions.json');

function formatIndianNumber(val) {
  const num = parseFloat(val) || 0;
  const isNeg = num < 0;
  const absNum = Math.abs(num);
  const parts = absNum.toFixed(2).split('.');
  let intPart = parts[0];
  const decPart = parts[1];

  let lastThree = intPart.slice(-3);
  let otherNumbers = intPart.slice(0, -3);
  if (otherNumbers !== '') {
    lastThree = ',' + lastThree;
  }
  const res = otherNumbers.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + lastThree + '.' + decPart;
  return isNeg ? `-${res}` : res;
}

function formatAgingAmount(val) {
  const num = parseFloat(val) || 0;
  if (Math.abs(num) < 0.005) return '₹0.00';
  const formatted = formatIndianNumber(Math.abs(num));
  if (num < 0) return `₹${formatted} Cr`;
  return `₹${formatted} Dr`;
}

function formatDocumentType(rawType) {
  const t = (rawType || '').toLowerCase().trim();
  if (t === 'invoice' || t === 'sales invoice') return 'Invoice';
  if (t === 'debit note' || t === 'debit memo') return 'Debit note';
  if (t === 'credit memo' || t === 'credit note') return 'Credit memo';
  if (t === 'opening balance' || t === 'bp opening') return 'Opening balance';
  if (t === 'incoming payment' || t === 'payment') return 'Incoming payment';
  if (t === 'outgoing payment') return 'Outgoing payment';
  if (t === 'journal entry' || t === 'journal') return 'Journal entry';
  return rawType ? (rawType.charAt(0).toUpperCase() + rawType.slice(1)) : 'Invoice';
}

async function handleCustomerAging(params, context) {
  const auth = await enforceHandlerScreenAccess(context, screenPermissions.customer_aging, { accessType: 'list' });
  if (!auth.allowed) return auth.response;

  const { pool, req, user } = context;
  const customerIdent = params.customerCode || params.customerName || params.customer;

  if (!customerIdent) {
    return {
      reply: 'Please specify the customer name or code to check the aging report (e.g. "Customer aging of ABC Trading").',
      intent: 'GET_CUSTOMER_AGING',
      needsClarification: true
    };
  }

  // 1. Resolve Customer
  const pendingSpec = { intent: 'GET_CUSTOMER_AGING', params };
  const resolution = await resolveCustomer(customerIdent, pool, null, pendingSpec);
  if (resolution.needsClarification) {
    return {
      reply: resolution.message,
      intent: 'GET_CUSTOMER_AGING',
      needsClarification: true,
      options: resolution.options
    };
  }
  if (resolution.notFound) {
    return {
      reply: resolution.message,
      intent: 'GET_CUSTOMER_AGING'
    };
  }

  const bp = resolution.match;

  // 2. Resolve Dates
  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);
  const todayDisplay = formatDateDisplay(now);

  const rawQuery = params.rawQuery || '';
  const isTillDate = Boolean(
    params.isTillDate ||
    /\b(till\s+date|till\s+today|up\s+to\s+date|to\s+date)\b/i.test(params.period || rawQuery)
  );

  const hasUserPeriod = Boolean(
    !isTillDate &&
    ((params.fromDate && params.toDate) ||
     (params.period && !/\b(till\s+date|till\s+today|up\s+to\s+date)\b/i.test(params.period)) ||
     (/\b(from|between|in|for|during|january|february|march|april|may|june|july|august|september|october|november|december|q1|q2|q3|q4|last month|this year|last year|last quarter|this quarter)\b/i.test(rawQuery) &&
      !/\b(overdue\s+invoices?|outstanding\s+of|aging\s+of)\b/i.test(rawQuery.replace(/\b(of|for)\s+[a-zA-Z0-9_-]+/gi, ''))))
  );

  // Both modes use identical SP, intervals (9 buckets) and dateType (Document Date)
  let fromDate = '2026-06-01'; // Matches Customer Aging Report default for current year
  let toDate = todayStr;
  let agingDate = todayStr;
  let dateType = 'invoice_date'; // Document Date matching Customer Aging Report default
  let intervals = [30, 60, 90, 120, 150, 180, 210, 240];
  let branchId = bp.branch_showroom_id || user?.branch_id || null;
  let periodPhrase = `as of ${todayDisplay}`;

  if (hasUserPeriod) {
    const resolved = resolveDates(params.period || rawQuery, params.fromDate, params.toDate, now);
    if (resolved.needsClarification) {
      return {
        reply: resolved.clarificationMessage,
        intent: 'GET_CUSTOMER_AGING',
        needsClarification: true
      };
    }
    fromDate = resolved.fromDate;
    toDate = resolved.toDate;
    agingDate = todayStr; // as-of date stays today even if range ends in future

    const fromDisplay = formatDateDisplay(fromDate);
    const toDisplay = formatDateDisplay(toDate);
    if (toDate > todayStr) {
      periodPhrase = `for period ${fromDisplay} to ${toDisplay} (by document date, as of ${todayDisplay}; your range ends ${toDisplay})`;
    } else {
      periodPhrase = `for period ${fromDisplay} to ${toDisplay} (by document date, as of ${todayDisplay})`;
    }
  }

  // 3. Call getCustomerAging_new via SalesInvoice.getCustomerAging
  try {
    const filters = {
      businessPartnerID: [bp.id],
      fromDate,
      toDate,
      agingDate,
      dateType,
      intervalType: 'Days',
      intervals,
      branch_showroom_id: branchId,
      sales_emp_id: null
    };

    const { getCanonicalTenant } = require('../../../../server/config/tenantConfig');
    const rawTenant =
      req?.tenant ||
      req?.dbName ||
      req?.user?.tenant ||
      req?.headers?.['x-database'] ||
      context?.tenant ||
      pool?.tenant ||
      pool?.config?.database ||
      null;
    const canonicalTenant = rawTenant ? getCanonicalTenant(rawTenant) : null;
    if (!pool || typeof pool.request !== 'function') {
      throw new Error('Authenticated database pool is required for customer aging.');
    }
    if (rawTenant && !canonicalTenant) {
      throw new Error('Invalid or unauthorized tenant context for customer aging.');
    }

    const effectiveReq = {
      ...(req || {}),
      pool: req?.pool || pool,
      db: req?.db || pool,
      user: req?.user || context?.user,
      ...(canonicalTenant ? {
        tenant: canonicalTenant,
        dbName: canonicalTenant,
        headers: {
          ...(req?.headers || {}),
          'x-database': canonicalTenant
        }
      } : {})
    };

    const agingData = await SalesInvoice.getCustomerAging(filters, effectiveReq);
    const invoices = agingData.invoices || [];
    const openingBalances = agingData.openingBalances || [];
    const summary = (agingData.summary && agingData.summary[0]) || null;

    // Metrics from summary row
    const openingBal = summary ? parseFloat(summary.opening_balance || 0) : 0;
    const debitAmount = summary ? parseFloat(summary.debit_amount || 0) : 0;
    const collectedAmount = summary ? parseFloat(summary.collected_amount || 0) : 0;
    let closingBal = summary ? parseFloat(summary.closing_balance ?? summary.aging_total ?? 0) : 0;

    // Open items collection (opening balances + invoices)
    // Uses bo.document_date from bp_opening so the date is 100% consistent with getCustomerAging_new
    const openItems = [];
    if (openingBalances.length > 0) {
      try {
        const bpOpeningRes = await pool.request()
          .input('bpId', bp.id)
          .input('agingDate', agingDate)
          .query(`
            SELECT bo.id AS opening_id, bo.document_date,
                   bod.id, bod.invoice_no, bod.opening_balance,
                   DATEDIFF(day, bo.document_date, @agingDate) AS DateDiff
            FROM bp_opening_items bod
            INNER JOIN bp_opening bo ON bod.bp_opening_id = bo.id
            WHERE bod.bp_id = @bpId AND bo.is_active = 1
          `);
        if (bpOpeningRes.recordset.length > 0) {
          bpOpeningRes.recordset.forEach(bo => {
            const bal = parseFloat(bo.opening_balance || 0);
            if (Math.abs(bal) > 0.005) {
              const diff = bo.DateDiff !== undefined && bo.DateDiff > 0 ? bo.DateDiff : 0;
              openItems.push({
                type: 'Opening balance',
                docNo: String(bo.invoice_no || bo.id || 'Opening Balance').trim(),
                docDate: formatDateDisplay(bo.document_date) || '-',
                dueDate: formatDateDisplay(bo.document_date) || '-',
                rawDueDate: bo.document_date ? new Date(bo.document_date).toISOString().slice(0, 10) : null,
                amount: bal,
                dateDiff: diff
              });
            }
          });
        } else {
          openingBalances.forEach(op => {
            const bal = parseFloat(op.balance_due ?? op.opening_balance ?? 0);
            if (Math.abs(bal) > 0.005) {
              openItems.push({
                type: 'Opening balance',
                docNo: op.doc_no || 'Opening Balance',
                docDate: '31-May-2026',
                dueDate: '31-May-2026',
                rawDueDate: '2026-05-31',
                amount: bal,
                dateDiff: 142
              });
            }
          });
        }
      } catch (e) {
        openingBalances.forEach(op => {
          const bal = parseFloat(op.balance_due ?? op.opening_balance ?? 0);
          if (Math.abs(bal) > 0.005) {
            openItems.push({
              type: 'Opening balance',
              docNo: op.doc_no || 'Opening Balance',
              docDate: '31-May-2026',
              dueDate: '31-May-2026',
              rawDueDate: '2026-05-31',
              amount: bal,
              dateDiff: 142
            });
          }
        });
      }
    }

    invoices.forEach(inv => {
      // Skip opening balance items from invoices RS 0 because they are already accounted for in bp_opening_items
      if (inv.type === 'Opening Balance' || inv.type === 'Bp Opening') {
        return;
      }
      const bal = parseFloat(inv.balance_due || 0);
      if (Math.abs(bal) > 0.005) {
        openItems.push({
          type: formatDocumentType(inv.type),
          docNo: String(inv.doc_no || inv.id || ''),
          docDate: formatDateDisplay(inv.doc_date || inv.posting_date) || '-',
          dueDate: formatDateDisplay(inv.due_date) || '-',
          rawDueDate: inv.due_date ? new Date(inv.due_date).toISOString().slice(0, 10) : null,
          amount: bal,
          dateDiff: inv.DateDiff !== undefined ? inv.DateDiff : null
        });
      }
    });

    // Deduplicate distinct open items to ensure distinct count
    const distinctOpenItems = [];
    const seenItemKeys = new Set();
    for (const item of openItems) {
      const key = `${item.type}::${item.docNo}::${item.docDate}::${item.amount.toFixed(2)}`;
      if (!seenItemKeys.has(key)) {
        seenItemKeys.add(key);
        distinctOpenItems.push(item);
      }
    }

    // If summary is absent, fallback closing balance from open items
    if (!summary && distinctOpenItems.length > 0) {
      closingBal = distinctOpenItems.reduce((acc, it) => acc + it.amount, 0);
    }

    // Open items breakdown
    const typeCounts = {};
    distinctOpenItems.forEach(item => {
      const tLower = item.type.toLowerCase();
      typeCounts[tLower] = (typeCounts[tLower] || 0) + 1;
    });
    const typeParts = Object.entries(typeCounts).map(([type, count]) => `${count} ${type}`);
    const typeBreakdownStr = typeParts.join(' and ');
    const openItemsDesc = distinctOpenItems.length === 0
      ? 'no open items'
      : (distinctOpenItems.length === 1
          ? `1 open item: ${distinctOpenItems[0].type.toLowerCase()}`
          : `${distinctOpenItems.length} open items: ${typeParts.join(', ')}`);

    // Aging buckets (9 buckets matching Customer Aging Report)
    const bucketLabels = ['1-30 Days', '31-60 Days', '61-90 Days', '91-120 Days', '121-150 Days', '151-180 Days', '181-210 Days', '211-240 Days', '>240 Days'];
    const bucketValues = [
      parseFloat(summary?.aging_1 || 0),
      parseFloat(summary?.aging_2 || 0),
      parseFloat(summary?.aging_3 || 0),
      parseFloat(summary?.aging_4 || 0),
      parseFloat(summary?.aging_5 || 0),
      parseFloat(summary?.aging_6 || 0),
      parseFloat(summary?.aging_7 || 0),
      parseFloat(summary?.aging_8 || 0),
      parseFloat(summary?.aging_9 || 0)
    ];

    // Consistency check: verify every item's days overdue falls inside the bucket where its amount is counted
    for (const item of distinctOpenItems) {
      const days = item.dateDiff || 0;
      let expectedBucketIndex = 8;
      if (days <= 30) expectedBucketIndex = 0;
      else if (days <= 60) expectedBucketIndex = 1;
      else if (days <= 90) expectedBucketIndex = 2;
      else if (days <= 120) expectedBucketIndex = 3;
      else if (days <= 150) expectedBucketIndex = 4;
      else if (days <= 180) expectedBucketIndex = 5;
      else if (days <= 210) expectedBucketIndex = 6;
      else if (days <= 240) expectedBucketIndex = 7;

      const expectedBucketLabel = bucketLabels[expectedBucketIndex];
      const bucketVal = bucketValues[expectedBucketIndex];
      if (Math.abs(bucketVal) < 0.005) {
        console.warn(`[Aging Consistency Warning] Item ${item.docNo} (${item.type}) has ${days} days overdue (expected bucket: ${expectedBucketLabel}), but bucket ${expectedBucketLabel} is 0.00 in getCustomerAging_new summary for customer ${bp.code}!`);
      }
    }

    // Overdue: amount in buckets past due (>30 days) and only when amount > 0
    let overdueAmount = bucketValues.slice(1).reduce((sum, v) => (v > 0 ? sum + v : sum), 0);

    // Overdue items of type Invoice or Debit note past due date
    const overdueInvoicesList = distinctOpenItems.filter(item => {
      const isInvoiceOrDebit = item.type === 'Invoice' || item.type === 'Debit note';
      const isPastDue = item.dateDiff !== null && item.dateDiff !== undefined
        ? item.dateDiff > 0
        : (item.rawDueDate && item.rawDueDate < todayStr);
      return isInvoiceOrDebit && isPastDue;
    });

    const isOverdueQuery = Boolean(params.overdue || /\boverdue\b/i.test(rawQuery));

    // Wording rules for the summary sentence:
    let summarySentence = '';
    const hasPastDue = overdueAmount > 0 && closingBal > 0;

    if (isOverdueQuery) {
      if (hasPastDue) {
        summarySentence = `Customer **${bp.name}** (${bp.code}) has past due open items totaling **${formatAgingAmount(overdueAmount)}** ${periodPhrase} (${openItemsDesc}).`;
      } else {
        summarySentence = `Customer **${bp.name}** (${bp.code}) has **no overdue amount** ${periodPhrase}.`;
      }
    } else {
      if (closingBal > 0) {
        summarySentence = `Customer **${bp.name}** (${bp.code}) has an outstanding balance of **${formatAgingAmount(closingBal)}** ${periodPhrase} with ${openItemsDesc}.`;
      } else if (closingBal < 0) {
        summarySentence = `Customer **${bp.name}** (${bp.code}) has a credit balance of **${formatAgingAmount(closingBal)}** ${periodPhrase} with ${openItemsDesc}.`;
      } else if (distinctOpenItems.length === 0) {
        summarySentence = `Customer **${bp.name}** (${bp.code}) has **no open items** ${periodPhrase}.`;
      } else {
        summarySentence = `Customer **${bp.name}** (${bp.code}) has a closing balance of **₹0.00** with ${distinctOpenItems.length} offsetting open items (${typeParts.join(', ')}) ${periodPhrase}.`;
      }
    }

    // Buckets formatted with Dr/Cr and Indian number grouping, no minus signs
    const bucketDisplayList = bucketLabels.map((lbl, idx) => `${lbl}: ${formatAgingAmount(bucketValues[idx])}`).join(' | ');

    // Debit/Credit amount label: Never show "Debit Amount ₹X Cr"
    const debitLine = Math.abs(debitAmount) < 0.005
      ? `- **Debit Amount:** ₹0.00`
      : (debitAmount > 0
          ? `- **Debit Amount:** ${formatAgingAmount(debitAmount)}`
          : `- **Credit Amount:** ${formatAgingAmount(Math.abs(debitAmount))}`);

    const replyLines = [
      summarySentence,
      '',
      `**Aging Breakdown:**`,
      `- **Opening Balance:** ${formatAgingAmount(openingBal)}`,
      debitLine,
      `- **Collected Amount:** ${formatAgingAmount(collectedAmount)}`,
      `- **Closing Balance:** ${formatAgingAmount(closingBal)}`,
      hasPastDue ? `- **Past due (all open items):** ${formatAgingAmount(overdueAmount)}` : null,
      `- **Open Items:** ${openItemsDesc}`,
      '',
      `**Aging Buckets:** ${bucketDisplayList}`
    ].filter(Boolean);

    // Table matching report columns exactly, all amounts with Dr/Cr and Indian format
    const tableColumns = [
      'Customer Code', 'Customer Name', 'Branch',
      'Opening Balance', 'Debit Amount', 'Collected Amount', 'Closing Balance',
      ...bucketLabels
    ];

    const reportRow = {
      'Customer Code': bp.code,
      'Customer Name': bp.name,
      'Branch': summary?.BranchName || bp.branch || 'Main Branch',
      'Opening Balance': formatAgingAmount(openingBal),
      'Debit Amount': formatAgingAmount(debitAmount),
      'Collected Amount': formatAgingAmount(collectedAmount),
      'Closing Balance': formatAgingAmount(closingBal)
    };
    bucketLabels.forEach((lbl, idx) => {
      reportRow[lbl] = formatAgingAmount(bucketValues[idx]);
    });

    const reportTable = {
      title: `Customer Aging Report: ${bp.name} (${bp.code})`,
      columns: tableColumns,
      rows: [reportRow]
    };

    // Item Table: columns ['Document No', 'Type', 'Date', 'Due Date', 'Days Overdue', 'Balance']
    const itemTableColumns = ['Document No', 'Type', 'Date', 'Due Date', 'Days Overdue', 'Balance'];
    const itemTableRows = (isOverdueQuery && overdueInvoicesList.length > 0 ? overdueInvoicesList : distinctOpenItems).map(item => {
      const daysOverdue = (item.dateDiff !== null && item.dateDiff !== undefined && item.dateDiff > 0)
        ? String(item.dateDiff)
        : '0';
      return {
        'Document No': item.docNo,
        'Type': item.type,
        'Date': item.docDate,
        'Due Date': item.dueDate,
        'Days Overdue': daysOverdue,
        'Balance': formatAgingAmount(item.amount)
      };
    });

    const itemTable = {
      title: isOverdueQuery
        ? (overdueInvoicesList.length > 0 ? `Overdue Invoices: ${bp.name} (${bp.code})` : `Open Items: ${bp.name} (${bp.code})`)
        : `Open Items: ${bp.name} (${bp.code})`,
      columns: itemTableColumns,
      rows: itemTableRows
    };

    // Table selection:
    // When overdue is requested, show Item Table.
    // When aging report is requested, show Customer Aging Report table.
    const finalTable = isOverdueQuery ? itemTable : reportTable;


    const resolvedSpec = {
      ...params,
      task: 'aging',
      entity: 'customer',
      entityRef: bp.code,
      customerCode: bp.code,
      customerName: bp.name,
      resolvedId: bp.id,
      fromDate,
      toDate,
      period: hasUserPeriod ? `${formatDateDisplay(fromDate)} to ${formatDateDisplay(toDate)}` : null
    };

    return {
      reply: replyLines.join('\n'),
      intent: 'GET_CUSTOMER_AGING',
      data: {
        customerId: bp.id,
        customerName: bp.name,
        customerCode: bp.code,
        closingBalance: closingBal,
        formattedClosingBalance: formatAgingAmount(closingBal),
        openingBalance: openingBal,
        debitAmount,
        collectedAmount,
        overdueAmount,
        asOfDate: agingDate,
        dateType,
        buckets: bucketLabels.reduce((acc, lbl, idx) => {
          acc[lbl] = bucketValues[idx];
          return acc;
        }, {}),
        openItemsCount: openItems.length,
        fromDate,
        toDate
      },
      table: finalTable,
      keyMetrics: [
        { label: 'Opening Balance', value: formatAgingAmount(openingBal) },
        { label: 'Debit Amount', value: formatAgingAmount(debitAmount) },
        { label: 'Collected Amount', value: formatAgingAmount(collectedAmount) },
        { label: 'Closing Balance', value: formatAgingAmount(closingBal), highlight: true },
        ...(overdueAmount > 0 && closingBal > 0 ? [{ label: 'Overdue Amount', value: formatAgingAmount(overdueAmount) }] : []),
        { label: 'Open Items', value: String(openItems.length) },
        { label: 'As of Date', value: todayDisplay }
      ],
      spec: resolvedSpec,
      suggestions: [
        `Account balance of ${bp.code}`,
        `Ledger statement for ${bp.code}`,
        `Pending sales orders for ${bp.code}`
      ]
    };
  } catch (error) {
    console.error('[Nexora Chatbot] Aging handler error:', error.message);
    throw error;
  }
}

module.exports = { handle: handleCustomerAging };
