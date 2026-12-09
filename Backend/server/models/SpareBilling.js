const getConnection = require('../server');
const sql = require('mssql');

class SpareBilling {
    static tablename = 'service_contract_spare_billing';

    static async getByParentId(parent_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('parent_id', sql.Int, parent_id)
                .query(`
                    SELECT * FROM ${this.tablename} 
                    WHERE service_contract_id = @parent_id 
                    AND (is_deleted = 0 OR is_deleted IS NULL)
                `);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching spare billing: ${error.message}`);
        }
    }

    static async insertOrUpdate(contract_id, data, userId, req, transaction) {
        try {
            const pool = await getConnection(req);
            
            const checkResult = await pool.request()
                .input('parent_id', sql.Int, contract_id)
                .query(`
                    SELECT id FROM ${this.tablename} 
                    WHERE service_contract_id = @parent_id 
                    AND (is_deleted = 0 OR is_deleted IS NULL)
                `);

            let request = transaction ? new sql.Request(transaction) : pool.request();
            
            request
                .input('service_contract_id', sql.Int, contract_id)
                .input('spares_included', sql.NVarChar, data.spares_included || 'No')
                .input('spares_discount_percentage', sql.Float, data.spares_discount_percentage || 0)
                .input('consumables_included', sql.NVarChar, data.consumables_included || 'No')
                .input('labour_charges_included', sql.NVarChar, data.labour_charges_included || 'No')
                .input('travel_charges_included', sql.NVarChar, data.travel_charges_included || 'No')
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
                            spares_included = @spares_included,
                            spares_discount_percentage = @spares_discount_percentage,
                            consumables_included = @consumables_included,
                            labour_charges_included = @labour_charges_included,
                            travel_charges_included = @travel_charges_included,
                            updated_by = @updated_by,
                            updated_at = @updated_at
                        WHERE id = @id
                    `);
                return id;
            } else {
                const result = await request.query(`
                    INSERT INTO ${this.tablename} (
                        service_contract_id, spares_included, spares_discount_percentage,
                        consumables_included, labour_charges_included, travel_charges_included,
                        created_by, created_at, updated_by, updated_at
                    ) VALUES (
                        @service_contract_id, @spares_included, @spares_discount_percentage,
                        @consumables_included, @labour_charges_included, @travel_charges_included,
                        @created_by, @created_at, @updated_by, @updated_at
                    );
                    SELECT SCOPE_IDENTITY() AS id;
                `);
                return result.recordset[0].id;
            }
        } catch (error) {
            console.error('Error inserting/updating spare billing:', error);
            throw new Error(`Error inserting/updating spare billing: ${error.message}`);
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
            throw new Error(`Error soft-deleting spare billing: ${error.message}`);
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
                    WHERE service_contract_id = @parent_id
                `);
        } catch (error) {
            throw new Error(`Error soft-deleting spare billing by parent ID: ${error.message}`);
        }
    }
}

module.exports = SpareBilling;