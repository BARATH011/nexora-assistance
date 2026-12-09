// models/Position.js
const getConnection = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');

class Department {
    static tableName = 'departments';
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query('SELECT * FROM departments');
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all positions: ${error.message}`);
        }
    }

    static async getAllDropDown(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query('SELECT id, name FROM departments where is_active=1');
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
                .query('SELECT * FROM departments WHERE id = @id');
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching position by ID: ${error.message}`);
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
                    INSERT INTO departments (name, description, created_by, created_at)
                    VALUES (@name, @description, @created_by, CURRENT_TIMESTAMP);
                `);
            return result;
        } catch (error) {
            throw new Error(`Error creating position: ${error.message}`);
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
                    UPDATE departments
                    SET name = @name, description = @description, is_active = @is_active,
                        updated_by = @updated_by, updated_at = CURRENT_TIMESTAMP
                    WHERE id = @id;
                `);
            return result;
        } catch (error) {
            throw new Error(`Error updating position: ${error.message}`);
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

                .input('name', sql.VarChar(sql.MAX), category.name)

                .input('is_active', sql.TinyInt, category.is_active)
                .input('created_by', sql.Int, createdBy)
                .input('created_at', sql.DateTime, new Date())
                .query(`
                    MERGE ${this.tableName} AS target
                    USING (SELECT @id AS id) AS source
                    ON target.id = source.id
                    WHEN MATCHED THEN
                        UPDATE SET 
                            
                            name = @name,
                           
                            is_active = @is_active,
                            updated_by = @created_by,
                            updated_at = @created_at
                    WHEN NOT MATCHED THEN
                        INSERT (
                              name,   is_active, created_by, created_at
                        ) VALUES (
                             @name,   @is_active, @created_by, @created_at
                        );
                `);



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

}

module.exports = Department;
