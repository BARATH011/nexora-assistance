const getConnection  = require('../server');
const sql = require('mssql');
 
class ApprovedVendorItems {
    

    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request().query('SELECT * FROM approved_vendor_items');
            return result.recordset;
        } catch (err) {
            console.error('Error fetching approved vendor items:', err);
            throw new Error('Error fetching approved vendor items');
        }
    }

    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                .query('SELECT * FROM approved_vendor_items WHERE id = @id');
            return result.recordset[0];
        } catch (err) {
            console.error('Error fetching purchase order item by ID:', err);
            throw new Error('Error fetching purchase order item by ID');
        }
    }

    static async getByOrderId(id, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                .query('SELECT * FROM approved_vendor_items WHERE parent_id = @id');
              //  .query('SELECT A.*, B.status as quotation_status, B.remaining_qty as quotation_quantity FROM approved_vendor_items as A LEFT JOIN purchase_quotation_items AS B ON A.quotation_id=B.quotation_id AND A.item_id = B.item_id WHERE A.order_id = @id');
            return result.recordset;
        } catch (err) {
            console.error('Error fetching purchase order item by order_id ID:', err);
            throw new Error('Error fetching purchase order item by order_id ID');
        }
    }

    
    static async getBySelectedId(orderIds, req) {
        try {
            const pool = await getConnection(req);
            const request = pool.request();
    
          // Construct the query string with parameterized inputs
          let query = `SELECT  *, status as order_status, remaining_qty as order_quantity FROM approved_vendor_items WHERE status = 1 and order_id IN (${orderIds.map((id, index) => '@id' + index).join(', ')})`;
    
          // Bind the parameters dynamically
          orderIds.forEach((id, index) => {
            request.input('id' + index, sql.Int, id);
          });
    
          // Execute the query
          let result = await request.query(query);
    
          return result.recordset;
        } catch (err) {
          console.error('Error retrieving approved vendor items:', err);
          throw new Error('Error retrieving approved vendor items');
        }
      }

    static async create(data, req) {
        try {
            let pool = await sql.connect(config);
            let result = await pool.request()
                .input('parent_id', sql.Int, data.parent_id)
                .input('item_id', sql.Int, data.item_id)
                .input('item_no', sql.NVarChar, data.item_no)
                .input('warehouse_id', sql.Int, data.warehouse_id)
                .input('rate', sql.Float, data.rate)
                .input('rate_category', sql.NVarChar, data.rate_category)
                .input('currency', sql.NVarChar, data.currency)
                .input('tax_code', sql.Int, data.tax_code)
                .input('discount', sql.Float, data.discount)
                .input('created_by', sql.Int, data.created_by)
                .input('created_at', sql.DateTime, data.created_at)
                .input('updated_by', sql.Int, data.updated_by)
                .input('updated_at', sql.DateTime, data.updated_at)
                .query(`
                    INSERT INTO [dbo].[approved_vendor_items] (
                        [parent_id], [item_id], [item_no], [warehouse_id], [rate], 
                        [rate_category], [currency], [tax_code], [discount], [created_by], 
                        [created_at], [updated_by], [updated_at]
                    ) VALUES (
                        @parent_id, @item_id, @item_no, @warehouse_id, @rate, 
                        @rate_category, @currency, @tax_code, @discount, @created_by, 
                        @created_at, @updated_by, @updated_at
                    )
                `);
            return result.recordset;
        } catch (err) {
            console.error('Error creating purchase order item:', err);
            throw new Error('Error creating purchase order item');
        }
    }

    static async update(id, data, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
            .input('id', sql.Int, id)
            .input('parent_id', sql.Int, data.parent_id)
            .input('item_id', sql.Int, data.item_id)
            .input('item_no', sql.NVarChar, data.item_no)
            .input('warehouse_id', sql.Int, data.warehouse_id)
            .input('rate', sql.Float, data.rate)
            .input('rate_category', sql.NVarChar, data.rate_category)
            .input('currency', sql.NVarChar, data.currency)
            .input('tax_code', sql.Int, data.tax_code)
            .input('discount', sql.Float, data.discount)
            .input('created_by', sql.Int, data.created_by)
            .input('created_at', sql.DateTime, data.created_at)
            .input('updated_by', sql.Int, data.updated_by)
            .input('updated_at', sql.DateTime, data.updated_at || new Date())
            .query(`
                UPDATE [dbo].[approved_vendor_items]
                SET [parent_id] = @parent_id, [item_id] = @item_id, [item_no] = @item_no, 
                    [warehouse_id] = @warehouse_id, [rate] = @rate, [rate_category] = @rate_category, 
                    [currency] = @currency, [tax_code] = @tax_code, [discount] = @discount, 
                    [created_by] = @created_by, [created_at] = @created_at, 
                    [updated_by] = @updated_by, [updated_at] = @updated_at
                WHERE [id] = @id
            `);
            return result.recordset;
        } catch (err) {
            console.error('Error updating purchase order item:', err);
            throw new Error('Error updating purchase order item');
        }
    }

    static async insertMultiple(parent_id,orderItems, userId, req) {
        try {
            const pool = await getConnection(req);
            for (const data of orderItems) {
                // Check if contact person exists
               
                    if(data.item_no != "")
                    {
                        const checkResult = await pool.request()
                        .input('id', sql.Int, data.id)
                        .query(`
                            SELECT id FROM approved_vendor_items WHERE id = @id
                        `);

                        let  request = await pool.request();
                        request.input('id', sql.Int, data.id)
                        request.input('parent_id', sql.Int, parent_id)
                        request.input('item_id', sql.Int, data.item_id)
                        request.input('item_no', sql.NVarChar, data.item_no)
                        request.input('warehouse_id', sql.Int, data.warehouse_id)
                        request.input('rate', sql.Float, data.rate)
                        request.input('rate_category', sql.NVarChar, data.rate_category)
                        request.input('currency', sql.NVarChar, data.currency)
                        request.input('tax_code', sql.Int, data.tax_code)
                        request.input('discount', sql.Float, data.discount)
                        request.input('created_by', sql.Int, userId)
                        request.input('created_at', sql.DateTime, data.created_at || new Date())
                        request.input('updated_by', sql.Int, userId)
                        request.input('updated_at', sql.DateTime, data.updated_at || new Date())
                
                        if (checkResult.recordset.length > 0 && data.item_id != "") {
                            // If contact person exists, update the record
                            
                            request.query(`
                            UPDATE [dbo].[approved_vendor_items]
                            SET [parent_id] = @parent_id, [item_id] = @item_id, [item_no] = @item_no, 
                                [warehouse_id] = @warehouse_id, [rate] = @rate, [rate_category] = @rate_category, 
                                [currency] = @currency, [tax_code] = @tax_code, [discount] = @discount, 
                                 
                                [updated_by] = @updated_by, [updated_at] = @updated_at
                            WHERE [id] = @id
                                `);
                        } else {
                            
                                
                                request.query(`
                                INSERT INTO [dbo].[approved_vendor_items] (
                                    [parent_id], [item_id], [item_no], [warehouse_id], [rate], 
                                    [rate_category], [currency], [tax_code], [discount], [created_by]
                                     
                                ) VALUES (
                                    @parent_id, @item_id, @item_no, @warehouse_id, @rate, 
                                    @rate_category, @currency, @tax_code, @discount, @created_by
                                   
                                )
                                `);
                        }
                }
            }
            return true;
        } catch (err) {
            console.error('Error creating approved vendor items:', err);
            throw new Error('Error creating approved vendor items');
        }
    }

    static async updateStatus(orderItems, userId, req) {
        try {
            console.log('orderItems:', orderItems);
            let orderIds = [];
            const pool = await getConnection(req);
            for (const data of orderItems) {
                if(data.item_id != '')
                    {
                if (!orderIds.includes(data.order_id)) {
                    orderIds.push(data.order_id);
                  }
                 
                // Check if contact person exists
                const checkResult = await pool.request()
                    .input('order_id', sql.Int, data.order_id)
                    .input('item_id', sql.Int, data.item_id)
                    .query(`
                        SELECT id FROM approved_vendor_items WHERE order_id = @order_id and item_id = @item_id and status =1
                    `);
                    let remaining_qty = data.order_quantity - data.quantity;
                    let  request = await pool.request();
                    request.input('order_id', sql.Int, data.order_id)
                    request.input('item_id', sql.Int, data.item_id)
                    request.input('order_status', sql.Int, data.order_status)
                    request.input('remaining_qty', sql.Int, remaining_qty)
                    request.input('updated_by', sql.Int, userId);
                    request.input('updated_at', sql.DateTime, new Date());
                    if (checkResult.recordset.length > 0) {
                        // If contact person exists, update the record
                        
                        request.query(`
                                UPDATE approved_vendor_items SET
                                    status = @order_status,
                                    remaining_qty = @remaining_qty,
                                    updated_by = @updated_by,
                                    updated_at = @updated_at
                                WHERE order_id = @order_id and item_id = @item_id
                            `);
                             
                    }  
                }
            }
            console.log('orderIds',orderIds); 
            if(orderIds.length != 0)
            {
                for (const order_id of orderIds) {
                    const checkResult1 = await pool.request()
                    .input('order_id', sql.Int, order_id)
                    .query(`
                        SELECT count(id) as count FROM approved_vendor_items WHERE order_id = @order_id and status = 1
                    `);
                    let count = checkResult1.recordset[0].count;
                    console.log(count);
                    if (count == 0) {
                        let  request = await pool.request();
                        request.input('order_id', sql.Int, order_id)
                         
                        request.input('order_status', sql.NVarChar, 'Closed')
                        request.input('updated_by', sql.Int, userId);
                        request.input('updated_at', sql.DateTime, new Date());
                        request.query(`
                        UPDATE purchase_orders SET
                            status = @order_status,
                            updated_by = @updated_by,
                            updated_at = @updated_at
                        WHERE id = @order_id
                    `);
                    }
                }
            }

            return true;
        } catch (err) {
            console.error('Error creating purchase orders item update status:', err);
            throw new Error('Error creating  purchase orders item update status');
        }
    }
}

module.exports = ApprovedVendorItems;
