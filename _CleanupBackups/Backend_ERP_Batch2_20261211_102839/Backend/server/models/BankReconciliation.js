const getConnection = require('../server'); // Database connection module
const sql = require('mssql');

class BankReconciliation {
    static tablename = 'bank_reconciliation';
    // Create a new bank reconciliation record
    static async create(data, req, transaction) {
        
        try {
            const pool = await getConnection(req);
            const request = transaction ? new sql.Request(transaction) : pool.request();
            const result = await request
                .input('reconcile_no', sql.NVarChar, data.reconcile_no.toString())
                .input('gl_account_id', sql.Int, data.gl_account_id || null)
                .input('statement_end_date', sql.Date, data.statement_end_date || null)
                .input('posting_date', sql.Date, new Date() || null)
                .input('ending_statement_amount', sql.Decimal, data.ending_statement_amount || null)
                .input('last_reconciled_balance', sql.Decimal, data.last_reconciled_balance || null)
                .input('difference_amount', sql.Decimal, data.difference_amount || 0)
                .input('total_trans_amount', sql.Decimal, data.total_trans_amount || null)
                .input('transaction_no', sql.NVarChar, data.transaction_no || null)
                .input('status', sql.NVarChar, data.status || null)
                .input('remarks', sql.NVarChar, data.remarks || null)
                .input('prepared_by', sql.Int, data.journal_remarks || null)
                .input('created_by', sql.Int, data.created_by)
                .input('created_at', sql.DateTime, new Date())
                .input('updated_by', sql.Int, data.updated_by || null)
                .input('updated_at', sql.DateTime, data.updated_at || null)
                .query(`
          INSERT INTO ${this.tablename} ([reconcile_no]
           ,[gl_account_id]
           ,[statement_end_date]
           ,[ending_statement_amount]
           ,[posting_date]
           ,[last_reconciled_balance]
           ,[difference_amount]
           ,[total_trans_amount]
           ,[status]
           ,[prepared_by]
           ,[remarks]
           ,[created_by])
          VALUES (@reconcile_no, @gl_account_id, @statement_end_date, @ending_statement_amount, @posting_date, @last_reconciled_balance, @difference_amount, 
            @total_trans_amount, @status, @prepared_by, @remarks, @created_by);
          SELECT SCOPE_IDENTITY() AS id`);
            return result.recordset[0].id;
        } catch (error) {
            throw new Error(`Error creating bank reconciliation: ${error.message}`);
        }
    }

    // Retrieve all bank reconciliations
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching bank reconciliations: ${error.message}`);
        }
    }

    // Retrieve a single bank reconciliation by ID
    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT  [id]
                    ,[reconcile_no]
                    ,[gl_account_id]
                    ,FORMAT(statement_end_date, 'yyyy-MM-dd') as [statement_end_date]
                    ,FORMAT(posting_date, 'yyyy-MM-dd') as [posting_date]
                    ,[ending_statement_amount]
                    ,[last_reconciled_balance]
                    ,[difference_amount]
                    ,[total_trans_amount]
                    ,[status]
                    ,[prepared_by]
                    ,[remarks]
                    ,[created_by]
                    ,[created_at]
                    ,[updated_by]
                    ,[updated_at]
          FROM ${this.tablename} WHERE id = @id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching bank reconciliation by ID: ${error.message}`);
        }
    }

    static async getByAccountId(account_id, req){
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('account_id', sql.Int, account_id)
                .query(`SELECT TOP 1  *
          FROM ${this.tablename} WHERE gl_account_id = @account_id ORDER BY id DESC`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching bank reconciliation by ID: ${error.message}`);
        }
    }

    // Update an existing bank reconciliation record
    static async update(id, data, req, transaction) {
        try {
            const pool = await getConnection(req);
            const request = transaction ? new sql.Request(transaction) : pool.request();
            const result = await request
                .input('id', sql.Int, id)
                .input('reconcile_no', sql.NVarChar, data.reconcile_no)
                .input('gl_account_id', sql.Int, data.gl_account_id || null)
                .input('statement_end_date', sql.Date, data.statement_end_date || null)
                .input('ending_statement_amount', sql.Decimal, data.ending_statement_amount || null)
                .input('last_reconciled_balance', sql.Decimal, data.last_reconciled_balance || null)
                .input('difference_amount', sql.Decimal, data.difference_amount || null)
                .input('total_trans_amount', sql.Decimal, data.total_trans_amount || null)
                .input('transaction_no', sql.NVarChar, data.transaction_no || null)
                .input('status', sql.NVarChar, data.status || null)
                .input('remarks', sql.NVarChar, data.remarks || null)
                .input('prepared_by', sql.Int, data.journal_remarks || null)

                .input('updated_by', sql.Int, data.updated_by || null)
                .input('updated_at', sql.DateTime, new Date())
                .query(`
          UPDATE ${this.tablename} SET 
                [reconcile_no] = @reconcile_no
                ,[gl_account_id] = @gl_account_id
                ,[statement_end_date] = @statement_end_date
                ,[ending_statement_amount] = @ending_statement_amount
                ,[last_reconciled_balance] = @last_reconciled_balance
                ,[difference_amount] = @difference_amount
                ,[total_trans_amount] = @total_trans_amount
                ,[status] = @status
                ,[prepared_by] = @prepared_by
                ,[remarks] = @remarks
                
                ,[updated_by] = @updated_by
                ,[updated_at] = @updated_at
       
          WHERE id = @id`);
        } catch (error) {
            throw new Error(`Error updating bank reconciliation: ${error.message}`);
        }
    }

    // Delete an bank reconciliation record
    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            await pool.request()
                .input('id', sql.Int, id)
                .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
        } catch (error) {
            throw new Error(`Error deleting bank reconciliation: ${error.message}`);
        }
    }

    static async getAllSearch(dataFilter, req) {
        try {
            console.log("dataFilter:", dataFilter);
            const pool = await getConnection(req);
            let query = `SELECT * FROM ${this.tablename} WHERE (posting_date BETWEEN @startDate AND @endDate)`;
            let countQuery = `SELECT COUNT(*) AS totalRecords FROM ${this.tablename} WHERE (posting_date BETWEEN @startDate AND @endDate)`;
            let request = pool.request();

            // Apply invoice_no filter only if it's provided
            if (dataFilter.search !== null && dataFilter.search !== undefined && dataFilter.search !== '') {
                query += ` AND reconcile_no = @reconcile_no`;
                countQuery += ` AND reconcile_no = @reconcile_no`;
                request.input("reconcile_no", sql.Int, dataFilter.search);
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
            const perPage = dataFilter.perPage || 10; // Default items per page
            const currentPage = dataFilter.currentPage || 1; // Default to page 1
            const offset = (currentPage - 1) * perPage;

            // Add pagination to the query
            query += ` ORDER BY id DESC OFFSET @offset ROWS FETCH NEXT @perPage ROWS ONLY`;
            request
                .input("offset", sql.Int, offset)
                .input("perPage", sql.Int, perPage);

            // Print the constructed query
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
            console.error('Error retrieving bank reconciliation:', err);
            throw new Error('Error retrieving bank reconciliation');
        }
    }
static async getLastItem(req) {
    try {
        const pool = await getConnection(req);
        const result = await pool.request().query(`
            SELECT TOP 1 reconcile_no
            FROM ${this.tablename}
            ORDER BY reconcile_no DESC
        `);

        // If no data found, start at 1
        const lastNumber = result.recordset[0]?.reconcile_no || 0;

        // Convert to integer and increment
        const nextNumber = (parseInt(lastNumber) + 1).toString();

        return nextNumber;

    } catch (error) {
        throw new Error(`Error fetching bank reconciliation: ${error.message}`);
    }
}


    static async updateJournalID(id, journal_id, req, transaction) {
        try {
            const pool = await getConnection(req);
            // const result = await pool.request()
            let result = await (transaction ? new sql.Request(transaction) : pool.Request())

                .input('id', sql.Int, id)
                .input('transaction_no', sql.Int, journal_id)
                .query(`
        UPDATE ${this.tablename} SET
        transaction_no = @transaction_no
          WHERE id = @id
          `);

            return result.rowsAffected[0];
        } catch (err) {
            console.error('Error updating bank reconciliation:', err);
            throw new Error('Error updating bank reconciliation');
        }
    }

    static async getSearchDocumentNo(document_no, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('document_no', sql.Int, document_no)
                .query(`SELECT [id]
        ,[bp_type]
        ,[vendor_id]
        ,[name]
        ,[bill_to]
        ,[contact_person_id]
        ,[bp_project_id]
        ,[incoming_no]
        ,[reference]
        ,[transaction_no]
        ,FORMAT(posting_date, 'yyyy-MM-dd') as [posting_date]
        ,FORMAT(due_date, 'yyyy-MM-dd') as [due_date]
        ,FORMAT(document_date, 'yyyy-MM-dd') as [document_date]
        ,[payment_on_account]
        ,[payment_amount]
        ,[total_amount]
        ,[open_balance]
        ,[remarks]
        ,[journal_remarks]
        ,[created_by]
        ,[created_at]
        ,[updated_by]
        ,[updated_at]
        ,[applied_amount] FROM ${this.tablename} WHERE incoming_no = @document_no`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching ${this.tablename}: ${error.message}`);
        }
    }

    static async getFirstLastNextPrevDocumentNo(document_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('document_id', sql.Int, document_id)
                .query(` WITH ranked_invoices AS (
                  SELECT 
                      id,
                      incoming_no as document_no,
                      ROW_NUMBER() OVER (ORDER BY id) AS row_num
                  FROM ${this.tablename} 
              ),
              first_invoice AS (
                  SELECT TOP 1 
                      id AS first_id,
                      incoming_no AS first_document_no
                  FROM ${this.tablename}
                  ORDER BY id ASC
              ),
              last_invoice AS (
                  SELECT TOP 1 
                      id AS last_id,
                      incoming_no AS last_document_no
                  FROM ${this.tablename}
                  ORDER BY id DESC
              ),
              document_format AS (
                  SELECT  
                      TOP 1 CONCAT(
                          prefix, 
                          CASE WHEN is_year = 1 THEN CONCAT(seperator, year) ELSE '' END, 
                          seperator, 
                          RIGHT(CONCAT(REPLICATE('0', no_of_character), next_no), no_of_character),
                          CASE WHEN suffix <> '' THEN CONCAT(seperator, suffix) ELSE '' END 
                      ) AS document_no 
                  FROM document_numbering 
                  WHERE document_id = 51 ORDER BY id DESC
                  UNION ALL
                  SELECT TOP 1 CAST((document_no +1) AS nvarchar) as document_no FROM ranked_invoices WHERE NOT EXISTS (
                        SELECT 1 FROM document_numbering WHERE document_id = 51 
                    ) ORDER BY id DESC
              ),
              -- Main query that handles empty results
              final_result AS (
                  SELECT 
                      doc.id AS current_id,
                      doc.current_document_no,
                      doc.prev_id AS previous_id,
                      doc.previous_document_no,
                      doc.next_id,
                      doc.next_document_no,
                      first.first_id,
                      first.first_document_no,
                      last.last_id,
                      last.last_document_no,
                      df.document_no as next_new_document_no
                      
                  FROM first_invoice first
                  CROSS JOIN last_invoice last
                  CROSS JOIN document_format df
                  LEFT JOIN (
                      SELECT 
                          curr.id,
                          curr.document_no as current_document_no,
                          prev.id AS prev_id,
                          prev.document_no AS previous_document_no,
                          nxt.id AS next_id,
                          nxt.document_no AS next_document_no
                      FROM ranked_invoices curr 
                      LEFT JOIN ranked_invoices prev ON curr.row_num = prev.row_num + 1
                      LEFT JOIN ranked_invoices nxt ON curr.row_num = nxt.row_num - 1
                      WHERE curr.id = @document_id
                  ) AS doc ON 1=1
              )
              SELECT 
                  current_id,
                  current_document_no,
                  previous_id,
                  previous_document_no,
                  next_id,
                  next_document_no,
                  first_id,
                  first_document_no,
                  last_id,
                  last_document_no,
                  next_new_document_no
                  
              FROM final_result`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching ${this.tablename}: ${error.message}`);
        }
    }



    static async getCreditDebitByAccount(account_id, statement_date, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('account_id', sql.Int, account_id)
                .input('statement_date', sql.Date, statement_date)
                .query(`SELECT A.[id]
          ,A.[vendor_id]
          ,A.[incoming_no] as document_no
           ,'IP' as [document_type]
          ,FORMAT(A.document_date, 'yyyy-MM-dd') as [document_date]
           ,DATEDIFF(DAY, GETDATE(), A.due_date) AS overdue_days
          ,A.[id] as [document_id]
          ,A.[total_amount]  
          ,A.total_amount as amount
         FROM ${this.tablename} as A LEFT JOIN incoming_payments_items AS B ON A.id = B.incoming_payment_id where B.gl_account_id=@account_id`);

            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching bank reconciliation: ${error.message}`);
        }
    }
}

module.exports = BankReconciliation;
