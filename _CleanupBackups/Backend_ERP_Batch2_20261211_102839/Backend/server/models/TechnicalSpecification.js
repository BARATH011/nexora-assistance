const getConnection = require('../server');
const sql = require('mssql');

class TechnicalSpecification {
  static tablename = "technical_specification";

  static async isDuplicate(code, name, id = null, req) {
    try {
      const pool = await getConnection(req);
      let query = `SELECT COUNT(*) AS count FROM ${this.tablename} WHERE (code = @code OR name = @name)`;
      if (id) {
        query += ` AND id != @id`; // Exclude current record in case of update
      }

      const result = await pool.request()
        .input('code', sql.NVarChar, code)
        .input('name', sql.NVarChar, name)
        .input('id', sql.Int, id || null)
        .query(query);

      return result.recordset[0].count > 0; // Returns true if a duplicate exists
    } catch (error) {
      throw new Error(`Error checking for duplicates: ${error.message}`);
    }
  }


  static async create(data, req) {
    try {
      // const isDuplicate = await Leave.isDuplicate(data.code, data.name);
      // if (isDuplicate) {
      //   throw new Error('A Leave with the same code or name already exists.');
      // }

      const pool = await getConnection(req);
      const result = await pool.request()
        .input('code', sql.NVarChar(50), data.code)
        .input('name', sql.NVarChar(sql.MAX), data.name)
        .input('description', sql.NVarChar(sql.MAX), data.description)
        .input('is_active', sql.TinyInt, data.is_active || 1)
        .input('created_by', sql.Int, data.created_by)
        .input('created_at', sql.DateTime, new Date())
        .input('remarks', sql.Text, data.remarks || null)
        .query(`INSERT INTO ${this.tablename} (
          code, name, description, is_active, created_by, created_at, remarks
        ) VALUES (
          @code, @name, @description, @is_active, @created_by, @created_at, @remarks
        ); SELECT SCOPE_IDENTITY() AS id`);
      return result.recordset[0].id;
    } catch (error) {
      throw new Error(`Error creating TechnicalSpecification: ${error.message}`);
    }
  }

  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching TechnicalSpecifications: ${error.message}`);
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
      throw new Error(`Error fetching TechnicalSpecification: ${error.message}`);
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

      let lastSpecNo = result.recordset[0]?.code || 'SPEC000000';
      const lastNumber = parseInt(lastSpecNo.replace('SPEC', ''), 10);
      const nextNumber = (lastNumber + 1).toString().padStart(6, '0'); // Pad the number with leading zeros
      return `SPEC${nextNumber}`;
    } catch (error) {
      throw new Error(`Error fetching TechnicalSpecification by code: ${error.message}`);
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
      throw new Error(`Error fetching TechnicalSpecification by code: ${error.message}`);
    }
  }

  static async update(id, data, req) {
    try {

      // const isDuplicate = await Leave.isDuplicate(data.code, data.name, id);
      // if (isDuplicate) {
      //   throw new Error('A Technical Specification with the same code or name already exists.');
      // }

      const pool = await getConnection(req);
      await pool.request()
        .input('id', sql.Int, id)
        .input('code', sql.NVarChar(50), data.code)
        .input('name', sql.NVarChar(sql.MAX), data.name)
        .input('description', sql.NVarChar(sql.MAX), data.description)
        .input('is_active', sql.TinyInt, data.is_active)
        .input('updated_by', sql.Int, data.updated_by)
        .input('updated_at', sql.DateTime, new Date())
        .input('remarks', sql.Text, data.remarks || null)
        .query(`UPDATE ${this.tablename} SET
          code = @code, name = @name, description = @description, is_active = @is_active,
          updated_by = @updated_by, updated_at = @updated_at, remarks = @remarks
        WHERE id = @id`);
    } catch (error) {
      throw new Error(`Error updating TechnicalSpecification: ${error.message}`);
    }
  }

  static async delete(id, req) {
    try {
      const pool = await getConnection(req);
      await pool.request()
        .input('id', sql.Int, id)
        .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
    } catch (error) {
      throw new Error(`Error deleting TechnicalSpecification: ${error.message}`);
    }
  }

  static async getAllDropDown( req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query(`SELECT id, name FROM ${this.tablename} WHERE is_active = 1`);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching active TechnicalSpecifications: ${error.message}`);
    }
  }
}

module.exports = TechnicalSpecification;
