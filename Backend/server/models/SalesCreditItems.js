const getConnection = require('../server');
const sql = require('mssql');

class SalesCreditItems {
    static tablename = 'sales_creditmemo_items';

    constructor(data) {
        // Constructor logic if needed
    }

    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
            return result.recordset;
        } catch (err) {
            console.error('Error fetching sales credit items:', err);
            throw new Error('Error fetching sales credit items');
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
            console.error('Error fetching sales credit item by ID:', err);
            throw new Error('Error fetching sales credit item by ID');
        }
    }

    static async getByInvoiceId(id, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                // .query(`
                //     SELECT A.*, B.status as order_status, B.remaining_qty as order_quantity 
                //     FROM ${this.tablename} as A 
                //     LEFT JOIN sales_invoice_items AS B ON A.invoice_id = B.invoice_id AND A.item_id = B.item_id 
                //     WHERE A.creditmemo_id = @id
                // `);
                .query(`SELECT A.*, B.status as order_status, B.remaining_qty as order_quantity, C.name AS item_name, C.item_code, D.name as uom_name, F.name as tax_name,    W.warehouse_code,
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
                FROM  ${this.tablename} as A 
                LEFT JOIN sales_invoice_items AS B ON A.invoice_id=B.invoice_id AND A.item_id = B.item_id 
                LEFT JOIN items AS C ON A.item_id=C.id 
                LEFT JOIN uom_groups AS D ON A.uom_code=D.id
                 LEFT JOIN tax_groups AS F ON A.tax_code=F.id
                  LEFT JOIN warehouses AS W ON A.warehouse_id = W.id
                WHERE A.creditmemo_id = @id`);
            return result.recordset;
        } catch (err) {
            console.error('Error fetching sales credit item by credit_id ID:', err);
            throw new Error('Error fetching sales credit item by credit_id ID');
        }
    }

    static async create(data, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('credit_id', sql.Int, data.credit_id)
                .input('item_id', sql.Int, data.item_id)
                .input('item_no', sql.NVarChar, data.item_no)
                .input('quantity', sql.Float, data.quantity)
                .input('unit_price', sql.Float, data.unit_price)
                .input('mrp_unit_price', sql.Float, data.mrp_unit_price)
                .input('selling_price', sql.Float, data.selling_price)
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
                    INSERT INTO ${this.tablename} (
                        credit_id, item_id, item_no, quantity, unit_price, mrp_unit_price, selling_price, cog_distr_rule, discount, distr_rule, tax_code, total, uom_code, created_by, created_at, updated_by, updated_at
                    ) VALUES (
                        @credit_id, @item_id, @item_no, @quantity, @unit_price, @mrp_unit_price, @selling_price, @cog_distr_rule, @discount, @distr_rule, @tax_code, @total, @uom_code, @created_by, @created_at, @updated_by, @updated_at
                    )
                `);
            return result.recordset;
        } catch (err) {
            console.error('Error creating sales credit item:', err);
            throw new Error('Error creating sales credit item');
        }
    }

    static async update(id, data, req) {
        try {
            const pool = await getConnection(req);
            await pool.request()
                .input('id', sql.Int, id)
                .input('credit_id', sql.Int, data.credit_id)
                .input('item_id', sql.Int, data.item_id)
                .input('item_no', sql.NVarChar, data.item_no)
                .input('quantity', sql.Float, data.quantity)
                .input('unit_price', sql.Float, data.unit_price)
                .input('mrp_unit_price', sql.Float, data.mrp_unit_price)
                .input('selling_price', sql.Float, data.selling_price)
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
                    UPDATE ${this.tablename} SET
                        credit_id = @credit_id,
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
        } catch (err) {
            console.error('Error updating sales credit item:', err);
            throw new Error('Error updating sales credit item');
        }
    }

    static async insertMultiple(credit_id, creditItems, userId, req, transaction) {
        try {
            const pool = await getConnection(req);
            for (const data of creditItems) {

                const checkResult = await pool.request()
                    .input('id', sql.Int, data.id)
                    .query(`
                    SELECT id FROM ${this.tablename} WHERE id = @id
                `);
                if (data.item_no != "") {
                    console.log("data.tax_code:", data.tax_code)
                    let request = transaction ? new sql.Request(transaction) : pool.request();
                    request
                        .input('creditmemo_id', sql.Int, credit_id)
                        .input('item_id', sql.Int, data.item_id)
                        .input('item_no', sql.NVarChar, data.item_no)
                        .input('quantity', sql.Float, data.quantity || null)
                        .input('unit_price', sql.Float, data.unit_price || null)
                        .input('mrp_unit_price', sql.Float, data.mrp_unit_price || null)
                        .input('selling_price', sql.Float, data.selling_price || null)
                        .input('cog_distr_rule', sql.NVarChar, data.cog_distr_rule)
                        .input('discount', sql.Float, data.discount || null)
                        .input('distr_rule', sql.NVarChar, data.distr_rule || null)
                        .input('tax_code', sql.Int, data.tax_code || null)
                        .input('tax_rate', sql.Float, data.tax_rate || null)
                        .input('tax_amount', sql.Float, data.tax_amount || null)
                        .input('total', sql.Float, data.total || null)
                        .input('uom_code', sql.NVarChar, data.uom_code.toString() || null)
                        .input('warehouse_id', sql.Int, data.warehouse_id || null)
                        .input('cost_center_id', sql.Int, data.cost_center_id || null)
                        .input('remarks', sql.Text, data.remarks || null)
                        .input('invoice_id', sql.Int, data.invoice_id || null)
                        .input('base_type', sql.NVarChar, data.base_type || null)
                        .input('base_id', sql.Int, data.base_id || null)
                        .input('base_line_id', sql.Int, data.base_line_id || null)
                        .input('sub_total', sql.Float, data.sub_total || null)
                        .input('discount_percent', sql.Float, data.discount_percent || null)
                        .input('total_after_discount', sql.Float, data.total_after_discount || null)
                        .input('footer_discount', sql.Float, data.footer_discount || null)
                        .input('item_cost', sql.Float, data.item_cost || null)
                        .input('created_by', sql.Int, userId)
                        .input('created_at', sql.DateTime, data.created_at || new Date())
                        .input('updated_by', sql.Int, userId)
                        .input('updated_at', sql.DateTime, data.updated_at || new Date())
                        .input('cost_head_1', sql.Int, data.cost_head_1 || null)
                        .input('cost_head_2', sql.Int, data.cost_head_2 || null)
                        .input('cost_head_3', sql.Int, data.cost_head_3 || null)
                        .input('cost_head_4', sql.Int, data.cost_head_4 || null)
                        .input('cost_head_5', sql.Int, data.cost_head_5 || null)
                        .input('cost_head_1_type', sql.NVarChar, data.cost_head_1_type || null)
                        .input('cost_head_2_type', sql.NVarChar, data.cost_head_2_type || null)
                        .input('cost_head_3_type', sql.NVarChar, data.cost_head_3_type || null)
                        .input('cost_head_4_type', sql.NVarChar, data.cost_head_4_type || null)
                        .input('cost_head_5_type', sql.NVarChar, data.cost_head_5_type || null)
                    if (checkResult.recordset.length > 0 && data.item_id != "") {
                        await request.input('id', sql.Int, data.id).query(`
                            UPDATE ${this.tablename} SET
                            creditmemo_id = @creditmemo_id,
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
                                invoice_id = @invoice_id,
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
                        await request.query(`
                            INSERT INTO ${this.tablename} (
                                creditmemo_id, item_id, item_no, quantity, unit_price, mrp_unit_price, selling_price, cog_distr_rule, discount, distr_rule, tax_code,
                                 tax_rate, tax_amount, total, uom_code, warehouse_id, cost_center_id, remarks, invoice_id, base_type, base_id, base_line_id, 
                                 sub_total, discount_percent, total_after_discount, footer_discount,item_cost, created_by, created_at, updated_by, updated_at, 
                                 cost_head_1, cost_head_2, cost_head_3, cost_head_4, cost_head_5,
                                 cost_head_1_type, cost_head_2_type, cost_head_3_type, cost_head_4_type, cost_head_5_type
                            ) VALUES (
                                @creditmemo_id, @item_id, @item_no, @quantity, @unit_price, @mrp_unit_price, @selling_price, @cog_distr_rule, @discount, @distr_rule, @tax_code,
                                 @tax_rate, @tax_amount, @total, @uom_code, @warehouse_id, @cost_center_id, @remarks, @invoice_id, @base_type, @base_id, @base_line_id, 
                                 @sub_total, @discount_percent, @total_after_discount, @footer_discount, @item_cost, @created_by, @created_at, @updated_by, @updated_at, 
                                 @cost_head_1, @cost_head_2, @cost_head_3, @cost_head_4, @cost_head_5,
                                 @cost_head_1_type, @cost_head_2_type, @cost_head_3_type, @cost_head_4_type, @cost_head_5_type
                            )
                        `);
                    }
                }
            }
            return true;
        } catch (err) {
            console.error('Error creating sales credit items:', err);
            throw new Error('Error creating sales credit items');
        }
    }

    static async delete(id, req, transaction = null) {
    try {
        const pool = await getConnection(req);
        const request = transaction ? transaction.request() : pool.request();
        
        await request
            .input('id', sql.Int, id)
            .query(`UPDATE sales_creditmemo_items 
                    SET is_deleted = 1 
                    WHERE id = @id`);
    } catch (error) {
        throw new Error(`Error soft-deleting sales credit memo item: ${error.message}`);
    }
}
}

module.exports = SalesCreditItems;
