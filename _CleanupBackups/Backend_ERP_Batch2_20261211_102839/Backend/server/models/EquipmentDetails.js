const getConnection = require('../server');
const sql = require('mssql');

class EquipmentDetails {
    static tablename = 'service_execution_equipment';

    static async getByParentId(parent_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('parent_id', sql.Int, parent_id)
                .query(`
                    SELECT * FROM ${this.tablename} 
                    WHERE service_execution_id = @parent_id 
                    AND (is_deleted = 0 OR is_deleted IS NULL)
                `);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching equipment details: ${error.message}`);
        }
    }

    static async insertOrUpdate(execution_id, data, userId, req, transaction) {
        try {
            const pool = await getConnection(req);
            
            const checkResult = await pool.request()
                .input('parent_id', sql.Int, execution_id)
                .query(`
                    SELECT id FROM ${this.tablename} 
                    WHERE service_execution_id = @parent_id 
                    AND (is_deleted = 0 OR is_deleted IS NULL)
                `);

            let request = transaction ? new sql.Request(transaction) : pool.request();
            
            request
                .input('service_execution_id', sql.Int, execution_id)
                .input('equipment_type', sql.NVarChar, data.equipment_type || null)
                .input('equipment_model', sql.NVarChar, data.equipment_model || null)
                .input('serial_num', sql.NVarChar, data.serial_num || null)
                .input('warranty_status', sql.NVarChar, data.warranty_status || 'Out of Warranty')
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
                            serial_num = @serial_num,
                            warranty_status = @warranty_status,
                            updated_by = @updated_by,
                            updated_at = @updated_at
                        WHERE id = @id
                    `);
                return id;
            } else {
                const result = await request.query(`
                    INSERT INTO ${this.tablename} (
                        service_execution_id, equipment_type, equipment_model,
                        serial_num, warranty_status,
                        created_by, created_at, updated_by, updated_at
                    ) VALUES (
                        @service_execution_id, @equipment_type, @equipment_model,
                        @serial_num, @warranty_status,
                        @created_by, @created_at, @updated_by, @updated_at
                    );
                    SELECT SCOPE_IDENTITY() AS id;
                `);
                return result.recordset[0].id;
            }
        } catch (error) {
            console.error('Error inserting/updating equipment details:', error);
            throw new Error(`Error inserting/updating equipment details: ${error.message}`);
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
            throw new Error(`Error soft-deleting equipment details: ${error.message}`);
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
                    WHERE service_execution_id = @parent_id
                `);
        } catch (error) {
            throw new Error(`Error soft-deleting equipment details by parent ID: ${error.message}`);
        }
    }
}

module.exports = EquipmentDetails;