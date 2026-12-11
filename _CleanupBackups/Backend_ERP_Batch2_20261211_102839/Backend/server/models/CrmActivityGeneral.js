const getConnection = require('../server');
const sql = require('mssql');

class CrmActivityGeneral {
  static tablename = 'crm_activity_general';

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
          .input('remarks', sql.NVarChar, record.remarks || null)
          .input('start_time', sql.Time, record.start_time || null)
          .input('end_time', sql.Time, record.end_time || null)
          .input('priority', sql.NVarChar, record.priority || null)
          .input('meeting_location', sql.NVarChar, record.meeting_location || null)
          .input('recurrence', sql.NVarChar, record.recurrence || null)
          .input('remainder', sql.NVarChar, record.remainder || null)
          .input('created_by', sql.Int, userId)
          .query(`
            INSERT INTO ${this.tablename} (
              activity_id, remarks, start_time, end_time, priority, 
              meeting_location, recurrence, remainder, created_by
            ) VALUES (
              @activity_id, @remarks, @start_time, @end_time, @priority, 
              @meeting_location, @recurrence, @remainder, @created_by
            )
          `);
      }
      
      return true;
    } catch (error) {
      console.error("Error in CrmActivityGeneral:", error);
      throw new Error(`Database operation failed: ${error.message}`);
    }
  }

  static async getByActivityId(activity_id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('activity_id', sql.Int, activity_id)
        .query(`SELECT * FROM ${this.tablename} WHERE activity_id = @activity_id`);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching CRM Activity General details: ${error.message}`);
    }
  }

  static async deleteByActivityId(activity_id, req) {
    try {
      const pool = await getConnection(req);
      await pool.request()
        .input('activity_id', sql.Int, activity_id)
        .query(`DELETE FROM ${this.tablename} WHERE activity_id = @activity_id`);
    } catch (error) {
      throw new Error(`Error deleting CRM Activity General details: ${error.message}`);
    }
  }
}

module.exports = CrmActivityGeneral;