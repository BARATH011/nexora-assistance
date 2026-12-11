const getConnection = require('../server');
const sql = require('mssql');

class SubGroup1 {
    static tablename = 'sub_group_1';

    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`
                SELECT s.*, ig.name AS item_group_name
                FROM ${this.tablename} s
                LEFT JOIN item_groups ig ON ig.id = s.item_group_id
            `);
            return result.recordset;
        } catch (err) {
            throw new Error('Error fetching sub groups 1: ' + err.message);
        }
    }

    static async getAllDropDown(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(
                `SELECT id, name, item_group_id FROM ${this.tablename} WHERE is_active = 1`
            );
            return result.recordset;
        } catch (err) {
            throw new Error('Error fetching sub group 1 dropdown: ' + err.message);
        }
    }

    static async getByItemGroupId(item_group_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('item_group_id', sql.Int, item_group_id)
                .query(`SELECT id, name FROM ${this.tablename} WHERE item_group_id = @item_group_id AND is_active = 1`);
            return result.recordset;
        } catch (err) {
            throw new Error('Error fetching sub group 1 by item_group_id: ' + err.message);
        }
    }

    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT * FROM ${this.tablename} WHERE id = @id`);
            return result.recordset[0];
        } catch (err) {
            throw new Error('Error fetching sub group 1 by ID: ' + err.message);
        }
    }

    static async create(data, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('name', sql.NVarChar, data.name)
              .input('item_group_id', sql.Int, data.item_group_id ?? null)
                .input('is_active', sql.TinyInt, data.is_active ? 1 : 0)
                .input('created_by', sql.Int, data.created_by)
                .query(`
                    INSERT INTO ${this.tablename} (name, item_group_id, is_active, created_by)
                    VALUES (@name, @item_group_id, @is_active, @created_by);
                    SELECT SCOPE_IDENTITY() AS id
                `);
            return result.recordset[0].id;
        } catch (err) {
            throw new Error('Error creating sub group 1: ' + err.message);
        }
    }

    static async update(id, data, req) {
        try {
            const pool = await getConnection(req);
            await pool.request()
                .input('id', sql.Int, id)
                .input('name', sql.NVarChar, data.name)
                .input('item_group_id', sql.Int, data.item_group_id ?? null)
                .input('is_active', sql.TinyInt, data.is_active ? 1 : 0)
                .input('updated_by', sql.Int, data.updated_by)
                .query(`
                    UPDATE ${this.tablename} SET
                        name = @name,
                        item_group_id = @item_group_id,
                        is_active = @is_active,
                        updated_by = @updated_by
                    WHERE id = @id
                `);
            return true;
        } catch (err) {
            throw new Error('Error updating sub group 1: ' + err.message);
        }
    }

    static async checkDuplicate(data, req) {
        try {
            let query = `SELECT COUNT(*) AS count FROM ${this.tablename} WHERE name = @name AND item_group_id = @item_group_id`;
            if (data.id) query += ` AND id != @id`;

            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, data.id || null)
                .input('name', sql.NVarChar, data.name)
             .input('item_group_id', sql.Int, data.item_group_id ?? null)
                .query(query);
            return result.recordset[0].count;
        } catch (err) {
            throw new Error('Error checking duplicate sub group 1: ' + err.message);
        }
    }
}

module.exports = SubGroup1;