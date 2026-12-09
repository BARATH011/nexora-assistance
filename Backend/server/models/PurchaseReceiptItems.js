const getConnection = require('../server');
const sql = require('mssql');

class PurchaseReceiptItems {
    static tablename = 'purchase_receipt_items';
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
            let result = await pool.request().query('SELECT * FROM purchase_receipt_items');
            return result.recordset;
        } catch (err) {
            console.error('Error fetching purchase receipt items:', err);
            throw new Error('Error fetching purchase receipt items');
        }
    }

    static async getByParentId(id, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                .query(`
            SELECT 
                    A.id,
                    A.receipt_id,
                    A.item_id,
                    A.item_no,
                    A.quantity,
                    A.unit_price,
                    A.cog_distr_rule,
                    A.discount,
                    A.distr_rule,
                    A.tax_code,
                    A.total,
                    A.uom_code,
                    FORMAT(A.created_at, 'yyyy-MM-dd') as created_at,
                    FORMAT(A.updated_at, 'yyyy-MM-dd') as updated_at,
                    A.cost_center_id,
                    A.remarks,
                    A.status,
                    A.remaining_qty,
                    A.order_id,
                    A.base_type,
                    A.base_id,
                    A.base_line_id,
                    A.tax_rate,
                    A.tax_amount,
                    A.warehouse_id,
                    A.inventory_account_id,
                    A.sub_total,
                    A.discount_percent,
                     A.warranty_si_no,
    A.warranty_duration_days,
    A.warranty_expiry_date,
                    A.total_after_discount,
                    A.footer_discount,
                    A.converted_qty,
                    A.converted_uom_id,
                    B.name as item_name,
                    B.msdc,
                    C.name as uom_name,
                    D.warehouse_name as warehouse_name,
                    E.name as cost_center_name,
                    F.quantity as po_qty,
                    ( SELECT   COUNT(DISTINCT receipt_id) AS receipt_count FROM  purchase_receipt_items WHERE  base_id =A.base_id) as receipt_count,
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
                FROM purchase_receipt_items AS A 
                
                LEFT JOIN purchase_orders_items AS F ON A.base_id = F.order_id AND A.base_line_id = F.id AND A.item_id = F.item_id
                LEFT JOIN items AS B ON A.item_id = B.id
                LEFT JOIN uom_groups AS C ON A.uom_code = C.id
                LEFT JOIN warehouses AS D ON A.warehouse_id = D.id
                LEFT JOIN cost_center AS E ON A.cost_center_id = E.id
                WHERE A.receipt_id = @id`);
            return result.recordset;
        } catch (err) {
            console.error('Error fetching purchase receipt items by receipt_id:', err);
            throw new Error('Error fetching purchase receipt items by receipt_id');
        }
    }

    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                .query('SELECT * FROM purchase_receipt_items WHERE id = @id');
            return result.recordset[0];
        } catch (err) {
            console.error('Error fetching purchase receipt item by ID:', err);
            throw new Error('Error fetching purchase receipt item by ID');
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

    static async getByDeliveryId(id, req) {
        try {

            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                //  .query('SELECT * FROM purchase_receipt_items WHERE receipt_id = @id');
                .query(`SELECT A.*, B.status as order_status, B.remaining_qty as order_quantity, C.item_code, C.name as item_name, C.msdc, D.name as uom_name,
                     W.warehouse_code,
    W.warehouse_name,
    W.location_id, 
        ISNULL(R.received_qty, 0) AS received_qty,
    ISNULL(INV.invoiced_qty, 0) AS invoiced_qty,
    (A.quantity - ISNULL(INV.invoiced_qty, 0)) AS open_qty,
    CASE 
        WHEN (A.quantity - ISNULL(INV.invoiced_qty, 0)) <= 0 THEN 'Closed'
        WHEN ISNULL(INV.invoiced_qty, 0) > 0 THEN 'Partially'
        ELSE 'Open'
    END AS line_status,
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
                          FROM purchase_receipt_items as A
              LEFT JOIN purchase_orders_items AS B ON A.base_line_id = B.id
              LEFT JOIN items AS C ON A.item_id=C.id
              LEFT JOIN uom_groups AS D ON A.uom_code=D.id
               LEFT JOIN warehouses AS W ON A.warehouse_id = W.id
LEFT JOIN (
    SELECT base_line_id, SUM(quantity) AS received_qty
    FROM purchase_receipt_items
    WHERE base_type = 'Orders'
    GROUP BY base_line_id
) AS R ON R.base_line_id = A.base_line_id
LEFT JOIN (
    SELECT base_id, base_line_id, SUM(quantity) AS invoiced_qty
    FROM purchase_invoice_items
    WHERE base_type = 'purchase_receipt'
    GROUP BY base_id, base_line_id
) AS INV ON INV.base_id = A.receipt_id AND INV.base_line_id = A.id
WHERE A.receipt_id = @id`);
            return result.recordset;
        } catch (err) {
            console.log('=== RAW ERROR START ===');
            console.log(err);
            console.log('=== RAW ERROR END ===');
            throw new Error('Error fetching purchase receipt item by receipt_id ID');
        }
    }

    static async create(data, req, transaction) {
        try {
            console.log(data);
            const pool = await getConnection(req);
            let request = transaction ? new sql.Request(transaction) : pool.request();
            let result = await request
                .input('id', sql.Int, data.id)
                .input('receipt_id', sql.Int, data.receipt_id)
                .input('item_id', sql.Int, data.item_id)
                .input('item_no', sql.NVarChar, data.item_no)
                .input('quantity', sql.Float, data.quantity || null)
                .input('unit_price', sql.Float, data.unit_price || null)
                .input('cog_distr_rule', sql.NVarChar, data.cog_distr_rule)
                .input('discount', sql.Float, data.discount || null)
                .input('distr_rule', sql.NVarChar, data.distr_rule || null)
                .input('tax_code', sql.Int, data.tax_code || null)
                .input('tax_rate', sql.Float, data.tax_rate || null)
                .input('tax_amount', sql.Float, data.tax_amount || null)
                .input('total', sql.Float, data.total || null)
                .input('uom_code', sql.NVarChar, (data.uom_code ? data.uom_code.toString() : null) || null)
                .input('cost_center_id', sql.Int, data.cost_center_id || null)
                .input('warehouse_id', sql.Int, data.warehouse_id || null)
                .input('inventory_account_id', sql.Int, data.inventory_account_id || null)
                .input('warranty_si_no', sql.NVarChar, data.warranty_si_no || null)
                .input('warranty_duration_days', sql.Int, data.warranty_duration_days || null)
                .input('warranty_expiry_date', sql.DateTime, data.warranty_expiry_date || null)
                .input('remarks', sql.Text, data.remarks)
                .input('order_id', sql.Int, data.order_id)
                .input('base_type', sql.NVarChar, data.base_type)
                .input('base_id', sql.Int, data.base_id)
                .input('base_line_id', sql.Int, data.base_line_id)
                .input('sub_total', sql.Float, data.sub_total || null)
                .input('discount_percent', sql.Float, data.discount_percent || null)
                .input('total_after_discount', sql.Float, data.total_after_discount || null)
                .input('footer_discount', sql.Float, data.footer_discount || null)
                .input('created_by', sql.Int, data.created_by)
                .input('created_at', sql.DateTime, data.created_at || new Date())
                .input('updated_by', sql.Int, data.created_by)
                .input('updated_at', sql.DateTime, data.updated_at || new Date())
                .input('remaining_qty', sql.Float, data.quantity || null)
                .input('converted_qty', sql.Float, data.converted_qty || null)
                .input('converted_uom_id', sql.Int, data.converted_uom_id || null)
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
                .query(`
                     INSERT INTO purchase_receipt_items (
                                    receipt_id, item_id, item_no, quantity, unit_price, cog_distr_rule, discount, distr_rule, tax_code, tax_rate, 
                                    tax_amount, total, uom_code, cost_center_id, warehouse_id, inventory_account_id,  warranty_si_no, warranty_duration_days, 
                                    warranty_expiry_date, remarks, order_id, base_type, base_id, base_line_id, sub_total, discount_percent, total_after_discount, 
                                    footer_discount, created_by, created_at, converted_qty, converted_uom_id, remaining_qty,
                                    cost_head_1, cost_head_2, cost_head_3, cost_head_4, cost_head_5,
                                    cost_head_1_type, cost_head_2_type, cost_head_3_type, cost_head_4_type, cost_head_5_type
                                ) VALUES (
                                    @receipt_id, @item_id, @item_no, @quantity, @unit_price, @cog_distr_rule, @discount, @distr_rule, @tax_code, @tax_rate, 
                                    @tax_amount, @total, @uom_code, @cost_center_id, @warehouse_id, @inventory_account_id, @warranty_si_no, @warranty_duration_days, 
                                    @warranty_expiry_date,  @remarks, @order_id, @base_type, @base_id, @base_line_id, @sub_total, @discount_percent, @total_after_discount, 
                                    @footer_discount, @created_by, @created_at, @converted_qty, @converted_uom_id, @remaining_qty,
                                    @cost_head_1, @cost_head_2, @cost_head_3, @cost_head_4, @cost_head_5,
                                    @cost_head_1_type, @cost_head_2_type, @cost_head_3_type, @cost_head_4_type, @cost_head_5_type
                                ); SELECT SCOPE_IDENTITY() AS id;
                `);
            return result.recordset[0].id;
        } catch (err) {
            console.error('Error creating purchase receipt item:', err);
            throw new Error('Error creating purchase receipt item');
        }
    }

    static async update(id, data, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                .input('receipt_id', sql.Int, data.receipt_id)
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
                .input('warehouse_id', sql.Int, data.warehouse_id || null)
                .input('inventory_account_id', sql.Int, data.inventory_account_id || null)

                .input('created_by', sql.Int, data.created_by)
                .input('created_at', sql.DateTime, data.created_at)
                .input('updated_by', sql.Int, data.updated_by)
                .input('updated_at', sql.DateTime, data.updated_at || new Date())
                .input('converted_qty', sql.Float, data.converted_qty || null)
                .input('converted_uom_id', sql.Int, data.converted_uom_id || null)
                .query(`
                    UPDATE purchase_receipt_items SET
                        receipt_id = @receipt_id,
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
                        warehouse_id = @warehouse_id,
                        inventory_account_id = @inventory_account_id,
                        created_by = @created_by,
                        created_at = @created_at,
                        updated_by = @updated_by,
                        updated_at = @updated_at,
                        converted_qty = @converted_qty,
                        converted_uom_id = @converted_uom_id
                    WHERE id = @id
                `);
            return result.recordset;
        } catch (err) {
            console.error('Error updating purchase receipt item:', err);
            throw new Error('Error updating purchase receipt item');
        }
    }

    static async insertMultiple(receipt_id, deliveryItems, userId, req, transaction) {
        try {
            console.table(deliveryItems);
            const pool = await getConnection(req);
            for (const data of deliveryItems) {
                if (data.item_no != "") {
                    let request = transaction ? new sql.Request(transaction) : pool.request();

                    // Check if this row already exists — use the SAME transaction context
                    // as the insert/update below, so the read is consistent. 
                    let checkRequest = transaction ? new sql.Request(transaction) : pool.request();
                    let checkResult = await checkRequest
                        .input('id', sql.Int, data.id || 0)
                        .query(`SELECT id FROM purchase_receipt_items WHERE id = @id`);
                    //let request = await pool.request();
                    request.input('id', sql.Int, data.id);
                    request.input('receipt_id', sql.Int, receipt_id);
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
                    request.input('uom_code', sql.NVarChar, (data.uom_code ? data.uom_code.toString() : null) || null);
                    request.input('cost_center_id', sql.Int, data.cost_center_id || null)
                    request.input('warehouse_id', sql.Int, data.warehouse_id || null)
                    request.input('inventory_account_id', sql.Int, data.inventory_account_id || null)
                    request.input('remarks', sql.Text, data.remarks);
                    request.input('order_id', sql.Int, data.order_id);
                    request.input('base_type', sql.NVarChar, data.base_type);
                    request.input('base_id', sql.Int, data.base_id);
                    request.input('base_line_id', sql.Int, data.base_line_id);
                    request.input('sub_total', sql.Float, data.sub_total || null);
                    request.input('discount_percent', sql.Float, data.discount_percent || null);
                    request.input('total_after_discount', sql.Float, data.total_after_discount || null);
                    request.input('footer_discount', sql.Float, data.footer_discount || null);
                    request.input('created_by', sql.Int, userId);
                    request.input('created_at', sql.DateTime, data.created_at || new Date());
                    request.input('updated_by', sql.Int, userId);
                    request.input('updated_at', sql.DateTime, data.updated_at || new Date());
                    request.input('remaining_qty', sql.Float, data.quantity || null);
                    request.input('converted_qty', sql.Float, data.converted_qty || null);
                    request.input('converted_uom_id', sql.Int, data.converted_uom_id || null);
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
                                    UPDATE purchase_receipt_items SET
                                    receipt_id = @receipt_id,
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
                                    cost_center_id = @cost_center_id,
                                    warehouse_id = @warehouse_id,
                                    inventory_account_id = @inventory_account_id,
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
                                    remaining_qty = @remaining_qty,
                                    converted_qty = @converted_qty,
                                    converted_uom_id = @converted_uom_id,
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
                                INSERT INTO purchase_receipt_items (
                                    receipt_id, item_id, item_no, quantity, unit_price, cog_distr_rule, discount, distr_rule, tax_code, tax_rate, tax_amount, total, uom_code, cost_center_id, warehouse_id, inventory_account_id, remarks, order_id, base_type, base_id, base_line_id, sub_total, discount_percent, total_after_discount, footer_discount, created_by, created_at, converted_qty, converted_uom_id, 
                                    cost_head_1, cost_head_2, cost_head_3, cost_head_4, cost_head_5,
                                    cost_head_1_type, cost_head_2_type, cost_head_3_type, cost_head_4_type, cost_head_5_type, remaining_qty
                                ) VALUES (
                                    @receipt_id, @item_id, @item_no, @quantity, @unit_price, @cog_distr_rule, @discount, @distr_rule, @tax_code, @tax_rate, @tax_amount, @total, @uom_code, @cost_center_id, @warehouse_id, @inventory_account_id, @remarks, @order_id, @base_type, @base_id, @base_line_id, @sub_total, @discount_percent, @total_after_discount, @footer_discount, @created_by, @created_at, @converted_qty, @converted_uom_id, 
                                    @cost_head_1, @cost_head_2, @cost_head_3, @cost_head_4, @cost_head_5,
                                    @cost_head_1_type, @cost_head_2_type, @cost_head_3_type, @cost_head_4_type, @cost_head_5_type, @remaining_qty
                                )
                                `);
                    }
                }
            }
            return true;
        } catch (err) {
            console.error('Error creating purchase receipt items:', err);
            throw new Error('Error creating purchase receipt items');
        }
    }


    static async getBySelectedId(orderIds, req) {
        try {
            console.log('orderIds:', orderIds);
            if (!orderIds) {
                orderIds = [];
            } else if (!Array.isArray(orderIds)) {
                orderIds = [orderIds];
            }

            orderIds = orderIds
                .map(item => (item && typeof item === 'object' ? item.id : item))
                .map(id => Number(id))
                .filter(id => Number.isInteger(id));

            if (orderIds.length === 0) {
                return [];
            }
            const pool = await getConnection(req);
            const request = pool.request();

            // Construct the query string with parameterized inputs
            let query = `SELECT  A.*, A.status as receipt_status, A.remaining_qty as order_quantity, A.id as unique_id, B.manage_itemby_id, B.name as item_name, B.msdc,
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
            FROM purchase_receipt_items as A, items as B WHERE A.item_id=B.id AND A.status = 1 and A.receipt_id IN (${orderIds.map((id, index) => '@id' + index).join(', ')})`;

            // Bind the parameters dynamically
            orderIds.forEach((id, index) => {
                request.input('id' + index, sql.Int, id);
            });

            // Execute the query
            let result = await request.query(query);

            return result.recordset;
        } catch (err) {
            console.error('Error retrieving purchase receipt items:', err);
            throw new Error('Error retrieving purchase receipt items');
        }
    }


    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            await pool.request()
                .input('id', sql.Int, id)
                .query('DELETE FROM purchase_receipt_items WHERE id = @id');
        } catch (error) {
            throw new Error(`Error deleting purchase enquiry items: ${error.message}`);
        }
    }

    static async updateStatus(orderItems, userId, req, transaction) {
        try {
            console.log('receiptItems:', orderItems);
            const pool = await getConnection(req);
            const orderIds = [...new Set(orderItems
                .filter(item => item.item_id !== '')
                .map(item => item.receipt_id)
            )];

            for (const data of orderItems.filter(item => item.item_id !== '')) {
                const remaining_qty = data.order_quantity - data.quantity;
                const request = transaction ? new sql.Request(transaction) : pool.request();

                // Prepare common inputs
                request.input('receipt_id', sql.Int, data.receipt_id)
                    .input('item_id', sql.Int, data.item_id)
                    .input('order_status', sql.Int, data.order_status)
                    .input('remaining_qty', sql.Float, remaining_qty)
                    .input('updated_by', sql.Int, userId)
                    .input('updated_at', sql.DateTime, new Date());

                // Check and update in a single operation
                await request.query(`
                    UPDATE purchase_receipt_items 
                    SET status = @order_status,
                        remaining_qty = @remaining_qty,
                        updated_by = @updated_by,
                        updated_at = @updated_at
                    WHERE receipt_id = @receipt_id 
                    AND item_id = @item_id
                    AND status = 1
                    IF @@ROWCOUNT = 0
                    INSERT INTO purchase_receipt_items 
                    (receipt_id, item_id, status, remaining_qty, created_by, created_at, updated_by, updated_at)
                    VALUES 
                    (@receipt_id, @item_id, @order_status, @remaining_qty, @updated_by, @updated_at, @updated_by, @updated_at)
                `);
            }

            console.log('orderIds', orderIds);
            // if(orderIds.length != 0)
            // {
            //     for (const order_id of orderIds) {
            //         let checkResult1 = await pool.request()
            //         .input('receipt_id', sql.Int, receipt_id)
            //         .query(`
            //             SELECT count(id) as count FROM purchase_receipt_items WHERE receipt_id = @receipt_id and status = 1
            //         `);
            //         let count = checkResult1.recordset[0].count;
            //         console.log(count);
            //         if (count == 0) {
            //             //let  request = await pool.request();
            //             let request1 = transaction ? new sql.Request(transaction) :  pool.request();
            //             request1.input('receipt_id', sql.Int, receipt_id)

            //             request1.input('order_status', sql.NVarChar, 'Closed')
            //             request1.input('updated_by', sql.Int, userId);
            //             request1.input('updated_at', sql.DateTime, new Date());
            //             await request1.query(`
            //             UPDATE purchase_receipt SET
            //                 status = @order_status,
            //                 updated_by = @updated_by,
            //                 updated_at = @updated_at
            //             WHERE id = @receipt_id
            //         `);
            //         }
            //     }
            // }

            if (orderIds.length != 0) {
                let request1 = transaction ? new sql.Request(transaction) : pool.request();

                // Create a parameterized query
                const query = `
                                UPDATE purchase_receipt 
                                SET 
                                    status = 'Closed',
                                    updated_by = @userId,
                                    updated_at = GETDATE()
                                WHERE id IN (${orderIds.map((_, i) => `@id${i}`).join(',')})
                                AND NOT EXISTS (
                                    SELECT 1 
                                    FROM purchase_receipt_items 
                                    WHERE receipt_id = purchase_receipt.id 
                                    AND status = 1
                                )`;

                // Add parameters
                request1.input('userId', sql.Int, userId);
                orderIds.forEach((id, i) => {
                    request1.input(`id${i}`, sql.Int, id);
                });

                await request1.query(query);
            }

            // if (orderIds.length) {
            //     console.log('orderIds', orderIds);
            //     // 1. Find which orders have no active items (status = 1)
            //     let orderResult = await (transaction ? new sql.Request(transaction) : pool.request())
            //         .query(`
            //                      SELECT order_id 
            //                      FROM purchase_receipt_items 
            //                      WHERE receipt_id IN (${orderIds.join(',')})
            //                      AND status = 1
            //                      GROUP BY order_id
            //                      HAVING COUNT(id) = 0
            //                    `);
            //     console.log('recordset', orderResult.recordset);
            //     let ordersToClose = orderResult.recordset.map(row => row.order_id);
            //     console.log('ordersToClose', ordersToClose);
            //     // 2. Bulk update in a single query
            //     if (ordersToClose.length) {
            //         await (transaction ? new sql.Request(transaction) : pool.request())
            //             .input('order_status', sql.NVarChar, 'Closed')
            //             .input('updated_by', sql.Int, userId)
            //             .input('updated_at', sql.DateTime, new Date())
            //             .query(`
            //                        UPDATE purchase_receipt 
            //                        SET 
            //                          status = @order_status,
            //                          updated_by = @updated_by,
            //                          updated_at = @updated_at
            //                        WHERE id IN (${ordersToClose.join(',')})
            //                      `);
            //     }
            // }

            return true;
        } catch (err) {
            console.error('Error creating purchase orders item update status:', err);
            throw new Error('Error creating  purchase orders item update status');
        }
    }


    static async updateReopenStatus(orderItems, userId, req, transaction) {
        try {
            console.log('salesorderitems:', orderItems);
            let orderIds = [];
            const pool = await getConnection(req);
            for (const data of orderItems) {
                if (data.item_id != '') {
                    if (!orderIds.includes(data.base_id)) {
                        orderIds.push(data.base_id);
                    }

                    // Check if contact person exists
                    const checkResult = await pool.request()
                        .input('order_id', sql.Int, data.base_id)
                        .input('item_id', sql.Int, data.item_id)
                        .input('base_line_id', sql.Int, data.base_line_id)
                        .query(`
                                SELECT id FROM purchase_receipt_items WHERE receipt_id = @order_id and id = @base_line_id and item_id = @item_id  
                            `);

                    //let remaining_qty = data.order_quantity - data.quantity;
                    let request = transaction ? new sql.Request(transaction) : pool.request();
                    //let  request = await pool.request();
                    request.input('order_id', sql.Int, data.base_id)
                    request.input('item_id', sql.Int, data.item_id)
                    request.input('base_line_id', sql.Int, data.base_line_id)
                    request.input('order_status', sql.Int, 1)
                    request.input('remaining_qty', sql.Int, data.quantity)
                    request.input('updated_by', sql.Int, userId);
                    request.input('updated_at', sql.DateTime, new Date());
                    if (checkResult.recordset.length > 0) {
                        // If contact person exists, update the record

                        await request.query(`
                                        UPDATE purchase_receipt_items SET
                                            status = @order_status,
                                             remaining_qty = remaining_qty + @remaining_qty,
                                            updated_by = @updated_by,
                                            updated_at = @updated_at
                                        WHERE receipt_id = @order_id and id = @base_line_id 
                                    `);

                    }
                }
            }
            console.log('orderIds', orderIds);
            if (orderIds.length != 0) {
                let request1 = transaction ? new sql.Request(transaction) : pool.request();

                // Create a parameterized query
                const query = `
                            UPDATE purchase_receipt 
                            SET 
                                status = 'Open',
                                updated_by = @userId,
                                updated_at = GETDATE()
                            WHERE id IN (${orderIds.map((_, i) => `@id${i}`).join(',')})
                            AND EXISTS (
                                SELECT 1 
                                FROM purchase_receipt_items 
                                WHERE receipt_id = purchase_receipt.id 
                                AND status = 1
                            )`;

                // Add parameters
                request1.input('userId', sql.Int, userId);
                orderIds.forEach((id, i) => {
                    request1.input(`id${i}`, sql.Int, id);
                });

                await request1.query(query);
            }

            return true;
        } catch (err) {
            console.error('Error creating sales orders item update status:', err);
            throw new Error('Error creating  sales orders item update status');
        }
    }
}

module.exports = PurchaseReceiptItems;
