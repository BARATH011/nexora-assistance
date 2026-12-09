const getConnection = require('../server');
const sql = require('mssql');

class ResolutionDetails {
    static tablename = 'customer_complaint_resolution';

    static async getByParentId(parent_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('parent_id', sql.Int, parent_id)
                .query(`
                    SELECT * FROM ${this.tablename} 
                    WHERE customer_complaint_id = @parent_id 
                    AND (is_deleted = 0 OR is_deleted IS NULL)
                `);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching resolution details: ${error.message}`);
        }
    }

    static async insertOrUpdate(complaint_id, data, userId, req, transaction) {
        try {
            const pool = await getConnection(req);
            
            const checkResult = await pool.request()
                .input('parent_id', sql.Int, complaint_id)
                .query(`
                    SELECT id FROM ${this.tablename} 
                    WHERE customer_complaint_id = @parent_id 
                    AND (is_deleted = 0 OR is_deleted IS NULL)
                `);

            let request = transaction ? new sql.Request(transaction) : pool.request();
            
            request
                .input('customer_complaint_id', sql.Int, complaint_id)
                .input('assigned_to_id', sql.Int, data.assigned_to_id || null)
                .input('resolution_details', sql.NVarChar, data.resolution_details || null)
                .input('resolution_date', sql.Date, data.resolution_date || null)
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
                            assigned_to_id = @assigned_to_id,
                            resolution_details = @resolution_details,
                            resolution_date = @resolution_date,
                            updated_by = @updated_by,
                            updated_at = @updated_at
                        WHERE id = @id
                    `);
                return id;
            } else {
                const result = await request.query(`
                    INSERT INTO ${this.tablename} (
                        customer_complaint_id, assigned_to_id, resolution_details, resolution_date,
                        created_by, created_at, updated_by, updated_at
                    ) VALUES (
                        @customer_complaint_id, @assigned_to_id, @resolution_details, @resolution_date,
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
                    WHERE customer_complaint_id = @parent_id
                `);
        } catch (error) {
            throw new Error(`Error soft-deleting resolution details by parent ID: ${error.message}`);
        }
    }
}

module.exports = ResolutionDetails;