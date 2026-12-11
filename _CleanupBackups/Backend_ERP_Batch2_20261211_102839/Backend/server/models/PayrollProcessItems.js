const sql = require('mssql');
const getConnection = require('../server');

class PayrollProcessItems {
    static tablename = 'payroll_process_items';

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







// static async getEmployeeSalaryDetail(employeeIds, pay_period_id, req) {
//     try {
//         const pool = await getConnection(req);
        
//         const employeeIdsString = employeeIds.join(',');

//         // Get no_of_workingdays from pay_period table
//         const payPeriodQuery = `
//             SELECT no_of_workingdays 
//             FROM pay_period 
//             WHERE id = @pay_period_id
//         `;

//         const payPeriodResult = await pool.request()
//             .input('pay_period_id', sql.Int, pay_period_id)
//             .query(payPeriodQuery);

//         const no_of_workingdays = payPeriodResult.recordset[0]?.no_of_workingdays || 0;
//         console.log('No of working days from pay period:', no_of_workingdays);

//         // Get employee basic info with positions and departments
//         const employeeQuery = `
//             SELECT 
//                 e.id AS employee_id,
//                 ISNULL(e.salary, 0) AS basic_salary,
//                 e.position_id,
//                 e.department_id,
//                 p.name AS position_name,
//                 d.name AS department_name
//             FROM 
//                 employee e
//             LEFT JOIN 
//                 positions p ON e.position_id = p.id
//             LEFT JOIN 
//                 departments d ON e.department_id = d.id
//             WHERE 
//                 e.id IN (SELECT value FROM STRING_SPLIT(@employee_ids, ','))
//         `;

//         const employeeResult = await pool.request()
//             .input('employee_ids', sql.NVarChar, employeeIdsString)
//             .query(employeeQuery);

    
// const attendanceQuery = `
//     -- First get all daily_attendance records for this pay period
//     WITH PayPeriodAttendances AS (
//         SELECT id AS attendance_id
//         FROM daily_attendance 
//         WHERE pay_period_id = @pay_period_id
//         AND is_active = 1
//     )
//     SELECT 
//         dai.employee_id,
//         -- Count present days (holiday = 0)
//         COUNT(CASE WHEN dai.holiday = 0 THEN 1 END) AS no_days_present,
//         -- Count leave days (holiday = 1)
//         COUNT(CASE WHEN dai.holiday = 1 THEN 1 END) AS no_days_leave,
//         -- Count total attendance records for this pay period
//         COUNT(*) AS total_attendance_records
//     FROM 
//         daily_attendance_items dai
//     INNER JOIN 
//         PayPeriodAttendances ppa ON dai.attendance_id = ppa.attendance_id
//     WHERE 
//         dai.employee_id IN (SELECT value FROM STRING_SPLIT(@employee_ids, ','))
//         AND dai.is_active = 1
//     GROUP BY 
//         dai.employee_id
// `;

// const attendanceResult = await pool.request()
//     .input('employee_ids', sql.NVarChar, employeeIdsString)
//     .input('pay_period_id', sql.Int, pay_period_id)
//     .query(attendanceQuery);

//         console.log('Attendance data:', attendanceResult.recordset);

//         // Get latest pay elements for these employees
//         const payElementsQuery = `
//             WITH LatestPayElements AS (
//                 SELECT 
//                     ep.employee_id,
//                     ep.pay_element_id,
//                     ep.amount,
//                     pe.code,
//                     pe.name AS allowance_name,
//                     ROW_NUMBER() OVER (
//                         PARTITION BY ep.employee_id, ep.pay_element_id 
//                         ORDER BY ep.effective_date DESC
//                     ) as rn
//                 FROM 
//                     employee_payelements ep
//                 INNER JOIN 
//                     pay_elements pe ON ep.pay_element_id = pe.id
//                 WHERE 
//                     ep.employee_id IN (SELECT value FROM STRING_SPLIT(@employee_ids, ','))
//                     AND pe.is_active = 1
//             )
//             SELECT 
//                 employee_id,
//                 pay_element_id,
//                 amount,
//                 code,
//                 allowance_name
//             FROM 
//                 LatestPayElements
//             WHERE 
//                 rn = 1
//             ORDER BY 
//                 employee_id, pay_element_id
//         `;

//         const payElementsResult = await pool.request()
//             .input('employee_ids', sql.NVarChar, employeeIdsString)
//             .query(payElementsQuery);

//         // Combine the data and map allowances
//         const finalResult = employeeResult.recordset.map(employee => {
//             // Get all pay elements for this employee
//             const employeePayElements = payElementsResult.recordset.filter(
//                 pe => pe.employee_id === employee.employee_id
//             );

//             // Get attendance data for this employee
//             const employeeAttendance = attendanceResult.recordset.find(
//                 att => att.employee_id === employee.employee_id
//             );

//             const no_days_present = employeeAttendance?.no_days_present || 0;
//             const no_days_leave = employeeAttendance?.no_days_leave || 0;

//             let totalAllowances = 0;
//             const allowances = {};

//             // Dynamically create allowance fields based on the number of pay elements
//             employeePayElements.forEach((payElement, index) => {
//                 const allowanceKey = `other_allowance${index + 1}`;
//                 const allowanceNameKey = `other_allowance${index + 1}_name`;
                
//                 allowances[allowanceKey] = payElement.amount;
//                 allowances[allowanceNameKey] = payElement.allowance_name;
                
//                 totalAllowances += payElement.amount;
//             });

//             // If no pay elements, create empty allowance fields
//             if (employeePayElements.length === 0) {
//                 allowances.other_allowance1 = 0;
//                 allowances.other_allowance1_name = "";
//                 allowances.other_allowance2 = 0;
//                 allowances.other_allowance2_name = "";
//                 allowances.other_allowance3 = 0;
//                 allowances.other_allowance3_name = "";
//             }

//             const totalSalary = employee.basic_salary + totalAllowances;

//             return {
//                 employee_id: employee.employee_id,
//                 basic_salary: employee.basic_salary,
//                 total_allowances: totalAllowances,
//                 total_salary: totalSalary,
//                 position_id: employee.position_id,
//                 department_id: employee.department_id,
//                 position_name: employee.position_name,
//                 department_name: employee.department_name,
//                 no_of_workingdays: no_of_workingdays,
//                 no_days_present: no_days_present,
//                 no_days_leave: no_days_leave,
//                 ...allowances
//             };
//         });

//         console.log('Final result with attendance data:', finalResult);
            
//         return finalResult;
//     } catch (error) {
//         console.error('Error in getEmployeeSalaryDetails:', error);
//         throw new Error(`Error fetching employee salary details: ${error.message}`);
//     }
// }


static async getEmployeeSalaryDetail(employeeIds, pay_period_id, req) {
    try {
        const pool = await getConnection(req);
        
        const employeeIdsString = employeeIds.join(',');

        // Get employee basic info with positions and departments
        const employeeQuery = `
            SELECT 
                e.id AS employee_id,
                ISNULL(e.salary, 0) AS basic_salary,
                e.position_id,
                e.department_id,
                p.name AS position_name,
                d.name AS department_name
            FROM 
                employee e
            LEFT JOIN 
                positions p ON e.position_id = p.id
            LEFT JOIN 
                departments d ON e.department_id = d.id
            WHERE 
                e.id IN (SELECT value FROM STRING_SPLIT(@employee_ids, ','))
        `;

        const employeeResult = await pool.request()
            .input('employee_ids', sql.NVarChar, employeeIdsString)
            .query(employeeQuery);

        const attendanceQuery = `
            -- First get all daily_attendance records for this pay period
            WITH PayPeriodAttendances AS (
                SELECT id AS attendance_id
                FROM daily_attendance 
                WHERE pay_period_id = @pay_period_id
                AND is_active = 1
            )
            SELECT 
                dai.employee_id,
                -- Count present days (holiday = 0)
                COUNT(CASE WHEN dai.holiday = 0 THEN 1 END) AS no_days_present,
                -- Count leave days (holiday = 1)
                COUNT(CASE WHEN dai.holiday = 1 THEN 1 END) AS no_days_leave,
                -- Calculate total working days (present + leave)
                COUNT(CASE WHEN dai.holiday = 0 THEN 1 END) + 
                COUNT(CASE WHEN dai.holiday = 1 THEN 1 END) AS no_of_workingdays,
                -- Count total attendance records for this pay period
                COUNT(*) AS total_attendance_records
            FROM 
                daily_attendance_items dai
            INNER JOIN 
                PayPeriodAttendances ppa ON dai.attendance_id = ppa.attendance_id
            WHERE 
                dai.employee_id IN (SELECT value FROM STRING_SPLIT(@employee_ids, ','))
                AND dai.is_active = 1
            GROUP BY 
                dai.employee_id
        `;

        const attendanceResult = await pool.request()
            .input('employee_ids', sql.NVarChar, employeeIdsString)
            .input('pay_period_id', sql.Int, pay_period_id)
            .query(attendanceQuery);

        console.log('Attendance data:', attendanceResult.recordset);

        // Get latest pay elements for these employees
        const payElementsQuery = `
            WITH LatestPayElements AS (
                SELECT 
                    ep.employee_id,
                    ep.pay_element_id,
                    ep.amount,
                    pe.code,
                    pe.name AS allowance_name,
                    ROW_NUMBER() OVER (
                        PARTITION BY ep.employee_id, ep.pay_element_id 
                        ORDER BY ep.effective_date DESC
                    ) as rn
                FROM 
                    employee_payelements ep
                INNER JOIN 
                    pay_elements pe ON ep.pay_element_id = pe.id
                WHERE 
                    ep.employee_id IN (SELECT value FROM STRING_SPLIT(@employee_ids, ','))
                    AND pe.is_active = 1
            )
            SELECT 
                employee_id,
                pay_element_id,
                amount,
                code,
                allowance_name
            FROM 
                LatestPayElements
            WHERE 
                rn = 1
            ORDER BY 
                employee_id, pay_element_id
        `;

        const payElementsResult = await pool.request()
            .input('employee_ids', sql.NVarChar, employeeIdsString)
            .query(payElementsQuery);

        // Combine the data and map allowances
        const finalResult = employeeResult.recordset.map(employee => {
            // Get all pay elements for this employee
            const employeePayElements = payElementsResult.recordset.filter(
                pe => pe.employee_id === employee.employee_id
            );

            // Get attendance data for this employee
            const employeeAttendance = attendanceResult.recordset.find(
                att => att.employee_id === employee.employee_id
            );

            // Calculate working days from attendance data (present + leave)
            const no_days_present = employeeAttendance?.no_days_present || 0;
            const no_days_leave = employeeAttendance?.no_days_leave || 0;
            const no_of_workingdays = employeeAttendance?.no_of_workingdays || 0;

            let totalAllowances = 0;
            const allowances = {};

            // Dynamically create allowance fields based on the number of pay elements
            employeePayElements.forEach((payElement, index) => {
                const allowanceKey = `other_allowance${index + 1}`;
                const allowanceNameKey = `other_allowance${index + 1}_name`;
                
                allowances[allowanceKey] = payElement.amount;
                allowances[allowanceNameKey] = payElement.allowance_name;
                
                totalAllowances += payElement.amount;
            });

            // If no pay elements, create empty allowance fields
            if (employeePayElements.length === 0) {
                allowances.other_allowance1 = 0;
                allowances.other_allowance1_name = "";
                allowances.other_allowance2 = 0;
                allowances.other_allowance2_name = "";
                allowances.other_allowance3 = 0;
                allowances.other_allowance3_name = "";
            }

            const totalSalary = employee.basic_salary + totalAllowances;

            return {
                employee_id: employee.employee_id,
                basic_salary: employee.basic_salary,
                total_allowances: totalAllowances,
                total_salary: totalSalary,
                position_id: employee.position_id,
                department_id: employee.department_id,
                position_name: employee.position_name,
                department_name: employee.department_name,
                no_of_workingdays: no_of_workingdays, 
                no_days_present: no_days_present,
                no_days_leave: no_days_leave,
                ...allowances
            };
        });

        console.log('Final result with calculated working days:', finalResult);
            
        return finalResult;
    } catch (error) {
        console.error('Error in getEmployeeSalaryDetails:', error);
        throw new Error(`Error fetching employee salary details: ${error.message}`);
    }
}
    
}

module.exports = PayrollProcessItems;
