// models/Position.js
const  getConnection  = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');

class ShippingType {
    static tableName = 'shipping_type';
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT * FROM ${this.tableName}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all positions: ${error.message}`);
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

    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT * FROM ${this.tableName} WHERE id = @id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching position by ID: ${error.message}`);
        }
    }
 
    

    static async checkDuplicate(data, req) {
        try {
            let query = `SELECT COUNT(*) AS count FROM ${this.tableName} WHERE  name = @name`;
            if (data.id) {
              query += ` AND id != @id`; // Exclude current record in case of update
            }

            console.log("data.id:",data.id);
            const pool = await getConnection(req);
            const result = await pool.request()
            .input('id', sql.Int, data.id || null)
            .input('name', sql.VarChar(sql.MAX), data.name)
            .query(query);
            
            return result.recordset[0].count;
        } catch (error) {
            throw new Error(`Error fetching ShippingType by checkDuplicate: ${error.message}`);
        }
    }

    // Insert or Update ShippingType
    static async insertOrUpdate(data, createdBy, req) {
        try {
            const pool = await getConnection(req);
            const transaction = new sql.Transaction(pool);
            await transaction.begin();
            console.log("data:", data);
    
            const request = transaction.request();
            // Proceed with insert or update if no duplicates are found
            await request
                .input('id', sql.Int, data.id || null)
              
                .input('name', sql.VarChar(sql.MAX), data.name)
                .input('website', sql.VarChar(sql.MAX), data.website)
                .input('is_active', sql.TinyInt, data.is_active || 0)
                .input('created_by', sql.Int, createdBy)
                .input('created_at', sql.DateTime, new Date())
                .query(`
                    MERGE ${this.tableName} AS target
                    USING (SELECT @id AS id) AS source
                    ON target.id = source.id
                    WHEN MATCHED THEN
                        UPDATE SET 
                            name = @name,
                            website = @website,
                            is_active = @is_active,
                            updated_by = @created_by,
                            updated_at = @created_at
                    WHEN NOT MATCHED THEN
                        INSERT (
                              name,  website, is_active, created_by, created_at
                        ) VALUES (
                             @name, @website,   @is_active, @created_by, @created_at
                        );
                `);
    
            
    
            await transaction.commit();
        } catch (error) {
            throw new Error(`Error inserting/updating ShippingType: ${error.message}`);
        }
    }

     // Delete a ShippingType by ID
     static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            await pool.request()
                .input('id', sql.Int, id)
                .query(`DELETE FROM ${this.tableName} WHERE id = @id`);
        } catch (error) {
            throw new Error(`Error deleting ShippingType: ${error.message}`);
        }
    }
    
}

module.exports = ShippingType;
 