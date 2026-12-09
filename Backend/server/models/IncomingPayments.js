const getConnection = require('../server'); // Database connection module
const sql = require('mssql');

class IncomingPayments {
  static tablename = 'incoming_payments';
  // Create a new incoming payment record
  static async create(data, req, transaction) {

    try {
      const pool = await getConnection(req);
      const request = transaction ? new sql.Request(transaction) : pool.request();
      const result = await request
        .input('bp_type', sql.NVarChar, data.bp_type)
        .input('vendor_id', sql.Int, data.vendor_id || null)
        .input('name', sql.NVarChar, data.name || null)
        .input('bill_to', sql.NVarChar, data.bill_to || null)
        .input('contact_person_id', sql.NVarChar, data?.contact_person_id != "" ? data?.contact_person_id.toString() : null || null)
        .input('bp_project_id', sql.NVarChar, data.bp_project_id || null)
        .input('incoming_no', sql.NVarChar, data.incoming_no.toString())
        .input('reference', sql.NVarChar, data.reference || null)
        .input('transaction_no', sql.NVarChar, data.transaction_no || null)
        .input('posting_date', sql.Date, data.posting_date || null)
        .input('due_date', sql.Date, data.due_date || null)
        .input('document_date', sql.Date, data.document_date || null)
        .input('payment_on_account', sql.Bit, data.payment_on_account || null)
        .input('payment_amount', sql.Float, data.payment_amount || null)
        .input('total_amount', sql.Float, data.total_amount || null)
        .input('applied_amount', sql.Float, data.applied_amount || null)

        .input('open_balance', sql.Float, data.open_balance || null)
        .input('remarks', sql.NVarChar, data.remarks || null)
        .input('journal_remarks', sql.NVarChar, data.journal_remarks || null)
        .input('branch_showroom_id', sql.Int, data.branch_showroom_id || null)  
        .input('sales_emp_id', sql.Int, data.sales_emp_id || null)
        .input('created_by', sql.Int, data.created_by)
        .input('created_at', sql.DateTime, new Date())
        .input('updated_by', sql.Int, data.updated_by || null)
        .input('updated_at', sql.DateTime, data.updated_at || null)
        .query(`
          INSERT INTO ${this.tablename} (bp_type, vendor_id, name, bill_to, contact_person_id, bp_project_id, 
            incoming_no, reference, transaction_no, posting_date, due_date, document_date, 
            payment_on_account, payment_amount, total_amount, open_balance, remarks, journal_remarks, applied_amount,
            created_by, created_at, updated_by, updated_at, branch_showroom_id, sales_emp_id)
          VALUES (@bp_type, @vendor_id, @name, @bill_to, @contact_person_id, @bp_project_id, 
            @incoming_no, @reference, @transaction_no, @posting_date, @due_date, @document_date, 
            @payment_on_account, @payment_amount, @total_amount, @open_balance, @remarks, @journal_remarks, @applied_amount,
            @created_by, @created_at, @updated_by, @updated_at, @branch_showroom_id, @sales_emp_id);
          SELECT SCOPE_IDENTITY() AS id`);
      return result.recordset[0].id;
    } catch (error) {
      throw new Error(`Error creating incoming payment: ${error.message}`);
    }
  }

  // Retrieve all incoming payments
  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching incoming payments: ${error.message}`);
    }
  }

static async getById(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`SELECT 
        ip.[id]
        ,ip.[bp_type]
        ,ip.[vendor_id]
        ,ip.[name]
        ,ip.[bill_to]
        ,ip.[contact_person_id]
        ,ip.[bp_project_id]
        ,ip.[incoming_no]
        ,ip.[reference]
        ,ip.[transaction_no]
        ,FORMAT(ip.posting_date, 'yyyy-MM-dd') as [posting_date]
        ,FORMAT(ip.due_date, 'yyyy-MM-dd') as [due_date]
        ,FORMAT(ip.document_date, 'yyyy-MM-dd') as [document_date]
        ,ip.[payment_on_account]
        ,ip.[payment_amount]
        ,ip.[total_amount]
        ,ip.[open_balance]
        ,ip.[remarks]
        ,ip.[journal_remarks]
        ,ip.[status]
        ,ip.[created_by]
        ,ip.[created_at]
        ,ip.[updated_by]
        ,ip.[updated_at]
        ,ip.[branch_showroom_id]
        ,ip.[sales_emp_id]  
        ,ip.[applied_amount]
        ,ip.[cancel_remarks]
        ,bs.name as branch_showroom_name
       ,CONCAT(ISNULL(e.first_name, ''), ' ', ISNULL(e.last_name, '')) as sales_emp_name
        FROM ${this.tablename} ip
        LEFT JOIN branch_details bs ON ip.branch_showroom_id = bs.id
        LEFT JOIN employee e ON ip.sales_emp_id = e.id  
        WHERE ip.id = @id`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching incoming payment by ID: ${error.message}`);
    }
}

  // Update an existing incoming payment record
  static async update(id, data, req, transaction) {
    try {
      const pool = await getConnection(req);
      const request = transaction ? new sql.Request(transaction) : pool.request();
      const result = await request
        .input('id', sql.Int, id)
        .input('bp_type', sql.NVarChar, data.bp_type)
        .input('vendor_id', sql.Int, data.vendor_id)
        .input('name', sql.NVarChar, data.name)
        .input('bill_to', sql.NVarChar, data.bill_to || null)
        .input('contact_person_id', sql.NVarChar, data.contact_person_id || null)
        .input('bp_project_id', sql.NVarChar, data.bp_project_id || null)
        .input('incoming_no', sql.NVarChar, data.incoming_no || null)
        .input('reference', sql.NVarChar, data.reference || null)
        .input('transaction_no', sql.NVarChar, data.transaction_no || null)
        .input('posting_date', sql.Date, data.posting_date || null)
        .input('due_date', sql.Date, data.due_date || null)
        .input('document_date', sql.Date, data.document_date || null)
        .input('payment_on_account', sql.Bit, data.payment_on_account || null)
        .input('payment_amount', sql.Float, data.payment_amount || null)
        .input('total_amount', sql.Float, data.total_amount || null)
        .input('applied_amount', sql.Float, data.applied_amount || null)
        .input('open_balance', sql.Float, data.open_balance || null)
        .input('remarks', sql.NVarChar, data.remarks || null)
        .input('journal_remarks', sql.NVarChar, data.journal_remarks || null)
        .input('branch_showroom_id', sql.Int, data.branch_showroom_id || null)
        .input('sales_emp_id', sql.Int, data.sales_emp_id || null)
        .input('updated_by', sql.Int, data.updated_by)
        .input('updated_at', sql.DateTime, new Date())
        .query(`
          UPDATE ${this.tablename} SET 
            bp_type = @bp_type, vendor_id = @vendor_id, name = @name, bill_to = @bill_to, 
            contact_person_id = @contact_person_id, bp_project_id = @bp_project_id, incoming_no = @incoming_no, 
            reference = @reference, transaction_no = @transaction_no, posting_date = @posting_date, 
            due_date = @due_date, document_date = @document_date, payment_on_account = @payment_on_account, 
            payment_amount = @payment_amount, total_amount = @total_amount, open_balance = @open_balance, applied_amount = @applied_amount,
            remarks = @remarks, journal_remarks = @journal_remarks, branch_showroom_id = @branch_showroom_id, sales_emp_id = @sales_emp_id, updated_by = @updated_by, 
            updated_at = @updated_at
          WHERE id = @id`);
    } catch (error) {
      throw new Error(`Error updating incoming payment: ${error.message}`);
    }
  }

    // Update ONLY Branch and Sales Employee (no financial / journal changes)
  static async updateBranchSalesEmp(id, data, req, transaction) {
    try {
      const pool = await getConnection(req);
      const request = transaction ? new sql.Request(transaction) : pool.request();
      await request
        .input('id', sql.Int, id)
        .input('branch_showroom_id', sql.Int, data.branch_showroom_id || null)
        .input('sales_emp_id', sql.Int, data.sales_emp_id || null)
        .input('updated_by', sql.Int, data.updated_by || null)
        .input('updated_at', sql.DateTime, new Date())
        .query(`
          UPDATE ${this.tablename} SET
            branch_showroom_id = @branch_showroom_id,
            sales_emp_id = @sales_emp_id,
            updated_by = ISNULL(@updated_by, updated_by),
            updated_at = @updated_at
          WHERE id = @id`);
    } catch (error) {
      throw new Error(`Error updating branch / sales employee: ${error.message}`);
    }
  }
  

  // Delete an incoming payment record
  static async delete(id, req) {
    try {
      const pool = await getConnection(req);
      await pool.request()
        .input('id', sql.Int, id)
        .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
    } catch (error) {
      throw new Error(`Error deleting incoming payment: ${error.message}`);
    }
  }

  static async getAllSearch(dataFilter, req) {
    try {
      console.log("dataFilter:", dataFilter);
      const pool = await getConnection(req);
      let query = `SELECT * FROM ${this.tablename} WHERE (posting_date BETWEEN @startDate AND @endDate)`;
      let countQuery = `SELECT COUNT(*) AS totalRecords FROM ${this.tablename} WHERE (posting_date BETWEEN @startDate AND @endDate)`;
      let request = pool.request();

      // Search across all visible columns
      const searchText = (dataFilter.search ?? '').toString().trim();
      if (searchText !== '') {
        if (/^\d+$/.test(searchText)) {
          // Purely numeric search: match the Incoming No exactly (so "407" returns only 407)
          const exactClause = ` AND CAST(incoming_no AS NVARCHAR(50)) = @searchExact`;
          query += exactClause;
          countQuery += exactClause;
          request.input("searchExact", sql.NVarChar, searchText);
        } else {
          const searchClause = ` AND (
              CAST(incoming_no AS NVARCHAR(50)) LIKE @search
              OR name            LIKE @search
              OR journal_remarks LIKE @search
              OR reference       LIKE @search
              OR remarks         LIKE @search
              OR status          LIKE @search
              OR cancel_remarks  LIKE @search
              OR FORMAT(posting_date, 'dd-MMM-yyyy', 'en-US') LIKE @search
          )`;
          query += searchClause;
          countQuery += searchClause;
          // escape LIKE wildcards typed by the user (%, _, [)
          request.input("search", sql.NVarChar, '%' + searchText.replace(/[%_\[]/g, '[$&]') + '%');
        }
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
      console.error('Error retrieving material invoices:', err);
      throw new Error('Error retrieving material invoices');
    }
  }

  static async getLastItem(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()

        .query(`SELECT incoming_no FROM ${this.tablename}   ORDER BY id DESC`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching purchase request: ${error.message}`);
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
      console.error('Error updating incoming payment:', err);
      throw new Error('Error updating incoming payment');
    }
  }

static async getSearchDocumentNo(document_no, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('document_no', sql.Int, document_no)
        .query(`SELECT 
        ip.[id]
        ,ip.[bp_type]
        ,ip.[vendor_id]
        ,ip.[name]
        ,ip.[bill_to]
        ,ip.[contact_person_id]
        ,ip.[bp_project_id]
        ,ip.[incoming_no]
        ,ip.[reference]
        ,ip.[transaction_no]
        ,FORMAT(ip.posting_date, 'yyyy-MM-dd') as [posting_date]
        ,FORMAT(ip.due_date, 'yyyy-MM-dd') as [due_date]
        ,FORMAT(ip.document_date, 'yyyy-MM-dd') as [document_date]
        ,ip.[payment_on_account]
        ,ip.[payment_amount]
        ,ip.[total_amount]
        ,ip.[open_balance]
        ,ip.[remarks]
        ,ip.[journal_remarks]
        ,ip.[status]
        ,ip.[branch_showroom_id]
        ,ip.[sales_emp_id]
        ,ip.[created_by]
        ,ip.[created_at]
        ,ip.[updated_by]
        ,ip.[updated_at]
        ,ip.[applied_amount]
        ,ip.[cancel_remarks]
        ,bs.name as branch_showroom_name
        ,CONCAT(ISNULL(e.first_name, ''), ' ', ISNULL(e.last_name, '')) as sales_emp_name
        FROM ${this.tablename} ip
        LEFT JOIN branch_details bs ON ip.branch_showroom_id = bs.id
        LEFT JOIN employee e ON ip.sales_emp_id = e.id
        WHERE ip.incoming_no = @document_no`);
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
      throw new Error(`Error fetching purchase invoice: ${error.message}`);
    }
  }   

  static async cancelEntry(id, userId, req, transaction, cancel_remarks = null) {
    try {
      const pool = await getConnection(req);
      const remarks = cancel_remarks ?? (req?.body?.cancel_remarks || req?.body?.cancelRemarks || '');
      let request = transaction ? new sql.Request(transaction) : pool.request();

      let result = await request
        .input('id', sql.Int, id)
        .input('updated_by', sql.Int, userId)
        .input('cancel_remarks', sql.NVarChar(sql.MAX), remarks ? remarks.toString() : null)
        .query(`
          UPDATE ${this.tablename}
          SET
            status = 'Cancelled',
            updated_by = @updated_by,
            cancel_remarks = @cancel_remarks
          WHERE id = @id
        `);

      return result;
    } catch (error) {
      throw new Error(`Error updating ${this.tablename}: ${error.message}`);
    }
  }


async closeEntry(id, userId, req, transaction) {
  try {
    const poolRequest = transaction
      ? new sql.Request(transaction)
      : new sql.Request(await getConnection(req));

    await poolRequest
      .input('id', sql.Int, id)
      .input('updated_by', sql.Int, userId)
      .input('status', sql.NVarChar, 'Closed')
      .query(`
        UPDATE incoming_payments
        SET 
          status = @status,
          updated_by = @updated_by
        WHERE id = @id
      `);

    return true;
  } catch (error) {
    throw new Error(`Error closing incoming payment: ${error.message}`);
  }
}



}

module.exports = IncomingPayments;
