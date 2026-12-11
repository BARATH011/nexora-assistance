const getConnection = require('../server');
const sql = require('mssql');

class GLOpeningItems {
    static tablename = 'gl_opening_items';

    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
            return result.recordset;
        } catch (err) {
            console.error('Error fetching G/L opening items:', err);
            throw new Error('Error fetching G/L opening items');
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
            console.error('Error fetching G/L opening item by ID:', err);
            throw new Error('Error fetching G/L opening item by ID');
        }
    }

    static async getByParentId(id, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT 
                    A.*,
                    B.account_name
                FROM ${this.tablename} as A 
                LEFT JOIN chart_accounts AS B ON A.code = B.account_no
                WHERE gl_opening_id = @id`);

            return result.recordset;
        } catch (err) {
            console.error('Error fetching G/L opening items by parent ID:', err);
            throw new Error('Error fetching G/L opening items by parent ID');
        }
    }

    static async create(data, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('gl_opening_id', sql.Int, data.gl_opening_id)
                .input('due_date', sql.Date, data.due_date || null)
                .input('code', sql.NVarChar, data.code)
                .input('name', sql.NVarChar, data.name || null)
                .input('balance_lc', sql.Float, data.balance_lc || 0)
                .input('ob_lc', sql.Float, data.ob_lc || 0)
                .input('remarks', sql.Text, data.remarks || null)
                .input('created_by', sql.Int, data.created_by)
                .query(`
                    INSERT INTO ${this.tablename} (
                        gl_opening_id, due_date, code, name, balance_lc, ob_lc, remarks, created_by
                    ) VALUES (
                        @gl_opening_id, @due_date, @code, @name, @balance_lc, @ob_lc, @remarks, @created_by
                    )
                `);
            return result.recordset;
        } catch (err) {
            console.error('Error creating G/L opening item:', err);
            throw new Error('Error creating G/L opening item');
        }
    }

    static async update(id, data, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                .input('gl_opening_id', sql.Int, data.gl_opening_id)
                .input('due_date', sql.Date, data.due_date || null)
                .input('code', sql.NVarChar, data.code)
                .input('name', sql.NVarChar, data.name || null)
                .input('balance_lc', sql.Float, data.balance_lc || 0)
                .input('ob_lc', sql.Float, data.ob_lc || 0)
                .input('remarks', sql.Text, data.remarks || null)
                .input('updated_by', sql.Int, data.updated_by)
                .query(`
                    UPDATE ${this.tablename} SET
                        gl_opening_id = @gl_opening_id,
                        due_date = @due_date,
                        code = @code,
                        name = @name,
                        balance_lc = @balance_lc,
                        ob_lc = @ob_lc,
                        remarks = @remarks,
                        updated_by = @updated_by,
                        updated_at = GETDATE()
                    WHERE id = @id
                `);
            return result.recordset;
        } catch (err) {
            console.error('Error updating G/L opening item:', err);
            throw new Error('Error updating G/L opening item');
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
            console.error('Error deleting G/L opening item:', err);
            throw new Error('Error deleting G/L opening item');
        }
    }

    static async deleteByParentId(gl_opening_id, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('gl_opening_id', sql.Int, gl_opening_id)
                .query(`DELETE FROM ${this.tablename} WHERE gl_opening_id = @gl_opening_id`);
            return result.recordset;
        } catch (err) {
            console.error('Error deleting G/L opening items by parent ID:', err);
            throw new Error('Error deleting G/L opening items by parent ID');
        }
    }

    static async insertMultiple(gl_opening_id, items, userId, req, transaction) {
        try {
            const pool = await getConnection(req);
            for (const data of items) {
                if (data.code != "") {
                    let request = (transaction ? new sql.Request(transaction) : pool.request())

                    request.input('id', sql.Int, data.id);
                    request.input('gl_opening_id', sql.Int, gl_opening_id);
                    request.input('due_date', sql.Date, data.due_date || null);
                    request.input('code', sql.NVarChar, data.code);
                    request.input('name', sql.NVarChar, data.name || null);
                    request.input('balance_lc', sql.Float, data.balance_lc || 0);
                    request.input('ob_lc', sql.Float, data.ob_lc || 0);
                    request.input('gl_account_id', sql.Int, data.gl_account_id || null);
                    request.input('remarks', sql.Text, data.remarks || null);
                    request.input('created_by', sql.Int, userId);

                    const checkResult = await pool.request()
                        .input('id', sql.Int, data.id)
                        .query(`SELECT id FROM ${this.tablename} WHERE id = @id`);

                    if (checkResult.recordset.length > 0) {
                        await request.query(`
                            UPDATE ${this.tablename} SET
                                gl_opening_id = @gl_opening_id,
                                due_date = @due_date,
                                code = @code,
                                name = @name,
                                balance_lc = @balance_lc,
                                gl_account_id = @gl_account_id,
                                ob_lc = @ob_lc,
                                remarks = @remarks,
                                updated_by = @created_by,
                                updated_at = GETDATE()
                            WHERE id = @id
                        `);
                    } else {
                        await request.query(`
                            INSERT INTO ${this.tablename} (
                                gl_opening_id, due_date, code, name, balance_lc, ob_lc, remarks, created_by, gl_account_id
                            ) VALUES (
                                @gl_opening_id, @due_date, @code, @name, @balance_lc, @ob_lc, @remarks, @created_by, @gl_account_id
                            )
                        `);
                    }
                }
            }
            return true;
        } catch (err) {
            console.error('Error creating G/L opening items:', err);
            throw new Error('Error creating G/L opening items');
        }
    }
}

module.exports = GLOpeningItems;