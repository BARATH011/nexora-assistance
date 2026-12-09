const getConnection = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');

class PurchaseComparequote {
  static tablename = 'purchase_comparequote';
  constructor(data) {
    this.id = data.id;
    this.comparequote_no = data.comparequote_no;
    this.location_id = data.location_id;
    this.enquiry_id = data.enquiry_id;
    this.status = data.status;
    this.compare_date = data.compare_date;
    this.enquiry_date = data.enquiry_date;
    this.posting_date = data.posting_date;
    this.document_date = data.document_date;
    this.name = data.name;
    this.prefered_by = data.prefered_by;
    this.requested_by = data.requested_by;
    this.remarks = data.remarks;
    this.is_active = data.is_active;
    this.created_by = data.created_by;
    this.created_at = data.created_at;
    this.updated_by = data.updated_by;
    this.updated_at = data.updated_at;
  }

  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      let result = await pool.request().query('SELECT A.*, (select enquiry_no from purchase_enquiry where id=A.enquiry_id) as enquiry_no FROM purchase_comparequote as A');
      return result.recordset;
    } catch (err) {
      console.error('SQL error', err);
      throw err;
    }
  }

  static async getById(id, req) {
    try {
      const pool = await getConnection(req);
      let result = await pool.request()
        .input('id', sql.Int, id)
        .query(`SELECT 
                [id]
                    ,[comparequote_no]
                    ,[location_id]
                    ,[enquiry_id]
                    ,[status]
                    ,FORMAT(compare_date, 'yyyy-MM-dd') as [compare_date]
                    ,FORMAT(enquiry_date, 'yyyy-MM-dd') as [enquiry_date]
                    ,FORMAT(posting_date, 'yyyy-MM-dd') as [posting_date]
                    ,FORMAT(due_date, 'yyyy-MM-dd') as [due_date]
                    ,FORMAT(document_date, 'yyyy-MM-dd') as [document_date]
                    ,[name]
                    ,[purchase_type]
                    ,[prefered_by]
                    ,[requested_by]
                    ,[remarks]
                    ,[is_active]
                    ,[created_by]
                    ,[created_at]
                    ,[updated_by]
                    ,[updated_at]
                    ,[currency_id]
                    ,[branch_id]
                    ,[exchange_rate]
                    ,[narration]
                    ,[mrs_no]
                     ,FORMAT(mrs_date, 'yyyy-MM-dd') as  [mrs_date]
                FROM purchase_comparequote WHERE id = @id`);
      return result.recordset[0];
    } catch (err) {
      console.error('SQL error', err);
      throw err;
    }
  }

  static async getAllSearch(dataFilter, req) {
    try {
      console.log("dataFilter:", dataFilter);
      const pool = await getConnection(req);
      let query = `SELECT * FROM ${this.tablename} WHERE (compare_date BETWEEN @startDate AND @endDate)`;
      let countQuery = `SELECT COUNT(*) AS totalRecords FROM ${this.tablename} WHERE (compare_date BETWEEN @startDate AND @endDate)`;
      let request = pool.request();

      // Apply comparequote_no filter only if it's provided
      if (dataFilter.search !== null && dataFilter.search !== undefined && dataFilter.search !== '') {
        query += ` AND comparequote_no = @comparequote_no`;
        countQuery += ` AND comparequote_no = @comparequote_no`;
        request.input("comparequote_no", sql.Int, dataFilter.search);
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
      console.error('Error retrieving material comparequotes:', err);
      throw new Error('Error retrieving material comparequotes');
    }
  }

  static async getLastItem(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()

        .query('SELECT comparequote_no FROM purchase_comparequote   ORDER BY id DESC');
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching purchase comparequote: ${error.message}`);
    }
  }

  static async create(data, req, transaction) {
    try {
      const pool = await getConnection(req);
      let request = transaction ? new sql.Request(transaction) : pool.request();
      const result = await request //pool.request()
        .input('comparequote_no', sql.Int, data.comparequote_no)
        .input('location_id', sql.Int, data.location_id)
        .input('enquiry_id', sql.Int, data.enquiry_id)
        .input('status', sql.NVarChar, data.status)
        .input('compare_date', sql.Date, data.compare_date || new Date())
        .input('enquiry_date', sql.Date, data.enquiry_date)
        .input('posting_date', sql.Date, data.posting_date)
        .input('due_date', sql.Date, data.due_date)
        .input('document_date', sql.Date, data.document_date)
        .input('name', sql.NVarChar, data.name)
        .input('prefered_by', sql.Int, data.prefered_by)
        .input('requested_by', sql.Int, data.requested_by)
        .input('remarks', sql.Text, data.remarks)
        .input('narration', sql.NVarChar, data.narration || null)
        .input('created_by', sql.Int, data.created_by)
        .input('currency_id', sql.Int, data.currency_id)
        .input('branch_id', sql.Int, data.branch_id || null)
        .input('mrs_no', sql.NVarChar, data.mrs_no || null)
        .input('mrs_date', sql.Date, data.mrs_date || null)
        .input('purchase_type', sql.NVarChar, data.purchase_type || null)
        .input('exchange_rate', sql.Float, data.exchange_rate || null)
        .query(`
                    INSERT INTO purchase_comparequote (
                        comparequote_no, location_id, enquiry_id, status, compare_date, enquiry_date,
                        posting_date, due_date,
 document_date, name, prefered_by, requested_by, remarks, currency_id, branch_id,
                         created_by, narration,mrs_no,mrs_date,purchase_type,  exchange_rate 
                    ) VALUES (
                        @comparequote_no, @location_id, @enquiry_id, @status, @compare_date, @enquiry_date,
                        @posting_date, @due_date,
 @document_date, @name, @prefered_by, @requested_by, @remarks, @currency_id, @branch_id,
                          @created_by, @narration,@mrs_no,@mrs_date,@purchase_type, @exchange_rate
                    );
                    SELECT SCOPE_IDENTITY() AS id;
                `);
      return result.recordset[0].id;
    } catch (err) {
      console.error('SQL error', err);
      throw err;
    }
  }

  static async update(id, data, req, transaction) {
    try {
      const pool = await getConnection(req);
      let request = transaction ? new sql.Request(transaction) : pool.request();
      const result = await request //pool.request()
        .input('id', sql.Int, id)
        .input('comparequote_no', sql.Int, data.comparequote_no)
        .input('location_id', sql.Int, data.location_id)
        .input('enquiry_id', sql.Int, data.enquiry_id)
        .input('status', sql.NVarChar, data.status)
        .input('compare_date', sql.Date, data.compare_date || new Date())
        .input('enquiry_date', sql.Date, data.enquiry_date)
        .input('posting_date', sql.Date, data.posting_date)
        .input('due_date', sql.Date, data.due_date)
        .input('document_date', sql.Date, data.document_date)
        .input('name', sql.NVarChar, data.name)
        .input('prefered_by', sql.Int, data.prefered_by)
        .input('requested_by', sql.Int, data.requested_by)
        .input('remarks', sql.Text, data.remarks)
        .input('is_active', sql.Int, data.is_active)
        .input('updated_by', sql.Int, data.updated_by)
        .input('currency_id', sql.Int, data.currency_id)
        .input('branch_id', sql.Int, data.branch_id || null)
        .input('narration', sql.NVarChar, data.narration || null)
        .input('mrs_no', sql.NVarChar, data.mrs_no || null)
        .input('mrs_date', sql.Date, data.mrs_date || null)
        .input('purchase_type', sql.NVarChar, data.purchase_type || null)
        .input('exchange_rate', sql.Float, data.exchange_rate || null)
        .query(`
                UPDATE purchase_comparequote SET
                    comparequote_no = @comparequote_no,
                    location_id = @location_id,
                    enquiry_id = @enquiry_id,
                    status = @status,
                    compare_date = @compare_date,
                    enquiry_date = @enquiry_date,
                    posting_date = @posting_date,
                    due_date = @due_date,
                    document_date = @document_date,
                    name = @name,
                    prefered_by = @prefered_by,
                    requested_by = @requested_by,
                    remarks = @remarks,
                    is_active = @is_active,
                    currency_id = @currency_id ,
                    branch_id = @branch_id,
                    narration = @narration,
                    mrs_no = @mrs_no,
                    mrs_date = @mrs_date, 
                    purchase_type=@purchase_type,
                    exchange_rate=@exchange_rate,
                    updated_by = @updated_by
                   
                WHERE id = @id;
            `);
      return result.rowsAffected[0] > 0;
    } catch (err) {
      console.error('SQL error', err);
      throw err;
    }
  }
  static async delete(id, req) {
    try {
      const pool = await getConnection(req);
      await pool.request()
        .input('id', sql.Int, id)
        .query('DELETE FROM purchase_comparequote WHERE id = @id');
    } catch (error) {
      throw new Error(`Error deleting purchase comparequote: ${error.message}`);
    }
  }

  static async getRelationsshipByParentId(baseIds, req) {
    try {
      const pool = await getConnection(req);


      const request = await pool.request()


      let query = `SELECT concat('se', id) as id, parent_id, comparequote_no as data_id, compare_date as data_date, total as data_amount, base_id, COUNT(child_id) as total_item_count
                    FROM vw_purchase_comparequote
                    WHERE base_id IN (${baseIds.map((id, index) => '@id' + index).join(', ')})
                    GROUP BY id, parent_id, comparequote_no, compare_date, total, base_id`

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

  static async getRelationsshipById(baseIds, req) {
    try {
      const pool = await getConnection(req);


      const request = await pool.request()


      let query = `SELECT concat('pcq', id) as id, parent_id, comparequote_no as data_id, compare_date as data_date, total as data_amount, base_id, COUNT(child_id) as total_item_count
                    FROM vw_purchase_comparequote
                    WHERE id IN (${baseIds.map((id, index) => '@id' + index).join(', ')})
                    GROUP BY id, parent_id, comparequote_no, compare_date, total, base_id`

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

  static async getSearchDocumentNo(document_no, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('document_no', sql.Int, document_no)
        .query(`SELECT  [id]
        ,[comparequote_no]
        ,[location_id]
        ,[enquiry_id]
        ,[status]
        ,FORMAT(compare_date, 'yyyy-MM-dd') as [compare_date]
        ,FORMAT(enquiry_date, 'yyyy-MM-dd') as [enquiry_date]
        ,FORMAT(posting_date, 'yyyy-MM-dd') as [posting_date]
        ,FORMAT(document_date, 'yyyy-MM-dd') as [document_date]
        ,[name]
        ,[prefered_by]
        ,[requested_by]
        ,[remarks]
        ,[currency_id]
        ,[branch_id]
         ,[exchange_rate]
        ,[narration]
        , [mrs_no]
         ,FORMAT(mrs_date, 'yyyy-MM-dd') as  [mrs_date]
        ,[is_active] FROM ${this.tablename} WHERE comparequote_no = @document_no`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching ${this.tablename}: ${error.message}`);
    }
  }

  static async updateParentStatus(id, status, userId, req, transaction) {
    try {
      const pool = await getConnection(req);
      // await pool.request()
      let request = transaction ? new sql.Request(transaction) : pool.request();
      request.input('id', sql.Int, id)
      request.input('status', sql.NVarChar, status)
      request.input('updated_by', sql.Int, userId)

      await request.query(`UPDATE ${this.tablename} SET
          status = @status,  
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
                      comparequote_no as document_no,
                      ROW_NUMBER() OVER (ORDER BY id) AS row_num
                  FROM ${this.tablename} 
              ),
              first_invoice AS (
                  SELECT TOP 1 
                      id AS first_id,
                      comparequote_no AS first_document_no
                  FROM ${this.tablename}
                  ORDER BY id ASC
              ),
              last_invoice AS (
                  SELECT TOP 1 
                      id AS last_id,
                      comparequote_no AS last_document_no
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
                  WHERE document_id = 45 ORDER BY id DESC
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

module.exports = PurchaseComparequote;