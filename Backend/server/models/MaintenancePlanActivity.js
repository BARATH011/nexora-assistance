const getConnection = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');

class MaintenancePlanActivity {
    static tablename = 'maintenance_plan_activity';

    // Get all MaintenancePlanItems items
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all MaintenancePlanItems items: ${error.message}`);
        }
    }

    // Get a MaintenancePlanItems item by ID
    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT * FROM ${this.tablename} WHERE id = @id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching MaintenancePlanItems item by ID: ${error.message}`);
        }
    }

    // Get MaintenancePlanItems items by Parent ID (MaintenancePlanItems_id)
    static async getByParentId(parent_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('parent_id', sql.Int, parent_id)
                .query(`SELECT A.*, B.name AS activity_name FROM ${this.tablename} AS A LEFT JOIN activity AS B ON A.activity_id=B.id WHERE A.mplan_id = @parent_id`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching MaintenancePlanItems items by Parent ID: ${error.message}`);
        }
    }

    // Insert or update multiple MaintenancePlanItems items
    static async insertOrUpdateMultiple(mplan_id, items, created_by, req) {
        try {
            const pool = await getConnection(req);
            const transaction = new sql.Transaction(pool);
            await transaction.begin();

            for (const item of items) {
                if(item.activity_id !="" && item.activity_id != null)
                {
                    const request = transaction.request();
                await request
                    .input('id', sql.Int, item.id)
                    .input('mplan_id', sql.Int, mplan_id)
                    .input('activity_id', sql.Int, item.activity_id || null)
                    .input('parameter', sql.NVarChar(50), item.parameter || null)
                    
                    .input('remarks', sql.Text, item.remarks || null)
                    .input('created_by', sql.Int, created_by)
                    .input('created_at', sql.DateTime, new Date())
                    .input('updated_by', sql.Int, created_by)
                    .input('updated_at', sql.DateTime, new Date())
                    .query(`
                        MERGE ${this.tablename} AS target
                        USING (SELECT @mplan_id AS mplan_id, @id AS id) AS source
                        ON (target.mplan_id = source.mplan_id AND target.id = source.id)
                        WHEN MATCHED THEN
                            UPDATE SET
                            activity_id = @activity_id,
                                parameter = @parameter,
                               
                                remarks = @remarks,
                                updated_by = @updated_by,
                                updated_at = @updated_at
                        WHEN NOT MATCHED THEN
                            INSERT (mplan_id, activity_id, parameter,   remarks, created_by, created_at)
                            VALUES (@mplan_id, @activity_id, @parameter,   @remarks, @created_by, @created_at);
                    `);
                }
            }

            await transaction.commit();
        } catch (error) {
            throw new Error(`Error inserting or updating MaintenancePlanItems items: ${error.message}`);
        }
    }

    // Delete a MaintenancePlanItems item by ID
    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            await pool.request()
                .input('id', sql.Int, id)
                .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
        } catch (error) {
            throw new Error(`Error deleting MaintenancePlanItems item: ${error.message}`);
        }
    }
}

module.exports = MaintenancePlanActivity;
