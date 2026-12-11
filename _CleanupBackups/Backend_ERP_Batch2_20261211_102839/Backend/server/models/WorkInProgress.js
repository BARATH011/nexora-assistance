const getConnection = require('../server');
const sql = require('mssql');

class WorkInProgress {
    static tablename = 'work_inprogress';

    // Get all WorkInProgress records
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT A.*, B.item_no as product_code, B.name as product_name, C.wo_no FROM ${this.tablename} as A 
            LEFT JOIN items AS B ON A.product_id = B.id 
            LEFT JOIN work_orders AS C ON A.wo_id = C.id `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching WorkInProgress records: ${error.message}`);
        }
    }

    // Get a WorkInProgress record by ID
    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT A.[id]
                    ,A.[wip_no]
                    ,A.[location_id]
                    ,A.[transfer_type]
                    ,A.[filter_by]
                    ,A.[operation_id]
                    ,A.[wo_id]
                    ,FORMAT(A.wo_date, 'yyyy-MM-dd') as [wo_date]
                    ,A.[product_id]
                    ,A.[project_id]
                    ,FORMAT(A.document_date, 'yyyy-MM-dd') as [document_date]
                    ,FORMAT(A.prod_date, 'yyyy-MM-dd') as [prod_date]
                    ,A.[shift_id]
                    ,A.[dimension1]
                    ,A.[dimension2]
                    ,A.[dimension3]
                    ,A.[dimension4]
                    ,A.[dimension5]
                    ,A.[status]
                    ,A.[cancel_wip]
                    ,A.[prepared_by]
                    ,A.[wo_remarks]
                    ,A.[remarks]
                    ,B.item_no as product_code
                    ,B.name as product_name FROM ${this.tablename} as A LEFT JOIN items AS B ON A.product_id = B.id WHERE A.id = @id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching WorkInProgress record: ${error.message}`);
        }
    }

    // Create a new WorkInProgress record
    static async create(data, req, request = null) {
        try {
            const poolOrRequest = request || await getConnection(req);
            const reqObj = request || poolOrRequest.request();
            const result = await reqObj
                .input('location_id', sql.Int, data.location_id || null)
                .input('transfer_type', sql.NVarChar, data.transfer_type || null)
                .input('filter_by', sql.NVarChar, data.filter_by || null)
                .input('operation_id', sql.Int, data.operation_id || null)
                .input('wo_id', sql.Int, data.wo_id || null)
                .input('wo_date', sql.Date, data.wo_date || null)
                .input('product_id', sql.Int, data.product_id || null)
                .input('project_id', sql.Int, data.project_id || null)
                .input('wip_no', sql.Int, data.wip_no || null)
                .input('document_date', sql.Date, data.document_date || null)
                .input('prod_date', sql.Date, data.prod_date || null)

                .input('shift_id', sql.Int, data.shift_id || null)
                .input('dimension1', sql.NVarChar, data.dimension1 || null)
                .input('dimension2', sql.NVarChar, data.dimension2 || null)
                .input('dimension3', sql.NVarChar, data.dimension3 || null)
                .input('dimension4', sql.NVarChar, data.dimension4 || null)
                .input('dimension5', sql.NVarChar, data.dimension5 || null)
                .input('status', sql.NVarChar, data.status || null)
                .input('cancel_wip', sql.Bit, data.cancel_wip || false)
                .input('prepared_by', sql.Int, data.prepared_by || null)
                .input('wo_remarks', sql.Text, data.wo_remarks || null)
                .input('remarks', sql.Text, data.remarks || null)
                .input('created_by', sql.Int, data.created_by)
                .input('created_at', sql.DateTime, new Date())
                .query(`
                    INSERT INTO ${this.tablename} (
                        location_id, transfer_type, filter_by, operation_id, wo_id, wo_date, product_id, project_id, 
                        wip_no, document_date, prod_date, shift_id, dimension1, dimension2, dimension3, dimension4, dimension5, 
                        status, cancel_wip, prepared_by, wo_remarks, remarks, created_by, created_at
                    ) VALUES (
                        @location_id, @transfer_type, @filter_by, @operation_id, @wo_id, @wo_date, @product_id, 
                        @project_id, @wip_no, @document_date, @prod_date, @shift_id, @dimension1, @dimension2, @dimension3, 
                        @dimension4, @dimension5, @status, @cancel_wip, @prepared_by, @wo_remarks, @remarks, 
                        @created_by, @created_at
                    );
                    SELECT SCOPE_IDENTITY() AS id
                `);
            return result.recordset[0].id;
        } catch (error) {
            throw new Error(`Error creating WorkInProgress record: ${error.message}`);
        }
    }

    // Update a WorkInProgress record by ID
    static async update(id, data, req, request = null) {
        try {
            const poolOrRequest = request || await getConnection(req);
            const reqObj = request || poolOrRequest.request();
            const result = await reqObj
                .input('id', sql.Int, id)
                .input('location_id', sql.Int, data.location_id || null)
                .input('transfer_type', sql.NVarChar, data.transfer_type || null)
                .input('filter_by', sql.NVarChar, data.filter_by || null)
                .input('operation_id', sql.Int, data.operation_id || null)
                .input('wo_id', sql.Int, data.wo_id || null)
                .input('wo_date', sql.Date, data.wo_date || null)
                .input('product_id', sql.Int, data.product_id || null)
                .input('project_id', sql.Int, data.project_id || null)
                .input('wip_no', sql.Int, data.wip_no || null)
                .input('document_date', sql.Date, data.document_date || null)
                .input('prod_date', sql.Date, data.prod_date || null)
                .input('shift_id', sql.Int, data.shift_id || null)
                .input('dimension1', sql.NVarChar, data.dimension1 || null)
                .input('dimension2', sql.NVarChar, data.dimension2 || null)
                .input('dimension3', sql.NVarChar, data.dimension3 || null)
                .input('dimension4', sql.NVarChar, data.dimension4 || null)
                .input('dimension5', sql.NVarChar, data.dimension5 || null)
                .input('status', sql.NVarChar, data.status || null)
                .input('cancel_wip', sql.Bit, data.cancel_wip || false)
                .input('prepared_by', sql.Int, data.prepared_by || null)
                .input('wo_remarks', sql.Text, data.wo_remarks || null)
                .input('remarks', sql.Text, data.remarks || null)
                .input('updated_by', sql.Int, data.updated_by)
                .input('updated_at', sql.DateTime, new Date())
                .query(`
                    UPDATE ${this.tablename}
                    SET 
                        location_id = @location_id, transfer_type = @transfer_type, filter_by = @filter_by, 
                        operation_id = @operation_id, wo_id = @wo_id, wo_date = @wo_date, product_id = @product_id, 
                        project_id = @project_id, wip_no = @wip_no, document_date = @document_date, prod_date = @prod_date,
                        shift_id = @shift_id, dimension1 = @dimension1, dimension2 = @dimension2, 
                        dimension3 = @dimension3, dimension4 = @dimension4, dimension5 = @dimension5, 
                        status = @status, cancel_wip = @cancel_wip, prepared_by = @prepared_by, 
                        wo_remarks = @wo_remarks, remarks = @remarks, updated_by = @updated_by, updated_at = @updated_at
                    WHERE id = @id
                `);
        } catch (error) {
            throw new Error(`Error updating WorkInProgress record: ${error.message}`);
        }
    }

    // Delete a WorkInProgress record by ID
    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            await pool.request()
                .input('id', sql.Int, id)
                .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
        } catch (error) {
            throw new Error(`Error deleting WorkInProgress record: ${error.message}`);
        }
    }

    // Get the most recent WorkInProgress record
    static async getLastItem(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`SELECT TOP 1 * FROM ${this.tablename} ORDER BY id DESC`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching last WorkInProgress record: ${error.message}`);
        }
    }

    // Get records with filters (pagination and search)
    static async getAllSearch(dataFilter, req) {
        try {
            const pool = await getConnection(req);
            let query = `SELECT A.*, B.item_no as product_code, B.name as product_name, C.wo_no FROM ${this.tablename} as A 
            LEFT JOIN items AS B ON A.product_id = B.id 
            LEFT JOIN work_orders AS C ON A.wo_id = C.id 
            WHERE (A.document_date BETWEEN @startDate AND @endDate)`;
            let countQuery = `SELECT COUNT(*) AS totalRecords FROM ${this.tablename} WHERE (document_date BETWEEN @startDate AND @endDate)`;
            let request = pool.request();

            if (dataFilter.search) {
                query += ` AND wip_no = @wip_no`;
                countQuery += ` AND wip_no = @wip_no`;
                request.input("wip_no", sql.NVarChar, dataFilter.search);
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

            query += ` ORDER BY id DESC OFFSET @offset ROWS FETCH NEXT @perPage ROWS ONLY`;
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
}

module.exports = WorkInProgress;
