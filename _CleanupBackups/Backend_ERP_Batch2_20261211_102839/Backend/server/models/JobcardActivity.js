const getConnection = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');

class JobcardActivity {
    static tablename = 'jobcard_activity';

    // Get all JobcardActivity items
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all JobcardActivity items: ${error.message}`);
        }
    }

    // Get a JobcardActivity item by ID
    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT * FROM ${this.tablename} WHERE id = @id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching JobcardActivity item by ID: ${error.message}`);
        }
    }

    // Get JobcardActivity items by Parent ID (JobcardActivity_id)
    static async getByParentId(parent_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('parent_id', sql.Int, parent_id)
                .query(`SELECT A.[id]
      ,A.[jobcard_id]
      ,A.[activity_id]
      ,A.[work_description]
      ,FORMAT(A.start_time, 'yyyy-MM-dd hh:mm:ss') as [start_time]
      ,FORMAT(A.end_time, 'yyyy-MM-dd hh:mm:ss') as [end_time]
      ,A.[status]
      ,A.[remarks], B.name AS activity_name FROM ${this.tablename} AS A LEFT JOIN activity AS B ON A.activity_id=B.id WHERE A.jobcard_id = @parent_id`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching JobcardActivity items by Parent ID: ${error.message}`);
        }
    }

    // Insert or update multiple JobcardActivity items
    static async insertOrUpdateMultiple(jobcard_id, items, created_by, req) {
        try {
            const pool = await getConnection(req);
            const transaction = new sql.Transaction(pool);
            await transaction.begin();

            for (const item of items) {
                if (item.activity_id != "" && item.activity_id != null) {
                    const request = transaction.request();
                    await request
                        .input('id', sql.Int, item.id)
                        .input('jobcard_id', sql.Int, jobcard_id)
                        .input('activity_id', sql.Int, item.activity_id || null)
                        .input('work_description', sql.NVarChar, item.work_description || null)
                        .input('start_time', sql.DateTime, item.start_time || null)
                        .input('end_time', sql.DateTime, item.end_time || null)
                        .input('status', sql.NVarChar, item.status || null)
                        .input('remarks', sql.Text, item.remarks || null)
                        .input('created_by', sql.Int, created_by)
                        .input('created_at', sql.DateTime, new Date())
                        .input('updated_by', sql.Int, created_by)
                        .input('updated_at', sql.DateTime, new Date())
                        .query(`
                        MERGE ${this.tablename} AS target
                        USING (SELECT @jobcard_id AS jobcard_id, @id AS id) AS source
                        ON (target.jobcard_id = source.jobcard_id AND target.id = source.id)
                        WHEN MATCHED THEN
                            UPDATE SET
                                activity_id = @activity_id,
                                 start_time = @start_time,
                                end_time = @end_time,
                                status = @status,
                                work_description = @work_description,
                                remarks = @remarks,
                                updated_by = @updated_by,
                                updated_at = @updated_at
                        WHEN NOT MATCHED THEN
                            INSERT (jobcard_id, activity_id, work_description, start_time, end_time, status,  remarks, created_by, created_at)
                            VALUES (@jobcard_id, @activity_id, @work_description, @start_time, @end_time, @status,  @remarks, @created_by, @created_at);
                    `);
                }
            }

            await transaction.commit();
        } catch (error) {
            throw new Error(`Error inserting or updating JobcardActivity items: ${error.message}`);
        }
    }

    // Delete a JobcardActivity item by ID
    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            await pool.request()
                .input('id', sql.Int, id)
                .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
        } catch (error) {
            throw new Error(`Error deleting JobcardActivity item: ${error.message}`);
        }
    }
}

module.exports = JobcardActivity;
