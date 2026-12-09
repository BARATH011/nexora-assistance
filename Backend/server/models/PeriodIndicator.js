// models/Location.js
const getConnection = require('../server');
const sql = require('mssql');

class PeriodIndicator {
    static tablename = 'period_indicator';
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching locations: ${error.message}`);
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
            throw new Error(`Error fetching location with id ${locationId}: ${error.message}`);
        }
    }

    static async insert(locationData, req) {
        const { name, userId } = locationData;
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('name', sql.NVarChar, name)
                .input('user_id', sql.Int, userId)
                .query(`INSERT INTO ${this.tablename} (name, created_by) VALUES (@name, @user_id)`);
            return result;
        } catch (error) {
            throw new Error(`Error inserting location data into database: ${error.message}`);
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
            throw new Error(`Error updating location with id ${locationId}: ${error.message}`);
        }
    }
}

module.exports = PeriodIndicator;
