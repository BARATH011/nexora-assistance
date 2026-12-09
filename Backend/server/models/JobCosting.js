const getConnection = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');

class JobCosting {
    static tablename = "job_costing";

    // Get all records
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all job costing records: ${error.message}`);
        }
    }

    // Get record by ID
    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input("id", sql.Int, id)
                .query(`SELECT  [id]
                    ,[jts_id]
                    ,[jobcost_no]
                    ,FORMAT(jts_date, 'yyyy-MM-dd') AS [jts_date]
                    ,FORMAT(document_date, 'yyyy-MM-dd') AS [document_date]
                    ,[customer_id]
                    ,[customer_name]
                    ,[contract_refno]
                    ,[project_manager_id]
                    ,[project_id]
                    ,[project_name]
                    ,[proposal_by]
                    ,[task]
                    ,[contract_value]
                    ,[duration]
                    ,[total_indirect_cost]
                    ,[total_direct_cost]
                    ,[total_cost]
                    ,[remarks]
                    ,[approved_status]
                    ,[branch_id]
                    ,[prepared_by]
                    ,[approved_by],
                 (SELECT TOP 1 revision_no from revision_logs where record_id = job_costing.id ORDER BY id DESC) as revision_id 
                    FROM ${this.tablename} WHERE id = @id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching job costing record by ID: ${error.message}`);
        }
    }

    // Search by Document Number


    static async getSearchDocumentNo(document_no, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('document_no', sql.NVarChar, document_no)
                .query(`SELECT     [id]
                        ,[jts_id]
                        ,[jobcost_no]
                        ,FORMAT(jts_date, 'yyyy-MM-dd') AS [jts_date]
                        ,FORMAT(document_date, 'yyyy-MM-dd') AS [document_date]
                        ,[customer_id]
                        ,[customer_name]
                        ,[contract_refno]
                        ,[project_manager_id]
                        ,[project_id]
                        ,[project_name]
                        ,[proposal_by]
                        ,[task]
                        ,[contract_value]
                        ,[duration]
                        ,[total_indirect_cost]
                        ,[total_direct_cost]
                        ,[total_cost]
                        ,[remarks]
                        ,[prepared_by]
                        ,[approved_by]
                        ,[approved_status]
                        ,[branch_id]
                        ,[created_by]
                        ,[created_at]
                        ,[updated_by]
                        ,[updated_at] FROM ${this.tablename} WHERE jobcost_no = @document_no`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching ${this.tablename}: ${error.message}`);
        }
    }

    // Insert or Update a record
    static async insertOrUpdate(data, user_id, req, transaction) {
        try {
            const pool = await getConnection(req);
               const request = transaction ? new sql.Request(transaction) : pool.request();
            const result = await request
                .input("id", sql.Int, data.id)
                .input("jts_id", sql.Int, data.jts_id)
                .input("jobcost_no", sql.NVarChar(50), data.jobcost_no.toString())
                .input("jts_date", sql.Date, data.jts_date)
                .input("document_date", sql.Date, data.document_date)
                .input("customer_id", sql.Int, data.customer_id || null)
                .input("customer_name", sql.NVarChar(sql.MAX), data.customer_name || null)
                .input("contract_refno", sql.NVarChar(50), data.contract_refno ? String(data.contract_refno) : null)
                .input("project_manager_id", sql.Int, data.project_manager_id || null)
                .input("project_id", sql.Int, data.project_id || null)
                .input("project_name", sql.NVarChar(sql.MAX), data.project_name || null)
                .input("proposal_by", sql.Int, data.proposal_by || null)
                .input("task", sql.NVarChar(sql.MAX), data.task || null)
                .input("contract_value", sql.Float, data.contract_value || null)
                .input("duration", sql.Float, data.duration || null)
                .input("total_indirect_cost", sql.Float, data.total_indirect_cost || null)
                .input("total_direct_cost", sql.Float, data.total_direct_cost || null)
                .input("total_cost", sql.Float, data.total_cost || null)
                .input("remarks", sql.Text, data.remarks || null)
                .input("prepared_by", sql.Int, data.prepared_by || null)
                .input("approved_by", sql.Int, data.approved_by || null)
                .input("approved_status", sql.NVarChar, data.approved_status || null)
                .input("branch_id", sql.Int, data.branch_id || null)
                .input("created_by", sql.Int, user_id)
                .input("updated_by", sql.Int, user_id || null)
                .input("created_at", sql.DateTime, data.created_at || new Date())
                .input("updated_at", sql.DateTime, data.updated_at || new Date())
                .query(`
                    MERGE ${this.tablename} AS target
                    USING (SELECT @id AS id) AS source
                    ON target.id = source.id
                    WHEN MATCHED THEN
                        UPDATE SET 
                            jts_id = @jts_id, jobcost_no = @jobcost_no, jts_date = @jts_date, document_date = @document_date,
                            customer_id = @customer_id, customer_name = @customer_name, contract_refno = @contract_refno,
                            project_manager_id = @project_manager_id, project_id = @project_id, project_name = @project_name,
                            proposal_by = @proposal_by, task = @task, contract_value = @contract_value, duration = @duration,
                            total_indirect_cost = @total_indirect_cost, total_direct_cost = @total_direct_cost,
                            total_cost = @total_cost, remarks = @remarks, prepared_by = @prepared_by,
                            approved_by = @approved_by, updated_by = @updated_by, updated_at = @updated_at, approved_status = @approved_status, branch_id = @branch_id
                    WHEN NOT MATCHED THEN
                        INSERT (
                            jts_id, jobcost_no, jts_date, document_date, customer_id, customer_name, contract_refno,
                            project_manager_id, project_id, project_name, proposal_by, task, contract_value, 
                            duration, total_indirect_cost, total_direct_cost, total_cost, remarks, prepared_by, 
                            approved_by, created_by, created_at, branch_id, approved_status
                        ) VALUES (
                            @jts_id, @jobcost_no, @jts_date, @document_date, @customer_id, @customer_name, @contract_refno,
                            @project_manager_id, @project_id, @project_name, @proposal_by, @task, @contract_value, 
                            @duration, @total_indirect_cost, @total_direct_cost, @total_cost, @remarks, @prepared_by, 
                            @approved_by, @created_by, @created_at, @branch_id, @approved_status
                        );
                    SELECT SCOPE_IDENTITY() AS id;
                `);
            return data.id || result.recordset[0]?.id || null;
        } catch (error) {
            throw new Error(`Error inserting or updating job costing record: ${error.message}`);
        }
    }

    // Get all records with optional filters
    static async getAllSearch(dataFilter, req) {
        try {
            const pool = await getConnection(req);
            let query = `SELECT * FROM ${this.tablename} WHERE (document_date BETWEEN @startDate AND @endDate)`;
            let countQuery = `SELECT COUNT(*) AS totalRecords FROM ${this.tablename} WHERE (document_date BETWEEN @startDate AND @endDate)`;
            let request = pool.request();

            if (dataFilter.search) {
                query += ` AND jobcost_no = @jobcost_no`;
                countQuery += ` AND jobcost_no = @jobcost_no`;
                request.input("jobcost_no", sql.NVarChar, dataFilter.search);
            }

            if (dataFilter.status !== 'All') {
                query += ` AND status = @status`;
                countQuery += ` AND status = @status`;
                request.input("status", sql.NVarChar, dataFilter.status);
            }

            request
                .input("startDate", sql.Date, dataFilter.startDate)
                .input("endDate", sql.Date, dataFilter.endDate);

            const perPage = dataFilter.perPage || 50;
            const currentPage = dataFilter.currentPage || 1;
            const offset = (currentPage - 1) * perPage;

            query += ` ORDER BY id DESC OFFSET @offset ROWS FETCH NEXT @perPage ROWS ONLY`;
            request.input("offset", sql.Int, offset).input("perPage", sql.Int, perPage);

            const countResult = await request.query(countQuery);
            const totalRecords = countResult.recordset[0].totalRecords;
            const totalPages = Math.ceil(totalRecords / perPage);

            const result = await request.query(query);
            return {
                records: result.recordset,
                totalPages,
                totalRecords,
                currentPage,
                perPage
            };
        } catch (error) {
            throw new Error(`Error fetching paginated job costing records: ${error.message}`);
        }
    }

    // Get the last inserted item
    static async getLastItem(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`SELECT TOP 1 * FROM ${this.tablename} ORDER BY id DESC`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching the last job costing record: ${error.message}`);
        }
    }

    // Delete a record by ID
    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            await pool.request()
                .input("id", sql.Int, id)
                .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
            return { success: true };
        } catch (error) {
            throw new Error(`Error deleting job costing record: ${error.message}`);
        }
    }



    static async getJobCostingReport(dataFilter, req) {

        try {
            console.log("dataFilter:", dataFilter);
            const pool = await getConnection(req);


            let query = `SELECT A.* FROM ${this.tablename} AS A WHERE 1=1`;
            let countQuery = `SELECT COUNT(*) AS totalRecords FROM ${this.tablename} AS A  WHERE 1=1`;
            let request = pool.request();

            // Apply order_no filter only if it's provided
            if (dataFilter.search !== null && dataFilter.search !== undefined && dataFilter.search !== '') {
                query += ` AND A.project_id = @search`;
                countQuery += ` AND A.project_id = @search`;
                request.input("search", sql.NVarChar, dataFilter.search);
            }


            // Calculate the offset for pagination
            const perPage = dataFilter.perPage || 10; // Default items per page
            const currentPage = dataFilter.currentPage || 1; // Default to page 1
            const offset = (currentPage - 1) * perPage;

            // Add pagination to the query
            // query += ` ORDER BY order_date OFFSET @offset ROWS FETCH NEXT @perPage ROWS ONLY`;
            // request
            //   .input("offset", sql.Int, offset)
            //   .input("perPage", sql.Int, perPage);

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
            console.error('Error retrieving jobcard', err);
            throw new Error('Error retrieving jobcard');
        }
    }

    // Get record by ID
    static async getByProjectId(project_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input("project_id", sql.Int, project_id)
                .query(`SELECT  A.[id]
                    ,A.[jts_id]
                    ,A.[jobcost_no]
                    ,FORMAT(A.jts_date, 'yyyy-MM-dd') AS [jts_date]
                    ,FORMAT(A.document_date, 'yyyy-MM-dd') AS [document_date]
                    ,A.[customer_id]
                    ,A.[customer_name]
                    ,A.[contract_refno]
                    ,A.[project_manager_id]
                    ,A.[project_id]
                    ,A.[project_name]
                    ,A.[proposal_by]
                    ,A.[task]
                    ,A.[contract_value]
                    ,A.[duration]
                    ,A.[total_indirect_cost]
                    ,A.[total_direct_cost]
                    ,A.[total_cost]
                    ,A.[remarks]
                    ,A.[prepared_by]
                    ,A.[branch_id]
                    ,A.[approved_status]
                    ,A.[approved_by], B.code as project_code FROM ${this.tablename} AS A LEFT JOIN bp_project AS B ON A.project_id=B.id WHERE A.project_id = @project_id`);
            return result.recordset[0] || {};
        } catch (error) {
            throw new Error(`Error fetching job costing record by ID: ${error.message}`);
        }
    }

    static async getJobcostingRevisionId(document_id, revision_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input("document_id", sql.Int, document_id)
                .input("revision_id", sql.Int, revision_id)
                .query(`SELECT  [id]
                    ,[jts_id]
                    ,[jobcost_no]
                    ,FORMAT(jts_date, 'yyyy-MM-dd') AS [jts_date]
                    ,FORMAT(document_date, 'yyyy-MM-dd') AS [document_date]
                    ,[customer_id]
                    ,[customer_name]
                    ,[contract_refno]
                    ,[project_manager_id]
                    ,[project_id]
                    ,[project_name]
                    ,[proposal_by]
                    ,[task]
                    ,[contract_value]
                    ,[duration]
                    ,[total_indirect_cost]
                    ,[total_direct_cost]
                    ,[total_cost]
                    ,[remarks]
                    ,[approved_status]
                    ,[branch_id]
                    ,[prepared_by]
                    ,[approved_by] FROM ${this.tablename} WHERE id = @document_id AND revision_id = @revision_id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching job costing record by ID: ${error.message}`);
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
                      jobcost_no as document_no,
                      ROW_NUMBER() OVER (ORDER BY id) AS row_num
                  FROM ${this.tablename} 
              ),
              first_invoice AS (
                  SELECT TOP 1 
                      id AS first_id,
                      jobcost_no AS first_document_no
                  FROM ${this.tablename}
                  ORDER BY id ASC
              ),
              last_invoice AS (
                  SELECT TOP 1 
                      id AS last_id,
                      jobcost_no AS last_document_no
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
                  WHERE document_id = 2147 ORDER BY id DESC
                  UNION ALL
                  SELECT TOP 1 CAST((document_no +1) AS nvarchar) as document_no FROM ranked_invoices WHERE NOT EXISTS (
                        SELECT 1 FROM document_numbering WHERE document_id = 2147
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
            throw new Error(`Error fetching job costing: ${error.message}`);
        }
    }

}

module.exports = JobCosting;
