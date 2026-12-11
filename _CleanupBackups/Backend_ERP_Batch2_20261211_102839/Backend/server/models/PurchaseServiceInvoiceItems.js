const getConnection = require('../server');
const sql = require('mssql');
const SerialnoSetup = require('./SerialnoSetup');
const BatchesSetup = require('./BatchesSetup');

class PurchaseserviceinvoiceItems {
    static tablename = 'purchase_service_invoice_items';
    constructor(data) {
        this.invoice_id = data.invoice_id;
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
            let result = await pool.request().query('SELECT * FROM purchase_service_invoice_items');
            return result.recordset;
        } catch (err) {
            console.error('Error fetching purchase invoice items:', err);
            throw new Error('Error fetching purchase invoice items');
        }
    }

    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                .query('SELECT * FROM purchase_service_invoice_items WHERE id = @id');
            return result.recordset[0];
        } catch (err) {
            console.error('Error fetching purchase invoice item by ID:', err);
            throw new Error('Error fetching purchase invoice item by ID');
        }
    }

    static async getByBaseId(base_type, base_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('base_type', sql.NVarChar, base_type)
                .input('base_id', sql.Int, base_id)
                .query(`SELECT * FROM ${this.tablename} WHERE base_type = @base_type and base_id = @base_id order by base_line_id, id`);
            return result.recordset;
        } catch (err) {
            console.error('Error fetching serial number by base_id:', err);
            throw new Error('Error fetching serial number by base_id');
        }
    }

    static async getByInvoiceId(id, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                //  .query('SELECT * FROM purchase_service_invoice_items WHERE invoice_id = @id');
                .query(`SELECT A.*, B.status as order_status, B.remaining_qty as order_quantity, C.name as item_name, W.warehouse_code,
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
                         FROM purchase_service_invoice_items as A
                         OUTER APPLY (
                            SELECT TOP 1 status, remaining_qty
                            FROM purchase_orders_items
                            WHERE order_id = A.order_id AND item_id = A.item_id
                         ) AS B
                         LEFT JOIN warehouses AS W ON A.warehouse_id = W.id
                         LEFT JOIN items as C ON A.item_id=C.id
                         WHERE A.invoice_id = @id`);
            return result.recordset;
        } catch (err) {
            console.error('Error fetching purchase invoice item by invoice_id ID:', err);
            throw new Error('Error fetching purchase invoice item by invoice_id ID');
        }
    }

    static async getBySelectedId(orderIds, req) {
        try {
            const pool = await getConnection(req);
            const request = pool.request();

            // Construct the query string with parameterized inputs
            //let query = `SELECT  *, status as order_status, remaining_qty as order_quantity, A.id as unique_id, B.manage_itemby_id, B.name as item_name, B.item_group_id FROM purchase_service_invoice_items WHERE status = 1 and invoice_id IN (${orderIds.map((id, index) => '@id' + index).join(', ')})`;
            let query = `SELECT  A.*, A.status as order_status, A.remaining_qty as order_quantity, A.id as unique_id, B.manage_itemby_id, B.name as item_name, B.item_group_id,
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
                     FROM purchase_service_invoice_items as A, items as B 
                     WHERE A.item_id=B.id AND A.status = 1 and A.invoice_id IN (${orderIds.map((id, index) => '@id' + index).join(', ')})`;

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

    static async create(data, req) {
        try {
            let pool = await getConnection(req);
            let result = await pool.request()
                .input('invoice_id', sql.Int, data.invoice_id)
                .input('item_id', sql.Int, data.item_id)
                .input('item_no', sql.NVarChar, data.item_no)
                .input('quantity', sql.Float, data.quantity)
                .input('unit_price', sql.Float, data.unit_price)
                .input('cog_distr_rule', sql.NVarChar, data.cog_distr_rule)
                .input('discount', sql.Float, data.discount)
                .input('distr_rule', sql.NVarChar, data.distr_rule)
                .input('tax_code', sql.Int, data.tax_code)
                .input('total', sql.Float, data.total)
                .input('uom_code', sql.NVarChar, data.uom_code)
                .input('created_by', sql.Int, data.created_by)
                .input('created_at', sql.DateTime, data.created_at || new Date())
                .input('updated_by', sql.Int, data.updated_by)
                .input('updated_at', sql.DateTime, data.updated_at || new Date())
                .query(`
                    INSERT INTO purchase_service_invoice_items (
                        invoice_id, item_id, item_no, quantity, unit_price, cog_distr_rule, discount, distr_rule, tax_code, total, uom_code, created_by, created_at, updated_by, updated_at
                    ) VALUES (
                        @invoice_id, @item_id, @item_no, @quantity, @unit_price, @cog_distr_rule, @discount, @distr_rule, @tax_code, @total, @uom_code, @created_by, @created_at, @updated_by, @updated_at
                    )
                `);
            return result.recordset;
        } catch (err) {
            console.error('Error creating purchase invoice item:', err);
            throw new Error('Error creating purchase invoice item');
        }
    }

    static async update(id, data, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                .input('invoice_id', sql.Int, data.invoice_id)
                .input('item_id', sql.Int, data.item_id)
                .input('item_no', sql.NVarChar, data.item_no)
                .input('quantity', sql.Float, data.quantity)
                .input('unit_price', sql.Float, data.unit_price)
                .input('cog_distr_rule', sql.NVarChar, data.cog_distr_rule)
                .input('discount', sql.Float, data.discount)
                .input('distr_rule', sql.NVarChar, data.distr_rule)
                .input('tax_code', sql.Int, data.tax_code)
                .input('total', sql.Float, data.total)
                .input('uom_code', sql.NVarChar, data.uom_code)
                .input('created_by', sql.Int, data.created_by)
                .input('created_at', sql.DateTime, data.created_at)
                .input('updated_by', sql.Int, data.updated_by)
                .input('updated_at', sql.DateTime, data.updated_at || new Date())
                .query(`
                    UPDATE purchase_service_invoice_items SET
                        invoice_id = @invoice_id,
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
            console.error('Error updating purchase invoice item:', err);
            throw new Error('Error updating purchase invoice item');
        }
    }

    static async insertMultiple(invoice_id, deliveryItems, userId, req, transaction) {
        try {
            const pool = await getConnection(req);
            //  const request = transaction ? new sql.Request(transaction) : pool.Request();
            for (const data of deliveryItems) {
                // Check if contact person exists
                const checkRequest = transaction ? new sql.Request(transaction) : pool.request();

                // const checkResult = await pool.request()
                const checkResult = await checkRequest
                    .input('id', sql.Int, data.id)
                    .query(`
                        SELECT id FROM purchase_service_invoice_items WHERE id = @id
                    `);
                if (data.item_no != "") {
                    let request = (transaction ? new sql.Request(transaction) : pool.request());
                    //let request = await pool.request();
                    request.input('id', sql.Int, data.id);
                    request.input('invoice_id', sql.Int, invoice_id);
                    request.input('item_id', sql.Int, data.item_id);
                    request.input('item_no', sql.NVarChar, data.item_no);
                    request.input('quantity', sql.Float, data.quantity || null);
                    request.input('unit_price', sql.Float, data.unit_price || null);
                    request.input('cog_distr_rule', sql.NVarChar, data.cog_distr_rule);
                    request.input('discount', sql.Float, data.discount || null);
                    request.input('distr_rule', sql.NVarChar, data.distr_rule);
                    request.input('tax_code', sql.Int, data.tax_code);
                    request.input('tax_rate', sql.Float, data.tax_rate);
                    request.input('tax_amount', sql.Float, data.tax_amount);
                    request.input('total', sql.Float, data.total || null);
                    request.input('uom_code', sql.NVarChar, data.uom_code.toString());
                    request.input('warehouse_id', sql.Int, data.warehouse_id)
                    request.input('cost_center_id', sql.Int, data.cost_center_id)
                    request.input('remarks', sql.Text, data.remarks);
                    request.input('order_id', sql.Int, data.order_id);
                    request.input('remaining_qty', sql.Float, data.quantity || null);
                    request.input('base_type', sql.NVarChar, data.base_type);
                    request.input('base_id', sql.Int, data.base_id);
                    request.input('base_line_id', sql.Int, data.base_line_id);
                    request.input('sub_total', sql.Float, data.sub_total || null);
                    request.input('discount_percent', sql.Float, data.discount_percent || null);
                    request.input('total_after_discount', sql.Float, data.total_after_discount || null);
                    request.input('footer_discount', sql.Float, data.footer_discount || null);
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
                    let result = await request.query(`
                        MERGE INTO ${this.tablename} AS Target
                        USING (SELECT @id AS id) AS Source
                        ON Target.id = Source.id
                        WHEN MATCHED THEN 
                            UPDATE SET 
                                      
                                    invoice_id = @invoice_id,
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
                                    remaining_qty = @remaining_qty,
                                    base_type = @base_type,
                                    base_id = @base_id,
                                    base_line_id = @base_line_id,
                                    sub_total = @sub_total, 
                                    discount_percent = @discount_percent, 
                                    total_after_discount = @total_after_discount, 
                                    footer_discount = @footer_discount,
                                    inventory_account_id = @inventory_account_id,
                                     cost_head_1 = @cost_head_1, 
                                    cost_head_2 = @cost_head_2, 
                                    cost_head_3 = @cost_head_3, 
                                    cost_head_4 = @cost_head_4, 
                                    cost_head_5 = @cost_head_5,
                                     cost_head_1_type = @cost_head_1_type, 
                                    cost_head_2_type = @cost_head_2_type, 
                                    cost_head_3_type = @cost_head_3_type, 
                                    cost_head_4_type = @cost_head_4_type, 
                                    cost_head_5_type = @cost_head_5_type,
                                    updated_by = @updated_by,
                                    updated_at = @updated_at
                                   
                        WHEN NOT MATCHED THEN 
                            INSERT( invoice_id, item_id, item_no, quantity, unit_price, cog_distr_rule, discount, distr_rule, tax_code, tax_rate, tax_amount, total, uom_code, warehouse_id, cost_center_id, remarks, order_id, base_type, base_id, base_line_id, sub_total, discount_percent, total_after_discount, footer_discount, inventory_account_id, created_by, created_at, 
                            cost_head_1, cost_head_2, cost_head_3, cost_head_4, cost_head_5,
                            cost_head_1_type, cost_head_2_type, cost_head_3_type, cost_head_4_type, cost_head_5_type, remaining_qty
                             ) VALUES (@invoice_id, @item_id, @item_no, @quantity, @unit_price, @cog_distr_rule, @discount, @distr_rule, @tax_code, @tax_rate, @tax_amount, @total, @uom_code, @warehouse_id , @cost_center_id, @remarks, @order_id, @base_type, @base_id, @base_line_id, @sub_total, @discount_percent, @total_after_discount, @footer_discount, @inventory_account_id,  @created_by, @created_at, 
                              @cost_head_1, @cost_head_2, @cost_head_3, @cost_head_4, @cost_head_5,
                              @cost_head_1_type, @cost_head_2_type, @cost_head_3_type, @cost_head_4_type, @cost_head_5_type, @remaining_qty
                              );SELECT SCOPE_IDENTITY() AS id
                    `);
                    if (data.id == '') {
                        let base_line_id = result.recordset[0].id;
                        if (data.manage_itemby_id == 2) {
                            console.log("element.serialno_setup.createdBatches:", data?.serialno_setup?.createdBatches);
                            await SerialnoSetup.insertMultiple('purchase_service_invoice', data.invoice_id, data.item_id, data.warehouse_id, base_line_id, data?.serialno_setup?.createdBatches, userId, req, transaction);
                        }
                        else if (data.manage_itemby_id == 3) {
                            console.log("element.batches_setup.createdBatches:", data?.batches_setup?.createdBatches);
                            await BatchesSetup.insertMultiple('purchase_service_invoice', data.invoice_id, data.item_id, data.warehouse_id, base_line_id, data?.batches_setup?.createdBatches, userId, req, transaction);
                        }
                    }
                    // if (checkResult.recordset && checkResult.recordset.length > 0 && data.item_id != "") {
                    //     // If contact person exists, update the record

                    //     request.query(`
                    //                 UPDATE purchase_service_invoice_items SET
                    //                 invoice_id = @invoice_id,
                    //                 item_id = @item_id,
                    //                 item_no = @item_no,
                    //                 quantity = @quantity,
                    //                 unit_price = @unit_price,
                    //                 cog_distr_rule = @cog_distr_rule,
                    //                 discount = @discount,
                    //                 distr_rule = @distr_rule,
                    //                 tax_code = @tax_code,
                    //                 tax_rate = @tax_rate,
                    //                 tax_amount = @tax_amount,
                    //                 total = @total,
                    //                 uom_code = @uom_code,
                    //                 warehouse_id = @warehouse_id,
                    //                 cost_center_id = @cost_center_id,
                    //                 remarks = @remarks,
                    //                 order_id = @order_id,
                    //                 base_type = @base_type,
                    //                 base_id = @base_id,
                    //                 base_line_id = @base_line_id,
                    //                   sub_total = @sub_total, 
                    //                 discount_percent = @discount_percent, 
                    //                 total_after_discount = @total_after_discount, 
                    //                 footer_discount = @footer_discount,
                    //                 updated_by = @updated_by,
                    //                 updated_at = @updated_at
                    //                 WHERE id = @id
                    //             `);
                    // } else {
                    //     // If contact person does not exist, insert a new record


                    //     request.query(`
                    //             INSERT INTO purchase_service_invoice_items (
                    //                 invoice_id, item_id, item_no, quantity, unit_price, cog_distr_rule, discount, distr_rule, tax_code, tax_rate, tax_amount, total, uom_code, warehouse_id, cost_center_id, remarks, order_id, base_type, base_id, base_line_id, sub_total, discount_percent, total_after_discount, footer_discount, created_by, created_at
                    //             ) VALUES (
                    //                 @invoice_id, @item_id, @item_no, @quantity, @unit_price, @cog_distr_rule, @discount, @distr_rule, @tax_code, @tax_rate, @tax_amount, @total, @uom_code, @warehouse_id , @cost_center_id, @remarks, @order_id, @base_type, @base_id, @base_line_id, @sub_total, @discount_percent, @total_after_discount, @footer_discount, @created_by, @created_at
                    //             )
                    //             `);
                    // }
                }
            }
            return true;
        } catch (err) {
            console.error('Error creating purchase invoice items:', err);
            throw new Error('Error creating purchase invoice items');
        }
    }

    // static async delete(id, req) {
    //     try {
    //         const pool = await getConnection(req);
    //         await pool.request()
    //             .input('id', sql.Int, id)
    //             .query('DELETE FROM purchase_service_invoice_items WHERE id = @id');
    //     } catch (error) {
    //         throw new Error(`Error deleting purchase enquiry items: ${error.message}`);
    //     }
    // }

    static async delete(id, req, transaction = null) {
        try {
            const pool = await getConnection(req);
            const request = transaction ? transaction.request() : pool.request();

            await request
                .input('id', sql.Int, id)
                .query(`UPDATE purchase_service_invoice_items 
                    SET is_deleted = 1 
                    WHERE id = @id`);
        } catch (error) {
            throw new Error(`Error soft-deleting purchase invoice item: ${error.message}`);
        }
    }
}

module.exports = PurchaseserviceinvoiceItems;