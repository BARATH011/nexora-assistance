const getConnection = require('../server');
const sql = require('mssql');

class JobworkMaterialReturnItem {
  static tablename = 'jobwork_materialreturn_items';

  // Get all BillMaterial records
  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query(`
        SELECT * FROM ${this.tablename}
      `);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching material return records: ${error.message}`);
    }
  }
      static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT * FROM ${this.tablename} WHERE id = @id`);
            // console.log('cost_center',result.recordset[0]);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching items by ID: ${error.message}`);
        }
    }
static async getJBWMReturnID(id, req) {
    try {
        const pool = await getConnection(req);

        // ✅ Log input and query
        //console.log(`Running SQL Query: SELECT * FROM ${this.tablename} WHERE jwm_return_id = ${id}`);

        const result = await pool.request()
            .input('id', sql.Int, id)
            .query(`SELECT * FROM ${this.tablename} WHERE jwm_return_id = @id`);

        return result.recordset;
    } catch (error) {
        throw new Error(`Error fetching items by ID: ${error.message}`);
    }
}

static async insertOrUpdateMultiple(jwm_return_id, records, req) {
  try {
    const pool = await getConnection(req);

    for (const record of records) {
      if (!record.item_id) continue;

      // Check if the record exists
      const checkResult = await pool.request()
        .input('id', sql.Int, record.id || 0)
        .query(`SELECT id FROM ${this.tablename} WHERE id = @id`);

      const exists = checkResult.recordset.length > 0;
      const request = pool.request();

      // Bind inputs
      request
        .input('id', sql.Int, record.id || null)
        .input('jwm_return_id', sql.Int, jwm_return_id)
        .input('item_id', sql.Int, record.item_id)
        .input('item_no', sql.VarChar(50), record.item_no)
        .input('item_name', sql.VarChar(50), record.item_name)
        .input('description', sql.VarChar(50), record.description)
        .input('uom_code', sql.Int, record.uom_code)
        .input('quantity', sql.Float, record.quantity)
        .input('remarks', sql.VarChar(50), record.remarks || null);

      if (exists) {
        // Update
        await request.query(`
          UPDATE ${this.tablename}
          SET
            jwm_return_id = @jwm_return_id,
            item_id = @item_id,
            item_no = @item_no,
            item_name = @item_name,
            description = @description,
            uom_code = @uom_code,
            quantity = @quantity,
            remarks = @remarks
          WHERE id = @id;
        `);
      } else {
        // Insert
        await request.query(`
          INSERT INTO ${this.tablename} (
            jwm_return_id, item_id, item_no, item_name, description, 
            uom_code, quantity, remarks
          )
          VALUES (
            @jwm_return_id, @item_id, @item_no, @item_name, @description, 
            @uom_code, @quantity, @remarks
          );
        `);
      }
    }

    return true;
  } catch (error) {
    console.error("Error in insertOrUpdateMultiple:", error.message);
    throw new Error(`Error inserting or updating material return items: ${error.message}`);
  }
}




}


module.exports = JobworkMaterialReturnItem;