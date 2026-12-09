const getConnection = require('../server');
const sql = require('mssql');

class InwardInspectionSerialBatch {
  static tablename = 'inward_inspection_serial_batch';

  static async getByInspectionId(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('inspection_id', sql.Int, id)
        .query(`
          SELECT 
            id, inspection_id, unique_id, selected, item_code, item_name,
            system_serial, serial_batch_no, 
            FORMAT(mfg_date, 'yyyy-MM-dd') as mfg_date,
            FORMAT(expiration_date, 'yyyy-MM-dd') as expiration_date,
            item_spec, combo, design, balance_qty, receipt_qty,
            excess_qty, accepted_qty, rejected_qty, rework_qty,
            in_house_rework_qty, nc_qty, weight, points, risk_level,
            status, notes, wo_no
          FROM ${this.tablename}
          WHERE inspection_id = @inspection_id
        `);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching inward inspection serial/batch details: ${error.message}`);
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

        // Prepare operation request
        const opRequest = transaction ? new sql.Request(transaction) : pool.request();
        
        opRequest
          .input('inspection_id', sql.Int, inspection_id)
          .input('unique_id', sql.NVarChar, record.unique_id || '')
          .input('selected', sql.Bit, record.selected || 0)
          .input('item_code', sql.NVarChar, record.item_code || '')
          .input('item_name', sql.NVarChar, record.item_name || '')
          .input('system_serial', sql.NVarChar, record.system_serial || '')
          .input('serial_batch_no', sql.NVarChar, record.serial_batch_no || '')
          .input('mfg_date', sql.Date, record.mfg_date || null)
          .input('expiration_date', sql.Date, record.expiration_date || null)
          .input('item_spec', sql.NVarChar, record.item_spec || '')
          .input('combo', sql.NVarChar, record.combo || '')
          .input('design', sql.NVarChar, record.design || '')
          .input('balance_qty', sql.Float, record.balance_qty || 0)
          .input('receipt_qty', sql.Float, record.receipt_qty || 0)
          .input('excess_qty', sql.Float, record.excess_qty || 0)
          .input('accepted_qty', sql.Float, record.accepted_qty || 0)
          .input('rejected_qty', sql.Float, record.rejected_qty || 0)
          .input('rework_qty', sql.Float, record.rework_qty || 0)
          .input('in_house_rework_qty', sql.Float, record.in_house_rework_qty || 0)
          .input('nc_qty', sql.Float, record.nc_qty || 0)
          .input('weight', sql.Float, record.weight || 0)
          .input('points', sql.Float, record.points || 0)
          .input('risk_level', sql.NVarChar, record.risk_level || 'Low')
          .input('status', sql.NVarChar, record.status || 'Pending')
          .input('notes', sql.NVarChar, record.notes || '')
          .input('wo_no', sql.NVarChar, record.wo_no || '')
          .input('created_by', sql.Int, userId);

        if (exists && id) {
          // Update existing record
          await opRequest
            .input('id', sql.Int, id)
            .query(`
              UPDATE ${this.tablename}
              SET 
                unique_id = @unique_id,
                selected = @selected,
                item_code = @item_code,
                item_name = @item_name,
                system_serial = @system_serial,
                serial_batch_no = @serial_batch_no,
                mfg_date = @mfg_date,
                expiration_date = @expiration_date,
                item_spec = @item_spec,
                combo = @combo,
                design = @design,
                balance_qty = @balance_qty,
                receipt_qty = @receipt_qty,
                excess_qty = @excess_qty,
                accepted_qty = @accepted_qty,
                rejected_qty = @rejected_qty,
                rework_qty = @rework_qty,
                in_house_rework_qty = @in_house_rework_qty,
                nc_qty = @nc_qty,
                weight = @weight,
                points = @points,
                risk_level = @risk_level,
                status = @status,
                notes = @notes,
                wo_no = @wo_no,
                updated_by = @created_by,
                updated_at = GETDATE()
              WHERE id = @id
            `);
          results.push({ id, action: 'updated' });
        } else {
          // Insert new record
          const insertResult = await opRequest.query(`
            INSERT INTO ${this.tablename} (
              inspection_id, unique_id, selected, item_code, item_name,
              system_serial, serial_batch_no, mfg_date, expiration_date,
              item_spec, combo, design, balance_qty, receipt_qty,
              excess_qty, accepted_qty, rejected_qty, rework_qty,
              in_house_rework_qty, nc_qty, weight, points, risk_level,
              status, notes, wo_no, created_by
            ) VALUES (
              @inspection_id, @unique_id, @selected, @item_code, @item_name,
              @system_serial, @serial_batch_no, @mfg_date, @expiration_date,
              @item_spec, @combo, @design, @balance_qty, @receipt_qty,
              @excess_qty, @accepted_qty, @rejected_qty, @rework_qty,
              @in_house_rework_qty, @nc_qty, @weight, @points, @risk_level,
              @status, @notes, @wo_no, @created_by
            );
            SELECT SCOPE_IDENTITY() AS new_id;
          `);
          const newId = insertResult.recordset[0].new_id;
          results.push({ id: newId, action: 'inserted' });
        }
      }

      return results;
    } catch (error) {
      console.error("Error in inward inspection serial/batch operation:", error);
      throw new Error(`Database operation failed: ${error.message}`);
    }
  }
}

module.exports = InwardInspectionSerialBatch;