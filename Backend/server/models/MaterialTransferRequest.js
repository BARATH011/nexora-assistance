const sql = require('mssql');
const getConnection = require('../server');

class MaterialReceipt {
  static tablename = 'material_transfer_request';

  static async create(data, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
      .input('vendor_id', sql.Int, data.vendor_id)
      .input('name', sql.NVarChar(sql.MAX), data.name)
      .input('request_no', sql.Int, data.request_no)
      .input('status', sql.NVarChar(50), data.status)
      .input('request_date', sql.Date, data.request_date)
      .input('due_date', sql.Date, data.due_date)
      .input('document_date', sql.Date, data.document_date)
      .input('contact_person_id', sql.Int, data.contact_person_id)
      .input('ship_to_id', sql.Int, data.ship_to_id)
      .input('price_list_id', sql.Int, data.price_list_id)
      .input('from_warehouse_id', sql.Int, data.from_warehouse_id)
      .input('to_warehouse_id', sql.Int, data.to_warehouse_id)
      .input('sales_emp_id', sql.Int, data.sales_emp_id)
      .input('pick_pack_remarks', sql.Text, data.pick_pack_remarks)
      .input('journal_id', sql.Int, data.journal_id)
      .input('journal_remarks', sql.Text, data.journal_remarks)
      .input('remarks', sql.Text, data.remarks)
      .input('bp_project_id', sql.Int, data.bp_project_id)
      .input('created_by', sql.Int, data.created_by)
        
        .query(`
        INSERT INTO ${this.tablename} (
            vendor_id, name, request_no, status, request_date, due_date, document_date, contact_person_id, ship_to_id, price_list_id, from_warehouse_id, to_warehouse_id, sales_emp_id, pick_pack_remarks, journal_id, journal_remarks, remarks,  created_by, bp_project_id
          ) VALUES (
            @vendor_id, @name, @request_no, @status, @request_date, @due_date, @document_date, @contact_person_id, @ship_to_id, @price_list_id, @from_warehouse_id, @to_warehouse_id, @sales_emp_id, @pick_pack_remarks, @journal_id, @journal_remarks, @remarks, @created_by, @bp_project_id
          ); SELECT SCOPE_IDENTITY() AS id;
        `);

      return result.recordset[0].id;
    } catch (err) {
      console.error('Error creating material transfer request:', err);
      throw new Error('Error creating material transfer request');
    }
  }

  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .query(`SELECT * FROM ${this.tablename}`);
      return result.recordset;
    } catch (err) {
      console.error('Error retrieving material transfer requests:', err);
      throw new Error('Error retrieving material transfer requests');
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
      const perPage = dataFilter.perPage || 10; // Default items per page
      const currentPage = dataFilter.currentPage || 1; // Default to page 1
      const offset = (currentPage - 1) * perPage;
  
      // Add pagination to the query
      query += ` ORDER BY request_date DESC, id DESC  OFFSET @offset ROWS FETCH NEXT @perPage ROWS ONLY`;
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
  static async getLastItem(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query(`SELECT TOP 1 request_no FROM ${this.tablename}   ORDER BY id DESC`);
      
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching material transfer request: ${error.message}`);
    }
  }
  
  static async getById(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`SELECT  [id]
        ,[vendor_id]
        ,[name]
        ,[request_no]
        ,[status]
        ,FORMAT(request_date, 'yyyy-MM-dd') as [request_date]
        ,FORMAT(due_date, 'yyyy-MM-dd') as [due_date]
        ,FORMAT(document_date, 'yyyy-MM-dd') as [document_date]
        ,[contact_person_id]
        ,[ship_to_id]
        ,[price_list_id]
        ,[from_warehouse_id]
        ,[to_warehouse_id]
        ,[sales_emp_id]
        ,[pick_pack_remarks]
        ,[journal_id]
        ,[journal_remarks]
        ,[remarks]
        ,[bp_project_id]
        ,[is_active] FROM ${this.tablename} WHERE id = @id`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching purchase receipt: ${error.message}`);
    }
  }

  static async update(id, data, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
      .input('id', sql.Int, id)
      .input('vendor_id', sql.Int, data.vendor_id)
      .input('name', sql.NVarChar(sql.MAX), data.name)
      .input('request_no', sql.Int, data.request_no)
      .input('status', sql.NVarChar(50), data.status)
      .input('request_date', sql.Date, data.request_date)
      .input('due_date', sql.Date, data.due_date)
      .input('document_date', sql.Date, data.document_date)
      .input('contact_person_id', sql.Int, data.contact_person_id)
      .input('ship_to_id', sql.Int, data.ship_to_id)
      .input('price_list_id', sql.Int, data.price_list_id)
      .input('from_warehouse_id', sql.Int, data.from_warehouse_id)
      .input('to_warehouse_id', sql.Int, data.to_warehouse_id)
      .input('sales_emp_id', sql.Int, data.sales_emp_id)
      .input('pick_pack_remarks', sql.Text, data.pick_pack_remarks)
      .input('journal_id', sql.Int, data.journal_id)
      .input('journal_remarks', sql.Text, data.journal_remarks)
      .input('remarks', sql.Text, data.remarks)
      .input('is_active', sql.TinyInt, data.is_active)
      .input('updated_by', sql.Int, data.updated_by)
      .input('bp_project_id', sql.Int, data.bp_project_id)
        
        .query(`
        UPDATE ${this.tablename} SET
        vendor_id = @vendor_id,
        name = @name,
        request_no = @request_no,
        status = @status,
        request_date = @request_date,
        due_date = @due_date,
        document_date = @document_date,
        contact_person_id = @contact_person_id,
        ship_to_id = @ship_to_id,
        price_list_id = @price_list_id,
        from_warehouse_id = @from_warehouse_id,
        to_warehouse_id = @to_warehouse_id,
        sales_emp_id = @sales_emp_id,
        pick_pack_remarks = @pick_pack_remarks,
        journal_id = @journal_id,
        journal_remarks = @journal_remarks,
        remarks = @remarks,
        is_active = @is_active,
        bp_project_id = @bp_project_id,
        updated_by = @updated_by
        
      WHERE id = @id
        `);

      return result.rowsAffected[0];
    } catch (err) {
      console.error('Error updating material transfer request:', err);
      throw new Error('Error updating material transfer request');
    }
  }

  static async delete(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
      return result.rowsAffected[0];
    } catch (err) {
      console.error('Error deleting material transfer request:', err);
      throw new Error('Error deleting material transfer request');
    }
  }

  static async getSearchDocumentNo(document_no, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('document_no', sql.Int, document_no)
        .query(`SELECT [id]
        ,[vendor_id]
        ,[name]
        ,[request_no]
        ,[status]
        ,FORMAT(request_date, 'yyyy-MM-dd') as [request_date]
        ,FORMAT(due_date, 'yyyy-MM-dd') as [due_date]
        ,FORMAT(document_date, 'yyyy-MM-dd') as [document_date]
        ,[contact_person_id]
        ,[ship_to_id]
        ,[price_list_id]
        ,[from_warehouse_id]
        ,[to_warehouse_id]
        ,[sales_emp_id]
        ,[pick_pack_remarks]
        ,[journal_id]
        ,[journal_remarks]
        ,[remarks]
        ,[bp_project_id]
        ,[is_active] FROM ${this.tablename} WHERE request_no = @document_no`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching ${this.tablename}: ${error.message}`);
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
                  WHERE document_id = 33 ORDER BY id DESC
                  UNION ALL
                  SELECT TOP 1 CAST((document_no +1) AS nvarchar) as document_no FROM ranked_invoices WHERE NOT EXISTS (
                        SELECT 1 FROM document_numbering WHERE document_id = 33 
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
}

module.exports = MaterialReceipt;
