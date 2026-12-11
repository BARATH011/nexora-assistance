const getConnection = require('../server');
const sql = require('mssql');

class CrmActivityContent {
  static tablename = 'crm_activity_content';

  static async insertOrUpdateMultiple(activity_id, records, userId, req, transaction) {
    let pool;
    try {
      pool = await getConnection(req);
      
      // First delete existing records for this activity
      const deleteRequest = transaction ? new sql.Request(transaction) : pool.request();
      await deleteRequest
        .input('activity_id', sql.Int, activity_id)
        .query(`DELETE FROM ${this.tablename} WHERE activity_id = @activity_id`);

      // Insert new records
      for (const record of records) {
        const request = transaction ? new sql.Request(transaction) : pool.request();
        
        await request
          .input('activity_id', sql.Int, activity_id)
          .input('content_type', sql.NVarChar, record.content_type || null)
          .input('content', sql.NVarChar, record.content || null)
          .input('sequence', sql.Int, record.sequence || 0)
          .input('created_by', sql.Int, userId)
          .query(`
            INSERT INTO ${this.tablename} (
              activity_id, content_type, content, sequence, created_by
            ) VALUES (
              @activity_id, @content_type, @content, @sequence, @created_by
            )
          `);
      }
      
      return true;
    } catch (error) {
      console.error("Error in CrmActivityContent:", error);
      throw new Error(`Database operation failed: ${error.message}`);
    }
  }

  static async getByActivityId(activity_id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('activity_id', sql.Int, activity_id)
        .query(`SELECT * FROM ${this.tablename} WHERE activity_id = @activity_id ORDER BY sequence`);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching CRM Activity Content: ${error.message}`);
    }
  }

  static async deleteByActivityId(activity_id, req) {
    try {
      const pool = await getConnection(req);
      await pool.request()
        .input('activity_id', sql.Int, activity_id)
        .query(`DELETE FROM ${this.tablename} WHERE activity_id = @activity_id`);
    } catch (error) {
      throw new Error(`Error deleting CRM Activity Content: ${error.message}`);
    }
  }
}

module.exports = CrmActivityContent;