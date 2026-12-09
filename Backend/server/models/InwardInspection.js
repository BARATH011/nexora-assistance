
const getConnection = require('../server');
const sql = require('mssql');

class InwardInspection {
  static tablename = 'inward_inspections';

  static async create(data, req, transaction) {
    try {
      const pool = await getConnection(req);
      let request = transaction ? new sql.Request(transaction) : pool.request();

      const result = await request
        .input('document_no', sql.NVarChar, data.document_no)
        .input('document_date', sql.Date, data.document_date)
        .input('posting_date', sql.Date, data.posting_date)
        .input('inspection_date', sql.Date, data.inspection_date)
        .input('grn_date', sql.Date, data.grn_date)
        .input('grn_no', sql.NVarChar, data.grn_no)
        .input('stores_accp_date', sql.Date, data.stores_accp_date)
        .input('type', sql.NVarChar, data.type)
        .input('inspection_status', sql.NVarChar, data.inspection_status)
        .input('stores_acceptance', sql.Bit, data.stores_acceptance || 0)
        .input('inspection_remarks', sql.NVarChar, data.inspection_remarks || '')
        .input('disposal_action', sql.NVarChar, data.disposal_action || '')
        .input('reviewed_by', sql.NVarChar, data.reviewed_by || '')
        .input('inspected_by', sql.NVarChar, data.inspected_by || '')
        .input('reason_for_pending', sql.NVarChar, data.reason_for_pending || '')
        .input('status', sql.NVarChar, data.status || 'Open')
        .input('created_by', sql.Int, data.created_by)
        .query(`INSERT INTO ${this.tablename} (
          document_no, document_date, posting_date, inspection_date, grn_date,
          grn_no, stores_accp_date, type, inspection_status, stores_acceptance,
          inspection_remarks, disposal_action, reviewed_by, inspected_by,
          reason_for_pending, status, created_by
        ) VALUES (
          @document_no, @document_date, @posting_date, @inspection_date, @grn_date,
          @grn_no, @stores_accp_date, @type, @inspection_status, @stores_acceptance,
          @inspection_remarks, @disposal_action, @reviewed_by, @inspected_by,
          @reason_for_pending, @status, @created_by
        ); SELECT SCOPE_IDENTITY() AS id`);

      return result.recordset[0].id;
    } catch (error) {
      throw new Error(`Error creating inward inspection: ${error.message}`);
    }
  }

  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query(`
        SELECT 
          id, document_no, 
          FORMAT(document_date, 'yyyy-MM-dd') as document_date,
          FORMAT(posting_date, 'yyyy-MM-dd') as posting_date,
          FORMAT(inspection_date, 'yyyy-MM-dd') as inspection_date,
          FORMAT(grn_date, 'yyyy-MM-dd') as grn_date,
          grn_no, type, inspection_status, status
        FROM ${this.tablename}
        ORDER BY id DESC
      `);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching inward inspections: ${error.message}`);
    }
  }

  static async getAllSearch(dataFilter, req) {
    try {
      const pool = await getConnection(req);
      let query = `SELECT * FROM ${this.tablename} WHERE (document_date BETWEEN @startDate AND @endDate)`;
      let countQuery = `SELECT COUNT(*) AS totalRecords FROM ${this.tablename} WHERE (document_date BETWEEN @startDate AND @endDate)`;

      let request = pool.request();

      if (dataFilter.search?.trim()) {
        query += ` AND (document_no LIKE @search OR grn_no LIKE @search)`;
        countQuery += ` AND (document_no LIKE @search OR grn_no LIKE @search)`;
        request.input("search", sql.NVarChar, `%${dataFilter.search.trim()}%`);
      }

      if (dataFilter.status && dataFilter.status !== 'All') {
        query += ` AND status = @status`;
        countQuery += ` AND status = @status`;
        request.input("status", sql.NVarChar, dataFilter.status);
      }

      if (dataFilter.type && dataFilter.type !== 'All') {
        query += ` AND type = @type`;
        countQuery += ` AND type = @type`;
        request.input("type", sql.NVarChar, dataFilter.type);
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
      console.error('Error searching inward inspections:', err);
      throw new Error('Error searching inward inspections');
    }
  }

  static async getById(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`
          SELECT 
            id, document_no, 
            FORMAT(document_date, 'yyyy-MM-dd') as document_date,
            FORMAT(posting_date, 'yyyy-MM-dd') as posting_date,
            FORMAT(inspection_date, 'yyyy-MM-dd') as inspection_date,
            FORMAT(grn_date, 'yyyy-MM-dd') as grn_date,
            grn_no, 
            FORMAT(stores_accp_date, 'yyyy-MM-dd') as stores_accp_date,
            type, inspection_status, stores_acceptance,
            inspection_remarks, disposal_action, reviewed_by,
            inspected_by, reason_for_pending, status,
            created_by, created_at
          FROM ${this.tablename}
          WHERE id = @id
        `);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching inward inspection: ${error.message}`);
    }
  }

  static async update(id, data, req, transaction) {
    try {
      const pool = await getConnection(req);
      let request = transaction ? new sql.Request(transaction) : pool.request();
      
      await request
        .input('id', sql.Int, id)
        .input('document_no', sql.NVarChar, data.document_no)
        .input('document_date', sql.Date, data.document_date)
        .input('posting_date', sql.Date, data.posting_date)
        .input('inspection_date', sql.Date, data.inspection_date)
        .input('grn_date', sql.Date, data.grn_date)
        .input('grn_no', sql.NVarChar, data.grn_no)
        .input('stores_accp_date', sql.Date, data.stores_accp_date)
        .input('type', sql.NVarChar, data.type)
        .input('inspection_status', sql.NVarChar, data.inspection_status)
        .input('stores_acceptance', sql.Bit, data.stores_acceptance || 0)
        .input('inspection_remarks', sql.NVarChar, data.inspection_remarks || '')
        .input('disposal_action', sql.NVarChar, data.disposal_action || '')
        .input('reviewed_by', sql.NVarChar, data.reviewed_by || '')
        .input('inspected_by', sql.NVarChar, data.inspected_by || '')
        .input('reason_for_pending', sql.NVarChar, data.reason_for_pending || '')
        .input('status', sql.NVarChar, data.status || 'Open')
        .input('updated_by', sql.Int, data.updated_by)
        .input('updated_at', sql.DateTime, new Date())
        .query(`
          UPDATE ${this.tablename}
          SET 
            document_no = @document_no,
            document_date = @document_date,
            posting_date = @posting_date,
            inspection_date = @inspection_date,
            grn_date = @grn_date,
            grn_no = @grn_no,
            stores_accp_date = @stores_accp_date,
            type = @type,
            inspection_status = @inspection_status,
            stores_acceptance = @stores_acceptance,
            inspection_remarks = @inspection_remarks,
            disposal_action = @disposal_action,
            reviewed_by = @reviewed_by,
            inspected_by = @inspected_by,
            reason_for_pending = @reason_for_pending,
            status = @status,
            updated_by = @updated_by,
            updated_at = @updated_at
          WHERE id = @id
        `);
    } catch (error) {
      throw new Error(`Error updating inward inspection: ${error.message}`);
    }
  }

  static async delete(id, req) {
    try {
      const pool = await getConnection(req);
      await pool.request()
        .input('id', sql.Int, id)
        .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
    } catch (error) {
      throw new Error(`Error deleting inward inspection: ${error.message}`);
    }
  }
}

module.exports = InwardInspection;