const  getConnection  = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');
 
class PurchaseEnquiry {
  static async create(data, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('vendor_id', sql.Int, data.vendor_id)
        .input('enquiry_no', sql.Int, data.enquiry_no)
        .input('status', sql.NVarChar, data.status)
        .input('enquiry_date', sql.Date, data.enquiry_date)
        .input('valid_until', sql.Date, data.valid_until)
        .input('name', sql.NVarChar, data.name)
        .input('contact_person_id', sql.Int, data.contact_person_id)
        .input('payment_term_id', sql.Int, data.payment_term_id)
        .input('bp_project_id', sql.Int, data.bp_project_id)
        .input('sales_emp_id', sql.Int, data.sales_emp_id)
        .input('owner_id', sql.Int, data.owner_id)
        .input('sub_total', sql.Float, data.sub_total)
        .input('discount_percent', sql.Float, data.discount_percent)
        .input('discount', sql.Float, data.discount)
        .input('tax', sql.Float, data.tax)
        .input('round_off', sql.Float, data.round_off || 0.0)
        .input('total', sql.Float, data.total)
        .input('remarks', sql.Text, data.remarks)
        //.input('is_active', sql.TinyInt, data.is_active)
        .input('created_by', sql.Int, data.created_by)
       // .input('created_at', sql.DateTime, new Date())
        .query(`INSERT INTO purchase_enquiry (
          vendor_id, enquiry_no, status, enquiry_date, valid_until, name, contact_person_id,
          payment_term_id, bp_project_id, sales_emp_id, owner_id, sub_total, discount_percent,
          discount, tax, round_off, total, remarks, created_by
        ) VALUES (
          @vendor_id, @enquiry_no, @status, @enquiry_date, @valid_until, @name, @contact_person_id,
          @payment_term_id, @bp_project_id, @sales_emp_id, @owner_id, @sub_total, @discount_percent,
          @discount, @tax, @round_off, @total, @remarks,   @created_by
        ); SELECT SCOPE_IDENTITY() AS id`);
      return result.recordset[0].id;
    } catch (error) {
      throw new Error(`Error creating purchase enquiry: ${error.message}`);
    }
  }

  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query('SELECT * FROM purchase_enquiry');
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching purchase enquiries: ${error.message}`);
    }
  }

  
  static async getByCustomerId(vendor_id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
      .input('vendor_id', sql.Int, vendor_id)
      .query(`SELECT * FROM purchase_enquiry where vendor_id=@vendor_id and status ='Open'`);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching purchase enquiries: ${error.message}`);
    }
  }
  
  static async getLastItem(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        
        .query('SELECT enquiry_no FROM purchase_enquiry   ORDER BY id DESC');
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching purchase enquiry: ${error.message}`);
    }
  }
  static async getById(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`SELECT [id], [vendor_id]
        ,[enquiry_no]
        ,[status]
        ,FORMAT(enquiry_date, 'yyyy-MM-dd') as [enquiry_date]
        ,FORMAT(valid_until, 'yyyy-MM-dd') as [valid_until]
        ,[name]
        ,[contact_person_id]
        ,[vendor_ref_no]
        ,[payment_term_id]
        ,[bp_project_id]
        ,[sales_emp_id]
        ,[owner_id]
        ,[sub_total]
        ,[discount_percent]
        ,[discount]
        ,[tax]
        ,[round_off]
        ,[total]
        ,[remarks]
        ,[is_active] FROM purchase_enquiry WHERE id = @id`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching purchase enquiry: ${error.message}`);
    }
  }

  static async update(id, data, req) {
    try {
      const pool = await getConnection(req);
      await pool.request()
        .input('id', sql.Int, id)
        .input('vendor_id', sql.Int, data.vendor_id)
        .input('enquiry_no', sql.Int, data.enquiry_no)
        .input('status', sql.NVarChar, data.status)
        .input('enquiry_date', sql.Date, data.enquiry_date)
        .input('valid_until', sql.Date, data.valid_until)
        .input('name', sql.NVarChar, data.name)
        .input('contact_person_id', sql.Int, data.contact_person_id)
        .input('payment_term_id', sql.Int, data.payment_term_id)
        .input('bp_project_id', sql.Int, data.bp_project_id)
        .input('sales_emp_id', sql.Int, data.sales_emp_id)
        .input('owner_id', sql.Int, data.owner_id)
        .input('sub_total', sql.Float, data.sub_total)
        .input('discount_percent', sql.Float, data.discount_percent)
        .input('discount', sql.Float, data.discount)
        .input('tax', sql.Float, data.tax)
        .input('round_off', sql.Float, data.round_off || 0.0)
        .input('total', sql.Float, data.total)
        .input('remarks', sql.Text, data.remarks)
        .input('is_active', sql.TinyInt, data.is_active)
        .input('updated_by', sql.Int, data.updated_by)
        
        .query(`UPDATE purchase_enquiry SET
          vendor_id = @vendor_id, enquiry_no = @enquiry_no, status = @status, enquiry_date = @enquiry_date,
          valid_until = @valid_until, name = @name, contact_person_id = @contact_person_id,
          payment_term_id = @payment_term_id, bp_project_id = @bp_project_id, sales_emp_id = @sales_emp_id,
          owner_id = @owner_id, sub_total = @sub_total, discount_percent = @discount_percent, discount = @discount,
          tax = @tax, round_off=@round_off, total = @total, remarks = @remarks, is_active = @is_active,
          updated_by = @updated_by 
        WHERE id = @id`);
    } catch (error) {
      throw new Error(`Error updating purchase enquiry: ${error.message}`);
    }
  }

  static async delete(id, req) {
    try {
      const pool = await getConnection(req);
      await pool.request()
        .input('id', sql.Int, id)
        .query('DELETE FROM purchase_enquiry WHERE id = @id');
    } catch (error) {
      throw new Error(`Error deleting purchase enquiry: ${error.message}`);
    }
  }
}

module.exports = PurchaseEnquiry;
