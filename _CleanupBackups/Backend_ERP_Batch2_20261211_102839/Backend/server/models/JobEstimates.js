const getConnection = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');

class JobEstimates {
    static tablename = "job_estimates";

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
                    ,[jobestimate_no]
                    ,FORMAT(document_date, 'yyyy-MM-dd') AS [document_date]
                    ,[customer_id]
                    ,[customer_name]
                    ,[contract_refno]
                    ,[project_manager_id]
                    ,[project_id]
                    ,[project_name]
                    ,[estimated_by]
                    ,[task]
                    ,[contract_value]
                    ,[duration]
                    ,[total_indirect_cost]
                    ,[total_direct_cost]
                    ,[total_cost]
                    ,[remarks]
                    ,[prepared_by]
                    ,[approved_by] FROM ${this.tablename} WHERE id = @id`);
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
            .input('document_no', sql.Int, document_no)
            .query(`SELECT     [id]
                      
                        ,[jobestimate_no]
                       
                        ,FORMAT(document_date, 'yyyy-MM-dd') AS [document_date]
                        ,[customer_id]
                        ,[customer_name]
                        ,[contract_refno]
                        ,[project_manager_id]
                        ,[project_id]
                        ,[project_name]
                        ,[estimated_by]
                        ,[task]
                        ,[contract_value]
                        ,[duration]
                        ,[total_indirect_cost]
                        ,[total_direct_cost]
                        ,[total_cost]
                        ,[remarks]
                        ,[prepared_by]
                        ,[approved_by]
                        
                         
                        ,[created_by]
                        ,[created_at]
                        ,[updated_by]
                        ,[updated_at] FROM ${this.tablename} WHERE jobestimate_no = @document_no`);
          return result.recordset[0];
        } catch (error) {
          throw new Error(`Error fetching ${this.tablename}: ${error.message}`);
        }
      }

    // Insert or Update a record
    static async insertOrUpdate(data, user_id, req) {
        try {
            const pool = await getConnection(req);

            const result = await pool.request()
                .input("id", sql.Int, data.id)
                 
                .input("jobestimate_no", sql.NVarChar(50), data.jobestimate_no.toString())
                
                .input("document_date", sql.Date, data.document_date)
                .input("customer_id", sql.Int, data.customer_id || null)
                .input("customer_name", sql.NVarChar(sql.MAX), data.customer_name || null)
                .input("contract_refno", sql.NVarChar(50), data.contract_refno || null)
                .input("project_manager_id", sql.Int, data.project_manager_id || null)
                .input("project_id", sql.Int, data.project_id || null)
                .input("project_name", sql.NVarChar(sql.MAX), data.project_name || null)
                .input("estimated_by", sql.Int, data.estimated_by || null)
                .input("task", sql.NVarChar(sql.MAX), data.task || null)
                .input("contract_value", sql.Float, data.contract_value || null)
                .input("duration", sql.Float, data.duration || null)
                .input("total_indirect_cost", sql.Float, data.total_indirect_cost || null)
                .input("total_direct_cost", sql.Float, data.total_direct_cost || null)
                .input("total_cost", sql.Float, data.total_cost || null)
                .input("remarks", sql.Text, data.remarks || null)
                .input("prepared_by", sql.Int, data.prepared_by || null)
                .input("approved_by", sql.Int, data.approved_by || null)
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
                            jobestimate_no = @jobestimate_no, document_date = @document_date,
                            customer_id = @customer_id, customer_name = @customer_name, contract_refno = @contract_refno,
                            project_manager_id = @project_manager_id, project_id = @project_id, project_name = @project_name,
                            estimated_by = @estimated_by, task = @task, contract_value = @contract_value, duration = @duration,
                            total_indirect_cost = @total_indirect_cost, total_direct_cost = @total_direct_cost,
                            total_cost = @total_cost, remarks = @remarks, prepared_by = @prepared_by,
                            approved_by = @approved_by, updated_by = @updated_by, updated_at = @updated_at
                    WHEN NOT MATCHED THEN
                        INSERT (
                            jobestimate_no, document_date, customer_id, customer_name, contract_refno,
                            project_manager_id, project_id, project_name, estimated_by, task, contract_value, 
                            duration, total_indirect_cost, total_direct_cost, total_cost, remarks, prepared_by, 
                            approved_by, created_by, created_at
                        ) VALUES (
                            @jobestimate_no, @document_date, @customer_id, @customer_name, @contract_refno,
                            @project_manager_id, @project_id, @project_name, @estimated_by, @task, @contract_value, 
                            @duration, @total_indirect_cost, @total_direct_cost, @total_cost, @remarks, @prepared_by, 
                            @approved_by, @created_by, @created_at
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
                query += ` AND jobestimate_no = @jobestimate_no`;
                countQuery += ` AND jobestimate_no = @jobestimate_no`;
                request.input("jobestimate_no", sql.NVarChar, dataFilter.search);
            }

            if (dataFilter.status !== 'All') {
                query += ` AND status = @status`;
                countQuery += ` AND status = @status`;
                request.input("status", sql.NVarChar, dataFilter.status);
            }

            request
                .input("startDate", sql.Date, dataFilter.startDate)
                .input("endDate", sql.Date, dataFilter.endDate);

            const perPage = dataFilter.perPage || 10;
            const currentPage = dataFilter.currentPage || 1;
            const offset = (currentPage - 1) * perPage;

            query += ` ORDER BY document_date OFFSET @offset ROWS FETCH NEXT @perPage ROWS ONLY`;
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
}

module.exports = JobEstimates;
