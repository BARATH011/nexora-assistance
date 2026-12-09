const sql = require('mssql');
const getConnection = require('../server');

const PurchaseCreditmemo = {
    tableName: 'purchase_creditmemo',

    async create(data, req, transaction) {
        try {
            const pool = await getConnection(req);
            const request = transaction ? new sql.Request(transaction) : pool.request();
            // const result = await pool.request()
            //const request = pool.request();
            const result = await request
                .input('location_id', sql.Int, data.location_id)
                .input('vendor_id', sql.Int, data.vendor_id)
                .input('credit_no', sql.NVarChar, data.credit_no)
                .input('status', sql.NVarChar(50), data.status)
                .input('credit_date', sql.Date, data.credit_date)
                .input('posting_date', sql.Date, data.posting_date)
                .input('due_date', sql.Date, data.due_date)
                .input('bill_no', sql.NVarChar(sql.MAX), data.bill_no)
                .input('bill_date', sql.Date, data.bill_date)
                .input('name', sql.NVarChar(sql.MAX), data.name)
                .input('contact_person_id', sql.Int, data.contact_person_id)
                .input('vendor_ref_no', sql.NVarChar(50), data.vendor_ref_no)
                .input('transaction_type', sql.NVarChar(50), data.transaction_type)
                .input('payment_term_id', sql.Int, data.payment_term_id || null)
                .input('bp_project_id', sql.Int, data.bp_project_id || null)
                .input('sales_emp_id', sql.Int, data.sales_emp_id || null)
                .input('owner_id', sql.Int, data.owner_id || null)
                .input('sub_total', sql.Float, data.sub_total || null)
                .input('discount_percent', sql.Float, data.discount_percent || null)
                .input('discount', sql.Float, data.discount || null)
                .input('tax', sql.Float, data.tax || null)
                .input('round_off', sql.Float, data.round_off || null)
                .input('total', sql.Float, data.total || null)
                .input('remarks', sql.Text, data.remarks || null)
                // .input('is_active', sql.TinyInt, data.is_active)
                .input('created_by', sql.Int, data.created_by)
                .input('freight', sql.Float, data.freight)
                .input('currency_id', sql.Int, data.currency_id)
                .input('currency_type', sql.NVarChar, data.currency_type || null)
                .input('branch_id', sql.Int, data.branch_id || null)
                .input('applied_amount', sql.Float, data.applied_amount)
                .input('paid_amount', sql.Float, data.paid_amount)
                .input('balance_amount', sql.Float, data.total)
                .input('gross_amount', sql.Float, data.gross_amount || null)
                .input('freight_tax_amount', sql.Float, data.freight_tax_amount || null)
                .input('narration', sql.NVarChar, data.narration || null)
                .input('exchange_rate', sql.Float, data.exchange_rate || null)
                .query(`
          INSERT INTO ${this.tableName} (
            location_id, vendor_id, credit_no, status, credit_date, posting_date, due_date, name,
            contact_person_id, vendor_ref_no, transaction_type, payment_term_id, bp_project_id,
            sales_emp_id, owner_id, sub_total, discount_percent, discount, tax, round_off, total,
            remarks, created_by, freight, applied_amount, paid_amount, balance_amount , currency_id, branch_id, 
            gross_amount, freight_tax_amount, narration,bill_date,bill_no, exchange_rate
          )  VALUES (
            @location_id, @vendor_id, @credit_no, @status, @credit_date, @posting_date, @due_date, @name,
            @contact_person_id, @vendor_ref_no, @transaction_type, @payment_term_id, @bp_project_id,
            @sales_emp_id, @owner_id, @sub_total, @discount_percent, @discount, @tax, @round_off, @total,
            @remarks, @created_by, @freight, @applied_amount, @paid_amount, @balance_amount, @currency_id, @branch_id, 
            @gross_amount, @freight_tax_amount, @narration,@bill_date,@bill_no, @exchange_rate
          ); SELECT SCOPE_IDENTITY() AS id
        `);

            return result.recordset[0].id;
        } catch (error) {
            console.error('Error creating purchase credit memo:', error);
            throw error;
        }
    },

    async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT * FROM ${this.tableName}`);
            return result.recordset;
        } catch (error) {
            console.error('Error retrieving all purchase credit memos:', error);
            throw error;
        }
    },

    async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT 
                A.[id],
                A.[location_id],
                A.[vendor_id],
                A.[credit_no],
                A.[status],
                FORMAT(A.credit_date, 'yyyy-MM-dd') as [credit_date],
                FORMAT(A.posting_date, 'yyyy-MM-dd') as [posting_date],
                FORMAT(A.due_date, 'yyyy-MM-dd') as [due_date],
                FORMAT(A.bill_date, 'yyyy-MM-dd') as [bill_date],
                A.[bill_no],
                A.[name],
                A.[contact_person_id],
                A.[vendor_ref_no],
                A.[transaction_type],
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
                A.[branch_id],
                A.[narration],
                A.[gross_amount],
                A.[freight_tax_amount],
                A.[applied_amount],
                A.[paid_amount],
                A.[balance_amount],
                A.[journal_id],
                A.[exchange_rate],
                A.[is_active],
                A.[created_by],
                A.[created_at],
                A.[updated_by],
                A.[updated_at],
                -- Added fields
                B.name AS payment_term_name,
                C.branch_name AS branch_name
                FROM ${this.tableName} AS A
                LEFT JOIN payment_terms AS B ON B.id = A.payment_term_id
                LEFT JOIN branch AS C ON C.id = A.branch_id
                WHERE A.id = @id`);
            return result.recordset[0];
        } catch (error) {
            console.error('Error retrieving purchase credit memo by ID:', error);
            throw error;
        }
    },

    // async getById(id, req) {
    //     try {
    //         const pool = await getConnection(req);
    //         const result = await pool.request()
    //             .input('id', sql.Int, id)
    //             .query(`SELECT [id]
    //     ,[location_id]
    //     ,[vendor_id]
    //     ,[credit_no]
    //     ,[status]
    //     ,FORMAT(credit_date, 'yyyy-MM-dd') as  [credit_date]
    //     ,FORMAT(posting_date, 'yyyy-MM-dd') as [posting_date]
    //     ,FORMAT(due_date, 'yyyy-MM-dd') as [due_date]
    //     ,FORMAT(bill_date, 'yyyy-MM-dd') as [bill_date]
    //     ,[bill_no]
    //     ,[name]
    //     ,[contact_person_id]
    //     ,[vendor_ref_no]
    //     ,[transaction_type]
    //     ,[payment_term_id]
    //     ,[bp_project_id]
    //     ,[sales_emp_id]
    //     ,[owner_id]
    //     ,[sub_total]
    //     ,[discount_percent]
    //     ,[discount]
    //     ,[tax]
    //     ,[round_off]
    //     ,[total]
    //     ,[remarks]
    //     ,[freight]
    //     ,[currency_id]
    //     ,currency_type
    //     ,[branch_id]
    //     ,[narration]
    //     ,[gross_amount]
    //     ,[freight_tax_amount]
    //     ,[applied_amount]
    //     ,[paid_amount]
    //     ,[balance_amount]
    //     ,[journal_id]
    //     ,[is_active]
    //     ,[created_by]
    //     ,[created_at]
    //     ,[updated_by]
    //     ,[updated_at] FROM ${this.tableName} WHERE id = @id`);
    //         return result.recordset[0];
    //     } catch (error) {
    //         console.error('Error retrieving purchase credit memo by ID:', error);
    //         throw error;
    //     }
    // },

    async getLastItem(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()

                .query(`SELECT credit_no FROM ${this.tableName}   ORDER BY id DESC`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching purchase creditmemo: ${error.message}`);
        }
    },

    async update(id, data, req) {
        try {
            const pool = await getConnection(req);
            const request = pool.request();
            const result = await request
                .input('id', sql.Int, id)
                .input('location_id', sql.Int, data.location_id)
                .input('vendor_id', sql.Int, data.vendor_id)
                .input('credit_no', sql.NVarChar, data.credit_no)
                .input('status', sql.NVarChar(50), data.status)
                .input('credit_date', sql.Date, data.credit_date)
                .input('posting_date', sql.Date, data.posting_date)
                .input('due_date', sql.Date, data.due_date)
                .input('bill_date', sql.Date, data.bill_date)
                .input('bill_no', sql.NVarChar(sql.MAX), data.bill_no)
                .input('name', sql.NVarChar(sql.MAX), data.name)
                .input('contact_person_id', sql.Int, data.contact_person_id || null)
                .input('vendor_ref_no', sql.NVarChar(50), data.vendor_ref_no || null)
                .input('transaction_type', sql.NVarChar(50), data.transaction_type || null)
                .input('payment_term_id', sql.Int, data.payment_term_id || null)
                .input('bp_project_id', sql.Int, data.bp_project_id || null)
                .input('sales_emp_id', sql.Int, data.sales_emp_id || null)
                .input('owner_id', sql.Int, data.owner_id || null)
                .input('sub_total', sql.Float, data.sub_total || null)
                .input('discount_percent', sql.Float, data.discount_percent || null)
                .input('discount', sql.Float, data.discount || null)
                .input('tax', sql.Float, data.tax || null)
                .input('round_off', sql.Float, data.round_off || null)
                .input('total', sql.Float, data.total || null)
                .input('remarks', sql.Text, data.remarks || null)
                .input('is_active', sql.TinyInt, data.is_active)
                .input('gross_amount', sql.Float, data.gross_amount || null)
                .input('freight_tax_amount', sql.Float, data.freight_tax_amount || null)
                .input('updated_by', sql.Int, data.updated_by)
                .input('branch_id', sql.Int, data.branch_id || null)
                .input('freight', sql.Float, data.freight)
                .input('currency_id', sql.Int, data.currency_id)
                .input('currency_type', sql.NVarChar, data.currency_type || null)
                .input('applied_amount', sql.Float, data.applied_amount)
                .input('paid_amount', sql.Float, data.paid_amount)
                .input('balance_amount', sql.Float, data.balance_amount)
                .input('narration', sql.NVarChar, data.narration || null)
                .input('exchange_rate', sql.Float, data.exchange_rate || null)
                .query(`
          UPDATE ${this.tableName} SET
            location_id = @location_id, vendor_id = @vendor_id, credit_no = @credit_no, status = @status,
            credit_date = @credit_date, posting_date = @posting_date, due_date = @due_date, name = @name, contact_person_id = @contact_person_id,
            vendor_ref_no = @vendor_ref_no, transaction_type = @transaction_type, payment_term_id = @payment_term_id,
            bp_project_id = @bp_project_id, sales_emp_id = @sales_emp_id, owner_id = @owner_id, sub_total = @sub_total,
            discount_percent = @discount_percent, discount = @discount, tax = @tax, round_off = @round_off,
            total = @total, remarks = @remarks, is_active = @is_active, updated_by = @updated_by, 
            freight = @freight,  applied_amount = @applied_amount,
            paid_amount = @paid_amount, balance_amount = @balance_amount, currency_id = @currency_id, branch_id = @branch_id, 
            gross_amount = @gross_amount, freight_tax_amount = @freight_tax_amount, narration = @narration,bill_date=@bill_date,bill_no=@bill_no,exchange_rate=@exchange_rate 
          WHERE id = @id
        `);
            return result.rowsAffected[0];
        } catch (error) {
            console.error('Error updating purchase credit memo:', error);
            throw error;
        }
    },

    async updateParentStatus(id, status, userId, req, transaction) {
        try {
            const pool = await getConnection(req);
            let request = (transaction ? new sql.Request(transaction) : pool.Request())
            const result = await request
                .input('id', sql.Int, id)
                .input('status', sql.NVarChar, status)
                .input('updated_by', sql.Int, userId)

                .query(`UPDATE ${this.tableName} SET
              status = @status,  
             updated_by = @updated_by
           WHERE id = @id`);
        } catch (error) {
            throw new Error(`Error updating ${this.tableName}: ${error.message}`);
        }
    },

    async updateJournalId(id, journal_id, userId, req, transaction) {
        try {
            const pool = await getConnection(req);
            let request = transaction ? new sql.Request(transaction) : pool.request();
            await request
                .input('id', sql.Int, id)
                .input('journal_id', sql.Int, journal_id)
                .input('updated_by', sql.Int, userId)

                .query(`UPDATE ${this.tableName} SET
              journal_id = @journal_id,  
             updated_by = @updated_by
           WHERE id = @id`);

        } catch (error) {
            throw new Error(`Error updating ${this.tablename}: ${error.message}`);
        }
    },

    async delete(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`DELETE FROM ${this.tableName} WHERE id = @id`);
            return result.rowsAffected[0];
        } catch (error) {
            console.error('Error deleting purchase credit memo:', error);
            throw error;
        }
    },
    async getAllSearch(dataFilter, req) {
        try {
            console.log("dataFilter:", dataFilter);
            const pool = await getConnection(req);
            let query = `SELECT * FROM ${this.tableName} WHERE (credit_date BETWEEN @startDate AND @endDate)`;
            let countQuery = `SELECT COUNT(*) AS totalRecords FROM ${this.tableName} WHERE (credit_date BETWEEN @startDate AND @endDate)`;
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
    },


    async getRelationsshipByParentId(baseIds, req) {
        try {
            const pool = await getConnection(req);
            const request = await pool.request()
            console.log("baseIds:", baseIds)
            // let query = `SELECT concat('pcm', A.id) as id, A.id as parent_id,  A.credit_no as data_id, A.credit_date as data_date, A.total as data_amount, B.base_id, COUNT(B.id) as total_item_count
            //             FROM purchase_creditmemo AS A
            //             JOIN purchase_creditmemo_items AS B ON A.id = B.creditmemo_id
            //             WHERE B.base_id IN (${baseIds.map((id, index) => '@id' + index).join(', ')})
            //             GROUP BY A.id, A.credit_no, A.credit_date, A.total, B.base_id`

            let query = `SELECT concat('pcm', A.id) as id, A.id as parent_id,  A.credit_no as data_id, A.credit_date as data_date, A.total as data_amount, A.base_id, COUNT(A.child_id) as total_item_count
                    FROM vw_purchase_creditmemo AS A
                     
                    WHERE A.base_id IN (${baseIds.map((id, index) => '@id' + index).join(', ')})
                    GROUP BY A.id, A.credit_no, A.credit_date, A.total, A.base_id`

            // Bind the parameters dynamically
            baseIds.forEach((id, index) => {
                request.input('id' + index, sql.Int, id);
            });
            console.log("query:", query);
            // Execute the query
            let result = await request.query(query);
            return result.recordset;

        } catch (err) {
            console.error('Error fetching purchase credit item by credit ID:', err);
            throw new Error('Error fetching purchase credit item by credit ID');
        }
    },

    async getRelationsshipById(baseIds, req) {
        try {
            const pool = await getConnection(req);
            const request = await pool.request()
            console.log("baseIds:", baseIds)

            let query = `SELECT concat('pcm', A.id) as id, A.id as parent_id,  A.credit_no as data_id, A.credit_date as data_date, A.total as data_amount, A.base_id, COUNT(A.child_id) as total_item_count
                    FROM vw_purchase_creditmemo AS A
                     
                    WHERE A.id IN (${baseIds.map((id, index) => '@id' + index).join(', ')})
                    GROUP BY A.id, A.credit_no, A.credit_date, A.total, A.base_id`

            // Bind the parameters dynamically
            baseIds.forEach((id, index) => {
                request.input('id' + index, sql.Int, id);
            });
            console.log("query:", query);
            // Execute the query
            let result = await request.query(query);
            return result.recordset;

        } catch (err) {
            console.error('Error fetching purchase credit item by credit ID:', err);
            throw new Error('Error fetching purchase credit item by credit ID');
        }
    },


    async getSearchDocumentNo(document_no, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('document_no', sql.NVarChar, document_no)
                .query(`SELECT [id]
            ,[location_id]
            ,[vendor_id]
            ,[credit_no]
            ,[status]
            ,FORMAT(credit_date, 'yyyy-MM-dd') as  [credit_date]
            ,FORMAT(posting_date, 'yyyy-MM-dd') as [posting_date]
            ,FORMAT(bill_date, 'yyyy-MM-dd') as [bill_date]
            ,[bill_no]
            ,[name]
            ,[contact_person_id]
            ,[vendor_ref_no]
            ,[transaction_type]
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
            ,[applied_amount]
            ,[paid_amount]
            ,[balance_amount]
            ,[currency_id]
            ,currency_type
            ,exchange_rate
            ,[branch_id]
            ,[narration]
            ,[gross_amount]
            ,[journal_id]
            ,[is_active] FROM ${this.tableName} WHERE credit_no = @document_no`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching ${this.tableName}: ${error.message}`);
        }
    },

    async getFirstLastNextPrevDocumentNo(document_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('document_id', sql.Int, document_id)
                .query(` WITH ranked_invoices AS (
                  SELECT 
                      id,
                      credit_no as document_no,
                      ROW_NUMBER() OVER (ORDER BY id) AS row_num
                  FROM ${this.tableName} 
              ),
              first_invoice AS (
                  SELECT TOP 1 
                      id AS first_id,
                      credit_no AS first_document_no
                  FROM ${this.tableName}
                  ORDER BY id ASC
              ),
              last_invoice AS (
                  SELECT TOP 1 
                      id AS last_id,
                      credit_no AS last_document_no
                  FROM ${this.tableName}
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
                  WHERE document_id = 49 ORDER BY id DESC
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
    },


   
   

    async cancelEntry(id, userId, req) {
        try {
            const pool = await getConnection(req);
            const comment = req.body.comment || '';

            await pool.request()
                .input('id', sql.Int, id)
                .input('updated_by', sql.Int, userId)
                .input('narration', sql.NVarChar, comment)
                .query(`
          UPDATE ${this.tableName}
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
            throw new Error(`Error updating ${this.tableName}: ${error.message}`);
        }
    },


    async closeEntry(id, userId, req) {
        try {
            const pool = await getConnection(req);
            const comment = req.body.comment || '';

            await pool.request()
                .input('id', sql.Int, id)
                .input('updated_by', sql.Int, userId)
                .input('remarks', sql.NVarChar, comment)
                .query(`
          UPDATE ${this.tableName}
          SET
            status = 'Closed',
            updated_by = @updated_by,
            remarks = @remarks
          WHERE id = @id AND  status = 'Open'
        `);

        } catch (error) {
            throw new Error(`Error closing entry in ${this.tableName}: ${error.message}`);
        }
    },


    async getPurchaseCreditByVendor(vendor_id, req) {
        try {
            const pool = await getConnection(req); //DATEDIFF(DAY, GETDATE(), due_date)
            const result = await pool.request()
                .input('vendor_id', sql.Int, vendor_id)
                .query(`SELECT [id], vendor_id as [customer_id],  '' as [transaction_type]
          ,[credit_no] as document_no
          ,'1 of 1' as [installment]
          ,[status]
          ,'PCM' as [document_type]
          ,FORMAT(credit_date, 'yyyy-MM-dd') as [document_date]
          ,FORMAT(bill_date, 'yyyy-MM-dd') as [bill_date]
          ,bill_no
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
         FROM ${this.tableName} where vendor_id=@vendor_id and status ='Open' AND balance_amount != 0`);

            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching purchase invoice: ${error.message}`);
        }
    },
    async getOPCreditByVendor(vendor_id, req) {
        try {
            const pool = await getConnection(req); //DATEDIFF(DAY, GETDATE(), due_date)
            const result = await pool.request()
                .input('vendor_id', sql.Int, vendor_id)
                .query(`SELECT [id], vendor_id as [customer_id],  '' as [transaction_type]
          ,[credit_no] as document_no
          ,'1 of 1' as [installment]
          ,[status]
          ,'PCM' as [document_type]
          ,FORMAT(credit_date, 'yyyy-MM-dd') as [document_date]
          ,FORMAT(bill_date, 'yyyy-MM-dd') as [bill_date]
          ,bill_no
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
         FROM ${this.tableName} where vendor_id=@vendor_id and status ='Open' AND balance_amount != 0`);

            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching purchase invoice: ${error.message}`);
        }
    },
    async updatePayments(data, req, transaction) {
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
                .query(`UPDATE ${this.tableName} SET
                   paid_amount = ISNULL(paid_amount, 0) + @paid_amount,
                   balance_amount = @balance_amount
                 WHERE id = @id
             `);

            return result.rowsAffected[0];
        } catch (err) {
            console.error('Error updating outgoing payment:', err);
            throw new Error('Error updating outgoing payment');
        }
    },

    async getPurchaseCreditReport(dataFilter, userId, req) {
        try {
            const pool = await getConnection(req);
            const User = require('./User');

            let query = `
                SELECT 
                    pcm.id,
                    pcm.id AS credit_id,
                    pcm.credit_no,
                    pcm.credit_date,
                    pcm.posting_date,
                    pcm.due_date,
                    pcm.bill_no,
                    pcm.bill_date,
                    pcm.status AS order_status,
                    pcm.vendor_id,
                    vend.code AS vendor_code,
                    ISNULL(vend.name, pcm.name) AS vendor_name,
                    pcm.branch_id,
                    ISNULL(b.branch_name, bd.name) AS branch_name,
                    cd.company_name AS company_name,
                    pcm.sales_emp_id,
                    LTRIM(RTRIM(ISNULL(e.first_name, '') + ' ' + ISNULL(e.last_name, ''))) AS sales_employee_name,
                    CAST(ISNULL(pcm.sub_total, 0) AS DECIMAL(18, 2)) AS mrp_price,
                    CAST(ISNULL(pcm.sub_total, 0) AS DECIMAL(18, 2)) AS sub_total,
                    CAST(ISNULL(pcm.discount_percent, 0) AS DECIMAL(18, 2)) AS discount_percent,
                    CAST(ISNULL(pcm.discount, 0) AS DECIMAL(18, 2)) AS discount,
                    CAST(ISNULL(pcm.gross_amount, 0) AS DECIMAL(18, 2)) AS gross_amount,
                    CAST(ISNULL(pcm.freight, 0) AS DECIMAL(18, 2)) AS freight,
                    CAST(ISNULL(pcm.tax, 0) AS DECIMAL(18, 2)) AS tax,
                    CAST(ISNULL(pcm.tax, 0) AS DECIMAL(18, 2)) AS tax_amount,
                    CAST(ISNULL(pcm.round_off, 0) AS DECIMAL(18, 2)) AS round_off,
                    CAST(ISNULL(pcm.total, 0) AS DECIMAL(18, 2)) AS total,
                    CAST(ISNULL(pcm.total, 0) AS DECIMAL(18, 2)) AS grand_total,
                    CAST(ISNULL(pcm.applied_amount, 0) AS DECIMAL(18, 2)) AS applied_amount,
                    CAST(ISNULL(pcm.paid_amount, 0) AS DECIMAL(18, 2)) AS paid_amount,
                    CAST(ISNULL(pcm.balance_amount, 0) AS DECIMAL(18, 2)) AS balance_amount,
                    pcm.remarks,
                    pcm.narration,
                    CAST(ISNULL(items_agg.total_quantity, 0) AS DECIMAL(18, 2)) AS total_quantity
                FROM purchase_creditmemo pcm
                LEFT JOIN businesspartners vend ON pcm.vendor_id = vend.id
                LEFT JOIN branch b ON pcm.branch_id = b.id
                LEFT JOIN branch_details bd ON pcm.branch_id = bd.id
                LEFT JOIN company_details cd ON b.company_id = cd.id
                LEFT JOIN employee e ON pcm.sales_emp_id = e.id
                OUTER APPLY (
                    SELECT 
                        SUM(pcmi.quantity) AS total_quantity
                    FROM purchase_creditmemo_items pcmi
                    WHERE pcmi.creditmemo_id = pcm.id
                ) items_agg
                WHERE 1 = 1
            `;

            let request = pool.request();

            if (dataFilter.startDate && dataFilter.endDate) {
                query += ` AND pcm.credit_date >= @startDate AND pcm.credit_date <= @endDate`;
                request.input("startDate", sql.Date, dataFilter.startDate);
                request.input("endDate", sql.Date, dataFilter.endDate);
            } else if (dataFilter.startDate) {
                query += ` AND pcm.credit_date >= @startDate`;
                request.input("startDate", sql.Date, dataFilter.startDate);
            } else if (dataFilter.endDate) {
                query += ` AND pcm.credit_date <= @endDate`;
                request.input("endDate", sql.Date, dataFilter.endDate);
            }

            // User ID 1 and 21 bypass employee restriction
            const currentUserId = Number(userId);
            if (currentUserId === 1 || currentUserId === 21) {
                if (dataFilter.sales_emp_id && dataFilter.sales_emp_id !== 'All' && dataFilter.sales_emp_id !== '') {
                    query += ` AND pcm.sales_emp_id = @sales_emp_id`;
                    request.input("sales_emp_id", sql.Int, dataFilter.sales_emp_id);
                }
            } else {
                // Other users: only see their corresponding employee's purchase credit memos
                const userRec = await User.getById(currentUserId, req);
                const userEmpId = userRec?.emp_id;
                if (userEmpId) {
                    query += ` AND pcm.sales_emp_id = @user_emp_id`;
                    request.input("user_emp_id", sql.Int, userEmpId);
                } else {
                    query += ` AND (pcm.created_by = @currentUserId OR pcm.sales_emp_id = -1)`;
                    request.input("currentUserId", sql.Int, currentUserId);
                }
            }

            if (dataFilter.vendor_id && dataFilter.vendor_id !== '') {
                query += ` AND pcm.vendor_id = @vendor_id`;
                request.input("vendor_id", sql.Int, dataFilter.vendor_id);
            }

            if (dataFilter.company_id && dataFilter.company_id !== 'All' && dataFilter.company_id !== '') {
                query += ` AND pcm.branch_id = @company_id`;
                request.input("company_id", sql.Int, dataFilter.company_id);
            }

            if (dataFilter.branch_id && dataFilter.branch_id !== 'All' && dataFilter.branch_id !== '') {
                query += ` AND pcm.branch_id = @branch_id`;
                request.input("branch_id", sql.Int, dataFilter.branch_id);
            }

            if (dataFilter.status && dataFilter.status !== 'All') {
                query += ` AND pcm.status = @status`;
                request.input("status", sql.NVarChar, dataFilter.status);
            }

            if (dataFilter.search && dataFilter.search.trim() !== '') {
                query += ` AND (pcm.credit_no LIKE @searchPattern OR vend.name LIKE @searchPattern OR vend.code LIKE @searchPattern OR pcm.bill_no LIKE @searchPattern OR pcm.remarks LIKE @searchPattern)`;
                request.input("searchPattern", sql.NVarChar, `%${dataFilter.search.trim()}%`);
            }

            query += ` ORDER BY pcm.credit_date DESC, pcm.id DESC`;

            const result = await request.query(query);
            return result.recordset;
        } catch (err) {
            console.error('Error in getPurchaseCreditReport:', err);
            throw new Error('Error retrieving purchase credit report: ' + err.message);
        }
    }

};

module.exports = PurchaseCreditmemo;
