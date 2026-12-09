// models/EmployeeType.js
const getConnection = require('../server');
const sql = require('mssql');

class EmployeeType {

    static tableName = 'employee_type';

    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query('SELECT * FROM employee_type');
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching countries from the database: ${error.message}`);
        }
    }
    static async getById(id,req) {
        try {
          const pool = await getConnection(req);
          const result = await pool.request()
            .input('id', sql.Int, id)
            .query('SELECT * FROM employee_type WHERE id = @id');
          return result.recordset[0];
        } catch (error) {
          throw new Error(`Error fetching employee type by ID: ${error.message}`);
        }
      }
    static async getAllDropDown(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query('SELECT id, name FROM employee_type');
          //  console.log("contry:",result.recordset);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all positions: ${error.message}`);
        }
    }
       static async create(employeeTypeData, createdBy, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('name', sql.NVarChar, employeeTypeData.name)
                .input('is_active', sql.TinyInt, employeeTypeData.is_active)
                .input('created_by', sql.Int, createdBy)
                .query(`
                    INSERT INTO employee_type (name, is_active, created_by, created_at)
                    VALUES (@name, @is_active, @created_by, CURRENT_TIMESTAMP);
                `);
            return result;
        } catch (error) {
            throw new Error(`Error creating employee type: ${error.message}`);
        }
    }

    static async update(employeeTypeData, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, employeeTypeData.id)
                .input('name', sql.NVarChar, employeeTypeData.name)
                .input('is_active', sql.TinyInt, employeeTypeData.is_active)
                .input('updated_by', sql.Int, employeeTypeData.userId)
                .query(`
                    UPDATE employee_type
                    SET name = @name, is_active = @is_active,
                        updated_by = @updated_by, updated_at = CURRENT_TIMESTAMP
                    WHERE id = @id;
                `);
            return result;
        } catch (error) {
            throw new Error(`Error updating employee type: ${error.message}`);
        }
    }

    static async checkDuplicate(data, req) {
        try {
            let query = `SELECT COUNT(*) AS count FROM ${this.tableName} WHERE name = @name`;
            if (data.id) {
                query += ` AND id != @id`;
            }

            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, data.id || null)
                .input('name', sql.NVarChar(sql.MAX), data.name)
                .query(query);
            return result.recordset[0].count > 0;
        } catch (error) {
            throw new Error(`Error checking duplicate employee type: ${error.message}`);
        }
    }

    static async insertOrUpdate(employeeType, createdBy, req) {
        try {
            const pool = await getConnection(req);
            const transaction = new sql.Transaction(pool);
            await transaction.begin();

            const request = transaction.request();

            await request
                .input('id', sql.Int, employeeType.id || null)
                .input('name', sql.NVarChar(sql.MAX), employeeType.name)
                .input('is_active', sql.TinyInt, employeeType.is_active)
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
                            name, is_active, created_by, created_at
                        ) VALUES (
                            @name, @is_active, @created_by, @created_at
                        );
                `);

            await transaction.commit();
        } catch (error) {
            throw new Error(`Error inserting/updating employee type: ${error.message}`);
        }
    }

    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            await pool.request()
                .input('id', sql.Int, id)
                .query(`DELETE FROM ${this.tableName} WHERE id = @id`);
        } catch (error) {
            throw new Error(`Error deleting employee type: ${error.message}`);
        }
    }

    static async getLastItem(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query('SELECT TOP 1 * FROM employee_type ORDER BY id DESC');
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching last employee type: ${error.message}`);
        }
    }
}

module.exports = EmployeeType;
