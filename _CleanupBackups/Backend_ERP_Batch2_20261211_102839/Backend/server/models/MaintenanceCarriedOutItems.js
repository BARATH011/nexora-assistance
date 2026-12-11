const getConnection = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');

class MaintenanceCarriedOutItems {
  static tablename = "maintenance_carriedout_items";


  /**
   * Retrieve all maintenance plan items
   */
  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool
        .request()
        .query(`SELECT * FROM ${this.tablename}`);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching all maintenance plan items: ${error.message}`);
    }
  }

  /**
   * Retrieve a specific maintenance plan item by ID
   * @param {number} id - The ID of the maintenance plan item
   */
  static async getById(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool
        .request()
        .input("id", sql.Int, id)
        .query(`SELECT * FROM ${this.tablename} WHERE id = @id`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching maintenance plan item by ID: ${error.message}`);
    }
  }

  /**
   * Retrieve all items for a specific maintenance plan
   * @param {number} mplanId - The ID of the maintenance plan
   */
  static async getByParentId(mplanId, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool
        .request()
        .input("mcarriedout_id", sql.Int, mplanId)
        .query(`SELECT A.*, B.item_no, B.name as item_name, B.item_group_id FROM ${this.tablename} AS A LEFT JOIN items AS B ON A.item_id=B.id WHERE A.mcarriedout_id = @mcarriedout_id`);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching items for maintenance plan ID ${mplanId}: ${error.message}`);
    }
  }

  /**
   * Insert or update multiple maintenance plan items
   * @param {Array} itemsData - Array of maintenance plan items data
   * @param {number} userId - The ID of the user performing the action
   */
  static async insertOrUpdateMultiple(mcarriedout_id, itemsData, userId, req) {
    try {
      const pool = await getConnection(req);
      const transaction = pool.transaction();
      await transaction.begin();
      console.log("items:", itemsData);
      for (const item of itemsData) {
        if (item.item_id != '') {
          await transaction.request()
            .input("id", sql.Int, item.id || null)
            .input("mcarriedout_id", sql.Int, mcarriedout_id || null)
            .input("item_id", sql.Int, item.item_id || null)
            .input("quantity", sql.Int, item.quantity || null)
            .input("stock", sql.Int, item.stock || null)
            .input("unit_price", sql.Float, item.unit_price || null)
            .input("total", sql.Float, item.total || null)
            .input("remarks", sql.Text, item.remarks || null)
            .input("warehouse_id", sql.Int, item.warehouse_id || null)
            .input("item_type", sql.NVarChar, item.item_type || null)
            
            .input("uom_code", sql.Int, item.uom_code || null)
            .input("created_by", sql.Int, userId)
            .input("created_at", sql.DateTime, new Date())
            .input("updated_by", sql.Int, item.id ? userId : null)
            .input("updated_at", sql.DateTime, item.id ? new Date() : null)
            .query(`
            MERGE ${this.tablename} AS target
            USING (SELECT @id AS id) AS source
            ON target.id = source.id
            WHEN MATCHED THEN
              UPDATE SET
                mcarriedout_id = @mcarriedout_id,
                item_id = @item_id,
                quantity = @quantity,
                stock = @stock,
                unit_price = @unit_price,
                total = @total,
                remarks = @remarks,
                warehouse_id = @warehouse_id,
                item_type = @item_type,
                uom_code = @uom_code,
                updated_by = @updated_by,
                updated_at = @updated_at
            WHEN NOT MATCHED THEN
              INSERT (
                mcarriedout_id, item_id, quantity, stock, unit_price, total, remarks, warehouse_id, item_type, uom_code, created_by, created_at
              )
              VALUES (
                @mcarriedout_id, @item_id, @quantity, @stock, @unit_price, @total, @remarks, @warehouse_id, @item_type, @uom_code, @created_by, @created_at
              );
          `);
        }
      }

      await transaction.commit();
    } catch (error) {
      throw new Error(`Error inserting or updating maintenance plan items: ${error.message}`);
    }
  }

  /**
   * Delete a maintenance plan item by ID
   * @param {number} id - The ID of the maintenance plan item
   */
  static async delete(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool
        .request()
        .input("id", sql.Int, id)
        .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
      return result.rowsAffected[0];
    } catch (error) {
      throw new Error(`Error deleting maintenance plan item: ${error.message}`);
    }
  }

  static async getBySelectedId(parentIds, req) {
    try {
      const pool = await getConnection(req);
      const request = pool.request();

      // Construct the query string with parameterized inputs
      let query = `SELECT  A.*, '' as order_status, '' as order_quantity, A.id as unique_id, B.manage_itemby_id,   B.item_no, B.name as item_name FROM ${this.tablename}  as A, items as B WHERE A.item_id=B.id AND   A.mcarriedout_id IN (${parentIds.map((id, index) => '@id' + index).join(', ')})`;

      // Bind the parameters dynamically
      parentIds.forEach((id, index) => {
        request.input('id' + index, sql.Int, id);
      });
      console.log("query:", query)
      // Execute the query
      let result = await request.query(query);

      return result.recordset;
    } catch (err) {
      console.error('Error retrieving maintenance carriedout items:', err);
      throw new Error('Error retrieving maintenance carriedout items');
    }
  }
}

module.exports = MaintenanceCarriedOutItems;
