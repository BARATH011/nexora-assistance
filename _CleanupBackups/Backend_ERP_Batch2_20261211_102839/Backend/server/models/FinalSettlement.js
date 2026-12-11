const sql = require('mssql');
const getConnection = require('../server');

class PayrollProcess {
    static tablename = 'final_settlement';

    // Get all monthly attendance records
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`SELECT * FROM ${this.tablename}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all PayrollProcess records: ${error.message}`);
        }
    }

    // Get a single record by ID
    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT  [id]
                        ,[emp_type_id]
                        ,[process_no]
                        ,[pay_period_id]
                        ,FORMAT(document_date, 'yyyy-MM-dd') as [document_date]
                        ,[year]
                        ,[status]
                        ,FORMAT(from_date, 'yyyy-MM-dd') as [from_date]
                        ,FORMAT(to_date, 'yyyy-MM-dd') as [to_date]
                        ,[pay_period_month]
                        ,[remarks]
                        ,[is_active]
                        FROM ${this.tablename} WHERE id = @id`);
                
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching PayrollProcess record by ID: ${error.message}`);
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
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('emp_type_id', sql.Int, data.emp_type_id)
                .input('process_no', sql.NVarChar, String(data.process_no || null))
                .input('pay_period_id', sql.Int, data.pay_period_id || null)
                .input('document_date', sql.Date, data.document_date || null)
                .input('year', sql.Int, data.year || null)
                .input('status', sql.NVarChar, data.status || null)
                .input('from_date', sql.Date, data.from_date || null)
                .input('to_date', sql.Date, data.to_date || null)
                .input('pay_period_month', sql.NVarChar, data.pay_period_month || null)
                .input('remarks', sql.Text, data.remarks || null)
                .input('is_active', sql.TinyInt, data.is_active || 1)
                .input('created_by', sql.Int, data.created_by)
                .input('created_at', sql.DateTime, new Date())
                .query(`
                    INSERT INTO ${this.tablename} 
                    (emp_type_id, process_no, pay_period_id, document_date, year, status, from_date, to_date, pay_period_month, remarks, is_active, created_by, created_at) 
                    VALUES (@emp_type_id, @process_no, @pay_period_id, @document_date, @year, @status, @from_date, @to_date, @pay_period_month, @remarks, @is_active, @created_by, @created_at);
                    SELECT SCOPE_IDENTITY() AS id;
                `);
            return result.recordset[0].id;
        } catch (error) {
            throw new Error(`Error creating PayrollProcess record: ${error.message}`);
        }
    }

    // Update a record
    static async update(id, data, req) {
        try {
            const pool = await getConnection(req);
            await pool.request()
                .input('id', sql.Int, id)
                .input('emp_type_id', sql.Int, data.emp_type_id || null)
                .input('process_no', sql.NVarChar, data.process_no.toString() || null)
                .input('pay_period_id', sql.Int, data.pay_period_id || null)
                .input('document_date', sql.Date, data.document_date || null)
                .input('year', sql.Int, data.year || null)
                .input('status', sql.NVarChar, data.status || null)
                .input('from_date', sql.Date, data.from_date || null)
                .input('to_date', sql.Date, data.to_date || null)
                .input('pay_period_month', sql.NVarChar, data.pay_period_month || null)
                .input('remarks', sql.Text, data.remarks || null)
                .input('is_active', sql.TinyInt, data.is_active || 1)
                .input('updated_by', sql.Int, data.updated_by)
                .input('updated_at', sql.DateTime, new Date())
                .query(`
                    UPDATE ${this.tablename}
                    SET emp_type_id = @emp_type_id, process_no = @process_no, pay_period_id = @pay_period_id, document_date = @document_date,
                        year = @year, status = @status, from_date = @from_date, to_date = @to_date, pay_period_month = @pay_period_month,
                        remarks = @remarks, is_active = @is_active, updated_by = @updated_by, updated_at = @updated_at
                    WHERE id = @id
                `);
        } catch (error) {
            throw new Error(`Error updating PayrollProcess record: ${error.message}`);
        }
    }

    // Delete a record
    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            await pool.request()
                .input('id', sql.Int, id)
                .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
        } catch (error) {
            throw new Error(`Error deleting PayrollProcess record: ${error.message}`);
        }
    }

    // Get the last created record
    static async getLastItem(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`SELECT TOP 1 * FROM ${this.tablename} ORDER BY created_at DESC`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching the last PayrollProcess record: ${error.message}`);
        }
    }

    // Search records with filters
    static async getAllSearch(dataFilter, req) {
        try {
            console.log("dataFilter:", dataFilter);
            const pool = await getConnection(req);
            let query = `SELECT * FROM ${this.tablename} WHERE (document_date BETWEEN @startDate AND @endDate)`;
            let countQuery = `SELECT COUNT(*) AS totalRecords FROM ${this.tablename} WHERE (document_date BETWEEN @startDate AND @endDate)`;
            let request = pool.request();

            // Apply transfer_no filter only if it's provided
            if (dataFilter.search !== null && dataFilter.search !== undefined && dataFilter.search !== '') {
                query += ` AND process_no = @process_no`;
                countQuery += ` AND process_no = @process_no`;
                request.input("process_no", sql.NVarChar, dataFilter.search);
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

    static async getBankTransferReport(dataFilter, req) {
        try {
            console.log("dataFilter:", dataFilter);
            const pool = await getConnection(req);
            let query = `SELECT A.*, B.emp_no, CONCAT(B.first_name, ' ', B.last_name) as emp_name, B.emp_code, B.bank_id, B.bank_account_no, B.bank_branch, C.bank_name FROM vw_payroll_process AS A LEFT JOIN employee as B ON A.employee_id = B.id LEFT JOIN banks AS C ON B.bank_id=C.id WHERE A.pay_period_id = @pay_period_id`;
            let countQuery = `SELECT COUNT(*) AS totalRecords FROM vw_payroll_process AS A LEFT JOIN employee as B ON A.employee_id = B.id WHERE A.pay_period_id = @pay_period_id`;
            let request = pool.request();

            // Apply transfer_no filter only if it's provided
            // if (dataFilter.search !== null && dataFilter.search !== undefined && dataFilter.search !== '') {
            //     query += ` AND process_no = @process_no`;
            //     countQuery += ` AND process_no = @process_no`;
            //     request.input("process_no", sql.NVarChar, dataFilter.search);
            // }

            // // Apply status filter only if it's not 'All'
            // if (dataFilter.status !== 'All') {
            //     query += ` AND status = @status`;
            //     countQuery += ` AND status = @status`;
            //     request.input("status", sql.NVarChar, dataFilter.status);
            // }
            request.input("pay_period_id", sql.Int, dataFilter.search);
            // Add date range filter
            // request
            //     .input("startDate", sql.Date, dataFilter.startDate)
            //     .input("endDate", sql.Date, dataFilter.endDate);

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

    static async getFirstLastNextPrevDocumentNo(document_id, req) {
        try {
          const pool = await getConnection(req);
          const result = await pool.request()
            .input('document_id', sql.Int, document_id)
            .query(` WITH ranked_invoices AS (
                      SELECT 
                          id,
                          process_no as document_no,
                          ROW_NUMBER() OVER (ORDER BY id) AS row_num
                      FROM ${this.tablename} 
                  ),
                  first_invoice AS (
                      SELECT TOP 1 
                          id AS first_id,
                          process_no AS first_document_no
                      FROM ${this.tablename}
                      ORDER BY id ASC
                  ),
                  last_invoice AS (
                      SELECT TOP 1 
                          id AS last_id,
                          process_no AS last_document_no
                      FROM ${this.tablename}
                      ORDER BY id DESC
                  ),
                  document_format AS (
                      SELECT  
                          TOP 1 CONCAT(
                              prefix, 
                              CASE WHEN is_year = 1 THEN CONCAT(seperator, year) ELSE '' END, 
                              seperator, 
                              RIGHT(CONCAT(REPLICATE('0', no_of_character), next_no), no_of_character),
                              CASE WHEN suffix <> '' THEN CONCAT(seperator, suffix) ELSE '' END 
                          ) AS document_no 
                      FROM document_numbering 
                      WHERE document_id = 126 ORDER BY id DESC
                      UNION ALL
                      SELECT TOP 1 CAST((document_no +1) AS nvarchar) as document_no FROM ranked_invoices WHERE NOT EXISTS (
                            SELECT 1 FROM document_numbering WHERE document_id = 126 
                        ) ORDER BY id DESC
                  ),
                  -- Main query that handles empty results
                  final_result AS (
                      SELECT 
                          doc.id AS current_id,
                          doc.current_document_no,
                          doc.prev_id AS previous_id,
                          doc.previous_document_no,
                          doc.next_id,
                          doc.next_document_no,
                          first.first_id,
                          first.first_document_no,
                          last.last_id,
                          last.last_document_no,
                          df.document_no as next_new_document_no
                          
                      FROM first_invoice first
                      CROSS JOIN last_invoice last
                      CROSS JOIN document_format df
                      LEFT JOIN (
                          SELECT 
                              curr.id,
                              curr.document_no as current_document_no,
                              prev.id AS prev_id,
                              prev.document_no AS previous_document_no,
                              nxt.id AS next_id,
                              nxt.document_no AS next_document_no
                          FROM ranked_invoices curr 
                          LEFT JOIN ranked_invoices prev ON curr.row_num = prev.row_num + 1
                          LEFT JOIN ranked_invoices nxt ON curr.row_num = nxt.row_num - 1
                          WHERE curr.id = @document_id
                      ) AS doc ON 1=1
                  )
                  SELECT 
                      current_id,
                      current_document_no,
                      previous_id,
                      previous_document_no,
                      next_id,
                      next_document_no,
                      first_id,
                      first_document_no,
                      last_id,
                      last_document_no,
                      next_new_document_no
                      
                  FROM final_result`);
          return result.recordset[0];
        } catch (error) {
          throw new Error(`Error fetching ${this.tablename}: ${error.message}`);
        }
      }
    
}

module.exports = PayrollProcess;
