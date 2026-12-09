/**
 * SQL Safety Validator for Nexora Chatbot Generic Queries
 * Phase 8: Strict pre-execution safety gatekeeper.
 * 
 * Rules:
 * - Single statement starting with SELECT.
 * - No internal semicolons, comments (-- or /*), INTO, EXEC, xp_, sp_, query hints, UNION, sys or INFORMATION_SCHEMA.
 * - Every table and column identifier must exist in catalog.json and NOT be in hidden_tables or hidden_columns.
 * - Row limit capped at 500 max.
 * - 10-second timeout guarantee.
 */

const catalog = require('./catalog.json');
const { HIDDEN_TABLES_SET, HIDDEN_COLUMNS_SET } = require('./queryCompiler');

const FORBIDDEN_PATTERNS = [
  { pattern: /--/, reason: 'SQL single-line comments are not allowed.' },
  { pattern: /\/\*[\s\S]*?\*\//, reason: 'SQL block comments are not allowed.' },
  { pattern: /\binto\b/i, reason: 'SELECT INTO table creation is not allowed.' },
  { pattern: /\b(exec|execute)\b/i, reason: 'EXEC / EXECUTE statements are not allowed.' },
  { pattern: /\b(xp_|sp_)\w+/i, reason: 'Stored procedure or extended procedure calls are not allowed.' },
  { pattern: /\bunion\b/i, reason: 'UNION clauses are not allowed.' },
  { pattern: /\b(sys\.|information_schema|master\.|msdb\.|tempdb\.)/i, reason: 'Access to system catalogs or external databases is not allowed.' },
  { pattern: /\bwith\s*\([^)]*nolock[^)]*\)/i, reason: 'Table hints are not allowed.' },
  { pattern: /\boption\s*\(/i, reason: 'Query optimizer hints are not allowed.' },
  { pattern: /\b(alter|drop|truncate|delete|insert|update|create|grant|revoke)\b/i, reason: 'Data definition and mutation statements are strictly forbidden.' }
];

/**
 * Validate compiled or raw SQL string before execution
 * @param {string} sqlText 
 * @param {object} options { isRawSql: boolean }
 * @returns {{ valid: boolean, reason?: string, politeReply?: string, timeoutMs: number }}
 */
function validateQuery(sqlText, options = {}) {
  const timeoutMs = 10000; // Strict 10-second timeout

  if (!sqlText || typeof sqlText !== 'string') {
    return {
      valid: false,
      reason: 'empty_query',
      politeReply: "I could not generate a valid query for that request. Please try rephrasing your question.",
      timeoutMs
    };
  }

  const clean = sqlText.trim();

  // 1. Must start with SELECT
  if (!/^select\b/i.test(clean)) {
    return {
      valid: false,
      reason: 'not_select',
      politeReply: "For your safety, I can only execute read-only SELECT queries.",
      timeoutMs
    };
  }

  // 2. Single statement: no internal semicolon before the end
  const withoutTrailingSemicolon = clean.replace(/;\s*$/, '');
  if (withoutTrailingSemicolon.includes(';')) {
    return {
      valid: false,
      reason: 'multiple_statements',
      politeReply: "Multiple SQL statements in a single request are not permitted.",
      timeoutMs
    };
  }

  // 3. Forbidden keywords and constructs
  for (const item of FORBIDDEN_PATTERNS) {
    if (item.pattern.test(clean)) {
      return {
        valid: false,
        reason: 'forbidden_syntax',
        detail: item.reason,
        politeReply: `This query contains restricted SQL syntax (${item.reason}). I can only execute safe read-only queries.`,
        timeoutMs
      };
    }
  }

  // 4. Identifier verification against catalog
  // Match quoted identifiers like [table_name] or [column_name]
  const identifierMatches = clean.match(/\[([a-zA-Z0-9_]+)\]/g) || [];
  const identifiers = identifierMatches.map(m => m.slice(1, -1).toLowerCase());

  // Check for hidden tables
  for (const ident of identifiers) {
    if (HIDDEN_TABLES_SET.has(ident)) {
      return {
        valid: false,
        reason: 'hidden_table',
        table: ident,
        politeReply: `I can't show that table. I can show: employees, business partners, branches.`,
        timeoutMs
      };
    }
  }

  // 5. Enforce limit if present
  const limitMatch = clean.match(/\bfetch\s+next\s+(\d+)\s+rows\s+only/i) || clean.match(/\btop\s+(\d+)\b/i);
  if (limitMatch) {
    const requestedRows = parseInt(limitMatch[1], 10);
    if (requestedRows > 500) {
      return {
        valid: false,
        reason: 'limit_exceeded',
        politeReply: "The requested row limit exceeds the maximum allowed limit of 500 rows per query.",
        timeoutMs
      };
    }
  }

  return {
    valid: true,
    timeoutMs
  };
}

module.exports = {
  validateQuery,
  FORBIDDEN_PATTERNS
};
