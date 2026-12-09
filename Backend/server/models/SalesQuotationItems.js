const getConnection = require('../server');
const sql = require('mssql');

class SalesQuotationItems {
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
            let result = await pool.request().query('SELECT * FROM sales_quotation_items');
            return result.recordset;
        } catch (err) {
            console.error('Error fetching sales quotation items:', err);
            throw new Error('Error fetching sales quotation items');
        }
    }

    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                .query('SELECT * FROM sales_quotation_items WHERE id = @id');
            return result.recordset[0];
        } catch (err) {
            console.error('Error fetching sales quotation item by ID:', err);
            throw new Error('Error fetching sales quotation item by ID');
        }
    }

   

// static async getBySelectedId(quotationIds, req) {
//     try {
//         const pool = await getConnection(req);
//         const request = pool.request();

//         // Ensure quotationIds is an array
//         let idsArray = [];
//         if (Array.isArray(quotationIds)) {
//             idsArray = quotationIds;
//         } else if (quotationIds && typeof quotationIds === 'object') {
//             if (quotationIds.orderId) {
//                 idsArray = Array.isArray(quotationIds.orderId) ? quotationIds.orderId : [quotationIds.orderId];
//             } else {
//                 idsArray = [quotationIds];
//             }
//         } else if (quotationIds) {
//             idsArray = [quotationIds];
//         }

//         if (idsArray.length === 0) {
//             return [];
//         }

//         const paramPlaceholders = idsArray.map((id, index) => `@id${index}`).join(', ');

//         // ✅ FIXED: Calculate total stock across all warehouses using a CTE or subquery
//         let query = `
//         WITH LatestStockPerWarehouse AS (
//             SELECT 
//                 item_id,
//                 warehouse_id,
//                 stock_available,
//                 ROW_NUMBER() OVER (PARTITION BY item_id, warehouse_id ORDER BY id DESC) as rn
//             FROM stocks
//         ),
//         TotalStock AS (
//             SELECT 
//                 item_id,
//                 SUM(stock_available) as total_stock_available
//             FROM LatestStockPerWarehouse
//             WHERE rn = 1
//             GROUP BY item_id
//         )
//         SELECT  
//             A.*, 
//             A.status as quotation_status, 
//             A.remaining_qty as quotation_quantity, 
//             B.name as item_name,
//             (CASE 
//                 WHEN A.cost_head_1_type = 'Cost Profit' THEN (SELECT cost_center_code FROM cost_profit_center WHERE id = A.cost_head_1)
//                 WHEN A.cost_head_1_type = 'Distribution Rule' THEN (select distribution_code from distribution_rules WHERE id = A.cost_head_1)
//                 ELSE '' 
//             END) AS cost_head_1_code,
//             (CASE 
//                 WHEN A.cost_head_2_type = 'Cost Profit' THEN (SELECT cost_center_code FROM cost_profit_center WHERE id = A.cost_head_2)
//                 WHEN A.cost_head_2_type = 'Distribution Rule' THEN (select distribution_code from distribution_rules WHERE id = A.cost_head_2)
//                 ELSE '' 
//             END) AS cost_head_2_code,
//             (CASE 
//                 WHEN A.cost_head_3_type = 'Cost Profit' THEN (SELECT cost_center_code FROM cost_profit_center WHERE id = A.cost_head_3)
//                 WHEN A.cost_head_3_type = 'Distribution Rule' THEN (select distribution_code from distribution_rules WHERE id = A.cost_head_3)
//                 ELSE '' 
//             END) AS cost_head_3_code,
//             (CASE 
//                 WHEN A.cost_head_4_type = 'Cost Profit' THEN (SELECT cost_center_code FROM cost_profit_center WHERE id = A.cost_head_4)
//                 WHEN A.cost_head_4_type = 'Distribution Rule' THEN (select distribution_code from distribution_rules WHERE id = A.cost_head_4)
//                 ELSE '' 
//             END) AS cost_head_4_code,
//             (CASE 
//                 WHEN A.cost_head_5_type = 'Cost Profit' THEN (SELECT cost_center_code FROM cost_profit_center WHERE id = A.cost_head_5)
//                 WHEN A.cost_head_5_type = 'Distribution Rule' THEN (select distribution_code from distribution_rules WHERE id = A.cost_head_5)
//                 ELSE '' 
//             END) AS cost_head_5_code,
//             ISNULL(TS.total_stock_available, 0) AS stock_available
//         FROM sales_quotation_items AS A 
//         LEFT JOIN items AS B ON A.item_id = B.id 
//         LEFT JOIN TotalStock TS ON A.item_id = TS.item_id
//         WHERE A.status = 1 
//         AND A.quotation_id IN (${paramPlaceholders})`;

//         // Bind the parameters dynamically
//         idsArray.forEach((id, index) => {
//             request.input('id' + index, sql.Int, id);
//         });

//         // Execute the query
//         let result = await request.query(query);
//         let items = result.recordset;

//         // ✅ ADD WAREHOUSE STOCKS FOR EACH ITEM (warehouse-wise breakdown)
//         if (items && items.length > 0) {
//             // Collect all unique item_ids
//             const itemIds = [...new Set(items.map(item => item.item_id).filter(id => id))];
            
//             if (itemIds.length > 0) {
//                 // FIXED: Create unique parameter names for each item ID
//                 const itemIdParams = itemIds.map((_, i) => `@itemId${i}`).join(',');
                
//                 // Fetch warehouse-wise stocks for all items in one query
//                 const warehouseStocksQuery = `
//                     WITH LatestStock AS (
//                         SELECT 
//                             item_id,
//                             warehouse_id,
//                             stock_available,
//                             item_cost,
//                             ROW_NUMBER() OVER (PARTITION BY item_id, warehouse_id ORDER BY id DESC) as rn
//                         FROM stocks
//                         WHERE item_id IN (${itemIdParams})
//                     )
//                     -- Get warehouses from item_warehouse with latest stock
//                     SELECT 
//                         iw.item_id,
//                         iw.warehouse_id,
//                         w.warehouse_name,
//                         iw.is_default,
//                         ISNULL(ls.stock_available, 0) AS stock_available,
//                         ISNULL(ls.item_cost, 0) AS item_cost
//                     FROM item_warehouse iw
//                     INNER JOIN warehouses w ON iw.warehouse_id = w.id
//                     LEFT JOIN LatestStock ls ON ls.item_id = iw.item_id 
//                         AND ls.warehouse_id = iw.warehouse_id 
//                         AND ls.rn = 1
//                     WHERE iw.item_id IN (${itemIdParams})
//                       AND w.is_active = 1
//                       AND ISNULL(ls.stock_available, 0) > 0
                    
//                     UNION
                    
//                     -- Include warehouses that have stock but not in item_warehouse
//                     SELECT 
//                         ls.item_id,
//                         ls.warehouse_id,
//                         w.warehouse_name,
//                         0 AS is_default,
//                         ls.stock_available,
//                         ls.item_cost
//                     FROM LatestStock ls
//                     INNER JOIN warehouses w ON ls.warehouse_id = w.id
//                     WHERE ls.item_id IN (${itemIdParams})
//                       AND ls.rn = 1
//                       AND ls.stock_available > 0
//                       AND w.is_active = 1
//                       AND NOT EXISTS (
//                           SELECT 1 
//                           FROM item_warehouse iw2 
//                           WHERE iw2.item_id = ls.item_id 
//                             AND iw2.warehouse_id = ls.warehouse_id
//                       )
//                 `;
                
//                 // FIXED: Add parameters only once for each item ID
//                 itemIds.forEach((id, index) => {
//                     request.input(`itemId${index}`, sql.Int, id);
//                 });
                
//                 const warehouseResult = await request.query(warehouseStocksQuery);
//                 const allWarehouseStocks = warehouseResult.recordset;
                
//                 // Build lookup map: item_id → [warehouse stock rows]
//                 const stockMap = {};
//                 allWarehouseStocks.forEach(row => {
//                     if (!stockMap[row.item_id]) stockMap[row.item_id] = [];
//                     stockMap[row.item_id].push({
//                         warehouse_id: row.warehouse_id,
//                         warehouse_name: row.warehouse_name,
//                         is_default: row.is_default || 0,
//                         stock_available: row.stock_available || 0,
//                         item_cost: row.item_cost || 0
//                     });
//                 });
                
//                 // Attach warehouse_stocks to each item
//                 items = items.map(item => {
//                     const warehouseStocks = stockMap[item.item_id] || [];
                    
//                     return {
//                         ...item,
//                         warehouse_stocks: warehouseStocks
//                     };
//                 });
                
//                 console.log(`Added warehouse_stocks to ${items.length} quotation items. Total warehouse stock records: ${allWarehouseStocks.length}`);
//             }
//         }

//         return items;
//     } catch (err) {
//         console.error('Error retrieving sales quotation items:', err);
//         throw new Error('Error retrieving sales quotation items: ' + err.message);
//     }
// }


static async getBySelectedId(quotationIds, req) {
    try {
        const pool = await getConnection(req);
        const request = pool.request();

        // Ensure quotationIds is an array
        let idsArray = [];
        if (Array.isArray(quotationIds)) {
            idsArray = quotationIds;
        } else if (quotationIds && typeof quotationIds === 'object') {
            if (quotationIds.orderId) {
                idsArray = Array.isArray(quotationIds.orderId) ? quotationIds.orderId : [quotationIds.orderId];
            } else {
                idsArray = [quotationIds];
            }
        } else if (quotationIds) {
            idsArray = [quotationIds];
        }

        if (idsArray.length === 0) {
            return [];
        }

        const paramPlaceholders = idsArray.map((id, index) => `@id${index}`).join(', ');

        // Main query
        let query = `
        WITH LatestStockPerWarehouse AS (
            SELECT 
                item_id,
                warehouse_id,
                stock_available,
                ROW_NUMBER() OVER (PARTITION BY item_id, warehouse_id ORDER BY id DESC) as rn
            FROM stocks
        ),
        TotalStock AS (
            SELECT 
                item_id,
                SUM(stock_available) as total_stock_available
            FROM LatestStockPerWarehouse
            WHERE rn = 1
            GROUP BY item_id
        )
        SELECT  
            A.*, 
            A.status as quotation_status, 
            A.remaining_qty as quotation_quantity, 
              A.sold_price,
            B.name as item_name,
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
            ISNULL(TS.total_stock_available, 0) AS stock_available
        FROM sales_quotation_items AS A 
        LEFT JOIN items AS B ON A.item_id = B.id 
        LEFT JOIN TotalStock TS ON A.item_id = TS.item_id
        WHERE A.status = 1 
        AND A.quotation_id IN (${paramPlaceholders})
        AND (A.is_deleted = 0 OR A.is_deleted IS NULL)
        ORDER BY A.id ASC`;


        // Bind the parameters dynamically for main query
        idsArray.forEach((id, index) => {
            request.input('id' + index, sql.Int, id);
        });

        // Execute the query
        let result = await request.query(query);
        let items = result.recordset;

        // ✅ GET ALL WAREHOUSES FROM MASTER LIST for each item
        if (items && items.length > 0) {
            // Collect all unique item_ids
            const itemIds = [...new Set(items.map(item => item.item_id).filter(id => id))];
            
            if (itemIds.length > 0) {
                const itemIdParams = itemIds.map((_, i) => `@itemId${i}`).join(',');
                const subQueryIdParams = idsArray.map((_, i) => `@subId${i}`).join(',');
                
                // 🔥 Get ALL warehouses from master list
                const warehouseStocksQuery = `
                    -- Get all active warehouses from master list
                    SELECT 
                        w.id AS warehouse_id,
                        w.warehouse_name,
                        w.warehouse_code,
                        w.location_id
                    FROM warehouses w
                    WHERE w.is_active = 1
                `;
                
                // Add parameters for item IDs (needed for stock lookup)
                itemIds.forEach((id, index) => {
                    request.input('itemId' + index, sql.Int, id);
                });
                
                // Add parameters for subquery quotation IDs
                idsArray.forEach((id, index) => {
                    request.input('subId' + index, sql.Int, id);
                });
                
                const warehouseResult = await request.query(warehouseStocksQuery);
                const allWarehouses = warehouseResult.recordset;
                
                // 🔥 Get stock data for each item (if exists)
                const stockQuery = `
                    WITH LatestStock AS (
                        SELECT 
                            item_id,
                            warehouse_id,
                            stock_available,
                            item_cost,
                            ROW_NUMBER() OVER (PARTITION BY item_id, warehouse_id ORDER BY id DESC) as rn
                        FROM stocks
                        WHERE item_id IN (${itemIdParams})
                    )
                    SELECT 
                        item_id,
                        warehouse_id,
                        stock_available,
                        item_cost
                    FROM LatestStock
                    WHERE rn = 1
                `;
                
                const stockResult = await request.query(stockQuery);
                const stockData = stockResult.recordset;
                
                // Build stock lookup map: item_id + warehouse_id → stock data
                const stockMap = {};
                stockData.forEach(row => {
                    const key = `${row.item_id}_${row.warehouse_id}`;
                    stockMap[key] = {
                        stock_available: row.stock_available || 0,
                        item_cost: row.item_cost || 0
                    };
                });
                
                // Attach ALL warehouses to each item
                items = items.map(item => {
                    // Get the selected warehouse for this item from the quotation
                    const selectedWarehouseId = item.warehouse_id;
                    
                    // Create warehouse list for this item: ALL warehouses from master list
                    let warehouseStocks = allWarehouses.map(wh => {
                        const stockKey = `${item.item_id}_${wh.warehouse_id}`;
                        const stock = stockMap[stockKey] || { stock_available: 0, item_cost: 0 };
                        
                        return {
                            warehouse_id: wh.warehouse_id,
                            warehouse_name: wh.warehouse_name,
                            warehouse_code: wh.warehouse_code || '',
                            location_id: wh.location_id || 0,
                            is_default: 0,
                            stock_available: stock.stock_available || 0,
                            item_cost: stock.item_cost || 0,
                            // Mark as selected if this warehouse matches the item's warehouse
                            is_selected: wh.warehouse_id === selectedWarehouseId ? 1 : 0
                        };
                    });
                    
                    return {
                        ...item,
                        all_warehouse_stocks: warehouseStocks, // ✅ ALL warehouses from master list
                        warehouse_stocks: warehouseStocks
                    };
                });
                
                console.log(`Added all_warehouse_stocks (${allWarehouses.length} warehouses) to ${items.length} quotation items.`);
            }
        }

        return items;
    } catch (err) {
        console.error('Error retrieving sales quotation items:', err);
        throw new Error('Error retrieving sales quotation items: ' + err.message);
    }
}

static async getByQuotationId(id, req) {
    try {
        const pool = await getConnection(req);
        let result = await pool.request()
            .input('id', sql.Int, id)
            .query(`SELECT 
                A.*, 
                C.name AS item_name, 
                C.item_code, 
                D.name as uom_name, 
                F.name as tax_name,
                W.warehouse_code,
                W.warehouse_name,
                W.location_id,
                    A.sold_price,
                -- Handle JSON array with multiple elements
                CASE 
                    -- If it's a JSON array
                    WHEN CAST(A.technical_specification AS NVARCHAR(MAX)) LIKE '[%]' 
                    THEN 
                        -- Try to get the last non-empty element (most likely the actual content)
                        COALESCE(
                            JSON_VALUE(CAST(A.technical_specification AS NVARCHAR(MAX)), '$[1]'),
                            JSON_VALUE(CAST(A.technical_specification AS NVARCHAR(MAX)), '$[0]'),
                            CAST(C.specification AS NVARCHAR(MAX))
                        )
                    -- If it's not a JSON array but has content
                    WHEN A.technical_specification IS NOT NULL 
                        AND LTRIM(RTRIM(CAST(A.technical_specification AS NVARCHAR(MAX)))) <> ''
                    THEN CAST(A.technical_specification AS NVARCHAR(MAX))
                    -- Fallback to item specification
                    ELSE CAST(C.specification AS NVARCHAR(MAX))
                END as technical_specification,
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
                END) AS cost_head_5_code,
                C.product_image
            FROM sales_quotation_items as A 
            LEFT JOIN items AS C ON A.item_id=C.id 
            LEFT JOIN uom_groups AS D ON A.uom_code=D.id
            LEFT JOIN tax_groups AS F ON A.tax_code=F.id
            LEFT JOIN warehouses AS W ON A.warehouse_id = W.id
            WHERE A.quotation_id = @id
            ORDER BY A.id ASC`);

        // Process results to properly extract the non-empty element from JSON array
        const processedResults = result.recordset.map(item => {
            if (item.technical_specification) {
                try {
                    // Try to parse if it's a JSON array string
                    if (typeof item.technical_specification === 'string' && 
                        item.technical_specification.trim().startsWith('[')) {
                        const parsed = JSON.parse(item.technical_specification);
                        if (Array.isArray(parsed)) {
                            // Find the first non-empty element
                            const nonEmpty = parsed.find(el => el && el.trim() !== '');
                            if (nonEmpty) {
                                item.technical_specification = nonEmpty;
                            } else {
                                // If all elements are empty, use the last element
                                item.technical_specification = parsed[parsed.length - 1] || '';
                            }
                        }
                    }
                } catch (e) {
                    // If parsing fails, keep the original value
                    console.warn('Failed to parse technical_specification JSON:', e);
                }
            }
            return item;
        });

        return processedResults;
    } catch (err) {
        console.error('Error fetching sales quotation item by quotation_id ID:', err);
        throw new Error('Error fetching sales quotation item by quotation_id ID');
    }
}
    static async create(data, req) {
        try {
            let pool = await sql.connect(config);
            let result = await pool.request()
                .input('quotation_id', sql.Int, data.quotation_id)
                .input('item_id', sql.Int, data.item_id)
                .input('item_no', sql.NVarChar, data.item_no)
                .input('quantity', sql.Float, data.quantity)
                .input('unit_price', sql.Float, data.unit_price)
                .input('mrp_unit_price', sql.Float, data.mrp_unit_price || null)
                .input('selling_price', sql.Float, data.selling_price || null)
                     .input('sold_price', sql.Float, data.sold_price || null) 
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
                .input('technical_specification', sql.NVarChar(sql.MAX), data.technical_specification)
                .query(`
                    INSERT INTO sales_quotation_items (
                        quotation_id, item_id, item_no, quantity, unit_price, mrp_unit_price, selling_price, sold_price, cog_distr_rule, discount, distr_rule, tax_code, total, uom_code, created_by, created_at, updated_by, updated_at, technical_specification
                    ) VALUES (
                        @quotation_id, @item_id, @item_no, @quantity, @unit_price, @mrp_unit_price, @selling_price, @sold_price, @cog_distr_rule, @discount, @distr_rule, @tax_code, @total, @uom_code, @created_by, @created_at, @updated_by, @updated_at , @technical_specification
                    )
                `);
            return result.recordset;
        } catch (err) {
            console.error('Error creating sales quotation item:', err);
            throw new Error('Error creating sales quotation item');
        }
    }

    static async update(id, data, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                .input('quotation_id', sql.Int, data.quotation_id)
                .input('item_id', sql.Int, data.item_id)
                .input('item_no', sql.NVarChar, data.item_no)
                .input('quantity', sql.Float, data.quantity)
                .input('unit_price', sql.Float, data.unit_price)
                .input('mrp_unit_price', sql.Float, data.mrp_unit_price || null)
                .input('selling_price', sql.Float, data.selling_price || null)
                .input('sold_price', sql.Float, data.sold_price || null)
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
                    UPDATE sales_quotation_items SET
                        quotation_id = @quotation_id,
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
                        total = @total,
                        uom_code = @uom_code,
                        created_by = @created_by,
                        created_at = @created_at,
                        updated_by = @updated_by,
                        updated_at = @updated_at,
                        technical_specification = @technical_specification
                    WHERE id = @id
                `);
            return result.recordset;
        } catch (err) {
            console.error('Error updating sales quotation item:', err);
            throw new Error('Error updating sales quotation item');
        }
    }

    static async insertMultiple(quotation_id, quotationItems, userId, req, transaction) {
        try {
            const pool = await getConnection(req);
            for (const data of quotationItems) {
                // Check if contact person exists
                const checkResult = await pool.request()
                    .input('id', sql.Int, data.id)
                    .query(`
                        SELECT id FROM sales_quotation_items WHERE id = @id
                    `);
                if (data.item_no != "") {

                  let technicalSpecification = '';
                if (data.technical_specification) {
                    if (Array.isArray(data.technical_specification)) {
                        // If it's an array, take the first element that has content
                        const firstNonEmpty = data.technical_specification.find(item => item && item.trim() !== '');
                        technicalSpecification = firstNonEmpty || data.technical_specification[0] || '';
                    } else if (typeof data.technical_specification === 'string') {
                        // If it's already a string, use it as-is
                        technicalSpecification = data.technical_specification;
                    } else {
                        technicalSpecification = String(data.technical_specification);
                    }
                }
                
                    let request = transaction ? new sql.Request(transaction) : pool.request();
                    //  let  request = await pool.request();
                    request.input('id', sql.Int, data.id);
                    request.input('quotation_id', sql.Int, quotation_id);
                    request.input('item_id', sql.Int, data.item_id);
                    request.input('item_no', sql.NVarChar, data.item_no);
                    request.input('quantity', sql.Float, data.quantity || null);
                    request.input('unit_price', sql.Float, data.unit_price || null);
                    request.input('mrp_unit_price', sql.Float, data.mrp_unit_price || null);
                    request.input('selling_price', sql.Float, data.selling_price || null);
                    request.input('sold_price', sql.Float, data.sold_price || null); 
                    request.input('approval_price', sql.Float, data.approval_price || null);
                    request.input('dealer_price', sql.Float, data.dealer_price || null);
                    request.input('cog_distr_rule', sql.NVarChar, data.cog_distr_rule);
                    request.input('discount', sql.Float, data.discount || null);
                    request.input('distr_rule', sql.NVarChar, data.distr_rule);
                    request.input('tax_code', sql.Int, data.tax_code || null);
                    request.input('tax_rate', sql.Float, data.tax_rate || null);
                    request.input('tax_amount', sql.Float, data.tax_amount);
                    request.input('total', sql.Float, data.total || null);
                    request.input('uom_code', sql.NVarChar, data.uom_code.toString() || null);
                    request.input('warehouse_id', sql.Int, data.warehouse_id)
                    request.input('cost_center_id', sql.Int, data.cost_center_id);
                    request.input('remarks', sql.Text, data.remarks);
                    request.input('enquiry_id', sql.Int, data.enquiry_id);
                    request.input('remaining_qty', sql.Int, data.quantity);
                    request.input('base_type', sql.NVarChar, data.base_type || '');
                    request.input('base_id', sql.Int, data.base_id || '');
                    request.input('base_line_id', sql.Int, data.base_line_id || '');
                    request.input('sub_total', sql.Float, data.sub_total || null);
                    request.input('discount_percent', sql.Float, data.discount_percent || null);
                    request.input('total_after_discount', sql.Float, data.total_after_discount || null);
                    request.input('footer_discount', sql.Float, data.footer_discount || null);
                    request.input('created_by', sql.Int, userId);
                    request.input('created_at', sql.DateTime, data.created_at || new Date());
                    request.input('updated_by', sql.Int, userId);
                    request.input('updated_at', sql.DateTime, data.updated_at || new Date());
                    request.input('technical_specification', sql.NVarChar(sql.MAX), technicalSpecification);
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
                    request.input('standard_price', sql.Float, data.standard_price || null);
                    request.input('profit_percent', sql.Float, data.profit_percent || null);
                    request.input('revision_rate', sql.Float, data.revision_rate || null);
                    if (checkResult.recordset.length > 0 && data.item_id != "") {
                        // If contact person exists, update the record

                        await request.query(`
                                    UPDATE sales_quotation_items SET
                                    quotation_id = @quotation_id,
                                    item_id = @item_id,
                                    item_no = @item_no,
                                    quantity = @quantity,
                                    unit_price = @unit_price,
                                    mrp_unit_price = @mrp_unit_price,
                                    selling_price = @selling_price,
                                    sold_price = @sold_price,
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
                                    enquiry_id = @enquiry_id,
                                    remaining_qty = @remaining_qty,
                                    base_type = @base_type,
                                    base_id = @base_id,
                                    base_line_id = @base_line_id,
                                      sub_total = @sub_total, 
                                discount_percent = @discount_percent, 
                                total_after_discount = @total_after_discount, 
                                footer_discount = @footer_discount,
                                 technical_specification = @technical_specification,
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
                                    standard_price = @standard_price, 
                                    profit_percent = @profit_percent,
                                     revision_rate = @revision_rate 
                                    WHERE id = @id
                                `);
                    } else {
                        // If contact person does not exist, insert a new record


                        await request.query(`
                                INSERT INTO sales_quotation_items (
                                    quotation_id, item_id, item_no, quantity, unit_price, mrp_unit_price, selling_price, sold_price, approval_price, dealer_price, cog_distr_rule, discount, distr_rule, tax_code,
                                     tax_rate, tax_amount,  total, uom_code, warehouse_id, cost_center_id, remarks, enquiry_id, remaining_qty, 
                                     base_type, base_id, base_line_id, sub_total, discount_percent, total_after_discount, footer_discount, technical_specification, created_by, created_at, 
                                     cost_head_1, cost_head_2, cost_head_3, cost_head_4, cost_head_5,
                                     cost_head_1_type, cost_head_2_type, cost_head_3_type, cost_head_4_type, cost_head_5_type, standard_price, profit_percent, revision_rate  
                                ) VALUES (
                                    @quotation_id, @item_id, @item_no, @quantity, @unit_price, @mrp_unit_price, @selling_price, @sold_price, @approval_price, @dealer_price, @cog_distr_rule, @discount, @distr_rule, @tax_code, 
                                    @tax_rate, @tax_amount,  @total, @uom_code, @warehouse_id, @cost_center_id, @remarks, @enquiry_id, @remaining_qty, 
                                    @base_type, @base_id, @base_line_id, @sub_total, @discount_percent, @total_after_discount, @footer_discount, @technical_specification, @created_by, @created_at, 
                                    @cost_head_1, @cost_head_2, @cost_head_3, @cost_head_4, @cost_head_5,
                                    @cost_head_1_type, @cost_head_2_type, @cost_head_3_type, @cost_head_4_type, @cost_head_5_type,  @standard_price, @profit_percent, @revision_rate 
                                )
                                `);
                    }
                }
            }
            return true;
        } catch (err) {
            console.error('SQL ERROR:', err);  // PRINT IT
            throw err;
        }
    }

   
// static async updateStatus(quotationItems, userId, req, transaction) {
//     try {
//         console.log('quotationItems:', quotationItems);
//         let quotationIds = [];
//         const pool = await getConnection(req);
        
//         for (const data of quotationItems) {
//             if (data.item_id != '') {
//                 if (!quotationIds.includes(data.quotation_id)) {
//                     quotationIds.push(data.quotation_id);
//                 }

//                 let checkResult = await pool.request()
//                     .input('quotation_id', sql.Int, data.quotation_id)
//                     .input('item_id', sql.Int, data.item_id)
//                     .input('base_line_id', sql.Int, data.base_line_id)
//                     .query(`
//                         SELECT id FROM sales_quotation_items 
//                         WHERE quotation_id = @quotation_id 
//                         AND id = @base_line_id  
//                         AND item_id = @item_id 
//                         AND status = 1
//                     `);
                    
//                 let remaining_qty = data.quotation_quantity - data.quantity;
//                 let request = transaction ? new sql.Request(transaction) : pool.request();
                
//                 request.input('quotation_id', sql.Int, data.quotation_id)
//                     .input('item_id', sql.Int, data.item_id)
//                     .input('base_line_id', sql.Int, data.base_line_id)
//                     .input('quotation_status', sql.Int, data.quotation_status)
//                     .input('remaining_qty', sql.Int, remaining_qty)
//                     .input('updated_by', sql.Int, userId)
//                     .input('updated_at', sql.DateTime, new Date());
                    
//                 if (checkResult.recordset.length > 0) {
//                     await request.query(`
//                         UPDATE sales_quotation_items SET
//                             status = @quotation_status,
//                             remaining_qty = @remaining_qty,
//                             updated_by = @updated_by,
//                             updated_at = @updated_at
//                         WHERE quotation_id = @quotation_id 
//                         AND id = @base_line_id 
//                         AND status = 1
//                     `);
//                 }
//             }
//         }
        
//         console.log('quotationIds', quotationIds);
        
//         // ✅ Auto-close quotations when all items are closed (status = 2)
//         if (quotationIds.length != 0) {
//             let request1 = transaction ? new sql.Request(transaction) : pool.request();
//             request1.input('userId', sql.Int, userId);
            
//             quotationIds.forEach((id, i) => {
//                 request1.input(`id${i}`, sql.Int, id);
//             });
            
//             // Close quotation if no items are open (status = 1)
//             // This means all items are closed (status = 2)
//             let query = `
//                 UPDATE sales_quotation 
//                 SET status = 'Closed',
//                     updated_by = @userId,
//                     updated_at = GETDATE()
//                 WHERE id IN (${quotationIds.map((_, i) => `@id${i}`).join(',')})
//                 AND status != 'Closed'
//                 AND NOT EXISTS (
//                     SELECT 1 
//                     FROM sales_quotation_items 
//                     WHERE quotation_id = sales_quotation.id 
//                     AND status = 1  -- If any item is open (status=1), don't close
//                     AND (is_deleted = 0 OR is_deleted IS NULL)
//                 )
//             `;
            
//             const result = await request1.query(query);
            
//             if (result.rowsAffected && result.rowsAffected[0] > 0) {
//                 console.log(`✅ Closed ${result.rowsAffected[0]} quotation(s) because all items are closed`);
//             }
//         }

//         return true;
//     } catch (err) {
//         console.error('Error updating sales quotation item status:', err);
//         throw new Error('Error updating sales quotation item status');
//     }
// }
static async updateStatus(quotationItems, userId, req, transaction) {
    try {
        console.log('quotationItems:', quotationItems);
        let quotationIds = [];
        const pool = await getConnection(req);
        
        for (const data of quotationItems) {
            if (data.item_id != '') {
                if (!quotationIds.includes(data.quotation_id)) {
                    quotationIds.push(data.quotation_id);
                }

                let checkResult = await pool.request()
                    .input('quotation_id', sql.Int, data.quotation_id)
                    .input('item_id', sql.Int, data.item_id)
                    .input('base_line_id', sql.Int, data.base_line_id)
                    .query(`
                        SELECT id FROM sales_quotation_items 
                        WHERE quotation_id = @quotation_id 
                        AND id = @base_line_id  
                        AND item_id = @item_id 
                        AND status = 1
                    `);
                    
                let remaining_qty = data.quotation_quantity - data.quantity;
                let request = transaction ? new sql.Request(transaction) : pool.request();
                
                request.input('quotation_id', sql.Int, data.quotation_id)
                    .input('item_id', sql.Int, data.item_id)
                    .input('base_line_id', sql.Int, data.base_line_id)
                    .input('quotation_status', sql.Int, data.quotation_status)
                    .input('remaining_qty', sql.Int, remaining_qty)
                    .input('updated_by', sql.Int, userId)
                    .input('updated_at', sql.DateTime, new Date());
                    
                if (checkResult.recordset.length > 0) {
                    await request.query(`
                        UPDATE sales_quotation_items SET
                            status = @quotation_status,
                            remaining_qty = @remaining_qty,
                            updated_by = @updated_by,
                            updated_at = @updated_at
                        WHERE quotation_id = @quotation_id 
                        AND id = @base_line_id 
                        AND status = 1
                    `);
                }
            }
        }
        
        console.log('quotationIds', quotationIds);
        
        // ✅ Auto-close quotations when all items are closed (status = 2)
        if (quotationIds.length != 0) {
            let request1 = transaction ? new sql.Request(transaction) : pool.request();
            request1.input('userId', sql.Int, userId);
            
            quotationIds.forEach((id, i) => {
                request1.input(`id${i}`, sql.Int, id);
            });
            
            // Close quotation if no items are open (status = 1)
            let query = `
                UPDATE sales_quotation 
                SET status = 'Closed',
                    updated_by = @userId,
                    updated_at = GETDATE()
                WHERE id IN (${quotationIds.map((_, i) => `@id${i}`).join(',')})
                AND status != 'Closed'
                AND NOT EXISTS (
                    SELECT 1 
                    FROM sales_quotation_items 
                    WHERE quotation_id = sales_quotation.id 
                    AND status = 1
                    AND (is_deleted = 0 OR is_deleted IS NULL)
                )
            `;
            
            const result = await request1.query(query);
            
            if (result.rowsAffected && result.rowsAffected[0] > 0) {
                console.log(`✅ Closed ${result.rowsAffected[0]} quotation(s) because all items are closed`);

                // ✅ NEW: Cascade close the linked sales enquiries too
                let request2 = transaction ? new sql.Request(transaction) : pool.request();
                quotationIds.forEach((id, i) => {
                    request2.input(`qid${i}`, sql.Int, id);
                });

                const enquiryResult = await request2.query(`
                    SELECT DISTINCT enquiry_id 
                    FROM sales_quotation 
                    WHERE id IN (${quotationIds.map((_, i) => `@qid${i}`).join(',')})
                    AND enquiry_id IS NOT NULL
                    AND status = 'Closed'
                `);

                const enquiryIds = enquiryResult.recordset
                    .map(r => r.enquiry_id)
                    .filter(id => id != null);

                if (enquiryIds.length > 0) {
                    let request3 = transaction ? new sql.Request(transaction) : pool.request();
                    request3.input('userId', sql.Int, userId);
                    enquiryIds.forEach((id, i) => {
                        request3.input(`eid${i}`, sql.Int, id);
                    });

                    const enquiryUpdateResult = await request3.query(`
                        UPDATE sales_enquiry 
                        SET status = 'Closed',
                            updated_by = @userId,
                            updated_at = GETDATE()
                        WHERE id IN (${enquiryIds.map((_, i) => `@eid${i}`).join(',')})
                        AND status != 'Closed'
                    `);

                    if (enquiryUpdateResult.rowsAffected && enquiryUpdateResult.rowsAffected[0] > 0) {
                        console.log(`✅ Closed ${enquiryUpdateResult.rowsAffected[0]} enquiry(ies) linked to closed quotation(s)`);
                    }
                }
            }
        }

        return true;
    } catch (err) {
        console.error('Error updating sales quotation item status:', err);
        throw new Error('Error updating sales quotation item status');
    }
}
    static async updateReopenStatus(orderItems, userId, req, transaction) {
        try {
            console.log('salesquotationitems:', orderItems);
            let orderIds = [];
            const pool = await getConnection(req);
            for (const data of orderItems) {
                if (data.item_id != '') {
                    if (!orderIds.includes(data.base_id)) {
                        orderIds.push(data.base_id);
                    }

                    // Check if contact person exists
                    const checkResult = await pool.request()
                        .input('base_id', sql.Int, data.base_id)
                        .input('item_id', sql.Int, data.item_id)
                        .input('base_line_id', sql.Int, data.base_line_id)
                        .query(`
                                SELECT id FROM sales_quotation_items WHERE quotation_id = @base_id and id = @base_line_id and item_id = @item_id  
                            `);

                    let remaining_qty = data.order_quantity - data.quantity;
                    let request = transaction ? new sql.Request(transaction) : pool.request();
                    //let  request = await pool.request();
                    request.input('base_id', sql.Int, data.base_id)
                    request.input('item_id', sql.Int, data.item_id)
                    request.input('base_line_id', sql.Int, data.base_line_id)
                    request.input('order_status', sql.Int, 1)
                    request.input('remaining_qty', sql.Int, data.quantity)
                    request.input('updated_by', sql.Int, userId);
                    request.input('updated_at', sql.DateTime, new Date());
                    if (checkResult.recordset.length > 0) {
                        // If contact person exists, update the record

                        await request.query(`
                                        UPDATE sales_quotation_items SET
                                            status = @order_status,
                                             remaining_qty = remaining_qty + @remaining_qty,
                                            updated_by = @updated_by,
                                            updated_at = @updated_at
                                        WHERE quotation_id = @base_id and id = @base_line_id 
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

    static async delete(id, req, transaction = null) {
        try {
            const pool = await getConnection(req);
            const request = transaction ? transaction.request() : pool.request();

            await request
                .input('id', sql.Int, id)
                .query(`UPDATE sales_quotation_items 
                    SET is_deleted = 1 
                    WHERE id = @id`);
        } catch (error) {
            throw new Error(`Error soft-deleting sales quotation item: ${error.message}`);
        }
    }


static async getExistingQuotationByEnquiryId(enquiry_id, req) {
  try {
    const pool = await getConnection(req);
    const result = await pool.request()
      .input('enquiry_id', sql.Int, enquiry_id)
      .query(`
        SELECT TOP 1
          sq.id,
          sq.quotation_no,
          sq.status
        FROM sales_quotation_items AS sqi
        INNER JOIN sales_quotation AS sq ON sq.id = sqi.quotation_id
        WHERE sqi.enquiry_id = @enquiry_id
          AND ISNULL(sqi.is_deleted, 0) = 0
          AND ISNULL(sq.is_active, 1) = 1
             AND ISNULL(sq.status, '') <> 'Cancelled'
        ORDER BY sq.id DESC
      `);
    return result.recordset[0] || null;
  } catch (err) {
    console.error('Error checking existing quotation by enquiry_id:', err);
    throw new Error('Error checking existing quotation by enquiry_id');
  }
}
}

module.exports = SalesQuotationItems;
