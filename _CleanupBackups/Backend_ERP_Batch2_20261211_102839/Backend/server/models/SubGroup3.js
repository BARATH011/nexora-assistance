// SubGroup3.js
const getConnection = require('../server');
const sql = require('mssql');

class SubGroup3 {
    static tablename = 'sub_group_3';

    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`
                SELECT 
                    s3.*, 
                    s2.name AS sub_group_2_name,
                    s1.name AS sub_group_1_name,
                    ig.name AS item_group_name,
                    s2.sub_group_1_id,
                    s1.item_group_id
                FROM ${this.tablename} s3
                LEFT JOIN sub_group_2 s2 ON s2.id = s3.sub_group_2_id
                LEFT JOIN sub_group_1 s1 ON s1.id = s2.sub_group_1_id
                LEFT JOIN item_groups ig ON ig.id = s1.item_group_id
                ORDER BY s3.id DESC
            `);
            return result.recordset;
        } catch (err) {
            throw new Error('Error fetching sub groups 3: ' + err.message);
        }
    }

    static async getAllDropDown(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(
                `SELECT id, name, sub_group_2_id FROM ${this.tablename} WHERE is_active = 1 ORDER BY name`
            );
            return result.recordset;
        } catch (err) {
            throw new Error('Error fetching sub group 3 dropdown: ' + err.message);
        }
    }

    static async getBySubGroup2Id(sub_group_2_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('sub_group_2_id', sql.Int, sub_group_2_id)
                .query(`
                    SELECT id, name 
                    FROM ${this.tablename} 
                    WHERE sub_group_2_id = @sub_group_2_id AND is_active = 1 
                    ORDER BY name
                `);
            return result.recordset;
        } catch (err) {
            throw new Error('Error fetching sub group 3 by sub_group_2_id: ' + err.message);
        }
    }

    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`
                    SELECT 
                        s3.*, 
                        s2.sub_group_1_id,
                        s1.item_group_id
                    FROM ${this.tablename} s3
                    LEFT JOIN sub_group_2 s2 ON s2.id = s3.sub_group_2_id
                    LEFT JOIN sub_group_1 s1 ON s1.id = s2.sub_group_1_id
                    WHERE s3.id = @id
                `);
            return result.recordset[0];
        } catch (err) {
            throw new Error('Error fetching sub group 3 by ID: ' + err.message);
        }
    }

    static async create(data, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('name', sql.NVarChar, data.name)
                .input('sub_group_2_id', sql.Int, data.sub_group_2_id ?? null)
                .input('is_active', sql.TinyInt, data.is_active ? 1 : 0)
                .input('created_by', sql.Int, data.created_by)
                .query(`
                    INSERT INTO ${this.tablename} (name, sub_group_2_id, is_active, created_by, created_at)
                    VALUES (@name, @sub_group_2_id, @is_active, @created_by, GETDATE());
                    SELECT SCOPE_IDENTITY() AS id
                `);
            return result.recordset[0].id;
        } catch (err) {
            throw new Error('Error creating sub group 3: ' + err.message);
        }
    }

    static async update(id, data, req) {
        try {
            const pool = await getConnection(req);
            await pool.request()
                .input('id', sql.Int, id)
                .input('name', sql.NVarChar, data.name)
                .input('sub_group_2_id', sql.Int, data.sub_group_2_id ?? null)
                .input('is_active', sql.TinyInt, data.is_active ? 1 : 0)
                .input('updated_by', sql.Int, data.updated_by)
                .query(`
                    UPDATE ${this.tablename} SET
                        name = @name,
                        sub_group_2_id = @sub_group_2_id,
                        is_active = @is_active,
                        updated_by = @updated_by,
                        updated_at = GETDATE()
                    WHERE id = @id
                `);
            return true;
        } catch (err) {
            throw new Error('Error updating sub group 3: ' + err.message);
        }
    }

    static async checkDuplicate(data, req) {
        try {
            let query = `SELECT COUNT(*) AS count FROM ${this.tablename} WHERE name = @name AND sub_group_2_id = @sub_group_2_id`;
            if (data.id) query += ` AND id != @id`;

            const pool = await getConnection(req);
            const request = pool.request()
                .input('name', sql.NVarChar, data.name)
                .input('sub_group_2_id', sql.Int, data.sub_group_2_id ?? null);
            
            if (data.id) {
                request.input('id', sql.Int, data.id);
            }
            
            const result = await request.query(query);
            return result.recordset[0].count > 0;
        } catch (err) {
            throw new Error('Error checking duplicate sub group 3: ' + err.message);
        }
    }

    // Optional: Method to delete (soft delete by setting is_active = 0)
    static async softDelete(id, userId, req) {
        try {
            const pool = await getConnection(req);
            await pool.request()
                .input('id', sql.Int, id)
                .input('updated_by', sql.Int, userId)
                .query(`
                    UPDATE ${this.tablename} SET 
                        is_active = 0, 
                        updated_by = @updated_by, 
                        updated_at = GETDATE() 
                    WHERE id = @id
                `);
            return true;
        } catch (err) {
            throw new Error('Error deleting sub group 3: ' + err.message);
        }
    }

    // Optional: Method to permanently delete
    static async hardDelete(id, req) {
        try {
            const pool = await getConnection(req);
            await pool.request()
                .input('id', sql.Int, id)
                .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
            return true;
        } catch (err) {
            throw new Error('Error permanently deleting sub group 3: ' + err.message);
        }
    }
}

module.exports = SubGroup3;