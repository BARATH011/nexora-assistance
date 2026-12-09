const getConnection = require('../server');
const sql = require('mssql');

class JobworkMaterialReceiptItems {
  static tablename = 'jobwork_materialreceipt_items';

  // Get all BillMaterial records
  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query(`
        SELECT * FROM ${this.tablename}
      `);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching material receipt records: ${error.message}`);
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
  static async getJBWMReceiptID(id, req) {
    try {
      const pool = await getConnection(req);

      // ✅ Log input and query
      //console.log(`Running SQL Query: SELECT * FROM ${this.tablename} WHERE jwm_receipt_id = ${id}`);

      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`SELECT * FROM ${this.tablename} WHERE jwm_receipt_id = @id`);

      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching items by ID: ${error.message}`);
    }
  }

  static async insertOrUpdateMultiple(jwm_receipt_id, records, req, transaction) {
    let pool;
    try {
      pool = await getConnection(req);
      const results = [];

      for (const record of records) {
        if (!record.item_id) continue; // Skip if no item_id

        // Create fresh request for each operation
        const request = transaction ? new sql.Request(transaction) : pool.request();

        // Check if record exists (using same transaction)
        const id = record.id || null;
        const checkResult = await request
          .input('id', sql.Int, id)
          .query(`SELECT id FROM ${this.tablename} WHERE id = @id`);

        const exists = checkResult.recordset.length > 0;

        // Prepare new request for insert/update
        const operationRequest = transaction ? new sql.Request(transaction) : pool.request();

        operationRequest
          .input('jwm_receipt_id', sql.Int, jwm_receipt_id)
          .input('item_id', sql.Int, record.item_id)
          .input('item_no', sql.NVarChar, record.item_no || null)
          .input('item_name', sql.NVarChar, record.item_name || null)
          .input('description', sql.NVarChar, record.description || null)
          .input('uom_code', sql.Int, record.uom_code || null)
          .input('quantity', sql.Float, record.quantity || 0)
          .input('remarks', sql.NVarChar, record.remarks || null)
          .input('base_type', sql.NVarChar, record.base_type || null)
          .input('base_id', sql.Int, record.base_id || null)
          .input('base_line_id', sql.Int, record.base_line_id || null);
        if (exists && id) {
          // Update existing record
          await operationRequest
            .input('id', sql.Int, id)
            .query(`
                        UPDATE ${this.tablename}
                        SET jwm_receipt_id = @jwm_receipt_id,
                            item_id = @item_id,
                            item_no = @item_no,
                            item_name = @item_name,
                            description = @description,
                            uom_code = @uom_code,
                            quantity = @quantity,
                            remarks = @remarks,
                            base_type = @base_type,
                            base_id = @base_id,
                            base_line_id = @base_line_id
                        WHERE id = @id;
                    `);
          results.push({ id, action: 'updated' });
        } else {
          // Insert new record
          const insertResult = await operationRequest.query(`
                    INSERT INTO ${this.tablename} (
                        jwm_receipt_id, item_id, item_no, item_name,
                        description, uom_code, quantity, remarks, base_type, base_id, base_line_id
                    ) VALUES (
                        @jwm_receipt_id, @item_id, @item_no, @item_name,
                        @description, @uom_code, @quantity, @remarks, @base_type, @base_id, @base_line_id
                    );
                    SELECT SCOPE_IDENTITY() AS new_id;
                `);
          const newId = insertResult.recordset[0].new_id;
          results.push({ id: newId, action: 'inserted' });
        }
      }

      return results.length > 0 ? results : true;
    } catch (error) {
      console.error("❌ Detailed Error:", {
        message: error.message,
        stack: error.stack,
        connectionState: pool?.connected
      });
      throw new Error(`Database operation failed: ${error.message}`);
    }
  }


}


module.exports = JobworkMaterialReceiptItems;