const sql = require('mssql');
const getConnection = require('../server');

class SerialnoSetup {
  static tablename = 'serialno_setup';

  static async create(data, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('base_type', sql.NVarChar(sql.MAX), data.base_type)
        .input('base_id', sql.Int, data.base_id)
        .input('base_line_id', sql.Int, data.base_line_id)
        .input('mfr_serial_no', sql.NVarChar(sql.MAX), data.mfr_serial_no)
        .input('serial_no', sql.NVarChar(sql.MAX), data.serial_no)
        .input('lot_no', sql.NVarChar(sql.MAX), data.lot_no)
        .input('expiration_date', sql.Date, data.expiration_date)
        .input('mfr_date', sql.Date, data.mfr_date)
        .input('admission_date', sql.Date, data.admission_date)
        .input('mfr_warrant_start', sql.Date, data.mfr_warrant_start)
        .input('mfr_warrant_end', sql.Date, data.mfr_warrant_end)
        .input('location', sql.NVarChar(sql.MAX), data.location)
        .input('details', sql.NVarChar(sql.MAX), data.details)
        .input('unit_cost', sql.Int, data.unit_cost)
        .input('is_active', sql.TinyInt, data.is_active)
        .input('created_by', sql.Int, data.created_by)
        .input('created_at', sql.DateTime, new Date())
        .input('updated_by', sql.Int, data.updated_by)
        .input('updated_at', sql.DateTime, data.updated_at)
        .query(`
          INSERT INTO ${this.tablename} (
            base_type, base_id, base_line_id, mfr_serial_no, serial_no, lot_no, expiration_date, mfr_date, admission_date, mfr_warrant_start, mfr_warrant_end, location, details, unit_cost, is_active, created_by, created_at, updated_by, updated_at
          ) OUTPUT inserted.id VALUES (
            @base_type, @base_id, @base_line_id, @mfr_serial_no, @serial_no, @lot_no, @expiration_date, @mfr_date, @admission_date, @mfr_warrant_start, @mfr_warrant_end, @location, @details, @unit_cost, @is_active, @created_by, @created_at, @updated_by, @updated_at
          )
        `);

      return result.recordset[0].id;
    } catch (err) {
      console.error('Error creating serial number setup:', err);
      throw new Error('Error creating serial number setup');
    }
  }

  static async insertMultiple(base_type, base_id, item_id, warehouse_id, base_line_id, items, userId, req, transaction) {
    const pool = await getConnection(req);
    //const transaction = new sql.Transaction(pool);

    try {
      //await transaction.begin();

      for (const item of items) {
        // const request = new sql.Request(transaction);
        let request = transaction ? new sql.Request(transaction) : pool.request();
        request
          .input('base_type', sql.NVarChar(sql.MAX), base_type)
          .input('base_id', sql.Int, base_id)
          .input('item_id', sql.Int, item_id)
           .input('warehouse_id', sql.Int, warehouse_id)
          .input('base_line_id', sql.Int, parseInt(base_line_id))
          .input('mfr_serial_no', sql.NVarChar(sql.MAX), item.mfr_serial_no.toString())
          .input('serial_no', sql.NVarChar(sql.MAX), item.serial_no.toString() || null)
          .input('lot_no', sql.NVarChar(sql.MAX), item.lot_no)
          .input('expiration_date', sql.Date, item.expiration_date || null)
          .input('mfr_date', sql.Date, item.mfr_date || null)
          .input('admission_date', sql.Date, item.admission_date || null)
          .input('mfr_warrant_start', sql.Date, item.mfr_warrant_start || null)
          .input('mfr_warrant_end', sql.Date, item.mfr_warrant_end || null)
          .input('location', sql.NVarChar(sql.MAX), item.location || null)
          .input('details', sql.NVarChar(sql.MAX), item.details || null)
          .input('unit_cost', sql.Int, item.unit_cost || null)
          .input('is_active', sql.TinyInt, item.is_active)
          .input('created_by', sql.Int, userId)
          .input('created_at', sql.DateTime, new Date())
          .input('updated_by', sql.Int, item.updated_by)
          .input('updated_at', sql.DateTime, item.updated_at);

        await request.query(`
          INSERT INTO ${this.tablename} (
            base_type, base_id, item_id, warehouse_id, base_line_id, mfr_serial_no, serial_no, lot_no, expiration_date, mfr_date, admission_date, mfr_warrant_start, mfr_warrant_end, location, details, unit_cost, created_by, created_at, updated_by, updated_at
          ) VALUES (
            @base_type, @base_id, @item_id, @warehouse_id, @base_line_id, @mfr_serial_no, @serial_no, @lot_no, @expiration_date, @mfr_date, @admission_date, @mfr_warrant_start, @mfr_warrant_end, @location, @details, @unit_cost, @created_by, @created_at, @updated_by, @updated_at
          )
        `);
      }

      //await transaction.commit();
      return true;
    } catch (err) {
      //await transaction.rollback();
      console.error('Error inserting multiple serial numbers:', err);
      throw new Error('Error inserting multiple serial numbers');
    }
  }

  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .query(`SELECT * FROM ${this.tablename}`);
      return result.recordset;
    } catch (err) {
      console.error('Error retrieving serial numbers:', err);
      throw new Error('Error retrieving serial numbers');
    }
  }

  static async getById(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`SELECT * FROM ${this.tablename} WHERE id = @id`);
      return result.recordset;
    } catch (err) {
      console.error('Error fetching serial number by ID:', err);
      throw new Error('Error fetching serial number by ID');
    }
  }

  static async getByBaseId(base_type, base_id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('base_type', sql.NVarChar, base_type)
        .input('base_id', sql.Int, base_id)
        .query(`SELECT * FROM ${this.tablename} WHERE base_type = @base_type and base_id = @base_id order by base_line_id, id`);
      return result.recordset;
    } catch (err) {
      console.error('Error fetching serial number by base_id:', err);
      throw new Error('Error fetching serial number by base_id');
    }
  }

  static async update(id, data, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .input('base_type', sql.NVarChar(sql.MAX), data.base_type)
        .input('base_id', sql.Int, data.base_id)
        .input('base_line_id', sql.Int, data.base_line_id)
        .input('mfr_serial_no', sql.NVarChar(sql.MAX), data.mfr_serial_no)
        .input('serial_no', sql.NVarChar(sql.MAX), data.serial_no)
        .input('lot_no', sql.NVarChar(sql.MAX), data.lot_no)
        .input('expiration_date', sql.Date, data.expiration_date)
        .input('mfr_date', sql.Date, data.mfr_date)
        .input('admission_date', sql.Date, data.admission_date)
        .input('mfr_warrant_start', sql.Date, data.mfr_warrant_start)
        .input('mfr_warrant_end', sql.Date, data.mfr_warrant_end)
        .input('location', sql.NVarChar(sql.MAX), data.location)
        .input('details', sql.NVarChar(sql.MAX), data.details)
        .input('unit_cost', sql.Int, data.unit_cost)
        .input('is_active', sql.TinyInt, data.is_active)
        .input('updated_by', sql.Int, data.updated_by)
        .input('updated_at', sql.DateTime, new Date())
        .query(`
          UPDATE ${this.tablename} SET
            base_type = @base_type,
            base_id = @base_id,
            base_line_id = @base_line_id,
            mfr_serial_no = @mfr_serial_no,
            serial_no = @serial_no,
            lot_no = @lot_no,
            expiration_date = @expiration_date,
            mfr_date = @mfr_date,
            admission_date = @admission_date,
            mfr_warrant_start = @mfr_warrant_start,
            mfr_warrant_end = @mfr_warrant_end,
            location = @location,
            details = @details,
            unit_cost = @unit_cost,
            is_active = @is_active,
            updated_by = @updated_by,
            updated_at = @updated_at
          WHERE id = @id
        `);

      return result.rowsAffected[0];
    } catch (err) {
      console.error('Error updating serial number:', err);
      throw new Error('Error updating serial number');
    }
  }

  static async delete(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
      return result.rowsAffected[0];
    } catch (err) {
      console.error('Error deleting serial number:', err);
      throw new Error('Error deleting serial number');
    }
  }

  static async getItemSerialNumber(item_id, warehouse_id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()

        .input('item_id', sql.Int, item_id) //
        .input('warehouse_id', sql.Int, warehouse_id)
        .query(`SELECT * FROM ${this.tablename} 
           WHERE   item_id = @item_id AND warehouse_id = @warehouse_id AND (allocated is null or allocated ='No') order by base_line_id, id`);
      return result.recordset;
    } catch (err) {
      console.error('Error fetching item group by name:', err);
      throw new Error('Error fetching item group by name');
    }
  }
}

module.exports = SerialnoSetup;
