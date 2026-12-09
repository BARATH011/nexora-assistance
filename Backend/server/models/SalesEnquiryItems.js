const getConnection = require('../server');
const sql = require('mssql');
function safeValue(value) {
    if (value === undefined || value === null) return null;
    if (typeof value === 'string') {
        const trimmed = value.trim().toLowerCase();
        if (trimmed === 'null' || trimmed === 'undefined') return null;
        return value;
    }
    return value;
}
class SalesEnquiryItems {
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
        this.sold_price = data.sold_price;
    }

    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request().query('SELECT * FROM sales_enquiry_items');
            return result.recordset;
        } catch (err) {
            console.error('Error fetching sales enquiry items:', err);
            throw new Error('Error fetching sales enquiry items');
        }
    }

    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                .query('SELECT * FROM sales_enquiry_items WHERE id = @id');
            return result.recordset[0];
        } catch (err) {
            console.error('Error fetching sales enquiry item by ID:', err);
            throw new Error('Error fetching sales enquiry item by ID');
        }
    }

    // static async getBySelectedId(enquiryIds, req) {
    //     try {
    //         const pool = await getConnection(req);
    //         const request = pool.request();

    //         // Construct the query string with parameterized inputs
    //         let query = `SELECT  A.*, A.status as enquiry_status, A.remaining_qty as enquiry_quantity, B.name as item_name,  B.product_image_url, 
    //                     IG.name AS group_name,
    //                     IG.profit_percent AS profit_percent,    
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
    //                 FROM sales_enquiry_items AS A 
    //                 LEFT JOIN items AS B ON A.item_id = B.id 
    //                 LEFT JOIN item_groups AS IG 
    //                     ON B.item_group_id = IG.id
    //                     WHERE A.status = 1 and  A.enquiry_id IN (${enquiryIds.map((id, index) => '@id' + index).join(', ')})`;

    //         // Bind the parameters dynamically
    //         enquiryIds.forEach((id, index) => {
    //             request.input('id' + index, sql.Int, id);
    //         });

    //         // Execute the query
    //         let result = await request.query(query);

    //         return result.recordset;
    //     } catch (err) {
    //         console.error('Error retrieving sales enquiry items:', err);
    //         throw new Error('Error retrieving sales enquiry items');
    //     }
    // }

static async getBySelectedId(enquiryIds, req) {
    try {
        const pool = await getConnection(req);
        const request = pool.request();

        let query = `SELECT  A.*, A.status as enquiry_status, A.remaining_qty as enquiry_quantity, B.name as item_name,  B.product_image_url, 
                    IG.name AS group_name,
                    IG.profit_percent AS profit_percent,    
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
                FROM sales_enquiry_items AS A 
                LEFT JOIN items AS B ON A.item_id = B.id 
                LEFT JOIN item_groups AS IG 
                    ON B.item_group_id = IG.id
                    WHERE A.status = 1 
                      AND A.is_deleted = 0
                      AND A.enquiry_id IN (${enquiryIds.map((id, index) => '@id' + index).join(', ')})`;

        enquiryIds.forEach((id, index) => {
            request.input('id' + index, sql.Int, id);
        });

        let result = await request.query(query);

        return result.recordset;
    } catch (err) {
        console.error('Error retrieving sales enquiry items:', err);
        throw new Error('Error retrieving sales enquiry items');
    }
}


    static async getByEnquiryId(id, req) {
        try {
            const enquiryId = Number(id);
            if (isNaN(enquiryId)) throw new Error(`Invalid enquiry ID: ${id}`);

            const pool = await getConnection(req);
            const request = pool.request();
            request.input('id', sql.Int, enquiryId);

            const sqlQuery = `
        SELECT 
            A.*, 
            '' as order_status, 
            '' as order_quantity, 
            C.name AS item_name, 
            C.item_code, 
            D.name as uom_name, 
            F.name as tax_name,
         W.warehouse_code,
    W.warehouse_name,
    W.location_id,
            CASE 
                WHEN A.technical_specification IS NULL THEN NULL
                ELSE CAST(A.technical_specification AS NVARCHAR(MAX))
            END as technical_specification,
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
        FROM sales_enquiry_items A
        LEFT JOIN items C ON TRY_CONVERT(INT, A.item_id) = C.id
        LEFT JOIN uom_groups D ON TRY_CONVERT(INT, A.uom_code) = D.id
        LEFT JOIN tax_groups F ON TRY_CONVERT(INT, A.tax_code) = F.id
         LEFT JOIN warehouses AS W ON A.warehouse_id = W.id
        WHERE A.enquiry_id = @id
                AND (A.is_deleted IS NULL OR A.is_deleted = 0)  

        `;

            const result = await request.query(sqlQuery);


            const processedResults = result.recordset.map(item => {
                if (item.technical_specification && Array.isArray(item.technical_specification)) {

                    item.technical_specification = item.technical_specification[0] || '';
                }
                return item;
            });

            return processedResults || [];
        } catch (err) {
            console.error('Database Error:', {
                message: err.message,
                query: err.sql,
                parameters: err.parameters,
                stack: err.stack
            });
            throw new Error(`Failed to fetch items: ${err.message}`);
        }
    }

    // static async getByEnquiryId(id, req) {
    //     try {
    //         const enquiryId = Number(id);
    //         if (isNaN(enquiryId)) throw new Error(`Invalid enquiry ID: ${id}`);

    //         const pool = await getConnection(req);
    //         const request = pool.request();
    //         request.input('id', sql.Int, enquiryId);

    //         // SAFEST QUERY VERSION - handles all type conversion explicitly
    //         const sqlQuery = `
    //         SELECT 
    //             A.*, 
    //             '' as order_status, 
    //             '' as order_quantity, 
    //             C.name AS item_name, 
    //             C.item_code, 
    //             D.name as uom_name, 
    //             F.name as tax_name ,
    //             (CASE 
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
    //         FROM sales_enquiry_items A
    //         LEFT JOIN items C ON TRY_CONVERT(INT, A.item_id) = C.id
    //         LEFT JOIN uom_groups D ON TRY_CONVERT(INT, A.uom_code) = D.id
    //         LEFT JOIN tax_groups F ON TRY_CONVERT(INT, A.tax_code) = F.id
    //         WHERE A.enquiry_id = @id
    //     `;

    //         const result = await request.query(sqlQuery);
    //         return result.recordset || [];
    //     } catch (err) {
    //         console.error('Database Error:', {
    //             message: err.message,
    //             query: err.sql,
    //             parameters: err.parameters,
    //             stack: err.stack
    //         });
    //         throw new Error(`Failed to fetch items: ${err.message}`);
    //     }
    // }

    static async create(data, req) {
        try {
            let pool = await sql.connect(config);
            let result = await pool.request()
                .input('enquiry_id', sql.Int, data.enquiry_id)
                .input('item_id', sql.Int, data.item_id)
                .input('item_no', sql.NVarChar, data.item_no)
                .input('quantity', sql.Float, data.quantity || null)
                .input('unit_price', sql.Float, data.unit_price || null)
                .input('cog_distr_rule', sql.NVarChar, data.cog_distr_rule || null)
                .input('discount', sql.Float, data.discount || null)
                .input('distr_rule', sql.NVarChar, data.distr_rule || null)
                .input('tax_code', sql.NVarChar, data.tax_code.toString() || null)
                .input('total', sql.Float, data.total || null)
                .input('uom_code', sql.NVarChar, data.uom_code.toString() || null)
                .input('cost_center_id', sql.Int, data.cost_center_id || null)
                .input('created_by', sql.Int, data.created_by)
                .input('created_at', sql.DateTime, data.created_at || new Date())
                .input('updated_by', sql.Int, data.updated_by)
                .input('updated_at', sql.DateTime, data.updated_at || new Date())
                .query(`
                    INSERT INTO sales_enquiry_items (
                        enquiry_id, item_id, item_no, quantity, unit_price, cog_distr_rule, discount, distr_rule, tax_code, total, uom_code, cost_center_id, created_by, created_at, updated_by, updated_at
                    ) VALUES (
                        @enquiry_id, @item_id, @item_no, @quantity, @unit_price, @cog_distr_rule, @discount, @distr_rule, @tax_code, @total, @uom_code, @cost_center_id, @created_by, @created_at, @updated_by, @updated_at
                    )
                `);
            return result.recordset;
        } catch (err) {
            console.error('Error creating sales enquiry item:', err);
            throw new Error('Error creating sales enquiry item');
        }
    }

    static async update(id, data, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                .input('enquiry_id', sql.Int, data.enquiry_id)
                .input('item_id', sql.Int, data.item_id)
                .input('item_no', sql.NVarChar, data.item_no)
                .input('quantity', sql.Float, data.quantity || null)
                .input('unit_price', sql.Float, data.unit_price || null)
                .input('cog_distr_rule', sql.NVarChar, data.cog_distr_rule || null)
                .input('discount', sql.Float, data.discount || null)
                .input('distr_rule', sql.NVarChar, data.distr_rule || null)
                .input('tax_code', sql.NVarChar, data.tax_code || null)
                .input('total', sql.Float, data.total || null)
                .input('uom_code', sql.NVarChar, data.uom_code || null)
                .input('cost_center_id', sql.Int, data.cost_center_id || null)
                .input('remaining_qty', sql.Int, data.remaining_qty || null)
                // .input('created_by', sql.Int, data.created_by)
                //  .input('created_at', sql.DateTime, data.created_at)
                .input('updated_by', sql.Int, data.updated_by)
                .input('updated_at', sql.DateTime, data.updated_at || new Date())
                .query(`
                    UPDATE sales_enquiry_items SET
                        enquiry_id = @enquiry_id,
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
                        cost_center_id = @cost_center_id,
                        remaining_qty = @
                        updated_by = @updated_by,
                        updated_at = @updated_at
                    WHERE id = @id
                `);
            return result.recordset;
        } catch (err) {
            console.error('Error updating sales enquiry item:', err);
            throw new Error('Error updating sales enquiry item');
        }
    }

//     static async insertMultiple(enquiry_id, enquiryItems, userId, req, transaction) {
//         try {
//             const pool = await getConnection(req);
//    enquiryItems.forEach(item => {
//             Object.keys(item).forEach(key => {
//                 if (item[key] === 'null') {
//                     console.log(`Warning: ${key} has string value 'null'`);
//                     item[key] = null;
//                 }
//                 // Add this check for 'NaN'
//                 if (item[key] === 'NaN') {
//                     console.log(`Warning: ${key} has string value 'NaN'`);
//                     item[key] = null; // or item[key] = 0; depending on your business logic
//                 }
//                 // Also handle empty strings for numeric fields
//                 if (item[key] === '' && ['discount_percent', 'sub_total', 'total_after_discount', 'footer_discount'].includes(key)) {
//                     item[key] = null;
//                 }
//             });
//         });
//             for (const data of enquiryItems) {
//                 // Check if contact person exists
//                 const checkResult = await pool.request()
//                     .input('id', sql.Int, data.id)
//                     .query(`
//                         SELECT id FROM sales_enquiry_items WHERE id = @id
//                     `);
//                 if (data.item_no != "") {
//                     let request = transaction ? new sql.Request(transaction) : pool.request();

//                     request.input('id', sql.Int, data.id);
//                     request.input('enquiry_id', sql.Int, enquiry_id);
//                     request.input('item_id', sql.Int, data.item_id);
//                     request.input('item_no', sql.NVarChar, data.item_no);
//                     request.input('quantity', sql.Float, data.quantity || null);
//                     request.input('unit_price', sql.Float, data.unit_price || null);
//                     request.input('cog_distr_rule', sql.NVarChar, data.cog_distr_rule || null);
//                     request.input('discount', sql.Float, data.discount || null);
//                     request.input('distr_rule', sql.NVarChar, data.distr_rule || null);
//                       let taxCodeValue = data.tax_code;
//                 if (taxCodeValue === null || taxCodeValue === undefined || taxCodeValue === 'null') {
//                     taxCodeValue = null;
//                 }
//                     // request.input('tax_code', sql.NVarChar, data.tax_code.toString() || null);
//                     // request.input('tax_rate', sql.Float, data.tax_rate || null);
//                     // request.input('tax_amount', sql.Float, data.tax_amount || null);
//                       request.input('tax_code', sql.NVarChar, taxCodeValue);
                
//                 request.input('tax_rate', sql.Float, data.tax_rate || null);
//                 request.input('tax_amount', sql.Float, data.tax_amount || null);
//                     request.input('total', sql.Float, data.total || null);
//                     request.input('uom_code', sql.Int, data.uom_code || null);
//                     request.input('warehouse_id', sql.Int, data.warehouse_id || null)
//                     request.input('cost_center_id', sql.Int, data.cost_center_id || null);
//                     request.input('remarks', sql.Text, data.remarks || null);
//                     request.input('remaining_qty', sql.Int, data.quantity || null);
//                     request.input('base_type', sql.NVarChar, data.base_type || '');
//                     request.input('base_id', sql.Int, data.base_id || '');
//                     request.input('base_line_id', sql.Int, data.base_line_id || '');
//                     request.input('sub_total', sql.Float, data.sub_total || null);
//                     request.input('discount_percent', sql.Float, data.discount_percent || null);
//                     request.input('total_after_discount', sql.Float, data.total_after_discount || null);
//                     request.input('footer_discount', sql.Float, data.footer_discount || null);
//                     request.input('technical_specification', sql.NVarChar(sql.MAX), data.technical_specification || null);
//                     request.input('created_by', sql.Int, userId);
//                     request.input('created_at', sql.DateTime, data.created_at);
//                     request.input('updated_by', sql.Int, userId);
//                     request.input('updated_at', sql.DateTime, data.updated_at || new Date());
//                     request.input('cost_head_1', sql.Int, data.cost_head_1 || null);
//                     request.input('cost_head_2', sql.Int, data.cost_head_2 || null);
//                     request.input('cost_head_3', sql.Int, data.cost_head_3 || null);
//                     request.input('cost_head_4', sql.Int, data.cost_head_4 || null);
//                     request.input('cost_head_5', sql.Int, data.cost_head_5 || null);
//                     request.input('cost_head_1_type', sql.NVarChar, data.cost_head_1_type || null);
//                     request.input('cost_head_2_type', sql.NVarChar, data.cost_head_2_type || null);
//                     request.input('cost_head_3_type', sql.NVarChar, data.cost_head_3_type || null);
//                     request.input('cost_head_4_type', sql.NVarChar, data.cost_head_4_type || null);
//                     request.input('cost_head_5_type', sql.NVarChar, data.cost_head_5_type || null);
//                     request.input('mrp_unit_price', sql.Float, data.mrp_unit_price || null);
//                     request.input('selling_price', sql.Float, data.selling_price || null);
//                     request.input('approval_price', sql.Float, data.approval_price || null);
//                     request.input('dealer_price', sql.Float, data.dealer_price || null);
//                     request.input('sold_price', sql.Decimal(18,3), data.sold_price || 0);
//                     if (checkResult.recordset.length > 0 && data.item_id != "") {
//                         // If contact person exists, update the record

//                         await request.query(`
//                                     UPDATE sales_enquiry_items SET
//                                     enquiry_id = @enquiry_id,
//                                     item_id = @item_id,
//                                     item_no = @item_no,
//                                     quantity = @quantity,
//                                     unit_price = @unit_price,
//                                     cog_distr_rule = @cog_distr_rule,
//                                     discount = @discount,
//                                     distr_rule = @distr_rule,
//                                     tax_code = @tax_code,
//                                     tax_rate = @tax_rate,
//                                     tax_amount = @tax_amount,
//                                     total = @total,
//                                     uom_code = @uom_code,
//                                     warehouse_id = @warehouse_id,
//                                     cost_center_id = @cost_center_id,
//                                     remarks = @remarks,
//                                     remaining_qty = @remaining_qty,
//                                     base_type = @base_type,
//                                     base_id = @base_id,
//                                     base_line_id = @base_line_id,
//                                      sub_total = @sub_total, 
//                                     discount_percent = @discount_percent, 
//                                     total_after_discount = @total_after_discount, 
//                                     footer_discount = @footer_discount,
//                                      technical_specification = @technical_specification,
//                                     updated_by = @updated_by,
//                                     updated_at = @updated_at,
//                                     cost_head_1 = @cost_head_1, 
//                                     cost_head_2 = @cost_head_2, 
//                                     cost_head_3 = @cost_head_3, 
//                                     cost_head_4 = @cost_head_4, 
//                                     cost_head_5 = @cost_head_5,
//                                     cost_head_1_type = @cost_head_1_type, 
//                                     cost_head_2_type = @cost_head_2_type, 
//                                     cost_head_3_type = @cost_head_3_type, 
//                                     cost_head_4_type = @cost_head_4_type, 
//                                     cost_head_5_type = @cost_head_5_type,
//                                     mrp_unit_price = @mrp_unit_price,
//                                     selling_price = @selling_price,
//                                     approval_price = @approval_price,
//                                     dealer_price = @dealer_price,
//                                     sold_price = @sold_price
//                                     WHERE id = @id
//                                 `);
//                     } else {
//                         // If contact person does not exist, insert a new record


//                         await request.query(`
//                                 INSERT INTO sales_enquiry_items (
//                                     enquiry_id, item_id, item_no, quantity, unit_price, cog_distr_rule, discount, distr_rule, tax_code, tax_rate, tax_amount, total, uom_code, warehouse_id, cost_center_id, remarks,remaining_qty,  base_type, base_id, base_line_id, sub_total, discount_percent, total_after_discount, footer_discount, technical_specification, created_by, created_at, updated_by, updated_at, 
//                                     cost_head_1, cost_head_2, cost_head_3, cost_head_4, cost_head_5,
//                                     cost_head_1_type, cost_head_2_type, cost_head_3_type, cost_head_4_type, cost_head_5_type,
//                                     mrp_unit_price, selling_price, approval_price, dealer_price, sold_price
//                                 ) VALUES (
//                                     @enquiry_id, @item_id, @item_no, @quantity, @unit_price, @cog_distr_rule, @discount, @distr_rule, @tax_code, @tax_rate, @tax_amount, @total, @uom_code, @warehouse_id, @cost_center_id, @remarks, @remaining_qty, @base_type, @base_id, @base_line_id, @sub_total, @discount_percent, @total_after_discount, @footer_discount, @technical_specification, @created_by, @created_at, @updated_by, @updated_at, 
//                                     @cost_head_1, @cost_head_2, @cost_head_3, @cost_head_4, @cost_head_5,
//                                     @cost_head_1_type, @cost_head_2_type, @cost_head_3_type, @cost_head_4_type, @cost_head_5_type,
//                                     @mrp_unit_price, @selling_price, @approval_price, @dealer_price, @sold_price
//                                 )
//                                 `);
//                     }
//                 }
//             }
//             return true;
//         } catch (err) {
//             console.error('Error creating contact person:', err);
//             throw new Error('Error creating contact person');
//         }
//     }

static async insertMultiple(enquiry_id, enquiryItems, userId, req, transaction) {
    try {
        const pool = await getConnection(req);
        
            const parseFloatSafe = (value) => {
            // Handle null, undefined, empty string
            if (value === null || value === undefined || value === '' || value === 'null' || value === 'NaN') {
                return null;
            }
            
            // Handle Infinity and -Infinity
            if (typeof value === 'string' && (value.toLowerCase() === 'infinity' || value.toLowerCase() === '-infinity')) {
                return null;
            }
            
            const parsed = parseFloat(value);
            
            // Check for NaN, Infinity, -Infinity
            if (isNaN(parsed) || !isFinite(parsed)) {
                return null;
            }
            
            return parsed;
        };

        // Helper function to safely parse integer values
        const parseIntSafe = (value) => {
            if (value === null || value === undefined || value === '' || value === 'null' || value === 'NaN') {
                return null;
            }
            
            if (typeof value === 'string' && (value.toLowerCase() === 'infinity' || value.toLowerCase() === '-infinity')) {
                return null;
            }
            
            const parsed = parseInt(value);
            
            if (isNaN(parsed) || !isFinite(parsed)) {
                return null;
            }
            
            return parsed;
        };

        // Clean up all items before processing
        enquiryItems.forEach(item => {
            Object.keys(item).forEach(key => {
                // Handle string 'null', 'NaN', 'Infinity', '-Infinity'
                if (item[key] === 'null' || item[key] === 'NaN' || 
                    item[key] === 'Infinity' || item[key] === '-Infinity') {
                    item[key] = null;
                }
                
                // Handle empty strings for numeric fields
                const numericFields = [
                    'discount_percent', 'sub_total', 'total_after_discount', 
                    'footer_discount', 'discount', 'unit_price', 'quantity',
                    'tax_rate', 'tax_amount', 'total', 'mrp_unit_price',
                    'selling_price', 'approval_price', 'dealer_price', 'sold_price'
                ];
                
                if (numericFields.includes(key) && item[key] === '') {
                    item[key] = null;
                }
            });
        });

        for (const data of enquiryItems) {
            // Check if contact person exists
            const checkResult = await pool.request()
                .input('id', sql.Int, data.id)
                .query(`
                    SELECT id FROM sales_enquiry_items WHERE id = @id
                `);
                
            if (data.item_no != "") {
                let request = transaction ? new sql.Request(transaction) : pool.request();

                // Parse all numeric values safely
                const parsedData = {
                    id: parseIntSafe(data.id),
                    enquiry_id: parseIntSafe(enquiry_id),
                    item_id: parseIntSafe(data.item_id),
                    item_no: data.item_no || '',
                    quantity: parseFloatSafe(data.quantity),
                    unit_price: parseFloatSafe(data.unit_price),
                    cog_distr_rule: data.cog_distr_rule || null,
                    discount: parseFloatSafe(data.discount),
                    distr_rule: data.distr_rule || null,
                    tax_code: (data.tax_code && data.tax_code !== 'null' && data.tax_code !== '') ? data.tax_code.toString() : null,
                    tax_rate: parseFloatSafe(data.tax_rate),
                    tax_amount: parseFloatSafe(data.tax_amount),
                    total: parseFloatSafe(data.total),
                    uom_code: parseIntSafe(data.uom_code),
                    warehouse_id: parseIntSafe(data.warehouse_id),
                    cost_center_id: parseIntSafe(data.cost_center_id),
                    remarks: data.remarks || null,
                    remaining_qty: parseFloatSafe(data.quantity),
                    base_type: data.base_type || '',
                    base_id: parseIntSafe(data.base_id),
                    base_line_id: parseIntSafe(data.base_line_id),
                    sub_total: parseFloatSafe(data.sub_total),
                    discount_percent: parseFloatSafe(data.discount_percent),
                    total_after_discount: parseFloatSafe(data.total_after_discount),
                    footer_discount: parseFloatSafe(data.footer_discount),
                    technical_specification: data.technical_specification || null,
                    created_by: parseIntSafe(userId),
                    created_at: data.created_at || new Date(),
                    updated_by: parseIntSafe(userId),
                    updated_at: data.updated_at || new Date(),
                    cost_head_1: parseIntSafe(data.cost_head_1),
                    cost_head_2: parseIntSafe(data.cost_head_2),
                    cost_head_3: parseIntSafe(data.cost_head_3),
                    cost_head_4: parseIntSafe(data.cost_head_4),
                    cost_head_5: parseIntSafe(data.cost_head_5),
                    cost_head_1_type: data.cost_head_1_type || null,
                    cost_head_2_type: data.cost_head_2_type || null,
                    cost_head_3_type: data.cost_head_3_type || null,
                    cost_head_4_type: data.cost_head_4_type || null,
                    cost_head_5_type: data.cost_head_5_type || null,
                    mrp_unit_price: parseFloatSafe(data.mrp_unit_price),
                    selling_price: parseFloatSafe(data.selling_price),
                    approval_price: parseFloatSafe(data.approval_price),
                    dealer_price: parseFloatSafe(data.dealer_price),
                    sold_price: parseFloatSafe(data.sold_price)
                };

                // Apply inputs with parsed values
                request.input('id', sql.Int, parsedData.id);
                request.input('enquiry_id', sql.Int, parsedData.enquiry_id);
                request.input('item_id', sql.Int, parsedData.item_id);
                request.input('item_no', sql.NVarChar, parsedData.item_no);
                request.input('quantity', sql.Float, parsedData.quantity);
                request.input('unit_price', sql.Float, parsedData.unit_price);
                request.input('cog_distr_rule', sql.NVarChar, parsedData.cog_distr_rule);
                request.input('discount', sql.Float, parsedData.discount);
                request.input('distr_rule', sql.NVarChar, parsedData.distr_rule);
                request.input('tax_code', sql.NVarChar, parsedData.tax_code);
                request.input('tax_rate', sql.Float, parsedData.tax_rate);
                request.input('tax_amount', sql.Float, parsedData.tax_amount);
                request.input('total', sql.Float, parsedData.total);
                request.input('uom_code', sql.Int, parsedData.uom_code);
                request.input('warehouse_id', sql.Int, parsedData.warehouse_id);
                request.input('cost_center_id', sql.Int, parsedData.cost_center_id);
                request.input('remarks', sql.Text, parsedData.remarks);
                request.input('remaining_qty', sql.Float, parsedData.remaining_qty);
                request.input('base_type', sql.NVarChar, parsedData.base_type);
                request.input('base_id', sql.Int, parsedData.base_id);
                request.input('base_line_id', sql.Int, parsedData.base_line_id);
                request.input('sub_total', sql.Float, parsedData.sub_total);
                request.input('discount_percent', sql.Float, parsedData.discount_percent);
                request.input('total_after_discount', sql.Float, parsedData.total_after_discount);
                request.input('footer_discount', sql.Float, parsedData.footer_discount);
                request.input('technical_specification', sql.NVarChar(sql.MAX), parsedData.technical_specification);
                request.input('created_by', sql.Int, parsedData.created_by);
                request.input('created_at', sql.DateTime, parsedData.created_at);
                request.input('updated_by', sql.Int, parsedData.updated_by);
                request.input('updated_at', sql.DateTime, parsedData.updated_at);
                request.input('cost_head_1', sql.Int, parsedData.cost_head_1);
                request.input('cost_head_2', sql.Int, parsedData.cost_head_2);
                request.input('cost_head_3', sql.Int, parsedData.cost_head_3);
                request.input('cost_head_4', sql.Int, parsedData.cost_head_4);
                request.input('cost_head_5', sql.Int, parsedData.cost_head_5);
                request.input('cost_head_1_type', sql.NVarChar, parsedData.cost_head_1_type);
                request.input('cost_head_2_type', sql.NVarChar, parsedData.cost_head_2_type);
                request.input('cost_head_3_type', sql.NVarChar, parsedData.cost_head_3_type);
                request.input('cost_head_4_type', sql.NVarChar, parsedData.cost_head_4_type);
                request.input('cost_head_5_type', sql.NVarChar, parsedData.cost_head_5_type);
                request.input('mrp_unit_price', sql.Float, parsedData.mrp_unit_price);
                request.input('selling_price', sql.Float, parsedData.selling_price);
                request.input('approval_price', sql.Float, parsedData.approval_price);
                request.input('dealer_price', sql.Float, parsedData.dealer_price);
                request.input('sold_price', sql.Decimal(18, 3), parsedData.sold_price);

                if (checkResult.recordset.length > 0 && data.item_id != "") {
                    // Update existing record
                    await request.query(`
                        UPDATE sales_enquiry_items SET
                            enquiry_id = @enquiry_id,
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
                            mrp_unit_price = @mrp_unit_price,
                            selling_price = @selling_price,
                            approval_price = @approval_price,
                            dealer_price = @dealer_price,
                            sold_price = @sold_price
                        WHERE id = @id
                    `);
                } else {
                    // Insert new record
                    await request.query(`
                        INSERT INTO sales_enquiry_items (
                            enquiry_id, item_id, item_no, quantity, unit_price, cog_distr_rule, discount, 
                            distr_rule, tax_code, tax_rate, tax_amount, total, uom_code, warehouse_id, 
                            cost_center_id, remarks, remaining_qty, base_type, base_id, base_line_id, 
                            sub_total, discount_percent, total_after_discount, footer_discount, 
                            technical_specification, created_by, created_at, updated_by, updated_at, 
                            cost_head_1, cost_head_2, cost_head_3, cost_head_4, cost_head_5,
                            cost_head_1_type, cost_head_2_type, cost_head_3_type, cost_head_4_type, cost_head_5_type,
                            mrp_unit_price, selling_price, approval_price, dealer_price, sold_price
                        ) VALUES (
                            @enquiry_id, @item_id, @item_no, @quantity, @unit_price, @cog_distr_rule, @discount, 
                            @distr_rule, @tax_code, @tax_rate, @tax_amount, @total, @uom_code, @warehouse_id, 
                            @cost_center_id, @remarks, @remaining_qty, @base_type, @base_id, @base_line_id, 
                            @sub_total, @discount_percent, @total_after_discount, @footer_discount, 
                            @technical_specification, @created_by, @created_at, @updated_by, @updated_at, 
                            @cost_head_1, @cost_head_2, @cost_head_3, @cost_head_4, @cost_head_5,
                            @cost_head_1_type, @cost_head_2_type, @cost_head_3_type, @cost_head_4_type, @cost_head_5_type,
                            @mrp_unit_price, @selling_price, @approval_price, @dealer_price, @sold_price
                        )
                    `);
                }
            }
        }
        return true;
    } catch (err) {
        console.error('Error creating contact person:', err);
        throw new Error('Error creating contact person');
    }
}

    static async updateStatus(enquiryItems, userId, req, transaction) {
        try {
            let enquiryIds = [];
            console.log('enquiryItems:', enquiryItems)
            const pool = await getConnection(req);
            for (const data of enquiryItems) {
                if (data.item_id != '') {
                    if (!enquiryIds.includes(data.enquiry_id)) {
                        enquiryIds.push(data.enquiry_id);
                    }

                    // Check if contact person exists
                    let checkResult = await pool.request()
                        .input('enquiry_id', sql.Int, data.enquiry_id)
                        .input('item_id', sql.Int, data.item_id)
                        .input('base_line_id', sql.Int, data.base_line_id)
                        .query(`
                        SELECT id FROM sales_enquiry_items WHERE enquiry_id = @enquiry_id and id = @base_line_id and item_id = @item_id and status =1
                    `);
                    let remaining_qty = data.enquiry_quantity - data.quantity;
                    let request = transaction ? new sql.Request(transaction) : pool.request();
                    request.input('enquiry_id', sql.Int, data.enquiry_id)
                    request.input('item_id', sql.Int, data.item_id)
                    request.input('base_line_id', sql.Int, data.base_line_id)
                    request.input('enquiry_status', sql.Int, data.enquiry_status)
                    request.input('remaining_qty', sql.Int, remaining_qty)
                    request.input('updated_by', sql.Int, userId);
                    request.input('updated_at', sql.DateTime, new Date());
                    if (checkResult.recordset.length > 0) {
                        // If contact person exists, update the record

                        await request.query(`
                                UPDATE sales_enquiry_items SET
                                    status = @enquiry_status,
                                    remaining_qty = @remaining_qty,
                                    updated_by = @updated_by,
                                    updated_at = @updated_at
                                WHERE enquiry_id = @enquiry_id and id = @base_line_id and status =1
                            `);
                    }
                }
            }
            console.log('enquiryIds', enquiryIds);
            if (enquiryIds.length != 0) {
                let request1 = transaction ? new sql.Request(transaction) : pool.request();

                // Create a parameterized query
                const query = `
                                UPDATE sales_enquiry 
                                SET 
                                    status = 'Closed',
                                    updated_by = @userId,
                                    updated_at = GETDATE()
                                WHERE id IN (${enquiryIds.map((_, i) => `@id${i}`).join(',')})
                                AND NOT EXISTS (
                                    SELECT 1 
                                    FROM sales_enquiry_items 
                                    WHERE enquiry_id = sales_enquiry.id 
                                    AND status = 1
                                )`;

                // Add parameters
                request1.input('userId', sql.Int, userId);
                enquiryIds.forEach((id, i) => {
                    request1.input(`id${i}`, sql.Int, id);
                });

                await request1.query(query);
            }
            // if (enquiryIds.length != 0) {
            //     for (const enquiry_id of enquiryIds) {
            //         const checkResult1 = await pool.request()
            //             .input('enquiry_id', sql.Int, enquiry_id)
            //             .query(`
            //             SELECT count(id) as count FROM sales_enquiry_items WHERE enquiry_id = @enquiry_id and status = 1
            //         `);
            //         let count = checkResult1.recordset[0].count;
            //         console.log(count);
            //         if (count == 0) {
            //             let request = await pool.request();
            //             request.input('enquiry_id', sql.Int, enquiry_id)

            //             request.input('enquiry_status', sql.NVarChar, 'Closed')
            //             request.input('updated_by', sql.Int, userId);
            //             request.input('updated_at', sql.DateTime, new Date());
            //             request.query(`
            //             UPDATE sales_enquiry SET
            //                 status = @enquiry_status,
            //                 updated_by = @updated_by,
            //                 updated_at = @updated_at
            //             WHERE id = @enquiry_id
            //         `);
            //         }
            //     }
            // }

            return true;
        } catch (err) {
            console.error('Error creating sales enquiry item update status:', err);
            throw new Error('Error creating  sales enquiry item update status');
        }
    }

    static async delete(id, req, transaction = null) {
        try {
            const pool = await getConnection(req);
            const request = transaction ? transaction.request() : pool.request();

            await request
                .input('id', sql.Int, id)
                .query(`UPDATE sales_enquiry_items 
                    SET is_deleted = 1 
                    WHERE id = @id`);
        } catch (error) {
            throw new Error(`Error soft-deleting sales enquiry item: ${error.message}`);
        }
    }
}

module.exports = SalesEnquiryItems;
