const getConnection = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');

class PurchaseEnquiry {
  static tablename = 'purchase_enquiry';
  static async create(data, req, transaction) {
    try {
      const pool = await getConnection(req);
      const request = transaction ? new sql.Request(transaction) : pool.request();
      const result = await request
        .input('location_id', sql.Int, data.location_id)
        .input('enquiry_no', sql.NVarChar, data.enquiry_no)
        .input('status', sql.NVarChar, data.status)
        .input('enquiry_date', sql.Date, data.document_date)
        .input('valid_until', sql.Date, data.valid_until)
        .input('document_date', sql.Date, data.document_date)
        .input('posting_date', sql.Date, data.posting_date)
        .input('due_date', sql.Date, data.due_date)
        .input('type', sql.NVarChar, data.type || null)
        .input('prefered_by', sql.Int, data.prefered_by || null)
        .input('payment_term_id', sql.Int, data.payment_term_id || null)
        .input('bp_project_id', sql.Int, data.bp_project_id || null)
        .input('sub_total', sql.Float, data.sub_total || null)
        .input('discount_percent', sql.Float, data.discount_percent || null)
        .input('discount', sql.Float, data.discount || null)
        .input('tax', sql.Float, data.tax || null)
        .input('round_off', sql.Float, data.round_off)
        .input('total', sql.Float, data.total || null)
        .input('remarks', sql.Text, data.remarks || null)
        .input('freight', sql.Float, data.freight || null)
        .input('created_by', sql.Int, data.created_by)
        .input('branch_id', sql.Int, data.branch_id || null)
        .input('gross_amount', sql.Float, data.gross_amount || null)
        .input('freight_tax_amount', sql.Float, data.freight_tax_amount || null)
        .input('narration', sql.NVarChar, data.narration || null)
        .input('mrs_no', sql.NVarChar, data.mrs_no || null)
        .input('mrs_date', sql.Date, data.mrs_date || null)
        .input('delivery_date', sql.Date, data.delivery_date || null)
        .input('purchase_type', sql.NVarChar, data.purchase_type || null)
        .input('exchange_rate', sql.Float, data.exchange_rate || null)
        .query(`INSERT INTO purchase_enquiry (location_id, enquiry_no, status, enquiry_date, valid_until, document_date, type,
           prefered_by, payment_term_id, bp_project_id, sub_total, discount_percent, discount, tax, round_off, total, remarks,
            created_by, freight, branch_id, gross_amount, freight_tax_amount, narration, posting_date, due_date, mrs_no,mrs_date
            ,delivery_date,purchase_type,exchange_rate)
              VALUES (@location_id, @enquiry_no, @status, @enquiry_date, @valid_until, @document_date, @type, 
              @prefered_by, @payment_term_id, @bp_project_id, @sub_total, @discount_percent, @discount, @tax, @round_off, @total, @remarks, 
              @created_by, @freight, @branch_id, @gross_amount, @freight_tax_amount, @narration, @posting_date, @due_date, @mrs_no,@mrs_date
              ,@delivery_date,@purchase_type,@exchange_rate);  
              SELECT SCOPE_IDENTITY() AS id`);
      return result.recordset[0].id;
    } catch (error) {
      throw new Error(`Error creating purchase enquiry: ${error.message}`);
    }
  }

  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query('SELECT * FROM purchase_enquiry');
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching purchase enquiries: ${error.message}`);
    }
  }


  static async getByCustomerId(vendor_id, req) {
    try {
      const pool = await getConnection(req);
      const request = await pool.request();
      console.log(vendor_id);
      let result;
      if (vendor_id == 'All') {
        result = await request.query(`SELECT [id]
        ,[location_id]
        ,[enquiry_no]
        ,[status]
        ,FORMAT(enquiry_date, 'yyyy-MM-dd') as [enquiry_date]
        ,FORMAT(valid_until, 'yyyy-MM-dd') as [valid_until]
        ,FORMAT(document_date, 'yyyy-MM-dd') as [document_date]
        ,FORMAT(delivery_date, 'yyyy-MM-dd') as [delivery_date]
        ,[type]
        ,[prefered_by]
        ,[payment_term_id]
        ,[bp_project_id]
        ,[sub_total]
        ,[discount_percent]
        ,[discount]
        ,[tax]
        ,[round_off]
        ,[total]
        ,[freight]
        ,[remarks]
        ,[branch_id]
        ,[narration]
        , [mrs_no]
         ,FORMAT(mrs_date, 'yyyy-MM-dd') as  [mrs_date]
        ,[gross_amount]
        ,[freight_tax_amount], '' as supplier_id        
        FROM purchase_enquiry where status ='Open'`);
        // result = await request.query(`SELECT A.*,B.supplier_id from purchase_enquiry as A, purchase_enquiry_suppliers AS B where A.id=B.enquiry_id   and A.status ='Open'`)

      }
      else {

        request.input('vendor_id', sql.Int, vendor_id)
        //.query(`SELECT * FROM purchase_enquiry where vendor_id=@vendor_id and status ='Open'`);
        //result = await request.query(`SELECT A.*,B.supplier_id from purchase_enquiry as A, purchase_enquiry_suppliers AS B where A.id=B.enquiry_id AND B.supplier_id = @vendor_id and A.status ='Open'`)
        result = await request.query(`SELECT A.*,B.supplier_id from purchase_enquiry as A, purchase_enquiry_suppliers AS B 
          WHERE A.id=B.enquiry_id AND B.supplier_id = @vendor_id AND A.status ='Open' 
          AND A.id NOT IN (SELECT base_id from purchase_quotation_items as A 
          LEFT JOIN purchase_quotation as B ON A.quotation_id=B.id 
          WHERE A.base_type='enquiry' AND B.vendor_id = @vendor_id)
          `)

      }
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching purchase enquiries: ${error.message}`);
    }
  }

  static async getLastItem(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()

        .query('SELECT enquiry_no FROM purchase_enquiry   ORDER BY id DESC');
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching purchase enquiry: ${error.message}`);
    }
  }
  // static async getById(id, req) {
  //   try {
  //     const pool = await getConnection(req);
  //     const result = await pool.request()
  //       .input('id', sql.Int, id)
  //       .query(`SELECT [id]
  //       ,[location_id]
  //       ,[enquiry_no]
  //       ,[status]
  //       ,FORMAT(enquiry_date, 'yyyy-MM-dd') as [enquiry_date]
  //       ,FORMAT(valid_until, 'yyyy-MM-dd') as [valid_until]
  //       ,FORMAT(document_date, 'yyyy-MM-dd') as [document_date]
  //        ,FORMAT(posting_date, 'yyyy-MM-dd') as [posting_date]
  //        ,FORMAT(delivery_date, 'yyyy-MM-dd') as [delivery_date]
  //        ,FORMAT(due_date, 'yyyy-MM-dd') as [due_date]
  //       ,[type]
  //       ,[purchase_type]
  //       ,[prefered_by]
  //       ,[payment_term_id]
  //       ,[bp_project_id]
  //       ,[sub_total]
  //       ,[discount_percent]
  //       ,[discount]
  //       ,[tax]
  //       ,[round_off]
  //       ,[total]
  //       ,[freight]
  //       ,[remarks]
  //       ,[branch_id]
  //       ,[narration]
  //       , [mrs_no]
  //       ,FORMAT(mrs_date, 'yyyy-MM-dd') as [mrs_date]
  //       ,[gross_amount]
  //       ,[freight_tax_amount]
  //       ,[is_active], B.name AS payment_term_name,

  //       C.branch_name AS branch_name FROM purchase_enquiry LEFT JOIN payment_terms AS B ON B.id = A.payment_term_id
  //       LEFT JOIN branch AS C ON C.id = A.branch_id WHERE id = @id`);
  //     return result.recordset[0];
  //   } catch (error) {
  //     throw new Error(`Error fetching purchase enquiry: ${error.message}`);
  //   }
  // }

  static async getById(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`SELECT 
        A.[id],
        A.[location_id],
        A.[enquiry_no],
        A.[status],
        FORMAT(A.enquiry_date, 'yyyy-MM-dd') as [enquiry_date],
        FORMAT(A.valid_until, 'yyyy-MM-dd') as [valid_until],
        FORMAT(A.document_date, 'yyyy-MM-dd') as [document_date],
        FORMAT(A.posting_date, 'yyyy-MM-dd') as [posting_date],
        FORMAT(A.delivery_date, 'yyyy-MM-dd') as [delivery_date],
        FORMAT(A.due_date, 'yyyy-MM-dd') as [due_date],
        A.[type],
        A.[purchase_type],
        A.[prefered_by],
        A.[payment_term_id],
        A.[bp_project_id],
        A.[sub_total],
        A.[discount_percent],
        A.[discount],
        A.[tax],
        A.[round_off],
        A.[total],
        A.[freight],
        A.[remarks],
        A.[branch_id],
        A.[narration],
        A.[exchange_rate],
        A.[mrs_no],
        FORMAT(A.mrs_date, 'yyyy-MM-dd') as [mrs_date],
        A.[gross_amount],
        A.[freight_tax_amount],
        A.[is_active],
        B.name AS payment_term_name,
        C.branch_name AS branch_name 
        FROM purchase_enquiry AS A
        LEFT JOIN payment_terms AS B ON B.id = A.payment_term_id
        LEFT JOIN branch AS C ON C.id = A.branch_id 
        WHERE A.id = @id`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching purchase enquiry: ${error.message}`);
    }
  }

  static async update(id, data, req) {
    try {
      const pool = await getConnection(req);
      await pool.request()
        .input('id', sql.Int, id)
        .input('location_id', sql.Int, data.location_id)
        .input('enquiry_no', sql.NVarChar, data.enquiry_no)
        .input('status', sql.NVarChar, data.status)
        .input('enquiry_date', sql.Date, data.document_date || null)
        .input('valid_until', sql.Date, data.valid_until || null)
        .input('document_date', sql.Date, data.document_date || null)
        .input('posting_date', sql.Date, data.posting_date)
        .input('due_date', sql.Date, data.due_date)
        .input('type', sql.NVarChar, data.type || null)
        .input('prefered_by', sql.Int, data.prefered_by || null)
        .input('payment_term_id', sql.Int, data.payment_term_id || null)
        .input('bp_project_id', sql.Int, data.bp_project_id || null)
        .input('sub_total', sql.Float, data.sub_total || 0.0)
        .input('discount_percent', sql.Float, data.discount_percent || 0.0)
        .input('discount', sql.Float, data.discount || 0.0)
        .input('tax', sql.Float, data.tax || 0.0)
        .input('round_off', sql.Float, data.round_off || 0.0)
        .input('total', sql.Float, data.total || null)
        .input('remarks', sql.Text, data.remarks || null)
        .input('is_active', sql.TinyInt, data.is_active)
        .input('freight', sql.Float, data.freight)
        .input('updated_by', sql.Int, data.updated_by)
        .input('branch_id', sql.Int, data.branch_id || null)
        .input('gross_amount', sql.Float, data.gross_amount || null)
        .input('freight_tax_amount', sql.Float, data.freight_tax_amount || null)
        .input('narration', sql.NVarChar, data.narration || null)
        .input('mrs_no', sql.NVarChar, data.mrs_no || null)
        .input('mrs_date', sql.Date, data.delivery_date || null)
        .input('delivery_date', sql.Date, data.delivery_date || null)
        .input('purchase_type', sql.NVarChar, data.purchase_type || null)
        .input('exchange_rate', sql.Float, data.exchange_rate || null)
        .query(`UPDATE purchase_enquiry 
              SET location_id = @location_id, enquiry_no = @enquiry_no, status = @status, enquiry_date = @enquiry_date, 
              valid_until = @valid_until, document_date = @document_date, type = @type, prefered_by = @prefered_by, 
              payment_term_id = @payment_term_id, bp_project_id = @bp_project_id, sub_total = @sub_total, 
              discount_percent = @discount_percent, discount = @discount, tax = @tax, round_off = @round_off, total = @total, 
              remarks = @remarks, is_active = @is_active,   updated_by = @updated_by, freight=@freight, branch_id = @branch_id, gross_amount= @gross_amount,
              freight_tax_amount = @freight_tax_amount, narration = @narration, posting_date = @posting_date, due_date = @due_date,
 mrs_no = @mrs_no
                ,mrs_date = @mrs_date
                ,delivery_date=@delivery_date,purchase_type=@purchase_type,exchange_rate=@exchange_rate 
              WHERE id = @id`);
    } catch (error) {
      throw new Error(`Error updating purchase enquiry: ${error.message}`);
    }
  }

  static async updateParentStatus(id, status, userId, req, transaction) {
    try {
      const pool = await getConnection(req);
      // await pool.request()
      let request = transaction ? new sql.Request(transaction) : pool.request();
      await request.input('id', sql.Int, id)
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
        .query('DELETE FROM purchase_enquiry WHERE id = @id');
    } catch (error) {
      throw new Error(`Error deleting purchase enquiry: ${error.message}`);
    }
  }

  static async getAllSearch(dataFilter, req) {
    try {
      console.log("dataFilter:", dataFilter);
      const pool = await getConnection(req);
      let query = `SELECT * FROM ${this.tablename} WHERE (enquiry_date BETWEEN @startDate AND @endDate)`;
      let countQuery = `SELECT COUNT(*) AS totalRecords FROM ${this.tablename} WHERE (enquiry_date BETWEEN @startDate AND @endDate)`;
      let request = pool.request();

      // Apply enquiry_no filter only if it's provided
      if (dataFilter.search !== null && dataFilter.search !== undefined && dataFilter.search !== '') {
        query += ` AND enquiry_no = @enquiry_no`;
        countQuery += ` AND enquiry_no = @enquiry_no`;
        request.input("enquiry_no", sql.Int, dataFilter.search);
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
      console.error('Error retrieving material enquirys:', err);
      throw new Error('Error retrieving material enquirys');
    }
  }

  //   static async getRelationsshipByParentId(id) {
  //     try {
  //         const pool = await getConnection(req);
  //         let result = await pool.request()
  //             .input('id', sql.Int, id)
  //             .query(`SELECT concat('pe', id) as id, enquiry_no as data_id, enquiry_date as data_date, total as data_amount FROM purchase_enquiry WHERE id = @id`);
  //         return result.recordset;
  //     } catch (err) {
  //         console.error('Error fetching purchase enquiry item by indent_id ID:', err);
  //         throw new Error('Error fetching purchase enquiry item by indent_id ID');
  //     }
  // }

  static async getRelationsshipByParentId(baseIds, req) {
    try {
      const pool = await getConnection(req);


      const request = await pool.request()
      // let query = `SELECT concat('pe', A.id) as id, A.id as parent_id,  A.enquiry_no as data_id, A.enquiry_date as data_date, A.total as data_amount, B.base_id, COUNT(B.id) as total_item_count
      //             FROM purchase_enquiry AS A
      //             JOIN purchase_enquiry_items AS B ON A.id = B.enquiry_id
      //             WHERE B.base_id IN (${baseIds.map((id, index) => '@id' + index).join(', ')})
      //             GROUP BY A.id, A.enquiry_no, A.enquiry_date, A.total, B.base_id`

      let query = `SELECT concat('pe', A.id) as id, A.id as parent_id,  A.enquiry_no as data_id, A.enquiry_date as data_date, A.total as data_amount, A.base_id, COUNT(A.child_id) as total_item_count
                      FROM vw_purchase_enquiry AS A
                    
                      WHERE A.base_id IN (${baseIds.map((id, index) => '@id' + index).join(', ')})
                      GROUP BY A.id, A.enquiry_no, A.enquiry_date, A.total, A.base_id`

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
      // let query = `SELECT concat('pe', A.id) as id, A.id as parent_id,  A.enquiry_no as data_id, A.enquiry_date as data_date, A.total as data_amount, B.base_id, COUNT(B.id) as total_item_count
      //             FROM purchase_enquiry AS A
      //             JOIN purchase_enquiry_items AS B ON A.id = B.enquiry_id
      //             WHERE B.base_id IN (${baseIds.map((id, index) => '@id' + index).join(', ')})
      //             GROUP BY A.id, A.enquiry_no, A.enquiry_date, A.total, B.base_id`

      let query = `SELECT concat('pe', A.id) as id, A.id as parent_id,  A.enquiry_no as data_id, A.enquiry_date as data_date, A.total as data_amount, A.base_id, COUNT(A.child_id) as total_item_count
                      FROM vw_purchase_enquiry AS A
                    
                      WHERE A.id IN (${baseIds.map((id, index) => '@id' + index).join(', ')})
                      GROUP BY A.id, A.enquiry_no, A.enquiry_date, A.total, A.base_id`

      // Bind the parameters dynamically
      baseIds.forEach((id, index) => {
        request.input('id' + index, sql.Int, id);
      });

      // Execute the query
      let result = await request.query(query);
      return result.recordset;
    } catch (err) {
      console.error('Error fetching purchase enquiry item by  ID:', err);
      throw new Error('Error fetching purchase enquiry item by  ID');
    }
  }

  static async getSearchDocumentNo(document_no, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('document_no', sql.NVarChar, document_no)
        .query(`SELECT [id]
      ,[location_id]
      ,[enquiry_no]
      ,[status]
      ,FORMAT(enquiry_date, 'yyyy-MM-dd') as [enquiry_date]
      ,FORMAT(valid_until, 'yyyy-MM-dd') as [valid_until]
      ,FORMAT(document_date, 'yyyy-MM-dd') as [document_date]
       ,FORMAT(posting_date, 'yyyy-MM-dd') as [posting_date]
       ,FORMAT(delivery_date, 'yyyy-MM-dd') as [delivery_date]
      ,[type]
      ,[prefered_by]
      ,[payment_term_id]
      ,[bp_project_id]
      ,[sub_total]
      ,[discount_percent]
      ,[discount]
      ,[tax]
      ,[round_off]
      ,[total]
      ,[freight]
      ,[remarks]
      ,[branch_id]
      ,[narration]
       ,[exchange_rate]
      ,[gross_amount]
      ,[freight_tax_amount]
      ,[mrs_no]
      ,[mrs_date]
      ,[is_active] FROM ${this.tablename} WHERE enquiry_no = @document_no`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching ${this.tablename}: ${error.message}`);
    }
  }

  static async getByMultipleIds(baseIds, req) {
    try {
      const pool = await getConnection(req);
      const request = await pool.request()
      let query = `SELECT 'Purchase Enquiry' as document_name, A.id as document_id, A.enquiry_no as document_no, A.document_date, A.total, A.discount_percent, A.tax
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

  static async cancelEntry_old(id, userId, req) {
    try {
      const pool = await getConnection(req);
      await pool.request()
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
        .input('document_id', sql.Int, document_id || null)
        .query(` WITH ranked_invoices AS (
                  SELECT 
                      id,
                      enquiry_no as document_no,
                      ROW_NUMBER() OVER (ORDER BY id) AS row_num
                  FROM ${this.tablename} 
              ),
              first_invoice AS (
                  SELECT TOP 1 
                      id AS first_id,
                      enquiry_no AS first_document_no
                  FROM ${this.tablename}
                  ORDER BY id ASC
              ),
              last_invoice AS (
                  SELECT TOP 1 
                      id AS last_id,
                      enquiry_no AS last_document_no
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
                  WHERE document_id = 43 ORDER BY id DESC
                   UNION ALL
                  SELECT TOP 1 CASE
                   WHEN ISNUMERIC(document_no) = 1 
                      THEN CAST((CAST(document_no AS INT) + 1) AS NVARCHAR)
                      ELSE document_no
                  END AS document_no  FROM ranked_invoices ORDER BY id DESC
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


}

module.exports = PurchaseEnquiry;
