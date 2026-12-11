const getConnection = require('../server');
const sql = require('mssql');

class JobWorkBomItems {
  static tablename = 'job_work_order_bom';

  static async insertMultiple(order_id, bomItems, userId, req, transaction) {
    try {
      const pool = await getConnection(req);

      for (const item of bomItems) {
        if (item.selected) {
          let request = transaction ? new sql.Request(transaction) : pool.request();

          await request
            .input('order_id', sql.Int, order_id)
            .input('job_wo_id', sql.Int, order_id)
            .input('item_id', sql.NVarChar, item.item_id || null)
            .input('item_no', sql.NVarChar, item.item_no || null)
            .input('description', sql.NVarChar, item.description || null)
            .input('process_id', sql.NVarChar, item.process_id || null)
            .input('uom_group_id', sql.NVarChar, item.uom_group_id || null)
            .input('quantity', sql.Float, item.quantity || 0)
            .input('warehouse_id', sql.Int, item.warehouse_id || null)
            .input('remarks', sql.NVarChar, item.remarks || null)
            .input('created_by', sql.Int, userId)
            .query(`INSERT INTO ${this.tablename} (
              order_id, job_wo_id, item_id, item_no, description, process_id, uom_group_id,
              quantity, warehouse_id, remarks, created_by
            ) VALUES (
              @order_id, @job_wo_id, @item_id, @item_no, @description, @process_id, @uom_group_id,
              @quantity, @warehouse_id, @remarks, @created_by
            )`);
        }
      }
      return true;
    } catch (error) {
      throw new Error(`Error creating job work BOM items: ${error.message}`);
    }
  }

  static async getByOrderId(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`
        SELECT 
           id, order_id, job_wo_id, item_id, item_no, item_name,
          process_id, uom_code, quantity, warehouse_id, remarks
        FROM ${this.tablename}
        WHERE order_id = @id
      `);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching job work BOM items: ${error.message}`);
    }
  }



  static async insertOrUpdateMultiple(order_id, records, userId, req, transaction) {
    let pool;
    try {
      pool = await getConnection(req);
      const results = [];

      for (const record of records) {
        if (!record.item_id) continue; // Skip if no item_id

        // Create fresh request for each operation
        const request = transaction ? new sql.Request(transaction) : pool.request();

        // Check if record exists (using same transaction)
        const id = record.id || null;
        const checkResult = await request
          .input('id', sql.Int, id)
          .query(`SELECT id FROM ${this.tablename} WHERE id = @id`);

        const exists = checkResult.recordset.length > 0;

        // Prepare new request for insert/update
        const operationRequest = transaction ? new sql.Request(transaction) : pool.request();

        operationRequest
          .input('order_id', sql.Int, order_id)
          .input('job_wo_id', sql.Int, order_id)
          .input('item_id', sql.Int, record.item_id || null)
          .input('item_no', sql.NVarChar, record.item_no || null)
          .input('item_name', sql.NVarChar, record.item_name || null)
          .input('process_id', sql.Int, record.process_id || null)
          .input('uom_code', sql.Int, record.uom_code || null)
          .input('quantity', sql.Float, record.quantity || 0)
          .input('warehouse_id', sql.Int, record.warehouse_id || null)
          .input('remarks', sql.NVarChar, record.remarks || null)
          .input('created_by', sql.Int, userId)

        if (exists && id) {
          // Update existing record
          await operationRequest
            .input('id', sql.Int, id)
            .query(`
                        UPDATE ${this.tablename}
                        SET  order_id = @order_id, 
                        job_wo_id = @job_wo_id, 
                        item_id = @item_id,
                        item_no = @item_no, 
                        item_name = @item_name, 
                   
                        uom_code = @uom_code,
                        process_id = @process_id, 
                        quantity = @quantity,
                        warehouse_id = @warehouse_id, 
                        
                        remarks = @remarks, 
                        updated_by = @created_by
                        WHERE id = @id;
                    `);
          results.push({ id, action: 'updated' });
        } else {
          // Insert new record

          const insertResult = await operationRequest.query(`
                    INSERT INTO ${this.tablename} (
              order_id, job_wo_id, item_id, item_no, item_name, process_id, uom_code,
              quantity, warehouse_id, remarks, created_by
            ) VALUES (
              @order_id, @job_wo_id, @item_id, @item_no, @item_name, @process_id, @uom_code,
              @quantity, @warehouse_id, @remarks, @created_by
            );
                    SELECT SCOPE_IDENTITY() AS new_id;
                `);
          const newId = insertResult.recordset[0].new_id;
          results.push({ id: newId, action: 'inserted' });
        }
      }

      return results.length > 0 ? results : true;
    } catch (error) {
      console.error("❌ Detailed Error:", {
        message: error.message,
        stack: error.stack,
        connectionState: pool?.connected
      });
      throw new Error(`Database operation failed: ${error.message}`);
    }
  }
}

module.exports = JobWorkBomItems;