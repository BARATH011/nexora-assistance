const sql = require('mssql');
const getConnection = require('../server');

class EmployeeDependants {
    static tablename = 'employee_dependants';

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

            // First delete all existing dependants for this employee
            const deleteRequest = transaction.request();
            await deleteRequest
                .input('employee_id', sql.Int, employee_id)
                .query(`DELETE FROM ${this.tablename} WHERE employee_id = @employee_id`);

            // Then insert new records
            for (const record of records) {
                const request = transaction.request();
                if (record.relationship_type && record.full_name) {
                    await request
                    .input('employee_id', sql.Int, employee_id)
                    .input('relationship_type', sql.NVarChar(50), record.relationship_type)
                    .input('full_name', sql.NVarChar(255), record.full_name)
                    .input('passport_no', sql.NVarChar(100), record.passport_no || null)
                    .input('passport_exp_date', sql.Date, record.passport_exp_date || null)
                    .input('passport_issue_date', sql.Date, record.passport_issue_date || null)
                    .input('visa_no', sql.NVarChar(100), record.visa_no || null)
                    .input('visa_date', sql.Date, record.visa_date || null)
                    .input('visa_expire_date', sql.Date, record.visa_expire_date || null)
                    .input('created_by', sql.Int, created_by)
                    .input('created_at', sql.DateTime, new Date())
                    .query(`
                        INSERT INTO ${this.tablename} 
                        (employee_id, relationship_type, full_name, passport_no, passport_exp_date, passport_issue_date, visa_no, visa_date, visa_expire_date, created_by, created_at)
                        VALUES (@employee_id, @relationship_type, @full_name, @passport_no, @passport_exp_date, @passport_issue_date, @visa_no, @visa_date, @visa_expire_date, @created_by, @created_at)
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

module.exports = EmployeeDependants;