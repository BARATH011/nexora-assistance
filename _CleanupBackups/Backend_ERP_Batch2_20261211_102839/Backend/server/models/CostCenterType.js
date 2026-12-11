const  getConnection  = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');

class CostCenterType {
    static async create(data, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('name', sql.NVarChar, data.name)
                .input('code', sql.NVarChar, data.code)
               
                .input('created_by', sql.Int, data.created_by)
               
                .query(`INSERT INTO costcenter_type (name, code, created_by)
                        VALUES (@name, @code, @created_by)`);
            return result;
        } catch (error) {
            throw new Error(`Error creating cost center type: ${error.message}`);
        }
    }

    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query('SELECT * FROM costcenter_type WHERE id = @id');
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching cost center type by ID: ${error.message}`);
        }
    }
    static async getAllDropDown(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query('SELECT id, name FROM costcenter_type');
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all positions: ${error}`);
        }
    }
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query('SELECT * FROM costcenter_type');
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all cost center types: ${error.message}`);
        }
    }

    static async update(id, data, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .input('name', sql.NVarChar, data.name)
                .input('code', sql.NVarChar, data.code)
                .input('is_active', sql.TinyInt, data.is_active)
                .input('updated_by', sql.Int, data.updated_by)
                
                .query(`UPDATE costcenter_type
                        SET name = @name, code = @code, is_active = @is_active, updated_by = @updated_by
                        WHERE id = @id`);
            return result;
        } catch (error) {
            throw new Error(`Error updating cost center type: ${error.message}`);
        }
    }

    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query('DELETE FROM costcenter_type WHERE id = @id');
            return result;
        } catch (error) {
            throw new Error(`Error deleting cost center type: ${error.message}`);
        }
    }
}

module.exports = CostCenterType;
