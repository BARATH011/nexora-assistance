const sql = require('mssql');
const getConnection = require('../server');

class MaterialReceipt {
  static tablename = 'material_receipt';

  static async create(data, req, transaction) {
    try {
      const pool = await getConnection(req);
     // const result = await pool.request()
        const request = transaction ? new sql.Request(transaction) : pool.request();
       const result = await request
        .input('receipt_no', sql.Int, data.receipt_no)
        .input('status', sql.NVarChar(50), data.status)
        .input('receipt_date', sql.Date, data.receipt_date || null)
        .input('posting_date', sql.Date, data.posting_date || null)
        .input('document_date', sql.Date, data.document_date || null)
        .input('name', sql.NVarChar(sql.MAX), data.name || null)
        .input('price_list_id', sql.Int, data.price_list_id || null)
        .input('ref1', sql.NVarChar(50), data.ref1 || null)
        .input('ref2', sql.NVarChar(50), data.ref2 || null)
        .input('total', sql.Float, data.total  || null)
        .input('remarks', sql.Text, data.remarks  || null)
        .input('journal_remark', sql.NVarChar(50), data.journal_remark  || null)
        .input('is_active', sql.TinyInt, data.is_active)
        .input('created_by', sql.Int, data.created_by)
        .input('bp_project_id', sql.Int, data.bp_project_id  || null)

         .input('bp_type', sql.NVarChar, data.bp_type?.toString()  || null)
         .input('vendor_id', sql.Int, data.vendor_id || null)
         .input('vendor_name', sql.NVarChar, data.vendor_name || null)
        //  .input('contact_person_id', sql.NVarChar, data?.contact_person_id != "" ? data?.contact_person_id.toString() : null || null)
        .input('contact_person_id', sql.NVarChar,   data?.contact_person_id?.toString()  || null)

        .query(`
          INSERT INTO ${this.tablename} (
            receipt_no, status, receipt_date, posting_date, document_date, name, price_list_id, ref1, ref2, total, remarks, 
            journal_remark, is_active, created_by, bp_project_id
            ,bp_type,vendor_id,vendor_name,contact_person_id
          )  VALUES (
            @receipt_no, @status, @receipt_date, @posting_date, @document_date, @name, @price_list_id, @ref1, @ref2, @total, 
            @remarks, @journal_remark, @is_active, @created_by, @bp_project_id
            ,@bp_type,@vendor_id,@vendor_name,@contact_person_id
          ); SELECT SCOPE_IDENTITY() AS id;
        `);

      return result.recordset[0].id;
    } catch (err) {
      console.error('Error creating material receipt:', err);
      throw new Error('Error creating material receipt');
    }
  }

  static async getAllSearch(dataFilter, req) {
    try {
      console.log("dataFilter:", dataFilter);
      const pool = await getConnection(req);
      let query = `SELECT * FROM ${this.tablename} WHERE (receipt_date BETWEEN @startDate AND @endDate)`;
      let countQuery = `SELECT COUNT(*) AS totalRecords FROM ${this.tablename} WHERE (receipt_date BETWEEN @startDate AND @endDate)`;
      let request = pool.request();
  
      // Apply receipt_no filter only if it's provided
      if (dataFilter.search !== null && dataFilter.search !== undefined && dataFilter.search !== '') {
        query += ` AND receipt_no = @receipt_no`;
        countQuery += ` AND receipt_no = @receipt_no`;
        request.input("receipt_no", sql.Int, dataFilter.search);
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
      query += ` ORDER BY receipt_date DESC, id DESC OFFSET @offset ROWS FETCH NEXT @perPage ROWS ONLY`;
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
  
  

  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .query(`SELECT * FROM ${this.tablename}`);
      return result.recordset;
    } catch (err) {
      console.error('Error retrieving material receipts:', err);
      throw new Error('Error retrieving material receipts');
    }
  }

  static async getLastItem(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query(`SELECT TOP 1 receipt_no FROM ${this.tablename}   ORDER BY id DESC`);
      
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching purchase receipt: ${error.message}`);
    }
  }
  
  static async getById(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`SELECT 
    A.[id],
    A.[receipt_no],
    A.[status],
    FORMAT(A.receipt_date, 'yyyy-MM-dd') as [receipt_date],
    FORMAT(A.posting_date, 'yyyy-MM-dd') as [posting_date],
    FORMAT(A.document_date, 'yyyy-MM-dd') as [document_date],
    A.[price_list_id],
    A.[ref1],
    A.[ref2],
    A.[total],
    A.[remarks],
    A.[journal_id],
    A.[journal_remark],
    A.[bp_project_id],
    A.[is_active],
    A.bp_type,
    A.vendor_id,
     C.code AS VendorCode,
    A.vendor_name,
    A.contact_person_id,
 CASE 
        WHEN A.bp_type = 1 THEN 'Customer'
        WHEN A.bp_type = 2 THEN 'Vendor'
        ELSE 'Unknown'
    END AS bp_type_name,
	CONCAT(B.first_name,' ',B.last_name) AS contact_person_name
FROM ${this.tablename} AS A
LEFT JOIN bp_contact_person AS B ON B.id=A.contact_person_id
LEFT JOIN businesspartners AS C ON C.id=A.vendor_id
WHERE A.id = @id`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching purchase receipt: ${error.message}`);
    }
  }
  static async updateJournalID(id, journal_id, req, transaction){
    try {
      const pool = await getConnection(req);
      //const result = await pool.request()
       const request = transaction ? new sql.Request(transaction) : pool.request();
       const result = await request.input('id', sql.Int, id)
        .input('journal_id', sql.Int, journal_id)
        .query(`
        UPDATE ${this.tablename} SET
        journal_id = @journal_id
          WHERE id = @id
          `);

        return result.rowsAffected[0];
      } catch (err) {
        console.error('Error updating material receipt:', err);
        throw new Error('Error updating material receipt');
      }
  }

  static async update(id, data, req, transaction) {
    try {
      const pool = await getConnection(req);
      const request = transaction ? new sql.Request(transaction) : pool.request();
     // const result = await pool.request()
     const result = await request
        .input('id', sql.Int, id)
        .input('receipt_no', sql.Int, data.receipt_no)
        .input('status', sql.NVarChar(50), data.status)
        .input('receipt_date', sql.Date, data.receipt_date)
        .input('posting_date', sql.Date, data.posting_date)
        .input('document_date', sql.Date, data.document_date)
        .input('name', sql.NVarChar(sql.MAX), data.name || null)
        .input('price_list_id', sql.Int, data.price_list_id || null)
        .input('ref1', sql.NVarChar(50), data.ref1 || null)
        .input('ref2', sql.NVarChar(50), data.ref2 || null)
        .input('total', sql.Float, data.total || null)
        .input('remarks', sql.Text, data.remarks || null)
        .input('journal_remark', sql.NVarChar(50), data.journal_remark || null)
        .input('is_active', sql.TinyInt, data.is_active)
        .input('updated_by', sql.Int, data.updated_by || null)
        .input('bp_project_id', sql.Int, data.bp_project_id || null)

         .input('bp_type', sql.NVarChar, data.bp_type || null)
         .input('vendor_id', sql.Int, data.vendor_id || null)
         .input('vendor_name', sql.NVarChar, data.vendor_name || null)
         .input('contact_person_id', sql.NVarChar, data?.contact_person_id != "" ? data?.contact_person_id.toString() : null || null)

        .query(`
          UPDATE ${this.tablename} SET
            receipt_no = @receipt_no,
            status = @status,
            receipt_date = @receipt_date,
            posting_date = @posting_date,
            document_date = @document_date,
            name = @name,
            price_list_id = @price_list_id,
            ref1 = @ref1,
            ref2 = @ref2,
            total = @total,
            remarks = @remarks,
            journal_remark = @journal_remark,
            is_active = @is_active,
            bp_project_id = @bp_project_id,
            updated_by = @updated_by
            ,bp_type=@bp_type
            ,vendor_id=@vendor_id
            ,vendor_name=@vendor_name
            ,contact_person_id=@contact_person_id
           
          WHERE id = @id
        `);

      return result.rowsAffected[0];
    } catch (err) {
      console.error('Error updating material receipt:', err);
      throw new Error('Error updating material receipt');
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
      console.error('Error deleting material receipt:', err);
      throw new Error('Error deleting material receipt');
    }
  }


    static async cancelEntry(id, userId, req)  {
    try {
  const pool = await getConnection(req);
  const result = await pool.request()
    .input('id', sql.Int, id)
    .input('updated_by', sql.Int, userId)
    .query(`
      UPDATE material_receipt
      SET status = 'Cancelled',
         
          updated_by = @updated_by,
          updated_at = GETDATE()
      WHERE id = @id
    `);
  return result.rowsAffected[0];
    } catch (err) {
      console.error('Error cancel material receipt:', err);
      throw new Error('Error cancel material receipt');
    }
  }

  static async getSearchDocumentNo(document_no, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('document_no', sql.Int, document_no)
        .query(`SELECT [id]
        ,[receipt_no]
        ,[status]
        ,FORMAT(receipt_date, 'yyyy-MM-dd') as [receipt_date]
        ,FORMAT(posting_date, 'yyyy-MM-dd') as [posting_date]
        ,FORMAT(document_date, 'yyyy-MM-dd') as [document_date]
        
        ,[price_list_id]
        ,[ref1]
        ,[ref2]
        ,[total]
        ,[remarks]
        ,[journal_id]
        ,[journal_remark]
        ,[bp_project_id]
        ,[is_active] 
        ,bp_type,vendor_id,vendor_name,contact_person_id
        FROM ${this.tablename} WHERE receipt_no = @document_no`);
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
                  WHERE document_id = 31 ORDER BY id DESC
                  UNION ALL
                  SELECT TOP 1 CAST((document_no +1) AS nvarchar) as document_no FROM ranked_invoices WHERE NOT EXISTS (
                        SELECT 1 FROM document_numbering WHERE document_id = 31 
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
  static async getMaterialReceiptReport(dataFilter, req) {
    try {
      const pool = await getConnection(req);

      let query = `
        SELECT 
          mr.id,
          mr.receipt_no,
          mr.receipt_date,
          mr.posting_date,
          mr.document_date,
          mr.status,
          mr.vendor_name,
          mri.item_id,
          (SELECT name FROM items WHERE id = mri.item_id) as item_name,
          mri.quantity,
          mri.unit_price,
          mri.total as line_total,
          mri.remarks as item_remarks,
          mr.created_at
        FROM material_receipt mr
        LEFT JOIN material_receipt_items mri ON mr.id = mri.parent_id
        WHERE (mr.receipt_date BETWEEN @startDate AND @endDate)
          AND mri.id IS NOT NULL
      `;

      let countQuery = `
        SELECT COUNT(*) AS totalRecords 
        FROM material_receipt mr
        LEFT JOIN material_receipt_items mri ON mr.id = mri.parent_id
        WHERE (mr.receipt_date BETWEEN @startDate AND @endDate)
          AND mri.id IS NOT NULL
      `;

      let request = pool.request();

      if (dataFilter.search !== null && dataFilter.search !== undefined && dataFilter.search !== '') {
        query += ` AND mr.receipt_no LIKE @search`;
        countQuery += ` AND mr.receipt_no LIKE @search`;
        request.input("search", sql.NVarChar, `%${dataFilter.search}%`);
      }

      if (dataFilter.status && dataFilter.status !== 'All') {
        query += ` AND mr.status = @status`;
        countQuery += ` AND mr.status = @status`;
        request.input("status", sql.NVarChar, dataFilter.status);
      }

      request
        .input("startDate", sql.Date, dataFilter.startDate)
        .input("endDate", sql.Date, dataFilter.endDate);

      const perPage = dataFilter.perPage || 50;
      const currentPage = dataFilter.currentPage || 1;
      const offset = (currentPage - 1) * perPage;

      query += ` ORDER BY mr.id DESC, mri.id ASC OFFSET @offset ROWS FETCH NEXT @perPage ROWS ONLY`;
      request
        .input("offset", sql.Int, offset)
        .input("perPage", sql.Int, perPage);

      const countResult = await request.query(countQuery);
      const totalRecords = countResult.recordset[0].totalRecords;
      const totalPages = Math.ceil(totalRecords / perPage);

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
      console.error('Error retrieving material receipt report:', err);
      throw new Error('Error retrieving material receipt report: ' + err.message);
    }
  }
}

module.exports = MaterialReceipt;
