const getConnection = require('../server');
const sql = require('mssql');

class AdditionalCharges {
    static tablename = 'service_execution_additional_charges';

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
            throw new Error(`Error fetching additional charges: ${error.message}`);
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
            
            // Calculate total service cost
            const labour_charges = parseFloat(data.labour_charges) || 0;
            const travel_expenses = parseFloat(data.travel_expenses) || 0;
            const other_charges = parseFloat(data.other_charges) || 0;
            const total_service_cost = labour_charges + travel_expenses + other_charges;
            
            request
                .input('service_execution_id', sql.Int, execution_id)
                .input('labour_charges_applicable', sql.NVarChar, data.labour_charges_applicable || 'No')
                .input('labour_charges', sql.Float, labour_charges)
                .input('travel_expenses', sql.Float, travel_expenses)
                .input('other_charges', sql.Float, other_charges)
                .input('total_service_cost', sql.Float, total_service_cost)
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
                            labour_charges_applicable = @labour_charges_applicable,
                            labour_charges = @labour_charges,
                            travel_expenses = @travel_expenses,
                            other_charges = @other_charges,
                            total_service_cost = @total_service_cost,
                            updated_by = @updated_by,
                            updated_at = @updated_at
                        WHERE id = @id
                    `);
                return id;
            } else {
                const result = await request.query(`
                    INSERT INTO ${this.tablename} (
                        service_execution_id, labour_charges_applicable,
                        labour_charges, travel_expenses, other_charges, total_service_cost,
                        created_by, created_at, updated_by, updated_at
                    ) VALUES (
                        @service_execution_id, @labour_charges_applicable,
                        @labour_charges, @travel_expenses, @other_charges, @total_service_cost,
                        @created_by, @created_at, @updated_by, @updated_at
                    );
                    SELECT SCOPE_IDENTITY() AS id;
                `);
                return result.recordset[0].id;
            }
        } catch (error) {
            console.error('Error inserting/updating additional charges:', error);
            throw new Error(`Error inserting/updating additional charges: ${error.message}`);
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
            throw new Error(`Error soft-deleting additional charges: ${error.message}`);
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
            throw new Error(`Error soft-deleting additional charges by parent ID: ${error.message}`);
        }
    }
}

module.exports = AdditionalCharges;