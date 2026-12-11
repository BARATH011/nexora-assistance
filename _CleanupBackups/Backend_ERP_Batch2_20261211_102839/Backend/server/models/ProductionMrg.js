const getConnection = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');

class ProductionMrg {

    static tablename = 'production_mrg';
    // Create a new Production MRG record
    static async create(data, req) {
        try {
            const pool = await getConnection(req);
            const queryText = `
        INSERT INTO ${this.tablename} 
          (series_no, document_date, request_date, location_id, indent_type, department_id, dimension1, dimension2, 
           dimension3, dimension4, dimension5, return_against, status, wo_id, project_id, prepared_by, 
           party_id, party_name, ship_to, remarks, created_by, created_at)
        OUTPUT INSERTED.id
        VALUES 
          (@series_no, @document_date, @request_date, @location_id, @indent_type, @department_id, @dimension1, @dimension2, 
           @dimension3, @dimension4, @dimension5, @return_against, @status, @wo_id, @project_id, @prepared_by, 
           @party_id, @party_name, @ship_to, @remarks, @created_by, @created_at);
      `;

            const request = pool.request();
            request.input('series_no', sql.Int, data.series_no);
            request.input('document_date', sql.Date, data.document_date);
            request.input('request_date', sql.Date, data.request_date);
            request.input('location_id', sql.Int, data.location_id);
            request.input('indent_type', sql.NVarChar(50), data.indent_type);
            request.input('department_id', sql.Int, data.department_id);
            request.input('dimension1', sql.NVarChar(100), data.dimension1);
            request.input('dimension2', sql.NVarChar(100), data.dimension2);
            request.input('dimension3', sql.NVarChar(100), data.dimension3);
            request.input('dimension4', sql.NVarChar(100), data.dimension4);
            request.input('dimension5', sql.NVarChar(100), data.dimension5);
            request.input('return_against', sql.NVarChar(sql.MAX), data.return_against);
            request.input('status', sql.NVarChar(50), data.status);
            request.input('wo_id', sql.Int, data.wo_id);
            request.input('project_id', sql.Int, data.project_id);
            request.input('prepared_by', sql.Int, data.prepared_by);
            request.input('party_id', sql.Int, data.party_id);
            request.input('party_name', sql.NVarChar(sql.MAX), data.party_name);
            request.input('ship_to', sql.NVarChar(sql.MAX), data.ship_to);
            request.input('remarks', sql.Text, data.remarks);
            request.input('created_by', sql.Int, data.created_by);
            request.input('created_at', sql.DateTime, new Date());

            const result = await request.query(queryText);
            return result.recordset[0].id;
        } catch (error) {
            throw new Error(`Failed to create Production MRG: ${error.message}`);
        }
    }

    // Get a Production MRG by All
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const queryText = `
        SELECT * FROM ${this.tablename};
      `;
            const request = pool.request();


            const result = await request.query(queryText);
            return result.recordset;
        } catch (error) {
            throw new Error(`Failed to get Production MRG by ID: ${error.message}`);
        }
    }

    // Get a Production MRG by ID
    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const queryText = `
        SELECT  [id]
      ,[series_no]
      ,[indent_date]
      ,[location_id]
      ,[indent_type]
      ,[department_id]
      ,[dimension1]
      ,[dimension3]
      ,[dimension2]
      ,[dimension4]
      ,[dimension5]
      ,[return_against]
      ,[status]
      ,[wo_id]
      ,[project_id]
      ,[prepared_by]
      ,[party_id]
      ,[party_name]
      ,[ship_to]
      ,FORMAT(document_date, 'yyyy-MM-dd') as document_date
      ,FORMAT(request_date, 'yyyy-MM-dd') as request_date
      ,[remarks]
       
       FROM ${this.tablename} 
        WHERE id = @id;
      `;
            const request = pool.request();
            request.input('id', sql.Int, id);

            const result = await request.query(queryText);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Failed to get Production MRG by ID: ${error.message}`);
        }
    }

    // Update an existing Production MRG
    static async update(id, updateData, req) {
        try {
            const pool = await getConnection(req);
            const queryText = `
        UPDATE ${this.tablename}
        SET 
          series_no = @series_no, document_date = @document_date, request_date = @request_date, location_id = @location_id, 
          indent_type = @indent_type, department_id = @department_id, dimension1 = @dimension1, 
          dimension2 = @dimension2, dimension3 = @dimension3, dimension4 = @dimension4, 
          dimension5 = @dimension5, return_against = @return_against, status = @status, 
          wo_id = @wo_id, project_id = @project_id, prepared_by = @prepared_by, 
          party_id = @party_id, party_name = @party_name, ship_to = @ship_to, 
          remarks = @remarks, updated_by = @updated_by, updated_at = @updated_at
        WHERE id = @id;
      `;

            const request = pool.request();
            request.input('id', sql.Int, id);
            request.input('series_no', sql.Int, updateData.series_no);
            request.input('document_date', sql.Date, updateData.document_date);
            request.input('request_date', sql.Date, updateData.request_date);
            request.input('location_id', sql.Int, updateData.location_id);
            request.input('indent_type', sql.NVarChar(50), updateData.indent_type);
            request.input('department_id', sql.Int, updateData.department_id);
            request.input('dimension1', sql.NVarChar(100), updateData.dimension1);
            request.input('dimension2', sql.NVarChar(100), updateData.dimension2);
            request.input('dimension3', sql.NVarChar(100), updateData.dimension3);
            request.input('dimension4', sql.NVarChar(100), updateData.dimension4);
            request.input('dimension5', sql.NVarChar(100), updateData.dimension5);
            request.input('return_against', sql.NVarChar(sql.MAX), updateData.return_against);
            request.input('status', sql.NVarChar(50), updateData.status);
            request.input('wo_id', sql.Int, updateData.wo_id);
            request.input('project_id', sql.Int, updateData.project_id);
            request.input('prepared_by', sql.Int, updateData.prepared_by);
            request.input('party_id', sql.Int, updateData.party_id);
            request.input('party_name', sql.NVarChar(sql.MAX), updateData.party_name);
            request.input('ship_to', sql.NVarChar(sql.MAX), updateData.ship_to);
            request.input('remarks', sql.Text, updateData.remarks);
            request.input('updated_by', sql.Int, updateData.updated_by);
            request.input('updated_at', sql.DateTime, new Date());

            const result = await request.query(queryText);
            return result.rowsAffected[0] > 0;
        } catch (error) {
            throw new Error(`Failed to update Production MRG: ${error.message}`);
        }
    }

    // Delete a Production MRG by ID
    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            const queryText = `
        DELETE FROM ${this.tablename}
        WHERE id = @id;
      `;
            const request = pool.request();
            request.input('id', sql.Int, id);

            const result = await request.query(queryText);
            return result.rowsAffected[0] > 0;
        } catch (error) {
            throw new Error(`Failed to delete Production MRG: ${error.message}`);
        }
    }

    // Function to search Production MRG records with optional filters
    static async getAllSearch(dataFilter, req) {
        try {
            console.log("dataFilter:", dataFilter);
            const pool = await getConnection(req);

            let query = `SELECT A.*, B.wo_no FROM ${this.tablename} AS A 
            LEFT JOIN work_orders AS B ON A.wo_id = B.id WHERE (A.document_date BETWEEN @startDate AND @endDate)`;
            let countQuery = `SELECT COUNT(*) AS totalRecords FROM ${this.tablename} WHERE (document_date BETWEEN @startDate AND @endDate)`;
            let request = pool.request();

            // Apply indent_no filter if provided
            if (dataFilter.search !== null && dataFilter.search !== undefined && dataFilter.search !== '') {
                query += ` AND indent_no = @indent_no`;
                countQuery += ` AND indent_no = @indent_no`;
                request.input("indent_no", sql.NVarChar, dataFilter.search);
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

            // Calculate pagination
            const perPage = dataFilter.perPage || 10; // Default items per page
            const currentPage = dataFilter.currentPage || 1; // Default to page 1
            const offset = (currentPage - 1) * perPage;

            // Add pagination to the query
            query += ` ORDER BY A.id DESC OFFSET @offset ROWS FETCH NEXT @perPage ROWS ONLY`;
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
                perPage: perPage,
            };
        } catch (err) {
            console.error('Error retrieving production MRG:', err);
            throw new Error('Error retrieving production MRG');
        }
    }


    // Function to get the most recent (last) Production MRG item
    static async getLastItem(req) {
        try {
            const pool = await getConnection(req);
            const queryText = `
        SELECT TOP 1 * FROM ${this.tablename}
        ORDER BY id DESC;
      `;

            const result = await pool.request().query(queryText);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Failed to get the last Production MRG item: ${error.message}`);
        }
    }
};

module.exports = ProductionMrg;
