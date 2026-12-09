const getConnection = require('../server');
const sql = require('mssql');

class ProblemDetails {
    static tablename = 'spare_request_problem_details';

    static async getByParentId(parent_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('parent_id', sql.Int, parent_id)
                .query(`
                    SELECT * FROM ${this.tablename} 
                    WHERE spare_request_id = @parent_id 
                    AND (is_deleted = 0 OR is_deleted IS NULL)
                `);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching problem details: ${error.message}`);
        }
    }

    static async insertOrUpdate(request_id, data, userId, req, transaction) {
        try {
            const pool = await getConnection(req);
            
            const checkResult = await pool.request()
                .input('parent_id', sql.Int, request_id)
                .query(`
                    SELECT id FROM ${this.tablename} 
                    WHERE spare_request_id = @parent_id 
                    AND (is_deleted = 0 OR is_deleted IS NULL)
                `);

            let request = transaction ? new sql.Request(transaction) : pool.request();
            
            request
                .input('spare_request_id', sql.Int, request_id)
                .input('equipment_type', sql.NVarChar, data.equipment_type || null)
                .input('equipment_model', sql.NVarChar, data.equipment_model || null)
                .input('warranty_details', sql.NVarChar, data.warranty_details || null)
                .input('problem_description', sql.NVarChar, data.problem_description || null)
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
                            equipment_type = @equipment_type,
                            equipment_model = @equipment_model,
                            warranty_details = @warranty_details,
                            problem_description = @problem_description,
                            updated_by = @updated_by,
                            updated_at = @updated_at
                        WHERE id = @id
                    `);
                return id;
            } else {
                const result = await request.query(`
                    INSERT INTO ${this.tablename} (
                        spare_request_id, equipment_type, equipment_model,
                        warranty_details, problem_description,
                        created_by, created_at, updated_by, updated_at
                    ) VALUES (
                        @spare_request_id, @equipment_type, @equipment_model,
                        @warranty_details, @problem_description,
                        @created_by, @created_at, @updated_by, @updated_at
                    );
                    SELECT SCOPE_IDENTITY() AS id;
                `);
                return result.recordset[0].id;
            }
        } catch (error) {
            console.error('Error inserting/updating problem details:', error);
            throw new Error(`Error inserting/updating problem details: ${error.message}`);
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
            throw new Error(`Error soft-deleting problem details: ${error.message}`);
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
                    WHERE spare_request_id = @parent_id
                `);
        } catch (error) {
            throw new Error(`Error soft-deleting problem details by parent ID: ${error.message}`);
        }
    }
}

module.exports = ProblemDetails;