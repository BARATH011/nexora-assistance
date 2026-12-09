const getConnection = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');

class SalesInvoice {
  static tablename = 'sales_invoice';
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
        .input('name', sql.NVarChar, data.name)
        .input('contact_person_id', sql.Int, data.contact_person_id)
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
        //.input('is_active', sql.TinyInt, data.is_active)
        .input('created_by', sql.Int, data.created_by)
        // .input('created_at', sql.DateTime, new Date())
        .input('freight', sql.Float, data.freight)
        .input('applied_amount', sql.Float, data.applied_amount)
        .input('paid_amount', sql.Float, data.paid_amount)
        .input('balance_amount', sql.Float, data.total)
        .input('branch_id', sql.Int, data.branch_id || null)
        .input('currency_type', sql.NVarChar, data.currency_type || null)
        .input('currency_id', sql.Int, data.currency_id || null)
        .input('gross_amount', sql.Float, data.gross_amount || null)
        .input('freight_tax_amount', sql.Float, data.freight_tax_amount || null)
        .input('sales_type', sql.NVarChar, data.sales_type || null)
        .input('down_payment', sql.Float, data.down_payment || null)
        .input('exchange_rate', sql.Float, data.exchange_rate || null)
        .input('branch_showroom_id', sql.Int, data.branch_showroom_id || null)
        .input('special_discount_percent', sql.Float, data.special_discount_percent || 0)
        .input('special_discount', sql.Float, data.special_discount || 0)
        .input('customer_order_no', sql.NVarChar, data.customer_order_no || null)
        .input('motor_warranty', sql.Int, data.motor_warranty || null)
        .input('other_parts_warranty', sql.Int, data.other_parts_warranty || null)
        .input('consumable_warranty', sql.Int, data.consumable_warranty || null)
        .query(`INSERT INTO ${this.tablename} (
          customer_id, invoice_no, status, invoice_date, posting_date, due_date, name, contact_person_id,
          payment_term_id, bp_project_id, sales_emp_id, owner_id, sub_total, discount_percent,
          discount, tax, round_off, total, remarks, narration, created_by, freight, applied_amount, paid_amount, balance_amount, branch_id, 
          currency_id, gross_amount, freight_tax_amount, sales_type, down_payment, currency_type,exchange_rate , branch_showroom_id, special_discount_percent, special_discount, customer_order_no
          ,motor_warranty,other_parts_warranty,consumable_warranty
          ) VALUES (
          @customer_id, @invoice_no, @status, @invoice_date, @posting_date, @due_date, @name, @contact_person_id,
          @payment_term_id, @bp_project_id, @sales_emp_id, @owner_id, @sub_total, @discount_percent,
          @discount, @tax, @round_off, @total, @remarks, @narration, @created_by, @freight, @applied_amount, @paid_amount, @balance_amount,  
          @branch_id, @currency_id, @gross_amount, @freight_tax_amount, @sales_type, @down_payment, @currency_type,@exchange_rate, @branch_showroom_id, @special_discount_percent, @special_discount, @customer_order_no
          ,@motor_warranty,@other_parts_warranty,@consumable_warranty); SELECT SCOPE_IDENTITY() AS id`);
      return result.recordset[0].id;
    } catch (error) {
      throw new Error(`Error creating sales invoice: ${error.message}`);
    }
  }

  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching sales enquiries: ${error.message}`);
    }
  }

  static async getLastItem(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()

        .query(`SELECT invoice_no FROM ${this.tablename}   ORDER BY id DESC`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching sales invoice: ${error.message}`);
    }
  }
  static async getById(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`SELECT 
      A.[id], 
      A.[customer_id],
      A.[invoice_no],
      A.[status],
      FORMAT(A.invoice_date, 'yyyy-MM-dd') AS [invoice_date],
      FORMAT(A.posting_date, 'yyyy-MM-dd') AS [posting_date],
      FORMAT(A.due_date, 'yyyy-MM-dd') AS [due_date],
      A.[motor_warranty],
      A.[other_parts_warranty],
      A.[consumable_warranty],
      A.[name],
      A.[contact_person_id]
       ,(select concat(first_name, ' ', last_name) from bp_contact_person where id=A.contact_person_id) as contact_person_name
      ,(select mobile from bp_contact_person where id=A.contact_person_id) as contact_person_mobile
      ,(select email from bp_contact_person where id=A.contact_person_id) as contact_person_email
      ,A.[customer_order_no],
      A.[customer_ref_no],
      A.[payment_term_id],
      A.[bp_project_id],
      A.[sales_emp_id],
      (select CONCAT(first_name, ' ', last_name) from employee where id=A.sales_emp_id) as sales_employee_name,
      A.[owner_id],
      A.[sub_total],
      A.[discount_percent],
      A.[discount],
      A.[tax],
      A.[round_off],
      A.[total],
      A.[remarks],
      A.[narration],
      A.[is_active],
      A.[created_by],
      A.[created_at],
      A.[updated_by],
      A.[updated_at],
      A.[freight],
      A.[applied_amount],
      A.[paid_amount],
      A.[balance_amount],
      A.[branch_id],
      A.[currency_id],
      A.[currency_type],
      A.[journal_id],
      A.[gross_amount],
      A.[freight_tax_amount],
      A.[sales_type],
      A.[down_payment], A.branch_showroom_id, A.special_discount_percent, A.special_discount,
      (select address from businesspartners_address where bp_id=A.customer_id and address_type='shipping_address' AND is_default = 1) as customer_default_address,
       (select mobile from businesspartners where id=customer_id) as mobile,
       (select distinct order_id from sales_invoice_items where invoice_id=A.id) as order_id
         ,A.exchange_rate
	,B.branch_name AS BranchName
	,C.name AS PaymentName
  ,CONCAT(D.first_name, ' ', D.last_name) AS ContactPersonName
  ,E.name AS CurrencyName
FROM ${this.tablename} AS A
LEFT JOIN branch AS B ON B.id=A.branch_id
LEFT JOIN payment_terms AS C ON C.id=A.[payment_term_id]
LEFT JOIN bp_contact_person AS D ON D.id=A.contact_person_id
LEFT JOIN currency AS E ON E.id=A.currency_id

WHERE A.id = @id;
`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching sales invoice: ${error.message}`);
    }
  }

  static async update(id, data, req) {
    try {
      const pool = await getConnection(req);
      await pool.request()
        .input('id', sql.Int, id)
        .input('customer_id', sql.Int, data.customer_id)
        .input('invoice_no', sql.NVarChar, data.invoice_no)
        .input('status', sql.NVarChar, data.status)
        .input('invoice_date', sql.Date, data.invoice_date)
        .input('posting_date', sql.Date, data.posting_date)
        .input('due_date', sql.Date, data.due_date)
        .input('name', sql.NVarChar, data.name)
        .input('contact_person_id', sql.Int, data.contact_person_id)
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
        .input('freight', sql.Float, data.freight)
        .input('applied_amount', sql.Float, data.applied_amount)
        .input('paid_amount', sql.Float, data.paid_amount)
        .input('balance_amount', sql.Float, data.total)
        .input('gross_amount', sql.Float, data.gross_amount || null)
        .input('freight_tax_amount', sql.Float, data.freight_tax_amount || null)
        .input('sales_type', sql.NVarChar, data.sales_type || null)
        .input('down_payment', sql.Float, data.down_payment || null)
        .input('exchange_rate', sql.Decimal, data.exchange_rate || null)
        .input('branch_showroom_id', sql.Int, data.branch_showroom_id || null)
        .input('special_discount_percent', sql.Float, data.special_discount_percent || 0)
        .input('special_discount', sql.Float, data.special_discount || 0)
        .input('customer_order_no', sql.NVarChar, data.customer_order_no || null)
        .input('motor_warranty', sql.Int, data.motor_warranty || null)
        .input('other_parts_warranty', sql.Int, data.other_parts_warranty || null)
        .input('consumable_warranty', sql.Int, data.consumable_warranty || null)
        .query(`UPDATE ${this.tablename} SET
          customer_id = @customer_id, invoice_no = @invoice_no, status = @status, invoice_date = @invoice_date,
          posting_date = @posting_date,  due_date = @due_date, name = @name, contact_person_id = @contact_person_id,
          payment_term_id = @payment_term_id, bp_project_id = @bp_project_id, sales_emp_id = @sales_emp_id,
          owner_id = @owner_id, sub_total = @sub_total, discount_percent = @discount_percent, discount = @discount,
          tax = @tax, round_off=@round_off, total = @total, remarks = @remarks, narration = @narration, is_active = @is_active,
          updated_by = @updated_by, freight = @freight,  applied_amount = @applied_amount,
          paid_amount = @paid_amount,  balance_amount = @balance_amount,  branch_id = @branch_id, currency_id = @currency_id , 
          gross_amount = @gross_amount, freight_tax_amount = @freight_tax_amount, sales_type = @sales_type, down_payment = @down_payment,
          currency_type = @currency_type,exchange_rate=@exchange_rate, branch_showroom_id = @branch_showroom_id, special_discount_percent = @special_discount_percent, special_discount = @special_discount, customer_order_no = @customer_order_no,
          motor_warranty=@motor_warranty,other_parts_warranty=@other_parts_warranty,consumable_warranty=@consumable_warranty
        WHERE id = @id`);
    } catch (error) {
      throw new Error(`Error updating sales invoice: ${error.message}`);
    }
  }

  static async updateParentStatus(id, status, userId, req) {
    try {
      const pool = await getConnection(req);
      await pool.request()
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

  static async delete(id, req) {
    try {
      const pool = await getConnection(req);
      await pool.request()
        .input('id', sql.Int, id)
        .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
    } catch (error) {
      throw new Error(`Error deleting sales invoice: ${error.message}`);
    }
  }

  static async getAllSearch(dataFilter, req) {
    try {
      console.log("dataFilter:", dataFilter);
      const pool = await getConnection(req);
      // let query = `SELECT * FROM ${this.tablename} WHERE (invoice_date BETWEEN @startDate AND @endDate)`;
      // let countQuery = `SELECT COUNT(*) AS totalRecords FROM ${this.tablename} WHERE (invoice_date BETWEEN @startDate AND @endDate)`;
      // let request = pool.request();

      // // Apply invoice_no filter only if it's provided
      // // if (dataFilter.search !== null && dataFilter.search !== undefined && dataFilter.search !== '') {
      // //   query += ` AND invoice_no = @invoice_no`;
      // //   countQuery += ` AND invoice_no = @invoice_no`;
      // //   request.input("invoice_no", sql.Int, dataFilter.search);
      // // }
      // if (dataFilter.search !== null && dataFilter.search !== undefined && dataFilter.search.trim() !== '') {
      //     query += ` AND invoice_no LIKE @search`;
      //     countQuery += ` AND invoice_no LIKE @search`;
      //     request.input("search", sql.NVarChar, `%${dataFilter.search.trim()}%`);
      // }

      // // Apply status filter only if it's not 'All'
      // if (dataFilter.status !== 'All') {
      //   query += ` AND status = @status`;
      //   countQuery += ` AND status = @status`;
      //   request.input("status", sql.NVarChar, dataFilter.status);
      // }
      let query = `
        SELECT si.*,
          bd.name AS branch_name,
          CONCAT(e.first_name, ' ', e.last_name) AS sales_employee_name,
          bp.code AS customer_code
        FROM ${this.tablename} si
        LEFT JOIN branch_details bd ON si.branch_showroom_id = bd.id
        LEFT JOIN employee e ON si.sales_emp_id = e.id
        LEFT JOIN businesspartners bp ON si.customer_id = bp.id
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

      if (dataFilter.search !== null && dataFilter.search !== undefined && dataFilter.search.trim() !== '') {
        const searchClause = `
            AND (
              si.invoice_no LIKE @search
              OR si.name LIKE @search
              OR bd.name LIKE @search
              OR CONCAT(e.first_name, ' ', e.last_name) LIKE @search
            )
          `;
        query += searchClause;
        countQuery += searchClause;
        request.input("search", sql.NVarChar, `%${dataFilter.search.trim()}%`);
      }

      // Apply status filter only if it's not 'All'
      if (dataFilter.status !== 'All') {
        query += ` AND si.status = @status`;
        countQuery += ` AND si.status = @status`;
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
      query += ` ORDER BY si.id DESC OFFSET @offset ROWS FETCH NEXT @perPage ROWS ONLY`;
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
      let query = `SELECT concat('siv', A.id) as id, A.id as parent_id,  A.invoice_no as data_id, A.invoice_date as data_date, A.total as data_amount, B.base_id, COUNT(B.id) as total_item_count
                  FROM sales_invoice AS A
                  JOIN sales_invoice_items AS B ON A.id = B.invoice_id
                  WHERE B.base_id IN (${baseIds.map((id, index) => '@id' + index).join(', ')})
                  GROUP BY A.id, A.invoice_no, A.invoice_date, A.total, B.base_id`

      // let query = `SELECT concat('siv', A.id) as id, A.id as parent_id,  A.invoice_no as data_id, A.invoice_date as data_date, A.total as data_amount, A.base_id, COUNT(A.child_id) as total_item_count
      //             FROM vw_sales_invoice AS A

      //             WHERE A.base_id IN (${baseIds.map((id, index) => '@id' + index).join(', ')})
      //             GROUP BY A.id, A.invoice_no, A.invoice_date, A.total, A.base_id`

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
      let query = `SELECT concat('siv', A.id) as id, A.id as parent_id,  A.invoice_no as data_id, A.invoice_date as data_date, A.total as data_amount, B.base_id, COUNT(B.id) as total_item_count
                  FROM sales_invoice AS A
                  JOIN sales_invoice_items AS B ON A.id = B.invoice_id
                  WHERE A.id IN (${baseIds.map((id, index) => '@id' + index).join(', ')})
                  GROUP BY A.id, A.invoice_no, A.invoice_date, A.total, B.base_id`

      // let query = `SELECT concat('siv', A.id) as id, A.id as parent_id,  A.invoice_no as data_id, A.invoice_date as data_date, A.total as data_amount, A.base_id, COUNT(A.child_id) as total_item_count
      //             FROM vw_sales_invoice AS A

      //             WHERE A.id IN (${baseIds.map((id, index) => '@id' + index).join(', ')})
      //             GROUP BY A.id, A.invoice_no, A.invoice_date, A.total, A.base_id`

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
        .query(`SELECT [id], [customer_id],  '' as [transaction_type]
          ,[invoice_no] as document_no
          ,'1 of 1' as [installment]
          ,[status],
          [motor_warranty],[other_parts_warranty],[consumable_warranty]
          ,'SI' as [document_type]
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
         FROM ${this.tablename} where customer_id=@vendor_id and status ='Open' AND balance_amount != 0`);

      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching purchase invoice: ${error.message}`);
    }
  }

  static async updatePayments(data, req, transaction) {
    try {
      let applied_amount = 0;
      let paid_amount = data.total_payment || 0;
      console.log("paid_amount:", paid_amount);
      console.log("balance_due :", data?.balance_due);
      let balance_amount = parseFloat(data?.balance_due) - parseFloat(paid_amount);

      console.log("balance_amount :", balance_amount);

      const new_status = balance_amount <= 0 ? 'Closed' : 'Open';

      const pool = await getConnection(req);
      //applied_amount = @applied_amount,
      let request = (transaction ? new sql.Request(transaction) : pool.Request())
      const result = await request
        .input('id', sql.Int, data.id)
        .input('applied_amount', sql.Float, applied_amount)
        .input('paid_amount', sql.Float, paid_amount)
        .input('balance_amount', sql.Float, balance_amount)
        .input('status', sql.NVarChar, new_status)
        .query(`UPDATE ${this.tablename} SET
                paid_amount = ISNULL(paid_amount, 0) + @paid_amount,
                balance_amount = @balance_amount,
                status = @status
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
        .input('document_no', sql.NVarChar, document_no)
        .query(`SELECT [id], [customer_id]
         ,[invoice_no]
        ,[status]
        ,FORMAT(invoice_date, 'yyyy-MM-dd') as [invoice_date]
        ,FORMAT(posting_date, 'yyyy-MM-dd') as [posting_date]
         ,[name]
      ,[contact_person_id]
      ,(select concat(first_name, ' ', last_name) from bp_contact_person where id=contact_person_id) as contact_person_name
      ,(select mobile from bp_contact_person where id=contact_person_id) as contact_person_mobile
      ,(select email from bp_contact_person where id=contact_person_id) as contact_person_email
      ,[customer_order_no]
      ,[customer_ref_no]
      ,[motor_warranty]
      ,[other_parts_warranty]
      ,[consumable_warranty]
      ,[payment_term_id]
      ,[bp_project_id]
      ,[sales_emp_id]
      ,[owner_id]
      ,[sub_total]
      ,[discount_percent]
      ,[discount]
      ,[tax]
      ,[round_off]
      ,[total]
      ,[remarks]
      ,[is_active]
      ,[created_by]
      ,[created_at]
      ,[updated_by]
      ,[updated_at]
      ,[freight]
      ,[applied_amount]
      ,[paid_amount]
      ,[balance_amount]
      ,[due_date]
      ,[branch_id]
      ,[currency_id]
      ,currency_type
      ,[journal_id]
      ,[gross_amount]
      ,[freight_tax_amount]
      ,[sales_type]
      ,[down_payment] 
      ,exchange_rate, branch_showroom_id,
      (select mobile from businesspartners where id=customer_id) as mobile
      FROM ${this.tablename} WHERE invoice_no = @document_no`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching ${this.tablename}: ${error.message}`);
    }
  }

  static async getByMultipleIds(baseIds, req) {
    try {
      const pool = await getConnection(req);
      const request = await pool.request()
      let query = `SELECT 'Sales Invoice' as document_name, A.id as document_id, A.invoice_no as document_no, A.invoice_date as document_date, A.total, A.discount_percent, A.tax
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

  static async getByCustomerId_Install_req(customer_id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('customer_id', sql.Int, customer_id)
        .query(`SELECT * FROM sales_invoice where customer_id=@customer_id 
          --and status ='Open'
           and id not in(select distinct base_id from installation_request_items  where base_id is not null) `);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching sales_invoice: ${error.message}`);
    }
  }

  static async getByCustomerId(customer_id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('customer_id', sql.Int, customer_id)
        .query(`SELECT * FROM sales_invoice where customer_id=@customer_id and status IN ('Open', 'Closed')`);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching sales_invoice: ${error.message}`);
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
                  WHERE document_id = 40 ORDER BY id DESC
                  UNION ALL
                  SELECT TOP 1 CAST((document_no +1) AS nvarchar) as document_no FROM ranked_invoices WHERE NOT EXISTS (
                        SELECT 1 FROM document_numbering WHERE document_id = 40 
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
  //  New Customer Aging Report
  static async getCustomerAging(filters, req) {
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

      console.log('🟢 Executing getCustomerAging_new with params:', {
        fromDate, toDate, agingDate, dateType, sortedIntervals, businessPartnerID, intervalType, branch_showroom_id
      });

      const result = await request.execute('getCustomerAging_new');

      return {
        invoices: result.recordsets[0] || [],
        openingBalances: result.recordsets[1] || [],
        invoicePayments: result.recordsets[2] || [],
        openingBalancePayments: result.recordsets[3] || [],
        summary: result.recordsets[4] || []
      };
    } catch (error) {
      console.error('❌ Error in getCustomerAging:', error);
      throw new Error(`Error fetching Customer Aging: ${error.message}`);
    }
  }

  static async getCustomerReceviableAging(filters, req) {
    try {
      const { agingDate, businessPartnerID, dateType, fromDate, toDate, intervals, intervalType, branch_showroom_id, sales_emp_id } = filters;

      if (!agingDate) throw new Error('Missing agingDate');


      const defaultIntervals = [30, 60, 90, 120];
      const sortedIntervals = (intervals && intervals.length ? intervals : defaultIntervals)
        .map(Number)
        .sort((a, b) => a - b);


      while (sortedIntervals.length < 4) sortedIntervals.push(defaultIntervals[sortedIntervals.length]);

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
      request.input('aging_1', sql.Int, sortedIntervals[0]);
      request.input('aging_2', sql.Int, sortedIntervals[1]);
      request.input('aging_3', sql.Int, sortedIntervals[2]);
      request.input('aging_4', sql.Int, sortedIntervals[3]);
      request.input('branchId', sql.Int, branch_showroom_id ? Number(branch_showroom_id) : null);
      request.input('salesEmpId', sql.Int, sales_emp_id ? Number(sales_emp_id) : null);

      console.log('🟢 Executing sp_GetCustomerReceivableAging with params:', {
        fromDate, toDate, agingDate, dateType, sortedIntervals, businessPartnerID, intervalType, branch_showroom_id
      });

      const result = await request.execute('sp_GetCustomerReceivableAging');

      return {
        invoices: result.recordsets[0] || [],
        openingBalances: result.recordsets[1] || [],
        invoicePayments: result.recordsets[2] || [],
        openingBalancePayments: result.recordsets[3] || []
      };
    } catch (error) {
      console.error('❌ Error in getCustomerReceivableAging:', error);
      throw new Error(`Error fetching Customer Receivable Aging: ${error.message}`);
    }
  }

  static async getSalesRegisterReport(from_date, to_date, customer_id, req) {
    try {
      const pool = await getConnection(req);

      const query = `
      WITH CombinedData AS (
        SELECT 
            si.id,
            si.invoice_no AS [DocNo],
            si.invoice_date AS [DocDate],
            si.posting_date AS [PostingDate],
            si.due_date AS [DueDate],
            bp.code AS [CustomerCode],
            bp.name AS [CustomerName],
            ISNULL(si.gross_amount,0) AS [GrossAmount],
            ISNULL(si.tax,0) AS [VATAmount],
            ISNULL(si.total,0)  AS [NetAmount],
            pt.name AS [PaymentTerms],
            si.project_name AS [ProjectName],
            si.customer_ref_no AS [SONo],
            (SELECT name FROM currency WHERE id = si.currency_id) AS [Currency],
            'Invoice' AS [DocType],
            (select CONCAT(first_name, ' ', last_name) from employees where id = si.sales_emp_id) as SalesPerson,
            (select name from branch_details where id = si.branch_showroom_id) as BranchName,
            si.remarks,
            si.created_at
        FROM sales_invoice si
        LEFT JOIN payment_terms pt ON si.payment_term_id = pt.id
        LEFT JOIN sales_orders so ON si.customer_ref_no = so.order_no
        LEFT JOIN businesspartners bp ON bp.id = si.customer_id
        WHERE 
            si.posting_date BETWEEN @from_date AND @to_date
            AND (@customer_id IS NULL OR si.customer_id = @customer_id)
        
        UNION ALL
        
        SELECT 
            sc.id,
            sc.credit_no AS [DocNo],
            sc.credit_date AS [DocDate],
            sc.posting_date AS [PostingDate],
            NULL AS [DueDate],
            bp.code AS [CustomerCode],
            bp.name AS [CustomerName],
            ISNULL(sc.gross_amount,0)*-1 AS [GrossAmount],
             ISNULL(sc.tax,0)*-1 AS [VATAmount],
            ISNULL(sc.total,0)*-1  AS [NetAmount],
            
            pt.name AS [PaymentTerms],
            sc.project_name AS [ProjectName],
            NULL AS [SONo],
           (SELECT name FROM currency WHERE id = sc.currency_id) AS [Currency], 
            'Credit Memo' AS [DocType],
              (select CONCAT(first_name, ' ', last_name) from employees where id = si.sales_emp_id) as SalesPerson,
            (select name from branch_details where id = si.branch_showroom_id) as BranchName,
            si.remarks,
            sc.created_at
        FROM sales_creditmemo sc
        LEFT JOIN payment_terms pt ON sc.payment_term_id = pt.id
        LEFT JOIN businesspartners bp ON bp.id = sc.customer_id
        WHERE 
            sc.posting_date BETWEEN @from_date AND @to_date
            AND (@customer_id IS NULL OR sc.customer_id = @customer_id)
      )
      SELECT * FROM CombinedData ORDER BY PostingDate DESC, created_at DESC;
    `;

      const request = pool.request()
        .input('from_date', sql.Date, from_date)
        .input('to_date', sql.Date, to_date);

      if (customer_id !== 'All') {
        request.input('customer_id', sql.Int, customer_id);
      } else {
        request.input('customer_id', sql.Int, null);
      }

      const result = await request.query(query);
      return result.recordset;

    } catch (err) {
      console.error('Error retrieving Sales Invoice & Credit Memo report:', err);
      throw new Error('Error retrieving Sales Invoice & Credit Memo report');
    }
  }

  static async updateWarranty(invoice_id, motor_warranty, other_parts_warranty, consumable_warranty, req) {
    try {
      const pool = await getConnection(req);
      await pool.request()
        .input('invoice_id', sql.Int, invoice_id)
        .input('motor_warranty', sql.Int, motor_warranty)
        .input('other_parts_warranty', sql.Int, other_parts_warranty)
        .input('consumable_warranty', sql.Int, consumable_warranty)
        .query(`UPDATE ${this.tablename} SET
          motor_warranty=@motor_warranty,other_parts_warranty=@other_parts_warranty,consumable_warranty=@consumable_warranty
          where id=@invoice_id`)
    } catch (error) {
      throw new Error(`Error updating sales invoice: ${error.message}`);
    }
  }
  static async getSalesInvoiceBranchReport(dataFilter, userId, req) {
    try {
      const pool = await getConnection(req);
      const sql = require('mssql');
      const User = require('./User');

      let query = `
        SELECT 
          si.id,
          si.id AS invoice_id,
          si.invoice_no,
          si.invoice_date,
          si.posting_date,
          si.due_date,
          si.status AS order_status,
          si.sales_type,
          si.customer_id,
          cust.code AS customer_code,
          ISNULL(cust.name, si.name) AS customer_name,
          si.branch_showroom_id,
          bd.name AS branch_name,
          si.branch_id,
          cd.company_name AS company_name,
          si.sales_emp_id,
          LTRIM(RTRIM(ISNULL(e.first_name, '') + ' ' + ISNULL(e.last_name, ''))) AS sales_employee_name,
          CAST(ISNULL(si.sub_total, 0) AS DECIMAL(18, 2)) AS mrp_price,
          CAST(ISNULL(si.sub_total, 0) AS DECIMAL(18, 2)) AS sub_total,
          CAST(ISNULL(si.discount_percent, 0) AS DECIMAL(18, 2)) AS discount_percent,
          CAST(ISNULL(si.discount, 0) AS DECIMAL(18, 2)) AS discount,
          CAST(ISNULL(si.gross_amount, 0) AS DECIMAL(18, 2)) AS gross_amount,
          CAST(ISNULL(si.freight, 0) AS DECIMAL(18, 2)) AS freight,
          CAST(ISNULL(si.tax, 0) AS DECIMAL(18, 2)) AS tax,
          CAST(ISNULL(si.tax, 0) AS DECIMAL(18, 2)) AS tax_amount,
          CAST(ISNULL(si.round_off, 0) AS DECIMAL(18, 2)) AS round_off,
          CAST(ISNULL(si.total, 0) AS DECIMAL(18, 2)) AS total,
          CAST(ISNULL(si.total, 0) AS DECIMAL(18, 2)) AS grand_total,
          CAST(ISNULL(si.applied_amount, 0) AS DECIMAL(18, 2)) AS applied_amount,
          CAST(ISNULL(si.paid_amount, 0) AS DECIMAL(18, 2)) AS paid_amount,
          CAST(ISNULL(si.balance_amount, 0) AS DECIMAL(18, 2)) AS balance_amount,
          si.remarks,
          si.narration,
          CAST(ISNULL(items_agg.total_quantity, 0) AS DECIMAL(18, 2)) AS total_quantity
        FROM sales_invoice si
        LEFT JOIN businesspartners cust ON si.customer_id = cust.id
        LEFT JOIN branch_details bd ON si.branch_showroom_id = bd.id
        LEFT JOIN branch b ON si.branch_id = b.id
        LEFT JOIN company_details cd ON b.company_id = cd.id
        LEFT JOIN employee e ON si.sales_emp_id = e.id
        OUTER APPLY (
          SELECT 
            SUM(sii.quantity) AS total_quantity
          FROM sales_invoice_items sii
          WHERE sii.invoice_id = si.id AND (sii.is_deleted = 0 OR sii.is_deleted IS NULL)
        ) items_agg
        WHERE 1 = 1
      `;

      let request = pool.request();

      if (dataFilter.startDate && dataFilter.endDate) {
        query += ` AND si.invoice_date >= @startDate AND si.invoice_date <= @endDate`;
        request.input("startDate", sql.Date, dataFilter.startDate);
        request.input("endDate", sql.Date, dataFilter.endDate);
      } else if (dataFilter.startDate) {
        query += ` AND si.invoice_date >= @startDate`;
        request.input("startDate", sql.Date, dataFilter.startDate);
      } else if (dataFilter.endDate) {
        query += ` AND si.invoice_date <= @endDate`;
        request.input("endDate", sql.Date, dataFilter.endDate);
      }

      // Determine if current user has Management / Admin / Super access
      const currentUserId = Number(userId);
      let isManagementOrAdmin = false;
      let userEmpId = null;

      // Full access / management user IDs
      if ([1, 21, 22, 23, 34, 35].includes(currentUserId)) {
        isManagementOrAdmin = true;
      }

      // Check user, employee and department details
      try {
        const userResult = await pool.request()
          .input('checkUserId', sql.Int, currentUserId)
          .query(`
            SELECT 
              u.id, 
              u.emp_id, 
              u.is_super_user, 
              u.department_id, 
              d.name AS dept_name,
              e.department_id AS emp_dept_id, 
              ed.name AS emp_dept_name
            FROM users u
            LEFT JOIN departments d ON u.department_id = d.id
            LEFT JOIN employee e ON u.emp_id = e.id
            LEFT JOIN departments ed ON e.department_id = ed.id
            WHERE u.id = @checkUserId
          `);

        const userRow = userResult?.recordset?.[0];
        userEmpId = userRow?.emp_id;

        if (userRow) {
          const deptName = (userRow.dept_name || '').trim().toLowerCase();
          const empDeptName = (userRow.emp_dept_name || '').trim().toLowerCase();
          const userDeptId = Number(userRow.department_id);
          const empDeptId = Number(userRow.emp_dept_id);
          const isSuperUser = userRow.is_super_user === 1 || userRow.is_super_user === true;
          const isSpecialEmp = Number(userRow.emp_id) === 563;

          if (
            isSuperUser ||
            isSpecialEmp ||
            [1002, 1016].includes(userDeptId) ||
            [1002, 1016].includes(empDeptId) ||
            deptName === 'admin' || deptName === 'management' ||
            empDeptName === 'admin' || empDeptName === 'management'
          ) {
            isManagementOrAdmin = true;
          }
        }
      } catch (userCheckErr) {
        console.error('Error checking user access level:', userCheckErr);
      }

      if (isManagementOrAdmin) {
        // Management / Admin / Super User:
        // Filter by sales_emp_id ONLY if a specific employee was selected;
        // otherwise (All Employees / empty), show all employee invoice documents.
        if (dataFilter.sales_emp_id && dataFilter.sales_emp_id !== 'All' && dataFilter.sales_emp_id !== '') {
          query += ` AND si.sales_emp_id = @sales_emp_id`;
          request.input("sales_emp_id", sql.Int, dataFilter.sales_emp_id);
        }
      } else {
        // Regular employees: only see their corresponding employee's sales invoices
        if (!userEmpId) {
          const userRec = await User.getById(currentUserId, req);
          userEmpId = userRec?.emp_id;
        }
        if (userEmpId) {
          query += ` AND si.sales_emp_id = @user_emp_id`;
          request.input("user_emp_id", sql.Int, userEmpId);
        } else {
          query += ` AND (si.created_by = @currentUserId OR si.sales_emp_id = -1)`;
          request.input("currentUserId", sql.Int, currentUserId);
        }
      }

      if (dataFilter.customer_id && dataFilter.customer_id !== '') {
        query += ` AND si.customer_id = @customer_id`;
        request.input("customer_id", sql.Int, dataFilter.customer_id);
      }

      if (dataFilter.company_id && dataFilter.company_id !== 'All' && dataFilter.company_id !== '') {
        query += ` AND si.branch_id = @company_id`;
        request.input("company_id", sql.Int, dataFilter.company_id);
      }

      if (dataFilter.branch_id && dataFilter.branch_id !== 'All' && dataFilter.branch_id !== '') {
        query += ` AND si.branch_showroom_id = @branch_id`;
        request.input("branch_id", sql.Int, dataFilter.branch_id);
      }

      if (dataFilter.status && dataFilter.status !== 'All') {
        query += ` AND si.status = @status`;
        request.input("status", sql.NVarChar, dataFilter.status);
      }

      if (dataFilter.type && dataFilter.type !== 'All') {
        query += ` AND si.sales_type = @sales_type`;
        request.input("sales_type", sql.NVarChar, dataFilter.type);
      }

      if (dataFilter.search && dataFilter.search.trim() !== '') {
        query += ` AND (si.invoice_no LIKE @searchPattern OR cust.name LIKE @searchPattern OR cust.code LIKE @searchPattern OR si.remarks LIKE @searchPattern)`;
        request.input("searchPattern", sql.NVarChar, `%${dataFilter.search.trim()}%`);
      }

      query += ` ORDER BY si.invoice_date DESC, si.id DESC`;

      const result = await request.query(query);
      return result.recordset;
    } catch (err) {
      console.error('Error in getSalesInvoiceBranchReport:', err);
      throw new Error('Error retrieving sales invoice branch report: ' + err.message);
    }
  }
}

module.exports = SalesInvoice;
