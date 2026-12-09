const getConnection = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');
const Vehicles = require('./Vehicles');

class MaintenanceCarriedOut {

    static tablename = "maintenance_carriedout";


    /**
     * Retrieve all maintenance carried out records
     */
    // static async getAll() {
    //     try {
    //         const pool = await getConnection(req);
    //         const result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
    //         return result.recordset;
    //     } catch (error) {
    //         throw new Error(`Error fetching all maintenance carried out records: ${error.message}`);
    //     }
    // }

    static async getAll(status = 'All', req) {
        try {
          let query = `SELECT * FROM ${this.tablename} WHERE 1=1`
          if(status != 'All')
          {
            query += ` AND status = @status`
          }
            const pool = await getConnection(req);
            const result = await pool.request()
            .input("status", sql.NVarChar, status)
            .query(query);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all job cards: ${error.message}`);
        }
    }


    static async getOpenExcludePIndent(req) {
        try {
       
          let query = `SELECT * FROM ${this.tablename} WHERE status ='Open' AND id NOT IN (SELECT  DISTINCT  B.base_id 
            FROM  purchase_indents AS A left join purchase_indents_items AS B ON A.id=B.indent_id WHERE A.purchase_type = 'Maintenance Carriedout' )`;
           
            const pool = await getConnection(req);
            const result = await pool.request()
           // .input("status", sql.NVarChar, status)
            .query(query);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all job cards: ${error.message}`);
        }
    }

    /**
     * Retrieve a specific record by ID
     * @param {number} id - The ID of the maintenance carried out record
     */
    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool
                .request()
                .input("id", sql.Int, id)
                .query(`SELECT [id]
      ,[carriedout_no]
      ,[location_id]
      ,[type_id]
      ,FORMAT(document_date, 'yyyy-MM-dd') as [document_date]
      ,[vehicle_id]
      ,[status]
      ,[description]
      ,[mplan_id]
      ,[technician_id]
      ,[current_reading]
      ,[checklist_id]
      ,[freq_in_kmhr]
      ,[freq_type]
      ,[frequency]
      ,[prepared_by]
      ,[approved_by]
      ,[grand_total]
      ,[approved_status]
      ,[material_issue_id]
      ,[branch_id]
      ,[remarks] FROM ${this.tablename} WHERE id = @id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching maintenance carried out record by ID: ${error.message}`);
        }
    }

    /**
     * Retrieve the most recently added record
     */
    static async getLastItem(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool
                .request()
                .query(`SELECT TOP 1 * FROM ${this.tablename} ORDER BY created_at DESC`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching the last maintenance carried out record: ${error.message}`);
        }
    }



    /**
     * Insert or update a maintenance carried out record
     * @param {Object} data - The maintenance carried out record data
     * @param {number} userId - The ID of the user performing the action
     */
    static async insertOrUpdate(data, userId, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool
                .request()
                .input("id", sql.Int, data.id || null)
                .input("carriedout_no", sql.NVarChar, data.carriedout_no.toString() || null)
                .input("location_id", sql.Int, data.location_id || null)
                .input("type_id", sql.Int, data.type_id || null)
                .input("document_date", sql.Date, data.document_date || null)
                .input("vehicle_id", sql.Int, data.vehicle_id || null)
                .input("status", sql.NVarChar, data.status || null)
                .input("description", sql.NVarChar, data.description || null)
                .input("mplan_id", sql.Int, data.mplan_id || null)
                .input("technician_id", sql.Int, data.technician_id || null)
                .input("current_reading", sql.Int, data.current_reading || null)
                .input("checklist_id", sql.Int, data.checklist_id || null)
                .input('freq_in_kmhr', sql.NVarChar(50), data.freq_in_kmhr || null)
                .input('freq_type', sql.NVarChar(50), data.freq_type || null)
                .input("frequency", sql.NVarChar, data.frequency || null)
                .input("prepared_by", sql.Int, data.prepared_by || null)
                .input("approved_by", sql.Int, data.approved_by || null)
                .input("grand_total", sql.Float, data.grand_total || null)
                .input("remarks", sql.Text, data.remarks || null)
                .input("approved_status", sql.NVarChar, data.approved_status || null)
                .input('branch_id', sql.Int, data.branch_id || null)
                .input("created_by", sql.Int, data.id ? null : userId)
                .input("created_at", sql.DateTime, data.id ? null : new Date())
                .input("updated_by", sql.Int, data.id ? userId : null)
                .input("updated_at", sql.DateTime, data.id ? new Date() : null)
                .query(`
          MERGE ${this.tablename} AS target
          USING (SELECT @id AS id) AS source
          ON target.id = source.id
          WHEN MATCHED THEN
            UPDATE SET
              carriedout_no = @carriedout_no,
              location_id = @location_id,
              type_id = @type_id,
              document_date = @document_date,
              vehicle_id = @vehicle_id,
              status = @status,
              description = @description,
              mplan_id = @mplan_id,
              technician_id = @technician_id,
              current_reading = @current_reading,
              checklist_id = @checklist_id,
               freq_in_kmhr = @freq_in_kmhr,
                freq_type = @freq_type,
              frequency = @frequency,
               prepared_by = @prepared_by,
              approved_by = @approved_by,
              grand_total = @grand_total,
              remarks = @remarks,
              branch_id = @branch_id,
              approved_status = @approved_status,
              updated_by = @updated_by,
              updated_at = @updated_at
          WHEN NOT MATCHED THEN
            INSERT (
              carriedout_no, location_id, type_id, document_date, vehicle_id, status, description,
              mplan_id, technician_id, current_reading, checklist_id, freq_in_kmhr, freq_type, frequency, prepared_by, approved_by, grand_total,
              remarks, approved_status, created_by, created_at, branch_id
            )
            VALUES (
              @carriedout_no, @location_id, @type_id, @document_date, @vehicle_id, @status, @description,
              @mplan_id, @technician_id, @current_reading, @checklist_id, @freq_in_kmhr, @freq_type, @frequency, @prepared_by, @approved_by, @grand_total,
              @remarks, @approved_status, @created_by, @created_at, @branch_id
            );
             SELECT SCOPE_IDENTITY() AS id
        `);


            // Check if result has the id
            if (result.recordset && result.recordset.length > 0) {
                return result.recordset[0].id; // Return the ID
            } else {
                throw new Error('No ID returned from query.');
            }
        } catch (error) {
            throw new Error(`Error inserting or updating maintenance carried out record: ${error.message}`);
        }
    }

    // Get records with filters (pagination and search)
    static async getAllSearch(dataFilter, req) {
        try {
            const pool = await getConnection(req);
            let query = `SELECT * FROM ${this.tablename} WHERE (document_date BETWEEN @startDate AND @endDate)`;
            let countQuery = `SELECT COUNT(*) AS totalRecords FROM ${this.tablename} WHERE (document_date BETWEEN @startDate AND @endDate)`;
            let request = pool.request();

            if (dataFilter.search) {
                query += ` AND carriedout_no = @carriedout_no`;
                countQuery += ` AND carriedout_no = @carriedout_no`;
                request.input("carriedout_no", sql.NVarChar, dataFilter.search);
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

            // Execute the count query to get the total number of records
            const countResult = await request.query(countQuery);
            const totalRecords = countResult.recordset[0].totalRecords;
            const totalPages = Math.ceil(totalRecords / perPage);

            // Execute the main query to get the paginated result set
            const result = await request.query(query);
            const recordset = result.recordset;
            console.log("query:", recordset)
            return {
                records: recordset,
                totalPages: totalPages,
                totalRecords: totalRecords,
                currentPage: currentPage,
                perPage: perPage
            };
        } catch (error) {
            throw new Error(`Error fetching paginated WorkInProgress records: ${error.message}`);
        }
    }


    static async getFleetHistoryReport(dataFilter, req) {

        try {
            console.log("dataFilter:", dataFilter);
            const pool = await getConnection(req);


            let query = `SELECT * FROM ${this.tablename} WHERE (document_date BETWEEN @startDate AND @endDate)`;
            let countQuery = `SELECT COUNT(*) AS totalRecords FROM ${this.tablename} WHERE (document_date BETWEEN @startDate AND @endDate)`;
            let request = pool.request();

            // Apply carriedout_no filter only if it's provided
            if (dataFilter.search !== null && dataFilter.search !== undefined && dataFilter.search !== '') {
                query += ` AND carriedout_no = @carriedout_no`;
                countQuery += ` AND carriedout_no = @carriedout_no`;
                request.input("carriedout_no", sql.Int, dataFilter.search);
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
            console.error('Error retrieving material orders:', err);
            throw new Error('Error retrieving material orders');
        }
    }


    static async getSearchDocumentNo(document_no, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('document_no', sql.Int, document_no)
                .query(`SELECT  [id]
                        ,[carriedout_no]
                        ,[location_id]
                        ,[type_id]
                        ,FORMAT(document_date, 'yyyy-MM-dd') as [document_date]
                        ,[vehicle_id]
                        ,[status]
                        ,[description]
                        ,[mplan_id]
                        ,[technician_id]
                        ,[current_reading]
                        ,[checklist_id]
                        ,[frequency]
                        ,[grand_total]
                        ,[approved_status]
                        ,[material_issue_id]
                        ,[branch_id]
                        ,[remarks] FROM ${this.tablename} WHERE carriedout_no = @document_no`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching ${this.tablename}: ${error.message}`);
        }
    }

    static async checkLastCarriedOut(type_id, vehicle_id, req){
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('type_id', sql.Int, type_id)
                .input('vehicle_id', sql.Int, vehicle_id)
                .query(`SELECT  [id]
                        ,[carriedout_no]
                        ,[location_id]
                        ,[type_id]
                        ,FORMAT(document_date, 'yyyy-MM-dd') as [document_date]
                        ,[vehicle_id]
                        ,[status]
                        ,[description]
                        ,[mplan_id]
                        ,[technician_id]
                        ,[current_reading]
                        ,[checklist_id]
                        ,[frequency]
                        ,[grand_total]
                        ,[approved_status]
                        ,[material_issue_id]
                        ,[branch_id]
                        ,[remarks] FROM ${this.tablename} WHERE type_id = @type_id AND vehicle_id = @vehicle_id ORDER BY id DESC`);
                    
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching ${this.tablename}: ${error.message}`);
        }
    }

    static async updateMaterialIssueNo(mCareeidout_id, material_issue_id, req) {
        try {
          const pool = await getConnection(req);
          const result = await pool.request()
            .input('mCareeidout_id', sql.Int, mCareeidout_id)
            .input('material_issue_id', sql.Int, material_issue_id)
            .query(`
              UPDATE ${this.tablename} SET
                material_issue_id = @material_issue_id
              WHERE id = @mCareeidout_id
            `);
    
          return result.rowsAffected[0];
        } catch (err) {
          console.error('Error updating  mCareeidout_id:', err);
          throw new Error('Error updating mCareeidout_id');
        }
      }

      static async updateParentStatus(id, status, userId, req) {
        try {
          const pool = await getConnection(req);
          await pool.request()
            .input('id', sql.Int, id)
            .input('status', sql.NVarChar, status)
            .input('updated_by', sql.Int, userId)
    
            .query(`UPDATE ${this.tablename} SET
              status = @status,  
             updated_by = @updated_by
           WHERE id = @id`);
           console.log(`UPDATE ${this.tablename} SET
            status = ${status},  
           updated_by = ${userId}
         WHERE id = ${id}`)
           const mcarried = await this.getById(id);
            console.log(`mcarried`, mcarried)
           if(mcarried)
           {
            await Vehicles.updateStatus(mcarried.vehicle_id, 3, userId );
           }
        } catch (error) {
          throw new Error(`Error updating ${this.tablename}: ${error.message}`);
        }
      }
}

module.exports = MaintenanceCarriedOut;
