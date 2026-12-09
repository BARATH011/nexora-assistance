const getConnection = require('../server');
const sql = require('mssql');

class Contra {
    static tablename = 'contra';

    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
            return result.recordset;
        } catch (err) {
            console.error('Error fetching contra entries:', err);
            throw new Error('Error fetching contra entries');
        }
    }

    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT  
                    [id],
                    [contra_no],
                    FORMAT(posting_date, 'yyyy-MM-dd') as [posting_date],
                    FORMAT(due_date, 'yyyy-MM-dd') as [due_date],
                    FORMAT(document_date, 'yyyy-MM-dd') as [document_date],
                    [remarks],
                     [footer_remarks],
                    [origin],
                    [origin_no],
                    [trans_no],
                    [trans_code],
                    [bp_project_id],
                    [is_active],
                    [ref1],
                    [ref2],
                    [ref3],
                    [total_amount],
                    [is_revese_date],
                    [revese_date]
                FROM ${this.tablename} WHERE id = @id`);
            return result.recordset[0];
        } catch (err) {
            console.error('Error fetching contra by ID:', err);
            throw new Error('Error fetching contra by ID');
        }
    }

    static async getLastItem(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`SELECT contra_no FROM ${this.tablename} ORDER BY id DESC`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching last contra: ${error.message}`);
        }
    }

    static async create(data, req, transaction) {
        try {
            const pool = await getConnection(req);
            let request = (transaction ? new sql.Request(transaction) : pool.request());

            const result = await request
                .input('contra_no', sql.Int, data.contra_no)
                .input('posting_date', sql.Date, data.posting_date || null)
                .input('due_date', sql.Date, data.due_date || null)
                .input('document_date', sql.Date, data.document_date || null)
                .input('remarks', sql.Text, data.remarks || null)
                .input('footer_remarks', sql.NVarChar(sql.MAX), data.footer_remarks || null)
                .input('origin', sql.NVarChar, data.origin || null)
                .input('origin_no', sql.Int, data.origin_no || null)
                .input('trans_no', sql.Int, data.trans_no || null)
                .input('trans_code', sql.NVarChar, data.trans_code || null)
                .input('bp_project_id', sql.Int, data.bp_project_id || null)
                .input('is_active', sql.Bit, data.is_active ?? 1)
                .input('created_by', sql.Int, data.created_by)
                .input('ref1', sql.NVarChar, data.ref1 || null)
                .input('ref2', sql.NVarChar, data.ref2 || null)
                .input('ref3', sql.NVarChar, data.ref3 || null)
                .input('total_amount', sql.Float, data.total_amount || null)
                .input('is_revese_date', sql.Bit, data.is_revese_date || null)
                .input('revese_date', sql.Date, data.revese_date || null)
                .query(`
                    INSERT INTO ${this.tablename} (
                        contra_no, posting_date, due_date, document_date, remarks, footer_remarks, origin, origin_no, 
                        trans_no, trans_code, bp_project_id, is_active, created_by, ref1, ref2, ref3, 
                        total_amount, is_revese_date, revese_date
                    ) VALUES (
                        @contra_no, @posting_date, @due_date, @document_date, @remarks, @footer_remarks, @origin, @origin_no, 
                        @trans_no, @trans_code, @bp_project_id, @is_active, @created_by, @ref1, @ref2, @ref3, 
                        @total_amount, @is_revese_date, @revese_date
                    ); SELECT SCOPE_IDENTITY() AS id
                `);

            return result.recordset[0].id;
        } catch (err) {
            console.error('Error creating contra:', err);
            throw new Error('Error creating contra');
        }
    }

    static async update(id, data, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                .input('contra_no', sql.Int, data.contra_no)
                .input('posting_date', sql.Date, data.posting_date || null)
                .input('due_date', sql.Date, data.due_date || null)
                .input('document_date', sql.Date, data.document_date || null)
                .input('remarks', sql.Text, data.remarks || null)
                .input('footer_remarks', sql.NVarChar(sql.MAX), data.footer_remarks || null)
                .input('origin', sql.NVarChar, data.origin || null)
                .input('origin_no', sql.Int, data.origin_no || null)
                .input('trans_no', sql.Int, data.trans_no || null)
                .input('trans_code', sql.NVarChar, data.trans_code || null)
                .input('bp_project_id', sql.Int, data.bp_project_id || null)
                .input('is_active', sql.TinyInt, data.is_active)
                .input('updated_by', sql.Int, data.updated_by)
                .query(`
                    UPDATE ${this.tablename} SET
                        contra_no = @contra_no,
                        posting_date = @posting_date,
                        due_date = @due_date,
                        document_date = @document_date,
                        remarks = @remarks,
                        footer_remarks = @footer_remarks,
                        origin = @origin,
                        origin_no = @origin_no,
                        trans_no = @trans_no,
                        trans_code = @trans_code,
                        bp_project_id = @bp_project_id,
                        is_active = @is_active,
                        updated_by = @updated_by
                    WHERE id = @id
                `);
            return result.recordset;
        } catch (err) {
            console.error('Error updating contra:', err);
            throw new Error('Error updating contra');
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
            console.error('Error deleting contra:', err);
            throw new Error('Error deleting contra');
        }
    }

    static async getAllSearch(dataFilter, req) {
        try {
            console.log("dataFilter:", dataFilter);
            const pool = await getConnection(req);
            let query = `SELECT * FROM ${this.tablename} WHERE (document_date BETWEEN @startDate AND @endDate)`;
            let countQuery = `SELECT COUNT(*) AS totalRecords FROM ${this.tablename} WHERE (document_date BETWEEN @startDate AND @endDate)`;
            let request = pool.request();

            // Apply contra_no filter only if it's provided
            if (dataFilter.search !== null && dataFilter.search !== undefined && dataFilter.search !== '') {
                query += ` AND contra_no = @contra_no`;
                countQuery += ` AND contra_no = @contra_no`;
                request.input("contra_no", sql.Int, dataFilter.search);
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
            console.error('Error retrieving contra:', err);
            throw new Error('Error retrieving contra');
        }
    }

static async getContraReport(from_date, to_date, account_id, req) {
  try {
    let actualReq = req;
    let actualAccountId = account_id;
    if (!req && account_id && typeof account_id === 'object' && account_id.headers) {
      actualReq = account_id;
      actualAccountId = null;
    }

    const pool = await getConnection(actualReq);
    const request = pool.request()
        .input('from_date', sql.Date, from_date)
        .input('to_date', sql.Date, to_date);

    let accountFilterClause = '';
    if (actualAccountId && actualAccountId !== 'null' && actualAccountId !== 'undefined' && actualAccountId !== 'All' && actualAccountId !== '') {
        request.input('account_id', sql.Int, parseInt(actualAccountId, 10));
        accountFilterClause = ` AND EXISTS (
            SELECT 1 FROM contra_accounting ca_filter
            WHERE ca_filter.contra_id = c.id
              AND ca_filter.gl_account_id = @account_id
        )`;
    }

    const result = await request.query(`
            SELECT
    c.id,
    c.contra_no                         AS document_no,
    c.document_date,
    c.posting_date,
    d.account_no                        AS from_account_no,
    d.account_name                      AS from_account_name,
    cr.account_no                       AS to_account_no,
    cr.account_name                     AS to_account_name,
    c.total_amount,
    (SELECT ca.gl_account_id AS id,
            COALESCE(bp.code, gl.account_no)   AS account_no,
            COALESCE(bp.name, gl.account_name) AS account_name,
            CASE WHEN CAST(ca.remarks AS VARCHAR(50)) = 'vendor' THEN 'vendor' ELSE 'gl' END AS type
     FROM contra_accounting ca
     LEFT JOIN businesspartners bp ON CAST(ca.remarks AS VARCHAR(50)) = 'vendor' AND bp.id = ca.gl_account_id
     LEFT JOIN chart_accounts gl ON ISNULL(CAST(ca.remarks AS VARCHAR(50)),'') <> 'vendor' AND gl.id = ca.gl_account_id
     WHERE ca.contra_id = c.id AND ISNULL(ca.credit,0) > 0      -- CHANGED: was debit
     FOR JSON PATH) AS from_accounts,
    (SELECT ca.gl_account_id AS id,
            COALESCE(bp.code, gl.account_no)   AS account_no,
            COALESCE(bp.name, gl.account_name) AS account_name,
            CASE WHEN CAST(ca.remarks AS VARCHAR(50)) = 'vendor' THEN 'vendor' ELSE 'gl' END AS type
     FROM contra_accounting ca
     LEFT JOIN businesspartners bp ON CAST(ca.remarks AS VARCHAR(50)) = 'vendor' AND bp.id = ca.gl_account_id
     LEFT JOIN chart_accounts gl ON ISNULL(CAST(ca.remarks AS VARCHAR(50)),'') <> 'vendor' AND gl.id = ca.gl_account_id
     WHERE ca.contra_id = c.id AND ISNULL(ca.debit,0) > 0       -- CHANGED: was credit
     FOR JSON PATH) AS to_accounts
FROM contra c
OUTER APPLY (   -- d = FROM names (now Credit lines)
    SELECT STRING_AGG(x.acc_no, ', ') AS account_no,
           STRING_AGG(x.acc_name, ', ') AS account_name
    FROM (
        SELECT COALESCE(bp.code, gl.account_no) AS acc_no,
               COALESCE(bp.name, gl.account_name) AS acc_name
        FROM contra_accounting ca
        LEFT JOIN businesspartners bp ON CAST(ca.remarks AS VARCHAR(50)) = 'vendor' AND bp.id = ca.gl_account_id
        LEFT JOIN chart_accounts gl ON ISNULL(CAST(ca.remarks AS VARCHAR(50)),'') <> 'vendor' AND gl.id = ca.gl_account_id
        WHERE ca.contra_id = c.id AND ISNULL(ca.credit,0) > 0   -- CHANGED: was debit
    ) x
) d
OUTER APPLY (   -- cr = TO names (now Debit lines)
    SELECT STRING_AGG(x.acc_no, ', ') AS account_no,
           STRING_AGG(x.acc_name, ', ') AS account_name
    FROM (
        SELECT COALESCE(bp.code, gl.account_no) AS acc_no,
               COALESCE(bp.name, gl.account_name) AS acc_name
        FROM contra_accounting ca
        LEFT JOIN businesspartners bp ON CAST(ca.remarks AS VARCHAR(50)) = 'vendor' AND bp.id = ca.gl_account_id
        LEFT JOIN chart_accounts gl ON ISNULL(CAST(ca.remarks AS VARCHAR(50)),'') <> 'vendor' AND gl.id = ca.gl_account_id
        WHERE ca.contra_id = c.id AND ISNULL(ca.debit,0) > 0    -- CHANGED: was credit
    ) x
) cr
WHERE c.posting_date BETWEEN @from_date AND @to_date
  AND ISNULL(c.is_active, 1) = 1
  ${accountFilterClause}
ORDER BY c.posting_date, c.contra_no
        `);
    return result.recordset;
  } catch (error) {
    console.error('Error fetching contra report:', error);
    throw new Error('Error fetching contra report');
  }
}

}

module.exports = Contra;