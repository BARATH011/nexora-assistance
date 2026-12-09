const getConnection = require('../server'); // Database connection module
const sql = require('mssql');

class OutgoingPayments {
  static tablename = 'outgoing_payments';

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
        .input('outgoing_no', sql.NVarChar, data.outgoing_no.toString())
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
        .input('branch_id', sql.Int, data.branch_id ? parseInt(data.branch_id) : null)
        .input('sales_emp_id', sql.Int, data.sales_emp_id ? parseInt(data.sales_emp_id) : null)
        .input('created_by', sql.Int, data.created_by)
        .input('created_at', sql.DateTime, new Date())
        .input('updated_by', sql.Int, data.updated_by || null)
        .input('updated_at', sql.DateTime, data.updated_at || null)
        .query(`
          INSERT INTO ${this.tablename} (bp_type, vendor_id, name, bill_to, contact_person_id, bp_project_id, 
            outgoing_no, reference, transaction_no, posting_date, due_date, document_date, 
            payment_on_account, payment_amount, total_amount, open_balance, remarks, journal_remarks, applied_amount,
          created_by, created_at, updated_by, updated_at, branch_id, sales_emp_id)
          VALUES (@bp_type, @vendor_id, @name, @bill_to, @contact_person_id, @bp_project_id,
            @outgoing_no, @reference, @transaction_no, @posting_date, @due_date, @document_date, 
            @payment_on_account, @payment_amount, @total_amount, @open_balance, @remarks, @journal_remarks, @applied_amount,
            @created_by, @created_at, @updated_by, @updated_at, @branch_id, @sales_emp_id);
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

  // Retrieve a single incoming payment by ID
  static async getById(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`SELECT [id]
        ,[bp_type]
        ,[vendor_id]
        ,[name]
        ,[bill_to]
        ,[contact_person_id]
        ,[bp_project_id]
        ,[outgoing_no]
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
        ,[status]
        ,[created_by]
        ,[created_at]
        ,[updated_by]
        ,[updated_at]
        ,[applied_amount]
        ,[branch_id]
        ,[sales_emp_id]
        ,[cancel_remarks]
        ,(SELECT CONCAT(ISNULL(e.first_name, ''), ' ', ISNULL(e.last_name, '')) FROM employee e WHERE e.id = ${this.tablename}.sales_emp_id) as sales_emp_name
        ,(SELECT bs.name FROM branch_details bs WHERE bs.id = ${this.tablename}.branch_id) as branch_name
        FROM ${this.tablename} WHERE id = @id`);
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
      await request
        .input('id', sql.Int, id)
        .input('bp_type', sql.NVarChar, data.bp_type)
        .input('vendor_id', sql.Int, data.vendor_id)
        .input('name', sql.NVarChar, data.name)
        .input('bill_to', sql.NVarChar, data.bill_to || null)
        .input('contact_person_id', sql.NVarChar, data.contact_person_id || null)
        .input('bp_project_id', sql.NVarChar, data.bp_project_id || null)
        .input('outgoing_no', sql.NVarChar, data.outgoing_no || null)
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
        .input('branch_id', sql.Int, data.branch_id ? parseInt(data.branch_id) : null)
        .input('sales_emp_id', sql.Int, data.sales_emp_id ? parseInt(data.sales_emp_id) : null)
        .input('updated_by', sql.Int, data.updated_by)
        .input('updated_at', sql.DateTime, new Date())
        .query(`
          UPDATE ${this.tablename} SET 
            bp_type = @bp_type, vendor_id = @vendor_id, name = @name, bill_to = @bill_to, 
            contact_person_id = @contact_person_id, bp_project_id = @bp_project_id, outgoing_no = @outgoing_no, 
            reference = @reference, transaction_no = @transaction_no, posting_date = @posting_date, 
            due_date = @due_date, document_date = @document_date, payment_on_account = @payment_on_account, 
            payment_amount = @payment_amount, total_amount = @total_amount, open_balance = @open_balance, applied_amount = @applied_amount,
            remarks = @remarks, journal_remarks = @journal_remarks, branch_id = @branch_id, sales_emp_id = @sales_emp_id, updated_by = @updated_by,
            updated_at = @updated_at
          WHERE id = @id`);
    } catch (error) {
      throw new Error(`Error updating incoming payment: ${error.message}`);
    }
  }

  // Delete an incoming payment record
  static async delete(id, req, transaction) {
    try {
      const pool = await getConnection(req);
      const request = transaction ? new sql.Request(transaction) : pool.request();
      await request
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

      // Apply invoice_no filter only if it's provided
      if (dataFilter.search !== null && dataFilter.search !== undefined && dataFilter.search !== '') {
        query += ` AND outgoing_no = @outgoing_no`;
        countQuery += ` AND outgoing_no = @outgoing_no`;
        request.input("outgoing_no", sql.Int, dataFilter.search);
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
      query += ` ORDER BY id desc OFFSET @offset ROWS FETCH NEXT @perPage ROWS ONLY`;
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

        .query(`SELECT outgoing_no FROM ${this.tablename}   ORDER BY id DESC`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching purchase request: ${error.message}`);
    }
  }

  static async updateJournalID(id, journal_id, req, transaction) {
    try {
      const pool = await getConnection(req);
      const request = transaction ? new sql.Request(transaction) : pool.request();
      const result = await request
        .input('id', sql.Int, id)
        .input('transaction_no', sql.Int, journal_id)
        .query(`
        UPDATE ${this.tablename} SET
        transaction_no = @transaction_no
          WHERE id = @id
          `);

      return result.rowsAffected[0];
    } catch (err) {
      console.error('Error updating outgoing payment:', err);
      throw new Error('Error updating outgoing payment');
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
        ,[outgoing_no]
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
        ,[status]
        ,[applied_amount]
        ,[branch_id]
        ,[sales_emp_id]
        ,[cancel_remarks]
        ,(SELECT CONCAT(ISNULL(e.first_name, ''), ' ', ISNULL(e.last_name, '')) FROM employee e WHERE e.id = ${this.tablename}.sales_emp_id) as sales_emp_name
        FROM ${this.tablename} WHERE outgoing_no = @document_no`);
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
                      outgoing_no as document_no,
                      ROW_NUMBER() OVER (ORDER BY id) AS row_num
                  FROM ${this.tablename} 
              ),
              first_invoice AS (
                  SELECT TOP 1 
                      id AS first_id,
                      outgoing_no AS first_document_no
                  FROM ${this.tablename}
                  ORDER BY id ASC
              ),
              last_invoice AS (
                  SELECT TOP 1 
                      id AS last_id,
                      outgoing_no AS last_document_no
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
                  WHERE document_id = 52 ORDER BY id DESC
                  UNION ALL
                  SELECT TOP 1 CAST((document_no +1) AS nvarchar) as document_no FROM ranked_invoices WHERE NOT EXISTS (
                        SELECT 1 FROM document_numbering WHERE document_id = 52 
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
          ,A.[outgoing_no] as document_no
           ,'IP' as [document_type]
          ,FORMAT(A.document_date, 'yyyy-MM-dd') as [document_date]
           ,DATEDIFF(DAY, GETDATE(), A.due_date) AS overdue_days
          ,A.[id] as [document_id]
          ,A.[total_amount]  
          ,(A.total_amount*-1) as amount
         FROM ${this.tablename} as A LEFT JOIN outgoing_payments_items AS B ON A.id = B.outgoing_payment_id where B.gl_account_id=@account_id`);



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

  static async closeEntry(id, userId, req, transaction) {
  const pool = await getConnection(req);

  const request = transaction
    ? new sql.Request(transaction)
    : pool.request();

  await request
    .input('id', sql.Int, id)
     .input('updated_by', sql.Int, userId)

    .query(`
      UPDATE outgoing_payments
      SET 
        status = 'Closed',
            updated_by = @updated_by
      WHERE id = @id AND status = 'Open'
    `);

  return true;
}

static async updateChequeClearedDates(items, req, transaction) {
  try {
    const pool = await getConnection(req);
    const request = new sql.Request(transaction);

    for (const item of items) {
  const { document_id, document_type, cleared_date } = item;

      // if (!documentId || !documentType || !clearedDate) {
      //   console.log("⛔ Skipped — Missing data", item);
      //   continue;
      // }

      console.log(`🔍 Checking Cleared Date Update for Document: ${document_id} (${document_type})`);

     

      // 1️⃣ Get Outgoing Payment base_id
      const opResult = await request
        .input("documentId", sql.Int, document_id)
        .input("documentType", sql.VarChar, document_type)
        .query(`
          SELECT A.id AS base_id
          FROM outgoing_payments A
          LEFT JOIN journal_entry AS B ON B.id=A.transaction_no
          LEFT JOIN bank_reconciliation_items C 
                 ON C.document_id = B.id 
                AND C.document_type = @documentType
          WHERE C.document_id = @documentId
        `);

      if (opResult.recordset.length === 0) {
        console.log("❌ No OP base_id found for", document_id);
        continue;
      }

      const baseId = opResult.recordset[0].base_id;
      console.log(`✅ Found OP Base ID: ${baseId}`);

      // 2️⃣ Get Payment Means Header
      const pmResult = await request
        .input("baseId", sql.Int, baseId)
        .query(`
          SELECT id 
          FROM payment_means 
          WHERE base_id = @baseId
        `);

      if (pmResult.recordset.length === 0) {
        console.log("❌ No payment_means found for base_id:", baseId);
        continue;
      }

      const paymentMeansId = pmResult.recordset[0].id;
      console.log(`💳 Payment Means ID: ${paymentMeansId}`);

      // 3️⃣ Update Cheque Cleared Date
      const updateResult = await request
        .input("paymentMeansId", sql.Int, paymentMeansId)
        .input("clearedDate", sql.Date, cleared_date)
        .query(`
          UPDATE pm_check_details 
          SET cleared_date = @clearedDate
          WHERE payment_means_id = @paymentMeansId
        `);

      console.log(`✅ Cleared Date updated for paymentMeansId: ${paymentMeansId}`);
    }

  } catch (error) {
    throw new Error(`Error updating cleared dates: ${error.message}`);
  }
}


}

module.exports = OutgoingPayments;
