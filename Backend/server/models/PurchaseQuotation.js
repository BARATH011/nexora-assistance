const getConnection = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');

class PurchaseQuotation {
  static tablename = 'purchase_quotation';
  static async create(data, req, transaction) {
    try {
      const pool = await getConnection(req);
      let request = transaction ? new sql.Request(transaction) : pool.request();
      const result = await request
        .input('vendor_id', sql.Int, data.vendor_id)
        .input('quotation_no', sql.NVarChar, data.quotation_no)
        .input('status', sql.NVarChar, data.status)
        .input('quotation_date', sql.Date, data.quotation_date)
        .input('valid_until', sql.Date, data.valid_until)
        .input('document_date', sql.Date, data.document_date)
        .input('posting_date', sql.Date, data.posting_date)
        .input('due_date', sql.Date, data.due_date)
        .input('location_id', sql.Int, data.location_id)
        .input('name', sql.NVarChar, data.name)
        .input('contact_person_id', sql.Int, data.contact_person_id || null)
        .input('vendor_ref_no', sql.NVarChar, data.vendor_ref_no || null)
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
        .input('freight', sql.Float, data.freight || null)
        .input('currency_id', sql.Int, data.currency_id)
        .input('currency_type', sql.NVarChar, data.currency_type || null)
        .input('branch_id', sql.Int, data.branch_id || null)
        .input('gross_amount', sql.Float, data.gross_amount || null)
        .input('freight_tax_amount', sql.Float, data.freight_tax_amount || null)
        .input('narration', sql.NVarChar, data.narration || null)
        .input('mrs_no', sql.NVarChar, data.mrs_no || null)
        .input('mrs_date', sql.Date, data.mrs_date || null)
        .input('delivery_date', sql.Date, data.delivery_date || null)
        //.input('is_active', sql.TinyInt, data.is_active)
        .input('created_by', sql.Int, data.created_by)
        .input('delivery_period', sql.Int, parseInt(data.delivery_period) || 0)
        .input('inco_terms', sql.NVarChar, data.inco_terms || null)
        .input('purchase_type', sql.NVarChar, data.purchase_type || null)
        .input('exchange_rate', sql.Float, data.exchange_rate || null)
        // .input('created_at', sql.DateTime, new Date())
        .query(`INSERT INTO purchase_quotation (
          vendor_id, quotation_no, status, quotation_date, valid_until, name, contact_person_id, vendor_ref_no,
          payment_term_id, bp_project_id, sales_emp_id, owner_id, sub_total, discount_percent,
          discount, tax, round_off, total, remarks, created_by, document_date, location_id, freight, currency_id, branch_id,
           gross_amount, freight_tax_amount, posting_date, due_date,mrs_no,mrs_date, delivery_period, currency_type,delivery_date,
           inco_terms,purchase_type, exchange_rate
        ) VALUES (
          @vendor_id, @quotation_no, @status, @quotation_date, @valid_until, @name, @contact_person_id, @vendor_ref_no,
          @payment_term_id, @bp_project_id, @sales_emp_id, @owner_id, @sub_total, @discount_percent,
          @discount, @tax, @round_off, @total, @remarks,   @created_by, @document_date, @location_id, @freight, @currency_id, @branch_id,
           @gross_amount, @freight_tax_amount, @posting_date, @due_date,@mrs_no,@mrs_date, @delivery_period, @currency_type,@delivery_date,
           @inco_terms,@purchase_type, @exchange_rate
        ); SELECT SCOPE_IDENTITY() AS id`);
      return result.recordset[0].id;
    } catch (error) {
      throw new Error(`Error creating purchase quotation: ${error.message}`);
    }
  }

  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query('SELECT * FROM purchase_quotation');
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching purchase enquiries: ${error.message}`);
    }
  }

  static async getByCustomerId(vendor_id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('vendor_id', sql.Int, vendor_id)
        .query(`SELECT * FROM purchase_quotation where vendor_id=@vendor_id and status ='Open'`);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching purchase_quotation: ${error.message}`);
    }
  }

  static async getByBaseId(base_type, base_id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('base_type', sql.NVarChar, base_type)
        .input('base_id', sql.Int, base_id)
        // .query(`SELECT * FROM purchase_quotation WHERE id IN (SELECT quotation_id FROM purchase_quotation_items where base_type=@base_type and base_id=@base_id)`);
        //     .query(`SELECT A.*, CASE 
        //     WHEN A.unit_price = (
        //         SELECT MIN(A2.unit_price)
        //         FROM purchase_quotation_items AS A2
        //         WHERE A2.item_id = A.item_id
        //           AND A2.base_type = A.base_type
        //           AND A2.base_id = A.base_id
        //     ) THEN 'Yes'
        //     ELSE 'No'
        // END AS is_lowest_price FROM purchase_quotation_items AS A 
        // LEFT JOIN purchase_quotation AS B ON A.quotation_id=B.id  
        // WHERE A.base_type=@base_type and A.base_id=@base_id AND B.status ='Open' AND unit_price !=''`);
        .query(`SELECT 
              e.id,
              e.enquiry_id,
                e.item_id,
                e.item_no,
                it.name as item_name,
                e.quantity AS enquiry_quantity,
              e.uom_code AS enquiry_uom,
                ug.name as uom_name,
                        s.supplier_id,  bp.name, 
                        q.quotation_id, 
                        q.quantity, 
                    q.uom_code, 
                        q.unit_price, 
                          q.total,
                           CASE 
             WHEN q.unit_price = (
                 SELECT MIN(A2.unit_price)
                 FROM purchase_quotation_items AS A2
                 WHERE A2.item_id = q.item_id
                   AND A2.base_type = q.base_type
                   AND A2.base_id = q.base_id
           ) THEN 'Yes'
             ELSE 'No'
         END AS is_lowest_price,
          pq.gross_amount,
		 pq.tax as tax_amount,
		 pq.total as grand_total
                  
            FROM 
                purchase_enquiry_items e
            JOIN 
                purchase_enquiry_suppliers s ON e.enquiry_id = s.enquiry_id
            JOIN 
                businesspartners bp ON s.supplier_id = bp.id
            LEFT JOIN 
                purchase_quotation_items q ON e.item_id = q.item_id 
                AND q.base_id = e.enquiry_id 
                AND q.base_type = 'enquiry'
            LEFT JOIN 
                purchase_quotation pq ON q.quotation_id = pq.id 
                AND pq.vendor_id = s.supplier_id
              LEFT JOIN 
                    items it ON e.item_id = it.id
                      LEFT JOIN 
                    uom_groups ug ON e.uom_code = ug.id
            WHERE 
                e.enquiry_id = @base_id
                AND pq.status = 'Open'
                AND q.unit_price <> 0
            
            ORDER BY 
    e.item_id, s.supplier_id;`);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching purchase_quotation: ${error.message}`);
    }
  }

  static async getLastItem(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()

        .query('SELECT quotation_no FROM purchase_quotation   ORDER BY id DESC');
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching purchase quotation: ${error.message}`);
    }
  }
  //   static async getById(id, req) {
  //     try {
  //       const pool = await getConnection(req);
  //       const result = await pool.request()
  //         .input('id', sql.Int, parseInt(id))
  //         .query(`SELECT [id], [vendor_id]
  //         ,[quotation_no]
  //         ,[status]
  //         ,FORMAT(quotation_date, 'yyyy-MM-dd') as [quotation_date]
  //         ,FORMAT(valid_until, 'yyyy-MM-dd') as [valid_until]
  //         ,FORMAT(document_date, 'yyyy-MM-dd') as [document_date]
  //          ,FORMAT(posting_date, 'yyyy-MM-dd') as [posting_date]
  //          ,FORMAT(due_date, 'yyyy-MM-dd') as [due_date]
  //          ,FORMAT(delivery_date, 'yyyy-MM-dd') as [delivery_date]
  //         ,[location_id],[inco_terms]
  //         ,[name]
  //         ,[purchase_type]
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
  //         ,[freight]
  //         ,[remarks]
  //         ,[currency_id]
  //         ,currency_type
  //         ,[branch_id]
  //         ,[narration] 
  //         , [mrs_no], [delivery_period]
  //         ,FORMAT(mrs_date, 'yyyy-MM-dd') as  [mrs_date]
  //         ,gross_amount, freight_tax_amount
  //         ,[is_active], C.name AS payment_term_name,
  //        D.branch_name AS branch_name FROM purchase_quotation LEFT JOIN branch AS D ON D.id = A.branch_id
  // LEFT JOIN payment_terms AS C ON C.id = A.payment_term_id WHERE id = @id`);
  //       return result.recordset[0];
  //     } catch (error) {
  //       throw new Error(`Error fetching purchase quotation: ${error.message}`);
  //     }
  //   }

  static async getById(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, parseInt(id))
        .query(`SELECT 
        A.[id], 
        A.[vendor_id],
        A.[quotation_no],
        A.[status],
        FORMAT(A.quotation_date, 'yyyy-MM-dd') as [quotation_date],
        FORMAT(A.valid_until, 'yyyy-MM-dd') as [valid_until],
        FORMAT(A.document_date, 'yyyy-MM-dd') as [document_date],
        FORMAT(A.posting_date, 'yyyy-MM-dd') as [posting_date],
        FORMAT(A.due_date, 'yyyy-MM-dd') as [due_date],
        FORMAT(A.delivery_date, 'yyyy-MM-dd') as [delivery_date],
        A.[location_id],
        A.[inco_terms],
        A.[name],
        A.[purchase_type],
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
        A.[remarks],
        A.[currency_id],
        A.currency_type,
        A.exchange_rate,
        A.[branch_id],
        A.[narration],
        A.[mrs_no], 
        A.[delivery_period],
        FORMAT(A.mrs_date, 'yyyy-MM-dd') as [mrs_date],
        A.gross_amount, 
        A.freight_tax_amount,
        A.[is_active], 
        C.name AS payment_term_name,
        D.branch_name AS branch_name 
        FROM purchase_quotation AS A
        LEFT JOIN payment_terms AS C ON C.id = A.payment_term_id
        LEFT JOIN branch AS D ON D.id = A.branch_id
        WHERE A.id = @id`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching purchase quotation: ${error.message}`);
    }
  }

  static async update(id, data, req, transaction) {
    try {
      // console.log("data.exchange_rate:",data.exchange_rate)
      const pool = await getConnection(req);
      let query = `UPDATE purchase_quotation SET
          vendor_id = @vendor_id, quotation_no = @quotation_no, status = @status, quotation_date = @quotation_date,
          valid_until = @valid_until, name = @name, contact_person_id = @contact_person_id, vendor_ref_no=@vendor_ref_no,
          payment_term_id = @payment_term_id, bp_project_id = @bp_project_id, sales_emp_id = @sales_emp_id,
          owner_id = @owner_id, sub_total = @sub_total, discount_percent = @discount_percent, discount = @discount,
          tax = @tax, round_off=@round_off, total = @total, remarks = @remarks, is_active = @is_active, document_date=@document_date, location_id=@location_id,
          updated_by = @updated_by , freight=@freight, currency_id = @currency_id, branch_id=@branch_id,  
          gross_amount = @gross_amount, freight_tax_amount =@freight_tax_amount, 
          narration=@narration, posting_date = @posting_date, due_date = @due_date,
          mrs_no = @mrs_no,mrs_date = @mrs_date , delivery_period = @delivery_period, currency_type = @currency_type,delivery_date=@delivery_date, inco_terms = @inco_terms, purchase_type=@purchase_type,
          exchange_rate = @exchange_rate
        WHERE id = @id`;
      let request = transaction ? new sql.Request(transaction) : pool.request();
      await request
        .input('id', sql.Int, id)
        .input('vendor_id', sql.Int, data.vendor_id)
        .input('quotation_no', sql.NVarChar, data.quotation_no)
        .input('status', sql.NVarChar, data.status)
        .input('quotation_date', sql.Date, data.document_date)
        .input('valid_until', sql.Date, data.valid_until)
        .input('document_date', sql.Date, data.document_date)
        .input('posting_date', sql.Date, data.posting_date)
        .input('due_date', sql.Date, data.due_date)
        .input('location_id', sql.Int, data.location_id)
        .input('name', sql.NVarChar, data.name)
        .input('contact_person_id', sql.Int, data.contact_person_id || null)
        .input('vendor_ref_no', sql.NVarChar, data.vendor_ref_no || null)
        .input('payment_term_id', sql.Int, data.payment_term_id || null)
        .input('bp_project_id', sql.Int, data.bp_project_id || null)
        .input('sales_emp_id', sql.Int, data.sales_emp_id || null)
        .input('owner_id', sql.Int, data.owner_id || null)
        .input('sub_total', sql.Float, data.sub_total || null)
        .input('discount_percent', sql.Float, data.discount_percent || null)
        .input('discount', sql.Float, data.discount || null)
        .input('tax', sql.Float, data.tax || null)
        .input('round_off', sql.Float, data.round_off || 0.0)
        .input('total', sql.Float, data.total)
        .input('remarks', sql.Text, data.remarks)
        .input('is_active', sql.TinyInt, data.is_active)
        .input('updated_by', sql.Int, data.updated_by)
        .input('freight', sql.Float, data.freight)
        .input('currency_id', sql.Int, data.currency_id)
        .input('currency_type', sql.NVarChar, data.currency_type || null)
        .input('branch_id', sql.Int, data.branch_id || null)
        .input('gross_amount', sql.Float, data.gross_amount || null)
        .input('freight_tax_amount', sql.Float, data.freight_tax_amount || null)
        .input('narration', sql.NVarChar, data.narration || null)
        .input('mrs_no', sql.NVarChar, data.mrs_no || null)
        .input('mrs_date', sql.Date, data.mrs_date || null)
        .input('delivery_date', sql.Date, data.delivery_date || null)
        .input('delivery_period', sql.Int, parseInt(data.delivery_period) || 0)
        .input('inco_terms', sql.NVarChar, data.inco_terms || null)
        .input('purchase_type', sql.NVarChar, data.purchase_type || null)
        .input('exchange_rate', sql.Float, data.exchange_rate || null)
        .query(query);


      //         const params = {
      //   vendor_id: data.vendor_id,
      //   quotation_no: data.quotation_no,
      //   status: data.status,
      //   // ... all other parameters
      //   id: data.id,
      //   exchange_rate: data.exchange_rate
      // };


      // console.log("Query with values:", printQueryWithParams(query, params));
      // console.log("data.exchange_rate:", data.exchange_rate);
      //          console.log("data.exchange_rate:",data.exchange_rate)
    } catch (error) {
      throw new Error(`Error updating purchase quotation: ${error.message}`);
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
        .query('DELETE FROM purchase_quotation WHERE id = @id');
    } catch (error) {
      throw new Error(`Error deleting purchase quotation: ${error.message}`);
    }
  }

  static async getAllSearch(dataFilter, req) {
    try {
      // console.log("dataFilter:", dataFilter);
      const pool = await getConnection(req);
      let query = `SELECT * FROM ${this.tablename} WHERE (document_date BETWEEN @startDate AND @endDate)`;
      let countQuery = `SELECT COUNT(*) AS totalRecords FROM ${this.tablename} WHERE (quotation_date BETWEEN @startDate AND @endDate)`;
      let request = pool.request();

      // Apply quotation_no filter only if it's provided
      if (dataFilter.search !== null && dataFilter.search !== undefined && dataFilter.search !== '') {
        query += ` AND quotation_no = @quotation_no`;
        countQuery += ` AND quotation_no = @quotation_no`;
        request.input("quotation_no", sql.Int, dataFilter.search);
      }

      // Apply status filter only if it's not 'All'
      if (dataFilter.status !== 'All') {
        query += ` AND status = @status`;
        countQuery += ` AND status = @status`;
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
      query += ` ORDER BY id DESC OFFSET @offset ROWS FETCH NEXT @perPage ROWS ONLY`;
      request
        .input("offset", sql.Int, offset)
        .input("perPage", sql.Int, perPage);

      // Print the constructed query
      // console.log("Constructed Query:", query);
      // console.log("Count Query:", countQuery);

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
      console.error('Error retrieving material quotations:', err);
      throw new Error('Error retrieving material quotations');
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
  //           let query = `SELECT  concat('pq', id) as id, quotation_no as data_id, quotation_date as data_date, total as data_amount FROM ${this.tablename} WHERE id IN (${baseIds.map((id, index) => '@id' + index).join(', ')})`;

  //           // Bind the parameters dynamically
  //           baseIds.forEach((id, index) => {
  //             request.input('id' + index, sql.Int, id);
  //           });

  //           // Execute the query
  //           let result = await request.query(query);
  //         return result.recordset;
  //     } catch (err) {
  //         console.error('Error fetching purchase quotation by  ID:', err);
  //         throw new Error('Error fetching purchase quotation item by ID');
  //     }
  // }

  static async getRelationsshipByParentId(baseIds, req) {
    try {
      const pool = await getConnection(req);
      const request = await pool.request()


      let query = `SELECT concat('pq', A.id) as id, A.id as parent_id,  A.quotation_no as data_id, A.quotation_date as data_date, A.total as data_amount, A.base_id, COUNT(A.child_id) as total_item_count
                          FROM vw_purchase_quotation AS A
                          
                          WHERE A.base_id IN (${baseIds.map((id, index) => '@id' + index).join(', ')})
                          GROUP BY A.id, A.quotation_no, A.quotation_date, A.total, A.base_id`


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

  static async getRelationsshipById(baseIds, req) {
    try {
      const pool = await getConnection(req);
      const request = await pool.request()


      let query = `SELECT concat('pq', A.id) as id, A.id as parent_id,  A.quotation_no as data_id, A.quotation_date as data_date, A.total as data_amount, A.base_id, COUNT(A.child_id) as total_item_count
                          FROM vw_purchase_quotation AS A
                          
                          WHERE A.id IN (${baseIds.map((id, index) => '@id' + index).join(', ')})
                          GROUP BY A.id, A.quotation_no, A.quotation_date, A.total, A.base_id`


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


  static async getSearchDocumentNo(document_no, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('document_no', sql.NVarChar, document_no)
        .query(`SELECT [id], [vendor_id]
              ,[quotation_no]
              ,[status]
              ,FORMAT(quotation_date, 'yyyy-MM-dd') as [quotation_date]
              ,FORMAT(valid_until, 'yyyy-MM-dd') as [valid_until]
              ,FORMAT(document_date, 'yyyy-MM-dd') as [document_date]
              ,FORMAT(delivery_date, 'yyyy-MM-dd') as [delivery_date]
              ,[location_id]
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
              ,[freight]
              ,[remarks]
              ,[currency_id]
              ,currency_type
              ,[branch_id]
              ,[narration]
              , [mrs_no]
               ,FORMAT(mrs_date, 'yyyy-MM-dd') as  [mrs_date]
              , gross_amount, freight_tax_amount
              ,exchange_rate
              ,[is_active] FROM ${this.tablename} WHERE quotation_no = @document_no`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching ${this.tablename}: ${error.message}`);
    }
  }

  static async getByMultipleIds(baseIds, req) {
    try {
      const pool = await getConnection(req);
      const request = await pool.request()
      let query = `SELECT 'Purchase Quotation' as document_name, A.id as document_id, A.quotation_no as document_no, A.quotation_date as document_date, A.total, A.discount_percent, A.tax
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
  // static async cancelEntry(id, userId, req) {
  //   try {
  //     const pool = await getConnection(req);
  //     await pool.request()
  //       .input('id', sql.Int, id)
  //       .input('updated_by', sql.Int, userId)
  //       .query(`UPDATE ${this.tablename} SET
  //                 status = 'Cancelled',  
  //                updated_by = @updated_by
  //              WHERE id = @id`);
  //   } catch (error) {
  //     throw new Error(`Error updating ${this.tablename}: ${error.message}`);
  //   }
  // }

  static async getFirstLastNextPrevDocumentNo(document_id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('document_id', sql.Int, document_id)
        .query(` WITH ranked_invoices AS (
                  SELECT 
                      id,
                      quotation_no as document_no,
                      ROW_NUMBER() OVER (ORDER BY id) AS row_num
                  FROM ${this.tablename} 
              ),
              first_invoice AS (
                  SELECT TOP 1 
                      id AS first_id,
                      quotation_no AS first_document_no
                  FROM ${this.tablename}
                  ORDER BY id ASC
              ),
              last_invoice AS (
                  SELECT TOP 1 
                      id AS last_id,
                      quotation_no AS last_document_no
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
                  WHERE document_id = 44 ORDER BY id DESC
                  UNION ALL
                  SELECT TOP 1 CASE
                   WHEN ISNUMERIC(document_no) = 1 
                      THEN CAST((CAST(document_no AS INT) + 1) AS NVARCHAR)
                      ELSE document_no
                  END AS document_no FROM ranked_invoices ORDER BY id DESC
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

  static async getQutoationByBaseIdSupplierId(base_type, base_id, supplierIds, req) {
    try {
      const pool = await getConnection(req);
      const request = pool.request();

      // Main query with parameterized inputs
      let query = `SELECT A.* , B.name AS payment_term_name ,C.code AS currency_code, 
                   D.tax_applicable, COALESCE((
                            SELECT SUM(net_amount) 
                            FROM freight_charges 
                            WHERE base_id = A.id 
                            AND base_type = 'purchase_quotation'
                            AND freight_name != 'Other Charges'
                        ), 0) as transportation_charges,
                        COALESCE((
                            SELECT SUM(net_amount) 
                            FROM freight_charges 
                            WHERE base_id = A.id 
                            AND base_type = 'purchase_quotation'
                            AND freight_name = 'Other Charges'
                        ), 0) as other_charges
                   FROM ${this.tablename} AS A
                    LEFT JOIN payment_terms AS B ON A.payment_term_id = B.id
                    LEFT JOIN currency AS C ON A.currency_id = C.id
                    LEFT JOIN businesspartners AS D ON A.vendor_id = D.id
                   WHERE A.vendor_id IN (${supplierIds.map((id, index) => '@id' + index).join(', ')})
                   AND A.id IN (SELECT quotation_id FROM purchase_quotation_items 
                               WHERE base_type = @base_type AND base_id = @base_id)
                               AND A.status = 'Open'
                   ORDER BY A.id`;

      // Bind the parameters dynamically
      supplierIds.forEach((id, index) => {
        request.input('id' + index, sql.Int, id);
      });
      request.input('base_type', sql.NVarChar, base_type);
      request.input('base_id', sql.Int, base_id);

      // Execute the main query
      let result = await request.query(query);
      const quoteData = result.recordset;

      // Get items for each quote using Promise.all
      await Promise.all(quoteData.map(async (quote) => {
        const requestItems = pool.request(); // Create new request for each query
        const query1 = `SELECT   A.quotation_id, 'quotation' as base_type, A.quotation_id as base_id, A.id as base_line_id, A.item_id, A.quantity, A.unit_price, A.total
                       FROM purchase_quotation_items AS A
                      
                       WHERE A.quotation_id = @quotation_id
                       ORDER BY A.id`;

        requestItems.input('quotation_id', sql.Int, quote.id);
        let result1 = await requestItems.query(query1);
        quote.items = result1.recordset; // Add items to each quote object
      }));

      return quoteData;

    } catch (err) {
      console.error(`Error fetching ${this.tablename} item by IDs:`, err);
      throw new Error(`Error fetching ${this.tablename} item by IDs`);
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

module.exports = PurchaseQuotation;
