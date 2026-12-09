const getConnection = require('../server');
const sql = require('mssql');

class JobOrderAmendment {
  static tablename = 'job_order_amendment';

  static async create(data, req, transaction) {
    try {
      const pool = await getConnection(req);
      let request = transaction ? new sql.Request(transaction) : pool.request();

      const result = await request
        .input('job_order_id', sql.Int, data.job_order_id)
        .input('amendment_no', sql.NVarChar, data.amendment_no)
        .input('location_id', sql.Int, data.location_id)
        .input('vendor_id', sql.Int, data.vendor_id || null)
        .input('vendor_name', sql.NVarChar, data.vendor_name || null)
        .input('job_order_no', sql.NVarChar, data.job_order_no)
        .input('order_date', sql.Date, data.order_date)
        .input('document_date', sql.Date, data.document_date)
        .input('posting_date', sql.Date, data.posting_date)
        .input('status', sql.NVarChar, data.status)
        .input('remarks', sql.NVarChar, data.remarks || null)
        .input('prepared_by', sql.Int, data.prepared_by)
        .input('color_code_by', sql.Int, data.color_code_by || null)
        .input('created_by', sql.Int, data.prepared_by || 1)
        .query(`INSERT INTO ${this.tablename} (
          job_order_id, amendment_no, location_id, vendor_id, vendor_name,
          job_order_no, order_date, document_date, posting_date, status,
          remarks, prepared_by, color_code_by, created_by
        ) VALUES (
          @job_order_id, @amendment_no, @location_id, @vendor_id, @vendor_name,
          @job_order_no, @order_date, @document_date, @posting_date, @status,
          @remarks, @prepared_by, @color_code_by, @created_by
        ); SELECT SCOPE_IDENTITY() AS id`);

      return result.recordset[0].id;
    } catch (error) {
      throw new Error(`Error creating job order amendment: ${error.message}`);
    }
  }

  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query('SELECT * FROM job_order_amendment');
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching job order amendments: ${error.message}`);
    }
  }

  static async getAllSearch(dataFilter, req) {
    try {
      const pool = await getConnection(req);
      const tablename = 'job_order_amendment';

      let query = `SELECT * FROM ${tablename} WHERE (order_date BETWEEN @startDate AND @endDate)`;
      let countQuery = `SELECT COUNT(*) AS totalRecords FROM ${tablename} WHERE (order_date BETWEEN @startDate AND @endDate)`;

      let request = pool.request();

      if (dataFilter.search?.trim()) {
        query += ` AND (job_order_no LIKE @search OR amendment_no LIKE @search)`;
        countQuery += ` AND (job_order_no LIKE @search OR amendment_no LIKE @search)`;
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
      console.error('Error searching job order amendments:', err);
      throw new Error('Error searching job order amendments');
    }
  }

  static async getById(id, req) {
    try {
      const query = `
        SELECT 
          id, job_order_id, amendment_no, location_id, vendor_id, vendor_name,
          job_order_no, FORMAT(order_date, 'yyyy-MM-dd') as order_date,
          FORMAT(document_date, 'yyyy-MM-dd') as document_date,
          FORMAT(posting_date, 'yyyy-MM-dd') as posting_date,
          status, remarks, prepared_by, color_code_by, created_by,
          FORMAT(created_at, 'yyyy-MM-dd HH:mm:ss') as created_at
        FROM ${this.tablename}
        WHERE id = @id
      `;

      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(query);

      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching job order amendment: ${error.message}`);
    }
  }

  static async update(id, data, req, transaction) {
    try {
      const pool = await getConnection(req);
      let request = transaction ? new sql.Request(transaction) : pool.request();
      await request
        .input('id', sql.Int, id)
        .input('job_order_id', sql.Int, data.job_order_id)
        .input('amendment_no', sql.NVarChar, data.amendment_no)
        .input('location_id', sql.Int, data.location_id)
        .input('vendor_id', sql.Int, data.vendor_id || null)
        .input('vendor_name', sql.NVarChar, data.vendor_name || null)
        .input('job_order_no', sql.NVarChar, data.job_order_no)
        .input('order_date', sql.Date, data.order_date)
        .input('document_date', sql.Date, data.document_date)
        .input('posting_date', sql.Date, data.posting_date)
        .input('status', sql.NVarChar, data.status)
        .input('remarks', sql.NVarChar, data.remarks || null)
        .input('prepared_by', sql.Int, data.prepared_by)
        .input('color_code_by', sql.Int, data.color_code_by || null)
        .input('updated_by', sql.Int, data.updated_by)
        .input('updated_at', sql.DateTime, new Date())
        .query(`
          UPDATE ${this.tablename}
          SET 
            job_order_id = @job_order_id,
            amendment_no = @amendment_no,
            location_id = @location_id,
            vendor_id = @vendor_id,
            vendor_name = @vendor_name,
            job_order_no = @job_order_no,
            order_date = @order_date,
            document_date = @document_date,
            posting_date = @posting_date,
            status = @status,
            remarks = @remarks,
            prepared_by = @prepared_by,
            color_code_by = @color_code_by,
            updated_by = @updated_by,
            updated_at = @updated_at
          WHERE id = @id
        `);
    } catch (error) {
      throw new Error(`Error updating job order amendment: ${error.message}`);
    }
  }
}

module.exports = JobOrderAmendment;