const getConnection = require('../server');
const sql = require('mssql');

class FuelDistribute {
  static tablename = "fuel_distribute";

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
        .query(`SELECT [id], [location_id], [project_id], [vehicle_id], [fuel_type], [stock_qty], [total_qty], [remaining_qty]
      ,FORMAT(fuel_distribute_date, 'yyyy-MM-dd') as  [fuel_distribute_date] 
      ,distribute_type, supplier_name, [fuel_distribute_no]
      ,FORMAT(document_date, 'yyyy-MM-dd') as [document_date]
      ,[prepared_by], [approved_by], [approved_status], [item_id], [material_issue_id], [warehouse_id], [branch_id]
      ,[remarks], [status] FROM ${this.tablename} WHERE id = @id`);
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
        .input("distribute_type", sql.NVarChar, data.distribute_type || null)
        .input("supplier_name", sql.NVarChar, data.supplier_name || null)
        .input("fuel_distribute_date", sql.Date, data.fuel_distribute_date || null)
        .input("fuel_distribute_no", sql.NVarChar, data.fuel_distribute_no.toString() || null)
        .input("document_date", sql.Date, data.document_date || null)
        .input("prepared_by", sql.Int, data.prepared_by || null)
        .input("approved_by", sql.Int, data.approved_by || null)
        .input("location_id", sql.Int, data.location_id || null)
        .input("remarks", sql.Text, data.remarks || null)
        .input("project_id", sql.Int, data.project_id || null)
        .input("vehicle_id", sql.Int, data.vehicle_id || null)
        .input("fuel_type", sql.NVarChar, data.fuel_type || null)
        .input("stock_qty", sql.Float, data.stock_qty || null)
        .input("total_qty", sql.Float, data.total_qty || null)
        .input("remaining_qty", sql.Float, data.remaining_qty || null)
        .input("status", sql.NVarChar, data.status || null)
        .input("item_id", sql.Int, data.item_id || null)
        .input("warehouse_id", sql.Int, data.warehouse_id || null)
.input('branch_id', sql.Int, data.branch_id || null)
        .input("approved_status", sql.NVarChar, data.approved_status || null)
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
          distribute_type = @distribute_type,
          supplier_name = @supplier_name,
            fuel_distribute_date = @fuel_distribute_date,
            fuel_distribute_no = @fuel_distribute_no,
            document_date = @document_date,
            prepared_by = @prepared_by,
            approved_by = @approved_by,
            location_id = @location_id,
            project_id = @project_id, 
            vehicle_id = @vehicle_id, 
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
          INSERT (distribute_type, supplier_name, fuel_distribute_date, fuel_distribute_no, location_id, document_date, prepared_by, approved_by, project_id, 
            vehicle_id ,  fuel_type, stock_qty, total_qty, remaining_qty, remarks, status, approved_status, item_id, warehouse_id, branch_id, created_by, created_at)
          VALUES (@distribute_type, @supplier_name, @fuel_distribute_date, @fuel_distribute_no, @location_id, @document_date, @prepared_by, @approved_by, @project_id, @vehicle_id, 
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
        query += ` AND fuel_distribute_no = @fuel_distribute_no`;
        countQuery += ` AND fuel_distribute_no = @fuel_distribute_no`;
        request.input("fuel_distribute_no", sql.NVarChar, dataFilter.search);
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

      query += ` ORDER BY document_date DESC, fuel_distribute_no DESC  OFFSET @offset ROWS FETCH NEXT @perPage ROWS ONLY`;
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
        .query(`SELECT [id], [location_id], [project_id], [vehicle_id], [fuel_type], [stock_qty], [total_qty], [remaining_qty]
      ,FORMAT(fuel_distribute_date, 'yyyy-MM-dd') as  [fuel_distribute_date]
      ,[fuel_distribute_no]
      ,FORMAT(document_date, 'yyyy-MM-dd') as [document_date]
      ,[prepared_by], [approved_by], [approved_status], [item_id], [material_issue_id], [warehouse_id], [branch_id]
      ,[remarks], [status]   FROM ${this.tablename} WHERE fuel_distribute_no = @document_no`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching ${this.tablename}: ${error.message}`);
    }
  }

  static async getFuelSummaryReports(fuel_type, vehicle_id, from_date, to_date, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('fuel_type', sql.NVarChar, fuel_type)
        .input('vehicle_id', sql.Int, vehicle_id)
        .input('from_date', sql.Date, from_date)
        .input('to_date', sql.Date, to_date)

        .query(` WITH CombinedData AS (
   
                  SELECT 
                    A.vehicle_id, 
                    B.document_date, 
                    A.quantity AS in_qty, 
                    '' AS out_qty, 
                   A.prev_stock as prev_remaining_qty,
                  (A.prev_stock + A.quantity ) as remaining_qty,
	              	A.updated_at,
                   A.driver_name,
                  '' as kilometer,
                  B.location_id, 
                  B.prepared_by,
                  B.approved_by,
                    ROW_NUMBER() OVER (ORDER BY B.document_date) AS row_num  
                  FROM  tanker_fuel_transfer_items AS A
                  LEFT JOIN tanker_fuel_transfer AS B 
                    ON A.parent_id = B.id
                  WHERE B.fuel_type = @fuel_type 
                    AND A.vehicle_id = @vehicle_id 
                    AND B.status = 'Closed'
                    AND (B.document_date BETWEEN @from_date AND @to_date)
                  UNION ALL
                  
                  SELECT 
                    A.vehicle_id, 
                    B.document_date, 
                    '' AS in_qty, 
                    A.quantity AS out_qty, 
                   A.prev_remaining_qty,
                    A.remaining_qty,
                    
                    A.updated_at,
                    A.driver_name,
                  A.kilometer,
                    B.location_id, 
                  B.prepared_by,
                  B.approved_by,
                    ROW_NUMBER() OVER (ORDER BY B.document_date) AS row_num  -- To maintain row order by date
                  FROM fuel_distribute_items AS A
                  LEFT JOIN fuel_distribute AS B 
                    ON A.fuel_distribute_id = B.id
                  WHERE B.fuel_type = @fuel_type
                    AND B.vehicle_id = @vehicle_id 
                    AND B.status = 'Closed'
                    AND (B.document_date BETWEEN @from_date AND @to_date)
                )

                SELECT
                  X.vehicle_id,
                  X.document_date,
                  X.in_qty,
                  X.out_qty,
                  
                  X.updated_at,
                  X.prev_remaining_qty,
                   X.remaining_qty,
                  X.kilometer,
                  X.driver_name,
                  Y.vehicle_name, 
                  Y.registration_no,
                  Z.item_no,
                  P.name as location_name,
                  CONCAT(Q.first_name, ' ', Q.last_name) as supervisor
                FROM CombinedData  AS X 
                LEFT JOIN vehicles AS Y ON X.vehicle_id=Y.id  
                LEFT JOIN items AS Z ON Y.vehicle_id=Z.id 
                LEFT JOIN location AS P ON X.location_id=P.id 
                LEFT JOIN employee AS Q ON X.approved_by=Q.id 
                ORDER BY updated_at ASC;
                `);

      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching ${this.tablename}: ${error.message}`);
    }
  }


  static async getVehicleFuelSummaryReports(fuel_type, vehicle_id, from_date, to_date, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('fuel_type', sql.NVarChar, fuel_type)
        .input('vehicle_id', sql.Int, vehicle_id)
        .input('from_date', sql.Date, from_date)
        .input('to_date', sql.Date, to_date)

        .query(` WITH CombinedData AS (
    
                  
                  SELECT 
                    A.vehicle_id, 
                    B.document_date, 
                    '' AS in_qty, 
                    A.quantity AS out_qty, 
                   A.prev_remaining_qty,
                    '' as remaining_qty,
                    B.fuel_type,
                    A.updated_at,
                    A.driver_name,
                  A.kilometer,
                  A.site_id as location_id, 
                  B.prepared_by,
                  B.approved_by,
                    ROW_NUMBER() OVER (ORDER BY B.document_date) AS row_num  -- To maintain row order by date
                  FROM fuel_distribute_items AS A
                  LEFT JOIN fuel_distribute AS B 
                    ON A.fuel_distribute_id = B.id
                  WHERE B.fuel_type = @fuel_type
                    AND A.vehicle_id = @vehicle_id 
                    AND B.status = 'Closed'
                    AND (B.document_date BETWEEN @from_date AND @to_date)
                )

                SELECT
                  X.vehicle_id,
                  X.document_date,
                  X.in_qty,
                  X.out_qty,
                  
                  X.updated_at,
                  X.prev_remaining_qty,
                   X.remaining_qty,
                  X.kilometer,
                  X.driver_name,
                  Y.vehicle_name, 
                  Y.registration_no,
                  Z.item_no,
                  P.name as location_name,
                  CONCAT(Q.first_name, ' ', Q.last_name) as supervisor
                FROM CombinedData  AS X 
                LEFT JOIN vehicles AS Y ON X.vehicle_id=Y.id  
                LEFT JOIN items AS Z ON Y.vehicle_id=Z.id 
                LEFT JOIN location AS P ON X.location_id=P.id 
                LEFT JOIN employee AS Q ON X.approved_by=Q.id 
                ORDER BY updated_at ASC;
                `);

      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching ${this.tablename}: ${error.message}`);
    }
  }

}

module.exports = FuelDistribute;
