const getConnection = require('../server');
const sql = require('mssql');

class StockOpening {
    static tablename = 'stock_opening';

    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
            return result.recordset;
        } catch (err) {
            console.error('Error fetching stock opening entries:', err);
            throw new Error('Error fetching stock opening entries');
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
                    [price_source],
                    [remarks],
                    [journal_remark],
                    [journal_id],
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
                .input('price_source', sql.NVarChar, data.price_source || null)
                .input('remarks', sql.Text, data.remarks || null)
                .input('journal_remark', sql.Text, data.journal_remark || null)
                .input('is_active', sql.TinyInt, data.is_active || 1)
                .input('created_by', sql.Int, data.created_by)
                .query(`
                    INSERT INTO ${this.tablename} (
                        document_no, posting_date, document_date, ref_no, price_source, 
                        remarks, journal_remark, is_active, created_by
                    ) VALUES (
                        @document_no, @posting_date, @document_date, @ref_no, @price_source, 
                        @remarks, @journal_remark, @is_active, @created_by
                    ); SELECT SCOPE_IDENTITY() AS id
                `);

            return result.recordset[0].id;
        } catch (err) {
            console.error('Error creating stock opening:', err);
            throw new Error('Error creating stock opening');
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
                        price_source = @price_source,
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
            // let query = `SELECT * FROM ${this.tablename} WHERE (document_date BETWEEN @startDate AND @endDate)`;
            let query = `SELECT so.*,
                (SELECT STRING_AGG(x.warehouse_name, ', ')
                FROM (SELECT DISTINCT w.warehouse_name
                    FROM stock_opening_items soi
                    JOIN warehouses w ON w.id = soi.warehouse_id
                    WHERE soi.stock_opening_id = so.id) x) AS warehouse_name
                FROM ${this.tablename} so
                WHERE (document_date BETWEEN @startDate AND @endDate)`;
            let countQuery = `SELECT COUNT(*) AS totalRecords FROM ${this.tablename} so WHERE (document_date BETWEEN @startDate AND @endDate)`;
            let request = pool.request();

            // Apply document_no filter only if it's provided
            if (dataFilter.search !== null && dataFilter.search !== undefined && dataFilter.search !== '') {
                const warehouseSearch = ` AND (document_no LIKE @document_no OR EXISTS (
                    SELECT 1 FROM stock_opening_items soi2
                    JOIN warehouses w2 ON w2.id = soi2.warehouse_id
                    WHERE soi2.stock_opening_id = so.id
                      AND w2.warehouse_name LIKE @document_no
                ))`;
                query += warehouseSearch;
                countQuery += warehouseSearch;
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

module.exports = StockOpening;