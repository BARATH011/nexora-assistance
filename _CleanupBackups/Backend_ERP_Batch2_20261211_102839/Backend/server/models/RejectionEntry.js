const sql = require('mssql');
const getConnection = require('../server');

class RejectionEntry {
    static tablename = 'rejection_entry';

    // Get all rejection entries
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`SELECT * FROM ${this.tablename}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching rejection entries: ${error.message}`);
        }
    }

    // Get a single rejection entry by ID
    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT [id]
                    ,[location_id]
                    ,[type]
                    ,[rejection_no]
                    ,FORMAT(document_date, 'yyyy-MM-dd') as [document_date]
                    ,[prepared_by]
                    ,[status]
                FROM ${this.tablename} WHERE id = @id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching rejection entry by ID: ${error.message}`);
        }
    }

    // Create a new rejection entry
    static async create(data, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('location_id', sql.Int, data.location_id || null)
                .input('type', sql.NVarChar, data.type || null)
                .input('rejection_no', sql.NVarChar, data.rejection_no || null)
                .input('document_date', sql.Date, data.document_date || null)
                .input('prepared_by', sql.Int, data.prepared_by || null)
                .input('status', sql.NVarChar, data.status || null)
                .input('created_by', sql.Int, data.created_by)
                .input('created_at', sql.DateTime, new Date())
                .query(`
                    INSERT INTO ${this.tablename} 
                    (location_id, type, rejection_no, document_date, prepared_by, status, created_by, created_at) 
                    VALUES (@location_id, @type, @rejection_no, @document_date, @prepared_by, @status, @created_by, @created_at);
                    SELECT SCOPE_IDENTITY() AS id
                `);
            return result.recordset[0].id;
        } catch (error) {
            throw new Error(`Error creating rejection entry: ${error.message}`);
        }
    }

    // Update an existing rejection entry
    static async update(id, data, req) {
        try {
            const pool = await getConnection(req);
            await pool.request()
                .input('id', sql.Int, id)
                .input('location_id', sql.Int, data.location_id || null)
                .input('type', sql.NVarChar, data.type || null)
                .input('rejection_no', sql.NVarChar, data.rejection_no || null)
                .input('document_date', sql.Date, data.document_date || null)
                .input('prepared_by', sql.Int, data.prepared_by || null)
                .input('status', sql.NVarChar, data.status || null)
                .input('updated_by', sql.Int, data.updated_by)
                .input('updated_at', sql.DateTime, new Date())
                .query(`
                    UPDATE ${this.tablename}
                    SET location_id = @location_id,
                        type = @type,
                        rejection_no = @rejection_no,
                        document_date = @document_date,
                        prepared_by = @prepared_by,
                        status = @status,
                        updated_by = @updated_by,
                        updated_at = @updated_at
                    WHERE id = @id
                `);
        } catch (error) {
            throw new Error(`Error updating rejection entry: ${error.message}`);
        }
    }

    // Delete a rejection entry
    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            await pool.request()
                .input('id', sql.Int, id)
                .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
        } catch (error) {
            throw new Error(`Error deleting rejection entry: ${error.message}`);
        }
    }

     // Get the most recent Rejection record
     static async getLastItem(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`SELECT TOP 1 * FROM ${this.tablename} ORDER BY id DESC`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching last Rejection record: ${error.message}`);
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
                query += ` AND rejection_no = @rejection_no`;
                countQuery += ` AND rejection_no = @rejection_no`;
                request.input("rejection_no", sql.NVarChar, dataFilter.search);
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
            throw new Error(`Error fetching paginated RejectionEntry records: ${error.message}`);
        }
    }
}

module.exports = RejectionEntry;
