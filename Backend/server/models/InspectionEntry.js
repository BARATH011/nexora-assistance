const getConnection = require('../server');
const sql = require('mssql');

class InspectionEntry {
  static tablename = 'inspection_entries';

  static async getByInspectionId(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('inspection_id', sql.Int, id)
        .query(`
          SELECT 
            id, inspection_id,
            sample_qty, produced_qty, pending_qty, inspection_qty,
            from_whs, rej_whs, inspection_status,
            FORMAT(inspection_date, 'yyyy-MM-dd') as inspection_date,
            inspection_start_time, inspection_end_time,
            acc_whs, accepted_qty, nc_whs, nc_qty,
            rework_whs, rework_qty, store_acceptance,
            FORMAT(store_accpt_date, 'yyyy-MM-dd') as store_accpt_date,
            received_by
          FROM ${this.tablename}
          WHERE inspection_id = @inspection_id
        `);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching inspection entries: ${error.message}`);
    }
  }

  static async insertOrUpdateMultiple(inspection_id, entries, userId, req, transaction) {
    let pool;
    try {
      pool = await getConnection(req);
      const results = [];

      for (const entry of entries) {
        const request = transaction ? new sql.Request(transaction) : pool.request();

        // Check if entry exists
        const id = entry.id || null;
        const checkResult = await request
          .input('id', sql.Int, id)
          .query(`SELECT id FROM ${this.tablename} WHERE id = @id`);

        const exists = checkResult.recordset.length > 0;

        // Prepare operation request
        const opRequest = transaction ? new sql.Request(transaction) : pool.request();
        
        opRequest
          .input('inspection_id', sql.Int, inspection_id)
          .input('sample_qty', sql.Float, entry.sample_qty || 0)
          .input('produced_qty', sql.Float, entry.produced_qty || 0)
          .input('pending_qty', sql.Float, entry.pending_qty || 0)
          .input('inspection_qty', sql.Float, entry.inspection_qty || 0)
          .input('from_whs', sql.NVarChar, entry.from_whs || '')
          .input('rej_whs', sql.NVarChar, entry.rej_whs || '')
          .input('inspection_status', sql.NVarChar, entry.inspection_status || '')
          .input('inspection_date', sql.Date, entry.inspection_date)
          .input('inspection_start_time', sql.NVarChar, entry.inspection_start_time || '')
          .input('inspection_end_time', sql.NVarChar, entry.inspection_end_time || '')
          .input('acc_whs', sql.NVarChar, entry.acc_whs || '')
          .input('accepted_qty', sql.Float, entry.accepted_qty || 0)
          .input('nc_whs', sql.NVarChar, entry.nc_whs || '')
          .input('nc_qty', sql.Float, entry.nc_qty || 0)
          .input('rework_whs', sql.NVarChar, entry.rework_whs || '')
          .input('rework_qty', sql.Float, entry.rework_qty || 0)
          .input('store_acceptance', sql.NVarChar, entry.store_acceptance || '')
          .input('store_accpt_date', sql.Date, entry.store_accpt_date || null)
          .input('received_by', sql.NVarChar, entry.received_by || '')
          .input('created_by', sql.Int, userId);

        if (exists && id) {
          // Update existing entry
          await opRequest
            .input('id', sql.Int, id)
            .query(`
              UPDATE ${this.tablename}
              SET 
                sample_qty = @sample_qty,
                produced_qty = @produced_qty,
                pending_qty = @pending_qty,
                inspection_qty = @inspection_qty,
                from_whs = @from_whs,
                rej_whs = @rej_whs,
                inspection_status = @inspection_status,
                inspection_date = @inspection_date,
                inspection_start_time = @inspection_start_time,
                inspection_end_time = @inspection_end_time,
                acc_whs = @acc_whs,
                accepted_qty = @accepted_qty,
                nc_whs = @nc_whs,
                nc_qty = @nc_qty,
                rework_whs = @rework_whs,
                rework_qty = @rework_qty,
                store_acceptance = @store_acceptance,
                store_accpt_date = @store_accpt_date,
                received_by = @received_by,
                updated_by = @created_by,
                updated_at = GETDATE()
              WHERE id = @id
            `);
          results.push({ id, action: 'updated' });
        } else {
          // Insert new entry
          const insertResult = await opRequest.query(`
            INSERT INTO ${this.tablename} (
              inspection_id, sample_qty, produced_qty, pending_qty, inspection_qty,
              from_whs, rej_whs, inspection_status, inspection_date, inspection_start_time,
              inspection_end_time, acc_whs, accepted_qty, nc_whs, nc_qty,
              rework_whs, rework_qty, store_acceptance, store_accpt_date, received_by,
              created_by
            ) VALUES (
              @inspection_id, @sample_qty, @produced_qty, @pending_qty, @inspection_qty,
              @from_whs, @rej_whs, @inspection_status, @inspection_date, @inspection_start_time,
              @inspection_end_time, @acc_whs, @accepted_qty, @nc_whs, @nc_qty,
              @rework_whs, @rework_qty, @store_acceptance, @store_accpt_date, @received_by,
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
      console.error("Error in inspection entries operation:", error);
      throw new Error(`Database operation failed: ${error.message}`);
    }
  }
}

module.exports = InspectionEntry;
