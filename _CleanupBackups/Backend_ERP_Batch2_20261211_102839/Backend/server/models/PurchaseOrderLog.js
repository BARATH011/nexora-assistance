const getConnection = require('../server');  // Import database connection
const sql = require('mssql');  // Import MSSQL package

class PurchaseOrderLog {
    static tablename = "purchase_orders_log";  // Table name for the PurchaseOrderLog

    // Create a new PurchaseOrderLog entry
    static async create(data, req) {
        try {
            const pool = await getConnection(req);  // Get the DB connection
            const result = await pool.request()
                .input('parent_id', sql.Int, data.parent_id)
                .input('action', sql.NVarChar(50), data.action)
                .input('description', sql.NVarChar(sql.MAX), data.description)
                .input('created_by', sql.Int, data.created_by)
                .input('created_at', sql.DateTime, new Date())
                .query(`INSERT INTO ${this.tablename} (parent_id, action, description, created_by, created_at) 
                        VALUES (@parent_id, @action, @description, @created_by, @created_at); 
                        SELECT SCOPE_IDENTITY() AS id`);
            return result.recordset[0].id;  // Return the new record ID
        } catch (error) {
            throw new Error(`Error creating PurchaseOrderLog: ${error.message}`);
        }
    }

    // Get all PurchaseOrderLog entries
    static async getAll(req) {
        try {
            const pool = await getConnection(req);  // Get the DB connection
            const result = await pool.request().query(`SELECT id, parent_id, action, description, created_by, created_at 
                                                       FROM ${this.tablename}`);
            return result.recordset;  // Return all entries
        } catch (error) {
            throw new Error(`Error fetching PurchaseOrderLogs: ${error.message}`);
        }
    }

    // Get a single PurchaseOrderLog entry by ID
    static async getById(id, req) {
        try {
            const pool = await getConnection(req);  // Get the DB connection
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT id, parent_id, action, description, created_by, created_at 
                        FROM ${this.tablename} WHERE id = @id`);
            return result.recordset[0];  // Return the found record
        } catch (error) {
            throw new Error(`Error fetching PurchaseOrderLog: ${error.message}`);
        }
    }
     // Get a single PurchaseOrderLog entry by Parnet ID
     static async getLogByParentId(parent_id, req) {
        try {
            const pool = await getConnection(req);  // Get the DB connection
            const result = await pool.request()
                .input('parent_id', sql.Int, parent_id)
                .query(`SELECT A.id, A.parent_id, A.action, A.description, A.created_by, A.created_at, B.name As created_user 
                        FROM ${this.tablename} AS A LEFT JOIN users AS B ON A.created_by=B.id WHERE A.parent_id = @parent_id`);
            return result.recordset;  // Return the found record
        } catch (error) {
            throw new Error(`Error fetching PurchaseOrderLog: ${error.message}`);
        }
    }

    // Update an existing PurchaseOrderLog entry
    static async update(id, data, req) {
        try {
            const pool = await getConnection(req);  // Get the DB connection
            await pool.request()
                .input('id', sql.Int, id)
                .input('parent_id', sql.Int, data.parent_id)
                .input('action', sql.NVarChar(50), data.action)
                .input('description', sql.NVarChar(sql.MAX), data.description)
                .input('created_by', sql.Int, data.created_by)
                .input('created_at', sql.DateTime, new Date())
                .query(`UPDATE ${this.tablename} SET
                    parent_id = @parent_id, action = @action, description = @description, 
                    created_by = @created_by, created_at = @created_at 
                    WHERE id = @id`);
        } catch (error) {
            throw new Error(`Error updating PurchaseOrderLog: ${error.message}`);
        }
    }

    // Delete a PurchaseOrderLog entry by ID
    static async delete(id, req) {
        try {
            const pool = await getConnection(req);  // Get the DB connection
            await pool.request()
                .input('id', sql.Int, id)
                .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
        } catch (error) {
            throw new Error(`Error deleting PurchaseOrderLog: ${error.message}`);
        }
    }
}

module.exports = PurchaseOrderLog;
