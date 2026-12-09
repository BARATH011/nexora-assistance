const getConnection = require('../server');
const sql = require('mssql');

class PurchaseQuotationItems {
    constructor(data) {
        this.request_id = data.request_id;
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
            let result = await pool.request().query('SELECT * FROM purchase_quotation_items');
            return result.recordset;
        } catch (err) {
            console.error('Error fetching purchase quotation items:', err);
            throw new Error('Error fetching purchase quotation items');
        }
    }

    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                .query('SELECT * FROM purchase_quotation_items WHERE id = @id');
            return result.recordset[0];
        } catch (err) {
            console.error('Error fetching purchase quotation item by ID:', err);
            throw new Error('Error fetching purchase quotation item by ID');
        }
    }

    static async getBySelectedId(quotationIds, req) {
        try {
            const pool = await getConnection(req);
            const request = pool.request();

            // Construct the query string with parameterized inputs
            let query = `SELECT  *, status as quotation_status, remaining_qty as quotation_quantity FROM purchase_quotation_items WHERE status = 1 and quotation_id IN (${quotationIds.map((id, index) => '@id' + index).join(', ')})`;

            // Bind the parameters dynamically
            quotationIds.forEach((id, index) => {
                request.input('id' + index, sql.Int, id);
            });

            // Execute the query
            let result = await request.query(query);

            return result.recordset;
        } catch (err) {
            console.error('Error retrieving purchase quotation items:', err);
            throw new Error('Error retrieving purchase quotation items');
        }
    }
    static async getByQuotationId(id, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                //  .query('SELECT A.*, B.status as request_status, B.remaining_qty as request_quantity FROM purchase_quotation_items as A LEFT JOIN purchase_request_items AS B ON A.request_id=B.request_id AND A.item_id = B.item_id WHERE A.quotation_id = @id');
                // .query(`SELECT A.* FROM purchase_quotation_items as A WHERE A.quotation_id = @id`);
                .query(`SELECT A.*, B.status as enquiry_status, B.remaining_qty as enquiry_quantity, C.item_code,  C.name as item_name, D.name as uom_name, F.name as tax_name,W.warehouse_code,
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
                FROM purchase_quotation_items as A 
                LEFT JOIN purchase_enquiry_items AS B ON A.quotation_id=B.base_id AND A.item_id = B.item_id 
                LEFT JOIN items AS C ON A.item_id=C.id 
                LEFT JOIN uom_groups AS D ON A.uom_code=D.id
                LEFT JOIN tax_groups AS F ON A.tax_code=F.id
                 LEFT JOIN warehouses AS W ON A.warehouse_id = W.id
                WHERE A.quotation_id = @id`);
            return result.recordset;
        } catch (err) {
            console.error('Error fetching purchase quotation item by quotation_id ID:', err);
            throw new Error('Error fetching purchase quotation item by quotation_id ID');
        }
    }

    static async create(data, req) {
        try {
            let pool = await getConnection(req);
            let result = await pool.request()
                .input('quotation_id', sql.Int, data.quotation_id)
                .input('item_id', sql.Int, data.item_id)
                .input('item_no', sql.NVarChar, data.item_no)
                .input('quantity', sql.Float, data.quantity)
                .input('unit_price', sql.Float, data.unit_price)
                .input('cog_distr_rule', sql.NVarChar, data.cog_distr_rule)
                .input('discount', sql.Float, data.discount)
                .input('distr_rule', sql.NVarChar, data.distr_rule)
                .input('tax_code', sql.Int, data.tax_code)
                .input('total', sql.Float, data.total)
                .input('uom_code', sql.NVarChar, data.uom_code.toString())
                .input('created_by', sql.Int, data.created_by)
                .input('created_at', sql.DateTime, data.created_at || new Date())
                .input('updated_by', sql.Int, data.updated_by)
                .input('updated_at', sql.DateTime, data.updated_at || new Date())
                .query(`
                    INSERT INTO purchase_quotation_items (
                        quotation_id, item_id, item_no, quantity, unit_price, cog_distr_rule, discount, distr_rule, tax_code, total, uom_code, created_by, created_at, updated_by, updated_at
                    ) VALUES (
                        @quotation_id, @item_id, @item_no, @quantity, @unit_price, @cog_distr_rule, @discount, @distr_rule, @tax_code, @total, @uom_code, @created_by, @created_at, @updated_by, @updated_at
                    )
                `);
            return result.recordset;
        } catch (err) {
            console.error('Error creating purchase quotation item:', err);
            throw new Error('Error creating purchase quotation item');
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
                    UPDATE purchase_quotation_items SET
                        quotation_id = @quotation_id,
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
            console.error('Error updating purchase quotation item:', err);
            throw new Error('Error updating purchase quotation item');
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
                        SELECT id FROM purchase_quotation_items WHERE id = @id
                    `);
                if (data.item_no != "") {
                    let request = transaction ? new sql.Request(transaction) : pool.request();
                    //let request = await pool.request();
                    request.input('id', sql.Int, data.id);
                    request.input('quotation_id', sql.Int, quotation_id);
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
                    request.input('request_id', sql.Int, data.request_id);
                    request.input('remaining_qty', sql.Int, data.quantity);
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

                    request.input('make', sql.NVarChar, data.make || null);
                    request.input('brand', sql.NVarChar, data.brand || null);
                    request.input('warranty', sql.NVarChar, data.warranty || null);
                    request.input('inco_terms', sql.Int, data.inco_terms || null);

                    if (checkResult.recordset.length > 0 && data.item_id != "") {
                        // If contact person exists, update the record

                        await request.query(`
                                    UPDATE purchase_quotation_items SET
                                    quotation_id = @quotation_id,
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
                                    request_id = @request_id,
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
                                    cost_head_5_type = @cost_head_5_type,

                                    make = @make,
                                    brand = @brand,
                                    warranty = @warranty,
                                    inco_terms = @inco_terms

                                    WHERE id = @id
                                `);
                    } else {
                        // If contact person does not exist, insert a new record


                        await request.query(`
                                INSERT INTO purchase_quotation_items (
                                    quotation_id, item_id, item_no, quantity, unit_price, cog_distr_rule, discount, distr_rule, tax_code, tax_rate, tax_amount, total, uom_code, warehouse_id, cost_center_id, remarks, request_id, remaining_qty, base_type, base_id, base_line_id,  sub_total, discount_percent, total_after_discount, footer_discount, created_by, created_at, 
                                    cost_head_1, cost_head_2, cost_head_3, cost_head_4, cost_head_5,
                                    cost_head_1_type, cost_head_2_type, cost_head_3_type, 
                                    cost_head_4_type, cost_head_5_type,
                                    make,brand,warranty,inco_terms 
                                ) VALUES (
                                    @quotation_id, @item_id, @item_no, @quantity, @unit_price, @cog_distr_rule, @discount, @distr_rule, @tax_code, @tax_rate, @tax_amount, @total, @uom_code, @warehouse_id, @cost_center_id, @remarks, @request_id, @remaining_qty, @base_type, @base_id, @base_line_id,  @sub_total, @discount_percent, @total_after_discount, @footer_discount, @created_by, @created_at, 
                                    @cost_head_1, @cost_head_2, @cost_head_3, @cost_head_4, @cost_head_5,
                                    @cost_head_1_type, @cost_head_2_type, @cost_head_3_type,
                                     @cost_head_4_type, @cost_head_5_type,
                                     @make,@brand,@warranty,@inco_terms 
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

                    // Check if contact person exists
                    const checkResult = await pool.request()
                        .input('quotation_id', sql.Int, data.quotation_id)
                        .input('item_id', sql.Int, data.item_id)
                        .query(`
                        SELECT id FROM purchase_quotation_items WHERE quotation_id = @quotation_id and item_id = @item_id and status =1
                    `);
                    let remaining_qty = data.quotation_quantity - data.quantity;
                    if (remaining_qty >= 0) {
                        //let request = await pool.request();
                        let request = transaction ? new sql.Request(transaction) : pool.request();
                        request.input('quotation_id', sql.Int, data.quotation_id)
                        request.input('item_id', sql.Int, data.item_id)
                        request.input('quotation_status', sql.Int, data.quotation_status)
                        request.input('remaining_qty', sql.Int, remaining_qty)
                        request.input('updated_by', sql.Int, userId);
                        request.input('updated_at', sql.DateTime, new Date());
                        if (checkResult.recordset.length > 0) {
                            // If contact person exists, update the record

                            await request.query(`
                                UPDATE purchase_quotation_items SET
                                    status = @quotation_status,
                                    remaining_qty = @remaining_qty,
                                    updated_by = @updated_by,
                                    updated_at = @updated_at
                                WHERE quotation_id = @quotation_id and item_id = @item_id
                            `);
                        }
                    }
                }
            }
            if (quotationIds.length != 0) {
                let request1 = transaction ? new sql.Request(transaction) : pool.request();
                let query = `
                                                UPDATE purchase_quotation 
                                                SET 
                                                    status = 'Closed',
                                                    updated_by = ${userId},
                                                    updated_at = GETDATE()
                                                 
                                                 WHERE id IN (${quotationIds.map((_, i) => `@id${i}`).join(',')})
                                                AND NOT EXISTS (
                                                    SELECT 1 
                                                    FROM purchase_quotation_items 
                                                    WHERE quotation_id = purchase_quotation.id 
                                                    AND status = 1
                                                )
                                            `;
                quotationIds.forEach((id, i) => {
                    request1.input(`id${i}`, sql.Int, id);
                });
                await request1.query(query);

            }
            // console.log('quotationIds', quotationIds);
            // if (quotationIds.length != 0) {
            //     for (const quotation_id of quotationIds) {
            //         const checkResult1 = await pool.request()
            //             .input('quotation_id', sql.Int, quotation_id)
            //             .query(`
            //             SELECT count(id) as count FROM purchase_quotation_items WHERE quotation_id = @quotation_id and status = 1
            //         `);
            //         let count = checkResult1.recordset[0].count;
            //         console.log(count);
            //         if (count == 0) {
            //            // let request = await pool.request();
            //              let request = transaction ? new sql.Request(transaction) : pool.request();
            //             request.input('quotation_id', sql.Int, quotation_id)

            //             request.input('quotation_status', sql.NVarChar, 'Closed')
            //             request.input('updated_by', sql.Int, userId);
            //             request.input('updated_at', sql.DateTime, new Date());
            //             request.query(`
            //             UPDATE purchase_quotation SET
            //                 status = @quotation_status,
            //                 updated_by = @updated_by,
            //                 updated_at = @updated_at
            //             WHERE id = @quotation_id
            //         `);
            //         }
            //     }
            // }

            return true;
        } catch (err) {
            console.error('Error creating purchase quotation item update status:', err);
            throw new Error('Error creating  purchase quotation item update status');
        }
    }

    // static async delete(id, req) {
    //     try {
    //         const pool = await getConnection(req);
    //         await pool.request()
    //             .input('id', sql.Int, id)
    //             .query('DELETE FROM purchase_quotation_items WHERE id = @id');
    //     } catch (error) {
    //         throw new Error(`Error deleting purchase quotation items: ${error.message}`);
    //     }
    // }
    static async delete(id, req, transaction = null) {
    try {
        const pool = await getConnection(req);
        const request = transaction ? transaction.request() : pool.request();
        
        await request
            .input('id', sql.Int, id)
            .query(`UPDATE purchase_quotation_items 
                    SET is_deleted = 1 
                    WHERE id = @id`);
    } catch (error) {
        throw new Error(`Error soft-deleting purchase quotation item: ${error.message}`);
    }
}

    static async getByBaseId(base_id, req) {
        try {
            const pool = await getConnection(req);

            let result = await pool.request()
                .input('base_id', sql.Int, base_id)
                .query(`SELECT A.* FROM purchase_quotation_items as A WHERE A.base_type = 'enquiry' and  A.base_id = @base_id`);

            return result.recordset;
        } catch (err) {
            console.error('Error fetching purchase enquiry item by indent_id ID:', err);
            throw new Error('Error fetching purchase enquiry item by indent_id ID');
        }
    }
}

module.exports = PurchaseQuotationItems;
