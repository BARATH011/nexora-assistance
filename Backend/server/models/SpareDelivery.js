const getConnection = require('../server');
const sql = require('mssql');

class SpareDelivery {
  static tablename = 'spare_delivery';

  static async create(data, req, transaction) {
    try {
      const pool = await getConnection(req);
      const request = transaction ? new sql.Request(transaction) : pool.request();
      const result = await request
        .input('delivery_no', sql.NVarChar, data.delivery_no)
        .input('status', sql.NVarChar, data.status || 'Open')
        .input('delivery_date', sql.Date, data.delivery_date)
        .input('posting_date', sql.Date, data.posting_date)
        .input('customer_id', sql.Int, data.customer_id)
        .input('name', sql.NVarChar(sql.MAX), data.name)
        .input('contact_person_id', sql.Int, data.contact_person_id || null)
        .input('bp_project_id', sql.Int, data.bp_project_id || null)
        .input('sales_emp_id', sql.Int, data.sales_emp_id || null)
        .input('owner_id', sql.Int, data.owner_id || null)
        .input('branch_id', sql.Int, data.branch_id || null)
        .input('branch_showroom_id', sql.Int, data.branch_showroom_id || null)
        .input('service_call_id', sql.Int, data.service_call_id || null)
        .input('service_call_no', sql.NVarChar, data.service_call_no || null)
        .input('delivery_mode', sql.NVarChar, data.delivery_mode || null)
        .input('courier_name', sql.NVarChar, data.courier_name || null)
        .input('courier_tracking_no', sql.NVarChar, data.courier_tracking_no || null)
        .input('handed_over_date', sql.Date, data.handed_over_date || null)
        .input('employee_id', sql.Int, data.employee_id || null)
        .input('employee_name', sql.NVarChar, data.employee_name || null)
        .input('received_by', sql.NVarChar, data.received_by || null)
        .input('remarks', sql.NVarChar(sql.MAX), data.remarks || null)
        .input('narration', sql.NVarChar(sql.MAX), data.narration || null)
        .input('created_by', sql.Int, data.created_by)
        .query(`INSERT INTO ${this.tablename} (
          delivery_no, status, delivery_date, posting_date, customer_id, name, contact_person_id,
          bp_project_id, sales_emp_id, owner_id, branch_id, branch_showroom_id, service_call_id,
          service_call_no, delivery_mode, courier_name, courier_tracking_no, handed_over_date, employee_id, employee_name,
          received_by, remarks, narration, created_by
        ) VALUES (
          @delivery_no, @status, @delivery_date, @posting_date, @customer_id, @name, @contact_person_id,
          @bp_project_id, @sales_emp_id, @owner_id, @branch_id, @branch_showroom_id, @service_call_id,
          @service_call_no, @delivery_mode, @courier_name, @courier_tracking_no, @handed_over_date, @employee_id, @employee_name,
          @received_by, @remarks, @narration, @created_by
        ); SELECT SCOPE_IDENTITY() AS id`);
      return result.recordset[0].id;
    } catch (error) {
      throw new Error(`Error creating spare delivery: ${error.message}`);
    }
  }

  // Only used by the "Copy From Spare Delivery" picker on Spare Invoice.
  // In-warranty lines are now copied onto the invoice too (at 0 value), so a
  // delivery just needs at least one non-deleted item line to be selectable.
  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query(`
        SELECT * FROM ${this.tablename} sd
        WHERE (sd.is_deleted = 0 OR sd.is_deleted IS NULL)
          AND EXISTS (
            SELECT 1 FROM spare_delivery_items sdi
            WHERE sdi.delivery_id = sd.id
              AND (sdi.is_deleted = 0 OR sdi.is_deleted IS NULL)
          )
      `);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching spare deliveries: ${error.message}`);
    }
  }

  static async getLastItem(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .query(`SELECT TOP 1 delivery_no FROM ${this.tablename} ORDER BY id DESC`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching spare delivery: ${error.message}`);
    }
  }

  static async getById(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`SELECT
          A.[id], A.[delivery_no], A.[status],
          FORMAT(A.delivery_date, 'yyyy-MM-dd') AS [delivery_date],
          FORMAT(A.posting_date, 'yyyy-MM-dd') AS [posting_date],
          A.[customer_id], A.[name], A.[contact_person_id],
          (select concat(first_name,' ',last_name) from bp_contact_person where id=A.contact_person_id) as contact_person_name,
          (select mobile from bp_contact_person where id=A.contact_person_id) as contact_person_mobile,
          A.[bp_project_id], A.[sales_emp_id],
          (select CONCAT(first_name,' ',last_name) from employee where id=A.sales_emp_id) as sales_employee_name,
          A.[owner_id], A.[branch_id], A.[branch_showroom_id],
          A.[service_call_id], A.[service_call_no],
          A.[delivery_mode], A.[courier_name], A.[courier_tracking_no],
          FORMAT(A.handed_over_date, 'yyyy-MM-dd') AS [handed_over_date],
          A.[employee_id], A.[employee_name], A.[received_by],
          A.[remarks], A.[narration], A.[cancel_reason], A.[is_active], A.[journal_id], A.[is_invoiced], A.[spare_invoice_id],
          A.[created_by], A.[created_at], A.[updated_by], A.[updated_at],
          B.branch_name AS BranchName
        FROM ${this.tablename} AS A
        LEFT JOIN branch AS B ON B.id=A.branch_id
        WHERE A.id = @id`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching spare delivery: ${error.message}`);
    }
  }

  static async update(id, data, req, transaction) {
    try {
      const pool = await getConnection(req);
      const request = transaction ? new sql.Request(transaction) : pool.request();
      await request
        .input('id', sql.Int, id)
        .input('delivery_no', sql.NVarChar, data.delivery_no)
        .input('status', sql.NVarChar, data.status)
        .input('delivery_date', sql.Date, data.delivery_date)
        .input('posting_date', sql.Date, data.posting_date)
        .input('customer_id', sql.Int, data.customer_id)
        .input('name', sql.NVarChar(sql.MAX), data.name)
        .input('contact_person_id', sql.Int, data.contact_person_id || null)
        .input('bp_project_id', sql.Int, data.bp_project_id || null)
        .input('sales_emp_id', sql.Int, data.sales_emp_id || null)
        .input('owner_id', sql.Int, data.owner_id || null)
        .input('branch_id', sql.Int, data.branch_id || null)
        .input('branch_showroom_id', sql.Int, data.branch_showroom_id || null)
        .input('service_call_id', sql.Int, data.service_call_id || null)
        .input('service_call_no', sql.NVarChar, data.service_call_no || null)
        .input('delivery_mode', sql.NVarChar, data.delivery_mode || null)
        .input('courier_name', sql.NVarChar, data.courier_name || null)
        .input('courier_tracking_no', sql.NVarChar, data.courier_tracking_no || null)
        .input('handed_over_date', sql.Date, data.handed_over_date || null)
        .input('employee_id', sql.Int, data.employee_id || null)
        .input('employee_name', sql.NVarChar, data.employee_name || null)
        .input('received_by', sql.NVarChar, data.received_by || null)
        .input('remarks', sql.NVarChar(sql.MAX), data.remarks || null)
        .input('narration', sql.NVarChar(sql.MAX), data.narration || null)
        .input('is_active', sql.TinyInt, data.is_active ?? 1)
        .input('updated_by', sql.Int, data.updated_by)
        .query(`UPDATE ${this.tablename} SET
          delivery_no=@delivery_no, status=@status, delivery_date=@delivery_date, posting_date=@posting_date,
          customer_id=@customer_id, name=@name, contact_person_id=@contact_person_id,
          bp_project_id=@bp_project_id, sales_emp_id=@sales_emp_id, owner_id=@owner_id,
          branch_id=@branch_id, branch_showroom_id=@branch_showroom_id,
          service_call_id=@service_call_id, service_call_no=@service_call_no,
          delivery_mode=@delivery_mode, courier_name=@courier_name, courier_tracking_no=@courier_tracking_no,
          handed_over_date=@handed_over_date,
          employee_id=@employee_id, employee_name=@employee_name, received_by=@received_by,
          remarks=@remarks, narration=@narration, is_active=@is_active, updated_by=@updated_by
        WHERE id=@id`);
    } catch (error) {
      throw new Error(`Error updating spare delivery: ${error.message}`);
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

  // Fully invoiced deliveries are also closed, so they drop out of editing
  // and any "pending delivery" lists, not just the invoice picker.
  static async markInvoiced(id, spareInvoiceId, userId, req, transaction) {
    try {
      const pool = await getConnection(req);
      const request = transaction ? new sql.Request(transaction) : pool.request();
      await request
        .input('id', sql.Int, id)
        .input('spare_invoice_id', sql.Int, spareInvoiceId)
        .input('updated_by', sql.Int, userId)
        .query(`UPDATE ${this.tablename} SET is_invoiced=1, spare_invoice_id=@spare_invoice_id, status='Closed', updated_by=@updated_by WHERE id=@id`);
    } catch (error) {
      throw new Error(`Error updating ${this.tablename}: ${error.message}`);
    }
  }

  // Reopens a delivery that a later edit (e.g. reducing invoiced quantity,
  // cancelling the invoice) made no longer fully invoiced. Only reopens
  // deliveries this same invoicing flow closed, never one closed manually.
  static async unmarkInvoiced(id, userId, req, transaction) {
    try {
      const pool = await getConnection(req);
      const request = transaction ? new sql.Request(transaction) : pool.request();
      await request
        .input('id', sql.Int, id)
        .input('updated_by', sql.Int, userId)
        .query(`
          UPDATE ${this.tablename} SET
            is_invoiced=0,
            status = CASE WHEN status = 'Closed' THEN 'Open' ELSE status END,
            updated_by=@updated_by
          WHERE id=@id
        `);
    } catch (error) {
      throw new Error(`Error updating ${this.tablename}: ${error.message}`);
    }
  }

  // A delivery is only "fully invoiced" once every one of its item lines has
  // been billed in full — a partial invoice must leave it selectable in the
  // "Copy From Spare Delivery" picker so the remainder can still be billed.
  static async isFullyInvoiced(deliveryId, req, transaction = null) {
    const pool = await getConnection(req);
    const request = transaction ? new sql.Request(transaction) : pool.request();
    const result = await request
      .input('delivery_id', sql.Int, deliveryId)
      .query(`
        SELECT COUNT(*) AS short_count
        FROM spare_delivery_items sdi
        WHERE sdi.delivery_id = @delivery_id
          AND (sdi.is_deleted = 0 OR sdi.is_deleted IS NULL)
          AND ISNULL(sdi.quantity, 0) > (
            SELECT ISNULL(SUM(sii.quantity), 0)
            FROM spare_invoice_items sii
            INNER JOIN spare_invoice si ON si.id = sii.invoice_id
            WHERE sii.base_type = 'spare_delivery'
              AND sii.base_line_id = CAST(sdi.id AS NVARCHAR)
              AND (sii.is_deleted = 0 OR sii.is_deleted IS NULL)
              AND si.status <> 'Cancelled'
          )
      `);
    return (result.recordset[0]?.short_count || 0) === 0;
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
        .query(`UPDATE ${this.tablename} SET status='Cancelled', updated_by=@updated_by, narration=@narration, cancel_reason=@cancel_reason WHERE id=@id`);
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

  static async delete(id, req) {
    try {
      const pool = await getConnection(req);
      await pool.request()
        .input('id', sql.Int, id)
        .query(`UPDATE ${this.tablename} SET is_deleted = 1 WHERE id=@id`);
    } catch (error) {
      throw new Error(`Error deleting spare delivery: ${error.message}`);
    }
  }

  static async getAllSearch(dataFilter, req) {
    try {
      const pool = await getConnection(req);
      let query = `
        SELECT sd.*,
          bd.name AS branch_name,
          CONCAT(e.first_name,' ',e.last_name) AS sales_employee_name
        FROM ${this.tablename} sd
        LEFT JOIN branch_details bd ON sd.branch_showroom_id = bd.id
        LEFT JOIN employee e ON sd.sales_emp_id = e.id
        WHERE (sd.is_deleted = 0 OR sd.is_deleted IS NULL)
          AND (sd.delivery_date BETWEEN @startDate AND @endDate)
      `;
      let countQuery = `
        SELECT COUNT(*) AS totalRecords
        FROM ${this.tablename} sd
        WHERE (sd.is_deleted = 0 OR sd.is_deleted IS NULL)
          AND (sd.delivery_date BETWEEN @startDate AND @endDate)
      `;
      let request = pool.request();

      if (dataFilter.search && dataFilter.search.trim() !== '') {
        const searchClause = `
          AND (
            sd.delivery_no LIKE @search
            OR sd.name LIKE @search
            OR sd.service_call_no LIKE @search
          )`;
        query += searchClause;
        countQuery += ` AND (sd.delivery_no LIKE @search OR sd.name LIKE @search OR sd.service_call_no LIKE @search)`;
        request.input('search', sql.NVarChar, `%${dataFilter.search.trim()}%`);
      }

      if (dataFilter.status && dataFilter.status !== 'All') {
        query += ` AND sd.status = @status`;
        countQuery += ` AND sd.status = @status`;
        request.input('status', sql.NVarChar, dataFilter.status);
      }

      request
        .input('startDate', sql.Date, dataFilter.startDate)
        .input('endDate', sql.Date, dataFilter.endDate);

      const perPage = dataFilter.perPage || 50;
      const currentPage = dataFilter.currentPage || 1;
      const offset = (currentPage - 1) * perPage;

      query += ` ORDER BY sd.id DESC OFFSET @offset ROWS FETCH NEXT @perPage ROWS ONLY`;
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
      console.error('Error retrieving spare deliveries:', err);
      throw new Error('Error retrieving spare deliveries');
    }
  }

  // Only used by the "Copy From Spare Delivery" picker on Spare Invoice — a
  // delivery with nothing but in-warranty lines has nothing billable, so it's
  // excluded (EXISTS at least one out-of-warranty, non-deleted item line).
  // In-warranty lines are now copied onto the invoice too (at 0 value), so a
  // delivery just needs at least one non-deleted item line to be selectable
  // (not specifically an out-of-warranty one).
  static async getByCustomerId(customer_id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('customer_id', sql.Int, customer_id)
        .query(`
          SELECT * FROM ${this.tablename} sd
          WHERE sd.customer_id=@customer_id AND sd.status IN ('Open','Closed')
            AND (sd.is_deleted = 0 OR sd.is_deleted IS NULL)
            AND (sd.is_invoiced = 0 OR sd.is_invoiced IS NULL)
            AND EXISTS (
              SELECT 1 FROM spare_delivery_items sdi
              WHERE sdi.delivery_id = sd.id
                AND (sdi.is_deleted = 0 OR sdi.is_deleted IS NULL)
            )
        `);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching spare_delivery: ${error.message}`);
    }
  }

  static async getSearchDocumentNo(document_no, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('document_no', sql.NVarChar, document_no)
        .query(`SELECT * FROM ${this.tablename} WHERE delivery_no = @document_no`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching ${this.tablename}: ${error.message}`);
    }
  }

  static async getByServiceCallId(serviceCallId, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('service_call_id', sql.Int, serviceCallId)
        .query(`
          SELECT id, delivery_no, status
          FROM ${this.tablename}
          WHERE service_call_id = @service_call_id
        `);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching spare deliveries by service call id: ${error.message}`);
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
                .input('updated_at', sql.DateTime, new Date())
                .query(`
                    UPDATE ${this.tablename}
                    SET 
                        status = @status,
                        updated_by = @updated_by,
                        updated_at = @updated_at
                    WHERE id = @id
                `);
        } catch (error) {
            throw new Error(`Error updating spare delivery status: ${error.message}`);
        }
    }
}

module.exports = SpareDelivery;
