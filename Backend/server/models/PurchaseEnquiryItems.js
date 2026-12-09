const getConnection = require('../server');
const sql = require('mssql');

class PurchaseEnquiryItems {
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
            let result = await pool.request().query('SELECT * FROM purchase_enquiry_items');
            return result.recordset;
        } catch (err) {
            console.error('Error fetching purchase enquiry items:', err);
            throw new Error('Error fetching purchase enquiry items');
        }
    }

    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                .query('SELECT * FROM purchase_enquiry_items WHERE id = @id');
            return result.recordset[0];
        } catch (err) {
            console.error('Error fetching purchase enquiry item by ID:', err);
            throw new Error('Error fetching purchase enquiry item by ID');
        }
    }

    static async getByParentId(id, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                .query('SELECT * FROM purchase_enquiry_items WHERE enquiry_id = @id');
            return result.recordset;
        } catch (err) {
            console.error('Error fetching purchase enquiry item by indent_id ID:', err);
            throw new Error('Error fetching purchase enquiry item by indent_id ID');
        }
    }



    static async getBySelectedId(enquiryIds, req) {
        try {
            const pool = await getConnection(req);
            const request = pool.request();

            // Construct the query string with parameterized inputs
            let query = `SELECT  A.*, A.status as enquiry_status, A.remaining_qty as enquiry_quantity, B.name as item_name FROM purchase_enquiry_items AS A LEFT JOIN items AS B ON A.item_id = B.id WHERE A.status = 1 and  A.enquiry_id IN (${enquiryIds.map((id, index) => '@id' + index).join(', ')})`;

            // Bind the parameters dynamically
            enquiryIds.forEach((id, index) => {
                request.input('id' + index, sql.Int, id);
            });

            // Execute the query
            let result = await request.query(query);

            return result.recordset;
        } catch (err) {
            console.error('Error retrieving purchase enquiry items:', err);
            throw new Error('Error retrieving purchase enquiry items');
        }
    }

    static async getByEnquiryId(id, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                //.query('SELECT * FROM purchase_enquiry_items WHERE enquiry_id = @id');
                .query(`SELECT A.*,  C.item_code,  C.name as item_name, D.name as uom_name, F.name as tax_name,  W.warehouse_code,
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
                FROM purchase_enquiry_items as A 
               
                LEFT JOIN items AS C ON A.item_id=C.id 
                LEFT JOIN uom_groups AS D ON A.uom_code=D.id
                LEFT JOIN tax_groups AS F ON A.tax_code=F.id
                 LEFT JOIN warehouses AS W ON A.warehouse_id = W.id
                WHERE A.enquiry_id = @id`);
            return result.recordset;
        } catch (err) {
            console.error('Error fetching purchase enquiry item by enquiry_id ID:', err);
            throw new Error('Error fetching purchase enquiry item by enquiry_id ID');
        }
    }

    static async create(data, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('enquiry_id', sql.Int, data.enquiry_id)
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
                .input('cost_center_id', sql.Int, data.cost_center_id)
                .input('created_by', sql.Int, data.created_by)
                .input('created_at', sql.DateTime, data.created_at || new Date())
                .input('updated_by', sql.Int, data.updated_by)
                .input('updated_at', sql.DateTime, data.updated_at || new Date())
                .query(`
                    INSERT INTO purchase_enquiry_items (
                        enquiry_id, item_id, item_no, quantity, unit_price, cog_distr_rule, discount, distr_rule, tax_code, total, uom_code, cost_center_id, created_by, created_at, updated_by, updated_at
                    ) VALUES (
                        @enquiry_id, @item_id, @item_no, @quantity, @unit_price, @cog_distr_rule, @discount, @distr_rule, @tax_code, @total, @uom_code, @cost_center_id, @created_by, @created_at, @updated_by, @updated_at
                    )
                `);
            return result.recordset;
        } catch (err) {
            console.error('Error creating purchase enquiry item:', err);
            throw new Error('Error creating purchase enquiry item');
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
                .input('quantity', sql.Float, data.quantity)
                .input('unit_price', sql.Float, data.unit_price)
                .input('cog_distr_rule', sql.NVarChar, data.cog_distr_rule)
                .input('discount', sql.Float, data.discount)
                .input('distr_rule', sql.NVarChar, data.distr_rule)
                .input('tax_code', sql.NVarChar, data.tax_code)
                .input('total', sql.Float, data.total)
                .input('uom_code', sql.NVarChar, data.uom_code)
                .input('cost_center_id', sql.Int, data.cost_center_id)
                .input('remaining_qty', sql.Int, data.remaining_qty)
                // .input('created_by', sql.Int, data.created_by)
                //  .input('created_at', sql.DateTime, data.created_at)
                .input('updated_by', sql.Int, data.updated_by)
                .input('updated_at', sql.DateTime, data.updated_at || new Date())
                .query(`
                    UPDATE purchase_enquiry_items SET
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
            console.error('Error updating purchase enquiry item:', err);
            throw new Error('Error updating purchase enquiry item');
        }
    }

    static async insertMultiple(enquiry_id, enquiryItems, userId, req, transaction) {
        try {
function safeParseInt(value, defaultValue = null) {
    if (value === 'null' || value === null || value === undefined || value === '') {
        return defaultValue;
    }
    const parsed = parseInt(value);
    return isNaN(parsed) ? defaultValue : parsed;
}


function safeParseFloat(value, defaultValue = null) {
    if (value === 'null' || value === null || value === undefined || value === '') {
        return defaultValue;
    }
    const parsed = parseFloat(value);
    return isNaN(parsed) ? defaultValue : parsed;
}

function safeString(value, defaultValue = '') {
    if (value === 'null' || value === null || value === undefined) {
        return defaultValue;
    }
    return value.toString();
}
           

            const pool = await getConnection(req);
            for (const data of enquiryItems) {
                // Check if contact person exists
                const checkResult = await pool.request()
                    .input('id', sql.Int, data.id)
                    .query(`
                        SELECT id FROM purchase_enquiry_items WHERE id = @id
                    `);
                if (data.item_no != "") {
                    let request = transaction ? new sql.Request(transaction) : pool.request();
                    request.input('id', sql.Int, data.id);
                    request.input('enquiry_id', sql.Int, enquiry_id);
                    request.input('item_id', sql.Int, safeParseInt(data.item_id));
                    request.input('item_no', sql.NVarChar, data.item_no);
                    request.input('quantity', sql.Float, safeParseFloat(data.quantity));
                    request.input('unit_price', sql.Float, safeParseFloat(data.unit_price));
                    request.input('cog_distr_rule', sql.NVarChar, data.cog_distr_rule);
                   request.input('discount', sql.Float, safeParseFloat(data.discount));
                    request.input('distr_rule', sql.NVarChar, data.distr_rule);
                    request.input('tax_code', sql.Int, safeParseInt(data.tax_code));
                    request.input('tax_rate', sql.Float, safeParseFloat(data.tax_rate));
                    request.input('tax_amount', sql.Float, data.tax_amount);
                   request.input('total', sql.Float, safeParseFloat(data.total));
                   request.input('uom_code', sql.NVarChar, safeString(data.uom_code, ''));
                    request.input('cost_center_id', sql.Int, safeParseInt(data.cost_center_id));
                    request.input('warehouse_id', sql.Int, safeParseInt(data.warehouse_id));
                    request.input('remarks', sql.Text, data.remarks);
                    request.input('remaining_qty', sql.Int, data.quantity);
                    request.input('base_type', sql.NVarChar, data.base_type || '');
                    request.input('base_id', sql.Int, data.base_id || '');
                    request.input('base_line_id', sql.Int, data.base_line_id || '');
                    request.input('sub_total', sql.Float, data.sub_total || null);
                    request.input('discount_percent', sql.Float, data.discount_percent || null);
                    request.input('total_after_discount', sql.Float, data.total_after_discount || null);
                    request.input('footer_discount', sql.Float, data.footer_discount || null);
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
                    request.input('created_by', sql.Int, userId);
                    request.input('created_at', sql.DateTime, data.created_at);
                    request.input('updated_by', sql.Int, userId);
                    request.input('updated_at', sql.DateTime, data.updated_at || new Date());
                    if (checkResult.recordset.length > 0 && data.item_id != "") {
                        // If contact person exists, update the record

                        await request.query(`
                                    UPDATE purchase_enquiry_items SET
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
                                    cost_center_id = @cost_center_id,
                                    warehouse_id = @warehouse_id,
                                    remarks = @remarks,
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
                                INSERT INTO purchase_enquiry_items (
                                    enquiry_id, item_id, item_no, quantity, unit_price, cog_distr_rule, discount, distr_rule, tax_code, tax_rate, 
                                    tax_amount, total, uom_code,warehouse_id , cost_center_id, remarks,remaining_qty,  base_type, base_id, base_line_id, 
                                    created_by, created_at, sub_total, discount_percent, total_after_discount, footer_discount, updated_by, updated_at,
                                     cost_head_1, cost_head_2, cost_head_3, cost_head_4, cost_head_5,
                                     cost_head_1_type, cost_head_2_type, cost_head_3_type, cost_head_4_type, cost_head_5_type
                                ) VALUES (
                                    @enquiry_id, @item_id, @item_no, @quantity, @unit_price, @cog_distr_rule, @discount, @distr_rule, @tax_code, @tax_rate, 
                                    @tax_amount, @total, @uom_code, @warehouse_id, @cost_center_id, @remarks, @remaining_qty, @base_type, @base_id, @base_line_id, 
                                    @created_by, @created_at, @sub_total, @discount_percent, @total_after_discount, @footer_discount, @updated_by, @updated_at,
                                    @cost_head_1, @cost_head_2, @cost_head_3, @cost_head_4, @cost_head_5,
                                    @cost_head_1_type, @cost_head_2_type, @cost_head_3_type, @cost_head_4_type, @cost_head_5_type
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
                    const checkResult = await pool.request()
                        .input('enquiry_id', sql.Int, data.enquiry_id)
                        .input('item_id', sql.Int, data.item_id)
                        .input('base_line_id', sql.Int, data.base_line_id)
                        .query(`
                        SELECT id FROM purchase_enquiry_items WHERE enquiry_id = @enquiry_id and id = @base_line_id and item_id = @item_id and status =1
                    `);
                    let remaining_qty = data.enquiry_quantity - data.quantity;
                    //let request = await pool.request();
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
                                UPDATE purchase_enquiry_items SET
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
                let query = `
                            UPDATE purchase_enquiry 
                            SET 
                                status = 'Closed',
                                updated_by = ${userId},
                                updated_at = GETDATE()
                                
                                WHERE id IN (${enquiryIds.map((_, i) => `@id${i}`).join(',')})
                            AND NOT EXISTS (
                                SELECT 1 
                                FROM purchase_enquiry_items 
                                WHERE enquiry_id = purchase_enquiry.id 
                                AND status = 1
                            )
                        `;
                console.log(query)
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
            //             SELECT count(id) as count FROM purchase_enquiry_items WHERE enquiry_id = @enquiry_id and status = 1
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
            //             UPDATE purchase_enquiry SET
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
            console.error('Error creating purchase enquiry item update status:', err);
            throw new Error('Error creating  purchase enquiry item update status');
        }
    }

    // static async delete(id, req) {
    //     try {
    //         const pool = await getConnection(req);
    //         await pool.request()
    //             .input('id', sql.Int, id)
    //             .query('DELETE FROM purchase_enquiry_items WHERE id = @id');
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
            .query(`UPDATE purchase_enquiry_items 
                    SET is_deleted = 1 
                    WHERE id = @id`);
    } catch (error) {
        throw new Error(`Error soft-deleting purchase enquiry item: ${error.message}`);
    }
}

}

module.exports = PurchaseEnquiryItems;
