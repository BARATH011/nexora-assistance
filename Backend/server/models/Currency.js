// models/Currency.js
const getConnection = require('../server');
const sql = require('mssql');

class Currency {
    static tablename = 'currency';
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching ${this.tablename} from the database: ${error.message}`);
        }
    }
    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
            .input('id', sql.Int, id)
            .query(`SELECT * FROM ${this.tablename} WHERE id = @id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching ${this.tablename} from the database: ${error.message}`);
        }
    }
    static async getAllDropDown(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT id, name, code FROM ${this.tablename}`);
          //  console.log("contry:",result.recordset);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all ${this.tablename}: ${error.message}`);
        }
    }
    static async insert(currencyData, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('name', sql.NVarChar, currencyData.name)
                .input('code', sql.NVarChar, currencyData.code)
                .input('created_by', sql.Int, currencyData.created_by)
                .query(`INSERT INTO ${this.tablename} (name, code, created_by) VALUES (@name, @code, @created_by)`);
            return result;
        } catch (error) {
            throw new Error(`Error inserting ${this.tablename} data into the database: ${error.message}`);
        }
    }

    static async update(id, currencyData, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .input('name', sql.NVarChar, currencyData.name)
                .input('code', sql.NVarChar, currencyData.code)
             
                .input('is_active', sql.TinyInt, currencyData.is_active)
                .input('updated_by', sql.Int, currencyData.updated_by)
                .query(`UPDATE ${this.tablename} SET name = @name, code= @code, is_active = @is_active, updated_by=@updated_by WHERE id = @id`);
            return result;
        } catch (error) {
            throw new Error(`Error updating ${this.tablename} data in the database: ${error.message}`);
        }
    }

    static async checkDuplicate(data, req) {
        try {
            let query = `SELECT COUNT(*) AS count FROM ${this.tablename} WHERE  name = @name`;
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
            throw new Error(`Error fetching ${this.tablename} by checkDuplicate: ${error.message}`);
        }
    }
}

module.exports = Currency;
