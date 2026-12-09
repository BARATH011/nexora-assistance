const getConnection = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');

class SalesDelivery {
  static tablename = 'sales_delivery';
  static async create(data, req, transaction) {
    try {
      const pool = await getConnection(req);
      const request = transaction ? new sql.Request(transaction) : pool.request();
      const result = await request
        .input('customer_id', sql.Int, data.customer_id)
        .input('delivery_no', sql.NVarChar, data.delivery_no)
        .input('status', sql.NVarChar, data.status)
        .input('delivery_date', sql.Date, data.delivery_date)
        .input('posting_date', sql.Date, data.posting_date)
        .input('due_date', sql.Date, data.due_date)
        .input('name', sql.NVarChar, data.name)
        .input('customer_ref_no', sql.NVarChar, data.customer_ref_no)
        .input('customer_order_no', sql.NVarChar, data.customer_order_no || null)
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
        .input('freight', sql.Float, data.freight)
        //.input('is_active', sql.TinyInt, data.is_active)
        .input('created_by', sql.Int, data.created_by)
        // .input('created_at', sql.DateTime, new Date())
        .input('gross_amount', sql.Float, data.gross_amount || null)
        .input('freight_tax_amount', sql.Float, data.freight_tax_amount || null)
        .input('sales_type', sql.NVarChar, data.sales_type || null)
        .input('exchange_rate', sql.Float, data.exchange_rate || null)
        .input('destination', sql.NVarChar, data.destination || null)
        .input('branch_showroom_id', sql.Int, data.branch_showroom_id || null)
        .input('special_discount_percent', sql.Float, data.special_discount_percent || 0)
        .input('special_discount', sql.Float, data.special_discount || 0)
        .input('motor_warranty', sql.Int, data.motor_warranty || null)
        .input('other_parts_warranty', sql.Int, data.other_parts_warranty || null)
        .input('consumable_warranty', sql.Int, data.consumable_warranty || null)
        .query(`INSERT INTO sales_delivery (
          customer_id, delivery_no, status, delivery_date, posting_date, due_date, name, contact_person_id,
          payment_term_id, bp_project_id, sales_emp_id, owner_id, sub_total, discount_percent,
          discount, tax, round_off, total, remarks, narration, created_by, customer_ref_no, customer_order_no, freight,  branch_id, currency_id, 
          gross_amount, freight_tax_amount, sales_type, currency_type,exchange_rate, destination, branch_showroom_id, special_discount_percent, special_discount,
          motor_warranty,other_parts_warranty,consumable_warranty
        ) VALUES (
          @customer_id, @delivery_no, @status, @delivery_date, @posting_date, @due_date, @name, @contact_person_id,
          @payment_term_id, @bp_project_id, @sales_emp_id, @owner_id, @sub_total, @discount_percent,
          @discount, @tax, @round_off, @total, @remarks, @narration, @created_by, @customer_ref_no, @customer_order_no, @freight,  @branch_id, @currency_id, 
          @gross_amount, @freight_tax_amount, @sales_type, @currency_type,@exchange_rate, @destination, @branch_showroom_id, @special_discount_percent, @special_discount,
          @motor_warranty,@other_parts_warranty,@consumable_warranty
        ); SELECT SCOPE_IDENTITY() AS id`);
      return result.recordset[0].id;
    } catch (error) {
      throw new Error(`Error creating sales delivery: ${error.message}`);
    }
  }

  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query('SELECT * FROM sales_delivery');
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching sales enquiries: ${error.message}`);
    }
  }

  static async getByCustomerId(customer_id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('customer_id', sql.Int, customer_id)
        .query(`SELECT * FROM sales_delivery where customer_id=@customer_id and status IN ('Open', 'Partially Invoiced')`);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching sales_delivery: ${error.message}`);
    }
  }


  static async getLastItem(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()

        .query('SELECT delivery_no FROM sales_delivery   ORDER BY id DESC');
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching sales delivery: ${error.message}`);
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
    A.[delivery_no],
    A.[status],
    FORMAT(A.delivery_date, 'yyyy-MM-dd') as [delivery_date],
    FORMAT(A.posting_date, 'yyyy-MM-dd') as [posting_date],
    FORMAT(A.due_date, 'yyyy-MM-dd') as [due_date],
    A.[name],
    A.[contact_person_id],
    A.[customer_ref_no],
    A.[customer_order_no],
    A.[payment_term_id],
    A.[bp_project_id],
    A.[sales_emp_id],
    A.[owner_id],
    A.[sub_total],
    A.[discount_percent],
    A.[discount],
    A.[tax],
    A.[total],
    A.[remarks],
    A.[narration],
    A.[cancel_reason],
    A.[is_active],
    A.[motor_warranty],
    A.[other_parts_warranty],
    A.[consumable_warranty],
    A.[created_by],
    A.[created_at],
    A.[updated_by],
    A.[updated_at],
    A.[round_off],
    A.[freight],
    A.[branch_id],
    A.[currency_id],
    A.currency_type,
    A.[journal_id],
    A.[gross_amount],
    A.[freight_tax_amount],
    A.[sales_type],
    A.exchange_rate,
    A.destination, 
    A.branch_showroom_id,  
    A.special_discount_percent,
    A.special_discount,
    -- Get Sales Employee Name
    CONCAT(E.first_name, ' ', E.last_name) AS SalesEmployeeName,
    -- Get Branch Name
    B.branch_name AS BranchName,
    -- Get Payment Terms Name
    C.name AS PaymentName,
    -- Get Contact Person Name
    CONCAT(D.first_name, ' ', D.last_name) AS ContactPersonName
FROM sales_delivery AS A
LEFT JOIN branch AS B ON B.id = A.branch_id
LEFT JOIN payment_terms AS C ON C.id = A.payment_term_id
LEFT JOIN bp_contact_person AS D ON D.id = A.contact_person_id
LEFT JOIN employee AS E ON E.id = A.sales_emp_id
WHERE A.id = @id`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching sales delivery: ${error.message}`);
    }
  }

  static async update(id, data, req) {
    try {
      const pool = await getConnection(req);
      await pool.request()
        .input('id', sql.Int, id)
        .input('customer_id', sql.Int, data.customer_id)
        .input('delivery_no', sql.NVarChar, data.delivery_no)
        .input('status', sql.NVarChar, data.status)
        .input('delivery_date', sql.Date, data.delivery_date)
        .input('posting_date', sql.Date, data.posting_date)
        .input('due_date', sql.Date, data.due_date)
        .input('name', sql.NVarChar, data.name)
        .input('customer_ref_no', sql.NVarChar, data.customer_ref_no)
        .input('customer_order_no', sql.NVarChar, data.customer_order_no || null)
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
        .input('gross_amount', sql.Float, data.gross_amount || null)
        .input('freight_tax_amount', sql.Float, data.freight_tax_amount || null)
        .input('sales_type', sql.NVarChar, data.sales_type || null)
        .input('exchange_rate', sql.Float, data.exchange_rate || null)
        .input('destination', sql.NVarChar, data.destination || null)
        .input('branch_showroom_id', sql.Int, data.branch_showroom_id || null)
        .input('special_discount_percent', sql.Float, data.special_discount_percent || 0)
        .input('special_discount', sql.Float, data.special_discount || 0)
        .input('motor_warranty', sql.Int, data.motor_warranty || null)
        .input('other_parts_warranty', sql.Int, data.other_parts_warranty || null)
        .input('consumable_warranty', sql.Int, data.consumable_warranty || null)
        .query(`UPDATE sales_delivery SET
          customer_id = @customer_id, delivery_no = @delivery_no, status = @status, delivery_date = @delivery_date,
          posting_date = @posting_date, due_date = @due_date, name = @name, contact_person_id = @contact_person_id,
          payment_term_id = @payment_term_id, bp_project_id = @bp_project_id, sales_emp_id = @sales_emp_id,
          owner_id = @owner_id, sub_total = @sub_total, discount_percent = @discount_percent, discount = @discount,
          tax = @tax, round_off=@round_off, total = @total, remarks = @remarks, narration = @narration, is_active = @is_active,
          updated_by = @updated_by, customer_ref_no = @customer_ref_no, customer_order_no = @customer_order_no, freight = @freight,  branch_id = @branch_id, currency_id = @currency_id, gross_amount = @gross_amount, freight_tax_amount = @freight_tax_amount,
          sales_type = @sales_type, currency_type = @currency_type,exchange_rate=@exchange_rate, destination= @destination, branch_showroom_id = @branch_showroom_id, special_discount_percent = @special_discount_percent, special_discount = @special_discount,
          motor_warranty=@motor_warranty,other_parts_warranty=@other_parts_warranty,consumable_warranty=@consumable_warranty
        WHERE id = @id`);
    } catch (error) {
      throw new Error(`Error updating sales delivery: ${error.message}`);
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
        .query('DELETE FROM sales_delivery WHERE id = @id');
    } catch (error) {
      throw new Error(`Error deleting sales delivery: ${error.message}`);
    }
  }

  static async getAllSearch(dataFilter, req) {
    try {
      console.log("dataFilter:", dataFilter);
      const pool = await getConnection(req);
      // let query = `SELECT * FROM ${this.tablename} WHERE (delivery_date BETWEEN @startDate AND @endDate)`;
      // let countQuery = `SELECT COUNT(*) AS totalRecords FROM ${this.tablename} WHERE (delivery_date BETWEEN @startDate AND @endDate)`;
      // let request = pool.request();

      // // Apply delivery_no filter only if it's provided
      // // if (dataFilter.search !== null && dataFilter.search !== undefined && dataFilter.search !== '') {
      // //   query += ` AND delivery_no = @delivery_no`;
      // //   countQuery += ` AND delivery_no = @delivery_no`;
      // //   request.input("delivery_no", sql.Int, dataFilter.search);
      // // }
      // if (dataFilter.search !== null && dataFilter.search !== undefined && dataFilter.search.trim() !== '') {
      //   query += ` AND delivery_no LIKE @search`;
      //   countQuery += ` AND delivery_no LIKE @search`;
      //   request.input("search", sql.NVarChar, `%${dataFilter.search.trim()}%`);
      // }

      // // Apply status filter only if it's not 'All'
      // if (dataFilter.status !== 'All') {
      //   query += ` AND status = @status`;
      //   countQuery += ` AND status = @status`;
      //   request.input("status", sql.NVarChar, dataFilter.status);
      // }
      let query = `
        SELECT sd.*,
          bd.name AS branch_name,
          CONCAT(e.first_name, ' ', e.last_name) AS sales_employee_name,
          bp.code AS customer_code
        FROM ${this.tablename} sd
        LEFT JOIN branch_details bd ON sd.branch_showroom_id = bd.id
        LEFT JOIN employee e ON sd.sales_emp_id = e.id
        LEFT JOIN businesspartners bp ON sd.customer_id = bp.id
        WHERE (sd.delivery_date BETWEEN @startDate AND @endDate)
      `;
      let countQuery = `
        SELECT COUNT(*) AS totalRecords
        FROM ${this.tablename} sd
        LEFT JOIN branch_details bd ON sd.branch_showroom_id = bd.id
        LEFT JOIN employee e ON sd.sales_emp_id = e.id
        LEFT JOIN businesspartners bp ON sd.customer_id = bp.id
        WHERE (sd.delivery_date BETWEEN @startDate AND @endDate)
      `;
      let request = pool.request();

      if (dataFilter.search !== null && dataFilter.search !== undefined && dataFilter.search.trim() !== '') {
        const searchClause = `
          AND (
            sd.delivery_no LIKE @search
            OR sd.name LIKE @search
            OR bp.code LIKE @search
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
        query += ` AND sd.status = @status`;
        countQuery += ` AND sd.status = @status`;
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
      query += ` ORDER BY sd.id DESC OFFSET @offset ROWS FETCH NEXT @perPage ROWS ONLY`;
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
      console.error('Error retrieving material deliverys:', err);
      throw new Error('Error retrieving material deliverys');
    }
  }

  static async getRelationsshipByParentId(baseIds, req) {
    try {
      const pool = await getConnection(req);


      const request = await pool.request()
      // let query = `SELECT concat('sd', A.id) as id, A.id as parent_id,  A.delivery_no as data_id, A.delivery_date as data_date, A.total as data_amount, B.base_id, COUNT(B.id) as total_item_count
      //             FROM sales_delivery AS A
      //             JOIN sales_delivery_items AS B ON A.id = B.delivery_id
      //             WHERE B.base_id IN (${baseIds.map((id, index) => '@id' + index).join(', ')})
      //             GROUP BY A.id, A.delivery_no, A.delivery_date, A.total, B.base_id`

      let query = `SELECT concat('sd', A.id) as id, A.id as parent_id,  A.delivery_no as data_id, A.delivery_date as data_date, A.total as data_amount, A.base_id, COUNT(A.child_id) as total_item_count
        FROM vw_sales_delivery AS A
        
        WHERE A.base_id IN (${baseIds.map((id, index) => '@id' + index).join(', ')})
        GROUP BY A.id, A.delivery_no, A.delivery_date, A.total, A.base_id`

      // Bind the parameters dynamically
      baseIds.forEach((id, index) => {
        request.input('id' + index, sql.Int, id);
      });

      // Execute the query
      let result = await request.query(query);
      return result.recordset;
    } catch (err) {
      console.error('Error fetching purchase delivery item by indent_id ID:', err);
      throw new Error('Error fetching purchase delivery item by indent_id ID');
    }
  }

  static async getRelationsshipById(baseIds, req) {
    try {
      const pool = await getConnection(req);


      const request = await pool.request()
      let query = `SELECT concat('sd', A.id) as id, A.id as parent_id,  A.delivery_no as data_id, A.delivery_date as data_date, A.total as data_amount, A.base_id, COUNT(A.child_id) as total_item_count
                  FROM vw_sales_delivery AS A
                  
                  WHERE A.id IN (${baseIds.map((id, index) => '@id' + index).join(', ')})
                  GROUP BY A.id, A.delivery_no, A.delivery_date, A.total, A.base_id`

      // Bind the parameters dynamically
      baseIds.forEach((id, index) => {
        request.input('id' + index, sql.Int, id);
      });

      // Execute the query
      let result = await request.query(query);
      return result.recordset;
    } catch (err) {
      console.error('Error fetching purchase delivery item by indent_id ID:', err);
      throw new Error('Error fetching purchase delivery item by indent_id ID');
    }
  }

  static async getSearchDocumentNo(document_no, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('document_no', sql.NVarChar, document_no)
        .query(`SELECT [id], [customer_id]
        ,[delivery_no]
        ,[status]
        ,FORMAT(delivery_date, 'yyyy-MM-dd') as [delivery_date]
        ,FORMAT(posting_date, 'yyyy-MM-dd') as [posting_date]
        ,[name]
        ,[contact_person_id]
        ,[motor_warranty]
        ,[other_parts_warranty]
        ,[consumable_warranty]  
        ,[customer_ref_no]
        ,[customer_order_no]
        ,[payment_term_id]
        ,[bp_project_id]
        ,[sales_emp_id]
        ,[owner_id]
        ,[sub_total]
        ,[discount_percent]
        ,[discount]
        ,[tax]
        ,[total]
        ,[remarks]
         ,[branch_id]
        ,[currency_id]
        ,currency_type
        ,[journal_id], gross_amount, freight_tax_amount, sales_type
        ,[is_active] 
        ,exchange_rate
        ,destination, branch_showroom_id, motor_warranty, other_ports_warranty
        FROM ${this.tablename} WHERE delivery_no = @document_no`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching ${this.tablename}: ${error.message}`);
    }
  }

  static async getByMultipleIds(baseIds, req) {
    try {
      const pool = await getConnection(req);
      const request = await pool.request()
      let query = `SELECT 'Sales Delivery' as document_name, A.id as document_id, A.delivery_no as document_no, A.delivery_date as document_date, A.total, A.discount_percent, A.tax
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
                      delivery_no as document_no,
                      ROW_NUMBER() OVER (ORDER BY id) AS row_num
                  FROM ${this.tablename} 
              ),
              first_invoice AS (
                  SELECT TOP 1 
                      id AS first_id,
                      delivery_no AS first_document_no
                  FROM ${this.tablename}
                  ORDER BY id ASC
              ),
              last_invoice AS (
                  SELECT TOP 1 
                      id AS last_id,
                      delivery_no AS last_document_no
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
                  WHERE document_id = 38 ORDER BY id DESC
                  UNION ALL
                  SELECT TOP 1 CAST((document_no +1) AS nvarchar) as document_no FROM ranked_invoices WHERE NOT EXISTS (
                        SELECT 1 FROM document_numbering WHERE document_id = 38 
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

  static async getSalesDeiveryByProject(project_id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('project_id', sql.Int, project_id)
        .query(` select SUM(A.quantity) as total_qty, SUM(A.total) as total_amount from sales_delivery_items as A
            LEFT JOIN sales_delivery AS B ON A.delivery_id=B.id
            WHERE B.bp_project_id = @project_id  group by B.bp_project_id`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching ${this.tablename}: ${error.message}`);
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
        .input('cancel_reason', sql.NVarChar(sql.MAX), comment)
        .query(`
          UPDATE ${this.tablename}
          SET
            status = 'Cancelled',
            cancel_reason = @cancel_reason,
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

}




module.exports = SalesDelivery;
