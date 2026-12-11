const getConnection = require('../server');
const sql = require('mssql');

class AssignmentDetails {
    static tablename = 'corrective_action_assignment';

    static async getByParentId(parent_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('parent_id', sql.Int, parent_id)
                .query(`
                    SELECT * FROM ${this.tablename} 
                    WHERE corrective_action_id = @parent_id 
                    AND (is_deleted = 0 OR is_deleted IS NULL)
                `);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching assignment details: ${error.message}`);
        }
    }

    static async insertOrUpdate(action_id, data, userId, req, transaction) {
        try {
            const pool = await getConnection(req);
            
            const checkResult = await pool.request()
                .input('parent_id', sql.Int, action_id)
                .query(`
                    SELECT id FROM ${this.tablename} 
                    WHERE corrective_action_id = @parent_id 
                    AND (is_deleted = 0 OR is_deleted IS NULL)
                `);

            let request = transaction ? new sql.Request(transaction) : pool.request();
            
            request
                .input('corrective_action_id', sql.Int, action_id)
                .input('assigned_department', sql.NVarChar, data.assigned_department || null)
                .input('assigned_to_id', sql.Int, data.assigned_to_id || null)
                .input('action_taken_remarks', sql.NVarChar, data.action_taken_remarks || null)
                .input('followup_date', sql.Date, data.followup_date || null)
                .input('created_by', sql.Int, userId)
                .input('created_at', sql.DateTime, new Date())
                .input('updated_by', sql.Int, userId)
                .input('updated_at', sql.DateTime, new Date());

            if (checkResult.recordset.length > 0) {
                const id = checkResult.recordset[0].id;
                await request
                    .input('id', sql.Int, id)
                    .query(`
                        UPDATE ${this.tablename} SET
                            assigned_department = @assigned_department,
                            assigned_to_id = @assigned_to_id,
                            action_taken_remarks = @action_taken_remarks,
                            followup_date = @followup_date,
                            updated_by = @updated_by,
                            updated_at = @updated_at
                        WHERE id = @id
                    `);
                return id;
            } else {
                const result = await request.query(`
                    INSERT INTO ${this.tablename} (
                        corrective_action_id, assigned_department, assigned_to_id,
                        action_taken_remarks, followup_date,
                        created_by, created_at, updated_by, updated_at
                    ) VALUES (
                        @corrective_action_id, @assigned_department, @assigned_to_id,
                        @action_taken_remarks, @followup_date,
                        @created_by, @created_at, @updated_by, @updated_at
                    );
                    SELECT SCOPE_IDENTITY() AS id;
                `);
                return result.recordset[0].id;
            }
        } catch (error) {
            console.error('Error inserting/updating assignment details:', error);
            throw new Error(`Error inserting/updating assignment details: ${error.message}`);
        }
    }

    static async delete(id, req, transaction = null) {
        try {
            const pool = await getConnection(req);
            const request = transaction ? transaction.request() : pool.request();

            await request
                .input('id', sql.Int, id)
                .query(`
                    UPDATE ${this.tablename} 
                    SET is_deleted = 1 
                    WHERE id = @id
                `);
        } catch (error) {
            throw new Error(`Error soft-deleting assignment details: ${error.message}`);
        }
    }

    static async deleteByParentId(parent_id, req, transaction = null) {
        try {
            const pool = await getConnection(req);
            const request = transaction ? transaction.request() : pool.request();

            await request
                .input('parent_id', sql.Int, parent_id)
                .query(`
                    UPDATE ${this.tablename} 
                    SET is_deleted = 1 
                    WHERE corrective_action_id = @parent_id
                `);
        } catch (error) {
            throw new Error(`Error soft-deleting assignment details by parent ID: ${error.message}`);
        }
    }
}

module.exports = AssignmentDetails;