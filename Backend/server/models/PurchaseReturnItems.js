const getConnection = require('../server');
const sql = require('mssql');

class PurchaseReturnItems {
    constructor(data) {
        this.return_id = data.return_id;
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
            let result = await pool.request().query('SELECT * FROM purchase_return_items');
            return result.recordset;
        } catch (err) {
            console.error('Error fetching purchase return items:', err);
            throw new Error('Error fetching purchase return items');
        }
    }

    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                .query('SELECT * FROM purchase_return_items WHERE id = @id');
            return result.recordset[0];
        } catch (err) {
            console.error('Error fetching purchase return item by ID:', err);
            throw new Error('Error fetching purchase return item by ID');
        }
    }

    static async getByDeliveryId(id, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                //  .query('SELECT * FROM purchase_return_items WHERE return_id = @id');
                .query(`SELECT A.*, B.status as order_status, B.remaining_qty as order_quantity,W.warehouse_code,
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
                         FROM purchase_return_items as A LEFT JOIN warehouses AS W ON A.warehouse_id = W.id  LEFT JOIN sales_orders_items AS B ON A.order_id=B.order_id AND A.item_id = B.item_id WHERE A.return_id = @id`);
            return result.recordset;
        } catch (err) {
            console.error('Error fetching purchase return item by return_id ID:', err);
            throw new Error('Error fetching purchase return item by return_id ID');
        }
    }

    static async create(data, req) {
        try {
            let pool = await sql.connect(config);
            let result = await pool.request()
                .input('return_id', sql.Int, data.return_id)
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
                .input('created_by', sql.Int, data.created_by)
                .input('created_at', sql.DateTime, data.created_at || new Date())
                .input('updated_by', sql.Int, data.updated_by)
                .input('updated_at', sql.DateTime, data.updated_at || new Date())
                .query(`
                    INSERT INTO purchase_return_items (
                        return_id, item_id, item_no, quantity, unit_price, cog_distr_rule, discount, distr_rule, tax_code, total, uom_code, created_by, created_at, updated_by, updated_at
                    ) VALUES (
                        @return_id, @item_id, @item_no, @quantity, @unit_price, @cog_distr_rule, @discount, @distr_rule, @tax_code, @total, @uom_code, @created_by, @created_at, @updated_by, @updated_at
                    )
                `);
            return result.recordset;
        } catch (err) {
            console.error('Error creating purchase return item:', err);
            throw new Error('Error creating purchase return item');
        }
    }

    static async update(id, data, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                .input('return_id', sql.Int, data.return_id)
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
                .input('created_by', sql.Int, data.created_by)
                .input('created_at', sql.DateTime, data.created_at)
                .input('updated_by', sql.Int, data.updated_by)
                .input('updated_at', sql.DateTime, data.updated_at || new Date())
                .query(`
                    UPDATE purchase_return_items SET
                        return_id = @return_id,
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
                        created_by = @created_by,
                        created_at = @created_at,
                        updated_by = @updated_by,
                        updated_at = @updated_at
                    WHERE id = @id
                `);
            return result.recordset;
        } catch (err) {
            console.error('Error updating purchase return item:', err);
            throw new Error('Error updating purchase return item');
        }
    }

    static async insertMultiple(return_id, deliveryItems, userId, req, transaction) {
        try {
            const pool = await getConnection(req);
            for (const data of deliveryItems) {
                // Check if contact person exists
                const checkResult = await pool.request()
                    .input('id', sql.Int, data.id)
                    .query(`
                        SELECT id FROM purchase_return_items WHERE id = @id
                    `);
                if (data.item_no != "") {
                    let request = transaction ? new sql.Request(transaction) : pool.request();
                    request.input('id', sql.Int, data.id);
                    request.input('return_id', sql.Int, return_id);
                    request.input('item_id', sql.Int, data.item_id);
                    request.input('item_no', sql.NVarChar, data.item_no);
                    request.input('quantity', sql.Float, data.quantity || null);
                    request.input('unit_price', sql.Float, data.unit_price || null);
                    request.input('cog_distr_rule', sql.NVarChar, data.cog_distr_rule);
                    request.input('discount', sql.Float, data.discount || null);
                    request.input('distr_rule', sql.NVarChar, data.distr_rule || null);
                    request.input('tax_code', sql.Int, data.tax_code || null);
                    request.input('tax_rate', sql.Float, data.tax_rate || null);
                    request.input('tax_amount', sql.Float, data.tax_amount || null);
                    request.input('total', sql.Float, data.total || null);
                    request.input('uom_code', sql.NVarChar, data.uom_code.toString());
                    request.input('warehouse_id', sql.Int, data.warehouse_id)
                    request.input('cost_center_id', sql.Int, data.cost_center_id)
                    request.input('remarks', sql.Text, data.remarks);
                    request.input('order_id', sql.Int, data.order_id);
                    request.input('base_type', sql.NVarChar, data.base_type);
                    request.input('base_id', sql.Int, data.base_id);
                    request.input('base_line_id', sql.Int, data.base_line_id);
                    request.input('inventory_account_id', sql.Int, data.inventory_account_id || null)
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
                                    UPDATE purchase_return_items SET
                                    return_id = @return_id,
                                    item_id = @item_id,
                                    item_no = @item_no,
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
                                    order_id = @order_id,
                                    base_type = @base_type,
                                    base_id = @base_id,
                                    base_line_id = @base_line_id,
                                    inventory_account_id = @inventory_account_id,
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
                                INSERT INTO purchase_return_items (
                                    return_id, item_id, item_no, quantity, unit_price, cog_distr_rule, discount, distr_rule, tax_code, tax_rate, tax_amount, total, uom_code,warehouse_id, cost_center_id, remarks, order_id, base_type, base_id, base_line_id, inventory_account_id, created_by, created_at, 
                                    cost_head_1, cost_head_2, cost_head_3, cost_head_4, cost_head_5,
                                    cost_head_1_type, cost_head_2_type, cost_head_3_type, cost_head_4_type, cost_head_5_type
                                ) VALUES (
                                    @return_id, @item_id, @item_no, @quantity, @unit_price, @cog_distr_rule, @discount, @distr_rule, @tax_code, @tax_rate, @tax_amount, @total, @uom_code, @warehouse_id, @cost_center_id, @remarks, @order_id, @base_type, @base_id, @base_line_id, @inventory_account_id, @created_by, @created_at, 
                                    @cost_head_1, @cost_head_2, @cost_head_3, @cost_head_4, @cost_head_5,
                                    @cost_head_1_type, @cost_head_2_type, @cost_head_3_type, @cost_head_4_type, @cost_head_5_type
                                )
                                `);
                    }
                }
            }
            return true;
        } catch (err) {
            console.error('Error creating purchase return items:', err);
            throw new Error('Error creating purchase return items');
        }
    }

    static async delete(id, req, transaction = null) {
    try {
        const pool = await getConnection(req);
        const request = transaction ? transaction.request() : pool.request();
        
        await request
            .input('id', sql.Int, id)
            .query(`UPDATE purchase_return_items 
                    SET is_deleted = 1 
                    WHERE id = @id`);
    } catch (error) {
        throw new Error(`Error soft-deleting purchase return item: ${error.message}`);
    }
}
}

module.exports = PurchaseReturnItems;
