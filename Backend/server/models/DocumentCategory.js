// models/Position.js
const  getConnection  = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');

class DocumentCategory {
    static tablename = 'document_category';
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

    
}

module.exports = DocumentCategory;
 