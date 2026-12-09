const getConnection = require('../server');
const sql = require('mssql');

class ContraAccounting {
    static tablename = 'contra_accounting';

    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
            return result.recordset;
        } catch (err) {
            console.error('Error fetching contra accounting records:', err);
            throw new Error('Error fetching contra accounting records');
        }
    }

    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT * FROM ${this.tablename} WHERE id = @id`);
            return result.recordset[0];
        } catch (err) {
            console.error('Error fetching contra accounting record by ID:', err);
            throw new Error('Error fetching contra accounting record by ID');
        }
    }

    static async getByParentId(id, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT A.*, B.account_no, B.account_name,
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
                FROM ${this.tablename} as A LEFT JOIN chart_accounts AS B ON A.gl_account_id=B.id WHERE contra_id = @id`);

            return result.recordset;
        } catch (err) {
            console.error('Error fetching contra accounting items by contra_id:', err);
            throw new Error('Error fetching contra accounting items by contra_id');
        }
    }

    static async create(data, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('contra_id', sql.Int, data.contra_id)
                .input('gl_account_id', sql.Int, data.gl_account_id)
                .input('debit', sql.Float, data.debit)
                .input('credit', sql.Float, data.credit)
                .input('tax_amount', sql.Float, data.tax_amount)
                .input('gross_value', sql.Float, data.gross_value)
                .input('bas_amount', sql.Float, data.bas_amount)
                .input('remarks', sql.Text, data.remarks)
                .input('created_by', sql.Int, data.created_by)
                .input('created_at', sql.DateTime, data.created_at || new Date())
                .input('updated_by', sql.Int, data.updated_by)
                .input('updated_at', sql.DateTime, data.updated_at || new Date())
                .input('debit_sc', sql.Float, data.debit_sc || null)
                .input('credit_sc', sql.Float, data.credit_sc || null)
                .query(`
                    INSERT INTO ${this.tablename} (
                        contra_id, gl_account_id, debit, credit, tax_amount, gross_value, bas_amount, 
                        remarks, created_by, created_at, updated_by, updated_at
                    ) VALUES (
                        @contra_id, @gl_account_id, @debit, @credit, @tax_amount, @gross_value, @bas_amount, 
                        @remarks, @created_by, @created_at, @updated_by, @updated_at
                    )
                `);
            return result.recordset;
        } catch (err) {
            console.error('Error creating contra accounting record:', err);
            throw new Error('Error creating contra accounting record');
        }
    }

    static async update(id, data, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                .input('contra_id', sql.Int, data.contra_id)
                .input('gl_account_id', sql.Int, data.gl_account_id)
                .input('debit', sql.Float, data.debit)
                .input('credit', sql.Float, data.credit)
                .input('tax_amount', sql.Float, data.tax_amount)
                .input('gross_value', sql.Float, data.gross_value)
                .input('bas_amount', sql.Float, data.bas_amount)
                .input('remarks', sql.Text, data.remarks)
                .input('created_by', sql.Int, data.created_by)
                .input('created_at', sql.DateTime, data.created_at)
                .input('updated_by', sql.Int, data.updated_by)
                .input('updated_at', sql.DateTime, data.updated_at || new Date())
                .query(`
                    UPDATE ${this.tablename} SET
                        contra_id = @contra_id,
                        gl_account_id = @gl_account_id,
                        debit = @debit,
                        credit = @credit,
                        tax_amount = @tax_amount,
                        gross_value = @gross_value,
                        bas_amount = @bas_amount,
                        remarks = @remarks,
                        created_by = @created_by,
                        created_at = @created_at,
                        updated_by = @updated_by,
                        updated_at = @updated_at
                    WHERE id = @id
                `);
            return result.recordset;
        } catch (err) {
            console.error('Error updating contra accounting record:', err);
            throw new Error('Error updating contra accounting record');
        }
    }

    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
            return result.recordset;
        } catch (err) {
            console.error('Error deleting contra accounting record:', err);
            throw new Error('Error deleting contra accounting record');
        }
    }

    static async deleteByParentId(contra_id, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('contra_id', sql.Int, contra_id)
                .query(`DELETE FROM ${this.tablename} WHERE contra_id = @contra_id`);
            return result.recordset;
        } catch (err) {
            console.error('Error deleting contra accounting records by parent ID:', err);
            throw new Error('Error deleting contra accounting records by parent ID');
        }
    }

    static async insertMultiple(contra_id, accountingItems, userId, req, transaction) {
        try {
            const pool = await getConnection(req);
            for (const data of accountingItems) {
                const checkResult = await pool.request()
                    .input('id', sql.Int, data.id)
                    .query(`SELECT id FROM ${this.tablename} WHERE id = @id`);

                if (data.gl_account_id != "") {
                    let request = (transaction ? new sql.Request(transaction) : pool.request())

                    request.input('id', sql.Int, data.id);
                    request.input('contra_id', sql.Int, contra_id);
                    request.input('gl_account_id', sql.Int, data.gl_account_id);
                    request.input('debit', sql.Float, data.debit || null);
                    request.input('credit', sql.Float, data.credit || null);
                    request.input('tax_amount', sql.Float, data.tax_amount || null);
                    request.input('gross_value', sql.Float, data.gross_value || null);
                    request.input('bas_amount', sql.Float, data.bas_amount || null);
                    request.input('remarks', sql.Text, data.remarks);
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
                    request.input('debit_sc', sql.Float, data.debit_sc || null);
                    request.input('credit_sc', sql.Float, data.credit_sc || null);
                    request.input('lc_currency_id', sql.Int, data.lc_currency_id || null);
                    request.input('sc_currency_id', sql.Int, data.sc_currency_id || null);

                    if (checkResult.recordset.length > 0 && data.gl_account_id != "") {
                        await request.query(`
                            UPDATE ${this.tablename} SET
                                contra_id = @contra_id,
                                gl_account_id = @gl_account_id,
                                debit = @debit,
                                credit = @credit,
                                tax_amount = @tax_amount,
                                gross_value = @gross_value,
                                bas_amount = @bas_amount,
                                remarks = @remarks,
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
                                debit_sc = @debit_sc,
                                credit_sc = @credit_sc,
                                lc_currency_id = @lc_currency_id,
                                sc_currency_id = @sc_currency_id
                            WHERE id = @id
                        `);
                    } else {
                        await request.query(`
                            INSERT INTO ${this.tablename} (
                                contra_id, gl_account_id, debit, credit, tax_amount, gross_value, bas_amount, 
                                remarks, created_by, created_at,
                                cost_head_1, cost_head_2, cost_head_3, cost_head_4, cost_head_5,
                                cost_head_1_type, cost_head_2_type, cost_head_3_type, cost_head_4_type, cost_head_5_type,
                                debit_sc, credit_sc, lc_currency_id, sc_currency_id
                            ) VALUES (
                                @contra_id, @gl_account_id, @debit, @credit, @tax_amount, @gross_value, @bas_amount, 
                                @remarks, @created_by, @created_at,
                                @cost_head_1, @cost_head_2, @cost_head_3, @cost_head_4, @cost_head_5,
                                @cost_head_1_type, @cost_head_2_type, @cost_head_3_type, @cost_head_4_type, @cost_head_5_type,
                                @debit_sc, @credit_sc, @lc_currency_id, @sc_currency_id
                            )
                        `);
                    }
                }
            }
            return true;
        } catch (err) {
            console.error('Error creating contra accounting records:', err);
            throw new Error('Error creating contra accounting records');
        }
    }
}

module.exports = ContraAccounting;