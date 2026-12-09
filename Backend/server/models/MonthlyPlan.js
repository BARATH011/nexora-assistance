const getConnection = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');

class MonthlyPlan {
  static tablename = 'monthly_plan';

  // Create
  static async create(data, req, request = null) {
    try {
      const poolOrRequest = request || await getConnection(req);
      const reqObj = request || poolOrRequest.request();

      const result = await reqObj
        .input('location_id', sql.Int, data.location_id)
        .input('document_no', sql.NVarChar, data.document_no.toString())
        .input('document_date', sql.Date, data.document_date)
        .input('year', sql.Int, data.year)
        .input('month', sql.Int, data.month)
        .input('operation_id', sql.Int, data.operation_id)
        .input('status', sql.NVarChar, data.status)
        .input('last_modified_date', sql.Date, data.last_modified_date || null)
        .input('last_modified_by', sql.Int, data.last_modified_by || null)
        .input('prepared_by', sql.Int, data.prepared_by || null)
        .input('approved_by', sql.Int, data.approved_by || null)
        .input('remarks', sql.Text, data.remarks || null)
        .input('created_by', sql.Int, data.created_by)
        .input('created_at', sql.DateTime, new Date())
        .input('updated_by', sql.Int, data.updated_by || null)
        .input('updated_at', sql.DateTime, data.updated_at || null)
        .query(`
          INSERT INTO ${this.tablename} (
            location_id, document_no, document_date, year, month, operation_id, status,
            last_modified_date, last_modified_by, prepared_by, approved_by, remarks,
            created_by, created_at, updated_by, updated_at
          )
          VALUES (
            @location_id, @document_no, @document_date, @year, @month, @operation_id, @status,
            @last_modified_date, @last_modified_by, @prepared_by, @approved_by, @remarks,
            @created_by, @created_at, @updated_by, @updated_at
          );
          SELECT SCOPE_IDENTITY() AS id
        `);

      return result.recordset[0].id;
    } catch (error) {
      throw new Error(`Error creating monthly plan: ${error.message}`);
    }
  }

  // Get All
  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching monthly plans: ${error.message}`);
    }
  }

  // Get By ID
  static async getById(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`SELECT  [id]
      ,[location_id]
      ,[document_no]
      ,FORMAT(document_date, 'yyyy-MM-dd') as [document_date]
      ,[year]
      ,[month]
      ,[operation_id]
      ,[status]
      ,FORMAT(last_modified_date, 'yyyy-MM-dd') as [last_modified_date]
    
      ,[last_modified_by]
      ,[prepared_by]
      ,[approved_by]
      ,[remarks] FROM ${this.tablename} WHERE id = @id`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching monthly plan: ${error.message}`);
    }
  }

  // Update
  static async update(id, data, req) {
    try {
      const pool = await getConnection(req);
      await pool.request()
        .input('id', sql.Int, id)
        .input('location_id', sql.Int, data.location_id)
        .input('document_no', sql.NVarChar, data.document_no)
        .input('document_date', sql.Date, data.document_date)
        .input('year', sql.Int, data.year)
        .input('month', sql.Int, data.month)
        .input('operation_id', sql.Int, data.operation_id)
        .input('status', sql.NVarChar, data.status)
        .input('last_modified_date', sql.Date, new Date())
        .input('last_modified_by', sql.Int, data.last_modified_by)
        .input('prepared_by', sql.Int, data.prepared_by)
        .input('approved_by', sql.Int, data.approved_by)
        .input('remarks', sql.Text, data.remarks)
        .input('updated_by', sql.Int, data.updated_by)
        .input('updated_at', sql.DateTime, new Date())
        .query(`
          UPDATE ${this.tablename}
          SET location_id = @location_id,
              document_no = @document_no,
              document_date = @document_date,
              year = @year,
              month = @month,
              operation_id = @operation_id,
              status = @status,
              last_modified_date = @last_modified_date,
              last_modified_by = @last_modified_by,
              prepared_by = @prepared_by,
              approved_by = @approved_by,
              remarks = @remarks,
              updated_by = @updated_by,
              updated_at = @updated_at
          WHERE id = @id
        `);

      return true;
    } catch (error) {
      throw new Error(`Error updating monthly plan: ${error.message}`);
    }
  }

  // Delete
  static async delete(id, req) {
    try {
      const pool = await getConnection(req);
      await pool.request()
        .input('id', sql.Int, id)
        .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
      return true;
    } catch (error) {
      throw new Error(`Error deleting monthly plan: ${error.message}`);
    }
  }

  // Get Last Item
  static async getLastItem(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query(`
        SELECT TOP 1 document_no 
        FROM ${this.tablename}
        ORDER BY id DESC
      `);

      let lastNo = result.recordset[0]?.document_no || "0";
      let nextNo = parseInt(lastNo) + 1;
      return `${nextNo}`;
    } catch (error) {
      throw new Error(`Error fetching last monthly plan: ${error.message}`);
    }
  }

  // Search with filters + pagination
  static async getAllSearch(dataFilter, req) {
    try {
      const pool = await getConnection(req);
      let query = `SELECT * FROM ${this.tablename} WHERE 1=1`;
      let countQuery = `SELECT COUNT(*) AS totalRecords FROM ${this.tablename} WHERE 1=1`;
      let params = [];

      if (dataFilter.location_id) {
        query += ' AND location_id = @location_id';
        countQuery += ' AND location_id = @location_id';
        params.push({ name: 'location_id', type: sql.Int, value: dataFilter.location_id });
      }

      if (dataFilter.status && dataFilter.status !== 'All') {
        query += ' AND status = @status';
        countQuery += ' AND status = @status';
        params.push({ name: 'status', type: sql.NVarChar, value: dataFilter.status });
      }

      if (dataFilter.year) {
        query += ' AND year = @year';
        countQuery += ' AND year = @year';
        params.push({ name: 'year', type: sql.Int, value: dataFilter.year });
      }

      if (dataFilter.month) {
        query += ' AND month = @month';
        countQuery += ' AND month = @month';
        params.push({ name: 'month', type: sql.Int, value: dataFilter.month });
      }

      // Pagination
      const perPage = dataFilter.perPage || 10;
      const currentPage = dataFilter.currentPage || 1;
      const offset = (currentPage - 1) * perPage;

      query += ` ORDER BY document_date OFFSET @offset ROWS FETCH NEXT @perPage ROWS ONLY`;
      params.push({ name: 'offset', type: sql.Int, value: offset });
      params.push({ name: 'perPage', type: sql.Int, value: perPage });

      // Execute
      const request = pool.request();
      params.forEach(param => {
        request.input(param.name, param.type, param.value);
      });

      const result = await request.query(query);
      const records = result.recordset;

      const countResult = await pool.request().query(countQuery);
      const totalRecords = countResult.recordset[0].totalRecords;
      const totalPages = Math.ceil(totalRecords / perPage);

      return { records, totalPages, totalRecords, currentPage, perPage };
    } catch (error) {
      throw new Error(`Error searching monthly plans: ${error.message}`);
    }
  }
}

module.exports = MonthlyPlan;
