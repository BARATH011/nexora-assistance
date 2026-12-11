const getConnection = require('../server');
const sql = require('mssql');

class DailyPlan {
  static tablename = 'daily_plan';


  static async create(data, req, request = null) {
    try {
      const poolOrRequest = request || await getConnection(req);
      const reqObj = request || poolOrRequest.request();

function toSqlTime(value) {
  if (!value) return null;

 
  if (value instanceof Date) return value;

  if (/^\d{2}:\d{2}$/.test(value)) {
    value += ":00";
  }

  const [hh, mm, ss] = value.split(":");
  const d = new Date();
  d.setHours(parseInt(hh, 10));
  d.setMinutes(parseInt(mm, 10));
  d.setSeconds(parseInt(ss || 0, 10));
  d.setMilliseconds(0);
  return d;
}



      const result = await reqObj
        .input('location_id', sql.Int, data.location_id)
        .input('document_no', sql.NVarChar, data.document_no.toString())
        .input('document_date', sql.Date, data.document_date)
        .input('shift', sql.NVarChar(50), data.shift)
       .input('from_time', sql.Time, toSqlTime(data.from_time))
.input('to_time', sql.Time, toSqlTime(data.to_time))

        .input('operation_id', sql.Int, data.operation_id)
        .input('production_date', sql.Date, data.production_date)
        .input('work_center_id', sql.Int, data.work_center_id)
        .input('status', sql.NVarChar, data.status)
        .input('prepared_by', sql.Int, data.prepared_by || null)
        .input('remarks', sql.Text, data.remarks || null)
        .input('created_by', sql.Int, data.created_by)
        .input('created_at', sql.DateTime, new Date())
        .input('updated_by', sql.Int, data.updated_by || null)
        .input('updated_at', sql.DateTime, data.updated_at || null)
        .query(`
          INSERT INTO ${this.tablename} (
            location_id, document_no, document_date, shift, from_time, to_time, 
            operation_id, production_date, work_center_id, status,
            prepared_by, remarks, created_by, created_at, updated_by, updated_at
          )
          VALUES (
            @location_id, @document_no, @document_date, @shift, @from_time, @to_time,
            @operation_id, @production_date, @work_center_id, @status,
            @prepared_by, @remarks, @created_by, @created_at, @updated_by, @updated_at
          );
          SELECT SCOPE_IDENTITY() AS id
        `);

      return result.recordset[0].id;
    } catch (error) {
      throw new Error(`Error creating daily plan: ${error.message}`);
    }
  }

  // Get All
  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query(`
        SELECT 
          id, location_id, document_no, 
          FORMAT(document_date, 'yyyy-MM-dd') as document_date,
          shift, 
          CONVERT(VARCHAR(8), from_time, 108) as from_time,
          CONVERT(VARCHAR(8), to_time, 108) as to_time,
          operation_id, 
          FORMAT(production_date, 'yyyy-MM-dd') as production_date,
          work_center_id, status, prepared_by, remarks
        FROM ${this.tablename}
      `);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching daily plans: ${error.message}`);
    }
  }

  // Get By ID
  static async getById(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`
          SELECT 
            id, location_id, document_no, 
            FORMAT(document_date, 'yyyy-MM-dd') as document_date,
            shift, 
            CONVERT(VARCHAR(8), from_time, 108) as from_time,
            CONVERT(VARCHAR(8), to_time, 108) as to_time,
            operation_id, 
            FORMAT(production_date, 'yyyy-MM-dd') as production_date,
            work_center_id, status, prepared_by, remarks
          FROM ${this.tablename} 
          WHERE id = @id
        `);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching daily plan: ${error.message}`);
    }
  }

  static async update(id, data, req) {
    try {
      function toSqlTime(value) {
  if (!value) return null;

 
  if (value instanceof Date) return value;

  if (/^\d{2}:\d{2}$/.test(value)) {
    value += ":00";
  }

  const [hh, mm, ss] = value.split(":");
  const d = new Date();
  d.setHours(parseInt(hh, 10));
  d.setMinutes(parseInt(mm, 10));
  d.setSeconds(parseInt(ss || 0, 10));
  d.setMilliseconds(0);
  return d;
}
      const pool = await getConnection(req);
      await pool.request()
        .input('id', sql.Int, id)
        .input('location_id', sql.Int, data.location_id)
        .input('document_no', sql.NVarChar, data.document_no)
        .input('document_date', sql.Date, data.document_date)
        .input('shift', sql.NVarChar(50), data.shift)
        .input('from_time', sql.Time,toSqlTime(data.from_time) )
        .input('to_time', sql.Time, toSqlTime(data.to_time))
        .input('operation_id', sql.Int, data.operation_id)
        .input('production_date', sql.Date, data.production_date)
        .input('work_center_id', sql.Int, data.work_center_id)
        .input('status', sql.NVarChar, data.status)
        .input('prepared_by', sql.Int, data.prepared_by)
        .input('remarks', sql.Text, data.remarks)
        .input('updated_by', sql.Int, data.updated_by)
        .input('updated_at', sql.DateTime, new Date())
        .query(`
          UPDATE ${this.tablename}
          SET location_id = @location_id,
              document_no = @document_no,
              document_date = @document_date,
              shift = @shift,
              from_time = @from_time,
              to_time = @to_time,
              operation_id = @operation_id,
              production_date = @production_date,
              work_center_id = @work_center_id,
              status = @status,
              prepared_by = @prepared_by,
              remarks = @remarks,
              updated_by = @updated_by,
              updated_at = @updated_at
          WHERE id = @id
        `);

      return true;
    } catch (error) {
      throw new Error(`Error updating daily plan: ${error.message}`);
    }
  }


  static async delete(id, req) {
    try {
      const pool = await getConnection(req);
      await pool.request()
        .input('id', sql.Int, id)
        .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
      return true;
    } catch (error) {
      throw new Error(`Error deleting daily plan: ${error.message}`);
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

      return result.recordset[0]?.document_no || "0";
    } catch (error) {
      throw new Error(`Error fetching last daily plan: ${error.message}`);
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

      if (dataFilter.startDate) {
        query += ' AND document_date >= @startDate';
        countQuery += ' AND document_date >= @startDate';
        params.push({ name: 'startDate', type: sql.Date, value: dataFilter.startDate });
      }

      if (dataFilter.endDate) {
        query += ' AND document_date <= @endDate';
        countQuery += ' AND document_date <= @endDate';
        params.push({ name: 'endDate', type: sql.Date, value: dataFilter.endDate });
      }

      if (dataFilter.shift) {
        query += ' AND shift = @shift';
        countQuery += ' AND shift = @shift';
        params.push({ name: 'shift', type: sql.NVarChar, value: dataFilter.shift });
      }

      // Pagination
      const perPage = dataFilter.perPage || 10;
      const currentPage = dataFilter.currentPage || 1;
      const offset = (currentPage - 1) * perPage;

      query += ` ORDER BY document_date DESC, document_no DESC OFFSET @offset ROWS FETCH NEXT @perPage ROWS ONLY`;
      params.push({ name: 'offset', type: sql.Int, value: offset });
      params.push({ name: 'perPage', type: sql.Int, value: perPage });

      // Execute
      const request = pool.request();
      params.forEach(param => {
        request.input(param.name, param.type, param.value);
      });

      const result = await request.query(query);
      const records = result.recordset;

      const countRequest = pool.request();
      params.slice(0, -2).forEach(param => { // Exclude pagination params from count query
        countRequest.input(param.name, param.type, param.value);
      });

      const countResult = await countRequest.query(countQuery);
      const totalRecords = countResult.recordset[0].totalRecords;
      const totalPages = Math.ceil(totalRecords / perPage);

      return { records, totalPages, totalRecords, currentPage, perPage };
    } catch (error) {
      throw new Error(`Error searching daily plans: ${error.message}`);
    }
  }
}

module.exports = DailyPlan;