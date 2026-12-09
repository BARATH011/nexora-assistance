const sql = require('mssql');
const getConnection = require('../server');

class EmployeeLeaveDetails {
    static tablename = 'employee_leave_details';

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
                .query(`SELECT A.*, B.code, B.name FROM ${this.tablename} AS A LEFT JOIN leaves AS B ON A.leave_id = B.id WHERE A.id = @id`);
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
                .query(`SELECT A.*, B.code, B.name FROM ${this.tablename} AS A LEFT JOIN leaves AS B ON A.leave_id = B.id WHERE A.employee_id = @employee_id`);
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

            for (const record of records) {
                const request = transaction.request();
                if (record.leave_id) {
                    await request
                    .input('employee_id', sql.Int, employee_id)
                    .input('leave_id', sql.Int, record.leave_id)
                    .input('total_leaves', sql.Float, record.total_leaves || null)
                    .input('remarks', sql.NVarChar(sql.MAX), record.remarks || null)
                    .input('created_by', sql.Int, created_by)
                    .input('created_at', sql.DateTime, new Date())
                    .query(`
                        MERGE ${this.tablename} AS target
                        USING (SELECT @employee_id AS employee_id, @leave_id AS leave_id) AS source
                        ON (target.employee_id = source.employee_id AND target.leave_id = source.leave_id)
                        WHEN MATCHED THEN
                            UPDATE SET
                                total_leaves = @total_leaves,
                                remarks = @remarks,
                                updated_by = @created_by,
                                updated_at = @created_at
                        WHEN NOT MATCHED THEN
                            INSERT (employee_id, leave_id, total_leaves, remarks, created_by, created_at)
                            VALUES (@employee_id, @leave_id, @total_leaves, @remarks, @created_by, @created_at);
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

module.exports = EmployeeLeaveDetails;