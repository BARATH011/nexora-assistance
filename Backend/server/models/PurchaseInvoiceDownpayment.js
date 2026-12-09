const sql = require('mssql');
const getConnection = require('../server'); // Adjust the path to your connection file

class PurchaseInvoiceDownpayment {
  static tableName = 'purchase_invoice_downpayment';

   static async insertOrUpdateMultiple(parent_id, records, created_by, req, transaction) {
    try {
        const pool = await getConnection(req);
        console.table(records);
        
        for (const data of records) {
            let request = transaction ? new sql.Request(transaction) : pool.request();
            await request
                .input('id', sql.NVarChar, data.id || null)
                .input('parent_id', sql.Int, parent_id || null)
                .input('document_type', sql.NVarChar, data.document_type || null)
                .input('document_id', sql.Int, data.document_id || null)
                .input('vendor_id', sql.Int, data.vendor_id || null)
                .input('total_advance_amount', sql.Float, data.total_advance_amount || null)
                .input('amount', sql.Float, data.amount || null)
                .input('status', sql.NVarChar, data.status || null)
                .input('created_by', sql.Int, created_by)
                .input('updated_by', sql.Int, created_by)
                .input('updated_at', sql.DateTime, new Date())
                .query(`
                    MERGE ${this.tableName} AS target
                    USING (SELECT @id AS id, @parent_id AS parent_id) AS source
                    ON (target.id = source.id AND target.parent_id = source.parent_id)
                    WHEN MATCHED THEN
                        UPDATE SET
                            parent_id = @parent_id,
                            document_type = @document_type,
                            document_id = @document_id,
                            vendor_id = @vendor_id,
                            total_advance_amount = @total_advance_amount,
                            amount = @amount,
                            status = @status,
                            updated_by = @updated_by,
                            updated_at = @updated_at
                    WHEN NOT MATCHED THEN
                        INSERT (parent_id, document_type, document_id, vendor_id, 
                                total_advance_amount, amount, status, created_by)
                        VALUES (@parent_id, @document_type, @document_id, @vendor_id, 
                                @total_advance_amount, @amount, @status, @created_by);
                `);
        }

        return true;
    } catch (error) {
        if (transaction) await transaction.rollback();
        throw new Error(`Error inserting or updating multiple records: ${error.message}`);
    }
}

  // Create or Update Bank Record
  static async insertOrUpdate(data, userId, req) {
    const pool = await getConnection(req);
    const transaction = new sql.Transaction(pool);

    try {
      await transaction.begin();

      const request = new sql.Request(transaction);

      request
        .input('id', sql.Int, data.id || null)
        .input('parent_type', sql.NVarChar, data.parent_type || null)
        .input('parent_id', sql.Int, data.parent_id || null)
        .input('document_type', sql.NVarChar, data.document_type || null)
        .input('document_id', sql.Int, data.document_id || null)

        .input('vendor_id', sql.Int, data.vendor_id || null)
        .input('total_advance_amount', sql.Float, data.total_advance_amount || null)
        .input('amount', sql.Float, data.amount || null)

        .input('status', sql.NVarChar, data.status || null)

        .input('created_by', sql.Int, userId || null)
        .input('created_at', sql.DateTime, new Date())
        .input('updated_by', sql.Int, userId || null)
        .input('updated_at', sql.DateTime, new Date());

      const result = await request.query(`
        IF EXISTS (SELECT 1 FROM ${this.tableName} WHERE id = @id)
          UPDATE ${this.tableName} SET
            parent_type = @parent_type, 
           parent_id = @parent_id,
           document_type = @document_type,
           document_id = @document_id,
           vendor_id = @vendor_id,
           total_advance_amount = @total_advance_amount,
           amount = @amount,
           status = @status,
            updated_by = @updated_by
          
          WHERE id = @id
        ELSE
          INSERT INTO ${this.tableName} ([parent_type]
           ,[parent_id]
           ,[document_type]
           ,[document_id]
           ,[vendor_id]
           ,[total_advance_amount]
           ,[amount]
           ,[status], [created_by])
          VALUES (@parent_type
           ,@parent_id
           ,@document_type
           ,@document_id
           ,@vendor_id
           ,@total_advance_amount
           ,@amount
           ,@status
            @created_by);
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
    const result = await pool.request().query(`SELECT A.* FROM ${this.tableName} as A `);
    return result.recordset;
  }


  // Get bank record by ID
  static async getById(id, req) {
    const pool = await getConnection(req);
    const result = await pool.request()
      .input('id', sql.Int, id)
      .query(`SELECT * FROM ${this.tableName} WHERE id = @id`);
    return result.recordset[0];
  }

   // Get bank record by ID
  static async getByParentId(id, req) {
    const pool = await getConnection(req);
    const result = await pool.request()
      .input('id', sql.Int, id)
      .query(`SELECT A.*,  B.code as vendor_code,B.name as vendor_name, C.invoice_no as document_no FROM ${this.tableName} AS A 
        LEFT JOIN businesspartners as B ON A.vendor_id = B.id 
        LEFT JOIN purchase_advancepay as C ON A.document_id = C.id
        WHERE A.parent_id = @id`);
    return result.recordset[0];
  }

  // Delete bank record by ID
  static async delete(id, req) {
    const pool = await getConnection(req);
    await pool.request()
      .input('id', sql.Int, id)
      .query(`DELETE FROM ${this.tableName} WHERE id = @id`);
  }

   static async getByParentId(id, req) {
    const pool = await getConnection(req);
    const result = await pool.request()
      .input('id', sql.Int, id)
      .query(`SELECT A.*,  B.code as vendor_code,B.name as vendor_name, C.invoice_no as document_no FROM ${this.tableName} AS A 
        LEFT JOIN businesspartners as B ON A.vendor_id = B.id 
        LEFT JOIN purchase_advancepay as C ON A.document_id = C.id
        WHERE A.parent_id = @id`);
    return result.recordset;
  }
}

module.exports = PurchaseInvoiceDownpayment;
