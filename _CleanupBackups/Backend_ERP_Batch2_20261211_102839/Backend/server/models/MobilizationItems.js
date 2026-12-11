const getConnection = require('../server');
const sql = require('mssql');

class MobilizationItems {
    static tablename = "mobilization_items";

    // Get all records
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all mobilization items: ${error.message}`);
        }
    }

    static async getByParentId(mobilization_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool
                .request()
                .input("mobilization_id", sql.Int, mobilization_id)
                .query(`SELECT  A.[id]
      ,A.[mobilization_id]
      ,A.[type]
      ,A.[vehicle_id]
      ,A.[to_location_id]
      ,A.[release_date]
      ,A.[remarks], B.ref_no, B.vehicle_name  FROM ${this.tablename} AS A LEFT JOIN vehicles AS B ON A.vehicle_id=B.id WHERE A.mobilization_id = @mobilization_id`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching items for maintenance plan ID ${mplanId}: ${error.message}`);
        }
    }
    // Get record by ID
    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().input("id", sql.Int, id).query(`SELECT * FROM ${this.tablename} WHERE id = @id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching mobilization item by ID: ${error.message}`);
        }
    }

    // Insert or Update a record
    static async insertOrUpdate(data, req) {
        try {
            const pool = await getConnection(req);
            const request = pool.request();

            const fields = {
                id: sql.Int,
                mobilization_id: sql.Int,
                type: sql.NVarChar,
                vehicle_id: sql.Int,
                to_location_id: sql.Int,
                release_date: sql.Date,
                remarks: sql.Text,
                created_by: sql.Int,
                created_at: sql.DateTime,
                updated_by: sql.Int,
                updated_at: sql.DateTime,
            };

            // Add input parameters dynamically
            Object.entries(fields).forEach(([key, type]) => {
                request.input(key, type, data[key] === undefined ? null : data[key]);
            });

            const query = `
        MERGE INTO ${this.tablename} AS Target
        USING (SELECT @id AS id) AS Source
        ON Target.id = Source.id
        WHEN MATCHED THEN 
          UPDATE SET 
            mobilization_id = @mobilization_id,
            type = @type,
            vehicle_id = @vehicle_id,
            to_location_id = @to_location_id,
            release_date = @release_date,
            remarks = @remarks,
            updated_by = @updated_by,
            updated_at = GETDATE()
        WHEN NOT MATCHED THEN 
          INSERT (mobilization_id, type, vehicle_id, to_location_id, release_date, remarks, created_by, created_at)
          VALUES (@mobilization_id, @type, @vehicle_id, @to_location_id, @release_date, @remarks, @created_by, GETDATE());
      `;

            const result = await request.query(query);
            return result;
        } catch (error) {
            throw new Error(`Error inserting or updating mobilization item: ${error.message}`);
        }
    }

    // Insert or Update multiple records
    static async insertOrUpdateMultiple(mobilization_id, itemsData, userId, req) {
        try {
            const pool = await getConnection(req);
            const transaction = pool.transaction();
            await transaction.begin();

            for (const item of itemsData) {
                if (item.vehicle_id != '') {
                    await transaction.request()
                        .input("id", sql.Int, item.id || null)
                        .input("mobilization_id", sql.Int, mobilization_id)
                        .input("type", sql.NVarChar, item.type.toString() || null)
                        .input("vehicle_id", sql.Int, item.vehicle_id || null)
                        .input("to_location_id", sql.Int, item.to_location_id || null)
                        .input("release_date", sql.Date, item.release_date || null)
                        .input("remarks", sql.Text, item.remarks || null)
                        .input("created_by", sql.Int, item.id ? null : userId)
                        .input("updated_by", sql.Int, item.id ? userId : null)
                        .input("created_at", sql.DateTime, item.id ? null : new Date())
                        .input("updated_at", sql.DateTime, item.id ? new Date() : null)
                        .query(`
            MERGE INTO ${this.tablename} AS Target
            USING (SELECT @id AS id) AS Source
            ON Target.id = Source.id
            WHEN MATCHED THEN 
              UPDATE SET 
                mobilization_id = @mobilization_id,
                type = @type,
                vehicle_id = @vehicle_id,
                to_location_id = @to_location_id,
                release_date = @release_date,
                remarks = @remarks,
                updated_by = @updated_by,
                updated_at = GETDATE()
            WHEN NOT MATCHED THEN 
              INSERT (mobilization_id, type, vehicle_id, to_location_id, release_date, remarks, created_by, created_at)
              VALUES (@mobilization_id, @type, @vehicle_id, @to_location_id, @release_date, @remarks, @created_by, GETDATE());
          `);
                }
            }
            await transaction.commit();
            return { success: true };
        } catch (error) {
            throw new Error(`Error inserting or updating multiple mobilization items: ${error.message}`);
        }
    }

    // Delete a record
    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().input("id", sql.Int, id).query(`DELETE FROM ${this.tablename} WHERE id = @id`);
            return result;
        } catch (error) {
            throw new Error(`Error deleting mobilization item: ${error.message}`);
        }
    }
}

module.exports = MobilizationItems;
