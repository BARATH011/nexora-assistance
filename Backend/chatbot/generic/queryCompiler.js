/**
 * Generic Query Compiler for Nexora Chatbot
 * Phase 7: Compiles structured query plans into parameterized T-SQL SELECT statements.
 * 
 * Rules:
 * - Emits ONLY a single SELECT statement.
 * - Uses ONLY catalog identifiers (quoted with [..], never from user text).
 * - Parameters for every value (@p1, @p2, ... via request.input()).
 * - Defaults to explicit column lists (curated display columns, not SELECT *).
 * - Excludes hidden/sensitive columns under all circumstances.
 * - Resolves foreign keys to human-readable names (max 2 levels of LEFT JOIN).
 * - Uses table's default row filter (e.g. is_active = 1 or status <> 'Cancelled').
 * - Stable ORDER BY with unique tie-breaker.
 * - Row limit enforced (max 500 rows).
 */

const sql = require('mssql');
const catalog = require('./catalog.json');

// Hidden columns set for fast lookup: "table.column"
const HIDDEN_COLUMNS_SET = new Set();
if (Array.isArray(catalog.hidden_columns)) {
  for (const hc of catalog.hidden_columns) {
    HIDDEN_COLUMNS_SET.add(`${hc.table.toLowerCase()}.${hc.column.toLowerCase()}`);
  }
}

// Hidden tables set: "table"
const HIDDEN_TABLES_SET = new Set();
if (Array.isArray(catalog.hidden_tables)) {
  for (const ht of catalog.hidden_tables) {
    HIDDEN_TABLES_SET.add(ht.table.toLowerCase());
  }
}

// Known foreign key joins for resolving IDs to human names
const FK_NAME_JOINS = {
  sales_orders: [
    { joinTable: 'businesspartners', joinAlias: 'bp_cust', joinOn: '[t].[customer_id] = [bp_cust].[id]', selectCol: 'ISNULL([bp_cust].[name], [bp_cust].[code]) AS [customer_name]' }
  ],
  sales_invoice: [
    { joinTable: 'businesspartners', joinAlias: 'bp_cust', joinOn: '[t].[customer_id] = [bp_cust].[id]', selectCol: 'ISNULL([bp_cust].[name], [bp_cust].[code]) AS [customer_name]' }
  ],
  sales_quotation: [
    { joinTable: 'businesspartners', joinAlias: 'bp_cust', joinOn: '[t].[customer_id] = [bp_cust].[id]', selectCol: 'ISNULL([bp_cust].[name], [bp_cust].[code]) AS [customer_name]' }
  ],
  sales_enquiry: [
    { joinTable: 'businesspartners', joinAlias: 'bp_cust', joinOn: '[t].[customer_id] = [bp_cust].[id]', selectCol: 'ISNULL([bp_cust].[name], [bp_cust].[code]) AS [customer_name]' }
  ],
  sales_delivery: [
    { joinTable: 'businesspartners', joinAlias: 'bp_cust', joinOn: '[t].[customer_id] = [bp_cust].[id]', selectCol: 'ISNULL([bp_cust].[name], [bp_cust].[code]) AS [customer_name]' }
  ],
  purchase_orders: [
    { joinTable: 'businesspartners', joinAlias: 'bp_vend', joinOn: '[t].[vendor_id] = [bp_vend].[id]', selectCol: 'ISNULL([bp_vend].[name], [bp_vend].[code]) AS [vendor_name]' }
  ],
  purchase_invoice: [
    { joinTable: 'businesspartners', joinAlias: 'bp_vend', joinOn: '[t].[vendor_id] = [bp_vend].[id]', selectCol: 'ISNULL([bp_vend].[name], [bp_vend].[code]) AS [vendor_name]' }
  ],
  purchase_receipt: [
    { joinTable: 'businesspartners', joinAlias: 'bp_vend', joinOn: '[t].[vendor_id] = [bp_vend].[id]', selectCol: 'ISNULL([bp_vend].[name], [bp_vend].[code]) AS [vendor_name]' }
  ],
  incoming_payments: [
    { joinTable: 'businesspartners', joinAlias: 'bp_vend', joinOn: '[t].[vendor_id] = [bp_vend].[id]', selectCol: 'ISNULL([bp_vend].[name], [bp_vend].[code]) AS [customer_name]' }
  ],
  outgoing_payments: [
    { joinTable: 'businesspartners', joinAlias: 'bp_vend', joinOn: '[t].[vendor_id] = [bp_vend].[id]', selectCol: 'ISNULL([bp_vend].[name], [bp_vend].[code]) AS [vendor_name]' }
  ],
  employee: [
    { joinTable: 'branch_details', joinAlias: 'b_branch', joinOn: '[t].[branch_id] = [b_branch].[id]', selectCol: '[b_branch].[name] AS [branch_name]' },
    { joinTable: 'departments', joinAlias: 'd_dept', joinOn: '[t].[department_id] = [d_dept].[id]', selectCol: '[d_dept].[name] AS [department_name]' }
  ],
  warehouses: [
    { joinTable: 'branch_details', joinAlias: 'b_branch', joinOn: '[t].[branch_id] = [b_branch].[id]', selectCol: '[b_branch].[name] AS [branch_name]' }
  ],
  items: [
    { joinTable: 'item_groups', joinAlias: 'ig_group', joinOn: '[t].[item_group_id] = [ig_group].[id]', selectCol: '[ig_group].[name] AS [item_group_name]' }
  ]
};

/**
 * Safely quote an identifier: [ident]
 */
function quoteIdent(name) {
  return `[${String(name).replace(/\]/g, ']]')}]`;
}

/**
 * Compile plan into SQL query and parameters
 * @param {object} plan - Structured plan from queryParser
 * @param {object} context - User context and options
 * @returns {object} { queryText, countQueryText, params, columns, omittedColumns, assumptions }
 */
function compileGenericQuery(plan, context = {}) {
  const tableName = plan.table;
  const tableDef = catalog.tables[tableName];

  if (!tableDef) {
    throw new Error(`Table "${tableName}" not found in catalog.`);
  }

  const params = [];
  let paramIdx = 1;

  function addParam(type, value) {
    const name = `p${paramIdx++}`;
    params.push({ name, type, value });
    return `@${name}`;
  }

  const tableColNames = new Set(tableDef.columns.map(c => c.name.toLowerCase()));
  const isHiddenTable = HIDDEN_TABLES_SET.has(tableName.toLowerCase());

  // 1. SELECT COLUMNS
  let selectedCols = [];
  const omittedColumns = [];
  const assumptions = [];

  const fkJoins = FK_NAME_JOINS[tableName] || [];
  const fkColMap = new Map();
  for (const j of fkJoins) {
    // Extract alias name from "AS [col_name]"
    const m = j.selectCol.match(/AS\s+\[([a-zA-Z0-9_]+)\]/i);
    if (m) fkColMap.set(m[1].toLowerCase(), j);
  }

  if (plan.kind === 'count') {
    // COUNT QUERY
    selectedCols = ['COUNT(*) AS [total_count]'];
  } else {
    // LIST QUERY
    let targetCols = [];

    if (plan.wantsAllDetails) {
      // All non-hidden columns
      targetCols = tableDef.columns.map(c => c.name);
      assumptions.push('All non-hidden columns displayed');
    } else if (Array.isArray(plan.columns) && plan.columns.length > 0) {
      // User specified requested columns + default essential identifiers (code/id/name)
      const baseDefaults = tableDef.defaultDisplayColumns || ['id', 'name'];
      const merged = Array.from(new Set([...baseDefaults.slice(0, 3), ...plan.columns]));
      targetCols = merged;
    } else if (Array.isArray(tableDef.defaultDisplayColumns) && tableDef.defaultDisplayColumns.length > 0) {
      // Curated default display columns from catalog
      targetCols = [...tableDef.defaultDisplayColumns];
    } else {
      // Fallback to first 6 non-hidden columns
      targetCols = tableDef.columns.slice(0, 6).map(c => c.name);
    }

    // Ensure user-requested date column (e.g. document_date vs posting_date) is displayed
    if (!plan.wantsAllDetails && plan.preferredDateColumn && tableColNames.has(plan.preferredDateColumn.toLowerCase())) {
      const prefLower = plan.preferredDateColumn.toLowerCase();
      if (!targetCols.some(c => c.toLowerCase() === prefLower)) {
        const dateSet = new Set((tableDef.dateColumns || []).map(d => d.toLowerCase()));
        const existingDateIdx = targetCols.findIndex(c => dateSet.has(c.toLowerCase()));
        if (existingDateIdx !== -1) {
          targetCols[existingDateIdx] = plan.preferredDateColumn;
        } else {
          targetCols.push(plan.preferredDateColumn);
        }
      }
    }

    // Filter out hidden / sensitive columns
    for (const cName of targetCols) {
      const lowerCol = cName.toLowerCase();

      // Check if it's a hidden column
      if (HIDDEN_COLUMNS_SET.has(`${tableName.toLowerCase()}.${lowerCol}`)) {
        omittedColumns.push(cName);
        continue;
      }

      // Check if it's a resolved FK column (like customer_name, branch_name)
      if (fkColMap.has(lowerCol)) {
        selectedCols.push(fkColMap.get(lowerCol).selectCol);
        continue;
      }

      // Must be a physical column on the table
      if (tableColNames.has(lowerCol)) {
        selectedCols.push(`[t].${quoteIdent(cName)}`);
      }
    }

    if (selectedCols.length === 0) {
      selectedCols.push(`[t].[id]`);
    }
  }

  // 2. FROM & JOINS
  const fromClause = `FROM ${quoteIdent(tableName)} [t]`;
  const joinClauses = [];

  // Determine needed joins
  for (const j of fkJoins) {
    const m = j.selectCol.match(/AS\s+\[([a-zA-Z0-9_]+)\]/i);
    const aliasName = m ? m[1].toLowerCase() : '';
    // Include join if column is selected OR filtered
    const isSelected = selectedCols.some(c => c.toLowerCase().includes(`as [${aliasName}]`));
    const isFiltered = plan.filters && plan.filters.some(f => f.column.toLowerCase() === aliasName);

    if (isSelected || isFiltered) {
      joinClauses.push(`LEFT JOIN ${quoteIdent(j.joinTable)} ${quoteIdent(j.joinAlias)} ON ${j.joinOn}`);
    }
  }

  // 3. WHERE CLAUSE (Default Table Filter + Plan Filters + Branch Restrictions)
  const whereConditions = [];

  // Table default filter (e.g. is_active = 1 or status <> 'Cancelled')
  if (tableDef.defaultFilter && tableDef.defaultFilter !== 'None') {
    whereConditions.push(`([t].${tableDef.defaultFilter})`);
    assumptions.push(`Filtered by: ${tableDef.defaultFilter}`);
  }

  // Plan filters
  if (Array.isArray(plan.filters)) {
    for (const f of plan.filters) {
      const lowerCol = f.column.toLowerCase();

      // Check if filter targets a joined FK column (e.g. branch_name)
      if (f.isJoinedColumn && fkColMap.has(lowerCol)) {
        const j = fkColMap.get(lowerCol);
        const pRef = addParam(sql.NVarChar(255), f.value);
        whereConditions.push(`(${quoteIdent(j.joinAlias)}.[name] ${f.op} ${pRef})`);
        continue;
      }

      // Check if filter targets a column with branchOrCity fallback
      if (f.branchOrCity) {
        if (tableColNames.has('city')) {
          const pRef = addParam(sql.NVarChar(100), f.value);
          whereConditions.push(`([t].[city] ${f.op} ${pRef})`);
        } else if (tableColNames.has('branch_id') && fkColMap.has('branch_name')) {
          const j = fkColMap.get('branch_name');
          const pRef = addParam(sql.NVarChar(100), f.value);
          if (!joinClauses.some(jc => jc.includes(j.joinAlias))) {
            joinClauses.push(`LEFT JOIN ${quoteIdent(j.joinTable)} ${quoteIdent(j.joinAlias)} ON ${j.joinOn}`);
          }
          whereConditions.push(`(${quoteIdent(j.joinAlias)}.[name] ${f.op} ${pRef})`);
        }
        continue;
      }

      // Regular table column filter
      if (tableColNames.has(lowerCol) || f.column === 'date') {
        let actualCol = f.column;
        if (f.column === 'date') {
          // Prefer user-specified date column (e.g. posting_date) if present on table, else primary date column
          if (plan.preferredDateColumn && tableColNames.has(plan.preferredDateColumn.toLowerCase())) {
            actualCol = plan.preferredDateColumn;
          } else {
            actualCol = (tableDef.dateColumns && tableDef.dateColumns[0]) || 'created_at';
            if (!tableColNames.has(actualCol.toLowerCase())) actualCol = 'id';
          }
        }

        if (f.op === 'BETWEEN') {
          const p1 = addParam(sql.Date, f.value);
          const p2 = addParam(sql.Date, f.secondValue);
          whereConditions.push(`(CAST([t].${quoteIdent(actualCol)} AS DATE) BETWEEN ${p1} AND ${p2})`);
        } else if (f.op === 'LIKE') {
          const pRef = addParam(sql.NVarChar(255), f.value);
          whereConditions.push(`([t].${quoteIdent(actualCol)} LIKE ${pRef})`);
        } else if (typeof f.value === 'number') {
          const pRef = addParam(sql.Decimal(18, 4), f.value);
          whereConditions.push(`([t].${quoteIdent(actualCol)} ${f.op} ${pRef})`);
        } else {
          const pRef = addParam(sql.NVarChar(255), f.value);
          whereConditions.push(`([t].${quoteIdent(actualCol)} ${f.op} ${pRef})`);
        }
      }
    }
  }

  // Branch security restrictions for non-admin users
  const user = context.user;
  const branchCol = tableName === 'incoming_payments' ? 'branch_showroom_id' : 'branch_id';
  if (user && !user.is_super_user && user.id !== 1 && user.id !== 21 && tableColNames.has(branchCol)) {
    if (Array.isArray(user.allowedBranches) && user.allowedBranches.length > 0) {
      const branchParams = user.allowedBranches.map(bId => addParam(sql.Int, bId));
      whereConditions.push(`([t].[${branchCol}] IN (${branchParams.join(', ')}))`);
    }
  }

  const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

  // 4. ORDER BY & PAGINATION
  let orderByClause = '';
  const limit = Math.min(Math.max(parseInt(plan.limit, 10) || 10, 1), 500);
  const offset = Math.max(parseInt(plan.offset, 10) || 0, 0);

  if (plan.kind !== 'count') {
    let sortCol = 'id';
    let sortDir = plan.orderBy?.[0]?.dir || 'DESC';

    if (plan.preferredDateColumn && tableColNames.has(plan.preferredDateColumn.toLowerCase()) &&
        plan.sortPriority !== 'first' && plan.sortPriority !== 'top') {
      sortCol = plan.preferredDateColumn;
      sortDir = plan.orderBy?.[0]?.dir || 'DESC';
    } else if (tableName === 'incoming_payments' && plan.sortPriority === 'latest') {
      sortCol = 'id';
      sortDir = 'DESC';
    } else if (plan.sortPriority === 'latest') {
      sortCol = (tableDef.dateColumns && tableDef.dateColumns[0]) || 'id';
      sortDir = 'DESC';
    } else if (plan.sortPriority === 'first') {
      sortCol = (tableDef.codeColumns && tableDef.codeColumns[0]) || 'id';
      sortDir = 'ASC';
    } else if (plan.sortPriority === 'top') {
      sortCol = (tableDef.amountColumns && tableDef.amountColumns[0]) || 'id';
      sortDir = 'DESC';
    } else if (tableDef.defaultSort) {
      const parts = tableDef.defaultSort.split(' ');
      sortCol = parts[0] || 'id';
      sortDir = parts[1] || 'DESC';
    }

    if (!tableColNames.has(sortCol.toLowerCase())) {
      sortCol = 'id';
    }

    // Stable tie-breaker
    const tieBreaker = sortCol.toLowerCase() !== 'id' && tableColNames.has('id') ? `, [t].[id] DESC` : '';
    orderByClause = `ORDER BY [t].${quoteIdent(sortCol)} ${sortDir}${tieBreaker}`;
    assumptions.push(`Sorted by: ${sortCol} ${sortDir}`);
  }

  // 5. ASSEMBLE FULL QUERIES
  const limitParam = addParam(sql.Int, limit);
  const offsetParam = addParam(sql.Int, offset);

  const queryText = [
    `SELECT ${selectedCols.join(', ')}`,
    fromClause,
    joinClauses.join('\n'),
    whereClause,
    orderByClause,
    plan.kind !== 'count' ? `OFFSET ${offsetParam} ROWS FETCH NEXT ${limitParam} ROWS ONLY;` : ';'
  ].filter(Boolean).join('\n');

  // Matching total count query for pagination
  const countQueryText = [
    `SELECT COUNT(*) AS [total_count]`,
    fromClause,
    joinClauses.join('\n'),
    whereClause,
    ';'
  ].filter(Boolean).join('\n');

  return {
    queryText,
    countQueryText,
    params,
    limit,
    offset,
    selectedCols,
    omittedColumns,
    assumptions,
    isHiddenTable
  };
}

/**
 * Helper to inline parameters into query for Admin debugging view
 */
function inlineQueryParameters(queryText, params) {
  let inlined = queryText;
  for (const p of params) {
    let valStr = 'NULL';
    if (p.value !== null && p.value !== undefined) {
      if (typeof p.value === 'number') {
        valStr = String(p.value);
      } else if (p.value instanceof Date) {
        valStr = `'${p.value.toISOString().slice(0, 10)}'`;
      } else {
        valStr = `'${String(p.value).replace(/'/g, "''")}'`;
      }
    }
    const reg = new RegExp(`@${p.name}\\b`, 'g');
    inlined = inlined.replace(reg, valStr);
  }
  return inlined;
}

module.exports = {
  compileGenericQuery,
  inlineQueryParameters,
  HIDDEN_TABLES_SET,
  HIDDEN_COLUMNS_SET
};
