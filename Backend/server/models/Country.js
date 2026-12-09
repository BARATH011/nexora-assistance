// models/Country.js
const getConnection = require('../server');
const sql = require('mssql');

class Country {
    static tableName = 'country';
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT * FROM ${this.tableName}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching ${this.tableName} from the database: ${error.message}`);
        }
    }

    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT * FROM ${this.tableName} where id = @id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching ${this.tableName} from the database: ${error.message}`);
        }
    }
    static async getAllDropDown(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT id, name FROM ${this.tableName} WHERE is_active=1`);
            //  console.log("contry:",result.recordset);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all ${this.tableName}: ${error.message}`);
        }
    }
    static async insert(countryData, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('name', sql.VarChar, countryData.name)
                .input('created_by', sql.Int, countryData.created_by)
                .query(`INSERT INTO ${this.tableName} (name, created_by) VALUES (@name, @created_by)`);
            return result;
        } catch (error) {
            throw new Error(`Error inserting ${this.tableName} data into the database: ${error.message}`);
        }
    }

    static async update(id, countryData, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .input('name', sql.VarChar, countryData.name)
                .input('is_active', sql.TinyInt, countryData.is_active)
                .input('updated_by', sql.Int, countryData.updated_by)
                .query(`UPDATE ${this.tableName} SET name = @name, is_active=@is_active, updated_by=@updated_by WHERE id = @id`);
            return result;
        } catch (error) {
            throw new Error(`Error updating ${this.tableName} data in the database: ${error.message}`);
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

module.exports = Country;
