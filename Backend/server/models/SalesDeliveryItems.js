const getConnection = require('../server');
const sql = require('mssql');
const SerialnoSales = require('./SerialnoSales');
const BatchesSales = require('./BatchesSales');

class SalesDeliveryItems {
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
            let result = await pool.request().query('SELECT * FROM sales_delivery_items');
            return result.recordset;
        } catch (err) {
            console.error('Error fetching sales delivery items:', err);
            throw new Error('Error fetching sales delivery items');
        }
    }

    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                .query('SELECT * FROM sales_delivery_items WHERE id = @id');
            return result.recordset[0];
        } catch (err) {
            console.error('Error fetching sales delivery item by ID:', err);
            throw new Error('Error fetching sales delivery item by ID');
        }
    }

    static async getByDeliveryId(id, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                //  .query('SELECT * FROM sales_delivery_items WHERE delivery_id = @id');
                // .query('SELECT A.*, B.status as order_status, B.remaining_qty as order_quantity,  C.name as item_name, C.item_no as item_code FROM sales_delivery_items as A LEFT JOIN sales_orders_items AS B ON A.order_id=B.order_id AND A.item_id = B.item_id LEFT JOIN items as C ON A.item_id=C.id  WHERE A.delivery_id = @id');
                .query(`SELECT A.*, '' as order_status, '' as order_quantity, C.name AS item_name, C.item_code, D.name as uom_name, F.name as tax_name,  W.warehouse_code,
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
                FROM sales_delivery_items as A 
                
                LEFT JOIN items AS C ON A.item_id=C.id 
                LEFT JOIN uom_groups AS D ON A.uom_code=D.id
                 LEFT JOIN tax_groups AS F ON A.tax_code=F.id
                 LEFT JOIN warehouses AS W ON A.warehouse_id = W.id
                WHERE A.delivery_id = @id`);
            const items = result.recordset;

            // The delivery line items don't carry a stock snapshot, so look up
            // each item's CURRENT stock for its warehouse from the stocks ledger
            // (latest row per item_id/warehouse_id) — same pattern used for
            // Sales Order items — so the view reflects live stock (including
            // after a cancel reverses it), not 0.
            const itemIds = [...new Set(items.map(item => item.item_id).filter(Boolean))];
            if (itemIds.length > 0) {
                const stockResult = await pool.request()
                    .query(`
                        SELECT item_id, warehouse_id, stock_available
                        FROM (
                            SELECT item_id, warehouse_id, stock_available,
                                ROW_NUMBER() OVER (PARTITION BY item_id, warehouse_id ORDER BY id DESC) as rn
                            FROM stocks
                            WHERE item_id IN (${itemIds.join(',')})
                        ) s
                        WHERE rn = 1
                    `);

                const stockMap = {};
                stockResult.recordset.forEach(stock => {
                    if (!stockMap[stock.item_id]) stockMap[stock.item_id] = {};
                    stockMap[stock.item_id][stock.warehouse_id] = stock.stock_available;
                });

                items.forEach(item => {
                    const itemStockMap = stockMap[item.item_id] || {};
                    item.stock_available = itemStockMap[item.warehouse_id] || 0;
                });
            }

            return items;
        } catch (err) {
            console.error('Error fetching sales delivery item by delivery_id ID:', err);
            throw new Error('Error fetching sales delivery item by delivery_id ID');
        }
    }

    static async create(data, req) {
        try {
            let pool = await getConnection(req);
            let result = await pool.request()
                .input('delivery_id', sql.Int, data.delivery_id)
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
                .input('motor_warranty', sql.Int, data.motor_warranty || null)
                .input('other_parts_warranty', sql.Int, data.other_parts_warranty || null)
                .query(`
                    INSERT INTO sales_delivery_items (
                        delivery_id, item_id, item_no, quantity, unit_price, mrp_unit_price, selling_price, cog_distr_rule, discount, distr_rule, tax_code, total, uom_code, created_by, created_at, updated_by, updated_at,
                        motor_warranty, other_parts_warranty
                    ) VALUES (
                        @delivery_id, @item_id, @item_no, @quantity, @unit_price, @mrp_unit_price, @selling_price, @cog_distr_rule, @discount, @distr_rule, @tax_code, @total, @uom_code, @created_by, @created_at, @updated_by, @updated_at,
                        @motor_warranty, @other_parts_warranty
                    )
                `);
            return result.recordset;
        } catch (err) {
            console.error('Error creating sales delivery item:', err);
            throw new Error('Error creating sales delivery item');
        }
    }

    static async update(id, data, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                .input('delivery_id', sql.Int, data.delivery_id)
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
                .input('motor_warranty', sql.Int, data.motor_warranty || null)
                .input('other_parts_warranty', sql.Int, data.other_parts_warranty || null)
                .query(`
                    UPDATE sales_delivery_items SET
                        delivery_id = @delivery_id,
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
                        other_parts_warranty = @other_parts_warranty
                    WHERE id = @id
                `);
            return result.recordset;
        } catch (err) {
            console.error('Error updating sales delivery item:', err);
            throw new Error('Error updating sales delivery item');
        }
    }

    static async insertMultiple(delivery_id, deliveryItems, userId, req, transaction) {
        try {
            const pool = await getConnection(req);
            for (const data of deliveryItems) {
                // Check if contact person exists
                const checkResult = await pool.request()
                    .input('id', sql.Int, data.id)
                    .query(`
                        SELECT id FROM sales_delivery_items WHERE id = @id
                    `);
                if (data.item_no != "") {
                    // let  request = await pool.request();
                    let request = transaction ? new sql.Request(transaction) : pool.request();
                    request.input('id', sql.Int, data.id);
                    request.input('delivery_id', sql.Int, delivery_id);
                    request.input('item_id', sql.Int, data.item_id);
                    request.input('item_no', sql.NVarChar, data.item_no);
                    request.input('quantity', sql.Float, data.quantity || null);
                    request.input('unit_price', sql.Float, data.unit_price || null);
                    request.input('mrp_unit_price', sql.Float, data.mrp_unit_price || null);
                    request.input('selling_price', sql.Float, data.selling_price || null);
                    request.input('sold_price', sql.Float, data.sold_price || null);
                    request.input('cog_distr_rule', sql.NVarChar, data.cog_distr_rule);
                    request.input('discount', sql.Float, data.discount || null);
                    request.input('distr_rule', sql.NVarChar, data.distr_rule || null);
                    request.input('tax_code', sql.NVarChar, data.tax_code.toString() || null);
                    request.input('tax_rate', sql.Float, data.tax_rate || null);
                    request.input('tax_amount', sql.Float, data.tax_amount || null);
                    request.input('total', sql.Float, data.total || null);
                    request.input('uom_code', sql.NVarChar, data.uom_code.toString() || null);
                    request.input('warehouse_id', sql.Int, data.warehouse_id || null)
                    request.input('cost_center_id', sql.Int, data.cost_center_id || null)
                    request.input('remarks', sql.Text, data.remarks || null);
                    request.input('order_id', sql.Int, data.order_id || null);
                    request.input('remaining_qty', sql.Int, data.quantity);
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
                    request.input('motor_warranty', sql.Int, data.motor_warranty || null);
                    request.input('other_parts_warranty', sql.Int, data.other_parts_warranty || null);
                    if (checkResult.recordset.length > 0 && data.item_id != "") {
                        // If contact person exists, update the record

                        await request.query(`
                                    UPDATE sales_delivery_items SET
                                    delivery_id = @delivery_id,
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
                                     remaining_qty = @remaining_qty,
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
                                    motor_warranty = @motor_warranty,
                                    other_parts_warranty = @other_parts_warranty
                                    WHERE id = @id
                                `);
                    } else {
                        // If contact person does not exist, insert a new record


                        let result = await request.query(`
                                INSERT INTO sales_delivery_items (
                                    delivery_id, item_id, item_no, quantity, unit_price, mrp_unit_price, selling_price,  sold_price, cog_distr_rule, discount, distr_rule, tax_code, 
                                    tax_rate, tax_amount,  total, uom_code, warehouse_id, cost_center_id, remarks, order_id, remaining_qty, 
                                    base_type, base_id, base_line_id, sub_total, discount_percent, total_after_discount, footer_discount, item_cost, created_by, created_at, 
                                    cost_head_1, cost_head_2, cost_head_3, cost_head_4, cost_head_5,
                                    cost_head_1_type, cost_head_2_type, cost_head_3_type, cost_head_4_type, cost_head_5_type,
                                    motor_warranty, other_parts_warranty
                                ) VALUES (
                                    @delivery_id, @item_id, @item_no, @quantity, @unit_price, @mrp_unit_price, @selling_price, @sold_price, @cog_distr_rule, @discount, @distr_rule, @tax_code, 
                                    @tax_rate, @tax_amount,  @total, @uom_code, @warehouse_id, @cost_center_id, @remarks, @order_id, @remaining_qty, 
                                    @base_type, @base_id, @base_line_id, @sub_total, @discount_percent, @total_after_discount, @footer_discount,@item_cost, @created_by, @created_at, 
                                    @cost_head_1, @cost_head_2, @cost_head_3, @cost_head_4, @cost_head_5,
                                    @cost_head_1_type, @cost_head_2_type, @cost_head_3_type, @cost_head_4_type, @cost_head_5_type,
                                    @motor_warranty, @other_parts_warranty
                                ); SELECT SCOPE_IDENTITY() AS id
                                `);
                        let item_line_id = result.recordset[0].id;
                        if (data.manage_itemby_id == 2) {
                            console.log("element.serialno_setup.createdBatches:", data?.serialno_setup?.selectedSerialBatch)
                            await SerialnoSales.insertMultiple('sales_delivery', delivery_id, item_line_id, data?.serialno_setup?.selectedSerialBatch, userId, req, transaction);
                        }
                        else if (data.manage_itemby_id == 3) {
                            console.log("element.serialno_setup.createdBatches:", data?.batches_setup?.selectedSerialBatch)
                            await BatchesSales.insertMultiple('sales_delivery', delivery_id, item_line_id, data?.batches_setup?.selectedSerialBatch, userId, req, transaction);
                        }
                    }
                }


            }
            return true;
        } catch (err) {
            console.error('Error creating sales delivery items:', err);
            throw new Error('Error creating sales delivery items');
        }
    }

    //     static async getBySelectedId(orderIds, req) {
    //         try {
    //             const pool = await getConnection(req);
    //             const request = pool.request();

    //             // Construct the query string with parameterized inputs
    //             let query = ` SELECT  
    //     A.*, 
    //     A.status as order_status, 
    //     A.remaining_qty as order_quantity, 
    //     A.id as unique_id, 
    //     B.manage_itemby_id, 
    //     B.name as item_name, 
    //     B.item_group_id, 
    //        -- Inventory Account ID
    //                             CASE B.i_gl_account_id
    //                                 WHEN '1' THEN (SELECT TOP 1 ca_account_id FROM warehouses_accounting WHERE account_id = 4 AND warehouse_id = A.warehouse_id)
    //                                 WHEN '2' THEN (SELECT TOP 1 ca_account_id FROM item_groups_accounting WHERE account_id = 4 AND item_group_id = B.item_group_id)
    //                                 WHEN '3' THEN (SELECT TOP 1 ca_account_id FROM item_level_accounting WHERE account_id = 4 AND item_id = B.id)
    //                                 ELSE ''
    //                             END AS inventory_account_id,
    //                             -- costofgoods Account ID
    //                             CASE B.i_gl_account_id
    //                                 WHEN '1' THEN (SELECT TOP 1 ca_account_id FROM warehouses_accounting WHERE account_id = 5 AND warehouse_id = A.warehouse_id)
    //                                 WHEN '2' THEN (SELECT TOP 1 ca_account_id FROM item_groups_accounting WHERE account_id = 5 AND item_group_id = B.item_group_id)
    //                                 WHEN '3' THEN (SELECT TOP 1 ca_account_id FROM item_level_accounting WHERE account_id = 5 AND item_id = B.id)
    //                                 ELSE ''
    //                             END AS costofgoods_account_id,
    //                             -- revenue Account ID
    //                             CASE B.i_gl_account_id
    //                                 WHEN '1' THEN (SELECT TOP 1 ca_account_id FROM warehouses_accounting WHERE account_id = 3 AND warehouse_id = A.warehouse_id)
    //                                 WHEN '2' THEN (SELECT TOP 1 ca_account_id FROM item_groups_accounting WHERE account_id = 3 AND item_group_id = B.item_group_id)
    //                                 WHEN '3' THEN (SELECT TOP 1 ca_account_id FROM item_level_accounting WHERE account_id = 3 AND item_id = B.id)
    //                                 ELSE ''
    //                             END AS revenue_account_id,
    //     -- Apply the same fix to revenue_account_id and all cost_head_X_code CASE statements
    //     (CASE 
    //         WHEN A.cost_head_1_type = 'Cost Profit' THEN (
    //             SELECT TOP 1 cost_center_code 
    //             FROM cost_profit_center 
    //             WHERE id = A.cost_head_1
    //         )
    //         WHEN A.cost_head_1_type = 'Distribution Rule' THEN (
    //             SELECT TOP 1 distribution_code 
    //             FROM distribution_rules 
    //             WHERE id = A.cost_head_1
    //         )
    //         ELSE '' 
    //     END) AS cost_head_1_code
    //     -- ... repeat for cost_head_2_code through cost_head_5_code
    // FROM sales_delivery_items as A, items as B 
    // WHERE A.item_id = B.id 
    //     AND A.status = 1 
    //     AND A.delivery_id IN (${orderIds.map((id, index) => '@id' + index).join(', ')})`;
    //             //     let query = `SELECT  A.*, A.status as order_status, A.remaining_qty as order_quantity, A.id as unique_id, B.manage_itemby_id, B.name as item_name, B.item_group_id, 
    //             //                         (CASE 
    //             //                     WHEN B.i_gl_account_id = 1 THEN (select ca_account_id from warehouses_accounting where account_id = 4  AND warehouse_id = A.warehouse_id)
    //             //                     WHEN B.i_gl_account_id = 2 THEN (select ca_account_id from item_groups_accounting where account_id = 4 AND item_group_id = B.item_group_id)
    //             //                     WHEN B.i_gl_account_id = 3 THEN (select ca_account_id from item_level_accounting where account_id = 4 AND item_id = B.id) 

    //             //                     ELSE '' 
    //             //                 END) AS inventory_account_id,
    //             //                 (CASE 
    //             //                     WHEN B.i_gl_account_id = 1 THEN (select ca_account_id from warehouses_accounting where account_id = 5  AND warehouse_id = A.warehouse_id)
    //             //                     WHEN B.i_gl_account_id = 2 THEN (select ca_account_id from item_groups_accounting where account_id = 5 AND item_group_id = B.item_group_id)
    //             //                     WHEN B.i_gl_account_id = 3 THEN (select ca_account_id from item_level_accounting where account_id = 5 AND item_id = B.id) 

    //             //                     ELSE '' 
    //             //                 END) AS costofgoods_account_id,
    //             //                 (CASE 
    //             //                     WHEN B.i_gl_account_id = 1 THEN (select ca_account_id from warehouses_accounting where account_id = 3  AND warehouse_id = A.warehouse_id)
    //             //                     WHEN B.i_gl_account_id = 2 THEN (select ca_account_id from item_groups_accounting where account_id = 3 AND item_group_id = B.item_group_id)
    //             //                     WHEN B.i_gl_account_id = 3 THEN (select ca_account_id from item_level_accounting where account_id = 3 AND item_id = B.id) 

    //             //                     ELSE '' 
    //             //                 END) AS revenue_account_id,
    //             //                 (CASE 
    //             //                     WHEN A.cost_head_1_type = 'Cost Profit' THEN (SELECT cost_center_code FROM cost_profit_center WHERE id = A.cost_head_1)
    //             //                     WHEN A.cost_head_1_type = 'Distribution Rule' THEN (select distribution_code from distribution_rules WHERE id = A.cost_head_1)
    //             //                     ELSE '' 
    //             //                 END) AS cost_head_1_code,
    //             //                 (CASE 
    //             //                     WHEN A.cost_head_2_type = 'Cost Profit' THEN (SELECT cost_center_code FROM cost_profit_center WHERE id = A.cost_head_2)
    //             //                     WHEN A.cost_head_2_type = 'Distribution Rule' THEN (select distribution_code from distribution_rules WHERE id = A.cost_head_2)
    //             //                     ELSE '' 
    //             //                 END) AS cost_head_2_code,
    //             //                 (CASE 
    //             //                     WHEN A.cost_head_3_type = 'Cost Profit' THEN (SELECT cost_center_code FROM cost_profit_center WHERE id = A.cost_head_3)
    //             //                     WHEN A.cost_head_3_type = 'Distribution Rule' THEN (select distribution_code from distribution_rules WHERE id = A.cost_head_3)
    //             //                     ELSE '' 
    //             //                 END) AS cost_head_3_code,
    //             //                 (CASE 
    //             //                     WHEN A.cost_head_4_type = 'Cost Profit' THEN (SELECT cost_center_code FROM cost_profit_center WHERE id = A.cost_head_4)
    //             //                     WHEN A.cost_head_4_type = 'Distribution Rule' THEN (select distribution_code from distribution_rules WHERE id = A.cost_head_4)
    //             //                     ELSE '' 
    //             //                 END) AS cost_head_4_code,
    //             //                 (CASE 
    //             //                     WHEN A.cost_head_5_type = 'Cost Profit' THEN (SELECT cost_center_code FROM cost_profit_center WHERE id = A.cost_head_5)
    //             //                     WHEN A.cost_head_5_type = 'Distribution Rule' THEN (select distribution_code from distribution_rules WHERE id = A.cost_head_5)
    //             //                     ELSE '' 
    //             //                 END) AS cost_head_5_code 
    //             //   FROM sales_delivery_items as A, items as B WHERE A.item_id=B.id AND A.status = 1 and A.delivery_id IN (${orderIds.map((id, index) => '@id' + index).join(', ')})`;

    //             // Bind the parameters dynamically
    //             orderIds.forEach((id, index) => {
    //                 request.input('id' + index, sql.Int, id);
    //             });

    //             // Execute the query
    //             let result = await request.query(query);

    //             return result.recordset;
    //         } catch (err) {
    //             console.error('Error retrieving sales delivery items:', err);
    //             throw new Error('Error retrieving sales delivery items');
    //         }
    //     }

    static async getBySelectedId(orderIds, req, pageType = 'delivery') {
        console.log("orderIds", orderIds);

        try {
            const pool = await getConnection(req);
            const request = pool.request();

            // Extract the orderId array from the object
            let idsArray = [];

            if (orderIds && orderIds.orderId && Array.isArray(orderIds.orderId)) {
                idsArray = orderIds.orderId;
            } else if (Array.isArray(orderIds)) {
                idsArray = orderIds;
            } else if (orderIds) {
                idsArray = [orderIds];
            }

            if (idsArray.length === 0) {
                return [];
            }

            const paramPlaceholders = idsArray.map((id, index) => `@id${index}`).join(', ');

            let query = `
            SELECT  
                A.*, 
                A.status as order_status, 
                A.remaining_qty as order_quantity, 
                A.id as unique_id, 
                B.manage_itemby_id, 
                B.name as item_name, 
                B.item_group_id,
                CASE B.i_gl_account_id
                    WHEN '1' THEN (SELECT TOP 1 ca_account_id FROM warehouses_accounting WHERE account_id = 4 AND warehouse_id = A.warehouse_id)
                    WHEN '2' THEN (SELECT TOP 1 ca_account_id FROM item_groups_accounting WHERE account_id = 4 AND item_group_id = B.item_group_id)
                    WHEN '3' THEN (SELECT TOP 1 ca_account_id FROM item_level_accounting WHERE account_id = 4 AND item_id = B.id)
                    ELSE ''
                END AS inventory_account_id,
                CASE B.i_gl_account_id
                    WHEN '1' THEN (SELECT TOP 1 ca_account_id FROM warehouses_accounting WHERE account_id = 5 AND warehouse_id = A.warehouse_id)
                    WHEN '2' THEN (SELECT TOP 1 ca_account_id FROM item_groups_accounting WHERE account_id = 5 AND item_group_id = B.item_group_id)
                    WHEN '3' THEN (SELECT TOP 1 ca_account_id FROM item_level_accounting WHERE account_id = 5 AND item_id = B.id)
                    ELSE ''
                END AS costofgoods_account_id,
                CASE B.i_gl_account_id
                    WHEN '1' THEN (SELECT TOP 1 ca_account_id FROM warehouses_accounting WHERE account_id = 3 AND warehouse_id = A.warehouse_id)
                    WHEN '2' THEN (SELECT TOP 1 ca_account_id FROM item_groups_accounting WHERE account_id = 3 AND item_group_id = B.item_group_id)
                    WHEN '3' THEN (SELECT TOP 1 ca_account_id FROM item_level_accounting WHERE account_id = 3 AND item_id = B.id)
                    ELSE ''
                END AS revenue_account_id,
                CASE WHEN B.item_listed LIKE '%1%' THEN 'Inventory' ELSE 'Non-Inventory' END AS item_type,
                (SELECT TOP 1 cost_center_code FROM cost_profit_center WHERE id = A.cost_head_1) as cost_head_1_code,
                (SELECT TOP 1 cost_center_code FROM cost_profit_center WHERE id = A.cost_head_2) as cost_head_2_code,
                (SELECT TOP 1 cost_center_code FROM cost_profit_center WHERE id = A.cost_head_3) as cost_head_3_code,
                (SELECT TOP 1 cost_center_code FROM cost_profit_center WHERE id = A.cost_head_4) as cost_head_4_code,
                (SELECT TOP 1 cost_center_code FROM cost_profit_center WHERE id = A.cost_head_5) as cost_head_5_code
            FROM sales_delivery_items as A 
            LEFT JOIN items as B ON A.item_id = B.id
            WHERE (A.status = 1 OR A.status IS NULL)
                AND (A.is_deleted = 0 OR A.is_deleted IS NULL)
                AND A.delivery_id IN (${paramPlaceholders})`;

            // Bind the parameters dynamically
            idsArray.forEach((id, index) => {
                request.input('id' + index, sql.Int, id);
            });

            let result = await request.query(query);
            let items = result.recordset;

            // ✅ ADD WAREHOUSE STOCKS FOR EACH ITEM
            if (items && items.length > 0) {
                const itemIds = [...new Set(items.map(item => item.item_id).filter(id => id))];

                if (itemIds.length > 0) {
                    const warehouseStocksQuery = `
                    SELECT 
                        iw.item_id,
                        iw.warehouse_id,
                        w.warehouse_name,
                        iw.is_default,
                        ISNULL(s.stock_available, 0) AS stock_available
                    FROM item_warehouse iw
                    INNER JOIN warehouses w ON iw.warehouse_id = w.id
                    LEFT JOIN (
                        SELECT item_id, warehouse_id, stock_available,
                               ROW_NUMBER() OVER (PARTITION BY item_id, warehouse_id ORDER BY id DESC) as rn
                        FROM stocks
                        WHERE item_id IN (${itemIds.map((_, i) => `@stockItemId${i}`).join(',')})
                    ) s ON s.item_id = iw.item_id 
                        AND s.warehouse_id = iw.warehouse_id 
                        AND s.rn = 1
                    WHERE iw.item_id IN (${itemIds.map((_, i) => `@itemId${i}`).join(',')})
                      AND w.is_active = 1
                `;

                    // Bind all parameters for warehouse stocks
                    itemIds.forEach((id, index) => {
                        request.input(`itemId${index}`, sql.Int, id);
                        request.input(`stockItemId${index}`, sql.Int, id);
                    });

                    const warehouseResult = await request.query(warehouseStocksQuery);
                    const allWarehouseStocks = warehouseResult.recordset;

                    // Create a map of warehouse stocks by item_id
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

                    // Add warehouse_stocks to each item
                    items = items.map(item => ({
                        ...item,
                        warehouse_stocks: stockMap[item.item_id] || []
                    }));
                }
            }

            return items;
        } catch (err) {
            console.error('Error retrieving sales delivery items:', err);
            throw new Error('Error retrieving sales delivery items');
        }
    }


    ////////////status 0,1,2////////////////
    //     static async updateStatus(orderItems, userId, req, transaction) {
    //     try {
    //         console.log('Updating delivery status for items:', orderItems);
    //         let deliveryIds = [];
    //         const pool = await getConnection(req);

    //         for (const data of orderItems) {
    //             // Skip items that don't have a base_id (not from delivery)
    //             if (data.item_id === '' || data.item_id === null || !data.base_id) {
    //                 continue;
    //             }

    //             if (!deliveryIds.includes(data.base_id)) {
    //                 deliveryIds.push(data.base_id);
    //             }

    //             // Calculate remaining quantity for this delivery item
    //             // order_quantity = remaining qty from delivery (before invoicing)
    //             // quantity = invoiced qty
    //             let remaining_qty = data.order_quantity - data.quantity;

    //             // Use transaction if provided, otherwise use pool
    //             let request = transaction ? new sql.Request(transaction) : pool.request();

    //             // Determine new status:
    //             // - If remaining_qty <= 0: Completely closed (0)
    //             // - If remaining_qty > 0: Partially invoiced (2)
    //             let newStatus = remaining_qty <= 0 ? 0 : 2;

    //             // Update the delivery item
    //             await request
    //                 .input('delivery_id', sql.Int, data.delivery_id || data.base_id)
    //                 .input('item_id', sql.Int, data.item_id)
    //                 .input('base_line_id', sql.Int, data.base_line_id)
    //                 .input('remaining_qty', sql.Float, remaining_qty)
    //                 .input('status', sql.Int, newStatus)
    //                 .input('updated_by', sql.Int, userId)
    //                 .input('updated_at', sql.DateTime, new Date())
    //                 .query(`
    //                     UPDATE sales_delivery_items 
    //                     SET 
    //                         status = @status,
    //                         remaining_qty = @remaining_qty,
    //                         updated_by = @updated_by,
    //                         updated_at = @updated_at
    //                     WHERE 
    //                         delivery_id = @delivery_id 
    //                         AND id = @base_line_id 
    //                         AND item_id = @item_id
    //                         AND status IN (1, 2)  -- Update if Open or Partially Invoiced
    //                 `);

    //             console.log(`Updated delivery item ${data.item_id} in delivery ${data.base_id}: remaining_qty=${remaining_qty}, status=${newStatus}`);
    //         }

    //         // Update parent delivery orders
    //         if (deliveryIds.length > 0) {
    //             let request1 = transaction ? new sql.Request(transaction) : pool.request();

    //             // Check status of all items in each delivery
    //             const checkQuery = `
    //                 SELECT 
    //                     delivery_id,
    //                     COUNT(*) as total_items,
    //                     SUM(CASE WHEN status = 0 THEN 1 ELSE 0 END) as closed_items,
    //                     SUM(CASE WHEN status = 2 THEN 1 ELSE 0 END) as partial_items,
    //                     SUM(CASE WHEN status = 1 THEN 1 ELSE 0 END) as open_items
    //                 FROM sales_delivery_items 
    //                 WHERE delivery_id IN (${deliveryIds.map((_, i) => `@id${i}`).join(',')})
    //                 GROUP BY delivery_id
    //             `;

    //             deliveryIds.forEach((id, i) => {
    //                 request1.input(`id${i}`, sql.Int, id);
    //             });

    //             const checkResult = await request1.query(checkQuery);
    //             console.log('Delivery status check:', checkResult.recordset);

    //             // Update each delivery based on its items status
    //             for (const row of checkResult.recordset) {
    //                 let newDeliveryStatus;

    //                 if (row.open_items > 0 && row.partial_items === 0 && row.closed_items === 0) {
    //                     // All items still Open
    //                     newDeliveryStatus = 'Open';
    //                 } else if (row.closed_items === row.total_items) {
    //                     // All items completely closed
    //                     newDeliveryStatus = 'Closed';
    //                 } else {
    //                     // Some items are partial or closed, some might be open
    //                     // Any invoicing done means it's partially invoiced
    //                     newDeliveryStatus = 'Partially Invoiced';
    //                 }

    //                 // Update the delivery order status
    //                 await request1
    //                     .input('delivery_id', sql.Int, row.delivery_id)
    //                     .input('status', sql.NVarChar, newDeliveryStatus)
    //                     .input('userId', sql.Int, userId)
    //                     .query(`
    //                         UPDATE sales_delivery 
    //                         SET 
    //                             status = @status,
    //                             updated_by = @userId,
    //                             updated_at = GETDATE()
    //                         WHERE id = @delivery_id
    //                         AND status != @status  -- Only update if status is changing
    //                     `);

    //                 console.log(`Updated delivery ${row.delivery_id} to status: ${newDeliveryStatus}`);
    //             }
    //         }

    //         return true;
    //     } catch (err) {
    //         console.error('Error updating delivery status:', err);
    //         throw new Error('Error updating delivery status: ' + err.message);
    //     }
    // }

    static async updateStatus(orderItems, userId, req, transaction) {
        try {
            console.log('Updating delivery status for items:', orderItems);
            let deliveryIds = [];
            const pool = await getConnection(req);

            for (const data of orderItems) {
                // Skip items that don't have a base_id (not from delivery)
                if (data.item_id === '' || data.item_id === null || !data.base_id) {
                    continue;
                }

                if (!deliveryIds.includes(data.base_id)) {
                    deliveryIds.push(data.base_id);
                }

                // Calculate remaining quantity for this delivery item
                // order_quantity = remaining qty from delivery (before invoicing)
                // quantity = invoiced qty
                let remaining_qty = data.order_quantity - data.quantity;

                // Use transaction if provided, otherwise use pool
                let request = transaction ? new sql.Request(transaction) : pool.request();

                // Determine new status:
                // - If remaining_qty > 0: Status stays 1 (Open) with updated remaining_qty
                // - If remaining_qty <= 0: Status becomes 2 (Closed) with remaining_qty = 0
                let newStatus = remaining_qty <= 0 ? 2 : 1;
                let finalRemainingQty = remaining_qty <= 0 ? 0 : remaining_qty;

                // Update the delivery item
                await request
                    .input('delivery_id', sql.Int, data.delivery_id || data.base_id)
                    .input('item_id', sql.Int, data.item_id)
                    .input('base_line_id', sql.Int, data.base_line_id)
                    .input('remaining_qty', sql.Float, finalRemainingQty)
                    .input('status', sql.Int, newStatus)
                    .input('updated_by', sql.Int, userId)
                    .input('updated_at', sql.DateTime, new Date())
                    .query(`
                    UPDATE sales_delivery_items 
                    SET 
                        status = @status,
                        remaining_qty = @remaining_qty,
                        updated_by = @updated_by,
                        updated_at = @updated_at
                    WHERE 
                        delivery_id = @delivery_id 
                        AND id = @base_line_id 
                        AND item_id = @item_id
                        AND status IN (1, 2)  -- Update if Open or Closed
                `);

                console.log(`Updated delivery item ${data.item_id} in delivery ${data.base_id}: remaining_qty=${finalRemainingQty}, status=${newStatus}`);
            }

            // Update parent delivery orders
            if (deliveryIds.length > 0) {
                let request1 = transaction ? new sql.Request(transaction) : pool.request();

                // Check status of all items in each delivery
                const checkQuery = `
                SELECT 
                    delivery_id,
                    COUNT(*) as total_items,
                    SUM(CASE WHEN status = 2 THEN 1 ELSE 0 END) as closed_items,
                    SUM(CASE WHEN status = 1 THEN 1 ELSE 0 END) as open_items
                FROM sales_delivery_items 
                WHERE delivery_id IN (${deliveryIds.map((_, i) => `@id${i}`).join(',')})
                GROUP BY delivery_id
            `;

                deliveryIds.forEach((id, i) => {
                    request1.input(`id${i}`, sql.Int, id);
                });

                const checkResult = await request1.query(checkQuery);
                console.log('Delivery status check:', checkResult.recordset);

                // Update each delivery based on its items status
                for (const row of checkResult.recordset) {
                    let newDeliveryStatus;

                    if (row.closed_items === row.total_items) {
                        // All items closed
                        newDeliveryStatus = 'Closed';
                    } else if (row.closed_items > 0) {
                        // Some items closed, some still open
                        newDeliveryStatus = 'Partially Invoiced';
                    } else {
                        // All items still open
                        newDeliveryStatus = 'Open';
                    }

                    // Update the delivery order status
                    await request1
                        .input('delivery_id', sql.Int, row.delivery_id)
                        .input('status', sql.NVarChar, newDeliveryStatus)
                        .input('userId', sql.Int, userId)
                        .query(`
                        UPDATE sales_delivery 
                        SET 
                            status = @status,
                            updated_by = @userId,
                            updated_at = GETDATE()
                        WHERE id = @delivery_id
                        AND status != @status  -- Only update if status is changing
                    `);

                    console.log(`Updated delivery ${row.delivery_id} to status: ${newDeliveryStatus}`);
                }
            }

            return true;
        } catch (err) {
            console.error('Error updating delivery status:', err);
            throw new Error('Error updating delivery status: ' + err.message);
        }
    }

    static async updateReopenStatus(orderItems, userId, req, transaction) {
        try {
            console.log('deliveryorderItems:', orderItems);
            let orderIds = [];
            const pool = await getConnection(req);
            for (const data of orderItems) {
                if (data.item_id != '') {
                    if (!orderIds.includes(data.base_id)) {
                        orderIds.push(data.base_id);
                    }

                    // Check if contact person exists
                    const checkResult = await pool.request()
                        .input('delivery_id', sql.Int, data.base_id)
                        .input('item_id', sql.Int, data.item_id)
                        .input('base_line_id', sql.Int, data.base_line_id)
                        .query(`
                            SELECT id FROM sales_delivery_items WHERE delivery_id = @delivery_id and id = @base_line_id and item_id = @item_id  
                        `);

                    let remaining_qty = data.order_quantity + data.quantity;
                    let request = transaction ? new sql.Request(transaction) : pool.request();
                    //let  request = await pool.request();
                    request.input('delivery_id', sql.Int, data.base_id)
                    request.input('item_id', sql.Int, data.item_id)
                    request.input('base_line_id', sql.Int, data.base_line_id)
                    request.input('order_status', sql.Int, 1)
                    request.input('remaining_qty', sql.Int, data.quantity)
                    request.input('updated_by', sql.Int, userId);
                    request.input('updated_at', sql.DateTime, new Date());
                    if (checkResult.recordset.length > 0) {
                        // If contact person exists, update the record

                        await request.query(`
                                    UPDATE sales_delivery_items SET
                                        status = @order_status,
                                        remaining_qty = remaining_qty + @remaining_qty,
                                        updated_by = @updated_by,
                                        updated_at = @updated_at
                                    WHERE delivery_id = @delivery_id and id = @base_line_id 
                                `);

                    }
                }
            }
            console.log('orderIds', orderIds);
            if (orderIds.length != 0) {
                let request1 = transaction ? new sql.Request(transaction) : pool.request();

                // Create a parameterized query
                const query = `
                        UPDATE sales_delivery 
                        SET 
                            status = 'Open',
                            updated_by = @userId,
                            updated_at = GETDATE()
                        WHERE id IN (${orderIds.map((_, i) => `@id${i}`).join(',')})
                        AND EXISTS (
                            SELECT 1 
                            FROM sales_delivery_items 
                            WHERE delivery_id = sales_delivery.id 
                            AND status = 1
                        )`;
                console.log(query);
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

    static async delete(id, req, transaction = null) {
        try {
            const pool = await getConnection(req);
            const request = transaction ? transaction.request() : pool.request();

            await request
                .input('id', sql.Int, id)
                .query(`UPDATE sales_delivery_items 
                    SET is_deleted = 1 
                    WHERE id = @id`);
        } catch (error) {
            throw new Error(`Error soft-deleting sales delivery item: ${error.message}`);
        }
    }

    static async getByDeliveryIdItemId(delivery_id, item_id, req) {
        try {
            const pool = await getConnection(req);
            const request = pool.request();

            let result = await request
                .input('delivery_id', sql.Int, delivery_id)
                .input('item_id', sql.Int, item_id)
                .query(`SELECT * FROM sales_delivery_items 
                   
                    WHERE delivery_id = @delivery_id and item_id = @item_id`);
            // Execute the query
            console.log(`SELECT * FROM sales_delivery_items 
                   
                    WHERE delivery_id = ${delivery_id} and item_id = ${item_id}`)
            return result.recordset[0]?.id || '';
        } catch (error) {
            throw new Error(`Error soft-deleting sales delivery item: ${error.message}`);
        }
    }
}

module.exports = SalesDeliveryItems;
