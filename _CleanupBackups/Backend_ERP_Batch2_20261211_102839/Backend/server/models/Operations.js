const getConnection = require('../server');
const sql = require('mssql');

class Operations {
  static tablename = 'operations';

  // Create Operation
  static async create(data, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('type', sql.NVarChar(50), data.type)
        .input('item_id', sql.Int, data.item_id)
        .input('description', sql.NVarChar(sql.MAX), data.description || null)
        .input('is_daily_plan', sql.Bit, data.is_daily_plan || null)
        .input('remarks', sql.Text, data.remarks || null)
        // .input('is_active', sql.TinyInt, data.is_active)
        .input('created_by', sql.Int, data.created_by)
        .input('created_at', sql.DateTime, new Date())
        .query(`
          INSERT INTO ${this.tablename} 
          (type, item_id, description, is_daily_plan, remarks, created_by, created_at)
          VALUES (@type, @item_id, @description, @is_daily_plan, @remarks, @created_by, @created_at);
          SELECT SCOPE_IDENTITY() AS id
        `);
      return result.recordset[0].id;
    } catch (error) {
      throw new Error(`Error creating operation: ${error.message}`);
    }
  }

  // Update Operation
  static async update(id, data, req) {
    try {
      const pool = await getConnection(req);
      await pool.request()
        .input('id', sql.Int, id)
        .input('type', sql.NVarChar(50), data.type)
        .input('item_id', sql.Int, data.item_id)
        .input('description', sql.NVarChar(sql.MAX), data.description || null)
        .input('is_daily_plan', sql.Bit, data.is_daily_plan || null)
        .input('remarks', sql.Text, data.remarks || null)
        .input('is_active', sql.TinyInt, data.is_active)
        .input('updated_by', sql.Int, data.updated_by)
        .input('updated_at', sql.DateTime, new Date())
        .query(`
          UPDATE ${this.tablename} SET
            type = @type,
            item_id = @item_id,
            description = @description,
            is_daily_plan = @is_daily_plan,
            remarks = @remarks,
            is_active = @is_active,
            updated_by = @updated_by,
            updated_at = @updated_at
          WHERE id = @id
        `);
    } catch (error) {
      throw new Error(`Error updating operation: ${error.message}`);
    }
  }

  // Get All Operations
  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query(`
        SELECT A.id, A.type, A.item_id, A.description, A.is_daily_plan, A.remarks, A.is_active,
        FORMAT(A.created_at, 'yyyy-MM-dd') as created_at, 
        FORMAT(A.updated_at, 'yyyy-MM-dd') as updated_at, B.item_no, B.name as item_name
        FROM ${this.tablename} AS A LEFT JOIN items AS B ON A.item_id = B.id
      `);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching operations: ${error.message}`);
    }
  }

  // Get Operation By ID
  static async getById(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`SELECT A.*,  (select item_no from items where id = A.item_id) as item_no FROM ${this.tablename} AS A WHERE A.id = @id`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching operation: ${error.message}`);
    }
  }

  // Delete Operation
  static async delete(id, req) {
    try {
      const pool = await getConnection(req);
      await pool.request()
        .input('id', sql.Int, id)
        .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
    } catch (error) {
      throw new Error(`Error deleting operation: ${error.message}`);
    }
  }

  static async getByWoId(wo_id, req) {
    try {
        const pool = await getConnection(req);
        const result = await pool.request()
        .input('wo_id', sql.Int, wo_id)
        .query(`SELECT * FROM  ${this.tablename}   WHERE id IN (SELECT process_id FROM work_orders_routings WHERE wo_id = @wo_id)`);
        console.log(`SELECT * FROM  ${this.tablename}   WHERE id IN (SELECT process_id FROM work_orders_routings WHERE wo_id = ${wo_id})`)
        return result.recordset;
    } catch (error) {
        throw new Error(`Error fetching work orders: ${error.message}`);
    }
}
}

module.exports = Operations;
