const getConnection = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');

class JobCostingDirect {
    static tablename = "job_costing_direct";

    // Get all records
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all job costing direct records: ${error.message}`);
        }
    }

    // Get record by ID
    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input("id", sql.Int, id)
                .query(`SELECT * FROM ${this.tablename} WHERE id = @id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching job costing direct record by ID: ${error.message}`);
        }
    }

    // Get records by Job Costing ID
    static async getByJobCostingId(jobcost_id, req) {
        try {
            const pool = await getConnection(req, req);
            const result = await pool.request()
                .input("jobcost_id", sql.Int, jobcost_id)
                .query(`SELECT A.*, B.cost_center as costcenter_code, B.name as costcenter_name FROM ${this.tablename} AS A LEFT JOIN cost_center as B ON A.costcenter_id = B.id WHERE A.jobcost_id = @jobcost_id`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching job costing direct records by Job Costing ID: ${error.message}`);
        }
    }

    // Insert or Update a single record
    static async insertOrUpdate(data, req) {
        try {
            const pool = await getConnection(req);

            const result = await pool.request()
                .input("id", sql.Int, data.id)
                .input("jobcost_id", sql.Int, data.jobcost_id)
                .input("costcenter_id", sql.Int, data.costcenter_id)
                .input("unit", sql.NVarChar(50), data.unit || null)
                .input("quantity", sql.Float, data.quantity || null)
                .input("unit_price", sql.Float, data.unit_price || null)
                .input("total_cost", sql.Float, data.total_cost || null)
                .input("remarks", sql.Text, data.remarks || null)
                .input("created_by", sql.Int, data.created_by)
                .input("updated_by", sql.Int, data.updated_by || null)
                .input("created_at", sql.DateTime, data.created_at || new Date())
                .input("updated_at", sql.DateTime, data.updated_at || new Date())
                .query(`
                    MERGE ${this.tablename} AS target
                    USING (SELECT @id AS id) AS source
                    ON target.id = source.id
                    WHEN MATCHED THEN
                        UPDATE SET 
                            jobcost_id = @jobcost_id, costcenter_id = @costcenter_id, unit = @unit, quantity = @quantity,
                            unit_price = @unit_price, total_cost = @total_cost, remarks = @remarks,
                            updated_by = @updated_by, updated_at = @updated_at
                    WHEN NOT MATCHED THEN
                        INSERT (
                            jobcost_id, costcenter_id, unit, quantity, unit_price, total_cost, remarks, 
                            created_by, created_at
                        ) VALUES (
                            @jobcost_id, @costcenter_id, @unit, @quantity, @unit_price, @total_cost, @remarks, 
                            @created_by, @created_at
                        )
                    OUTPUT INSERTED.id;
                `);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error inserting or updating job costing direct record: ${error.message}`);
        }
    }

    // Insert or Update multiple records
    static async insertOrUpdateMultiple(jobcost_id, dataArray, userId, req, transaction) {
        try {
            if (!Array.isArray(dataArray) || dataArray.length === 0) {
                throw new Error("Input data must be a non-empty array.");
            }

            const pool = await getConnection(req);
            // const transaction = new sql.Transaction(pool);

            // await transaction.begin();
           
            for (const data of dataArray) {
                if (data.costcenter_id != "" && data.costcenter_id != null) {
                   // await transaction.request()
                    let request = transaction ? new sql.Request(transaction) : pool.request();
                        await request.input("id", sql.Int, data.id)
                        .input("jobcost_id", sql.Int, jobcost_id)
                        .input("costcenter_id", sql.Int, data.costcenter_id)
                        .input("unit", sql.NVarChar(50), data.unit)
                        .input("quantity", sql.Float, data.quantity)
                        .input("unit_price", sql.Float, data.unit_price)
                        .input("total_cost", sql.Float, data.total_cost)
                        .input("revised_total_cost", sql.Float, data.revised_total_cost || data.total_cost)
                        
                        .input("remarks", sql.Text, data.remarks)
                        .input("created_by", sql.Int, userId)
                        .input("updated_by", sql.Int, userId || null)
                        .input("created_at", sql.DateTime, data.created_at || new Date())
                        .input("updated_at", sql.DateTime, data.updated_at || new Date())
                        .query(`
                        MERGE ${this.tablename} AS target
                        USING (SELECT @id AS id) AS source
                        ON target.id = source.id
                        WHEN MATCHED THEN
                            UPDATE SET 
                                jobcost_id = @jobcost_id, costcenter_id = @costcenter_id, unit = @unit, 
                                quantity = @quantity, unit_price = @unit_price, total_cost = @total_cost,  revised_total_cost = @revised_total_cost,
                                remarks = @remarks, updated_by = @updated_by, updated_at = @updated_at
                        WHEN NOT MATCHED THEN
                            INSERT (
                                jobcost_id, costcenter_id, unit, quantity, unit_price, total_cost, remarks, revised_total_cost,
                                created_by, created_at
                            ) VALUES (
                                @jobcost_id, @costcenter_id, @unit, @quantity, @unit_price, @total_cost, @remarks, @revised_total_cost,
                                @created_by, @created_at
                            );
                    `);
                }
            }
            //await transaction.commit();
            return { success: true, message: "All records processed successfully." };
        } catch (error) {
            throw new Error(`Error in insertOrUpdateMultiple: ${error.message}`);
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
            throw new Error(`Error deleting job costing direct record: ${error.message}`);
        }
    }

    static async getJobCostingReport(dataFilter, req) {
      
        try {
          console.log("dataFilter:", dataFilter);
          const pool = await getConnection(req);
         
           
          let query = `SELECT A.*, B.sort_code as group_code, B.cost_center as costcenter_code, B.name as costcenter_name,  0 as expanded,
        0 as showChildren FROM vw_job_costing_direct AS A LEFT JOIN cost_center as B ON A.costcenter_id = B.id WHERE 1=1`;
          let countQuery = `SELECT COUNT(*) AS totalRecords FROM  vw_job_costing_direct AS A LEFT JOIN cost_center as B ON A.costcenter_id = B.id   WHERE 1=1`;
          let request = pool.request();
      
          // Apply order_no filter only if it's provided
          if (dataFilter.search !== null && dataFilter.search !== undefined && dataFilter.search !== '') {
            query += ` AND A.project_id = @search`;
            countQuery += ` AND A.project_id = @search`;
            request.input("search", sql.Int, dataFilter.search);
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
        //   console.log("Constructed Query:", query);
        //   console.log("Count Query:", countQuery);
      
          // Execute the count query to get the total number of records
          const countResult = await request.query(countQuery);
          const totalRecords = countResult.recordset[0].totalRecords;
          const totalPages = Math.ceil(totalRecords / perPage);
      
          // Execute the main query to get the paginated result set
          const result = await request.query(query);
          const recordset = result.recordset;
          return recordset;
        //   return {
        //     records: recordset,
        //     totalPages: totalPages,
        //     totalRecords: totalRecords,
        //     currentPage: currentPage,
        //     perPage: perPage
        //   };
        } catch (err) {
          console.error('Error retrieving JobCostingDirect', err);
          throw new Error('Error retrieving JobCostingDirect');
        }
      }
}

module.exports = JobCostingDirect;
