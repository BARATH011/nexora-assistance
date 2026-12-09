// models/State.js
const getConnection  = require('../server');
const sql = require('mssql');

class State {
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query('SELECT * FROM states');
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching states: ${error.message}`);
        }
    }

    static async getById(id,req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query('SELECT * FROM states WHERE id = @id');
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching state by ID: ${error.message}`);
        }
    }

    static async getByCountryId(country_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('country_id', sql.Int, country_id)
                .query('SELECT * FROM states WHERE country_id = @country_id');
                //console.log('SELECT * FROM states WHERE country_id = ',country_id)
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching state by ID: ${error.message}`);
        }
    }

    static async insert({ name, code, country_id, userId }, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('name', sql.NVarChar, name)
                .input('code', sql.NVarChar, code)
                .input('country_id', sql.Int, country_id)
                .input('user_id', sql.Int, userId)
                .query('INSERT INTO states (name, code, country_id, created_by) VALUES (@name, @code, @country_id, @user_id)');
            return result;
        } catch (error) {
            throw new Error(`Error inserting state into database: ${error.message}`);
        }
    }

    static async update(id, { name, code, country_id, userId }, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .input('name', sql.NVarChar, name)
                .input('code', sql.NVarChar, code)
                .input('country_id', sql.Int, country_id)
                .input('user_id', sql.Int, userId)
                .query('UPDATE states SET name = @name, code = @code, country_id = @country_id, updated_by =@user_id WHERE id = @id');
            return result;
        } catch (error) {
            throw new Error(`Error updating state: ${error.message}`);
        }
    }

      static async getAllDropDown(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query(`
      SELECT id, name, country_id
      FROM states
      WHERE is_active = 1
      ORDER BY name ASC
    `);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching state dropdown: ${error.message}`);
    }
  }
}

module.exports = State;
