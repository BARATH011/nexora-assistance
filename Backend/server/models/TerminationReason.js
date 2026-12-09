const getConnection = require('../server');
const sql = require('mssql');

class TerminationReason {
  static tableName = 'termination_reasons';
  // Get all termination reasons
  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query(`SELECT * FROM ${this.tableName}`);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching termination ${this.tableName}: ${error.message}`);
    }
  }

  static async getAllDropDown(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query(`SELECT id, name FROM ${this.tableName} where is_active=1`);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching all ${this.tableName}: ${error}`);
    }
  }
  // Get termination reason by ID
  static async getById(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`SELECT * FROM ${this.tableName} WHERE id = @id`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching ${this.tableName}  by ID: ${error.message}`);
    }
  }

  // Create a new termination reason
  static async create(data, req) {
    try {
      const { name, description, userId } = data;
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('name', sql.NVarChar, name)
        .input('description', sql.Text, description || null)
        .input('created_by', sql.Int, userId)

        .query(`INSERT INTO ${this.tableName} (name, description, created_by) 
                VALUES (@name, @description, @created_by);
                SELECT SCOPE_IDENTITY() AS id`);
      return result.recordset[0].id;
    } catch (error) { 
      throw new Error(`Error creating ${this.tableName}: ${error.message}`);
    }
  }

  // Update an existing termination reason
  static async update(id, data, req) {
    try {
      const { name, description, is_active, userId } = data;
      const pool = await getConnection(req);
      await pool.request()
        .input('id', sql.Int, id)
        .input('name', sql.NVarChar, name)
        .input('description', sql.Text, description || null)
          .input('is_active', sql.TinyInt, is_active)
        .input('updated_by', sql.Int, userId)

        .query(`UPDATE ${this.tableName} 
                SET name = @name, description = @description, is_active=@is_active, updated_by = @updated_by 
                WHERE id = @id`);
    } catch (error) {
      throw new Error(`Error updating ${this.tableName}: ${error.message}`);
    }
  }

  static async checkDuplicate(data, req) {
    try {
      let query = `SELECT COUNT(*) AS count FROM ${this.tableName} WHERE  (name = @name)`;
      if (data.id) {
        query += ` AND id != @id`; // Exclude current record in case of update
      }

      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, data.id || null)

        .input('name', sql.VarChar(sql.MAX), data.name)
        .query(query);
      return result.recordset[0].count;
    } catch (error) {
      throw new Error(`Error fetching ${this.tableName} by checkDuplicate: ${error.message}`);
    }
  }
}

module.exports = TerminationReason;
