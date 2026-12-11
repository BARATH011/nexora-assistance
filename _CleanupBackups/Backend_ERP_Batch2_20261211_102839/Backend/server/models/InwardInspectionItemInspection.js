
const getConnection = require('../server');
const sql = require('mssql');

class InwardInspectionItemInspection {
  static tablename = 'inward_inspection_item_inspections';

  static async getByInspectionId(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('inspection_id', sql.Int, id)
        .query(`
          SELECT 
            id, inspection_id, unique_id, reason_code, reason_desc,
            batch_no, roll_no, mtr_position, risk_level, notes
          FROM ${this.tablename}
          WHERE inspection_id = @inspection_id
        `);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching inward inspection item inspections: ${error.message}`);
    }
  }

  static async insertOrUpdateMultiple(inspection_id, itemInspections, userId, req, transaction) {
    let pool;
    try {
      pool = await getConnection(req);
      const results = [];

      for (const itemInspection of itemInspections) {
        const request = transaction ? new sql.Request(transaction) : pool.request();

        // Check if itemInspection exists
        const id = itemInspection.id || null;
        const checkResult = await request
          .input('id', sql.Int, id)
          .query(`SELECT id FROM ${this.tablename} WHERE id = @id`);

        const exists = checkResult.recordset.length > 0;

        // Prepare operation request
        const opRequest = transaction ? new sql.Request(transaction) : pool.request();
        
        opRequest
          .input('inspection_id', sql.Int, inspection_id)
          .input('unique_id', sql.NVarChar, itemInspection.unique_id || '')
          .input('reason_code', sql.NVarChar, itemInspection.reason_code || '')
          .input('reason_desc', sql.NVarChar, itemInspection.reason_desc || '')
          .input('batch_no', sql.NVarChar, itemInspection.batch_no || '')
          .input('roll_no', sql.NVarChar, itemInspection.roll_no || '')
          .input('mtr_position', sql.NVarChar, itemInspection.mtr_position || '')
          .input('risk_level', sql.NVarChar, itemInspection.risk_level || 'Low')
          .input('notes', sql.NVarChar, itemInspection.notes || '')
          .input('created_by', sql.Int, userId);

        if (exists && id) {
          // Update existing itemInspection
          await opRequest
            .input('id', sql.Int, id)
            .query(`
              UPDATE ${this.tablename}
              SET 
                unique_id = @unique_id,
                reason_code = @reason_code,
                reason_desc = @reason_desc,
                batch_no = @batch_no,
                roll_no = @roll_no,
                mtr_position = @mtr_position,
                risk_level = @risk_level,
                notes = @notes,
                updated_by = @created_by,
                updated_at = GETDATE()
              WHERE id = @id
            `);
          results.push({ id, action: 'updated' });
        } else {
          // Insert new itemInspection
          const insertResult = await opRequest.query(`
            INSERT INTO ${this.tablename} (
              inspection_id, unique_id, reason_code, reason_desc,
              batch_no, roll_no, mtr_position, risk_level, notes,
              created_by
            ) VALUES (
              @inspection_id, @unique_id, @reason_code, @reason_desc,
              @batch_no, @roll_no, @mtr_position, @risk_level, @notes,
              @created_by
            );
            SELECT SCOPE_IDENTITY() AS new_id;
          `);
          const newId = insertResult.recordset[0].new_id;
          results.push({ id: newId, action: 'inserted' });
        }
      }

      return results;
    } catch (error) {
      console.error("Error in inward inspection item inspections operation:", error);
      throw new Error(`Database operation failed: ${error.message}`);
    }
  }
}

module.exports = InwardInspectionItemInspection;
