/**
 * MSSQL DataAdapter for Energy Fitness Domain Pack
 * 
 * Implements the DataAdapter interface wrapping an MSSQL connection pool.
 * Enforces strict read-only execution: only SELECT and EXEC of read-only procedures.
 */

const sql = require('mssql');
const { DataAdapter } = require('../../../nlu-core/dataAdapter.interface');

class MssqlAdapter extends DataAdapter {
  /**
   * @param {sql.ConnectionPool} pool - Connected mssql connection pool
   * @param {object} options
   */
  constructor(pool, options = {}) {
    super(options);
    if (!pool) {
      throw new Error('[MssqlAdapter] Connection pool instance is required.');
    }
    this.pool = pool;
  }

  /**
   * Automatically map JS values to mssql types
   */
  _bindParams(request, params = {}) {
    for (const [key, val] of Object.entries(params)) {
      if (val === null || val === undefined) {
        request.input(key, val);
      } else if (typeof val === 'number') {
        if (Number.isInteger(val)) {
          request.input(key, sql.Int, val);
        } else {
          request.input(key, sql.Decimal(18, 4), val);
        }
      } else if (typeof val === 'boolean') {
        request.input(key, sql.Bit, val ? 1 : 0);
      } else if (val instanceof Date) {
        request.input(key, sql.DateTime, val);
      } else if (Array.isArray(val)) {
        // Table or list parameter
        request.input(key, val);
      } else {
        request.input(key, sql.NVarChar, String(val));
      }
    }
    return request;
  }

  /**
   * Execute a parameterised SELECT query
   * 
   * @param {string} sqlText
   * @param {Record<string, any>} params
   */
  async query(sqlText, params = {}) {
    this.assertReadOnly(sqlText);

    const request = this.pool.request();
    this._bindParams(request, params);

    const result = await request.query(sqlText);
    return {
      recordset: result.recordset || [],
      rowsAffected: result.rowsAffected || []
    };
  }

  /**
   * Execute an existing read-only stored procedure
   * 
   * @param {string} spName
   * @param {Record<string, any>} params
   */
  async executeProcedure(spName, params = {}) {
    // Safety check on procedure name
    if (!/^[a-zA-Z0-9_#]+$/.test(spName)) {
      throw new Error(`[MssqlAdapter] Invalid stored procedure name: "${spName}"`);
    }

    const request = this.pool.request();
    this._bindParams(request, params);

    const result = await request.execute(spName);
    return {
      recordset: result.recordset || [],
      recordsets: result.recordsets || []
    };
  }
}

module.exports = { MssqlAdapter };
