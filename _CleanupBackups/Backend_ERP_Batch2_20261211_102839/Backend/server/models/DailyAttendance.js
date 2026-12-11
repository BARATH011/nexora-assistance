const sql = require('mssql');
const getConnection = require('../server');

class DailyAttendance {
    static tablename = 'daily_attendance';

    // Get all DailyAttendance records
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching DailyAttendance records: ${error.message}`);
        }
    }

    // Get a DailyAttendance record by id
    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT [id]
      ,FORMAT(attendance_date, 'yyyy-MM-dd') as [attendance_date]
      ,[attendance_no]
      ,[emp_type_id]
      ,FORMAT(document_date, 'yyyy-MM-dd') as [document_date]
      ,[location_id]
      ,[status]
      ,[pay_period_id]
      ,[bp_project_id]
      ,[remarks]
      ,[prepared_by]
      ,[approved_by]
      ,[approved_status]
      ,[is_active] FROM ${this.tablename} WHERE id = @id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching DailyAttendance record by ID: ${error.message}`);
        }
    }

    // Get the last DailyAttendance record
    static async getLastItem(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`
                SELECT TOP 1 * FROM ${this.tablename} ORDER BY id DESC
            `);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching last DailyAttendance record: ${error.message}`);
        }
    }



    static async exists(attendance_date, emp_type_id, id = null, req) {
        try {
            const pool = await getConnection(req);
            let query = `SELECT COUNT(*) AS count FROM ${this.tablename} WHERE (attendance_date = @attendance_date AND emp_type_id = @emp_type_id)`;
            if (id) {
                query += ` AND id != @id`; // Exclude current record in case of update
            }

            const result = await pool.request()
                .input('attendance_date', sql.Date, attendance_date)
                .input('emp_type_id', sql.Int, emp_type_id)
                .input('id', sql.Int, id || null)
                .query(query);

            // If count is greater than 0, a record exists
            return result.recordset[0].count > 0;
        } catch (error) {
            throw new Error(`Error checking if DailyAttendance record exists: ${error.message}`);
        }
    }


    static async create(data, req) {
        try {
            const recordExists = await this.exists(data.attendance_date, data.emp_type_id, null, req);
            if (recordExists) {
                // throw new Error(`Attendance record for date ${data.attendance_date} and employee type ${data.emp_type_id} already exists.`);
                throw new Error(`Attendance record already exists.`);
            }

            const pool = await getConnection(req);
            const result = await pool.request()
                .input('attendance_date', sql.Date, data.attendance_date || null)
                .input('attendance_no', sql.NVarChar, data.attendance_no.toString())
                .input('emp_type_id', sql.Int, data.emp_type_id || null)
                .input('document_date', sql.Date, data.document_date || null)
                .input('location_id', sql.Int, data.location_id || null)
                .input('status', sql.NVarChar, data.status || null)
                .input('pay_period_id', sql.Int, data.pay_period_id || null)
                .input('bp_project_id', sql.Int, data.bp_project_id || null)
                .input('remarks', sql.Text, data.remarks || null)
                .input('is_active', sql.TinyInt, data.is_active || 1)
                .input('created_by', sql.Int, data.created_by)
                .input('created_at', sql.DateTime, new Date())
                .input('prepared_by', sql.Int, data.prepared_by || null)
                .input('approved_by', sql.Int, data.approved_by || null)
                .input('approved_status', sql.NVarChar, data.approved_status || null)
                .query(`
                    INSERT INTO ${this.tablename} (attendance_date, attendance_no, emp_type_id, document_date, location_id, status, pay_period_id, bp_project_id, remarks, is_active, prepared_by, approved_by, approved_status, created_by, created_at)
                    VALUES (@attendance_date, @attendance_no, @emp_type_id, @document_date, @location_id, @status, @pay_period_id, @bp_project_id, @remarks, @is_active, @prepared_by, @approved_by, @approved_status, @created_by, @created_at);
                    SELECT SCOPE_IDENTITY() AS id
                `);
            return result.recordset[0].id;
        } catch (error) {
            throw new Error(`Error creating DailyAttendance record: ${error.message}`);
        }
    }

    // Update a DailyAttendance record by id
    static async update(id, data, req) {
        try {
            const recordExists = await this.exists(data.attendance_date, data.emp_type_id, id, req);
            if (recordExists) {
                throw new Error(`Attendance record already exists.`);
            }

            const pool = await getConnection(req);
            await pool.request()
                .input('id', sql.Int, id)
                .input('attendance_date', sql.Date, data.attendance_date || null)
                .input('attendance_no', sql.NVarChar, data.attendance_no.toString())
                .input('emp_type_id', sql.Int, data.emp_type_id || null)
                .input('document_date', sql.Date, data.document_date || null)
                .input('location_id', sql.Int, data.location_id || null)
                .input('status', sql.NVarChar, data.status || null)
                .input('pay_period_id', sql.Int, data.pay_period_id || null)
                .input('bp_project_id', sql.Int, data.bp_project_id || null)
                .input('remarks', sql.Text, data.remarks || null)
                .input('is_active', sql.TinyInt, data.is_active || 1)
                .input('updated_by', sql.Int, data.updated_by)
                .input('updated_at', sql.DateTime, new Date())
                .input('prepared_by', sql.Int, data.prepared_by || null)
                .input('approved_by', sql.Int, data.approved_by || null)
                .input('approved_status', sql.NVarChar, data.approved_status || null)
                .query(`
                    UPDATE ${this.tablename}
                    SET attendance_date = @attendance_date, 
                    attendance_no = @attendance_no, 
                    emp_type_id = @emp_type_id, 
                    document_date = @document_date, 
                    location_id = @location_id, 
                    status = @status, 
                    pay_period_id = @pay_period_id, 
                    bp_project_id = @bp_project_id, 
                    remarks = @remarks, 
                    is_active = @is_active, 
                    prepared_by = @prepared_by,
                    approved_by = @approved_by,
                    approved_status = @approved_status,
                    updated_by = @updated_by, 
                    updated_at = @updated_at
                    WHERE id = @id
                `);
        } catch (error) {
            throw new Error(`Error updating DailyAttendance record: ${error.message}`);
        }
    }

    // Delete a DailyAttendance record by id
    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            await pool.request()
                .input('id', sql.Int, id)
                .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
        } catch (error) {
            throw new Error(`Error deleting DailyAttendance record: ${error.message}`);
        }
    }

    static async getAllSearch(dataFilter, req) {
        try {
            console.log("dataFilter:", dataFilter);
            const pool = await getConnection(req);
            let query = `SELECT * FROM ${this.tablename} WHERE (document_date BETWEEN @startDate AND @endDate)`;
            let countQuery = `SELECT COUNT(*) AS totalRecords FROM ${this.tablename} WHERE (document_date BETWEEN @startDate AND @endDate)`;
            let request = pool.request();

            // Apply transfer_no filter only if it's provided
            if (dataFilter.search !== null && dataFilter.search !== undefined && dataFilter.search !== '') {
                query += ` AND attendance_no = @attendance_no`;
                countQuery += ` AND attendance_no = @attendance_no`;
                request.input("attendance_no", sql.NVarChar, dataFilter.search);
            }

            // Apply status filter only if it's not 'All'
            if (dataFilter.status !== 'All') {
                query += ` AND status = @status`;
                countQuery += ` AND status = @status`;
                request.input("status", sql.NVarChar, dataFilter.status);
            }

            // Add date range filter
            request
                .input("startDate", sql.Date, dataFilter.startDate)
                .input("endDate", sql.Date, dataFilter.endDate);

            // Calculate the offset for pagination
            const perPage = dataFilter.perPage || 10; // Default items per page
            const currentPage = dataFilter.currentPage || 1; // Default to page 1
            const offset = (currentPage - 1) * perPage;

            // Add pagination to the query
            query += ` ORDER BY document_date OFFSET @offset ROWS FETCH NEXT @perPage ROWS ONLY`;
            request
                .input("offset", sql.Int, offset)
                .input("perPage", sql.Int, perPage);

            // Print the constructed query
            console.log("Constructed Query:", query);
            console.log("Count Query:", countQuery);

            // Execute the count query to get the total number of records
            const countResult = await request.query(countQuery);
            const totalRecords = countResult.recordset[0].totalRecords;
            const totalPages = Math.ceil(totalRecords / perPage);

            // Execute the main query to get the paginated result set
            const result = await request.query(query);
            const recordset = result.recordset;

            return {
                records: recordset,
                totalPages: totalPages,
                totalRecords: totalRecords,
                currentPage: currentPage,
                perPage: perPage
            };
        } catch (err) {
            console.error('Error retrieving leave rejoin:', err);
            throw new Error('Error retrieving leave rejoin');
        }
    }
}

module.exports = DailyAttendance;
