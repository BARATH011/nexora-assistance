const getConnection = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');

class Divisions {
    static tablename = "divisions";

    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all divisions: ${error.message}`);
        }
    }

    static async getAllDropDown(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT id, name FROM ${this.tablename} where is_active=1`);
          //  console.log("contry:",result.recordset);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all divisions: ${error.message}`);
        }
    }

    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool
                .request()
                .input("id", sql.Int, id)
                .query(`SELECT [id], [code], [name], [remarks], [is_active], [created_by], [created_at], [updated_by], [updated_at] FROM ${this.tablename} WHERE id = @id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching division by ID: ${error.message}`);
        }
    }

    static async insertOrUpdate(data, userId, req) {
        try {
            const pool = await getConnection(req);
            const request = pool.request();

            request
                .input("id", sql.Int, data.id || null)
                .input("code", sql.NVarChar(50), data.code || null)
                .input("name", sql.NVarChar, data.name || null)
                .input("remarks", sql.NVarChar, data.remarks || null)
                .input("is_active", sql.Int, data.is_active || null)
                .input("created_by", sql.Int, data.id ? null : userId)
                .input("created_at", sql.DateTime, data.id ? null : new Date())
                .input("updated_by", sql.Int, data.id ? userId : null)
                .input("updated_at", sql.DateTime, data.id ? new Date() : null);

            const query = `
                MERGE INTO ${this.tablename} AS Target
                USING (SELECT @id AS id) AS Source
                ON Target.id = Source.id
                WHEN MATCHED THEN 
                  UPDATE SET
                    code = @code,
                    name = @name,
                    remarks = @remarks,
                    is_active = @is_active,
                    updated_by = @updated_by,
                    updated_at = GETDATE()
                WHEN NOT MATCHED THEN 
                  INSERT (code, name, remarks, is_active, created_by, created_at)
                  VALUES (@code, @name, @remarks, @is_active, @created_by, GETDATE());
                SELECT SCOPE_IDENTITY() AS id;
            `;

            const result = await request.query(query);
            return data.id || result.recordset[0]?.id || null;
        } catch (error) {
            throw new Error(`Error inserting or updating division: ${error.message}`);
        }
    }

    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            await pool.request().input("id", sql.Int, id).query(`DELETE FROM ${this.tablename} WHERE id = @id`);
            return { success: true };
        } catch (error) {
            throw new Error(`Error deleting division: ${error.message}`);
        }
    }

    static async checkDuplicate(data, req) {
        try {
          let query = `SELECT COUNT(*) AS count FROM ${this.tablename} WHERE  (name = @name or code = @code)`;
          if (data.id) {
            query += ` AND id != @id`; // Exclude current record in case of update
          }
    
          const pool = await getConnection(req);
          const result = await pool.request()
            .input('id', sql.Int, data.id || null)
            .input('code', sql.VarChar(sql.MAX), data.code)
            .input('name', sql.VarChar(sql.MAX), data.name)
            .query(query);
          return result.recordset[0].count;
        } catch (error) {
          throw new Error(`Error fetching ${this.tablename} by checkDuplicate: ${error.message}`);
        }
      }
}

module.exports = Divisions;
