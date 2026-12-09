const sql = require('mssql');
const getConnection = require('../server');

class BatchesSales {
  static tablename = 'batches_sales';


  static async insertMultiple(base_type, base_id, base_line_id, serial_items, userId, req, transaction) {
    const pool = await getConnection(req);
    //const transaction = new sql.Transaction(pool);
    console.log("serial_items:",serial_items);
    
    try {
      //await transaction.begin();

      for (const item of serial_items) {
        // const request = new sql.Request(transaction);
        let request = transaction ? new sql.Request(transaction) : pool.request();
        request
          .input('base_type', sql.NVarChar(sql.MAX), base_type)
          .input('base_id', sql.Int, base_id)
          .input('item_id', sql.Int, item.item_id)
          .input('base_line_id', sql.Int, parseInt(base_line_id))
          .input('batch_id', sql.Int, item.batch_id  )
          .input('qty', sql.Int, item.selected_qty || null)
          .input('warehouse_id', sql.Int, item.warehouse_id || null)
          .input('created_by', sql.Int, userId)
          .input('created_at', sql.DateTime, new Date())
        // .input('updated_by', sql.Int, item.updated_by)
        // .input('updated_at', sql.DateTime, item.updated_at);

        await request.query(`
          INSERT INTO ${this.tablename} (
            base_type, base_id, item_id, base_line_id, warehouse_id,  batch_id,qty, created_by, created_at
          ) VALUES (
            @base_type, @base_id, @item_id, @base_line_id, @warehouse_id, @batch_id, @qty,@created_by, @created_at
          )
        `);


        let request1 = transaction ? new sql.Request(transaction) : pool.request();
        request1
          .input('item_id', sql.Int, item.item_id)
          .input('batch_id', sql.Int, item.batch_id)
          .input('selected_qty', sql.Int, item.selected_qty)
     
          .input('updated_by', sql.Int, item.updated_by)
          .input('updated_at', sql.DateTime, new Date());

        await request1.query(`
          UPDATE batches_setup SET 
          allocated_qty = ISNULL(allocated_qty, 0)  + @selected_qty,
          remaining_qty = remaining_qty - @selected_qty,
          updated_by = @updated_by,
          updated_at = @updated_at 
          WHERE item_id = @item_id AND id = @batch_id 
        `);
          console.log(` UPDATE batches_setup SET 
            allocated_qty = allocated_qty + ${item.selected_qty},
          remaining_qty = remaining_qty - ${item.selected_qty}
          updated_by = @updated_by,
          updated_at = @updated_at 
          WHERE item_id = ${item.item_id} AND id = ${item.batch_id}`)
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

  static async getItemSerialNumber(item_id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()

        .input('item_id', sql.Int, item_id) //AND allocated='No'
        .query(`SELECT * FROM ${this.tablename} WHERE   item_id = @item_id  order by base_line_id, id`);
      return result.recordset;
    } catch (err) {
      console.error('Error fetching item group by name:', err);
      throw new Error('Error fetching item group by name');
    }
  }
}

module.exports = BatchesSales;
