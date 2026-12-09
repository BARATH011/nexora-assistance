const getConnection = require('../server');
const sql = require('mssql');

class ItemGroups {
    static tablename = 'effective_discount_group';

    static async getAll() {
        try {
            const pool = await getConnection();
            let result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
            return result.recordset;
        } catch (err) {
            console.error('Error fetching effective discount groups:', err);
            throw new Error('Error fetching effective discount groups');
        }
    }
    static async getAllDropDown() {
        try {
            const pool = await getConnection();
            const result = await pool.request().query(`SELECT id, name FROM ${this.tablename} where is_active=1`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all positions: ${error}`);
        }
    }

    static async getById(id) {
        try {
            const pool = await getConnection();
            let result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT * FROM ${this.tablename} WHERE id = @id`);
            return result.recordset[0];
        } catch (err) {
            console.error('Error fetching effective discount group by ID:', err);
            throw new Error('Error fetching effective discount group by ID');
        }
    }

    static async getByName(name) {
        try {
            const pool = await getConnection();
            const selectQuery = `SELECT * FROM ${this.tablename} WHERE name =@name`;
            console.log(`Executing query: ${selectQuery} with name: ${name}`); // Added console log
            let result = await pool.request()
                .input('name', sql.NVarChar, name)
                .query(selectQuery);
            return result.recordset[0]?.id;
        } catch (err) {
            console.error('Error fetching  effective discount group by name:', err);
            throw new Error('Error fetching  effective discount group by name');
        }
    }

   
    static async delete(id) {
        try {
            const pool = await getConnection();
            let result = await pool.request()
                .input('id', sql.Int, id)
                .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
            return result.recordset;
        } catch (err) {
            console.error('Error deleting effective discount group:', err);
            throw new Error('Error deleting effective discount group');
        }
    }

    static async checkDuplicate(data) {
        try {
            let query = `SELECT COUNT(*) AS count FROM ${this.tablename} WHERE  name = @name`;
            if (data.id) {
                query += ` AND id != @id`; // Exclude current record in case of update
            }

            const pool = await getConnection();
            const result = await pool.request()
                .input('id', sql.Int, data.id || null)
                .input('name', sql.VarChar(sql.MAX), data.name)
                .query(query);
            return result.recordset[0].count;
        } catch (error) {
            throw new Error(`Error fetching effective discount group by checkDuplicate: ${error.message}`);
        }
    }
}

module.exports = ItemGroups;
