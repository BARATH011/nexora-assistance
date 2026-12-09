const getConnection = require('../server');
const sql = require('mssql');

class LandedCost {
  static tablename = 'landcosts';

  static async create(data, req, transaction) {
    try {
      const pool = await getConnection(req);
      const request = transaction ? new sql.Request(transaction) : pool.request();
      const result = await request
        .input('vendor_id', sql.Int, data.vendor_id)
        .input('landcost_no', sql.NVarChar, data.landcost_no)
        .input('series', sql.NVarChar, data.series || null)
        .input('status', sql.NVarChar, data.status || 'Open')
        .input('posting_date', sql.Date, data.posting_date)
        .input('due_date', sql.Date, data.due_date)
        .input('branch_id', sql.Int, data.branch_id || null)
        .input('reference', sql.NVarChar, data.reference || null)
        .input('currency_id', sql.Int, data.currency_id)
        .input('currency_type', sql.NVarChar, data.currency_type || null)
        .input('exchange_rate', sql.Float, data.exchange_rate || null)
        // Vendor tab
        .input('payment_term_id', sql.Int, data.payment_term_id || null)
        .input('contact_person_id', sql.Int, data.contact_person_id || null)
        .input('vendor_ref_no', sql.NVarChar, data.vendor_ref_no || null)
        .input('vendor_address', sql.NVarChar, data.vendor_address || null)
        // Details tab
        .input('purchase_type', sql.NVarChar, data.purchase_type || null)
        .input('bp_project_id', sql.Int, data.bp_project_id || null)
        .input('project_name', sql.NVarChar, data.project_name || null)
        .input('delivery_date', sql.Date, data.delivery_date || null)
        .input('bill_no', sql.NVarChar, data.bill_no || null)
        .input('bill_date', sql.Date, data.bill_date || null)
        // General tab
        .input('narration', sql.NVarChar, data.narration || null)
        .input('owner_id', sql.Int, data.owner_id || null)
        // Totals (Items footer)
        .input('journal_no', sql.NVarChar, data.journal_no || null)
        .input('total_freight_charges', sql.Float, data.total_freight_charges || null)
        .input('before_tax', sql.Float, data.before_tax || null)
        .input('amount_to_balance', sql.Float, data.amount_to_balance || null)
        .input('tax1', sql.Float, data.tax1 || null)
        .input('tax2', sql.Float, data.tax2 || null)
        .input('total', sql.Float, data.total || null)
        .input('total_base_value', sql.Float, data.total_base_value || null)
        .input('total_expense',    sql.Float, data.total_expense    || null)
        .input('created_by', sql.Int, data.created_by)
        .query(`INSERT INTO ${this.tablename} (
            vendor_id, landcost_no, series, status, posting_date, due_date,
            branch_id, reference, currency_id, currency_type, exchange_rate,
            payment_term_id, contact_person_id, vendor_ref_no, vendor_address,
            purchase_type, bp_project_id, project_name, delivery_date, bill_no, bill_date,
            narration, owner_id,
            journal_no, total_freight_charges, before_tax, amount_to_balance,
            tax1, tax2, total, total_base_value, total_expense, created_by
          ) VALUES (
            @vendor_id, @landcost_no, @series, @status, @posting_date, @due_date,
            @branch_id, @reference, @currency_id, @currency_type, @exchange_rate,
            @payment_term_id, @contact_person_id, @vendor_ref_no, @vendor_address,
            @purchase_type, @bp_project_id, @project_name, @delivery_date, @bill_no, @bill_date,
            @narration, @owner_id,
            @journal_no, @total_freight_charges, @before_tax, @amount_to_balance,
            @tax1, @tax2, @total, @total_base_value, @total_expense, @created_by
          ); SELECT SCOPE_IDENTITY() AS id`);
      return result.recordset[0].id;
    } catch (error) {
      throw new Error(`Error creating landcost: ${error.message}`);
    }
  }

  static async update(id, data, userId, req, transaction) {
    try {
      const pool = await getConnection(req);
      const request = transaction ? new sql.Request(transaction) : pool.request();
      await request
        .input('id', sql.Int, id)
        .input('vendor_id', sql.Int, data.vendor_id)
        .input('landcost_no', sql.NVarChar, data.landcost_no)
        .input('series', sql.NVarChar, data.series || null)
        .input('status', sql.NVarChar, data.status || 'Open')
        .input('posting_date', sql.Date, data.posting_date)
        .input('due_date', sql.Date, data.due_date)
        .input('branch_id', sql.Int, data.branch_id || null)
        .input('reference', sql.NVarChar, data.reference || null)
        .input('currency_id', sql.Int, data.currency_id)
        .input('currency_type', sql.NVarChar, data.currency_type || null)
        .input('exchange_rate', sql.Float, data.exchange_rate || null)
        .input('payment_term_id', sql.Int, data.payment_term_id || null)
        .input('contact_person_id', sql.Int, data.contact_person_id || null)
        .input('vendor_ref_no', sql.NVarChar, data.vendor_ref_no || null)
        .input('vendor_address', sql.NVarChar, data.vendor_address || null)
        .input('purchase_type', sql.NVarChar, data.purchase_type || null)
        .input('bp_project_id', sql.Int, data.bp_project_id || null)
        .input('project_name', sql.NVarChar, data.project_name || null)
        .input('delivery_date', sql.Date, data.delivery_date || null)
        .input('bill_no', sql.NVarChar, data.bill_no || null)
        .input('bill_date', sql.Date, data.bill_date || null)
        .input('narration', sql.NVarChar, data.narration || null)
        .input('owner_id', sql.Int, data.owner_id || null)
        .input('journal_no', sql.NVarChar, data.journal_no || null)
        .input('total_freight_charges', sql.Float, data.total_freight_charges || null)
        .input('before_tax', sql.Float, data.before_tax || null)
        .input('amount_to_balance', sql.Float, data.amount_to_balance || null)
        .input('tax1', sql.Float, data.tax1 || null)
        .input('tax2', sql.Float, data.tax2 || null)
        .input('total', sql.Float, data.total || null)
        .input('total_base_value', sql.Float, data.total_base_value || null)
        .input('total_expense',    sql.Float, data.total_expense    || null)
        .input('updated_by', sql.Int, userId)
        .query(`UPDATE ${this.tablename} SET
            vendor_id = @vendor_id, landcost_no = @landcost_no, series = @series,
            status = @status, posting_date = @posting_date, due_date = @due_date,
            branch_id = @branch_id, reference = @reference,
            currency_id = @currency_id, currency_type = @currency_type, exchange_rate = @exchange_rate,
            payment_term_id = @payment_term_id, contact_person_id = @contact_person_id,
            vendor_ref_no = @vendor_ref_no, vendor_address = @vendor_address,
            purchase_type = @purchase_type, bp_project_id = @bp_project_id,
            project_name = @project_name, delivery_date = @delivery_date,
            bill_no = @bill_no, bill_date = @bill_date,
            narration = @narration, owner_id = @owner_id,
            journal_no = @journal_no, total_freight_charges = @total_freight_charges,
            before_tax = @before_tax, amount_to_balance = @amount_to_balance,
            tax1 = @tax1, tax2 = @tax2, total = @total,
            total_base_value = @total_base_value, total_expense = @total_expense,
            updated_by = @updated_by, updated_at = GETDATE()
          WHERE id = @id`);
    } catch (error) {
      throw new Error(`Error updating landcost: ${error.message}`);
    }
  }

  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query(`SELECT * FROM ${this.tablename} ORDER BY id DESC`);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching landcosts: ${error.message}`);
    }
  }

  static async getAllSearch(filter, req) {
    try {
      const pool = await getConnection(req);
      const { search, startDate, endDate, status, currentPage } = filter;
      const pageSize = 20;
      const offset = ((currentPage || 1) - 1) * pageSize;

      let whereClause = `WHERE A.posting_date BETWEEN @startDate AND @endDate`;
      if (status && status !== 'All') whereClause += ` AND A.status = @status`;
      if (search) whereClause += ` AND (A.landcost_no LIKE @search OR BP.name LIKE @search)`;

      const request = pool.request()
        .input('startDate', sql.Date, startDate)
        .input('endDate', sql.Date, endDate)
        .input('status', sql.NVarChar, status || 'All')
        .input('search', sql.NVarChar, `%${search || ''}%`)
        .input('offset', sql.Int, offset)
        .input('pageSize', sql.Int, pageSize);

      const countResult = await request.query(
        `SELECT COUNT(*) AS total FROM ${this.tablename} AS A
         LEFT JOIN businesspartners AS BP ON BP.id = A.vendor_id
         ${whereClause}`
      );

      const request2 = pool.request()
        .input('startDate', sql.Date, startDate)
        .input('endDate', sql.Date, endDate)
        .input('status', sql.NVarChar, status || 'All')
        .input('search', sql.NVarChar, `%${search || ''}%`)
        .input('offset', sql.Int, offset)
        .input('pageSize', sql.Int, pageSize);

      const dataResult = await request2.query(
        `SELECT A.id, A.landcost_no, A.series, A.status,
            FORMAT(A.posting_date, 'yyyy-MM-dd') AS posting_date,
            FORMAT(A.due_date, 'yyyy-MM-dd') AS due_date,
            A.total, A.currency_id, A.branch_id,
            BP.name AS vendor_name, BP.code AS vendor_code,
            BR.branch_name
          FROM ${this.tablename} AS A
          LEFT JOIN businesspartners AS BP ON BP.id = A.vendor_id
          LEFT JOIN branch AS BR ON BR.id = A.branch_id
          ${whereClause}
          ORDER BY A.id DESC
          OFFSET @offset ROWS FETCH NEXT @pageSize ROWS ONLY`
      );

      return {
        total: countResult.recordset[0].total,
        records: dataResult.recordset,
        currentPage: currentPage || 1,
        totalPage: Math.ceil(countResult.recordset[0].total / pageSize)
      };
    } catch (error) {
      throw new Error(`Error searching landcosts: ${error.message}`);
    }
  }

  static async getById(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`SELECT
            A.id, A.vendor_id, A.landcost_no, A.series, A.status,
            FORMAT(A.posting_date, 'yyyy-MM-dd') AS posting_date,
            FORMAT(A.due_date, 'yyyy-MM-dd') AS due_date,
            FORMAT(A.delivery_date, 'yyyy-MM-dd') AS delivery_date,
            FORMAT(A.bill_date, 'yyyy-MM-dd') AS bill_date,
            A.branch_id, A.reference, A.currency_id, A.currency_type, A.exchange_rate,
            A.payment_term_id, A.contact_person_id, A.vendor_ref_no, A.vendor_address,
            A.purchase_type, A.bp_project_id, A.project_name,
            A.bill_no, A.narration, A.owner_id,
            A.journal_no, A.total_freight_charges, A.before_tax, A.amount_to_balance,
            A.tax1, A.tax2, A.total, A.total_base_value, A.total_expense,
            A.created_by, A.created_at, A.updated_by, A.updated_at,
            BP.name AS vendor_name, BP.code AS vendor_code,
            BR.branch_name,
            PT.name AS payment_term_name,
            OWN.first_name AS owner_first_name, OWN.last_name AS owner_last_name
          FROM ${this.tablename} AS A
          LEFT JOIN businesspartners AS BP ON BP.id = A.vendor_id
          LEFT JOIN branch AS BR ON BR.id = A.branch_id
          LEFT JOIN payment_terms AS PT ON PT.id = A.payment_term_id
          LEFT JOIN employee AS OWN ON OWN.id = A.owner_id
          WHERE A.id = @id`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching landcost by id: ${error.message}`);
    }
  }

  static async getLastItem(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .query(`SELECT TOP 1 landcost_no FROM ${this.tablename} ORDER BY id DESC`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching last landcost: ${error.message}`);
    }
  }

  static async deleteById(id, userId, req, transaction) {
    try {
      const pool = await getConnection(req);
      const request = transaction ? new sql.Request(transaction) : pool.request();
      await request
        .input('id', sql.Int, id)
        .input('updated_by', sql.Int, userId)
        .query(`UPDATE ${this.tablename} SET is_active = 0, updated_by = @updated_by, updated_at = GETDATE() WHERE id = @id`);
    } catch (error) {
      throw new Error(`Error deleting landcost: ${error.message}`);
    }
  }

  static async cancelEntry(id, userId, req, transaction) {
    try {
      const pool = await getConnection(req);
      const request = transaction ? new sql.Request(transaction) : pool.request();
      await request
        .input('id', sql.Int, id)
        .input('updated_by', sql.Int, userId)
        .query(`UPDATE ${this.tablename} SET status = 'Cancelled', updated_by = @updated_by, updated_at = GETDATE() WHERE id = @id`);
    } catch (error) {
      throw new Error(`Error cancelling landcost: ${error.message}`);
    }
  }

  static async getFirstLastNextPrevDocumentNo(document_id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('document_id', sql.Int, document_id)
        .query(`WITH ranked AS (
            SELECT id, landcost_no AS document_no,
              ROW_NUMBER() OVER (ORDER BY id) AS row_num
            FROM ${this.tablename}
          ),
          first_doc AS (SELECT TOP 1 id AS first_id, landcost_no AS first_document_no FROM ${this.tablename} ORDER BY id ASC),
          last_doc  AS (SELECT TOP 1 id AS last_id,  landcost_no AS last_document_no  FROM ${this.tablename} ORDER BY id DESC),
          doc_format AS (
            SELECT TOP 1 CONCAT(
              prefix,
              CASE WHEN is_year = 1 THEN CONCAT(seperator, year) ELSE '' END,
              seperator,
              RIGHT(CONCAT(REPLICATE('0', no_of_character), next_no), no_of_character),
              CASE WHEN suffix <> '' THEN CONCAT(seperator, suffix) ELSE '' END
            ) AS document_no
            FROM document_numbering WHERE document_id = 60 ORDER BY id DESC
            UNION ALL
            SELECT TOP 1 CAST((document_no + 1) AS nvarchar) FROM ranked
            WHERE NOT EXISTS (SELECT 1 FROM document_numbering WHERE document_id = 60)
            ORDER BY id DESC
          ),
          final_result AS (
            SELECT doc.id AS current_id, doc.current_document_no,
              doc.prev_id AS previous_id, doc.previous_document_no,
              doc.next_id, doc.next_document_no,
              first.first_id, first.first_document_no,
              last.last_id, last.last_document_no,
              df.document_no AS next_new_document_no
            FROM first_doc first
            CROSS JOIN last_doc last
            CROSS JOIN doc_format df
            LEFT JOIN (
              SELECT curr.id, curr.document_no AS current_document_no,
                prev.id AS prev_id, prev.document_no AS previous_document_no,
                nxt.id AS next_id, nxt.document_no AS next_document_no
              FROM ranked curr
              LEFT JOIN ranked prev ON curr.row_num = prev.row_num + 1
              LEFT JOIN ranked nxt  ON curr.row_num = nxt.row_num - 1
              WHERE curr.id = @document_id
            ) AS doc ON 1=1
          )
          SELECT current_id, current_document_no,
            previous_id, previous_document_no,
            next_id, next_document_no,
            first_id, first_document_no,
            last_id, last_document_no,
            next_new_document_no
          FROM final_result`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching landcost nav: ${error.message}`);
    }
  }

    static async getlanded_costs(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .query(`SELECT * FROM landed_costs `);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching last landcost: ${error.message}`);
    }
  }

}

module.exports = LandedCost;