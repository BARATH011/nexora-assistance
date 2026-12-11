const getConnection = require('../server');
const sql = require('mssql');

class JobWorkDeliveryItems {
  static tablename = 'job_work_delivery_items';


  static async getByOrderId(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`
        SELECT 
          id, delivery_id, item_id, item_no, item_name, sac_code,
          work_description, uom_code, job_work_rate, base_amount,
          discount_amount, price_after_discount, tax_code,
          tax_amount, total_amount, remarks, quantity
        FROM ${this.tablename}
        WHERE delivery_id = @id
      `);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching job work order items: ${error.message}`);
    }
  }


  static async getBySelectedId(orderIds, req) {
    try {
      const pool = await getConnection(req);
      const request = pool.request();

      // Construct the query string with parameterized inputs
      let query = `SELECT  A.*
            FROM ${this.tablename} as A, 
            items as B 
            WHERE A.item_id=B.id AND A.status = 1 and A.order_id IN (${orderIds.map((id, index) => '@id' + index).join(', ')})`;

      // Bind the parameters dynamically
      orderIds.forEach((id, index) => {
        request.input('id' + index, sql.Int, id);
      });

      // Execute the query
      let result = await request.query(query);

      return result.recordset;
    } catch (err) {
      console.error('Error retrieving purchase order items:', err);
      throw new Error('Error retrieving purchase order items');
    }
  }

  static async insertOrUpdateMultiple(order_id, records, userId, req, transaction) {
    let pool;
    try {
      pool = await getConnection(req);
      const results = [];
      console.log("record.quantity :", records)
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
        console.log("record.quantity :", record.quantity)
        // Prepare new request for insert/update
        const operationRequest = transaction ? new sql.Request(transaction) : pool.request();

        operationRequest
          .input('delivery_id', sql.Int, order_id)
          //.input('job_wo_id', sql.Int, order_id)
          .input('item_id', sql.Int, record.item_id)
          .input('item_no', sql.NVarChar, record.item_no)
          .input('item_name', sql.NVarChar, record.item_name || null)
          .input('sac_code', sql.NVarChar, record.sac_code || null)
          .input('work_description', sql.NVarChar, record.work_description || null)
          .input('uom_code', sql.NVarChar, record.uom_code != null ? String(record.uom_code) : null)
          .input('job_work_rate', sql.Float, record.job_work_rate || 0)
          .input('quantity', sql.Float, record.quantity || 0)
          .input('base_amount', sql.Float, record.base_amount || 0)
          .input('discount_amount', sql.Float, record.discount_amount || 0)
          .input('price_after_discount', sql.Float, record.price_after_discount || 0)
          .input('tax_code', sql.NVarChar, record.tax_code || null)
          .input('tax_amount', sql.Float, record.tax_amount || 0)
          .input('total_amount', sql.Float, record.total_amount || 0)
          .input('remarks', sql.NVarChar, record.remarks || null)
          .input('created_by', sql.Int, userId || 1)
          .input('base_type', sql.NVarChar, record.base_type || null)
          .input('base_id', sql.Int, record.base_id || null)
          .input('base_line_id', sql.Int, record.base_line_id || null);
        if (exists && id) {
          // Update existing record
          await operationRequest
            .input('id', sql.Int, id)
            .query(`
                        UPDATE ${this.tablename}
                        SET  delivery_id = @delivery_id, 
                        
                        item_id = @item_id,
                        item_no = @item_no, 
                        item_name = @item_name, 
                        sac_code = @sac_code, 
                        work_description = @work_description, 
                        uom_code = @uom_code,
                        job_work_rate = @job_work_rate, 
                        quantity = @quantity,
                        base_amount = @base_amount, 
                        discount_amount = @discount_amount, 
                        price_after_discount = @price_after_discount, 
                        tax_code = @tax_code,
                        tax_amount = @tax_amount, 
                        total_amount = @total_amount, 
                        remarks = @remarks, 
                        base_type = @base_type,
                        base_id = @base_id,
                        base_line_id = @base_line_id,
                        created_by = @created_by
                        WHERE id = @id;
                    `);
          results.push({ id, action: 'updated' });
        } else {
          // Insert new record
          const insertResult = await operationRequest.query(`
                    INSERT INTO ${this.tablename} (
              delivery_id, item_id, item_no, item_name, sac_code, work_description, uom_code,
              job_work_rate, base_amount, discount_amount, price_after_discount, tax_code,
              tax_amount, total_amount, remarks, created_by, quantity, base_type, base_id, base_line_id
            ) VALUES (
              @delivery_id, @item_id, @item_no, @item_name, @sac_code, @work_description, @uom_code,
              @job_work_rate, @base_amount, @discount_amount, @price_after_discount, @tax_code,
              @tax_amount, @total_amount, @remarks, @created_by, @quantity, @base_type, @base_id, @base_line_id
            )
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

  static async getById(id, req) {
    try {
      const pool = await getConnection(req);
      let result = await pool.request()
        .input('id', sql.Int, id)
        .query(`SELECT * FROM ${this.tablename} WHERE id = @id`);
      return result.recordset[0];
    } catch (err) {
      console.error('Error fetching purchase order item by ID:', err);
      throw new Error('Error fetching purchase order item by ID');
    }
  }


  static async delete(id, req) {
    try {
      const pool = await getConnection(req);
      await pool.request()
        .input('id', sql.Int, id)
        .query(`DELETE FROM  ${this.tablename} WHERE id = @id`);
    } catch (error) {
      throw new Error(`Error deleting purchase enquiry items: ${error.message}`);
    }
  }
}

module.exports = JobWorkDeliveryItems;