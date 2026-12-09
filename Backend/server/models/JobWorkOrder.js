const getConnection = require('../server');
const sql = require('mssql');

class JobWorkOrder {
  static tablename = 'job_work_order';

  static async create(data, req, transaction) {
    try {
      const pool = await getConnection(req);
      let request = transaction ? new sql.Request(transaction) : pool.request();

      const result = await request
        .input('company_code', sql.NVarChar, String(data.company_code))
        .input('company_name', sql.NVarChar, data.company_name)
        .input('job_work_order_no', sql.NVarChar, data.job_work_order_no)
        .input('order_date', sql.Date, data.order_date)
        .input('status', sql.NVarChar, data.status)
        .input('prepared_by', sql.Int, data.prepared_by)
        .input('color_code_by', sql.NVarChar, data.color_code_by || null)
        .input('additional_remarks', sql.NVarChar, data.additional_remarks || null)
        .input('vendor_id', sql.Int, data.vendor_id || null)
        .input('created_by', sql.Int, data.prepared_by || 1)
        .query(`INSERT INTO ${this.tablename} (
          company_code, company_name, job_work_order_no, order_date, status, 
          prepared_by, color_code_by, additional_remarks, vendor_id, created_by
        ) VALUES (
          @company_code, @company_name, @job_work_order_no, @order_date, @status, 
          @prepared_by, @color_code_by, @additional_remarks, @vendor_id, @created_by
        ); SELECT SCOPE_IDENTITY() AS id`);

      return result.recordset[0].id;
    } catch (error) {
      throw new Error(`Error creating job work order: ${error.message}`);
    }
  }

  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query('SELECT * FROM job_work_order');
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching job work orders: ${error.message}`);
    }
  }

  static async getAllSearch(dataFilter, req) {
    try {
      const pool = await getConnection(req);
      const tablename = 'job_work_order';

      let query = `SELECT * FROM ${tablename} WHERE (order_date BETWEEN @startDate AND @endDate)`;
      let countQuery = `SELECT COUNT(*) AS totalRecords FROM ${tablename} WHERE (order_date BETWEEN @startDate AND @endDate)`;

      let request = pool.request();


      if (dataFilter.search?.trim()) {
        query += ` AND job_work_order_no LIKE @search`;
        countQuery += ` AND job_work_order_no LIKE @search`;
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
      console.error('Error searching job work orders:', err);
      throw new Error('Error searching job work orders');
    }
  }

  static async getById(id, req) {
    console.log("id", id);
    try {
      const query = `
      SELECT 
        id, company_code, company_name, job_work_order_no, 
        FORMAT(order_date, 'yyyy-MM-dd') as order_date,
        status, prepared_by, color_code_by, additional_remarks,
        vendor_id, created_by,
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
        .input('company_code', sql.NVarChar, String(data.company_code))
        .input('company_name', sql.NVarChar, data.company_name)
        .input('job_work_order_no', sql.NVarChar, data.job_work_order_no)
        .input('order_date', sql.Date, data.order_date)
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
          job_work_order_no = @job_work_order_no,
          order_date = @order_date,
        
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




   static async jobworkconsumptionreport(start_date, end_date, req) {
        try {
    
          const pool = await getConnection(req);
    
          let query = `SELECT 
   
  ROW_NUMBER() OVER (ORDER BY wo.id) AS [Slno],
  wo.job_work_order_no AS [Job Work No],
  FORMAT(wo.order_date, 'yyyy-MM-dd') AS [Job Work Date],
  wo.company_code AS [Customer Code],
  wo.company_name AS [Customer Name],
  i.item_no AS [Item Code],
  i.name AS [Item Name],
  0 AS [JW Order Qty],
  0 AS [JW Delivery Qty],
  0 AS [Balance Qty]  -- since delivery qty = 0
FROM job_work_order wo
JOIN job_work_order_items woi ON wo.id = woi.job_wo_id
JOIN items i ON woi.item_no = i.item_no


where wo.order_date BETWEEN @start_date AND @end_date
;
                `
    
          let request = pool.request()
            .input("start_date", sql.Date, start_date)
            .input("end_date", sql.Date, end_date);
    
          // Print the constructed query
          // console.log("Constructed Query:", query);
    
          // console.log("year:", year);
          // console.log("month:", month);
          // Execute the main query to get the paginated result set
          const result = await request.query(query);
          const recordset = result.recordset;
    
          return recordset;
    
        } catch (err) {
          console.error('Error retrieving jobworkconsumptionreport:', err);
          throw new Error('Error retrieving jobworkconsumptionreport report');
        }
      } 
   static async jobworkoutstandingreport(start_date, end_date, req) {
        try {
    
          const pool = await getConnection(req);
    
          let query = `SELECT 
  
  wo.job_work_order_no AS [Job Work No],
  FORMAT(wo.order_date, 'yyyy-MM-dd') AS [Job Work Date],
  wo.company_code AS [Customer Code],
  wo.company_name AS [Customer Name],
  i.item_code AS [Item Code],
  i.name AS [Item Name],
  0 AS [JW Order Qty],
  0 AS [JW Receipt Qty],
  0 AS [JW Delivery Qty],
  0 AS [JW Invoice Qty],
  0 AS [JW Return Qty],
  0 AS [Balance Qty]
FROM job_work_order wo
LEFT JOIN job_work_order_items c ON wo.id = c.job_wo_id
LEFT JOIN items i ON c.item_no = i.item_no
where wo.order_date BETWEEN @start_date AND @end_date
;
                `
    
          let request = pool.request()
            .input("start_date", sql.Date, start_date)
            .input("end_date", sql.Date, end_date);
    
          // Print the constructed query
          // console.log("Constructed Query:", query);
    
          // console.log("year:", year);
          // console.log("month:", month);
          // Execute the main query to get the paginated result set
          const result = await request.query(query);
          const recordset = result.recordset;
    
          return recordset;
    
        } catch (err) {
          console.error('Error retrieving jobworkoutstandingreport:', err);
          throw new Error('Error retrieving jobworkoutstandingreport report');
        }
      } 

}

module.exports = JobWorkOrder;