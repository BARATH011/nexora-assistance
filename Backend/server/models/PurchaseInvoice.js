const getConnection = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');

class PurchaseInvoice {
  static tablename = 'purchase_invoice';
  static async create(data, req, transaction) {
    try {
      const pool = await getConnection(req);
      const request = transaction ? new sql.Request(transaction) : pool.request();
      // const request =  pool.request()
      request.input('location_id', sql.Int, data.location_id)
        .input('transaction_type', sql.NVarChar, data.transaction_type || null)
        .input('vendor_id', sql.Int, data.vendor_id)
        .input('invoice_no', sql.NVarChar, data.invoice_no)
        .input('status', sql.NVarChar, data.status)
        .input('invoice_date', sql.Date, data.invoice_date)
        .input('posting_date', sql.Date, data.posting_date || null)
        .input('due_date', sql.Date, data.due_date || null)
        .input('name', sql.NVarChar, data.name)
        .input('contact_person_id', sql.Int, data.contact_person_id || null)
        .input('payment_term_id', sql.Int, data.payment_term_id || null)
        .input('bp_project_id', sql.Int, data.bp_project_id || null)
        .input('sales_emp_id', sql.Int, data.sales_emp_id || null)
        .input('owner_id', sql.Int, data.owner_id || null)
        .input('sub_total', sql.Float, data.sub_total || 0.0)
        .input('discount_percent', sql.Float, data.discount_percent || 0.0)
        .input('discount', sql.Float, data.discount || 0.0)
        .input('tax', sql.Float, data.tax || 0.0)
        .input('round_off', sql.Float, data.round_off || 0.0)
        .input('total', sql.Float, data.total || 0.0)
        .input('remarks', sql.Text, data.remarks || null)
        //.input('is_active', sql.TinyInt, data.is_active)
        .input('created_by', sql.Int, data.created_by)
        .input('freight', sql.Float, data.freight || 0.0)
        .input('currency_id', sql.Int, data.currency_id || null)
        .input('currency_type', sql.NVarChar, data.currency_type || null)
        .input('branch_id', sql.Int, data.branch_id || null)
        .input('applied_amount', sql.Float, data.applied_amount || 0.0)
        .input('paid_amount', sql.Float, data.paid_amount || 0.0)
        .input('balance_amount', sql.Float, data.total || 0.0)
        .input('gross_amount', sql.Float, data.gross_amount || 0.0)
        .input('freight_tax_amount', sql.Float, data.freight_tax_amount || 0.0)
        .input('narration', sql.NVarChar, data.narration || null)
        .input('project_name', sql.NVarChar, data.project_name || null)
        .input('purchase_type', sql.NVarChar, data.purchase_type || null)
        .input('mrs_no', sql.NVarChar, data.mrs_no || null)
        .input('mrs_date', sql.Date, data.mrs_date || null)
        .input('delivery_date', sql.Date, data.delivery_date || null)
        .input('bill_no', sql.NVarChar, data.bill_no || null)
        .input('po_no', sql.Int, data.po_no || null)
        .input('bill_date', sql.Date, data.bill_date || null)
        .input('down_payment', sql.Float, data.down_payment || null)
        .input('exchange_rate', sql.Float, data.exchange_rate || null)
        .input('branch_showroom_id', sql.Int, data.branch_showroom_id || null)
      // .input('created_at', sql.DateTime, new Date())
      let query = `INSERT INTO purchase_invoice ( location_id, transaction_type,
          vendor_id, invoice_no, status, invoice_date, posting_date, due_date, name, contact_person_id,
          payment_term_id, bp_project_id, sales_emp_id, owner_id, sub_total, discount_percent,
          discount, tax, round_off, total, remarks, created_by, freight, applied_amount, paid_amount, balance_amount, currency_id, branch_id, 
          gross_amount, freight_tax_amount, narration, project_name, purchase_type,mrs_no,mrs_date, down_payment, 
          currency_type,delivery_date,bill_date,bill_no,po_no,exchange_rate,branch_showroom_id
        ) VALUES ( @location_id, @transaction_type,
          @vendor_id, @invoice_no, @status, @invoice_date, @posting_date, @due_date, @name, @contact_person_id,
          @payment_term_id, @bp_project_id, @sales_emp_id, @owner_id, @sub_total, @discount_percent,
          @discount, @tax, @round_off, @total, @remarks,   @created_by, @freight, @applied_amount, @paid_amount, @balance_amount, @currency_id, 
          @branch_id, @gross_amount, @freight_tax_amount, @narration, @project_name, @purchase_type,
          @mrs_no,@mrs_date, @down_payment, @currency_type,@delivery_date,@bill_date,@bill_no,@po_no,@exchange_rate,@branch_showroom_id
        ); SELECT SCOPE_IDENTITY() AS id`;
      const result = await request.query(query);

      return result.recordset[0].id;
    } catch (error) {
      throw new Error(`Error creating purchase invoice: ${error.message}`);
    }
  }

  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query(`
        SELECT pi.*, bp.code AS vendor_code
        FROM ${this.tablename} pi
        LEFT JOIN businesspartners bp ON pi.vendor_id = bp.id
        ORDER BY pi.id DESC
      `);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching purchase invoice: ${error.message}`);
    }
  }

  static async getLastItem(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()

        .query('SELECT invoice_no FROM purchase_invoice   ORDER BY id DESC');
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching purchase invoice: ${error.message}`);
    }
  }
  // static async getById(id, req) {
  //   try {
  //     const pool = await getConnection(req);
  //     const result = await pool.request()
  //       .input('id', sql.Int, id)
  //       .query(`SELECT [id], [vendor_id], [location_id], [transaction_type]
  //       ,[invoice_no]
  //       ,[status]
  //       ,FORMAT(invoice_date, 'yyyy-MM-dd') as [invoice_date]
  //       ,FORMAT(posting_date, 'yyyy-MM-dd') as [posting_date]
  //       ,FORMAT(due_date, 'yyyy-MM-dd') as [due_date]
  //       ,FORMAT(delivery_date, 'yyyy-MM-dd') as [delivery_date]
  //       ,FORMAT(bill_date, 'yyyy-MM-dd') as [bill_date]
  //       ,[bill_no]
  //       ,[po_no]

  //       ,[name]
  //       ,[contact_person_id]
  //       ,[vendor_ref_no]
  //       ,[payment_term_id]
  //       ,[bp_project_id]
  //       ,[sales_emp_id]
  //       ,[owner_id]
  //       ,[sub_total]
  //       ,[discount_percent]
  //       ,[discount]
  //       ,[tax]
  //       ,[round_off]
  //       ,[total]
  //       ,[freight]
  //       ,[applied_amount]
  //       ,[paid_amount]
  //       ,[balance_amount]
  //       ,[remarks]
  //       ,[currency_id]
  //       ,currency_type
  //       ,[branch_id]
  //       ,[narration]
  //       ,[gross_amount]
  //       ,[freight_tax_amount]
  //       ,[journal_id]
  //        , [mrs_no]
  //        ,FORMAT(mrs_date, 'yyyy-MM-dd') as  [mrs_date]
  //       ,project_name, purchase_type, down_payment
  //       ,[is_active] FROM purchase_invoice WHERE id = @id`);
  //     return result.recordset[0];
  //   } catch (error) {
  //     throw new Error(`Error fetching purchase invoice: ${error.message}`);
  //   }
  // }

  static async getById(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`SELECT 
        A.[id], 
        A.[vendor_id], 
        A.[location_id], 
        A.[transaction_type],
        A.[invoice_no],
        A.[status],
        FORMAT(A.invoice_date, 'yyyy-MM-dd') as [invoice_date],
        FORMAT(A.posting_date, 'yyyy-MM-dd') as [posting_date],
        FORMAT(A.due_date, 'yyyy-MM-dd') as [due_date],
        FORMAT(A.delivery_date, 'yyyy-MM-dd') as [delivery_date],
        FORMAT(A.bill_date, 'yyyy-MM-dd') as [bill_date],
        A.[bill_no],
        A.[po_no],
        A.[name],
        A.[contact_person_id],
        A.[vendor_ref_no],
        A.[payment_term_id],
        A.[bp_project_id],
        A.[sales_emp_id],
        A.[owner_id],
        A.[sub_total],
        A.[discount_percent],
        A.[discount],
        A.[tax],
        A.[round_off],
        A.[total],
        A.[freight],
        A.[applied_amount],
        A.[paid_amount],
        A.[balance_amount],
        A.[remarks],
        A.[currency_id],
        A.currency_type,
        A.[branch_id],
        A.[branch_showroom_id],
        A.[narration],
        A.[gross_amount],
        A.[freight_tax_amount],
        A.[journal_id],
        A.[mrs_no],
         A.[exchange_rate],
        FORMAT(A.mrs_date, 'yyyy-MM-dd') as [mrs_date],
        A.project_name, 
        A.purchase_type, 
        A.down_payment,
        A.[is_active],
        -- Added fields
        B.name AS payment_term_name,
        C.branch_name AS branch_name,
        D.id AS base_document_id,
        D.receipt_no AS base_document_no
        FROM purchase_invoice AS A
        LEFT JOIN payment_terms AS B ON B.id = A.payment_term_id
        LEFT JOIN branch AS C ON C.id = A.branch_id
        OUTER APPLY (
          SELECT TOP 1 base_id
          FROM purchase_invoice_items
          WHERE invoice_id = A.id
            AND base_type = 'purchase_receipt'
            AND base_id IS NOT NULL
        ) AS ITEMBASE
        LEFT JOIN purchase_receipt AS D ON D.id = ITEMBASE.base_id
        WHERE A.id = @id`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching purchase invoice: ${error.message}`);
    }
  }

  static async getByCustomerId(vendor_id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('vendor_id', sql.Int, vendor_id)
        .query(`SELECT * FROM purchase_invoice where vendor_id=@vendor_id and status ='Open'`);

      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching purchase invoice: ${error.message}`);
    }
  }

  static async update(id, data, req) {
    try {
      const pool = await getConnection(req);
      await pool.request()
        .input('id', sql.Int, id)
        .input('location_id', sql.Int, data.location_id)
        .input('transaction_type', sql.NVarChar, data.transaction_type)
        .input('vendor_id', sql.Int, data.vendor_id)
        .input('invoice_no', sql.NVarChar, data.invoice_no)
        .input('status', sql.NVarChar, data.status)
        .input('invoice_date', sql.Date, data.invoice_date)
        .input('posting_date', sql.Date, data.posting_date)
        .input('due_date', sql.Date, data.due_date)
        .input('name', sql.NVarChar, data.name)
        .input('contact_person_id', sql.Int, data.contact_person_id || null)
        .input('payment_term_id', sql.Int, data.payment_term_id || null)
        .input('bp_project_id', sql.Int, data.bp_project_id || null)
        .input('sales_emp_id', sql.Int, data.sales_emp_id || null)
        .input('owner_id', sql.Int, data.owner_id || null)
        .input('sub_total', sql.Float, data.sub_total || null)
        .input('discount_percent', sql.Float, data.discount_percent || null)
        .input('discount', sql.Float, data.discount || 0.0)
        .input('tax', sql.Float, data.tax || 0.0)
        .input('round_off', sql.Float, data.round_off || 0.0)
        .input('total', sql.Float, data.total || 0.0)
        .input('remarks', sql.Text, data.remarks || null)
        .input('is_active', sql.TinyInt, data.is_active)
        .input('updated_by', sql.Int, data.updated_by)
        .input('freight', sql.Float, data.freight || null)
        .input('currency_id', sql.Int, data.currency_id || null)
        .input('currency_type', sql.NVarChar, data.currency_type || null)
        .input('branch_id', sql.Int, data.branch_id || null)
        .input('gross_amount', sql.Float, data.gross_amount || null)
        .input('freight_tax_amount', sql.Float, data.freight_tax_amount || null)
        .input('applied_amount', sql.Float, data.applied_amount || null)
        .input('paid_amount', sql.Float, data.paid_amount || null)
        .input('balance_amount', sql.Float, data.balance_amount || null)
        .input('narration', sql.NVarChar, data.narration || null)
        .input('project_name', sql.NVarChar, data.project_name || null)
        .input('purchase_type', sql.NVarChar, data.purchase_type || null)
        .input('mrs_no', sql.NVarChar, data.mrs_no || null)
        .input('mrs_date', sql.Date, data.mrs_date || null)
        .input('delivery_date', sql.Date, data.delivery_date || null)
        .input('bill_no', sql.NVarChar, data.bill_no || null)
        .input('po_no', sql.Int, data.po_no || null)
        .input('bill_date', sql.Date, data.bill_date || null)
        .input('down_payment', sql.Float, data.down_payment || null)
        .input('exchange_rate', sql.Float, data.exchange_rate || null)
        .input('branch_showroom_id', sql.Int, data.branch_showroom_id || null)
        .query(`UPDATE purchase_invoice SET location_id = @location_id, transaction_type = @transaction_type,
          vendor_id = @vendor_id, invoice_no = @invoice_no, status = @status, invoice_date = @invoice_date,
          posting_date = @posting_date, due_date = @due_date, name = @name, contact_person_id = @contact_person_id,
          payment_term_id = @payment_term_id, bp_project_id = @bp_project_id, sales_emp_id = @sales_emp_id,
          owner_id = @owner_id, sub_total = @sub_total, discount_percent = @discount_percent, discount = @discount,
          tax = @tax, round_off=@round_off, total = @total, remarks = @remarks, is_active = @is_active,
          updated_by = @updated_by , freight = @freight,  applied_amount = @applied_amount,
          paid_amount = @paid_amount,  balance_amount = @balance_amount, currency_id = @currency_id, branch_id = @branch_id, 
          gross_amount = @gross_amount, freight_tax_amount = @freight_tax_amount, narration = @narration, 
          project_name =@project_name, purchase_type = @purchase_type,mrs_no = @mrs_no,mrs_date = @mrs_date, down_payment = @down_payment,
          currency_type = @currency_type,delivery_date=@delivery_date,bill_no=@bill_no,po_no=@po_no,bill_date=@bill_date, exchange_rate = @exchange_rate, branch_showroom_id = @branch_showroom_id 
        WHERE id = @id`);
    } catch (error) {
      throw new Error(`Error updating purchase invoice: ${error.message}`);
    }
  }

  static async updateParentStatus(id, status, userId, req, transaction) {
    try {
      const pool = await getConnection(req);
      // await pool.request()
      let request = (transaction ? new sql.Request(transaction) : pool.Request())
      // const result = await pool.request()
      const result = await request
        .input('id', sql.Int, id)
        .input('status', sql.NVarChar, status)
        .input('updated_by', sql.Int, userId)

        .query(`UPDATE ${this.tablename} SET
          status = @status,  
         updated_by = @updated_by
       WHERE id = @id`);
    } catch (error) {
      throw new Error(`Error updating ${this.tablename}: ${error.message}`);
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

        .query(`UPDATE ${this.tablename} SET
          journal_id = @journal_id,  
         updated_by = @updated_by
       WHERE id = @id`);

    } catch (error) {
      throw new Error(`Error updating ${this.tablename}: ${error.message}`);
    }
  }

  static async delete(id, req) {
    try {
      const pool = await getConnection(req);
      await pool.request()
        .input('id', sql.Int, id)
        .query('DELETE FROM purchase_invoice WHERE id = @id');
    } catch (error) {
      throw new Error(`Error deleting purchase invoice: ${error.message}`);
    }
  }

  static async getAllSearch(dataFilter, req) {
    try {
      console.log("dataFilter:", dataFilter);
      const pool = await getConnection(req);
      let query = `
        SELECT pi.*, bp.code AS vendor_code
        FROM ${this.tablename} pi
        LEFT JOIN businesspartners bp ON pi.vendor_id = bp.id
        WHERE (pi.invoice_date BETWEEN @startDate AND @endDate)
      `;
      let countQuery = `
        SELECT COUNT(*) AS totalRecords
        FROM ${this.tablename} pi
        LEFT JOIN businesspartners bp ON pi.vendor_id = bp.id
        WHERE (pi.invoice_date BETWEEN @startDate AND @endDate)
      `;
      let request = pool.request();

      // Apply search across invoice_no and name if provided
      if (dataFilter.search !== null && dataFilter.search !== undefined && dataFilter.search !== '') {
        query += ` AND (pi.invoice_no LIKE @search OR pi.name LIKE @search OR bp.code LIKE @search)`;
        countQuery += ` AND (pi.invoice_no LIKE @search OR pi.name LIKE @search OR bp.code LIKE @search)`;
        request.input("search", sql.NVarChar, `%${dataFilter.search}%`);
      }

      // Apply status filter only if it's not 'All'
      if (dataFilter.status !== 'All') {
        query += ` AND pi.status = @status`;
        countQuery += ` AND pi.status = @status`;
        request.input("status", sql.NVarChar, dataFilter.status);
      }

      // Add date range filter
      request
        .input("startDate", sql.Date, dataFilter.startDate)
        .input("endDate", sql.Date, dataFilter.endDate);

      // Calculate the offset for pagination
      const perPage = dataFilter.perPage || 50; // Default items per page
      const currentPage = dataFilter.currentPage || 1; // Default to page 1
      const offset = (currentPage - 1) * perPage;

      // Add pagination to the query
      query += ` ORDER BY pi.id DESC OFFSET @offset ROWS FETCH NEXT @perPage ROWS ONLY`;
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


  static async getRelationsshipByParentId(baseIds, req) {
    try {
      const pool = await getConnection(req);
      const request = await pool.request()
      // let query = `SELECT concat('piv', A.id) as id, A.id as parent_id,  A.invoice_no as data_id, A.invoice_date as data_date, A.total as data_amount, B.base_id, COUNT(B.id) as total_item_count
      //             FROM purchase_invoice AS A
      //             JOIN purchase_invoice_items AS B ON A.id = B.invoice_id
      //             WHERE B.base_id IN (${baseIds.map((id, index) => '@id' + index).join(', ')})
      //             GROUP BY A.id, A.invoice_no, A.invoice_date, A.total, B.base_id`

      let query = `SELECT concat('piv', A.id) as id, A.id as parent_id,  A.invoice_no as data_id, A.invoice_date as data_date, A.total as data_amount, A.base_id, COUNT(A.child_id) as total_item_count
                      FROM vw_purchase_invoice AS A
                    
                      WHERE A.base_id IN (${baseIds.map((id, index) => '@id' + index).join(', ')})
                      GROUP BY A.id, A.invoice_no, A.invoice_date, A.total, A.base_id`


      // Bind the parameters dynamically
      baseIds.forEach((id, index) => {
        request.input('id' + index, sql.Int, id);
      });

      // Execute the query
      let result = await request.query(query);
      return result.recordset;

    } catch (err) {
      console.error('Error fetching purchase invoice item by indent_id ID:', err);
      throw new Error('Error fetching purchase invoice item by indent_id ID');
    }
  }

  static async getRelationsshipById(baseIds, req) {
    try {
      const pool = await getConnection(req);
      const request = await pool.request()
      // let query = `SELECT concat('piv', A.id) as id, A.id as parent_id,  A.invoice_no as data_id, A.invoice_date as data_date, A.total as data_amount, B.base_id, COUNT(B.id) as total_item_count
      //             FROM purchase_invoice AS A
      //             JOIN purchase_invoice_items AS B ON A.id = B.invoice_id
      //             WHERE A.id IN (${baseIds.map((id, index) => '@id' + index).join(', ')})
      //             GROUP BY A.id, A.invoice_no, A.invoice_date, A.total, B.base_id`

      let query = `SELECT concat('piv', A.id) as id, A.id as parent_id,  A.invoice_no as data_id, A.invoice_date as data_date, A.total as data_amount, A.base_id, COUNT(A.child_id) as total_item_count
                    FROM vw_purchase_invoice AS A
                   
                    WHERE A.id IN (${baseIds.map((id, index) => '@id' + index).join(', ')})
                    GROUP BY A.id, A.invoice_no, A.invoice_date, A.total, A.base_id`

      // Bind the parameters dynamically
      baseIds.forEach((id, index) => {
        request.input('id' + index, sql.Int, id);
      });

      // Execute the query
      let result = await request.query(query);
      return result.recordset;

    } catch (err) {
      console.error('Error fetching purchase invoice item by indent_id ID:', err);
      throw new Error('Error fetching purchase invoice item by indent_id ID');
    }
  }

  static async getInvoiceByVendor(vendor_id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('vendor_id', sql.Int, vendor_id)
        .query(`SELECT [id], [vendor_id], [location_id], [transaction_type]
          ,[invoice_no] as document_no
          ,'1 of 1' as [installment]
          ,[status]
          ,'PI' as [document_type]
          ,FORMAT(invoice_date, 'yyyy-MM-dd') as [document_date]
          ,FORMAT(delivery_date, 'yyyy-MM-dd') as [delivery_date]
          ,FORMAT(bill_date, 'yyyy-MM-dd') as [bill_date]
          ,bill_no
          ,po_no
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
          , [mrs_no]
         ,FORMAT(mrs_date, 'yyyy-MM-dd') as  [mrs_date]
          ,'' as [distr_rule]
          ,[currency_id]
          ,[exchange_rate]
         FROM purchase_invoice where vendor_id=@vendor_id and status ='Open' AND balance_amount != 0`);

      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching purchase invoice: ${error.message}`);
    }
  }

  static async updatePayments(data, req, transaction) {
    try {
      let applied_amount = 0;
      let paid_amount = data.total_payment || 0;
      let balance_amount = parseFloat(data?.balance_due) - parseFloat(paid_amount);

      const pool = await getConnection(req);
      //applied_amount = @applied_amount,
      let request = (transaction ? new sql.Request(transaction) : pool.Request())
      const result = await request
        .input('id', sql.Int, data.id)
        .input('applied_amount', sql.Float, applied_amount)
        .input('paid_amount', sql.Float, paid_amount)
        .input('balance_amount', sql.Float, balance_amount)
        .query(`UPDATE ${this.tablename} SET
                paid_amount = ISNULL(paid_amount, 0) + @paid_amount,
                balance_amount = @balance_amount
              WHERE id = @id
          `);

      return result.rowsAffected[0];
    } catch (err) {
      console.error('Error updating outgoing payment:', err);
      throw new Error('Error updating outgoing payment');
    }
  }

  // static async getSearchDocumentNo(document_no, req) {
  //   try {
  //     const pool = await getConnection(req);
  //     const result = await pool.request()
  //       .input('document_no', sql.NVarChar, document_no)
  //       .query(`SELECT [id], [vendor_id], [location_id], [transaction_type]
  //       ,[invoice_no]
  //       ,[status]
  //       ,FORMAT(invoice_date, 'yyyy-MM-dd') as [invoice_date]
  //       ,FORMAT(posting_date, 'yyyy-MM-dd') as [posting_date]
  //       ,FORMAT(delivery_date, 'yyyy-MM-dd') as [delivery_date]
  //       ,FORMAT(bill_date, 'yyyy-MM-dd') as [bill_date]
  //         ,bill_no
  //         ,po_no
  //       ,[name]
  //       ,[contact_person_id]
  //       ,[vendor_ref_no]
  //       ,[payment_term_id]
  //       ,[bp_project_id]
  //       ,[sales_emp_id]
  //       ,[owner_id]
  //       ,[sub_total]
  //       ,[discount_percent]
  //       ,[discount]
  //       ,[tax]
  //       ,[round_off]
  //       ,[total]
  //       ,[freight]
  //       ,[applied_amount]
  //       ,[paid_amount]
  //       ,[balance_amount]
  //       ,[remarks]
  //       ,[currency_id]
  //       ,currency_type
  //       ,[branch_id]
  //       ,[narration]
  //       ,[gross_amount]
  //       ,[freight_tax_amount]
  //       ,[journal_id]
  //       , [mrs_no]
  //        ,FORMAT(mrs_date, 'yyyy-MM-dd') as  [mrs_date]
  //       ,project_name, purchase_type, down_payment
  //       ,[is_active] FROM ${this.tablename} WHERE invoice_no = @document_no`);
  //     return result.recordset[0];
  //   } catch (error) {
  //     throw new Error(`Error fetching ${this.tablename}: ${error.message}`);
  //   }
  // }

  static async getSearchDocumentNo(document_no, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('document_no', sql.NVarChar, document_no)
        .query(`SELECT 
          A.[id], 
          A.[vendor_id], 
          A.[location_id], 
          A.[transaction_type],
          A.[invoice_no],
          A.[status],
          FORMAT(A.invoice_date, 'yyyy-MM-dd') as [invoice_date],
          FORMAT(A.posting_date, 'yyyy-MM-dd') as [posting_date],
          FORMAT(A.delivery_date, 'yyyy-MM-dd') as [delivery_date],
          FORMAT(A.bill_date, 'yyyy-MM-dd') as [bill_date],
          A.bill_no,
          A.po_no,
          A.[name],
          A.[contact_person_id],
          A.[vendor_ref_no],
          A.[payment_term_id],
          A.[bp_project_id],
          A.[sales_emp_id],
          A.[owner_id],
          A.[sub_total],
          A.[discount_percent],
          A.[discount],
          A.[tax],
          A.[round_off],
          A.[total],
          A.[freight],
          A.[applied_amount],
          A.[paid_amount],
          A.[balance_amount],
          A.[remarks],
          A.[currency_id],
          A.currency_type,
          A.[branch_id],
          A.[narration],
          A.[exchange_rate],
          A.[gross_amount],
          A.[freight_tax_amount],
          A.[journal_id],
          A.[mrs_no],
          FORMAT(A.mrs_date, 'yyyy-MM-dd') as [mrs_date],
          A.project_name, 
          A.purchase_type, 
          A.down_payment,
          A.[is_active],
      
          B.name AS payment_term_name,
          C.branch_name AS branch_name
          FROM ${this.tablename} AS A
          LEFT JOIN payment_terms AS B ON B.id = A.payment_term_id
          LEFT JOIN branch AS C ON C.id = A.branch_id
          WHERE A.invoice_no = @document_no`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching ${this.tablename}: ${error.message}`);
    }
  }


  static async getByMultipleIds(baseIds, req) {
    try {
      const pool = await getConnection(req);
      const request = await pool.request()
      let query = `SELECT 'Purchase Invoice' as document_name, A.id as document_id, A.invoice_no as document_no, A.invoice_date as document_date, A.total, A.discount_percent, A.tax
                    FROM ${this.tablename} AS A
                    WHERE A.id IN (${baseIds.map((id, index) => '@id' + index).join(', ')})
                    ORDER BY A.id`


      // Bind the parameters dynamically
      baseIds.forEach((id, index) => {
        request.input('id' + index, sql.Int, id);
      });

      // Execute the query
      let result = await request.query(query);
      return result.recordset;

    } catch (err) {
      console.error('Error fetching ${this.tablename} item by  IDs:', err);
      throw new Error(`Error fetching ${this.tablename} item by IDs`);
    }
  }


  static async getPurhcaseInvoiceByProjectCostcenter(project_id, cost_center_id, req) {
    try {

      const pool = await getConnection(req);


      let query = `SELECT SUM(Expr3) as total_cost 
      FROM vw_purchase_invoice 
      WHERE bp_project_id = @project_id 
      AND cost_center_id = @cost_center_id 
      AND status NOT IN ('Pending', 'Cancelled') 
      AND purchase_type = 'Project'`;

      let request = pool.request()
        .input("project_id", sql.Int, project_id)
        .input("cost_center_id", sql.Int, cost_center_id);

      // Print the constructed query
      // console.log("Constructed Query:", query);

      // console.log("project_id:", project_id);
      // console.log("cost_center_id:", cost_center_id);
      // Execute the main query to get the paginated result set
      const result = await request.query(query);
      const recordset = result.recordset;

      return recordset[0].total_cost;

    } catch (err) {
      console.error('Error retrieving material orders:', err);
      throw new Error('Error retrieving material orders');
    }
  }
  // static async cancelEntry(id, userId, req) {
  //   try {
  //     const pool = await getConnection(req);
  //     await pool.request()
  //       .input('id', sql.Int, id)
  //       .input('updated_by', sql.Int, userId)
  //       .query(`UPDATE ${this.tablename} SET
  //           status = 'Cancelled',  
  //          updated_by = @updated_by
  //        WHERE id = @id`);
  //   } catch (error) {
  //     throw new Error(`Error updating ${this.tablename}: ${error.message}`);
  //   }
  // }


  static async cancelEntry(id, userId, req, transaction) {
    try {
      const pool = await getConnection(req);
      const comment = req.body.comment || '';
      let request = transaction ? new sql.Request(transaction) : pool.request();
      await request
        .input('id', sql.Int, id)
        .input('updated_by', sql.Int, userId)
        .input('narration', sql.NVarChar, comment)
        .query(`
          UPDATE ${this.tablename}
          SET
            status = 'Cancelled',
            updated_by = @updated_by
          WHERE id = @id
        `);
      // await pool.request()
      //   .input('id', sql.Int, id)
      //   .query(`
      //     UPDATE approval_inbox
      //     SET status = 'Cancelled'
      //     WHERE document_type='Sales Enquiry' and document_id = @id
      //   `);

      // await pool.request()
      //   .input('id', sql.Int, id)
      //   .query(`
      //     UPDATE [approval_inbox_authorizer]
      //     SET status = 'Cancelled'
      //     WHERE parent_id = (SELECT id from approval_inbox where document_type='Sales Enquiry' and document_id = @id)  
      //   `);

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
        .query(`
          UPDATE ${this.tablename}
          SET
            status = 'Closed',
            updated_by = @updated_by,
            remarks = @remarks
          WHERE id = @id AND  status = 'Open'
        `);

    } catch (error) {
      throw new Error(`Error closing entry in ${this.tablename}: ${error.message}`);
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
                      invoice_no as document_no,
                      ROW_NUMBER() OVER (ORDER BY id) AS row_num
                  FROM ${this.tablename} 
              ),
              first_invoice AS (
                  SELECT TOP 1 
                      id AS first_id,
                      invoice_no AS first_document_no
                  FROM ${this.tablename}
                  ORDER BY id ASC
              ),
              last_invoice AS (
                  SELECT TOP 1 
                      id AS last_id,
                      invoice_no AS last_document_no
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
                  WHERE document_id = 48 ORDER BY id DESC
                  UNION ALL
                  SELECT TOP 1 CASE
                   WHEN ISNUMERIC(document_no) = 1 
                      THEN CAST((CAST(document_no AS INT) + 1) AS NVARCHAR)
                      ELSE document_no
                  END AS document_no FROM ranked_invoices WHERE NOT EXISTS (
                        SELECT 1 FROM document_numbering WHERE document_id = 48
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
      throw new Error(`Error fetching sales_invoice: ${error.message}`);
    }
  }


  // New Supplier Aging Report
  static async getSupplierAging(filters, req) {
    try {
      const { agingDate, businessPartnerID, dateType, fromDate, toDate, intervals, intervalType, branch_showroom_id, sales_emp_id } = filters;

      if (!agingDate) throw new Error('Missing agingDate');

      const defaultIntervals = [30, 60, 90, 120];
      const sortedIntervals = (intervals && intervals.length ? intervals : defaultIntervals)
        .map(Number)
        .filter(n => !isNaN(n))
        .sort((a, b) => a - b);

      const pool = await getConnection(req);
      const request = pool.request();

      request.input('fdate', sql.Date, fromDate);
      request.input('tdate', sql.Date, toDate);
      request.input('adate', sql.Date, agingDate);
      request.input('customerCodes', sql.NVarChar, (businessPartnerID || []).join(','));
      request.input('intervalType', sql.NVarChar, intervalType || 'Days');
      const dateTypeMap = {
        'posting_date': 'Posting Date',
        'due_date': 'Due Date',
        'invoice_date': 'Document Date'
      };
      const mappedDateType = dateTypeMap[dateType] || 'Posting Date';
      request.input('dateType', sql.NVarChar, mappedDateType);
      request.input('agingIntervals', sql.NVarChar(200), sortedIntervals.join(','));
      request.input('branchId', sql.Int, branch_showroom_id ? Number(branch_showroom_id) : null);
      request.input('salesEmpId', sql.Int, sales_emp_id ? Number(sales_emp_id) : null);
      request.input('summary', sql.Bit, 1);

      console.log('🟢 Executing getSupplierAging_new with params:', {
        fromDate, toDate, agingDate, dateType, sortedIntervals, businessPartnerID, intervalType, branch_showroom_id
      });

      const result = await request.execute('getSupplierAging_new');

      return {
        invoices: result.recordsets[0] || [],
        openingBalances: result.recordsets[1] || [],
        invoicePayments: result.recordsets[2] || [],
        openingBalancePayments: result.recordsets[3] || [],
        summary: result.recordsets[4] || []
      };
    } catch (error) {
      console.error('❌ Error in getSupplierAging:', error);
      throw new Error(`Error fetching Supplier Aging: ${error.message}`);
    }
  }

  static async getSupplierReceviableAging(filters, req) {
    try {
      const { agingDate, businessPartnerID, intervalType, dateType, fromDate, toDate, intervals } = filters;

      if (!agingDate) throw new Error('Missing agingDate');

      // ✅ Default intervals
      const defaultIntervals = [30, 60, 90, 120];
      const sortedIntervals = (intervals && intervals.length ? intervals : defaultIntervals)
        .map(Number)
        .sort((a, b) => a - b);

      // Fill up to 4 intervals
      while (sortedIntervals.length < 4) sortedIntervals.push(defaultIntervals[sortedIntervals.length]);

      const pool = await getConnection(req);
      const request = pool.request();

      // ✅ Pass parameters
      request.input('fdate', sql.Date, fromDate);
      request.input('tdate', sql.Date, toDate);
      request.input('adate', sql.Date, agingDate);
      request.input('customerCodes', sql.NVarChar, (businessPartnerID || []).join(','));
      request.input('intervalType', sql.NVarChar, intervalType || 'Days');
      request.input('dateType', sql.NVarChar, dateType || 'posting_date');
      request.input('aging_1', sql.Int, sortedIntervals[0]);
      request.input('aging_2', sql.Int, sortedIntervals[1]);
      request.input('aging_3', sql.Int, sortedIntervals[2]);
      request.input('aging_4', sql.Int, sortedIntervals[3]);

      console.log('🟢 Executing sp_GetSupplierReceivableAging with params:', {
        fromDate, toDate, agingDate, dateType, intervalType, sortedIntervals, businessPartnerID
      });

      const result = await request.execute('sp_GetSupplierReceivableAging');
      return result.recordset;
    } catch (error) {
      console.error('❌ Error in getCustomerReceivableAging:', error);
      throw new Error(`Error fetching Customer Receivable Aging: ${error.message}`);
    }
  }

  static async getPurchaseRegisterReport(from_date, to_date, vendor_id, req) {
    try {
      const pool = await getConnection(req);

      const query = `
      WITH CombinedData AS (
        
        SELECT 
          pi.id,
          CAST(pi.invoice_no AS nvarchar(50)) AS [DocNo],
          pi.invoice_date AS [DocDate],
          pi.posting_date AS [PostingDate],
          pi.due_date AS [DueDate],
          bp.code AS [SupplierCode],
          bp.name AS [SupplierName],
          ISNULL(pi.gross_amount,0) AS [GrossAmount],
          ISNULL(pi.tax,0) AS [VATAmount],
          ISNULL(pi.total,0) AS [NetAmount],
          pt.name AS [PaymentTerms],
          pi.project_name AS [ProjectName],
          pi.vendor_ref_no AS [BillNo],
          (SELECT name FROM currency WHERE id = pi.currency_id)  AS [Currency],
          'Invoice' AS [DocType],
          pi.created_at
        FROM purchase_invoice pi
        LEFT JOIN payment_terms pt ON pi.payment_term_id = pt.id
        LEFT JOIN businesspartners bp ON bp.id = pi.vendor_id
        WHERE pi.posting_date BETWEEN @from_date AND @to_date
          AND (@vendor_id IS NULL OR pi.vendor_id = @vendor_id)

        UNION ALL

       
        SELECT 
          pc.id,
          CAST(pc.credit_no AS nvarchar(50)) AS [DocNo],
          pc.credit_date AS [DocDate],
          pc.posting_date AS [PostingDate],
          NULL AS [DueDate],
          bp.code AS [SupplierCode],
          bp.name AS [SupplierName],
          ISNULL(pc.gross_amount,0)*-1 AS [GrossAmount],
          ISNULL(pc.tax,0)*-1 AS [VATAmount],
          ISNULL(pc.total,0)*-1 AS [NetAmount],
          pt.name AS [PaymentTerms],
          NULL AS [ProjectName],
          pc.vendor_ref_no AS [BillNo],
          (SELECT name FROM currency WHERE id = pc.currency_id)  AS [Currency],
          'Credit Memo' AS [DocType],
          pc.created_at
        FROM purchase_creditmemo pc
        LEFT JOIN payment_terms pt ON pc.payment_term_id = pt.id
        LEFT JOIN businesspartners bp ON bp.id = pc.vendor_id
        WHERE pc.posting_date BETWEEN @from_date AND @to_date
          AND (@vendor_id IS NULL OR pc.vendor_id = @vendor_id)
      )
      SELECT * FROM CombinedData
      ORDER BY PostingDate DESC, created_at DESC;
    `;

      const request = pool.request()
        .input('from_date', sql.Date, from_date)
        .input('to_date', sql.Date, to_date);

      request.input('vendor_id', sql.Int, vendor_id === 'All' ? null : vendor_id);

      const result = await request.query(query);
      return result.recordset;

    } catch (err) {
      console.error('Error retrieving Purchase Register report:', err);
      throw new Error('Error retrieving Purchase Register report');
    }
  }

}

module.exports = PurchaseInvoice;
