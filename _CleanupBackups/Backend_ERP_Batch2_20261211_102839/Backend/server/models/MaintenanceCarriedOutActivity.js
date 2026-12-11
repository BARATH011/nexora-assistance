const getConnection = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');

class MaintenanceCarriedOutActivity {
    static tablename = 'maintenance_carriedout_activity';

    // Get all MaintenanceCarriedOutActivity items
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all MaintenanceCarriedOutActivity items: ${error.message}`);
        }
    }

    // Get a MaintenanceCarriedOutActivity item by ID
    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT * FROM ${this.tablename} WHERE id = @id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching MaintenanceCarriedOutActivity item by ID: ${error.message}`);
        }
    }

    // Get MaintenanceCarriedOutActivity items by Parent ID (MaintenanceCarriedOutActivity_id)
    static async getByParentId(parent_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('parent_id', sql.Int, parent_id)
                .query(`SELECT A.*, B.name AS activity_name FROM ${this.tablename} AS A LEFT JOIN activity AS B ON A.activity_id=B.id WHERE A.mcarriedout_id = @parent_id`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching MaintenanceCarriedOutActivity items by Parent ID: ${error.message}`);
        }
    }

    // Insert or update multiple MaintenanceCarriedOutActivity items
    static async insertOrUpdateMultiple(mcarriedout_id, items, created_by, req) {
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
                    .input('mcarriedout_id', sql.Int, mcarriedout_id)
                    .input('activity_id', sql.Int, item.activity_id || null)
                    .input('work_description', sql.NVarChar, item.work_description || null)
                    .input('service_changed', sql.Bit, item.service_changed || null)
                    .input('satisfactory', sql.Bit, item.satisfactory || null)
                    .input('status', sql.NVarChar, item.status || null)
                    .input('remarks', sql.Text, item.remarks || null)
                    .input('created_by', sql.Int, created_by)
                    .input('created_at', sql.DateTime, new Date())
                    .input('updated_by', sql.Int, created_by)
                    .input('updated_at', sql.DateTime, new Date())
                    // USING (SELECT @mcarriedout_id AS mcarriedout_id, @id AS id) AS source
                    //     ON (target.mcarriedout_id = source.mcarriedout_id AND target.id = source.id)
                    .query(`
                        MERGE ${this.tablename} AS target
                         USING (SELECT @id AS id) AS source
                          ON target.id = source.id
                        
                        WHEN MATCHED THEN
                            UPDATE SET
                                activity_id = @activity_id,
                                work_description = @work_description,
                                 service_changed = @service_changed,
                                satisfactory = @satisfactory,
                                status = @status,
                               
                                remarks = @remarks,
                                updated_by = @updated_by,
                                updated_at = @updated_at
                        WHEN NOT MATCHED THEN
                            INSERT (mcarriedout_id, activity_id, work_description, service_changed, satisfactory, status,  remarks, created_by, created_at)
                            VALUES (@mcarriedout_id, @activity_id, @work_description, @service_changed, @satisfactory, @status,  @remarks, @created_by, @created_at);
                    `);
                }
            }

            await transaction.commit();
        } catch (error) {
            throw new Error(`Error inserting or updating MaintenanceCarriedOutActivity items: ${error.message}`);
        }
    }

    // Delete a MaintenanceCarriedOutActivity item by ID
    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            await pool.request()
                .input('id', sql.Int, id)
                .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
        } catch (error) {
            throw new Error(`Error deleting MaintenanceCarriedOutActivity item: ${error.message}`);
        }
    }
}

module.exports = MaintenanceCarriedOutActivity;
