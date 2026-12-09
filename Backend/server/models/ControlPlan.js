const getConnection = require('../server');
const sql = require('mssql');

class ControlPlan {
  static tablename = 'control_plan';

  static async create(data, req, transaction) {
    try {
      const pool = await getConnection(req);
      let request = transaction ? new sql.Request(transaction) : pool.request();

      const result = await request
        .input('status', sql.NVarChar, data.status)
        .input('location_id', sql.NVarChar, data.location_id)
        .input('item_group', sql.NVarChar, data.item_group)
        .input('item_code', sql.NVarChar, data.item_code)
        .input('item_name', sql.NVarChar, data.item_name)
        .input('process_sheet_no', sql.NVarChar, data.process_sheet_no || null)
        .input('customer', sql.NVarChar, data.customer)
        .input('our_assy_ref_no', sql.NVarChar, data.our_assy_ref_no || null)
        .input('contact_person', sql.NVarChar, data.contact_person)
        .input('supplier_plant_approval', sql.NVarChar, data.supplier_plant_approval)
        .input('cust_engg_approval', sql.NVarChar, data.cust_engg_approval)
        .input('cust_quality_approval', sql.NVarChar, data.cust_quality_approval)
        .input('other_approval', sql.NVarChar, data.other_approval) 
        .input('cust_requirement', sql.NVarChar, data.cust_requirement)
        .input('document_no', sql.NVarChar, data.document_no)
        .input('is_primary', sql.Bit, data.primary)
        .input('document_date', sql.Date, data.document_date)
        .input('plan_type', sql.NVarChar, data.plan_type)
        .input('revision_no', sql.NVarChar, data.revision_no)
        .input('revision_date', sql.Date, data.revision_date)
        .input('supplier_id', sql.Int, data.supplier_id)
        .input('customer_assy_ref_no', sql.NVarChar, data.customer_assy_ref_no || null)
        .input('phone', sql.NVarChar, data.phone)
        .input('approval_date1', sql.Date, data.approval_date1)
        .input('approval_date2', sql.Date, data.approval_date2)
        .input('approval_date3', sql.Date, data.approval_date3)
        .input('approval_date4', sql.Date, data.approval_date4)
        .input('core_team', sql.NVarChar, data.core_team)
        .input('active', sql.Bit, data.active)
        .input('prepared_by', sql.NVarChar, data.prepared_by)
        .input('approved_by', sql.NVarChar, data.approved_by)
        .input('remarks', sql.NVarChar, data.remarks || null)
        .input('created_by', sql.Int, data.created_by)
        .query(`INSERT INTO ${this.tablename} (
          status, location_id, item_group, item_code, item_name, process_sheet_no,
          customer, our_assy_ref_no, contact_person, supplier_plant_approval,
          cust_engg_approval, cust_quality_approval, other_approval, cust_requirement,
          document_no, is_primary, document_date, plan_type, revision_no, revision_date,
          supplier_id, customer_assy_ref_no, phone, approval_date1, approval_date2,
          approval_date3, approval_date4, core_team, active, prepared_by, approved_by,
          remarks, created_by
        ) VALUES (
          @status, @location_id, @item_group, @item_code, @item_name, @process_sheet_no,
          @customer, @our_assy_ref_no, @contact_person, @supplier_plant_approval,
          @cust_engg_approval, @cust_quality_approval, @other_approval, @cust_requirement,
          @document_no, @is_primary, @document_date, @plan_type, @revision_no, @revision_date,
          @supplier_id, @customer_assy_ref_no, @phone, @approval_date1, @approval_date2,
          @approval_date3, @approval_date4, @core_team, @active, @prepared_by, @approved_by,
          @remarks, @created_by
        ); SELECT SCOPE_IDENTITY() AS id`);

      return result.recordset[0].id;
    } catch (error) {
      throw new Error(`Error creating control plan: ${error.message}`);
    }
  }

  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query('SELECT * FROM control_plan');
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching control plans: ${error.message}`);
    }
  }

  static async getAllSearch(dataFilter, req) {
    try {
      const pool = await getConnection(req);
      const tablename = 'control_plan';

      let query = `SELECT * FROM ${tablename} WHERE (document_date BETWEEN @startDate AND @endDate)`;
      let countQuery = `SELECT COUNT(*) AS totalRecords FROM ${tablename} WHERE (document_date BETWEEN @startDate AND @endDate)`;

      let request = pool.request();

      if (dataFilter.search?.trim()) {
        query += ` AND (document_no LIKE @search OR item_code LIKE @search OR item_name LIKE @search)`;
        countQuery += ` AND (document_no LIKE @search OR item_code LIKE @search OR item_name LIKE @search)`;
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
      console.error('Error searching control plans:', err);
      throw new Error('Error searching control plans');
    }
  }

  static async getById(id, req) {
    try {
      const query = `
      SELECT 
        id, status, location_id, item_group, item_code, item_name, process_sheet_no,
        customer, our_assy_ref_no, contact_person, supplier_plant_approval,
        cust_engg_approval, cust_quality_approval, other_approval, cust_requirement,
        document_no, is_primary, FORMAT(document_date, 'yyyy-MM-dd') as document_date,
        plan_type, revision_no, FORMAT(revision_date, 'yyyy-MM-dd') as revision_date,
        supplier_id, customer_assy_ref_no, phone, 
        FORMAT(approval_date1, 'yyyy-MM-dd') as approval_date1,
        FORMAT(approval_date2, 'yyyy-MM-dd') as approval_date2,
        FORMAT(approval_date3, 'yyyy-MM-dd') as approval_date3,
        FORMAT(approval_date4, 'yyyy-MM-dd') as approval_date4,
        core_team, active, prepared_by, approved_by, remarks,
        created_by, FORMAT(created_at, 'yyyy-MM-dd HH:mm:ss') as created_at
      FROM ${this.tablename}
      WHERE id = @id
    `;

      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(query);

      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching control plan: ${error.message}`);
    }
  }

  static async update(id, data, req, transaction) {
    try {
      const pool = await getConnection(req);
      let request = transaction ? new sql.Request(transaction) : pool.request();
      await request
        .input('id', sql.Int, id)
        .input('status', sql.NVarChar, data.status)
        .input('location_id', sql.NVarChar, data.location_id)
        .input('item_group', sql.NVarChar, data.item_group)
        .input('item_code', sql.NVarChar, data.item_code)
        .input('item_name', sql.NVarChar, data.item_name)
        .input('process_sheet_no', sql.NVarChar, data.process_sheet_no || null)
        .input('customer', sql.NVarChar, data.customer)
        .input('our_assy_ref_no', sql.NVarChar, data.our_assy_ref_no || null)
        .input('contact_person', sql.NVarChar, data.contact_person)
        .input('supplier_plant_approval', sql.NVarChar, data.supplier_plant_approval)
        .input('cust_engg_approval', sql.NVarChar, data.cust_engg_approval)
        .input('cust_quality_approval', sql.NVarChar, data.cust_quality_approval)
        .input('other_approval', sql.NVarChar, data.other_approval)
        .input('cust_requirement', sql.NVarChar, data.cust_requirement)
        .input('document_no', sql.NVarChar, data.document_no)
        .input('is_primary', sql.Bit, data.primary)
        .input('document_date', sql.Date, data.document_date)
        .input('plan_type', sql.NVarChar, data.plan_type)
        .input('revision_no', sql.NVarChar, data.revision_no)
        .input('revision_date', sql.Date, data.revision_date)
        .input('supplier_id', sql.Int, data.supplier_id)
        .input('customer_assy_ref_no', sql.NVarChar, data.customer_assy_ref_no || null)
        .input('phone', sql.NVarChar, data.phone)
        .input('approval_date1', sql.Date, data.approval_date1)
        .input('approval_date2', sql.Date, data.approval_date2)
        .input('approval_date3', sql.Date, data.approval_date3)
        .input('approval_date4', sql.Date, data.approval_date4)
        .input('core_team', sql.NVarChar, data.core_team)
        .input('active', sql.Bit, data.active)
        .input('prepared_by', sql.NVarChar, data.prepared_by)
        .input('approved_by', sql.NVarChar, data.approved_by)
        .input('remarks', sql.NVarChar, data.remarks || null)
        .input('updated_by', sql.Int, data.updated_by)
        .input('updated_at', sql.DateTime, new Date())
        .query(`
        UPDATE ${this.tablename}
        SET 
          status = @status,
          location_id = @location_id,
          item_group = @item_group,
          item_code = @item_code,
          item_name = @item_name,
          process_sheet_no = @process_sheet_no,
          customer = @customer,
          our_assy_ref_no = @our_assy_ref_no,
          contact_person = @contact_person,
          supplier_plant_approval = @supplier_plant_approval,
          cust_engg_approval = @cust_engg_approval,
          cust_quality_approval = @cust_quality_approval,
          other_approval = @other_approval,
          cust_requirement = @cust_requirement,
          document_no = @document_no,
          is_primary = @is_primary,
          document_date = @document_date,
          plan_type = @plan_type,
          revision_no = @revision_no,
          revision_date = @revision_date,
          supplier_id = @supplier_id,
          customer_assy_ref_no = @customer_assy_ref_no,
          phone = @phone,
          approval_date1 = @approval_date1,
          approval_date2 = @approval_date2,
          approval_date3 = @approval_date3,
          approval_date4 = @approval_date4,
          core_team = @core_team,
          active = @active,
          prepared_by = @prepared_by,
          approved_by = @approved_by,
          remarks = @remarks,
          updated_by = @updated_by,
          updated_at = @updated_at
        WHERE id = @id
      `);
    } catch (error) {
      throw new Error(`Error updating control plan: ${error.message}`);
    }
  }

  static async delete(id, req) {
    try {
      const pool = await getConnection(req);
      await pool.request()
        .input('id', sql.Int, id)
        .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
    } catch (error) {
      throw new Error(`Error deleting control plan: ${error.message}`);
    }
  }
}

module.exports = ControlPlan;