const getConnection = require('../server');
const sql = require('mssql');

class CrmActivityLinkedDoc {
  static tablename = 'crm_activity_linked_doc';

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
          .input('link_draft', sql.Bit, record.link_draft || 0)
          .input('document_type', sql.NVarChar, record.document_type || null)
          .input('source_object_type', sql.NVarChar, record.source_object_type || null)
          .input('document_number', sql.NVarChar, record.document_number || null)
          .input('source_object_no', sql.NVarChar, record.source_object_no || null)
          .input('show_bp_documents', sql.Bit, record.show_bp_documents || 0)
          .input('previous_activity_location', sql.NVarChar, record.previous_activity_location || null)
          .input('created_by', sql.Int, userId)
          .query(`
            INSERT INTO ${this.tablename} (
              activity_id, link_draft, document_type, source_object_type, 
              document_number, source_object_no, show_bp_documents, 
              previous_activity_location, created_by
            ) VALUES (
              @activity_id, @link_draft, @document_type, @source_object_type, 
              @document_number, @source_object_no, @show_bp_documents, 
              @previous_activity_location, @created_by
            )
          `);
      }
      
      return true;
    } catch (error) {
      console.error("Error in CrmActivityLinkedDoc:", error);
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
      throw new Error(`Error fetching CRM Activity Linked Documents: ${error.message}`);
    }
  }

  static async deleteByActivityId(activity_id, req) {
    try {
      const pool = await getConnection(req);
      await pool.request()
        .input('activity_id', sql.Int, activity_id)
        .query(`DELETE FROM ${this.tablename} WHERE activity_id = @activity_id`);
    } catch (error) {
      throw new Error(`Error deleting CRM Activity Linked Documents: ${error.message}`);
    }
  }
}

module.exports = CrmActivityLinkedDoc;