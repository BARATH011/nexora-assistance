const getConnection = require('../server');
const sql = require('mssql');
const SerialnoSales = require('./SerialnoSales');
const BatchesSales = require('./BatchesSales');

class SalesInvoiceItems {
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
            let result = await pool.request().query('SELECT * FROM sales_invoice_items');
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
                .query('SELECT * FROM sales_invoice_items WHERE id = @id');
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
                .query(`SELECT A.*,A.quantity as invoice_qty, B.status as order_status, B.remaining_qty as rs, C.name as item_name, C.item_no as item_code, D.name as uom_name, F.name as tax_name, W.warehouse_code,
                    W.warehouse_name,
                    W.location_id,
                    (CASE 
                        WHEN C.i_gl_account_id = 1 THEN (select ca_account_id from warehouses_accounting where account_id = 4 AND warehouse_id = A.warehouse_id)
                        WHEN C.i_gl_account_id = 2 THEN (select ca_account_id from item_groups_accounting where account_id = 4 AND item_group_id = C.item_group_id)
                        WHEN C.i_gl_account_id = 3 THEN (select ca_account_id from item_level_accounting where account_id = 4 AND item_id = C.id) 
                        ELSE NULL 
                    END) AS inventory_account_id,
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
                FROM sales_invoice_items as A 
                    LEFT JOIN sales_orders_items AS B ON A.base_id=B.order_id and A.base_type='sales_orders' AND A.item_id = B.item_id 
                LEFT JOIN items AS C ON A.item_id=C.id 
                LEFT JOIN uom_groups AS D ON A.uom_code=D.id
                 LEFT JOIN tax_groups AS F ON A.tax_code=F.id
                   LEFT JOIN warehouses AS W ON A.warehouse_id = W.id
                WHERE A.invoice_id = @id`);
//   LEFT JOIN sales_orders_items AS B ON A.order_id=B.order_id AND A.item_id = B.item_id 
            return result.recordset;
        } catch (err) {
            console.error('Error fetching sales invoice item by invoice_id ID:', err);
            throw new Error('Error fetching sales invoice item by invoice_id ID');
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
                .input('motor_warranty', sql.Int, data.motor_warranty || null)
                .input('other_parts_warranty', sql.Int, data.other_parts_warranty || null)
                .input('motor_warranty_period_end_date', sql.Date, data.motor_warranty_period_end_date || null)
                .input('other_parts_warranty_period_end_date', sql.Date, data.other_parts_warranty_period_end_date || null)
                .query(`
                    INSERT INTO sales_invoice_items (
                        invoice_id, item_id, item_no, quantity, unit_price, mrp_unit_price, selling_price, cog_distr_rule, discount, distr_rule, tax_code, total, uom_code, created_by, created_at, updated_by, updated_at, motor_warranty, other_parts_warranty, motor_warranty_period_end_date, other_parts_warranty_period_end_date
                    ) VALUES (
                        @invoice_id, @item_id, @item_no, @quantity, @unit_price, @mrp_unit_price, @selling_price, @cog_distr_rule, @discount, @distr_rule, @tax_code, @total, @uom_code, @created_by, @created_at, @updated_by, @updated_at, @motor_warranty, @other_parts_warranty, @motor_warranty_period_end_date, @other_parts_warranty_period_end_date
                    )
                `);
            return result.recordset;
        } catch (err) {
            console.error('Error creating sales invoice item:', err);
            throw new Error('Error creating sales invoice item');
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
                .input('motor_warranty', sql.Int, data.motor_warranty || null)
                .input('other_parts_warranty', sql.Int, data.other_parts_warranty || null)
                .input('motor_warranty_period_end_date', sql.Date, data.motor_warranty_period_end_date || null)
                .input('other_parts_warranty_period_end_date', sql.Date, data.other_parts_warranty_period_end_date || null)
                .query(`
                    UPDATE sales_invoice_items SET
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
                        total = @total,
                        uom_code = @uom_code,
                        created_by = @created_by,
                        created_at = @created_at,
                        updated_by = @updated_by,
                        updated_at = @updated_at,
                        motor_warranty = @motor_warranty,
                        other_parts_warranty = @other_parts_warranty,
                        motor_warranty_period_end_date = @motor_warranty_period_end_date,
                        other_parts_warranty_period_end_date = @other_parts_warranty_period_end_date
                    WHERE id = @id
                `);
            return result.recordset;
        } catch (err) {
            console.error('Error updating sales invoice item:', err);
            throw new Error('Error updating sales invoice item');
        }
    }

static async insertMultiple(invoice_id, invoiceItems, userId, req, transaction) {
    try {
        const pool = await getConnection(req);
        for (const data of invoiceItems) {
            // ============ CRITICAL FIX: Convert tax_code to string ============
    
            let taxCode = data.tax_code;
            if (taxCode !== undefined && taxCode !== null && taxCode !== '') {
                taxCode = String(taxCode); // Convert number to string
            } else {
                taxCode = ''; 
            }
            if(data.motor_warranty_period_end_date == "NaN-NaN-NaN" || data.motor_warranty_period_end_date == "N/A" ||!data.motor_warranty_period_end_date){
                data.motor_warranty_period_end_date = null;
            }
            if(data.other_parts_warranty_period_end_date == "NaN-NaN-NaN" || data.other_parts_warranty_period_end_date == "N/A" || !data.other_parts_warranty_period_end_date){
                data.other_parts_warranty_period_end_date = null;
            }
            
            // Also sanitize uom_code to prevent toString() error
            let uomCode = data.uom_code;
            if (uomCode !== undefined && uomCode !== null && uomCode !== '') {
                uomCode = String(uomCode);
            } else {
                uomCode = null;
            }

            // Check if item exists
            const checkResult = await pool.request()
                .input('id', sql.Int, data.id)
                .query(`
                    SELECT id FROM sales_invoice_items WHERE id = @id
                `);
            
            if (data.item_no != "") {
                let request = transaction ? new sql.Request(transaction) : pool.request();
                request.input('id', sql.Int, data.id);
                request.input('invoice_id', sql.Int, invoice_id);
                request.input('item_id', sql.Int, data.item_id);
                request.input('item_no', sql.NVarChar, data.item_no);
                request.input('quantity', sql.Float, parseFloat(data.quantity) || null);
                request.input('unit_price', sql.Float, parseFloat(data.unit_price) || null);
                request.input('mrp_unit_price', sql.Float, parseFloat(data.mrp_unit_price) || null);
                request.input('selling_price', sql.Float, parseFloat(data.selling_price) || null);
                request.input('sold_price', sql.Float, parseFloat(data.sold_price) || null);
                request.input('cog_distr_rule', sql.NVarChar, data.cog_distr_rule || null);
                request.input('discount', sql.Float, parseFloat(data.discount) || null);
                request.input('distr_rule', sql.NVarChar, data.distr_rule || null);
                // ============ USE THE SANITIZED taxCode VARIABLE ============
                request.input('tax_code', sql.NVarChar, taxCode);
                request.input('tax_rate', sql.Float, parseFloat(data.tax_rate) || null);
                request.input('tax_amount', sql.Float, parseFloat(data.tax_amount) || null);
                request.input('total', sql.Float, parseFloat(data.total) || null);
                // ============ USE THE SANITIZED uomCode VARIABLE ============
                request.input('uom_code', sql.NVarChar, uomCode);
                request.input('warehouse_id', sql.Int, data.warehouse_id || null);
                request.input('cost_center_id', sql.Int, data.cost_center_id || null);
                request.input('remarks', sql.Text, data.remarks || null);
                request.input('remaining_qty', sql.Float, parseFloat(data.quantity) || null);
                request.input('order_id', sql.Int, data.order_id || null);
                request.input('base_type', sql.NVarChar, data.base_type || null);
                request.input('base_id', sql.Int, data.base_id || null);
                request.input('base_line_id', sql.Int, data.base_line_id || null);
                request.input('sub_total', sql.Float, parseFloat(data.sub_total) || null);
                request.input('discount_percent', sql.Float, parseFloat(data.discount_percent) || null);
                request.input('total_after_discount', sql.Float, parseFloat(data.total_after_discount) || null);
                request.input('footer_discount', sql.Float, parseFloat(data.footer_discount) || null);
                request.input('item_cost', sql.Float, parseFloat(data.item_cost) || null);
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
                request.input('technical_specification', sql.NVarChar(sql.MAX), data.technical_specification || null);
                request.input('motor_warranty', sql.Int, data.motor_warranty || null);
                request.input('other_parts_warranty', sql.Int, data.other_parts_warranty || null);
                request.input('motor_warranty_period_end_date', sql.Date, data.motor_warranty_period_end_date || null);
                request.input('other_parts_warranty_period_end_date', sql.Date, data.other_parts_warranty_period_end_date || null);

                if (checkResult.recordset.length > 0 && data.item_id != "") {
                 
                    await request.query(`
                        UPDATE sales_invoice_items SET
                            invoice_id = @invoice_id,
                            item_id = @item_id,
                            item_no = @item_no,
                            quantity = @quantity,
                            unit_price = @unit_price,
                            mrp_unit_price = @mrp_unit_price,
                            selling_price = @selling_price,
                            sold_price = @sold_price,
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
                            cost_head_5_type = @cost_head_5_type,
                            technical_specification = @technical_specification,
                            motor_warranty = @motor_warranty,
                            other_parts_warranty = @other_parts_warranty,
                            motor_warranty_period_end_date = @motor_warranty_period_end_date,
                            other_parts_warranty_period_end_date = @other_parts_warranty_period_end_date
                        WHERE id = @id
                    `);
                } else {
                    // Insert new record
                    let result = await request.query(`
                        INSERT INTO sales_invoice_items (
                            invoice_id, item_id, item_no, quantity, unit_price, mrp_unit_price, 
                            selling_price, sold_price, cog_distr_rule, discount, distr_rule, tax_code, tax_rate, 
                            tax_amount, total, uom_code, warehouse_id, cost_center_id, remarks, 
                            order_id, base_type, base_id, base_line_id, sub_total, discount_percent, 
                            total_after_discount, footer_discount, item_cost, created_by, created_at,
                            cost_head_1, cost_head_2, cost_head_3, cost_head_4, cost_head_5,
                            cost_head_1_type, cost_head_2_type, cost_head_3_type, cost_head_4_type, 
                            cost_head_5_type, technical_specification, remaining_qty,motor_warranty,
                            other_parts_warranty,motor_warranty_period_end_date,other_parts_warranty_period_end_date
                        ) VALUES (
                            @invoice_id, @item_id, @item_no, @quantity, @unit_price, @mrp_unit_price, 
                            @selling_price, @sold_price, @cog_distr_rule, @discount, @distr_rule, @tax_code, @tax_rate, 
                            @tax_amount, @total, @uom_code, @warehouse_id, @cost_center_id, @remarks, 
                            @order_id, @base_type, @base_id, @base_line_id, @sub_total, @discount_percent, 
                            @total_after_discount, @footer_discount, @item_cost, @created_by, @created_at,
                            @cost_head_1, @cost_head_2, @cost_head_3, @cost_head_4, @cost_head_5,
                            @cost_head_1_type, @cost_head_2_type, @cost_head_3_type, @cost_head_4_type, 
                            @cost_head_5_type, @technical_specification, @remaining_qty,@motor_warranty,
                            @other_parts_warranty,@motor_warranty_period_end_date,@other_parts_warranty_period_end_date
                        ); SELECT SCOPE_IDENTITY() AS id
                    `);
                    
                    let item_line_id = result.recordset[0].id;
                    if (data.manage_itemby_id == 2) {
                        const serialItems = data?.serialno_setup?.selectedSerialBatch;
                        console.log("serialno_setup selectedSerialBatch:", serialItems);
                        if (serialItems && Array.isArray(serialItems) && serialItems.length > 0) {
                            await SerialnoSales.insertMultiple('sales_invoice', invoice_id, item_line_id, serialItems, userId, req, transaction);
                        }
                    }
                    else if (data.manage_itemby_id == 3) {
                        const batchItems = data?.batches_setup?.selectedSerialBatch;
                        console.log("batches_setup selectedSerialBatch:", batchItems);
                        if (batchItems && Array.isArray(batchItems) && batchItems.length > 0) {
                            await BatchesSales.insertMultiple('sales_invoice', invoice_id, item_line_id, batchItems, userId, req, transaction);
                        }
                    }
                }
            }
        }
        return true;
    } catch (err) {
        console.error('Error creating sales invoice items:', err);
        throw new Error('Error creating sales invoice items');
    }
}

    // static async getBySelectedId(orderIds, req) {
    //     try {
    //         const pool = await getConnection(req);
    //         const request = pool.request();

    //         // Construct the query string with parameterized inputs
    //         //let query = `SELECT  *, status as order_status, remaining_qty as order_quantity FROM sales_invoice_items WHERE status = 1 and invoice_id IN (${orderIds.map((id, index) => '@id' + index).join(', ')})`;
    //         let query = `SELECT  A.*, A.status as order_status, A.remaining_qty as order_quantity, A.id as unique_id, B.manage_itemby_id, B.name as item_name, B.item_group_id, 
    //                     (CASE 
    //                         WHEN B.i_gl_account_id = 1 THEN (select ca_account_id from warehouses_accounting where account_id = 4  AND warehouse_id = A.warehouse_id)
    //                         WHEN B.i_gl_account_id = 2 THEN (select ca_account_id from item_groups_accounting where account_id = 4 AND item_group_id = B.item_group_id)
    //                         WHEN B.i_gl_account_id = 3 THEN (select ca_account_id from item_level_accounting where account_id = 4 AND item_id = B.id) 
                        
    //                         ELSE '' 
    //                     END) AS inventory_account_id,
    //                     (CASE 
    //                         WHEN B.i_gl_account_id = 1 THEN (select ca_account_id from warehouses_accounting where account_id = 5  AND warehouse_id = A.warehouse_id)
    //                         WHEN B.i_gl_account_id = 2 THEN (select ca_account_id from item_groups_accounting where account_id = 5 AND item_group_id = B.item_group_id)
    //                         WHEN B.i_gl_account_id = 3 THEN (select ca_account_id from item_level_accounting where account_id = 5 AND item_id = B.id) 
                        
    //                         ELSE '' 
    //                     END) AS costofgoods_account_id,
    //                     (CASE 
    //                         WHEN B.i_gl_account_id = 1 THEN (select ca_account_id from warehouses_accounting where account_id = 3  AND warehouse_id = A.warehouse_id)
    //                         WHEN B.i_gl_account_id = 2 THEN (select ca_account_id from item_groups_accounting where account_id = 3 AND item_group_id = B.item_group_id)
    //                         WHEN B.i_gl_account_id = 3 THEN (select ca_account_id from item_level_accounting where account_id = 3 AND item_id = B.id) 
                        
    //                         ELSE '' 
    //                     END) AS revenue_account_id,
    //                     (CASE 
    //                         WHEN B.i_gl_account_id = 1 THEN (select ca_account_id from warehouses_accounting where account_id = 12  AND warehouse_id = A.warehouse_id)
    //                         WHEN B.i_gl_account_id = 2 THEN (select ca_account_id from item_groups_accounting where account_id = 12 AND item_group_id = B.item_group_id)
    //                         WHEN B.i_gl_account_id = 3 THEN (select ca_account_id from item_level_accounting where account_id = 12 AND item_id = B.id) 
                        
    //                         ELSE '' 
    //                     END) AS return_account_id,
    //                     (CASE 
    //                         WHEN A.cost_head_1_type = 'Cost Profit' THEN (SELECT cost_center_code FROM cost_profit_center WHERE id = A.cost_head_1)
    //                         WHEN A.cost_head_1_type = 'Distribution Rule' THEN (select distribution_code from distribution_rules WHERE id = A.cost_head_1)
    //                         ELSE '' 
    //                     END) AS cost_head_1_code,
    //                     (CASE 
    //                         WHEN A.cost_head_2_type = 'Cost Profit' THEN (SELECT cost_center_code FROM cost_profit_center WHERE id = A.cost_head_2)
    //                         WHEN A.cost_head_2_type = 'Distribution Rule' THEN (select distribution_code from distribution_rules WHERE id = A.cost_head_2)
    //                         ELSE '' 
    //                     END) AS cost_head_2_code,
    //                     (CASE 
    //                         WHEN A.cost_head_3_type = 'Cost Profit' THEN (SELECT cost_center_code FROM cost_profit_center WHERE id = A.cost_head_3)
    //                         WHEN A.cost_head_3_type = 'Distribution Rule' THEN (select distribution_code from distribution_rules WHERE id = A.cost_head_3)
    //                         ELSE '' 
    //                     END) AS cost_head_3_code,
    //                     (CASE 
    //                         WHEN A.cost_head_4_type = 'Cost Profit' THEN (SELECT cost_center_code FROM cost_profit_center WHERE id = A.cost_head_4)
    //                         WHEN A.cost_head_4_type = 'Distribution Rule' THEN (select distribution_code from distribution_rules WHERE id = A.cost_head_4)
    //                         ELSE '' 
    //                     END) AS cost_head_4_code,
    //                     (CASE 
    //                         WHEN A.cost_head_5_type = 'Cost Profit' THEN (SELECT cost_center_code FROM cost_profit_center WHERE id = A.cost_head_5)
    //                         WHEN A.cost_head_5_type = 'Distribution Rule' THEN (select distribution_code from distribution_rules WHERE id = A.cost_head_5)
    //                         ELSE '' 
    //                     END) AS cost_head_5_code
    //       FROM sales_invoice_items as A, items as B WHERE A.item_id=B.id AND A.status = 1 and A.invoice_id IN (${orderIds.map((id, index) => '@id' + index).join(', ')})`;


    //         // Bind the parameters dynamically
    //         orderIds.forEach((id, index) => {
    //             request.input('id' + index, sql.Int, id);
    //         });

    //         // Execute the query
    //         let result = await request.query(query);

    //         return result.recordset;
    //     } catch (err) {
    //         console.error('Error retrieving sales invoice items:', err);
    //         throw new Error('Error retrieving sales invoice items');
    //     }
    // }
    
    static async decrementRemainingQty(creditItems, userId, req, transaction) {
        try {
            const pool = await getConnection(req);
            for (const item of creditItems) {
                if (!item.base_line_id || String(item.base_type).toLowerCase() !== 'invoice') continue;
                const request = transaction ? new sql.Request(transaction) : pool.request();
                await request
                    .input('id', sql.Int, item.base_line_id)
                    .input('qty', sql.Float, parseFloat(item.quantity) || 0)
                    .input('updated_by', sql.Int, userId)
                    .query(`
                    UPDATE sales_invoice_items
                    SET remaining_qty = CASE 
                            WHEN ISNULL(remaining_qty, quantity) - @qty < 0 THEN 0 
                            ELSE ISNULL(remaining_qty, quantity) - @qty 
                        END,
                        updated_by = @updated_by
                    WHERE id = @id
                `);
            }
        } catch (err) {
            console.error('Error decrementing sales invoice remaining_qty:', err);
            throw new Error('Error decrementing sales invoice remaining_qty');
        }
    }
    static async incrementRemainingQty(items, userId, req, transaction) {
        try {
            const pool = await getConnection(req);
            for (const item of items) {
                if (!item.base_line_id || String(item.base_type).toLowerCase() !== 'invoice') continue;
                const request = transaction ? new sql.Request(transaction) : pool.request();
                await request
                    .input('id', sql.Int, item.base_line_id)
                    .input('qty', sql.Float, parseFloat(item.qty ?? item.quantity) || 0)
                    .input('updated_by', sql.Int, userId)
                    .query(`
                    UPDATE sales_invoice_items
                    SET remaining_qty = CASE 
                            WHEN ISNULL(remaining_qty, quantity) + @qty > quantity THEN quantity
                            ELSE ISNULL(remaining_qty, quantity) + @qty 
                        END,
                        updated_by = @updated_by
                    WHERE id = @id
                `);
            }
        } catch (err) {
            console.error('Error incrementing sales invoice remaining_qty:', err);
            throw new Error('Error incrementing sales invoice remaining_qty');
        }
    }
static async getBySelectedId(orderIds, req) {
    try {
        const pool = await getConnection(req);
        const request = pool.request();

        let query = `SELECT  A.*,A.quantity as invoice_qty, A.status as order_status, A.remaining_qty as order_quantity, A.id as unique_id, B.manage_itemby_id, B.name as item_name, B.item_group_id, 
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
      FROM sales_invoice_items as A, items as B WHERE A.item_id=B.id AND A.status = 1 and A.invoice_id IN (${orderIds.map((id, index) => '@id' + index).join(', ')})`;

        orderIds.forEach((id, index) => {
            request.input('id' + index, sql.Int, id);
        });

        let result = await request.query(query);
        let items = result.recordset;

        // ✅ ADD WAREHOUSE STOCKS FOR EACH ITEM
        if (items && items.length > 0) {
            const itemIds = [...new Set(items.map(item => item.item_id).filter(id => id))];

            if (itemIds.length > 0) {
                const stockRequest = pool.request();

                const itemIdValues = itemIds.map((_, i) => `(@itemId${i})`).join(', ');

                // NOTE: VALUES must sit directly in FROM as a derived table — it cannot be the
                // entire body of a CTE (T-SQL requires the CTE body to be a SELECT).
                const warehouseStocksQuery = `
                    SELECT 
                        ii.item_id,
                        w.id AS warehouse_id,
                        w.warehouse_name,
                        ISNULL(iw.is_default, 0) AS is_default,
                        ISNULL(s.stock_available, 0) AS stock_available
                    FROM (VALUES ${itemIdValues}) AS ii(item_id)
                    CROSS JOIN warehouses w
                    LEFT JOIN item_warehouse iw 
                        ON iw.item_id = ii.item_id AND iw.warehouse_id = w.id
                    LEFT JOIN (
                        SELECT item_id, warehouse_id, stock_available,
                               ROW_NUMBER() OVER (PARTITION BY item_id, warehouse_id ORDER BY id DESC) as rn
                        FROM stocks
                        WHERE item_id IN (${itemIds.map((_, i) => `@stockItemId${i}`).join(',')})
                    ) s ON s.item_id = ii.item_id AND s.warehouse_id = w.id AND s.rn = 1
                    WHERE w.is_active = 1
                    ORDER BY ii.item_id, w.id
                `;

                itemIds.forEach((id, index) => {
                    stockRequest.input(`itemId${index}`, sql.Int, id);
                    stockRequest.input(`stockItemId${index}`, sql.Int, id);
                });

                const warehouseResult = await stockRequest.query(warehouseStocksQuery);
                const allWarehouseStocks = warehouseResult.recordset;

                const stockMap = {};
                allWarehouseStocks.forEach(row => {
                    if (!stockMap[row.item_id]) stockMap[row.item_id] = [];
                    stockMap[row.item_id].push({
                        warehouse_id: row.warehouse_id,
                        warehouse_name: row.warehouse_name,
                        is_default: row.is_default || 0,
                        stock_available: row.stock_available || 0
                    });
                });

                items = items.map(item => ({
                    ...item,
                    warehouse_stocks: stockMap[item.item_id] || []
                }));
            }
        }

        return items;
    } catch (err) {
        console.error('Error retrieving sales invoice items:', err);
        throw new Error('Error retrieving sales invoice items');
    }
}

    static async delete(id, req, transaction = null) {
    try {
        const pool = await getConnection(req);
        const request = transaction ? transaction.request() : pool.request();
        
        await request
            .input('id', sql.Int, id)
            .query(`UPDATE sales_invoice_items 
                    SET is_deleted = 1 
                    WHERE id = @id`);
    } catch (error) {
        throw new Error(`Error soft-deleting sales invoice item: ${error.message}`);
    }
}
 static async updateWarranty(invoice_id,motor_warranty,other_parts_warranty,req){
     try {
    const pool = await getConnection(req);
      await pool.request()
        .input('invoice_id', sql.Int, invoice_id)
        .input('motor_warranty', sql.Int, motor_warranty)
        .input('other_parts_warranty', sql.Int, other_parts_warranty)
         .query(`UPDATE sales_invoice_items SET
          motor_warranty=@motor_warranty,other_parts_warranty=@other_parts_warranty
          where invoice_id=@invoice_id`)
     }catch (error) {
      throw new Error(`Error updating sales invoice: ${error.message}`);
    }

  }

}



module.exports = SalesInvoiceItems;