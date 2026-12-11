const sql = require('mssql');
const getConnection = require('../server');

class DailyAttendanceItems {
    static tablename = 'daily_attendance_items';

    // Get all DailyAttendanceItems records
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching DailyAttendanceItems records: ${error.message}`);
        }
    }

    // Get DailyAttendanceItems by attendance_id
    static async getByAttendId(attendance_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('attendance_id', sql.Int, attendance_id)
                .query(`SELECT A.*, B.emp_no, B.first_name, B.last_name, B.emp_code FROM ${this.tablename} AS A LEFT JOIN
                    employee as B ON A.employee_id = B.id WHERE A.attendance_id = @attendance_id`);
                    console.log(`SELECT A.*, B.emp_no, B.first_name, B.last_name, B.emp_code FROM ${this.tablename} AS A LEFT JOIN
                    employee as B ON A.employee_id = B.id WHERE A.attendance_id = ${attendance_id}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching DailyAttendanceItems by attendance_id: ${error.message}`);
        }
    }

    // Get a DailyAttendanceItem by id
    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT * FROM ${this.tablename} WHERE id = @id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching DailyAttendanceItem by ID: ${error.message}`);
        }
    }

    // Insert or update multiple DailyAttendanceItems
    static async insertOrUpdateMultiple(attendance_id, items, user_id, req) {
        try {
            const pool = await getConnection(req);
    
            // First, delete all existing records with the provided attendance_id
            await pool.request()
                .input('attendance_id', sql.Int, attendance_id)
                .query(`DELETE FROM ${this.tablename} WHERE attendance_id = @attendance_id`);
    
            // Prepare insert queries for the new records
            const queries = items.map((item) => {
                console.log("item.holiday:",item.holiday)
                return pool.request()
                    .input('attendance_id', sql.Int, attendance_id)
                    .input('employee_id', sql.Int, item.employee_id)
                    .input('holiday', sql.Bit, item.holiday || 0)
                    .input('attendance', sql.NVarChar, item.attendance || null)
                    .input('hours_worked', sql.Int, item.hours_worked || null)
                    .input('ot_hours', sql.Int, item.ot_hours || 0)
                    .input('bp_project_id', sql.Int, item.bp_project_id || null)
                    .input('remarks', sql.Text, item.remarks || null)
                    .input('is_active', sql.TinyInt, item.is_active || 1)
                    .input('created_by', sql.Int, user_id)
                    .input('created_at', sql.DateTime, new Date())
                    .query(`
                        INSERT INTO ${this.tablename} 
                        (attendance_id, employee_id, holiday, attendance, hours_worked, ot_hours, bp_project_id, remarks, is_active, created_by, created_at)
                        VALUES (@attendance_id, @employee_id, @holiday, @attendance, @hours_worked, @ot_hours, @bp_project_id, @remarks, @is_active, @created_by, GETDATE());
                    `);
            });
    
            // Execute all insert queries
            await Promise.all(queries);
            return { message: "Items successfully deleted and new items inserted." };
        } catch (error) {
            throw new Error(`Error inserting or updating DailyAttendanceItems: ${error.message}`);
        }
    }
    
    // static async insertOrUpdateMultiple(attendance_id, items, user_id, req) {
    //     try {
    //         const pool = await getConnection(req);

    //         const queries = items.map((item) => {
    //             return pool.request()
    //                 .input('id', sql.Int, item.id || null)
    //                 .input('attendance_id', sql.Int, attendance_id)
    //                 .input('employee_id', sql.Int, item.employee_id)
    //                 .input('holiday', sql.Int, item.holiday || 0)
    //                 .input('attendance', sql.NVarChar, item.attendance || null)
    //                 .input('hours_worked', sql.Int, item.hours_worked || 0)
    //                 .input('ot_hours', sql.Int, item.ot_hours || 0)
    //                 .input('bp_project_id', sql.Int, item.bp_project_id || null)
    //                 .input('remarks', sql.Text, item.remarks || null)
    //                 .input('is_active', sql.TinyInt, item.is_active || 1)
    //                 .input('created_by', sql.Int, user_id)
    //                 .input('created_at', sql.DateTime, new Date())
    //                 .input('updated_by', sql.Int, user_id|| null)
    //                 .input('updated_at', sql.DateTime, item.updated_at || null)
    //                 .query(`
    //                     MERGE ${this.tablename} AS target
    //                     USING (SELECT @id AS id) AS source
    //                     ON target.id = source.id
    //                     WHEN MATCHED THEN 
    //                         UPDATE SET 
    //                             attendance_id = @attendance_id,
    //                             employee_id = @employee_id,
    //                             holiday = @holiday,
    //                             attendance = @attendance,
    //                             hours_worked = @hours_worked,
    //                             ot_hours = @ot_hours,
    //                             bp_project_id = @bp_project_id,
    //                             remarks = @remarks,
    //                             is_active = @is_active,
    //                             updated_by = @updated_by,
    //                             updated_at = GETDATE()
    //                     WHEN NOT MATCHED THEN
    //                         INSERT (attendance_id, employee_id, holiday, attendance, hours_worked, ot_hours, bp_project_id, remarks, is_active, created_by, created_at)
    //                         VALUES (@attendance_id, @employee_id, @holiday, @attendance, @hours_worked, @ot_hours, @bp_project_id, @remarks, @is_active, @created_by, GETDATE());
    //                 `);
    //         });

    //         await Promise.all(queries);
    //         return { message: "Items successfully inserted or updated." };
    //     } catch (error) {
    //         throw new Error(`Error inserting or updating DailyAttendanceItems: ${error.message}`);
    //     }
    // }
}

module.exports = DailyAttendanceItems;
