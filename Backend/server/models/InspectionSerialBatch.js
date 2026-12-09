const getConnection = require('../server');
const sql = require('mssql');

class SerialBatchDetail {
  static tablename = 'serial_batch_details';

  static async getByInspectionId(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`
          SELECT 
            id, inspection_id, 
            selected_value, serial_batch_no,
            balance_qty, inspection_qty, 
            accepted, rework, rejected, nc,
            accepted_qty, rejected_qty,
            rework_qty, nc_qty, remarks
          FROM ${this.tablename}
          WHERE inspection_id = @id
          ORDER BY id ASC
        `);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching serial/batch details: ${error.message}`);
    }
  }

  static async insertOrUpdateMultiple(inspection_id, records, userId, req, transaction) {
    let pool;
    try {
      pool = await getConnection(req);
      const results = [];

      for (const record of records) {
        const request = transaction ? new sql.Request(transaction) : pool.request();

        // Check if record exists
        const id = record.id || null;
        const checkResult = await request
          .input('id', sql.Int, id)
          .query(`SELECT id FROM ${this.tablename} WHERE id = @id`);

        const exists = checkResult.recordset.length > 0;

        // Prepare inputs
        const operationRequest = transaction ? new sql.Request(transaction) : pool.request();
        operationRequest
          .input('inspection_id', sql.Int, inspection_id)
          .input('selected_value', sql.NVarChar, record.selected_value || null)
          .input('serial_batch_no', sql.NVarChar, record.serial_batch_no || null)
          .input('balance_qty', sql.Float, record.balance_qty || 0)
          .input('inspection_qty', sql.Float, record.inspection_qty || 0)
          .input('accepted', sql.Bit, record.accepted || 0)
          .input('rework', sql.Bit, record.rework || 0)
          .input('rejected', sql.Bit, record.rejected || 0)
          .input('nc', sql.Bit, record.nc || 0)
          .input('accepted_qty', sql.Float, record.accepted_qty || 0)
          .input('rejected_qty', sql.Float, record.rejected_qty || 0)
          .input('rework_qty', sql.Float, record.rework_qty || 0)
          .input('nc_qty', sql.Float, record.nc_qty || 0)
          .input('remarks', sql.NVarChar, record.remarks || null)
          .input('created_by', sql.Int, userId);

        if (exists && id) {
          // Update existing record
          await operationRequest
            .input('id', sql.Int, id)
            .query(`
              UPDATE ${this.tablename}
              SET 
                selected_value = @selected_value,
                serial_batch_no = @serial_batch_no,
                balance_qty = @balance_qty,
                inspection_qty = @inspection_qty,
                accepted = @accepted,
                rework = @rework,
                rejected = @rejected,
                nc = @nc,
                accepted_qty = @accepted_qty,
                rejected_qty = @rejected_qty,
                rework_qty = @rework_qty,
                nc_qty = @nc_qty,
                remarks = @remarks,
                updated_by = @created_by
              WHERE id = @id
            `);
          results.push({ id, action: 'updated' });
        } else {
          // Insert new record
          const insertResult = await operationRequest.query(`
            INSERT INTO ${this.tablename} (
              inspection_id, selected_value, serial_batch_no,
              balance_qty, inspection_qty, accepted, rework,
              rejected, nc, accepted_qty, rejected_qty,
              rework_qty, nc_qty, remarks, created_by
            ) VALUES (
              @inspection_id, @selected_value, @serial_batch_no,
              @balance_qty, @inspection_qty, @accepted, @rework,
              @rejected, @nc, @accepted_qty, @rejected_qty,
              @rework_qty, @nc_qty, @remarks, @created_by
            );
            SELECT SCOPE_IDENTITY() AS new_id;
          `);
          const newId = insertResult.recordset[0].new_id;
          results.push({ id: newId, action: 'inserted' });
        }
      }

      return results.length > 0 ? results : true;
    } catch (error) {
      console.error("Error in serial/batch details operation:", {
        message: error.message,
        stack: error.stack,
        connectionState: pool?.connected
      });
      throw new Error(`Database operation failed: ${error.message}`);
    }
  }

  static async deleteByInspectionId(inspection_id, req, transaction) {
    try {
      const pool = await getConnection(req);
      const request = transaction ? new sql.Request(transaction) : pool.request();
      
      await request
        .input('inspection_id', sql.Int, inspection_id)
        .query(`DELETE FROM ${this.tablename} WHERE inspection_id = @inspection_id`);
      
      return true;
    } catch (error) {
      throw new Error(`Error deleting serial/batch details: ${error.message}`);
    }
  }
}

module.exports = SerialBatchDetail;