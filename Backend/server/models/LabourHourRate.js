const getConnection = require('../server');
const sql = require('mssql');

class LabourHourRate {
    static tablename = "labour_hour_rate";
  static async create(data, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('labour_type', sql.NVarChar(50), data.labour_type)
        .input('hour_rate', sql.Float, data.hour_rate || null)
        .input('is_active', sql.TinyInt, data.is_active || 1)
        .input('created_by', sql.Int, data.created_by)
        .input('created_at', sql.DateTime, new Date())
        .query(`INSERT INTO ${this.tablename} (
          labour_type, hour_rate, is_active, created_by, created_at
        ) VALUES (
          @labour_type, @hour_rate, @is_active, @created_by, @created_at
        ); SELECT SCOPE_IDENTITY() AS id`);
      return result.recordset[0].id;
    } catch (error) {
      throw new Error(`Error creating LabourHourRate: ${error.message}`);
    }
  }

  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching LabourHourRates: ${error.message}`);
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
      throw new Error(`Error fetching LabourHourRate: ${error.message}`);
    }
  }

  static async getByCode(code, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('code', sql.NVarChar(50), code)
        .query(`SELECT id, labour_type FROM ${this.tablename} WHERE labour_type = @code`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching Shift by code: ${error.message}`);
    }
  }

  static async update(id, data, req) {
    try {
      const pool = await getConnection(req);
      await pool.request()
        .input('id', sql.Int, id)
        .input('labour_type', sql.NVarChar(50), data.labour_type)
        .input('hour_rate', sql.Float, data.hour_rate || null)
        .input('is_active', sql.TinyInt, data.is_active)
        .input('updated_by', sql.Int, data.updated_by)
        .input('updated_at', sql.DateTime, new Date())
        .query(`UPDATE ${this.tablename} SET
          labour_type = @labour_type, hour_rate = @hour_rate, is_active = @is_active,
          updated_by = @updated_by, updated_at = @updated_at
        WHERE id = @id`);
    } catch (error) {
      throw new Error(`Error updating LabourHourRate: ${error.message}`);
    }
  }

  static async delete(id, req) {
    try {
      const pool = await getConnection(req);
      await pool.request()
        .input('id', sql.Int, id)
        .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
    } catch (error) {
      throw new Error(`Error deleting LabourHourRate: ${error.message}`);
    }
  }

  static async getAllDropDown(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query(`SELECT id, labour_type FROM ${this.tablename} WHERE is_active = 1`);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching active LabourHourRates: ${error.message}`);
    }
  }
}

module.exports = LabourHourRate;
