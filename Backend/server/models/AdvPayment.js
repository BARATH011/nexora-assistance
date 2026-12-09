const getConnection = require('../server');
const sql = require('mssql');

class AdvPayment {
  static tablename = 'sales_adv_pay';

  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching sales enquiries: ${error.message}`);
    }
  }

  static async create(data, req, transaction) {
    try {
      const pool = await getConnection(req);
      const request = transaction ? new sql.Request(transaction) : pool.request();
              let print_type_id = null;
        let print_type_name = null;
        
        if (data.print_type) {
            if (typeof data.print_type === 'object') {
                print_type_id = data.print_type.id || data.print_type_id;
                print_type_name = data.print_type.name || data.print_type.value || data.print_type_name;
            }
        } else {
          
            print_type_id = data.print_type_id;
            print_type_name = data.print_type_name;
        }

      const result = await request
        .input('customer_id', sql.Int, data.customer_id)
        .input('invoice_no', sql.NVarChar, data.invoice_no)
        .input('status', sql.NVarChar, data.status)
        .input('invoice_date', sql.Date, data.invoice_date)
        .input('posting_date', sql.Date, data.posting_date)
        .input('due_date', sql.Date, data.due_date || null)
        .input('name', sql.NVarChar, data.name)
        .input('contact_person_id', sql.Int, data.contact_person_id || null)
        .input('customer_ref_no', sql.NVarChar, data.customer_ref_no || null)
        .input('payment_term_id', sql.Int, data.payment_term_id)
        .input('bp_project_id', sql.Int, data.bp_project_id || null)
        .input('sales_emp_id', sql.Int, data.sales_emp_id)
        .input('owner_id', sql.Int, data.owner_id)
        .input('sub_total', sql.Float, data.sub_total)
        .input('discount_percent', sql.Float, data.discount_percent || 0)
        .input('discount', sql.Float, data.discount || 0)
        .input('tax', sql.Float, data.tax || 0)
        .input('round_off', sql.Float, data.round_off || 0.0)
        .input('total', sql.Float, data.total)
        .input('remarks', sql.Text, data.remarks || null)
        .input('narration', sql.NVarChar(sql.MAX), data.narration || null)
        .input('is_active', sql.TinyInt, 1) // Default to active
        .input('created_by', sql.Int, data.created_by)
        .input('freight', sql.Float, data.freight || 0)
        .input('applied_amount', sql.Float, data.applied_amount || 0)
        .input('paid_amount', sql.Float, data.paid_amount || 0)
        .input('balance_amount', sql.Float, data.total || 0)
       
        .input('branch_id', sql.Int, data.branch_id || null)
        .input('currency_id', sql.Int, data.currency_id)
        .input('currency_type', sql.NVarChar, data.currency_type || null)
        .input('dbm_percent', sql.Float, data.dbm_percent || 0)
        .input('dbm_amount', sql.Float, data.dbm_amount || 0)
        .input('payment_status', sql.Int, data.payment_status || 1)
        .input('remaining_amount', sql.Float, data.total || 0)
        .input('exchange_rate', sql.Decimal, data.exchange_rate || null)
        .input('print_type_id', sql.Int, print_type_id || null)
        .input('print_type_name', sql.NVarChar, print_type_name || null)
        .query(`INSERT INTO ${this.tablename} (
          customer_id, invoice_no, status, invoice_date, posting_date, due_date, name, 
          contact_person_id, customer_ref_no, payment_term_id, bp_project_id, 
          sales_emp_id, owner_id, sub_total, discount_percent, discount, 
          tax, round_off, total, remarks, narration, is_active, created_by, created_at,
          freight, applied_amount, paid_amount, balance_amount, 
          branch_id, currency_id, dbm_percent, dbm_amount, payment_status, remaining_amount, currency_type, exchange_rate, 
           print_type_id, print_type_name 
        ) VALUES (
          @customer_id, @invoice_no, @status, @invoice_date, @posting_date, @due_date, @name,
          @contact_person_id, @customer_ref_no, @payment_term_id, @bp_project_id,
          @sales_emp_id, @owner_id, @sub_total, @discount_percent, @discount,
          @tax, @round_off, @total, @remarks, @narration, @is_active, @created_by, GETDATE(),
          @freight, @applied_amount, @paid_amount, @balance_amount, 
          @branch_id, @currency_id, @dbm_percent, @dbm_amount, @payment_status,
           @remaining_amount,  @currency_type, @exchange_rate,
             @print_type_id, @print_type_name
        ); SELECT SCOPE_IDENTITY() AS id`);
      return result.recordset[0].id;
    } catch (error) {
      throw new Error(`Error creating Adv Payment: ${error.message}`);
    }
  }


  // static async getAll(req) {
  //   try {
  //     const pool = await getConnection(req);
  //     const result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
  //     return result.recordset;
  //   } catch (error) {
  //     throw new Error(`Error fetching sales enquiries: ${error.message}`);
  //   }
  // }

  static async getLastItem(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()

        .query(`SELECT invoice_no FROM ${this.tablename}   ORDER BY id DESC`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching sales invoice: ${error.message}`);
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
      A.[invoice_no],
      A.[status],
      FORMAT(A.invoice_date, 'yyyy-MM-dd') AS [invoice_date],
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
      A.[narration],
      A.[is_active],
      A.[created_by],
      A.[created_at],
      A.[updated_by],
      A.[updated_at],
      A.[freight],
      A.[applied_amount],
      A.[paid_amount],
      A.[balance_amount],
      A.[due_date],            
      A.[branch_id],
      A.[currency_id],
      A.[currency_type],
      A.[journal_id],
      A.[dbm_percent],
      A.[dbm_amount],
      A.[payment_status],
      A.[remaining_amount],
      A.[print_type_name]

  ,A.exchange_rate
	,B.branch_name AS BranchName
	,C.name AS PaymentName
  ,CONCAT(D.first_name, ' ', D.last_name) AS ContactPersonName
  ,E.name AS CurrencyName
FROM ${this.tablename} AS A
LEFT JOIN branch AS B ON B.id=A.branch_id
LEFT JOIN payment_terms AS C ON C.id=A.[payment_term_id]
LEFT JOIN bp_contact_person AS D ON D.id=A.contact_person_id
LEFT JOIN currency AS E ON E.id=A.currency_id
WHERE A.id = @id;
`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching sales invoice: ${error.message}`);
    }
  }

  static async update(id, data, req) {
    try {
      const pool = await getConnection(req);
        let print_type_id = null;
        let print_type_name = null;
        
        if (data.print_type) {
            if (typeof data.print_type === 'object') {
                print_type_id = data.print_type.id || data.print_type_id;
                print_type_name = data.print_type.name || data.print_type.value || data.print_type_name;
            }
        } else {
            print_type_id = data.print_type_id;
            print_type_name = data.print_type_name;
        }
        
      await pool.request()
        .input('id', sql.Int, id)
        .input('customer_id', sql.Int, data.customer_id)
        .input('invoice_no', sql.NVarChar, data.invoice_no)
        .input('status', sql.NVarChar, data.status)
        .input('invoice_date', sql.Date, data.invoice_date)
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
        .input('narration', sql.NVarChar(sql.MAX), data.narration || null)
        .input('branch_id', sql.Int, data.branch_id || null)
        .input('currency_id', sql.Int, data.currency_id || null)
        .input('currency_type', sql.NVarChar, data.currency_type || null)
        .input('is_active', sql.TinyInt, data.is_active)
        .input('updated_by', sql.Int, data.updated_by)
        .input('freight', sql.Float, data.freight)
        .input('applied_amount', sql.Float, data.applied_amount)
        .input('paid_amount', sql.Float, data.paid_amount)
        .input('balance_amount', sql.Float, data.balance_amount)
        .input('dbm_percent', sql.Float, data.dbm_percent || 0)
        .input('dbm_amount', sql.Float, data.dbm_amount || 0)
        .input('payment_status', sql.Int, data.payment_status || 1)
        .input('remaining_amount', sql.Float, data.total || 0)
        .input('exchange_rate', sql.Decimal, data.exchange_rate || null)
        .input('print_type_id', sql.Int, print_type_id || null)
        .input('print_type_name', sql.NVarChar, print_type_name || null)
        .query(`UPDATE ${this.tablename} SET
          customer_id = @customer_id, invoice_no = @invoice_no, status = @status, invoice_date = @invoice_date,
          posting_date = @posting_date, due_date = @due_date, name = @name, contact_person_id = @contact_person_id,
          payment_term_id = @payment_term_id, bp_project_id = @bp_project_id, sales_emp_id = @sales_emp_id,
          owner_id = @owner_id, sub_total = @sub_total, discount_percent = @discount_percent, discount = @discount,
          tax = @tax, round_off=@round_off, total = @total, remarks = @remarks, narration = @narration, is_active = @is_active,
          updated_by = @updated_by, freight = @freight,  applied_amount = @applied_amount,
          paid_amount = @paid_amount,  balance_amount = @balance_amount,  branch_id = @branch_id, currency_id = @currency_id , 
            dbm_percent = @dbm_percent, dbm_amount = @dbm_amount,
             payment_status = @payment_status, remaining_amount = @remaining_amount ,exchange_rate=@exchange_rate, print_type_id = @print_type_id,  
                print_type_name = @print_type_name 
        WHERE id = @id`);
    } catch (error) {
      throw new Error(`Error updating sales invoice: ${error.message}`);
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
        .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
    } catch (error) {
      throw new Error(`Error deleting sales invoice: ${error.message}`);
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


  // static async updateParentStatus(id, status, userId, req) {
  //   try {
  //     const pool = await getConnection(req);
  //     await pool.request()
  //       .input('id', sql.Int, id)
  //       .input('status', sql.NVarChar, status)
  //       .input('updated_by', sql.Int, userId)

  //       .query(`UPDATE ${this.tablename} SET
  //         status = @status,  
  //        updated_by = @updated_by
  //      WHERE id = @id`);
  //   } catch (error) {
  //     throw new Error(`Error updating ${this.tablename}: ${error.message}`);
  //   }
  // }



  static async getAllSearch(dataFilter, req) {
    try {
      console.log("dataFilter:", dataFilter);
      const pool = await getConnection(req);
      let query = `SELECT * FROM ${this.tablename} WHERE (invoice_date BETWEEN @startDate AND @endDate)`;
      let countQuery = `SELECT COUNT(*) AS totalRecords FROM ${this.tablename} WHERE (invoice_date BETWEEN @startDate AND @endDate)`;
      let request = pool.request();

      // Apply invoice_no filter only if it's provided
      if (dataFilter.search !== null && dataFilter.search !== undefined && dataFilter.search !== '') {
        query += ` AND invoice_no = @invoice_no`;
        countQuery += ` AND invoice_no = @invoice_no`;
        request.input("invoice_no", sql.Int, dataFilter.search);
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
      console.error('Error retrieving material invoices:', err);
      throw new Error('Error retrieving material invoices');
    }
  }

  static async getSearchDocumentNo(document_no, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('document_no', sql.NVarChar, document_no)
        .query(`SELECT [id], [customer_id]
         ,[invoice_no]
        ,[status]
        ,FORMAT(invoice_date, 'yyyy-MM-dd') as [invoice_date]
        ,FORMAT(posting_date, 'yyyy-MM-dd') as [posting_date]
         ,[name]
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
      ,[due_date]
      ,[branch_id]
      ,[currency_id]
      ,currency_type
      ,[journal_id]
    
      ,[dbm_percent]
      ,[dbm_amount]
      ,exchange_rate
       FROM ${this.tablename} WHERE invoice_no = @document_no`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching ${this.tablename}: ${error.message}`);
    }
  }

  static async getByMultipleIds(baseIds, req) {
    try {
      const pool = await getConnection(req);
      const request = await pool.request()
      let query = `SELECT 'Sales Advance' as document_name, A.id as document_id, A.invoice_no as document_no, A.invoice_date as document_date, A.total, A.discount_percent, A.tax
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

  static async getByCustomerId(customer_id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('customer_id', sql.Int, customer_id)
        .query(`SELECT * FROM ${this.tablename} where customer_id=@customer_id and status ='Open'`);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching sales_invoice: ${error.message}`);
    }
  }

  // static async updateJournalId(id, journal_id, userId, req, transaction) {
  //   try {
  //     const pool = await getConnection(req);
  //     let request = transaction ? new sql.Request(transaction) : pool.request();
  //     await request
  //       .input('id', sql.Int, id)
  //       .input('journal_id', sql.Int, journal_id)
  //       .input('updated_by', sql.Int, userId)

  //       .query(`UPDATE ${this.tablename} SET
  //         journal_id = @journal_id,  
  //        updated_by = @updated_by
  //      WHERE id = @id`);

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
                      invoice_no as document_no,
                      ROW_NUMBER() OVER (ORDER BY id) AS row_num
                  FROM ${this.tablename} 
              ),
              first_invoice AS (
                  SELECT TOP 1 
                      id AS first_id,
                      invoice_no AS first_document_no
                  FROM ${this.tablename}
                  ORDER BY id ASC
              ),
              last_invoice AS (
                  SELECT TOP 1 
                      id AS last_id,
                      invoice_no AS last_document_no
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
                  WHERE document_id = 4170 ORDER BY id DESC
                  UNION ALL
                  SELECT TOP 1 CAST((document_no +1) AS nvarchar) as document_no FROM ranked_invoices WHERE NOT EXISTS (
                        SELECT 1 FROM document_numbering WHERE document_id = 4170 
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

  static async getInvoiceByVendor(vendor_id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('vendor_id', sql.Int, vendor_id)
        .query(`SELECT [id], [customer_id],  '' as [transaction_type]
          ,[invoice_no] as document_no
          ,'1 of 1' as [installment]
          ,[status]
          ,'APAR' as [document_type]
          ,FORMAT(invoice_date, 'yyyy-MM-dd') as [document_date]
          ,'' as [arrears]
          ,DATEDIFF(DAY, GETDATE(), due_date) AS overdue_days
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
      let applied_amount = 0;
      let paid_amount = data.total_payment || 0;
      let balance_amount = parseFloat(data?.balance_due) - parseFloat(paid_amount);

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


  static async updateInvPaymentStatus(records, userId, req, transaction) {
    try {
      const pool = await getConnection(req);
      console.table(records);

      for (const data of records) {
        let request = transaction ? new sql.Request(transaction) : pool.request();
        await request
          .input('id', sql.Int, data.document_id || null)
          .input('remaining_amount', sql.Float, data.remaining_amount || null)
          .input('payment_status', sql.Int, data.payment_status || null)
          .input('updated_by', sql.Int, userId)
          .input('updated_at', sql.DateTime, new Date())
          .query(`
                    MERGE ${this.tablename} AS target
                    USING (SELECT @id AS id) AS source
                    ON (target.id = source.id)
                    WHEN MATCHED THEN
                        UPDATE SET
                            remaining_amount = @remaining_amount,
                            payment_status = @payment_status,
                           
                            updated_by = @updated_by,
                            updated_at = @updated_at;
                     
                `);
        console.log(` MERGE ${this.tablename} AS target
                    USING (SELECT ${data.document_id} AS id) AS source
                    ON (target.id = source.id)
                    WHEN MATCHED THEN
                        UPDATE SET
                            remaining_amount = ${data.remaining_amount},
                            payment_status = ${data.payment_status},
                           
                            updated_by = ${userId},
                            updated_at = ${new Date()}`)
      }

      return true;
    } catch (error) {
      if (transaction) await transaction.rollback();
      throw new Error(`Error inserting or updating multiple records: ${error.message}`);
    }
  }
static async cancelAdvance(id, req, transaction) {
  try {
    const pool = await getConnection(req);

    const query = `
      UPDATE ${this.tablename}
      SET status = @status
      WHERE invoice_no = @invoice_no
    `;

    console.log('📌 SQL QUERY:', query);
    console.log('📌 PARAMS:', { invoice_no: id, status: 'Cancelled' });

    const request = transaction
      ? new sql.Request(transaction)
      : pool.request();

    const result = await request
      .input('invoice_no', sql.NVarChar, id)
      .input('status', sql.NVarChar, 'Cancelled')
      .query(query);

    console.log('📌 Rows affected:', result.rowsAffected);

    return result.rowsAffected[0];

  } catch (err) {
    console.error('❌ Error cancelling advance payment:', err);
    throw err;
  }
}
static async closeAdvance(invoice_no, req, transaction) {
  try {
    const pool = await getConnection(req);

    const query = `
      UPDATE ${this.tablename}
      SET status = @status
      WHERE invoice_no = @invoice_no AND status = 'Open'
    `;

    console.log('📌 SQL QUERY:', query);
    console.log('📌 PARAMS:', { invoice_no, status: 'Closed' });

    const request = transaction
      ? new sql.Request(transaction)
      : pool.request();

    const result = await request
      .input('invoice_no', sql.NVarChar, invoice_no)
      .input('status', sql.NVarChar, 'Closed')
      .query(query);

    console.log('📌 Rows affected:', result.rowsAffected);

    return result.rowsAffected[0];

  } catch (err) {
    console.error('❌ Error closing advance payment:', err);
    throw err;
  }
}



}

module.exports = AdvPayment;