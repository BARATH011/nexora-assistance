const sql = require('mssql');
const getConnection = require('../server');

class LeaveRejoin {
    static tablename = 'leave_rejoin';

    // Get all LeaveRejoin records
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching LeaveRejoin records: ${error.message}`);
        }
    }

    // Get a LeaveRejoin record by id
    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT [id]
      ,[rejoin_no]
      ,[employee_id]
      ,FORMAT(document_date, 'yyyy-MM-dd') as [document_date]
      ,[manger_id]
      ,[leave_app_id]
      ,[bp_project_id]
      ,FORMAT(leave_start_date, 'yyyy-MM-dd') as [leave_start_date]
      ,FORMAT(leave_end_date, 'yyyy-MM-dd') as [leave_end_date]
      ,[no_of_days_approved]
      ,[report_location_id]
      ,FORMAT(report_date, 'yyyy-MM-dd') as [report_date]
      ,FORMAT(rejoin_date, 'yyyy-MM-dd') as [rejoin_date]
      ,[no_of_days_availed]
      ,[no_of_days_exceeded]
      ,[air_ticket_deduction]
      ,[approval1]
      ,[approval2]
      ,[approval3]
      ,[other_info]
      ,[status] FROM ${this.tablename} WHERE id = @id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching LeaveRejoin record by ID: ${error.message}`);
        }
    }

    // Get the last LeaveRejoin record
    static async getLastItem(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`
                SELECT TOP 1 * FROM ${this.tablename} ORDER BY id DESC
            `);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching last LeaveRejoin record: ${error.message}`);
        }
    }

    // Create a new LeaveRejoin record
    static async create(data, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('rejoin_no', sql.NVarChar, data.rejoin_no.toString())
                .input('employee_id', sql.Int, data.employee_id || null)
                .input('document_date', sql.Date, data.document_date || null)
                .input('manger_id', sql.Int, data.manger_id || null)
                .input('leave_app_id', sql.Int, data.leave_app_id || null)
                .input('bp_project_id', sql.Int, data.bp_project_id || null)
                .input('leave_start_date', sql.Date, data.leave_start_date || null)
                .input('leave_end_date', sql.Date, data.leave_end_date || null)
                .input('no_of_days_approved', sql.Float, data.no_of_days_approved || null)
                .input('report_location_id', sql.Int, data.report_location_id || null)
                .input('report_date', sql.Date, data.report_date || null)
                .input('rejoin_date', sql.Date, data.rejoin_date || null)
                .input('no_of_days_availed', sql.Float, data.no_of_days_availed || null)
                .input('no_of_days_exceeded', sql.Float, data.no_of_days_exceeded || null)
                .input('air_ticket_deduction', sql.NVarChar, data.air_ticket_deduction || null)
                .input('approval1', sql.Int, data.approval1 || null)
                .input('approval2', sql.Int, data.approval2 || null)
                .input('approval3', sql.Int, data.approval3 || null)
                .input('other_info', sql.Text, data.other_info || null)
                .input('status', sql.NVarChar, data.status || null)
                .input('created_by', sql.Int, data.created_by)
                .input('created_at', sql.DateTime, new Date())
                .query(`
                    INSERT INTO ${this.tablename} (rejoin_no, employee_id, document_date, manger_id, leave_app_id, bp_project_id, leave_start_date, leave_end_date, no_of_days_approved, report_location_id, report_date, rejoin_date, no_of_days_availed, no_of_days_exceeded, air_ticket_deduction, approval1, approval2, approval3, other_info, status, created_by, created_at)
                    VALUES (@rejoin_no, @employee_id, @document_date, @manger_id, @leave_app_id, @bp_project_id, @leave_start_date, @leave_end_date, @no_of_days_approved, @report_location_id, @report_date, @rejoin_date, @no_of_days_availed, @no_of_days_exceeded, @air_ticket_deduction, @approval1, @approval2, @approval3, @other_info, @status, @created_by, @created_at);
                    SELECT SCOPE_IDENTITY() AS id
                `);
            return result.recordset[0].id;
        } catch (error) {
            throw new Error(`Error creating LeaveRejoin record: ${error.message}`);
        }
    }

    // Update a LeaveRejoin record by id
    static async update(id, data, req) {
        try {
            const pool = await getConnection(req);
            await pool.request()
                .input('id', sql.Int, id)
                .input('rejoin_no', sql.NVarChar, data.rejoin_no.toString())
                .input('employee_id', sql.Int, data.employee_id || null)
                .input('document_date', sql.Date, data.document_date || null)
                .input('manger_id', sql.Int, data.manger_id || null)
                .input('leave_app_id', sql.Int, data.leave_app_id || null)
                .input('bp_project_id', sql.Int, data.bp_project_id || null)
                .input('leave_start_date', sql.Date, data.leave_start_date || null)
                .input('leave_end_date', sql.Date, data.leave_end_date || null)
                .input('no_of_days_approved', sql.Float, data.no_of_days_approved || null)
                .input('report_location_id', sql.Int, data.report_location_id || null)
                .input('report_date', sql.Date, data.report_date || null)
                .input('rejoin_date', sql.Date, data.rejoin_date || null)
                .input('no_of_days_availed', sql.Float, data.no_of_days_availed || null)
                .input('no_of_days_exceeded', sql.Float, data.no_of_days_exceeded || null)
                .input('air_ticket_deduction', sql.NVarChar, data.air_ticket_deduction || null)
                .input('approval1', sql.Int, data.approval1 || null)
                .input('approval2', sql.Int, data.approval2 || null)
                .input('approval3', sql.Int, data.approval3 || null)
                .input('other_info', sql.Text, data.other_info || null)
                .input('status', sql.NVarChar, data.status || null)
                .input('updated_by', sql.Int, data.updated_by)
                .input('updated_at', sql.DateTime, new Date())
                .query(`
                    UPDATE ${this.tablename}
                    SET rejoin_no = @rejoin_no, employee_id = @employee_id, document_date = @document_date, manger_id = @manger_id, leave_app_id = @leave_app_id, bp_project_id = @bp_project_id, leave_start_date = @leave_start_date, leave_end_date = @leave_end_date, no_of_days_approved = @no_of_days_approved, report_location_id = @report_location_id, report_date = @report_date, rejoin_date = @rejoin_date, no_of_days_availed = @no_of_days_availed, no_of_days_exceeded = @no_of_days_exceeded, air_ticket_deduction = @air_ticket_deduction, approval1 = @approval1, approval2 = @approval2, approval3 = @approval3, other_info = @other_info, status = @status, updated_by = @updated_by, updated_at = @updated_at
                    WHERE id = @id
                `);
        } catch (error) {
            throw new Error(`Error updating LeaveRejoin record: ${error.message}`);
        }
    }

    // Delete a LeaveRejoin record by id
    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            await pool.request()
                .input('id', sql.Int, id)
                .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
        } catch (error) {
            throw new Error(`Error deleting LeaveRejoin record: ${error.message}`);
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
                query += ` AND rejoin_no = @rejoin_no`;
                countQuery += ` AND rejoin_no = @rejoin_no`;
                request.input("rejoin_no", sql.Int, dataFilter.search);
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

module.exports = LeaveRejoin;
