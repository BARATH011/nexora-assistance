const getConnection = require('../server');
const sql = require('mssql');

class JobworkMaterialReturn {
  static tablename = 'jobwork_materialreturn';

  // Get all BillMaterial records
  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query(`
        SELECT * FROM ${this.tablename}
      `);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching material return records: ${error.message}`);
    }
  }
  static async getById(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`SELECT * FROM ${this.tablename} WHERE id = @id`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching material return record: ${error.message}`);
    }
  }
static async create(data, req, user_id) {
  try {
    const pool = await getConnection(req);
    const created_by = user_id; // Optional, in case you want to track who created it

    const result = await pool.request()
      .input('company_code', sql.Int, data.company_code)
      .input('company_name', sql.VarChar(50), data.company_name)
      .input('material_returnno', sql.Int, data.material_returnno)
      .input('return_date', sql.Date, data.return_date)
      .input('job_workno', sql.Int, data.job_workno)
      .input('status', sql.VarChar(50), data.status)
      .input('created_by', sql.Int, data.created_by)
      .input('created_at', sql.DateTime, new Date())
      
      .query(`
        INSERT INTO ${this.tablename} 
          (company_code, company_name, material_returnno, return_date, job_workno, status, created_by, created_at)
        VALUES 
          (@company_code, @company_name, @material_returnno, @return_date, @job_workno, @status, @created_by, @created_at);
        SELECT SCOPE_IDENTITY() AS id;
      `);

    return result.recordset[0].id;
  } catch (error) {
    throw new Error(`Error inserting material return: ${error.message}`);
  }
}

static async getLastItem(req) {
  try {
    const pool = await getConnection(req); // Get DB connection

    const result = await pool.request().query(`
      SELECT TOP 1 material_returnno
      FROM ${this.tablename}
      ORDER BY material_returnno DESC
    `);

    let lastNumber = result.recordset[0]?.material_returnno || 0;
    lastNumber = parseInt(lastNumber);

    const nextNumber = lastNumber + 1;

    console.log('Next Material Receipt No:', nextNumber);
    return `${nextNumber}`;
  } catch (error) {
    throw new Error(`Error fetching last material_returnno: ${error.message}`);
  }
}
static async getAllSearch(dataFilter, req) {
  try {
    console.log("📥 Incoming dataFilter:", JSON.stringify(dataFilter, null, 2));
    const pool = await getConnection(req);

    let query = `SELECT * FROM ${this.tablename} WHERE (return_date BETWEEN @startDate AND @endDate)`;
    let countQuery = `SELECT COUNT(*) AS totalRecords FROM ${this.tablename} WHERE (return_date BETWEEN @startDate AND @endDate)`;

    const request = pool.request();

    // Bind material_returnno filter if provided
    if (dataFilter.search !== null && dataFilter.search !== undefined && dataFilter.search !== '') {
      query += ` AND material_returnno = @material_returnno`;
      countQuery += ` AND material_returnno = @material_returnno`;
      request.input("material_returnno", sql.Int, dataFilter.search);
      console.log("🔍 Filter - material_returnno:", dataFilter.search);
    }

    // Bind status filter if not All
    if (dataFilter.status && dataFilter.status !== 'All') {
      query += ` AND status = @status`;
      countQuery += ` AND status = @status`;
      request.input("status", sql.NVarChar, dataFilter.status);
      console.log("🔍 Filter - status:", dataFilter.status);
    }

    // Date range filter
    request
      .input("startDate", sql.Date, dataFilter.startDate)
      .input("endDate", sql.Date, dataFilter.endDate);
    console.log("📅 Date Range:", dataFilter.startDate, "→", dataFilter.endDate);

    // Pagination calculation
    const perPage = dataFilter.perPage || 50;
    const currentPage = dataFilter.currentPage || 1;
    const offset = (currentPage - 1) * perPage;

    query += ` ORDER BY id DESC OFFSET @offset ROWS FETCH NEXT @perPage ROWS ONLY`;
    request.input("offset", sql.Int, offset).input("perPage", sql.Int, perPage);

    console.log("🧾 Final Query:", query);
    console.log("🧮 Count Query:", countQuery);
    console.log("📊 Pagination → Page:", currentPage, "| Per Page:", perPage, "| Offset:", offset);

    // Execute count
    const countResult = await request.query(countQuery);
    const totalRecords = countResult.recordset[0].totalRecords;
    const totalPages = Math.ceil(totalRecords / perPage);

    console.log("📈 Total Records:", totalRecords, "| Total Pages:", totalPages);

    // Execute main data query
    const result = await request.query(query);
    const recordset = result.recordset;

    console.log("✅ Records fetched:", recordset.length);

    return {
      records: recordset,
      totalPages,
      totalRecords,
      currentPage,
      perPage
    };
  } catch (err) {
    console.error('❌ Error retrieving material return:', err);
    throw new Error('Error retrieving material return');
  }
}

static async update(id, data, req, user_id) {
  try {
    const pool = await getConnection(req);

    await pool.request()
      .input('id', sql.Int, id)
      .input('company_code', sql.Int, data.company_code)
      .input('company_name', sql.VarChar(50), data.company_name)
      .input('material_returnno', sql.Int, data.material_returnno)
      .input('return_date', sql.Date, data.return_date)
      .input('job_workno', sql.Int, data.job_workno)
      .input('status', sql.VarChar(50), data.status)
      .input('updated_by', sql.Int, user_id)
      .input('updated_at', sql.DateTime, new Date())
      .query(`
        UPDATE ${this.tablename}
        SET 
          company_code = @company_code,
          company_name = @company_name,
          material_returnno = @material_returnno,
          return_date = @return_date,
          job_workno = @job_workno,
          status = @status,
          updated_by = @updated_by,
          updated_at = @updated_at
        WHERE id = @id
      `);
  } catch (error) {
    throw new Error(`Error updating material return: ${error.message}`);
  }
}



}


module.exports = JobworkMaterialReturn;