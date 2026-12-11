const getConnection = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');

class LogsheetItems {
    static tablename = "logsheet_items";

    constructor(data) {
        this.id = data.id || null;
        this.logsheet_id = data.logsheet_id || null;
        this.vehicle_id = data.vehicle_id || null;
        this.log_date = data.log_date || null;
        this.type_id = data.type_id || null;
        this.id_no = data.id_no || null;
        this.vehicle_name = data.vehicle_name || null;
        this.location_id = data.location_id || null;
        this.category_id = data.category_id || null;
        this.no_of_trips = data.no_of_trips || null;
        this.trip_location = data.trip_location || null;
        this.starting_time = data.starting_time || null;
        this.starting_km = data.starting_km || null;
        this.closing_time = data.closing_time || null;
        this.closing_km = data.closing_km || null;
        this.remarks = data.remarks || null;
        this.created_by = data.created_by || null;
        this.created_at = data.created_at || null;
        this.updated_by = data.updated_by || null;
        this.updated_at = data.updated_at || null;
    }

    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching logsheet items: ${error.message}`);
        }
    }

    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool
                .request()
                .input("id", sql.Int, id)
                .query(`SELECT * FROM ${this.tablename} WHERE id = @id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching logsheet item by ID: ${error.message}`);
        }
    }

    static async getByParentId(logsheet_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool
                .request()
                .input("logsheet_id", sql.Int, logsheet_id)
                .query(`SELECT A.[id]
      ,A.[logsheet_id]
      ,A.[vehicle_id]
      ,FORMAT(A.log_date, 'yyyy-MM-dd') as [log_date]
      ,A.[type_id]
      ,A.[id_no]
      ,A.[registration_no]
      ,A.[vehicle_name]
      ,A.[location_id]
      ,A.[category_id]
      ,A.[no_of_trips]
      ,A.[trip_location]
      ,A.[starting_time]
      ,A.[starting_km]
      ,A.[closing_time]
      ,A.[closing_km]
      ,A.[no_of_hours]
      ,A.[remarks], B.name as item_name FROM ${this.tablename} AS A LEFT JOIN items AS B ON A.id_no = B.id WHERE A.logsheet_id = @logsheet_id`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching logsheet items by parent ID: ${error.message}`);
        }
    }



    static async insertOrUpdateMultiple(logsheet_id, records, userId, req) {
        try {
            const pool = await getConnection(req);
            const transaction = pool.transaction();

            await transaction.begin();

            for (const record of records) {
                if (record.vehicle_id != "" && record.vehicle_id != null) {
                    const request = transaction.request();

                    request
                        .input("id", sql.Int, record.id || null)
                        .input("logsheet_id", sql.Int, logsheet_id || null)
                        .input("vehicle_id", sql.Int, record.vehicle_id || null)
                        .input("log_date", sql.Date, record.log_date || null)
                        .input("type_id", sql.Int, record.type_id || null)
                        .input("id_no", sql.Int, record.id_no || null)
                        .input("registration_no", sql.NVarChar, record.registration_no || null)
                        
                        .input("vehicle_name", sql.NVarChar, record.vehicle_name || null)
                        .input("location_id", sql.Int, record.location_id || null)
                        .input("category_id", sql.Int, record.category_id || null)
                        .input("no_of_trips", sql.Int, record.no_of_trips || null)
                        .input("trip_location", sql.NVarChar, record.trip_location || null)
                        .input("starting_time", sql.NVarChar, record.starting_time || null)
                        .input("starting_km", sql.Float, record.starting_km || null)
                        .input("closing_time", sql.NVarChar, record.closing_time || null)
                        .input("closing_km", sql.Float, record.closing_km || null)
                        .input("no_of_hours", sql.Float, record.no_of_hours || null)
                        .input("remarks", sql.Text, record.remarks || null)
                        .input("created_by", sql.Int, record.id ? null : userId)
                        .input("created_at", sql.DateTime, record.id ? null : new Date())
                        .input("updated_by", sql.Int, record.id ? userId : null)
                        .input("updated_at", sql.DateTime, record.id ? new Date() : null);

                    const query = `
                                MERGE INTO ${this.tablename} AS Target
                                USING (SELECT @id AS id) AS Source
                                ON Target.id = Source.id
                                WHEN MATCHED THEN 
                                    UPDATE SET
                                    logsheet_id = @logsheet_id,
                                    vehicle_id = @vehicle_id,
                                    log_date = @log_date,
                                    type_id = @type_id,
                                    id_no = @id_no,
                                    registration_no = @registration_no,
                                    vehicle_name = @vehicle_name,
                                    location_id = @location_id,
                                    category_id = @category_id,
                                    no_of_trips = @no_of_trips,
                                    trip_location = @trip_location,
                                    starting_time = @starting_time,
                                    starting_km = @starting_km,
                                    closing_time = @closing_time,
                                    closing_km = @closing_km,
                                    no_of_hours = @no_of_hours,
                                    remarks = @remarks,
                                    updated_by = @updated_by,
                                    updated_at = @updated_at
                                WHEN NOT MATCHED THEN 
                                    INSERT (
                                    logsheet_id, vehicle_id, log_date, type_id, id_no, registration_no, vehicle_name, 
                                    location_id, category_id, no_of_trips, trip_location, 
                                    starting_time, starting_km, closing_time, closing_km, no_of_hours, remarks, 
                                    created_by, created_at
                                    ) VALUES (
                                    @logsheet_id, @vehicle_id, @log_date, @type_id, @id_no, @registration_no, @vehicle_name, 
                                    @location_id, @category_id, @no_of_trips, @trip_location, 
                                    @starting_time, @starting_km, @closing_time, @closing_km, @no_of_hours, @remarks, 
                                    @created_by, @created_at
                                    );
                                `;

                    await request.query(query);
                }
            }

            await transaction.commit();
            return { success: true };
        } catch (error) {
            throw new Error(`Error inserting or updating multiple logsheet items: ${error.message}`);
        }
    }

    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            await pool
                .request()
                .input("id", sql.Int, id)
                .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
            return { success: true };
        } catch (error) {
            throw new Error(`Error deleting logsheet item: ${error.message}`);
        }
    }
}

module.exports = LogsheetItems;
