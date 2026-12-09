const getConnection = require('../server');
const sql = require('mssql');

class SalesOrderItems {
    constructor(data) {
        this.enquiry_id = data.enquiry_id;
        this.item_id = data.item_id;
        this.item_no = data.item_no;
        this.quantity = data.quantity;
        this.unit_price = data.unit_price;
        this.sold_price = data.sold_price;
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
            let result = await pool.request().query('SELECT * FROM sales_orders_items');
            return result.recordset;
        } catch (err) {
            console.error('Error fetching sales order items:', err);
            throw new Error('Error fetching sales order items');
        }
    }

    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                .query('SELECT * FROM sales_orders_items WHERE id = @id');
            return result.recordset[0];
        } catch (err) {
            console.error('Error fetching sales order item by ID:', err);
            throw new Error('Error fetching sales order item by ID');
        }
    }

    static async getByItemId(id, req) {
        try {
            console.log("Fetching sales order items for item_id:", id);
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                //.query('SELECT * FROM sales_orders_items WHERE order_id = @id');
                .query(`SELECT  B.*, A.quantity, B.id as order_id, A.item_id, A.id AS line_item_id, B.valid_until as delivery_date, C.item_no, c.name as item_name
                FROM sales_orders_items as A 
                LEFT JOIN sales_orders AS B ON A.order_id=B.id
                LEFT JOIN items AS C ON A.item_id=C.id
                 
                WHERE A.item_id = @id AND B.status='Open' `);
            return result.recordset;
        } catch (err) {
            console.error('Error fetching sales order item by order_id ID:', err);
            throw new Error('Error fetching sales order item by order_id ID');
        }
    }



    //     static async getByOrderId(id, revision_id, req) {
    //     try {
    //         const pool = await getConnection(req);
    //         let result = await pool.request()
    //             .input('id', sql.Int, id)
    //             .input('revision_id', sql.Int, revision_id)
    //             .query(`SELECT A.*, B.status as quotation_status, B.remaining_qty as quotation_quantity, C.name AS item_name, C.item_code, D.name as uom_name, F.name as tax_name, W.warehouse_code,
    //     W.warehouse_name,
    //     W.location_id,
    //                      (CASE 
    //                             WHEN A.cost_head_1_type = 'Cost Profit' THEN (SELECT cost_center_code FROM cost_profit_center WHERE id = A.cost_head_1)
    //                             WHEN A.cost_head_1_type = 'Distribution Rule' THEN (select distribution_code from distribution_rules WHERE id = A.cost_head_1)
    //                             ELSE '' 
    //                         END) AS cost_head_1_code,
    //                         (CASE 
    //                             WHEN A.cost_head_2_type = 'Cost Profit' THEN (SELECT cost_center_code FROM cost_profit_center WHERE id = A.cost_head_2)
    //                             WHEN A.cost_head_2_type = 'Distribution Rule' THEN (select distribution_code from distribution_rules WHERE id = A.cost_head_2)
    //                             ELSE '' 
    //                         END) AS cost_head_2_code,
    //                         (CASE 
    //                             WHEN A.cost_head_3_type = 'Cost Profit' THEN (SELECT cost_center_code FROM cost_profit_center WHERE id = A.cost_head_3)
    //                             WHEN A.cost_head_3_type = 'Distribution Rule' THEN (select distribution_code from distribution_rules WHERE id = A.cost_head_3)
    //                             ELSE '' 
    //                         END) AS cost_head_3_code,
    //                         (CASE 
    //                             WHEN A.cost_head_4_type = 'Cost Profit' THEN (SELECT cost_center_code FROM cost_profit_center WHERE id = A.cost_head_4)
    //                             WHEN A.cost_head_4_type = 'Distribution Rule' THEN (select distribution_code from distribution_rules WHERE id = A.cost_head_4)
    //                             ELSE '' 
    //                         END) AS cost_head_4_code,
    //                         (CASE 
    //                             WHEN A.cost_head_5_type = 'Cost Profit' THEN (SELECT cost_center_code FROM cost_profit_center WHERE id = A.cost_head_5)
    //                             WHEN A.cost_head_5_type = 'Distribution Rule' THEN (select distribution_code from distribution_rules WHERE id = A.cost_head_5)
    //                             ELSE '' 
    //                         END) AS cost_head_5_code,
    //                         (select top 1 stock_available from stocks WHERE item_id=A.item_id and warehouse_id=A.warehouse_id) as stock_available
    //                 FROM sales_orders_items as A 
    //                 LEFT JOIN sales_quotation_items AS B ON A.quotation_id=B.quotation_id AND A.item_id = B.item_id 
    //                 LEFT JOIN items AS C ON A.item_id=C.id 
    //                 LEFT JOIN uom_groups AS D ON A.uom_code=D.id
    //                  LEFT JOIN tax_groups AS F ON A.tax_code=F.id
    //                   LEFT JOIN warehouses AS W ON A.warehouse_id = W.id
    //                 WHERE A.order_id = @id AND A.revision_id = @revision_id AND (A.is_deleted = 0 OR A.is_deleted IS NULL)`);
    //             return result.recordset;
    //     } catch (error) {
    //         console.error("❌ SQL Error in getByOrderId:", error);
    //         throw new Error(`Error fetching sales order item by order_id ID: ${error.message}`);
    //     }
    // }


    static async getByOrderId(id, revision_id, req) {
        try {
            const pool = await getConnection(req);

            // First get the order items
            const orderItemsQuery = `
                SELECT 
                    A.id,
                    A.order_id,
                    A.revision_id,
                    A.quotation_id,
                    A.motor_warranty,
                    A.other_parts_warranty,
                    A.item_id,
                    A.item_no,
                    A.warehouse_id,
                    A.uom_code,
                    A.tax_code,
                    A.tax_rate,
                    A.tax_amount,
                    A.quantity,
                    A.unit_price,
                    A.remaining_qty,
                    A.delivery_remaining_qty,
                    A.delivery_status,
                    A.discount,
                    A.discount_percent,
                    A.sub_total,
                    A.total_after_discount,
                    A.footer_discount,
                    A.total,
                    A.cost_center_id,
                    A.cost_head_1,
                    A.cost_head_1_type,
                    A.cost_head_2,
                    A.cost_head_2_type,
                    A.cost_head_3,
                    A.cost_head_3_type,
                    A.cost_head_4,
                    A.cost_head_4_type,
                    A.cost_head_5,
                    A.cost_head_5_type,
                    A.status,
                    A.revision_rate,
                    A.mrp_unit_price,
                    A.selling_price,
                    A.approval_price,
                    A.dealer_price,
                    A.remarks,
                    A.project_details,
                    A.mailestone,
                    A.base_type,
                    A.base_id,
                    A.base_line_id,
                    A.cog_distr_rule,
                    A.distr_rule,
                    A.wo_planned_qty,
                    A.wo_remaining_qty,
                    A.is_deleted,
                    A.created_by,
                    A.created_at,
                    A.updated_by,
                    A.updated_at,
                    A.selected_warehouse_name,
                    A.selected_warehouse_stock,
                    A.sold_price,
                    SQ.quotation_no,
                    B.status as quotation_status, 
                    B.remaining_qty as quotation_quantity, 
                    C.name AS item_name, 
                    C.item_code, 
                    D.name as uom_name, 
                    F.name as tax_name,
                    W.warehouse_code,
                    W.warehouse_name,
                    W.location_id,
                    (CASE 
                        WHEN A.cost_head_1_type = 'Cost Profit' THEN (SELECT cost_center_code FROM cost_profit_center WHERE id = A.cost_head_1)
                        WHEN A.cost_head_1_type = 'Distribution Rule' THEN (SELECT distribution_code FROM distribution_rules WHERE id = A.cost_head_1)
                        ELSE '' 
                    END) AS cost_head_1_code,
                    (CASE 
                        WHEN A.cost_head_2_type = 'Cost Profit' THEN (SELECT cost_center_code FROM cost_profit_center WHERE id = A.cost_head_2)
                        WHEN A.cost_head_2_type = 'Distribution Rule' THEN (SELECT distribution_code FROM distribution_rules WHERE id = A.cost_head_2)
                        ELSE '' 
                    END) AS cost_head_2_code,
                    (CASE 
                        WHEN A.cost_head_3_type = 'Cost Profit' THEN (SELECT cost_center_code FROM cost_profit_center WHERE id = A.cost_head_3)
                        WHEN A.cost_head_3_type = 'Distribution Rule' THEN (SELECT distribution_code FROM distribution_rules WHERE id = A.cost_head_3)
                        ELSE '' 
                    END) AS cost_head_3_code,
                    (CASE 
                        WHEN A.cost_head_4_type = 'Cost Profit' THEN (SELECT cost_center_code FROM cost_profit_center WHERE id = A.cost_head_4)
                        WHEN A.cost_head_4_type = 'Distribution Rule' THEN (SELECT distribution_code FROM distribution_rules WHERE id = A.cost_head_4)
                        ELSE '' 
                    END) AS cost_head_4_code,
                    (CASE 
                        WHEN A.cost_head_5_type = 'Cost Profit' THEN (SELECT cost_center_code FROM cost_profit_center WHERE id = A.cost_head_5)
                        WHEN A.cost_head_5_type = 'Distribution Rule' THEN (SELECT distribution_code FROM distribution_rules WHERE id = A.cost_head_5)
                        ELSE '' 
                    END) AS cost_head_5_code
                FROM sales_orders_items A 
                OUTER APPLY (
                    SELECT TOP 1 status, remaining_qty
                    FROM sales_quotation_items
                    WHERE quotation_id = A.quotation_id AND item_id = A.item_id
                ) B
                LEFT JOIN items C ON A.item_id = C.id
                LEFT JOIN uom_groups D ON A.uom_code = D.id
                LEFT JOIN tax_groups F ON A.tax_code = F.id
                LEFT JOIN warehouses W ON A.warehouse_id = W.id
                LEFT JOIN sales_quotation SQ ON SQ.id = ISNULL(A.quotation_id, CASE WHEN A.base_type = 'Quotation' THEN A.base_id ELSE NULL END)
                WHERE A.order_id = @id 
                    AND A.revision_id = @revision_id 
                    AND (A.is_deleted = 0 OR A.is_deleted IS NULL)
                    ORDER BY A.id ASC
            `;

            let orderItemsResult = await pool.request()
                .input('id', sql.Int, id)
                .input('revision_id', sql.Int, revision_id)
                .query(orderItemsQuery);

            let orderItems = orderItemsResult.recordset;

            // Fallback: if no items found with specified revision_id, check for latest existing items for this order
            if (orderItems.length === 0) {
                const fallbackCheck = await pool.request()
                    .input('id', sql.Int, id)
                    .query(`
                        SELECT TOP 1 revision_id FROM sales_orders_items 
                        WHERE order_id = @id AND (is_deleted = 0 OR is_deleted IS NULL)
                        ORDER BY revision_id DESC, id DESC
                    `);
                if (fallbackCheck.recordset.length > 0) {
                    const fallbackRev = fallbackCheck.recordset[0].revision_id;
                    const fallbackResult = await pool.request()
                        .input('id', sql.Int, id)
                        .input('revision_id', sql.Int, fallbackRev)
                        .query(orderItemsQuery);
                    orderItems = fallbackResult.recordset;
                }
            }

            // If no items found, return empty array
            if (orderItems.length === 0) {
                return [];
            }

            // Get all active warehouses first
            let warehousesResult = await pool.request()
                .query(`
                SELECT 
                    id AS warehouse_id,
                    warehouse_name,
                    warehouse_code,
                    location_id
                FROM warehouses 
                WHERE is_active = 1
                ORDER BY warehouse_name
            `);

            const allWarehouses = warehousesResult.recordset;

            // Get unique item IDs from order items
            const itemIds = [...new Set(orderItems.map(item => item.item_id))];

            // Get stock for all items across all warehouses in one query
            let stockResult = await pool.request()
                .query(`
                SELECT 
                    item_id,
                    warehouse_id,
                    stock_available
                FROM (
                    SELECT 
                        item_id,
                        warehouse_id,
                        stock_available,
                        ROW_NUMBER() OVER (PARTITION BY item_id, warehouse_id ORDER BY id DESC) as rn
                    FROM stocks 
                    WHERE item_id IN (${itemIds.join(',')})
                ) s
                WHERE rn = 1
            `);

            // Create a map: item_id -> { warehouse_id: stock_available }
            const stockMap = {};
            stockResult.recordset.forEach(stock => {
                if (!stockMap[stock.item_id]) {
                    stockMap[stock.item_id] = {};
                }
                stockMap[stock.item_id][stock.warehouse_id] = stock.stock_available;
            });

            // Build enhanced order items with all warehouse stocks
            const enhancedOrderItems = orderItems.map(item => {
                const itemStockMap = stockMap[item.item_id] || {};

                // Build warehouse stocks array with all warehouses
                const warehouseStocks = allWarehouses.map(warehouse => ({
                    warehouse_id: warehouse.warehouse_id,
                    warehouse_name: warehouse.warehouse_name,
                    warehouse_code: warehouse.warehouse_code,
                    location_id: warehouse.location_id,
                    stock_available: itemStockMap[warehouse.warehouse_id] || 0,
                    is_selected: warehouse.warehouse_id === item.warehouse_id
                }));

                return {
                    ...item,
                    all_warehouse_stocks: warehouseStocks,
                    stock_available: itemStockMap[item.warehouse_id] || 0
                };
            });

            return enhancedOrderItems;

        } catch (error) {
            console.error("❌ SQL Error in getByOrderId:", error);
            throw new Error(`Error fetching sales order item by order_id ID: ${error.message}`);
        }
    }


    static async getBySelectedId(orderIds, req, pageType = 'invoice') {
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

            let query = ``;

            if (pageType == "delivery") {
                query = `  WITH CostHeadData AS (
                        SELECT 
                            id,
                            cost_center_code,
                            ROW_NUMBER() OVER (PARTITION BY id ORDER BY id) as rn
                        FROM cost_profit_center
                        UNION ALL
                        SELECT 
                            id,
                            distribution_code as cost_center_code,
                            ROW_NUMBER() OVER (PARTITION BY id ORDER BY id) as rn
                        FROM distribution_rules
                    )
                    SELECT  
                        A.*, 
                        A.delivery_status as order_status,  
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
                        (
                            SELECT TOP 1 stock_available 
                            FROM stocks 
                            WHERE item_id = A.item_id AND warehouse_id = A.warehouse_id 
                            ORDER BY id DESC
                        ) as stock_available,
                        CASE WHEN B.item_listed LIKE '%1%' THEN 'Inventory' ELSE 'Non-Inventory' END AS item_type,
                        (SELECT TOP 1 cost_center_code FROM CostHeadData WHERE id = A.cost_head_1) as cost_head_1_code,
                        (SELECT TOP 1 cost_center_code FROM CostHeadData WHERE id = A.cost_head_2) as cost_head_2_code,
                        (SELECT TOP 1 cost_center_code FROM CostHeadData WHERE id = A.cost_head_3) as cost_head_3_code,
                        (SELECT TOP 1 cost_center_code FROM CostHeadData WHERE id = A.cost_head_4) as cost_head_4_code,
                        (SELECT TOP 1 cost_center_code FROM CostHeadData WHERE id = A.cost_head_5) as cost_head_5_code
                    FROM sales_orders_items as A 
                    LEFT JOIN items as B ON A.item_id = B.id
                    WHERE A.delivery_status = 1 
                        AND (A.is_deleted = 0 OR A.is_deleted IS NULL)
                        AND A.order_id IN (${paramPlaceholders})`;
            }
            else if (pageType == "invoice" || pageType == "") {
                query = ` WITH CostHeadData AS (
                        SELECT 
                            id,
                            cost_center_code,
                            ROW_NUMBER() OVER (PARTITION BY id ORDER BY id) as rn
                        FROM cost_profit_center
                        UNION ALL
                        SELECT 
                            id,
                            distribution_code as cost_center_code,
                            ROW_NUMBER() OVER (PARTITION BY id ORDER BY id) as rn
                        FROM distribution_rules
                    )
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
                        (
                            SELECT TOP 1 stock_available 
                            FROM stocks 
                            WHERE item_id = A.item_id AND warehouse_id = A.warehouse_id 
                            ORDER BY id DESC
                        ) as stock_available,
                        CASE WHEN B.item_listed LIKE '%1%' THEN 'Inventory' ELSE 'Non-Inventory' END AS item_type,
                        (SELECT TOP 1 cost_center_code FROM CostHeadData WHERE id = A.cost_head_1) as cost_head_1_code,
                        (SELECT TOP 1 cost_center_code FROM CostHeadData WHERE id = A.cost_head_2) as cost_head_2_code,
                        (SELECT TOP 1 cost_center_code FROM CostHeadData WHERE id = A.cost_head_3) as cost_head_3_code,
                        (SELECT TOP 1 cost_center_code FROM CostHeadData WHERE id = A.cost_head_4) as cost_head_4_code,
                        (SELECT TOP 1 cost_center_code FROM CostHeadData WHERE id = A.cost_head_5) as cost_head_5_code
                    FROM sales_orders_items as A 
                    LEFT JOIN items as B ON A.item_id = B.id 
                    WHERE A.status = 1 AND (A.is_deleted = 0 OR A.is_deleted IS NULL) AND A.order_id IN (${paramPlaceholders})`;
            }

            // Bind the parameters dynamically
            idsArray.forEach((id, index) => {
                request.input('id' + index, sql.Int, id);
            });

            let result = await request.query(query);
            let items = result.recordset;

            // ✅ ADD WAREHOUSE STOCKS FOR EACH ITEM (same as sales quotation)
            if (items && items.length > 0) {
                const itemIds = [...new Set(items.map(item => item.item_id).filter(id => id))];

                if (itemIds.length > 0) {
                    const placeholders = itemIds.map((_, i) => `@itemId${i}`).join(',');

                    const warehouseStocksQuery = `
    WITH LatestStock AS (
        SELECT 
            item_id,
            warehouse_id,
            stock_available,
            ROW_NUMBER() OVER (PARTITION BY item_id, warehouse_id ORDER BY id DESC) as rn
        FROM stocks
        WHERE item_id IN (${placeholders})  
    )
    SELECT 
        iw.item_id,
        iw.warehouse_id,
        w.warehouse_name,
        iw.is_default,
        ISNULL(ls.stock_available, 0) AS stock_available
    FROM item_warehouse iw
    INNER JOIN warehouses w ON iw.warehouse_id = w.id
    LEFT JOIN LatestStock ls ON ls.item_id = iw.item_id 
        AND ls.warehouse_id = iw.warehouse_id 
        AND ls.rn = 1
    WHERE iw.item_id IN (${placeholders})  -- ✅ reuse same placeholders
      AND w.is_active = 1
      AND ISNULL(ls.stock_available, 0) > 0
    
    UNION
    
    SELECT 
        ls.item_id,
        ls.warehouse_id,
        w.warehouse_name,
        0 AS is_default,
        ls.stock_available
    FROM LatestStock ls
    INNER JOIN warehouses w ON ls.warehouse_id = w.id
    WHERE ls.item_id IN (${placeholders})  -- ✅ reuse same placeholders
      AND ls.rn = 1
      AND ls.stock_available > 0
      AND w.is_active = 1
      AND NOT EXISTS (
          SELECT 1 
          FROM item_warehouse iw2 
          WHERE iw2.item_id = ls.item_id 
            AND iw2.warehouse_id = ls.warehouse_id
      )
`;

                    const warehouseRequest = pool.request();

                    // ✅ Bind each id only ONCE
                    itemIds.forEach((id, index) => {
                        warehouseRequest.input(`itemId${index}`, sql.Int, id);
                    });


                    const warehouseResult = await warehouseRequest.query(warehouseStocksQuery);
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

                    console.log(`Added warehouse_stocks to ${items.length} order items. Total warehouse stock records: ${allWarehouseStocks.length}`);
                }
            }

            return items;
        } catch (err) {
            console.error('Error retrieving sales order items:', err);
            throw new Error('Error retrieving sales order items');
        }
    }

    static async create(data, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('order_id', sql.Int, data.order_id)
                .input('item_id', sql.Int, data.item_id)
                .input('item_no', sql.NVarChar, data.item_no)
                .input('quantity', sql.Float, data.quantity)
                .input('unit_price', sql.Float, data.unit_price)
                .input('sold_price', sql.Float, data.sold_price || 0)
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
                    INSERT INTO sales_orders_items (
                        order_id, item_id, item_no, quantity, unit_price, sold_price, mrp_unit_price, selling_price, cog_distr_rule, discount, distr_rule, tax_code, total, uom_code, created_by, created_at, updated_by, updated_at, motor_warranty, other_parts_warranty
                    ) VALUES (
                        @order_id, @item_id, @item_no, @quantity, @unit_price, @sold_price, @mrp_unit_price, @selling_price, @cog_distr_rule, @discount, @distr_rule, @tax_code, @total, @uom_code, @created_by, @created_at, @updated_by, @updated_at, @motor_warranty, @other_parts_warranty
                    )
                `);
            return result.recordset;
        } catch (err) {
            console.error('Error creating sales order item:', err);
            throw new Error('Error creating sales order item');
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
                .input('sold_price', sql.Float, data.sold_price || 0)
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
                    UPDATE sales_orders_items SET
                        order_id = @order_id,
                        item_id = @item_id,
                        item_no = @item_no,
                        quantity = @quantity,
                        unit_price = @unit_price,
                        sold_price = @sold_price,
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
            console.error('Error updating sales order item:', err);
            throw new Error('Error updating sales order item');
        }
    }

    static async insertMultiple(order_id, orderItems, userId, req, transaction) {
        try {
            console.log("orderItems:", orderItems);
            const pool = await getConnection(req);
            for (const data of orderItems) {
                // Skip empty items
                if (!data.item_no || data.item_no === "") {
                    continue;
                }

                // Check if item exists
                // const checkResult = await pool.request()
                //     .input('id', sql.Int, data.id || 0)
                //     .input('revision_id', sql.Int, data.revision_id || 0)
                //     .query(`
                //         SELECT id FROM sales_orders_items WHERE id = @id AND revision_id = @revision_id
                //     `);
                const checkResult = await pool.request()
                    .input('id', sql.Int, data.id || 0)
                    .query(`
                        SELECT id FROM sales_orders_items WHERE id = @id
                `);

                let request = transaction ? new sql.Request(transaction) : pool.request();

                // Safely handle null/undefined values
                request.input('id', sql.Int, data.id || 0);
                request.input('order_id', sql.Int, order_id);
                request.input('item_id', sql.Int, data.item_id);
                request.input('item_no', sql.NVarChar, data.item_no);
                request.input('quantity', sql.Float, data.quantity || 0);
                request.input('unit_price', sql.Float, data.unit_price || 0);
                request.input('mrp_unit_price', sql.Float, data.mrp_unit_price || 0);
                request.input('selling_price', sql.Float, data.selling_price || 0);
                request.input('sold_price', sql.Float, data.sold_price || 0);
                request.input('approval_price', sql.Float, data.approval_price || 0);
                request.input('dealer_price', sql.Float, data.dealer_price || 0);
                request.input('cog_distr_rule', sql.NVarChar, data.cog_distr_rule || null);
                request.input('discount', sql.Float, data.discount || 0);
                request.input('distr_rule', sql.NVarChar, data.distr_rule || null);
                request.input('motor_warranty', sql.Int, data.motor_warranty || null);
                request.input('other_parts_warranty', sql.Int, data.other_parts_warranty || null);
                // ✅ FIX: Handle null tax_code safely
                let taxCodeValue = null;
                if (data.tax_code && data.tax_code !== null && data.tax_code !== '') {
                    taxCodeValue = data.tax_code.toString();
                }
                request.input('tax_code', sql.NVarChar, taxCodeValue);

                request.input('tax_rate', sql.Float, data.tax_rate || 0);
                request.input('tax_amount', sql.Float, data.tax_amount || 0);
                request.input('total', sql.Float, data.total || 0);

                // ✅ FIX: Handle null uom_code safely
                let uomCodeValue = null;
                if (data.uom_code && data.uom_code !== null && data.uom_code !== '') {
                    uomCodeValue = data.uom_code.toString();
                }
                request.input('uom_code', sql.NVarChar, uomCodeValue);

                request.input('warehouse_id', sql.Int, data.warehouse_id || null);
                request.input('cost_center_id', sql.Int, data.cost_center_id || null);
                request.input('remarks', sql.Text, data.remarks || null);
                request.input('quotation_id', sql.Int, data.quotation_id || null);
                request.input('remaining_qty', sql.Float, data.quantity || 0);
                request.input('base_type', sql.NVarChar, data.base_type || null);
                request.input('base_id', sql.Int, data.base_id || null);
                request.input('base_line_id', sql.Int, data.base_line_id || null);
                request.input('project_details', sql.NVarChar, data.project_details || null);
                request.input('mailestone', sql.NVarChar, data.mailestone || null);
                request.input('sub_total', sql.Float, data.sub_total || 0);
                request.input('discount_percent', sql.Float, data.discount_percent || 0);
                request.input('total_after_discount', sql.Float, data.total_after_discount || 0);
                request.input('footer_discount', sql.Float, data.footer_discount || 0);

                // Handle delivery status
                let deliveryRemainingQty = data.quantity || 0;
                if (data.delivery_status == 2 && data.delivery_remaining_qty) {
                    deliveryRemainingQty = data.delivery_remaining_qty;
                }
                request.input('delivery_remaining_qty', sql.Float, deliveryRemainingQty);
                request.input('delivery_status', sql.Int, data.delivery_status || 1);
                request.input('revision_id', sql.Int, data.revision_id || 0);
                request.input('created_by', sql.Int, userId);
                request.input('created_at', sql.DateTime, new Date());
                request.input('updated_by', sql.Int, userId);
                request.input('updated_at', sql.DateTime, new Date());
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
                request.input('revision_rate', sql.Float, data.revision_rate || 0);
                request.input('selected_warehouse_name', sql.NVarChar, data.selected_warehouse_name || null);
                request.input('selected_warehouse_stock', sql.Float, data.selected_warehouse_stock || 0);


                const recordExists = checkResult.recordset.length > 0 && data.id && data.id !== '' && data.item_id;

                if (recordExists) {
                    // Update existing record
                    await request.query(`
                    UPDATE sales_orders_items SET
                        order_id = @order_id,
                        item_id = @item_id,
                        item_no = @item_no,
                        quantity = @quantity,
                        unit_price = @unit_price,
                        mrp_unit_price = @mrp_unit_price,
                        sold_price = @sold_price,
                        selling_price = @selling_price,
                        approval_price = @approval_price,
                        dealer_price = @dealer_price,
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
            delivery_remaining_qty = @delivery_remaining_qty,  
            delivery_status = @delivery_status,                
                        base_type = @base_type,
                        base_id = @base_id,
                        base_line_id = @base_line_id,
                        sub_total = @sub_total, 
                        discount_percent = @discount_percent, 
                        total_after_discount = @total_after_discount, 
                        footer_discount = @footer_discount,
                        project_details = @project_details,
                        mailestone = @mailestone,
                        revision_id = @revision_id,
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
                        revision_rate = @revision_rate,
                        selected_warehouse_name = @selected_warehouse_name,
                        selected_warehouse_stock = @selected_warehouse_stock,
                        motor_warranty = @motor_warranty,
                        other_parts_warranty = @other_parts_warranty
                    WHERE id = @id
                `);
                } else {
                    // Insert new record
                    await request.query(`
                    INSERT INTO sales_orders_items (
                        order_id, item_id, item_no, quantity, unit_price, sold_price, mrp_unit_price, selling_price, 
                        approval_price, dealer_price, cog_distr_rule, discount, distr_rule, tax_code, tax_rate, tax_amount,
                        total, uom_code, warehouse_id, cost_center_id, remarks, quotation_id, remaining_qty, 
                        base_type, base_id, base_line_id, sub_total, discount_percent, total_after_discount, footer_discount,
                        created_by, created_at, project_details, mailestone, delivery_remaining_qty, delivery_status, 
                        revision_id, cost_head_1, cost_head_2, cost_head_3, cost_head_4, cost_head_5,
                        cost_head_1_type, cost_head_2_type, cost_head_3_type, cost_head_4_type, cost_head_5_type, 
                        revision_rate, selected_warehouse_name, selected_warehouse_stock,motor_warranty, other_parts_warranty
                    ) VALUES (
                        @order_id, @item_id, @item_no, @quantity, @unit_price, @sold_price, @mrp_unit_price, @selling_price, 
                        @approval_price, @dealer_price, @cog_distr_rule, @discount, @distr_rule, @tax_code, @tax_rate, @tax_amount, 
                        @total, @uom_code, @warehouse_id, @cost_center_id, @remarks, @quotation_id, @remaining_qty, 
                        @base_type, @base_id, @base_line_id, @sub_total, @discount_percent, @total_after_discount, @footer_discount,
                        @created_by, @created_at, @project_details, @mailestone, @delivery_remaining_qty, @delivery_status, 
                        @revision_id, @cost_head_1, @cost_head_2, @cost_head_3, @cost_head_4, @cost_head_5,
                        @cost_head_1_type, @cost_head_2_type, @cost_head_3_type, @cost_head_4_type, @cost_head_5_type, 
                        @revision_rate, @selected_warehouse_name, @selected_warehouse_stock, @motor_warranty, @other_parts_warranty
                    )
                `);
                }
            }
            return true;
        } catch (err) {
            console.error('Error creating sales order items:', err);
            throw new Error(`Error creating sales order items: ${err.message}`);
        }
    }

    static async updateStatus(orderItems, userId, req, transaction) {
        try {
            console.log('orderItems:', orderItems);
            let orderIds = [];
            const pool = await getConnection(req);
            for (const data of orderItems) {
                if (data.item_id != '') {
                    if (!orderIds.includes(data.order_id)) {
                        orderIds.push(data.order_id);
                    }

                    // Check if contact person exists
                    const checkResult = await pool.request()
                        .input('order_id', sql.Int, data.order_id)
                        .input('item_id', sql.Int, data.item_id)
                        .input('base_line_id', sql.Int, data.base_line_id)
                        .query(`
                        SELECT id FROM sales_orders_items WHERE order_id = @order_id and id = @base_line_id and item_id = @item_id and status =1
                    `);
                    let remaining_qty = data.order_quantity - data.quantity;
                    let request = transaction ? new sql.Request(transaction) : pool.request();
                    //let  request = await pool.request();
                    request.input('order_id', sql.Int, data.order_id)
                    request.input('item_id', sql.Int, data.item_id)
                    request.input('base_line_id', sql.Int, data.base_line_id)
                    request.input('order_status', sql.Int, data.order_status)
                    request.input('remaining_qty', sql.Float, remaining_qty)
                    request.input('updated_by', sql.Int, userId);
                    request.input('updated_at', sql.DateTime, new Date());
                    if (checkResult.recordset.length > 0) {
                        // If contact person exists, update the record

                        await request.query(`
                                UPDATE sales_orders_items SET
                                    status = @order_status,
                                    remaining_qty = @remaining_qty,
                                    updated_by = @updated_by,
                                    updated_at = @updated_at
                                WHERE order_id = @order_id and id = @base_line_id and status =1
                            `);

                    }
                }
            }
            console.log('orderIds', orderIds);
            if (orderIds.length != 0) {
                let request1 = transaction ? new sql.Request(transaction) : pool.request();

                // Create a parameterized query
                const query = `
                    UPDATE sales_orders 
                    SET 
                        status = 'Closed',
                        updated_by = @userId,
                        updated_at = GETDATE()
                    WHERE id IN (${orderIds.map((_, i) => `@id${i}`).join(',')})
                    AND NOT EXISTS (
                        SELECT 1 
                        FROM sales_orders_items 
                        WHERE order_id = sales_orders.id 
                        AND status = 1
                    )`;

                // Add parameters
                request1.input('userId', sql.Int, userId);
                orderIds.forEach((id, i) => {
                    request1.input(`id${i}`, sql.Int, id);
                });

                await request1.query(query);
            }
            // if(orderIds.length != 0)
            // {
            //     for (const order_id of orderIds) {
            //         let checkResult1 = await pool.request()
            //         .input('order_id', sql.Int, order_id)
            //         .query(`
            //             SELECT count(id) as count FROM sales_orders_items WHERE order_id = @order_id and status = 1
            //         `);
            //         let count = checkResult1.recordset[0].count;
            //         console.log(count);
            //         if (count == 0) {
            //             let  request = await pool.request();
            //             request.input('order_id', sql.Int, order_id)

            //             request.input('order_status', sql.NVarChar, 'Closed')
            //             request.input('updated_by', sql.Int, userId);
            //             request.input('updated_at', sql.DateTime, new Date());
            //             request.query(`
            //             UPDATE sales_orders SET
            //                 status = @order_status,
            //                 updated_by = @updated_by,
            //                 updated_at = @updated_at
            //             WHERE id = @order_id
            //         `);
            //         }
            //     }
            // }

            return true;
        } catch (err) {
            console.error('Error creating sales orders item update status:', err);
            throw new Error('Error creating  sales orders item update status');
        }
    }


    static async updateDeliveryStatus(orderItems, userId, req, transaction) {
        try {
            console.log('orderItems:', orderItems);
            let orderIds = [];
            const pool = await getConnection(req);
            for (const data of orderItems) {
                if (data.item_id != '') {
                    if (!orderIds.includes(data.order_id)) {
                        orderIds.push(data.order_id);
                    }

                    // Check if contact person exists
                    const checkResult = await pool.request()
                        .input('order_id', sql.Int, data.order_id)
                        .input('item_id', sql.Int, data.item_id)
                        .input('base_line_id', sql.Int, data.base_line_id)
                        .query(`
                        SELECT id FROM sales_orders_items WHERE order_id = @order_id and id = @base_line_id and item_id = @item_id and delivery_status =1
                    `);
                    let remaining_qty = data.delivery_remaining_qty - data.quantity;
                    let delivery_status = remaining_qty == 0 ? 2 : 1;
                    let request = transaction ? new sql.Request(transaction) : pool.request();
                    //let  request = await pool.request();
                    request.input('order_id', sql.Int, data.order_id)
                    request.input('item_id', sql.Int, data.item_id)
                    request.input('base_line_id', sql.Int, data.base_line_id)
                    request.input('delivery_status', sql.Int, delivery_status)
                    request.input('delivery_remaining_qty', sql.Float, remaining_qty)
                    request.input('updated_by', sql.Int, userId);
                    request.input('updated_at', sql.DateTime, new Date());
                    if (checkResult.recordset.length > 0) {
                        // If contact person exists, update the record

                        await request.query(`
                                UPDATE sales_orders_items SET
                                    delivery_status = @delivery_status,
                                    delivery_remaining_qty = @delivery_remaining_qty,
                                    updated_by = @updated_by,
                                    updated_at = @updated_at
                                WHERE order_id = @order_id and id = @base_line_id and status =1
                            `);

                    }
                }
            }
            // console.log('orderIds', orderIds);
            if (orderIds.length != 0) {
                let request1 = transaction ? new sql.Request(transaction) : pool.request();

                // Create a parameterized query
                const query = `
                    UPDATE sales_orders 
                    SET 
                        status = 'Closed',
                        updated_by = @userId,
                        updated_at = GETDATE()
                    WHERE id IN (${orderIds.map((_, i) => `@id${i}`).join(',')})
                    AND NOT EXISTS (
                        SELECT 1 
                        FROM sales_orders_items 
                        WHERE order_id = sales_orders.id 
                        AND delivery_status <> 2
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


    static async updateSOWORemaining(orderItems, userId, req) {
        try {
            console.log('orderItems:', orderItems);
            let orderIds = [];
            const pool = await getConnection(req);
            for (const data of orderItems) {
                if (data.item_id != '') {
                    if (!orderIds.includes(data.order_id)) {
                        orderIds.push(data.order_id);
                    }

                    // Check if contact person exists
                    const checkResult = await pool.request()
                        .input('order_id', sql.Int, data.order_id)
                        .input('item_id', sql.Int, data.item_id)
                        .input('line_item_id', sql.Int, data.line_item_id)
                        .query(`
                        SELECT id FROM sales_orders_items WHERE order_id = @order_id and id = @line_item_id and item_id = @item_id 
                    `);
                    let remaining_qty = data.order_quantity - data.quantity;
                    let request = await pool.request();
                    request.input('order_id', sql.Int, data.order_id)
                    request.input('item_id', sql.Int, data.item_id)
                    request.input('line_item_id', sql.Int, data.line_item_id)
                    request.input('wo_planned_qty', sql.Int, data.planned_qty)
                    request.input('wo_remaining_qty', sql.Int, data.remaining_qty)
                    request.input('updated_by', sql.Int, userId);
                    request.input('updated_at', sql.DateTime, new Date());
                    if (checkResult.recordset.length > 0) {
                        // If contact person exists, update the record

                        request.query(`
                                UPDATE sales_orders_items SET
                                    wo_planned_qty = @wo_planned_qty,
                                    wo_remaining_qty = @wo_remaining_qty,
                                    updated_by = @updated_by,
                                    updated_at = @updated_at
                                WHERE order_id = @order_id and id = @line_item_id 
                            `);

                    }
                }
            }
            console.log('orderIds', orderIds);
            if (orderIds.length != 0) {
                for (const order_id of orderIds) {
                    const checkResult1 = await pool.request()
                        .input('order_id', sql.Int, order_id)
                        .query(`
                        SELECT count(id) as count FROM sales_orders_items WHERE order_id = @order_id and status = 1
                    `);
                    let count = checkResult1.recordset[0].count;
                    console.log(count);
                    if (count == 0) {
                        let request = await pool.request();
                        request.input('order_id', sql.Int, order_id)

                        request.input('order_status', sql.NVarChar, 'Closed')
                        request.input('updated_by', sql.Int, userId);
                        request.input('updated_at', sql.DateTime, new Date());
                        request.query(`
                        UPDATE sales_orders SET
                            status = @order_status,
                            updated_by = @updated_by,
                            updated_at = @updated_at
                        WHERE id = @order_id
                    `);
                    }
                }
            }

            return true;
        } catch (err) {
            console.error('Error creating sales orders item update status:', err);
            throw new Error('Error creating  sales orders item update status');
        }
    }


    static async updateRevisionStatus(document_id, revision_status, userId, req, transaction) {
        try {

            const pool = await getConnection(req);
            // Check if contact person exists
            const checkResult = await pool.request()
                .input('document_id', sql.Int, document_id)
                .query(`SELECT revision_id FROM sales_orders WHERE id = @document_id`);
            if (checkResult.recordset.length > 0) {
                const salesorder = checkResult.recordset[0];
                let revision_id = salesorder?.revision_id;
                console.log("revision_id:", revision_id)
                let request = transaction ? new sql.Request(transaction) : pool.request();
                //let  request = await pool.request();
                request.input('document_id', sql.Int, document_id)
                request.input('revision_id', sql.Int, revision_id)
                request.input('revision_status', sql.NVarChar, revision_status)
                request.input('updated_by', sql.Int, userId);
                request.input('updated_at', sql.DateTime, new Date());

                // If contact person exists, update the record
                let query = `
                    UPDATE sales_orders_items SET
                        revision_status = @revision_status,
                            updated_by = @updated_by,
                        updated_at = @updated_at
                    WHERE order_id = @document_id and revision_id = @revision_id 
                `;
                await request.query(query);

            }


            return true;
        } catch (err) {
            console.error('Error creating sales orders item update status:', err);
            throw new Error('Error creating  sales orders item update status');
        }
    }

    static async getPreviousApprovedRevision(document_id, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('document_id', sql.Int, document_id)
                .query(`SELECT TOP 1 revision_id 
                    FROM sales_orders_items WHERE order_id =@document_id AND revision_status = 'Approved' ORDER By revision_id DESC
	            `);
            return result.recordset[0];
        } catch (err) {
            console.error('Error fetching sales order item by ID:', err);
            throw new Error('Error fetching sales order item by ID');
        }

    }

    static async getRevisionByDocumentId(document_id, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('document_id', sql.Int, document_id)
                .query(`SELECT *, revision_id as revision_no, CASE 
                        WHEN revision_id = 0 THEN 'Original' 
                        ELSE CONCAT('Revision ', revision_id) 
                        END as revision_name, 
                        (select TOP 1 created_at from  sales_orders_items where  order_id = B.record_id AND revision_id = B.revision_id ORDER By id DESC) as changed_at FROM 
	                (SELECT order_id as record_id, revision_id, revision_status, created_by  FROM sales_orders_items WHERE order_id =@document_id GROUP BY order_id, revision_id, revision_status, created_by) AS B ORDER By B.revision_id DESC
	            `);
            return result.recordset;
        } catch (err) {
            console.error('Error fetching sales order item by ID:', err);
            throw new Error('Error fetching sales order item by ID');
        }

    }


    static async updateReopenStatus(orderItems, userId, req, transaction) {
        try {
            console.log('salesorderitems:', orderItems);
            let orderIds = [];
            const pool = await getConnection(req);
            for (const data of orderItems) {
                if (data.item_id != '') {
                    if (!orderIds.includes(data.order_id)) {
                        orderIds.push(data.order_id);
                    }

                    // Check if contact person exists
                    const checkResult = await pool.request()
                        .input('order_id', sql.Int, data.order_id)
                        .input('item_id', sql.Int, data.item_id)
                        .input('base_line_id', sql.Int, data.base_line_id)
                        .query(`
                                SELECT id FROM sales_orders_items WHERE order_id = @order_id and id = @base_line_id and item_id = @item_id  
                            `);

                    let remaining_qty = data.order_quantity - data.quantity;
                    let request = transaction ? new sql.Request(transaction) : pool.request();
                    //let  request = await pool.request();
                    request.input('order_id', sql.Int, data.order_id)
                    request.input('item_id', sql.Int, data.item_id)
                    request.input('base_line_id', sql.Int, data.base_line_id)
                    request.input('order_status', sql.Int, 1)
                    request.input('remaining_qty', sql.Int, data.quantity)
                    request.input('updated_by', sql.Int, userId);
                    request.input('updated_at', sql.DateTime, new Date());
                    if (checkResult.recordset.length > 0) {
                        // If contact person exists, update the record

                        await request.query(`
                                        UPDATE sales_orders_items SET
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
                            UPDATE sales_orders 
                            SET 
                                status = 'Open',
                                updated_by = @userId,
                                updated_at = GETDATE()
                            WHERE id IN (${orderIds.map((_, i) => `@id${i}`).join(',')})
                            AND EXISTS (
                                SELECT 1 
                                FROM sales_orders_items 
                                WHERE order_id = sales_orders.id 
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

    // Reopen sales order lines for the DELIVERY flow (reverses updateDeliveryStatus)
    static async updateDeliveryReopenStatus(deliveryItems, userId, req, transaction) {
        try {
            const pool = await getConnection(req);
            const orderIds = [];

            for (const data of deliveryItems) {
                const orderId = data.base_id || data.order_id;
                if (!data.item_id || !orderId || !data.base_line_id) continue;

                if (!orderIds.includes(orderId)) orderIds.push(orderId);

                const request = transaction ? new sql.Request(transaction) : pool.request();
                await request
                    .input('order_id', sql.Int, orderId)
                    .input('base_line_id', sql.Int, data.base_line_id)
                    .input('item_id', sql.Int, data.item_id)
                    .input('qty', sql.Float, Number(data.quantity) || 0)
                    .input('updated_by', sql.Int, userId)
                    .query(`
                        UPDATE sales_orders_items SET
                            delivery_status = 1,
                            delivery_remaining_qty = ISNULL(delivery_remaining_qty, 0) + @qty,
                            updated_by = @updated_by,
                            updated_at = GETDATE()
                        WHERE order_id = @order_id AND id = @base_line_id AND item_id = @item_id
                    `);
            }

            if (orderIds.length !== 0) {
                const request1 = transaction ? new sql.Request(transaction) : pool.request();
                request1.input('userId', sql.Int, userId);
                orderIds.forEach((id, i) => request1.input(`id${i}`, sql.Int, id));

                await request1.query(`
                    UPDATE sales_orders
                    SET status = 'Open', updated_by = @userId, updated_at = GETDATE()
                    WHERE id IN (${orderIds.map((_, i) => `@id${i}`).join(',')})
                      AND status = 'Closed'
                      AND EXISTS (
                          SELECT 1 FROM sales_orders_items
                          WHERE order_id = sales_orders.id AND status = 1
                      )
                `);
            }
            return true;
        } catch (err) {
            console.error('Error reopening sales order for delivery cancel:', err);
            throw new Error('Error reopening sales order for delivery cancel: ' + err.message);
        }
    }

    static async delete(id, req, transaction = null) {
        try {
            const pool = await getConnection(req);
            const request = transaction ? transaction.request() : pool.request();

            await request
                .input('id', sql.Int, id)
                .query(`UPDATE sales_orders_items 
                    SET is_deleted = 1 
                    WHERE id = @id`);
        } catch (error) {
            throw new Error(`Error soft-deleting sales order item: ${error.message}`);
        }
    }
}

module.exports = SalesOrderItems;
