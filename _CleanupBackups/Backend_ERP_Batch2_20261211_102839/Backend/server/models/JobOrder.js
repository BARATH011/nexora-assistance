const getConnection = require('../server');
const sql = require('mssql');

class JobOrder {
  static tablename = 'job_order';

  static async create(data, req, transaction) {
    try {
      const pool = await getConnection(req);
      let request = transaction ? new sql.Request(transaction) : pool.request();

      const result = await request
        .input('location_id', sql.Int, data.location_id)
        .input('job_order_no', sql.NVarChar, data.job_order_no)
        .input('order_date', sql.Date, data.order_date)
        .input('required_date', sql.Date, data.required_date)
        .input('vendor_id', sql.NVarChar(50), data.vendor_id || null)
        .input('work_order_id', sql.Int, data.work_order_id || null)
        .input('priority', sql.NVarChar, data.priority || 'Normal')
        .input('status', sql.NVarChar, data.status || 'Draft')
        .input('remarks', sql.NVarChar, data.remarks || null)
        .input('prepared_by', sql.Int, data.prepared_by)
        .input('color_code_by', sql.Int, data.color_code_by || null)
        .input('created_by', sql.Int, data.created_by)
        .query(`INSERT INTO ${this.tablename} (
          location_id, job_order_no, order_date, required_date, vendor_id, 
          work_order_id, priority, status, remarks, prepared_by, 
          color_code_by, created_by
        ) VALUES (
          @location_id, @job_order_no, @order_date, @required_date, @vendor_id, 
          @work_order_id, @priority, @status, @remarks, @prepared_by, 
          @color_code_by, @created_by
        ); SELECT SCOPE_IDENTITY() AS id`);

      return result.recordset[0].id;
    } catch (error) {
      throw new Error(`Error creating job order: ${error.message}`);
    }
  }

  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query('SELECT * FROM job_order');
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching job orders: ${error.message}`);
    }
  }
  static async getPendingList(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query(`select distinct A.* from job_order A
                                                  LEFT JOIN job_order_dc_routings AS B ON B.job_order_id=A.id
                                                  WHERE ISNULL(B.job_order_qty,0) - ISNULL(B.job_order_dc_qty,0) > 0`);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching job orders: ${error.message}`);
    }
  }

  static async getAllSearch(dataFilter, req) {
    try {
      const pool = await getConnection(req);
      const tablename = 'job_order';

      let query = `SELECT * FROM ${tablename} WHERE (order_date BETWEEN @startDate AND @endDate)`;
      let countQuery = `SELECT COUNT(*) AS totalRecords FROM ${tablename} WHERE (order_date BETWEEN @startDate AND @endDate)`;

      let request = pool.request();

      if (dataFilter.search?.trim()) {
        query += ` AND (job_order_no LIKE @search OR work_order_id LIKE @search)`;
        countQuery += ` AND (job_order_no LIKE @search OR work_order_id LIKE @search)`;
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
      console.error('Error searching job orders:', err);
      throw new Error('Error searching job orders');
    }
  }

  static async getById(id, req) {
    try {
      const query = `
        SELECT 
          id, location_id, job_order_no, 
          FORMAT(order_date, 'yyyy-MM-dd') as order_date,
          FORMAT(required_date, 'yyyy-MM-dd') as required_date,
          vendor_id, work_order_id, priority, status, remarks,
          prepared_by, color_code_by, created_by,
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
      throw new Error(`Error fetching job order: ${error.message}`);
    }
  }

  static async update(id, data, req, transaction) {
    try {
      const pool = await getConnection(req);
      let request = transaction ? new sql.Request(transaction) : pool.request();
      
      await request
        .input('id', sql.Int, id)
        .input('location_id', sql.Int, data.location_id)
        .input('job_order_no', sql.NVarChar, data.job_order_no)
        .input('order_date', sql.Date, data.order_date)
        .input('required_date', sql.Date, data.required_date)
       .input('vendor_id', sql.Int, data.vendor_id || null)
        .input('work_order_id', sql.NVarChar, data.work_order_id || null)
        .input('priority', sql.NVarChar, data.priority || 'Normal')
        .input('status', sql.NVarChar, data.status || 'Draft')
        .input('remarks', sql.NVarChar, data.remarks || null)
        .input('prepared_by', sql.Int, data.prepared_by)
        .input('color_code_by', sql.Int, data.color_code_by || null)
        .input('updated_by', sql.Int, data.updated_by)
        .input('updated_at', sql.DateTime, new Date())
        .query(`
          UPDATE ${this.tablename}
          SET 
            location_id = @location_id,
            job_order_no = @job_order_no,
            order_date = @order_date,
            required_date = @required_date,
            vendor_id = @vendor_id,
            work_order_id = @work_order_id,
            priority = @priority,
            status = @status,
            remarks = @remarks,
            prepared_by = @prepared_by,
            color_code_by = @color_code_by,
            updated_by = @updated_by,
            updated_at = @updated_at
          WHERE id = @id
        `);
    } catch (error) {
      throw new Error(`Error updating job order: ${error.message}`);
    }
  }
}

module.exports = JobOrder;