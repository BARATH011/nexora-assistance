const getConnection = require('../server');
const sql = require('mssql');

class JobworkMaterialReceipt {
  static tablename = 'jobwork_materialreceipt';

  // Get all BillMaterial records
  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query(`
        SELECT * FROM ${this.tablename}
      `);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching material receipt records: ${error.message}`);
    }
  }
  static async getById(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`SELECT  [id]
      ,[company_code]
      ,[company_name]
      ,[material_receiptno]
      ,FORMAT([receipt_date], 'yyyy-MM-dd') as [receipt_date]
      ,[job_workorder_id]
      ,[status]
      ,[created_by]
      ,[created_at]
      ,[updated_by]
      ,[updated_at] FROM ${this.tablename} WHERE id = @id`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching material receipt record: ${error.message}`);
    }
  }
  static async create(data, req, transaction) {
    try {
      const pool = await getConnection(req);

      let request = transaction ? new sql.Request(transaction) : pool.request();
      const result = await request
        .input('company_code', sql.Int, data.company_code)
        .input('company_name', sql.VarChar(50), data.company_name)
        .input('material_receiptno', sql.VarChar, data.material_receiptno)
        .input('receipt_date', sql.Date, data.receipt_date)
        .input('job_workorder_id', sql.Int, data.job_workorder_id)
        .input('status', sql.VarChar(50), data.status)
        .input('created_by', sql.Int, data.created_by)
        .input('created_at', sql.DateTime, new Date())

        .query(`
        INSERT INTO ${this.tablename} 
          (company_code, company_name, material_receiptno, receipt_date, job_workorder_id, status, created_by, created_at)
        VALUES 
          (@company_code, @company_name, @material_receiptno, @receipt_date, @job_workorder_id, @status, @created_by, @created_at);
        SELECT SCOPE_IDENTITY() AS id;
      `);

      return result.recordset[0].id;
    } catch (error) {
      throw new Error(`Error inserting material receipt: ${error.message}`);
    }
  }

  static async getLastItem(req) {
    try {
      const pool = await getConnection(req); // Get DB connection

      const result = await pool.request().query(`
      SELECT TOP 1 material_receiptno
      FROM ${this.tablename}
      ORDER BY material_receiptno DESC
    `);

      let lastNumber = result.recordset[0]?.material_receiptno || 0;
      lastNumber = parseInt(lastNumber);

      const nextNumber = lastNumber + 1;

      console.log('Next Material Receipt No:', nextNumber);
      return `${nextNumber}`;
    } catch (error) {
      throw new Error(`Error fetching last material_receiptno: ${error.message}`);
    }
  }
  static async getAllSearch(dataFilter, req) {
    try {
      console.log("dataFilter:", dataFilter);
      const pool = await getConnection(req);

      let query = `SELECT * FROM ${this.tablename} WHERE (receipt_date BETWEEN @startDate AND @endDate)`;
      let countQuery = `SELECT COUNT(*) AS totalRecords FROM ${this.tablename} WHERE (receipt_date BETWEEN @startDate AND @endDate)`;

      const request = pool.request();

      // Filter by material_receiptno if provided
      if (dataFilter.search !== null && dataFilter.search !== undefined && dataFilter.search !== '') {
        query += ` AND material_receiptno = @material_receiptno`;
        countQuery += ` AND material_receiptno = @material_receiptno`;
        request.input("material_receiptno", sql.Int, dataFilter.search);
      }

      // Filter by status if not 'All'
      if (dataFilter.status && dataFilter.status !== 'All') {
        query += ` AND status = @status`;
        countQuery += ` AND status = @status`;
        request.input("status", sql.NVarChar, dataFilter.status);
      }

      // Date range inputs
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

      // Debug
      console.log("Constructed Query:", query);
      console.log("Count Query:", countQuery);

      // Get count first
      const countResult = await request.query(countQuery);
      const totalRecords = countResult.recordset[0].totalRecords;
      const totalPages = Math.ceil(totalRecords / perPage);

      // Get data
      const result = await request.query(query);
      const recordset = result.recordset;

      return {
        records: recordset,
        totalPages,
        totalRecords,
        currentPage,
        perPage
      };
    } catch (err) {
      console.error('❌ Error retrieving material receipts:', err);
      throw new Error('Error retrieving material receipts');
    }
  }

  static async update(id, data, req, transaction) {
    try {
      const pool = await getConnection(req);
      let request = transaction ? new sql.Request(transaction) : pool.request();
      await request
        .input('id', sql.Int, id)
        .input('company_code', sql.Int, data.company_code)
        .input('company_name', sql.VarChar(50), data.company_name)
        .input('material_receiptno', sql.NVarChar, data.material_receiptno)
        .input('receipt_date', sql.Date, data.receipt_date)
        .input('job_workorder_id', sql.Int, data.job_workorder_id)
        .input('status', sql.VarChar(50), data.status)
        .input('updated_by', sql.Int, data.updated_by)
        .input('updated_at', sql.DateTime, new Date())
        .query(`
        UPDATE ${this.tablename}
        SET 
          company_code = @company_code,
          company_name = @company_name,
          material_receiptno = @material_receiptno,
          receipt_date = @receipt_date,
          job_workorder_id = @job_workorder_id,
          status = @status,
          updated_by = @updated_by,
          updated_at = @updated_at
        WHERE id = @id
      `);
    } catch (error) {
      throw new Error(`Error updating material receipt: ${error.message}`);
    }
  }



}


module.exports = JobworkMaterialReceipt;