const getConnection = require('../server'); // Adjust the path according to your project structure
const sql = require('mssql');

class AlertSetupUser {
    static tablename = 'alert_setup_users';

    // Fetch all records from AlertSetupItems
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching alert setup items data: ${error.message}`);
        }
    }

    // Fetch a single record by ID
    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT * FROM ${this.tablename} WHERE id = @id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching alert setup item data by ID: ${error.message}`);
        }
    }
    static async getByTaskId(parent_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('parent_id', sql.Int, parent_id)
                .query(`select * from ${this.tablename} WHERE parent_id = @parent_id `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching alert setup item data by parent_id: ${error.message}`);
        }
    }
    // Fetch a single record by parent ID
    static async getByParentId(parent_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('parent_id', sql.Int, parent_id)
                .query(`SELECT B.id, A.name, C.name as department_name, ISNULL(B.user_id, A.id) AS user_id, B.is_internal, B.is_email, B.is_sms FROM users as A 
                    LEFT JOIN (select * from ${this.tablename} WHERE parent_id = @parent_id) AS B ON A.id=B.user_id
                    LEFT JOIN departments as C ON A.department_id=C.id `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching alert setup item data by parent_id: ${error.message}`);
        }
    }

    // Insert a new record
    static async insert(data, userId, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('parent_id', sql.Int, data.parent_id)
                .input('user_id', sql.Int, data.user_id)
                .input('is_internal', sql.TinyInt, data.is_internal)
                .input('is_email', sql.TinyInt, data.is_email)
                .input('is_sms', sql.TinyInt, data.is_sms)
                .input('created_by', sql.Int, userId)
                .input('created_at', sql.DateTime, new Date())
                .query(`
                    INSERT INTO ${this.tablename} 
                        (parent_id, user_id, is_internal, is_email, is_sms, created_by, created_at) 
                    VALUES 
                        (@parent_id, @user_id, @is_internal, @is_email, @is_sms, @created_by, @created_at);
                    SELECT SCOPE_IDENTITY() AS id;
                `);
            return { id: result.recordset[0].id };
        } catch (error) {
            throw new Error(`Error inserting alert setup item data: ${error.message}`);
        }
    }

    // Update an existing record
    static async update(data, userId, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, data.id)
                .input('parent_id', sql.Int, data.parent_id)
                .input('user_id', sql.Int, data.user_id)
                .input('is_internal', sql.TinyInt, data.is_internal)
                .input('is_email', sql.TinyInt, data.is_email)
                .input('is_sms', sql.TinyInt, data.is_sms)
                .input('updated_by', sql.Int, userId)
                .input('updated_at', sql.DateTime, new Date())
                .query(`
                    UPDATE ${this.tablename} 
                    SET 
                        parent_id = @parent_id,
                        user_id = @user_id,
                        is_internal = @is_internal,
                        is_email = @is_email,
                        is_sms = @is_sms,
                        updated_by = @updated_by,
                        updated_at = @updated_at
                    WHERE id = @id
                `);
            return result;
        } catch (error) {
            throw new Error(`Error updating alert setup item data: ${error.message}`);
        }
    }

    // Delete a record by ID
    static async deleteById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
            return result;
        } catch (error) {
            throw new Error(`Error deleting alert setup item data: ${error.message}`);
        }
    }

    // Insert or Update multiple records
    static async insertOrUpdateMultiple(parent_id, items, userId, req) {
        let pool;
        let transaction;
        try {
            pool = await getConnection(req);

            // Begin a transaction
            transaction = new sql.Transaction(pool);
            await transaction.begin();

            for (const item of items) {
                // Create a new request for each item to avoid parameter conflicts
                const request = new sql.Request(transaction);

                await request
                    .input('id', sql.Int, item.id)
                    .input('parent_id', sql.Int, parent_id)
                    .input('user_id', sql.Int, item.user_id)
                    .input('is_internal', sql.TinyInt, item.is_internal)
                    .input('is_email', sql.TinyInt, item.is_email)
                    .input('is_sms', sql.TinyInt, item.is_sms)
                    .input('created_by', sql.Int, userId)
                    .input('updated_by', sql.Int, userId)
                    .input('created_at', sql.DateTime, new Date())
                    .input('updated_at', sql.DateTime, new Date())
                    .query(`
                        IF EXISTS (SELECT 1 FROM ${this.tablename} WHERE id = @id)
                        BEGIN
                            UPDATE ${this.tablename}
                            SET 
                                parent_id = @parent_id,
                                user_id = @user_id,
                                is_internal = @is_internal,
                                is_email = @is_email,
                                is_sms = @is_sms,
                                updated_by = @updated_by,
                                updated_at = @updated_at
                            WHERE id = @id
                        END
                        ELSE
                        BEGIN
                            INSERT INTO ${this.tablename}
                                (parent_id, user_id, is_internal, is_email, is_sms, created_by, created_at)
                            VALUES
                                (@parent_id, @user_id, @is_internal, @is_email, @is_sms, @created_by, @created_at)
                        END
                    `);
            }

            // Commit the transaction
            await transaction.commit();
            return { message: 'Records inserted or updated successfully.' };
        } catch (error) {
            if (transaction) {
                // Rollback the transaction in case of an error
                await transaction.rollback();
            }
            throw new Error(`Error inserting or updating multiple alert setup items: ${error.message}`);
        } finally {
            // Ensure the pool is closed
            if (pool) {
                await pool.close();
            }
        }
    }
}

module.exports = AlertSetupUser;
