const getConnection = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');

class WareHouse {
  static tablename = 'warehouses';
  static async create(data, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('warehouse_code', sql.NVarChar, data.warehouse_code)
        .input('warehouse_name', sql.NVarChar, data.warehouse_name)
        .input('location_id', sql.Int, data.location_id)
        .input('street_po_box', sql.NVarChar, data.street_po_box)
        .input('street_no', sql.NVarChar, data.street_no)
        .input('block', sql.NVarChar, data.block)
        .input('buliding_floor', sql.NVarChar, data.buliding_floor)
        .input('zip_code', sql.NVarChar, data.zip_code)
        .input('city', sql.NVarChar, data.city)
        .input('county', sql.NVarChar, data.county)
        .input('country_id', sql.Int, data.country_id)
        .input('state_id', sql.Int, data.state_id)
        .input('address2', sql.NVarChar, data.address2)
        .input('address3', sql.NVarChar, data.address3)
        .input('is_restricted', sql.Bit, data.is_restricted ? 1 : 0)


        .input('created_by', sql.Int, data.created_by)
        // .input('created_at', sql.DateTime, new Date())
        .query(`  INSERT INTO ${this.tablename} (
          warehouse_code,
          warehouse_name,
          location_id,
          street_po_box,
          street_no,
          block,
          buliding_floor,
          zip_code,
          city,
          county,
          country_id,
          state_id,
          address2,
          address3,
          is_restricted,
          created_by
      )
      VALUES (
          @warehouse_code,
          @warehouse_name,
          @location_id,
          @street_po_box,
          @street_no,
          @block,
          @buliding_floor,
          @zip_code,
          @city,
          @county,
          @country_id,
          @state_id,
          @address2,
          @address3,
          @is_restricted,
          @created_by
      ); SELECT SCOPE_IDENTITY() AS id`);
      return result.recordset[0].id;
    } catch (error) {
      throw new Error(`Error creating sales order: ${error.message}`);
    }
  }

  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching sales enquiries: ${error.message}`);
    }
  }

  static async getByCustomerId(customer_id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('customer_id', sql.Int, customer_id)
        .query(`SELECT * FROM ${this.tablename} where customer_id=@customer_id and status ='Open'`);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching sales_quotation: ${error.message}`);
    }
  }

  static async getLastItem(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()

        .query(`SELECT warehouse_code FROM ${this.tablename}   ORDER BY id DESC`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching sales order: ${error.message}`);
    }
  }
  static async getById(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`SELECT *, concat(warehouse_code,' - ', warehouse_name) as name FROM ${this.tablename} WHERE id = @id`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching sales order: ${error.message}`);
    }
  }

  static async getByIds(ids, req) {
    if (!ids || ids.length === 0) return [];

    try {
      const pool = await getConnection(req);

      // Convert array to a comma-separated string for SQL IN clause
      const idList = ids.join(',');

      const result = await pool.request()
        .query(`SELECT *, concat(warehouse_code,' - ', warehouse_name) as name FROM ${this.tablename} WHERE id IN (${idList})`);

      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching vendors by IDs: ${error.message}`);
    }
  }

  static async update(id, data, req) {
    try {
      const pool = await getConnection(req);
      const request = await pool.request()
      request.input('id', sql.Int, id);
      request.input('warehouse_code', sql.NVarChar, data.warehouse_code);
      request.input('warehouse_name', sql.NVarChar, data.warehouse_name);
      request.input('location_id', sql.Int, data.location_id);
      request.input('street_po_box', sql.NVarChar, data.street_po_box);
      request.input('street_no', sql.NVarChar, data.street_no);
      request.input('block', sql.NVarChar, data.block);
      request.input('buliding_floor', sql.NVarChar, data.buliding_floor);
      request.input('zip_code', sql.NVarChar, data.zip_code);
      request.input('city', sql.NVarChar, data.city);
      request.input('county', sql.NVarChar, data.county);
      request.input('country_id', sql.Int, data.country_id);
      request.input('state_id', sql.Int, data.state_id);
      request.input('address2', sql.NVarChar, data.address2);
      request.input('address3', sql.NVarChar, data.address3);
      request.input('is_active', sql.TinyInt, data.is_active);
      request.input('is_restricted', sql.Bit, (data.is_restricted === undefined || data.is_restricted === null) ? null : (data.is_restricted ? 1 : 0));


      request.input('updated_by', sql.Int, data.updated_by)

        .query(`  UPDATE ${this.tablename}
        SET
		      	warehouse_code = @warehouse_code,
            warehouse_name = @warehouse_name,
            location_id = @location_id,
            street_po_box = @street_po_box,
            street_no = @street_no,
            block = @block,
            buliding_floor = @buliding_floor,
            zip_code = @zip_code,
            city = @city,
            county = @county,
            country_id = @country_id,
            state_id = @state_id,
            address2 = @address2,
            address3 = @address3,
            is_active = @is_active,
            is_restricted = ISNULL(@is_restricted, is_restricted),
            updated_by = @updated_by
        WHERE id = @id;
        `);
    } catch (error) {
      throw new Error(`Error updating sales order: ${error.message}`);
    }
  }
  static async getAllDropDown(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query(`SELECT id, warehouse_code as  code, warehouse_name as  name FROM ${this.tablename} where is_active=1`);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching all positions: ${error}`);
    }
  }
  static async delete(id, req) {
    try {
      const pool = await getConnection(req);
      await pool.request()
        .input('id', sql.Int, id)
        .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
    } catch (error) {
      throw new Error(`Error deleting sales order: ${error.message}`);
    }
  }

  static async getByLocationId(location_id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('location_id', sql.Int, location_id)
        .query(`SELECT id, warehouse_code as  code, warehouse_name as  name FROM ${this.tablename} where location_id=@location_id`);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching getByLocationId: ${error}`);
    }
  }

  static async checkDuplicate(data, req) {
    try {
      let query = `SELECT COUNT(*) AS count FROM ${this.tablename} WHERE  (warehouse_name = @name or warehouse_code = @code)`;
      if (data.id) {
        query += ` AND id != @id`; // Exclude current record in case of update
      }

      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, data.id || null)
        .input('code', sql.VarChar(sql.MAX), data.warehouse_code)
        .input('name', sql.VarChar(sql.MAX), data.warehouse_name)
        .query(query);
      return result.recordset[0].count;
    } catch (error) {
      throw new Error(`Error fetching WareHouse by checkDuplicate: ${error.message}`);
    }
  }
}

module.exports = WareHouse;
