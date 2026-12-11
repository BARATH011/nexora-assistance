const getConnection = require('../server');
const sql = require('mssql');

class PaymentCheckDetail {
  static tableName = 'payment_check_detail';

  static async getByParentId(payment_check_id, req) {
    const pool = await getConnection(req);
    const result = await pool.request()
      .input('payment_check_id', sql.Int, payment_check_id)
      .query(`SELECT * FROM ${this.tableName} WHERE payment_check_id = @payment_check_id`);
    return result.recordset;
  }

  static async insertOrUpdateMultiple(payment_check_id, details, user_id, req) {
    const pool = await getConnection(req);
    const transaction = pool.transaction();

    await transaction.begin();

    try {
      // Delete old records before insert
      await transaction.request()
        .input('payment_check_id', sql.Int, payment_check_id)
        .query(`DELETE FROM ${this.tableName} WHERE payment_check_id = @payment_check_id`);

      for (const d of details) {
        await transaction.request()
          .input('payment_check_id', sql.Int, payment_check_id || null)
          .input('remarks', sql.NVarChar(sql.MAX), d.remarks || null)
          .input('amount', sql.Float, d.amount || 0)
          .query(`
            INSERT INTO ${this.tableName} (payment_check_id, remarks, amount)
            VALUES (@payment_check_id, @remarks, @amount)
          `);
      }

      await transaction.commit();
    } catch (err) {
      await transaction.rollback();
      throw new Error(`Error inserting payment_check_detail: ${err.message}`);
    }
  }

  static async deleteByParentId(payment_check_id, req) {
    const pool = await getConnection(req);
    await pool.request()
      .input('payment_check_id', sql.Int, payment_check_id)
      .query(`DELETE FROM ${this.tableName} WHERE payment_check_id = @payment_check_id`);
  }
}

module.exports = PaymentCheckDetail;
