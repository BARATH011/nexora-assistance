// models/Manufacture.js
const getConnection = require('../server');
const sql = require('mssql');

class Manufacture {
    static tableName = 'manufacturers';
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT * FROM ${this.tableName}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching manufacturerss: ${error.message}`);
        }
    }

    static async getById(manufacturersId, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, manufacturersId)
                .query(`SELECT * FROM ${this.tableName} where id = @id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching manufacturers with id ${manufacturersId}: ${error.message}`);
        }
    }

    static async insert(manufacturersData, req) {
        const { name, userId } = manufacturersData;
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('name', sql.NVarChar, name)
                .input('user_id', sql.Int, userId)
                .query(`INSERT INTO ${this.tableName} (name, created_by) VALUES (@name, @user_id)`);
            return result;
        } catch (error) {
            throw new Error(`Error inserting ${this.tableName} data into database: ${error.message}`);
        }
    }

    static async update(manufacturersId, manufacturersData, req) {
        const { name, is_active, userId } = manufacturersData;
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, manufacturersId)
                .input('name', sql.NVarChar, name)
                  .input('is_active', sql.TinyInt, is_active)
                .input('user_id', sql.Int, userId)
                .query(`UPDATE ${this.tableName} SET name = @name, is_active=@is_active, updated_by =@user_id WHERE id = @id`);
            return result;
        } catch (error) {
            throw new Error(`Error updating ${this.tableName} with id ${manufacturersId}: ${error.message}`);
        }
    }

     static async delete(manufacturersId, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, manufacturersId)
                .query(`UPDATE ${this.tableName} SET is_active = 0 WHERE id = @id`);
            return result;
        } catch (error) {
            throw new Error(`Error deleting manufacturer with id ${manufacturersId}: ${error.message}`);
        }
    }

    
    static async hardDelete(manufacturersId, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, manufacturersId)
                .query(`DELETE FROM ${this.tableName} WHERE id = @id`);
            return result;
        } catch (error) {
            throw new Error(`Error permanently deleting manufacturer with id ${manufacturersId}: ${error.message}`);
        }
    }

    // Check if manufacturer is used by items
    static async checkIfUsed(manufacturersId, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('manufacturer_id', sql.Int, manufacturersId)
                .query(`SELECT COUNT(*) AS count FROM items WHERE manufacturer_id = @manufacturer_id`);
            return result.recordset[0].count > 0;
        } catch (error) {
            throw new Error(`Error checking if manufacturer is used: ${error.message}`);
        }
    }

    static async checkDuplicate(data, req) {
        try {
            let query = `SELECT COUNT(*) AS count FROM ${this.tableName} WHERE  (name = @name)`;
            if (data.id) {
                query += ` AND id != @id`; // Exclude current record in case of update
            }

            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, data.id || null)

                .input('name', sql.VarChar(sql.MAX), data.name)
                .query(query);
            return result.recordset[0].count;
        } catch (error) {
            throw new Error(`Error fetching ${this.tableName} by checkDuplicate: ${error.message}`);
        }
    }
}

module.exports = Manufacture;
