const getConnection = require('../server');
const sql = require('mssql');

class PaymentCheck {
  static tableName = 'payment_check';

  static async getAll(req) {
    const pool = await getConnection(req);
    const result = await pool.request().query(`SELECT * FROM ${this.tableName}`);
    return result.recordset;
  }

  static async getById(id, req) {
    const pool = await getConnection(req);
    const result = await pool.request()
      .input('id', sql.Int, id)
      .query(`SELECT
    A.[id],
    A.[vendor_id],
    A.[bank_gl_account_id],
    A.[reference_no],
    FORMAT(A.[posting_date], 'yyyy-MM-dd') AS [posting_date],
    A.[trans_no],
    A.[journal_remarks],
    A.[amt_wrds],
    A.[total],
    A.[amount_due],
    FORMAT(A.[due_date], 'yyyy-MM-dd') AS [due_date],
    A.[endors],
    A.[country_id],
    A.[bank_id],
    A.[account_id],
    A.[branch],
    A.[check_no],
    FORMAT(A.[cheque_date], 'yyyy-MM-dd') AS [cheque_date],
    A.[chkpayment_no],
    A.[type],
    B.[name] AS [vendor_name],
    B.[code] AS [code],
	C.account_no,
	C.account_name
FROM [payment_check] AS A
LEFT JOIN [businesspartners] AS B ON B.[id] = A.[vendor_id]
LEFT JOIN chart_accounts AS C ON C.[id] = A.[bank_gl_account_id]
WHERE A.[id] = @id;
`);
    return result.recordset[0];
  }
static async getAllSearch(dataFilter, req) {
  try {
    console.log("🟢 dataFilter:", dataFilter);

    const pool = await getConnection(req);

    // Base queries
    let query = `
      SELECT 
        A.*, 
        (SELECT name FROM businesspartners WHERE id = A.vendor_id) AS vendor_name 
      FROM ${this.tableName} AS A 
      WHERE (A.posting_date BETWEEN @startDate AND @endDate)
    `;

    let countQuery = `
      SELECT COUNT(*) AS totalRecords 
      FROM ${this.tableName} AS A 
      WHERE (A.posting_date BETWEEN @startDate AND @endDate)
    `;

    const request = pool.request();

    // 🔹 Filter by chkpayment_no (search)
    if (dataFilter.search && dataFilter.search.trim() !== '') {
      query += ` AND A.chkpayment_no = @chkpayment_no`;
      countQuery += ` AND A.chkpayment_no = @chkpayment_no`;
      request.input("chkpayment_no", sql.Int, dataFilter.search);
    }

    // 🔹 Filter by status
    if (dataFilter.status && dataFilter.status !== 'All') {
      query += ` AND A.status = @status`;
      countQuery += ` AND A.status = @status`;
      request.input("status", sql.NVarChar, dataFilter.status);
    }

    // 🔹 Filter by type
    if (dataFilter.type && dataFilter.type !== 'All') {
      query += ` AND A.type = @type`;
      countQuery += ` AND A.type = @type`;
      request.input("type", sql.NVarChar, dataFilter.type);
    }

    // 🔹 Date range
    request
      .input("startDate", sql.Date, dataFilter.startDate)
      .input("endDate", sql.Date, dataFilter.endDate);

    // 🔹 Pagination setup
    const perPage = dataFilter.perPage || 10;
    const currentPage = dataFilter.currentPage || 1;
    const offset = (currentPage - 1) * perPage;

    query += ` ORDER BY A.id DESC OFFSET @offset ROWS FETCH NEXT @perPage ROWS ONLY`;
    request.input("offset", sql.Int, offset).input("perPage", sql.Int, perPage);

    // 🧠 Debug info
    console.log("🟩 Table Name:", this.tableName);
    console.log("🔍 Main Query:", query);
    console.log("🔢 Count Query:", countQuery);
    console.log("📦 Params:", {
      startDate: dataFilter.startDate,
      endDate: dataFilter.endDate,
      chkpayment_no: dataFilter.search || null,
      status: dataFilter.status || null,
      type: dataFilter.type || null,
      offset,
      perPage
    });

    // 🔸 Execute count query
    const countResult = await request.query(countQuery);
    const totalRecords = countResult.recordset[0].totalRecords;
    const totalPages = Math.ceil(totalRecords / perPage);

    // 🔸 Execute main query
    const result = await request.query(query);
    const recordset = result.recordset;

    console.log(`✅ Query Success — Fetched ${recordset.length} rows`);

    return {
      records: recordset,
      totalPages,
      totalRecords,
      currentPage,
      perPage
    };
  } catch (err) {
    console.error('❌ Error retrieving Payment Check:', err);
    throw new Error('Error retrieving Payment Check: ' + err.message);
  }
}



  static async getLastItem(req) {
    const pool = await getConnection(req);
    const result = await pool.request().query(`SELECT TOP 1 * FROM ${this.tableName} ORDER BY id DESC`);
    return result.recordset[0];
  }

  static async insertOrUpdate(data, user_id, req) {
  const pool = await getConnection(req);
  const request = pool.request();

  // Ensure bank_gl_account_id is a string or null
  const bankGlAccountId =
    data.bank_gl_account_id != null && data.bank_gl_account_id !== ''
      ? String(data.bank_gl_account_id)
      : null;

  const result = await request
    .input('id', sql.Int, data.id || null)
    .input('vendor_id', sql.Int, data.vendor_id || null)
    .input('chkpayment_no', sql.NVarChar(sql.MAX), data.chkpayment_no ? data.chkpayment_no.toString() : null)
    .input('bank_gl_account_id', sql.Int, data.bank_gl_account_id || null)
    .input('reference_no', sql.NVarChar(255), data.reference_no || null)
    .input('posting_date', sql.Date, data.posting_date || null)
    .input('trans_no', sql.NVarChar(255), data.trans_no || null)
    .input('journal_remarks', sql.NVarChar(sql.MAX), data.journal_remarks || null)
    .input('amt_wrds', sql.NVarChar(sql.MAX), data.amt_wrds || null)
    .input('total', sql.Float, data.total || 0)
    .input('amount_due', sql.Float, data.amount_due || 0)
    .input('due_date', sql.Date, data.due_date || null)
    .input('endors', sql.NVarChar(50), data.endors || null)
    .input('country_id', sql.Int, data.country_id || null)
    .input('bank_id', sql.Int, data.bank_id || null)
    .input('account_id', sql.NVarChar(50), data.account_id ? String(data.account_id) : null)
    .input('branch', sql.NVarChar(50), data.branch || null)
    .input('check_no', sql.NVarChar(50), data.check_no ? String(data.check_no) : null)
    .input('cheque_date', sql.Date, data.cheque_date || null)
    .input('type', sql.NVarChar(255), data.type || null)

    .query(`
      MERGE ${this.tableName} AS target
      USING (SELECT @id AS id) AS source
      ON target.id = source.id
      WHEN MATCHED THEN
        UPDATE SET
          vendor_id = @vendor_id,
          chkpayment_no = @chkpayment_no,
          bank_gl_account_id = @bank_gl_account_id,
          reference_no = @reference_no,
          posting_date = @posting_date,
          trans_no = @trans_no,
          journal_remarks = @journal_remarks,
          amt_wrds = @amt_wrds,
          total = @total,
          amount_due = @amount_due,
          due_date = @due_date,
          endors = @endors,
          country_id = @country_id,
          bank_id = @bank_id,
          account_id = @account_id,
          branch = @branch,
          check_no = @check_no,
          cheque_date = @cheque_date,
          type=@type

      WHEN NOT MATCHED THEN
        INSERT (
          vendor_id, chkpayment_no, bank_gl_account_id, reference_no, posting_date, trans_no, journal_remarks, amt_wrds,
          total, amount_due, due_date, endors, country_id, bank_id, account_id, branch, check_no, cheque_date,type
        )
        VALUES (
          @vendor_id, @chkpayment_no, @bank_gl_account_id, @reference_no, @posting_date, @trans_no, @journal_remarks, @amt_wrds,
          @total, @amount_due, @due_date, @endors, @country_id, @bank_id, @account_id, @branch, @check_no, @cheque_date,@type
        );
      SELECT SCOPE_IDENTITY() AS id;
    `);

  return result.recordset[0].id;
}

  static async delete(id, req) {
    const pool = await getConnection(req);
    await pool.request().input('id', sql.Int, id)
      .query(`DELETE FROM ${this.tableName} WHERE id = @id`);
  }

 static async updateChequeClearedDates(items, req, transaction) {
  try {
    const pool = await getConnection(req);
    const request = new sql.Request(transaction);

    for (const item of items) {
      const { document_id, document_type, cleared_date } = item;

      if (!document_id || !document_type || !cleared_date) {
        console.log("⛔ Skipped — Missing data", item);
        continue;
      }

      console.log(`🔍 Processing: ${document_id} (${document_type})`);

      let base_type = "";
      let base_id = null;

      // ✅ 1. Find base_id based on document_type
      if (document_type === "OP") {
        base_type = "outgoing_payments";

        const result = await request
          .input("docId", sql.Int, document_id)
          .query(`
            SELECT A.id AS base_id
            FROM outgoing_payments A
            LEFT JOIN journal_entry B ON B.id = A.transaction_no
            LEFT JOIN bank_reconciliation_items AS C ON C.document_id=B.id and C.document_type=@base_type
            WHERE C.id = @docId
          `);

        base_id = result.recordset[0]?.base_id;

      } else if (document_type === "IP") {
        base_type = "incoming_payments";

        const result = await request
          .input("docId", sql.Int, document_id)
          .query(`
            SELECT A.id AS base_id
            FROM incoming_payments A
            LEFT JOIN journal_entry B ON B.id = A.transaction_no
            LEFT JOIN bank_reconciliation_items AS C ON C.document_id=B.id and C.document_type=@base_type
            WHERE C.id = @docId
          `);

        base_id = result.recordset[0]?.base_id;

      } else if (document_type === "JE") {
        base_type = "journal_entry";
        base_id = document_id; // direct
      } else {
        console.log(`⛔ Unknown document_type: ${document_type}, skipped`);
        continue;
      }

      if (!base_id) {
        console.log(`❌ Base ID not found for ${document_type} ${document_id}`);
        continue;
      }

      // ✅ 2. Update payment_check table
      await request
        .input("base_id", sql.Int, base_id)
        .input("base_type", sql.VarChar, base_type)
        .input("cleared_date", sql.Date, cleared_date)
        .query(`
          UPDATE payment_check
          SET cleared_date = @cleared_date
          WHERE base_id = @base_id
            AND base_type = @base_type
        `);

      console.log(`✅ Cleared Date Updated: ${base_type} → ${base_id}`);
    }

  } catch (error) {
    throw new Error(`Error updating cleared dates in payment_check: ${error.message}`);
  }
}







}

module.exports = PaymentCheck;
