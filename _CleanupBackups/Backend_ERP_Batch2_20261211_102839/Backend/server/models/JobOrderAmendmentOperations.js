const getConnection = require('../server');
const sql = require('mssql');

class JobOrderAmendmentOperations {
  static tablename = 'job_order_amendment_operations';

  static async getByOrderId(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`
          SELECT 
            id, order_id, item_id, process_id, process_name, sequence_no,
            work_place, work_center, sp_oper_code, sp_oper_name,
            machine_no, machine_description, setup_time, cycle_time, qty_per_hr
          FROM ${this.tablename}
          WHERE order_id = @id
          ORDER BY sequence_no
        `);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching job order amendment operations: ${error.message}`);
    }
  }

  static async insertOrUpdateMultiple(order_id, records, userId, req, transaction) {
    let pool;
    try {
      pool = await getConnection(req);
      const results = [];

      for (const record of records) {
        if (!record.process_id) continue;

        const request = transaction ? new sql.Request(transaction) : pool.request();
        const id = record.id || null;
        const checkResult = await request
          .input('id', sql.Int, id)
          .query(`SELECT id FROM ${this.tablename} WHERE id = @id`);

        const exists = checkResult.recordset.length > 0;
        const operationRequest = transaction ? new sql.Request(transaction) : pool.request();

        operationRequest
          .input('order_id', sql.Int, order_id)
          .input('item_id', sql.Int, record.item_id)
          .input('process_id', sql.Int, record.process_id)
          .input('process_name', sql.NVarChar, record.process_name || null)
          .input('sequence_no', sql.Int, record.sequence_no || 0)
          .input('work_place', sql.NVarChar, record.work_place || null)
          .input('work_center', sql.NVarChar, record.work_center || null)
          .input('sp_oper_code', sql.NVarChar, record.sp_oper_code || null)
          .input('sp_oper_name', sql.NVarChar, record.sp_oper_name || null)
          .input('machine_no', sql.NVarChar, record.machine_no || null)
          .input('machine_description', sql.NVarChar, record.machine_description || null)
          .input('setup_time', sql.Float, record.setup_time || 0)
          .input('cycle_time', sql.Float, record.cycle_time || 0)
          .input('qty_per_hr', sql.Float, record.qty_per_hr || 0)
          .input('created_by', sql.Int, userId || 1);

        if (exists && id) {
          await operationRequest
            .input('id', sql.Int, id)
            .query(`
              UPDATE ${this.tablename}
              SET 
                order_id = @order_id,
                item_id = @item_id,
                process_id = @process_id,
                process_name = @process_name,
                sequence_no = @sequence_no,
                work_place = @work_place,
                work_center = @work_center,
                sp_oper_code = @sp_oper_code,
                sp_oper_name = @sp_oper_name,
                machine_no = @machine_no,
                machine_description = @machine_description,
                setup_time = @setup_time,
                cycle_time = @cycle_time,
                qty_per_hr = @qty_per_hr,
                updated_by = @created_by
              WHERE id = @id;
            `);
          results.push({ id, action: 'updated' });
        } else {
          const insertResult = await operationRequest.query(`
            INSERT INTO ${this.tablename} (
              order_id, item_id, process_id, process_name, sequence_no,
              work_place, work_center, sp_oper_code, sp_oper_name,
              machine_no, machine_description, setup_time, cycle_time, qty_per_hr, created_by
            ) VALUES (
              @order_id, @item_id, @process_id, @process_name, @sequence_no,
              @work_place, @work_center, @sp_oper_code, @sp_oper_name,
              @machine_no, @machine_description, @setup_time, @cycle_time, @qty_per_hr, @created_by
            )
            SELECT SCOPE_IDENTITY() AS new_id;
          `);
          const newId = insertResult.recordset[0].new_id;
          results.push({ id: newId, action: 'inserted' });
        }
      }

      return results.length > 0 ? results : true;
    } catch (error) {
      console.error("Error in insertOrUpdateMultiple:", {
        message: error.message,
        stack: error.stack,
        connectionState: pool?.connected
      });
      throw new Error(`Database operation failed: ${error.message}`);
    }
  }
}

module.exports = JobOrderAmendmentOperations;