const getConnection = require('../server');
const sql = require('mssql');

class JobOrderOperations {
  static tablename = 'job_order_operations';

  static async getByOrderId(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`
          SELECT 
            id, order_id, item_id, process_id, process_name, sequence_no,
            work_place, work_center, sp_oper_code, sp_oper_name,
            machine_no, machine_description, setup_time, cycle_time,
            qty_per_hr, selected
          FROM ${this.tablename}
          WHERE order_id = @id
        `);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching job order operations: ${error.message}`);
    }
  }

 static async insertOrUpdateMultiple(order_id, records, userId, req, transaction) {
  let pool;
  try {
    pool = await getConnection(req);
    const results = [];
    console.log('Starting operations insert/update for order:', order_id); 

    for (const record of records) {
    
      if (!record.item_id || !record.selected) {
        console.log('Skipping operation - missing ID or not selected:', record); 
        continue;
      }

      const operationRequest = transaction ? new sql.Request(transaction) : pool.request();
      
      
      console.log('Processing operation:', {
        order_id,
        item_id: record.item_id,
        process_id: record.process_id,
        machine_no: record.machine_no
      });

      operationRequest
        .input('order_id', sql.Int, order_id)
        .input('item_id', sql.Int, record.item_id)
        .input('process_id', sql.Int, record.process_id)
        .input('process_name', sql.NVarChar, record.process_name || null)
        .input('sequence_no', sql.Int, record.sequence_no || null)
        .input('work_place', sql.NVarChar, record.work_place || null)
        .input('work_center', sql.NVarChar, record.work_center || null)
        .input('sp_oper_code', sql.NVarChar, record.sp_oper_code || null)
        .input('sp_oper_name', sql.NVarChar, record.sp_oper_name || null)
        .input('machine_no', sql.NVarChar, record.machine_no || null)
        .input('machine_description', sql.NVarChar, record.machine_description || null)
        .input('setup_time', sql.Float, parseFloat(record.setup_time) || 0)
        .input('cycle_time', sql.Float, parseFloat(record.cycle_time) || 0)
        .input('qty_per_hr', sql.Float, parseFloat(record.qty_per_hr) || 0)
        .input('created_by', sql.Int, userId);

   
      const insertResult = await operationRequest.query(`
        INSERT INTO ${this.tablename} (
          order_id, item_id, process_id, process_name, sequence_no,
          work_place, work_center, sp_oper_code, sp_oper_name,
          machine_no, machine_description, setup_time, cycle_time,
          qty_per_hr, created_by
        ) VALUES (
          @order_id, @item_id, @process_id, @process_name, @sequence_no,
          @work_place, @work_center, @sp_oper_code, @sp_oper_name,
          @machine_no, @machine_description, @setup_time, @cycle_time,
          @qty_per_hr, @created_by
        );
        SELECT SCOPE_IDENTITY() AS new_id;
      `);
      
      const newId = insertResult.recordset[0].new_id;
      results.push({ id: newId, action: 'inserted' });
      console.log('Successfully inserted operation ID:', newId); 
    }

    return results.length > 0 ? results : true;
  } catch (error) {
    console.error("❌ Detailed Error in JobOrderOperations:", {
      message: error.message,
      stack: error.stack,
      records: records,
      order_id: order_id
    });
    throw new Error(`Failed to process job order operations: ${error.message}`);
  }
}
}

module.exports = JobOrderOperations;