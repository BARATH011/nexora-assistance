const getConnection = require('../server'); // Adjust the path as necessary
const sql = require('mssql');

class WarehousesAccounting {
    static tablename = 'warehouses_accounting';
    // constructor() {
    //     this.tablename = 'item_groups_accounting';
    // }

    static async create(data, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('warehouse_id', sql.Int, data.warehouse_id)
                .input('account_id', sql.Int, data.account_id)
                .input('ca_account_id', sql.Int, data.ca_account_id)
                .input('created_by', sql.Int, data.created_by)
                .input('created_at', sql.DateTime, data.created_at || new Date())
                .input('updated_by', sql.Int, data.updated_by)
                .input('updated_at', sql.DateTime, data.updated_at || new Date())
                .query(`
                    INSERT INTO ${this.tablename} (
                        warehouse_id, account_id, ca_account_id, created_by, created_at, updated_by, updated_at
                    ) VALUES (
                        @warehouse_id, @account_id, @ca_account_id, @created_by, @created_at, @updated_by, @updated_at
                    ); SELECT SCOPE_IDENTITY() AS id;
                `);
            return result.recordset[0].id;
        } catch (error) {
            throw new Error(`Error creating item group accounting: ${error.message}`);
        }
    }

    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching item group accountings: ${error.message}`);
        }
    }

    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT * FROM ${this.tablename} WHERE id = @id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching item group accounting by ID: ${error.message}`);
        }
    }

    static async getByGroupId(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`select 
                B.id, A.name, B.account_id, B.ca_account_id, c.account_no, c.account_name from 
                accounting AS A LEFT JOIN 
                warehouses_accounting AS B ON A.id=B.account_id LEFT JOIN 
                chart_accounts AS C ON B.ca_account_id=c.id 
                where 
                B.warehouse_id = @id`);
                
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching item group accounting by ID: ${error.message}`);
        }
    }

    static async update(id, data, req) {
        try {
            const pool = await getConnection(req);
            await pool.request()
                .input('id', sql.Int, id)
                .input('warehouse_id', sql.Int, data.warehouse_id)
                .input('account_id', sql.Int, data.account_id)
                .input('ca_account_id', sql.Int, data.ca_account_id)
                .input('created_by', sql.Int, data.created_by)
                .input('created_at', sql.DateTime, data.created_at)
                .input('updated_by', sql.Int, data.updated_by)
                .input('updated_at', sql.DateTime, data.updated_at || new Date())
                .query(`
                    UPDATE ${this.tablename} SET
                        warehouse_id = @warehouse_id,
                        account_id = @account_id,
                        ca_account_id = @ca_account_id,
                        created_by = @created_by,
                        created_at = @created_at,
                        updated_by = @updated_by,
                        updated_at = @updated_at
                    WHERE id = @id
                `);
        } catch (error) {
            throw new Error(`Error updating item group accounting: ${error.message}`);
        }
    }

    static async insertMultiple(warehouse_id, quotationItems, userId, req) {
        const pool = await getConnection(req);
        const transaction = new sql.Transaction(pool);

        try {
            await transaction.begin();

            for (const data of quotationItems) {
                if (data.account_id) {
                    const request = new sql.Request(transaction);
                    
                    const checkResult = await request
                        .input('id', sql.Int, data.id)
                        .query(`SELECT id FROM ${this.tablename} WHERE id = @id`);

                    const commonInputs = request
                        .input('warehouse_id', sql.Int, warehouse_id)
                        .input('account_id', sql.Int, data.account_id)
                        .input('ca_account_id', sql.Int, data.ca_account_id || null)
                        .input('created_by', sql.Int, userId)
                        .input('updated_by', sql.Int, userId)
                        .input('updated_at', sql.DateTime, data.updated_at || new Date());

                    if (checkResult.recordset.length > 0) {
                        await commonInputs.query(`
                            UPDATE ${this.tablename} SET
                                warehouse_id = @warehouse_id,
                                account_id = @account_id,
                                ca_account_id = @ca_account_id,
                                updated_by = @updated_by,
                                updated_at = @updated_at
                            WHERE id = @id
                        `);
                    } else {
                        await commonInputs.query(`
                            INSERT INTO ${this.tablename} (
                                warehouse_id, account_id, ca_account_id, created_by
                                ) VALUES (
                                @warehouse_id, @account_id, @ca_account_id, @created_by
                            )
                        `);
                    }
                }
            }

            await transaction.commit();
            return true;
        } catch (err) {
            await transaction.rollback();
            console.error('Error creating item group accounting:', err);
            throw new Error('Error creating item group accounting');
        }
    }

    static async deleteByWarehouseId(warehouse_id, req) {
        try {
            const pool = await getConnection(req);
            await pool.request()
                .input('warehouse_id', sql.Int, warehouse_id)
                .query(`DELETE FROM ${this.tablename} WHERE warehouse_id = @warehouse_id`);
            return true;
        } catch (error) {
            throw new Error(`Error deleting warehouse accounting by warehouse ID: ${error.message}`);
        }
    }

    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            await pool.request()
                .input('id', sql.Int, id)
                .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
        } catch (error) {
            throw new Error(`Error deleting item group accounting: ${error.message}`);
        }
    }
}

module.exports = WarehousesAccounting;
