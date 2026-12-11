
const getConnection = require('../server');
const sql = require('mssql');

class Inspection {
  static tablename = 'inspections';

  static async create(data, req, transaction) {
    try {
      const pool = await getConnection(req);
      let request = transaction ? new sql.Request(transaction) : pool.request();

      const result = await request
        .input('document_no', sql.NVarChar, data.document_no)
        .input('document_date', sql.Date, data.document_date)
        .input('posting_date', sql.Date, data.posting_date)
        .input('status', sql.NVarChar, data.status)
        .input('shift', sql.NVarChar, data.shift)
        .input('item_code', sql.NVarChar, data.item_code)
        .input('item_name', sql.NVarChar, data.item_name)
        .input('operation_id', sql.Int, data.operation_id)
        .input('operation_name', sql.NVarChar, data.operation_name)
        .input('created_by', sql.Int, data.created_by)
        .query(`INSERT INTO ${this.tablename} (
          document_no, document_date, posting_date, status, shift,
          item_code, item_name, operation_id, operation_name, created_by
        ) VALUES (
          @document_no, @document_date, @posting_date, @status, @shift,
          @item_code, @item_name, @operation_id, @operation_name, @created_by
        ); SELECT SCOPE_IDENTITY() AS id`);

      return result.recordset[0].id;
    } catch (error) {
      throw new Error(`Error creating inspection: ${error.message}`);
    }
  }

  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query(`
        SELECT 
          id, document_no, 
          FORMAT(document_date, 'yyyy-MM-dd') as document_date,
          FORMAT(posting_date, 'yyyy-MM-dd') as posting_date,
          status, shift, item_code, item_name, operation_id, operation_name
        FROM ${this.tablename}
        ORDER BY id DESC
      `);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching inspections: ${error.message}`);
    }
  }

  static async getAllSearch(dataFilter, req) {
    try {
      const pool = await getConnection(req);
      let query = `SELECT * FROM ${this.tablename} WHERE (document_date BETWEEN @startDate AND @endDate)`;
      let countQuery = `SELECT COUNT(*) AS totalRecords FROM ${this.tablename} WHERE (document_date BETWEEN @startDate AND @endDate)`;

      let request = pool.request();

      if (dataFilter.search?.trim()) {
        query += ` AND (document_no LIKE @search OR item_name LIKE @search)`;
        countQuery += ` AND (document_no LIKE @search OR item_name LIKE @search)`;
        request.input("search", sql.NVarChar, `%${dataFilter.search.trim()}%`);
      }

      if (dataFilter.status && dataFilter.status !== 'All') {
        query += ` AND status = @status`;
        countQuery += ` AND status = @status`;
        request.input("status", sql.NVarChar, dataFilter.status);
      }

      request
        .input("startDate", sql.Date, dataFilter.startDate)
        .input("endDate", sql.Date, dataFilter.endDate);

      const perPage = dataFilter.perPage || 50;
      const currentPage = dataFilter.currentPage || 1;
      const offset = (currentPage - 1) * perPage;

      query += ` ORDER BY id DESC OFFSET @offset ROWS FETCH NEXT @perPage ROWS ONLY`;
      request
        .input("offset", sql.Int, offset)
        .input("perPage", sql.Int, perPage);

      const countResult = await request.query(countQuery);
      const totalRecords = countResult.recordset[0].totalRecords;
      const totalPages = Math.ceil(totalRecords / perPage);

      const result = await request.query(query);

      return {
        records: result.recordset,
        totalPages,
        totalRecords,
        currentPage,
        perPage
      };
    } catch (err) {
      console.error('Error searching inspections:', err);
      throw new Error('Error searching inspections');
    }
  }

  static async getById(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`
          SELECT 
            id, document_no, 
            FORMAT(document_date, 'yyyy-MM-dd') as document_date,
            FORMAT(posting_date, 'yyyy-MM-dd') as posting_date,
            status, shift, item_code, item_name, operation_id, operation_name,
            created_by, created_at
          FROM ${this.tablename}
          WHERE id = @id
        `);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching inspection: ${error.message}`);
    }
  }

  static async update(id, data, req, transaction) {
    try {
      const pool = await getConnection(req);
      let request = transaction ? new sql.Request(transaction) : pool.request();
      
      await request
        .input('id', sql.Int, id)
        .input('document_no', sql.NVarChar, data.document_no)
        .input('document_date', sql.Date, data.document_date)
        .input('posting_date', sql.Date, data.posting_date)
        .input('status', sql.NVarChar, data.status)
        .input('shift', sql.NVarChar, data.shift)
        .input('item_code', sql.NVarChar, data.item_code)
        .input('item_name', sql.NVarChar, data.item_name)
        .input('operation_id', sql.Int, data.operation_id)
        .input('operation_name', sql.NVarChar, data.operation_name)
        .input('updated_by', sql.Int, data.updated_by)
        .input('updated_at', sql.DateTime, new Date())
        .query(`
          UPDATE ${this.tablename}
          SET 
            document_no = @document_no,
            document_date = @document_date,
            posting_date = @posting_date,
            status = @status,
            shift = @shift,
            item_code = @item_code,
            item_name = @item_name,
            operation_id = @operation_id,
            operation_name = @operation_name,
            updated_by = @updated_by,
            updated_at = @updated_at
          WHERE id = @id
        `);
    } catch (error) {
      throw new Error(`Error updating inspection: ${error.message}`);
    }
  }

  static async delete(id, req) {
    try {
      const pool = await getConnection(req);
      await pool.request()
        .input('id', sql.Int, id)
        .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
    } catch (error) {
      throw new Error(`Error deleting inspection: ${error.message}`);
    }
  }
}

module.exports = Inspection;