const getConnection = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');

class PurchaseReceipt {
  static tablename = 'purchase_receipt';
  static async create(data, req, transaction) {
    try {
      const pool = await getConnection(req);
      const request = transaction ? new sql.Request(transaction) : pool.request();
      //const result = await pool.request()
      const result = await request.input('vendor_id', sql.Int, data.vendor_id)
        .input('receipt_no', sql.NVarChar, data.receipt_no)
        .input('status', sql.NVarChar, data.status)
        .input('receipt_date', sql.Date, data.receipt_date)
        .input('valid_until', sql.Date, data.valid_until)
        .input('name', sql.NVarChar, data.name)
        .input('vendor_ref_no', sql.NVarChar, data.vendor_ref_no)
        .input('posting_date', sql.Date, data.posting_date)
        .input('due_date', sql.Date, data.due_date)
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
        //.input('is_active', sql.TinyInt, data.is_active)
        .input('created_by', sql.Int, data.created_by)
        .input('location_id', sql.Int, data.location_id)
        .input('freight', sql.Float, data.freight)
        .input('currency_id', sql.Int, data.currency_id)
        .input('currency_type', sql.NVarChar, data.currency_type || null)
        .input('branch_id', sql.Int, data.branch_id || null)
        .input('gross_amount', sql.Float, data.gross_amount || null)
        .input('freight_tax_amount', sql.Float, data.freight_tax_amount || null)
        .input('narration', sql.NVarChar, data.narration || null)
        .input('project_name', sql.NVarChar, data.project_name || null)
        .input('purchase_type', sql.NVarChar, data.purchase_type || null)
        .input('mrs_no', sql.NVarChar, data.mrs_no || null)
        .input('mrs_date', sql.Date, data.mrs_date || null)

        .input('bill_no', sql.NVarChar, data.bill_no || null)
        .input('bill_date', sql.Date, data.bill_date || null)
        .input('delivery_date', sql.Date, data.delivery_date || null)
        .input('exchange_rate', sql.Float, data.exchange_rate || null)
        .input('branch_showroom_id', sql.Int, data.branch_showroom_id || null)
        // .input('created_at', sql.DateTime, new Date())
        .query(`INSERT INTO purchase_receipt (
          vendor_id, receipt_no, status, receipt_date, valid_until, name, vendor_ref_no, contact_person_id,
          payment_term_id, bp_project_id, sales_emp_id, owner_id, sub_total, discount_percent,
          discount, tax, round_off, total, remarks, created_by, location_id, freight, currency_id, branch_id, gross_amount, 
          freight_tax_amount, narration, project_name, purchase_type, posting_date, due_date, mrs_no,mrs_date, 
          currency_type,bill_date,bill_no,delivery_date,exchange_rate,branch_showroom_id
        ) VALUES (
          @vendor_id, @receipt_no, @status, @receipt_date, @valid_until, @name, @vendor_ref_no, @contact_person_id,
          @payment_term_id, @bp_project_id, @sales_emp_id, @owner_id, @sub_total, @discount_percent,
          @discount, @tax, @round_off, @total, @remarks,   @created_by, @location_id, @freight, @currency_id, @branch_id, @gross_amount, 
          @freight_tax_amount, @narration, @project_name, @purchase_type, @posting_date, @due_date,@mrs_no,
          @mrs_date, @currency_type,@bill_date,@bill_no,@delivery_date,@exchange_rate,@branch_showroom_id
        ); SELECT SCOPE_IDENTITY() AS id`);
      return result.recordset[0].id;
    } catch (error) {
      throw new Error(`Error creating purchase receipt: ${error.message}`);
    }
  }

  // static async create(data, transaction) {
  //   try {
  //     const pool = await getConnection(req);
  //     const request = pool.request();

  //     // If a transaction is provided, add it to the request
  //     if (transaction) {
  //       request.transaction(transaction);
  //     }

  //     const result = await request
  //       .input('vendor_id', sql.Int, data.vendor_id)
  //       .input('receipt_no', sql.Int, data.receipt_no)
  //       .input('status', sql.Int, data.status)
  //       .input('receipt_date', sql.Date, data.receipt_date)
  //       .input('valid_until', sql.Date, data.valid_until)
  //       .input('name', sql.NVarChar, data.name)
  //       .input('contact_person_id', sql.Int, data.contact_person_id)
  //       .input('payment_term_id', sql.Int, data.payment_term_id)
  //       .input('bp_project_id', sql.Int, data.bp_project_id)
  //       .input('sales_emp_id', sql.Int, data.sales_emp_id)
  //       .input('owner_id', sql.Int, data.owner_id)
  //       .input('sub_total', sql.Float, data.sub_total)
  //       .input('discount_percent', sql.Float, data.discount_percent)
  //       .input('discount', sql.Float, data.discount)
  //       .input('tax', sql.Float, data.tax)
  //       .input('round_off', sql.Float, data.round_off || 0.0)
  //       .input('total', sql.Float, data.total)
  //       .input('remarks', sql.Text, data.remarks)
  //       .input('created_by', sql.Int, data.created_by)
  //       .input('location_id', sql.Int, data.location_id)
  //       .input('freight', sql.Float, data.freight)
  //       .query(`INSERT INTO purchase_receipt (
  //         vendor_id, receipt_no, status, receipt_date, valid_until, name, contact_person_id,
  //         payment_term_id, bp_project_id, sales_emp_id, owner_id, sub_total, discount_percent,
  //         discount, tax, round_off, total, remarks, created_by, location_id, freight
  //       ) VALUES (
  //         @vendor_id, @receipt_no, @status, @receipt_date, @valid_until, @name, @contact_person_id,
  //         @payment_term_id, @bp_project_id, @sales_emp_id, @owner_id, @sub_total, @discount_percent,
  //         @discount, @tax, @round_off, @total, @remarks, @created_by, @location_id, @freight
  //       ); SELECT SCOPE_IDENTITY() AS id`);

  //     return result.recordset[0].id;
  //   } catch (error) {
  //     throw new Error(`Error creating purchase receipt: ${error.message}`);
  //   }
  // }

  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query(`
        SELECT pr.*, bp.code AS vendor_code
        FROM ${this.tablename} pr
        LEFT JOIN businesspartners bp ON pr.vendor_id = bp.id
        ORDER BY pr.id DESC
      `);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching purchase receipt: ${error.message}`);
    }
  }

  static async getLastItem(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()

        .query('SELECT receipt_no FROM purchase_receipt   ORDER BY id DESC');
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching purchase receipt: ${error.message}`);
    }
  }
  //   static async getById(id, req) {
  //     try {
  //       const pool = await getConnection(req);
  //       const result = await pool.request()
  //         .input('id', sql.Int, id)
  //         .query(`SELECT [id], [vendor_id], [location_id]
  //         ,[receipt_no]
  //         ,[status]
  //         ,FORMAT(receipt_date, 'yyyy-MM-dd') as [receipt_date]
  //         ,FORMAT(valid_until, 'yyyy-MM-dd') as [valid_until]
  //          ,FORMAT(posting_date, 'yyyy-MM-dd') as [posting_date]
  //          ,FORMAT(due_date, 'yyyy-MM-dd') as [due_date]
  //          ,FORMAT(bill_date, 'yyyy-MM-dd') as [bill_date]
  //          ,FORMAT(delivery_date, 'yyyy-MM-dd') as [delivery_date]
  //         ,[bill_no]
  //         ,[name]
  //         ,[contact_person_id]
  //         ,[vendor_ref_no]
  //         ,[payment_term_id]
  //         ,[bp_project_id]
  //         ,[sales_emp_id]
  //         ,[owner_id]
  //         ,[sub_total]
  //         ,[discount_percent]
  //         ,[discount]
  //         ,[tax]
  //         ,[round_off]
  //         ,[total]
  //         ,[remarks]
  //         ,[freight]
  //         ,currency_type
  //         ,[currency_id]
  //         ,[branch_id]
  //         ,[narration]
  //         ,[gross_amount]
  //         ,[freight_tax_amount]
  //         ,[journal_id]
  //          , [mrs_no]
  //          ,FORMAT(mrs_date, 'yyyy-MM-dd') as  [mrs_date]
  //         ,project_name, purchase_type
  //         ,[is_active], C.name AS payment_term_name,
  //        D.branch_name AS branch_name FROM purchase_receipt LEFT JOIN branch AS D ON D.id = A.branch_id
  // LEFT JOIN payment_terms AS C ON C.id = A.payment_term_id WHERE id = @id`);
  //       return result.recordset[0];
  //     } catch (error) {
  //       throw new Error(`Error fetching purchase receipt: ${error.message}`);
  //     }
  //   }

  static async getById(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`SELECT 
        A.[id], 
        A.[vendor_id], 
        A.[location_id],
        A.[receipt_no],
        A.[status],
        FORMAT(A.receipt_date, 'yyyy-MM-dd') as [receipt_date],
        FORMAT(A.valid_until, 'yyyy-MM-dd') as [valid_until],
        FORMAT(A.posting_date, 'yyyy-MM-dd') as [posting_date],
        FORMAT(A.due_date, 'yyyy-MM-dd') as [due_date],
        FORMAT(A.bill_date, 'yyyy-MM-dd') as [bill_date],
        FORMAT(A.delivery_date, 'yyyy-MM-dd') as [delivery_date],
        A.[bill_no],
         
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
        A.[remarks],
        A.[freight],
        A.currency_type,
        A.[currency_id],
        A.[branch_id],
        A.[branch_showroom_id],
        A.[narration],
        A.[exchange_rate],
        A.[gross_amount],
        A.[freight_tax_amount],
        A.[journal_id],
        A.[mrs_no],
        FORMAT(A.mrs_date, 'yyyy-MM-dd') as [mrs_date],
        A.project_name, 
        A.purchase_type,
        A.[is_active], 
        C.name AS payment_term_name,
        D.branch_name AS branch_name,
        E.id AS base_document_id,
        E.order_no AS base_document_no
        FROM purchase_receipt AS A
        LEFT JOIN payment_terms AS C ON C.id = A.payment_term_id
        LEFT JOIN branch AS D ON D.id = A.branch_id 
        OUTER APPLY (
          SELECT TOP 1 base_id
          FROM purchase_receipt_items
          WHERE receipt_id = A.id
            AND base_type = 'Orders'
            AND base_id IS NOT NULL
        ) AS ITEMBASE
        LEFT JOIN purchase_orders AS E ON E.id = ITEMBASE.base_id
        WHERE A.id = @id`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching purchase receipt: ${error.message}`);
    }
  }

  static async update(id, data, req) {
    try {
      const pool = await getConnection(req);
      await pool.request()
        .input('id', sql.Int, id)
        .input('vendor_id', sql.Int, data.vendor_id)
        .input('receipt_no', sql.NVarChar, data.receipt_no)
        .input('status', sql.NVarChar, data.status)
        .input('receipt_date', sql.Date, data.receipt_date)
        .input('valid_until', sql.Date, data.valid_until || null)
        .input('posting_date', sql.Date, data.posting_date)
        .input('due_date', sql.Date, data.due_date)
        .input('name', sql.NVarChar, data.name)
        .input('vendor_ref_no', sql.NVarChar, data.vendor_ref_no)
        .input('contact_person_id', sql.Int, data.contact_person_id || null)
        .input('payment_term_id', sql.Int, data.payment_term_id || null)
        .input('bp_project_id', sql.Int, data.bp_project_id || null)
        .input('sales_emp_id', sql.Int, data.sales_emp_id || null)
        .input('owner_id', sql.Int, data.owner_id || null)
        .input('sub_total', sql.Float, data.sub_total || null)
        .input('discount_percent', sql.Float, data.discount_percent || null)
        .input('discount', sql.Float, data.discount || null)
        .input('tax', sql.Float, data.tax || null)
        .input('round_off', sql.Float, data.round_off || 0.0)
        .input('total', sql.Float, data.total || null)
        .input('remarks', sql.Text, data.remarks || null)
        .input('is_active', sql.TinyInt, data.is_active)
        .input('updated_by', sql.Int, data.updated_by)
        .input('location_id', sql.Int, data.location_id)
        .input('freight', sql.Float, data.freight)
        .input('currency_id', sql.Int, data.currency_id)
        .input('currency_type', sql.NVarChar, data.currency_type || null)
        .input('branch_id', sql.Int, data.branch_id || null)
        .input('gross_amount', sql.Float, data.gross_amount || null)
        .input('freight_tax_amount', sql.Float, data.freight_tax_amount || null)
        .input('narration', sql.NVarChar, data.narration || null)
        .input('project_name', sql.NVarChar, data.project_name || null)
        .input('purchase_type', sql.NVarChar, data.purchase_type || null)
        .input('mrs_no', sql.NVarChar, data.mrs_no || null)
        .input('mrs_date', sql.Date, data.mrs_date || null)

        .input('bill_no', sql.NVarChar, data.bill_no || null)
        .input('bill_date', sql.Date, data.bill_date || null)
        .input('delivery_date', sql.Date, data.delivery_date || null)
        .input('exchange_rate', sql.Float, data.exchange_rate || null)
        .input('branch_showroom_id', sql.Int, data.branch_showroom_id || null)
        .query(`UPDATE purchase_receipt SET
          vendor_id = @vendor_id, receipt_no = @receipt_no, status = @status, receipt_date = @receipt_date,
          valid_until = @valid_until, name = @name, vendor_ref_no = @vendor_ref_no, contact_person_id = @contact_person_id,
          payment_term_id = @payment_term_id, bp_project_id = @bp_project_id, sales_emp_id = @sales_emp_id,
          owner_id = @owner_id, sub_total = @sub_total, discount_percent = @discount_percent, discount = @discount,
          tax = @tax, round_off=@round_off, total = @total, remarks = @remarks, is_active = @is_active,
          updated_by = @updated_by, location_id = @location_id, freight= @freight, currency_id = @currency_id , branch_id=@branch_id, 
          gross_amount =@gross_amount, freight_tax_amount =@freight_tax_amount, narration = @narration,
           project_name =@project_name, 
          purchase_type = @purchase_type, posting_date = @posting_date, due_date = @due_date,mrs_no = @mrs_no,
          mrs_date = @mrs_date, currency_type = @currency_type,bill_date=@bill_date,bill_no=@bill_no,delivery_date=@delivery_date,exchange_rate = @exchange_rate, branch_showroom_id = @branch_showroom_id 
        WHERE id = @id`);
    } catch (error) {
      throw new Error(`Error updating purchase receipt: ${error.message}`);
    }
  }

  static async updateParentStatus(id, status, userId, req, transaction) {
    try {
      const pool = await getConnection(req);
      let request = transaction ? new sql.Request(transaction) : pool.request();
      await request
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
        .query('DELETE FROM purchase_receipt WHERE id = @id');
    } catch (error) {
      throw new Error(`Error deleting purchase receipt: ${error.message}`);
    }
  }

  static async getAllSearch(dataFilter, req) {
    try {
      console.log("dataFilter:", dataFilter);
      const pool = await getConnection(req);
      let query = `
        SELECT pr.*, bp.code AS vendor_code
        FROM ${this.tablename} pr
        LEFT JOIN businesspartners bp ON pr.vendor_id = bp.id
        WHERE (pr.receipt_date BETWEEN @startDate AND @endDate)
      `;
      let countQuery = `
        SELECT COUNT(*) AS totalRecords
        FROM ${this.tablename} pr
        LEFT JOIN businesspartners bp ON pr.vendor_id = bp.id
        WHERE (pr.receipt_date BETWEEN @startDate AND @endDate)
      `;
      let request = pool.request();

      // Apply search across receipt_no and name if provided
      if (dataFilter.search !== null && dataFilter.search !== undefined && dataFilter.search !== '') {
        query += ` AND (pr.receipt_no LIKE @search OR pr.name LIKE @search OR bp.code LIKE @search)`;
        countQuery += ` AND (pr.receipt_no LIKE @search OR pr.name LIKE @search OR bp.code LIKE @search)`;
        request.input("search", sql.NVarChar, `%${dataFilter.search}%`);
      }

      // Apply status filter only if it's not 'All'
      if (dataFilter.status !== 'All') {
        query += ` AND pr.status = @status`;
        countQuery += ` AND pr.status = @status`;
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
      query += ` ORDER BY pr.id DESC OFFSET @offset ROWS FETCH NEXT @perPage ROWS ONLY`;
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
      console.error('Error retrieving material receipts:', err);
      throw new Error('Error retrieving material receipts');
    }
  }

  static async getRelationsshipByParentId(baseIds, req) {
    try {
      const pool = await getConnection(req);
      const request = await pool.request()
      let query = `SELECT concat('pr', A.id) as id, A.id as parent_id,  A.receipt_no as data_id, A.receipt_date as data_date, B.base_id, A.total as data_amount, COUNT(B.id) as total_item_count
                  FROM purchase_receipt AS A
                  JOIN purchase_receipt_items AS B ON A.id = B.receipt_id
                  WHERE B.base_id IN (${baseIds.map((id, index) => '@id' + index).join(', ')})
                  GROUP BY A.id, A.receipt_no, A.receipt_date, A.total, B.base_id`

      // let query = `SELECT concat('pr', A.id) as id, A.id as parent_id,  A.receipt_no as data_id, A.receipt_date as data_date, A.base_id, A.total as data_amount, COUNT(A.child_id) as total_item_count
      //                 FROM vw_purchase_receipt AS A
      //                 WHERE A.base_id IN (${baseIds.map((id, index) => '@id' + index).join(', ')})
      //                 GROUP BY A.id, A.receipt_no, A.receipt_date, A.total, A.base_id`


      // Bind the parameters dynamically
      baseIds.forEach((id, index) => {
        request.input('id' + index, sql.Int, id);
      });
      console.log("baseIds:", baseIds)
      console.log("query:", query)
      // Execute the query
      let result = await request.query(query);
      return result.recordset;

    } catch (err) {
      console.error('Error fetching purchase enquiry item by indent_id ID:', err);
      throw new Error('Error fetching purchase enquiry item by indent_id ID');
    }
  }

  static async getRelationsshipById(baseIds, req) {
    try {
      const pool = await getConnection(req);
      const request = await pool.request()
      let query = `SELECT concat('pr', A.id) as id, A.id as parent_id,  A.receipt_no as data_id, A.receipt_date as data_date, B.base_id, A.total as data_amount, COUNT(B.id) as total_item_count
                  FROM purchase_receipt AS A
                  JOIN purchase_receipt_items AS B ON A.id = B.receipt_id
                  WHERE A.id IN (${baseIds.map((id, index) => '@id' + index).join(', ')})
                  GROUP BY A.id, A.receipt_no, A.receipt_date, A.total, B.base_id`

      // let query = `SELECT concat('pr', A.id) as id, A.id as parent_id,  A.receipt_no as data_id, A.receipt_date as data_date, A.base_id, A.total as data_amount, COUNT(A.child_id) as total_item_count
      //                 FROM vw_purchase_receipt AS A
      //                 WHERE A.id IN (${baseIds.map((id, index) => '@id' + index).join(', ')})
      //                 GROUP BY A.id, A.receipt_no, A.receipt_date, A.total, A.base_id`

      // Bind the parameters dynamically
      baseIds.forEach((id, index) => {
        request.input('id' + index, sql.Int, id);
      });

      // Execute the query
      let result = await request.query(query);
      return result.recordset;

    } catch (err) {
      console.error('Error fetching purchase enquiry item by indent_id ID:', err);
      throw new Error('Error fetching purchase enquiry item by indent_id ID');
    }
  }

  static async getByCustomerId(vendor_id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('vendor_id', sql.Int, vendor_id)
        .query(`SELECT * FROM purchase_receipt where vendor_id=@vendor_id and status ='Open'`);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching purchase receipt: ${error.message}`);
    }
  }

  // static async getSearchDocumentNo(document_no, req) {
  //   try {
  //     const pool = await getConnection(req);
  //     const result = await pool.request()
  //       .input('document_no', sql.NVarChar, document_no)
  //       .query(`SELECT [id], [vendor_id], [location_id]
  //       ,[receipt_no]
  //       ,[status]
  //       ,FORMAT(receipt_date, 'yyyy-MM-dd') as [receipt_date]
  //       ,FORMAT(valid_until, 'yyyy-MM-dd') as [valid_until]
  //        ,FORMAT(posting_date, 'yyyy-MM-dd') as [posting_date]
  //        ,FORMAT(bill_date, 'yyyy-MM-dd') as [bill_date]
  //        ,FORMAT(delivery_date, 'yyyy-MM-dd') as [delivery_date]
  //       ,[bill_no]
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
  //       ,[remarks]
  //       ,[freight]
  //       ,[currency_id]
  //       ,currency_type
  //       ,[branch_id]
  //       ,[narration]
  //       ,[gross_amount]
  //       ,[freight_tax_amount]
  //       ,[journal_id]
  //       , [mrs_no]
  //        ,FORMAT(mrs_date, 'yyyy-MM-dd') as  [mrs_date]
  //       ,project_name, purchase_type
  //       ,[is_active] FROM ${this.tablename} WHERE receipt_no = @document_no`);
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
          A.[receipt_no],
          A.[status],
          FORMAT(A.receipt_date, 'yyyy-MM-dd') as [receipt_date],
          FORMAT(A.valid_until, 'yyyy-MM-dd') as [valid_until],
          FORMAT(A.posting_date, 'yyyy-MM-dd') as [posting_date],
          FORMAT(A.bill_date, 'yyyy-MM-dd') as [bill_date],
          FORMAT(A.delivery_date, 'yyyy-MM-dd') as [delivery_date],
          A.[bill_no],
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
          A.[remarks],
          A.[freight],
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
          A.[is_active],
          -- Added fields
          B.name AS payment_term_name,
          C.branch_name AS branch_name
          FROM ${this.tablename} AS A
          LEFT JOIN payment_terms AS B ON B.id = A.payment_term_id
          LEFT JOIN branch AS C ON C.id = A.branch_id
          WHERE A.receipt_no = @document_no`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching ${this.tablename}: ${error.message}`);
    }
  }


  static async getByMultipleIds(baseIds, req) {
    try {
      const pool = await getConnection(req);
      const request = await pool.request()
      let query = `SELECT 'Purchase Receipt' as document_name, A.id as document_id, A.receipt_no as document_no, A.receipt_date as document_date, A.total, A.discount_percent, A.tax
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
      console.error('Error fetching ${this.tablename} item by indent_id ID:', err);
      throw new Error(`Error fetching ${this.tablename} item by indent_id ID`);
    }
  }

  static async cancelEntry(id, userId, req, transaction) {
    try {
      const pool = await getConnection(req);
      let request = transaction ? new sql.Request(transaction) : pool.request();
      await request
        .input('id', sql.Int, id)
        .input('updated_by', sql.Int, userId)
        .query(`UPDATE ${this.tablename} SET
            status = 'Cancelled',  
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
                      receipt_no as document_no,
                      ROW_NUMBER() OVER (ORDER BY id) AS row_num
                  FROM ${this.tablename} 
              ),
              first_invoice AS (
                  SELECT TOP 1 
                      id AS first_id,
                      receipt_no AS first_document_no
                  FROM ${this.tablename}
                  ORDER BY id ASC
              ),
              last_invoice AS (
                  SELECT TOP 1 
                      id AS last_id,
                      receipt_no AS last_document_no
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
                  WHERE document_id = 47 ORDER BY id DESC
                  UNION ALL
                   SELECT TOP 1 CAST((document_no +1) AS nvarchar) as document_no FROM ranked_invoices WHERE NOT EXISTS (
                        SELECT 1 FROM document_numbering WHERE document_id = 47 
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
}

module.exports = PurchaseReceipt;
