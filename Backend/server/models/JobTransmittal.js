const getConnection = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');

class JobTransmittal {
    static tablename = "job_transmittal";

    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT [id]
                        ,[jts_no]
                        ,[location_id]
                        ,[job_id]
                        ,[client_id]
                        ,[department_id]
                        ,[main_contractor_id]
                        ,[main_contact_person_id]
                        ,[consultant_id]
                        ,[consultant_contact_person]
                        ,[enquiry_no]
                        ,[estimate_id]
                        ,[estimate_no]
                        ,[estimate_value]
                        ,[proposal_ref]
                        ,[estimated_by]
                        ,[payment_terms_id]
                        ,FORMAT(document_date, 'yyyy-MM-dd') AS [document_date]
                        ,[project_manager_id]
                        ,[other_dept_involved]
                        ,[contract_ref]
                        ,[contract_value]
                        ,[status]
                        ,FORMAT(start_date, 'yyyy-MM-dd') AS [start_date]
                        ,FORMAT(end_date, 'yyyy-MM-dd') AS [end_date]
                        ,[contract_duration]
                        ,[finialized_by]
                        ,[planned_engineer_id]
                        ,[terms_conditions]
                        ,[scope_of_work]
                        ,[special_conditions]
                        ,[remarks]
                        ,[prepared_by]
                        ,[noted_by]
                        ,[approved_by]
                        ,[approved_by2]
                        ,[total_contract_value]
                        ,[total_estimate_value]
                        ,[approved_status]
                        ,[revision_id]
                        ,[sales_order_revision_id]
                        ,[is_active] FROM ${this.tablename}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all job transmittals: ${error.message}`);
        }
    }

    static async getApprovedJTS(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT [id]
                        ,[jts_no]
                        ,[location_id]
                        ,[job_id]
                        ,[client_id]
                        ,[department_id]
                        ,[main_contractor_id]
                        ,[main_contact_person_id]
                        ,[consultant_id]
                        ,[consultant_contact_person]
                        ,[enquiry_no]
                        ,[estimate_id]
                        ,[estimate_no]
                        ,[estimate_value]
                        ,[proposal_ref]
                        ,[estimated_by]
                        ,[payment_terms_id]
                        ,FORMAT(document_date, 'yyyy-MM-dd') AS [document_date]
                        ,[project_manager_id]
                        ,[other_dept_involved]
                        ,[contract_ref]
                        ,[contract_value]
                        ,[status]
                        ,FORMAT(start_date, 'yyyy-MM-dd') AS [start_date]
                        ,FORMAT(end_date, 'yyyy-MM-dd') AS [end_date]
                        ,[contract_duration]
                        ,[finialized_by]
                        ,[planned_engineer_id]
                        ,[terms_conditions]
                        ,[scope_of_work]
                        ,[special_conditions]
                        ,[remarks]
                        ,[prepared_by]
                        ,[noted_by]
                        ,[approved_by]
                        ,[approved_by2]
                        ,[total_contract_value]
                        ,[total_estimate_value]
                        ,[approved_status]
                        ,[sales_order_id]
                        ,[revision_id]
                        ,[sales_order_revision_id]
                        ,[is_active] FROM ${this.tablename} WHERE approved_status ='Yes' AND status ='Open' 
                        AND id NOT IN (SELECT DISTINCT jts_id FROM job_costing)`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all job transmittals: ${error.message}`);
        }
    }

    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool
                .request()
                .input("id", sql.Int, id)
                .query(`SELECT [id]
                        ,[jts_no]
                        ,[location_id]
                        ,[job_id]
                        ,[client_id]
                        ,[department_id]
                        ,[main_contractor_id]
                        ,[main_contact_person_id]
                        ,[consultant_id]
                        ,[consultant_contact_person]
                        ,[enquiry_no]
                        ,[estimate_id]
                        ,[estimate_no]
                        ,[estimate_value]
                        ,[proposal_ref]
                        ,[estimated_by]
                        ,[payment_terms_id]
                        ,FORMAT(document_date, 'yyyy-MM-dd') AS [document_date]
                        ,[project_manager_id]
                        ,[other_dept_involved]
                        ,[contract_ref]
                        ,[contract_value]
                        ,[status]
                        ,FORMAT(start_date, 'yyyy-MM-dd') AS [start_date]
                        ,FORMAT(end_date, 'yyyy-MM-dd') AS [end_date]
                        ,[contract_duration]
                        ,[finialized_by]
                        ,[planned_engineer_id]
                        ,[terms_conditions]
                        ,[scope_of_work]
                        ,[special_conditions]
                        ,[remarks]
                        ,[prepared_by]
                        ,[noted_by]
                        ,[approved_by]
                        ,[approved_by2]
                        ,[total_contract_value]
                        ,[total_estimate_value]
                        ,[is_active]
                        ,[approved_status]
                        ,[branch_id]
                        ,[sales_order_id]
                        ,[revision_id]
                        ,[sales_order_revision_id]
                        ,[created_by]
                        ,[created_at]
                        ,[updated_by]
                        ,[updated_at]
                        FROM ${this.tablename} WHERE id = @id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching job transmittal by ID: ${error.message}`);
        }
    }

    static async getLastItem(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT TOP 1 * FROM ${this.tablename} ORDER BY id DESC`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching last job card: ${error.message}`);
        }
    }

    static async getAllSearch(dataFilter, req) {
        try {
            const pool = await getConnection(req);
            let query = `SELECT * FROM ${this.tablename} WHERE (document_date BETWEEN @startDate AND @endDate)`;
            let countQuery = `SELECT COUNT(*) AS totalRecords FROM ${this.tablename} WHERE (document_date BETWEEN @startDate AND @endDate)`;
            let request = pool.request();

            if (dataFilter.search) {
                query += ` AND jts_no = @jts_no`;
                countQuery += ` AND jts_no = @jts_no`;
                request.input("jts_no", sql.NVarChar, dataFilter.search);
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
            throw new Error(`Error fetching paginated job transmittal records: ${error.message}`);
        }
    }

    static async insertOrUpdate(data, userId, req, transaction) {
        try {
            const pool = await getConnection(req);
            // const request = pool.request();
            let request = transaction ? new sql.Request(transaction) : pool.request();
            request
                .input("id", sql.Int, data.id || null)
                .input("jts_no", sql.NVarChar, data.jts_no.toString() || null)
                .input("location_id", sql.Int, data.location_id || null)
                .input("job_id", sql.Int, data.job_id || null)
                .input("client_id", sql.Int, data.client_id || null)
                .input("department_id", sql.Int, data.department_id || null)
                .input("main_contractor_id", sql.Int, data.main_contractor_id || null)
                .input("main_contact_person_id", sql.Int, data.main_contact_person_id || null)
                .input("consultant_id", sql.Int, data.consultant_id || null)
                .input("consultant_contact_person", sql.NVarChar, data.consultant_contact_person || null)
                .input("enquiry_no", sql.NVarChar, data.enquiry_no || null)
                .input("estimate_id", sql.Int, data.estimate_id || null)
                .input("estimate_no", sql.NVarChar, data.estimate_no || null)
                .input("estimate_value", sql.Float, data.estimate_value || null)
                .input("proposal_ref", sql.NVarChar, data.proposal_ref || null)
                .input("estimated_by", sql.Int, data.estimated_by || null)
                .input("payment_terms_id", sql.Int, data.payment_terms_id || null)
                .input("document_date", sql.Date, data.document_date || null)
                .input("project_manager_id", sql.Int, data.project_manager_id || null)
                .input("other_dept_involved", sql.NVarChar, data.other_dept_involved || null)

                .input("sales_order_id", sql.Int, data.sales_order_id || null)
                .input("contract_ref", sql.NVarChar, data.contract_ref || null)
                .input("contract_value", sql.Float, data.contract_value || null)
                .input("status", sql.NVarChar, data.status || null)
                .input("start_date", sql.Date, data.start_date || null)
                .input("end_date", sql.Date, data.end_date || null)
                .input("contract_duration", sql.Float, data.contract_duration || null)
                .input("finialized_by", sql.Int, data.finialized_by || null)
                .input("planned_engineer_id", sql.Int, data.planned_engineer_id || null)
                .input("terms_conditions", sql.Text, data.terms_conditions || null)
                .input("scope_of_work", sql.Text, data.scope_of_work || null)
                .input("special_conditions", sql.Text, data.special_conditions || null)
                .input("remarks", sql.Text, data.remarks || null)
                .input("prepared_by", sql.Int, data.prepared_by || null)
                .input("noted_by", sql.Int, data.noted_by || null)
                .input("approved_by", sql.Int, data.approved_by || null)
                .input("approved_by2", sql.Int, data.approved_by2 || null)
                .input("total_contract_value", sql.Float, data.total_contract_value || null)
                .input("total_estimate_value", sql.Float, data.total_estimate_value || null)
                .input("is_active", sql.TinyInt, data.is_active || null)
                .input("approved_status", sql.NVarChar, data.approved_status || null)
                .input('revision_id', sql.Int, data.revision_id || 0)
                .input('sales_order_revision_id', sql.NVarChar, data.sales_order_revision_id.join(', ') || null)

                .input("branch_id", sql.Int, data.branch_id || null)
                .input("created_by", sql.Int, data.id ? null : userId)
                .input("created_at", sql.DateTime, data.id ? null : new Date())
                .input("updated_by", sql.Int, data.id ? userId : null)
                .input("updated_at", sql.DateTime, data.id ? new Date() : null);

            const query = `
                MERGE INTO ${this.tablename} AS Target
                USING (SELECT @id AS id) AS Source
                ON Target.id = Source.id
                WHEN MATCHED THEN 
                  UPDATE SET
                    jts_no = @jts_no, location_id = @location_id, job_id = @job_id, client_id = @client_id,
                    department_id = @department_id, main_contractor_id = @main_contractor_id,
                    main_contact_person_id = @main_contact_person_id, consultant_id = @consultant_id,
                    consultant_contact_person = @consultant_contact_person, estimate_id = @estimate_id, enquiry_no = @enquiry_no, estimate_no = @estimate_no, estimate_value = @estimate_value,
                    proposal_ref = @proposal_ref, estimated_by = @estimated_by, payment_terms_id = @payment_terms_id,
                    document_date = @document_date, project_manager_id = @project_manager_id,
                    other_dept_involved = @other_dept_involved, contract_ref = @contract_ref,
                    contract_value = @contract_value, status = @status, start_date = @start_date,
                    end_date = @end_date, contract_duration = @contract_duration,
                    finialized_by = @finialized_by, planned_engineer_id = @planned_engineer_id, terms_conditions = @terms_conditions,
                    scope_of_work = @scope_of_work, special_conditions = @special_conditions,
                    remarks = @remarks, prepared_by = @prepared_by, noted_by = @noted_by,
                    approved_by = @approved_by, approved_by2 = @approved_by2, total_contract_value = @total_contract_value, total_estimate_value = @total_estimate_value,
                    updated_by = @updated_by, updated_at = GETDATE(), approved_status = @approved_status, branch_id = @branch_id, sales_order_id = @sales_order_id, revision_id = @revision_id,
                    sales_order_revision_id = @sales_order_revision_id
                WHEN NOT MATCHED THEN 
                  INSERT (jts_no, location_id, job_id, client_id, department_id, main_contractor_id,
                          main_contact_person_id, consultant_id, consultant_contact_person, estimate_id, enquiry_no, estimate_no, estimate_value,
                          proposal_ref, estimated_by, payment_terms_id, document_date, project_manager_id,
                          other_dept_involved, contract_ref, contract_value, status, start_date, end_date,
                          contract_duration, finialized_by, planned_engineer_id, terms_conditions, scope_of_work, special_conditions,
                          remarks, prepared_by, noted_by, approved_by, approved_by2, total_contract_value, total_estimate_value, is_active, approved_status, 
                          created_by, created_at, branch_id, sales_order_id, sales_order_revision_id)
                  VALUES (@jts_no, @location_id, @job_id, @client_id, @department_id, @main_contractor_id,
                          @main_contact_person_id, @consultant_id, @consultant_contact_person, @estimate_id, @enquiry_no, @estimate_no, @estimate_value,
                          @proposal_ref, @estimated_by, @payment_terms_id, @document_date, @project_manager_id,
                          @other_dept_involved, @contract_ref, @contract_value, @status, @start_date, @end_date,
                          @contract_duration, @finialized_by, @planned_engineer_id, @terms_conditions, @scope_of_work, @special_conditions,
                          @remarks, @prepared_by, @noted_by, @approved_by, @approved_by2,  @total_contract_value, @total_estimate_value, 1, @approved_status, 
                          @created_by, GETDATE(), @branch_id, @sales_order_id, @sales_order_revision_id);
 
                     SELECT SCOPE_IDENTITY() AS id;
                 
                                
            `;

            const result = await request.query(query);
            return data.id || result.recordset[0]?.id || null;
        } catch (error) {
            throw new Error(`Error inserting or updating job transmittal: ${error.message}`);
        }
    }

    static async delete(id, userId, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool
                .request()
                .input("id", sql.Int, id)
                .input("updated_by", sql.Int, userId)
                .input("updated_at", sql.DateTime, new Date())
                .query(`UPDATE ${this.tablename} SET is_active = 0, updated_by = @updated_by, updated_at = @updated_at WHERE id = @id`);
            return result.rowsAffected[0];
        } catch (error) {
            throw new Error(`Error deleting job transmittal: ${error.message}`);
        }
    }

    static async getSearchDocumentNo(document_no, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('document_no', sql.NVarChar, document_no)
                .query(`SELECT   [id]
                        ,[jts_no]
                        ,[location_id]
                        ,[job_id]
                        ,[client_id]
                        ,[department_id]
                        ,[main_contractor_id]
                        ,[main_contact_person_id]
                        ,[consultant_id]
                        ,[consultant_contact_person]
                        ,[enquiry_no]
                        ,[estimate_id]
                        ,[estimate_no]
                        ,[estimate_value]
                        ,[proposal_ref]
                        ,[estimated_by]
                        ,[payment_terms_id]
                        ,FORMAT(document_date, 'yyyy-MM-dd') AS [document_date]
                        ,[project_manager_id]
                        ,[other_dept_involved]
                        ,[contract_ref]
                        ,[contract_value]
                        ,[status]
                        ,FORMAT(start_date, 'yyyy-MM-dd') AS [start_date]
                        ,FORMAT(end_date, 'yyyy-MM-dd') AS [end_date]
                        ,[contract_duration]
                        ,[finialized_by]
                        ,[planned_engineer_id]
                        ,[terms_conditions]
                        ,[scope_of_work]
                        ,[special_conditions]
                        ,[remarks]
                        ,[prepared_by]
                        ,[noted_by]
                        ,[approved_by]
                        ,[approved_by2]
                        ,[total_contract_value]
                        ,[total_estimate_value]
                        ,[is_active]
                        ,[approved_status]
                        ,[revision_id]
                        ,[sales_order_revision_id]
                        ,[created_by]
                        ,[created_at]
                        ,[updated_by]
                        ,[updated_at] FROM ${this.tablename} WHERE jts_no = @document_no`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching ${this.tablename}: ${error.message}`);
        }
    }

    static async updateParentStatus(id, status, userId, req, transaction) {
        try {
            const pool = await getConnection(req);
            // await pool.request()
            let request = (transaction ? new sql.Request(transaction) : pool.request())
            // const result = await pool.request()
            const result = await request
                .input('id', sql.Int, id)
                .input('status', sql.NVarChar, status)
                .input('updated_by', sql.Int, userId)

                .query(`UPDATE ${this.tablename} SET
                        status = @status,  
                        updated_by = @updated_by
                    WHERE id = @id`);
        } catch (error) {
            throw new Error(`Error updating ${this.tablename}: ${error.message}`);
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
                      jts_no as document_no,
                      ROW_NUMBER() OVER (ORDER BY id) AS row_num
                  FROM ${this.tablename} 
              ),
              first_invoice AS (
                  SELECT TOP 1 
                      id AS first_id,
                      jts_no AS first_document_no
                  FROM ${this.tablename}
                  ORDER BY id ASC
              ),
              last_invoice AS (
                  SELECT TOP 1 
                      id AS last_id,
                      jts_no AS last_document_no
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
                  WHERE document_id = 2146 ORDER BY id DESC
                  UNION ALL
                  SELECT TOP 1 CAST((document_no +1) AS nvarchar) as document_no FROM ranked_invoices WHERE NOT EXISTS (
                        SELECT 1 FROM document_numbering WHERE document_id = 2146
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
            throw new Error(`Error fetching job transmittal sheet: ${error.message}`);
        }
    }


    static async updateParentApproveStatus(id, status, userId, approved_status, req, transaction) {
        try {
            const pool = await getConnection(req);
            let request = transaction ? new sql.Request(transaction) : pool.request();
            await request
                .input('id', sql.Int, id)
                .input('status', sql.NVarChar, status)
                .input('approved_status', sql.NVarChar, approved_status)
                .input('updated_by', sql.Int, userId)

                .query(`UPDATE ${this.tablename} SET
                        status = @status,  
                        approved_status = @approved_status,
                        approved_by = @updated_by,
                        updated_by = @updated_by
                    WHERE id = @id`);

        } catch (error) {
            throw new Error(`Error updating ${this.tablename}: ${error.message}`);
        }
    }

    static async updateRevisionId(id, revision_id, status, userId, req, transaction) {
        try {
            const pool = await getConnection(req);
            let request = transaction ? new sql.Request(transaction) : pool.request();
            await request
                .input('id', sql.Int, id)
                .input('revision_id', sql.Int, revision_id)
                .input('status', sql.NVarChar, status)
                .input('updated_by', sql.Int, userId)

                .query(`UPDATE ${this.tablename} SET
          revision_id = @revision_id,  
           status = @status,  
         updated_by = @updated_by
       WHERE id = @id`);

        } catch (error) {
            throw new Error(`Error updating ${this.tablename}: ${error.message}`);
        }
    }

}

module.exports = JobTransmittal;
