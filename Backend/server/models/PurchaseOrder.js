const getConnection = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');

class PurchaseOrder {
  static tablename = 'purchase_orders';
  static async generateOrder(data, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
    } catch (error) {
      throw new Error(`Error creating purchase order: ${error.message}`);
    }
  }

  static async create(data, req, transaction) {
    try {
      const pool = await getConnection(req);
      let request = transaction ? new sql.Request(transaction) : pool.request();
      const result = await request //pool.request()
        .input('location_id', sql.Int, data.location_id)
        .input('vendor_id', sql.Int, data.vendor_id)
        .input('order_no', sql.NVarChar, data.order_no)
        .input('status', sql.NVarChar, data.status)
        .input('order_date', sql.Date, data.order_date)
        .input('valid_until', sql.Date, data.valid_until || null)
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
        .input('discount', sql.Float, data.discount || null)
        .input('tax', sql.Float, data.tax || null)
        .input('round_off', sql.Float, data.round_off || 0.0)
        .input('total', sql.Float, data.total || null)
        .input('remarks', sql.Text, data.remarks || null)
        //.input('is_active', sql.TinyInt, data.is_active)
        .input('created_by', sql.Int, data.created_by)
        // .input('created_at', sql.DateTime, new Date())
        .input('freight', sql.Float, data.freight || null)
        .input('currency_id', sql.Int, data.currency_id || null)
        .input('currency_type', sql.NVarChar, data.currency_type || null)
        .input('branch_id', sql.Int, data.branch_id || null)
        .input('vendor_ref_no', sql.NVarChar, data.vendor_ref_no || null)
        .input('gross_amount', sql.Float, data.gross_amount || null)
        .input('terms_condition', sql.NVarChar, data.terms_condition || null)
        .input('freight_tax_amount', sql.Float, data.freight_tax_amount || null)
        .input('narration', sql.NVarChar, data.narration || null)
        .input('destination', sql.NVarChar, data.destination || null)
        .input('purchase_type', sql.NVarChar, data.purchase_type || null)
        .input('total_contract_value', sql.Float, data.total_contract_value || null)
        .input('total_budget_value', sql.Float, data.total_budget_value || null)
        .input('total_billed_value', sql.Float, data.total_billed_value || null)
        .input('total_committed_value', sql.Float, data.total_committed_value || null)
        .input('total_utilized_value', sql.Float, data.total_utilized_value || null)
        .input('total_balance_budget', sql.Float, data.total_balance_budget || null)
        .input('progress_percent', sql.Float, data.progress_percent || null)
        .input('project_name', sql.NVarChar, data.project_name || null)
        .input('mrs_no', sql.NVarChar, data.mrs_no || null)
        .input('mrs_date', sql.Date, data.mrs_date || null)
        .input('delivery_date', sql.Date, data.delivery_date || null)
        .input('other_reference', sql.NVarChar, data.other_reference || null)
        .input('exchange_rate', sql.Float, data.exchange_rate || null)
        .input('branch_showroom_id', sql.Int, data.branch_showroom_id || null)
        .input('container_dispatch_date_1', sql.Date, data.container_dispatch_date_1 || null)
        .input('container_arrival_date_1', sql.Date, data.container_arrival_date_1 || null)
        .input('container_dispatch_date_2', sql.Date, data.container_dispatch_date_2 || null)
        .input('container_arrival_date_2', sql.Date, data.container_arrival_date_2 || null)
        .query(`INSERT INTO purchase_orders (
          location_id, vendor_id, order_no, status, order_date, valid_until, name, contact_person_id,
          payment_term_id, bp_project_id, sales_emp_id, owner_id, sub_total, discount_percent,
          discount, tax, round_off, total, remarks, created_by, freight, currency_id, branch_id, vendor_ref_no, gross_amount, 
          terms_condition, freight_tax_amount, narration, destination, purchase_type, total_contract_value, total_budget_value, total_billed_value,
          total_committed_value, total_utilized_value, total_balance_budget, progress_percent, project_name, posting_date, due_date,
mrs_no,mrs_date,delivery_date,other_reference,
          currency_type, exchange_rate, branch_showroom_id,
          container_dispatch_date_1, container_arrival_date_1, container_dispatch_date_2, container_arrival_date_2
        ) VALUES (
          @location_id, @vendor_id, @order_no, @status, @order_date, @valid_until, @name, @contact_person_id,
          @payment_term_id, @bp_project_id, @sales_emp_id, @owner_id, @sub_total, @discount_percent,
          @discount, @tax, @round_off, @total, @remarks,   @created_by, @freight, @currency_id, @branch_id, @vendor_ref_no, @gross_amount,
          @terms_condition, @freight_tax_amount, @narration, @destination, @purchase_type, @total_contract_value, @total_budget_value, @total_billed_value,
          @total_committed_value, @total_utilized_value, @total_balance_budget, @progress_percent, @project_name, @posting_date, @due_date,
@mrs_no,@mrs_date,@delivery_date,@other_reference,     @currency_type, @exchange_rate, @branch_showroom_id,
          @container_dispatch_date_1, @container_arrival_date_1, @container_dispatch_date_2, @container_arrival_date_2
        ); SELECT SCOPE_IDENTITY() AS id`);
      return result.recordset[0].id;
    } catch (error) {
      throw new Error(`Error creating purchase order: ${error.message}`);
    }
  }

  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query(`
        SELECT po.*, bp.code AS vendor_code
        FROM ${this.tablename} po
        LEFT JOIN businesspartners bp ON po.vendor_id = bp.id
        ORDER BY po.id DESC
      `);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching purchase enquiries: ${error.message}`);
    }
  }

  // static async getByCustomerId(vendor_id, req) {
  //   try {
  //     const pool = await getConnection(req);
  //     const result = await pool.request()
  //       .input('vendor_id', sql.Int, vendor_id)
  //       .query(`SELECT * FROM purchase_orders 
  // where vendor_id=@vendor_id 
  // and status ='Open'`);
  //     return result.recordset;
  //   } catch (error) {
  //     throw new Error(`Error fetching purchase orders: ${error.message}`);
  //   }
  // }
  static async getByCustomerId(vendor_id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('vendor_id', sql.Int, vendor_id)
        .query(`
          SELECT * FROM purchase_orders 
          WHERE vendor_id = @vendor_id 
          AND status = 'Open'
          AND EXISTS (
            SELECT 1 FROM purchase_orders_items 
            WHERE order_id = purchase_orders.id 
            AND status = 1 
            AND (is_deleted = 0 OR is_deleted IS NULL)
          )
        `);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching purchase orders: ${error.message}`);
    }
  }

  static async getLastItem(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()

        .query('SELECT order_no FROM purchase_orders   ORDER BY id DESC');
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching purchase order: ${error.message}`);
    }
  }
  //   static async getById(id, req) {
  //   try {
  //     const query = `
  //       SELECT [id], [vendor_id], [location_id],
  //         [order_no], [status],
  //         FORMAT(order_date, 'yyyy-MM-dd') as [order_date],
  //         FORMAT(valid_until, 'yyyy-MM-dd') as [valid_until],
  //         FORMAT(posting_date, 'yyyy-MM-dd') as [posting_date],
  //         FORMAT(due_date, 'yyyy-MM-dd') as [due_date],

  //          FORMAT(delivery_date, 'yyyy-MM-dd') as [delivery_date],

  //         [name], [contact_person_id], [vendor_ref_no],
  //         [payment_term_id], [bp_project_id], [sales_emp_id],
  //         [owner_id], [sub_total], [discount_percent],
  //         [discount], [tax], [round_off], [total], [remarks],
  //         [freight], [currency_id],currency_type, [branch_id], [narration],
  //         [destination], [gross_amount], [terms_condition],
  //         [freight_tax_amount], [purchase_type],[other_reference],
  //         [total_contract_value], [total_budget_value],
  //         [total_billed_value], [total_committed_value],
  //         [total_utilized_value], [total_balance_budget],
  //         [project_name], [progress_percent], [mrs_no],
  //         FORMAT(mrs_date, 'yyyy-MM-dd') as [mrs_date],
  //         [is_active],C.name AS payment_term_name,
  //        D.branch_name AS branch_name
  //       FROM purchase_orders
  //       LEFT JOIN branch AS D ON D.id = A.branch_id
  // LEFT JOIN payment_terms AS C ON C.id = A.payment_term_id
  //       WHERE id = @id
  //     `;

  //     // ✅ Console the actual DB name
  //    // console.log("📦 Using Database:", req.headers["x-database"] || process.env.DB_NAME);
  //     // Console logs
  //    // console.log('Executing SQL Query:');
  //    // console.log(query);
  //     //console.log('With Parameters:', { id });

  //     const pool = await getConnection(req);
  //     const result = await pool.request()
  //       .input('id', sql.Int, id)
  //       .query(query);

  //     return result.recordset[0];
  //   } catch (error) {
  //     throw new Error(`Error fetching purchase order: ${error.message}`);
  //   }
  // }


  static async getById(id, req) {
    try {
      const query = `
      SELECT 
        A.[id], 
        A.[vendor_id], 
        A.[location_id],
        A.[order_no], 
        A.[status],
        FORMAT(A.order_date, 'yyyy-MM-dd') as [order_date],
        FORMAT(A.valid_until, 'yyyy-MM-dd') as [valid_until],
        FORMAT(A.posting_date, 'yyyy-MM-dd') as [posting_date],
        FORMAT(A.due_date, 'yyyy-MM-dd') as [due_date],
        FORMAT(A.delivery_date, 'yyyy-MM-dd') as [delivery_date],
        FORMAT(A.container_dispatch_date_1, 'yyyy-MM-dd') as [container_dispatch_date_1],
        FORMAT(A.container_arrival_date_1, 'yyyy-MM-dd') as [container_arrival_date_1],
        FORMAT(A.container_dispatch_date_2, 'yyyy-MM-dd') as [container_dispatch_date_2],
        FORMAT(A.container_arrival_date_2, 'yyyy-MM-dd') as [container_arrival_date_2],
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
        A.exchange_rate,
        A.[branch_id],
        A.[branch_showroom_id], 
        A.[narration],
        A.[destination], 
        A.[gross_amount], 
        A.[terms_condition],
        A.[freight_tax_amount], 
        A.[purchase_type],
        A.[other_reference],
        A.[total_contract_value], 
        A.[total_budget_value],
        A.[total_billed_value], 
        A.[total_committed_value],
        A.[total_utilized_value], 
        A.[total_balance_budget],
        A.[project_name], 
        A.[progress_percent], 
        A.[mrs_no],
        FORMAT(A.mrs_date, 'yyyy-MM-dd') as [mrs_date],
        A.[is_active],
        C.name AS payment_term_name,
        D.branch_name AS branch_name
      FROM purchase_orders AS A
      LEFT JOIN payment_terms AS C ON C.id = A.payment_term_id
      LEFT JOIN branch AS D ON D.id = A.branch_id
      WHERE A.id = @id
    `;

      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(query);

      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching purchase order: ${error.message}`);
    }
  }

  static async update(id, data, req) {
    try {

      let query = `UPDATE purchase_orders SET location_id = @location_id,
          vendor_id = @vendor_id, order_no = @order_no, status = @status, order_date = @order_date,
          valid_until = @valid_until, name = @name, contact_person_id = @contact_person_id,
          payment_term_id = @payment_term_id, bp_project_id = @bp_project_id, sales_emp_id = @sales_emp_id,
          owner_id = @owner_id, sub_total = @sub_total, discount_percent = @discount_percent, discount = @discount,
          tax = @tax, round_off=@round_off, total = @total, remarks = @remarks, is_active = @is_active,
          updated_by = @updated_by, freight = @freight, currency_id = @currency_id, branch_id = @branch_id, vendor_ref_no = @vendor_ref_no, 
          gross_amount = @gross_amount, terms_condition = @terms_condition, freight_tax_amount = @freight_tax_amount, narration = @narration, destination = @destination,
          purchase_type = @purchase_type, total_contract_value = @total_contract_value, total_budget_value = @total_budget_value, total_billed_value = @total_billed_value,
          total_committed_value = @total_committed_value, total_utilized_value = @total_utilized_value, total_balance_budget = @total_balance_budget,
          progress_percent = @progress_percent, project_name = @project_name, posting_date = @posting_date, 
          due_date = @due_date,mrs_no = @mrs_no,mrs_date = @mrs_date, currency_type = @currency_type,delivery_date=@delivery_date , other_reference = @other_reference , exchange_rate = @exchange_rate, branch_showroom_id = @branch_showroom_id,
          container_dispatch_date_1 = @container_dispatch_date_1,
          container_arrival_date_1 = @container_arrival_date_1,
          container_dispatch_date_2 = @container_dispatch_date_2,
          container_arrival_date_2 = @container_arrival_date_2
        WHERE id = @id`;

      const pool = await getConnection(req);
      await pool.request()
        .input('id', sql.Int, id)
        .input('location_id', sql.Int, data.location_id)
        .input('vendor_id', sql.Int, data.vendor_id)
        .input('order_no', sql.NVarChar, data.order_no)
        .input('status', sql.NVarChar, data.status)
        .input('order_date', sql.Date, data.order_date)
        .input('valid_until', sql.Date, data.valid_until)
        .input('posting_date', sql.Date, data.posting_date)
        .input('due_date', sql.Date, data.due_date)
        .input('name', sql.NVarChar, data.name)
        .input('contact_person_id', sql.Int, data.contact_person_id)
        .input('payment_term_id', sql.Int, data.payment_term_id)
        .input('bp_project_id', sql.Int, data.bp_project_id)
        .input('sales_emp_id', sql.Int, data.sales_emp_id)
        .input('owner_id', sql.Int, data.owner_id)
        .input('sub_total', sql.Float, data.sub_total)
        .input('discount_percent', sql.Float, data.discount_percent || null)
        .input('discount', sql.Float, data.discount || 0.0)
        .input('tax', sql.Float, data.tax || null)
        .input('round_off', sql.Float, data.round_off || 0.0)
        .input('total', sql.Float, data.total || null)
        .input('remarks', sql.Text, data.remarks || null)
        .input('is_active', sql.TinyInt, data.is_active)
        .input('updated_by', sql.Int, data.updated_by)
        .input('freight', sql.Float, data.freight || null)
        .input('currency_id', sql.Int, data.currency_id || null)
        .input('currency_type', sql.NVarChar, data.currency_type || null)
        .input('branch_id', sql.Int, data.branch_id || null)
        .input('vendor_ref_no', sql.NVarChar, data.vendor_ref_no || null)
        .input('gross_amount', sql.Float, data.gross_amount || null)
        .input('terms_condition', sql.NVarChar, data.terms_condition || null)
        .input('freight_tax_amount', sql.Float, data.freight_tax_amount || null)
        .input('narration', sql.NVarChar, data.narration || null)
        .input('destination', sql.NVarChar, data.destination || null)
        .input('purchase_type', sql.NVarChar, data.purchase_type || null)
        .input('total_contract_value', sql.Float, data.total_contract_value || null)
        .input('total_budget_value', sql.Float, data.total_budget_value || null)
        .input('total_billed_value', sql.Float, data.total_billed_value || null)
        .input('total_committed_value', sql.Float, data.total_committed_value || null)
        .input('total_utilized_value', sql.Float, data.total_utilized_value || null)
        .input('total_balance_budget', sql.Float, data.total_balance_budget || null)
        .input('progress_percent', sql.Float, data.progress_percent || null)
        .input('project_name', sql.NVarChar, data.project_name || null)
        .input('mrs_no', sql.NVarChar, data.mrs_no || null)
        .input('mrs_date', sql.Date, data.mrs_date || null)
        .input('delivery_date', sql.Date, data.delivery_date || null)
        .input('other_reference', sql.NVarChar, data.other_reference || null)
        .input('exchange_rate', sql.Float, data.exchange_rate || null)
        .input('branch_showroom_id', sql.Int, data.branch_showroom_id || null)
        .input('container_dispatch_date_1', sql.Date, data.container_dispatch_date_1 || null)
        .input('container_arrival_date_1', sql.Date, data.container_arrival_date_1 || null)
        .input('container_dispatch_date_2', sql.Date, data.container_dispatch_date_2 || null)
        .input('container_arrival_date_2', sql.Date, data.container_arrival_date_2 || null)
        .query(query);


      //         const params = {
      //   vendor_id: data.vendor_id,

      //   other_reference: data.other_reference,
      //   // ... all other parameters
      //   id: data.id,
      //   exchange_rate: data.exchange_rate
      // };


      // console.log("Query with values:", printQueryWithParams(query, params));
      // console.log("data.exchange_rate:", data.exchange_rate);
      //          console.log("data.exchange_rate:",data.exchange_rate)
    } catch (error) {
      throw new Error(`Error updating purchase order: ${error.message}`);
    }
  }

  static async updateParentStatus(id, status, userId, req, transaction) {
    try {
      const pool = await getConnection(req);
      let request = (transaction ? new sql.Request(transaction) : pool.request())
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

  static async delete(id, req) {
    try {
      const pool = await getConnection(req);
      await pool.request()
        .input('id', sql.Int, id)
        .query('DELETE FROM purchase_orders WHERE id = @id');
    } catch (error) {
      throw new Error(`Error deleting purchase order: ${error.message}`);
    }
  }

  static async getAllSearch(dataFilter, req) {
    try {
      // console.log("dataFilter:", dataFilter);
      const pool = await getConnection(req);
      let query = `
        SELECT po.*, bp.code AS vendor_code
        FROM ${this.tablename} po
        LEFT JOIN businesspartners bp ON po.vendor_id = bp.id
        WHERE (po.order_date BETWEEN @startDate AND @endDate)
      `;
      let countQuery = `
        SELECT COUNT(*) AS totalRecords
        FROM ${this.tablename} po
        LEFT JOIN businesspartners bp ON po.vendor_id = bp.id
        WHERE (po.order_date BETWEEN @startDate AND @endDate)
      `;
      let request = pool.request();


      
      if (dataFilter.search !== null && dataFilter.search !== undefined && dataFilter.search !== '') {
        query += ` AND (po.order_no LIKE @search OR po.name LIKE @search OR bp.code LIKE @search)`;
        countQuery += ` AND (po.order_no LIKE @search OR po.name LIKE @search OR bp.code LIKE @search)`;
        request.input("search", sql.NVarChar, `%${dataFilter.search}%`); // Use '%' for partial matching
      }

      // // Apply order_no filter only if it's provided
      // if (dataFilter.search !== null && dataFilter.search !== undefined && dataFilter.search !== '') {
      //   query += ` AND order_no = @order_no`;
      //   countQuery += ` AND order_no = @order_no`;
      //   request.input("order_no", sql.NVarChar, dataFilter.search);
      // }

      // Apply status filter only if it's not 'All'
      if (dataFilter.status !== 'All') {
        query += ` AND po.status = @status`;
        countQuery += ` AND po.status = @status`;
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
      query += ` ORDER BY po.id DESC OFFSET @offset ROWS FETCH NEXT @perPage ROWS ONLY`;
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
      console.error('Error retrieving material orders:', err);
      throw new Error('Error retrieving material orders');
    }
  }

  //   static async getRelationsshipByParentId(baseIds) {
  //     try {
  //         const pool = await getConnection(req);
  //         // let result = await pool.request()
  //         //     .input('id', sql.Int, id)
  //         //     .query(`SELECT concat('pq', id) as id, indent_no as data_id, quotation_date as data_date, total as data_amount FROM ${this.tablename} WHERE id = @id`);

  //         const request = await pool.request()
  //               // Construct the query string with parameterized inputs
  //           let query = `SELECT  concat('po', id) as id, order_no as data_id, order_date as data_date, total as data_amount FROM ${this.tablename} WHERE id IN (${baseIds.map((id, index) => '@id' + index).join(', ')})`;

  //           // Bind the parameters dynamically
  //           baseIds.forEach((id, index) => {
  //             request.input('id' + index, sql.Int, id);
  //           });
  //     console.log("query:",query)
  //           // Execute the query
  //           let result = await request.query(query);
  //         return result.recordset;
  //     } catch (err) {
  //         console.error('Error fetching purchase order by  ID:', err);
  //         throw new Error('Error fetching purchase order by ID');
  //     }
  // }

  static async getRelationsshipByParentId(baseIds, req) {
    try {
      console.log("baseIds:", baseIds)
      const pool = await getConnection(req);
      const request = await pool.request()
      let query = `SELECT concat('po', A.id) as id, A.id as parent_id,  A.order_no as data_id, A.order_date as data_date, A.total as data_amount, B.base_id, COUNT(B.id) as total_item_count
                  FROM purchase_orders AS A
                  JOIN purchase_orders_items AS B ON A.id = B.order_id
                  WHERE B.base_id IN (${baseIds.map((id, index) => '@id' + index).join(', ')})
                  GROUP BY A.id, A.order_no, A.order_date, A.total, B.base_id`

      // let query = `SELECT concat('po', A.id) as id, A.id as parent_id,  A.order_no as data_id, A.order_date as data_date, A.total as data_amount, A.base_id, COUNT(A.child_id) as total_item_count
      //                   FROM vw_purchase_orders AS A

      //                   WHERE A.base_id IN (${baseIds.map((id, index) => '@id' + index).join(', ')})
      //                   GROUP BY A.id, A.order_no, A.order_date, A.total, A.base_id`


      // Bind the parameters dynamically
      baseIds.forEach((id, index) => {
        request.input('id' + index, sql.Int, id);
        console.log("queryid:", id)
      });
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

      let query = `SELECT concat('po', A.id) as id, A.id as parent_id,  A.order_no as data_id, A.order_date as data_date, A.total as data_amount, B.base_id, COUNT(B.id) as total_item_count
                  FROM purchase_orders AS A
                  JOIN purchase_orders_items AS B ON A.id = B.order_id
                  WHERE A.id IN (${baseIds.map((id, index) => '@id' + index).join(', ')})
                  GROUP BY A.id, A.order_no, A.order_date, A.total, B.base_id`

      // let query = `SELECT concat('po', A.id) as id, A.id as parent_id,  A.order_no as data_id, A.order_date as data_date, A.total as data_amount, A.base_id, COUNT(A.child_id) as total_item_count
      //                   FROM vw_purchase_orders AS A

      //                   WHERE A.id IN (${baseIds.map((id, index) => '@id' + index).join(', ')})
      //                   GROUP BY A.id, A.order_no, A.order_date, A.total, A.base_id`


      // Bind the parameters dynamically
      baseIds.forEach((id, index) => {
        request.input('id' + index, sql.Int, id);
      });
      console.log("query:", query)
      // Execute the query
      let result = await request.query(query);
      return result.recordset;

    } catch (err) {
      console.error('Error fetching purchase enquiry item by indent_id ID:', err);
      throw new Error('Error fetching purchase enquiry item by indent_id ID');
    }
  }


  // static async getPurchaseOrderReport(start_date, end_date, vendor_id, item_id, location_id, project_id, req) {
  //   try {
  //     const pool = await getConnection(req);

  //     let query = `
  //       SELECT 
  //           (SELECT company_name FROM company_details AS X WHERE X.id = E.company_id) AS company,
  //           A.order_no AS lpo_no,
  //           FORMAT(A.order_date, 'MMM''yy') AS lpo_month,  
  //           FORMAT(A.order_date, 'dd-MMM-yyyy') AS lpo_date,
  //           C.code AS supplier_code,
  //           C.name AS supplier_name,
  //           B.name AS location_name,
  //           F.item_no,
  //           G.name AS item_name,
  //           F.quantity,
  //           F.unit_price,
  //           F.total,
  //           F.remarks,

  //           A.valid_until as expectedDeliveryDate,
  //           A.total AS amount,
  //           D.name AS payment_term_name,
  //           (SELECT name FROM bp_project AS X WHERE X.id = A.bp_project_id)  AS project_name,
  //           A.narration,
  //           (SELECT warehouse_name FROM warehouses AS X WHERE X.id = A.location_id)  AS warehouse_name, 
  //           A.status,
  //           A.id,
  //           A.mrs_no,
  //           A.mrs_date
  //           ,F.tax_rate
  // 		      ,F.tax_amount
  //       FROM 
  //           purchase_orders AS A 
  //           LEFT JOIN purchase_orders_items AS F ON A.id = F.order_id
  //           LEFT JOIN items AS G ON G.id = F.item_id 
  //           LEFT JOIN location AS B ON A.location_id = B.id
  //           LEFT JOIN businesspartners AS C ON A.vendor_id = C.id
  //           LEFT JOIN payment_terms AS D ON A.payment_term_id = D.id
  //           LEFT JOIN branch AS E ON A.branch_id = E.id

  //       WHERE 
  //           A.order_date BETWEEN @start_date AND @end_date
  //           AND (@vendor_id IS NULL OR A.vendor_id = @vendor_id)
  //           AND (@item_id IS NULL OR F.item_id = @item_id)
  //           AND (@location_id IS NULL OR A.location_id = @location_id)
  //             AND (@project_id IS NULL OR A.bp_project_id = @project_id)
  //       `;

  //     let request = pool.request()
  //       .input("start_date", sql.Date, start_date)
  //       .input("end_date", sql.Date, end_date);

  //     if (vendor_id !== 'All') {
  //       request.input('vendor_id', sql.Int, vendor_id);
  //     } else {
  //       query = query.replace('AND (@vendor_id IS NULL OR A.vendor_id = @vendor_id)', ''); // Remove the filter
  //     }

  //     if (item_id !== 'All') {
  //       request.input('item_id', sql.Int, item_id);
  //     } else {
  //       query = query.replace('AND (@item_id IS NULL OR F.item_id = @item_id)', ''); // Remove the filter
  //     }

  //     if (location_id !== 'All') {
  //       request.input('location_id', sql.Int, location_id);
  //     } else {
  //       query = query.replace('AND (@location_id IS NULL OR A.location_id = @location_id)', ''); // Remove the filter
  //     }

  //     if (project_id !== 'All') {
  //       request.input('project_id', sql.Int, project_id);
  //     } else {
  //       query = query.replace('AND (@project_id IS NULL OR A.bp_project_id = @project_id)', ''); // Remove the filter
  //     }

  //     // console.log("Executing Query:", query);

  //     const result = await request.query(query);
  //     return result.recordset;

  //     // let query = `SELECT * FROM vw_purchase_orders WHERE (order_date BETWEEN @startDate AND @endDate)`;
  //     // let countQuery = `SELECT COUNT(*) AS totalRecords FROM vw_purchase_orders WHERE (order_date BETWEEN @startDate AND @endDate)`;
  //     // let request = pool.request();

  //     // // Apply order_no filter only if it's provided
  //     // if (dataFilter.search !== null && dataFilter.search !== undefined && dataFilter.search !== '') {
  //     //   query += ` AND order_no = @order_no`;
  //     //   countQuery += ` AND order_no = @order_no`;
  //     //   request.input("order_no", sql.Int, dataFilter.search);
  //     // }

  //     // // Apply status filter only if it's not 'All'
  //     // if (dataFilter.status !== 'All') {
  //     //   query += ` AND status = @status`;
  //     //   countQuery += ` AND status = @status`;
  //     //   request.input("status", sql.NVarChar, dataFilter.status);
  //     // }

  //     // // Add date range filter
  //     // request
  //     //   .input("startDate", sql.Date, dataFilter.startDate)
  //     //   .input("endDate", sql.Date, dataFilter.endDate);

  //     // // Calculate the offset for pagination
  //     // const perPage = dataFilter.perPage || 50; // Default items per page
  //     // const currentPage = dataFilter.currentPage || 1; // Default to page 1
  //     // const offset = (currentPage - 1) * perPage;

  //     // // Add pagination to the query
  //     // // query += ` ORDER BY order_date OFFSET @offset ROWS FETCH NEXT @perPage ROWS ONLY`;
  //     // // request
  //     // //   .input("offset", sql.Int, offset)
  //     // //   .input("perPage", sql.Int, perPage);

  //     // // Print the constructed query
  //     // console.log("Constructed Query:", query);
  //     // console.log("Count Query:", countQuery);

  //     // // Execute the count query to get the total number of records
  //     // const countResult = await request.query(countQuery);
  //     // const totalRecords = countResult.recordset[0].totalRecords;
  //     // const totalPages = Math.ceil(totalRecords / perPage);

  //     // // Execute the main query to get the paginated result set
  //     // const result = await request.query(query);
  //     // const recordset = result.recordset;

  //     // return {
  //     //   records: recordset,
  //     //   totalPages: totalPages,
  //     //   totalRecords: totalRecords,
  //     //   currentPage: currentPage,
  //     //   perPage: perPage
  //     // };
  //   } catch (err) {
  //     console.error('Error retrieving material orders:', err);
  //     throw new Error('Error retrieving material orders');
  //   }
  // }

  static async getPurchaseOrderReport(start_date, end_date, vendor_id, item_id, location_id, project_id, type, req) {
    try {
      const pool = await getConnection(req);

      let query = `
      SELECT 
          (SELECT company_name FROM company_details AS X WHERE X.id = E.company_id) AS company,
          A.order_no AS lpo_no,
          FORMAT(A.order_date, 'MMM''yy') AS lpo_month,  
          FORMAT(A.order_date, 'dd-MMM-yyyy') AS lpo_date,
          C.code AS supplier_code,
          C.name AS supplier_name,
          B.name AS location_name,
          F.item_no,
          G.name AS item_name,
          F.quantity,
          F.unit_price,
          F.total,
          F.remarks,
          A.valid_until as expectedDeliveryDate,
          A.total AS amount,
          D.name AS payment_term_name,
          (SELECT name FROM bp_project AS X WHERE X.id = A.bp_project_id) AS project_name,
          A.narration,
          (SELECT warehouse_name FROM warehouses AS X WHERE X.id = A.location_id) AS warehouse_name, 
          A.status,
          A.id,
          A.mrs_no,
          A.mrs_date,
          F.tax_rate,
          F.tax_amount,
          A.purchase_type 
      FROM 
          purchase_orders AS A 
          LEFT JOIN purchase_orders_items AS F ON A.id = F.order_id
          LEFT JOIN items AS G ON G.id = F.item_id 
          LEFT JOIN location AS B ON A.location_id = B.id
          LEFT JOIN businesspartners AS C ON A.vendor_id = C.id
          LEFT JOIN payment_terms AS D ON A.payment_term_id = D.id
          LEFT JOIN branch AS E ON A.branch_id = E.id
      WHERE 
          A.order_date BETWEEN @start_date AND @end_date
          AND (@vendor_id IS NULL OR A.vendor_id = @vendor_id)
          AND (@item_id IS NULL OR F.item_id = @item_id)
          AND (@location_id IS NULL OR A.location_id = @location_id)
          AND (@project_id IS NULL OR A.bp_project_id = @project_id)
    `;


      if (type !== 'All') {
        query += ` AND (@purchase_type IS NULL OR A.purchase_type = @purchase_type)`;
      }

      let request = pool.request()
        .input("start_date", sql.Date, start_date)
        .input("end_date", sql.Date, end_date);

      if (vendor_id !== 'All') {
        request.input('vendor_id', sql.Int, vendor_id);
      } else {
        query = query.replace('AND (@vendor_id IS NULL OR A.vendor_id = @vendor_id)', '');
      }

      if (item_id !== 'All') {
        request.input('item_id', sql.Int, item_id);
      } else {
        query = query.replace('AND (@item_id IS NULL OR F.item_id = @item_id)', '');
      }

      if (location_id !== 'All') {
        request.input('location_id', sql.Int, location_id);
      } else {
        query = query.replace('AND (@location_id IS NULL OR A.location_id = @location_id)', '');
      }

      if (project_id !== 'All') {
        request.input('project_id', sql.Int, project_id);
      } else {
        query = query.replace('AND (@project_id IS NULL OR A.bp_project_id = @project_id)', '');
      }

      if (type !== 'All') {
        request.input('purchase_type', sql.NVarChar, type);
      } else if (query.includes('@purchase_type')) {

        query = query.replace('AND (@purchase_type IS NULL OR A.purchase_type = @purchase_type)', '');
      }



      const result = await request.query(query);
      return result.recordset;

    } catch (err) {
      console.error('Error retrieving material orders:', err);
      throw new Error('Error retrieving material orders');
    }
  }

  static async getSearchDocumentNo(document_no, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('document_no', sql.NVarChar, document_no)
        .query(`SELECT [id], [vendor_id], [location_id]
            ,[order_no]
            ,[status]
            ,FORMAT(order_date, 'yyyy-MM-dd') as [order_date]
            ,FORMAT(valid_until, 'yyyy-MM-dd') as [valid_until]
             ,FORMAT(posting_date, 'yyyy-MM-dd') as [posting_date]
             ,FORMAT(delivery_date, 'yyyy-MM-dd') as [delivery_date]
            ,[name]
            ,[contact_person_id]
            ,[vendor_ref_no]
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
            ,[freight]
            ,[currency_id]
            ,currency_type
            ,[branch_id]
            ,[narration]
            ,[destination]
            ,[gross_amount]
            ,[terms_condition]
            ,[freight_tax_amount]
            ,[purchase_type]
            ,[total_contract_value]
            ,[total_budget_value]
            ,[total_billed_value]
            ,[total_committed_value]
            ,[total_utilized_value]
            ,[total_balance_budget]
            ,[project_name]
            ,[progress_percent]
             , [mrs_no]
         ,FORMAT(mrs_date, 'yyyy-MM-dd') as  [mrs_date]
         ,exchange_rate
            ,[is_active] FROM ${this.tablename} WHERE order_no = @document_no`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching ${this.tablename}: ${error.message}`);
    }
  }

  static async getByMultipleIds(baseIds, req) {
    try {
      const pool = await getConnection(req);
      const request = await pool.request()
      let query = `SELECT 'Purchase Order' as document_name, A.id as document_id, A.order_no as document_no, A.order_date as document_date, A.total, A.discount_percent, A.tax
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

  static async getPurhcaseOrderByProjectCostcenter(project_id, cost_center_id, req) {
    try {

      const pool = await getConnection(req);


      let query = `SELECT SUM(Expr3) as total_cost 
      FROM vw_purchase_orders 
      WHERE bp_project_id = @project_id 
      AND cost_center_id = @cost_center_id 
      AND status NOT IN ('Pending', 'Cancelled') 
      AND purchase_type = 'Project' `;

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

  static async cancelEntry(id, userId, req) {
    try {
      const pool = await getConnection(req);
      const comment = req.body.comment || '';

      await pool.request()
        .input('id', sql.Int, id)
        .input('updated_by', sql.Int, userId)
        .input('narration', sql.NVarChar, comment)
        .query(`
          UPDATE ${this.tablename}
          SET
            status = 'Cancelled',
            updated_by = @updated_by,
            narration = @narration
          WHERE id = @id
        `);
      await pool.request()
        .input('id', sql.Int, id)
        .query(`
          UPDATE approval_inbox
          SET status = 'Cancelled'
          WHERE document_type='Purchase Orders' and document_id = @id
        `);

      await pool.request()
        .input('id', sql.Int, id)
        .query(`
          UPDATE [approval_inbox_authorizer]
          SET status = 'Cancelled'
          WHERE parent_id = (SELECT id from approval_inbox where document_type='Purchase Orders' and document_id = @id)  
        `);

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


  static async getLPOYearlySummary(year, location_id, warehouse_id, project_id, req) {
    try {

      const pool = await getConnection(req);

      let query = ` select A.name as Location, B.bp_project_id,  D.name as project_name, C.warehouse_name, B.warehouse_id, B.Jan, B.Feb,B.Mar, B.Apr, B.May, B.Jun, B.Jul, B.Aug, B.Sep, B.Oct, B.Nov, B.Dec,B.total AS 'Total Amount'  FROM location AS A LEFT JOIN
            (SELECT 
                X.bp_project_id,
                X.location_id,
				Y.warehouse_id,
                SUM(CASE WHEN MONTH(X.order_date) = 1 THEN X.total ELSE 0 END) AS 'Jan',
                SUM(CASE WHEN MONTH(X.order_date) = 2 THEN  X.total ELSE 0 END) AS 'Feb',
                SUM(CASE WHEN MONTH(X.order_date) = 3 THEN  X.total ELSE 0 END) AS 'Mar',
                SUM(CASE WHEN MONTH(X.order_date) = 4 THEN  X.total ELSE 0 END) AS 'Apr',
                SUM(CASE WHEN MONTH(X.order_date) = 5 THEN  X.total ELSE 0 END) AS 'May',
                SUM(CASE WHEN MONTH(X.order_date) = 6 THEN  X.total ELSE 0 END) AS 'Jun',
                SUM(CASE WHEN MONTH(X.order_date) = 7 THEN  X.total ELSE 0 END) AS 'Jul',
                SUM(CASE WHEN MONTH(X.order_date) = 8 THEN  X.total ELSE 0 END) AS 'Aug',
                SUM(CASE WHEN MONTH(X.order_date) = 9 THEN  X.total ELSE 0 END) AS 'Sep',
                SUM(CASE WHEN MONTH(X.order_date) = 10 THEN  X.total ELSE 0 END) AS 'Oct',
                SUM(CASE WHEN MONTH(X.order_date) = 11 THEN  X.total ELSE 0 END) AS 'Nov',
                SUM(CASE WHEN MONTH(X.order_date) = 12 THEN  X.total ELSE 0 END) AS 'Dec',
                SUM(X.total) AS 'total'
            FROM 
                purchase_orders AS X LEFT JOIN purchase_orders_items AS Y ON X.id = Y.order_id
            WHERE 
                YEAR(X.order_date)=@year
            GROUP BY 
                X.location_id, Y.warehouse_id, X.bp_project_id) AS B
              ON A.id = B.location_id
			  LEFT JOIN warehouses AS C ON B.warehouse_id=C.id
         LEFT JOIN bp_project AS D ON B.bp_project_id =D.id
			  WHERE  (@location_id IS NULL or B.location_id =  @location_id) 
        AND (@warehouse_id IS NULL or B.warehouse_id =  @warehouse_id)  
        AND (@project_id IS NULL or B.bp_project_id =  @project_id)  
            ORDER BY 
                A.id;
            `

      let request = pool.request()
        .input("year", sql.Int, year);
      if (location_id === 'All') {
        request.input('location_id', sql.Int, null);  // Set to NULL to ignore the filter
      } else {
        request.input('location_id', sql.Int, location_id);
      }

      if (warehouse_id === 'All') {
        request.input('warehouse_id', sql.Int, null);  // Set to NULL to ignore the filter
      } else {
        request.input('warehouse_id', sql.Int, warehouse_id);
      }
      if (project_id === 'All') {
        request.input('project_id', sql.Int, null);  // Set to NULL to ignore the filter
      } else {
        request.input('project_id', sql.Int, project_id);
      }

      // Print the constructed query
      // console.log("Constructed Query:", query);

      // console.log("year:", year);
      // console.log("month:", month);
      // Execute the main query to get the paginated result set
      const result = await request.query(query);
      const recordset = result.recordset;

      return recordset;

    } catch (err) {
      console.error('Error retrieving material orders:', err);
      throw new Error('Error retrieving material orders');
    }
  }


  static async getLPOMonthlySummary(year, month, req) {
    try {

      const pool = await getConnection(req);

      let query = `SELECT 
    A.name AS Location, 
    (SELECT X.company_name FROM company_details AS X WHERE X.id = C.company_id) AS branch_id, 
    ROUND(COALESCE(B.total, 0), 3) AS Total_Amount
FROM location AS A
LEFT JOIN (
    SELECT 
        location_id, 
        branch_id, 
        ROUND(COALESCE(SUM(total), 0), 3) AS total
    FROM purchase_orders
    WHERE 
        YEAR(order_date) = @year
        AND MONTH(order_date) = @month
    GROUP BY location_id, branch_id
) AS B ON A.id = B.location_id  
LEFT JOIN branch AS C ON B.branch_id = C.id
ORDER BY A.id;`;

      let request = pool.request()
        .input("year", sql.Int, year)
        .input("month", sql.Int, month);

      // Print the constructed query
      // console.log("Constructed Query:", query);

      // console.log("year:", year);
      // console.log("month:", month);
      // Execute the main query to get the paginated result set
      const result = await request.query(query);
      const recordset = result.recordset;

      return recordset;

    } catch (err) {
      console.error('Error retrieving getLPOMonthlySummary:', err);
      throw new Error('Error retrieving getLPOMonthlySummary');
    }
  }




  static async getLPODailySummary(start_date, end_date, req) {
    try {

      const pool = await getConnection(req);

      let query = `select A.name as Location, (SELECT X.company_name from company_details AS X where X.id = C.company_id) as branch_id, B.total AS 'Total_Amount'  FROM location AS A LEFT JOIN
            (SELECT 
                location_id,
                branch_id,
                SUM(total) AS 'total'
            FROM 
                purchase_orders
            WHERE 
                order_date BETWEEN @start_date AND @end_date
                 
            GROUP BY 
                location_id, branch_id) AS B
              ON A.id = B.location_id  LEFT JOIN branch AS C ON B.branch_id = C.id
            ORDER BY 
                A.id;
            `

      let request = pool.request()
        .input("start_date", sql.Date, start_date)
        .input("end_date", sql.Date, end_date);

      // Print the constructed query
      // console.log("Constructed Query:", query);

      // console.log("year:", year);
      // console.log("month:", month);
      // Execute the main query to get the paginated result set
      const result = await request.query(query);
      const recordset = result.recordset;

      return recordset;

    } catch (err) {
      console.error('Error retrieving getLPODailySummary:', err);
      throw new Error('Error retrieving getLPODailySummary');
    }
  }


  static async getLPODetails(start_date, end_date, vendor_id, location_id, project_id, req) {
    try {

      const pool = await getConnection(req);

      let query = `
            SELECT 
                (SELECT company_name FROM company_details AS X WHERE X.id=E.company_id) as company,
                A.order_no as lpo_no,
                FORMAT(A.order_date, 'MMM\`yy') as lpo_month,
                FORMAT(A.order_date, 'dd-MMM-yyyy') as lpo_date,
                C.code as supplier_code,
                C.name as supplier_name,
                B.name as location_name,
                A.remarks,
                A.gross_amount,
                A.tax,
                A.total as amount,
                D.name as payment_term_name,
                (SELECT name FROM bp_project AS X WHERE X.id = A.bp_project_id)  AS project_name,
                A.narration,
                A.id,
                A.mrs_no,
                A.mrs_date

            FROM 
                purchase_orders AS A 
                LEFT JOIN location AS B
                ON A.location_id = B.id
                LEFT JOIN businesspartners AS C
                ON A.vendor_id = C.id
                LEFT JOIN payment_terms AS D
                ON A.payment_term_id = D.id
                LEFT JOIN branch AS E ON A.branch_id = E.id
            WHERE 
                A.order_date BETWEEN @start_date AND @end_date
                AND (@vendor_id IS NULL OR A.vendor_id = @vendor_id)
                AND (@location_id IS NULL OR A.location_id = @location_id)
                AND (@project_id IS NULL OR A.bp_project_id = @project_id)
             ;
            `

      let request = pool.request()
        .input("start_date", sql.Date, start_date)
        .input("end_date", sql.Date, end_date);
      if (vendor_id === 'All') {
        request.input('vendor_id', sql.Int, null);  // Set to NULL to ignore the filter
      } else {
        request.input('vendor_id', sql.Int, vendor_id);
      }

      if (location_id === 'All') {
        request.input('location_id', sql.Int, null);  // Set to NULL to ignore the filter
      } else {
        request.input('location_id', sql.Int, location_id);
      }

      if (project_id === 'All') {
        request.input('project_id', sql.Int, null);  // Set to NULL to ignore the filter
      } else {
        request.input('project_id', sql.Int, project_id);
      }

      // Print the constructed query
      // console.log("Constructed Query:", query);

      // console.log("year:", year);
      // console.log("month:", month);
      // Execute the main query to get the paginated result set
      const result = await request.query(query);
      const recordset = result.recordset;

      return recordset;

    } catch (err) {
      console.error('Error retrieving getLPODetails:', err);
      throw new Error('Error retrieving getLPODetails');
    }
  }

  static async getHistory(id, req) {
    try {
      const pool = await getConnection(req);

      let query = `
        SELECT
          'Purchase Order'     AS doc_type,
          A.id                 AS doc_id,
          A.order_no           AS doc_no,
          A.order_date         AS document_date,
          PI.warehouse_id      AS warehouse_id,
          W.warehouse_name     AS warehouse_name,
          C.name               AS party_name,
          PI.quantity          AS qty_in,
          NULL                 AS qty_out,
          PI.unit_price        AS rate,
          A.status             AS status,
          PI.remarks           AS remarks
        FROM purchase_orders_items AS PI
        INNER JOIN purchase_orders AS A ON A.id = PI.order_id
        LEFT JOIN businesspartners AS C ON C.id = A.vendor_id
        LEFT JOIN warehouses AS W ON W.id = PI.warehouse_id
        WHERE PI.item_id = @id
          AND (PI.is_deleted = 0 OR PI.is_deleted IS NULL)
        ORDER BY A.order_date ASC, A.id ASC
      `;

      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(query);

      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching purchase order history: ${error.message}`);
    }
  }

  static async getMaterialPendingReport(item_id, supplier_id, start_date, end_date, req) {
    try {

      const pool = await getConnection(req);

      let query = `
              SELECT 
    (SELECT name FROM items WHERE id = A.item_id) AS item_name, 
    A.item_no, 
    A.name AS supplier_name, 
    A.order_no AS po_no, 
    A.order_date AS po_date,   
    A.parent_id, 
    A.status, 
    A.quantity AS po_qty,
    A.id,
    -- Calculate received_qty using subquery
    (SELECT COALESCE(SUM(quantity), 0) 
     FROM purchase_receipt_items 
     WHERE base_type = 'Orders' 
     AND base_id = A.parent_id 
     AND item_id = A.item_id) AS received_qty,
    -- Calculate balance_qty
    A.quantity - 
    (SELECT COALESCE(SUM(quantity), 0) 
     FROM purchase_receipt_items 
     WHERE base_type = 'Orders' 
     AND base_id = A.parent_id 
     AND item_id = A.item_id) AS balance_qty
FROM vw_purchase_orders AS A
WHERE A.status NOT IN ('Cancelled', 'Rejected', 'Pending') 
AND A.order_date BETWEEN @start_date AND @end_date
AND ( @item_id IS NULL OR A.item_id = @item_id  ) AND ( @vendor_id IS NULL OR A.vendor_id = @vendor_id )  ;
            `

      let request = pool.request()
        .input("start_date", sql.Date, start_date)
        .input("end_date", sql.Date, end_date)

      if (item_id === 'All') {
        request.input('item_id', sql.Int, null);  // Set to NULL to ignore the filter
      } else {
        request.input('item_id', sql.Int, item_id);
      }

      if (supplier_id === 'All') {
        request.input('vendor_id', sql.Int, null);  // Set to NULL to ignore the filter
      } else {
        request.input('vendor_id', sql.Int, supplier_id);
      }
      // Print the constructed query
      // console.log("Constructed Query:", query);

      // console.log("year:", year);
      // console.log("month:", month);
      // Execute the main query to get the paginated result set
      const result = await request.query(query);
      const recordset = result.recordset;

      return recordset;

    } catch (err) {
      console.error('Error retrieving getLPODailySummary:', err);
      throw new Error('Error retrieving getLPODailySummary');
    }
  }


  static async getPOReturnReport(start_date, end_date, vendor_id, item_id, location_id, project_id, req) {
    try {
      const pool = await getConnection(req);

      let query = `WITH LatestData AS (
    (SELECT 
        'po' AS type,
        (SELECT company_name FROM company_details AS X WHERE X.id = E.company_id) AS company,
        A.order_no AS lpo_no,
        FORMAT(A.order_date, 'MMM''yy') AS lpo_month,  
        FORMAT(A.order_date, 'dd-MMM-yyyy') AS lpo_date,
        C.code AS supplier_code,
        C.name AS supplier_name,
        B.name AS location_name,
        F.item_no,
        G.name AS item_name,
        F.quantity,
        F.unit_price,
        F.total,
        F.remarks,
        F.tax_rate,          -- Added column
        F.tax_amount,        -- Added column
        A.valid_until AS expectedDeliveryDate,
        A.total AS amount,
        D.name AS payment_term_name,
        (SELECT name FROM bp_project AS X WHERE X.id = A.bp_project_id) AS project_name,
        A.narration,
        (SELECT warehouse_name FROM warehouses AS X WHERE X.id = A.location_id) AS warehouse_name, 
        A.status,
        A.id,
        A.created_at,        -- Fixed: Added comma here
        A.mrs_no,
        A.mrs_date
    FROM 
        purchase_orders AS A 
        LEFT JOIN purchase_orders_items AS F ON A.id = F.order_id
        LEFT JOIN items AS G ON G.id = F.item_id 
        LEFT JOIN location AS B ON A.location_id = B.id
        LEFT JOIN businesspartners AS C ON A.vendor_id = C.id
        LEFT JOIN payment_terms AS D ON A.payment_term_id = D.id
        LEFT JOIN branch AS E ON A.branch_id = E.id
    WHERE 
        A.order_date BETWEEN @start_date AND @end_date
        AND (@vendor_id IS NULL OR A.vendor_id = @vendor_id)
        AND (@item_id IS NULL OR F.item_id = @item_id)
        AND (@location_id IS NULL OR A.location_id = @location_id)
        AND (@project_id IS NULL OR A.bp_project_id = @project_id))
    
    UNION ALL
    
    (SELECT 
        'pr' AS type,
        (SELECT company_name FROM company_details AS X WHERE X.id = E.company_id) AS company,
        CAST(A.return_no AS NVARCHAR(50)) AS lpo_no,
        FORMAT(A.return_date, 'MMM''yy') AS lpo_month,  
        FORMAT(A.return_date, 'dd-MMM-yyyy') AS lpo_date,
        C.code AS supplier_code,
        C.name AS supplier_name,
        '' AS location_name,  -- Empty since no location in returns
        F.item_no,
        G.name AS item_name,
        (F.quantity * -1) AS quantity,
        F.unit_price,
        (F.total * -1) AS total,
        F.remarks,
        F.tax_rate,          -- Added column
        F.tax_amount,        -- Added column
        A.posting_date AS expectedDeliveryDate,
        A.total AS amount,
        D.name AS payment_term_name,
        (SELECT name FROM bp_project AS X WHERE X.id = A.bp_project_id) AS project_name,
        A.narration,
        (SELECT warehouse_name FROM warehouses AS X WHERE X.id = F.warehouse_id) AS warehouse_name, 
        A.status,
        A.id,
        A.created_at,        -- Fixed: Added comma
        NULL AS mrs_no,      -- Placeholder (not in returns)
        NULL AS mrs_date     -- Placeholder (not in returns)
    FROM 
        purchase_return AS A 
        LEFT JOIN purchase_return_items AS F ON A.id = F.return_id
        LEFT JOIN items AS G ON G.id = F.item_id 
        LEFT JOIN businesspartners AS C ON A.vendor_id = C.id
        LEFT JOIN payment_terms AS D ON A.payment_term_id = D.id
        LEFT JOIN branch AS E ON A.branch_id = E.id
    WHERE 
        A.return_date BETWEEN @start_date AND @end_date
        AND (@vendor_id IS NULL OR A.vendor_id = @vendor_id)
        AND (@item_id IS NULL OR F.item_id = @item_id)
        AND (@project_id IS NULL OR A.bp_project_id = @project_id))
)
SELECT * FROM LatestData ORDER BY created_at`;
      let request = pool.request()
        .input("start_date", sql.Date, start_date)
        .input("end_date", sql.Date, end_date);

      if (vendor_id !== 'All') {
        request.input('vendor_id', sql.Int, vendor_id);
      } else {
        //query = query.replace('AND (@vendor_id IS NULL OR A.vendor_id = @vendor_id)', ''); // Remove the filter
        request.input('vendor_id', sql.Int, null);
      }

      if (item_id !== 'All') {
        request.input('item_id', sql.Int, item_id);
      } else {
        //query = query.replace('AND (@item_id IS NULL OR F.item_id = @item_id)', ''); // Remove the filter
        request.input('item_id', sql.Int, null);
      }

      if (location_id !== 'All') {
        request.input('location_id', sql.Int, location_id);
      } else {
        // query = query.replace('AND (@location_id IS NULL OR A.location_id = @location_id)', ''); // Remove the filter
        request.input('location_id', sql.Int, null);
      }

      if (project_id !== 'All') {
        request.input('project_id', sql.Int, project_id);
      } else {
        //query = query.replace('AND (@project_id IS NULL OR A.bp_project_id = @project_id)', ''); // Remove the filter
        request.input('project_id', sql.Int, null);
      }

      // console.log("Executing Query:", query);

      const result = await request.query(query);
      return result.recordset;


    } catch (err) {
      console.error('Error retrieving material orders:', err);
      throw new Error('Error retrieving material orders');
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
                      order_no as document_no,
                      ROW_NUMBER() OVER (ORDER BY id) AS row_num
                  FROM ${this.tablename} 
              ),
              first_invoice AS (
                  SELECT TOP 1 
                      id AS first_id,
                      order_no AS first_document_no
                  FROM ${this.tablename}
                  ORDER BY id ASC
              ),
              last_invoice AS (
                  SELECT TOP 1 
                      id AS last_id,
                      order_no AS last_document_no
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
                  WHERE document_id = 46 ORDER BY id DESC
                  UNION ALL
                  SELECT TOP 1 CAST((document_no +1) AS nvarchar) as document_no FROM ranked_invoices WHERE NOT EXISTS (
                        SELECT 1 FROM document_numbering WHERE document_id = 46 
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

  static async getPurchaseInvoiceReport(dataFilter, req) {
  try {
    console.log("dataFilter:", dataFilter);
    const pool = await getConnection(req);
    const sql = require('mssql');

    let query = `
      SELECT 
        pi.invoice_no        AS order_no,
        pi.invoice_no        AS invoice_number,
        pi.invoice_date      AS order_date,
        pi.status            AS order_status,
        pi.purchase_type     AS sales_type,
        pi.project_name      AS project_name,
        pi.due_date          AS due_date,
        pi.is_active         AS is_active,
        pii.item_no          AS item_no,
        i.name               AS item_name,
        m.name               AS brand,
        bp.code              AS vendor_code,
        bp.name              AS vendor_name,
        cd.company_name      AS company_name,
        CAST(pii.quantity    AS DECIMAL(18,2)) AS quantity,
        CAST(pii.unit_price  AS DECIMAL(18,2)) AS unit_price,
        CAST(pii.tax_rate    AS DECIMAL(18,2)) AS tax_rate,
        CAST(pii.tax_amount  AS DECIMAL(18,2)) AS tax_amount,
        CAST((pii.quantity * pii.unit_price) AS DECIMAL(18,2)) AS taxable_amount,
        CAST(pii.total       AS DECIMAL(18,2)) AS line_total,
        bd.name              AS branch_name,
        (e.first_name + ' ' + e.last_name) AS sales_employee_name,
        w.warehouse_name     AS warehouse_name,
        pi.id                AS invoice_id,
        pii.id                AS item_row_id
      FROM purchase_invoice pi
      INNER JOIN purchase_invoice_items pii ON pi.id = pii.invoice_id
      LEFT JOIN items i ON pii.item_no = i.item_no
      LEFT JOIN manufacturers m ON i.manufacturer_id = m.id
      LEFT JOIN businesspartners bp ON pi.vendor_id = bp.id
      LEFT JOIN branch b ON pi.branch_id = b.id
      LEFT JOIN branch_details bd ON pi.branch_id = bd.id
      LEFT JOIN company_details cd ON b.company_id = cd.id
      LEFT JOIN employee e ON pi.sales_emp_id = e.id
      LEFT JOIN warehouses w ON pii.warehouse_id = w.id
      WHERE pi.invoice_date >= @startDate
        AND pi.invoice_date <= @endDate
        AND (pi.is_active = 1 OR pi.is_active IS NULL)
    `;

    let request = pool.request();

    if (dataFilter.item_no) {
      query += ` AND pii.item_no = @item_no`;
      request.input("item_no", sql.NVarChar, dataFilter.item_no);
    }

    if (dataFilter.vendor_id) {
      query += ` AND pi.vendor_id = @vendor_id`;
      request.input("vendor_id", sql.Int, dataFilter.vendor_id);
    }

    if (dataFilter.company_id) {
      query += ` AND pi.id IN (
        SELECT p.id FROM purchase_invoice p
        INNER JOIN branch bb ON p.branch_id = bb.id
        WHERE bb.company_id = @company_id
      )`;
      request.input("company_id", sql.Int, dataFilter.company_id);
    }

    request
      .input("startDate", sql.Date, dataFilter.startDate)
      .input("endDate", sql.Date, dataFilter.endDate);

    query += ` ORDER BY pi.invoice_date DESC, pi.id DESC, pii.id ASC`;

    const result = await request.query(query);
    return result.recordset;

  } catch (err) {
    console.error('Error retrieving purchase invoices:', err);
    console.error('Full error object:', err);
    console.error('Original error:', err.originalError);
    throw new Error('Error retrieving purchase invoices: ' + err.message);
  }
}
  
  static async getPurchaseInvoiceDetailedReport(dataFilter, req) {
    try {
      console.log("getPurchaseInvoiceDetailedReport dataFilter:", dataFilter);
      const pool = await getConnection(req);
      const sql = require('mssql');

      let query = `
        SELECT 
          pi.invoice_no        AS order_no,
          pi.invoice_no        AS invoice_number,
          pi.invoice_date      AS order_date,
          pi.status            AS order_status,
          pi.purchase_type     AS sales_type,
          pi.project_name      AS project_name,
          pi.due_date          AS due_date,
          pi.is_active         AS is_active,
          pii.item_no          AS item_no,
          i.name               AS item_name,
          m.name               AS brand,
          bp.code              AS vendor_code,
          bp.name              AS vendor_name,
          cd.company_name      AS company_name,
          CAST(pii.quantity    AS DECIMAL(18,2)) AS quantity,
          CAST(pii.unit_price  AS DECIMAL(18,2)) AS unit_price,
          CAST(pii.tax_rate    AS DECIMAL(18,2)) AS tax_rate,
          CAST(pii.tax_amount  AS DECIMAL(18,2)) AS tax_amount,
          CAST((pii.quantity * pii.unit_price) AS DECIMAL(18,2)) AS taxable_amount,
          CAST(pii.total       AS DECIMAL(18,2)) AS line_total,
          bd.name              AS branch_name,
          (e.first_name + ' ' + e.last_name) AS sales_employee_name,
          w.warehouse_name     AS warehouse_name,
          pi.id                AS invoice_id,
          pii.id               AS item_row_id
        FROM purchase_invoice pi
        INNER JOIN purchase_invoice_items pii ON pi.id = pii.invoice_id
        LEFT JOIN items i ON pii.item_no = i.item_no
        LEFT JOIN manufacturers m ON i.manufacturer_id = m.id
        LEFT JOIN businesspartners bp ON pi.vendor_id = bp.id
        LEFT JOIN branch b ON pi.branch_id = b.id
        LEFT JOIN branch_details bd ON pi.branch_id = bd.id
        LEFT JOIN company_details cd ON b.company_id = cd.id
        LEFT JOIN employee e ON pi.sales_emp_id = e.id
        LEFT JOIN warehouses w ON pii.warehouse_id = w.id
        WHERE pi.invoice_date >= @startDate
          AND pi.invoice_date <= @endDate
          AND (pi.is_active = 1 OR pi.is_active IS NULL)
      `;

      let request = pool.request();

      if (dataFilter.item_no) {
        query += ` AND pii.item_no = @item_no`;
        request.input("item_no", sql.NVarChar, dataFilter.item_no);
      }

      if (dataFilter.vendor_id) {
        query += ` AND pi.vendor_id = @vendor_id`;
        request.input("vendor_id", sql.Int, dataFilter.vendor_id);
      }

      if (dataFilter.company_id) {
        query += ` AND pi.id IN (
          SELECT p.id FROM purchase_invoice p
          INNER JOIN branch bb ON p.branch_id = bb.id
          WHERE bb.company_id = @company_id
        )`;
        request.input("company_id", sql.Int, dataFilter.company_id);
      }

      if (dataFilter.branch_id && dataFilter.branch_id !== 'All' && dataFilter.branch_id !== '') {
        query += ` AND pi.branch_id = @branch_id`;
        request.input("branch_id", sql.Int, dataFilter.branch_id);
      }

      if (dataFilter.status && dataFilter.status !== 'All' && dataFilter.status !== '') {
        query += ` AND pi.status = @status`;
        request.input("status", sql.NVarChar, dataFilter.status);
      }

      request
        .input("startDate", sql.Date, dataFilter.startDate)
        .input("endDate", sql.Date, dataFilter.endDate);

      query += ` ORDER BY pi.invoice_date DESC, pi.id DESC, pii.id ASC`;

      const result = await request.query(query);
      return result.recordset;

    } catch (err) {
      console.error('Error retrieving purchase invoice detailed report:', err);
      console.error('Full error object:', err);
      console.error('Original error:', err.originalError);
      throw new Error('Error retrieving purchase invoice detailed report: ' + err.message);
    }
  }
  

  static async getCostcenterValueByProject(project_id, cost_center_id, req) {
    try {

      const pool = await getConnection(req);

      let query = `
   SELECT 
    A.id as document_id, 
    A.order_no, 
    A.order_date, 
    A.vendor_id, 
    A.bp_project_id, 
    A.cost_center_id, 
    SUM(A.Expr3) as cost_center_value, 
    B.code as supplier_code, 
    B.name AS supplier_name,
    C.cost_center as cost_center_code, 
    C.name as cost_center_name, 
    D.code as project_code, 
    D.name as project_name
FROM vw_purchase_orders AS A 
LEFT JOIN businesspartners AS B ON A.vendor_id = B.id
LEFT JOIN cost_center AS C ON A.cost_center_id = C.id
LEFT JOIN bp_project AS D ON A.bp_project_id = D.id
WHERE A.bp_project_id = @project_id 
AND A.cost_center_id = @cost_center_id 
AND A.purchase_type = 'Project' AND A.status  NOT IN ('Pending', 'Cancelled')
GROUP BY 
    A.id, 
    A.order_no, 
    A.order_date, 
    A.vendor_id, 
    A.bp_project_id, 
    A.cost_center_id, 
    B.code,
    B.name,
    C.cost_center, 
    C.name,         
    D.code, 
    D.name
            `

      let request = pool.request()
        .input("project_id", sql.Int, project_id)
        .input("cost_center_id", sql.Int, cost_center_id);

      // Print the constructed query
      // console.log("Constructed Query:", query);

      // console.log("year:", year);
      // console.log("month:", month);
      // Execute the main query to get the paginated result set
      const result = await request.query(query);
      const recordset = result.recordset;

      return recordset;

    } catch (err) {
      console.error('Error retrieving getLPODailySummary:', err);
      throw new Error('Error retrieving getLPODailySummary');
    }
  }
}


function printQueryWithParams(query, params) {
  let formattedQuery = query;

  for (const [key, value] of Object.entries(params)) {
    // Handle different data types
    let formattedValue = value;
    if (value === null || value === undefined) {
      formattedValue = 'NULL';
    } else if (typeof value === 'string') {
      formattedValue = `'${value.replace(/'/g, "''")}'`; // Escape single quotes
    } else if (typeof value === 'number') {
      formattedValue = value.toString();
    } else if (value instanceof Date) {
      formattedValue = `'${value.toISOString()}'`;
    } else if (typeof value === 'boolean') {
      formattedValue = value ? '1' : '0';
    }

    formattedQuery = formattedQuery.replace(new RegExp(`@${key}\\b`, 'g'), formattedValue);
  }

  return formattedQuery;
}


module.exports = PurchaseOrder;
