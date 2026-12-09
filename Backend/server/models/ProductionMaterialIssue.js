const getConnection = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');

class ProductionMaterialIssue {
    static tablename = 'production_material_issue';
    // Create function for inserting a new record
    static async create(issueData, req) {
        try {
            const pool = await getConnection(req);
            const queryText = `
        INSERT INTO  ${this.tablename}  
          (issue_no, document_date, posting_date, location_id, from_location_id, to_location_id, type, return_against, from_warehouse_id,
           stores_status, status, issue_date, posting_type, receipt_status, to_warehouse_id, remarks, print_source, 
           issued_by, received_by, wo_id, material_received_by, created_by, created_at)
        OUTPUT INSERTED.id
        VALUES 
          (@issue_no, @document_date, @posting_date, @location_id, @from_location_id, @to_location_id, @type, @return_against, @from_warehouse_id,
           @stores_status, @status, @issue_date, @posting_type, @receipt_status, @to_warehouse_id, @remarks, @print_source, 
           @issued_by, @received_by, @wo_id, @material_received_by, @created_by, @created_at);
      `;

            const request = pool.request();
            request.input('issue_no', sql.NVarChar(50), issueData.issue_no.toString());
            request.input('document_date', sql.Date, issueData.document_date);
            request.input('posting_date', sql.Date, issueData.posting_date || null);
            request.input('location_id', sql.Int, issueData.location_id || null);
            request.input('from_location_id', sql.Int, issueData.from_location_id || null);
            request.input('to_location_id', sql.Int, issueData.to_location_id || null);
            request.input('type', sql.NVarChar(50), issueData.type || null);
            request.input('return_against', sql.NVarChar(sql.MAX), issueData.return_against || null);
            request.input('from_warehouse_id', sql.Int, issueData.from_warehouse_id || null);
            request.input('stores_status', sql.NVarChar(50), issueData.stores_status || null);
            request.input('status', sql.NVarChar(50), issueData.status);
            request.input('issue_date', sql.Date, issueData.issue_date || null);
            request.input('posting_type', sql.NVarChar(50), issueData.posting_type || null);
            request.input('receipt_status', sql.NVarChar(50), issueData.receipt_status || null);
            request.input('to_warehouse_id', sql.Int, issueData.to_warehouse_id || null);
            request.input('remarks', sql.Text, issueData.remarks || null);
            request.input('print_source', sql.NVarChar(sql.MAX), issueData.print_source || null);
            request.input('issued_by', sql.Int, issueData.issued_by || null);
            request.input('received_by', sql.Int, issueData.received_by || null);
            request.input('wo_id', sql.Int, issueData.wo_id || null);
            request.input('material_received_by', sql.Int, issueData.material_received_by || null);
            request.input('created_by', sql.Int, issueData.created_by);
            request.input('created_at', sql.DateTime, new Date());

            const result = await request.query(queryText);
            return result.recordset[0].id;
        } catch (error) {
            throw new Error(`Failed to insert Production Material Issue: ${error.message}`);
        }
    }

    // Get function for fetching a record by ID
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const queryText = `
        SELECT * FROM  ${this.tablename}  
        WHERE 1=1;
      `;
            const request = pool.request();

            const result = await request.query(queryText);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Failed to get Production Material Issue by All: ${error.message}`);
        }
    }

    // Get function for fetching a record by ID
    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const queryText = `
        SELECT  [id]
      ,[issue_no]
      ,FORMAT(document_date, 'yyyy-MM-dd') as [document_date]
      ,FORMAT(posting_date, 'yyyy-MM-dd') as [posting_date]
      ,[from_location_id]
      ,[to_location_id]
      ,[location_id]
      ,[type]
      ,[return_against]
      ,[from_warehouse_id]
      ,[stores_status]
      ,[status]
      ,FORMAT(issue_date, 'yyyy-MM-dd') as  [issue_date]
      ,[posting_type]
      ,[receipt_status]
      ,[to_warehouse_id]
      ,[remarks]
      ,[print_source]
      ,[issued_by]
      ,[received_by]
      ,[wo_id]
      ,[material_received_by] FROM  ${this.tablename}  
        WHERE id = @id;
      `;
            const request = pool.request();
            request.input('id', sql.Int, id);

            const result = await request.query(queryText);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Failed to get Production Material Issue by ID: ${error.message}`);
        }
    }

    // Update function for modifying an existing record
    static async update(id, updateData, req) {
        try {
            const pool = await getConnection(req);
            const queryText = `
        UPDATE  ${this.tablename} 
        SET 
          issue_no = @issue_no, document_date = @document_date, posting_date = @posting_date, location_id = @location_id,
          from_location_id = @from_location_id, to_location_id = @to_location_id, type = @type, 
          return_against = @return_against, from_warehouse_id = @from_warehouse_id, stores_status = @stores_status,
          status = @status, issue_date = @issue_date, posting_type = @posting_type, receipt_status = @receipt_status,
          to_warehouse_id = @to_warehouse_id, remarks = @remarks, print_source = @print_source, issued_by = @issued_by,
          received_by = @received_by, wo_id = @wo_id, material_received_by = @material_received_by,
          updated_by = @updated_by, updated_at = @updated_at
        WHERE id = @id;
      `;

            const request = pool.request();
            request.input('id', sql.Int, id);
            request.input('issue_no', sql.NVarChar(50), updateData.issue_no.toString());
            request.input('document_date', sql.Date, updateData.document_date);
            request.input('posting_date', sql.Date, updateData.posting_date || null);
            request.input('location_id', sql.Int, updateData.location_id || null);
            request.input('from_location_id', sql.Int, updateData.from_location_id || null);
            request.input('to_location_id', sql.Int, updateData.to_location_id || null);
            request.input('type', sql.NVarChar(50), updateData.type || null);
            request.input('return_against', sql.NVarChar(sql.MAX), updateData.return_against || null);
            request.input('from_warehouse_id', sql.Int, updateData.from_warehouse_id || null);
            request.input('stores_status', sql.NVarChar(50), updateData.stores_status || null);
            request.input('status', sql.NVarChar(50), updateData.status || null);
            request.input('issue_date', sql.Date, updateData.issue_date || null);
            request.input('posting_type', sql.NVarChar(50), updateData.posting_type || null);
            request.input('receipt_status', sql.NVarChar(50), updateData.receipt_status || null);
            request.input('to_warehouse_id', sql.Int, updateData.to_warehouse_id || null);
            request.input('remarks', sql.Text, updateData.remarks || null);
            request.input('print_source', sql.NVarChar(sql.MAX), updateData.print_source || null);
            request.input('issued_by', sql.Int, updateData.issued_by || null);
            request.input('received_by', sql.Int, updateData.received_by || null);
            request.input('wo_id', sql.Int, updateData.wo_id || null);
            request.input('material_received_by', sql.Int, updateData.material_received_by || null);
            request.input('updated_by', sql.Int, updateData.updated_by);
            request.input('updated_at', sql.DateTime, new Date());

            const result = await request.query(queryText);
            return result.rowsAffected[0] > 0;
        } catch (error) {
            throw new Error(`Failed to update Production Material Issue: ${error.message}`);
        }
    }

    // Delete function for removing a record by ID
    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            const queryText = `
        DELETE FROM  ${this.tablename} 
        WHERE id = @id;
      `;
            const request = pool.request();
            request.input('id', sql.Int, id);

            const result = await request.query(queryText);
            return result.rowsAffected[0] > 0;
        } catch (error) {
            throw new Error(`Failed to delete Production Material Issue: ${error.message}`);
        }
    }

    // Search function for finding records based on criteria
    static async getAllSearch(dataFilter, req) {
        try {

            console.log("dataFilter:", dataFilter);
            const pool = await getConnection(req);

            let query = `SELECT * FROM ${this.tablename} WHERE (document_date BETWEEN @startDate AND @endDate)`;
            let countQuery = `SELECT COUNT(*) AS totalRecords FROM ${this.tablename} WHERE (document_date BETWEEN @startDate AND @endDate)`;
            let request = pool.request();

            // Apply indent_no filter if provided
            if (dataFilter.search !== null && dataFilter.search !== undefined && dataFilter.search !== '') {
                query += ` AND issue_no = @issue_no`;
                countQuery += ` AND issue_no = @issue_no`;
                request.input("issue_no", sql.NVarChar, dataFilter.search);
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
            query += ` ORDER BY id desc OFFSET @offset ROWS FETCH NEXT @perPage ROWS ONLY`;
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

            //             let debugQueryText = query;
            // debugQueryText = debugQueryText.replace('@startDate', `'${dataFilter.startDate}'`);
            // debugQueryText = debugQueryText.replace('@endDate', dataFilter.endDate);


            // console.log('Debug SQL Query:', debugQueryText);

            return {
                records: recordset,
                totalPages: totalPages,
                totalRecords: totalRecords,
                currentPage: currentPage,
                perPage: perPage,
            };



        } catch (error) {
            throw new Error(`Failed to search Production Material Issues: ${error.message}`);
        }
    }

    // Get next item function for sequential processing
    static async getLastItem(req) {
        try {
            const pool = await getConnection(req); // Your database connection
            const result = await pool.request().query(`
                SELECT TOP 1 issue_no 
                FROM ${this.tablename}
                ORDER BY issue_no DESC
                `);

            return result.recordset[0];


        } catch (error) {
            throw new Error(`Failed to get the next Production Material Issue: ${error.message}`);
        }
    }



}

module.exports = ProductionMaterialIssue;
