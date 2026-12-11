const getConnection = require('../server');
const sql = require('mssql');

class GLOpening {
    static tablename = 'gl_opening';

    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request().query(`SELECT A.*, B.ob_lc FROM ${this.tablename} AS A LEFT JOIN gl_opening_items AS B ON A.id=B.gl_opening_id `);
            return result.recordset;
        } catch (err) {
            console.error('Error fetching G/L opening entries:', err);
            throw new Error('Error fetching G/L opening entries');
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
                    [opening_balance_account],
                    [opening_balance_offset],
                    FORMAT(date, 'yyyy-MM-dd') as [date],
                    [ref1],
                    [ref2],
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
            console.error('Error fetching G/L opening by ID:', err);
            throw new Error('Error fetching G/L opening by ID');
        }
    }

    static async getLastDocument(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`SELECT document_no FROM ${this.tablename} ORDER BY id DESC`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching last G/L opening: ${error.message}`);
        }
    }

    static async create(data, req, transaction) {
        try {
            const pool = await getConnection(req);
            let request = (transaction ? new sql.Request(transaction) : pool.request());

            const result = await request
                .input('document_no', sql.NVarChar, data.document_no)
                .input('opening_balance_account', sql.NVarChar, data.opening_balance_account || null)
                .input('opening_balance_offset', sql.NVarChar, data.opening_balance_offset || null)
                .input('opening_balance_account_id', sql.Int, data.opening_balance_account_id || null)
                
                .input('date', sql.Date, data.date || null)
                .input('ref1', sql.NVarChar, data.ref1 || null)
                .input('ref2', sql.NVarChar, data.ref2 || null)
                .input('remarks', sql.Text, data.remarks || null)
                .input('is_active', sql.TinyInt, data.is_active || 1)
                .input('created_by', sql.Int, data.created_by)
                .query(`
                    INSERT INTO ${this.tablename} (
                        document_no, opening_balance_account, opening_balance_offset, date, 
                        ref1, ref2, remarks, is_active, created_by, opening_balance_account_id
                    ) VALUES (
                        @document_no, @opening_balance_account, @opening_balance_offset, @date, 
                        @ref1, @ref2, @remarks, @is_active, @created_by, @opening_balance_account_id
                    ); SELECT SCOPE_IDENTITY() AS id
                `);

            return result.recordset[0].id;
        } catch (err) {
            console.error('Error creating G/L opening:', err);
            throw new Error('Error creating G/L opening');
        }
    }

    static async update(id, data, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                .input('document_no', sql.NVarChar, data.document_no)
                .input('opening_balance_account', sql.NVarChar, data.opening_balance_account || null)
                .input('opening_balance_offset', sql.NVarChar, data.opening_balance_offset || null)
                .input('opening_balance_account_id', sql.Int, data.opening_balance_account_id || null)
                .input('date', sql.Date, data.date || null)
                .input('ref1', sql.NVarChar, data.ref1 || null)
                .input('ref2', sql.NVarChar, data.ref2 || null)
                .input('remarks', sql.Text, data.remarks || null)
                .input('is_active', sql.TinyInt, data.is_active || 1)
                .input('updated_by', sql.Int, data.updated_by)
                .query(`
                    UPDATE ${this.tablename} SET
                        document_no = @document_no,
                        opening_balance_account = @opening_balance_account,
                        opening_balance_offset = @opening_balance_offset,
                        opening_balance_account_id = @opening_balance_account_id,
                        date = @date,
                        ref1 = @ref1,
                        ref2 = @ref2,
                        remarks = @remarks,
                        is_active = @is_active,
                        updated_by = @updated_by,
                        updated_at = GETDATE()
                    WHERE id = @id
                `);
            return result.recordset;
        } catch (err) {
            console.error('Error updating G/L opening:', err);
            throw new Error('Error updating G/L opening');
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
            console.error('Error deleting G/L opening:', err);
            throw new Error('Error deleting G/L opening');
        }
    }

    static async getAllSearch(dataFilter, req) {
        try {
            console.log("dataFilter:", dataFilter);
            const pool = await getConnection(req);
            let query = `SELECT A.*, B.ob_lc FROM ${this.tablename} AS A LEFT JOIN gl_opening_items AS B ON A.id=B.gl_opening_id WHERE (A.date BETWEEN @startDate AND @endDate)`;
            let countQuery = `SELECT COUNT(*) AS totalRecords FROM ${this.tablename} AS A LEFT JOIN gl_opening_items AS B ON A.id=B.gl_opening_id WHERE (A.date BETWEEN @startDate AND @endDate)`;
            let request = pool.request();

            // Apply document_no filter only if it's provided
            if (dataFilter.search !== null && dataFilter.search !== undefined && dataFilter.search !== '') {
                query += ` AND A.document_no LIKE @document_no`;
                countQuery += ` AND A.document_no LIKE @document_no`;
                request.input("document_no", sql.NVarChar, `%${dataFilter.search}%`);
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
            query += ` ORDER BY date DESC, id DESC OFFSET @offset ROWS FETCH NEXT @perPage ROWS ONLY`;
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
            console.error('Error retrieving G/L opening:', err);
            throw new Error('Error retrieving G/L opening');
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
                .query(`
                    UPDATE ${this.tablename} SET
                        journal_id = @journal_id,
                        updated_by = @updated_by,
                        updated_at = GETDATE()
                    WHERE id = @id
                `);
        } catch (error) {
            throw new Error(`Error updating journal ID: ${error.message}`);
        }
    }
}

module.exports = GLOpening;