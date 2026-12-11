const sql = require('mssql');
const getConnection = require('../server');

class EmployeeOtherCards {
    static tablename = 'employee_other_cards';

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

            
            const deleteRequest = transaction.request();
            await deleteRequest
                .input('employee_id', sql.Int, employee_id)
                .query(`DELETE FROM ${this.tablename} WHERE employee_id = @employee_id`);

       
            for (const record of records) {
                const request = transaction.request();
                if (record.card_type || record.card_name) {
                    await request
                    .input('employee_id', sql.Int, employee_id)
                    .input('card_type', sql.NVarChar(50), record.card_type || null)
                    .input('card_name', sql.NVarChar(255), record.card_name || null)
                    .input('card_no', sql.NVarChar(100), record.card_no || null)
                    .input('issue_date', sql.Date, record.issue_date || null)
                    .input('expire_date', sql.Date, record.expire_date || null)
                    .input('created_by', sql.Int, created_by)
                    .input('created_at', sql.DateTime, new Date())
                    .query(`
                        INSERT INTO ${this.tablename} 
                        (employee_id, card_type, card_name, card_no, issue_date, expire_date, created_by, created_at)
                        VALUES (@employee_id, @card_type, @card_name, @card_no, @issue_date, @expire_date, @created_by, @created_at)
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

module.exports = EmployeeOtherCards;