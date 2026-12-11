const getConnection = require('../server');
const sql = require('mssql');

class BpOpening {
    static tablename = 'bp_opening';

    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request().query(`
                SELECT 
                    id,
                    document_no,
                    FORMAT(document_date, 'yyyy-MM-dd') as document_date,
                    FORMAT(posting_date, 'yyyy-MM-dd') as posting_date,
                    bp_type,
                    opening_balance_account_no,
                    opening_balance_account_name,
                    ref_no1,
                    ref_no2,
                    remarks,
                    is_active,
                    created_by,
                    created_at
                FROM ${this.tablename} 
                ORDER BY id DESC
            `);
            return result.recordset;
        } catch (err) {
            console.error('Error fetching BP opening entries:', err);
            throw new Error('Error fetching BP opening entries');
        }
    }

    // static async getById(id, req) {
    //     try {
    //         const pool = await getConnection(req);
    //         let result = await pool.request()
    //             .input('id', sql.Int, id)
    //             .query(`
    //                 SELECT 
    //                     id,
    //                     document_no,
    //                     FORMAT(document_date, 'yyyy-MM-dd') as document_date,
    //                     FORMAT(posting_date, 'yyyy-MM-dd') as posting_date,
    //                     bp_type,
    //                     opening_balance_account_id,
    //                     opening_balance_account_no,
    //                     opening_balance_account_name,
    //                     ref_no1,
    //                     ref_no2,
    //                     remarks,
    //                     journal_id,
                     
    //                     is_active
    //                 FROM ${this.tablename} 
                
    //                 WHERE id = @id
    //             `);
    //         return result.recordset[0];
    //     } catch (err) {
    //         console.error('Error fetching BP opening by ID:', err);
    //         throw new Error('Error fetching BP opening by ID');
    //     }
    // }

    static async getById(id, req) {
    try {
        const pool = await getConnection(req);
        let result = await pool.request()
            .input('id', sql.Int, id)
            .query(`
                SELECT 
                    bp.id,
                    bp.document_no,
                    FORMAT(bp.document_date, 'yyyy-MM-dd') as document_date,
                    FORMAT(bp.posting_date, 'yyyy-MM-dd') as posting_date,
                    bp.bp_type,
                    bp.opening_balance_account_id,
                    bp.opening_balance_account_no,
                    bp.opening_balance_account_name,
                    bp.ref_no1,
                    bp.ref_no2,
                    bp.remarks,
                    bp.journal_id,
                    bp.is_active,
                    je.journal_no
                FROM ${this.tablename} bp
                LEFT JOIN journal_entry je ON bp.journal_id = je.id
                WHERE bp.id = @id
            `);
        return result.recordset[0];
    } catch (err) {
        console.error('Error fetching BP opening by ID:', err);
        throw new Error('Error fetching BP opening by ID');
    }
}

    static async getLastDocument(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`SELECT TOP 1 document_no FROM ${this.tablename} ORDER BY id DESC`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching last BP opening: ${error.message}`);
        }
    }

    static async create(data, req, transaction) {
        try {
            const pool = await getConnection(req);
            let request = (transaction ? new sql.Request(transaction) : pool.request());

            const result = await request
                .input('document_no', sql.NVarChar, data.document_no)
                .input('document_date', sql.Date, data.document_date)
                .input('posting_date', sql.Date, data.posting_date)
                .input('bp_type', sql.NVarChar, data.bp_type)
                .input('opening_balance_account_id', sql.Int, data.opening_balance_account_id || null)
                .input('opening_balance_account_no', sql.NVarChar, data.opening_balance_account || null)
                .input('opening_balance_account_name', sql.NVarChar, data.opening_balance_acc_name || null)
                .input('ref_no1', sql.NVarChar, data.ref_no1 || null)
                .input('ref_no2', sql.NVarChar, data.ref_no2 || null)
                .input('remarks', sql.NVarChar, data.remarks || null)
                .input('is_active', sql.TinyInt, 1)
                .input('created_by', sql.Int, data.created_by)
                .query(`
                    INSERT INTO ${this.tablename} (
                        document_no, document_date, posting_date, bp_type,
                        opening_balance_account_id, opening_balance_account_no, opening_balance_account_name,
                        ref_no1, ref_no2, remarks, is_active, created_by
                    ) VALUES (
                        @document_no, @document_date, @posting_date, @bp_type,
                        @opening_balance_account_id, @opening_balance_account_no, @opening_balance_account_name,
                        @ref_no1, @ref_no2, @remarks, @is_active, @created_by
                    );
                    SELECT SCOPE_IDENTITY() AS id
                `);

            return result.recordset[0].id;
        } catch (err) {
            console.error('Error creating BP opening:', err);
            throw new Error(`Error creating BP opening: ${err.message}`);
        }
    }

    static async update(id, data, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                .input('document_no', sql.NVarChar, data.document_no)
                .input('document_date', sql.Date, data.document_date)
                .input('posting_date', sql.Date, data.posting_date)
                .input('bp_type', sql.NVarChar, data.bp_type)
                .input('opening_balance_account_id', sql.Int, data.opening_balance_account_id || null)
                .input('opening_balance_account_no', sql.NVarChar, data.opening_balance_account || null)
                .input('opening_balance_account_name', sql.NVarChar, data.opening_balance_acc_name || null)
                .input('ref_no1', sql.NVarChar, data.ref_no1 || null)
                .input('ref_no2', sql.NVarChar, data.ref_no2 || null)
                .input('remarks', sql.NVarChar, data.remarks || null)
                .input('is_active', sql.TinyInt, data.is_active || 1)
                .input('updated_by', sql.Int, data.updated_by)
                .query(`
                    UPDATE ${this.tablename} SET
                        document_no = @document_no,
                        document_date = @document_date,
                        posting_date = @posting_date,
                        bp_type = @bp_type,
                        opening_balance_account_id = @opening_balance_account_id,
                        opening_balance_account_no = @opening_balance_account_no,
                        opening_balance_account_name = @opening_balance_account_name,
                        ref_no1 = @ref_no1,
                        ref_no2 = @ref_no2,
                        remarks = @remarks,
                        is_active = @is_active,
                        updated_by = @updated_by,
                        updated_at = GETDATE()
                    WHERE id = @id
                `);
            return result;
        } catch (err) {
            console.error('Error updating BP opening:', err);
            throw new Error(`Error updating BP opening: ${err.message}`);
        }
    }

    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
            return result;
        } catch (err) {
            console.error('Error deleting BP opening:', err);
            throw new Error(`Error deleting BP opening: ${err.message}`);
        }
    }

    static async getAllSearch(dataFilter, req) {
        try {
            const pool = await getConnection(req);
            let query = `
                SELECT * FROM ${this.tablename} 
                WHERE (document_date BETWEEN @startDate AND @endDate)
            `;
            let countQuery = `
                SELECT COUNT(*) AS totalRecords FROM ${this.tablename} 
                WHERE (document_date BETWEEN @startDate AND @endDate)
            `;
            let request = pool.request();

            if (dataFilter.search && dataFilter.search !== '') {
                query += ` AND document_no LIKE @document_no`;
                countQuery += ` AND document_no LIKE @document_no`;
                request.input("document_no", sql.NVarChar, `%${dataFilter.search}%`);
            }

            request
                .input("startDate", sql.Date, dataFilter.startDate)
                .input("endDate", sql.Date, dataFilter.endDate);

            const perPage = dataFilter.perPage || 50;
            const currentPage = dataFilter.currentPage || 1;
            const offset = (currentPage - 1) * perPage;

            query += ` ORDER BY document_date DESC, id DESC OFFSET @offset ROWS FETCH NEXT @perPage ROWS ONLY`;
            request
                .input("offset", sql.Int, offset)
                .input("perPage", sql.Int, perPage);

            const countResult = await request.query(countQuery);
            const totalRecords = countResult.recordset[0].totalRecords;
            const totalPages = Math.ceil(totalRecords / perPage);

            const result = await request.query(query);
            
            return {
                records: result.recordset,
                totalPages: totalPages,
                totalRecords: totalRecords,
                currentPage: currentPage,
                perPage: perPage
            };
        } catch (err) {
            console.error('Error searching BP opening:', err);
            throw new Error('Error searching BP opening');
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

static async getInvoiceByVendor(vendorId, req) {
    try {
        const pool = await getConnection(req);
        const result = await pool.request()
            .input('vendorId', sql.Int, vendorId)
            .query(`
                SELECT 
                    bo.id,
                    bo.document_no,
                    FORMAT(bo.document_date, 'yyyy-MM-dd') as document_date,
                    FORMAT(bo.posting_date, 'yyyy-MM-dd') as posting_date,
                    bo.bp_type,
                    bo.opening_balance_account_no as account_no,
                    bo.opening_balance_account_name as account_name,
                    bo.ref_no1,
                    bo.ref_no2,
                    bo.remarks,
                    bo.is_active,
                    bo.created_by,
                    bo.created_at,
                    boi.id as item_id,
                    boi.bp_id,
                    boi.bp_code,
                    boi.bp_name,
                    boi.opening_balance as amount,
                    boi.opening_balance - ISNULL(paid.total_paid, 0) as balance_amount,
                    boi.invoice_no,
                    FORMAT(boi.invoice_date, 'yyyy-MM-dd') as invoice_date,
                    FORMAT(boi.due_date, 'yyyy-MM-dd') as due_date,
                    boi.supplier_ref,
                    boi.remarks as item_remarks
                FROM bp_opening bo
                INNER JOIN bp_opening_items boi ON bo.id = boi.bp_opening_id
                LEFT JOIN (
                    SELECT 
                        ipi.invoice_id,
                        SUM(ipi.total_payment) as total_paid
                    FROM incoming_payments_items ipi
                    INNER JOIN incoming_payments ip ON ip.id = ipi.incoming_payment_id
                    WHERE ipi.document_type = 'Bp Opening'
                    GROUP BY ipi.invoice_id
                ) paid ON paid.invoice_id = bo.id
                WHERE boi.bp_id = @vendorId 
                    AND bo.is_active = 1
                    AND (boi.opening_balance - ISNULL(paid.total_paid, 0)) != 0
                ORDER BY bo.document_date DESC, bo.id DESC
            `);
        
        return result.recordset.map(record => ({
            id: record.id,
            customer_id: record.bp_id,
            transaction_type: "bp_opening",
            document_no: record.document_no,
            installment: "1 of 1",
            status: record.is_active ? "Open" : "Closed",
            document_type: "Bp Opening",
            document_date: record.document_date,
            arrears: "",
            overdue_days: null,
            invoice_id: record.id,
            sub_total: record.amount || 0,
            total: record.amount || 0,
            balance_due: record.balance_amount ?? record.amount ?? 0,
            blocked: "",
            cash_discount_percent: 0,
            total_rounding: 0,
            total_payment: record.balance_amount ?? record.amount ?? 0,
            distr_rule: "",
            bp_opening_id: record.id,
            posting_date: record.posting_date,
            account_no: record.account_no,
            account_name: record.account_name,
            ref_no1: record.ref_no1,
            ref_no2: record.ref_no2,
            remarks: record.remarks || record.item_remarks,
            bp_type: record.bp_type,
            bp_id: record.bp_id,
            bp_code: record.bp_code,
            bp_name: record.bp_name,
            invoice_no: record.invoice_no,
            invoice_date: record.invoice_date,
            due_date: record.due_date,
            supplier_ref: record.supplier_ref,
            created_by: record.created_by,
            created_at: record.created_at
        }));
        
    } catch (err) {
        console.error('Error fetching BP opening by vendor:', err);
        return [];
    }
}

    
}

module.exports = BpOpening;