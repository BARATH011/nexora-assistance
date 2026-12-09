const getConnection = require('../server');
const sql = require('mssql');

class Mobilization {
  static tablename = "mobilization";

  // Get all records
  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching all mobilizations: ${error.message}`);
    }
  }

  // Get record by ID
  static async getById(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool
        .request()
        .input("id", sql.Int, id)
        .query(`SELECT [id]
      ,[location_id]
      ,[mobilization_no]
      ,[from_project_id]
      ,[to_project_id]
      ,FORMAT(document_date, 'yyyy-MM-dd') as [document_date]
      ,[prepared_by]
      ,[approved_by]
      ,[branch_id]
      ,[remarks] FROM ${this.tablename} WHERE id = @id`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching mobilization by ID: ${error.message}`);
    }
  }

  // Insert or update record
  static async insertOrUpdate(data, userId, req) {
    try {
      const pool = await getConnection(req);
      const request = pool.request();
      request
        .input("id", sql.Int, data.id || null)
        .input('location_id', sql.Int, data.location_id || null)
        .input('mobilization_no', sql.NVarChar, data.mobilization_no.toString())
        .input('from_project_id', sql.Int, data.from_project_id || null)
        .input('to_project_id', sql.Int, data.to_project_id || null)
        .input('document_date', sql.Date, data.document_date)
        .input('prepared_by', sql.Int, data.prepared_by || null)
        .input('approved_by', sql.Int, data.approved_by || null)
        .input('branch_id', sql.Int, data.branch_id || null)
        .input("remarks", sql.Text, data.remarks || null)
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
            location_id = @location_id,
            mobilization_no = @mobilization_no,
            from_project_id = @from_project_id,
            to_project_id = @to_project_id,
            document_date = @document_date,
            prepared_by = @prepared_by,
            approved_by = @approved_by,
            remarks = @remarks,
            branch_id = @branch_id,
            updated_by = @updated_by,
            updated_at = GETDATE()
        WHEN NOT MATCHED THEN 
          INSERT (
            location_id, mobilization_no, from_project_id, to_project_id,
            document_date, prepared_by, approved_by, remarks, branch_id,
            created_by, created_at
          ) VALUES (
            @location_id, @mobilization_no, @from_project_id, @to_project_id,
            @document_date, @prepared_by, @approved_by, @remarks, @branch_id,
            @created_by, GETDATE()
          );
      `;
      await request.query(query);
      return { success: true };
    } catch (error) {
      throw new Error(`Error inserting or updating mobilization: ${error.message}`);
    }
  }

  // Get the last inserted item
  static async getLastItem(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool
        .request()
        .query(`SELECT TOP 1 * FROM ${this.tablename} ORDER BY id DESC`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching the last mobilization item: ${error.message}`);
    }
  }

  // Delete a record by ID
  static async delete(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool
        .request()
        .input("id", sql.Int, id)
        .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
      return result.rowsAffected[0] > 0;
    } catch (error) {
      throw new Error(`Error deleting mobilization: ${error.message}`);
    }
  }

  // Search for records with filters
  // Get records with filters (pagination and search)
  static async getAllSearch(dataFilter, req) {
    try {
      const pool = await getConnection(req);
      let query = `SELECT * FROM ${this.tablename} WHERE (document_date BETWEEN @startDate AND @endDate)`;
      let countQuery = `SELECT COUNT(*) AS totalRecords FROM ${this.tablename} WHERE (document_date BETWEEN @startDate AND @endDate)`;
      let request = pool.request();

      if (dataFilter.search) {
        query += ` AND mobilization_no = @mobilization_no`;
        countQuery += ` AND mobilization_no = @mobilization_no`;
        request.input("mobilization_no", sql.NVarChar, dataFilter.search);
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
          ,[location_id]
          ,[mobilization_no]
          ,[from_project_id]
          ,[to_project_id]
          ,FORMAT(document_date, 'yyyy-MM-dd') as [document_date]
          ,[prepared_by]
          ,[approved_by]
          ,[branch_id]
          ,[remarks] FROM ${this.tablename} WHERE plan_no = @document_no`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching ${this.tablename}: ${error.message}`);
    }
  }
}

module.exports = Mobilization;
