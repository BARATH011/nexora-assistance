const sql = require('mssql');
const getConnection = require('../server');

class EmployeeTrainings {
    static tablename = 'employee_trainings';

    // Fetch all records
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`SELECT * FROM ${this.tablename}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all records: ${error.message}`);
        }
    }

    // Fetch record by ID
    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT * FROM ${this.tablename} WHERE id = @id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching record by ID: ${error.message}`);
        }
    }

    // Fetch records by employee ID
    static async getByEmpId(employee_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('employee_id', sql.Int, employee_id)
                .query(`SELECT * FROM ${this.tablename} WHERE employee_id = @employee_id`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching records by employee ID: ${error.message}`);
        }
    }

    // Insert or Update multiple records
    static async insertOrUpdateMultiple(employee_id, records, created_by, req) {
        try {
            const pool = await getConnection(req);
            const transaction = new sql.Transaction(pool);
            await transaction.begin();

            // First delete all existing trainings for this employee
            const deleteRequest = transaction.request();
            await deleteRequest
                .input('employee_id', sql.Int, employee_id)
                .query(`DELETE FROM ${this.tablename} WHERE employee_id = @employee_id`);

            // Then insert new records
            for (const record of records) {
                const request = transaction.request();
                if (record.training_name) {
                    await request
                    .input('employee_id', sql.Int, employee_id)
                    .input('training_name', sql.NVarChar(255), record.training_name)
                    .input('training_date', sql.Date, record.training_date || null)
                    .input('training_type', sql.NVarChar(50), record.training_type || null)
                    .input('certificate_name', sql.NVarChar(255), record.certificate_name || null)
                    .input('certificate_date', sql.Date, record.certificate_date || null)
                    .input('certificate_no', sql.NVarChar(100), record.certificate_no || null)
                    .input('certificate_expire_date', sql.Date, record.certificate_expire_date || null)
                    .input('created_by', sql.Int, created_by)
                    .input('created_at', sql.DateTime, new Date())
                    .query(`
                        INSERT INTO ${this.tablename} 
                        (employee_id, training_name, training_date, training_type, certificate_name, certificate_date, certificate_no, certificate_expire_date, created_by, created_at)
                        VALUES (@employee_id, @training_name, @training_date, @training_type, @certificate_name, @certificate_date, @certificate_no, @certificate_expire_date, @created_by, @created_at)
                    `);
                }
            }

            await transaction.commit();
        } catch (error) {
            throw new Error(`Error inserting or updating multiple records: ${error.message}`);
        }
    }

    // Delete record by ID
    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            await pool.request()
                .input('id', sql.Int, id)
                .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
        } catch (error) {
            throw new Error(`Error deleting record: ${error.message}`);
        }
    }
}

module.exports = EmployeeTrainings;