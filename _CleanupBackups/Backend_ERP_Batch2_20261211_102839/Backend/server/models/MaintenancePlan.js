const getConnection = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');

class MaintenancePlan {

  static tablename = "maintenance_plan";


  /**
   * Retrieve all maintenance plans
   */
  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool
        .request()
        .query(`SELECT A.* FROM ${this.tablename} AS A`);
      // .query(`SELECT A.*, B.freq_in_kmhr, B.freq_type, B.frequency FROM ${this.tablename} AS A LEFT JOIN pm_checklist AS B ON A.checklist_id = B.id`);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching all maintenance plans: ${error.message}`);
    }
  }

  // Fetch the last added PM Checklist
  static async getLastItem(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .query(`SELECT TOP 1 * FROM ${this.tablename} ORDER BY id DESC`);
      console.log(`SELECT TOP 1 * FROM ${this.tablename} ORDER BY id DESC`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching the last maintenance plan: ${error.message}`);
    }
  }
  /**
   * Retrieve a specific maintenance plan by ID
   * @param {number} id - The ID of the maintenance plan
   */
  static async getById(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool
        .request()
        .input("id", sql.Int, id)
        .query(`SELECT [id]
      ,[plan_no]
      ,[location_id]
      ,[type_id]
      ,[category_id]
      ,FORMAT(document_date, 'yyyy-MM-dd') as [document_date]
      ,[department_id]
      ,[checklist_id]
      ,[vehicle_id]
      ,[description]
      ,FORMAT(next_scheduled_date, 'yyyy-MM-dd') as [next_scheduled_date]
      ,[prepared_by]
      ,[approved_by]
      ,[branch_id]
      ,[remarks] FROM ${this.tablename} WHERE id = @id`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching maintenance plan by ID: ${error.message}`);
    }
  }

  /**
   * Insert or update a maintenance plan
   * @param {Object} planData - The maintenance plan data
   * @param {number} userId - The ID of the user performing the action
   */
  static async insertOrUpdate(planData, userId, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool
        .request()
        .input("id", sql.Int, planData.id || null)
        .input("plan_no", sql.Int, planData.plan_no || null)
        .input("location_id", sql.Int, planData.location_id || null)
        .input("type_id", sql.Int, planData.type_id || null)
        .input("category_id", sql.Int, planData.category_id || null)
        .input("document_date", sql.Date, planData.document_date || null)
        .input("department_id", sql.Int, planData.department_id || null)
        .input("checklist_id", sql.Int, planData.checklist_id || null)
        .input("vehicle_id", sql.Int, planData.vehicle_id || null)
        .input("description", sql.NVarChar(sql.MAX), planData.description || null)
        .input("next_scheduled_date", sql.Date, planData.next_scheduled_date || null)
        .input("prepared_by", sql.Int, planData.prepared_by || null)
        .input("approved_by", sql.Int, planData.approved_by || null)
        .input("remarks", sql.Text, planData.remarks || null)
        .input('branch_id', sql.Int, planData.branch_id || null)
        .input("created_by", sql.Int, userId)
        .input("created_at", sql.DateTime, new Date())
        .input("updated_by", sql.Int, planData.id ? userId : null)
        .input("updated_at", sql.DateTime, planData.id ? new Date() : null)
        .query(`
          MERGE ${this.tablename} AS target
          USING (SELECT @id AS id) AS source
          ON target.id = source.id
          WHEN MATCHED THEN
            UPDATE SET
              plan_no = @plan_no,
              location_id = @location_id,
              type_id = @type_id,
              category_id = @category_id,
              document_date = @document_date,
              department_id = @department_id,
              checklist_id = @checklist_id,
              vehicle_id = @vehicle_id,
              description = @description,
              next_scheduled_date = @next_scheduled_date,
              prepared_by = @prepared_by,
              approved_by = @approved_by,
              remarks = @remarks,
              branch_id = @branch_id,
              updated_by = @updated_by,
              updated_at = @updated_at
          WHEN NOT MATCHED THEN
            INSERT (
              plan_no, location_id, type_id, category_id, document_date, 
              department_id, checklist_id, vehicle_id, description, next_scheduled_date, 
              prepared_by, approved_by, remarks, created_by, created_at, branch_id
            )
            VALUES (
              @plan_no, @location_id, @type_id, @category_id, @document_date, 
              @department_id, @checklist_id, @vehicle_id, @description, @next_scheduled_date, 
              @prepared_by, @approved_by, @remarks, @created_by, @created_at, @branch_id
            );
             SELECT SCOPE_IDENTITY() AS id
        `);
      // Check if result has the id
      if (result.recordset && result.recordset.length > 0) {
        return result.recordset[0].id; // Return the ID
      } else {
        throw new Error('No ID returned from query.');
      }
    } catch (error) {
      throw new Error(`Error inserting or updating maintenance plan: ${error.message}`);
    }
  }

  /**
   * Delete a maintenance plan by ID
   * @param {number} id - The ID of the maintenance plan
   */
  static async delete(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool
        .request()
        .input("id", sql.Int, id)
        .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
      return result.rowsAffected[0];
    } catch (error) {
      throw new Error(`Error deleting maintenance plan: ${error.message}`);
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
        query += ` AND plan_no = @plan_no`;
        countQuery += ` AND plan_no = @plan_no`;
        request.input("plan_no", sql.NVarChar, dataFilter.search);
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
      ,[plan_no]
      ,[location_id]
      ,[type_id]
      ,[category_id]
      ,FORMAT(document_date, 'yyyy-MM-dd') as [document_date]
      ,[department_id]
      ,[checklist_id]
      ,[vehicle_id]
      ,[description]
      ,FORMAT(next_scheduled_date, 'yyyy-MM-dd') as [next_scheduled_date]
      ,[prepared_by]
      ,[approved_by]
      ,[branch_id]
      ,[remarks] FROM ${this.tablename} WHERE plan_no = @document_no`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching ${this.tablename}: ${error.message}`);
    }
  }


  static async checkFleetMaintenanceReachKM(vehicle_id, closing_km, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool
        .request()
        .input("vehicle_id", sql.Int, vehicle_id)
        .input('closing_km', sql.Float, closing_km)
        .query(`SELECT A.[id]
            ,A.[checklist_id]
            ,A.[vehicle_id]
            ,B.[service_km]
              FROM ${this.tablename} AS A 
              LEFT JOIN pm_checklist AS B ON A.checklist_id = B.id 
              WHERE A.vehicle_id = @vehicle_id AND B.service_km <= @closing_km `);
      return result.recordset.length > 0;
    } catch (error) {
      throw new Error(`Error fetching maintenance plan by ID: ${error.message}`);
    }
  }

  static async getByVehicleId(vehicle_id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool
        .request()
        .input("vehicle_id", sql.Int, vehicle_id)
        .query(`SELECT A.* FROM ${this.tablename} AS A  WHERE A.vehicle_id = @vehicle_id `);
      
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching all maintenance plans: ${error.message}`);
    }
  }
}

module.exports = MaintenancePlan;
