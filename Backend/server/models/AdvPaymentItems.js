const getConnection = require('../server');
const sql = require('mssql');

class AdvPaymentItems {
    static tablename = 'sales_adv_payment_items';
    constructor(data) {
        this.enquiry_id = data.enquiry_id;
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

    static async insertMultiple(invoice_id, invoiceItems, userId, req, transaction) {
        try {
            const pool = await getConnection(req);
            for (const data of invoiceItems) {
                // Check if contact person exists
                const checkResult = await pool.request()
                    .input('id', sql.Int, data.id)
                    .query(`
                        SELECT id FROM ${this.tablename} WHERE id = @id
                    `);
                if (data.item_no != "") {
                    //let  request = await pool.request();
                    let request = transaction ? new sql.Request(transaction) : pool.request();
                    request.input('id', sql.Int, data.id);
                    request.input('invoice_id', sql.Int, invoice_id);
                    request.input('item_id', sql.Int, data.item_id);
                    request.input('item_no', sql.NVarChar, data.item_no);
                    request.input('quantity', sql.Float, data.quantity || null);
                    request.input('unit_price', sql.Float, data.unit_price || null);
                    request.input('mrp_unit_price', sql.Float, data.mrp_unit_price || null);
request.input('selling_price', sql.Float, data.selling_price || null);
                    request.input('cog_distr_rule', sql.NVarChar, data.cog_distr_rule || null);
                    request.input('discount', sql.Float, data.discount || null);
                    request.input('distr_rule', sql.NVarChar, data.distr_rule || null);
                    request.input('tax_code', sql.NVarChar, data.tax_code !== null && data.tax_code !== undefined ? data.tax_code.toString() : null);
                    request.input('tax_rate', sql.Float, data.tax_rate || null);
                    request.input('tax_amount', sql.Float, data.tax_amount || null);
                    request.input('total', sql.Float, data.total || null);
                    request.input('uom_code', sql.NVarChar, data.uom_code !== null && data.uom_code !== undefined ? data.uom_code.toString() : null);
                    request.input('warehouse_id', sql.Int, data.warehouse_id || null)
                    request.input('cost_center_id', sql.Int, data.cost_center_id || null)
                    request.input('remarks', sql.Text, data.remarks || null);
                    request.input('order_id', sql.Int, data.order_id || null);
                    request.input('base_type', sql.NVarChar, data.base_type || null);
                    request.input('base_id', sql.Int, data.base_id || null);
                    request.input('base_line_id', sql.Int, data.base_line_id || null);
                    request.input('sub_total', sql.Float, data.sub_total || null);
                    request.input('discount_percent', sql.Float, data.discount_percent || null);
                    request.input('total_after_discount', sql.Float, data.total_after_discount || null);
                    request.input('footer_discount', sql.Float, data.footer_discount || null);
                    request.input('created_by', sql.Int, userId);
                    request.input('created_at', sql.DateTime, data.created_at || new Date());
                    request.input('updated_by', sql.Int, userId);
                    request.input('updated_at', sql.DateTime, data.updated_at || new Date());
                    request.input('cost_head_1', sql.Int, data.cost_head_1 || null);
                    request.input('cost_head_2', sql.Int, data.cost_head_2 || null);
                    request.input('cost_head_3', sql.Int, data.cost_head_3 || null);
                    request.input('cost_head_4', sql.Int, data.cost_head_4 || null);
                    request.input('cost_head_5', sql.Int, data.cost_head_5 || null);
                    request.input('cost_head_1_type', sql.NVarChar, data.cost_head_1_type || null);
                    request.input('cost_head_2_type', sql.NVarChar, data.cost_head_2_type || null);
                    request.input('cost_head_3_type', sql.NVarChar, data.cost_head_3_type || null);
                    request.input('cost_head_4_type', sql.NVarChar, data.cost_head_4_type || null);
                    request.input('cost_head_5_type', sql.NVarChar, data.cost_head_5_type || null);
                    if (checkResult.recordset.length > 0 && data.item_id != "") {
                        // If contact person exists, update the record

                        await request.query(`
                                    UPDATE ${this.tablename} SET
                                    invoice_id = @invoice_id,
                                    item_id = @item_id,
                                    item_no = @item_no,
                                    quantity = @quantity,
                                    unit_price = @unit_price,
                                        mrp_unit_price = @mrp_unit_price,
                                        selling_price = @selling_price,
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
                                    order_id = @order_id,
                                    base_type = @base_type,
                                    base_id = @base_id,
                                    base_line_id = @base_line_id,
                                      sub_total = @sub_total, 
                                discount_percent = @discount_percent, 
                                total_after_discount = @total_after_discount, 
                                footer_discount = @footer_discount,
                                    updated_by = @updated_by,
                                    updated_at = @updated_at,
                                     cost_head_1 = @cost_head_1, 
                                    cost_head_2 = @cost_head_2, 
                                    cost_head_3 = @cost_head_3, 
                                    cost_head_4 = @cost_head_4, 
                                    cost_head_5 = @cost_head_5,
                                     cost_head_1_type = @cost_head_1_type, 
                                    cost_head_2_type = @cost_head_2_type, 
                                    cost_head_3_type = @cost_head_3_type, 
                                    cost_head_4_type = @cost_head_4_type, 
                                    cost_head_5_type = @cost_head_5_type
                                    WHERE id = @id
                                `);
                    } else {
                        // If contact person does not exist, insert a new record


                        await request.query(`
                                INSERT INTO ${this.tablename} (
                                    invoice_id, item_id, item_no, quantity, unit_price, mrp_unit_price, selling_price, cog_distr_rule, discount, distr_rule, tax_code, tax_rate, tax_amount,  total, uom_code, warehouse_id, cost_center_id, remarks, order_id, base_type, base_id, base_line_id, sub_total, discount_percent, total_after_discount, footer_discount, created_by, created_at, 
                                    cost_head_1, cost_head_2, cost_head_3, cost_head_4, cost_head_5,
                                    cost_head_1_type, cost_head_2_type, cost_head_3_type, cost_head_4_type, cost_head_5_type
                                ) VALUES (
                                    @invoice_id, @item_id, @item_no, @quantity, @unit_price, @mrp_unit_price, @selling_price, @cog_distr_rule, @discount, @distr_rule, @tax_code, @tax_rate, @tax_amount,  @total, @uom_code, @warehouse_id, @cost_center_id, @remarks, @order_id, @base_type, @base_id, @base_line_id, @sub_total, @discount_percent, @total_after_discount, @footer_discount, @created_by, @created_at,
                                    @cost_head_1, @cost_head_2, @cost_head_3, @cost_head_4, @cost_head_5,
                                    @cost_head_1_type, @cost_head_2_type, @cost_head_3_type, @cost_head_4_type, @cost_head_5_type
                                )
                                `);
                    }
                }
            }
            return true;
        } catch (err) {
            console.error('Error creating Adv Payment items:', err);
            throw new Error('Error creating Adv Payment items');
        }
    }

    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
            return result.recordset;
        } catch (err) {
            console.error('Error fetching sales invoice items:', err);
            throw new Error('Error fetching sales invoice items');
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
            console.error('Error fetching sales invoice item by ID:', err);
            throw new Error('Error fetching sales invoice item by ID');
        }
    }

    static async getByInvoiceId(id, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                //  .query('SELECT * FROM sales_invoice_items WHERE invoice_id = @id');
                //.query('SELECT A.*, B.status as order_status, B.remaining_qty as order_quantity, C.name as item_name, C.item_no as item_code FROM sales_invoice_items as A LEFT JOIN sales_orders_items AS B ON A.order_id=B.order_id AND A.item_id = B.item_id LEFT JOIN items as C ON A.item_id=C.id WHERE A.invoice_id = @id');
                .query(`SELECT A.*,   C.name as item_name, C.item_no as item_code, D.name as uom_name, F.name as tax_name,   W.warehouse_code,
    W.warehouse_name,
    W.location_id,
                    (CASE 
                            WHEN A.cost_head_1_type = 'Cost Profit' THEN (SELECT cost_center_code FROM cost_profit_center WHERE id = A.cost_head_1)
                            WHEN A.cost_head_1_type = 'Distribution Rule' THEN (select distribution_code from distribution_rules WHERE id = A.cost_head_1)
                            ELSE '' 
                        END) AS cost_head_1_code,
                        (CASE 
                            WHEN A.cost_head_2_type = 'Cost Profit' THEN (SELECT cost_center_code FROM cost_profit_center WHERE id = A.cost_head_2)
                            WHEN A.cost_head_2_type = 'Distribution Rule' THEN (select distribution_code from distribution_rules WHERE id = A.cost_head_2)
                            ELSE '' 
                        END) AS cost_head_2_code,
                        (CASE 
                            WHEN A.cost_head_3_type = 'Cost Profit' THEN (SELECT cost_center_code FROM cost_profit_center WHERE id = A.cost_head_3)
                            WHEN A.cost_head_3_type = 'Distribution Rule' THEN (select distribution_code from distribution_rules WHERE id = A.cost_head_3)
                            ELSE '' 
                        END) AS cost_head_3_code,
                        (CASE 
                            WHEN A.cost_head_4_type = 'Cost Profit' THEN (SELECT cost_center_code FROM cost_profit_center WHERE id = A.cost_head_4)
                            WHEN A.cost_head_4_type = 'Distribution Rule' THEN (select distribution_code from distribution_rules WHERE id = A.cost_head_4)
                            ELSE '' 
                        END) AS cost_head_4_code,
                        (CASE 
                            WHEN A.cost_head_5_type = 'Cost Profit' THEN (SELECT cost_center_code FROM cost_profit_center WHERE id = A.cost_head_5)
                            WHEN A.cost_head_5_type = 'Distribution Rule' THEN (select distribution_code from distribution_rules WHERE id = A.cost_head_5)
                            ELSE '' 
                        END) AS cost_head_5_code
                FROM ${this.tablename} as A 
            
                LEFT JOIN items AS C ON A.item_id=C.id 
                LEFT JOIN uom_groups AS D ON A.uom_code=D.id
                 LEFT JOIN tax_groups AS F ON A.tax_code=F.id
                 LEFT JOIN warehouses AS W ON A.warehouse_id = W.id
                WHERE A.invoice_id = @id`);

            return result.recordset;
        } catch (err) {
            console.error('Error fetching sales invoice item by invoice_id ID:', err);
            throw new Error('Error fetching sales invoice item by invoice_id ID');
        }
    }


    static async getBySelectedId(orderIds, req) {
        try {
            const pool = await getConnection(req);
            const request = pool.request();

            // Construct the query string with parameterized inputs
            //let query = `SELECT  *, status as order_status, remaining_qty as order_quantity FROM sales_invoice_items WHERE status = 1 and invoice_id IN (${orderIds.map((id, index) => '@id' + index).join(', ')})`;
            let query = `SELECT  A.*, A.status as order_status, A.remaining_qty as order_quantity, A.id as unique_id, B.manage_itemby_id, B.name as item_name, B.item_group_id, 
          	(CASE 
        WHEN B.i_gl_account_id = 1 THEN (select ca_account_id from warehouses_accounting where account_id = 4  AND warehouse_id = A.warehouse_id)
        WHEN B.i_gl_account_id = 2 THEN (select ca_account_id from item_groups_accounting where account_id = 4 AND item_group_id = B.item_group_id)
        WHEN B.i_gl_account_id = 3 THEN (select ca_account_id from item_level_accounting where account_id = 4 AND item_id = B.id) 
    
        ELSE '' 
    END) AS inventory_account_id,
	(CASE 
        WHEN B.i_gl_account_id = 1 THEN (select ca_account_id from warehouses_accounting where account_id = 5  AND warehouse_id = A.warehouse_id)
        WHEN B.i_gl_account_id = 2 THEN (select ca_account_id from item_groups_accounting where account_id = 5 AND item_group_id = B.item_group_id)
        WHEN B.i_gl_account_id = 3 THEN (select ca_account_id from item_level_accounting where account_id = 5 AND item_id = B.id) 
    
        ELSE '' 
    END) AS costofgoods_account_id,
	(CASE 
        WHEN B.i_gl_account_id = 1 THEN (select ca_account_id from warehouses_accounting where account_id = 3  AND warehouse_id = A.warehouse_id)
        WHEN B.i_gl_account_id = 2 THEN (select ca_account_id from item_groups_accounting where account_id = 3 AND item_group_id = B.item_group_id)
        WHEN B.i_gl_account_id = 3 THEN (select ca_account_id from item_level_accounting where account_id = 3 AND item_id = B.id) 
    
        ELSE '' 
    END) AS revenue_account_id
          FROM ${this.tablename} as A, items as B WHERE A.item_id=B.id AND A.status = 1 and A.invoice_id IN (${orderIds.map((id, index) => '@id' + index).join(', ')})`;


            // Bind the parameters dynamically
            orderIds.forEach((id, index) => {
                request.input('id' + index, sql.Int, id);
            });

            // Execute the query
            let result = await request.query(query);

            return result.recordset;
        } catch (err) {
            console.error('Error retrieving sales invoice items:', err);
            throw new Error('Error retrieving sales invoice items');
        }
    }


    static async getByOrderIds(orderIds, req) {
        try {
            const pool = await getConnection(req);
            const request = await pool.request()
            let query = `SELECT 1 as is_selected, 'Sales Advance' as document_type, A.id as document_id, A.customer_id as vendor_id, B.code as vendor_code,B.name as vendor_name, A.invoice_no as document_no, A.remaining_amount as total_advance_amount, A.remaining_amount as amount, 0 as remaining_amount, 2 as payment_status
                    FROM sales_adv_pay AS A LEFT JOIN businesspartners AS B ON A.customer_id = B.id
                    WHERE A.id IN (SELECT invoice_id FROM  ${this.tablename} WHERE order_id IN (${orderIds.map((id, index) => '@id' + index).join(', ')}) AND base_type = 'sales_orders')
                    AND A.payment_status = 1
                    ORDER BY A.id`


            // Bind the parameters dynamically
            orderIds.forEach((id, index) => {
                request.input('id' + index, sql.Int, id);
            });

            // Execute the query
            let result = await request.query(query);
            return result.recordset;

        } catch (err) {
            console.error('Error fetching ${this.tablename} item by  IDs:', err);
            throw new Error(`Error fetching ${this.tablename} item by IDs`);
        }
    }

    static async delete(id, req, transaction = null) {
    try {
        const pool = await getConnection(req);
        const request = transaction ? transaction.request() : pool.request();
        
        await request
            .input('id', sql.Int, id)
            .query(`UPDATE sales_adv_payment_items 
                    SET is_deleted = 1 
                    WHERE id = @id`);
    } catch (error) {
        throw new Error(`Error soft-deleting advance payment item: ${error.message}`);
    }
}

}



module.exports = AdvPaymentItems;
