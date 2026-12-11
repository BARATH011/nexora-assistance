const getConnection = require('../server');
const sql = require('mssql');

class LeaveApplication {
    static tablename = 'leave_applications';

    // Get all LeaveApplication records
    static async getAll( req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching LeaveApplication records: ${error.message}`);
        }
    }

    // Get a LeaveApplication record by id
    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT [id]
      ,[application_no]
      ,[employee_id]
      ,[status]
      ,[pay_period_id]
      ,[designation]
      ,[nationality]
      , FORMAT(document_date, 'yyyy-MM-dd') as [document_date]
      , FORMAT(doj, 'yyyy-MM-dd') as [doj]
      , FORMAT(doj_after_leave, 'yyyy-MM-dd') as [doj_after_leave]
      , FORMAT(proposed_date, 'yyyy-MM-dd') as [proposed_date]
      , FORMAT(last_leave_from_date, 'yyyy-MM-dd') as [last_leave_from_date]
      , FORMAT(last_leave_to_date, 'yyyy-MM-dd') as [last_leave_to_date]
      , FORMAT(leave_applied_from_date, 'yyyy-MM-dd') as [leave_applied_from_date]
      , FORMAT(leave_applied_to_date, 'yyyy-MM-dd') as [leave_applied_to_date]
      ,[leave_id]
      ,[no_of_days_leave_req]
      ,[balance_leave]
      ,[no_of_lop_days]
      ,[ticket_booking]
      ,[bp_project_id]
      ,[sector]
      ,[prepared_by]
      ,[proposed_balance]
      ,[remarks]
      ,[recommended_by]
      ,[no_of_days_approved]
     ,FORMAT(leave_recommend_from, 'yyyy-MM-dd') as [leave_recommend_from]
      ,FORMAT(rejoin_date, 'yyyy-MM-dd') as [rejoin_date]
      ,FORMAT(leave_recommend_to, 'yyyy-MM-dd') as [leave_recommend_to]
      ,[earned_leave_due]
      ,[no_of_days_recommend]
      ,[settlement_for]
      ,[approval1]
      ,[lop_days]
      ,[approval2]
      ,[approval3]
      ,[is_approved] FROM ${this.tablename} WHERE id = @id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching LeaveApplication record: ${error.message}`);
        }
    }
    // Get the most recent LeaveApplication record
    static async getLastItem(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`
        SELECT TOP 1 * FROM ${this.tablename}
        ORDER BY id DESC
      `);
            return result.recordset[0]; // Returns the last (most recent) item if it exists
        } catch (error) {
            throw new Error(`Error fetching last LeaveApplication record: ${error.message}`);
        }
    }
    // Create a new LeaveApplication record
    static async create(data, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('application_no', sql.NVarChar, data.application_no.toString())
                .input('employee_id', sql.Int, data.employee_id || null)
                .input('status', sql.NVarChar, data.status || null)
                .input('pay_period_id', sql.Int, data.pay_period_id || null)
                .input('designation', sql.NVarChar, data.designation || null)
                .input('nationality', sql.NVarChar, data.nationality || null)
                .input('document_date', sql.Date, data.document_date || null)
                .input('doj', sql.Date, data.doj || null)
                .input('doj_after_leave', sql.Date, data.doj_after_leave || null)
                .input('proposed_date', sql.Date, data.proposed_date || null)
                .input('last_leave_from_date', sql.Date, data.last_leave_from_date || null)
                .input('last_leave_to_date', sql.Date, data.last_leave_to_date || null)
                .input('leave_applied_from_date', sql.Date, data.leave_applied_from_date || null)
                .input('leave_applied_to_date', sql.Date, data.leave_applied_to_date || null)
                .input('leave_id', sql.Int, data.leave_id || null)
                .input('no_of_days_leave_req', sql.Float, data.no_of_days_leave_req || null)
                .input('balance_leave', sql.Float, data.balance_leave || null)
                .input('no_of_lop_days', sql.Float, data.no_of_lop_days || null)
                .input('ticket_booking', sql.NVarChar, data.ticket_booking || null)
                .input('bp_project_id', sql.Int, data.bp_project_id || null)
                .input('sector', sql.NVarChar, data.sector || null)
                .input('prepared_by', sql.Int, data.prepared_by || null)
                .input('proposed_balance', sql.Float, data.proposed_balance || null)
                .input('remarks', sql.Text, data.remarks || null)
                .input('recommended_by', sql.Int, data.recommended_by || null)
                .input('no_of_days_approved', sql.Float, data.no_of_days_approved || null)
                .input('leave_recommend_from', sql.Date, data.leave_recommend_from || null)
                .input('rejoin_date', sql.Date, data.rejoin_date || null)
                .input('leave_recommend_to', sql.Date, data.leave_recommend_to || null)
                .input('earned_leave_due', sql.Float, data.earned_leave_due || null)
                .input('no_of_days_recommend', sql.Float, data.no_of_days_recommend || null)
                .input('settlement_for', sql.NVarChar, data.settlement_for || null)
                .input('approval1', sql.Int, data.approval1 || null)
                .input('lop_days', sql.Float, data.lop_days || null)
                .input('approval2', sql.Int, data.approval2 || null)
                .input('approval3', sql.Int, data.approval3 || null)
                .input('is_approved', sql.Bit, data.is_approved || null)
                .input('created_by', sql.Int, data.created_by)
                .input('created_at', sql.DateTime, new Date())
                .query(`
          INSERT INTO ${this.tablename} (application_no, employee_id, status, pay_period_id, designation, nationality, document_date, doj, doj_after_leave, proposed_date, last_leave_from_date, last_leave_to_date, leave_applied_from_date, leave_applied_to_date, leave_id, no_of_days_leave_req, balance_leave, no_of_lop_days, ticket_booking, bp_project_id, sector, prepared_by, proposed_balance, remarks, recommended_by, no_of_days_approved, leave_recommend_from, rejoin_date, leave_recommend_to, earned_leave_due, no_of_days_recommend, settlement_for, approval1, lop_days, approval2, approval3, is_approved, created_by, created_at)
          VALUES (@application_no, @employee_id, @status, @pay_period_id, @designation, @nationality, @document_date, @doj, @doj_after_leave, @proposed_date, @last_leave_from_date, @last_leave_to_date, @leave_applied_from_date, @leave_applied_to_date, @leave_id, @no_of_days_leave_req, @balance_leave, @no_of_lop_days, @ticket_booking, @bp_project_id, @sector, @prepared_by, @proposed_balance, @remarks, @recommended_by, @no_of_days_approved, @leave_recommend_from, @rejoin_date, @leave_recommend_to, @earned_leave_due, @no_of_days_recommend, @settlement_for, @approval1, @lop_days, @approval2, @approval3, @is_approved, @created_by, @created_at);
          SELECT SCOPE_IDENTITY() AS id
        `);
            return result.recordset[0].id;
        } catch (error) {
            throw new Error(`Error creating LeaveApplication record: ${error.message}`);
        }
    }

    // Update a LeaveApplication record by id
    static async update(id, data, req) {
        try {
            const pool = await getConnection(req);
            await pool.request()
                .input('id', sql.Int, id)
                .input('application_no', sql.NVarChar, data.application_no.toString())
                .input('employee_id', sql.Int, data.employee_id || null)
                .input('status', sql.NVarChar, data.status || null)
                .input('pay_period_id', sql.Int, data.pay_period_id || null)
                .input('designation', sql.NVarChar, data.designation || null)
                .input('nationality', sql.NVarChar, data.nationality || null)
                .input('document_date', sql.Date, data.document_date || null)
                .input('doj', sql.Date, data.doj || null)
                .input('doj_after_leave', sql.Date, data.doj_after_leave || null)
                .input('proposed_date', sql.Date, data.proposed_date || null)
                .input('last_leave_from_date', sql.Date, data.last_leave_from_date || null)
                .input('last_leave_to_date', sql.Date, data.last_leave_to_date || null)
                .input('leave_applied_from_date', sql.Date, data.leave_applied_from_date || null)
                .input('leave_applied_to_date', sql.Date, data.leave_applied_to_date || null)
                .input('leave_id', sql.Int, data.leave_id || null)
                .input('no_of_days_leave_req', sql.Float, data.no_of_days_leave_req || null)
                .input('balance_leave', sql.Float, data.balance_leave || null)
                .input('no_of_lop_days', sql.Float, data.no_of_lop_days || null)
                .input('ticket_booking', sql.NVarChar, data.ticket_booking || null)
                .input('bp_project_id', sql.Int, data.bp_project_id || null)
                .input('sector', sql.NVarChar, data.sector || null)
                .input('prepared_by', sql.Int, data.prepared_by || null)
                .input('proposed_balance', sql.Float, data.proposed_balance || null)
                .input('remarks', sql.Text, data.remarks || null)
                .input('recommended_by', sql.Int, data.recommended_by || null)
                .input('no_of_days_approved', sql.Float, data.no_of_days_approved || null)
                .input('leave_recommend_from', sql.Date, data.leave_recommend_from || null)
                .input('rejoin_date', sql.Date, data.rejoin_date || null)
                .input('leave_recommend_to', sql.Date, data.leave_recommend_to || null)
                .input('earned_leave_due', sql.Float, data.earned_leave_due || null)
                .input('no_of_days_recommend', sql.Float, data.no_of_days_recommend || null)
                .input('settlement_for', sql.NVarChar, data.settlement_for || null)
                .input('approval1', sql.Int, data.approval1 || null)
                .input('lop_days', sql.Float, data.lop_days || null)
                .input('approval2', sql.Int, data.approval2 || null)
                .input('approval3', sql.Int, data.approval3 || null)
                .input('is_approved', sql.Bit, data.is_approved || null)
                .input('updated_by', sql.Int, data.updated_by)
                .input('updated_at', sql.DateTime, new Date())
                .query(`
          UPDATE ${this.tablename}
          SET 
          employee_id = @employee_id,
            status = @status,
            pay_period_id = @pay_period_id,
            designation = @designation,
            nationality = @nationality,
            document_date = @document_date,
            doj = @doj,
            doj_after_leave = @doj_after_leave,
            proposed_date = @proposed_date,
            last_leave_from_date = @last_leave_from_date,
            last_leave_to_date = @last_leave_to_date,
            leave_applied_from_date = @leave_applied_from_date,
            leave_applied_to_date = @leave_applied_to_date,
            leave_id = @leave_id,
            no_of_days_leave_req = @no_of_days_leave_req,
            balance_leave = @balance_leave,
            no_of_lop_days = @no_of_lop_days,
            ticket_booking = @ticket_booking,
            bp_project_id = @bp_project_id,
            sector = @sector,
            prepared_by = @prepared_by,
            proposed_balance = @proposed_balance,
            remarks = @remarks,
            recommended_by = @recommended_by,
            no_of_days_approved = @no_of_days_approved,
            leave_recommend_from = @leave_recommend_from,
            rejoin_date = @rejoin_date,
            leave_recommend_to = @leave_recommend_to,
            earned_leave_due = @earned_leave_due,
            no_of_days_recommend = @no_of_days_recommend,
            settlement_for = @settlement_for,
            approval1 = @approval1,
            lop_days = @lop_days,
            approval2 = @approval2,
            approval3 = @approval3,
            is_approved = @is_approved,
            updated_by = @updated_by, 
            updated_at = @updated_at
          WHERE id = @id
        `);
        } catch (error) {
            throw new Error(`Error updating LeaveApplication record: ${error.message}`);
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
                query += ` AND application_no = @application_no`;
                countQuery += ` AND application_no = @application_no`;
                request.input("application_no", sql.Int, dataFilter.search);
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
            console.error('Error retrieving leave application:', err);
            throw new Error('Error retrieving leave application');
        }
    }

    // Delete a LeaveApplication record by id
    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            await pool.request()
                .input('id', sql.Int, id)
                .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
        } catch (error) {
            throw new Error(`Error deleting LeaveApplication record: ${error.message}`);
        }
    }

      // Get a LeaveApplication record by id
      static async getByEmpid(employee_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('employee_id', sql.Int, employee_id)
                .query(`SELECT [id]
      ,[application_no]
      ,[employee_id]
      ,[status]
      ,[pay_period_id]
      ,[designation]
      ,[nationality]
      , FORMAT(document_date, 'yyyy-MM-dd') as [document_date]
      , FORMAT(doj, 'yyyy-MM-dd') as [doj]
      , FORMAT(doj_after_leave, 'yyyy-MM-dd') as [doj_after_leave]
      , FORMAT(proposed_date, 'yyyy-MM-dd') as [proposed_date]
      , FORMAT(last_leave_from_date, 'yyyy-MM-dd') as [last_leave_from_date]
      , FORMAT(last_leave_to_date, 'yyyy-MM-dd') as [last_leave_to_date]
      , FORMAT(leave_applied_from_date, 'yyyy-MM-dd') as [leave_applied_from_date]
      , FORMAT(leave_applied_to_date, 'yyyy-MM-dd') as [leave_applied_to_date]
      ,[leave_id]
      ,[no_of_days_leave_req]
      ,[balance_leave]
      ,[no_of_lop_days]
      ,[ticket_booking]
      ,[bp_project_id]
      ,[sector]
      ,[prepared_by]
      ,[proposed_balance]
      ,[remarks]
      ,[recommended_by]
      ,[no_of_days_approved]
      ,FORMAT(leave_recommend_from, 'yyyy-MM-dd') as [leave_recommend_from]
      ,FORMAT(rejoin_date, 'yyyy-MM-dd') as [rejoin_date]
      ,FORMAT(leave_recommend_to, 'yyyy-MM-dd') as [leave_recommend_to]
      ,[earned_leave_due]
      ,[no_of_days_recommend]
      ,[settlement_for]
      ,[approval1]
      ,[lop_days]
      ,[approval2]
      ,[approval3]
      ,[is_approved] FROM ${this.tablename} WHERE employee_id = @employee_id`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching LeaveApplication record: ${error.message}`);
        }
    }

     // Get a LeaveApplication record by id
     static async getLastLeaveDetailsByEmpid(employee_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('employee_id', sql.Int, employee_id)
                .query(`SELECT [id]
      ,[application_no]
      ,[employee_id]
        
      , FORMAT(leave_applied_from_date, 'yyyy-MM-dd') as [last_leave_from_date]
      , FORMAT(leave_applied_to_date, 'yyyy-MM-dd') as [last_leave_to_date]
      
      ,[is_approved] FROM ${this.tablename} WHERE employee_id = @employee_id ORDER BY leave_applied_from_date DESC`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching LeaveApplication record: ${error.message}`);
        }
    }

     // Get a LeaveApplication record by particular date wise all employee approved leave
    static async getLeaveDetailsByDate(attendance_date, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('attendance_date', sql.Date, attendance_date)
                .query(`SELECT A.id, A.application_no, A.employee_id        
                        ,FORMAT(A.leave_applied_from_date, 'yyyy-MM-dd') as leave_applied_from_date
                        ,FORMAT(A.leave_applied_to_date, 'yyyy-MM-dd') as leave_applied_to_date
                        ,A.is_approved, B.code as leave_code, B.name as leave_name 
                        FROM ${this.tablename} AS A 
                        LEFT JOIN leaves AS B ON A.leave_id = B.id 
                        WHERE (A.leave_applied_from_date <= @attendance_date and @attendance_date <= A.leave_applied_to_date)  
                        AND A.is_approved = 1  ORDER BY  employee_id DESC`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching LeaveApplication record: ${error.message}`);
        }
    }
}

module.exports = LeaveApplication;
