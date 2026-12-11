const getConnection = require('../server');
const sql = require('mssql');

class PreInstallCheckCustomerAck {
    static tablename = 'pre_installation_check_customer_ack';

    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`SELECT * FROM ${this.tablename} WHERE is_deleted = 0 OR is_deleted IS NULL`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching customer acknowledgements: ${error.message}`);
        }
    }

    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`
                    SELECT * FROM ${this.tablename} 
                    WHERE id = @id AND (is_deleted = 0 OR is_deleted IS NULL)
                `);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching customer acknowledgement by ID: ${error.message}`);
        }
    }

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
            throw new Error(`Error fetching customer acknowledgement by parent ID: ${error.message}`);
        }
    }

    static async insertOrUpdate(pre_install_check_id, data, userId, req, transaction) {
        try {
            const pool = await getConnection(req);
            
            // Check if acknowledgement exists
            const checkResult = await pool.request()
                .input('parent_id', sql.Int, pre_install_check_id)
                .query(`
                    SELECT id FROM ${this.tablename} 
                    WHERE pre_install_check_id = @parent_id 
                    AND (is_deleted = 0 OR is_deleted IS NULL)
                `);

            let request = transaction ? new sql.Request(transaction) : pool.request();
            
            request
                .input('pre_install_check_id', sql.Int, pre_install_check_id)
                .input('customer_id', sql.Int, data.customer_id || null)
                .input('customer_name', sql.NVarChar, data.customer_name || null)
                .input('acknowledgement', sql.NVarChar, data.acknowledgement || '')
                .input('acknowledged_date', sql.Date, data.acknowledged_date || new Date())
                .input('inspector_engineer_id', sql.Int, data.inspector_engineer_id || null)
                .input('inspector_engineer_name', sql.NVarChar, data.inspector_engineer_name || null)
                .input('signature', sql.NVarChar, data.signature || null)
                .input('remarks', sql.NVarChar, data.remarks || null)
                .input('created_by', sql.Int, userId)
                .input('created_at', sql.DateTime, new Date())
                .input('updated_by', sql.Int, userId)
                .input('updated_at', sql.DateTime, new Date());

            if (checkResult.recordset.length > 0) {
                // Update existing acknowledgement
                const id = checkResult.recordset[0].id;
                await request
                    .input('id', sql.Int, id)
                    .query(`
                        UPDATE ${this.tablename} SET
                            customer_id = @customer_id,
                            customer_name = @customer_name,
                            acknowledgement = @acknowledgement,
                            acknowledged_date = @acknowledged_date,
                            inspector_engineer_id = @inspector_engineer_id,
                            inspector_engineer_name = @inspector_engineer_name,
                            signature = @signature,
                            remarks = @remarks,
                            updated_by = @updated_by,
                            updated_at = @updated_at
                        WHERE id = @id
                    `);
                return id;
            } else {
                // Insert new acknowledgement
                const result = await request.query(`
                    INSERT INTO ${this.tablename} (
                        pre_install_check_id, customer_id, customer_name, acknowledgement,
                        acknowledged_date, inspector_engineer_id, inspector_engineer_name,
                        signature, remarks, created_by, created_at, updated_by, updated_at
                    ) VALUES (
                        @pre_install_check_id, @customer_id, @customer_name, @acknowledgement,
                        @acknowledged_date, @inspector_engineer_id, @inspector_engineer_name,
                        @signature, @remarks, @created_by, @created_at, @updated_by, @updated_at
                    );
                    SELECT SCOPE_IDENTITY() AS id;
                `);
                return result.recordset[0].id;
            }
        } catch (error) {
            console.error('Error inserting/updating customer acknowledgement:', error);
            throw new Error(`Error inserting/updating customer acknowledgement: ${error.message}`);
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
            throw new Error(`Error soft-deleting customer acknowledgement: ${error.message}`);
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
            throw new Error(`Error soft-deleting customer acknowledgement by parent ID: ${error.message}`);
        }
    }
}

module.exports = PreInstallCheckCustomerAck;