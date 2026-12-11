const getConnection = require('../server');
const sql = require('mssql');

class RevisionLog {
  static tablename = 'revision_logs';

  // Method to create a new revision log entry
  static async create({ record_id, revision_no, table_name, previous_data, new_data, operation, changed_by }, req, transaction) {
    try {
      const pool = await getConnection(req);
       let request = transaction ? new sql.Request(transaction) : pool.request();
      const result = await request //pool.request()
        .input('record_id', sql.Int, record_id)
        .input('revision_no', sql.Int, revision_no)
        .input('table_name', sql.NVarChar, table_name)
        .input('previous_data', sql.NVarChar(sql.MAX), JSON.stringify(previous_data) || null)
        .input('new_data', sql.NVarChar(sql.MAX), JSON.stringify(new_data) || null)
        .input('operation', sql.VarChar(10), operation)
        .input('changed_by', sql.Int, changed_by)
        .input('changed_at', sql.DateTime, new Date())
        .query(`
          INSERT INTO ${this.tablename} (record_id, revision_no, table_name, previous_data, new_data, operation, changed_by, changed_at)
          VALUES (@record_id, @revision_no, @table_name, @previous_data, @new_data, @operation, @changed_by, @changed_at);
          SELECT SCOPE_IDENTITY() AS id;
        `);
      return result.recordset[0].id;
    } catch (error) {
      throw new Error(`Error creating revision log: ${error.message}`);
    }
  }

  // Get all logs
  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query(`
        SELECT id, record_id, table_name, previous_data, new_data, operation, changed_by,
        FORMAT(changed_at, 'yyyy-MM-dd HH:mm:ss') as changed_at
        FROM ${this.tablename}
      `);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching revision logs: ${error.message}`);
    }
  }

  // Get logs by table name
  static async getByTable(table_name, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('table_name', sql.NVarChar, table_name)
        .query(`SELECT * FROM ${this.tablename} WHERE table_name = @table_name ORDER BY changed_at DESC`);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching logs for table ${table_name}: ${error.message}`);
    }
  }



  // Get logs for a specific record
  static async getByRecord(record_id, table_name, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('record_id', sql.Int, record_id)
        .input('table_name', sql.NVarChar, table_name)
        .query(`SELECT *, CASE WHEN revision_no = 0 THEN 'Original' 
                        ELSE CONCAT('Revision ', revision_no) 
                        END as revision_name  FROM ${this.tablename} WHERE record_id = @record_id AND table_name = @table_name ORDER BY revision_no DESC, id DESC`);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching logs for record ${record_id}: ${error.message}`);
    }
  }

  static async getNextRevisionId(record_id, table_name, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('record_id', sql.Int, record_id)
        .input('table_name', sql.NVarChar, table_name)
        .query(`SELECT * FROM ${this.tablename} WHERE record_id = @record_id AND table_name = @table_name ORDER BY revision_no DESC, id DESC`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching logs for record ${record_id}: ${error.message}`);
    }
  }
  static async getByRecordRevisionId(record_id, revision_no, table_name, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('record_id', sql.Int, record_id)
        .input('revision_no', sql.Int, revision_no)
        .input('table_name', sql.NVarChar, table_name)
        .query(`SELECT *, CONCAT('Revision ', revision_no) as revision_name FROM ${this.tablename} WHERE record_id = @record_id AND table_name = @table_name AND revision_no = @revision_no ORDER BY changed_at DESC`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching logs for record ${record_id}: ${error.message}`);
    }
  }
}

module.exports = RevisionLog;
