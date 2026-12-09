const sql = require('mssql');
const getConnection = require('../server'); // Adjust the path to your connection file

class Bank {
  static tableName = 'banks';

  // Create or Update Bank Record
  static async insertOrUpdate(data, userId, req) {
    const pool = await getConnection(req);
    const transaction = new sql.Transaction(pool);

    try {
      await transaction.begin();

      const request = new sql.Request(transaction);

      request
        .input('id', sql.Int, data.id || null)
        .input('country_id', sql.Int, data.country_id || null)
        .input('bank_code', sql.NVarChar, data.bank_code || null)
        .input('bank_name', sql.NVarChar, data.bank_name || null)
        .input('swift_code', sql.NVarChar, data.swift_code || null)
        .input('post_office', sql.NVarChar, data.post_office || null)
        .input('account_no', sql.NVarChar, data.account_no || null)
        .input('gl_account_id', sql.Int, data.gl_account_id || null)
        .input('branch', sql.NVarChar, data.branch || null)
        .input('is_active', sql.Bit, data.is_active)
        .input('created_by', sql.Int, userId || null)
        .input('created_at', sql.DateTime, new Date())
        .input('updated_by', sql.Int, userId || null)
        .input('updated_at', sql.DateTime, new Date());

      const result = await request.query(`
        IF EXISTS (SELECT 1 FROM ${this.tableName} WHERE id = @id)
          UPDATE ${this.tableName} SET
            country_id = @country_id,
            bank_code = @bank_code,
            bank_name = @bank_name,
            swift_code = @swift_code,
            post_office = @post_office,
            account_no = @account_no,
            gl_account_id = @gl_account_id,
            branch = @branch,
            is_active = @is_active,
            updated_by = @updated_by
          
          WHERE id = @id
        ELSE
          INSERT INTO ${this.tableName} (country_id, bank_code, bank_name, swift_code, post_office, 
            account_no, gl_account_id, branch, created_by)
          VALUES (@country_id, @bank_code, @bank_name, @swift_code, @post_office, 
            @account_no, @gl_account_id, @branch, @created_by);
      `);

      await transaction.commit();
      return result.recordset;
    } catch (err) {
      await transaction.rollback();
      console.error('Error inserting or updating bank:', err);
      throw new Error('Error inserting or updating bank');
    }
  }

  // Get all bank records
  static async getAll(req) {
    const pool = await getConnection(req);
    const result = await pool.request().query(`SELECT A.*, B.name as country_name FROM ${this.tableName} as A LEFT JOIN country as B ON A.country_id=B.id`);
    return result.recordset;
  }

  static async getAllDropDown(req) {
    try {
        const pool = await getConnection(req);
        const result = await pool.request().query(`SELECT id, bank_name as name, account_no FROM  ${this.tableName} WHERE is_active=1`);
      //  console.log("contry:",result.recordset);
        return result.recordset;
    } catch (error) {
        throw new Error(`Error fetching all positions: ${error.message}`);
    }
}
  // Get bank record by ID
  static async getById(id, req) {
    const pool = await getConnection(req);
    const result = await pool.request()
      .input('id', sql.Int, id)
      .query(`SELECT * FROM ${this.tableName} WHERE id = @id`);
    return result.recordset[0];
  }

  // Delete bank record by ID
  static async delete(id, req) {
    const pool = await getConnection(req);
    await pool.request()
      .input('id', sql.Int, id)
      .query(`DELETE FROM ${this.tableName} WHERE id = @id`);
  }

  static async checkDuplicate(data, req) {
    try {
      let query = `SELECT COUNT(*) AS count FROM ${this.tableName} WHERE  (bank_name = @name or bank_code = @code)`;
      if (data.id) {
        query += ` AND id != @id`; // Exclude current record in case of update
      }

      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, data.id || null)
        .input('code', sql.VarChar(sql.MAX), data.bank_code)
        .input('name', sql.VarChar(sql.MAX), data.bank_name)
        .query(query);
      return result.recordset[0].count;
    } catch (error) {
      throw new Error(`Error fetching ${this.tableName} by checkDuplicate: ${error.message}`);
    }
  }
}

module.exports = Bank;
