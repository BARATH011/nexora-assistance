const sql = require('mssql');
const  getConnection  = require('../server');  // Adjust the path based on your project structure

class EmpStatus {
  constructor(id, name, description, is_active, created_by, created_at, updated_by, updated_at) {
    this.id = id;
    this.name = name;
    this.description = description;
    this.is_active = is_active;
    this.created_by = created_by;
    this.created_at = created_at;
    this.updated_by = updated_by;
    this.updated_at = updated_at;
  }

  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query('SELECT * FROM emp_status');
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching all employee statuses: ${error.message}`);
    }
  }

  static async getAllDropDown(req) {
    try {
        const pool = await getConnection(req);
        const result = await pool.request().query('SELECT id, name FROM emp_status where is_active=1');
        return result.recordset;
    } catch (error) {
        throw new Error(`Error fetching all positions: ${error}`);
    }
}
  static async getById(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query('SELECT * FROM emp_status WHERE id = @id');
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching employee status by ID: ${error.message}`);
    }
  }

  static async create(empStatusData, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('name', sql.NVarChar, empStatusData.name)
        .input('description', sql.Text, empStatusData.description)
        //.input('is_active', sql.TinyInt, empStatusData.is_active)
        .input('created_by', sql.Int, empStatusData.userId)
       
        .query(`INSERT INTO emp_status (name, description,  created_by) 
                VALUES (@name, @description, @created_by);
                SELECT SCOPE_IDENTITY() AS id;`);
      return result.recordset[0].id;
    } catch (error) {
      throw new Error(`Error creating employee status: ${error.message}`);
    }
  }

  static async update(empStatusData, req) {
    try {
      const pool = await getConnection(req);
      await pool.request()
        .input('id', sql.Int, empStatusData.id)
        .input('name', sql.NVarChar, empStatusData.name)
        .input('description', sql.Text, empStatusData.description)
        .input('is_active', sql.TinyInt, empStatusData.is_active)
        .input('updated_by', sql.Int, empStatusData.userId)
        //.input('updated_at', sql.DateTime, new Date())
        .query(`UPDATE emp_status 
                SET name = @name, description = @description, is_active = @is_active, 
                    updated_by = @updated_by 
                WHERE id = @id`);
      return { ...empStatusData };
    } catch (error) {
      throw new Error(`Error updating employee status: ${error.message}`);
    }
  }
}

module.exports = EmpStatus;
