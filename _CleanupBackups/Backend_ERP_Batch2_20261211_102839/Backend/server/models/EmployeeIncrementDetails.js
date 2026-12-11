const sql = require('mssql');
const getConnection = require('../server');

class EmployeeIncrementDetails {
    static tablename = 'employee_increment_details';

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
    // static async getByEmpId(employee_id, req) {
    //     try {
    //         const pool = await getConnection(req);
    //         const result = await pool.request()
    //             .input('employee_id', sql.Int, employee_id)
    //             .query(`SELECT * FROM ${this.tablename} WHERE employee_id = @employee_id`);
    //         return result.recordset;
    //     } catch (error) {
    //         throw new Error(`Error fetching records by employee ID: ${error.message}`);
    //     }
    // }

  static async getByEmpId(employee_id, req) {
    try {
        const pool = await getConnection(req);
        const result = await pool.request()
            .input('employee_id', sql.Int, employee_id)
            .query(`
                SELECT 
                    eid.id,
                    eid.employee_id,
                    CONVERT(VARCHAR(10), eid.effective_date, 120) as effective_date,
                    eid.pay_element_id,
                    pe.name as pay_element_name,
                    eid.increment_amount,
                    eid.remarks,
                    eid.created_by,
                    eid.created_at,
                    eid.updated_by,
                    eid.updated_at
                FROM ${this.tablename} eid
                INNER JOIN pay_elements pe ON eid.pay_element_id = pe.id
                WHERE eid.employee_id = @employee_id
            `);
        return result.recordset;
    } catch (error) {
        throw new Error(`Error fetching records by employee ID: ${error.message}`);
    }
}

    // Insert or Update multiple records


static async insertOrUpdateMultiple(employee_id, records, created_by, req) {
    try {
        console.log("employee_id, records", employee_id, records);
        
        const pool = await getConnection(req);
        const transaction = new sql.Transaction(pool);
        await transaction.begin();

       
        const deleteRequest = transaction.request();
        await deleteRequest
            .input('employee_id', sql.Int, employee_id)
            .query(`DELETE FROM ${this.tablename} WHERE employee_id = @employee_id`);

      
        for (const record of records) {
            const request = transaction.request();
            
         
            if (record.pay_element_id && record.pay_element_id !== '') {
         
                const effectiveDate = record.effective_date && record.effective_date !== '' 
                    ? record.effective_date 
                    : new Date().toISOString().split('T')[0]; 
                
                await request
                .input('employee_id', sql.Int, employee_id)
                .input('effective_date', sql.Date, effectiveDate)
                .input('pay_element_id', sql.Int, record.pay_element_id)
                
                .input('increment_amount', sql.Float, record.increment_amount || null)
                .input('remarks', sql.NVarChar(sql.MAX), record.remarks || null)
                .input('created_by', sql.Int, created_by)
                .input('created_at', sql.DateTime, new Date())
                .query(`
                    INSERT INTO ${this.tablename} 
                    (employee_id, effective_date, pay_element_id, increment_amount, remarks, created_by, created_at)
                    VALUES (@employee_id, @effective_date, @pay_element_id, @increment_amount, @remarks, @created_by, @created_at)
                `);
            }
        }

        await transaction.commit();
        
        console.log("Increment details updated successfully");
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

module.exports = EmployeeIncrementDetails;