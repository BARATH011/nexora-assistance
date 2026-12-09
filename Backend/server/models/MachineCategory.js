const getConnection = require('../server');
const sql = require('mssql');

class MachineCategory {
    static tablename = "machine_category";
  static async create(data, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('code', sql.NVarChar(50), data.code)
        .input('name', sql.NVarChar(sql.MAX), data.description || null)
        .input('description', sql.NVarChar(sql.MAX), data.description || null)
        .input('remarks', sql.Text, data.remarks || null)
        .input('is_active', sql.TinyInt, data.is_active || 1)
        .input('created_by', sql.Int, data.created_by)
        .input('created_at', sql.DateTime, new Date())
        .query(`INSERT INTO ${this.tablename} (
          code, name, description, remarks, is_active, created_by, created_at
        ) VALUES (
          @code, @name, @description, @remarks, @is_active, @created_by, @created_at
        ); SELECT SCOPE_IDENTITY() AS id`);
      return result.recordset[0].id;
    } catch (error) {
      throw new Error(`Error creating MachineCategory: ${error.message}`);
    }
  }

  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching MachineCategories: ${error.message}`);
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
      throw new Error(`Error fetching MachineCategory: ${error.message}`);
    }
  }

  static async getLastItem(req) {
    try {
      const pool = await getConnection(req); // Your database connection
      const result = await pool.request().query(`
      SELECT TOP 1 code 
      FROM ${this.tablename}
      ORDER BY code DESC
    `);

      let lastSpecNo = result.recordset[0]?.code || 'MACT000000';
      const lastNumber = parseInt(lastSpecNo.replace('MACT', ''), 10);
      const nextNumber = (lastNumber + 1).toString().padStart(6, '0'); // Pad the number with leading zeros
      return `MACT${nextNumber}`;
    } catch (error) {
      throw new Error(`Error fetching Machinecategory by code: ${error.message}`);
    }
  };

  static async getByCode(code, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('code', sql.NVarChar(50), code)
        .query(`SELECT id, code FROM ${this.tablename} WHERE code = @code`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching MachineCategory by code: ${error.message}`);
    }
  }

  static async update(id, data, req) {
    try {
      const pool = await getConnection(req);
      await pool.request()
        .input('id', sql.Int, id)
        .input('code', sql.NVarChar(50), data.code)
        .input('name', sql.NVarChar(sql.MAX), data.description || null)
        .input('description', sql.NVarChar(sql.MAX), data.description || null)
        .input('remarks', sql.Text, data.remarks || null)
        .input('is_active', sql.TinyInt, data.is_active)
        .input('updated_by', sql.Int, data.updated_by)
        .input('updated_at', sql.DateTime, new Date())
        .query(`UPDATE ${this.tablename} SET
          code = @code, name = @name, description = @description, remarks = @remarks, 
          is_active = @is_active, updated_by = @updated_by, updated_at = @updated_at
        WHERE id = @id`);
    } catch (error) {
      throw new Error(`Error updating MachineCategory: ${error.message}`);
    }
  }

  static async delete(id, req) {
    try {
      const pool = await getConnection(req);
      await pool.request()
        .input('id', sql.Int, id)
        .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
    } catch (error) {
      throw new Error(`Error deleting MachineCategory: ${error.message}`);
    }
  }

  static async getAllDropDown(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query(`SELECT id, name FROM ${this.tablename} WHERE is_active = 1`);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching active MachineCategories: ${error.message}`);
    }
  }
}

module.exports = MachineCategory;
