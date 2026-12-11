const getConnection = require('../server');
const sql = require('mssql');

class CorrectiveResolutionDetails {
    static tablename = 'corrective_action_resolution';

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
            throw new Error(`Error fetching resolution details: ${error.message}`);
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
                .input('resolution_summary', sql.NVarChar, data.resolution_summary || null)
                .input('resolution_date', sql.Date, data.resolution_date || null)
                .input('resolution_status', sql.NVarChar, data.resolution_status || 'Pending')
                .input('customer_acceptance', sql.NVarChar, data.customer_acceptance || null)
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
                            resolution_summary = @resolution_summary,
                            resolution_date = @resolution_date,
                            resolution_status = @resolution_status,
                            customer_acceptance = @customer_acceptance,
                            updated_by = @updated_by,
                            updated_at = @updated_at
                        WHERE id = @id
                    `);
                return id;
            } else {
                const result = await request.query(`
                    INSERT INTO ${this.tablename} (
                        corrective_action_id, resolution_summary, resolution_date,
                        resolution_status, customer_acceptance,
                        created_by, created_at, updated_by, updated_at
                    ) VALUES (
                        @corrective_action_id, @resolution_summary, @resolution_date,
                        @resolution_status, @customer_acceptance,
                        @created_by, @created_at, @updated_by, @updated_at
                    );
                    SELECT SCOPE_IDENTITY() AS id;
                `);
                return result.recordset[0].id;
            }
        } catch (error) {
            console.error('Error inserting/updating resolution details:', error);
            throw new Error(`Error inserting/updating resolution details: ${error.message}`);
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
            throw new Error(`Error soft-deleting resolution details: ${error.message}`);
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
            throw new Error(`Error soft-deleting resolution details by parent ID: ${error.message}`);
        }
    }
}

module.exports = CorrectiveResolutionDetails;