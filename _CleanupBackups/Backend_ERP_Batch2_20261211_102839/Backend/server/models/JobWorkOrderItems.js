const getConnection = require('../server');
const sql = require('mssql');

class JobWorkOrderItems {
  static tablename = 'job_work_order_items';



  static async getByOrderId(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`
        SELECT 
          id, order_id, job_wo_id, item_id, item_no, item_name, sac_code,
          work_description, uom_code, job_rate, base_amount,
          discount_amount, price_after_discount, tax_code,
          tax_amount, total_amount, remarks, quantity, receipt_remaining_qty, receipt_status
        FROM ${this.tablename}
        WHERE order_id = @id
      `);
      const jobworkorderData = result.recordset;

      // Get items for each quote using Promise.all
      await Promise.all(jobworkorderData.map(async (jworder) => {
        const requestItems = pool.request(); // Create new request for each query
        const query1 = ` SELECT 
          id, order_id, job_wo_id, item_id, item_no, item_name,
          process_id, uom_code, quantity, warehouse_id, remarks
        FROM job_work_order_bom
        WHERE order_id = @order_id AND process_id = @process_id`;

        requestItems.input('order_id', sql.Int, jworder.order_id);
        requestItems.input('process_id', sql.Int, jworder.item_id);
        console.log(query1);
        let result1 = await requestItems.query(query1);
        let bom_items = result1.recordset;

        jworder.bom_details = bom_items; // Add items to each quote object

      }));
      return jobworkorderData;
    } catch (error) {
      throw new Error(`Error fetching job work order items: ${error.message}`);
    }
  }


  static async getBySelectedId(orderIds, jtype, req) {
    try {
      const pool = await getConnection(req);
      const request = pool.request();

      // Construct the query string with parameterized inputs
      let query = `SELECT  A.*
            FROM ${this.tablename} as A, 
            items as B 
            WHERE A.item_id=B.id  and A.order_id IN (${orderIds.map((id, index) => '@id' + index).join(', ')})`;

      if (jtype == "receipt") {
        query += `AND A.receipt_status = 1`;
      }
      else if (jtype == "delivery") {
        query += `AND A.delivery_status = 1`;
      }
      // Bind the parameters dynamically
      orderIds.forEach((id, index) => {
        request.input('id' + index, sql.Int, id);
      });

      // Execute the query
      let result = await request.query(query);

      return result.recordset;
    } catch (err) {
      console.error('Error retrieving job work order items:', err);
      throw new Error('Error retrieving job work order items');
    }
  }



  static async insertOrUpdateMultiple(order_id, records, userId, req, transaction) {
    let pool;
    try {
      pool = await getConnection(req);
      const results = [];

        // 🔹 helper to sanitize strings
    const safeString = (val) =>
      typeof val === "string" ? val : (val != null ? String(val) : null);
    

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
          .input('item_id', sql.Int, record.item_id)
          .input('item_no', sql.NVarChar, record.item_no)
          .input('item_name', sql.NVarChar, record.item_name || null)
          .input('sac_code', sql.Int, record.sac_code != null && record.sac_code !== '' ? parseInt(record.sac_code) : null)

          .input('work_description', sql.NVarChar, record.work_description || null)
          .input('uom_code', sql.NVarChar, record.uom_code != null ? String(record.uom_code) : null)
          .input('job_rate', sql.Float, record.job_rate || 0)
          .input('quantity', sql.Float, record.quantity || 0)
          .input('base_amount', sql.Float, record.base_amount || 0)
          .input('discount_amount', sql.Float, record.discount_amount || 0)
          .input('price_after_discount', sql.Float, record.price_after_discount || 0)
          .input('tax_code', sql.NVarChar, record.tax_code || null)
          .input('tax_amount', sql.Float, record.tax_amount || 0)
          .input('total_amount', sql.Float, record.total_amount || 0)
                  .input("remarks", sql.NVarChar, safeString(record.remarks)) // ✅ FIXED
          .input('receipt_remaining_qty', sql.Float, record.quantity || null)
          // .input('receipt_status', sql.Int, record.receipt_status || null)

          .input('created_by', sql.Int, userId || 1)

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
                        sac_code = @sac_code, 
                        work_description = @work_description, 
                        uom_code = @uom_code,
                        job_rate = @job_rate, 
                        quantity = @quantity,
                        base_amount = @base_amount, 
                        discount_amount = @discount_amount, 
                        price_after_discount = @price_after_discount, 
                        tax_code = @tax_code,
                        tax_amount = @tax_amount, 
                        total_amount = @total_amount, 
                        remarks = @remarks, 
                        created_by = @created_by
                        WHERE id = @id;
                    `);
          results.push({ id, action: 'updated' });
        } else {
          // Insert new record
          const insertResult = await operationRequest.query(`
                    INSERT INTO ${this.tablename} (
              order_id, job_wo_id, item_id, item_no, item_name, sac_code, work_description, uom_code,
              job_rate, base_amount, discount_amount, price_after_discount, tax_code,
              tax_amount, total_amount, remarks, created_by, quantity, receipt_remaining_qty
            ) VALUES (
              @order_id, @job_wo_id, @item_id, @item_no, @item_name, @sac_code, @work_description, @uom_code,
              @job_rate, @base_amount, @discount_amount, @price_after_discount, @tax_code,
              @tax_amount, @total_amount, @remarks, @created_by, @quantity, @receipt_remaining_qty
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
      console.error('Error fetching job work order item by ID:', err);
      throw new Error('Error fetching job work order item by ID');
    }
  }


  static async delete(id, req) {
    try {
      const pool = await getConnection(req);
      await pool.request()
        .input('id', sql.Int, id)
        .query(`DELETE FROM  ${this.tablename} WHERE id = @id`);
    } catch (error) {
      throw new Error(`Error deleting job work enquiry items: ${error.message}`);
    }
  }

  static async updateReceiptStatus(orderItems, userId, req, transaction) {
    try {
      console.log('orderItems:', orderItems);
      const pool = await getConnection(req);
      const orderIds = [...new Set(orderItems
        .filter(item => item.item_id !== '')
        .map(item => item.order_id)
      )];


      for (const data of orderItems.filter(item => item.item_id !== '')) {

        let orderResult = await (transaction ? new sql.Request(transaction) : pool.request())
          .input('order_id', sql.Int, data.order_id)
          .input('item_id', sql.Int, data.item_id)
          .query(`
                    SELECT * 
                    FROM ${this.tablename}  
                    WHERE order_id = @order_id 
                    AND item_id = @item_id
                    AND status = 1
                  `);
        const orderData = orderResult.recordset[0];

        const receipt_remaining_qty = parseFloat(data.receipt_remaining_qty) - parseFloat(data.quantity);
        const request = transaction ? new sql.Request(transaction) : pool.request();
        const delivery_remaining_qty = parseFloat(orderData.delivery_remaining_qty || 0) + parseFloat(data.quantity);
        // Prepare common inputs
        request.input('order_id', sql.Int, data.order_id)
          .input('item_id', sql.Int, data.item_id)
          .input('receipt_status', sql.Int, data.receipt_status)
          .input('receipt_remaining_qty', sql.Float, receipt_remaining_qty)
          .input('delivery_remaining_qty', sql.Float, delivery_remaining_qty)
          .input('delivery_status', sql.Int, 1)
          .input('updated_by', sql.Int, userId)
          .input('updated_at', sql.DateTime, new Date());

        // Check and update in a single operation
        await request.query(`
                    UPDATE ${this.tablename} 
                    SET receipt_status = @receipt_status,
                        receipt_remaining_qty = @receipt_remaining_qty,
                        delivery_remaining_qty= @delivery_remaining_qty,
                        delivery_status = @delivery_status,
                        updated_by = @updated_by,
                        updated_at = @updated_at
                    WHERE order_id = @order_id 
                    AND item_id = @item_id
                    AND status = 1
                    IF @@ROWCOUNT = 0
                    INSERT INTO ${this.tablename} 
                    (order_id, item_id, receipt_status, receipt_remaining_qty, created_by, created_at, updated_by, updated_at)
                    VALUES 
                    (@order_id, @item_id, @receipt_status, @receipt_remaining_qty, @updated_by, @updated_at, @updated_by, @updated_at)
                `);
      }

      console.log('orderIds', orderIds);


      // if (orderIds.length) {
      //   console.log('orderIds', orderIds);
      //   // 1. Find which orders have no active items (status = 1)
      //   let orderResult = await (transaction ? new sql.Request(transaction) : pool.request())
      //     .query(`
      //               SELECT order_id 
      //               FROM ${this.tablename}  
      //               WHERE order_id IN (${orderIds.join(',')})
      //               AND status = 1
      //               GROUP BY order_id
      //               HAVING COUNT(id) = 0
      //             `);
      //   console.log('recordset', orderResult.recordset);
      //   let ordersToClose = orderResult.recordset.map(row => row.order_id);
      //   console.log('ordersToClose', ordersToClose);
      //   // 2. Bulk update in a single query
      //   if (ordersToClose.length) {
      //     await (transaction ? new sql.Request(transaction) : pool.request())
      //       .input('order_status', sql.NVarChar, 'Closed')
      //       .input('updated_by', sql.Int, userId)
      //       .input('updated_at', sql.DateTime, new Date())
      //       .query(`
      //                 UPDATE job_work_order 
      //                 SET 
      //                   status = @order_status,
      //                   updated_by = @updated_by,
      //                   updated_at = @updated_at
      //                 WHERE id IN (${ordersToClose.join(',')})
      //               `);
      //   }
      // }

      return true;
    } catch (err) {
      console.error('Error creating job work orders item update status:', err);
      throw new Error('Error creating  job work orders item update status');
    }
  }

  static async updateDeliveryStatus(orderItems, userId, req, transaction) {
    try {
      console.log('orderItems:', orderItems);
      const pool = await getConnection(req);
      const orderIds = [...new Set(orderItems
        .filter(item => item.item_id !== '')
        .map(item => item.order_id)
      )];


      for (const data of orderItems.filter(item => item.item_id !== '')) {

        // let orderResult = await (transaction ? new sql.Request(transaction) : pool.request())
        //   .input('order_id', sql.Int, data.order_id)
        //   .input('item_id', sql.Int, data.item_id)
        //   .query(`
        //             SELECT * 
        //             FROM ${this.tablename}  
        //             WHERE order_id = @order_id 
        //             AND item_id = @item_id
        //             AND status = 1
        //           `);
        // const orderData = orderResult.recordset[0];

        const delivery_remaining_qty = parseFloat(data.delivery_remaining_qty) - parseFloat(data.quantity);
        const request = transaction ? new sql.Request(transaction) : pool.request();
        // const delivery_remaining_qty = parseFloat(orderData.delivery_remaining_qty || 0) + parseFloat(data.quantity);
        // Prepare common inputs
        request.input('order_id', sql.Int, data.order_id)
          .input('item_id', sql.Int, data.item_id)
          .input('delivery_remaining_qty', sql.Float, delivery_remaining_qty)
          .input('delivery_status', sql.Int, data.delivery_status)
          .input('updated_by', sql.Int, userId)
          .input('updated_at', sql.DateTime, new Date());

        // Check and update in a single operation
        await request.query(`
                    UPDATE ${this.tablename} 
                    SET  
                        delivery_remaining_qty= @delivery_remaining_qty,
                        delivery_status = @delivery_status,
                        updated_by = @updated_by,
                        updated_at = @updated_at
                    WHERE order_id = @order_id 
                    AND item_id = @item_id
                    AND status = 1
                    
                `);
      }

      console.log('orderIds', orderIds);


      if (orderIds.length) {
        console.log('orderIds', orderIds);
        // 1. Find which orders have no active items (status = 1)
        let orderResult = await (transaction ? new sql.Request(transaction) : pool.request())
          .query(`
                    SELECT order_id 
                    FROM ${this.tablename}  
                    WHERE order_id IN (${orderIds.join(',')})
                    AND delivery_status <> 2
                    GROUP BY order_id
                    HAVING COUNT(id) = 0
                  `);
        console.log('recordset', orderResult.recordset);
        let ordersToClose = orderResult.recordset.map(row => row.order_id);
        console.log('ordersToClose', ordersToClose);
        // 2. Bulk update in a single query
        if (ordersToClose.length == 0) {
          await (transaction ? new sql.Request(transaction) : pool.request())
            .input('order_status', sql.NVarChar, 'Closed')
            .input('updated_by', sql.Int, userId)
            .input('updated_at', sql.DateTime, new Date())
            .query(`
                      UPDATE job_work_order 
                      SET 
                        status = @order_status,
                        updated_by = @updated_by,
                        updated_at = @updated_at
                      WHERE id IN (${orderIds.join(',')})
                    `);
        }
      }

      return true;
    } catch (err) {
      console.error('Error creating job work orders item update status:', err);
      throw new Error('Error creating  job work orders item update status');
    }
  }
}

module.exports = JobWorkOrderItems;