const getConnection = require('../server');
const sql = require('mssql');

class SalesReturnRequestItems {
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

    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request().query('SELECT * FROM sales_returnrequest_items');
            return result.recordset;
        } catch (err) {
            console.error('Error fetching sales returnrequest items:', err);
            throw new Error('Error fetching sales returnrequest items');
        }
    }

    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                .query('SELECT * FROM sales_returnrequest_items WHERE id = @id');
            return result.recordset[0];
        } catch (err) {
            console.error('Error fetching sales returnrequest item by ID:', err);
            throw new Error('Error fetching sales returnrequest item by ID');
        }
    }

    static async getByReturnRequestId(id, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                //  .query('SELECT * FROM sales_returnrequest_items WHERE returnrequest_id = @id');
                //.query('SELECT A.*, B.status as order_status, B.remaining_qty as order_quantity FROM sales_returnrequest_items as A LEFT JOIN sales_orders_items AS B ON A.order_id=B.order_id AND A.item_id = B.item_id WHERE A.request_id = @id');
                .query(`SELECT A.*, B.status as order_status, B.remaining_qty as order_quantity, C.name AS item_name, C.item_code, D.name as uom_name, F.name as tax_name ,   W.warehouse_code,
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
                FROM sales_returnrequest_items as A 
                LEFT JOIN sales_orders_items AS B ON A.order_id=B.order_id AND A.item_id = B.item_id 
                LEFT JOIN items AS C ON A.item_id=C.id 
                LEFT JOIN uom_groups AS D ON A.uom_code=D.id
                 LEFT JOIN tax_groups AS F ON A.tax_code=F.id
                  LEFT JOIN warehouses AS W ON A.warehouse_id = W.id
                WHERE A.request_id = @id`);
            return result.recordset;
        } catch (err) {
            console.error('Error fetching sales returnrequest item by request_id ID:', err);
            throw new Error('Error fetching sales returnrequest item by request_id ID');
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
                .input('mrp_unit_price', sql.Float, data.mrp_unit_price || null)
            .input('selling_price', sql.Float, data.selling_price || null)
                .input('cog_distr_rule', sql.NVarChar, data.cog_distr_rule)
                .input('discount', sql.Float, data.discount)
                .input('distr_rule', sql.NVarChar, data.distr_rule)
                .input('tax_code', sql.NVarChar, data.tax_code)
                .input('total', sql.Float, data.total)
                .input('uom_code', sql.NVarChar, data.uom_code)
                .input('created_by', sql.Int, data.created_by)
                .input('created_at', sql.DateTime, data.created_at || new Date())
                .input('updated_by', sql.Int, data.updated_by)
                .input('updated_at', sql.DateTime, data.updated_at || new Date())
                .query(`
                    INSERT INTO sales_returnrequest_items (
                        request_id, item_id, item_no, quantity, unit_price, mrp_unit_price, selling_price, cog_distr_rule, discount, distr_rule, tax_code, total, uom_code, created_by, created_at, updated_by, updated_at
                    ) VALUES (
                        @request_id, @item_id, @item_no, @quantity, @unit_price, @mrp_unit_price, @selling_price, @cog_distr_rule, @discount, @distr_rule, @tax_code, @total, @uom_code, @created_by, @created_at, @updated_by, @updated_at
                    )
                `);
            return result.recordset;
        } catch (err) {
            console.error('Error creating sales returnrequest item:', err);
            throw new Error('Error creating sales returnrequest item');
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
                  .input('mrp_unit_price', sql.Float, data.mrp_unit_price || null)
            .input('selling_price', sql.Float, data.selling_price || null)
                .input('cog_distr_rule', sql.NVarChar, data.cog_distr_rule)
                .input('discount', sql.Float, data.discount)
                .input('distr_rule', sql.NVarChar, data.distr_rule)
                .input('tax_code', sql.NVarChar, data.tax_code)
                .input('total', sql.Float, data.total)
                .input('uom_code', sql.NVarChar, data.uom_code)
                .input('created_by', sql.Int, data.created_by)
                .input('created_at', sql.DateTime, data.created_at)
                .input('updated_by', sql.Int, data.updated_by)
                .input('updated_at', sql.DateTime, data.updated_at || new Date())
                .query(`
                    UPDATE sales_returnrequest_items SET
                        request_id = @request_id,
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
                        total = @total,
                        uom_code = @uom_code,
                        created_by = @created_by,
                        created_at = @created_at,
                        updated_by = @updated_by,
                        updated_at = @updated_at
                    WHERE id = @id
                `);
            return result.recordset;
        } catch (err) {
            console.error('Error updating sales returnrequest item:', err);
            throw new Error('Error updating sales returnrequest item');
        }
    }

    static async insertMultiple(request_id, requestItems, userId, req, transaction) {
        try {
            const pool = await getConnection(req);
            for (const data of requestItems) {
                // Check if contact person exists
                const checkResult = await pool.request()
                    .input('id', sql.Int, data.id)
                    .query(`
                        SELECT id FROM sales_returnrequest_items WHERE id = @id
                    `);
                if (data.item_no != "") {
                    let request = transaction ? new sql.Request(transaction) : pool.request();

                    request.input('id', sql.Int, data.id);
                    request.input('request_id', sql.Int, request_id);
                    request.input('item_id', sql.Int, data.item_id);
                    request.input('item_no', sql.NVarChar, data.item_no);
                    request.input('quantity', sql.Float, data.quantity || null);
                    request.input('unit_price', sql.Float, data.unit_price || null);
                    request.input('mrp_unit_price', sql.Float, data.mrp_unit_price || null);
request.input('selling_price', sql.Float, data.selling_price || null);
                    request.input('cog_distr_rule', sql.NVarChar, data.cog_distr_rule || null);
                    request.input('discount', sql.Float, data.discount || null);
                    request.input('distr_rule', sql.NVarChar, data.distr_rule);
                    request.input('tax_code', sql.Int, data.tax_code || null);
                    request.input('tax_rate', sql.Float, data.tax_rate || null);
                    request.input('tax_amount', sql.Float, data.tax_amount || null);
                    request.input('total', sql.Float, data.total || null);
                    request.input('uom_code', sql.NVarChar, data.uom_code.toString() || null);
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
                     request.input('item_cost', sql.Float, data.item_cost || null);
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
                                    UPDATE sales_returnrequest_items SET
                                    request_id = @request_id,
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
                                    item_cost = @item_cost,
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
                                INSERT INTO sales_returnrequest_items (
                                    request_id, item_id, item_no, quantity, unit_price, mrp_unit_price, selling_price, cog_distr_rule, discount, distr_rule, tax_code, tax_rate, tax_amount,  
                                    total, uom_code, warehouse_id ,cost_center_id, remarks, order_id, base_type, base_id, base_line_id, sub_total, discount_percent, total_after_discount, footer_discount,item_cost, created_by, created_at,
                                    cost_head_1, cost_head_2, cost_head_3, cost_head_4, cost_head_5,
                                     cost_head_1_type, cost_head_2_type, cost_head_3_type, cost_head_4_type, cost_head_5_type 
                                ) VALUES (
                                    @request_id, @item_id, @item_no, @quantity, @unit_price, @mrp_unit_price, @selling_price, @cog_distr_rule, @discount, @distr_rule, @tax_code, @tax_rate, @tax_amount, 
                                     @total, @uom_code, @warehouse_id, @cost_center_id, @remarks, @order_id, @base_type, @base_id, @base_line_id, @sub_total, @discount_percent, @total_after_discount, @footer_discount, @item_cost, @created_by, @created_at,
                                      @cost_head_1, @cost_head_2, @cost_head_3, @cost_head_4, @cost_head_5,
                                    @cost_head_1_type, @cost_head_2_type, @cost_head_3_type, @cost_head_4_type, @cost_head_5_type
                                )
                                `);
                    }
                }
            }
            return true;
        } catch (err) {
            console.error('Error creating sales returnrequest items:', err);
            throw new Error('Error creating sales returnrequest items');
        }
    }

    static async getBySelectedId(orderIds, req) {
        try {
            const pool = await getConnection(req);
            const request = pool.request();

            // Construct the query string with parameterized inputs
            //let query = `SELECT  *, status as order_status, remaining_qty as order_quantity FROM sales_delivery_items WHERE status = 1 and delivery_id IN (${orderIds.map((id, index) => '@id' + index).join(', ')})`;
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
    END) AS revenue_account_id,
    (CASE 
        WHEN B.i_gl_account_id = 1 THEN (select ca_account_id from warehouses_accounting where account_id = 12  AND warehouse_id = A.warehouse_id)
        WHEN B.i_gl_account_id = 2 THEN (select ca_account_id from item_groups_accounting where account_id = 12 AND item_group_id = B.item_group_id)
        WHEN B.i_gl_account_id = 3 THEN (select ca_account_id from item_level_accounting where account_id = 12 AND item_id = B.id) 
    
        ELSE '' 
    END) AS return_account_id,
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
          FROM sales_returnrequest_items as A, items as B WHERE A.item_id=B.id AND A.status = 1 and A.request_id IN (${orderIds.map((id, index) => '@id' + index).join(', ')})`;

            // Bind the parameters dynamically
            orderIds.forEach((id, index) => {
                request.input('id' + index, sql.Int, id);
            });

            // Execute the query
            let result = await request.query(query);

            return result.recordset;
        } catch (err) {
            console.error('Error retrieving sales delivery items:', err);
            throw new Error('Error retrieving sales delivery items');
        }
    }

    static async delete(id, req, transaction = null) {
    try {
        const pool = await getConnection(req);
        const request = transaction ? transaction.request() : pool.request();
        
        await request
            .input('id', sql.Int, id)
            .query(`UPDATE sales_returnrequest_items 
                    SET is_deleted = 1 
                    WHERE id = @id`);
    } catch (error) {
        throw new Error(`Error soft-deleting sales return request item: ${error.message}`);
    }
}
}

module.exports = SalesReturnRequestItems;
