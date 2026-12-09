// models/Location.js
const getConnection = require('../server');
const sql = require('mssql');

class PriceList {
    static tablename = 'price_list';
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching price lists: ${error.message}`);
        }
    }

    static async getById(locationId, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, locationId)
                .query(`SELECT * FROM ${this.tablename} WHERE id = @id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching price list with id ${locationId}: ${error.message}`);
        }
    }

    static async insert(locationData, req) {
        const { name, userId } = locationData;
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('name', sql.NVarChar, name)
                .input('user_id', sql.Int, userId)
                .query(`INSERT INTO ${this.tablename} (name, created_by) 
                    VALUES (@name, @user_id); SELECT SCOPE_IDENTITY() AS id;`);
            return result.recordset[0].id;
        } catch (error) {
            throw new Error(`Error inserting price list data into database: ${error.message}`);
        }
    }

    static async update(locationId, locationData, req) {
        const { name, userId } = locationData;
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, locationId)
                .input('name', sql.NVarChar, name)
                .input('user_id', sql.Int, userId)
                .query(`UPDATE ${this.tablename} SET name = @name, updated_by =@user_id WHERE id = @id`);
            return result;
        } catch (error) {
            throw new Error(`Error updating price list with id ${locationId}: ${error.message}`);
        }
    }
}

module.exports = PriceList;
