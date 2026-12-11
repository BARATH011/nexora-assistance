const getConnection = require('../server');
const sql = require('mssql');

class InventoryCounting {
    static tablename = 'inventory_counting';

    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
            return result.recordset;
        } catch (err) {
            console.error('Error fetching inventory counting entries:', err);
            throw new Error('Error fetching inventory counting entries');
        }
    }

    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT  
                    [id],
                    [document_no],
                    FORMAT(count_date, 'yyyy-MM-dd') as [count_date],
                    [time],
                    [status],
                    [reference],
                    [remarks],
                    [journal_id],
                    [is_active],
                    [created_by],
                    [created_at],
                    [updated_by],
                    [updated_at]
                FROM ${this.tablename} WHERE id = @id`);
            return result.recordset[0];
        } catch (err) {
            console.error('Error fetching inventory counting by ID:', err);
            throw new Error('Error fetching inventory counting by ID');
        }
    }

    static async getLastDocument(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`SELECT document_no FROM ${this.tablename} ORDER BY id DESC`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching last inventory counting: ${error.message}`);
        }
    }

    static async create(data, req, transaction) {
        try {
            const pool = await getConnection(req);
            let request = (transaction ? new sql.Request(transaction) : pool.request());
            let timeValue = null;
        if (data.time) {
            const [hours, minutes, seconds] = data.time.split(':');
            timeValue = new Date(1970, 0, 1, hours, minutes, seconds);
        }

            const result = await request
                .input('document_no', sql.NVarChar, data.document_no)
                .input('count_date', sql.Date, data.count_date || null)
                  .input('time', sql.Time, timeValue || null)
                .input('status', sql.NVarChar, data.status || 'Open')
                .input('reference', sql.NVarChar, data.reference || null)
                .input('remarks', sql.Text, data.remarks || null)
                .input('is_active', sql.TinyInt, data.is_active || 1)
                .input('created_by', sql.Int, data.created_by)
                .query(`
                    INSERT INTO ${this.tablename} (
                        document_no, count_date, time, status, reference, remarks, is_active, created_by
                    ) VALUES (
                        @document_no, @count_date, @time, @status, @reference, @remarks, @is_active, @created_by
                    ); SELECT SCOPE_IDENTITY() AS id
                `);

            return result.recordset[0].id;
        } catch (err) {
            console.error('Error creating inventory counting:', err);
            throw new Error('Error creating inventory counting');
        }
    }

    static async update(id, data, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                .input('document_no', sql.NVarChar, data.document_no)
                .input('count_date', sql.Date, data.count_date || null)
                .input('time', sql.Time, data.time || null)
                .input('status', sql.NVarChar, data.status || 'Open')
                .input('reference', sql.NVarChar, data.reference || null)
                .input('remarks', sql.Text, data.remarks || null)
                .input('is_active', sql.TinyInt, data.is_active || 1)
                .input('updated_by', sql.Int, data.updated_by)
                .query(`
                    UPDATE ${this.tablename} SET
                        document_no = @document_no,
                        count_date = @count_date,
                        time = @time,
                        status = @status,
                        reference = @reference,
                        remarks = @remarks,
                        is_active = @is_active,
                        updated_by = @updated_by,
                        updated_at = GETDATE()
                    WHERE id = @id
                `);
            return result.recordset;
        } catch (err) {
            console.error('Error updating inventory counting:', err);
            throw new Error('Error updating inventory counting');
        }
    }

    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
            return result.recordset;
        } catch (err) {
            console.error('Error deleting inventory counting:', err);
            throw new Error('Error deleting inventory counting');
        }
    }

    static async getAllSearch(dataFilter, req) {
        try {
            console.log("dataFilter:", dataFilter);
            const pool = await getConnection(req);
            let query = `SELECT * FROM ${this.tablename} WHERE (count_date BETWEEN @startDate AND @endDate)`;
            let countQuery = `SELECT COUNT(*) AS totalRecords FROM ${this.tablename} WHERE (count_date BETWEEN @startDate AND @endDate)`;
            let request = pool.request();

            // Apply document_no filter only if it's provided
            if (dataFilter.search !== null && dataFilter.search !== undefined && dataFilter.search !== '') {
                query += ` AND document_no LIKE @document_no`;
                countQuery += ` AND document_no LIKE @document_no`;
                request.input("document_no", sql.NVarChar, `%${dataFilter.search}%`);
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
            const perPage = dataFilter.perPage || 50;
            const currentPage = dataFilter.currentPage || 1;
            const offset = (currentPage - 1) * perPage;

            // Add pagination to the query
            query += ` ORDER BY count_date DESC, id DESC OFFSET @offset ROWS FETCH NEXT @perPage ROWS ONLY`;
            request
                .input("offset", sql.Int, offset)
                .input("perPage", sql.Int, perPage);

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
            console.error('Error retrieving inventory counting:', err);
            throw new Error('Error retrieving inventory counting');
        }
    }

     static async updateJournalId(id, journal_id, userId, req, transaction) {
        try {
            const pool = await getConnection(req);
            let request = transaction ? new sql.Request(transaction) : pool.request();
            await request
                .input('id', sql.Int, id)
                .input('journal_id', sql.Int, journal_id)
                .input('updated_by', sql.Int, userId)

                .query(`UPDATE ${this.tablename} SET
          journal_id = @journal_id,  
         updated_by = @updated_by
       WHERE id = @id`);

        } catch (error) {
            throw new Error(`Error updating ${this.tablename}: ${error.message}`);
        }
    }
}

module.exports = InventoryCounting;