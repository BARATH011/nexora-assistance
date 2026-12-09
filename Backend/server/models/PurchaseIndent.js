const getConnection = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');

class PurchaseIndent {
  static tablename = 'purchase_indents';
  static async create(data, req, transaction) {
    try {
      const pool = await getConnection(req);
      const request = transaction ? new sql.Request(transaction) : pool.request();
      const result = await request
        .input('location_id', sql.Int, data.location_id)
        .input('supplier_id', sql.Int, data.supplier_id || null)
        .input('name', sql.NVarChar, data.name || null)
        .input('indent_no', sql.NVarChar, data.indent_no)
        .input('status', sql.NVarChar, data.status)
        .input('document_date', sql.Date, data.document_date)
        .input('posting_date', sql.Date, data.posting_date)
        .input('due_date', sql.Date, data.due_date)
        .input('indent_for', sql.NVarChar, data.indent_for || null)
        .input('purchase_type', sql.NVarChar, data.purchase_type || null)
        .input('department_id', sql.Int, data.department_id || null)
        .input('prefered_by', sql.Int, data.prefered_by || null)
        .input('requested_by', sql.Int, data.requested_by || null)
        .input('remarks', sql.Text, data.remarks || null)
        .input('narration', sql.NVarChar, data.narration || null)
        .input('payment_term_id', sql.Int, data.payment_term_id || null)
        .input('bp_project_id', sql.Int, data.bp_project_id || null)
        .input('sales_order_id', sql.Int, data.sales_order_id || null)
        .input('branch_id', sql.Int, data.branch_id || null)
        .input('created_by', sql.Int, data.created_by)
        .input('mrs_no', sql.NVarChar, data.mrs_no || null)
        .input('mrs_date', sql.Date, data.mrs_date || null)
        .input('exchange_rate', sql.Float, data.exchange_rate || null)

        .query(`
          INSERT INTO [dbo].[purchase_indents] (
              [location_id], [supplier_id], [name], [indent_no], [status], 
              [document_date], [indent_for], [purchase_type], [department_id], [prefered_by], 
              [requested_by], [remarks], narration,  [created_by], [payment_term_id], 
              [bp_project_id], [sales_order_id], branch_id, posting_date, due_date,
              mrs_no,mrs_date,exchange_rate
          ) VALUES (
              @location_id, @supplier_id, @name, @indent_no, @status, 
              @document_date, @indent_for,  @purchase_type,@department_id, @prefered_by, 
              @requested_by, @remarks, @narration,  @created_by, 
              @payment_term_id, @bp_project_id, @sales_order_id, @branch_id, @posting_date, @due_date,
              @mrs_no,@mrs_date,@exchange_rate
          ); SELECT SCOPE_IDENTITY() AS id`);
      return result.recordset[0].id;
    } catch (error) {
      throw new Error(`Error creating purchase indent: ${error.message}`);
    }
  }

  static async getAll(status = 'All', req) {
    try {
      let query = `
      SELECT a.*, 
        (SELECT STUFF(
          (SELECT DISTINCT ', ' + 
              CASE 
                  WHEN rfq = 1 THEN 'RFQ' 
                  WHEN cash_purchase = 1 THEN 'Cash Purchase' 
                  WHEN purchase_order = 1 THEN 'Purchase Order'
                  ELSE ''
              END
          FROM purchase_indents_items 
          WHERE indent_id = a.id
          FOR XML PATH(''), TYPE).value('.', 'NVARCHAR(MAX)'), 1, 2, '') 
        ) AS indent_type 
      FROM ${this.tablename} AS a 
      WHERE 1=1
    `;

      const pool = await getConnection(req);
      const request = pool.request();

      if (status !== 'All') {
        query += ` AND status = @status`;
        request.input("status", sql.NVarChar, status);
      }

      const result = await request.query(query);
      return result.recordset;
    } catch (err) {
      console.error('Error retrieving Purchase Indent:', err);
      throw new Error('Error retrieving Purchase Indent');
    }
  }

  static async getAll_new(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query(` SELECT a.*, 
               (SELECT STUFF(
                  (SELECT DISTINCT ', ' + 
                      CASE 
                          WHEN rfq = 1 THEN 'RFQ' 
                          WHEN cash_purchase = 1 THEN 'Cash Purchase' 
                          WHEN purchase_order = 1 THEN 'Purchase Order'
                      END
                  FROM purchase_indents_items 
                  WHERE indent_id = a.id
                  FOR XML PATH(''), TYPE).value('.', 'NVARCHAR(MAX)'), 1, 2, '') 
              ) AS indent_type 
          FROM purchase_indents AS a   
        `);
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
        .query(`SELECT * FROM purchase_indents where supplier_id=@vendor_id and status ='Open'`);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching purchase enquiries: ${error.message}`);
    }
  }

  static async getLastItem(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()

        .query('SELECT indent_no FROM purchase_indents   ORDER BY id DESC');
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching purchase indent: ${error.message}`);
    }
  }
  static async getById(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('id', sql.Int, id)
        .query(`SELECT 
    A.[id], 
    A.[location_id],
    A.[supplier_id],
    A.[name],
    A.[indent_no],
    A.[status],
    FORMAT(A.document_date, 'yyyy-MM-dd') AS [document_date],
    FORMAT(A.posting_date, 'yyyy-MM-dd') AS [posting_date],
    FORMAT(A.due_date, 'yyyy-MM-dd') AS [due_date],
    A.[indent_for],
    A.[purchase_type],
    A.[department_id],
    A.[prefered_by],
    A.[requested_by],
    A.[payment_term_id],
    A.[bp_project_id],
    A.[sales_order_id],
    A.[branch_id],
    A.[remarks],
    A.[narration],
     A.[exchange_rate],
    A.[mrs_no],
    FORMAT(A.mrs_date, 'yyyy-MM-dd') AS [mrs_date],
    A.[is_active]
	,B.name AS warehouse_name,
   C.name AS payment_term_name,
       D.branch_name AS branch_name
FROM purchase_indents AS A
LEFT JOIN branch AS D ON D.id = A.branch_id
LEFT JOIN payment_terms AS C ON C.id = A.payment_term_id
LEFT JOIN location AS B ON B.id=A.[location_id] WHERE A.id = @id`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching purchase indent: ${error.message}`);
    }
  }

  static async update(id, data, req) {
    try {
      const pool = await getConnection(req);
      await pool.request()
        .input('id', sql.Int, id)
        .input('location_id', sql.Int, data.location_id)
        .input('supplier_id', sql.Int, data.supplier_id || null)
        .input('name', sql.NVarChar, data.name || null)
        .input('indent_no', sql.NVarChar, data.indent_no)
        .input('status', sql.NVarChar, data.status)
        .input('document_date', sql.Date, data.document_date)
        .input('posting_date', sql.Date, data.posting_date)
        .input('due_date', sql.Date, data.due_date)
        .input('indent_for', sql.NVarChar, data.indent_for || null)
        .input('purchase_type', sql.NVarChar, data.purchase_type || null)
        .input('department_id', sql.Int, data.department_id || null)
        .input('prefered_by', sql.Int, data.prefered_by || null)
        .input('requested_by', sql.Int, data.requested_by || null)
        .input('remarks', sql.Text, data.remarks || null)
        .input('narration', sql.NVarChar, data.narration || null)
        .input('payment_term_id', sql.Int, data.payment_term_id || null)
        .input('bp_project_id', sql.Int, data.bp_project_id || null)
        .input('sales_order_id', sql.Int, data.sales_order_id || null)
        .input('branch_id', sql.Int, data.branch_id || null)
        .input('is_active', sql.TinyInt, data.is_active)
        .input('updated_by', sql.Int, data.updated_by)
        .input('updated_at', sql.DateTime, data.updated_at || new Date())

        .input('mrs_no', sql.NVarChar, data.mrs_no || null)
        .input('mrs_date', sql.Date, data.mrs_date || null)
        .input('exchange_rate', sql.Float, data.exchange_rate || null)
        .query(`
            UPDATE [dbo].[purchase_indents]
            SET [location_id] = @location_id, [supplier_id] = @supplier_id, 
                [name] = @name, [indent_no] = @indent_no, [status] = @status, 
                [document_date] = @document_date, [indent_for] = @indent_for, [purchase_type] = @purchase_type, 
                [department_id] = @department_id, [prefered_by] = @prefered_by, 
                [requested_by] = @requested_by, [remarks] = @remarks, narration = @narration,
                [is_active] = @is_active,   [updated_by] = @updated_by, 
                [updated_at] = @updated_at, payment_term_id = @payment_term_id, bp_project_id = @bp_project_id, 
                sales_order_id = @sales_order_id, branch_id = @branch_id, posting_date = @posting_date, due_date = @due_date,exchange_rate = @exchange_rate
                mrs_no = @mrs_no ,mrs_date = @mrs_date
            WHERE [id] = @id
        `);
    } catch (error) {
      throw new Error(`Error updating purchase indents: ${error.message}`);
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
        .query('DELETE FROM purchase_indents WHERE id = @id');
    } catch (error) {
      throw new Error(`Error deleting purchase indents: ${error.message}`);
    }
  }

  static async getAllSearch(dataFilter, req) {
    try {
      console.log("dataFilter:", dataFilter);
      const pool = await getConnection(req);
      let query = `SELECT * FROM ${this.tablename} WHERE (document_date BETWEEN @startDate AND @endDate)`;
      let countQuery = `SELECT COUNT(*) AS totalRecords FROM ${this.tablename} WHERE (document_date BETWEEN @startDate AND @endDate)`;
      let request = pool.request();

      //       // Apply indent_no filter with LIKE condition only if it's provided
      // if (dataFilter.search !== null && dataFilter.search !== undefined && dataFilter.search !== '') {
      //   query += ` AND indent_no LIKE @indent_no`;
      //   countQuery += ` AND indent_no LIKE @indent_no`;
      //   request.input("indent_no", sql.NVarChar, `%${dataFilter.search}%`); // Use '%' for partial matching
      // }
      // Apply indent_no filter only if it's provided
      if (dataFilter.search !== null && dataFilter.search !== undefined && dataFilter.search !== '') {
        query += ` AND indent_no = @indent_no`;
        countQuery += ` AND indent_no = @indent_no`;
        request.input("indent_no", sql.Int, dataFilter.search);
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
      console.error('Error retrieving material indents:', err);
      throw new Error('Error retrieving material indents');
    }
  }

  //   static async getRelationsshipByParentId(id) {
  //     try {
  //         const pool = await getConnection(req);
  //         let result = await pool.request()
  //             .input('id', sql.Int, id)
  //             .query(`SELECT concat('pi', id) as id, id AS parent_id, indent_no as data_id, document_date as data_date, '' as data_amount FROM purchase_indents WHERE id = @id`);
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
      let query = `SELECT concat('pi', A.id) as id, A.id as parent_id,  A.indent_no as data_id, A.document_date as data_date, '' as data_amount, B.base_id, COUNT(B.id) as total_item_count
                  FROM purchase_indents AS A
                  JOIN purchase_indents_items AS B ON A.id = B.indent_id
                  WHERE A.id IN (${baseIds.map((id, index) => '@id' + index).join(', ')})
                  GROUP BY A.id, A.indent_no, A.document_date, B.base_id`

      // let query = `SELECT concat('pi', A.id) as id, A.id as parent_id,  A.indent_no as data_id, A.document_date as data_date, '' as data_amount, A.base_id, COUNT(B.child_id) as total_item_count
      //                 FROM vw_purchase_indents AS A

      //                 WHERE A.base_id IN (${baseIds.map((id, index) => '@id' + index).join(', ')})
      //                 GROUP BY A.id, A.indent_no, A.document_date, A.base_id`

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
      let query = `SELECT concat('pi', A.id) as id, A.id as parent_id,  A.indent_no as data_id, A.document_date as data_date, '' as data_amount, B.base_id, COUNT(B.id) as total_item_count
                  FROM purchase_indents AS A
                  JOIN purchase_indents_items AS B ON A.id = B.indent_id
                  WHERE A.id IN (${baseIds.map((id, index) => '@id' + index).join(', ')})
                  GROUP BY A.id, A.indent_no, A.document_date, B.base_id`

      // let query = `SELECT concat('pi', A.id) as id, A.id as parent_id,  A.indent_no as data_id, A.document_date as data_date, '' as data_amount, A.base_id, COUNT(A.child_id) as total_item_count
      //                 FROM vw_purchase_indents AS A

      //                 WHERE A.id IN (${baseIds.map((id, index) => '@id' + index).join(', ')})
      //                 GROUP BY A.id, A.indent_no, A.document_date, A.base_id`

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
        .input('document_no', sql.NVarChar, document_no)
        .query(`SELECT [id], [location_id]
          , [supplier_id]
          , [name]
          , [indent_no]
          , [status] 
          ,FORMAT(document_date, 'yyyy-MM-dd') as [document_date]
           ,FORMAT(posting_date, 'yyyy-MM-dd') as [posting_date]
          , [indent_for]
          , [department_id]
          , [prefered_by]
          , [requested_by]
          , [payment_term_id]
          , [bp_project_id]
          , [branch_id]
          , [remarks]
          , [narration]
          , [exchange_rate]
          , [mrs_no]
          , FORMAT(mrs_date, 'yyyy-MM-dd') as  [mrs_date]
          ,[is_active] FROM ${this.tablename} WHERE indent_no = @document_no`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching ${this.tablename}: ${error.message}`);
    }
  }

  static async getByMultipleIds(baseIds, req) {
    try {
      const pool = await getConnection(req);
      const request = await pool.request()
      let query = `SELECT 'Purchase Indent' as document_name, A.id as document_id, A.indent_no as document_no, A.document_date, A.total, A.discount_percent, A.tax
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
  //           status = 'Cancelled',  
  //          updated_by = @updated_by
  //        WHERE id = @id`);
  //   } catch (error) {
  //     throw new Error(`Error updating ${this.tablename}: ${error.message}`);
  //   }
  // }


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

  static async getmaterialconsolidated(start_date, end_date, req) {
    try {

      const pool = await getConnection(req);

      let query = `select  distinct
x.sort_code as 'GROUP CODE',
x.cost_center as 'COST CODE',
y.item_no as 'ITEM CODE',
CAST(y.name AS VARCHAR(MAX)) as 'ITEM DESCRIPTION',
w.name as 'UNIT',
z.code as 'JOB CODE',
a.mrs_no as 'SITE MR NUMBER',A.mrs_date AS 'SITE MR DATE',
a.indent_no as 'PI NUMBER',b.quantity as 'PI QTY',b.required_date as 'PI DATE', 
d.enquiry_no as 'PE NUMBER',c.quantity as 'PE QTY',c.created_at as 'PE DATE',
f.order_no as 'PO NUMBER',e.quantity as 'PO QTY',e.created_at as 'PO DATE',
h.name as 'SUPPLIER NAME',h.vendor_ref_no as 'SUPPLIER DO REF',h.valid_until as 'ACTUAL DO DATE',
h.receipt_no as 'GRN NUMBER',g.quantity as'GRN QTY',g.created_at as 'GRN DATE',g.total as 'GRN AMOUNT',
CAST(g.remarks AS VARCHAR(MAX)) as 'REMARKS'

,f.id as PO_ID
,d.id as PE_ID
,a.id as PI_ID
,h.id as PR_ID

from purchase_indents as a 
left join purchase_indents_items as b on b.indent_id=a.id
left join bp_project as z on z.id=a.bp_project_id
left join items as y on y.id=b.item_id 
left join cost_center as x on x.id=b.cost_center_id 
left join uom_groups as w on w.id=b.uom_code 



left join purchase_enquiry_items as c on c.item_id=b.item_id 
LEFT JOIN  purchase_enquiry AS d ON d.id = c.enquiry_id

left join purchase_orders_items as e on e.item_id=b.item_id 
LEFT JOIN  purchase_orders AS f ON f.id = e.order_id

left join purchase_receipt_items as g on g.item_id=b.item_id 
LEFT JOIN  purchase_receipt AS h ON h.id = g.receipt_id
where b.required_date BETWEEN @start_date AND @end_date
;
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
      console.error('Error retrieving getmaterialconsolidated:', err);
      throw new Error('Error retrieving getmaterialconsolidated report');
    }
  }


  static async getFirstLastNextPrevDocumentNo(document_id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('document_id', sql.Int, document_id)
        //         .query(`WITH ranked_invoices AS (
        //     SELECT 
        //         id,
        //         indent_no as document_no,
        //         ROW_NUMBER() OVER (ORDER BY id) AS row_num
        //     FROM ${this.tablename} 
        // ),
        // first_invoice AS (
        //     SELECT TOP 1 
        //         id AS first_id,
        //         indent_no AS first_document_no
        //     FROM ${this.tablename}
        //     ORDER BY id ASC
        // ),
        // last_invoice AS (
        //     SELECT TOP 1 
        //         id AS last_id,
        //         indent_no AS last_document_no
        //     FROM ${this.tablename}
        //     ORDER BY id DESC
        // ),
        // document_format AS (
        //     SELECT  
        //         TOP 1 CONCAT(
        //             prefix, 
        //             CASE WHEN is_year = 1 THEN CONCAT(seperator, year) ELSE '' END, 
        //             seperator, 
        //             RIGHT(CONCAT(REPLICATE('0', no_of_character), next_no), no_of_character),
        //             CASE WHEN suffix <> '' THEN CONCAT(seperator, suffix) ELSE '' END 
        //         ) AS document_no 
        //     FROM document_numbering 
        //     WHERE document_id = 42 ORDER BY id DESC
        //     UNION ALL
        //     SELECT TOP 1 document_no FROM ranked_invoices ORDER BY id DESC
        // ),
        // -- Extract numeric part from document_no for incrementing
        // numeric_document AS (
        //     SELECT TOP 1 
        //         document_no,
        //         CASE 
        //             WHEN ISNUMERIC(REVERSE(SUBSTRING(REVERSE(document_no), 1, PATINDEX('%[^0-9]%', REVERSE(document_no)) - 1))) = 1
        //             THEN CAST(REVERSE(SUBSTRING(REVERSE(document_no), 1, PATINDEX('%[^0-9]%', REVERSE(document_no)) - 1)) AS INT) + 1
        //             ELSE 1 
        //         END AS next_numeric,
        //         CASE 
        //             WHEN PATINDEX('%[^0-9]%', REVERSE(document_no)) > 1
        //             THEN REVERSE(SUBSTRING(REVERSE(document_no), PATINDEX('%[^0-9]%', REVERSE(document_no)), LEN(document_no)))
        //             ELSE document_no
        //         END AS prefix_part
        //     FROM ranked_invoices 
        //     ORDER BY id DESC
        // ),
        // next_document AS (
        //     SELECT 
        //         CONCAT(
        //             prefix_part,
        //             RIGHT(CONCAT(REPLICATE('0', LEN(document_no) - LEN(prefix_part)), next_numeric), 
        //                    LEN(document_no) - LEN(prefix_part))
        //         ) AS next_new_document_no
        //     FROM numeric_document
        // ),
        // -- Main query that handles empty results
        // final_result AS (
        //     SELECT 
        //         doc.id AS current_id,
        //         doc.current_document_no,
        //         doc.prev_id AS previous_id,
        //         doc.previous_document_no,
        //         doc.next_id,
        //         doc.next_document_no,
        //         first.first_id,
        //         first.first_document_no,
        //         last.last_id,
        //         last.last_document_no,
        //         nd.next_new_document_no
        //     FROM first_invoice first
        //     CROSS JOIN last_invoice last
        //     CROSS JOIN next_document nd
        //     LEFT JOIN (
        //         SELECT 
        //             curr.id,
        //             curr.document_no as current_document_no,
        //             prev.id AS prev_id,
        //             prev.document_no AS previous_document_no,
        //             nxt.id AS next_id,
        //             nxt.document_no AS next_document_no
        //         FROM ranked_invoices curr 
        //         LEFT JOIN ranked_invoices prev ON curr.row_num = prev.row_num + 1
        //         LEFT JOIN ranked_invoices nxt ON curr.row_num = nxt.row_num - 1
        //         WHERE curr.id = ''
        //     ) AS doc ON 1=1
        // )
        // SELECT 
        //     current_id,
        //     current_document_no,
        //     previous_id,
        //     previous_document_no,
        //     next_id,
        //     next_document_no,
        //     first_id,
        //     first_document_no,
        //     last_id,
        //     last_document_no,
        //     next_new_document_no
        // FROM final_result;`)
        .query(` WITH ranked_invoices AS (
                  SELECT 
                      id,
                      indent_no as document_no,
                      ROW_NUMBER() OVER (ORDER BY id) AS row_num
                  FROM ${this.tablename} 
              ),
              first_invoice AS (
                  SELECT TOP 1 
                      id AS first_id,
                      indent_no AS first_document_no
                  FROM ${this.tablename}
                  ORDER BY id ASC
              ),
              last_invoice AS (
                  SELECT TOP 1 
                      id AS last_id,
                      indent_no AS last_document_no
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
                  WHERE document_id = 42 ORDER BY id DESC
                   UNION ALL
                  SELECT TOP 1   CASE 
                      WHEN ISNUMERIC(document_no) = 1 
                      THEN CAST((CAST(document_no AS INT) + 1) AS NVARCHAR)
                      ELSE document_no
                  END AS document_no   FROM ranked_invoices ORDER BY id DESC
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


  ///Get Indent No///
  static async getIndentNo(POitems, req) {
    let pool;
    try {
      pool = await getConnection(req);


      const baseIds = POitems
        .filter(item => item.base_type === "quotation")
        .map(item => item.base_id);

      if (baseIds.length === 0) return [];

      console.log("Original base_ids:", baseIds);


      const uniqueBaseIds = [...new Set(baseIds)];


      const quotationQuery = `
            SELECT id, base_id FROM purchase_quotation_items 
            WHERE id IN (${uniqueBaseIds.map((_, i) => `@id${i}`).join(',')})
        `;



      const quotationRequest = pool.request();
      uniqueBaseIds.forEach((id, i) => {
        quotationRequest.input(`id${i}`, sql.Int, id);
      });

      const quotationResult = await quotationRequest.query(quotationQuery);

      console.log("quotationResult", quotationResult);



      const quotationMap = new Map(quotationResult.recordset.map(r => [r.id, r.base_id]));


      const result = baseIds.map(id => quotationMap.get(id)).filter(Boolean);

      console.log("resultquotation", result);

      const enquiryIdsToMatch = [...new Set(result)];

      if (enquiryIdsToMatch.length === 0) return [];

      const enquiryQuery = `
    SELECT base_id FROM purchase_enquiry_items 
    WHERE enquiry_id IN (${enquiryIdsToMatch.map((_, i) => `@eid${i}`).join(',')})
`;

      const enquiryRequest = pool.request();
      enquiryIdsToMatch.forEach((id, i) => {
        enquiryRequest.input(`eid${i}`, sql.Int, id);
      });

      const enquiryResult = await enquiryRequest.query(enquiryQuery);
      console.log("enquiryResult", enquiryResult);

      // Collect all base_ids (i.e., indent_ids)
      // const indentIds = enquiryResult.recordset.map(row => row.base_id).filter(Boolean);
      // console.log("indentIds", indentIds);

      // return indentIds;

      const indentIds = enquiryResult.recordset.map(row => row.base_id).filter(Boolean);

      // Make unique
      const uniqueIndentIds = [...new Set(indentIds)];

      return uniqueIndentIds;

    } catch (err) {
      console.error('Error retrieving Purchase Indent:', err);
      throw new Error('Error retrieving Purchase Indent');
    } finally {
      if (pool) await pool.close();
    }
  }
}

module.exports = PurchaseIndent;
