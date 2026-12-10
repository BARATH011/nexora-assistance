/**
 * Entity Resolution for Nexora Chatbot (Phase 4)
 * Matches customer, vendor, employee, item, warehouse, branch, and G/L account identifiers.
 * 
 * Rules:
 * 1. Strip filler & type words (item, customer, stock of, balance of, details of, for) before searching.
 * 2. Match in order: exact code (case-insensitive, ignoring spaces and hyphens) -> exact name -> LIKE per word -> fuzzy match.
 * 3. An exact code match MUST NEVER trigger a clarification question.
 * 4. At most 5 clarification chips, labelled "code - name".
 * 5. Structured payload: { type: "entity_choice", entity, code, pendingSpec }.
 * 6. Echo the resolved entity in the reply.
 */
const sql = require('mssql');

/**
 * Strip filler and type words from user queries before entity matching.
 * The type word only chooses which master to search.
 */
function cleanSearchTerm(text, entityType = null) {
  if (!text || typeof text !== 'string') return '';
  let clean = text.trim();

  // Strip wrapping quotes
  clean = clean.replace(/^['"]+|['"]+$/g, '');

  // Strip leading question/action filler prefixes
  const prefixFillers = [
    /^(?:what\s+is\s+the\s+)?(?:account\s+balance|balance|aging|ledger|details|history|status|stock|inventory|quantity|target|sales|orders|invoices|quotations|enquiries|receipts|payments)\s+(?:of|for|about)\s+/i,
    /^(?:stock|balance|details|history|aging|ledger|target|sales|order|invoice)\s+(?:of|for|about)\s+/i,
    /^(?:how\s+much\s+does\s+)/i,
    /^(?:show\s+me\s+)/i,
    /^(?:find\s+|check\s+|get\s+|status\s+of\s+)/i
  ];

  for (const rx of prefixFillers) {
    clean = clean.replace(rx, '');
  }

  // Strip type words (item, customer, vendor, employee, warehouse, branch, account)
  clean = clean.replace(/\b(?:item|items|customer|customers|vendor|vendors|supplier|suppliers|bp|partner|employee|warehouse|warehouses|branch|branches|account|gl\s+account)\b/gi, ' ');

  // Strip trailing question verbs
  clean = clean.replace(/\s+(?:owe|owes|owe\s+us|have|has)\b/gi, '');

  // Strip leading prepositions & articles
  clean = clean.replace(/^(?:of|for|about|the|a|an)\s+/i, '');

  // Strip trailing period/time indicators
  clean = clean.replace(/\s+(?:in|at|this|today|yesterday|now)$/i, '');

  const finalClean = clean.replace(/\s+/g, ' ').trim();
  if (/^(pending|top|total|all|my|this|last|our|the|a|an|show|get|view|list)$/i.test(finalClean)) {
    return '';
  }
  return finalClean;
}

/**
 * Normalize code for comparison (lowercase, stripped of spaces, hyphens, underscores)
 */
function normalizeCode(code) {
  if (!code || typeof code !== 'string') return '';
  return code.toLowerCase().replace(/[\s\-_]/g, '');
}

/**
 * Resolve Customer or Vendor from businesspartners
 */
async function resolveCustomer(identifier, pool, partnerType = null, pendingSpec = null) {
  if (!identifier || typeof identifier !== 'string') {
    return { notFound: true, message: 'Please specify a customer or vendor name or code.' };
  }

  const clean = cleanSearchTerm(identifier, 'customer');
  if (!clean || /^(pending|top|total|all|my|this|last|our|the|a|an|show|get|view|list)$/i.test(clean)) {
    return { notFound: true, message: 'Please specify a customer or vendor name or code.' };
  }

  const dateLikePattern = /(?<![A-Za-z0-9/.\-])\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4}(?![A-Za-z0-9/\-]|\.\d)|(?<![A-Za-z0-9/.\-])\d{4}[-/.]\d{1,2}[-/.]\d{1,2}(?![A-Za-z0-9/\-]|\.\d)|(?<![A-Za-z0-9/.\-])\d{1,2}(?:st|nd|rd|th)?\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*(?![A-Za-z0-9/\-]|\.\d)/i;
  if (dateLikePattern.test(identifier) || dateLikePattern.test(clean)) {
    return {
      needsClarification: true,
      options: [],
      message: "I couldn't read that date range. Try: from 01-Jun-2026 to 31-Oct-2026."
    };
  }

  const norm = normalizeCode(clean);

  // Requirement 4: Decide entity type from code prefix BEFORE name search
  let effectivePartnerType = partnerType;
  if (/^[vV]\d{3,6}$/i.test(norm) || /^[sS][uU][pP][pP]-?\d+$/i.test(norm)) {
    effectivePartnerType = 'Vendor';
  } else if (/^[cC]\d{3,6}$/i.test(norm) || /^[cC][uU][sS][tT]-?\d+$/i.test(norm)) {
    effectivePartnerType = 'Customer';
  }

  let typeFilter = '';
  if (effectivePartnerType === 'Vendor' || effectivePartnerType === 'Supplier' || effectivePartnerType === 'vendor') {
    typeFilter = " AND partner_type IN ('Supplier', 'Vendor')";
  } else if (effectivePartnerType === 'Customer' || effectivePartnerType === 'customer') {
    typeFilter = " AND partner_type = 'Customer'";
  } else {
    // When no type word is given, search both customers and vendors
    typeFilter = " AND partner_type IN ('Customer', 'Supplier', 'Vendor')";
  }

  // 1. Exact code match (case-insensitive, ignoring spaces and hyphens)
  const codeResult = await pool.request()
    .input('norm', norm)
    .input('clean', clean)
    .query(`
      SELECT TOP 5 id, code, name, partner_type, accounts_receivable_id, credit_limit, mobile, telephone, email
      FROM businesspartners
      WHERE is_active = 1 ${typeFilter}
        AND (
          REPLACE(REPLACE(LOWER(code), ' ', ''), '-', '') = @norm
          OR code = @clean
        )
      ORDER BY id ASC;
    `);

  // An exact code match must never trigger a clarification question
  if (codeResult.recordset.length >= 1) {
    return { match: codeResult.recordset[0] };
  }

  // 2. Exact name match (case-insensitive, trimmed, ignoring blank/dash names)
  const exactNameRes = await pool.request()
    .input('clean', clean)
    .query(`
      SELECT TOP 5 id, code, name, partner_type, accounts_receivable_id, credit_limit, mobile, telephone, email
      FROM businesspartners
      WHERE is_active = 1 ${typeFilter}
        AND ISNULL(LTRIM(RTRIM(name)), '') <> ''
        AND LTRIM(RTRIM(name)) <> '-'
        AND LOWER(LTRIM(RTRIM(name))) = LOWER(@clean);
    `);

  if (exactNameRes.recordset.length === 1) {
    return { match: exactNameRes.recordset[0] };
  }

  // 3. Significant words matching (strictly no loose Soundex / DIFFERENCE)
  const STOP_WORDS = new Set(['the', 'and', 'or', 'of', 'for', 'in', 'at', 'to', 'a', 'an', 'is', 'by', 'pvt', 'ltd', 'limited', 'private']);
  const words = clean.toLowerCase()
    .split(/[\s,._-]+/)
    .map(w => w.trim())
    .filter(w => w.length >= 3 && !STOP_WORDS.has(w));

  const wordReq = pool.request()
    .input('clean', clean)
    .input('search', `%${clean}%`)
    .input('normPrefix', `${norm}%`);

  let wordMatchScoreParts = [];
  let wordWhereParts = [];

  words.forEach((w, idx) => {
    wordReq.input(`w_${idx}`, `%${w}%`);
    wordWhereParts.push(`name LIKE @w_${idx}`);
    const weight = idx === 0 ? 35 : 15;
    wordMatchScoreParts.push(`(CASE WHEN name LIKE @w_${idx} THEN ${weight} ELSE 0 END)`);
  });

  if (words.length > 0) {
    wordReq.input('firstWordPrefix', `${words[0]}%`);
    wordMatchScoreParts.push(`(CASE WHEN name LIKE @firstWordPrefix THEN 30 ELSE 0 END)`);
  }

  const wordScoreExpr = wordMatchScoreParts.length > 0
    ? ` + ${wordMatchScoreParts.join(' + ')}`
    : '';

  const wordWhereClause = wordWhereParts.length > 0
    ? `OR (${wordWhereParts.join(' OR ')})`
    : '';

  const searchResult = await wordReq.query(`
    SELECT TOP 20 id, code, name, partner_type, accounts_receivable_id, credit_limit, mobile, telephone, email,
      (
        CASE 
          WHEN LOWER(LTRIM(RTRIM(name))) = LOWER(@clean) THEN 100
          WHEN REPLACE(REPLACE(LOWER(code), ' ', ''), '-', '') LIKE @normPrefix THEN 95
          WHEN name LIKE @clean + '%' THEN 80
          WHEN name LIKE '%' + @clean + '%' THEN 65
          ELSE 0
        END
        ${wordScoreExpr}
      ) AS match_score
    FROM businesspartners
    WHERE is_active = 1 ${typeFilter}
      AND ISNULL(LTRIM(RTRIM(name)), '') <> ''
      AND LTRIM(RTRIM(name)) <> '-'
      AND (
        code LIKE @normPrefix
        OR name LIKE @search
        ${wordWhereClause}
      )
    ORDER BY match_score DESC, name ASC;
  `);

  // Filter candidates by minimum match score threshold
  // Only candidates with score >= 25 (at least 1 significant word match or code prefix) qualify
  const records = searchResult.recordset.filter(r => r.match_score >= 25);

  if (records.length === 1) {
    return { match: records[0] };
  }

  if (records.length > 1) {
    // Check if query is for balance / owe / aging / outstanding by name
    const isBalanceOrAging = pendingSpec && (
      pendingSpec.task === 'aggregate' ||
      pendingSpec.task === 'aging' ||
      pendingSpec.task === 'ledger' ||
      pendingSpec.intent === 'GET_CUSTOMER_BALANCE' ||
      pendingSpec.intent === 'GET_CUSTOMER_AGING' ||
      pendingSpec.intent === 'GET_ACCOUNT_BALANCE'
    );

    // If more than one candidate matches for balance/owe/aging/outstanding by name:
    // ALWAYS return clarification OPTIONS (code + name), NEVER a balance.
    if (!isBalanceOrAging) {
      if (records[0].match_score >= 80 && (records[0].match_score - records[1].match_score >= 25)) {
        return { match: records[0] };
      }
    }

    const defaultType = effectivePartnerType === 'Vendor' ? 'vendor' : 'customer';
    const options = records.slice(0, 5).map(r => {
      const isSupp = r.partner_type === 'Supplier' || r.partner_type === 'Vendor';
      return {
        label: `${r.code} - ${r.name}`,
        value: r.code,
        type: 'entity_choice',
        entity: isSupp ? 'vendor' : 'customer',
        code: r.code,
        pendingSpec: pendingSpec || null
      };
    });

    if (options.length === 0) {
      return {
        notFound: true,
        message: `I couldn't find a customer or vendor matching '${clean}'. Please check the name or try the code.`
      };
    }

    return {
      needsClarification: true,
      options,
      message: `I found multiple candidates matching "${clean}". Which one did you mean?`
    };
  }

  return {
    notFound: true,
    message: `I couldn't find a customer or vendor matching '${clean}'. Please check the name or try the code.`
  };
}

/**
 * Resolve Employee from employee table
 */
async function resolveEmployee(identifier, pool, loggedInEmpId = null, pendingSpec = null) {
  if (!identifier || /^(my|me|myself|mine)$/i.test(identifier.trim())) {
    if (loggedInEmpId) {
      const selfResult = await pool.request()
        .input('empId', sql.Int, loggedInEmpId)
        .query(`
          SELECT TOP 1 id, emp_no, first_name, last_name, 
                 CONCAT(ISNULL(first_name, ''), ' ', ISNULL(last_name, '')) AS name,
                 department_id, branch_id
          FROM employee
          WHERE id = @empId
        `);
      if (selfResult.recordset.length > 0) {
        return { match: selfResult.recordset[0] };
      }
    }
    return { notFound: true, message: 'Could not resolve your employee profile. Please specify your employee name or number.' };
  }

  const clean = cleanSearchTerm(identifier, 'employee');
  if (!clean || /^(pending|top|total|all|my|this|last|our|the|a|an|show|get|view|list)$/i.test(clean)) {
    return { notFound: true, message: 'Please specify an employee name or code.' };
  }
  const norm = normalizeCode(clean);

  // 1. Exact code match on emp_no or emp_code
  const codeResult = await pool.request()
    .input('norm', norm)
    .input('clean', clean)
    .query(`
      SELECT TOP 5 e.id, e.emp_no, e.emp_code, e.first_name, e.last_name,
             CONCAT(ISNULL(e.first_name, ''), ' ', ISNULL(e.last_name, '')) AS name,
             e.department_id, e.branch_id, bd.name AS branch_name
      FROM employee e
      LEFT JOIN branch_details bd ON e.branch_id = bd.id
      WHERE e.is_active = 1
        AND (
          REPLACE(REPLACE(LOWER(ISNULL(e.emp_no, '')), ' ', ''), '-', '') = @norm
          OR REPLACE(REPLACE(LOWER(ISNULL(e.emp_code, '')), ' ', ''), '-', '') = @norm
          OR e.emp_no = @clean
          OR e.emp_code = @clean
        );
    `);

  if (codeResult.recordset.length >= 1) {
    const m = { ...codeResult.recordset[0] };
    m.name = (m.name || `${m.first_name || ''} ${m.last_name || ''}`).trim();
    m.first_name = (m.first_name || '').trim();
    m.code = (m.emp_no || m.emp_code || '').trim();
    m.branch_name = (m.branch_name || '').trim();
    return { match: m };
  }

  // 2. Exact name match
  const exactNameRes = await pool.request()
    .input('clean', clean)
    .query(`
      SELECT TOP 10 e.id, e.emp_no, e.emp_code, e.first_name, e.last_name,
             CONCAT(ISNULL(e.first_name, ''), ' ', ISNULL(e.last_name, '')) AS name,
             e.department_id, e.branch_id, bd.name AS branch_name
      FROM employee e
      LEFT JOIN branch_details bd ON e.branch_id = bd.id
      WHERE e.is_active = 1
        AND (
          LOWER(TRIM(e.first_name)) = LOWER(@clean)
          OR LOWER(TRIM(CONCAT(ISNULL(e.first_name, ''), ' ', ISNULL(e.last_name, '')))) = LOWER(@clean)
        );
    `);

  if (exactNameRes.recordset.length === 1) {
    const m = { ...exactNameRes.recordset[0] };
    m.name = (m.name || `${m.first_name || ''} ${m.last_name || ''}`).trim();
    m.first_name = (m.first_name || '').trim();
    m.code = (m.emp_no || m.emp_code || '').trim();
    m.branch_name = (m.branch_name || '').trim();
    return { match: m };
  }

  if (exactNameRes.recordset.length > 1) {
    return {
      needsClarification: true,
      options: exactNameRes.recordset.slice(0, 5).map(r => {
        const empCode = (r.emp_no || r.emp_code || String(r.id)).trim();
        const empName = (r.name || `${r.first_name || ''} ${r.last_name || ''}`).trim();
        const branchName = (r.branch_name || '').trim();
        const label = branchName ? `${empName} (${branchName})` : (empCode ? `${empName} (${empCode})` : empName);
        return {
          label,
          value: empCode,
          type: 'entity_choice',
          entity: 'employee',
          code: empCode,
          pendingSpec: pendingSpec || null
        };
      }),
      message: `I found multiple employees matching "${clean}". Which one did you mean?`
    };
  }

  // 3. Word LIKE search (no loose Soundex / DIFFERENCE)
  const empResult = await pool.request()
    .input('clean', clean)
    .input('search', `%${clean}%`)
    .query(`
      SELECT TOP 10 e.id, e.emp_no, e.emp_code, e.first_name, e.last_name,
             CONCAT(ISNULL(e.first_name, ''), ' ', ISNULL(e.last_name, '')) AS name,
             e.department_id, e.branch_id, bd.name AS branch_name,
             CASE 
               WHEN LOWER(TRIM(e.first_name)) = LOWER(@clean) THEN 100
               WHEN LOWER(TRIM(CONCAT(e.first_name, ' ', e.last_name))) = LOWER(@clean) THEN 95
               WHEN e.first_name LIKE @clean + '%' THEN 80
               WHEN CONCAT(e.first_name, ' ', e.last_name) LIKE '%' + @clean + '%' THEN 70
               ELSE 40
             END AS match_score
      FROM employee e
      LEFT JOIN branch_details bd ON e.branch_id = bd.id
      WHERE e.is_active = 1
        AND (
          e.first_name LIKE @search
          OR e.last_name LIKE @search
          OR CONCAT(ISNULL(e.first_name, ''), ' ', ISNULL(e.last_name, '')) LIKE @search
        )
      ORDER BY match_score DESC, e.first_name ASC
    `);

  const records = empResult.recordset;

  if (records.length === 1) {
    const m = { ...records[0] };
    m.name = (m.name || `${m.first_name || ''} ${m.last_name || ''}`).trim();
    m.first_name = (m.first_name || '').trim();
    m.code = (m.emp_no || m.emp_code || '').trim();
    m.branch_name = (m.branch_name || '').trim();
    return { match: m };
  }

  if (records.length > 1) {
    if (records[0].match_score >= 95 && records[1].match_score < 80) {
      const m = { ...records[0] };
      m.name = (m.name || `${m.first_name || ''} ${m.last_name || ''}`).trim();
      m.first_name = (m.first_name || '').trim();
      m.code = (m.emp_no || m.emp_code || '').trim();
      m.branch_name = (m.branch_name || '').trim();
      return { match: m };
    }

    return {
      needsClarification: true,
      options: records.slice(0, 5).map(r => {
        const empCode = (r.emp_no || r.emp_code || String(r.id)).trim();
        const empName = (r.name || `${r.first_name || ''} ${r.last_name || ''}`).trim();
        const branchName = (r.branch_name || '').trim();
        const label = branchName ? `${empName} (${branchName})` : (empCode ? `${empName} (${empCode})` : empName);
        return {
          label,
          value: empCode,
          type: 'entity_choice',
          entity: 'employee',
          code: empCode,
          pendingSpec: pendingSpec || null
        };
      }),
      message: `I found multiple employees matching "${clean}". Which one did you mean?`
    };
  }

  let closestOptions = [];
  try {
    const fallbackRes = await pool.request().query(`
      SELECT TOP 3 e.id, e.emp_no, e.emp_code, e.first_name, e.last_name,
             bd.name AS branch_name
      FROM employee e
      LEFT JOIN branch_details bd ON e.branch_id = bd.id
      WHERE e.is_active = 1
      ORDER BY e.first_name ASC
    `);
    closestOptions = fallbackRes.recordset.map(r => {
      const empCode = (r.emp_no || r.emp_code || String(r.id)).trim();
      const empName = `${r.first_name || ''} ${r.last_name || ''}`.trim();
      const label = r.branch_name ? `${empName} (${r.branch_name.trim()})` : (empCode ? `${empName} (${empCode})` : empName);
      return {
        label,
        value: empCode,
        type: 'entity_choice',
        entity: 'employee',
        code: empCode,
        pendingSpec: pendingSpec || null
      };
    });
  } catch (e) {}

  return {
    notFound: true,
    message: `I couldn't find an employee matching '${clean}'.`,
    options: closestOptions
  };
}

/**
 * Resolve Item from items table
 * Note: in this ERP, the item SKU/code is stored in item_no (e.g. IC2021ELITE, IC2021 Elite New).
 */
async function resolveItem(identifier, pool, pendingSpec = null) {
  if (!identifier) return { notFound: true, message: 'Please specify an item code or name.' };

  const clean = cleanSearchTerm(identifier, 'item');
  if (!clean) return { notFound: true, message: 'Please specify an item code or name.' };

  const norm = normalizeCode(clean);

  // 1. Exact code match (case-insensitive, ignoring spaces and hyphens)
  // Check both item_no (actual part code) and item_code
  const codeResult = await pool.request()
    .input('norm', norm)
    .input('clean', clean)
    .query(`
      SELECT TOP 5 id, item_no, item_code, name, unit_price, is_active
      FROM items
      WHERE (
        REPLACE(REPLACE(LOWER(ISNULL(item_no, '')), ' ', ''), '-', '') = @norm
        OR (ISNULL(is_active, 1) = 1 AND REPLACE(REPLACE(LOWER(ISNULL(item_no, '')), ' ', ''), '-', '') LIKE @norm + '%')
        OR REPLACE(REPLACE(LOWER(ISNULL(item_code, '')), ' ', ''), '-', '') = @norm
        OR item_no = @clean
      )
      ORDER BY ISNULL(is_active, 1) DESC, (CASE WHEN REPLACE(REPLACE(LOWER(ISNULL(item_no, '')), ' ', ''), '-', '') = @norm THEN 1 ELSE 0 END) DESC, id ASC;
    `);

  // An exact code match (or single prefix match) returns immediately; multiple prefix-only matches ask for clarification
  if (codeResult.recordset.length >= 1) {
    const exactMatch = codeResult.recordset.find(r =>
      normalizeCode(r.item_no) === norm ||
      normalizeCode(r.item_code) === norm ||
      String(r.item_no || '').trim().toLowerCase() === clean.toLowerCase()
    );
    if (exactMatch || codeResult.recordset.length === 1) {
      const itemMatch = exactMatch || codeResult.recordset[0];
      itemMatch.code = itemMatch.item_no || itemMatch.item_code || String(itemMatch.id);
      return { match: itemMatch };
    }
    return {
      needsClarification: true,
      options: codeResult.recordset.slice(0, 5).map(r => {
        const code = r.item_no || r.item_code || String(r.id);
        return {
          label: `${code} - ${r.name}`,
          value: code,
          type: 'entity_choice',
          entity: 'item',
          code,
          pendingSpec: pendingSpec || { intent: 'GET_STOCK_LEVEL' }
        };
      }),
      message: `I found ${codeResult.recordset.length} items matching "${clean}". Which one did you mean?`
    };
  }

  // 2. Exact name match (case-insensitive, trimmed)
  const exactNameRes = await pool.request()
    .input('clean', clean)
    .query(`
      SELECT TOP 5 id, item_no, item_code, name, unit_price, is_active
      FROM items
      WHERE ISNULL(is_active, 1) = 1
        AND LOWER(TRIM(name)) = LOWER(@clean)
      ORDER BY id ASC;
    `);

  if (exactNameRes.recordset.length === 1) {
    const itemMatch = exactNameRes.recordset[0];
    itemMatch.code = itemMatch.item_no || itemMatch.item_code || String(itemMatch.id);
    return { match: itemMatch };
  }

  // 3. Word-by-word LIKE matching
  const words = clean.split(/\s+/).filter(w => w.length > 1);
  let wordLikeClause = '';
  const searchReq = pool.request()
    .input('clean', clean)
    .input('search', `%${clean}%`)
    .input('normPrefix', `${norm}%`);

  if (words.length > 0) {
    const likeConditions = words.map((w, idx) => {
      searchReq.input(`w_${idx}`, `%${w}%`);
      return `(name LIKE @w_${idx} OR item_no LIKE @w_${idx})`;
    }).join(' AND ');
    wordLikeClause = `OR (${likeConditions})`;
  }

  const result = await searchReq.query(`
    SELECT TOP 10 id, item_no, item_code, name, unit_price, is_active,
      CASE 
        WHEN LOWER(TRIM(name)) = LOWER(@clean) THEN 100
        WHEN item_no = @clean THEN 95
        WHEN item_no LIKE @normPrefix THEN 90
        WHEN name LIKE @clean + '%' THEN 85
        WHEN name LIKE '%' + @clean + '%' THEN 75
        WHEN DIFFERENCE(name, @clean) >= 3 THEN 50
        ELSE 20
      END AS match_score
    FROM items
    WHERE is_active = 1
      AND (
        item_no LIKE @normPrefix
        OR name LIKE @search
        ${wordLikeClause}
        OR DIFFERENCE(name, @clean) >= 3
      )
    ORDER BY match_score DESC, name ASC;
  `);

  const records = result.recordset;

  if (records.length === 1) {
    const itemMatch = records[0];
    itemMatch.code = itemMatch.item_no || itemMatch.item_code || String(itemMatch.id);
    return { match: itemMatch };
  }

  if (records.length > 1) {
    if (records[0].match_score >= 95 && records[1].match_score < 80) {
      const itemMatch = records[0];
      itemMatch.code = itemMatch.item_no || itemMatch.item_code || String(itemMatch.id);
      return { match: itemMatch };
    }

    return {
      needsClarification: true,
      options: records.slice(0, 5).map(r => {
        const code = r.item_no || r.item_code || String(r.id);
        return {
          label: `${code} - ${r.name}`,
          value: code,
          type: 'entity_choice',
          entity: 'item',
          code: code,
          pendingSpec: pendingSpec || { intent: 'GET_STOCK_LEVEL' }
        };
      }),
      message: `I found ${records.length} items matching "${clean}". Which one did you mean?`
    };
  }

  return {
    notFound: true,
    message: `I couldn't find any item matching "${clean}".`
  };
}

/**
 * Resolve Warehouse from warehouses table
 */
async function resolveWarehouse(identifier, pool, pendingSpec = null) {
  if (!identifier) return { notFound: true, message: 'Please specify a warehouse name or code.' };

  const clean = cleanSearchTerm(identifier, 'warehouse');
  const norm = normalizeCode(clean);

  const res = await pool.request()
    .input('norm', norm)
    .input('clean', clean)
    .input('search', `%${clean}%`)
    .query(`
      SELECT TOP 5 id, warehouse_code, warehouse_name, branch_id
      FROM warehouses
      WHERE is_active = 1
        AND (
          REPLACE(REPLACE(LOWER(warehouse_code), ' ', ''), '-', '') = @norm
          OR warehouse_code = @clean
          OR LOWER(TRIM(warehouse_name)) = LOWER(@clean)
          OR warehouse_name LIKE @search
        )
      ORDER BY (CASE WHEN REPLACE(REPLACE(LOWER(warehouse_code), ' ', ''), '-', '') = @norm THEN 1 ELSE 0 END) DESC;
    `);

  const records = res.recordset;
  if (records.length === 1) {
    return { match: records[0] };
  }

  if (records.length > 1) {
    return {
      needsClarification: true,
      options: records.slice(0, 5).map(r => ({
        label: `${r.warehouse_code} - ${r.warehouse_name}`,
        value: r.warehouse_code,
        type: 'entity_choice',
        entity: 'warehouse',
        code: r.warehouse_code,
        pendingSpec: pendingSpec || null
      })),
      message: `I found multiple warehouses matching "${clean}". Which one did you mean?`
    };
  }

  return { notFound: true, message: `I couldn't find any warehouse matching "${clean}".` };
}

/**
 * Resolve Branch from branch_details table
 */
async function resolveBranch(identifier, pool, pendingSpec = null) {
  if (!identifier) return { notFound: true, message: 'Please specify a branch name or code.' };

  const clean = cleanSearchTerm(identifier, 'branch');
  const norm = normalizeCode(clean);

  const res = await pool.request()
    .input('norm', norm)
    .input('clean', clean)
    .input('search', `%${clean}%`)
    .query(`
      SELECT TOP 5 id, code, name
      FROM branch_details
      WHERE is_active = 1
        AND (
          REPLACE(REPLACE(LOWER(code), ' ', ''), '-', '') = @norm
          OR code = @clean
          OR LOWER(TRIM(name)) = LOWER(@clean)
          OR name LIKE @search
        )
      ORDER BY (CASE WHEN REPLACE(REPLACE(LOWER(code), ' ', ''), '-', '') = @norm THEN 1 ELSE 0 END) DESC;
    `);

  const records = res.recordset;
  if (records.length === 1) {
    return { match: records[0] };
  }

  if (records.length > 1) {
    return {
      needsClarification: true,
      options: records.slice(0, 5).map(r => ({
        label: `${r.code} - ${r.name}`,
        value: r.code,
        type: 'entity_choice',
        entity: 'branch',
        code: r.code,
        pendingSpec: pendingSpec || null
      })),
      message: `I found multiple branches matching "${clean}". Which one did you mean?`
    };
  }

  return { notFound: true, message: `I couldn't find any branch matching "${clean}".` };
}

/**
 * Resolve G/L Account from chart_accounts table
 */
async function resolveAccount(identifier, pool, pendingSpec = null) {
  if (!identifier) return { notFound: true, message: 'Please specify an account number or name.' };

  const clean = cleanSearchTerm(identifier, 'account');
  const norm = normalizeCode(clean);

  const res = await pool.request()
    .input('norm', norm)
    .input('clean', clean)
    .input('search', `%${clean}%`)
    .query(`
      SELECT TOP 5 id, account_no, account_name, level
      FROM chart_accounts
      WHERE is_active = 1
        AND (
          REPLACE(REPLACE(LOWER(account_no), ' ', ''), '-', '') = @norm
          OR account_no = @clean
          OR LOWER(TRIM(account_name)) = LOWER(@clean)
          OR account_name LIKE @search
        )
      ORDER BY (CASE WHEN REPLACE(REPLACE(LOWER(account_no), ' ', ''), '-', '') = @norm THEN 1 ELSE 0 END) DESC;
    `);

  const records = res.recordset;
  if (records.length === 1) {
    return { match: records[0] };
  }

  if (records.length > 1) {
    return {
      needsClarification: true,
      options: records.slice(0, 5).map(r => ({
        label: `${r.account_no} - ${r.account_name}`,
        value: r.account_no,
        type: 'entity_choice',
        entity: 'account',
        code: r.account_no,
        pendingSpec: pendingSpec || null
      })),
      message: `I found multiple accounts matching "${clean}". Which one did you mean?`
    };
  }

  return { notFound: true, message: `I couldn't find any account matching "${clean}".` };
}

/**
 * Resolve Employee filter: matches department, branch, or designation
 */
async function resolveEmployeeFilter(identifier, pool, pendingSpec = null) {
  if (!identifier) return { notFound: true, message: 'Please specify a department, branch, or designation.' };

  // Strip filler words: department, dept, branch, team, section, division, designation, role, the, employees, staff
  let clean = cleanSearchTerm(identifier, 'employee');
  const fillerRx = /\b(?:department|dept|branch|team|section|division|designation|role|the|employees?|staff)\b/gi;
  clean = clean.replace(fillerRx, ' ').replace(/\s+/g, ' ').trim();
  const nonFilterRx = /\b(?:number\s+of|count\s+of|total|all|our|how\s+many)\b/gi;
  clean = clean.replace(nonFilterRx, ' ').replace(/\s+/g, ' ').trim();

  if (!clean || /^(all|our|total|the|how\s+many|count\s+of|number|count)$/i.test(clean)) {
    return { notFound: true, message: 'Please specify a department, branch, or designation.' };
  }

  const [deptRes, branchRes, posRes] = await Promise.all([
    pool.request()
      .input('clean', clean)
      .input('search', `%${clean}%`)
      .query(`
        SELECT id, name, is_active,
               CASE WHEN LOWER(TRIM(name)) = LOWER(@clean) THEN 100 ELSE 50 END AS score
        FROM departments
        WHERE is_active = 1
          AND (LOWER(TRIM(name)) = LOWER(@clean) OR name LIKE @search)
        ORDER BY score DESC;
      `),
    pool.request()
      .input('clean', clean)
      .input('search', `%${clean}%`)
      .query(`
        SELECT id, code, name, is_active,
               CASE WHEN LOWER(TRIM(name)) = LOWER(@clean) OR LOWER(TRIM(code)) = LOWER(@clean) THEN 100 ELSE 50 END AS score
        FROM branch_details
        WHERE is_active = 1
          AND (LOWER(TRIM(name)) = LOWER(@clean) OR LOWER(TRIM(code)) = LOWER(@clean) OR name LIKE @search)
        ORDER BY score DESC;
      `),
    pool.request()
      .input('clean', clean)
      .input('search', `%${clean}%`)
      .query(`
        SELECT id, name, is_active,
               CASE WHEN LOWER(TRIM(name)) = LOWER(@clean) THEN 100 ELSE 50 END AS score
        FROM positions
        WHERE is_active = 1
          AND (LOWER(TRIM(name)) = LOWER(@clean) OR name LIKE @search)
        ORDER BY score DESC;
      `)
  ]);

  const depts = deptRes.recordset;
  const branches = branchRes.recordset;
  const positions = posRes.recordset;

  const exactDepts = depts.filter(d => d.score === 100);
  const exactBranches = branches.filter(b => b.score === 100);
  const exactPositions = positions.filter(p => p.score === 100);

  const kindsWithExact = [];
  if (exactDepts.length > 0) kindsWithExact.push({ kind: 'department', match: exactDepts[0] });
  if (exactBranches.length > 0) kindsWithExact.push({ kind: 'branch', match: exactBranches[0] });
  if (exactPositions.length > 0) kindsWithExact.push({ kind: 'position', match: exactPositions[0] });

  if (kindsWithExact.length === 1) {
    return { ...kindsWithExact[0] };
  }

  if (kindsWithExact.length > 1) {
    return {
      needsClarification: true,
      options: kindsWithExact.map(k => ({
        label: `${k.kind.charAt(0).toUpperCase() + k.kind.slice(1)}: ${k.match.name}`,
        value: k.match.name,
        type: 'entity_choice',
        entity: k.kind,
        code: String(k.match.id),
        pendingSpec: pendingSpec || null
      })),
      message: `"${clean}" matches more than one category. Which one did you mean?`
    };
  }

  const kindsWithLike = [];
  if (depts.length > 0) kindsWithLike.push({ kind: 'department', match: depts[0] });
  if (branches.length > 0) kindsWithLike.push({ kind: 'branch', match: branches[0] });
  if (positions.length > 0) kindsWithLike.push({ kind: 'position', match: positions[0] });

  if (kindsWithLike.length === 1) {
    return { ...kindsWithLike[0] };
  }

  if (kindsWithLike.length > 1) {
    return {
      needsClarification: true,
      options: kindsWithLike.map(k => ({
        label: `${k.kind.charAt(0).toUpperCase() + k.kind.slice(1)}: ${k.match.name}`,
        value: k.match.name,
        type: 'entity_choice',
        entity: k.kind,
        code: String(k.match.id),
        pendingSpec: pendingSpec || null
      })),
      message: `I found multiple departments or branches matching "${clean}". Which one did you mean?`
    };
  }

  // If nothing matches: do not dead-end. Say "I couldn't find a department, branch or designation matching 'X'."
  // and show up to 10 of the closest real names as clarification options (or the 10 largest departments if none are close).
  const top10Depts = await pool.request().query(`
    SELECT TOP 10 d.id, d.name, COUNT(e.id) AS emp_count
    FROM departments d
    LEFT JOIN employee e ON e.department_id = d.id AND e.is_active = 1
    WHERE d.is_active = 1
    GROUP BY d.id, d.name
    ORDER BY emp_count DESC, d.name ASC;
  `);

  return {
    needsClarification: true,
    options: top10Depts.recordset.map(d => ({
      label: `Department: ${d.name}`,
      value: d.name,
      type: 'entity_choice',
      entity: 'department',
      code: String(d.id),
      pendingSpec: pendingSpec || null
    })),
    message: `I couldn't find a department, branch or designation matching '${clean}'. Did you mean one of these?`
  };
}

module.exports = {
  cleanSearchTerm,
  normalizeCode,
  resolveCustomer,
  resolveEmployee,
  resolveItem,
  resolveWarehouse,
  resolveBranch,
  resolveAccount,
  resolveEmployeeFilter
};

