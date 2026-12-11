const  getConnection  = require('../server');
const sql = require('mssql');

class ItemWarehouse {
  static async insert(itemWarehouseData, user_id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('item_id', sql.Int, itemWarehouseData.item_id)
        .input('warehouse_id', sql.Int, itemWarehouseData.warehouse_id)
        .input('is_locked', sql.Bit, itemWarehouseData.is_locked)
        .input('is_default', sql.Bit, itemWarehouseData.is_default)
      //  .input('is_active', sql.TinyInt, itemWarehouseData.is_active)
        .input('created_by', sql.Int, user_id)
        .query(`
          INSERT INTO item_warehouse 
          (item_id, warehouse_id, is_locked, is_default, created_by) 
          VALUES (@item_id, @warehouse_id, @is_locked, @is_default, @created_by)
        `);
      return result;
    } catch (err) {
      throw new Error(`Error inserting item warehouse data into database: ${err.message}`);
    }
  }

  static async update(itemWarehouseData, user_id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, itemWarehouseData.id)
        .input('item_id', sql.Int, itemWarehouseData.item_id)
        .input('warehouse_id', sql.Int, itemWarehouseData.warehouse_id)
        .input('is_locked', sql.Bit, itemWarehouseData.is_locked)
        .input('is_default', sql.Bit, itemWarehouseData.is_default)
        .input('updated_by', sql.Int, user_id)
        .query(`
          UPDATE item_warehouse 
          SET 
            item_id = @item_id,
            warehouse_id = @warehouse_id,
            is_locked = @is_locked,
            is_default = @is_default,
            updated_by = @updated_by
          WHERE id = @id
        `);
      return result;
    } catch (err) {
      throw new Error(`Error updating item warehouse data in database: ${err.message}`);
    }
  }
  static async getDefaultWhseByItemId(itemId, req){
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('item_id', sql.Int, itemId)
        .query(`
          SELECT * 
          FROM item_warehouse 
          WHERE item_id = @item_id AND is_default = 1
        `);
      return result.recordset[0];
    } catch (err) {
      throw new Error(`Error fetching item warehouse data from database: ${err.message}`);
    }
  }

  static async getDefaultWhseByItemIds(itemIds, req) {
    try {
        if (!itemIds || itemIds.length === 0) return {}; // Return empty if no IDs

        const pool = await getConnection(req);
        const result = await pool.request()
            .input('itemIds', sql.VarChar, itemIds.join(',')) // Convert array to CSV string
            .query(`
                SELECT * 
                FROM item_warehouse 
                WHERE item_id IN (SELECT value FROM STRING_SPLIT(@itemIds, ',')) 
                AND is_default = 1
            `);

        // Convert result into a map for quick lookup
        return result.recordset || [];  
        // const warehouseMap = Object.fromEntries(result.recordset.map(wh => [wh.item_id, wh]));

        // return warehouseMap; // { item_id: warehouse_data }
    } catch (err) {
        throw new Error(`Error fetching item warehouse data from database: ${err.message}`);
    }
}


  static async getByItemId(itemId, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('item_id', sql.Int, itemId)
        .query(`
             SELECT 
    A.id AS warehouse_id, 
    B.id, 
    ISNULL(B.item_id, @item_id) AS item_id, 
    B.is_locked, 
    B.is_default
FROM 
    warehouses AS A
LEFT JOIN 
    item_warehouse AS B ON A.id = B.warehouse_id AND B.item_id = @item_id;
        `);
        // SELECT * 
        // FROM item_warehouse 
        // WHERE item_id = @item_id
        // SELECT A.id as warehouse_id, B.id, B.item_id, B.is_locked, B.is_default
        // FROM warehouses as A LEFT JOIN (select * from item_warehouse WHERE item_id = @item_id) AS B ON A.id=B.warehouse_id
        
      return result.recordset;
    } catch (err) {
      throw new Error(`Error fetching item warehouse data from database: ${err.message}`);
    }
  }

  static async getByWhseId(warehouseId, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('warehouse_id', sql.Int, warehouseId)
        .query(`
          SELECT * 
          FROM item_warehouse 
          WHERE warehouse_id = @warehouse_id
        `);
      return result.recordset;
    } catch (err) {
      throw new Error(`Error fetching item warehouse data from database: ${err.message}`);
    }
  }
}

module.exports = ItemWarehouse;
