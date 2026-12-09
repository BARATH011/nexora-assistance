const getConnection = require('../server');
const sql = require('mssql');

class InspectionDetails {
    static tablename = 'pre_installation_check_inspection_details';

    static async getByParentId(parent_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('parent_id', sql.Int, parent_id)
                .query(`
                    SELECT * FROM ${this.tablename} 
                    WHERE pre_install_check_id = @parent_id 
                    AND (is_deleted = 0 OR is_deleted IS NULL)
                `);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching inspection details: ${error.message}`);
        }
    }

    static async insertOrUpdate(check_id, data, userId, req, transaction) {
        try {
            const pool = await getConnection(req);
            
            const checkResult = await pool.request()
                .input('parent_id', sql.Int, check_id)
                .query(`
                    SELECT id FROM ${this.tablename} 
                    WHERE pre_install_check_id = @parent_id 
                    AND (is_deleted = 0 OR is_deleted IS NULL)
                `);

            let request = transaction ? new sql.Request(transaction) : pool.request();
            
            request
                .input('pre_install_check_id', sql.Int, check_id)
                .input('inspector_engineer_name', sql.NVarChar, data.inspector_engineer_name || null)
                .input('inspector_engineer_id', sql.Int, data.inspector_engineer_id || null)
                .input('inspection_completed_date', sql.Date, data.inspection_completed_date || null)
                .input('customer_acknowledgement', sql.Bit, data.customer_acknowledgement || 0)
                .input('remarks', sql.NVarChar, data.remarks || null)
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
                            inspector_engineer_name = @inspector_engineer_name,
                            inspector_engineer_id = @inspector_engineer_id,
                            inspection_completed_date = @inspection_completed_date,
                            customer_acknowledgement = @customer_acknowledgement,
                            remarks = @remarks,
                            updated_by = @updated_by,
                            updated_at = @updated_at
                        WHERE id = @id
                    `);
                return id;
            } else {
                const result = await request.query(`
                    INSERT INTO ${this.tablename} (
                        pre_install_check_id, inspector_engineer_name, inspector_engineer_id,
                        inspection_completed_date, customer_acknowledgement,
                        remarks, created_by, created_at, updated_by, updated_at
                    ) VALUES (
                        @pre_install_check_id, @inspector_engineer_name, @inspector_engineer_id,
                        @inspection_completed_date, @customer_acknowledgement,
                        @remarks, @created_by, @created_at, @updated_by, @updated_at
                    );
                    SELECT SCOPE_IDENTITY() AS id;
                `);
                return result.recordset[0].id;
            }
        } catch (error) {
            console.error('Error inserting/updating inspection details:', error);
            throw new Error(`Error inserting/updating inspection details: ${error.message}`);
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
            throw new Error(`Error soft-deleting inspection details: ${error.message}`);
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
                    WHERE pre_install_check_id = @parent_id
                `);
        } catch (error) {
            throw new Error(`Error soft-deleting inspection details by parent ID: ${error.message}`);
        }
    }
}

module.exports = InspectionDetails;