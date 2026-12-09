const getConnection = require('../server');
const sql = require('mssql');

class StockOpeningItems {
    static tablename = 'stock_opening_items';

    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
            return result.recordset;
        } catch (err) {
            console.error('Error fetching stock opening items:', err);
            throw new Error('Error fetching stock opening items');
        }
    }

    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT * FROM ${this.tablename} WHERE id = @id`);
            return result.recordset[0];
        } catch (err) {
            console.error('Error fetching stock opening item by ID:', err);
            throw new Error('Error fetching stock opening item by ID');
        }
    }

    static async getByParentId(id, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT 
                      A.*,
					B.item_no,
                    B.name as item_description,
					C.warehouse_code,
                    C.warehouse_name,
                    D.account_no,
                    D.account_name
                FROM ${this.tablename} as A 
                LEFT JOIN items AS B ON A.item_id = B.id
                LEFT JOIN warehouses AS C ON A.warehouse_id = C.id
                LEFT JOIN chart_accounts AS D ON A.account_id = D.id
                WHERE stock_opening_id = @id`);

            return result.recordset;
        } catch (err) {
            console.error('Error fetching stock opening items by parent ID:', err);
            throw new Error('Error fetching stock opening items by parent ID');
        }
    }

    static async create(data, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('stock_opening_id', sql.Int, data.stock_opening_id)
                .input('item_id', sql.Int, data.item_id)
                .input('item_no', sql.NVarChar, data.item_no)
                .input('warehouse_id', sql.Int, data.warehouse_id)
                .input('opening_balance', sql.Float, data.opening_balance)
                .input('unit_price', sql.Float, data.unit_price)
                .input('total', sql.Float, data.total)
                .input('account_id', sql.Int, data.account_id)
                .input('created_by', sql.Int, data.created_by)
                .query(`
                    INSERT INTO ${this.tablename} (
                        stock_opening_id, item_id, item_no, warehouse_id, opening_balance, 
                        unit_price, total, account_id, created_by
                    ) VALUES (
                        @stock_opening_id, @item_id, @item_no, @warehouse_id, @opening_balance, 
                        @unit_price, @total, @account_id, @created_by
                    )
                `);
            return result.recordset;
        } catch (err) {
            console.error('Error creating stock opening item:', err);
            throw new Error('Error creating stock opening item');
        }
    }

    static async update(id, data, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                .input('stock_opening_id', sql.Int, data.stock_opening_id)
                .input('item_id', sql.Int, data.item_id)
                .input('item_no', sql.NVarChar, data.item_no)
                .input('warehouse_id', sql.Int, data.warehouse_id)
                .input('opening_balance', sql.Float, data.opening_balance)
                .input('unit_price', sql.Float, data.unit_price)
                .input('total', sql.Float, data.total)
                .input('account_id', sql.Int, data.account_id)
                .input('updated_by', sql.Int, data.updated_by)
                .query(`
                    UPDATE ${this.tablename} SET
                        stock_opening_id = @stock_opening_id,
                        item_id = @item_id,
                        item_no = @item_no,
                        warehouse_id = @warehouse_id,
                        opening_balance = @opening_balance,
                        unit_price = @unit_price,
                        total = @total,
                        account_id = @account_id,
                        updated_by = @updated_by,
                        updated_at = GETDATE()
                    WHERE id = @id
                `);
            return result.recordset;
        } catch (err) {
            console.error('Error updating stock opening item:', err);
            throw new Error('Error updating stock opening item');
        }
    }

    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
            return result.recordset;
        } catch (err) {
            console.error('Error deleting stock opening item:', err);
            throw new Error('Error deleting stock opening item');
        }
    }

    static async deleteByParentId(stock_opening_id, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('stock_opening_id', sql.Int, stock_opening_id)
                .query(`DELETE FROM ${this.tablename} WHERE stock_opening_id = @stock_opening_id`);
            return result.recordset;
        } catch (err) {
            console.error('Error deleting stock opening items by parent ID:', err);
            throw new Error('Error deleting stock opening items by parent ID');
        }
    }

    static async insertMultiple(stock_opening_id, items, userId, req, transaction) {
        try {
            const pool = await getConnection(req);
            for (const data of items) {
                if (data.item_id != "" && data.warehouse_id != "") {
                    let request = (transaction ? new sql.Request(transaction) : pool.request())

                    request.input('id', sql.Int, data.id);
                    request.input('stock_opening_id', sql.Int, stock_opening_id);
                    request.input('item_id', sql.Int, data.item_id);
                    
                    request.input('warehouse_id', sql.Int, data.warehouse_id);
                    request.input('opening_balance', sql.Float, data.opening_balance || 0);
                    request.input('unit_price', sql.Float, data.unit_price || 0);
                    request.input('total', sql.Float, data.total || 0);
                    request.input('account_id', sql.Int, data.account_id || null);
                    request.input('created_by', sql.Int, userId);

                    // Calculate total if not provided
                    const calculatedTotal = data.total || (data.opening_balance * data.unit_price);
                    request.input('calculated_total', sql.Float, calculatedTotal);

                    const checkResult = await pool.request()
                        .input('id', sql.Int, data.id)
                        .query(`SELECT id FROM ${this.tablename} WHERE id = @id`);

                    if (checkResult.recordset.length > 0) {
                        await request.query(`
                            UPDATE ${this.tablename} SET
                                stock_opening_id = @stock_opening_id,
                                item_id = @item_id,
                                
                                warehouse_id = @warehouse_id,
                                opening_balance = @opening_balance,
                                unit_price = @unit_price,
                                total = @calculated_total,
                                account_id = @account_id,
                                updated_by = @created_by,
                                updated_at = GETDATE()
                            WHERE id = @id
                        `);
                    } else {
                        await request.query(`
                            INSERT INTO ${this.tablename} (
                                stock_opening_id, item_id,  warehouse_id, opening_balance, 
                                unit_price, total, account_id, created_by
                            ) VALUES (
                                @stock_opening_id, @item_id, @warehouse_id, @opening_balance, 
                                @unit_price, @calculated_total, @account_id, @created_by
                            )
                        `);
                    }
                }
            }
            return true;
        } catch (err) {
            console.error('Error creating stock opening items:', err);
            throw new Error('Error creating stock opening items');
        }
    }
}

module.exports = StockOpeningItems;