const getConnection = require('../server');
const sql = require('mssql');
class VehicleCategory {
    static tableName = 'vehicle_category';

    // Fetch all vehicle categories
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`SELECT * FROM ${this.tableName}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all vehicle categories: ${error.message}`);
        }
    }

    static async getAllDropDown( req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT id, name FROM  ${this.tableName} WHERE is_active=1`);
          //  console.log("contry:",result.recordset);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all positions: ${error.message}`);
        }
    }
    // Fetch a vehicle category by ID
    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT * FROM ${this.tableName} WHERE id = @id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching vehicle category by ID: ${error.message}`);
        }
    }

    static async getByName(name, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('name', sql.NVarChar, name)
                .query(`SELECT * FROM ${this.tableName} WHERE name = @name`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching vehicle category by ID: ${error.message}`);
        }
    }

    // Insert or Update vehicle categories
    static async insertOrUpdate(category, createdBy, req) {
        try {
            const pool = await getConnection(req);
            const transaction = new sql.Transaction(pool);
            await transaction.begin();
            console.log("category:", category);
    
            const request = transaction.request();
    
          
    
            // Proceed with insert or update if no duplicates are found
            await request
                .input('id', sql.Int, category.id || null)
                .input('type_id', sql.Int, category.type_id || null)
                .input('name', sql.VarChar(sql.MAX), category.name)
                .input('remarks', sql.Text, category.remarks)
                .input('is_active', sql.TinyInt, category.is_active)
                .input('created_by', sql.Int, createdBy)
                .input('created_at', sql.DateTime, new Date())
                .query(`
                    MERGE ${this.tableName} AS target
                    USING (SELECT @id AS id) AS source
                    ON target.id = source.id
                    WHEN MATCHED THEN
                        UPDATE SET 
                            type_id = @type_id,
                            name = @name,
                            remarks = @remarks,
                            is_active = @is_active,
                            updated_by = @created_by,
                            updated_at = @created_at
                    WHEN NOT MATCHED THEN
                        INSERT (
                            type_id, name, remarks, is_active, created_by, created_at
                        ) VALUES (
                            @type_id, @name, @remarks, @is_active, @created_by, @created_at
                        );
                `);
    
            console.log(` UPDATE ${this.tableName} SET 
                        type_id = ${category.type_id},
                        name = ${category.name},
                        remarks = ${category.remarks},
                        is_active = ${(category.is_active)},
                        updated_by = ${category.created_by},
                        updated_at = ${new Date()}`);
    
            await transaction.commit();
        } catch (error) {
            throw new Error(`Error inserting/updating vehicle categories: ${error.message}`);
        }
    }
    

    // Delete a vehicle category by ID
    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            await pool.request()
                .input('id', sql.Int, id)
                .query(`DELETE FROM ${this.tableName} WHERE id = @id`);
        } catch (error) {
            throw new Error(`Error deleting vehicle category: ${error.message}`);
        }
    }

    static async checkDuplicate(data, req) {
        try {
          let query = `SELECT COUNT(*) AS count FROM ${this.tableName} WHERE  (name = @name)`;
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
          throw new Error(`Error fetching ${this.tableName} by checkDuplicate: ${error.message}`);
        }
      }
}

module.exports = VehicleCategory;
