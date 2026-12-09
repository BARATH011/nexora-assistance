/**
 * DataAdapter Interface for Nexora NLU Core
 * 
 * Domain-agnostic, read-only data access abstraction.
 * The NLU Core MUST NEVER directly import mssql, pg, or any specific database driver.
 * All database queries and procedure calls must pass through a DataAdapter implementation.
 */

class DataAdapter {
  constructor(options = {}) {
    if (new.target === DataAdapter) {
      throw new TypeError('Cannot construct DataAdapter instances directly; must subclass.');
    }
    this.options = options;
  }

  /**
   * Enforces strict read-only query semantics.
   * Throws an error if any DML/DDL mutation keyword is detected.
   * 
   * @param {string} sqlText - SQL statement to validate
   */
  assertReadOnly(sqlText) {
    if (!sqlText || typeof sqlText !== 'string') return;
    const clean = sqlText.replace(/--.*$/gm, '').replace(/\/\*[\s\S]*?\*\//gm, '');
    const forbiddenPattern = /\b(INSERT|UPDATE|DELETE|DROP|ALTER|CREATE|TRUNCATE|GRANT|REVOKE)\b/i;
    const match = clean.match(forbiddenPattern);
    if (match) {
      throw new Error(`[DataAdapter] Security Violation: Mutation query rejected (${match[1].toUpperCase()}). Only read-only operations are permitted.`);
    }
  }

  /**
   * Execute a parameterised SQL SELECT query.
   * 
   * @param {string} sqlText - SQL SELECT query with parameter placeholders
   * @param {Record<string, any>} params - Parameter key-value pairs
   * @returns {Promise<{ recordset: any[], rowsAffected: number[] }>}
   */
  async query(sqlText, params = {}) {
    throw new Error('DataAdapter.query() must be implemented by subclass.');
  }

  /**
   * Execute an existing read-only stored procedure.
   * 
   * @param {string} spName - Name of the stored procedure
   * @param {Record<string, any>} params - Input parameters
   * @returns {Promise<{ recordset: any[], recordsets: any[][] }>}
   */
  async executeProcedure(spName, params = {}) {
    throw new Error('DataAdapter.executeProcedure() must be implemented by subclass.');
  }
}

module.exports = { DataAdapter };
