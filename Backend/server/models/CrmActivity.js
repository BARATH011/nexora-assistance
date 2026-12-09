
const getConnection = require('../server');
const sql = require('mssql');

class CrmActivity {
  static tablename = 'crm_activity';

  static async create(data, req, transaction) {
    try {
      const pool = await getConnection(req);
      let request = transaction ? new sql.Request(transaction) : pool.request();

      const result = await request
        .input('activity_type', sql.NVarChar, data.activity_type)
        .input('document_no', sql.NVarChar, data.document_no)
        .input('type', sql.NVarChar, data.type)
        .input('subject', sql.NVarChar, data.subject)
        .input('bp_code_id', sql.Int, data.bp_code_id)
        .input('bp_code', sql.NVarChar, data.bp_code)
        .input('bp_name', sql.NVarChar, data.bp_name)
        .input('contact_person', sql.Int, data.contact_person)
        .input('contact_person_name', sql.NVarChar, data.contact_person_name)
        .input('telephone', sql.NVarChar, data.telephone)
        .input('assigned_to_id', sql.Int, data.assigned_to_id)
        .input('assigned_to_name', sql.NVarChar, data.assigned_to_name)
        .input('assigned_by_id', sql.Int, data.assigned_by_id)
        .input('assigned_by_name', sql.NVarChar, data.assigned_by_name)
        .input('remarks', sql.NVarChar, data.remarks)
        .input('is_active', sql.Bit, data.is_active)
        .input('created_by', sql.Int, data.created_by)
        .query(`INSERT INTO ${this.tablename} (
          activity_type, document_no, type, subject, bp_code_id, bp_code, bp_name,
          contact_person, contact_person_name, telephone, assigned_to_id, assigned_to_name,
          assigned_by_id, assigned_by_name, remarks, is_active, created_by
        ) VALUES (
          @activity_type, @document_no, @type, @subject, @bp_code_id, @bp_code, @bp_name,
          @contact_person, @contact_person_name, @telephone, @assigned_to_id, @assigned_to_name,
          @assigned_by_id, @assigned_by_name, @remarks, @is_active, @created_by
        ); SELECT SCOPE_IDENTITY() AS id`);

      return result.recordset[0].id;
    } catch (error) {
      throw new Error(`Error creating CRM Activity: ${error.message}`);
    }
  }

  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query('SELECT * FROM crm_activity WHERE is_active = 1');
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching CRM Activities: ${error.message}`);
    }
  }

  static async getAllSearch(dataFilter, req) {
    try {
      const pool = await getConnection(req);
      const tablename = 'crm_activity';

      let query = `SELECT * FROM ${tablename} WHERE is_active = 1`;
      let countQuery = `SELECT COUNT(*) AS totalRecords FROM ${tablename} WHERE is_active = 1`;

      let request = pool.request();

      if (dataFilter.search?.trim()) {
        query += ` AND (document_no LIKE @search OR bp_name LIKE @search OR subject LIKE @search)`;
        countQuery += ` AND (document_no LIKE @search OR bp_name LIKE @search OR subject LIKE @search)`;
        request.input("search", sql.NVarChar, `%${dataFilter.search.trim()}%`);
      }

      if (dataFilter.startDate && dataFilter.endDate) {
        query += ` AND created_at BETWEEN @startDate AND @endDate`;
        countQuery += ` AND created_at BETWEEN @startDate AND @endDate`;
        request.input("startDate", sql.Date, dataFilter.startDate);
        request.input("endDate", sql.Date, dataFilter.endDate);
      }

      if (dataFilter.activity_type && dataFilter.activity_type !== 'All') {
        query += ` AND activity_type = @activity_type`;
        countQuery += ` AND activity_type = @activity_type`;
        request.input("activity_type", sql.NVarChar, dataFilter.activity_type);
      }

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
      console.error('Error searching CRM Activities:', err);
      throw new Error('Error searching CRM Activities');
    }
  }

  static async getById(id, req) {
    try {
      const query = `
        SELECT 
          id, activity_type, document_no, type, subject, bp_code_id, bp_code, bp_name,
          contact_person, contact_person_name, telephone, assigned_to_id, assigned_to_name,
          assigned_by_id, assigned_by_name, remarks, is_active, created_by,
          FORMAT(created_at, 'yyyy-MM-dd HH:mm:ss') as created_at,
          FORMAT(updated_at, 'yyyy-MM-dd HH:mm:ss') as updated_at
        FROM ${this.tablename}
        WHERE id = @id
      `;

      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(query);

      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching CRM Activity: ${error.message}`);
    }
  }

  static async update(id, data, req, transaction) {
    try {
      const pool = await getConnection(req);
      let request = transaction ? new sql.Request(transaction) : pool.request();
      
      await request
        .input('id', sql.Int, id)
        .input('activity_type', sql.NVarChar, data.activity_type)
        .input('document_no', sql.NVarChar, data.document_no)
        .input('type', sql.NVarChar, data.type)
        .input('subject', sql.NVarChar, data.subject)
        .input('bp_code_id', sql.Int, data.bp_code_id)
        .input('bp_code', sql.NVarChar, data.bp_code)
        .input('bp_name', sql.NVarChar, data.bp_name)
        .input('contact_person', sql.Int, data.contact_person)
        .input('contact_person_name', sql.NVarChar, data.contact_person_name)
        .input('telephone', sql.NVarChar, data.telephone)
        .input('assigned_to_id', sql.Int, data.assigned_to_id)
        .input('assigned_to_name', sql.NVarChar, data.assigned_to_name)
        .input('assigned_by_id', sql.Int, data.assigned_by_id)
        .input('assigned_by_name', sql.NVarChar, data.assigned_by_name)
        .input('remarks', sql.NVarChar, data.remarks)
        .input('is_active', sql.Bit, data.is_active)
        .input('updated_by', sql.Int, data.updated_by)
        .input('updated_at', sql.DateTime, new Date())
        .query(`
          UPDATE ${this.tablename}
          SET 
            activity_type = @activity_type,
            document_no = @document_no,
            type = @type,
            subject = @subject,
            bp_code_id = @bp_code_id,
            bp_code = @bp_code,
            bp_name = @bp_name,
            contact_person = @contact_person,
            contact_person_name = @contact_person_name,
            telephone = @telephone,
            assigned_to_id = @assigned_to_id,
            assigned_to_name = @assigned_to_name,
            assigned_by_id = @assigned_by_id,
            assigned_by_name = @assigned_by_name,
            remarks = @remarks,
            is_active = @is_active,
            updated_by = @updated_by,
            updated_at = @updated_at
          WHERE id = @id
        `);
    } catch (error) {
      throw new Error(`Error updating CRM Activity: ${error.message}`);
    }
  }

  static async delete(id, req) {
    try {
      const pool = await getConnection(req);
      await pool.request()
        .input('id', sql.Int, id)
        .query(`UPDATE ${this.tablename} SET is_active = 0 WHERE id = @id`);
    } catch (error) {
      throw new Error(`Error deleting CRM Activity: ${error.message}`);
    }
  }
}

module.exports = CrmActivity;
