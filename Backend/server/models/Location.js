// models/Location.js
const getConnection = require('../server');
const sql = require('mssql');

class Location {
    static tableName = 'location';
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT * FROM ${this.tableName}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching locations: ${error.message}`);
        }
    }

    static async getAllDropDown(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT id, name FROM ${this.tableName} where is_active=1`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all positions: ${error}`);
        }
    }

    static async getById(locationId, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, locationId)
                .query(`SELECT * FROM ${this.tableName} WHERE id = @id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching location with id ${locationId}: ${error.message}`);
        }
    }

    static async insert(data, userId, req) {
        // const { name, userId } = locationData;
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('name', sql.NVarChar, data.name)
                .input('user_id', sql.Int, userId)
                .input('street_po_box', sql.NVarChar, data.street_po_box)
                .input('street_no', sql.NVarChar, data.street_no)
                .input('block', sql.NVarChar, data.block)
                .input('buliding_floor', sql.NVarChar, data.buliding_floor)
                .input('zip_code', sql.NVarChar, data.zip_code)
                .input('city', sql.NVarChar, data.city)
                .input('county', sql.NVarChar, data.county)
                .input('country_id', sql.Int, data.country_id)
                .input('state_id', sql.Int, data.state_id)
                .input('gst_type', sql.NVarChar, data.gst_type)
                .input('gst_no', sql.NVarChar, data.gst_no)
                .query(`INSERT INTO ${this.tableName} (name,
                    street_po_box,
          street_no,
          block,
          buliding_floor,
          zip_code,
          city,
          county,
          country_id,
          state_id, gst_type, gst_no, created_by) VALUES (@name,
              @street_po_box,
          @street_no,
          @block,
          @buliding_floor,
          @zip_code,
          @city,
          @county,
          @country_id,
          @state_id, @gst_type, @gst_no,
           @user_id)`);
            return result;
        } catch (error) {
            throw new Error(`Error inserting location data into database: ${error.message}`);
        }
    }

    static async update(locationId, data, userId, req) {
        // const { name, userId, is_active } = locationData;
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, locationId)
                .input('name', sql.NVarChar, data.name)
                .input('street_po_box', sql.NVarChar, data.street_po_box)
                .input('street_no', sql.NVarChar, data.street_no)
                .input('block', sql.NVarChar, data.block)
                .input('buliding_floor', sql.NVarChar, data.buliding_floor)
                .input('zip_code', sql.NVarChar, data.zip_code)
                .input('city', sql.NVarChar, data.city)
                .input('county', sql.NVarChar, data.county)
                .input('country_id', sql.Int, data.country_id)
                .input('state_id', sql.Int, data.state_id)
                .input('gst_type', sql.NVarChar, data.gst_type)
                 .input('gst_no', sql.NVarChar, data.gst_no)
                .input('is_active', sql.TinyInt, data.is_active)
                .input('user_id', sql.Int, userId)
                .query(`UPDATE ${this.tableName} SET 
                    name = @name, 
                    street_po_box = @street_po_box,
                    street_no = @street_no,
                    block = @block,
                    buliding_floor = @buliding_floor,
                    zip_code = @zip_code,
                    city = @city,
                    county = @county,
                    country_id = @country_id,
                    state_id = @state_id,            
                    gst_type = @gst_type,
                    gst_no = @gst_no,
                    is_active = @is_active, updated_by =@user_id WHERE id = @id`);
            return result;
        } catch (error) {
            throw new Error(`Error updating location with id ${locationId}: ${error.message}`);
        }
    }

    static async checkDuplicate(data, req) {
        try {
            let query = `SELECT COUNT(*) AS count FROM ${this.tableName} WHERE  name = @name`;
            if (data.id) {
                query += ` AND id != @id`; // Exclude current record in case of update
            }

            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, data.id || null)
                .input('name', sql.VarChar(sql.MAX), data.name)
                .query(query);
            return result.recordset[0].count;
        } catch (error) {
            throw new Error(`Error fetching Department by checkDuplicate: ${error.message}`);
        }
    }
}

module.exports = Location;
