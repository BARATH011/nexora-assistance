const getConnection = require('../server');
const sql = require('mssql');

class WorkInProgressByproduct {
    static tableName = 'work_inprogress_byproduct';

    // Fetch all byproducts
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`SELECT * FROM ${this.tableName}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all byproducts: ${error.message}`);
        }
    }

    // Fetch a record by ID
    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT * FROM ${this.tableName} WHERE id = @id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching byproduct by ID: ${error.message}`);
        }
    }

    // Fetch by WIP ID
    static async getByWipId(Inprogress_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('Inprogress_id', sql.Int, Inprogress_id)
                .query(`SELECT * FROM ${this.tableName} WHERE Inprogress_id = @Inprogress_id`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching byproducts by WIP ID: ${error.message}`);
        }
    }

    // Insert or Update multiple records
    static async insertOrUpdateMultiple(Inprogress_id, records, created_by, req, request = null) {
        let transaction;
        try {
            const poolOrRequest = request || await getConnection(req);
            const pool = request? request.parent : poolOrRequest;

            transaction = new sql.Transaction(pool);
            await transaction.begin();

            for (const data of records) {
                const checkRequest = new sql.Request(transaction);
                const checkResult = await checkRequest
                    .input('id', sql.Int, data.id || 0)
                    .query(`SELECT id FROM ${this.tableName} WHERE id = @id`);

                const operationRequest = new sql.Request(transaction);

                if (checkResult.recordset.length > 0) {
                    // Update existing record
                    await operationRequest
                        .input('id', sql.Int, data.id)
                        .input('Inprogress_id', sql.Int, Inprogress_id)
                        .input('item_no', sql.NVarChar, data.item_no || null)
                        .input('item_name', sql.NVarChar, data.item_name || null)
                        .input('quantity', sql.Float, data.quantity || 0)
                        .input('uom_code', sql.Int, data.uom_code || null)
                        .input('remarks', sql.NVarChar, data.remarks || null)
                        .input('updated_by', sql.Int, created_by)
                        .input('updated_at', sql.DateTime, new Date())
                        .query(`
                        UPDATE ${this.tableName}
                        SET 
                            Inprogress_id = @Inprogress_id,
                            item_no = @item_no,
                            item_name = @item_name,
                            quantity = @quantity,
                            uom_code = @uom_code,
                            remarks = @remarks,
                            updated_by = @updated_by,
                            updated_at = @updated_at
                        WHERE id = @id
                    `);
                } else {
                    // Insert new record
                    await operationRequest
                        .input('Inprogress_id', sql.Int, Inprogress_id)
                        .input('item_no', sql.NVarChar, data.item_no || null)
                        .input('item_name', sql.NVarChar, data.item_name || null)
                        .input('quantity', sql.Float, data.quantity || 0)
                        .input('uom_code', sql.Int, data.uom_code || null)
                        .input('remarks', sql.NVarChar, data.remarks || null)
                        .input('created_by', sql.Int, created_by)
                        .input('created_at', sql.DateTime, new Date())
                        .query(`
                        INSERT INTO ${this.tableName} (
                            Inprogress_id, item_no, item_name, quantity, uom_code, remarks, created_by, created_at
                        )
                        VALUES (
                            @Inprogress_id, @item_no, @item_name, @quantity, @uom_code, @remarks, @created_by, @created_at
                        )
                    `);
                }
            }

            await transaction.commit();
        } catch (error) {
            if (transaction) {
                await transaction.rollback();
            }
            throw new Error(`Error inserting/updating WorkInProgressByproduct: ${error.message}`);
        }
    }

    // Delete a record
    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`DELETE FROM ${this.tableName} WHERE id = @id`);
            return result.rowsAffected[0];
        } catch (error) {
            throw new Error(`Error deleting byproduct: ${error.message}`);
        }
    }
}

module.exports = WorkInProgressByproduct;
