const sql = require('mssql');
const getConnection = require('../server'); // Adjust the path to your connection file

class CreditCard {
  static tableName = 'credit_card_type';

  // Create or Update CreditCard Record
  static async insertOrUpdate(data, userId, req) {
    const pool = await getConnection(req);
    const transaction = new sql.Transaction(pool);

    try {
      await transaction.begin();

      const request = new sql.Request(transaction);

      request
        .input('id', sql.Int, data.id || null)
        .input('cc_name', sql.NVarChar, data.cc_name)
        .input('gl_account', sql.NVarChar, data.gl_account || null)
        .input('company_id', sql.NVarChar, data.company_id || null)
        .input('telephone', sql.NVarChar, data.telephone || null)
        .input('is_active', sql.Bit, data.is_active)
        .input('created_by', sql.Int, userId || null)
        .input('created_at', sql.DateTime, new Date())
        .input('updated_by', sql.Int, userId || null)
        .input('updated_at', sql.DateTime, new Date());

      const result = await request.query(`
        IF EXISTS (SELECT 1 FROM ${this.tableName} WHERE id = @id)
          UPDATE ${this.tableName} SET
            cc_name = @cc_name,
            gl_account = @gl_account,
            company_id = @company_id,
            telephone = @telephone,
            is_active = @is_active,
            updated_by = @updated_by
            
          WHERE id = @id
        ELSE
          INSERT INTO ${this.tableName} (cc_name, gl_account, company_id, telephone, created_by)
          VALUES (@cc_name, @gl_account, @company_id, @telephone, @created_by)  ;
      `);

      await transaction.commit();
      return true;
    } catch (err) {
      await transaction.rollback();
      console.error('Error inserting or updating credit card:', err);
      throw new Error('Error inserting or updating credit card');
    }
  }

  // Get all credit card records
  static async getAll(req) {
    const pool = await getConnection(req);
    const result = await pool.request().query(`SELECT * FROM ${this.tableName}`);
    return result.recordset;
  }

  // Get credit card record by ID
  static async getById(id,req) {
    const pool = await getConnection(req);
    const result = await pool.request()
      .input('id', sql.Int, id)
      .query(`SELECT * FROM ${this.tableName} WHERE id = @id`);
    return result.recordset[0];
  }

  // Delete credit card record by ID
  static async delete(id, req) {
    const pool = await getConnection(req);
    await pool.request()
      .input('id', sql.Int, id)
      .query(`DELETE FROM ${this.tableName} WHERE id = @id`);
  }
}

module.exports = CreditCard;
