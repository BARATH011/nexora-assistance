const getConnection = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');

class PMChecklistItems {
    static tableName = 'pm_checklist_items';

    // Get all checklist items
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT * FROM ${this.tableName}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all checklist items: ${error.message}`);
        }
    }

    // Get a checklist item by ID
    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT * FROM ${this.tableName} WHERE id = @id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching checklist item by ID: ${error.message}`);
        }
    }

    // Get checklist items by Parent ID (checklist_id)
    static async getByParentId(checklist_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('checklist_id', sql.Int, checklist_id)
                .query(`SELECT A.*, B.name AS activity_name FROM ${this.tableName} AS A LEFT JOIN activity AS B ON A.activity_id=B.id WHERE A.checklist_id = @checklist_id`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching checklist items by Parent ID: ${error.message}`);
        }
    }

    // Insert or update multiple checklist items
    static async insertOrUpdateMultiple(checklist_id, items, created_by, req) {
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
                    .input('checklist_id', sql.Int, checklist_id)
                    .input('activity_id', sql.Int, item.activity_id || null)
                    .input('parameter', sql.NVarChar(50), item.parameter || null)
                    .input('method', sql.NVarChar(50), item.method || null)
                    .input('remarks', sql.Text, item.remarks || null)
                    .input('created_by', sql.Int, created_by)
                    .input('created_at', sql.DateTime, new Date())
                    .input('updated_by', sql.Int, created_by)
                    .input('updated_at', sql.DateTime, new Date())
                    .query(`
                        MERGE ${this.tableName} AS target
                        USING (SELECT @checklist_id AS checklist_id, @id AS id) AS source
                        ON (target.checklist_id = source.checklist_id AND target.id = source.id)
                        WHEN MATCHED THEN
                            UPDATE SET
                            activity_id = @activity_id,
                                parameter = @parameter,
                                method = @method,
                                remarks = @remarks,
                                updated_by = @updated_by,
                                updated_at = @updated_at
                        WHEN NOT MATCHED THEN
                            INSERT (checklist_id, activity_id, parameter, method, remarks, created_by, created_at)
                            VALUES (@checklist_id, @activity_id, @parameter, @method, @remarks, @created_by, @created_at);
                    `);
                }
            }

            await transaction.commit();
        } catch (error) {
            throw new Error(`Error inserting or updating checklist items: ${error.message}`);
        }
    }

    // Delete a checklist item by ID
    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            await pool.request()
                .input('id', sql.Int, id)
                .query(`DELETE FROM ${this.tableName} WHERE id = @id`);
        } catch (error) {
            throw new Error(`Error deleting checklist item: ${error.message}`);
        }
    }

    static async getByTypeId(type_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('type_id', sql.Int, type_id)
                .query(`SELECT A.activity_id, B.name AS activity_name FROM ${this.tableName} AS A 
                    LEFT JOIN activity AS B ON A.activity_id=B.id 
                    LEFT JOIN pm_checklist as C ON A.checklist_id = C.id
                    WHERE C.type_id = @type_id`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching checklist items by Parent ID: ${error.message}`);
        }
    }
}

module.exports = PMChecklistItems;
