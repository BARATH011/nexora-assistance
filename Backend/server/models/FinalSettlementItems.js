const sql = require('mssql');
const getConnection = require('../server');

class PayrollProcessItems {
    static tablename = 'final_settlement_items';

    // Get all records
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all records: ${error.message}`);
        }
    }

    // Get record by ID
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

     // Get all items by parent attendance ID
     static async getByParentId(process_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('process_id', sql.Int, process_id)
                .query(`SELECT A.*, B.emp_no, B.first_name, B.last_name, B.emp_code FROM ${this.tablename} AS A LEFT JOIN
                    employee as B ON A.employee_id = B.id WHERE A.process_id = @process_id`);

            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching MonthlyAttendanceItems by process_id: ${error.message}`);
        }
    }

    // Get records by Employee ID
    static async getByEmpId(employee_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('employee_id', sql.Int, employee_id)
                .query(`SELECT * FROM ${this.tablename} WHERE employee_id = @employee_id`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching records by Employee ID: ${error.message}`);
        }
    }

    // Insert or Update Multiple Records
    static async insertOrUpdateMultiple(process_id, records, created_by, req) {
        try {
            const pool = await getConnection(req);
            const transaction = new sql.Transaction(pool);
            await transaction.begin();

            for (const record of records) {
                const request = transaction.request();
                await request
                    .input('process_id', sql.Int, process_id)
                    .input('employee_id', sql.Int, record.employee_id)
                    .input('total_days', sql.Int, record.total_days || null)
                    .input('payable_days', sql.Int, record.payable_days || null)
                    .input('salary', sql.Float, record.salary || null)
                    .input('other_allowance1', sql.Float, record.other_allowance1 || null)
                    .input('other_allowance2', sql.Float, record.other_allowance2 || null)
                    .input('other_allowance3', sql.Float, record.other_allowance3 || null)
                    .input('normal_ot_hours', sql.Float, record.normal_ot_hours || null)
                    .input('friday_ot_hours', sql.Float, record.friday_ot_hours || null)
                    .input('normal_ot_amount', sql.Float, record.normal_ot_amount || null)
                    .input('friday_ot_amount', sql.Float, record.friday_ot_amount || null)
                    .input('pesi_emp_cont', sql.Float, record.pesi_emp_cont || null)
                    .input('pesi_co_cont', sql.Float, record.pesi_co_cont || null)
                    .input('loan_amount', sql.Float, record.loan_amount || null)
                    .input('other_deduction1', sql.Float, record.other_deduction1 || null)
                    .input('other_deduction2', sql.Float, record.other_deduction2 || null)
                    .input('other_deduction3', sql.Float, record.other_deduction3 || null)
                    .input('total_deduction', sql.Float, record.total_deduction || null)
                    .input('net_amount', sql.Float, record.net_amount || null)
                    .input('remarks', sql.NVarChar(sql.MAX), record.remarks || null)
                    .input('is_hold', sql.Bit, record.is_hold || null)
                    .input('created_by', sql.Int, created_by)
                    .input('created_at', sql.DateTime, new Date())
                    .query(`
                        MERGE ${this.tablename} AS target
                        USING (SELECT @process_id AS process_id, @employee_id AS employee_id) AS source
                        ON (target.process_id = source.process_id AND target.employee_id = source.employee_id)
                        WHEN MATCHED THEN
                            UPDATE SET
                                total_days = @total_days,
                                payable_days = @payable_days,
                                salary = @salary,
                                other_allowance1 = @other_allowance1,
                                other_allowance2 = @other_allowance2,
                                other_allowance3 = @other_allowance3,
                                normal_ot_hours = @normal_ot_hours,
                                friday_ot_hours = @friday_ot_hours,
                                normal_ot_amount = @normal_ot_amount,
                                friday_ot_amount = @friday_ot_amount,
                                pesi_emp_cont = @pesi_emp_cont,
                                pesi_co_cont = @pesi_co_cont,
                                loan_amount = @loan_amount,
                                other_deduction1 = @other_deduction1,
                                other_deduction2 = @other_deduction2,
                                other_deduction3 = @other_deduction3,
                                total_deduction = @total_deduction,
                                net_amount = @net_amount,
                                remarks = @remarks,
                                is_hold = @is_hold,
                                updated_by = @created_by,
                                updated_at = @created_at
                        WHEN NOT MATCHED THEN
                            INSERT (process_id, employee_id, total_days, payable_days, salary, other_allowance1, other_allowance2, other_allowance3, 
                                    normal_ot_hours, friday_ot_hours, normal_ot_amount, friday_ot_amount, pesi_emp_cont, pesi_co_cont, loan_amount,
                                    other_deduction1, other_deduction2, other_deduction3, total_deduction, net_amount, remarks, is_hold, created_by, created_at)
                            VALUES (@process_id, @employee_id, @total_days, @payable_days, @salary, @other_allowance1, @other_allowance2, @other_allowance3, 
                                    @normal_ot_hours, @friday_ot_hours, @normal_ot_amount, @friday_ot_amount, @pesi_emp_cont, @pesi_co_cont, @loan_amount,
                                    @other_deduction1, @other_deduction2, @other_deduction3, @total_deduction, @net_amount, @remarks, @is_hold, @created_by, @created_at);
                    `);
            }

            await transaction.commit();
        } catch (error) {
            if (transaction) await transaction.rollback();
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

    
    static async getEmployeeListByType(emp_type_id, start_date, end_date, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('emp_type_id', sql.Int, emp_type_id)
                .input('start_date', sql.Date, start_date)
                .input('end_date', sql.Date, end_date)
                .query(`SELECT 
    A.employee_id, 
    A.first_name, 
    A.middle_name, 
    A.last_name, 
    A.emp_no, 
    A.emp_code, 
    A.ex_emp_no, 
    A.emp_type_id, 
    A.job_title,
    A.position_id, 
    A.department_id, 
    A.branch_id,
    B.no_of_holidays,
    B.total_hours_worked,
    B.normal_ot_hours,
    B.total_present_days,
    C.al_taken,
    D.other_leave
FROM 
    (SELECT 
        id AS employee_id, 
        first_name, 
        middle_name, 
        last_name, 
        emp_no, 
        emp_code, 
        ex_emp_no, 
        emp_type_id, 
        job_title,
        position_id, 
        department_id, 
        branch_id
     FROM 
        employee 
     WHERE 
        emp_type_id = @emp_type_id
    ) AS A
LEFT JOIN 
    (SELECT 
        X.employee_id, 
        SUM(CASE WHEN X.holiday = 1 THEN 1 ELSE 0 END) AS no_of_holidays,
        SUM(X.hours_worked) AS total_hours_worked, 
        SUM(X.ot_hours) AS normal_ot_hours, 
        SUM(CASE WHEN X.attendance = 'Present' THEN 1 ELSE 0 END) AS total_present_days
     FROM 
        daily_attendance_items AS X 
     JOIN 
        daily_attendance AS Y 
     ON 
        X.attendance_id = Y.id
     WHERE 
        Y.attendance_date BETWEEN @start_date AND @end_date
     GROUP BY 
        X.employee_id
    ) AS B 
ON 
    A.employee_id = B.employee_id 
LEFT JOIN 
    (SELECT 
        employee_id, 
        SUM(no_of_days_approved) AS al_taken 
     FROM 
        leave_applications 
     WHERE 
        is_approved = 1 
        AND leave_id = (SELECT id FROM leaves WHERE code = 'AL') 
        AND (leave_applied_from_date <= @end_date AND leave_applied_to_date >= @start_date)
     GROUP BY 
        employee_id
    ) AS C 
ON 
    A.employee_id = C.employee_id
LEFT JOIN 
    (SELECT 
        employee_id, 
        SUM(no_of_days_approved) AS other_leave 
     FROM 
        leave_applications 
     WHERE 
        is_approved = 1 
        AND leave_id != (SELECT id FROM leaves WHERE code = 'AL') 
        AND (leave_applied_from_date <= @end_date AND leave_applied_to_date >= @start_date)
     GROUP BY 
        employee_id
    ) AS D 
ON 
    A.employee_id = D.employee_id;
                `);


            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching employee list by type: ${error.message}`);
        }
    }

    
}

module.exports = PayrollProcessItems;
