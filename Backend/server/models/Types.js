// models/Types.js
const getConnection = require('../server');
const sql = require('mssql');

class Types {
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query('SELECT * FROM types');
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching countries from the database: ${error.message}`);
        }
    }

    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
            .input('id', sql.Int, id)
            .query('SELECT * FROM types where id = @id');
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching countries from the database: ${error.message}`);
        }
    }
    static async getAllDropDown( req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query('SELECT id, name FROM types where is_active=1');
          //  console.log("contry:",result.recordset);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all positions: ${error.message}`);
        }
    }
    static async insert(typesData, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('name', sql.VarChar, typesData.name)
                .input('created_by', sql.Int, typesData.created_by)
                .query('INSERT INTO types (name, created_by) VALUES (@name, @created_by)');
            return result;
        } catch (error) {
            throw new Error(`Error inserting types data into the database: ${error.message}`);
        }
    }

    static async update(id, typesData, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .input('name', sql.VarChar, typesData.name)
                .input('updated_by', sql.Int, typesData.updated_by)
                .query('UPDATE types SET name = @name, updated_by=@updated_by WHERE id = @id');
            return result;
        } catch (error) {
            throw new Error(`Error updating types data in the database: ${error.message}`);
        }
    }
}

module.exports = Types;
