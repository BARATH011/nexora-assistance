const getConnection = require('../server');
const sql = require('mssql');

class InventoryCountingItems {
    static tablename = 'inventory_counting_items';

    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
            return result.recordset;
        } catch (err) {
            console.error('Error fetching inventory counting items:', err);
            throw new Error('Error fetching inventory counting items');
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
            console.error('Error fetching inventory counting item by ID:', err);
            throw new Error('Error fetching inventory counting item by ID');
        }
    }

    static async getByParentId(id, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT 
                    A.*,
                    B.name as item_description,
                    C.warehouse_name
                FROM ${this.tablename} as A 
                LEFT JOIN items AS B ON A.item_id = B.id
                LEFT JOIN warehouses AS C ON A.warehouse_id = C.id
                WHERE inventory_counting_id = @id`);

            return result.recordset;
        } catch (err) {
            console.error('Error fetching inventory counting items by parent ID:', err);
            throw new Error('Error fetching inventory counting items by parent ID');
        }
    }

    static async create(data, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('inventory_counting_id', sql.Int, data.inventory_counting_id)
                .input('item_id', sql.Int, data.item_id || null)
                .input('item_no', sql.NVarChar, data.item_no || null)
                .input('item_description', sql.NVarChar, data.item_description || null)
                .input('warehouse_id', sql.Int, data.warehouse_id || null)
                .input('warehouse_code', sql.NVarChar, data.warehouse || null)
                .input('in_whse_qty', sql.Float, data.in_whse_qty || 0)
                .input('quantity', sql.Float, data.quantity || 0)
                 .input('difference_qty', sql.Float, data.difference_qty || 0)
                .input('created_by', sql.Int, data.created_by)
                .query(`
                    INSERT INTO ${this.tablename} (
                        inventory_counting_id, item_id, item_no, item_description, warehouse_id, 
                        warehouse_code, in_whse_qty, quantity, difference_qty, created_by
                    ) VALUES (
                        @inventory_counting_id, @item_id, @item_no, @item_description, @warehouse_id, 
                        @warehouse_code, @in_whse_qty, @quantity, @difference_qty, @created_by
                    )
                `);
            return result.recordset;
        } catch (err) {
            console.error('Error creating inventory counting item:', err);
            throw new Error('Error creating inventory counting item');
        }
    }

    static async update(id, data, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                .input('inventory_counting_id', sql.Int, data.inventory_counting_id)
                .input('item_id', sql.Int, data.item_id || null)
                .input('item_no', sql.NVarChar, data.item_no || null)
                .input('item_description', sql.NVarChar, data.item_description || null)
                .input('warehouse_id', sql.Int, data.warehouse_id || null)
                .input('warehouse_code', sql.NVarChar, data.warehouse || null)
                .input('in_whse_qty', sql.Float, data.in_whse_qty || 0)
                .input('quantity', sql.Float, data.quantity || 0)
                  .input('difference_qty', sql.Float, data.difference_qty || 0) 
                .input('updated_by', sql.Int, data.updated_by)
                .query(`
                    UPDATE ${this.tablename} SET
                        inventory_counting_id = @inventory_counting_id,
                        item_id = @item_id,
                        item_no = @item_no,
                        item_description = @item_description,
                        warehouse_id = @warehouse_id,
                        warehouse_code = @warehouse_code,
                        in_whse_qty = @in_whse_qty,
                        quantity = @quantity,
                        difference_qty = @difference_qty,
                        updated_by = @updated_by,
                        updated_at = GETDATE()
                    WHERE id = @id
                `);
            return result.recordset;
        } catch (err) {
            console.error('Error updating inventory counting item:', err);
            throw new Error('Error updating inventory counting item');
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
            console.error('Error deleting inventory counting item:', err);
            throw new Error('Error deleting inventory counting item');
        }
    }

    static async deleteByParentId(inventory_counting_id, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('inventory_counting_id', sql.Int, inventory_counting_id)
                .query(`DELETE FROM ${this.tablename} WHERE inventory_counting_id = @inventory_counting_id`);
            return result.recordset;
        } catch (err) {
            console.error('Error deleting inventory counting items by parent ID:', err);
            throw new Error('Error deleting inventory counting items by parent ID');
        }
    }

    static async insertMultiple(inventory_counting_id, items, userId, req, transaction) {
        try {
            const pool = await getConnection(req);
            for (const data of items) {
                if (data.item_description != "" || data.item_no != "") {
                    let request = (transaction ? new sql.Request(transaction) : pool.request())

                    request.input('id', sql.Int, data.id);
                    request.input('inventory_counting_id', sql.Int, inventory_counting_id);
                    request.input('item_id', sql.Int, data.item_id || null);
                    request.input('item_no', sql.NVarChar, data.item_no || null);
                    request.input('item_description', sql.NVarChar, data.item_description || null);
                    request.input('warehouse_id', sql.Int, data.warehouse_id || null);
                    request.input('warehouse_code', sql.NVarChar, data.warehouse || null);
                    request.input('in_whse_qty', sql.Float, data.in_whse_qty || 0);
                    request.input('quantity', sql.Float, data.quantity || 0);
                     request.input('difference_qty', sql.Float, data.difference_qty || 0);
                    request.input('created_by', sql.Int, userId);

                    const checkResult = await pool.request()
                        .input('id', sql.Int, data.id)
                        .query(`SELECT id FROM ${this.tablename} WHERE id = @id`);

                    if (checkResult.recordset.length > 0) {
                        await request.query(`
                            UPDATE ${this.tablename} SET
                                inventory_counting_id = @inventory_counting_id,
                                item_id = @item_id,
                                item_no = @item_no,
                                item_description = @item_description,
                                warehouse_id = @warehouse_id,
                                warehouse_code = @warehouse_code,
                                in_whse_qty = @in_whse_qty,
                                quantity = @quantity,
                                   difference_qty = @difference_qty,
                                updated_by = @created_by,
                                updated_at = GETDATE()
                            WHERE id = @id
                        `);
                    } else {
                        await request.query(`
                            INSERT INTO ${this.tablename} (
                                inventory_counting_id, item_id, item_no, item_description, warehouse_id, 
                                warehouse_code, in_whse_qty, quantity, difference_qty, created_by
                            ) VALUES (
                                @inventory_counting_id, @item_id, @item_no, @item_description, @warehouse_id, 
                                @warehouse_code, @in_whse_qty, @quantity, @difference_qty, @created_by
                            )
                        `);
                    }
                }
            }
            return true;
        } catch (err) {
            console.error('Error creating inventory counting items:', err);
            throw new Error('Error creating inventory counting items');
        }
    }
}

module.exports = InventoryCountingItems;