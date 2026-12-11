const getConnection = require('../server'); // Database connection module
const sql = require('mssql');

class InternalReconciliation {
    static tablename = 'internal_reconciliation';

    // Create a new internal reconciliation record
    static async create(data, req, transaction) {
        try {
            const pool = await getConnection(req);
            const request = transaction ? new sql.Request(transaction) : pool.request();
            const result = await request
                .input('bp_type', sql.NVarChar, data.bp_type || 'Customer')
                .input('bp_id', sql.Int, data.bp_id || null)
                .input('bp_name', sql.NVarChar, data.bp_name || null)
                .input('reconciliation_currency', sql.NVarChar, data.reconciliation_currency !== undefined && data.reconciliation_currency !== null ? String(data.reconciliation_currency) : 'OMR')
                .input('reconciliation_date', sql.Date, data.reconciliation_date || null)
                .input('review_notes', sql.NVarChar, data.review_notes || null)
                .input('total_reconciled', sql.Decimal(18, 3), data.total_reconciled || 0)
                .input('status', sql.NVarChar, data.status || 'Open')
                .input('created_by', sql.Int, data.created_by)
                .query(`
                    INSERT INTO ${this.tablename} (
                        [reconcile_no],
                        [bp_type],
                        [bp_id],
                        [bp_name],
                        [reconciliation_currency],
                        [reconciliation_date],
                        [review_notes],
                        [total_reconciled],
                        [status],
                        [created_by]
                    )
                    VALUES (
                        '0', 
                        @bp_type, 
                        @bp_id, 
                        @bp_name, 
                        @reconciliation_currency, 
                        @reconciliation_date, 
                        @review_notes, 
                        @total_reconciled, 
                        @status, 
                        @created_by
                    );
                    DECLARE @new_id INT = SCOPE_IDENTITY();
                    UPDATE ${this.tablename} SET [reconcile_no] = CAST(@new_id AS NVARCHAR(50)) WHERE id = @new_id;
                    SELECT @new_id AS id;
                `);
            return result.recordset[0].id;
        } catch (error) {
            throw new Error(`Error creating internal reconciliation: ${error.message}`);
        }
    }

    // Retrieve all internal reconciliations
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT * FROM ${this.tablename} ORDER BY id DESC`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching internal reconciliations: ${error.message}`);
        }
    }

    // Retrieve a single internal reconciliation by ID
    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`
                    SELECT ir.[id]
                        ,ir.[reconcile_no]
                        ,ir.[bp_type]
                        ,ir.[bp_id]
                        ,ir.[bp_name]
                        ,ir.[reconciliation_currency]
                        ,FORMAT(ir.reconciliation_date, 'yyyy-MM-dd') as [reconciliation_date]
                        ,ir.[review_notes]
                        ,ir.[total_reconciled]
                        ,ir.[status]
                        ,ir.[created_by]
                        ,ir.[created_at]
                        ,ir.[updated_by]
                        ,ir.[updated_at]
                        ,ir.[journal_id]
                        ,je.journal_no
                    FROM ${this.tablename} ir
                    LEFT JOIN journal_entry je ON ir.journal_id = je.id
                    WHERE ir.id = @id
                `);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching internal reconciliation by ID: ${error.message}`);
        }
    }

    // Update an existing internal reconciliation record
    static async update(id, data, req, transaction) {
        try {
            const pool = await getConnection(req);
            const request = transaction ? new sql.Request(transaction) : pool.request();
            await request
                .input('id', sql.Int, id)
                .input('reconcile_no', sql.NVarChar, data.reconcile_no ? data.reconcile_no.toString() : '')
                .input('bp_type', sql.NVarChar, data.bp_type || 'Customer')
                .input('bp_id', sql.Int, data.bp_id || null)
                .input('bp_name', sql.NVarChar, data.bp_name || null)
                .input('reconciliation_currency', sql.NVarChar, data.reconciliation_currency !== undefined && data.reconciliation_currency !== null ? String(data.reconciliation_currency) : 'OMR')
                .input('reconciliation_date', sql.Date, data.reconciliation_date || null)
                .input('review_notes', sql.NVarChar, data.review_notes || null)
                .input('total_reconciled', sql.Decimal(18, 3), data.total_reconciled || 0)
                .input('status', sql.NVarChar, data.status || 'Open')
                .input('updated_by', sql.Int, data.updated_by || null)
                .query(`
                    UPDATE ${this.tablename} SET 
                        [reconcile_no] = @reconcile_no
                        ,[bp_type] = @bp_type
                        ,[bp_id] = @bp_id
                        ,[bp_name] = @bp_name
                        ,[reconciliation_currency] = @reconciliation_currency
                        ,[reconciliation_date] = @reconciliation_date
                        ,[review_notes] = @review_notes
                        ,[total_reconciled] = @total_reconciled
                        ,[status] = @status
                        ,[updated_by] = @updated_by
                        ,[updated_at] = GETDATE()
                    WHERE id = @id
                `);
        } catch (error) {
            throw new Error(`Error updating internal reconciliation: ${error.message}`);
        }
    }

    // Delete an internal reconciliation record
    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            await pool.request()
                .input('id', sql.Int, id)
                .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
        } catch (error) {
            throw new Error(`Error deleting internal reconciliation: ${error.message}`);
        }
    }

    static async getAllSearch(dataFilter, req) {
        try {
            const pool = await getConnection(req);
            let query = `
                SELECT ir.*, bp.code AS customer_code, bp.code AS bp_code
                FROM ${this.tablename} ir
                LEFT JOIN businesspartners bp ON ir.bp_id = bp.id
                WHERE (ir.reconciliation_date BETWEEN @startDate AND @endDate)
            `;
            let countQuery = `
                SELECT COUNT(*) AS totalRecords
                FROM ${this.tablename} ir
                LEFT JOIN businesspartners bp ON ir.bp_id = bp.id
                WHERE (ir.reconciliation_date BETWEEN @startDate AND @endDate)
            `;
            let request = pool.request();

            if (dataFilter.search !== null && dataFilter.search !== undefined && dataFilter.search !== '') {
                query += ` AND (ir.reconcile_no LIKE @search OR ir.bp_name LIKE @search OR bp.code LIKE @search)`;
                countQuery += ` AND (ir.reconcile_no LIKE @search OR ir.bp_name LIKE @search OR bp.code LIKE @search)`;
                request.input("search", sql.NVarChar, `%${dataFilter.search}%`);
            }

            if (dataFilter.status !== 'All') {
                query += ` AND ir.status = @status`;
                countQuery += ` AND ir.status = @status`;
                request.input("status", sql.NVarChar, dataFilter.status);
            }

            request
                .input("startDate", sql.Date, dataFilter.startDate)
                .input("endDate", sql.Date, dataFilter.endDate);

            const perPage = dataFilter.perPage || 10;
            const currentPage = dataFilter.currentPage || 1;
            const offset = (currentPage - 1) * perPage;

            query += ` ORDER BY ir.id DESC OFFSET @offset ROWS FETCH NEXT @perPage ROWS ONLY`;
            request
                .input("offset", sql.Int, offset)
                .input("perPage", sql.Int, perPage);

            const countResult = await request.query(countQuery);
            const totalRecords = countResult.recordset[0].totalRecords;
            const totalPages = Math.ceil(totalRecords / perPage);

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
            console.error('Error retrieving internal reconciliation:', err);
            throw new Error('Error retrieving internal reconciliation');
        }
    }

    static async getLastItem(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`
                SELECT TOP 1 id
                FROM ${this.tablename}
                ORDER BY id DESC
            `);

            const lastId = result.recordset[0]?.id || 0;
            const nextNumber = (lastId + 1).toString();
            return nextNumber;
        } catch (error) {
            throw new Error(`Error fetching last internal reconciliation number: ${error.message}`);
        }
    }
}

module.exports = InternalReconciliation;
