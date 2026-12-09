const getConnection = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');

class Jobcard {
  static tablename = "jobcard";


  static async getAll(status = 'All', req) {
    try {
      let query = `SELECT * FROM ${this.tablename} WHERE 1=1`
      if (status != 'All') {
        query += ` AND status = @status`
      }
      const pool = await getConnection(req);
      const result = await pool.request()
        .input("status", sql.NVarChar, status)
        .query(query);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching all job cards: ${error.message}`);
    }
  }

  static async getById(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool
        .request()
        .input("id", sql.Int, id)
        .query(`SELECT [id]
      ,[jobcard_no]
      ,[location_id]
      ,[type_id]
      ,FORMAT(document_date, 'yyyy-MM-dd') as [document_date]
      ,[service_type]
      ,[service_checklist_name]
      ,[vehicle_id]
      ,[description]
      ,[status]
      ,[driver_name]
      ,[project_id]
      ,[technician_id]
      ,[current_hrs]
      ,[checklist_id]
      ,[complaint_name]
      ,FORMAT(expected_date, 'yyyy-MM-dd') as [expected_date]
      ,[vehicle_from]
      ,[prepared_by]
      ,[approved_by]
      ,[total_item_cost]
      ,[total_cashpo_cost]
      ,[total_manpower_cost]
      ,[total_accesories_cost]
      ,[total_lubricant_cost]
      ,[total_jobcard_cost]
      ,[approved_status]
      ,[material_issue_id]
      ,[branch_id]
      ,[remarks] FROM ${this.tablename} WHERE id = @id`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching job card by ID: ${error.message}`);
    }
  }

  // Get records with filters (pagination and search)
  // static async getAllSearch(dataFilter, req) {
  //   try {
  //     const pool = await getConnection(req);
  //     let query = `SELECT * FROM ${this.tablename} WHERE (document_date BETWEEN @startDate AND @endDate)`;
  //     let countQuery = `SELECT COUNT(*) AS totalRecords FROM ${this.tablename} WHERE (document_date BETWEEN @startDate AND @endDate)`;
  //     let request = pool.request();

  //     if (dataFilter.search) {
  //       query += ` AND jobcard_no = @jobcard_no`;
  //       countQuery += ` AND jobcard_no = @jobcard_no`;
  //       request.input("jobcard_no", sql.NVarChar, dataFilter.search);
  //     }

  //     if (dataFilter.status !== 'All') {
  //       query += ` AND status = @status`;
  //       countQuery += ` AND status = @status`;
  //       request.input("status", sql.NVarChar, dataFilter.status);
  //     }

  //     request
  //       .input("startDate", sql.Date, dataFilter.startDate)
  //       .input("endDate", sql.Date, dataFilter.endDate);

  //     const perPage = dataFilter.perPage || 10;
  //     const currentPage = dataFilter.currentPage || 1;
  //     const offset = (currentPage - 1) * perPage;

  //     query += ` ORDER BY document_date DESC, id DESC, jobcard_no DESC OFFSET @offset ROWS FETCH NEXT @perPage ROWS ONLY`;
  //     request.input("offset", sql.Int, offset).input("perPage", sql.Int, perPage);

  //     // Execute the count query to get the total number of records
  //     const countResult = await request.query(countQuery);
  //     const totalRecords = countResult.recordset[0].totalRecords;
  //     const totalPages = Math.ceil(totalRecords / perPage);

  //     // Execute the main query to get the paginated result set
  //     const result = await request.query(query);
  //     const recordset = result.recordset;
  //     console.log("query:", recordset)
  //     return {
  //       records: recordset,
  //       totalPages: totalPages,
  //       totalRecords: totalRecords,
  //       currentPage: currentPage,
  //       perPage: perPage
  //     };
  //   } catch (error) {
  //     throw new Error(`Error fetching paginated WorkInProgress records: ${error.message}`);
  //   }
  // }

  static async getAllSearch(dataFilter, req) {
  try {
    const pool = await getConnection(req);
   
    let query = `
      SELECT jc.* 
      FROM ${this.tablename} jc
      LEFT JOIN vehicles v ON jc.type_id = 3 AND jc.vehicle_id = v.id
      LEFT JOIN machines m ON jc.type_id != 3 AND jc.vehicle_id = m.id
      LEFT JOIN items vi ON (jc.type_id = 3 AND v.vehicle_id = vi.id) 
                         OR (jc.type_id != 3 AND m.item_id = vi.id)
      WHERE (jc.document_date BETWEEN @startDate AND @endDate)
    `;
    
    let countQuery = `
      SELECT COUNT(*) AS totalRecords 
      FROM ${this.tablename} jc
      LEFT JOIN vehicles v ON jc.type_id = 3 AND jc.vehicle_id = v.id
      LEFT JOIN machines m ON jc.type_id != 3 AND jc.vehicle_id = m.id
      LEFT JOIN items vi ON (jc.type_id = 3 AND v.vehicle_id = vi.id) 
                         OR (jc.type_id != 3 AND m.item_id = vi.id)
      WHERE (jc.document_date BETWEEN @startDate AND @endDate)
    `;
    
    let request = pool.request();

    if (dataFilter.search) {
     
      query += ` AND (jc.jobcard_no = @jobcard_no OR vi.item_no LIKE @item_no)`;
      countQuery += ` AND (jc.jobcard_no = @jobcard_no OR vi.item_no LIKE @item_no)`;
      request.input("jobcard_no", sql.NVarChar, dataFilter.search);
      request.input("item_no", sql.NVarChar, dataFilter.search + '%'); 
    }

    if (dataFilter.status !== 'All') {
      query += ` AND jc.status = @status`;
      countQuery += ` AND jc.status = @status`;
      request.input("status", sql.NVarChar, dataFilter.status);
    }

    request
      .input("startDate", sql.Date, dataFilter.startDate)
      .input("endDate", sql.Date, dataFilter.endDate);

    const perPage = dataFilter.perPage || 10;
    const currentPage = dataFilter.currentPage || 1;
    const offset = (currentPage - 1) * perPage;

    query += ` ORDER BY jc.document_date DESC, jc.id DESC, jc.jobcard_no DESC OFFSET @offset ROWS FETCH NEXT @perPage ROWS ONLY`;
    request.input("offset", sql.Int, offset).input("perPage", sql.Int, perPage);

 
    const countResult = await request.query(countQuery);
    const totalRecords = countResult.recordset[0].totalRecords;
    const totalPages = Math.ceil(totalRecords / perPage);

    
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

  static async insertOrUpdate(data, userId, req) {
    try {
      const pool = await getConnection(req);
      const request = pool.request();
      console.log(" data?.branch_id :", data?.branch_id)
      // Define input parameters
      request
        .input("id", sql.Int, data.id || null)
        .input("jobcard_no", sql.NVarChar, data.jobcard_no.toString() || null)
        .input("location_id", sql.Int, data.location_id || null)
        .input("type_id", sql.Int, data.type_id || null)
        .input("document_date", sql.Date, data.document_date || null)
        .input("service_type", sql.NVarChar, data.service_type || null)
        .input("service_checklist_name", sql.NVarChar, data.service_checklist_name || null)
        .input("vehicle_id", sql.Int, data.vehicle_id || null)
        .input("description", sql.NVarChar, data.description || null)
        .input("status", sql.NVarChar, data.status || null)
        .input("driver_name", sql.NVarChar, data.driver_name || null)
        .input("project_id", sql.Int, data.project_id || null)
        .input("technician_id", sql.Int, data.technician_id || null)
        .input("current_hrs", sql.Float, data.current_hrs || null)
        .input("checklist_id", sql.Int, data.checklist_id || null)
        .input("complaint_name", sql.NVarChar, data.complaint_name || null)
        .input("expected_date", sql.Date, data.expected_date || null)
        .input("vehicle_from", sql.Int, data.vehicle_from || null)
        .input("prepared_by", sql.Int, data.prepared_by || null)
        .input("approved_by", sql.Int, data.approved_by || null)
        .input("total_item_cost", sql.Float, data.total_item_cost || null)
        .input("total_cashpo_cost", sql.Float, data.total_cashpo_cost || null)
        .input("total_manpower_cost", sql.Float, data.total_manpower_cost || null)
        .input("total_accesories_cost", sql.Float, data.total_accesories_cost || null)
        .input("total_lubricant_cost", sql.Float, data.total_lubricant_cost || null)
        .input("total_jobcard_cost", sql.Float, data.total_jobcard_cost || null)
        .input("remarks", sql.Text, data.remarks || null)
        .input("approved_status", sql.NVarChar, data.approved_status || null)
        .input('branch_id', sql.Int, data?.branch_id || null)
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
                  jobcard_no = @jobcard_no,
                  location_id = @location_id,
                  type_id = @type_id,
                  document_date = @document_date,
                  service_type = @service_type,
                  service_checklist_name = @service_checklist_name,
                  vehicle_id = @vehicle_id,
                  description = @description,
                  status = @status,
                  driver_name = @driver_name,
                  project_id = @project_id,
                  technician_id = @technician_id,
                  current_hrs = @current_hrs,
                  checklist_id = @checklist_id,
                  complaint_name = @complaint_name,
                  expected_date = @expected_date,
                  vehicle_from = @vehicle_from,
                  prepared_by = @prepared_by,
                  approved_by = @approved_by,
                  total_item_cost = @total_item_cost,
                  total_cashpo_cost = @total_cashpo_cost,
                  total_manpower_cost = @total_manpower_cost,
                  total_accesories_cost = @total_accesories_cost,
                  total_lubricant_cost = @total_lubricant_cost,
                  total_jobcard_cost = @total_jobcard_cost,
                  remarks = @remarks,
                  branch_id = @branch_id,
                   approved_status = @approved_status,
                  updated_by = @updated_by,
                  updated_at = GETDATE()
              WHEN NOT MATCHED THEN 
                INSERT (
                  jobcard_no, location_id, type_id, document_date, service_type,
                  service_checklist_name, vehicle_id, description, status, driver_name,
                  project_id, technician_id, current_hrs, checklist_id, complaint_name, expected_date, vehicle_from,
                  prepared_by, approved_by, total_item_cost, total_cashpo_cost, total_manpower_cost,
                  total_accesories_cost, total_lubricant_cost, total_jobcard_cost,
                  remarks, approved_status, created_by, created_at, branch_id
                ) VALUES (
                  @jobcard_no, @location_id, @type_id, @document_date, @service_type,
                  @service_checklist_name, @vehicle_id, @description, @status, @driver_name,
                  @project_id, @technician_id, @current_hrs, @checklist_id, @complaint_name, @expected_date, @vehicle_from,
                  @prepared_by, @approved_by, @total_item_cost, @total_cashpo_cost, @total_manpower_cost,
                  @total_accesories_cost, @total_lubricant_cost, @total_jobcard_cost,
                  @remarks, @approved_status, @created_by, GETDATE(), @branch_id
                );
                 SELECT SCOPE_IDENTITY() AS id;
          `;


      const result = await request.query(query);


      // If `data.id` exists, return the ID directly; otherwise, get the new ID
      return data.id || result.recordset[0]?.id || null;
    } catch (error) {
      throw new Error(`Error inserting or updating job card: ${error.message}`);
    }
  }


  static async delete(id, req) {
    try {
      const pool = await getConnection(req);
      await pool.request().input("id", sql.Int, id).query(`DELETE FROM ${this.tablename} WHERE id = @id`);
      return { success: true };
    } catch (error) {
      throw new Error(`Error deleting job card: ${error.message}`);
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

  static async getFleetHistoryReport(dataFilter, req) {

    try {
      console.log("dataFilter:", dataFilter);
      const pool = await getConnection(req);


      let query = `SELECT * FROM ${this.tablename} WHERE (document_date BETWEEN @startDate AND @endDate)`;
      let countQuery = `SELECT COUNT(*) AS totalRecords FROM ${this.tablename} WHERE (document_date BETWEEN @startDate AND @endDate)`;
      let request = pool.request();

      // Apply order_no filter only if it's provided
      if (dataFilter.search !== null && dataFilter.search !== undefined && dataFilter.search !== '') {
        query += ` AND order_no = @order_no`;
        countQuery += ` AND order_no = @order_no`;
        request.input("order_no", sql.Int, dataFilter.search);
      }

      // Apply status filter only if it's not 'All'
      if (dataFilter.status !== 'All') {
        query += ` AND status = @status`;
        countQuery += ` AND status = @status`;
        request.input("status", sql.NVarChar, dataFilter.status);
      }

      // Add date range filter
      request
        .input("startDate", sql.Date, dataFilter.startDate)
        .input("endDate", sql.Date, dataFilter.endDate);

      // Calculate the offset for pagination
      const perPage = dataFilter.perPage || 10; // Default items per page
      const currentPage = dataFilter.currentPage || 1; // Default to page 1
      const offset = (currentPage - 1) * perPage;

      // Add pagination to the query
      // query += ` ORDER BY order_date OFFSET @offset ROWS FETCH NEXT @perPage ROWS ONLY`;
      // request
      //   .input("offset", sql.Int, offset)
      //   .input("perPage", sql.Int, perPage);

      // Print the constructed query
      console.log("Constructed Query:", query);
      console.log("Count Query:", countQuery);

      // Execute the count query to get the total number of records
      const countResult = await request.query(countQuery);
      const totalRecords = countResult.recordset[0].totalRecords;
      const totalPages = Math.ceil(totalRecords / perPage);

      // Execute the main query to get the paginated result set
      const result = await request.query(query);
      const recordset = result.recordset;

      return {
        records: recordset,
        totalPages: totalPages,
        totalRecords: totalRecords,
        currentPage: currentPage,
        perPage: perPage
      };
    } catch (err) {
      console.error('Error retrieving material orders:', err);
      throw new Error('Error retrieving material orders');
    }
  }

  static async getSearchDocumentNo(document_no, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('document_no', sql.Int, document_no)
        .query(`SELECT   [id]
      ,[jobcard_no]
      ,[location_id]
      ,[type_id]
      ,FORMAT(document_date, 'yyyy-MM-dd') as [document_date]
      ,[service_type]
      ,[service_checklist_name]
      ,[vehicle_id]
      ,[description]
      ,[status]
      ,[driver_name]
      ,[project_id]
      ,[technician_id]
      ,[current_hrs]
      ,[checklist_id]
      ,[complaint_name]
      ,FORMAT(expected_date, 'yyyy-MM-dd') as [expected_date]
      ,[vehicle_from]
      ,[prepared_by]
      ,[total_item_cost]
      ,[total_cashpo_cost]
      ,[total_manpower_cost]
      ,[total_accesories_cost]
      ,[total_lubricant_cost]
      ,[total_jobcard_cost]
      ,[approved_status]
      ,[material_issue_id]
      ,[branch_id]
      ,[remarks]  FROM ${this.tablename} WHERE jobcard_no = @document_no`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching ${this.tablename}: ${error.message}`);
    }
  }




  static async getVehicleJobcardReport(dataFilter, req) {

    try {
      console.log("dataFilter:", dataFilter);
      const pool = await getConnection(req);


      let query = `SELECT A.* FROM ${this.tablename} AS A LEFT JOIN vehicles AS B ON A.vehicle_id=B.id LEFT JOIN items AS C ON B.vehicle_id=C.id WHERE 1=1`;
      let countQuery = `SELECT COUNT(*) AS totalRecords FROM ${this.tablename} AS A LEFT JOIN vehicles AS B ON A.vehicle_id=B.id LEFT JOIN items AS C ON B.vehicle_id=C.id WHERE 1=1`;
      let request = pool.request();

      // Apply order_no filter only if it's provided
      if (dataFilter.search !== null && dataFilter.search !== undefined && dataFilter.search !== '') {
        query += ` AND C.item_no = @search`;
        countQuery += ` AND C.item_no = @search`;
        request.input("search", sql.NVarChar, dataFilter.search);
      }


      // Calculate the offset for pagination
      const perPage = dataFilter.perPage || 10; // Default items per page
      const currentPage = dataFilter.currentPage || 1; // Default to page 1
      const offset = (currentPage - 1) * perPage;

      // Add pagination to the query
      // query += ` ORDER BY order_date OFFSET @offset ROWS FETCH NEXT @perPage ROWS ONLY`;
      // request
      //   .input("offset", sql.Int, offset)
      //   .input("perPage", sql.Int, perPage);

      // Print the constructed query
      console.log("Constructed Query:", query);
      console.log("Count Query:", countQuery);

      // Execute the count query to get the total number of records
      const countResult = await request.query(countQuery);
      const totalRecords = countResult.recordset[0].totalRecords;
      const totalPages = Math.ceil(totalRecords / perPage);

      // Execute the main query to get the paginated result set
      const result = await request.query(query);
      const recordset = result.recordset;

      return {
        records: recordset,
        totalPages: totalPages,
        totalRecords: totalRecords,
        currentPage: currentPage,
        perPage: perPage
      };
    } catch (err) {
      console.error('Error retrieving jobcard', err);
      throw new Error('Error retrieving jobcard');
    }
  }

  static async updateMaterialIssueNo(jobcard_id, material_issue_id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('jobcard_id', sql.Int, jobcard_id)
        .input('material_issue_id', sql.Int, material_issue_id)
        .query(`
              UPDATE ${this.tablename} SET
                material_issue_id = @material_issue_id
              WHERE id = @jobcard_id
            `);

      return result.rowsAffected[0];
    } catch (err) {
      console.error('Error updating  jobcard_id:', err);
      throw new Error('Error updating jobcard_id');
    }
  }


  static async getOpenExcludePIndent(req) {
    try {

      let query = `SELECT * FROM ${this.tablename} WHERE status ='Open' AND id NOT IN (SELECT  DISTINCT  B.base_id 
            FROM  purchase_indents AS A left join purchase_indents_items AS B ON A.id=B.indent_id WHERE A.purchase_type = 'Jobcard' )`;

      const pool = await getConnection(req);
      const result = await pool.request()
        // .input("status", sql.NVarChar, status)
        .query(query);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching all job cards: ${error.message}`);
    }
  }

  static async getVehicleExpenseReports(vehicle_id, vehicle_category_id, selectedMonth, selectedYear, req) {

    try {
      const pool = await getConnection(req);
      const request = await pool.request();

      if (vehicle_id === 'All') {
        request.input('vehicle_id', sql.Int, null);  // Set to NULL to ignore the filter
      } else {
        request.input('vehicle_id', sql.Int, vehicle_id);
      }

      if (vehicle_category_id === 'All') {
        request.input('vehicle_category_id', sql.Int, null);  // Set to NULL to ignore the filter
      } else {
        request.input('vehicle_category_id', sql.Int, vehicle_category_id);
      }

      request.input('selectedMonth', sql.Int, selectedMonth)
      request.input('selectedYear', sql.Int, selectedYear)
      // Execute the query
      let query = `SELECT  FORMAT(A.document_date, 'MMM-yy') AS month_year, B.registration_no, A.type_id, E.id AS item_id, E.item_no as fleet_no,  A.vehicle_id, B.vehicle_name, SUM(A.total_jobcard_cost) as total_expense, B.category_id, B.item_group_id, C.name as category_name,  D.name as item_group_name
  FROM jobcard AS A 
  LEFT JOIN vehicles AS B ON  A.vehicle_id = B.id
  LEFT JOIN vehicle_category AS C ON  B.category_id = C.id
  LEFT JOIN item_groups AS D ON  B.item_group_id = D.id
  LEFT JOIN items AS E ON  B.vehicle_id = E.id
  where YEAR(A.document_date) = @selectedYear AND MONTH(A.document_date) =  @selectedMonth 
      AND  (@vehicle_id IS NULL or A.vehicle_id =  @vehicle_id)
        AND  (@vehicle_category_id IS NULL or B.category_id =  @vehicle_category_id) AND A.type_id =3
  GROUP BY  FORMAT(A.document_date, 'MMM-yy'),
   YEAR(A.document_date), 
    MONTH(A.document_date), 
	E.id,
	B.registration_no,
	E.item_no,
	A.type_id,
    A.vehicle_id, 
    B.category_id, 
    B.item_group_id, 
	B.vehicle_name,
    C.name, 
    D.name;`;
      console.log(query);
      // Execute the query
      let result = await request.query(query);

      return result.recordset;

    } catch (error) {
      console.error('Error retrieving stock by ID:', error);
      throw error;
    }

  }

  static async getVehicleHistoryReport(vehicle_id, start_date, end_date, req) {
    try {
      const pool = await getConnection(req);
      const request = await pool.request();

      if (vehicle_id === 'All') {
        request.input('vehicle_id', sql.Int, null);  // Set to NULL to ignore the filter
      } else {
        request.input('vehicle_id', sql.Int, vehicle_id);
      }



      request.input('start_date', sql.Date, start_date)
      request.input('end_date', sql.Date, end_date)
      // Execute the query
      let query = `SELECT 
    X.jobcard_id,
    X.activity_ids,
    X.activity_names,
    X.work_descriptions,
    X.item_id,
    X.quantity,
    X.item_name,
    X.item_no,
    Y.*,
	 
	(select concat(first_name, ' ', last_name) as name from employee where id = Y.technician_id) as technician_name,
	Y.expected_date as job_complition_date,
	Z.vehicle_id as vehicle_item_id,
	Z.category_id,
	Z.registration_no, 
	P.item_no as fleet_no,
	P.name as fleet_name,
        Q.name as category_name
FROM (
    SELECT 
        A.jobcard_id,
        STRING_AGG(A.activity_id, ', ') AS activity_ids,
        STRING_AGG(C.name, ', ') AS activity_names,
        STRING_AGG(A.work_description, ', ') AS work_descriptions,
        B.item_id,
        B.quantity,
        D.name AS item_name,
        D.item_no
    FROM 
        jobcard_activity AS A
    JOIN 
        jobcard_items AS B ON A.jobcard_id = B.jobcard_id
    LEFT JOIN 
        activity AS C ON A.activity_id = C.id
    LEFT JOIN 
        items AS D ON B.item_id = D.id
     
    GROUP BY 
        A.jobcard_id, B.item_id, B.quantity, D.item_no, D.name
) AS X 
LEFT JOIN 
    jobcard AS Y ON X.jobcard_id = Y.id

LEFT JOIN vehicles AS Z ON Y.vehicle_id = Z.id
LEFT JOIN items AS P ON Z.vehicle_id = P.id
LEFT JOIN vehicle_category AS Q ON Z.category_id = Q.id
	WHERE Z.vehicle_id = @vehicle_id AND Y.status = 'Closed' 
`;

      //AND (document_date BETWEEN @start_date AND @end_date)
      console.log(query);
      console.log("vehicle_id:", vehicle_id)
      // Execute the query
      let result = await request.query(query);

      return result.recordset;

    } catch (error) {
      console.error('Error retrieving stock by ID:', error);
      throw error;
    }
  }

 
  static async getVehicleHistoryReportNew(startDate, endDate, type_id, vehicle_id, req) {
    try {
      const pool = await getConnection(req);
      const request = await pool.request();

      if (vehicle_id === 'All') {
        request.input('vehicle_id', sql.Int, null);  // Set to NULL to ignore the filter
      } else {
        request.input('vehicle_id', sql.Int, vehicle_id);
      }

      if (type_id === 'All') {
        request.input('type_id', sql.Int, null);  // Set to NULL to ignore the filter
      } else {
        request.input('type_id', sql.Int, type_id);
      }

      request.input('start_date', sql.Date, startDate)
      request.input('end_date', sql.Date, endDate)
      //request.input('type_id', sql.Int, type_id)
      // Execute the query
      let query = `SELECT 
    X.jobcard_id,
    X.activity_ids,
    X.activity_names,
    X.work_descriptions,
    X.item_id,
    X.quantity,
    X.item_name,
    X.item_no,
    Y.*,
	 
	(select concat(first_name, ' ', last_name) as name from employee where id = Y.technician_id) as technician_name,
	Y.expected_date as job_complition_date,
	Z.vehicle_id as vehicle_item_id,
	Z.category_id,
	Z.registration_no, 
	P.item_no as fleet_no,
	P.name as fleet_name,
        Q.name as category_name
FROM (
    SELECT 
        A.jobcard_id,
        STRING_AGG(A.activity_id, ', ') AS activity_ids,
        STRING_AGG(C.name, ', ') AS activity_names,
        STRING_AGG(A.work_description, ', ') AS work_descriptions,
        B.item_id,
        B.quantity,
        D.name AS item_name,
        D.item_no
    FROM 
        jobcard_activity AS A
    JOIN 
        jobcard_items AS B ON A.jobcard_id = B.jobcard_id
    LEFT JOIN 
        activity AS C ON A.activity_id = C.id
    LEFT JOIN 
        items AS D ON B.item_id = D.id
     
    GROUP BY 
        A.jobcard_id, B.item_id, B.quantity, D.item_no, D.name
) AS X 
LEFT JOIN 
    jobcard AS Y ON X.jobcard_id = Y.id

LEFT JOIN vehicles AS Z ON Y.vehicle_id = Z.id
LEFT JOIN items AS P ON Z.vehicle_id = P.id
LEFT JOIN vehicle_category AS Q ON Z.category_id = Q.id
	WHERE (@type_id IS NULL or Y.type_id =  @type_id) 
  AND (@vehicle_id IS NULL or Y.vehicle_id =  @vehicle_id)
    AND    Y.document_date BETWEEN 
         @start_date AND
	       @end_date
                         
`;

      //AND (document_date BETWEEN @start_date AND @end_date)
      console.log(query);
      console.log("vehicle_id:", vehicle_id)
      // Execute the query
      let result = await request.query(query);

        return result.recordset;

    } catch (error) {
        console.error('Error retrieving stock by ID:', error);
        throw error;
    }
}


  static async getJobcardDetailsReport(vehicle_id, start_date, end_date, type_id, req) {
    try {
      const pool = await getConnection(req);
      const request = await pool.request();

      if (vehicle_id === 'All') {
        request.input('vehicle_id', sql.Int, null);  // Set to NULL to ignore the filter
      } else {
        request.input('vehicle_id', sql.Int, vehicle_id);
      }



      request.input('start_date', sql.Date, start_date)
      request.input('end_date', sql.Date, end_date)
      // Execute the query
      let query = ``;
      if (type_id == 3) {
        query = `SELECT 
    X.jobcard_id,
     X.jobcard_id AS document_id,
    X.activity_ids,
    X.activity_names,
    X.work_descriptions,
    X.activity_status,
    X.item_id,
    X.quantity,
    X.unit_price,
    X.total,
    X.item_name,
    X.item_no,
    Y.*,
    Y.status as jobcard_status,
	(select concat(first_name, ' ', last_name) as name from employee where id = Y.technician_id) as technician_name,
	Y.expected_date as job_complition_date,
	Z.vehicle_id as vehicle_item_id,
	Z.category_id,
	Z.registration_no, 
	P.item_no as fleet_no,
	P.name as fleet_name,
      Q.name as category_name
FROM (
    SELECT 
        A.jobcard_id,
        STRING_AGG(A.activity_id, ', ') AS activity_ids,
        STRING_AGG(C.name, ', ') AS activity_names,
        STRING_AGG(A.work_description, ', ') AS work_descriptions,
         STRING_AGG(A.status, ', ') AS activity_status,
        B.item_id,
        B.quantity,
        B.unit_price,
        B.total,
        D.name AS item_name,
        D.item_no
    FROM 
        jobcard_activity AS A
    JOIN 
        jobcard_items AS B ON A.jobcard_id = B.jobcard_id
    LEFT JOIN 
        activity AS C ON A.activity_id = C.id
    LEFT JOIN 
        items AS D ON B.item_id = D.id
     
    GROUP BY 
        A.jobcard_id, B.item_id, B.quantity,  B.unit_price, B.total, D.item_no, D.name
) AS X 
LEFT JOIN 
    jobcard AS Y ON X.jobcard_id = Y.id

LEFT JOIN vehicles AS Z ON Y.vehicle_id = Z.id
LEFT JOIN items AS P ON Z.vehicle_id = P.id
LEFT JOIN vehicle_category AS Q ON Z.category_id = Q.id
	WHERE   Y.type_id = 3 AND
    (document_date BETWEEN @start_date AND @end_date) AND (@vehicle_id IS NULL or Z.vehicle_id = @vehicle_id)
`;
      }
      else {
        query = `SELECT 
        X.jobcard_id,
         X.jobcard_id AS document_id,
        X.activity_ids,
        X.activity_names,
        X.work_descriptions,
        X.activity_status,
        X.item_id,
        X.quantity,
        X.unit_price,
        X.total,
        X.item_name,
        X.item_no,
        Y.*,
        Y.status as jobcard_status,
      (select concat(first_name, ' ', last_name) as name from employee where id = Y.technician_id) as technician_name,
      Y.expected_date as job_complition_date,
      Z.item_id as vehicle_item_id,
      Z.machine_category_id as category_id,
      Z.machine_no as registration_no, 
      P.item_no as fleet_no,
      P.name as fleet_name,
          Q.name as category_name
    FROM (
        SELECT 
            A.jobcard_id,
            STRING_AGG(A.activity_id, ', ') AS activity_ids,
            STRING_AGG(C.name, ', ') AS activity_names,
            STRING_AGG(A.work_description, ', ') AS work_descriptions,
             STRING_AGG(A.status, ', ') AS activity_status,
            B.item_id,
            B.quantity,
            B.unit_price,
            B.total,
            D.name AS item_name,
            D.item_no
        FROM 
            jobcard_activity AS A
        JOIN 
            jobcard_items AS B ON A.jobcard_id = B.jobcard_id
        LEFT JOIN 
            activity AS C ON A.activity_id = C.id
        LEFT JOIN 
            items AS D ON B.item_id = D.id
         
        GROUP BY 
            A.jobcard_id, B.item_id, B.quantity,  B.unit_price, B.total, D.item_no, D.name
    ) AS X 
    LEFT JOIN 
        jobcard AS Y ON X.jobcard_id = Y.id
    
    LEFT JOIN machines AS Z ON Y.vehicle_id = Z.id
    LEFT JOIN items AS P ON Z.item_id = P.id
    LEFT JOIN machine_category AS Q ON Z.machine_category_id = Q.id
      WHERE  Y.type_id <> 3 AND
        (document_date BETWEEN @start_date AND @end_date) AND (@vehicle_id IS NULL or Z.item_id = @vehicle_id)
    `;
      }
      //
      console.log(query);
      console.log("start_data:", start_date)
      console.log("end_date:", end_date)
      // Execute the query
      let result = await request.query(query);

      return result.recordset;

    } catch (error) {
      console.error('Error retrieving stock by ID:', error);
      throw error;
    }
  }
}



module.exports = Jobcard;
