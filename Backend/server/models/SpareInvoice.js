const getConnection = require('../server');
const sql = require('mssql');

class SpareInvoice {
  static tablename = 'spare_invoice';

  static async create(data, req, transaction) {
    try {
      const pool = await getConnection(req);
      const request = transaction ? new sql.Request(transaction) : pool.request();
      const result = await request
        .input('customer_id', sql.Int, data.customer_id)
        .input('invoice_no', sql.NVarChar, data.invoice_no)
        .input('status', sql.NVarChar, data.status)
        .input('invoice_date', sql.Date, data.invoice_date)
        .input('posting_date', sql.Date, data.posting_date)
        .input('due_date', sql.Date, data.due_date)
        .input('name', sql.NVarChar(sql.MAX), data.name)
        .input('contact_person_id', sql.Int, data.contact_person_id)
        .input('customer_ref_no', sql.NVarChar, data.customer_ref_no || null)
        .input('payment_term_id', sql.Int, data.payment_term_id)
        .input('bp_project_id', sql.Int, data.bp_project_id)
        .input('sales_emp_id', sql.Int, data.sales_emp_id)
        .input('owner_id', sql.Int, data.owner_id)
        .input('sub_total', sql.Float, data.sub_total)
        .input('discount_percent', sql.Float, data.discount_percent)
        .input('discount', sql.Float, data.discount)
        .input('tax', sql.Float, data.tax)
        .input('round_off', sql.Float, data.round_off || 0.0)
        .input('total', sql.Float, data.total)
        .input('remarks', sql.Text, data.remarks)
        .input('narration', sql.NVarChar(sql.MAX), data.narration || null)
        .input('created_by', sql.Int, data.created_by)
        .input('created_at', sql.DateTime, new Date())
        .input('freight', sql.Float, data.freight || 0)
        .input('applied_amount', sql.Float, data.applied_amount || 0)
        .input('paid_amount', sql.Float, data.paid_amount || 0)
        .input('balance_amount', sql.Float, data.total)
        .input('branch_id', sql.Int, data.branch_id || null)
        .input('currency_type', sql.NVarChar, data.currency_type || null)
        .input('currency_id', sql.Int, data.currency_id || null)
        .input('gross_amount', sql.Float, data.gross_amount || null)
        .input('freight_tax_amount', sql.Float, data.freight_tax_amount || null)
        .input('project_name', sql.NVarChar(sql.MAX), data.project_name || null)
        .input('sales_type', sql.NVarChar, data.sales_type || null)
        .input('down_payment', sql.Float, data.down_payment || null)
        .input('exchange_rate', sql.Float, data.exchange_rate || null)
        .input('branch_showroom_id', sql.Int, data.branch_showroom_id || null)
        .input('special_discount_percent', sql.Float, data.special_discount_percent || 0)
        .input('special_discount', sql.Float, data.special_discount || 0)
        .input('customer_order_no', sql.NVarChar(sql.MAX), data.customer_order_no || null)
        .input('is_internal_reconsilation', sql.Bit, data.is_internal_reconsilation ? 1 : 0)
        // ✅ Spare-invoice specific fields
        .input('service_call_id', sql.Int, data.service_call_id || null)
        .input('service_call_no', sql.NVarChar, data.service_call_no || null)
        .input('tax_rate_id', sql.Int, data.tax_rate_id || null)
        .input('spare_delivery_id', sql.Int, data.spare_delivery_id || null)
        .query(`INSERT INTO ${this.tablename} (
          customer_id, invoice_no, status, invoice_date, posting_date, due_date, name, contact_person_id,
          customer_ref_no, payment_term_id, bp_project_id, sales_emp_id, owner_id, sub_total, discount_percent,
          discount, tax, round_off, total, remarks, narration, created_by, created_at, freight, applied_amount, paid_amount,
          balance_amount, branch_id, currency_id, gross_amount, freight_tax_amount, project_name, sales_type,
          down_payment, currency_type, exchange_rate, branch_showroom_id, special_discount_percent,
          special_discount, customer_order_no, is_internal_reconsilation, service_call_id, service_call_no,
          tax_rate_id, spare_delivery_id
        ) VALUES (
          @customer_id, @invoice_no, @status, @invoice_date, @posting_date, @due_date, @name, @contact_person_id,
          @customer_ref_no, @payment_term_id, @bp_project_id, @sales_emp_id, @owner_id, @sub_total, @discount_percent,
          @discount, @tax, @round_off, @total, @remarks, @narration, @created_by, @created_at, @freight, @applied_amount, @paid_amount,
          @balance_amount, @branch_id, @currency_id, @gross_amount, @freight_tax_amount, @project_name, @sales_type,
          @down_payment, @currency_type, @exchange_rate, @branch_showroom_id, @special_discount_percent,
          @special_discount, @customer_order_no, @is_internal_reconsilation, @service_call_id, @service_call_no,
          @tax_rate_id, @spare_delivery_id
        ); SELECT SCOPE_IDENTITY() AS id`);
      return result.recordset[0].id;
    } catch (error) {
      throw new Error(`Error creating spare invoice: ${error.message}`);
    }
  }

  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching spare invoices: ${error.message}`);
    }
  }

  static async getLastItem(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .query(`SELECT invoice_no FROM ${this.tablename} ORDER BY id DESC`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching spare invoice: ${error.message}`);
    }
  }

  static async getById(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`SELECT
          A.[id], A.[customer_id], A.[invoice_no], A.[status],
          FORMAT(A.invoice_date, 'yyyy-MM-dd') AS [invoice_date],
          FORMAT(A.posting_date, 'yyyy-MM-dd') AS [posting_date],
          FORMAT(A.due_date, 'yyyy-MM-dd') AS [due_date],
          A.[name], A.[contact_person_id],
          (select concat(first_name,' ',last_name) from bp_contact_person where id=A.contact_person_id) as contact_person_name,
          (select mobile from bp_contact_person where id=A.contact_person_id) as contact_person_mobile,
          (select email from bp_contact_person where id=A.contact_person_id) as contact_person_email,
          A.[customer_ref_no], A.[customer_order_no], A.[payment_term_id], A.[bp_project_id],
          A.[sales_emp_id],A.[tax_rate_id],
          (select CONCAT(first_name,' ',last_name) from employee where id=A.sales_emp_id) as sales_employee_name,
          A.[owner_id], A.[sub_total], A.[discount_percent], A.[discount], A.[tax], A.[round_off], A.[total],
          A.[remarks], A.[narration], A.[is_active], A.[created_by], A.[created_at],
          A.[updated_by], A.[updated_at], A.[freight], A.[applied_amount], A.[paid_amount],
          A.[balance_amount], A.[branch_id], A.[currency_id], A.[currency_type], A.[journal_id],
          A.[gross_amount], A.[freight_tax_amount], A.[project_name], A.[sales_type],
          A.[down_payment], A.[exchange_rate], A.[branch_showroom_id],
          A.[special_discount_percent], A.[special_discount],
          A.[is_internal_reconsilation], A.[service_call_id], A.[service_call_no], A.[spare_delivery_id], A.[cancel_reason],
          (select address from businesspartners_address where bp_id=A.customer_id and address_type='shipping_address' AND is_default=1) as customer_default_address,
          (select mobile from businesspartners where id=A.customer_id) as mobile,
          B.branch_name AS BranchName,
          C.name AS PaymentName,
          E.name AS CurrencyName
        FROM ${this.tablename} AS A
        LEFT JOIN branch AS B ON B.id=A.branch_id
        LEFT JOIN payment_terms AS C ON C.id=A.payment_term_id
        LEFT JOIN currency AS E ON E.id=A.currency_id
        WHERE A.id = @id`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching spare invoice: ${error.message}`);
    }
  }

  static async update(id, data, req, transaction) {
    try {
      const pool = await getConnection(req);
      const request = transaction ? new sql.Request(transaction) : pool.request();
      await request
        .input('id', sql.Int, id)
        .input('customer_id', sql.Int, data.customer_id)
        .input('invoice_no', sql.NVarChar, data.invoice_no)
        .input('status', sql.NVarChar, data.status)
        .input('invoice_date', sql.Date, data.invoice_date)
        .input('posting_date', sql.Date, data.posting_date)
        .input('due_date', sql.Date, data.due_date)
        .input('name', sql.NVarChar(sql.MAX), data.name)
        .input('contact_person_id', sql.Int, data.contact_person_id)
        .input('customer_ref_no', sql.NVarChar, data.customer_ref_no || null)
        .input('payment_term_id', sql.Int, data.payment_term_id)
        .input('bp_project_id', sql.Int, data.bp_project_id)
        .input('sales_emp_id', sql.Int, data.sales_emp_id)
        .input('owner_id', sql.Int, data.owner_id)
        .input('sub_total', sql.Float, data.sub_total)
        .input('discount_percent', sql.Float, data.discount_percent)
        .input('discount', sql.Float, data.discount)
        .input('tax', sql.Float, data.tax)
        .input('round_off', sql.Float, data.round_off || 0.0)
        .input('total', sql.Float, data.total)
        .input('remarks', sql.Text, data.remarks)
        .input('narration', sql.NVarChar(sql.MAX), data.narration || null)
        .input('branch_id', sql.Int, data.branch_id || null)
        .input('currency_type', sql.NVarChar, data.currency_type || null)
        .input('currency_id', sql.Int, data.currency_id || null)
        .input('is_active', sql.TinyInt, data.is_active)
        .input('updated_by', sql.Int, data.updated_by)
        .input('freight', sql.Float, data.freight || 0)
        .input('applied_amount', sql.Float, data.applied_amount || 0)
        .input('paid_amount', sql.Float, data.paid_amount || 0)
        .input('balance_amount', sql.Float, data.total)
        .input('gross_amount', sql.Float, data.gross_amount || null)
        .input('freight_tax_amount', sql.Float, data.freight_tax_amount || null)
        .input('project_name', sql.NVarChar(sql.MAX), data.project_name || null)
        .input('sales_type', sql.NVarChar, data.sales_type || null)
        .input('down_payment', sql.Float, data.down_payment || null)
        .input('exchange_rate', sql.Float, data.exchange_rate || null)
        .input('branch_showroom_id', sql.Int, data.branch_showroom_id || null)
        .input('special_discount_percent', sql.Float, data.special_discount_percent || 0)
        .input('special_discount', sql.Float, data.special_discount || 0)
        .input('customer_order_no', sql.NVarChar(sql.MAX), data.customer_order_no || null)
        .input('is_internal_reconsilation', sql.Bit, data.is_internal_reconsilation ? 1 : 0)
        .input('service_call_id', sql.Int, data.service_call_id || null)
        .input('service_call_no', sql.NVarChar, data.service_call_no || null)
        .input('tax_rate_id', sql.Int, data.tax_rate_id || null)
        .query(`UPDATE ${this.tablename} SET
          customer_id=@customer_id, invoice_no=@invoice_no, status=@status, invoice_date=@invoice_date,
          posting_date=@posting_date, due_date=@due_date, name=@name, contact_person_id=@contact_person_id,
          customer_ref_no=@customer_ref_no, payment_term_id=@payment_term_id, bp_project_id=@bp_project_id,
          sales_emp_id=@sales_emp_id, owner_id=@owner_id, sub_total=@sub_total, discount_percent=@discount_percent,
          discount=@discount, tax=@tax, round_off=@round_off, total=@total, remarks=@remarks, narration=@narration,
          is_active=@is_active, updated_by=@updated_by, freight=@freight, applied_amount=@applied_amount,
          paid_amount=@paid_amount, balance_amount=@balance_amount, branch_id=@branch_id, currency_id=@currency_id,
          gross_amount=@gross_amount, freight_tax_amount=@freight_tax_amount, project_name=@project_name,
          sales_type=@sales_type, down_payment=@down_payment, currency_type=@currency_type, exchange_rate=@exchange_rate,
          branch_showroom_id=@branch_showroom_id, special_discount_percent=@special_discount_percent,
          special_discount=@special_discount, customer_order_no=@customer_order_no,
          is_internal_reconsilation=@is_internal_reconsilation,
          service_call_id=@service_call_id, service_call_no=@service_call_no,tax_rate_id=@tax_rate_id
        WHERE id=@id`);
    } catch (error) {
      throw new Error(`Error updating spare invoice: ${error.message}`);
    }
  }

  static async updateParentStatus(id, status, userId, req, transaction) {
    try {
      const pool = await getConnection(req);
      const request = transaction ? new sql.Request(transaction) : pool.request();
      await request
        .input('id', sql.Int, id)
        .input('status', sql.NVarChar, status)
        .input('updated_by', sql.Int, userId)
        .query(`UPDATE ${this.tablename} SET status=@status, updated_by=@updated_by WHERE id=@id`);
    } catch (error) {
      throw new Error(`Error updating ${this.tablename}: ${error.message}`);
    }
  }

  static async delete(id, req) {
    try {
      const pool = await getConnection(req);
      await pool.request()
        .input('id', sql.Int, id)
        .query(`DELETE FROM ${this.tablename} WHERE id=@id`);
    } catch (error) {
      throw new Error(`Error deleting spare invoice: ${error.message}`);
    }
  }

  static async getAllSearch(dataFilter, req) {
    try {
      const pool = await getConnection(req);
      let query = `
        SELECT si.*,
          bd.name AS branch_name,
          CONCAT(e.first_name,' ',e.last_name) AS sales_employee_name
        FROM ${this.tablename} si
        LEFT JOIN branch_details bd ON si.branch_showroom_id = bd.id
        LEFT JOIN employee e ON si.sales_emp_id = e.id
        WHERE (si.invoice_date BETWEEN @startDate AND @endDate)
      `;
      let countQuery = `
        SELECT COUNT(*) AS totalRecords
        FROM ${this.tablename} si
        LEFT JOIN branch_details bd ON si.branch_showroom_id = bd.id
        LEFT JOIN employee e ON si.sales_emp_id = e.id
        WHERE (si.invoice_date BETWEEN @startDate AND @endDate)
      `;
      let request = pool.request();

      if (dataFilter.search && dataFilter.search.trim() !== '') {
        const searchClause = `
          AND (
            si.invoice_no LIKE @search
            OR si.name LIKE @search
            OR bd.name LIKE @search
            OR CONCAT(e.first_name,' ',e.last_name) LIKE @search
            OR si.service_call_no LIKE @search
          )`;
        query += searchClause;
        countQuery += searchClause;
        request.input('search', sql.NVarChar, `%${dataFilter.search.trim()}%`);
      }

      if (dataFilter.status !== 'All') {
        query += ` AND si.status = @status`;
        countQuery += ` AND si.status = @status`;
        request.input('status', sql.NVarChar, dataFilter.status);
      }

      request
        .input('startDate', sql.Date, dataFilter.startDate)
        .input('endDate', sql.Date, dataFilter.endDate);

      const perPage = dataFilter.perPage || 50;
      const currentPage = dataFilter.currentPage || 1;
      const offset = (currentPage - 1) * perPage;

      query += ` ORDER BY si.id DESC OFFSET @offset ROWS FETCH NEXT @perPage ROWS ONLY`;
      request.input('offset', sql.Int, offset).input('perPage', sql.Int, perPage);

      const countResult = await request.query(countQuery);
      const totalRecords = countResult.recordset[0].totalRecords;
      const totalPages = Math.ceil(totalRecords / perPage);

      const result = await request.query(query);
      return {
        records: result.recordset,
        totalPages, totalRecords, currentPage, perPage
      };
    } catch (err) {
      console.error('Error retrieving spare invoices:', err);
      throw new Error('Error retrieving spare invoices');
    }
  }

  static async getByCustomerId(customer_id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('customer_id', sql.Int, customer_id)
        .query(`SELECT * FROM ${this.tablename} WHERE customer_id=@customer_id AND status IN ('Open','Closed')`);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching spare_invoice: ${error.message}`);
    }
  }

  static async updateJournalId(id, journal_id, userId, req, transaction) {
    try {
      const pool = await getConnection(req);
      const request = transaction ? new sql.Request(transaction) : pool.request();
      await request
        .input('id', sql.Int, id)
        .input('journal_id', sql.Int, journal_id)
        .input('updated_by', sql.Int, userId)
        .query(`UPDATE ${this.tablename} SET journal_id=@journal_id, updated_by=@updated_by WHERE id=@id`);
    } catch (error) {
      throw new Error(`Error updating ${this.tablename}: ${error.message}`);
    }
  }

  static async cancelEntry(id, userId, req, transaction) {
    try {
      const pool = await getConnection(req);
      const comment = req.body.comment || '';
      const request = transaction ? new sql.Request(transaction) : pool.request();
      await request
        .input('id', sql.Int, id)
        .input('updated_by', sql.Int, userId)
        .input('narration', sql.NVarChar, comment)
        .input('cancel_reason', sql.NVarChar(sql.MAX), comment)
        .query(`UPDATE ${this.tablename} SET status='Cancelled', updated_by=@updated_by, cancel_reason=@cancel_reason WHERE id=@id`);
    } catch (error) {
      throw new Error(`Error updating ${this.tablename}: ${error.message}`);
    }
  }

  static async closeEntry(id, userId, req) {
    try {
      const pool = await getConnection(req);
      const comment = req.body.comment || '';
      await pool.request()
        .input('id', sql.Int, id)
        .input('updated_by', sql.Int, userId)
        .input('remarks', sql.NVarChar, comment)
        .query(`UPDATE ${this.tablename} SET status='Closed', updated_by=@updated_by, remarks=@remarks
                WHERE id=@id AND status='Open'`);
    } catch (error) {
      throw new Error(`Error closing entry in ${this.tablename}: ${error.message}`);
    }
  }

  static async getSearchDocumentNo(document_no, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('document_no', sql.NVarChar, document_no)
        .query(`SELECT * FROM ${this.tablename} WHERE invoice_no = @document_no`);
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
        .query(`WITH ranked_invoices AS (
                  SELECT id, invoice_no AS document_no,
                         ROW_NUMBER() OVER (ORDER BY id) AS row_num
                  FROM ${this.tablename}
                ),
                first_invoice AS (
                  SELECT TOP 1 id AS first_id, invoice_no AS first_document_no
                  FROM ${this.tablename} ORDER BY id ASC
                ),
                last_invoice AS (
                  SELECT TOP 1 id AS last_id, invoice_no AS last_document_no
                  FROM ${this.tablename} ORDER BY id DESC
                ),
                document_format AS (
                  SELECT TOP 1 CONCAT(
                      prefix,
                      CASE WHEN is_year = 1 THEN CONCAT(seperator, year) ELSE '' END,
                      seperator,
                      RIGHT(CONCAT(REPLICATE('0', no_of_character), next_no), no_of_character),
                      CASE WHEN suffix <> '' THEN CONCAT(seperator, suffix) ELSE '' END
                  ) AS document_no
                  FROM document_numbering
                  WHERE document_id = 41 ORDER BY id DESC
                  UNION ALL
                  SELECT TOP 1 CAST((document_no + 1) AS nvarchar) AS document_no
                  FROM ranked_invoices
                  WHERE NOT EXISTS (SELECT 1 FROM document_numbering WHERE document_id = 41)
                  ORDER BY id DESC
                ),
                final_result AS (
                  SELECT
                      doc.id AS current_id,
                      doc.current_document_no,
                      doc.prev_id AS previous_id,
                      doc.previous_document_no,
                      doc.next_id,
                      doc.next_document_no,
                      first.first_id, first.first_document_no,
                      last.last_id, last.last_document_no,
                      df.document_no AS next_new_document_no
                  FROM first_invoice first
                  CROSS JOIN last_invoice last
                  CROSS JOIN document_format df
                  LEFT JOIN (
                      SELECT curr.id, curr.document_no AS current_document_no,
                             prev.id AS prev_id, prev.document_no AS previous_document_no,
                             nxt.id AS next_id, nxt.document_no AS next_document_no
                      FROM ranked_invoices curr
                      LEFT JOIN ranked_invoices prev ON curr.row_num = prev.row_num + 1
                      LEFT JOIN ranked_invoices nxt ON curr.row_num = nxt.row_num - 1
                      WHERE curr.id = @document_id
                  ) AS doc ON 1=1
                )
                SELECT * FROM final_result`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching spare_invoice: ${error.message}`);
    }
  }

  static async getInvoiceByVendor(vendor_id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('vendor_id', sql.Int, vendor_id)
        .query(`SELECT [id], [customer_id], '' as [transaction_type]
          ,[invoice_no] as document_no
          ,'1 of 1' as [installment]
          ,[status]
          ,'SPI' as [document_type]
          ,FORMAT(invoice_date, 'yyyy-MM-dd') as [document_date]
          ,'' as [arrears]
          ,DATEDIFF(DAY, GETDATE(), due_date) AS overdue_days
          ,[id] as [invoice_id]
          ,[sub_total]
          ,total
          ,[balance_amount] as [balance_due]
          ,'' as [blocked]
          ,[discount_percent] as [cash_discount_percent]
          ,[round_off] as [total_rounding]
          ,[balance_amount] as [total_payment]
          ,'' as [distr_rule]
         FROM ${this.tablename} where customer_id=@vendor_id and status='Open' AND balance_amount > 0`);

      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching spare invoices by vendor: ${error.message}`);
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
      console.error('Error updating spare invoice payment:', err);
      throw new Error('Error updating spare invoice payment');
    }
  }

  static async getBySpareDeliveryId(spareDeliveryId, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('spare_delivery_id', sql.Int, spareDeliveryId)
        .query(`
          SELECT id, invoice_no, status
          FROM ${this.tablename}
          WHERE spare_delivery_id = @spare_delivery_id
        `);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching spare invoices by spare delivery id: ${error.message}`);
    }
  }
}

module.exports = SpareInvoice;