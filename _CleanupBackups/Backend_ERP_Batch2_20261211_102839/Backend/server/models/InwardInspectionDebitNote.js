const getConnection = require('../server');
const sql = require('mssql');

class InwardInspectionDebitNote {
  static tablename = 'inward_inspection_debit_notes';

  static async getByInspectionId(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('inspection_id', sql.Int, id)
        .query(`
          SELECT 
            id, inspection_id, oper_code, oper_name, sequence,
            material_cost, process_cost, inspection_cost, extra_cost,
            fine_amount, freight_cost, debitnote_rate, debitnote_value,
            notes
          FROM ${this.tablename}
          WHERE inspection_id = @inspection_id
        `);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching inward inspection debit notes: ${error.message}`);
    }
  }

  static async insertOrUpdateMultiple(inspection_id, debitNotes, userId, req, transaction) {
    let pool;
    try {
      pool = await getConnection(req);
      const results = [];

      for (const debitNote of debitNotes) {
        const request = transaction ? new sql.Request(transaction) : pool.request();

        // Check if debitNote exists
        const id = debitNote.id || null;
        const checkResult = await request
          .input('id', sql.Int, id)
          .query(`SELECT id FROM ${this.tablename} WHERE id = @id`);

        const exists = checkResult.recordset.length > 0;

        // Prepare operation request
        const opRequest = transaction ? new sql.Request(transaction) : pool.request();
        
        opRequest
          .input('inspection_id', sql.Int, inspection_id)
          .input('oper_code', sql.NVarChar, debitNote.oper_code || '')
          .input('oper_name', sql.NVarChar, debitNote.oper_name || '')
          .input('sequence', sql.Int, debitNote.sequence || 0)
          .input('material_cost', sql.Float, debitNote.material_cost || 0)
          .input('process_cost', sql.Float, debitNote.process_cost || 0)
          .input('inspection_cost', sql.Float, debitNote.inspection_cost || 0)
          .input('extra_cost', sql.Float, debitNote.extra_cost || 0)
          .input('fine_amount', sql.Float, debitNote.fine_amount || 0)
          .input('freight_cost', sql.Float, debitNote.freight_cost || 0)
          .input('debitnote_rate', sql.Float, debitNote.debitnote_rate || 0)
          .input('debitnote_value', sql.Float, debitNote.debitnote_value || 0)
          .input('notes', sql.NVarChar, debitNote.notes || '')
          .input('created_by', sql.Int, userId);

        if (exists && id) {
          // Update existing debitNote
          await opRequest
            .input('id', sql.Int, id)
            .query(`
              UPDATE ${this.tablename}
              SET 
                oper_code = @oper_code,
                oper_name = @oper_name,
                sequence = @sequence,
                material_cost = @material_cost,
                process_cost = @process_cost,
                inspection_cost = @inspection_cost,
                extra_cost = @extra_cost,
                fine_amount = @fine_amount,
                freight_cost = @freight_cost,
                debitnote_rate = @debitnote_rate,
                debitnote_value = @debitnote_value,
                notes = @notes,
                updated_by = @created_by,
                updated_at = GETDATE()
              WHERE id = @id
            `);
          results.push({ id, action: 'updated' });
        } else {
          // Insert new debitNote
          const insertResult = await opRequest.query(`
            INSERT INTO ${this.tablename} (
              inspection_id, oper_code, oper_name, sequence,
              material_cost, process_cost, inspection_cost, extra_cost,
              fine_amount, freight_cost, debitnote_rate, debitnote_value,
              notes, created_by
            ) VALUES (
              @inspection_id, @oper_code, @oper_name, @sequence,
              @material_cost, @process_cost, @inspection_cost, @extra_cost,
              @fine_amount, @freight_cost, @debitnote_rate, @debitnote_value,
              @notes, @created_by
            );
            SELECT SCOPE_IDENTITY() AS new_id;
          `);
          const newId = insertResult.recordset[0].new_id;
          results.push({ id: newId, action: 'inserted' });
        }
      }

      return results;
    } catch (error) {
      console.error("Error in inward inspection debit notes operation:", error);
      throw new Error(`Database operation failed: ${error.message}`);
    }
  }
}

module.exports = InwardInspectionDebitNote;
