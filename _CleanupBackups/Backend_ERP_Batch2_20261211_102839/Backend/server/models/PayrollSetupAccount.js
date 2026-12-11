const getConnection = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');

class PayrollSetupAccount {
    static tableName = 'payroll_setup_account';

    // Get all checklist items
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT * FROM ${this.tableName}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all checklist items: ${error.message}`);
        }
    }

    // Get a checklist item by ID
    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT * FROM ${this.tableName} WHERE id = @id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching checklist item by ID: ${error.message}`);
        }
    }

    // Get checklist items by Parent ID (parent_id)
    static async getByParentId(parent_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('parent_id', sql.Int, parent_id)
                .query(` SELECT B.*, A.name, A.pay_element_name, A.type, C.account_no FROM
                        payroll_setup_account AS B LEFT JOIN
                        (SELECT id as pay_element_id, pay_element as name, name as pay_element_name, type from pay_elements as a where  is_active=1)  AS A
                          ON A.pay_element_id=B.pay_element_id
                          LEFT JOIN chart_accounts AS C ON B.account_id=C.id WHERE B.parent_id = @parent_id`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching checklist items by Parent ID: ${error.message}`);
        }
    }

    // Insert or update multiple checklist items
    static async insertOrUpdateMultiple(parent_id, items, created_by, req) {
        try {
            const pool = await getConnection(req);
            const transaction = new sql.Transaction(pool);
            await transaction.begin();

            for (const item of items) {
                if (item.pay_element_id != "" && item.pay_element_id != null) {
                    const request = transaction.request();
                    await request
                        .input('id', sql.Int, item.id)
                        .input('parent_id', sql.Int, parent_id)
                        .input('pay_element_id', sql.Int, item.pay_element_id || null)
                        .input('account_id', sql.Int, item.account_id || null)

                        .input('created_by', sql.Int, created_by)
                        .input('created_at', sql.DateTime, new Date())
                        .input('updated_by', sql.Int, created_by)
                        .input('updated_at', sql.DateTime, new Date())
                        .query(`
                        MERGE ${this.tableName} AS target
                        USING (SELECT @parent_id AS parent_id, @id AS id) AS source
                        ON (target.parent_id = source.parent_id AND target.id = source.id)
                        WHEN MATCHED THEN
                            UPDATE SET
                                pay_element_id = @pay_element_id,
                                account_id = @account_id,
                                
                                updated_by = @updated_by,
                                updated_at = @updated_at
                        WHEN NOT MATCHED THEN
                            INSERT (parent_id, pay_element_id, account_id,  created_by, created_at)
                            VALUES (@parent_id, @pay_element_id, @account_id,   @created_by, @created_at);
                    `);
                }
            }

            await transaction.commit();
        } catch (error) {
            throw new Error(`Error inserting or updating checklist items: ${error.message}`);
        }
    }

    // Delete a checklist item by ID
    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            await pool.request()
                .input('id', sql.Int, id)
                .query(`DELETE FROM ${this.tableName} WHERE id = @id`);
        } catch (error) {
            throw new Error(`Error deleting checklist item: ${error.message}`);
        }
    }


}

module.exports = PayrollSetupAccount;
