const  getConnection  = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');
 
class ApprovedVendor  {
  static async create(data, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
      .input('type', sql.NVarChar, data.type)
      .input('party_id', sql.Int, data.party_id)
      .input('party_name', sql.NVarChar, data.party_name)
      .input('location_id', sql.Int, data.location_id)
      .input('status', sql.NVarChar, data.status)
      .input('document_date', sql.Date, data.document_date)
      .input('payment_term_id', sql.Int, data.payment_term_id)
      .input('prefered_by', sql.Int, data.prefered_by || null)
      .input('checked_by', sql.Int, data.checked_by || null)
      .input('remarks', sql.Text, data.remarks || null)
     // .input('is_active', sql.TinyInt, data.is_active)
      .input('created_by', sql.Int, data.created_by)
      
      .query(`
          INSERT INTO [dbo].[approved_vendor] (
              [type], [party_id], [party_name], [location_id], [status], 
              [document_date], [payment_term_id], [prefered_by], [checked_by], 
               [created_by]
          ) VALUES (
              @type, @party_id, @party_name, @location_id, @status, 
              @document_date, @payment_term_id, @prefered_by, @checked_by, 
                @created_by
          );SELECT SCOPE_IDENTITY() AS id
      `);
      return result.recordset[0].id;
    } catch (error) {
      throw new Error(`Error creating approved vendor ${error.message}`);
    }
  }

  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query('SELECT * FROM approved_vendor');
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching approved vendor: ${error.message}`);
    }
  }

  static async getByCustomerId(vendor_id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
      .input('vendor_id', sql.Int, vendor_id)
      .query(`SELECT * FROM approved_vendor where vendor_id=@vendor_id and status ='Open'`);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching purchase orders: ${error.message}`);
    }
  }
  
  static async getLastItem(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        
        .query('SELECT order_no FROM approved_vendor   ORDER BY id DESC');
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching approved vendor ${error.message}`);
    }
  }
  static async getById(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`SELECT  * FROM approved_vendor WHERE id = @id`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching approved vendor ${error.message}`);
    }
  }

  static async update(id, data, req) {
    try {
      const pool = await getConnection(req);
      await pool.request()
      .input('id', sql.Int, id)
      .input('type', sql.NVarChar, data.type)
      .input('party_id', sql.Int, data.party_id)
      .input('party_name', sql.NVarChar, data.party_name)
      .input('location_id', sql.Int, data.location_id)
      .input('status', sql.NVarChar, data.status)
      .input('document_date', sql.Date, data.document_date)
      .input('payment_term_id', sql.Int, data.payment_term_id)
      .input('prefered_by', sql.Int, data.prefered_by)
      .input('checked_by', sql.Int, data.checked_by)
      //.input('remarks', sql.Text, data.remarks || null)
      .input('is_active', sql.TinyInt, data.is_active)
       
      .input('updated_by', sql.Int, data.updated_by)
    
        
      .query(`
                    UPDATE [dbo].[approved_vendor]
                    SET [type] = @type, [party_id] = @party_id, [party_name] = @party_name, 
                        [location_id] = @location_id, [status] = @status, [document_date] = @document_date, 
                        [payment_term_id] = @payment_term_id, [prefered_by] = @prefered_by, [checked_by] = @checked_by, 
                         [is_active] = @is_active,  
                         [updated_by] = @updated_by
                    WHERE [id] = @id
                `);
    } catch (error) {
      throw new Error(`Error updating approved vendor ${error.message}`);
    }
  }

  static async getByVendorId(vendorId, req) {
  try {
    const pool = await getConnection(req);
    const result = await pool.request()
      .input('vendorId', sql.Int, vendorId)
      .query(`SELECT TOP 1 * FROM approved_vendor WHERE party_id = @vendorId AND status = 'Open'`);
    return result.recordset[0] || null;
  } catch (error) {
    throw new Error(`Error fetching approved vendor by vendor ID: ${error.message}`);
  }
}

  static async delete(id, req) {
    try {
      const pool = await getConnection(req);
      await pool.request()
        .input('id', sql.Int, id)
        .query('DELETE FROM approved_vendor WHERE id = @id');
    } catch (error) {
      throw new Error(`Error deleting approved vendor ${error.message}`);
    }
  }
}

module.exports = ApprovedVendor ;
