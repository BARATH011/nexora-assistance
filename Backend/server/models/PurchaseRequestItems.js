const getConnection  = require('../server');
const sql = require('mssql');
 
class PurchaseRequestItems {
    constructor(data) {
        this.request_id = data.request_id;
        this.item_id = data.item_id;
        this.item_no = data.item_no;
        this.quantity = data.quantity;
        this.unit_price = data.unit_price;
        this.cog_distr_rule = data.cog_distr_rule;
        this.discount = data.discount;
        this.distr_rule = data.distr_rule;
        this.tax_code = data.tax_code;
        this.total = data.total;
        this.uom_code = data.uom_code;
        this.created_by = data.created_by;
        this.created_at = data.created_at;
        this.updated_by = data.updated_by;
        this.updated_at = data.updated_at;
    }

    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request().query('SELECT * FROM purchase_requests_items');
            return result.recordset;
        } catch (err) {
            console.error('Error fetching sales request items:', err);
            throw new Error('Error fetching sales request items');
        }
    }

    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                .query('SELECT * FROM purchase_requests_items WHERE id = @id');
            return result.recordset[0];
        } catch (err) {
            console.error('Error fetching sales request item by ID:', err);
            throw new Error('Error fetching sales request item by ID');
        }
    }

    static async getBySelectedId(requestIds, req) {
        try {
            const pool = await getConnection(req);
            const request = pool.request();
    
          // Construct the query string with parameterized inputs
          let query = `SELECT  *, status as request_status, remaining_qty as request_quantity FROM purchase_requests_items WHERE status = 1 and  request_id IN (${requestIds.map((id, index) => '@id' + index).join(', ')})`;
    
          // Bind the parameters dynamically
          requestIds.forEach((id, index) => {
            request.input('id' + index, sql.Int, id);
          });
    
          // Execute the query
          let result = await request.query(query);
    
          return result.recordset;
        } catch (err) {
          console.error('Error retrieving sales request items:', err);
          throw new Error('Error retrieving sales request items');
        }
      }

    static async getByRequestId(id, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT [id]
                ,[request_id]
                ,[item_id]
                ,[item_no]
                ,[vendor_id]
                ,FORMAT(required_date, 'yyyy-MM-dd') as [required_date]
                ,[quantity]
                ,[unit_price]
                ,[cog_distr_rule]
                ,[discount]
                ,[distr_rule]
                ,[tax_code]
                ,[tax_rate]
                ,[tax_amount]
                ,[total]
                ,[uom_code]
                ,[cost_center_id]
                ,[remarks]
                ,[status]
                ,[remaining_qty]
                ,[quotation_id]
                ,[created_by]
                ,[created_at]
                ,[updated_by]
                ,[updated_at]
                ,[base_type]
                ,[base_id]
                ,[base_line_id] FROM purchase_requests_items WHERE request_id = @id`);
            return result.recordset;
        } catch (err) {
            console.error('Error fetching purchase request item by request_id ID:', err);
            throw new Error('Error fetching purchase request item by request_id ID');
        }
    }

    static async create(data, req) {
        try {
            let pool = await sql.connect(config);
            let result = await pool.request()
                .input('request_id', sql.Int, data.request_id)
                .input('item_id', sql.Int, data.item_id)
                .input('item_no', sql.NVarChar, data.item_no)
                .input('quantity', sql.Float, data.quantity)
                .input('unit_price', sql.Float, data.unit_price)
                .input('cog_distr_rule', sql.NVarChar, data.cog_distr_rule)
                .input('discount', sql.Float, data.discount)
                .input('distr_rule', sql.NVarChar, data.distr_rule)
                .input('tax_code', sql.NVarChar, data.tax_code)
                .input('total', sql.Float, data.total)
                .input('uom_code', sql.NVarChar, data.uom_code)
                .input('cost_center_id', sql.Int, data.cost_center_id)
                .input('created_by', sql.Int, data.created_by)
                .input('created_at', sql.DateTime, data.created_at || new Date())
                .input('updated_by', sql.Int, data.updated_by)
                .input('updated_at', sql.DateTime, data.updated_at || new Date())
                .query(`
                    INSERT INTO purchase_requests_items (
                        request_id, item_id, item_no, quantity, unit_price, cog_distr_rule, discount, distr_rule, tax_code, total, uom_code, cost_center_id, created_by, created_at, updated_by, updated_at
                    ) VALUES (
                        @request_id, @item_id, @item_no, @quantity, @unit_price, @cog_distr_rule, @discount, @distr_rule, @tax_code, @total, @uom_code, @cost_center_id, @created_by, @created_at, @updated_by, @updated_at
                    )
                `);
            return result.recordset;
        } catch (err) {
            console.error('Error creating sales request item:', err);
            throw new Error('Error creating sales request item');
        }
    }

    static async update(id, data, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                .input('request_id', sql.Int, data.request_id)
                .input('item_id', sql.Int, data.item_id)
                .input('item_no', sql.NVarChar, data.item_no)
                .input('quantity', sql.Float, data.quantity)
                .input('unit_price', sql.Float, data.unit_price)
                .input('cog_distr_rule', sql.NVarChar, data.cog_distr_rule)
                .input('discount', sql.Float, data.discount)
                .input('distr_rule', sql.NVarChar, data.distr_rule)
                .input('tax_code', sql.NVarChar, data.tax_code)
                .input('total', sql.Float, data.total)
                .input('uom_code', sql.NVarChar, data.uom_code)
                .input('cost_center_id', sql.Int, data.cost_center_id)
                .input('remaining_qty', sql.Int, data.remaining_qty)
               // .input('created_by', sql.Int, data.created_by)
              //  .input('created_at', sql.DateTime, data.created_at)
                .input('updated_by', sql.Int, data.updated_by)
                .input('updated_at', sql.DateTime, data.updated_at || new Date())
                .query(`
                    UPDATE purchase_requests_items SET
                        request_id = @request_id,
                        item_id = @item_id,
                        item_no = @item_no,
                        quantity = @quantity,
                        unit_price = @unit_price,
                        cog_distr_rule = @cog_distr_rule,
                        discount = @discount,
                        distr_rule = @distr_rule,
                        tax_code = @tax_code,
                        total = @total,
                        uom_code = @uom_code,
                        cost_center_id = @cost_center_id,
                        remaining_qty = @
                        updated_by = @updated_by,
                        updated_at = @updated_at
                    WHERE id = @id
                `);
            return result.recordset;
        } catch (err) {
            console.error('Error updating sales request item:', err);
            throw new Error('Error updating sales request item');
        }
    }

    static async insertMultiple(request_id,requestItems, userId, req) {
        try {
            const pool = await getConnection(req);
            for (const data of requestItems) {
                // Check if purchase_requests  exists
                const checkResult = await pool.request()
                    .input('id', sql.Int, data.id)
                    .query(`
                        SELECT id FROM purchase_requests_items WHERE id = @id
                    `);
                    if(data.item_no != "")
                    {
                        let  request = await pool.request();
                        request.input('id', sql.Int, data.id);
                        request.input('request_id', sql.Int, request_id);
                        request.input('item_id', sql.Int, data.item_id);
                        request.input('item_no', sql.NVarChar, data.item_no);
                        request.input('vendor_id', sql.Int, data.vendor_id);
                        request.input('required_date', sql.Date, data.required_date);
                        request.input('quantity', sql.Float, data.quantity || null);
                        request.input('unit_price', sql.Float, data.unit_price || null);
                        request.input('cog_distr_rule', sql.NVarChar, data.cog_distr_rule);
                        request.input('discount', sql.Float, data.discount || null);
                        request.input('distr_rule', sql.NVarChar, data.distr_rule);
                        request.input('tax_code', sql.Int, data.tax_code);
                        request.input('tax_rate', sql.Float, data.tax_rate);
                        request.input('tax_amount', sql.Float, data.tax_amount);
                        request.input('total', sql.Float, data.total || null);
                        request.input('uom_code', sql.NVarChar,data.uom_code.toString() || '');
                        request.input('warehouse_id', sql.Int, data.warehouse_id)
                        request.input('cost_center_id', sql.Int, data.cost_center_id);
                        request.input('remarks', sql.Text, data.remarks);
                        request.input('remaining_qty', sql.Int, data.quantity);
                        request.input('base_type', sql.NVarChar, data.base_type);
                        request.input('base_id', sql.Int, data.base_id);
                        request.input('base_line_id', sql.Int, data.base_line_id);
                        request.input('created_by', sql.Int, userId);
                        request.input('created_at', sql.DateTime, data.created_at || new Date());
                        request.input('updated_by', sql.Int, userId);
                        request.input('updated_at', sql.DateTime, data.updated_at || new Date());
                        if (checkResult.recordset.length > 0 && data.item_id != "") {
                            // If purchase_requests  exists, update the record
                            
                            request.query(`
                                    UPDATE purchase_requests_items SET
                                    request_id = @request_id,
                                    item_id = @item_id,
                                    item_no = @item_no,
                                    vendor_id = @vendor_id,
                                    required_date = @required_date,
                                    quantity = @quantity,
                                    unit_price = @unit_price,
                                    cog_distr_rule = @cog_distr_rule,
                                    discount = @discount,
                                    distr_rule = @distr_rule,
                                    tax_code = @tax_code,
                                    tax_rate = @tax_rate,
                                    tax_amount = @tax_amount,
                                    total = @total,
                                    uom_code = @uom_code,
                                    warehouse_id = @warehouse_id,
                                    cost_center_id = @cost_center_id,
                                    remarks = @remarks,
                                    remaining_qty = @remaining_qty,
                                    base_type = @base_type,
                                    base_id = @base_id,
                                    base_line_id = @base_line_id,
                                    updated_by = @updated_by,
                                    updated_at = @updated_at
                                    WHERE id = @id
                                `);
                        } else {
                            // If purchase_requests  does not exist, insert a new record
                            
                                
                                request.query(`
                                INSERT INTO purchase_requests_items (
                                    request_id, item_id, item_no, vendor_id, required_date, quantity, unit_price, cog_distr_rule, discount, distr_rule, tax_code, tax_rate, tax_amount, total, uom_code, warehouse_id, cost_center_id, remarks,remaining_qty, base_type, base_id, base_line_id, created_by, created_at, updated_by, updated_at
                                ) VALUES (
                                    @request_id, @item_id, @item_no,  @vendor_id, @required_date,  @quantity, @unit_price, @cog_distr_rule, @discount, @distr_rule, @tax_code, @tax_rate, @tax_amount, @total, @uom_code, @warehouse_id, @cost_center_id, @remarks, @remaining_qty, @base_type, @base_id, @base_line_id, @created_by, @created_at, @updated_by, @updated_at
                                )
                                `);
                        }
                }
            }
            return true;
        } catch (err) {
            console.error('Error creating purchase_requests :', err);
            throw new Error('Error creating purchase_requests ');
        }
    }

    static async updateStatus(requestItems, userId, req) {
        try {
            let requestIds = [];
            console.log('requestItems:',requestItems)
            const pool = await getConnection(req);
            for (const data of requestItems) {
                if(data.item_id != '')
                    {
                if (!requestIds.includes(data.request_id)) {
                    requestIds.push(data.request_id);
                  }
                 
                // Check if purchase_requests  exists
                const checkResult = await pool.request()
                    .input('request_id', sql.Int, data.request_id)
                    .input('item_id', sql.Int, data.item_id)
                    .query(`
                        SELECT id FROM purchase_requests_items WHERE request_id = @request_id and item_id = @item_id and status =1
                    `);
                    let remaining_qty = data.request_quantity - data.quantity;
                    let  request = await pool.request();
                    request.input('request_id', sql.Int, data.request_id)
                    request.input('item_id', sql.Int, data.item_id)
                    request.input('request_status', sql.Int, data.request_status)
                    request.input('remaining_qty', sql.Int, remaining_qty)
                    request.input('updated_by', sql.Int, userId);
                    request.input('updated_at', sql.DateTime, new Date());
                    if (checkResult.recordset.length > 0) {
                        // If purchase_requests  exists, update the record
                        
                        request.query(`
                                UPDATE purchase_requests_items SET
                                    status = @request_status,
                                    remaining_qty = @remaining_qty,
                                    updated_by = @updated_by,
                                    updated_at = @updated_at
                                WHERE request_id = @request_id and item_id = @item_id
                            `);
                    }  
                }
            }
            console.log('requestIds',requestIds); 
            if(requestIds.length != 0)
            {
                for (const request_id of requestIds) {
                    const checkResult1 = await pool.request()
                    .input('request_id', sql.Int, request_id)
                    .query(`
                        SELECT count(id) as count FROM purchase_requests_items WHERE request_id = @request_id and status = 1
                    `);
                    let count = checkResult1.recordset[0].count;
                    console.log(count);
                    if (count == 0) {
                        let  request = await pool.request();
                        request.input('request_id', sql.Int, request_id)
                         
                        request.input('request_status', sql.NVarChar, 'Closed')
                        request.input('updated_by', sql.Int, userId);
                        request.input('updated_at', sql.DateTime, new Date());
                        request.query(`
                        UPDATE sales_request SET
                            status = @request_status,
                            updated_by = @updated_by,
                            updated_at = @updated_at
                        WHERE id = @request_id
                    `);
                    }
                }
            }
     
            return true;
        } catch (err) {
            console.error('Error creating sales request item update status:', err);
            throw new Error('Error creating  sales request item update status');
        }
    }

    static async delete(id, req) {
        try {
          const pool = await getConnection(req);
          await pool.request()
            .input('id', sql.Int, id)
            .query('DELETE FROM purchase_requests_items WHERE id = @id');
        } catch (error) {
          throw new Error(`Error deleting purchase enquiry items: ${error.message}`);
        }
      }
}

module.exports = PurchaseRequestItems;
