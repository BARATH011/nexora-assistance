const sql = require('mssql');
const getConnection = require('../server');

class MonthlyAttendanceItems {
    static tablename = 'monthly_attendance_items';

    // Get all records
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`SELECT * FROM ${this.tablename}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all MonthlyAttendanceItems records: ${error.message}`);
        }
    }

    // Get a single record by ID
    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT * FROM ${this.tablename} WHERE id = @id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching MonthlyAttendanceItems record by ID: ${error.message}`);
        }
    }

    // Get all items by parent attendance ID
    // Get all items by parent attendance ID
    static async getByParentId(attendance_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('attendance_id', sql.Int, attendance_id)
                // .query(`SELECT A.*, B.emp_no, B.first_name, B.last_name, B.emp_code FROM ${this.tablename} AS A LEFT JOIN
                // employee as B ON A.employee_id = B.id WHERE A.attendance_id = @attendance_id`);
                .execute('dbo.GetMonthlyAttendanceItemsByAttendanceId');
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching MonthlyAttendanceItems by attendance_id: ${error.message}`);
        }
    }

    static async insertOrUpdateMultiple(attendance_id, items, user_id, req, transaction) {
        try {
            const pool = await getConnection(req);
            // const request = transaction ? new sql.Request(transaction) : pool.request();
            // Use a transaction for consistency
            // const transaction = pool.transaction();
            // await transaction.begin();

            // Delete existing items for the attendance ID
            // await request
            //     .input('attendance_id', sql.Int, attendance_id)
            //     .query(`DELETE FROM ${this.tablename} WHERE attendance_id = @attendance_id`);
            const allLeavesData = [];
            // Insert new items
            for (const item of items) {
                let request1 = transaction ? new sql.Request(transaction) : pool.request();
                // Check if record exists
                const checkResult = await request1
                    .input('attendance_id', sql.Int, attendance_id)
                    .input('employee_id', sql.Int, item.employee_id)
                    .query(`SELECT id FROM ${this.tablename} WHERE attendance_id = @attendance_id AND employee_id = @employee_id`);

                let mai_id;

                if (checkResult.recordset.length > 0) {
                    // UPDATE existing record
                    mai_id = checkResult.recordset[0].id;
                    await request1
                        .input('id', sql.Int, mai_id)
                        .input('no_of_holidays', sql.Int, item.no_of_holidays || null)
                        .input('al_taken', sql.Int, item.al_taken || null)
                        .input('other_leave', sql.Int, item.other_leave || null)
                        .input('total_hours_worked', sql.Int, item.total_hours_worked || null)
                        .input('total_present_days', sql.Int, item.total_present_days || null)
                        .input('normal_ot_hours', sql.Int, item.normal_ot_hours || null)
                        .input('friday_ot_hours', sql.Int, item.friday_ot_hours || null)
                        .input('bp_project_id', sql.Int, item.bp_project_id || null)
                        .input('remarks', sql.Text, item.remarks || null)
                        .input('updated_by', sql.Int, user_id)
                        .input('updated_at', sql.DateTime, new Date())
                        .query(`
                        UPDATE ${this.tablename} 
                        SET no_of_holidays = @no_of_holidays,
                            al_taken = @al_taken,
                            other_leave = @other_leave,
                            total_hours_worked = @total_hours_worked,
                            total_present_days = @total_present_days,
                            normal_ot_hours = @normal_ot_hours,
                            friday_ot_hours = @friday_ot_hours,
                            bp_project_id = @bp_project_id,
                            remarks = @remarks,
                            updated_by = @updated_by,
                            updated_at = @updated_at
                        WHERE id = @id
                    `);
                } else {
                    // INSERT new record
                    let insertResult = await request1
                        .input('attendance_id', sql.Int, attendance_id)
                        .input('employee_id', sql.Int, item.employee_id || null)
                        .input('no_of_holidays', sql.Int, item.no_of_holidays || null)
                        .input('al_taken', sql.Int, item.al_taken || null)
                        .input('other_leave', sql.Int, item.other_leave || null)
                        .input('total_hours_worked', sql.Int, item.total_hours_worked || null)
                        .input('total_present_days', sql.Int, item.total_present_days || null)
                        .input('normal_ot_hours', sql.Int, item.normal_ot_hours || null)
                        .input('friday_ot_hours', sql.Int, item.friday_ot_hours || null)
                        .input('bp_project_id', sql.Int, item.bp_project_id || null)
                        .input('remarks', sql.Text, item.remarks || null)
                        .input('created_by', sql.Int, user_id)
                        .input('created_at', sql.DateTime, new Date())
                        .query(`
                        INSERT INTO ${this.tablename} 
                        (attendance_id, employee_id, no_of_holidays, al_taken, other_leave, total_hours_worked, total_present_days, normal_ot_hours, friday_ot_hours, bp_project_id, remarks, created_by, created_at)
                        VALUES (@attendance_id, @employee_id, @no_of_holidays, @al_taken, @other_leave, @total_hours_worked, @total_present_days, @normal_ot_hours, @friday_ot_hours, @bp_project_id, @remarks, @created_by, @created_at);
                        SELECT SCOPE_IDENTITY() AS id
                    `);
                    mai_id = insertResult.recordset[0].id;
                }
                if (mai_id) {


                    const leaveKeys = Object.keys(item).filter(key => key.startsWith('leave_'));


                    // Create object with all leave keys
                    const allLeaves = {};
                    leaveKeys.forEach(key => {
                        allLeaves[key] = item[key];
                    });

                    const nonNullLeavesArray = Object.entries(allLeaves)
                        .map(([key, value]) => (
                            {
                                mai_id: mai_id,
                                leave_id: parseInt(key.replace('leave_', '')),
                                value: value
                            }))
                        .filter(leave => leave.value !== null);



                    allLeavesData.push(...nonNullLeavesArray);
                }
            }

            if (allLeavesData.length > 0) {
                console.log('allLeavesData:', allLeavesData);
                await this.bulkInsertLeaveDetails(allLeavesData, req, transaction);
            }

            //await transaction.commit();
            return { message: 'Items successfully inserted or updated.' };
        } catch (error) {
            throw new Error(`Error inserting or updating MonthlyAttendanceItems: ${error.message}`);
        }
    }
    static async bulkInsertLeaveDetails(leavesData, req, transaction) {
        const pool = await getConnection(req);
        let request = transaction ? new sql.Request(transaction) : pool.request();

        try {
            // Use a regular temporary table with unique name
            const tempTableName = `##TempLeaves_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

            // Create global temp table
            await request.query(`
            CREATE TABLE ${tempTableName} (
                mai_id INT, 
                leave_id INT, 
                leave_days INT
            )
        `);

            // Bulk insert into the global temp table
            const table = new sql.Table(tempTableName);
            table.columns.add('mai_id', sql.Int);
            table.columns.add('leave_id', sql.Int);
            table.columns.add('leave_days', sql.Int);

            leavesData.forEach(leave => {
                table.rows.add(
                    leave.mai_id,
                    leave.leave_id,
                    leave.value
                );
            });

            await request.bulk(table);

            // MERGE operation using the global temp table
            await request.query(`
            MERGE monthly_attendance_leave_breakdown AS target
            USING ${tempTableName} AS source
            ON target.mai_id = source.mai_id AND target.leave_id = source.leave_id
            WHEN MATCHED THEN
                UPDATE SET leave_days = source.leave_days
            WHEN NOT MATCHED THEN
                INSERT (mai_id, leave_id, leave_days)
                VALUES (source.mai_id, source.leave_id, source.leave_days);
            
            DROP TABLE ${tempTableName};
        `);

        } catch (error) {
            console.error('Error in bulkInsertLeaveDetails:', error);
            throw error;
        }
    }

    static async getEmployeeListByType(emp_type_id, start_date, end_date, req) {
        try {
            const pool = await getConnection(req);
            const request = pool.request()
                .input('emp_type_id', sql.Int, emp_type_id)
                .input('start_date', sql.Date, start_date)
                .input('end_date', sql.Date, end_date);
            //                 .query(`SELECT 
            //     A.employee_id, 
            //     A.first_name, 
            //     A.middle_name, 
            //     A.last_name, 
            //     A.emp_no, 
            //     A.emp_code, 
            //     A.ex_emp_no, 
            //     A.emp_type_id, 
            //     A.job_title,
            //     A.position_id, 
            //     A.department_id, 
            //     A.branch_id,
            //     B.no_of_holidays,
            //     B.total_hours_worked,
            //     B.normal_ot_hours,
            //     B.total_present_days,
            //     C.al_taken,
            //     D.other_leave
            // FROM 
            //     (SELECT 
            //         id AS employee_id, 
            //         first_name, 
            //         middle_name, 
            //         last_name, 
            //         emp_no, 
            //         emp_code, 
            //         ex_emp_no, 
            //         emp_type_id, 
            //         job_title,
            //         position_id, 
            //         department_id, 
            //         branch_id
            //      FROM 
            //         employee 
            //      WHERE 
            //         emp_type_id = @emp_type_id
            //     ) AS A
            // LEFT JOIN 
            //     (SELECT 
            //         X.employee_id, 
            //         SUM(CASE WHEN X.holiday = 1 THEN 1 ELSE 0 END) AS no_of_holidays,
            //         SUM(X.hours_worked) AS total_hours_worked, 
            //         SUM(X.ot_hours) AS normal_ot_hours, 
            //         SUM(CASE WHEN X.attendance = 'Present' THEN 1 ELSE 0 END) AS total_present_days
            //      FROM 
            //         daily_attendance_items AS X 
            //      JOIN 
            //         daily_attendance AS Y 
            //      ON 
            //         X.attendance_id = Y.id
            //      WHERE 
            //         Y.attendance_date BETWEEN @start_date AND @end_date
            //      GROUP BY 
            //         X.employee_id
            //     ) AS B 
            // ON 
            //     A.employee_id = B.employee_id 
            // LEFT JOIN 
            //     (SELECT 
            //         employee_id, 
            //         SUM(no_of_days_approved) AS al_taken 
            //      FROM 
            //         leave_applications 
            //      WHERE 
            //         is_approved = 1 
            //         AND leave_id = (SELECT id FROM leaves WHERE code = 'AL') 
            //         AND (leave_applied_from_date <= @end_date AND leave_applied_to_date >= @start_date)
            //      GROUP BY 
            //         employee_id
            //     ) AS C 
            // ON 
            //     A.employee_id = C.employee_id
            // LEFT JOIN 
            //     (SELECT 
            //         employee_id, 
            //         SUM(no_of_days_approved) AS other_leave 
            //      FROM 
            //         leave_applications 
            //      WHERE 
            //         is_approved = 1 
            //         AND leave_id != (SELECT id FROM leaves WHERE code = 'AL') 
            //         AND (leave_applied_from_date <= @end_date AND leave_applied_to_date >= @start_date)
            //      GROUP BY 
            //         employee_id
            //     ) AS D 
            // ON 
            //     A.employee_id = D.employee_id;
            //                 `);

            const result = await request.execute('dbo.GetEmployeeMonthlyAttendance');
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching employee list by type: ${error.message}`);
        }
    }

}

module.exports = MonthlyAttendanceItems;
