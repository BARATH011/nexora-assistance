const getConnection = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');
class VehiclesCertificate {
    static tablename = "vehicles_certificates";
    // Get all vehicle certificates
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
            return result.recordset;
        } catch (error) {
            console.error("Error fetching vehicle certificates:", error);
            throw error;
        }
    }

    // Get vehicle certificate by ID
    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool
                .request()
                .input("id", sql.Int, id)
                .query(`SELECT * FROM ${this.tablename} AS WHERE id = @id`);
            return result.recordset[0] || null;
        } catch (error) {
            console.error("Error fetching vehicle certificate by ID:", error);
            throw error;
        }
    }

    // Get vehicle certificate by ID
    static async getByParentId(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool
                .request()
                .input("id", sql.Int, id)
                .query(`SELECT 
                        ISNULL(A.certificate_id, B.id) AS certificate_id,  
                        B.name AS certificate_name, 
                        A.id,
                        A.vehicle_id,
                        A.certificate_no,
                        FORMAT(A.start_date, 'yyyy-MM-dd') as [start_date],
                        FORMAT(A.end_date, 'yyyy-MM-dd') as [end_date],
                        A.remarks
                    FROM certificates AS B  
                    LEFT JOIN (SELECT * FROM ${this.tablename} WHERE vehicle_id = @id) AS A  
                    ON A.certificate_id = B.id;
                `);
            return result.recordset;
        } catch (error) {
            console.error("Error fetching vehicle certificate by ID:", error);
            throw error;
        }
    }


    // Insert or Update vehicle certificate
    static async insertOrUpdate(vehicleCertificate, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool
                .request()
                .input("id", sql.Int, vehicleCertificate.id || null)
                .input("vehicle_id", sql.Int, vehicleCertificate.vehicle_id)
                .input("certificate_id", sql.Int, vehicleCertificate.certificate_id)
                .input("certificate_no", sql.NVarChar(sql.MAX), vehicleCertificate.certificate_no || null)
                .input("start_date", sql.Date, vehicleCertificate.start_date || null)
                .input("end_date", sql.Date, vehicleCertificate.end_date || null)
                .input("remarks", sql.NVarChar(sql.MAX), vehicleCertificate.remarks)
                .input("created_by", sql.Int, vehicleCertificate.created_by)
                .input("created_at", sql.DateTime, vehicleCertificate.created_at || new Date())
                .input("updated_by", sql.Int, vehicleCertificate.updated_by || null)
                .input("updated_at", sql.DateTime, vehicleCertificate.updated_at || null)
                .query(`
                    MERGE INTO ${this.tablename} AS target
                    USING (SELECT @id AS id) AS source
                    ON target.id = source.id
                    WHEN MATCHED THEN
                        UPDATE SET 
                            vehicle_id = @vehicle_id,
                            certificate_id = @certificate_id,
                            certificate_no = @certificate_no,
                            start_date = @start_date,
                            end_date = @end_date,
                            remarks = @remarks,
                            updated_by = @updated_by,
                            updated_at = @updated_at
                    WHEN NOT MATCHED THEN
                        INSERT (vehicle_id, certificate_id, certificate_no, start_date, end_date, remarks, created_by, created_at, updated_by, updated_at)
                        VALUES (@vehicle_id, @certificate_id, @certificate_no, @start_date, @end_date, @remarks, @created_by, @created_at, @updated_by, @updated_at);
                `);
            return result;
        } catch (error) {
            console.error("Error inserting or updating vehicle certificate:", error);
            throw error;
        }
    }


    static async insertOrUpdateMultiple(vehicle_id, itemsData, userId, req) {
        try {
            const pool = await getConnection(req);
            const transaction = pool.transaction();
            await transaction.begin();

            for (const item of itemsData) {
                if (item.item_id != '') {
                    await transaction.request()
                        .input("id", sql.Int, item.id || null)

                        .input("vehicle_id", sql.Int, vehicle_id)
                        .input("certificate_id", sql.Int, item.certificate_id)
                        .input("certificate_no", sql.NVarChar(sql.MAX), item.certificate_no || null)
                        .input("start_date", sql.Date, item.start_date || null)
                        .input("end_date", sql.Date, item.end_date || null)
                        .input("remarks", sql.NVarChar(sql.MAX), item.remarks || null)
                        .input("created_by", sql.Int, userId)
                        .input("created_at", sql.DateTime, new Date())
                        .input("updated_by", sql.Int, item.id ? userId : null)
                        .input("updated_at", sql.DateTime, item.id ? new Date() : null)
                        .query(`
                    MERGE INTO ${this.tablename} AS target
                    USING (SELECT @id AS id) AS source
                    ON target.id = source.id
                    WHEN MATCHED THEN
                        UPDATE SET 
                            vehicle_id = @vehicle_id,
                            certificate_id = @certificate_id,
                            certificate_no = @certificate_no,
                            start_date = @start_date,
                            end_date = @end_date,
                            remarks = @remarks,
                            updated_by = @updated_by,
                            updated_at = @updated_at
                    WHEN NOT MATCHED THEN
                        INSERT (vehicle_id, certificate_id, certificate_no, start_date, end_date, remarks, created_by, created_at, updated_by, updated_at)
                        VALUES (@vehicle_id, @certificate_id, @certificate_no, @start_date, @end_date, @remarks, @created_by, @created_at, @updated_by, @updated_at);
                `);
                }
            }

            await transaction.commit();
        } catch (error) {
            throw new Error(`Error inserting or updating ${this.tablename} items: ${error.message}`);
        }
    }


    // Delete vehicle certificate
    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            await pool.request()
                .input("id", sql.Int, id)
                .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
            return { message: "Vehicle certificate deleted successfully" };
        } catch (error) {
            console.error("Error deleting vehicle certificate:", error);
            throw error;
        }
    }
}

module.exports = VehiclesCertificate;
