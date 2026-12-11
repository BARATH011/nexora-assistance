const getConnection = require('../server');
const sql = require('mssql');

class InwardInspectionResult {
  static tablename = 'inward_inspection_results';

  static async getByInspectionId(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('inspection_id', sql.Int, id)
        .query(`
          SELECT 
            id, inspection_id, unique_id, details, reason_code,
            reason_desc, disposition, quantity, supplier_code,
            supplier_name, oper_code, oper_name, dept, material_cost,
            processing_cost, inspection_cost, extra_cost, fine_amount,
            freight_cost, debitnote_rate, debitnote_value, notes
          FROM ${this.tablename}
          WHERE inspection_id = @inspection_id
        `);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching inward inspection results: ${error.message}`);
    }
  }

  static async insertOrUpdateMultiple(inspection_id, results, userId, req, transaction) {
    let pool;
    try {
      pool = await getConnection(req);
      const operationResults = [];

      for (const result of results) {
        const request = transaction ? new sql.Request(transaction) : pool.request();

        // Check if result exists
        const id = result.id || null;
        const checkResult = await request
          .input('id', sql.Int, id)
          .query(`SELECT id FROM ${this.tablename} WHERE id = @id`);

        const exists = checkResult.recordset.length > 0;

        // Prepare operation request
        const opRequest = transaction ? new sql.Request(transaction) : pool.request();
        
        opRequest
          .input('inspection_id', sql.Int, inspection_id)
          .input('unique_id', sql.NVarChar, result.unique_id || '')
          .input('details', sql.NVarChar, result.details || '')
          .input('reason_code', sql.NVarChar, result.reason_code || '')
          .input('reason_desc', sql.NVarChar, result.reason_desc || '')
          .input('disposition', sql.NVarChar, result.disposition || 'Rework')
          .input('quantity', sql.Float, result.quantity || 0)
          .input('supplier_code', sql.NVarChar, result.supplier_code || '')
          .input('supplier_name', sql.NVarChar, result.supplier_name || '')
          .input('oper_code', sql.NVarChar, result.oper_code || '')
          .input('oper_name', sql.NVarChar, result.oper_name || '')
          .input('dept', sql.NVarChar, result.dept || '')
          .input('material_cost', sql.Float, result.material_cost || 0)
          .input('processing_cost', sql.Float, result.processing_cost || 0)
          .input('inspection_cost', sql.Float, result.inspection_cost || 0)
          .input('extra_cost', sql.Float, result.extra_cost || 0)
          .input('fine_amount', sql.Float, result.fine_amount || 0)
          .input('freight_cost', sql.Float, result.freight_cost || 0)
          .input('debitnote_rate', sql.Float, result.debitnote_rate || 0)
          .input('debitnote_value', sql.Float, result.debitnote_value || 0)
          .input('notes', sql.NVarChar, result.notes || '')
          .input('created_by', sql.Int, userId);

        if (exists && id) {
          // Update existing result
          await opRequest
            .input('id', sql.Int, id)
            .query(`
              UPDATE ${this.tablename}
              SET 
                unique_id = @unique_id,
                details = @details,
                reason_code = @reason_code,
                reason_desc = @reason_desc,
                disposition = @disposition,
                quantity = @quantity,
                supplier_code = @supplier_code,
                supplier_name = @supplier_name,
                oper_code = @oper_code,
                oper_name = @oper_name,
                dept = @dept,
                material_cost = @material_cost,
                processing_cost = @processing_cost,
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
          operationResults.push({ id, action: 'updated' });
        } else {
          // Insert new result
          const insertResult = await opRequest.query(`
            INSERT INTO ${this.tablename} (
              inspection_id, unique_id, details, reason_code, reason_desc,
              disposition, quantity, supplier_code, supplier_name,
              oper_code, oper_name, dept, material_cost, processing_cost,
              inspection_cost, extra_cost, fine_amount, freight_cost,
              debitnote_rate, debitnote_value, notes, created_by
            ) VALUES (
              @inspection_id, @unique_id, @details, @reason_code, @reason_desc,
              @disposition, @quantity, @supplier_code, @supplier_name,
              @oper_code, @oper_name, @dept, @material_cost, @processing_cost,
              @inspection_cost, @extra_cost, @fine_amount, @freight_cost,
              @debitnote_rate, @debitnote_value, @notes, @created_by
            );
            SELECT SCOPE_IDENTITY() AS new_id;
          `);
          const newId = insertResult.recordset[0].new_id;
          operationResults.push({ id: newId, action: 'inserted' });
        }
      }

      return operationResults;
    } catch (error) {
      console.error("Error in inward inspection results operation:", error);
      throw new Error(`Database operation failed: ${error.message}`);
    }
  }
}

module.exports = InwardInspectionResult;