const getConnection = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');

class Certificate {
    static tablename = "certificates";
    // Get all certificates
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
            return result.recordset;
        } catch (error) {
            console.error("Error fetching certificates:", error);
            throw error;
        }
    }

    // Get certificate by ID
    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool
                .request()
                .input("id", sql.Int, id)
                .query(`SELECT * FROM ${this.tablename} WHERE id = @id`);
            return result.recordset[0] || null;
        } catch (error) {
            console.error("Error fetching certificate by ID:", error);
            throw error;
        }
    }

    // Insert or Update certificate
    static async insertOrUpdate(certificate, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool
                .request()
                .input("id", sql.Int, certificate.id || null)
                .input("name", sql.NVarChar(sql.MAX), certificate.name)
                .input("is_active", sql.TinyInt, certificate.is_active)
                .input("created_by", sql.Int, certificate.created_by)
                .input("created_at", sql.DateTime, certificate.created_at || new Date())
                .input("updated_by", sql.Int, certificate.updated_by || null)
                .input("updated_at", sql.DateTime, certificate.updated_at || null)
                .query(`
                    MERGE INTO ${this.tablename} AS target
                    USING (SELECT @id AS id) AS source
                    ON target.id = source.id
                    WHEN MATCHED THEN
                        UPDATE SET 
                            name = @name,
                            is_active = @is_active,
                            updated_by = @updated_by,
                            updated_at = @updated_at
                    WHEN NOT MATCHED THEN
                        INSERT (name, is_active, created_by, created_at, updated_by, updated_at)
                        VALUES (@name, @is_active, @created_by, @created_at, @updated_by, @updated_at);
                `);
            return result;
        } catch (error) {
            console.error("Error inserting or updating certificate:", error);
            throw error;
        }
    }

    // Delete certificate
    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            await pool.request()
            .input("id", sql.Int, id) 
            .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
            return { message: "Certificate deleted successfully" };
        } catch (error) {
            console.error("Error deleting certificate:", error);
            throw error;
        }
    }
}

module.exports = Certificate;
