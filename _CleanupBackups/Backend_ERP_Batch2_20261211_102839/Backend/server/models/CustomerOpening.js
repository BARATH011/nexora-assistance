const getConnection = require('../server');
const sql = require('mssql');

class CustomerOpening {
    static tablename = 'customer_opening';

    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
            return result.recordset;
        } catch (err) {
            console.error('Error fetching customer opening entries:', err);
            throw new Error('Error fetching customer opening entries');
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
                    FORMAT(posting_date, 'yyyy-MM-dd') as [posting_date],
                    FORMAT(document_date, 'yyyy-MM-dd') as [document_date],
                    [ref_no],
                   
                    [remarks],
                    [journal_remark],
                    [journal_id],
                    total_debit,
                    total_credit,
                    [is_active],
                    [created_by],
                    [created_at],
                    [updated_by],
                    [updated_at]
                FROM ${this.tablename} WHERE id = @id`);
            return result.recordset[0];
        } catch (err) {
            console.error('Error fetching stock opening by ID:', err);
            throw new Error('Error fetching stock opening by ID');
        }
    }

    static async getLastDocument(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`SELECT document_no FROM ${this.tablename} ORDER BY id DESC`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching last stock opening: ${error.message}`);
        }
    }

    static async create(data, req, transaction) {
        try {
            const pool = await getConnection(req);
            let request = (transaction ? new sql.Request(transaction) : pool.request());

            const result = await request
                .input('document_no', sql.NVarChar, data.document_no)
                .input('posting_date', sql.Date, data.posting_date || null)
                .input('document_date', sql.Date, data.document_date || null)
                .input('ref_no', sql.NVarChar, data.ref_no || null)
                // .input('price_source', sql.NVarChar, data.price_source || null)
                .input('remarks', sql.Text, data.remarks || null)
                .input('journal_remark', sql.Text, data.journal_remark || null)
                .input('total_debit', sql.Float, data.total_debit || null)
                .input('total_credit', sql.Float, data.total_credit || null)
                .input('is_active', sql.TinyInt, data.is_active || 1)
                .input('created_by', sql.Int, data.created_by)
                .query(`
                    INSERT INTO ${this.tablename} (
                        document_no, posting_date, document_date, ref_no,  
                        remarks, journal_remark, total_debit, total_credit, is_active, created_by
                    ) VALUES (
                        @document_no, @posting_date, @document_date, @ref_no,  
                        @remarks, @journal_remark, @total_debit, @total_credit, @is_active, @created_by
                    ); SELECT SCOPE_IDENTITY() AS id
                `);

            return result.recordset[0].id;
        } catch (err) {
            console.error('Error creating customer opening:', err);
            throw new Error('Error creating customer opening');
        }
    }

    static async update(id, data, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                .input('document_no', sql.NVarChar, data.document_no)
                .input('posting_date', sql.Date, data.posting_date || null)
                .input('document_date', sql.Date, data.document_date || null)
                .input('ref_no', sql.NVarChar, data.ref_no || null)
                .input('price_source', sql.NVarChar, data.price_source || null)
                .input('remarks', sql.Text, data.remarks || null)
                .input('journal_remark', sql.Text, data.journal_remark || null)
                .input('is_active', sql.TinyInt, data.is_active || 1)
                .input('updated_by', sql.Int, data.updated_by)
                .query(`
                    UPDATE ${this.tablename} SET
                        document_no = @document_no,
                        posting_date = @posting_date,
                        document_date = @document_date,
                        ref_no = @ref_no,
                       
                        remarks = @remarks,
                        journal_remark = @journal_remark,
                        is_active = @is_active,
                        updated_by = @updated_by,
                        updated_at = GETDATE()
                    WHERE id = @id
                `);
            return result.recordset;
        } catch (err) {
            console.error('Error updating stock opening:', err);
            throw new Error('Error updating stock opening');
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
            console.error('Error deleting stock opening:', err);
            throw new Error('Error deleting stock opening');
        }
    }

    static async getAllSearch(dataFilter, req) {
        try {
            console.log("dataFilter:", dataFilter);
            const pool = await getConnection(req);
            let query = `SELECT * FROM ${this.tablename} WHERE (document_date BETWEEN @startDate AND @endDate)`;
            let countQuery = `SELECT COUNT(*) AS totalRecords FROM ${this.tablename} WHERE (document_date BETWEEN @startDate AND @endDate)`;
            let request = pool.request();

            // Apply document_no filter only if it's provided
            if (dataFilter.search !== null && dataFilter.search !== undefined && dataFilter.search !== '') {
                query += ` AND document_no LIKE @document_no`;
                countQuery += ` AND document_no LIKE @document_no`;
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
            query += ` ORDER BY document_date DESC, id DESC OFFSET @offset ROWS FETCH NEXT @perPage ROWS ONLY`;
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
            console.error('Error retrieving stock opening:', err);
            throw new Error('Error retrieving stock opening');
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

module.exports = CustomerOpening;