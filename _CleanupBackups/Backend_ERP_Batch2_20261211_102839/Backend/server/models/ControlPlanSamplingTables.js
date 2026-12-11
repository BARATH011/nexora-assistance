const getConnection = require('../server');
const sql = require('mssql');

class ControlPlanSamplingTables {
  static tablename = 'control_plan_sampling_tables';

  static async getByControlPlanId(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`
        SELECT 
          id, control_plan_id, lot_size_from, lot_size_to,
          sample_quantity, rejection_name, notes
        FROM ${this.tablename}
        WHERE control_plan_id = @id
      `);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching control plan sampling tables: ${error.message}`);
    }
  }

  static async insertOrUpdateMultiple(control_plan_id, records, userId, req, transaction) {
    let pool;
    try {
      pool = await getConnection(req);
      const results = [];

      for (const record of records) {
        const request = transaction ? new sql.Request(transaction) : pool.request();
        const id = record.id || null;
        const checkResult = await request
          .input('id', sql.Int, id)
          .query(`SELECT id FROM ${this.tablename} WHERE id = @id`);

        const exists = checkResult.recordset.length > 0;
        const operationRequest = transaction ? new sql.Request(transaction) : pool.request();

        operationRequest
          .input('control_plan_id', sql.Int, control_plan_id)
          .input('lot_size_from', sql.Int, record.lot_size_from || 0)
          .input('lot_size_to', sql.Int, record.lot_size_to || 0)
          .input('sample_quantity', sql.Int, record.sample_quantity || 0)
          .input('rejection_name', sql.NVarChar, record.rejection_name || null)
          .input('notes', sql.NVarChar, record.notes || null)
          .input('created_by', sql.Int, userId || 1);

        if (exists && id) {
          await operationRequest
            .input('id', sql.Int, id)
            .query(`
              UPDATE ${this.tablename}
              SET 
                control_plan_id = @control_plan_id,
                lot_size_from = @lot_size_from,
                lot_size_to = @lot_size_to,
                sample_quantity = @sample_quantity,
                rejection_name = @rejection_name,
                notes = @notes,
                updated_by = @created_by
              WHERE id = @id;
            `);
          results.push({ id, action: 'updated' });
        } else {
          const insertResult = await operationRequest.query(`
            INSERT INTO ${this.tablename} (
              control_plan_id, lot_size_from, lot_size_to,
              sample_quantity, rejection_name, notes, created_by
            ) VALUES (
              @control_plan_id, @lot_size_from, @lot_size_to,
              @sample_quantity, @rejection_name, @notes, @created_by
            )
            SELECT SCOPE_IDENTITY() AS new_id;
          `);
          const newId = insertResult.recordset[0].new_id;
          results.push({ id: newId, action: 'inserted' });
        }
      }

      return results.length > 0 ? results : true;
    } catch (error) {
      console.error("Error in ControlPlanSamplingTables.insertOrUpdateMultiple:", error);
      throw new Error(`Database operation failed: ${error.message}`);
    }
  }
}

module.exports = ControlPlanSamplingTables;