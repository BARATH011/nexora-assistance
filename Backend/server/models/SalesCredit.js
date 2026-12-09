const getConnection = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');

class SalesCredit {
    static tablename = 'sales_creditmemo';

    static async create(data, req, transaction) {
        try {
            const pool = await getConnection(req);
            const request = transaction ? new sql.Request(transaction) : pool.request();
            const result = await request
                .input('customer_id', sql.Int, data.customer_id)
                .input('credit_no', sql.NVarChar, data.credit_no)
                .input('status', sql.NVarChar, data.status)
                .input('credit_date', sql.Date, data.credit_date)
                .input('posting_date', sql.Date, data.posting_date)
                .input('due_date', sql.Date, data.due_date)
                .input('name', sql.NVarChar, data.name)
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
                .input('created_by', sql.Int, data.created_by)
                .input('freight', sql.Float, data.freight)
                .input('applied_amount', sql.Float, data.applied_amount)
                .input('paid_amount', sql.Float, data.paid_amount)
                .input('balance_amount', sql.Float, data.total)
                .input('branch_id', sql.Int, data.branch_id || null)
                .input('currency_type', sql.NVarChar, data.currency_type || null)
                .input('currency_id', sql.Int, data.currency_id || null)
                .input('gross_amount', sql.Float, data.gross_amount || null)
                .input('freight_tax_amount', sql.Float, data.freight_tax_amount || null)
                .input('reason_id', sql.Int, data.reason_id || null)
                .input('narration', sql.NVarChar, data.narration || null)
                .input('exchange_rate', sql.Float, data.exchange_rate || null)
                .input('branch_showroom_id', sql.Int, data.branch_showroom_id || null)
   .input('is_internal_reconsilation', sql.Bit, data.is_internal_reconsilation || 0)
    .input('customer_order_no', sql.NVarChar, data.customer_order_no || null)
                .query(`INSERT INTO ${SalesCredit.tablename} (
                    customer_id, credit_no, status, credit_date, posting_date, due_date, name, contact_person_id,
                    payment_term_id, bp_project_id, sales_emp_id, owner_id, sub_total, discount_percent,
                    discount, tax, round_off, total, remarks, created_by, freight, applied_amount, paid_amount, 
                    balance_amount, branch_id, currency_id, gross_amount, freight_tax_amount, reason_id, narration,
                     currency_type,exchange_rate, branch_showroom_id, is_internal_reconsilation, customer_order_no
                ) VALUES (
                    @customer_id, @credit_no, @status, @credit_date, @posting_date, @due_date, @name, @contact_person_id,
                    @payment_term_id, @bp_project_id, @sales_emp_id, @owner_id, @sub_total, @discount_percent,
                    @discount, @tax, @round_off, @total, @remarks, @created_by, @freight, @applied_amount, @paid_amount, 
                    @balance_amount, @branch_id, @currency_id, @gross_amount, @freight_tax_amount, @reason_id, @narration,
                     @currency_type,@exchange_rate, @branch_showroom_id, @is_internal_reconsilation, @customer_order_no
                ); SELECT SCOPE_IDENTITY() AS id`);
            return result.recordset[0].id;
        } catch (error) {
            throw new Error(`Error creating sales credit: ${error.message}`);
        }
    }

    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT * FROM ${SalesCredit.tablename}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching sales credit: ${error.message}`);
        }
    }

    static async getLastItem(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`SELECT credit_no FROM ${SalesCredit.tablename} ORDER BY id DESC`);
            return result.recordset.length > 0 ? result.recordset[0] : null;
        } catch (error) {
            throw new Error(`Error fetching last sales credit: ${error.message}`);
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
      A.[credit_no],
      A.[status],
      FORMAT(A.credit_date, 'yyyy-MM-dd') AS [credit_date],
      FORMAT(A.posting_date, 'yyyy-MM-dd') AS [posting_date],
      FORMAT(A.due_date, 'yyyy-MM-dd') AS [due_date],
      A.[name],
      A.[contact_person_id],
      A.[customer_ref_no],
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
      A.[is_active],
      A.[created_by],
      A.[created_at],
      A.[updated_by],
      A.[updated_at],
      A.[freight],
      A.[applied_amount],
      A.[paid_amount],
      A.[balance_amount],
      A.[branch_id],
      A.[currency_id],
      A.[currency_type],
      A.[journal_id],
      A.[gross_amount],
      A.[freight_tax_amount],
      A.[reason_id],
      A.[narration]
   ,A.exchange_rate
   ,A.branch_showroom_id
   ,A.is_internal_reconsilation
   ,A.customer_order_no
	,B.branch_name AS BranchName
	,C.name AS PaymentName
  ,CONCAT(D.first_name, ' ', D.last_name) AS ContactPersonName
  ,E.name AS CurrencyName
  ,F.company_name AS CompanyName
  ,G.name AS BranchShowroomName
FROM ${this.tablename} AS A
LEFT JOIN branch AS B ON B.id=A.branch_id
LEFT JOIN payment_terms AS C ON C.id=A.[payment_term_id]
LEFT JOIN bp_contact_person AS D ON D.id=A.contact_person_id
LEFT JOIN currency AS E ON E.id=A.currency_id
LEFT JOIN company_details AS F ON F.id=A.branch_id
LEFT JOIN branch_details AS G ON G.id=A.branch_showroom_id
WHERE A.id = @id;
`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching sales credit by ID: ${error.message}`);
        }
    }

    static async update(id, data, req, transaction) {
        try {
            const pool = await getConnection(req);
            const request = transaction ? new sql.Request(transaction) : pool.request();
            await request
                .input('id', sql.Int, id)
                .input('customer_id', sql.Int, data.customer_id)
                .input('credit_no', sql.NVarChar, data.credit_no)
                .input('status', sql.NVarChar, data.status)
                .input('credit_date', sql.Date, data.credit_date)
                .input('posting_date', sql.Date, data.posting_date)
                .input('due_date', sql.Date, data.posting_date)
                .input('name', sql.NVarChar, data.name)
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
                .input('branch_id', sql.Int, data.branch_id || null)
                .input('currency_type', sql.NVarChar, data.currency_type || null)
                .input('currency_id', sql.Int, data.currency_id || null)
                .input('is_active', sql.TinyInt, data.is_active)
                .input('updated_by', sql.Int, data.updated_by)
                .input('freight', sql.Float, data.freight)
                .input('applied_amount', sql.Float, data.applied_amount)
                .input('paid_amount', sql.Float, data.paid_amount)
                .input('balance_amount', sql.Float, data.balance_amount)
                .input('gross_amount', sql.Float, data.gross_amount || null)
                .input('freight_tax_amount', sql.Float, data.freight_tax_amount || null)
                .input('reason_id', sql.Int, data.reason_id || null)
                .input('narration', sql.NVarChar, data.narration || null)
                .input('exchange_rate', sql.Float, data.exchange_rate || null)
                .input('branch_showroom_id', sql.Int, data.branch_showroom_id || null)
                .input('is_internal_reconsilation', sql.Bit, data.is_internal_reconsilation || 0)
                .input('customer_order_no', sql.NVarChar, data.customer_order_no || null)
                .query(`UPDATE ${SalesCredit.tablename} SET
                    customer_id = @customer_id, credit_no = @credit_no, status = @status, credit_date = @credit_date,
                    posting_date = @posting_date,  due_date = @due_date,  name = @name, contact_person_id = @contact_person_id,
                    payment_term_id = @payment_term_id, bp_project_id = @bp_project_id, sales_emp_id = @sales_emp_id,
                    owner_id = @owner_id, sub_total = @sub_total, discount_percent = @discount_percent, discount = @discount,
                    tax = @tax, round_off = @round_off, total = @total, remarks = @remarks, is_active = @is_active,
                    updated_by = @updated_by, freight = @freight,  applied_amount = @applied_amount,
                    paid_amount = @paid_amount,  balance_amount = @balance_amount ,  branch_id =  @branch_id, currency_id = @currency_id, 
                    gross_amount = @gross_amount, freight_tax_amount = @freight_tax_amount,  
                    reason_id = @reason_id, narration = @narration, currency_type = @currency_type
                    exchange_rate=@exchange_rate, branch_showroom_id = @branch_showroom_id, is_internal_reconsilation = @is_internal_reconsilation, customer_order_no = @customer_order_no
                WHERE id = @id`);
        } catch (error) {
            throw new Error(`Error updating sales credit: ${error.message}`);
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
                .query(`DELETE FROM ${SalesCredit.tablename} WHERE id = @id`);
        } catch (error) {
            throw new Error(`Error deleting sales credit: ${error.message}`);
        }
    }

    static async getAllSearch(dataFilter, req) {
        try {
            console.log("dataFilter:", dataFilter);
            const pool = await getConnection(req);
            let query = `SELECT * FROM ${this.tablename} WHERE (credit_date BETWEEN @startDate AND @endDate)`;
            let countQuery = `SELECT COUNT(*) AS totalRecords FROM ${this.tablename} WHERE (credit_date BETWEEN @startDate AND @endDate)`;
            let request = pool.request();

            // Apply credit_no filter only if it's provided
            if (dataFilter.search !== null && dataFilter.search !== undefined && dataFilter.search !== '') {
                query += ` AND credit_no = @credit_no`;
                countQuery += ` AND credit_no = @credit_no`;
                request.input("credit_no", sql.Int, dataFilter.search);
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
            console.error('Error retrieving material credits:', err);
            throw new Error('Error retrieving material credits');
        }
    }

    static async getRelationsshipByParentId(baseIds, req) {
        try {
            const pool = await getConnection(req);


            const request = await pool.request()
            // let query = `SELECT concat('scm', A.id) as id, A.id as parent_id,  A.credit_no as data_id, A.credit_date as data_date, A.total as data_amount, B.base_id, COUNT(B.id) as total_item_count
            //             FROM sales_creditmemo AS A
            //             JOIN sales_creditmemo_items AS B ON A.id = B.creditmemo_id
            //             WHERE B.base_id IN (${baseIds.map((id, index) => '@id' + index).join(', ')})
            //             GROUP BY A.id, A.credit_no, A.credit_date, A.total, B.base_id`

            let query = `SELECT concat('scm', A.id) as id, A.id as parent_id,  A.credit_no as data_id, A.credit_date as data_date, A.total as data_amount, A.base_id, COUNT(A.child_id) as total_item_count
            FROM vw_sales_creditmemo AS A
           
            WHERE A.base_id IN (${baseIds.map((id, index) => '@id' + index).join(', ')})
            GROUP BY A.id, A.credit_no, A.credit_date, A.total, A.base_id`

            // Bind the parameters dynamically
            baseIds.forEach((id, index) => {
                request.input('id' + index, sql.Int, id);
            });

            // Execute the query
            let result = await request.query(query);
            return result.recordset;
        } catch (err) {
            console.error('Error fetching purchase credit item by indent_id ID:', err);
            throw new Error('Error fetching purchase credit item by indent_id ID');
        }
    }

    static async getRelationsshipById(baseIds, req) {
        try {
            const pool = await getConnection(req);


            const request = await pool.request()
            let query = `SELECT concat('scm', A.id) as id, A.id as parent_id,  A.credit_no as data_id, A.credit_date as data_date, A.total as data_amount, A.base_id, COUNT(A.child_id) as total_item_count
            FROM vw_sales_creditmemo AS A
           
            WHERE A.id IN (${baseIds.map((id, index) => '@id' + index).join(', ')})
            GROUP BY A.id, A.credit_no, A.credit_date, A.total, A.base_id`;



            // Bind the parameters dynamically
            baseIds.forEach((id, index) => {
                request.input('id' + index, sql.Int, id);
            });

            // Execute the query
            let result = await request.query(query);
            return result.recordset;
        } catch (err) {
            console.error('Error fetching purchase credit item by indent_id ID:', err);
            throw new Error('Error fetching purchase credit item by indent_id ID');
        }
    }

    static async getSearchDocumentNo(document_no, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('document_no', sql.NVarChar, document_no)
                .query(`SELECT [id], [customer_id], [credit_no], [status], FORMAT(credit_date, 'yyyy-MM-dd') as [credit_date],
            FORMAT(posting_date, 'yyyy-MM-dd') as [posting_date],[name]
      ,[contact_person_id]
      ,[customer_ref_no]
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
      ,[is_active]
      ,[created_by]
      ,[created_at]
      ,[updated_by]
      ,[updated_at]
      ,[freight]
      ,[applied_amount]
      ,[paid_amount]
      ,[balance_amount]
      ,[branch_id]
      ,[currency_id]
      ,currency_type
      ,[journal_id]
      ,[gross_amount]
      ,[freight_tax_amount]
      ,exchange_rate, branch_showroom_id, is_internal_reconsilation, customer_order_no
             FROM ${this.tablename} WHERE credit_no = @document_no`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching ${this.tablename}: ${error.message}`);
        }
    }

    static async getByMultipleIds(baseIds, req) {
        try {
            const pool = await getConnection(req);
            const request = await pool.request()
            let query = `SELECT 'Sales Credit Memo' as document_name, A.id as document_id, A.credit_no as document_no, A.credit_date as document_date, A.total, A.discount_percent, A.tax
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
                      credit_no as document_no,
                      ROW_NUMBER() OVER (ORDER BY id) AS row_num
                  FROM ${this.tablename} 
              ),
              first_invoice AS (
                  SELECT TOP 1 
                      id AS first_id,
                      credit_no AS first_document_no
                  FROM ${this.tablename}
                  ORDER BY id ASC
              ),
              last_invoice AS (
                  SELECT TOP 1 
                      id AS last_id,
                      credit_no AS last_document_no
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
                  WHERE document_id = 41 ORDER BY id DESC
                  UNION ALL
                  SELECT TOP 1 CAST((document_no +1) AS nvarchar) as document_no FROM ranked_invoices WHERE NOT EXISTS (
                        SELECT 1 FROM document_numbering WHERE document_id = 41 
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

    static async getCreditByVendor(vendor_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('vendor_id', sql.Int, vendor_id)
                .query(`SELECT [id], [customer_id],  '' as [transaction_type]
          ,[credit_no] as document_no
          ,'1 of 1' as [installment]
          ,[status]
          ,'SCM' as [document_type]
          ,FORMAT(credit_date, 'yyyy-MM-dd') as [document_date]
          ,'' as [arrears]
          ,'' AS overdue_days
          ,[id] as [invoice_id]
          ,[sub_total]
          ,total
          ,[balance_amount] * -1 as [balance_due]
          ,'' as [blocked]
          ,[discount_percent] as [cash_discount_percent]
          ,[round_off] as [total_rounding]
          ,[balance_amount] * -1 as [total_payment]
          ,'' as [distr_rule]
         FROM ${this.tablename} where customer_id=@vendor_id and status ='Open' AND balance_amount != 0`);

            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching purchase invoice: ${error.message}`);
        }
    }

    static async getOPCreditByVendor(vendor_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('vendor_id', sql.Int, vendor_id)
                .query(`SELECT [id], [customer_id],  '' as [transaction_type]
          ,[credit_no] as document_no
          ,'1 of 1' as [installment]
          ,[status]
          ,'SCM' as [document_type]
          ,FORMAT(credit_date, 'yyyy-MM-dd') as [document_date]
          ,'' as [arrears]
          ,'' AS overdue_days
          ,[id] as [invoice_id]
          ,[sub_total]
          ,total
          ,[balance_amount] as [balance_due]
          ,'' as [blocked]
          ,[discount_percent] as [cash_discount_percent]
          ,[round_off] as [total_rounding]
          ,[balance_amount] as [total_payment]
          ,'' as [distr_rule]
         FROM ${this.tablename} where customer_id=@vendor_id and status ='Open' AND balance_amount != 0`);

            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching purchase invoice: ${error.message}`);
        }
    }

    static async updatePayments(data, req, transaction) {
        try {
            console.log("data:", data);
            let applied_amount = 0;
            let paid_amount = data.total_payment || 0;
            console.log("paid_amount:", paid_amount);
            console.log("balance_due :", data?.balance_due);
            let balance_amount = parseFloat(data?.balance_due) - parseFloat(paid_amount);

            console.log("balance_amount :", balance_amount);
            const pool = await getConnection(req);
            //applied_amount = @applied_amount,
            let request = (transaction ? new sql.Request(transaction) : pool.Request())
            const result = await request
                .input('id', sql.Int, data.id)
                .input('applied_amount', sql.Float, applied_amount)
                .input('paid_amount', sql.Float, paid_amount)
                .input('balance_amount', sql.Float, balance_amount)
                .query(`UPDATE ${this.tablename} SET
                   paid_amount = ISNULL(paid_amount, 0) + @paid_amount,
                   balance_amount = @balance_amount
                 WHERE id = @id
             `);

            return result.rowsAffected[0];
        } catch (err) {
            console.error('Error updating outgoing payment:', err);
            throw new Error('Error updating outgoing payment');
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

  static async getSalesCreditBranchReport(dataFilter, userId, req) {
    try {
      const pool = await getConnection(req);
      const User = require('./User');

      let query = `
        SELECT 
          scm.id,
          scm.id AS credit_id,
          scm.credit_no,
          scm.credit_date,
          scm.posting_date,
          scm.due_date,
          scm.status AS order_status,
          scm.customer_id,
          cust.code AS customer_code,
          ISNULL(cust.name, scm.name) AS customer_name,
          scm.branch_showroom_id,
          bd.name AS branch_name,
          scm.branch_id,
          cd.company_name AS company_name,
          scm.sales_emp_id,
          LTRIM(RTRIM(ISNULL(e.first_name, '') + ' ' + ISNULL(e.last_name, ''))) AS sales_employee_name,
          CAST(ISNULL(scm.sub_total, 0) AS DECIMAL(18, 2)) AS mrp_price,
          CAST(ISNULL(scm.sub_total, 0) AS DECIMAL(18, 2)) AS sub_total,
          CAST(ISNULL(scm.discount_percent, 0) AS DECIMAL(18, 2)) AS discount_percent,
          CAST(ISNULL(scm.discount, 0) AS DECIMAL(18, 2)) AS discount,
          CAST(ISNULL(scm.gross_amount, 0) AS DECIMAL(18, 2)) AS gross_amount,
          CAST(ISNULL(scm.freight, 0) AS DECIMAL(18, 2)) AS freight,
          CAST(ISNULL(scm.tax, 0) AS DECIMAL(18, 2)) AS tax,
          CAST(ISNULL(scm.tax, 0) AS DECIMAL(18, 2)) AS tax_amount,
          CAST(ISNULL(scm.round_off, 0) AS DECIMAL(18, 2)) AS round_off,
          CAST(ISNULL(scm.total, 0) AS DECIMAL(18, 2)) AS total,
          CAST(ISNULL(scm.total, 0) AS DECIMAL(18, 2)) AS grand_total,
          CAST(ISNULL(scm.applied_amount, 0) AS DECIMAL(18, 2)) AS applied_amount,
          CAST(ISNULL(scm.paid_amount, 0) AS DECIMAL(18, 2)) AS paid_amount,
          CAST(ISNULL(scm.balance_amount, 0) AS DECIMAL(18, 2)) AS balance_amount,
          scm.remarks,
          scm.narration,
          CAST(ISNULL(items_agg.total_quantity, 0) AS DECIMAL(18, 2)) AS total_quantity
        FROM sales_creditmemo scm
        LEFT JOIN businesspartners cust ON scm.customer_id = cust.id
        LEFT JOIN branch_details bd ON scm.branch_showroom_id = bd.id
        LEFT JOIN branch b ON scm.branch_id = b.id
        LEFT JOIN company_details cd ON b.company_id = cd.id
        LEFT JOIN employee e ON scm.sales_emp_id = e.id
        OUTER APPLY (
          SELECT 
            SUM(scmi.quantity) AS total_quantity
          FROM sales_creditmemo_items scmi
          WHERE scmi.creditmemo_id = scm.id
        ) items_agg
        WHERE 1 = 1
      `;

      let request = pool.request();

      if (dataFilter.startDate && dataFilter.endDate) {
        query += ` AND scm.credit_date >= @startDate AND scm.credit_date <= @endDate`;
        request.input("startDate", sql.Date, dataFilter.startDate);
        request.input("endDate", sql.Date, dataFilter.endDate);
      } else if (dataFilter.startDate) {
        query += ` AND scm.credit_date >= @startDate`;
        request.input("startDate", sql.Date, dataFilter.startDate);
      } else if (dataFilter.endDate) {
        query += ` AND scm.credit_date <= @endDate`;
        request.input("endDate", sql.Date, dataFilter.endDate);
      }

      // Determine if current user has Management / Admin / Super access
      const currentUserId = Number(userId);
      let isManagementOrAdmin = false;
      let userEmpId = null;

      // Full access / management user IDs
      if ([1, 21, 22, 23, 34, 35].includes(currentUserId)) {
        isManagementOrAdmin = true;
      }

      // Check user, employee and department details
      try {
        const userResult = await pool.request()
          .input('checkUserId', sql.Int, currentUserId)
          .query(`
            SELECT 
              u.id, 
              u.emp_id, 
              u.is_super_user, 
              u.department_id, 
              d.name AS dept_name,
              e.department_id AS emp_dept_id, 
              ed.name AS emp_dept_name
            FROM users u
            LEFT JOIN departments d ON u.department_id = d.id
            LEFT JOIN employee e ON u.emp_id = e.id
            LEFT JOIN departments ed ON e.department_id = ed.id
            WHERE u.id = @checkUserId
          `);

        const userRow = userResult?.recordset?.[0];
        userEmpId = userRow?.emp_id;

        if (userRow) {
          const deptName = (userRow.dept_name || '').trim().toLowerCase();
          const empDeptName = (userRow.emp_dept_name || '').trim().toLowerCase();
          const userDeptId = Number(userRow.department_id);
          const empDeptId = Number(userRow.emp_dept_id);
          const isSuperUser = userRow.is_super_user === 1 || userRow.is_super_user === true;
          const isSpecialEmp = Number(userRow.emp_id) === 563;

          if (
            isSuperUser ||
            isSpecialEmp ||
            [1002, 1016].includes(userDeptId) ||
            [1002, 1016].includes(empDeptId) ||
            deptName === 'admin' || deptName === 'management' ||
            empDeptName === 'admin' || empDeptName === 'management'
          ) {
            isManagementOrAdmin = true;
          }
        }
      } catch (userCheckErr) {
        console.error('Error checking user access level:', userCheckErr);
      }

      if (isManagementOrAdmin) {
        // Management / Admin / Super User:
        // Filter by sales_emp_id ONLY if a specific employee was selected;
        // otherwise (All Employees / empty), show all employee credit memo documents.
        if (dataFilter.sales_emp_id && dataFilter.sales_emp_id !== 'All' && dataFilter.sales_emp_id !== '') {
          query += ` AND scm.sales_emp_id = @sales_emp_id`;
          request.input("sales_emp_id", sql.Int, dataFilter.sales_emp_id);
        }
      } else {
        // Regular employees: only see their corresponding employee's sales credit memos
        if (!userEmpId) {
          const userRec = await User.getById(currentUserId, req);
          userEmpId = userRec?.emp_id;
        }
        if (userEmpId) {
          query += ` AND scm.sales_emp_id = @user_emp_id`;
          request.input("user_emp_id", sql.Int, userEmpId);
        } else {
          query += ` AND (scm.created_by = @currentUserId OR scm.sales_emp_id = -1)`;
          request.input("currentUserId", sql.Int, currentUserId);
        }
      }

      if (dataFilter.customer_id && dataFilter.customer_id !== '') {
        query += ` AND scm.customer_id = @customer_id`;
        request.input("customer_id", sql.Int, dataFilter.customer_id);
      }

      if (dataFilter.company_id && dataFilter.company_id !== 'All' && dataFilter.company_id !== '') {
        query += ` AND scm.branch_id = @company_id`;
        request.input("company_id", sql.Int, dataFilter.company_id);
      }

      if (dataFilter.branch_id && dataFilter.branch_id !== 'All' && dataFilter.branch_id !== '') {
        query += ` AND scm.branch_showroom_id = @branch_id`;
        request.input("branch_id", sql.Int, dataFilter.branch_id);
      }

      if (dataFilter.status && dataFilter.status !== 'All') {
        query += ` AND scm.status = @status`;
        request.input("status", sql.NVarChar, dataFilter.status);
      }

      if (dataFilter.search && dataFilter.search.trim() !== '') {
        query += ` AND (scm.credit_no LIKE @searchPattern OR cust.name LIKE @searchPattern OR cust.code LIKE @searchPattern OR scm.remarks LIKE @searchPattern)`;
        request.input("searchPattern", sql.NVarChar, `%${dataFilter.search.trim()}%`);
      }

      query += ` ORDER BY scm.credit_date DESC, scm.id DESC`;

      const result = await request.query(query);
      return result.recordset;
    } catch (err) {
      console.error('Error in getSalesCreditBranchReport:', err);
      throw new Error('Error retrieving sales credit branch report: ' + err.message);
    }
  }

}

module.exports = SalesCredit;
