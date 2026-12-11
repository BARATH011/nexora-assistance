const sql = require('mssql');
const getConnection = require('../server'); // Adjust the path as per your project structure

class PriceListItems {
  static tableName = 'price_list_items';

  static async create(data, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('price_list_id', sql.Int, data.price_list_id)
        .input('item_id', sql.Int, data.item_id)
        .input('factor', sql.Int, data.factor)
        .input('base_price', sql.Float, data.base_price)
        .input('price', sql.Float, data.price)
        .input('is_manual', sql.Bit, data.is_manual)
        .input('inventory_uom', sql.NVarChar(50), data.inventory_uom)
        .input('pricing_unit', sql.NVarChar(50), data.pricing_unit)
        .input('created_by', sql.Int, data.created_by)
        .input('created_at', sql.DateTime, new Date())
        .input('updated_by', sql.Int, data.updated_by)
        .input('updated_at', sql.DateTime, data.updated_at)
        .query(`
          INSERT INTO ${this.tableName} (
            price_list_id, item_id, factor, base_price, price, is_manual, inventory_uom, pricing_unit, 
            created_by, created_at, updated_by, updated_at
          ) OUTPUT inserted.id VALUES (
            @price_list_id, @item_id, @factor, @base_price, @price, @is_manual, @inventory_uom, @pricing_unit,
            @created_by, @created_at, @updated_by, @updated_at
          )
        `);

      return result.recordset[0].id;
    } catch (err) {
      console.error('Error creating price list item:', err);
      throw new Error('Error creating price list item');
    }
  }

  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .query(`SELECT * FROM ${this.tableName}`);
      return result.recordset;
    } catch (err) {
      console.error('Error retrieving price list items:', err);
      throw new Error('Error retrieving price list items');
    }
  }

  static async getById(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`SELECT * FROM ${this.tableName} WHERE id = @id`);
      return result.recordset[0];
    } catch (err) {
      console.error('Error retrieving price list item by ID:', err);
      throw new Error('Error retrieving price list item by ID');
    }
  }

  static async getItemPriceByParentId(price_list_id, item_id, req){
         try {
      const pool = await getConnection(req);
      const result = await pool.request()
      .input('price_list_id', sql.Int, price_list_id)
      .input('item_id', sql.Int, item_id)
      .query(`SELECT * FROM ${this.tableName} WHERE price_list_id = @price_list_id AND item_id = @item_id`);

        
      return result.recordset[0];
    } catch (err) {
      console.error('Error retrieving price list item by ID:', err);
      throw new Error('Error retrieving price list item by ID');
    }
  }
  
  static async getItemsByParentId(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        //  .query(` SELECT A.*, B.item_no, B.name as item_name FROM ${this.tableName} AS A LEFT JOIN items AS B ON B.id = A.item_id
        //    WHERE A.price_list_id = @id`);
        .query(`SELECT 
  B.id as item_id, 
  B.item_no, 
  B.msdc as model_no,
  B.name as item_name, 
  B.item_group_id,
  G.name as item_group_name,
  B.sub_group_1_id,
  SG1.name as sub_group_1_name,
  B.sub_group_2_id,
  SG2.name as sub_group_2_name,
  B.sub_group_3_id,
  SG3.name as sub_group_3_name,
    B.manufacturer_id,
  M.name as brand_name,
  B.p_prefered_vendor_id,
  BP.name as supplier_name,
  A.id, 
  A.price_list_id, 
  A.price 
FROM items AS B 
LEFT JOIN price_list_items AS A  ON B.id = A.item_id AND A.price_list_id = @id
LEFT JOIN item_groups AS G       ON B.item_group_id = G.id
LEFT JOIN sub_group_1 AS SG1     ON B.sub_group_1_id = SG1.id
LEFT JOIN sub_group_2 AS SG2     ON B.sub_group_2_id = SG2.id
LEFT JOIN sub_group_3 AS SG3     ON B.sub_group_3_id = SG3.id
LEFT JOIN manufacturers AS M     ON B.manufacturer_id = M.id
LEFT JOIN businesspartners AS BP ON B.p_prefered_vendor_id = BP.id`)
      //   .query(`
      //   SELECT B.id, ISNULL(B.item_id, A.id) as item_id, A.item_no, A.name AS item_name, A.unit_price, ISNULL(B.price_list_id, @id) AS price_list_id, 
      //          ISNULL(B.factor, 1) AS factor, ISNULL(B.base_price, A.unit_price) as base_price, B.price,
      //          B.is_manual, ISNULL(inventory_uom, 'Manual') as inventory_uom, ISNULL(pricing_unit, 'Manual') as pricing_unit
              
      //   FROM items AS A 
      //   LEFT JOIN (SELECT * FROM ${this.tableName} WHERE price_list_id = @id) AS B 
      //   ON A.id = B.item_id
      // `);
        
      return result.recordset;
    } catch (err) {
      console.error('Error retrieving price list item by ID:', err);
      throw new Error('Error retrieving price list item by ID');
    }
  }

  static async update(id, data, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .input('price_list_id', sql.Int, data.price_list_id)
        .input('item_id', sql.Int, data.item_id)
        .input('factor', sql.Int, data.factor)
        .input('base_price', sql.Float, data.base_price)
        .input('price', sql.Float, data.price)
        .input('is_manual', sql.Bit, data.is_manual)
        .input('inventory_uom', sql.NVarChar(50), data.inventory_uom)
        .input('pricing_unit', sql.NVarChar(50), data.pricing_unit)
        .input('updated_by', sql.Int, data.updated_by)
        .input('updated_at', sql.DateTime, new Date())
        .query(`
          UPDATE ${this.tableName} SET
            price_list_id = @price_list_id,
            item_id = @item_id,
            factor = @factor,
            base_price = @base_price,
            price = @price,
            is_manual = @is_manual,
            inventory_uom = @inventory_uom,
            pricing_unit = @pricing_unit,
            updated_by = @updated_by,
            updated_at = @updated_at
          WHERE id = @id
        `);

      return result.rowsAffected[0];
    } catch (err) {
      console.error('Error updating price list item:', err);
      throw new Error('Error updating price list item');
    }
  }

  static async delete(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`DELETE FROM ${this.tableName} WHERE id = @id`);
      return result.rowsAffected[0];
    } catch (err) {
      console.error('Error deleting price list item:', err);
      throw new Error('Error deleting price list item');
    }
  }

  static async insertMultiple(price_list_id, dataItems, userId, req) {
    const pool = await getConnection(req);
    const transaction = new sql.Transaction(pool);
    console.log("dataItems:",dataItems);
    console.log("price_list_id:",price_list_id);
    try {
      await transaction.begin();
  
      for (const data of dataItems) {
        const request = new sql.Request(transaction);
        
        const checkResult = await request
          .input('price_list_id', sql.Int, price_list_id)
          .input('item_id', sql.Int, data.item_id)
          .query(`SELECT id FROM ${this.tableName} WHERE price_list_id = @price_list_id AND item_id = @item_id`);
  
        const requestUpdateInsert = new sql.Request(transaction)
          .input('price_list_id', sql.Int, price_list_id)
          .input('item_id', sql.Int, data.item_id)
          .input('factor', sql.Int, data.factor || null)
          .input('base_price', sql.Float, data.base_price || null)
          .input('price', sql.Float, data.price || null)
          .input('is_manual', sql.Bit, data.is_manual || null)
          .input('inventory_uom', sql.NVarChar(50), data.inventory_uom || null)
          .input('pricing_unit', sql.NVarChar(50), data.pricing_unit || null)
          .input('created_by', sql.Int, userId)
          .input('created_at', sql.DateTime, new Date())
          .input('updated_by', sql.Int, userId)
          .input('updated_at', sql.DateTime, data.updated_at || new Date());
  
        if (checkResult.recordset.length > 0) {
          const id = checkResult.recordset[0].id;
          await requestUpdateInsert
            .input('id', sql.Int, id)
            .query(`
              UPDATE ${this.tableName} SET
                factor = @factor,
                base_price = @base_price,
                price = @price,
                is_manual = @is_manual,
                inventory_uom = @inventory_uom,
                pricing_unit = @pricing_unit,
                updated_by = @updated_by,
                updated_at = @updated_at
              WHERE id = @id
            `);
        } else {
          await requestUpdateInsert.query(`
            INSERT INTO ${this.tableName} (
              price_list_id, item_id, factor, base_price, price, is_manual, inventory_uom, pricing_unit, 
              created_by, created_at, updated_by, updated_at
            ) VALUES (
              @price_list_id, @item_id, @factor, @base_price, @price, @is_manual, @inventory_uom, @pricing_unit,
              @created_by, @created_at, @updated_by, @updated_at
            )
          `);
        }
      }
  
      await transaction.commit();
      return true;
    } catch (err) {
      await transaction.rollback();
      console.error('Error inserting and updating multiple price list items:', err);
      throw new Error('Error inserting and updating multiple price list items');
    }
  }
}  

module.exports = PriceListItems;
