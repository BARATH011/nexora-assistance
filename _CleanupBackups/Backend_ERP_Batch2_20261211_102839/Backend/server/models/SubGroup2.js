const getConnection = require('../server');
const sql = require('mssql');

class SubGroup2 {
    static tablename = 'sub_group_2';

    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`
                SELECT s2.*, s1.name AS sub_group_1_name, ig.name AS item_group_name
                FROM ${this.tablename} s2
                LEFT JOIN sub_group_1 s1 ON s1.id = s2.sub_group_1_id
                LEFT JOIN item_groups ig ON ig.id = s1.item_group_id
            `);
            return result.recordset;
        } catch (err) {
            throw new Error('Error fetching sub groups 2: ' + err.message);
        }
    }

    static async getAllDropDown(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(
                `SELECT id, name, sub_group_1_id FROM ${this.tablename} WHERE is_active = 1`
            );
            return result.recordset;
        } catch (err) {
            throw new Error('Error fetching sub group 2 dropdown: ' + err.message);
        }
    }

    static async getBySubGroup1Id(sub_group_1_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('sub_group_1_id', sql.Int, sub_group_1_id)
                .query(`SELECT id, name FROM ${this.tablename} WHERE sub_group_1_id = @sub_group_1_id AND is_active = 1`);
            return result.recordset;
        } catch (err) {
            throw new Error('Error fetching sub group 2 by sub_group_1_id: ' + err.message);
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
            throw new Error('Error fetching sub group 2 by ID: ' + err.message);
        }
    }

    static async create(data, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('name', sql.NVarChar, data.name)
                .input('sub_group_1_id', sql.Int, data.sub_group_1_id ?? null)
                .input('is_active', sql.TinyInt, data.is_active ? 1 : 0)
                .input('created_by', sql.Int, data.created_by)
                .query(`
                    INSERT INTO ${this.tablename} (name, sub_group_1_id, is_active, created_by)
                    VALUES (@name, @sub_group_1_id, @is_active, @created_by);
                    SELECT SCOPE_IDENTITY() AS id
                `);
            return result.recordset[0].id;
        } catch (err) {
            throw new Error('Error creating sub group 2: ' + err.message);
        }
    }

    static async update(id, data, req) {
        try {
            const pool = await getConnection(req);
            await pool.request()
                .input('id', sql.Int, id)
                .input('name', sql.NVarChar, data.name)
                .input('sub_group_1_id', sql.Int, data.sub_group_1_id ?? null)
                .input('is_active', sql.TinyInt, data.is_active ? 1 : 0)
                .input('updated_by', sql.Int, data.updated_by)
                .query(`
                    UPDATE ${this.tablename} SET
                        name = @name,
                        sub_group_1_id = @sub_group_1_id,
                        is_active = @is_active,
                        updated_by = @updated_by
                    WHERE id = @id
                `);
            return true;
        } catch (err) {
            throw new Error('Error updating sub group 2: ' + err.message);
        }
    }

    static async checkDuplicate(data, req) {
        try {
            let query = `SELECT COUNT(*) AS count FROM ${this.tablename} WHERE name = @name AND sub_group_1_id = @sub_group_1_id`;
            if (data.id) query += ` AND id != @id`;

            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, data.id || null)
                .input('name', sql.NVarChar, data.name)
                .input('sub_group_1_id', sql.Int, data.sub_group_1_id ?? null)
                .query(query);
            return result.recordset[0].count;
        } catch (err) {
            throw new Error('Error checking duplicate sub group 2: ' + err.message);
        }
    }

    static async getBySubGroup1IdForSubGroup3(sub_group_1_id, req) {
    try {
        const pool = await getConnection(req);
        const result = await pool.request()
            .input('sub_group_1_id', sql.Int, sub_group_1_id)
            .query(`
                SELECT s2.id, s2.name, s2.sub_group_1_id, s1.item_group_id
                FROM sub_group_2 s2
                LEFT JOIN sub_group_1 s1 ON s1.id = s2.sub_group_1_id
                WHERE s2.sub_group_1_id = @sub_group_1_id AND s2.is_active = 1
                ORDER BY s2.name
            `);
        return result.recordset;
    } catch (err) {
        throw new Error('Error fetching sub group 2 by sub_group_1_id: ' + err.message);
    }
}

}

module.exports = SubGroup2;