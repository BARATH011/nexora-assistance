const getConnection = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');

class PurchaseRequest {
  static tablename = 'purchase_requests';
  static async create(data, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('requester_id', sql.Int, data.requester_id)
        .input('request_no', sql.Int, data.request_no)
        .input('status', sql.NVarChar, data.status)
        .input('request_date', sql.Date, data.request_date)
        .input('valid_until', sql.Date, data.valid_until)
        .input('posting_date', sql.Date, data.posting_date)
        .input('due_date', sql.Date, data.due_date)
        .input('name', sql.NVarChar, data.name)
        // .input('contact_person_id', sql.Int, data.contact_person_id)
        .input('payment_term_id', sql.Int, data.payment_term_id)
        .input('bp_project_id', sql.Int, data.bp_project_id)
        // .input('sales_emp_id', sql.Int, data.sales_emp_id)
        .input('owner_id', sql.Int, data.owner_id)
        .input('sub_total', sql.Float, data.sub_total)
        .input('discount_percent', sql.Float, data.discount_percent)
        .input('discount', sql.Float, data.discount)
        .input('tax', sql.Float, data.tax || 0)
        .input('round_off', sql.Float, data.round_off || 0.0)
        .input('total', sql.Float, data.total)
        .input('remarks', sql.Text, data.remarks)
        .input('freight', sql.Float, data.freight)
        .input('currency_id', sql.Int, data.currency_id)
        .input('branch_id', sql.Int, data.branch_id || null)
        .input('narration', sql.NVarChar, data.narration || null)
        //.input('is_active', sql.TinyInt, data.is_active)
        .input('created_by', sql.Int, data.created_by)
        .input('exchange_rate', sql.Float, data.exchange_rate || null)
        // .input('created_at', sql.DateTime, new Date())
        .query(`INSERT INTO purchase_requests (
          requester_id, request_no, status, request_date, valid_until, name,
          payment_term_id, bp_project_id,  owner_id, sub_total, discount_percent,
          discount, tax, round_off, total, remarks, created_by, freight, currency_id, branch_id, narration, posting_date, due_date, exchange_rate
        ) VALUES (
          @requester_id, @request_no, @status, @request_date, @valid_until, @name,
          @payment_term_id, @bp_project_id,  @owner_id, @sub_total, @discount_percent,
          @discount, @tax, @round_off, @total, @remarks,   @created_by, @freight, @currency_id, @branch_id, @narration, @posting_date, @due_date, @exchange_rate
        ); SELECT SCOPE_IDENTITY() AS id`);
      return result.recordset[0].id;
    } catch (error) {
      throw new Error(`Error creating purchase request: ${error.message}`);
    }
  }

  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query('SELECT * FROM purchase_requests');
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching purchase enquiries: ${error.message}`);
    }
  }


  static async getByCustomerId(requester_id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('requester_id', sql.Int, requester_id)
        .query(`SELECT * FROM purchase_requests where requester_id=@requester_id and status ='Open'`);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching purchase enquiries: ${error.message}`);
    }
  }

  static async getLastItem(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()

        .query('SELECT request_no FROM purchase_requests   ORDER BY id DESC');
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching purchase request: ${error.message}`);
    }
  }
  static async getById(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`SELECT [id], [requester_id], [requester_type]
        ,[request_no]
        ,[status]
        ,FORMAT(request_date, 'yyyy-MM-dd') as [request_date]
        ,FORMAT(valid_until, 'yyyy-MM-dd') as [valid_until]
        ,FORMAT(document_date, 'yyyy-MM-dd') as [document_date]
        ,FORMAT(required_date, 'yyyy-MM-dd') as [required_date]
         ,FORMAT(posting_date, 'yyyy-MM-dd') as [posting_date]
         ,FORMAT(due_date, 'yyyy-MM-dd') as [due_date]
        ,[name]
        
        ,[department_id]
        ,[payment_term_id]
        ,[bp_project_id]
        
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
        ,[exchange_rate]
        ,[branch_id]
        ,[narration]
        ,[is_active] FROM purchase_requests WHERE id = @id`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching purchase request: ${error.message}`);
    }
  }

  static async update(id, data, req) {
    try {
      const pool = await getConnection(req);
      await pool.request()
        .input('id', sql.Int, id)
        .input('requester_type', sql.NVarChar, data.requester_type)
        .input('requester_id', sql.Int, data.requester_id)
        .input('request_no', sql.Int, data.request_no)
        .input('status', sql.NVarChar, data.status)
        .input('request_date', sql.Date, data.request_date)
        .input('valid_until', sql.Date, data.valid_until)
        .input('document_date', sql.Date, data.document_date)
        .input('required_date', sql.Date, data.required_date)
        .input('posting_date', sql.Date, data.posting_date)
        .input('due_date', sql.Date, data.due_date)
        .input('name', sql.NVarChar, data.name)

        .input('department_id', sql.Int, data.department_id)
        .input('payment_term_id', sql.Int, data.payment_term_id)
        .input('bp_project_id', sql.Int, data.bp_project_id)
        //.input('sales_emp_id', sql.Int, data.sales_emp_id)
        .input('owner_id', sql.Int, data.owner_id)
        .input('sub_total', sql.Float, data.sub_total)
        .input('discount_percent', sql.Float, data.discount_percent)
        .input('discount', sql.Float, data.discount)
        .input('tax', sql.Float, data.tax)
        .input('round_off', sql.Float, data.round_off || 0.0)
        .input('total', sql.Float, data.total)
        .input('remarks', sql.Text, data.remarks)
        .input('is_active', sql.TinyInt, data.is_active)
        .input('updated_by', sql.Int, data.updated_by)
        .input('freight', sql.Float, data.freight)
        .input('currency_id', sql.Int, data.currency_id)
        .input('branch_id', sql.Int, data.branch_id || null)
        .input('narration', sql.NVarChar, data.narration || null)
        .input('exchange_rate', sql.Float, data.exchange_rate || null)
        .query(`UPDATE purchase_requests SET
        requester_type = @requester_type,
          requester_id = @requester_id, 
          request_no = @request_no, 
          status = @status, 
          request_date = @request_date,
          valid_until = @valid_until, 
          document_date = @document_date,
          required_date = @required_date,
          name = @name,  
          department_id = @department_id,
          posting_date = @posting_date,
          due_date = @due_date,
          payment_term_id = @payment_term_id, 
          bp_project_id = @bp_project_id, 
          owner_id = @owner_id, 
          sub_total = @sub_total, 
          discount_percent = @discount_percent, 
          discount = @discount,
          tax = @tax, 
          round_off = @round_off,
          total = @total, 
          remarks = @remarks, 
          freight = @freight, 
          currency_id = @currency_id, 
          branch_id = @branch_id,
          narration = @narration,
          exchange_rate = @exchange_rate,
          is_active = @is_active,
          updated_by = @updated_by 
        WHERE id = @id`);
    } catch (error) {
      throw new Error(`Error updating purchase request: ${error.message}`);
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
        .query('DELETE FROM purchase_requests WHERE id = @id');
    } catch (error) {
      throw new Error(`Error deleting purchase request: ${error.message}`);
    }
  }

  static async getAllSearch(dataFilter, req) {
    try {
      console.log("dataFilter:", dataFilter);
      const pool = await getConnection(req);
      let query = `SELECT * FROM ${this.tablename} WHERE (request_date BETWEEN @startDate AND @endDate)`;
      let countQuery = `SELECT COUNT(*) AS totalRecords FROM ${this.tablename} WHERE (request_date BETWEEN @startDate AND @endDate)`;
      let request = pool.request();

      // Apply request_no filter only if it's provided
      if (dataFilter.search !== null && dataFilter.search !== undefined && dataFilter.search !== '') {
        query += ` AND request_no = @request_no`;
        countQuery += ` AND request_no = @request_no`;
        request.input("request_no", sql.Int, dataFilter.search);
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
      console.error('Error retrieving material requests:', err);
      throw new Error('Error retrieving material requests');
    }
  }


  static async getSearchDocumentNo(document_no, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('document_no', sql.NVarChar, document_no)
        .query(`SELECT [id], [requester_id], [requester_type]
        ,[request_no]
        ,[status]
        ,FORMAT(request_date, 'yyyy-MM-dd') as [request_date]
        ,FORMAT(valid_until, 'yyyy-MM-dd') as [valid_until]
        ,FORMAT(document_date, 'yyyy-MM-dd') as [document_date]
        ,FORMAT(required_date, 'yyyy-MM-dd') as [required_date]
         ,FORMAT(posting_date, 'yyyy-MM-dd') as [posting_date]
        ,[name]
        
        ,[department_id]
        ,[payment_term_id]
        ,[bp_project_id]
        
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
        ,[branch_id]
        ,[narration]
          ,[exchange_rate]
        ,[is_active] FROM ${this.tablename} WHERE request_no = @document_no`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching ${this.tablename}: ${error.message}`);
    }
  }

  static async getByMultipleIds(baseIds, req) {
    try {
      const pool = await getConnection(req);
      const request = await pool.request()
      let query = `SELECT 'Purchase Request' as document_name, A.id as document_id, A.request_no as document_no, A.request_date as document_date, A.total, A.discount_percent, A.tax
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

  static async cancelEntry(id, userId, req) {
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
        .input('document_id', sql.Int, document_id)
        .query(` WITH ranked_invoices AS (
                  SELECT 
                      id,
                      request_no as document_no,
                      ROW_NUMBER() OVER (ORDER BY id) AS row_num
                  FROM ${this.tablename} 
              ),
              first_invoice AS (
                  SELECT TOP 1 
                      id AS first_id,
                      request_no AS first_document_no
                  FROM ${this.tablename}
                  ORDER BY id ASC
              ),
              last_invoice AS (
                  SELECT TOP 1 
                      id AS last_id,
                      request_no AS last_document_no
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
                  WHERE document_id = 22 ORDER BY id DESC
                  UNION ALL
                  SELECT TOP 1 CAST((document_no +1) AS nvarchar) as document_no FROM ranked_invoices ORDER BY id DESC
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

module.exports = PurchaseRequest;
