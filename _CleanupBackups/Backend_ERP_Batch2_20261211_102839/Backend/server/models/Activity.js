const getConnection = require('../server');
const sql = require('mssql');


class Activity {
    static tableName = 'activity';

    // Fetch all activities
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`SELECT * FROM ${this.tableName}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all activities: ${error.message}`);
        }
    }

    // Fetch an activity by ID
    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT * FROM ${this.tableName} WHERE id = @id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching activity by ID: ${error.message}`);
        }
    }

    // Insert or Update  activities
    static async insertOrUpdate(activity, createdBy, req) {
        try {
            const pool = await getConnection(req);
            const transaction = new sql.Transaction(pool);
            await transaction.begin();


            const request = transaction.request();
            await request
                .input('id', sql.Int, activity.id || null)
                .input('category_id', sql.Int, activity.category_id || null)
                .input('name', sql.VarChar(sql.MAX), activity.name)
                .input('cost_center1', sql.Int, activity.cost_center1 || null)
                .input('cost_center2', sql.Int, activity.cost_center2 || null)
                .input('cost_center3', sql.Int, activity.cost_center3 || null)
                .input('cost1', sql.Float, activity.cost1 || null)
                .input('cost2', sql.Float, activity.cost2 || null)
                .input('cost3', sql.Float, activity.cost3 || null)
                .input('remarks', sql.Text, activity.remarks || null)
                .input('is_active', sql.TinyInt, activity.is_active)
                .input('created_by', sql.Int, createdBy)
                .input('created_at', sql.DateTime, new Date())
                .query(`
                        MERGE ${this.tableName} AS target
                        USING (SELECT @id AS id) AS source
                        ON target.id = source.id
                        WHEN MATCHED THEN
                            UPDATE SET 
                                category_id = @category_id,
                                name = @name,
                                cost_center1 = @cost_center1,
                                cost_center2 = @cost_center2,
                                cost_center3 = @cost_center3,
                                cost1 = @cost1,
                                cost2 = @cost2,
                                cost3 = @cost3,
                                remarks = @remarks,
                                is_active = @is_active,
                                updated_by = @created_by,
                                updated_at = @created_at
                        WHEN NOT MATCHED THEN
                            INSERT (
                                category_id, name, cost_center1, cost_center2, cost_center3, cost1, cost2, cost3, remarks, is_active, created_by, created_at
                            ) VALUES (
                                @category_id, @name, @cost_center1, @cost_center2, @cost_center3, @cost1, @cost2, @cost3, @remarks, @is_active, @created_by, @created_at
                            );
                    `);


            await transaction.commit();
        } catch (error) {
            throw new Error(`Error inserting/updating activities: ${error.message}`);
        }
    }

    // Delete an activity by ID
    static async delete(id, req) {
        try {
            const pool = await getConnection(req, req);
            await pool.request()
                .input('id', sql.Int, id)
                .query(`DELETE FROM ${this.tableName} WHERE id = @id`);
        } catch (error) {
            throw new Error(`Error deleting activity: ${error.message}`);
        }
    }

    static async checkDuplicate(data) {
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

module.exports = Activity;
