const sql = require('mssql');
const getConnection = require('../server');

class FreightCharges {
  static tablename = 'freight_charges';

  static async create(data, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('base_type', sql.NVarChar(sql.MAX), data.base_type)
        .input('base_id', sql.Int, data.base_id)
        .input('freight_id', sql.Int, data.freight_id)
        .input('freight_name', sql.NVarChar(sql.MAX), data.freight_name)
        .input('remarks', sql.NVarChar(sql.MAX), data.remarks)
        .input('net_amount', sql.Float, data.net_amount)
        .input('tax_code', sql.Int, data.tax_code)
        .input('tax_rate', sql.Float, data.tax_rate)
        .input('tax_amount', sql.Float, data.tax_amount)
        .input('gross_amount', sql.Float, data.gross_amount)
        .input('created_by', sql.Int, data.created_by)
        .input('created_at', sql.DateTime, new Date())
        .input('updated_by', sql.Int, data.updated_by)
        .input('updated_at', sql.DateTime, data.updated_at)
        .query(`
          INSERT INTO ${this.tablename} (
            base_type, base_id, freight_id, freight_name, remarks, net_amount,  tax_code, tax_rate, tax_amount, gross_amount, created_by, created_at, updated_by, updated_at
          ) OUTPUT inserted.id VALUES (
            @base_type, @base_id, @freight_id, @freight_name, @remarks, @net_amount,  @tax_code, @tax_rate, @tax_amount, @gross_amount, @created_by, @created_at, @updated_by, @updated_at
          )
        `);

      return result.recordset[0].id;
    } catch (err) {
      console.error('Error creating freight charge:', err);
      throw new Error('Error creating freight charge');
    }
  }

  static async insertMultiple(items, userId, req) {
    const pool = await getConnection(req);
    const transaction = new sql.Transaction(pool);

    try {
      await transaction.begin();

      for (const item of items) {
        const request = new sql.Request(transaction);

        request
          .input('base_type', sql.NVarChar(sql.MAX), item.base_type)
          .input('base_id', sql.Int, item.base_id)
          .input('freight_id', sql.Int, item.freight_id)
          .input('freight_name', sql.NVarChar(sql.MAX), item.freight_name)
          .input('remarks', sql.NVarChar(sql.MAX), item.remarks)
          .input('net_amount', sql.Float, item.net_amount)
          .input('tax_code', sql.Int, item.tax_code)
          .input('tax_rate', sql.Float, item.tax_rate)
          .input('tax_amount', sql.Float, item.tax_amount)
          .input('gross_amount', sql.Float, item.gross_amount)
          .input('created_by', sql.Int, userId)
          .input('created_at', sql.DateTime, new Date())
          .input('updated_by', sql.Int, item.updated_by)
          .input('updated_at', sql.DateTime, item.updated_at);

        await request.query(`
          INSERT INTO ${this.tablename} (
            base_type, base_id, freight_id, freight_name, remarks, net_amount,  tax_code, tax_rate, tax_amount, gross_amount, created_by, created_at, updated_by, updated_at
          ) VALUES (
            @base_type, @base_id, @freight_id, @freight_name, @remarks, @net_amount,  @tax_code, @tax_rate, @tax_amount, @gross_amount, @created_by, @created_at, @updated_by, @updated_at
          )
        `);
      }

      await transaction.commit();
      return true;
    } catch (err) {
      await transaction.rollback();
      console.error('Error inserting multiple freight charges:', err);
      throw new Error('Error inserting multiple freight charges');
    }
  }

  static async insertOrUpdateMultiple(base_type, base_id, items, userId, req, transaction) {
    const pool = await getConnection(req);
    //const transaction = new sql.Transaction(pool);

    try {
      //  await transaction.begin();

      for (const item of items) {
        //const request = new sql.Request(transaction);
        let request = (transaction ? new sql.Request(transaction) : pool.request())
        request
          .input('id', sql.Int, item.id)
          .input('base_type', sql.NVarChar(sql.MAX), base_type)
          .input('base_id', sql.Int, base_id)
          .input('freight_id', sql.Int, item.freight_id)
          .input('freight_name', sql.NVarChar(sql.MAX), item.freight_name)
          .input('remarks', sql.NVarChar(sql.MAX), item.remarks || null)
          .input('net_amount', sql.Float, item.net_amount || null)
          .input('tax_code', sql.Int, item.tax_code || null)
          .input('tax_rate', sql.Float, item.tax_rate || null)
          .input('tax_amount', sql.Float, item.tax_amount || null)
          .input('gross_amount', sql.Float, item.gross_amount || null)
          .input('created_by', sql.Int, userId)
          .input('created_at', sql.DateTime, new Date())
          .input('updated_by', sql.Int, item.updated_by)
          .input('updated_at', sql.DateTime, item.updated_at);

        const result = await request.query(`
          IF EXISTS (SELECT 1 FROM ${this.tablename} WHERE id = @id)
            UPDATE ${this.tablename} SET
              base_type = @base_type,
              base_id = @base_id,
              freight_id = @freight_id,
              freight_name = @freight_name,
              remarks = @remarks,
              net_amount = @net_amount,
              tax_code = @tax_code, 
              tax_rate = @tax_rate, 
              tax_amount = @tax_amount, 
              gross_amount = @gross_amount,
              updated_by = @updated_by,
              updated_at = @updated_at
            WHERE id = @id
          ELSE
            INSERT INTO ${this.tablename} (
              base_type, base_id, freight_id, freight_name, remarks, net_amount, tax_code, tax_rate, tax_amount, gross_amount, created_by, created_at, updated_by, updated_at
            ) VALUES (
              @base_type, @base_id, @freight_id, @freight_name, @remarks, @net_amount, @tax_code, @tax_rate, @tax_amount, @gross_amount, @created_by, @created_at, @updated_by, @updated_at
            )
        `);
      }

      //await transaction.commit();
      return true;
    } catch (err) {
      // await transaction.rollback();
      console.error('Error inserting or updating multiple freight charges:', err);
      throw new Error('Error inserting or updating multiple freight charges');
    }
  }

  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .query(`SELECT * FROM ${this.tablename}`);
      return result.recordset;
    } catch (err) {
      console.error('Error retrieving freight charges:', err);
      throw new Error('Error retrieving freight charges');
    }
  }

  static async getById(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`SELECT * FROM ${this.tablename} WHERE id = @id`);
      return result.recordset;
    } catch (err) {
      console.error('Error fetching freight charge by ID:', err);
      throw new Error('Error fetching freight charge by ID');
    }
  }

  static async update(id, data, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .input('base_type', sql.NVarChar(sql.MAX), data.base_type)
        .input('base_id', sql.Int, data.base_id)
        .input('freight_id', sql.Int, data.freight_id)
        .input('freight_name', sql.NVarChar(sql.MAX), data.freight_name)
        .input('remarks', sql.NVarChar(sql.MAX), data.remarks)
        .input('net_amount', sql.Int, data.net_amount)
        .input('updated_by', sql.Int, data.updated_by)
        .input('updated_at', sql.DateTime, new Date())
        .query(`
          UPDATE ${this.tablename} SET
            base_type = @base_type,
            base_id = @base_id,
            freight_id = @freight_id,
            freight_name = @freight_name,
            remarks = @remarks,
            net_amount = @net_amount,
            updated_by = @updated_by,
            updated_at = @updated_at
          WHERE id = @id
        `);

      return result.rowsAffected[0];
    } catch (err) {
      console.error('Error updating freight charge:', err);
      throw new Error('Error updating freight charge');
    }
  }

  static async delete(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
      return result.rowsAffected[0];
    } catch (err) {
      console.error('Error deleting freight charge:', err);
      throw new Error('Error deleting freight charge');
    }
  }

  static async getFreightCharges(base_type, base_id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('base_type', sql.NVarChar(sql.MAX), base_type)
        .input('base_id', sql.Int, base_id)
        .query(`SELECT A.*, B.revenue_account_id, B.expense_account_id, B.input_taxgroup_id, B.output_taxgroup_id,C.input_gl_account_id, D.output_gl_account_id
           FROM ${this.tablename} AS A  
          LEFT JOIN freight_setup AS B ON A.freight_id = B.id  
          LEFT JOIN tax_groups AS C ON C.id = B.input_taxgroup_id
          LEFT JOIN tax_groups AS D ON D.id = B.output_taxgroup_id
           WHERE A.base_type = @base_type AND A.base_id = @base_id`);
      return result.recordset;
    } catch (err) {
      console.error('Error retrieving freight charges by base_type and base_id:', err);
      throw new Error('Error retrieving freight charges by base_type and base_id');
    }
  }
}

module.exports = FreightCharges;
