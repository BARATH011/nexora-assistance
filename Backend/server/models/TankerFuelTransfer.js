const getConnection = require('../server');
const sql = require('mssql');

class TankerFuelTransfer {
  static tablename = "tanker_fuel_transfer";

  // Get all records
  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching all fuel distributions: ${error.message}`);
    }
  }

  // Get record by ID
  static async getById(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input("id", sql.Int, id)
        .query(`SELECT  [id]
      ,[fuel_type]
      ,[item_id]
      ,[location_id]
      ,[warehouse_id]
      ,FORMAT(fuel_distribute_date, 'yyyy-MM-dd') as  [fuel_distribute_date]
      ,[document_no]
      ,FORMAT(document_date, 'yyyy-MM-dd') as [document_date]
      ,[status]
      ,[stock_qty]
      ,[total_qty]
      ,[remaining_qty]
      ,[prepared_by]
      ,[approved_by]
      ,[remarks]
      ,[created_by]
      ,[created_at]
      ,[updated_by]
      ,[updated_at]
      ,[approved_status]
      ,[material_issue_id]
      ,[branch_id]
      FROM ${this.tablename} WHERE id = @id`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching fuel distribution by ID: ${error.message}`);
    }
  }

  // Insert or Update a record
  static async insertOrUpdate(data, userId, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()

        .input("id", sql.Int, data.id || null)
        .input("fuel_distribute_date", sql.Date, data.fuel_distribute_date || null)
        .input("document_no", sql.NVarChar, data.document_no.toString() || null)
        .input("document_date", sql.Date, data.document_date || null)
        .input("location_id", sql.Int, data.location_id || null)
        .input("warehouse_id", sql.Int, data.warehouse_id || null)
        .input("item_id", sql.Int, data.item_id || null)
        .input("fuel_type", sql.NVarChar, data.fuel_type || null)
        .input("stock_qty", sql.Float, data.stock_qty || null)
        .input("total_qty", sql.Float, data.total_qty || null)
        .input("remaining_qty", sql.Float, data.remaining_qty || null)
        .input("status", sql.NVarChar, data.status || null)
        .input("prepared_by", sql.Int, data.prepared_by || null)
        .input("approved_by", sql.Int, data.approved_by || null)
        .input("approved_status", sql.NVarChar, data.approved_status || null)
        .input("remarks", sql.Text, data.remarks || null)
        .input('branch_id', sql.Int, data.branch_id || null)
        .input("created_by", sql.Int, data.id ? null : userId)
        .input("updated_by", sql.Int, data.id ? userId : null)
        .input("created_at", sql.DateTime, data.id ? null : new Date())
        .input("updated_at", sql.DateTime, data.id ? new Date() : null)

        .query(`
        MERGE INTO ${this.tablename} AS Target
        USING (SELECT @id AS id) AS Source
        ON Target.id = Source.id
        WHEN MATCHED THEN 
          UPDATE SET 
            fuel_distribute_date = @fuel_distribute_date,
            document_no = @document_no,
            document_date = @document_date,
            prepared_by = @prepared_by,
            approved_by = @approved_by,
            location_id = @location_id,
            fuel_type = @fuel_type,
            stock_qty = @stock_qty,
            total_qty = @total_qty,
            remaining_qty = @remaining_qty,
            item_id = @item_id,
            warehouse_id = @warehouse_id,
            remarks = @remarks,
             status = @status,
             approved_status = @approved_status,
             branch_id = @branch_id,
            updated_by = @updated_by,
            updated_at = GETDATE()
        WHEN NOT MATCHED THEN   
          INSERT (fuel_distribute_date, document_no, location_id, document_date, prepared_by, approved_by,  
              fuel_type, stock_qty, total_qty, remaining_qty, remarks, status, approved_status, item_id, warehouse_id, branch_id, created_by, created_at)
          VALUES (@fuel_distribute_date, @document_no, @location_id, @document_date, @prepared_by, @approved_by, 
           @fuel_type, @stock_qty, @total_qty,  @remaining_qty, @remarks, @status, @approved_status, @item_id, @warehouse_id, @branch_id, @created_by, GETDATE());
          SELECT SCOPE_IDENTITY() AS id
      `);

      // Check if result has the id
      if (result.recordset && result.recordset.length > 0) {
        return result.recordset[0].id; // Return the ID
      } else {
        throw new Error('No ID returned from query.');
      }
    } catch (error) {
      throw new Error(`Error inserting or updating fuel distribution: ${error.message}`);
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

  // Delete a record
  static async delete(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().input("id", sql.Int, id).query(`DELETE FROM ${this.tablename} WHERE id = @id`);
      return result;
    } catch (error) {
      throw new Error(`Error deleting fuel distribution: ${error.message}`);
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
      throw new Error(`Error fetching paginated fuel distribution records: ${error.message}`);
    }
  }

  static async updateMaterialIssueNo(fuel_distribute_id, material_issue_id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('fuel_distribute_id', sql.Int, fuel_distribute_id)
        .input('material_issue_id', sql.Int, material_issue_id)
        .query(`
          UPDATE ${this.tablename} SET
            material_issue_id = @material_issue_id
          WHERE id = @fuel_distribute_id
        `);

      return result.rowsAffected[0];
    } catch (err) {
      console.error('Error updating  fuel_distribute_id:', err);
      throw new Error('Error updating fuel_distribute_id');
    }
  }

  static async getSearchDocumentNo(document_no, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('document_no', sql.Int, document_no)
        .query(`SELECT [id], [location_id], [fuel_type], [stock_qty], [total_qty], [remaining_qty]
      ,FORMAT(fuel_distribute_date, 'yyyy-MM-dd') as  [fuel_distribute_date]
      ,[document_no]
      ,FORMAT(document_date, 'yyyy-MM-dd') as [document_date]
      ,[prepared_by], [approved_by], [approved_status], [item_id], [material_issue_id], [warehouse_id], [branch_id]
      ,[remarks], [status]   FROM ${this.tablename} WHERE document_no = @document_no`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching ${this.tablename}: ${error.message}`);
    }
  }

}

module.exports = TankerFuelTransfer;
