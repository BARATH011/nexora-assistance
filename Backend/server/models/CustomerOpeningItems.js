const getConnection = require('../server');
const sql = require('mssql');

class CustomerOpeningItems {
    static tablename = 'customer_opening_items';

    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
            return result.recordset;
        } catch (err) {
            console.error('Error fetching customer opening items:', err);
            throw new Error('Error fetching customer opening items');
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
            console.error('Error fetching customer opening item by ID:', err);
            throw new Error('Error fetching customer opening item by ID');
        }
    }

    static async getByParentId(id, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT 
                       A.*,
					 (Case when A.type='bp' then (select code from businesspartners where id=A.bp_gl_account_id)
                     else (select account_no from chart_accounts where id=A.bp_gl_account_id) end ) as bp_gl_account_no,
                     (Case when A.type='bp' then (select name from businesspartners where id= A.bp_gl_account_id)
                     else (select account_name from chart_accounts where id=A.bp_gl_account_id) end ) as bp_gl_account_name
                   
                FROM ${this.tablename} as A 
          
                WHERE A.customer_opening_id = @id`);

            return result.recordset;
        } catch (err) {
            console.error('Error fetching customer opening items by parent ID:', err);
            throw new Error('Error fetching customer opening items by parent ID');
        }
    }

    static async create(data, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('customer_opening_id', sql.Int, data.customer_opening_id)
                .input('type', sql.NVarChar, data.type)
                .input('bp_gl_account_id', sql.Int, data.bp_gl_account_id)

                .credit('credit', sql.Float, data.credit)
                .input('debit', sql.Float, data.debit)

                .input('created_by', sql.Int, data.created_by)
                .query(`
                    INSERT INTO ${this.tablename} (
                        customer_opening_id, type, bp_gl_account_id, credit, debit, created_by
                    ) VALUES (
                        @customer_opening_id, @type, @bp_gl_account_id, @credit, @debit, @created_by
                    )
                `);
            return result.recordset;
        } catch (err) {
            console.error('Error creating stock opening item:', err);
            throw new Error('Error creating stock opening item');
        }
    }

    static async update(id, data, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                .input('customer_opening_id', sql.Int, data.customer_opening_id)
                .input('type', sql.NVarChar, data.type)
                .input('bp_gl_account_id', sql.Int, data.bp_gl_account_id)

                .credit('credit', sql.Float, data.credit)
                .input('debit', sql.Float, data.debit)

                .input('updated_by', sql.Int, data.updated_by)
                .query(`
                    UPDATE ${this.tablename} SET
                        stock_opening_id = @stock_opening_id,
                        item_id = @item_id,
                        item_no = @item_no,
                        warehouse_id = @warehouse_id,
                        opening_balance = @opening_balance,
                        unit_price = @unit_price,
                        total = @total,
                        account_id = @account_id,
                        updated_by = @updated_by,
                        updated_at = GETDATE()
                    WHERE id = @id
                `);
            return result.recordset;
        } catch (err) {
            console.error('Error updating stock opening item:', err);
            throw new Error('Error updating stock opening item');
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
            console.error('Error deleting stock opening item:', err);
            throw new Error('Error deleting stock opening item');
        }
    }

    static async deleteByParentId(stock_opening_id, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('stock_opening_id', sql.Int, stock_opening_id)
                .query(`DELETE FROM ${this.tablename} WHERE stock_opening_id = @stock_opening_id`);
            return result.recordset;
        } catch (err) {
            console.error('Error deleting stock opening items by parent ID:', err);
            throw new Error('Error deleting stock opening items by parent ID');
        }
    }

    static async insertMultiple(customer_opening_id, items, userId, req, transaction) {
        try {
            const pool = await getConnection(req);
            for (const data of items) {
                if (data.item_id != "" && data.warehouse_id != "") {
                    let request = (transaction ? new sql.Request(transaction) : pool.request())

                    request.input('id', sql.Int, data.id)
                        .input('customer_opening_id', sql.Int, customer_opening_id)
                        .input('type', sql.NVarChar, data.type)
                        .input('bp_gl_account_id', sql.Int, data.bp_gl_account_id)
                        .input('credit', sql.Float, data.credit || null)
                        .input('debit', sql.Float, data.debit || null)
                        .input('created_by', sql.Int, userId);


                    const checkResult = await pool.request()
                        .input('id', sql.Int, data.id)
                        .query(`SELECT id FROM ${this.tablename} WHERE id = @id`);

                    if (checkResult.recordset.length > 0) {
                        await request.query(`
                            UPDATE ${this.tablename} SET
                                customer_opening_id = @customer_opening_id,
                                type = @type,
                                bp_gl_account_id = @bp_gl_account_id,
                                credit = @credit,
                                debit = @debit,
                                updated_by = @created_by,
                                updated_at = GETDATE()
                            WHERE id = @id
                        `);
                    } else {
                        await request.query(`
                            INSERT INTO ${this.tablename} (
                                customer_opening_id, type, bp_gl_account_id, credit, debit, created_by
                            ) VALUES (
                                @customer_opening_id, @type, @bp_gl_account_id, @credit, @debit, @created_by
                            )
                        `);
                    }
                }
            }
            return true;
        } catch (err) {
            console.error('Error creating stock opening items:', err);
            throw new Error('Error creating stock opening items');
        }
    }
}

module.exports = CustomerOpeningItems;