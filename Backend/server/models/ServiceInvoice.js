const getConnection = require('../server');
const sql = require('mssql');

class ServiceInvoice {
  static tablename = 'service_invoice';

  /* ============================================================
     CREATE
     ============================================================ */
  static async create(data, req, transaction) {
    try {
      const pool = await getConnection(req);
      const request = transaction ? new sql.Request(transaction) : pool.request();

      const result = await request
        .input('service_invoice_no', sql.NVarChar(50),      data.service_invoice_no)
        .input('customer_id',        sql.Int,               data.customer_id)
        .input('customer_name',      sql.NVarChar(250),     data.customer_name || data.name || null)
        .input('name',               sql.NVarChar(250),     data.name || null)
        .input('status',             sql.NVarChar(50),      data.status || 'Open')
        .input('invoice_date',       sql.Date,              data.invoice_date)
        .input('posting_date',       sql.Date,              data.posting_date)
        .input('due_date',           sql.Date,              data.due_date || null)

        .input('service_start_date', sql.Date,              data.service_start_date || null)
        .input('service_end_date',   sql.Date,              data.service_end_date   || null)

        .input('amc_id',             sql.Int,               data.amc_id || data.pms_id || data.contract_id || null)
        .input('amc_no',             sql.NVarChar(50),      data.amc_no || data.pms_no || null)
        .input('amc_date',           sql.Date,              data.amc_date || data.pms_date || null)
        .input('contract_id',        sql.Int,               data.contract_id || null)
        .input('contract_status',    sql.NVarChar(50),      data.contract_status || null)
        .input('sales_invoice_no',   sql.NVarChar(50),      data.sales_invoice_no || null)

        .input('branch_location',    sql.NVarChar(250),     data.branch_location || null)
        .input('contact_person',     sql.NVarChar(250),     data.contact_person || null)
        .input('contact_person_id',  sql.Int,               data.contact_person_id || null)
        .input('mobile_number',      sql.NVarChar(50),      data.mobile_number || null)
        .input('email_id',           sql.NVarChar(100),     data.email_id || null)

        .input('gl_account_id',      sql.Int,               data.gl_account_id)
        .input('gl_account_no',      sql.NVarChar(50),      data.gl_account_no || null)
        .input('gl_account_name',    sql.NVarChar(250),     data.gl_account_name || null)
        .input('description',        sql.NVarChar(sql.MAX), data.description || null)
        .input('amount',             sql.Float,             data.amount || 0)

        .input('tax_rate_id',        sql.NVarChar(20),      data.tax_rate_id != null ? String(data.tax_rate_id) : '0')
        .input('tax_percentage',     sql.Float,             data.tax_percentage || 0)
        .input('tax_amount',         sql.Float,             data.tax_amount || 0)
        .input('round_off',          sql.Float,             data.round_off || 0)
        .input('total',              sql.Float,             data.total || 0)

        .input('branch_id',          sql.Int,               data.branch_id || null)
        .input('branch_showroom_id', sql.Int,               data.branch_showroom_id || null)
        .input('sales_emp_id',       sql.Int,               data.sales_emp_id || null)
        .input('owner_id',           sql.Int,               data.owner_id || null)
        .input('payment_term_id',    sql.Int,               data.payment_term_id || null)
        .input('service_engineer_id',   sql.Int,            data.service_engineer_id || null)
        .input('service_engineer_name', sql.NVarChar(250),  data.service_engineer_name || null)

        .input('narration',          sql.NVarChar(sql.MAX), data.narration || null)
        .input('remarks',            sql.NVarChar(sql.MAX), data.remarks || null)

        .input('created_by',         sql.Int,               data.created_by)
        .input('created_at',         sql.DateTime,          data.created_at || new Date())
        .input('paid_amount',        sql.Float,             data.paid_amount || 0)
        .input('balance_amount',     sql.Float,             data.total || 0)

        .query(`INSERT INTO ${this.tablename} (
          service_invoice_no, customer_id, customer_name, name, status,
          invoice_date, posting_date, due_date,
          service_start_date, service_end_date,
          amc_id, amc_no, amc_date, contract_id, contract_status, sales_invoice_no,
          branch_location, contact_person, contact_person_id, mobile_number, email_id,
          gl_account_id, gl_account_no, gl_account_name, description, amount,
          tax_rate_id, tax_percentage, tax_amount, round_off, total,
          branch_id, branch_showroom_id, sales_emp_id, owner_id, payment_term_id,
          service_engineer_id, service_engineer_name,
          narration, remarks, created_by, created_at, paid_amount, balance_amount
        ) VALUES (
          @service_invoice_no, @customer_id, @customer_name, @name, @status,
          @invoice_date, @posting_date, @due_date,
          @service_start_date, @service_end_date,
          @amc_id, @amc_no, @amc_date, @contract_id, @contract_status, @sales_invoice_no,
          @branch_location, @contact_person, @contact_person_id, @mobile_number, @email_id,
          @gl_account_id, @gl_account_no, @gl_account_name, @description, @amount,
          @tax_rate_id, @tax_percentage, @tax_amount, @round_off, @total,
          @branch_id, @branch_showroom_id, @sales_emp_id, @owner_id, @payment_term_id,
          @service_engineer_id, @service_engineer_name,
          @narration, @remarks, @created_by, @created_at, @paid_amount, @balance_amount
        ); SELECT SCOPE_IDENTITY() AS id`);

      return result.recordset[0].id;
    } catch (error) {
      throw new Error(`Error creating service invoice: ${error.message}`);
    }
  }

  /* ============================================================
     READ
     ============================================================ */
  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .query(`SELECT * FROM ${this.tablename}`);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching service invoices: ${error.message}`);
    }
  }

  static async getLastItem(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .query(`SELECT service_invoice_no FROM ${this.tablename} ORDER BY id DESC`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching service invoice: ${error.message}`);
    }
  }

  static async getById(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`SELECT
          A.*,
          (SELECT CONCAT(first_name,' ',last_name)
             FROM employee WHERE id = A.sales_emp_id) AS sales_employee_name,
          (SELECT mobile FROM businesspartners WHERE id = A.customer_id) AS customer_mobile,
          B.branch_name AS BranchName,
          (select visits_allowed from service_amc where id=A.amc_id) as visits_allowed,
          (select service_call_num from service_call where id = A.contract_id) as service_call_num,
          (select assigned_engineer_name from service_call where id = A.contract_id) as assigned_engineer_name,
          (select count(*) from service_call_csr_days where service_call_id = A.contract_id) as no_of_service_days
        FROM ${this.tablename} AS A
        LEFT JOIN branch AS B ON B.id = A.branch_id
        WHERE A.id = @id`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching service invoice: ${error.message}`);
    }
  }

  /* ============================================================
     UPDATE
     ============================================================ */
  static async update(id, data, req, transaction) {
    try {
      const pool = await getConnection(req);
      const request = transaction ? new sql.Request(transaction) : pool.request();

      await request
        .input('id',                 sql.Int,               id)
        .input('service_invoice_no', sql.NVarChar(50),      data.service_invoice_no)
        .input('customer_id',        sql.Int,               data.customer_id)
        .input('customer_name',      sql.NVarChar(250),     data.customer_name || data.name || null)
        .input('name',               sql.NVarChar(250),     data.name || null)
        .input('status',             sql.NVarChar(50),      data.status)
        .input('invoice_date',       sql.Date,              data.invoice_date)
        .input('posting_date',       sql.Date,              data.posting_date)
        .input('due_date',           sql.Date,              data.due_date || null)

        .input('service_start_date', sql.Date,              data.service_start_date || null)
        .input('service_end_date',   sql.Date,              data.service_end_date   || null)

        .input('amc_id',             sql.Int,               data.amc_id || data.pms_id || data.contract_id || null)
        .input('amc_no',             sql.NVarChar(50),      data.amc_no || data.pms_no || null)
        .input('amc_date',           sql.Date,              data.amc_date || data.pms_date || null)
        .input('contract_id',        sql.Int,               data.contract_id || null)
        .input('contract_status',    sql.NVarChar(50),      data.contract_status || null)
        .input('sales_invoice_no',   sql.NVarChar(50),      data.sales_invoice_no || null)

        .input('branch_location',    sql.NVarChar(250),     data.branch_location || null)
        .input('contact_person',     sql.NVarChar(250),     data.contact_person || null)
        .input('contact_person_id',  sql.Int,               data.contact_person_id || null)
        .input('mobile_number',      sql.NVarChar(50),      data.mobile_number || null)
        .input('email_id',           sql.NVarChar(100),     data.email_id || null)

        .input('gl_account_id',      sql.Int,               data.gl_account_id)
        .input('gl_account_no',      sql.NVarChar(50),      data.gl_account_no || null)
        .input('gl_account_name',    sql.NVarChar(250),     data.gl_account_name || null)
        .input('description',        sql.NVarChar(sql.MAX), data.description || null)
        .input('amount',             sql.Float,             data.amount || 0)

        .input('tax_rate_id',        sql.NVarChar(20),      data.tax_rate_id != null ? String(data.tax_rate_id) : '0')
        .input('tax_percentage',     sql.Float,             data.tax_percentage || 0)
        .input('tax_amount',         sql.Float,             data.tax_amount || 0)
        .input('round_off',          sql.Float,             data.round_off || 0)
        .input('total',              sql.Float,             data.total || 0)

        .input('branch_id',          sql.Int,               data.branch_id || null)
        .input('branch_showroom_id', sql.Int,               data.branch_showroom_id || null)
        .input('sales_emp_id',       sql.Int,               data.sales_emp_id || null)
        .input('owner_id',           sql.Int,               data.owner_id || null)
        .input('payment_term_id',    sql.Int,               data.payment_term_id || null)
        .input('service_engineer_id',   sql.Int,            data.service_engineer_id || null)
        .input('service_engineer_name', sql.NVarChar(250),  data.service_engineer_name || null)

        .input('narration',          sql.NVarChar(sql.MAX), data.narration || null)
        .input('remarks',            sql.NVarChar(sql.MAX), data.remarks || null)

        .input('updated_by',         sql.Int,               data.updated_by)
        .input('updated_at',         sql.DateTime,          data.updated_at || new Date())

        .query(`UPDATE ${this.tablename} SET
          service_invoice_no = @service_invoice_no,
          customer_id        = @customer_id,
          customer_name      = @customer_name,
          name               = @name,
          status             = @status,
          invoice_date       = @invoice_date,
          posting_date       = @posting_date,
          due_date           = @due_date,
          service_start_date = @service_start_date,
          service_end_date   = @service_end_date,
          amc_id             = @amc_id,
          amc_no             = @amc_no,
          amc_date           = @amc_date,
          contract_id        = @contract_id,
          contract_status    = @contract_status,
          sales_invoice_no   = @sales_invoice_no,
          branch_location    = @branch_location,
          contact_person     = @contact_person,
          contact_person_id  = @contact_person_id,
          mobile_number      = @mobile_number,
          email_id           = @email_id,
          gl_account_id      = @gl_account_id,
          gl_account_no      = @gl_account_no,
          gl_account_name    = @gl_account_name,
          description        = @description,
          amount             = @amount,
          tax_rate_id        = @tax_rate_id,
          tax_percentage     = @tax_percentage,
          tax_amount         = @tax_amount,
          round_off          = @round_off,
          total              = @total,
          branch_id          = @branch_id,
          branch_showroom_id = @branch_showroom_id,
          sales_emp_id       = @sales_emp_id,
          owner_id           = @owner_id,
          payment_term_id    = @payment_term_id,
          service_engineer_id   = @service_engineer_id,
          service_engineer_name = @service_engineer_name,
          narration          = @narration,
          remarks            = @remarks,
          updated_by         = @updated_by,
          updated_at         = @updated_at
        WHERE id = @id`);
    } catch (error) {
      throw new Error(`Error updating service invoice: ${error.message}`);
    }
  }

  /* ============================================================
     STATUS HELPERS
     ============================================================ */
  static async updateParentStatus(id, status, userId, req, transaction) {
    try {
      const pool = await getConnection(req);
      const request = transaction ? new sql.Request(transaction) : pool.request();
      await request
        .input('id', sql.Int, id)
        .input('status', sql.NVarChar, status)
        .input('updated_by', sql.Int, userId)
        .query(`UPDATE ${this.tablename}
                SET status = @status, updated_by = @updated_by
                WHERE id = @id`);
    } catch (error) {
      throw new Error(`Error updating ${this.tablename}: ${error.message}`);
    }
  }

  static async cancelEntry(id, userId, req, transaction) {
    try {
      const pool = await getConnection(req);
      const request = transaction ? new sql.Request(transaction) : pool.request();
      const comment = req.body?.comment || '';
      await request
        .input('id', sql.Int, id)
        .input('updated_by', sql.Int, userId)
        .input('cancel_reason', sql.NVarChar(sql.MAX), comment)
        .query(`UPDATE ${this.tablename}
                SET status = 'Cancelled', cancel_reason = @cancel_reason, updated_by = @updated_by
                WHERE id = @id`);
    } catch (error) {
      throw new Error(`Error updating ${this.tablename}: ${error.message}`);
    }
  }

  static async closeEntry(id, userId, req) {
    try {
      const pool = await getConnection(req);
      await pool.request()
        .input('id', sql.Int, id)
        .input('updated_by', sql.Int, userId)
        .query(`UPDATE ${this.tablename}
                SET status = 'Closed', updated_by = @updated_by
                WHERE id = @id AND status = 'Open'`);
    } catch (error) {
      throw new Error(`Error closing entry in ${this.tablename}: ${error.message}`);
    }
  }

  static async delete(id, req) {
    try {
      const pool = await getConnection(req);
      await pool.request()
        .input('id', sql.Int, id)
        .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
    } catch (error) {
      throw new Error(`Error deleting service invoice: ${error.message}`);
    }
  }

  /* ============================================================
     SEARCH / LOOKUP
     ============================================================ */
  static async getAllSearch(dataFilter, req) {
    try {
      const pool = await getConnection(req);

      let query = `
        SELECT si.*, bd.name AS branch_name
        FROM ${this.tablename} si
        LEFT JOIN branch_details bd ON si.branch_showroom_id = bd.id
        WHERE (si.invoice_date BETWEEN @startDate AND @endDate)
      `;
      let countQuery = `
        SELECT COUNT(*) AS totalRecords
        FROM ${this.tablename} si
        LEFT JOIN branch_details bd ON si.branch_showroom_id = bd.id
        WHERE (si.invoice_date BETWEEN @startDate AND @endDate)
      `;
      const request = pool.request();

      if (dataFilter.search && dataFilter.search.trim() !== '') {
        const clause = `
          AND (
            si.service_invoice_no LIKE @search
            OR si.customer_name      LIKE @search
            OR si.sales_invoice_no   LIKE @search
            OR si.amc_no             LIKE @search
          )`;
        query += clause;
        countQuery += clause;
        request.input('search', sql.NVarChar, `%${dataFilter.search.trim()}%`);
      }

      if (dataFilter.status && dataFilter.status !== 'All') {
        query      += ` AND si.status = @status`;
        countQuery += ` AND si.status = @status`;
        request.input('status', sql.NVarChar, dataFilter.status);
      }

      request
        .input('startDate', sql.Date, dataFilter.startDate)
        .input('endDate',   sql.Date, dataFilter.endDate);

      const perPage     = dataFilter.perPage || 50;
      const currentPage = dataFilter.currentPage || 1;
      const offset      = (currentPage - 1) * perPage;

      query += ` ORDER BY si.id DESC OFFSET @offset ROWS FETCH NEXT @perPage ROWS ONLY`;
      request.input('offset', sql.Int, offset)
             .input('perPage', sql.Int, perPage);

      const countResult  = await request.query(countQuery);
      const totalRecords = countResult.recordset[0].totalRecords;

      const result = await request.query(query);
      return {
        records:      result.recordset,
        totalPages:   Math.ceil(totalRecords / perPage),
        totalRecords,
        currentPage,
        perPage
      };
    } catch (err) {
      console.error('Error retrieving service invoices:', err);
      throw new Error('Error retrieving service invoices');
    }
  }

  static async getByCustomerId(customer_id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('customer_id', sql.Int, customer_id)
        .query(`SELECT * FROM ${this.tablename}
                WHERE customer_id = @customer_id
                  AND status='Closed' AND (is_pms_added IS NULL OR is_pms_added <> 1)`);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching service_invoice: ${error.message}`);
    }
  }

  static async getSearchDocumentNo(document_no, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('document_no', sql.NVarChar, document_no)
        .query(`SELECT * FROM ${this.tablename}
                WHERE service_invoice_no = @document_no`);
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
        .query(`WITH ranked AS (
                  SELECT id, service_invoice_no AS document_no,
                         ROW_NUMBER() OVER (ORDER BY id) AS rn
                  FROM ${this.tablename}
                ),
                first_row AS (
                  SELECT TOP 1 id AS first_id, service_invoice_no AS first_document_no
                  FROM ${this.tablename} ORDER BY id ASC
                ),
                last_row AS (
                  SELECT TOP 1 id AS last_id, service_invoice_no AS last_document_no
                  FROM ${this.tablename} ORDER BY id DESC
                )
                SELECT
                  doc.id              AS current_id,
                  doc.document_no     AS current_document_no,
                  prev.id             AS previous_id,
                  prev.document_no    AS previous_document_no,
                  nxt.id              AS next_id,
                  nxt.document_no     AS next_document_no,
                  f.first_id, f.first_document_no,
                  l.last_id,  l.last_document_no
                FROM first_row f
                CROSS JOIN last_row l
                LEFT JOIN ranked doc  ON doc.id  = @document_id
                LEFT JOIN ranked prev ON doc.rn  = prev.rn + 1
                LEFT JOIN ranked nxt  ON doc.rn  = nxt.rn - 1`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching ${this.tablename}: ${error.message}`);
    }
  }

  /* ============================================================
     JOURNAL LINK
     ============================================================ */
  static async updateJournalId(id, journal_id, userId, req, transaction) {
    try {
      const pool = await getConnection(req);
      const request = transaction ? new sql.Request(transaction) : pool.request();
      await request
        .input('id', sql.Int, id)
        .input('journal_id', sql.Int, journal_id)
        .input('updated_by', sql.Int, userId)
        .query(`UPDATE ${this.tablename}
                SET journal_id = @journal_id, updated_by = @updated_by
                WHERE id = @id`);
    } catch (error) {
      throw new Error(`Error updating ${this.tablename}: ${error.message}`);
    }
  }
   static async updatepms(id, req, transaction = null) {
        try {
            const pool = await getConnection(req);
            const request = transaction ? transaction.request() : pool.request();

            const result = await request
                .input('id', sql.Int, id)
                .query(`
                    UPDATE ${this.tablename} 
                    SET is_pms_added = 1 
                    WHERE id = @id
                `);
            console.log('UpdateCount rows affected:', result.rowsAffected);
            return result.rowsAffected[0];
        } catch (error) {
            throw new Error(`Error soft-updating the count service coverage: ${error.message}`);
        }
    }

    // Requires the balance_amount/paid_amount columns added to service_invoice
    // (see backups/add_service_invoice_balance_columns.sql) — mirrors
    // spare_invoice/sales_invoice so partial payments are tracked the same way.
    static async getInvoiceByVendor(vendor_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('vendor_id', sql.Int, vendor_id)
                .query(`SELECT [id], [customer_id], '' as [transaction_type]
                  ,[service_invoice_no] as document_no
                  ,'1 of 1' as [installment] 
                  ,[status]
                  ,'SVI' as [document_type]
                  ,FORMAT(invoice_date, 'yyyy-MM-dd') as [document_date]
                  ,'' as [arrears]
                  ,DATEDIFF(DAY, GETDATE(), due_date) AS overdue_days
                  ,[id] as [invoice_id]
                  ,total as [sub_total]
                  ,total
                  ,[balance_amount] as [balance_due]
                  ,'' as [blocked]
                  ,0 as [cash_discount_percent]
                  ,0 as [total_rounding]
                  ,[balance_amount] as [total_payment]
                  ,'' as [distr_rule]
                 FROM ${this.tablename} where customer_id=@vendor_id and status='Open' AND balance_amount > 0`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching service invoices by vendor: ${error.message}`);
        }
    }

    static async updatePayments(data, req, transaction) {
        try {
            let paid_amount = data.total_payment || 0;
            let balance_amount = parseFloat(data?.balance_due) - parseFloat(paid_amount);
            const new_status = balance_amount <= 0 ? 'Closed' : 'Open';

            const pool = await getConnection(req);
            const request = transaction ? new sql.Request(transaction) : pool.request();
            const result = await request
                .input('id', sql.Int, data.id)
                .input('paid_amount', sql.Float, paid_amount)
                .input('balance_amount', sql.Float, balance_amount)
                .input('status', sql.NVarChar, new_status)
                .query(`UPDATE ${this.tablename} SET
                    paid_amount = ISNULL(paid_amount, 0) + @paid_amount,
                    balance_amount = @balance_amount,
                    status = @status
                  WHERE id = @id`);

            return result.rowsAffected[0];
        } catch (err) {
            console.error('Error updating service invoice payment:', err);
            throw new Error('Error updating service invoice payment');
        }
    }

    // Service Invoice has no dedicated service_call_id column — a call-raised
    // invoice writes the call's id into both amc_id and contract_id (see
    // loadPMSDetails on the frontend), so match on either, best-effort.
    static async getByContractOrAmcId(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`
                    SELECT id, service_invoice_no, status, amc_id, contract_id
                    FROM ${this.tablename}
                    WHERE contract_id = @id OR amc_id = @id
                `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching service invoices by contract/amc id: ${error.message}`);
        }
    }
}

module.exports = ServiceInvoice;