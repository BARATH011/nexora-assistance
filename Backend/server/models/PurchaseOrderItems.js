const getConnection = require('../server');
const sql = require('mssql');
const PurchaseOrderSailing = require('./PurchaseOrderSailing');

class PurchaseOrderItems {
    static tablename = 'purchase_orders_items';

    static capSailingByOpenQty(row, openQtyOverride = null) {
        if (!row) return row;
        const qty = parseFloat(row.quantity) || 0;
        const received = parseFloat(row.received_qty) || 0;
        const openQty = openQtyOverride !== null && openQtyOverride !== undefined
            ? Math.max(0, parseFloat(openQtyOverride) || 0)
            : Math.max(0, qty - received);

        const hasRS = row.ready_stock !== null && row.ready_stock !== undefined && row.ready_stock !== '';
        const hasS1 = row.sailing_qty_1 !== null && row.sailing_qty_1 !== undefined && row.sailing_qty_1 !== '';
        const hasS2 = row.sailing_qty_2 !== null && row.sailing_qty_2 !== undefined && row.sailing_qty_2 !== '';

        const rs = parseFloat(row.ready_stock) || 0;
        const s1 = hasS1
            ? (parseFloat(row.sailing_qty_1) || 0)
            : (!hasS2 ? (parseFloat(row.sailing_qty) || 0) : 0);
        const s2 = parseFloat(row.sailing_qty_2) || 0;

        const totalAllocated = rs + s1 + s2;
        if (totalAllocated <= openQty) {
            return {
                ...row,
                sailing_qty: s1 + s2,
            };
        }

        let excess = totalAllocated - openQty;

        const adjRs = Math.max(0, rs - excess);
        excess = Math.max(0, excess - rs);

        const adjS1 = Math.max(0, s1 - excess);
        excess = Math.max(0, excess - s1);

        const adjS2 = Math.max(0, s2 - excess);

        return {
            ...row,
            ready_stock: hasRS ? adjRs : row.ready_stock,
            sailing_qty_1: (hasS1 || (!hasS2 && s1 > 0)) ? adjS1 : row.sailing_qty_1,
            sailing_qty_2: hasS2 ? adjS2 : row.sailing_qty_2,
            sailing_qty: adjS1 + adjS2,
        };
    }
    constructor(data) {
        this.enquiry_id = data.enquiry_id;
        this.item_id = data.item_id;
        this.item_no = data.item_no;
        this.quantity = data.quantity;
        this.unit_price = data.unit_price;
        this.sub_total = data.sub_total;
        this.cog_distr_rule = data.cog_distr_rule;
        this.discount_percent = data.discount_percent;
        this.discount = data.discount;
        this.total_after_discount = data.total_after_discount;
        this.footer_discount = data.footer_discount;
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
            let result = await pool.request().query('SELECT * FROM purchase_orders_items');
            return result.recordset;
        } catch (err) {
            console.error('Error fetching purchase order items:', err);
            throw new Error('Error fetching purchase order items');
        }
    }

    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                .query('SELECT * FROM purchase_orders_items WHERE id = @id');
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
                //.query('SELECT * FROM purchase_orders_items WHERE order_id = @id');
                //.query('SELECT A.*, B.status as quotation_status, B.remaining_qty as quotation_quantity FROM purchase_orders_items as A LEFT JOIN purchase_quotation_items AS B ON A.quotation_id=B.quotation_id AND A.item_id = B.item_id WHERE A.order_id = @id');
                .query(`SELECT A.*, B.status as quotation_status, B.remaining_qty as quotation_quantity, C.item_code,  C.name as item_name, C.msdc, D.name as uom_name, F.name as tax_name,W.warehouse_code,
    W.warehouse_name,
    W.location_id,
    ISNULL(R.received_qty, 0) AS received_qty,
    (A.quantity - ISNULL(R.received_qty, 0)) AS open_qty,
    CASE 
        WHEN (A.quantity - ISNULL(R.received_qty, 0)) <= 0 THEN 'Closed'
        WHEN ISNULL(R.received_qty, 0) > 0 THEN 'Partially'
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
                FROM purchase_orders_items as A 
                LEFT JOIN purchase_quotation_items AS B ON A.quotation_id=B.quotation_id AND A.item_id = B.item_id 
                LEFT JOIN items AS C ON A.item_id=C.id 
                LEFT JOIN uom_groups AS D ON A.uom_code=D.id
                LEFT JOIN tax_groups AS F ON A.tax_code=F.id
                LEFT JOIN warehouses AS W ON A.warehouse_id = W.id
                LEFT JOIN (
                    SELECT pri.base_line_id, SUM(pri.quantity) AS received_qty
                    FROM purchase_receipt_items pri
                    INNER JOIN purchase_receipt pr ON pr.id = pri.receipt_id
                    WHERE pri.base_type = 'Orders'
                      AND pri.base_id = @id
                      AND ISNULL(pr.status, '') <> 'Cancelled'
                      AND ISNULL(pr.is_active, 1) = 1
                    GROUP BY pri.base_line_id
                ) AS R ON R.base_line_id = A.id
                WHERE A.order_id = @id AND (A.is_deleted = 0 OR A.is_deleted IS NULL)`);
            return (result.recordset || []).map(row => PurchaseOrderItems.capSailingByOpenQty(row));
        } catch (err) {
            console.error('Error fetching purchase order item by order_id ID:', err);
            throw new Error('Error fetching purchase order item by order_id ID');
        }
    }


    // static async getBySelectedId(orderIds, req) {
    //     try {
    //         const pool = await getConnection(req);
    //         const request = pool.request();

    //         // Construct the query string with parameterized inputs
    //         let query = `SELECT  A.*, A.status as order_status, A.remaining_qty as order_quantity, A.id as unique_id, B.manage_itemby_id, B.name as item_name, B.item_group_id,
    //         (CASE 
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
    //         FROM purchase_orders_items as A, 
    //         items as B 
    //         WHERE A.item_id=B.id AND A.status = 1 AND (A.is_deleted = 0 OR A.is_deleted IS NULL) and A.order_id IN (${orderIds.map((id, index) => '@id' + index).join(', ')})`;

    //         // Bind the parameters dynamically
    //         orderIds.forEach((id, index) => {
    //             request.input('id' + index, sql.Int, id);
    //         });

    //         // Execute the query
    //         let result = await request.query(query);

    //         return result.recordset;
    //     } catch (err) {
    //         console.error('Error retrieving purchase order items:', err);
    //         throw new Error('Error retrieving purchase order items');
    //     }
    // }

    static async getBySelectedId(orderIds, req) {
        try {
            const pool = await getConnection(req);
            const request = pool.request();

            // Construct the query string with parameterized inputs
            let query = `
        SELECT  
            A.*, 
            A.status as order_status, 
            A.remaining_qty as order_quantity, 
            A.id as unique_id, 
            B.manage_itemby_id, 
            B.name as item_name, 
            B.msdc, 
            B.item_group_id,
            B.i_gl_account_id,
            -- Cost Head Codes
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
            END) AS cost_head_5_code,
            -- Get Expense Account ID (account_id = 1) and Purchase Offset Account ID (account_id = 27)
            (
                SELECT TOP 1 
                    CASE B.i_gl_account_id
                        WHEN 1 THEN (SELECT TOP 1 ca_account_id FROM warehouses_accounting WHERE warehouse_id = A.warehouse_id AND account_id = 1)
                        WHEN 2 THEN (SELECT TOP 1 ca_account_id FROM item_groups_accounting WHERE item_group_id = B.item_group_id AND account_id = 1)
                        WHEN 3 THEN (SELECT TOP 1 ca_account_id FROM item_level_accounting WHERE item_id = B.id AND account_id = 1)
                        ELSE NULL
                    END
            ) AS expense_account_id,
            (
                SELECT TOP 1 
                    CASE B.i_gl_account_id
                        WHEN 1 THEN (SELECT TOP 1 ca_account_id FROM warehouses_accounting WHERE warehouse_id = A.warehouse_id AND account_id = 27)
                        WHEN 2 THEN (SELECT TOP 1 ca_account_id FROM item_groups_accounting WHERE item_group_id = B.item_group_id AND account_id = 27)
                        WHEN 3 THEN (SELECT TOP 1 ca_account_id FROM item_level_accounting WHERE item_id = B.id AND account_id = 27)
                        ELSE NULL
                    END
            ) AS purchase_offset_account_id
        FROM purchase_orders_items A
        INNER JOIN items B ON A.item_id = B.id
        WHERE A.status = 1 
            AND (A.is_deleted = 0 OR A.is_deleted IS NULL) 
            AND A.order_id IN (${orderIds.map((id, index) => '@id' + index).join(', ')})`;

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
            let pool = await sql.connect(config);
            let result = await pool.request()
                .input('order_id', sql.Int, data.order_id)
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
                .input('sub_total', sql.Float, data.sub_total)
                .input('discount_percent', sql.Float, data.discount_percent)
                .input('total_after_discount', sql.Float, data.total_after_discount)
                .input('footer_discount', sql.Float, data.footer_discount)
                .input('created_by', sql.Int, data.created_by)
                .input('created_at', sql.DateTime, data.created_at || new Date())
                .input('updated_by', sql.Int, data.updated_by)
                .input('updated_at', sql.DateTime, data.updated_at || new Date())
                .input('contract_value', sql.Float, data.contract_value || null)
                .input('balance_budget', sql.Float, data.balance_budget || null)
                .query(`
                    INSERT INTO purchase_orders_items (
                        order_id, item_id, item_no, quantity, unit_price, cog_distr_rule, discount, distr_rule, tax_code, total, 
                        uom_code, sub_total, discount_percent, total_after_discount, footer_discount, created_by, created_at, 
                        updated_by, updated_at, contract_value, balance_budget
                    ) VALUES (
                        @order_id, @item_id, @item_no, @quantity, @unit_price, @cog_distr_rule, @discount, @distr_rule, @tax_code, @total,
                         @uom_code, @sub_total, @discount_percent, @total_after_discount, @footer_discount, @created_by, @created_at, 
                         @updated_by, @updated_at, @contract_value, @balance_budget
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
                .input('order_id', sql.Int, data.order_id)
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
                .input('sub_total', sql.Float, data.sub_total)
                .input('discount_percent', sql.Float, data.discount_percent)
                .input('total_after_discount', sql.Float, data.total_after_discount)
                .input('footer_discount', sql.Float, data.footer_discount)
                .input('created_by', sql.Int, data.created_by)
                .input('created_at', sql.DateTime, data.created_at)
                .input('updated_by', sql.Int, data.updated_by)
                .input('updated_at', sql.DateTime, data.updated_at || new Date())
                .input('contract_value', sql.Float, data.contract_value || null)
                .input('balance_budget', sql.Float, data.balance_budget || null)
                .query(`
                    UPDATE purchase_orders_items SET
                        order_id = @order_id,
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
                        sub_total = @sub_total, 
                        discount_percent = @discount_percent, 
                        total_after_discount = @total_after_discount, 
                        footer_discount = @footer_discount,
                        contract_value = @contract_value,
                        balance_budget = @balance_budget,
                        created_by = @created_by,
                        created_at = @created_at,
                        updated_by = @updated_by,
                        updated_at = @updated_at
                    WHERE id = @id
                `);
            return result.recordset;
        } catch (err) {
            console.error('Error updating purchase order item:', err);
            throw new Error('Error updating purchase order item');
        }
    }

    static async insertMultiple(order_id, orderItems, userId, req, transaction) {
        try {
            const pool = await getConnection(req);
            for (const data of orderItems) {
                // Check if contact person exists
                const checkResult = await pool.request()
                    .input('id', sql.Int, data.id)
                    .query(`
                        SELECT id FROM purchase_orders_items WHERE id = @id
                    `);
                if (data.item_no != "") {
                    // let  request = await pool.request();
                    let request = transaction ? new sql.Request(transaction) : pool.request();
                    let revisionRate = 0;
                    if (data.revision_rate !== undefined && data.revision_rate !== null && data.revision_rate !== '') {
                        const parsed = parseFloat(data.revision_rate);
                        if (!isNaN(parsed) && isFinite(parsed)) {
                            revisionRate = parsed;
                        } else {
                            console.warn(`Invalid revision_rate value: "${data.revision_rate}" for item ${data.item_no}, defaulting to 0`);
                        }
                    }
                    request.input('id', sql.Int, data.id);
                    request.input('order_id', sql.Int, order_id);
                    request.input('item_id', sql.Int, data.item_id);
                    request.input('item_no', sql.NVarChar, data.item_no);
                    request.input('quantity', sql.Float, data.quantity || null);
                    request.input('unit_price', sql.Float, data.unit_price || null);
                    request.input('cog_distr_rule', sql.NVarChar, data.cog_distr_rule || null);
                    request.input('discount', sql.Float, data.discount || null);
                    request.input('distr_rule', sql.NVarChar, data.distr_rule || null);
                    request.input('tax_code', sql.Int, data.tax_code || null);
                    request.input('tax_rate', sql.Float, data.tax_rate || null);
                    request.input('tax_amount', sql.Float, data.tax_amount || null);
                    request.input('total', sql.Float, data.total || null);
                    request.input('uom_code', sql.NVarChar, data.uom_code == null ? null : data.uom_code.toString() || null);
                    request.input('warehouse_id', sql.Int, data.warehouse_id || null)
                    request.input('cost_center_id', sql.Int, data.cost_center_id || null)
                    request.input('remarks', sql.Text, data.remarks || null);
                    let receivedQty = 0;
                    if (checkResult.recordset.length > 0 && data.id) {
                        const recReq = transaction ? new sql.Request(transaction) : pool.request();
                        const recResult = await recReq
                            .input('base_line_id', sql.Int, data.id)
                            .query(`
                                SELECT ISNULL(SUM(pri.quantity), 0) AS received_qty
                                FROM purchase_receipt_items pri
                                INNER JOIN purchase_receipt pr ON pr.id = pri.receipt_id
                                WHERE pri.base_type = 'Orders'
                                  AND pri.base_line_id = @base_line_id
                                  AND ISNULL(pr.status, '') <> 'Cancelled'
                                  AND ISNULL(pr.is_active, 1) = 1
                            `);
                        receivedQty = parseFloat(recResult.recordset[0]?.received_qty) || 0;
                    }
                    const effectiveRemainingQty = receivedQty > 0
                        ? Math.max(0, (parseFloat(data.quantity) || 0) - receivedQty)
                        : (data.quantity || null);
                    const cappedSailing = PurchaseOrderItems.capSailingByOpenQty({
                        quantity: data.quantity,
                        received_qty: receivedQty,
                        ready_stock: data.ready_stock,
                        sailing_qty_1: data.sailing_qty_1,
                        sailing_qty_2: data.sailing_qty_2,
                        sailing_qty: data.sailing_qty,
                    });

                    request.input('quotation_id', sql.Int, data.quotation_id);
                    request.input('remaining_qty', sql.Float, effectiveRemainingQty);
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

                    request.input('converted_qty', sql.Float, data.converted_qty || data.quantity);
                    request.input('converted_uom_id', sql.Int, data.converted_uom_id || data.uom_code);
                    request.input('contract_value', sql.Float, data.contract_value || null);
                    request.input('balance_budget', sql.Float, data.balance_budget || null);
                    request.input('budget', sql.Float, data.budget || null);
                    request.input('committed', sql.Float, data.committed || null);
                    request.input('progress_percent', sql.Float, data.progress_percent || null);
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
                    request.input('revision_rate', sql.Float, revisionRate || 0);
                    request.input('sailing_qty_1', sql.Float, cappedSailing.sailing_qty_1 != null && cappedSailing.sailing_qty_1 !== '' ? parseFloat(cappedSailing.sailing_qty_1) : null);
                    request.input('sailing_qty_2', sql.Float, cappedSailing.sailing_qty_2 != null && cappedSailing.sailing_qty_2 !== '' ? parseFloat(cappedSailing.sailing_qty_2) : null);
                    const calculatedSailing = (parseFloat(cappedSailing.sailing_qty_1) || 0) + (parseFloat(cappedSailing.sailing_qty_2) || 0);
                    request.input('sailing_qty', sql.Float, calculatedSailing > 0 ? calculatedSailing : (parseFloat(cappedSailing.sailing_qty) || 0));
                    request.input('ready_stock', sql.Float, cappedSailing.ready_stock != null && cappedSailing.ready_stock !== '' ? parseFloat(cappedSailing.ready_stock) : null);
                    if (checkResult.recordset.length > 0 && data.item_id != "") {
                        // If contact person exists, update the record

                        await request.query(`
                                    UPDATE purchase_orders_items SET
                                    order_id = @order_id,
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
                                    quotation_id = @quotation_id,
                                    remaining_qty = @remaining_qty,
                                    base_type = @base_type,
                                    base_id = @base_id,
                                    base_line_id = @base_line_id,
                                     sub_total = @sub_total, 
                                    discount_percent = @discount_percent, 
                                    total_after_discount = @total_after_discount, 
                                    footer_discount = @footer_discount,
                                    updated_by = @updated_by,
                                    updated_at = @updated_at,
                                    converted_qty = @converted_qty,
                                    converted_uom_id = @converted_uom_id,
                                    contract_value = @contract_value,
                                    balance_budget = @balance_budget,
                                    budget = @budget,
                                    committed = @committed,
                                    progress_percent = @progress_percent,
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
                                    revision_rate = @revision_rate,
                                    sailing_qty = @sailing_qty,
                                    ready_stock = @ready_stock,
                                    sailing_qty_1 = @sailing_qty_1,
                                    sailing_qty_2 = @sailing_qty_2
                                    WHERE id = @id
                                `);
                    } else {
                        // If contact person does not exist, insert a new record


                        await request.query(`
                                INSERT INTO purchase_orders_items (
                                    order_id, item_id, item_no, quantity, unit_price, cog_distr_rule, discount, distr_rule, tax_code, 
                                    tax_rate, tax_amount, total, uom_code, warehouse_id, cost_center_id, remarks, quotation_id, 
                                    remaining_qty, base_type, base_id, base_line_id, sub_total, discount_percent, total_after_discount,
                                     footer_discount, created_by, created_at, converted_qty, converted_uom_id, contract_value, balance_budget,
                                    budget, committed, progress_percent,
                                     cost_head_1, cost_head_2, cost_head_3, cost_head_4, cost_head_5,
                                    cost_head_1_type, cost_head_2_type, cost_head_3_type, cost_head_4_type, cost_head_5_type, revision_rate, sailing_qty, ready_stock, sailing_qty_1, sailing_qty_2
                                ) VALUES (
                                    @order_id, @item_id, @item_no, @quantity, @unit_price, @cog_distr_rule, @discount, @distr_rule, @tax_code,
                                    @tax_rate, @tax_amount, @total, @uom_code, @warehouse_id, @cost_center_id, @remarks, @quotation_id,
                                    @remaining_qty, @base_type, @base_id, @base_line_id, @sub_total, @discount_percent, @total_after_discount,
                                    @footer_discount, @created_by, @created_at, @converted_qty, @converted_uom_id , @contract_value, @balance_budget,
                                    @budget, @committed, @progress_percent,
                                    @cost_head_1, @cost_head_2, @cost_head_3, @cost_head_4, @cost_head_5,
                                    @cost_head_1_type, @cost_head_2_type, @cost_head_3_type, @cost_head_4_type, @cost_head_5_type, @revision_rate, @sailing_qty, @ready_stock, @sailing_qty_1, @sailing_qty_2
                                )
                                `);
                    }
                }
            }
            return true;
        } catch (err) {
            console.error('Error creating purchase order items:', err);
            throw new Error('Error creating purchase order items');
        }
    }

    static async updateStatus(orderItems, userId, req, transaction) {
        try {
            console.log('orderItems++++++:', orderItems);
            const pool = await getConnection(req);
            const orderIds = [...new Set(orderItems
                .filter(item => item.item_id !== '')
                .map(item => item.order_id || (item.base_type === 'Orders' ? item.base_id : null))
                .filter(Boolean)
            )];


            for (const data of orderItems.filter(item => item.item_id !== '')) {
                const targetOrderId = data.order_id || (data.base_type === 'Orders' ? data.base_id : null);
                if (!targetOrderId) continue;

                const remaining_qty = data.order_quantity - data.quantity;
                const openQty = Math.max(0, parseFloat(remaining_qty) || 0);

                // Fetch current PO line to adjust sailing quantities based on remaining open qty
                const selectReq = transaction ? new sql.Request(transaction) : pool.request();
                selectReq
                    .input('order_id', sql.Int, targetOrderId)
                    .input('item_id', sql.Int, data.item_id)
                    .input('base_line_id', sql.Int, data.base_line_id || null);
                const poRowResult = await selectReq.query(`
                    SELECT TOP 1 id, quantity, ready_stock, sailing_qty, sailing_qty_1, sailing_qty_2
                    FROM purchase_orders_items
                    WHERE order_id = @order_id
                      AND item_id = @item_id
                      AND (@base_line_id IS NULL OR id = @base_line_id)
                      AND (is_deleted = 0 OR is_deleted IS NULL)
                `);

                const existingRow = poRowResult.recordset[0] || null;
                let readyStockVal = existingRow ? existingRow.ready_stock : null;
                let sailingQty1Val = existingRow ? existingRow.sailing_qty_1 : null;
                let sailingQty2Val = existingRow ? existingRow.sailing_qty_2 : null;
                let sailingQtyVal = existingRow ? existingRow.sailing_qty : null;

                if (existingRow) {
                    const capped = PurchaseOrderItems.capSailingByOpenQty(existingRow, openQty);
                    readyStockVal = capped.ready_stock != null && capped.ready_stock !== '' ? parseFloat(capped.ready_stock) : null;
                    sailingQty1Val = capped.sailing_qty_1 != null && capped.sailing_qty_1 !== '' ? parseFloat(capped.sailing_qty_1) : null;
                    sailingQty2Val = capped.sailing_qty_2 != null && capped.sailing_qty_2 !== '' ? parseFloat(capped.sailing_qty_2) : null;
                    sailingQtyVal = capped.sailing_qty != null && capped.sailing_qty !== '' ? parseFloat(capped.sailing_qty) : 0;
                }

                const request = transaction ? new sql.Request(transaction) : pool.request();

                // Prepare common inputs
                request.input('order_id', sql.Int, targetOrderId)
                    .input('item_id', sql.Int, data.item_id)
                    .input('base_line_id', sql.Int, data.base_line_id || null)
                    .input('order_status', sql.Int, data.order_status)
                    .input('remaining_qty', sql.Float, remaining_qty)
                    .input('ready_stock', sql.Float, readyStockVal)
                    .input('sailing_qty_1', sql.Float, sailingQty1Val)
                    .input('sailing_qty_2', sql.Float, sailingQty2Val)
                    .input('sailing_qty', sql.Float, sailingQtyVal)
                    .input('updated_by', sql.Int, userId)
                    .input('updated_at', sql.DateTime, new Date());

                // Check and update in a single operation
                await request.query(`
    UPDATE purchase_orders_items 
    SET status = @order_status,
        remaining_qty = @remaining_qty,
        ready_stock = @ready_stock,
        sailing_qty_1 = @sailing_qty_1,
        sailing_qty_2 = @sailing_qty_2,
        sailing_qty = @sailing_qty,
        updated_by = @updated_by,
        updated_at = @updated_at
    WHERE order_id = @order_id 
    AND item_id = @item_id
    AND (@base_line_id IS NULL OR id = @base_line_id)
    AND (is_deleted = 0 OR is_deleted IS NULL)
    IF @@ROWCOUNT = 0
    INSERT INTO purchase_orders_items 
    (order_id, item_id, status, remaining_qty, created_by, created_at, updated_by, updated_at)
    VALUES 
    (@order_id, @item_id, @order_status, @remaining_qty, @updated_by, @updated_at, @updated_by, @updated_at)
`);

                if (existingRow) {
                    await PurchaseOrderSailing.syncOrderItemSailing(
                        targetOrderId,
                        data.item_id,
                        sailingQty1Val || 0,
                        sailingQty2Val || 0,
                        userId,
                        req,
                        transaction
                    );
                }
            }

            console.log('orderIds', orderIds);
            // if(orderIds.length != 0)
            // {
            //     for (const order_id of orderIds) {
            //         let checkResult1 = await pool.request()
            //         .input('order_id', sql.Int, order_id)
            //         .query(`
            //             SELECT count(id) as count FROM purchase_orders_items WHERE order_id = @order_id and status = 1
            //         `);
            //         let count = checkResult1.recordset[0].count;
            //         console.log(count);
            //         if (count == 0) {
            //             //let  request = await pool.request();
            //             let request1 = transaction ? new sql.Request(transaction) :  pool.request();
            //             request1.input('order_id', sql.Int, order_id)

            //             request1.input('order_status', sql.NVarChar, 'Closed')
            //             request1.input('updated_by', sql.Int, userId);
            //             request1.input('updated_at', sql.DateTime, new Date());
            //             await request1.query(`
            //             UPDATE purchase_orders SET
            //                 status = @order_status,
            //                 updated_by = @updated_by,
            //                 updated_at = @updated_at
            //             WHERE id = @order_id
            //         `);
            //         }
            //     }
            // }

            if (orderIds.length != 0) {
                let request1 = transaction ? new sql.Request(transaction) : pool.request();

                // Create a parameterized query
                const query = `
                                            UPDATE purchase_orders 
                                            SET 
                                                status = 'Closed',
                                                updated_by = @userId,
                                                updated_at = GETDATE()
                                            WHERE id IN (${orderIds.map((_, i) => `@id${i}`).join(',')})
                                            AND NOT EXISTS (
                                                SELECT 1 
                                                FROM purchase_orders_items 
                                                WHERE order_id = purchase_orders.id 
                                                AND status <> 2
                                            )`;

                // Add parameters
                request1.input('userId', sql.Int, userId);
                orderIds.forEach((id, i) => {
                    request1.input(`id${i}`, sql.Int, id);
                });
                console.log("query:", query)
                await request1.query(query);
            }

            // if (orderIds.length) {
            //     console.log('orderIds', orderIds);
            //     // 1. Find which orders have no active items (status = 1)
            //     let orderResult = await (transaction ? new sql.Request(transaction) : pool.request())
            //         .query(`
            //         SELECT order_id 
            //         FROM purchase_orders_items 
            //         WHERE order_id IN (${orderIds.join(',')})
            //         AND status = 1
            //         GROUP BY order_id
            //         HAVING COUNT(id) = 0
            //       `);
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
            //           UPDATE purchase_orders 
            //           SET 
            //             status = @order_status,
            //             updated_by = @updated_by,
            //             updated_at = @updated_at
            //           WHERE id IN (${ordersToClose.join(',')})
            //         `);
            //         console.log(`UPDATE purchase_orders 
            //           SET 
            //             status = @order_status,
            //             updated_by = @updated_by,
            //             updated_at = @updated_at
            //           WHERE id IN (${ordersToClose.join(',')})`);
            //     }
            // }

            return true;
        } catch (err) {
            console.error('Error creating purchase orders item update status:', err);
            throw new Error('Error creating  purchase orders item update status');
        }
    }



    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            await pool.request()
                .input('id', sql.Int, id)
                .query(`UPDATE ${this.tablename} 
                    SET is_deleted = 1 
                    WHERE id = @id`);
        } catch (error) {
            throw new Error(`Error soft-deleting purchase order item: ${error.message}`);
        }
    }

    // deleting multiple items 
    static async deleteMultiple(itemIds, req, transaction = null) {
        try {
            if (!itemIds || itemIds.length === 0) {
                console.log('No items to delete');
                return;
            }

            const pool = await getConnection(req);
            const request = transaction ? new sql.Request(transaction) : pool.request();

            const placeholders = itemIds.map((_, index) => `@id${index}`).join(',');


            itemIds.forEach((id, index) => {
                request.input(`id${index}`, sql.Int, id);
            });

            await request.query(`
            UPDATE ${this.tablename} 
            SET is_deleted = 1, 
                updated_at = GETDATE()
            WHERE id IN (${placeholders})
        `);

            console.log(`Soft-deleted ${itemIds.length} purchase order items:`, itemIds);
        } catch (error) {
            throw new Error(`Error soft-deleting purchase order items: ${error.message}`);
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

    static async getOrderByBaseId(baseIds, req) {
        try {
            const pool = await getConnection(req);
            // let result = await pool.request()
            //     .input('id', sql.Int, id)
            //     .query(`SELECT concat('pq', id) as id, indent_no as data_id, quotation_date as data_date, total as data_amount FROM ${this.tablename} WHERE id = @id`);

            const request = await pool.request()
            // Construct the query string with parameterized inputs
            let query = `SELECT  * FROM ${this.tablename} WHERE base_type='qutotaion' AND base_id IN (${baseIds.map((id, index) => '@id' + index).join(', ')})`;

            // Bind the parameters dynamically
            baseIds.forEach((id, index) => {
                request.input('id' + index, sql.Int, id);
            });

            // Execute the query
            let result = await request.query(query);
            return result.recordset;
        } catch (err) {
            console.error('Error fetching purchase quotation by  ID:', err);
            throw new Error('Error fetching purchase quotation item by ID');
        }
    }
    ///get Po Qty////////
    //   static async getPoQty(receipt_items, req) {
    //     try {
    //         // Get all purchase order items
    //         const pool = await getConnection(req);
    //         const result = await pool.request().query('SELECT * FROM purchase_orders_items');
    //         const poItems = result.recordset;

    //         // Create a map for quick lookup of PO items by order_id and item_id
    //         const poItemsMap = new Map();

    //         // Group PO items by order_id and then by item_id
    //         poItems.forEach(poItem => {
    //             if (!poItemsMap.has(poItem.order_id)) {
    //                 poItemsMap.set(poItem.order_id, new Map());
    //             }
    //             const orderMap = poItemsMap.get(poItem.order_id);
    //             orderMap.set(poItem.item_id, poItem.quantity);
    //         });

    //         // Process each receipt item to find matching PO quantity
    //         return receipt_items.map(receiptItem => {
    //             // Skip if there's no base_id (no associated PO)
    //             if (!receiptItem.base_id) {
    //                 return {
    //                     ...receiptItem,
    //                     po_qty: null
    //                 };
    //             }

    //             // Find the PO items for this base_id/order_id
    //             const orderMap = poItemsMap.get(receiptItem.base_id);
    //             if (!orderMap) {
    //                 return {
    //                     ...receiptItem,
    //                     po_qty: null
    //                 };
    //             }

    //             // Find the quantity for this specific item
    //             const poQty = orderMap.get(receiptItem.item_id) || null;

    //             return {
    //                 ...receiptItem,
    //                 po_qty: poQty
    //             };
    //         });

    //     } catch (err) {
    //         console.error('Error fetching purchase order items:', err);
    //         throw new Error('Error fetching purchase order items');
    //     }
    // }


    ///with order ids///

    // static async getPoQty(receipt_items, req) {
    //     try {
    //         // Get all purchase order items
    //         const pool = await getConnection(req);
    //         const result = await pool.request().query('SELECT * FROM purchase_orders_items');
    //         const poItems = result.recordset;

    //         // Create a map for quick lookup of PO items by order_id and item_id
    //         const poItemsMap = new Map();

    //         // Group PO items by order_id and then by item_id
    //         poItems.forEach(poItem => {
    //             if (!poItemsMap.has(poItem.order_id)) {
    //                 poItemsMap.set(poItem.order_id, new Map());
    //             }
    //             const orderMap = poItemsMap.get(poItem.order_id);
    //             orderMap.set(poItem.item_id, poItem.quantity);
    //         });

    //         // Collect unique order_ids from receipt items
    //         const poNos = new Set();

    //         // Process each receipt item to find matching PO quantity
    //         const itemsWithPoQty = receipt_items.map(receiptItem => {
    //             // Skip if there's no base_id (no associated PO)
    //             if (!receiptItem.base_id) {
    //                 return {
    //                     ...receiptItem,
    //                     po_qty: null
    //                 };
    //             }

    //             // Add to PO numbers set
    //             poNos.add(receiptItem.base_id);

    //             // Find the PO items for this base_id/order_id
    //             const orderMap = poItemsMap.get(receiptItem.base_id);
    //             if (!orderMap) {
    //                 return {
    //                     ...receiptItem,
    //                     po_qty: null
    //                 };
    //             }

    //             // Find the quantity for this specific item
    //             const poQty = orderMap.get(receiptItem.item_id) || null;

    //             return {
    //                 ...receiptItem,
    //                 po_qty: poQty
    //             };
    //         });

    //         // Convert Set to array and sort
    //         const uniquePoNos = Array.from(poNos).sort((a, b) => a - b);

    //         return {
    //             items: itemsWithPoQty,
    //             po_nos: uniquePoNos.length > 0 ? uniquePoNos : null
    //         };

    //     } catch (err) {
    //         console.error('Error fetching purchase order items:', err);
    //         throw new Error('Error fetching purchase order items');
    //     }
    // }


    //with order_nos//
    static async getPoQty(receipt_items, req) {
        try {
            // Get all purchase order items
            const pool = await getConnection(req);

            // First get all purchase order items
            const poItemsResult = await pool.request().query('SELECT * FROM purchase_orders_items');
            const poItems = poItemsResult.recordset;

            // Create a map for quick lookup of PO items by order_id and item_id
            const poItemsMap = new Map();

            // Group PO items by order_id and then by item_id
            poItems.forEach(poItem => {
                if (!poItemsMap.has(poItem.order_id)) {
                    poItemsMap.set(poItem.order_id, new Map());
                }
                const orderMap = poItemsMap.get(poItem.order_id);
                orderMap.set(poItem.item_id, poItem.quantity);
            });

            // Collect unique order_ids from receipt items
            const orderIds = new Set();

            // Process each receipt item to find matching PO quantity
            const itemsWithPoQty = receipt_items.map(receiptItem => {
                // Skip if there's no base_id (no associated PO)
                if (!receiptItem.base_id) {
                    return {
                        ...receiptItem,
                        po_qty: null
                    };
                }

                // Add to order_ids set
                orderIds.add(receiptItem.base_id);

                // Find the PO items for this base_id/order_id
                const orderMap = poItemsMap.get(receiptItem.base_id);
                if (!orderMap) {
                    return {
                        ...receiptItem,
                        po_qty: null
                    };
                }

                // Find the quantity for this specific item
                const poQty = orderMap.get(receiptItem.item_id) || null;

                return {
                    ...receiptItem,
                    po_qty: poQty
                };
            });

            // If we have order_ids, fetch their corresponding order_nos from purchase_orders
            let poNos = [];
            if (orderIds.size > 0) {
                const orderIdsArray = Array.from(orderIds);
                const query = `SELECT order_no FROM purchase_orders WHERE id IN (${orderIdsArray.map(id => `'${id}'`).join(',')})`;
                const poResult = await pool.request().query(query);

                // Extract order_nos and sort them
                poNos = poResult.recordset.map(po => po.order_no).sort((a, b) => a - b);
            }

            return {
                items: itemsWithPoQty,
                po_nos: poNos
            };

        } catch (err) {
            console.error('Error fetching purchase order items:', err);
            throw new Error('Error fetching purchase order items');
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
                                    SELECT id FROM purchase_orders_items WHERE order_id = @order_id and id = @base_line_id and item_id = @item_id  
                                `);

                    let remaining_qty = data.order_quantity - data.quantity;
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
                                            UPDATE purchase_orders_items SET
                                                status = @order_status,
                                                 remaining_qty = remaining_qty + @remaining_qty,
                                                updated_by = @updated_by,
                                                updated_at = @updated_at
                                            WHERE order_id = @order_id and id = @base_line_id 
                                        `);

                    }
                }
            }
            console.log('orderIds', orderIds);
            if (orderIds.length != 0) {
                let request1 = transaction ? new sql.Request(transaction) : pool.request();

                // Create a parameterized query
                const query = `
                                UPDATE purchase_orders 
                                SET 
                                    status = 'Open',
                                    updated_by = @userId,
                                    updated_at = GETDATE()
                                WHERE id IN (${orderIds.map((_, i) => `@id${i}`).join(',')})
                                AND EXISTS (
                                    SELECT 1 
                                    FROM purchase_orders_items 
                                    WHERE order_id = purchase_orders.id 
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
            console.error('Error creating purchase orders item update status:', err);
            throw new Error('Error creating  purhcase orders item update status');
        }
    }
}

module.exports = PurchaseOrderItems;
