const getConnection = require('../server');
const sql = require('mssql');

class WorkInProgressScrap {
    static tableName = 'work_inprogress_scrap';

    // Fetch all scrap records
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`SELECT * FROM ${this.tableName}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all scrap records: ${error.message}`);
        }
    }

    // Fetch by ID
    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT * FROM ${this.tableName} WHERE id = @id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching scrap record by ID: ${error.message}`);
        }
    }

    // Fetch scrap by WIP ID
    static async getByWipId(Inprogress_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('Inprogress_id', sql.Int, Inprogress_id)
                .query(`SELECT * FROM ${this.tableName} WHERE Inprogress_id = @Inprogress_id`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching scrap by WIP ID: ${error.message}`);
        }
    }

    // Insert or Update multiple records
    static async insertOrUpdateMultiple(Inprogress_id, records, created_by, req, request = null) {
        let transaction;
        try {
            const poolOrRequest = request || await getConnection(req);
            const pool = request ? request.parent : poolOrRequest;

            transaction = new sql.Transaction(pool);
            await transaction.begin();

            for (const data of records) {
                const checkResult = await new sql.Request(transaction)
                    .input('id', sql.Int, data.id || 0)
                    .query(`SELECT id FROM ${this.tableName} WHERE id = @id`);


                const requestAction = new sql.Request(transaction);
                if (checkResult.recordset.length > 0) {
                    // Update existing
                    await requestAction
                        .input('id', sql.Int, data.id)
                        .input('Inprogress_id', sql.Int, Inprogress_id)
                        .input('item_no', sql.NVarChar(10), data.item_no || null)
                        .input('item_name', sql.NVarChar(sql.MAX), data.item_name || null)
                        .input('quantity', sql.Float, data.quantity || 0)
                        .input('uom_code', sql.Int, data.uom_code || null)
                        .input('warehouse_id', sql.Int, data.warehouse_id || null)
                        .input('remarks', sql.NVarChar(sql.MAX), data.remarks || null)
                        .query(`
                            UPDATE ${this.tableName}
                            SET 
                                Inprogress_id = @Inprogress_id,
                                item_no = @item_no,
                                item_name = @item_name,
                                quantity = @quantity,
                                uom_code = @uom_code,
                                warehouse_id = @warehouse_id,
                                remarks = @remarks
                            WHERE id = @id
                        `);
                } else {
                    // Insert new
                    await requestAction
                        .input('Inprogress_id', sql.Int, Inprogress_id)
                        .input('item_no', sql.NVarChar(10), data.item_no || null)
                        .input('item_name', sql.NVarChar(sql.MAX), data.item_name || null)
                        .input('quantity', sql.Float, data.quantity || 0)
                        .input('uom_code', sql.Int, data.uom_code || null)
                        .input('warehouse_id', sql.Int, data.warehouse_id || null)
                        .input('remarks', sql.NVarChar(sql.MAX), data.remarks || null)
                        .query(`
                            INSERT INTO ${this.tableName} (
                                Inprogress_id, item_no, item_name, quantity, uom_code, warehouse_id, remarks
                            )
                            VALUES (
                                @Inprogress_id, @item_no, @item_name, @quantity, @uom_code, @warehouse_id, @remarks
                            )
                        `);
                }
            }

            await transaction.commit();
        } catch (error) {
            if (transaction) {
                await transaction.rollback();
            }
            throw new Error(`Error inserting/updating WorkInProgressScrap: ${error.message}`);
        }
    }

    // Delete record
    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`DELETE FROM ${this.tableName} WHERE id = @id`);
            return result.rowsAffected[0];
        } catch (error) {
            throw new Error(`Error deleting scrap record: ${error.message}`);
        }
    }
}

module.exports = WorkInProgressScrap;
