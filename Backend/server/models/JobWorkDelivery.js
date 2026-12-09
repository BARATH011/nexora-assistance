const getConnection = require('../server');
const sql = require('mssql');

class JobWorkDelivery {
  static tablename = 'job_work_delivery';

  static async create(data, req, transaction) {
    try {
      const pool = await getConnection(req);
      let request = transaction ? new sql.Request(transaction) : pool.request();

      const result = await request
        .input('company_code', sql.Int, data.company_code)
        .input('company_name', sql.NVarChar, data.company_name)
        .input('job_work_order_id', sql.Int, data.job_work_order_id)
        .input('job_delivery_no', sql.NVarChar, data.job_delivery_no)
        .input('delivery_date', sql.Date, data.delivery_date)
        .input('posting_date', sql.Date, data.posting_date)
        .input('status', sql.NVarChar, data.status)
        .input('prepared_by', sql.Int, data.prepared_by)
        .input('additional_remarks', sql.NVarChar, data.additional_remarks || null)
        .input('remarks', sql.NVarChar, data.remarks || null)
        .input('created_by', sql.Int, data.created_by)
        .query(`INSERT INTO ${this.tablename} (
          company_code, company_name, job_work_order_id, job_delivery_no, delivery_date,
          posting_date, status, prepared_by, additional_remarks, remarks, created_by
        ) VALUES (
          @company_code, @company_name, @job_work_order_id, @job_delivery_no, @delivery_date,
          @posting_date, @status, @prepared_by, @additional_remarks, @remarks, @created_by
        ); SELECT SCOPE_IDENTITY() AS id`);

      return result.recordset[0].id;
    } catch (error) {
      throw new Error(`Error creating job work delivery: ${error.message}`);
    }
  }

  static async getAllSearch(dataFilter, req) {
    try {
      const pool = await getConnection(req);
      const tablename = 'job_work_delivery';

      let query = `SELECT * FROM ${tablename} WHERE (delivery_date BETWEEN @startDate AND @endDate)`;
      let countQuery = `SELECT COUNT(*) AS totalRecords FROM ${tablename} WHERE (delivery_date BETWEEN @startDate AND @endDate)`;

      let request = pool.request();

      // Search by delivery number
      if (dataFilter.search?.trim()) {
        query += ` AND job_delivery_no LIKE @search`;
        countQuery += ` AND job_delivery_no LIKE @search`;
        request.input("search", sql.NVarChar, `%${dataFilter.search.trim()}%`);
      }

      // Filter by status
      if (dataFilter.status && dataFilter.status !== 'All') {
        query += ` AND status = @status`;
        countQuery += ` AND status = @status`;
        request.input("status", sql.NVarChar, dataFilter.status);
      }


      request
        .input("startDate", sql.Date, dataFilter.startDate)
        .input("endDate", sql.Date, dataFilter.endDate);

      // Pagination
      const perPage = dataFilter.perPage || 50;
      const currentPage = dataFilter.currentPage || 1;
      const offset = (currentPage - 1) * perPage;

      query += ` ORDER BY id DESC OFFSET @offset ROWS FETCH NEXT @perPage ROWS ONLY`;
      request
        .input("offset", sql.Int, offset)
        .input("perPage", sql.Int, perPage);

      // Get total count
      const countResult = await request.query(countQuery);
      const totalRecords = countResult.recordset[0].totalRecords;
      const totalPages = Math.ceil(totalRecords / perPage);

      // Get paginated results
      const result = await request.query(query);

      return {
        records: result.recordset,
        totalPages,
        totalRecords,
        currentPage,
        perPage
      };
    } catch (err) {
      console.error('Error searching job work deliveries:', err);
      throw new Error('Error searching job work deliveries');
    }
  }


  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching job work orders: ${error.message}`);
    }
  }


  static async getById(id, req) {
    console.log("id", id);
    try {
      const query = `
      SELECT 
        id, company_code, company_name, job_delivery_no, job_work_order_id, 
        FORMAT(delivery_date, 'yyyy-MM-dd') as delivery_date,
        status, prepared_by,   additional_remarks,
          created_by,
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
      throw new Error(`Error fetching job work order: ${error.message}`);
    }
  }


  static async update(id, data, req, transaction) {
    try {
      const pool = await getConnection(req);
      let request = transaction ? new sql.Request(transaction) : pool.request();
      await request
        .input('id', sql.Int, id)
        .input('company_code', sql.Int, data.company_code)
        .input('company_name', sql.NVarChar, data.company_name)
        .input('job_work_order_id', sql.Int, data.job_work_order_id)
        .input('job_delivery_no', sql.NVarChar, data.job_delivery_no)
        .input('delivery_date', sql.Date, data.delivery_date)
        .input('status', sql.NVarChar, data.status)
        .input('prepared_by', sql.Int, data.prepared_by)
        .input('color_code_by', sql.NVarChar, data.color_code_by || null)
        .input('additional_remarks', sql.NVarChar, data.additional_remarks || null)
        .input('vendor_id', sql.Int, data.vendor_id || null)
        .input('updated_by', sql.Int, data.updated_by)
        .input('updated_at', sql.DateTime, new Date())
        .query(`
        UPDATE ${this.tablename}
        SET 
          company_code = @company_code,
          company_name = @company_name,
          job_work_order_id = @job_work_order_id,
          job_delivery_no = @job_delivery_no,
          delivery_date = @delivery_date,
        
          status = @status,
          prepared_by = @prepared_by,
          additional_remarks = @additional_remarks,
          updated_by = @updated_by,
          updated_at = @updated_at
        WHERE id = @id
      `);
    } catch (error) {
      throw new Error(`Error updating material receipt: ${error.message}`);
    }
  }

}

module.exports = JobWorkDelivery;