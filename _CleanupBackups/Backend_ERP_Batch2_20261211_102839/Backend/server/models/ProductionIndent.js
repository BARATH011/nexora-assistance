const getConnection = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');

class ProductionIndent {
    static tablename = 'production_indent';

    // Create a new Production Indent record
    static async create(data, req, transaction = null) {
        try {
            console.log("insertingdoc");
            
            const request = transaction
                ? new sql.Request(transaction)
                : new sql.Request(await getConnection(req));
    
            const result = await request
                .input('location_id', sql.Int, data.location_id)
                .input('indent_no', sql.NVarChar, data.indent_no.toString())
                .input('document_date', sql.Date, data.document_date)
                .input('indent_type', sql.NVarChar, data.indent_type || null)
                .input('indent_for', sql.NVarChar, data.indent_for || null)
                .input('required_date', sql.Date, data.required_date || null)
                .input('monthly_plan_no', sql.NVarChar, data.monthly_plan_no || null)
                .input('supplier_id', sql.Int, data.supplier_id || null)
                .input('operation_id', sql.Int, data.operation_id || null)
                .input('contractor_id', sql.Int, data.contractor_id || null)
                .input('group_id', sql.Int, data.group_id || null)
                .input('project_id', sql.Int, data.project_id || null)
                .input('status', sql.NVarChar, data.status)
                .input('prepared_by', sql.Int, data.prepared_by || null)
                .input('color_code_by', sql.Int, data.color_code_by || null)
                .input('remarks', sql.Text, data.remarks)
                .input('created_by', sql.Int, data.created_by)
                .input('created_at', sql.DateTime, new Date())
                .query(`
                    INSERT INTO ${this.tablename} (
                        location_id, indent_no, document_date, indent_type, indent_for, required_date,
                        monthly_plan_no, supplier_id, operation_id, contractor_id, group_id,
                        project_id, status, prepared_by, color_code_by, remarks, created_by, created_at
                    ) VALUES (
                        @location_id, @indent_no, @document_date, @indent_type, @indent_for, @required_date,
                        @monthly_plan_no, @supplier_id, @operation_id, @contractor_id, @group_id,
                        @project_id, @status, @prepared_by, @color_code_by, @remarks, @created_by, @created_at
                    );
                    SELECT SCOPE_IDENTITY() AS id
                `);
    
            return result.recordset[0].id;
        } catch (error) {
            throw new Error(`Error creating production indent: ${error.message}`);
        }
    }
    

    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
            console.log("📄 getAll result:", result.recordset); // Log here
            return result.recordset;
        } catch (error) {
            console.error("❌ Error in getAll:", error.message);
            throw new Error(`Error fetching production indents: ${error.message}`);
        }
    }
    

    // Retrieve a Production Indent by ID
    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`
          SELECT [id], [location_id], [indent_no], FORMAT(document_date, 'yyyy-MM-dd') as [document_date], [indent_type], [indent_for],
          FORMAT(required_date, 'yyyy-MM-dd') as [required_date], [monthly_plan_no], [supplier_id], [operation_id], 
          [contractor_id], [group_id], [project_id], [status], [prepared_by], 
          [color_code_by], [remarks], [created_by], [created_at], [updated_by], [updated_at]
          FROM ${this.tablename} WHERE id = @id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching production indent by ID: ${error.message}`);
        }
    }

    // Get last item (latest indent)
    static async getLastItem( req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`
      SELECT TOP 1 * 
      FROM ${this.tablename} 
      ORDER BY indent_no DESC
    `);
            return result.recordset[0]; // Return the last created indent, or undefined if none exists
        } catch (error) {
            throw new Error(`Error fetching production indent by ID: ${error.message}`);
        }
    }


    // Update a Production Indent record
    static async update(id, data, req) {
        try {
            const pool = await getConnection(req);
            await pool.request()
                .input('id', sql.Int, id)
                .input('location_id', sql.Int, data.location_id)
                .input('indent_no', sql.NVarChar, data.indent_no.toString())
                .input('document_date', sql.Date, data.document_date)
                .input('indent_type', sql.NVarChar, data.indent_type || null)
                .input('indent_for', sql.NVarChar, data.indent_for || null)
                .input('required_date', sql.Date, data.required_date || null)
                .input('monthly_plan_no', sql.NVarChar, data.monthly_plan_no || null)
                .input('supplier_id', sql.Int, data.supplier_id || null)
                .input('operation_id', sql.Int, data.operation_id || null)
                .input('contractor_id', sql.Int, data.contractor_id || null)
                .input('group_id', sql.Int, data.group_id || null)
                .input('project_id', sql.Int, data.project_id || null)
                .input('status', sql.NVarChar, data.status)
                .input('prepared_by', sql.Int, data.prepared_by || null)
                .input('color_code_by', sql.Int, data.color_code_by || null)
                .input('remarks', sql.Text, data.remarks || null)
                .input('updated_by', sql.Int, data.updated_by)
                .input('updated_at', sql.DateTime, new Date())
                .query(`
          UPDATE ${this.tablename} SET
            location_id = @location_id, indent_no = @indent_no, document_date = @document_date, indent_type = @indent_type,
            indent_for = @indent_for, required_date = @required_date, monthly_plan_no = @monthly_plan_no,
            supplier_id = @supplier_id, operation_id = @operation_id, contractor_id = @contractor_id,
            group_id = @group_id, project_id = @project_id, status = @status, prepared_by = @prepared_by,
            color_code_by = @color_code_by, remarks = @remarks, updated_by = @updated_by, updated_at = @updated_at
          WHERE id = @id`);
        } catch (error) {
            throw new Error(`Error updating production indent: ${error.message}`);
        }
    }

    // Get all production indents with search, pagination, and filtering options
    static async getAllSearch(dataFilter, req) {
        try {
            console.log("dataFilter:", dataFilter);
            const pool = await getConnection(req);

            let query = `SELECT * FROM ${this.tablename} WHERE (document_date BETWEEN @startDate AND @endDate)`;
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
                perPage: perPage,
            };
        } catch (err) {
            console.error('Error retrieving production indents:', err);
            throw new Error('Error retrieving production indents');
        }
    }

    // Delete a production indent by ID
    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            await pool.request()
                .input('id', sql.Int, id)
                .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
        } catch (error) {
            console.error(`Error deleting production indent: ${error.message}`);
            throw new Error('Error deleting production indent');
        }
    }
}

module.exports = ProductionIndent;
