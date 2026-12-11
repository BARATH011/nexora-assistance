const  getConnection  = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');
 
class SalesEmployee {
  static async create(data, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('name', sql.NVarChar, data.name)
        .input('remarks', sql.Text, data.remarks)
        .input('employee_id', sql.Int, data.employee_id)
        .input('telephone', sql.NVarChar, data.telephone)
        .input('mobile_no', sql.NVarChar, data.mobile_no)
        .input('fax', sql.NVarChar, data.fax)
        .input('email', sql.NVarChar, data.email)
       // .input('is_active', sql.TinyInt, data.is_active)
        .input('created_by', sql.Int, data.created_by)
       // .input('created_at', sql.DateTime, new Date())
        .query(`INSERT INTO sales_employee (
          name, remarks, employee_id, telephone, mobile_no, fax, email, created_by
        ) VALUES (
          @name, @remarks, @employee_id, @telephone, @mobile_no, @fax, @email, @created_by
        ); SELECT SCOPE_IDENTITY() AS id`);
      return result.recordset[0].id;
    } catch (error) {
      throw new Error(`Error creating sales employee: ${error.message}`);
    }
  }

  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query('SELECT * FROM sales_employee');
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching sales employees: ${error.message}`);
    }
  }
  static async getAllDropDown(req) {
    try {
        const pool = await getConnection(req);
        const result = await pool.request().query('SELECT id, name FROM sales_employee where is_active=1');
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
        .query('SELECT * FROM sales_employee WHERE id = @id');
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching sales employee: ${error.message}`);
    }
  }

  static async update(id, data, req) {
    try {
      const pool = await getConnection(req);
      await pool.request()
        .input('id', sql.Int, id)
        .input('name', sql.NVarChar, data.name)
        .input('remarks', sql.Text, data.remarks)
        .input('employee_id', sql.Int, data.employee_id)
        .input('telephone', sql.NVarChar, data.telephone)
        .input('mobile_no', sql.NVarChar, data.mobile_no)
        .input('fax', sql.NVarChar, data.fax)
        .input('email', sql.NVarChar, data.email)
        .input('is_active', sql.TinyInt, data.is_active)
        .input('updated_by', sql.Int, data.updated_by)
      //  .input('updated_at', sql.DateTime, new Date())
        .query(`UPDATE sales_employee SET
          name = @name, remarks = @remarks, employee_id = @employee_id, telephone = @telephone,
          mobile_no = @mobile_no, fax = @fax, email = @email, is_active = @is_active,
          updated_by = @updated_by
        WHERE id = @id`);
    } catch (error) {
      throw new Error(`Error updating sales employee: ${error.message}`);
    }
  }

  static async delete(id, req) {
    try {
      const pool = await getConnection(req);
      await pool.request()
        .input('id', sql.Int, id)
        .query('DELETE FROM sales_employee WHERE id = @id');
    } catch (error) {
      throw new Error(`Error deleting sales employee: ${error.message}`);
    }
  }
}

module.exports = SalesEmployee;
