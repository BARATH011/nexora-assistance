// models/Position.js
const getConnection = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');

class TaxGroups {
    static tableName = 'tax_groups';
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT * FROM ${this.tableName}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all tax_groups: ${error.message}`);
        }
    }

    static async getAllDropDown(category, req) {
        try {
            const pool = await getConnection(req);
            let result;
            if (category == "All") {
                result = await pool.request().query(`SELECT id, code, name, rate_percentage FROM  ${this.tableName} where is_active=1`);
            }
            else {
                result = await pool.request()
                    .input('category', sql.NVarChar, category)
                    .query('SELECT id, code, name, rate_percentage FROM tax_groups where is_active=1 and category=@category');
            }
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all positions: ${error}`);
        }
    }

    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT * FROM  ${this.tableName} WHERE id = @id`);

            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching tax_groups by ID: ${error.message}`);
        }
    }

    static async create(data, userId, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('code', sql.NVarChar, data.code)
                .input('name', sql.NVarChar, data.name)
                .input('category', sql.NVarChar, data.category)
                .input('triangular_deal_id', sql.Int, data.triangular_deal_id || null)
                .input('goods_shipment_id', sql.Int, data.goods_shipment_id || null)
                .input('service_supply_id', sql.Int, data.service_supply_id || null)
                .input('effective_from', sql.Date, data.effective_from || null)
                .input('rate_percentage', sql.Float, data.rate_percentage || null)
                .input('tax_account_id', sql.Int, data.tax_account_id || null)
                .input('acquaisition_tax_account_id', sql.Int, data.acquaisition_tax_account_id || null)
                .input('deferred_tax_account_id', sql.Int, data.deferred_tax_account_id || null)
                .input('input_gl_account_id', sql.Int, data.input_gl_account_id || null)
                .input('output_gl_account_id', sql.Int, data.output_gl_account_id || null)
                .input('created_by', sql.Int, userId)
                .query(`
                INSERT INTO  ${this.tableName} (
                    code, name, category, triangular_deal_id, goods_shipment_id, service_supply_id, 
                    effective_from, rate_percentage, tax_account_id, acquaisition_tax_account_id, 
                    deferred_tax_account_id, created_by, input_gl_account_id, output_gl_account_id
                  ) VALUES (
                    @code, @name, @category, @triangular_deal_id, @goods_shipment_id, @service_supply_id, 
                    @effective_from, @rate_percentage, @tax_account_id, @acquaisition_tax_account_id, 
                    @deferred_tax_account_id, @created_by, @input_gl_account_id, @output_gl_account_id
                  ); select SCOPE_IDENTITY() AS id
                `);
            let tax_group_id = result.recordset[0].id;

            for (const tax of data.tax_group_details) {
                await pool.request()
                    .input('tax_group_id', sql.Int, tax_group_id)
                    .input('tax_group', sql.NVarChar, tax.tax_group)
                    .input('rate_percentage', sql.Float, tax.rate_percentage)
                    .input('sales_tax_account_id', sql.Int, tax.sales_tax_account_id)
                    .input('purchase_tax_account_id', sql.Int, tax.purchase_tax_account_id)
                    .input('rcm_tax_account_id', sql.Int, tax.rcm_tax_account_id)
                    .input('created_by', sql.Int, userId)
                    .query(`INSERT INTO tax_groups_items (
                            tax_group_id, tax_group, rate_percentage, sales_tax_account_id, purchase_tax_account_id, rcm_tax_account_id, created_by
                        ) VALUES (
                            @tax_group_id, @tax_group, @rate_percentage, @sales_tax_account_id, @purchase_tax_account_id, @rcm_tax_account_id, @created_by
                        )`);
            }


            return result;
        } catch (error) {
            throw new Error(`Error creating tax_groups: ${error.message}`);
        }
    }

    static async update(data, userId, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, data.id)
                .input('code', sql.NVarChar, data.code)
                .input('name', sql.NVarChar, data.name)
                .input('category', sql.NVarChar, data.category)
                .input('triangular_deal_id', sql.Int, data.triangular_deal_id)
                .input('goods_shipment_id', sql.Int, data.goods_shipment_id)
                .input('service_supply_id', sql.Int, data.service_supply_id)
                .input('effective_from', sql.Date, data.effective_from)
                .input('rate_percentage', sql.Float, data.rate_percentage)
                .input('tax_account_id', sql.Int, data.tax_account_id)
                .input('acquaisition_tax_account_id', sql.Int, data.acquaisition_tax_account_id)
                .input('deferred_tax_account_id', sql.Int, data.deferred_tax_account_id)
                .input('is_active', sql.TinyInt, data.is_active)
                .input('input_gl_account_id', sql.Int, data.input_gl_account_id)
                .input('output_gl_account_id', sql.Int, data.output_gl_account_id)
                .input('updated_by', sql.Int, userId)
                .input('updated_at', sql.DateTime, new Date())
                .query(`
                    UPDATE  ${this.tableName} SET 
                        code = @code, name = @name, category = @category, 
                        triangular_deal_id = @triangular_deal_id, goods_shipment_id = @goods_shipment_id, 
                        service_supply_id = @service_supply_id, effective_from = @effective_from, 
                        rate_percentage = @rate_percentage, tax_account_id = @tax_account_id, 
                        acquaisition_tax_account_id = @acquaisition_tax_account_id, 
                        deferred_tax_account_id = @deferred_tax_account_id, output_gl_account_id = @output_gl_account_id,                     
                        input_gl_account_id = @input_gl_account_id,  is_active = @is_active, 
                        updated_by = @updated_by, updated_at = @updated_at
                    WHERE id = @id
                `);

            let tax_group_id = data.id;

            for (const tax of data.tax_group_details) {
                await pool.request()
                    .input('id', sql.Int, tax.id || null)
                    .input('tax_group_id', sql.Int, tax_group_id)
                    .input('tax_group', sql.NVarChar, tax.tax_group)
                    .input('rate_percentage', sql.Float, tax.rate_percentage)
                    .input('sales_tax_account_id', sql.Int, tax.sales_tax_account_id)
                    .input('purchase_tax_account_id', sql.Int, tax.purchase_tax_account_id)
                    .input('rcm_tax_account_id', sql.Int, tax.rcm_tax_account_id)
                    .input('created_by', sql.Int, userId)
                    .input('updated_by', sql.Int, userId)
                    .input('created_at', sql.DateTime, new Date())
                    .input('updated_at', sql.DateTime, new Date())
                    .query(`
                MERGE INTO tax_groups_items AS target
                USING (SELECT @id AS id) AS source
                ON target.id = source.id
                WHEN MATCHED THEN
                    UPDATE SET 
                        tax_group_id = @tax_group_id,
                        tax_group = @tax_group,
                        rate_percentage = @rate_percentage,
                        sales_tax_account_id = @sales_tax_account_id,
                        purchase_tax_account_id = @purchase_tax_account_id,
                        rcm_tax_account_id = @rcm_tax_account_id,
                        updated_by = @updated_by,
                        updated_at = @updated_at
                WHEN NOT MATCHED THEN
                    INSERT (
                        tax_group_id, tax_group, rate_percentage, 
                        sales_tax_account_id, purchase_tax_account_id, 
                        rcm_tax_account_id, created_by, created_at
                    ) VALUES (
                        @tax_group_id, @tax_group, @rate_percentage, 
                        @sales_tax_account_id, @purchase_tax_account_id, 
                        @rcm_tax_account_id, @created_by, @created_at
                    );
            `);
            }
            return result;
        } catch (error) {
            throw new Error(`Error updating tax_groups: ${error.message}`);
        }
    }

    static async checkDuplicate(data, req) {
        try {
            let query = `SELECT COUNT(*) AS count FROM ${this.tableName} WHERE code=@code and name = @name`;
            if (data.id) {
                query += ` AND id != @id`; // Exclude current record in case of update
            }

            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, data.id || null)
                .input('code', sql.NVarChar, data.code)
                .input('name', sql.VarChar(sql.MAX), data.name)
                .query(query);
            return result.recordset[0].count;
        } catch (error) {
            throw new Error(`Error fetching Department by checkDuplicate: ${error.message}`);
        }
    }

    static async getByIds(ids, req) {
        if (!ids || ids.length === 0) return [];

        try {
            const pool = await getConnection(req);

            // Convert array to a comma-separated string for SQL IN clause
            const idList = ids.join(',');

            const result = await pool.request()
               // .query(`SELECT * FROM ${this.tableName} WHERE id IN (${idList})`);
                .query(`SELECT B.*, A.category FROM tax_groups AS A LEFT JOIN tax_groups_items AS B ON A.id=B.tax_group_id WHERE A.id IN (${idList})`);

            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching vendors by IDs: ${error.message}`);
        }
    }

    static async getTaxAccountDetailsByTaxGroupId(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`
                    SELECT id,
                        tax_group, rate_percentage, sales_tax_account_id, purchase_tax_account_id, rcm_tax_account_id,
                        (SELECT account_no FROM chart_accounts WHERE id = sales_tax_account_id) AS sales_tax_account,
                        (SELECT account_no FROM chart_accounts WHERE id = purchase_tax_account_id) AS purchase_tax_account,
                        (SELECT account_no FROM chart_accounts WHERE id = rcm_tax_account_id) AS rcm_tax_account
                    FROM tax_groups_items 
                    WHERE tax_group_id = @id
                `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching tax account details by tax group ID: ${error.message}`);
        }
    }

    static async getByStateId(id, req) {
        const stateId = id;
        try {
            const state = await TaxGroups.getById(stateId, req);
            if (!state) {
                res.status(404).json({ status: 'error', message: 'State not found' });

                return;
            }
            TaxGroups.getTaxAccountDetailsByTaxGroupId(stateId, req).then((details) => {
                state.tax_account_details = details;
                res.status(200).json({ status: 'success', data: state });
            }).catch((error) => {
                res.status(500).json({ status: 'error', message: error.message });
            });
        } catch (error) {
            throw new Error(`Error fetching tax group by state ID: ${error.message}`);
        }

    }

}

module.exports = TaxGroups;
