const getConnection = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');

class Logsheet {
  static tablename = "logsheet";

  constructor(data) {
    this.id = data.id || null;
    this.work_type = data.work_type || null;
    this.logsheet_no = data.logsheet_no || null;
    this.operator_id = data.operator_id || null;
    this.operator_name = data.operator_name || null;
    this.document_date = data.document_date || null;
    this.project_id = data.project_id || null;
    this.from_date = data.from_date || null;
    this.to_date = data.to_date || null;
    this.prepared_by = data.prepared_by || null;
    this.approved_by = data.approved_by || null;
    this.remarks = data.remarks || null;
    this.created_by = data.created_by || null;
    this.created_at = data.created_at || null;
    this.updated_by = data.updated_by || null;
    this.updated_at = data.updated_at || null;
  }

  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching logsheets: ${error.message}`);
    }
  }

  static async getById(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool
        .request()
        .input("id", sql.Int, id)
        .query(`SELECT [id]
      ,[work_type]
      ,[logsheet_no]
      ,[operator_id]
      ,[operator_name]
      ,FORMAT(document_date, 'yyyy-MM-dd') as [document_date]
      ,[project_id]
      ,FORMAT(from_date, 'yyyy-MM-dd') as [from_date]
      ,FORMAT(to_date, 'yyyy-MM-dd') as [to_date]
      ,[customer_name]
      ,[prepared_by]
      ,[approved_by]
      ,[branch_id]
      ,[remarks] FROM ${this.tablename} WHERE id = @id`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching logsheet by ID: ${error.message}`);
    }
  }

  static async insertOrUpdate(data, userId, req) {
    try {
      const pool = await getConnection(req);
      const request = pool.request();

      request
        .input("id", sql.Int, data.id || null)
        .input("work_type", sql.NVarChar, data.work_type || null)
        .input("logsheet_no", sql.NVarChar, data.logsheet_no.toString() || null)
        .input("operator_id", sql.Int, data.operator_id || null)
        .input("operator_name", sql.NVarChar, data.operator_name || null)
        .input("customer_name", sql.NVarChar, data.customer_name || null)
        .input("document_date", sql.Date, data.document_date || null)
        .input("project_id", sql.Int, data.project_id || null)
        .input("from_date", sql.Date, data.from_date || null)
        .input("to_date", sql.Date, data.to_date || null)
        .input("prepared_by", sql.Int, data.prepared_by || null)
        .input("approved_by", sql.Int, data.approved_by || null)
        .input("remarks", sql.Text, data.remarks || null)
        .input('branch_id', sql.Int, data.branch_id || null)
        .input("created_by", sql.Int, data.id ? null : userId)
        .input("created_at", sql.DateTime, data.id ? null : new Date())
        .input("updated_by", sql.Int, data.id ? userId : null)
        .input("updated_at", sql.DateTime, data.id ? new Date() : null);

      const query = `
        MERGE INTO ${this.tablename} AS Target
        USING (SELECT @id AS id) AS Source
        ON Target.id = Source.id
        WHEN MATCHED THEN 
          UPDATE SET
            work_type = @work_type,
            logsheet_no = @logsheet_no,
            operator_id = @operator_id,
            operator_name = @operator_name,
            customer_name = @customer_name,
            document_date = @document_date,
            project_id = @project_id,
            from_date = @from_date,
            to_date = @to_date,
            prepared_by = @prepared_by,
            approved_by = @approved_by,
            remarks = @remarks,
            branch_id = @branch_id,
            updated_by = @updated_by,
            updated_at = @updated_at
        WHEN NOT MATCHED THEN 
          INSERT (
            work_type, logsheet_no, operator_id, operator_name, customer_name, document_date, 
            project_id, from_date, to_date, prepared_by, approved_by, 
            remarks, created_by, created_at, branch_id
          ) VALUES (
            @work_type, @logsheet_no, @operator_id, @operator_name, @customer_name, @document_date, 
            @project_id, @from_date, @to_date, @prepared_by, @approved_by, 
            @remarks, @created_by, @created_at, @branch_id
          );
           SELECT SCOPE_IDENTITY() AS id
      `;
      const result = await request.query(query);

      // Check if result has the id
      if (result.recordset && result.recordset.length > 0) {
        return result.recordset[0].id; // Return the ID
      } else {
        throw new Error('No ID returned from query.');
      }
    } catch (error) {
      throw new Error(`Error inserting or updating logsheet: ${error.message}`);
    }
  }

  static async delete(id, req) {
    try {
      const pool = await getConnection(req);
      await pool
        .request()
        .input("id", sql.Int, id)
        .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
      return { success: true };
    } catch (error) {
      throw new Error(`Error deleting logsheet: ${error.message}`);
    }
  }

  static async getLastItem(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query(`SELECT TOP 1 * FROM ${this.tablename} ORDER BY id DESC`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching last job card: ${error.message}`);
    }
  }
  // Get records with filters (pagination and search)
  static async getAllSearch(dataFilter, req) {
    try {
      const pool = await getConnection(req);
      let query = `SELECT * FROM ${this.tablename} WHERE (document_date BETWEEN @startDate AND @endDate)`;
      let countQuery = `SELECT COUNT(*) AS totalRecords FROM ${this.tablename} WHERE (document_date BETWEEN @startDate AND @endDate)`;
      let request = pool.request();

      if (dataFilter.search) {
        query += ` AND logsheet_no = @logsheet_no`;
        countQuery += ` AND logsheet_no = @logsheet_no`;
        request.input("logsheet_no", sql.NVarChar, dataFilter.search);
      }

      if (dataFilter.status !== 'All') {
        query += ` AND status = @status`;
        countQuery += ` AND status = @status`;
        request.input("status", sql.NVarChar, dataFilter.status);
      }

      request
        .input("startDate", sql.Date, dataFilter.startDate)
        .input("endDate", sql.Date, dataFilter.endDate);

      const perPage = dataFilter.perPage || 10;
      const currentPage = dataFilter.currentPage || 1;
      const offset = (currentPage - 1) * perPage;

      query += ` ORDER BY document_date OFFSET @offset ROWS FETCH NEXT @perPage ROWS ONLY`;
      request.input("offset", sql.Int, offset).input("perPage", sql.Int, perPage);

      // Execute the count query to get the total number of records
      const countResult = await request.query(countQuery);
      const totalRecords = countResult.recordset[0].totalRecords;
      const totalPages = Math.ceil(totalRecords / perPage);

      // Execute the main query to get the paginated result set
      const result = await request.query(query);
      const recordset = result.recordset;
      console.log("query:", recordset)
      return {
        records: recordset,
        totalPages: totalPages,
        totalRecords: totalRecords,
        currentPage: currentPage,
        perPage: perPage
      };
    } catch (error) {
      throw new Error(`Error fetching paginated WorkInProgress records: ${error.message}`);
    }
  }

  static async getSearchDocumentNo(document_no, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('document_no', sql.Int, document_no)
        .query(`SELECT  [id]
      ,[work_type]
      ,[logsheet_no]
      ,[operator_id]
      ,[operator_name]
      ,FORMAT(document_date, 'yyyy-MM-dd') as [document_date]
      ,[project_id]
      ,FORMAT(from_date, 'yyyy-MM-dd') as [from_date]
      ,FORMAT(to_date, 'yyyy-MM-dd') as [to_date]
      ,[customer_name]
      ,[prepared_by]
      ,[approved_by]
      ,[branch_id]
      ,[remarks] FROM ${this.tablename} WHERE logsheet_no = @document_no`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching ${this.tablename}: ${error.message}`);
    }
  }
}

module.exports = Logsheet;
