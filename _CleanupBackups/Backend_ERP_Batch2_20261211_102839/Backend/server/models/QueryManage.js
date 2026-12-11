const sql = require('mssql');
const  getConnection  = require('../server'); // Adjust the path as necessary

class QueryManage {
    static tablename = 'query_manage'; // Ensure this matches your actual table name

    static async getAll(req) {
        let pool;
        try {
            pool = await getConnection(req);
            const result = await pool.request()
                .query(`SELECT * FROM ${this.tablename}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all queries: ${error.message}`);
        } finally {
            if (pool) {
                await pool.close();
            }
        }
    }

    static async getAllByActive(req) {
        let pool;
        try {
            pool = await getConnection(req);
            const result = await pool.request()
                .query(`SELECT * FROM ${this.tablename} WHERE is_active=1`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all queries: ${error.message}`);
        } finally {
            if (pool) {
                await pool.close();
            }
        }
    }

    static async getById(id, req) {
        let pool;
        try {
            pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT * FROM ${this.tablename} WHERE id = @id`);
            return result.recordset[0]; // Assuming id is unique
        } catch (error) {
            throw new Error(`Error fetching query by id: ${error.message}`);
        } finally {
            if (pool) {
                await pool.close();
            }
        }
    }

    static async insert(data, req) {
        let pool;
        try {
            pool = await getConnection(req);
            const result = await pool.request()
                .input('name', sql.NVarChar(sql.MAX), data.name)
                .input('description', sql.NVarChar(sql.MAX), data.description)
                .input('query', sql.Text, data.query)
                .input('category', sql.NVarChar(100), data.category)
                .input('is_active', sql.TinyInt, data.is_active || 0)
                .input('created_by', sql.Int, data.created_by)
                .input('created_at', sql.DateTime, new Date())
                .query(`
                    INSERT INTO ${this.tablename} (name, description, query, category, is_active, created_by, created_at)
                    VALUES (@name, @description, @query, @category, @is_active, @created_by, @created_at);
                    SELECT SCOPE_IDENTITY() AS id;
                `);
            return result.recordset[0].id; // Return the ID of the newly inserted record
        } catch (error) {
            throw new Error(`Error inserting query: ${error.message}`);
        } finally {
            if (pool) {
                await pool.close();
            }
        }
    }

    static async update(id, data, req) {
        let pool;
        try {
            pool = await getConnection(req);
            await pool.request()
                .input('id', sql.Int, id)
                .input('name', sql.NVarChar(sql.MAX), data.name)
                .input('description', sql.NVarChar(sql.MAX), data.description)
                .input('query', sql.Text, data.query)
                .input('category', sql.NVarChar(100), data.category)
                .input('is_active', sql.TinyInt, data.is_active)
                .input('updated_by', sql.Int, data.updated_by)
                .input('updated_at', sql.DateTime, new Date())
                .query(`
                    UPDATE ${this.tablename}
                    SET
                        name = @name,
                        description = @description,
                        query = @query,
                        category = @category,
                        is_active = @is_active,
                        updated_by = @updated_by,
                        updated_at = @updated_at
                    WHERE id = @id
                `);
            return { message: 'Record updated successfully.' };
        } catch (error) {
            throw new Error(`Error updating query: ${error.message}`);
        } finally {
            if (pool) {
                await pool.close();
            }
        }
    }
}

module.exports = QueryManage;
