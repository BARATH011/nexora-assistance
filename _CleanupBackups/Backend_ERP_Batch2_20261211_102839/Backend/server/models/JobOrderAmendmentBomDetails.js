const getConnection = require('../server');
const sql = require('mssql');

class JobOrderAmendmentBomDetails {
  static tablename = 'job_order_amendment_bom_details';

  static async getByOrderId(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`
          SELECT 
            id, order_id, item_id, process_id, item_no, description,
            uom_group_id, quantity, warehouse_id, issue_method,
            last_purchase_price, remarks
          FROM ${this.tablename}
          WHERE order_id = @id
        `);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching job order amendment BOM details: ${error.message}`);
    }
  }

  static async insertOrUpdateMultiple(order_id, records, userId, req, transaction) {
    let pool;
    try {
      pool = await getConnection(req);
      const results = [];

      for (const record of records) {
        if (!record.item_id) continue;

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
          .input('process_id', sql.Int, record.process_id || null)
          .input('item_no', sql.NVarChar, record.item_no || null)
          .input('description', sql.NVarChar, record.description || null)
          .input('uom_group_id', sql.NVarChar, record.uom_group_id || null)
          .input('quantity', sql.Float, record.quantity || 0)
          .input('warehouse_id', sql.Int, record.warehouse_id || null)
          .input('issue_method', sql.NVarChar, record.issue_method || null)
          .input('last_purchase_price', sql.Float, record.last_purchase_price || 0)
          .input('remarks', sql.NVarChar, record.remarks || null)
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
                item_no = @item_no,
                description = @description,
                uom_group_id = @uom_group_id,
                quantity = @quantity,
                warehouse_id = @warehouse_id,
                issue_method = @issue_method,
                last_purchase_price = @last_purchase_price,
                remarks = @remarks,
                updated_by = @created_by
              WHERE id = @id;
            `);
          results.push({ id, action: 'updated' });
        } else {
          const insertResult = await operationRequest.query(`
            INSERT INTO ${this.tablename} (
              order_id, item_id, process_id, item_no, description,
              uom_group_id, quantity, warehouse_id, issue_method,
              last_purchase_price, remarks, created_by
            ) VALUES (
              @order_id, @item_id, @process_id, @item_no, @description,
              @uom_group_id, @quantity, @warehouse_id, @issue_method,
              @last_purchase_price, @remarks, @created_by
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

module.exports = JobOrderAmendmentBomDetails;