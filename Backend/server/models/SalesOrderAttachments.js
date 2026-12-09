// models/SalesOrderAttachments.js
const getConnection = require('../server');
const sql = require('mssql');

class SalesOrderAttachments {

  static async insert(fileData, req) {
    const pool = await getConnection(req);
    const result = await pool.request()
      .input('document_no',   sql.NVarChar, fileData.document_no || null)
      .input('document_id',   sql.Int,      null)          
      .input('parent_id',     sql.Int,      0)            
      .input('document_type', sql.NVarChar, fileData.document_type || 'sales_order')
      .input('filename',      sql.VarChar,  fileData.filename)
      .input('filepath',      sql.VarChar,  fileData.filepath)
      .input('filetype',      sql.NVarChar, fileData.filetype)
      .input('size',          sql.Int,      fileData.size)
      .input('created_by',    sql.Int,      fileData.user_id)
      .query(`
        INSERT INTO sales_order_attachments
          (document_no, document_id, parent_id, document_type,
           filename, filepath, filetype, size, created_by)
        VALUES
          (@document_no, @document_id, @parent_id, @document_type,
           @filename, @filepath, @filetype, @size, @created_by);
        SELECT SCOPE_IDENTITY() AS id;
      `);
    return result.recordset[0];
  }


  static async updateDocumentId(document_no, document_id, req, transaction) {
    const pool = await getConnection(req);
    const request = transaction ? new sql.Request(transaction) : pool.request();
    await request
      .input('document_no', sql.NVarChar, document_no)
      .input('document_id', sql.Int,      document_id)
      .query(`
        UPDATE sales_order_attachments
        SET    document_id = @document_id
        WHERE  document_no = @document_no
          AND  parent_id   = 0
          AND  document_id IS NULL
      `);
  }

  static async getByDocumentNo(document_no, req) {
    const pool = await getConnection(req);
    const result = await pool.request()
      .input('document_no', sql.NVarChar, document_no)
      .query(`SELECT * FROM sales_order_attachments WHERE document_no = @document_no`);
    return result.recordset;
  }

  static async getByDocumentId(document_id, req) {
    const pool = await getConnection(req);
    const result = await pool.request()
      .input('document_id', sql.Int, document_id)
      .query(`SELECT * FROM sales_order_attachments WHERE document_id = @document_id`);
    return result.recordset;
  }

  static async delete(id, req) {
    const pool = await getConnection(req);
    await pool.request()
      .input('id', sql.Int, id)
      .query(`DELETE FROM sales_order_attachments WHERE id = @id`);
  }
}

module.exports = SalesOrderAttachments;