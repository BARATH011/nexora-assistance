const getConnection = require('../server');
const sql = require('mssql');

class JobOrderAmendmentItems {
  static tablename = 'job_order_amendment_items';

  static async getByOrderId(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`
          SELECT 
            id, order_id, item_id, item_no, part_no, part_description,
            uom_code, required_qty, remarks
          FROM ${this.tablename}
          WHERE order_id = @id
        `);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching job order amendment items: ${error.message}`);
    }
  }

  static async getBySelectedId(orderIds, jtype, req) {
    try {
      const pool = await getConnection(req);
      const request = pool.request();

      let query = `SELECT A.*
                  FROM ${this.tablename} as A, items as B 
                  WHERE A.item_id=B.id AND A.order_id IN (${orderIds.map((id, index) => '@id' + index).join(', ')})`;

      if (jtype == "receipt") {
        query += ` AND A.receipt_status = 1`;
      } else if (jtype == "delivery") {
        query += ` AND A.delivery_status = 1`;
      }

      orderIds.forEach((id, index) => {
        request.input('id' + index, sql.Int, id);
      });

      let result = await request.query(query);
      return result.recordset;
    } catch (err) {
      console.error('Error retrieving job order amendment items:', err);
      throw new Error('Error retrieving job order amendment items');
    }
  }

  static async insertOrUpdateMultiple(order_id, records, userId, req, transaction) {
    let pool;
    try {
      pool = await getConnection(req);
      const results = [];

      for (const record of records) {
        if (!record.id) continue;

        const request = transaction ? new sql.Request(transaction) : pool.request();
        const id = record.id || null;
        const checkResult = await request
          .input('id', sql.Int, id)
          .query(`SELECT id FROM ${this.tablename} WHERE id = @id`);

        const exists = checkResult.recordset.length > 0;
        const operationRequest = transaction ? new sql.Request(transaction) : pool.request();

        operationRequest
          .input('order_id', sql.Int, order_id)
          .input('item_id', sql.Int, record.id)
          .input('item_no', sql.NVarChar, record.item_no)
          .input('part_no', sql.NVarChar, record.part_no || null)
          .input('part_description', sql.NVarChar, record.part_description || null)
          .input('uom_code', sql.NVarChar, record.uom_code)
          .input('required_qty', sql.Float, record.required_qty || 0)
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
                item_no = @item_no,
                part_no = @part_no,
                part_description = @part_description,
                uom_code = @uom_code,
                required_qty = @required_qty,
                remarks = @remarks,
                updated_by = @created_by
              WHERE id = @id;
            `);
          results.push({ id, action: 'updated' });
        } else {
          const insertResult = await operationRequest.query(`
            INSERT INTO ${this.tablename} (
              order_id, item_id, item_no, part_no, part_description,
              uom_code, required_qty, remarks, created_by
            ) VALUES (
              @order_id, @item_id, @item_no, @part_no, @part_description,
              @uom_code, @required_qty, @remarks, @created_by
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

  static async getById(id, req) {
    try {
      const pool = await getConnection(req);
      let result = await pool.request()
        .input('id', sql.Int, id)
        .query(`SELECT * FROM ${this.tablename} WHERE id = @id`);
      return result.recordset[0];
    } catch (err) {
      console.error('Error fetching job order amendment item by ID:', err);
      throw new Error('Error fetching job order amendment item by ID');
    }
  }

  static async delete(id, req) {
    try {
      const pool = await getConnection(req);
      await pool.request()
        .input('id', sql.Int, id)
        .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
    } catch (error) {
      throw new Error(`Error deleting job order amendment items: ${error.message}`);
    }
  }
}

module.exports = JobOrderAmendmentItems;