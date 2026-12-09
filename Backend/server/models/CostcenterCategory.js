// models/Position.js
const getConnection = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');

class CostcenterCategory {
    static tablename = 'costcenter_category';
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all doc category: ${error.message}`);
        }
    }

    static async getAllDropDown(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT id, name FROM ${this.tablename} where is_active=1`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all doc category: ${error}`);
        }
    }

    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT * FROM ${this.tablename} WHERE id = @id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching doc category by ID: ${error.message}`);
        }
    }

    static async create(positionData, createdBy, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('name', sql.NVarChar, positionData.name)
                .input('description', sql.Text, positionData.description)
                //.input('is_active', sql.TinyInt, positionData.is_active)
                .input('created_by', sql.Int, positionData.userId)
                .query(`
                    INSERT INTO ${this.tablename} (name, description, created_by, created_at)
                    VALUES (@name, @description, @created_by, CURRENT_TIMESTAMP);
                `);
            return result;
        } catch (error) {
            throw new Error(`Error creating doc category: ${error.message}`);
        }
    }

    static async update(positionData, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, positionData.id)
                .input('name', sql.NVarChar, positionData.name)
                .input('description', sql.Text, positionData.description)
                .input('is_active', sql.TinyInt, positionData.is_active)
                .input('updated_by', sql.Int, positionData.userId)
                .query(`
                    UPDATE ${this.tablename}
                    SET name = @name, description = @description, is_active = @is_active,
                        updated_by = @updated_by, updated_at = CURRENT_TIMESTAMP
                    WHERE id = @id;
                `);
            return result;
        } catch (error) {
            throw new Error(`Error updating doc category: ${error.message}`);
        }
    }

    static async insertOrUpdate(data, userId, req) {
        try {
            const pool = await getConnection(req);
            const request = pool.request();

            request
                .input("id", sql.Int, data.id || null)
                .input("name", sql.NVarChar, data.name || null)
                .input("is_active", sql.Int, data.is_active || 1)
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
                    
                    name = @name,
                    
                    is_active = @is_active,
                    updated_by = @updated_by,
                    updated_at = GETDATE()
                WHEN NOT MATCHED THEN 
                  INSERT (  name,  is_active, created_by, created_at)
                  VALUES ( @name,   @is_active, @created_by, GETDATE());
                SELECT SCOPE_IDENTITY() AS id;
            `;

            const result = await request.query(query);
            return data.id || result.recordset[0]?.id || null;
        } catch (error) {
            throw new Error(`Error inserting or updating division: ${error.message}`);
        }
    }

    static async checkDuplicate(data, req) {
        try {
            let query = `SELECT COUNT(*) AS count FROM ${this.tablename} WHERE  (name = @name )`;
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
            throw new Error(`Error fetching ${this.tablename} by checkDuplicate: ${error.message}`);
        }
    }

}

module.exports = CostcenterCategory;
