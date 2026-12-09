const sql = require('mssql');
const getConnection = require('../server');

class ItemConversion {
    static tablename = 'item_conversion';

    // Get all ItemConversion records
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT * FROM ${this.tablename} WHERE 1 = 1`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching ItemConversion records: ${error.message}`);
        }
    }

    // Get ItemConversion by ID
    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT  [id]
                    ,[location_id]
                    ,[from_warehouse_id]
                    ,[to_warehouse_id]
                    ,[conversion_no]
                    ,FORMAT(document_date, 'yyyy-MM-dd') as [document_date]
                    ,FORMAT(posting_date, 'yyyy-MM-dd') as [posting_date]
                    ,[prepared_by]
                    ,[status]
                FROM ${this.tablename} WHERE id = @id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching ItemConversion record by ID: ${error.message}`);
        }
    }

    // Create a new ItemConversion
    static async create(data, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('location_id', sql.Int, data.location_id || null)
                .input('from_warehouse_id', sql.Int, data.from_warehouse_id || null)
                .input('to_warehouse_id', sql.Int, data.to_warehouse_id || null)
                .input('conversion_no', sql.NVarChar, data.conversion_no.toString() || null)
                .input('document_date', sql.Date, data.document_date || null)
                .input('posting_date', sql.Date, data.posting_date || null)
                .input('prepared_by', sql.Int, data.prepared_by || null)
                .input('status', sql.NVarChar, data.status || null)
                .input('created_by', sql.Int, data.created_by)
                .input('created_at', sql.DateTime, new Date())
                .query(`
                    INSERT INTO ${this.tablename} 
                    (location_id, from_warehouse_id, to_warehouse_id, conversion_no, document_date, posting_date, prepared_by, status, created_by, created_at) 
                    VALUES (@location_id, @from_warehouse_id, @to_warehouse_id, @conversion_no, @document_date, @posting_date, @prepared_by, @status, @created_by, @created_at);
                    SELECT SCOPE_IDENTITY() AS id
                `);
            return result.recordset[0].id;
        } catch (error) {
            throw new Error(`Error creating ItemConversion record: ${error.message}`);
        }
    }

    // Update an ItemConversion record
    static async update(id, data, req) {
        try {
            const pool = await getConnection(req);
            await pool.request()
                .input('id', sql.Int, id)
                .input('location_id', sql.Int, data.location_id || null)
                .input('from_warehouse_id', sql.Int, data.from_warehouse_id || null)
                .input('to_warehouse_id', sql.Int, data.to_warehouse_id || null)
                .input('conversion_no', sql.NVarChar, data.conversion_no.toString() || null)
                .input('document_date', sql.Date, data.document_date || null)
                .input('posting_date', sql.Date, data.posting_date || null)
                .input('prepared_by', sql.Int, data.prepared_by || null)
                .input('status', sql.NVarChar, data.status || null)
                .input('updated_by', sql.Int, data.updated_by)
                .input('updated_at', sql.DateTime, new Date())
                .query(`
                    UPDATE ${this.tablename}
                    SET location_id = @location_id, 
                        from_warehouse_id = @from_warehouse_id, 
                        to_warehouse_id = @to_warehouse_id, 
                        conversion_no = @conversion_no, 
                        document_date = @document_date, 
                        posting_date = @posting_date, 
                        prepared_by = @prepared_by, 
                        status = @status, 
                        updated_by = @updated_by, 
                        updated_at = @updated_at
                    WHERE id = @id
                `);
        } catch (error) {
            throw new Error(`Error updating ItemConversion record: ${error.message}`);
        }
    }

    // Delete an ItemConversion record
    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            await pool.request()
                .input('id', sql.Int, id)
                .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
        } catch (error) {
            throw new Error(`Error deleting ItemConversion record: ${error.message}`);
        }
    }

     // Get the most recent ItemConversion record
     static async getLastItem(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`SELECT TOP 1 * FROM ${this.tablename} ORDER BY id DESC`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching last Itemconversion record: ${error.message}`);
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
                query += ` AND conversion_no = @conversion_no`;
                countQuery += ` AND conversion_no = @conversion_no`;
                request.input("conversion_no", sql.NVarChar, dataFilter.search);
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
            console.log("query:", `SELECT * FROM ${this.tablename} WHERE (document_date BETWEEN ${dataFilter.startDate} AND ${dataFilter.endDate})`)
            return {
                records: recordset,
                totalPages: totalPages,
                totalRecords: totalRecords,
                currentPage: currentPage,
                perPage: perPage
            };
        } catch (error) {
            throw new Error(`Error fetching paginated ItemConversion records: ${error.message}`);
        }
    }
}

module.exports = ItemConversion;
