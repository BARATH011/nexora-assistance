const getConnection = require('../server');
const sql = require('mssql');
function flipSign(account) {
    account.total_credit = -account.total_credit;
    account.total_debit = -account.total_debit;
    account.total_balance = -account.total_balance;

    if (Array.isArray(account.children)) {
        account.children.forEach(flipSign);
    }
}
class JournalEntry {
    static tablename = 'journal_entry';

    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
            return result.recordset;
        } catch (err) {
            console.error('Error fetching journal entries:', err);
            throw new Error('Error fetching journal entries');
        }
    }

    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT  [id]
                ,[journal_no]
                ,FORMAT(posting_date, 'yyyy-MM-dd') as [posting_date]
                ,FORMAT(due_date, 'yyyy-MM-dd') as [due_date]
                ,FORMAT(document_date, 'yyyy-MM-dd') as [document_date]
                ,[remarks]
                ,[journal_remarks]
                ,[bill_no]
                ,FORMAT(bill_date, 'yyyy-MM-dd') as [bill_date]
                ,[origin]
                ,[origin_no]
                ,[trans_no]
                ,[trans_code]
                ,[bp_project_id]
                ,[is_active]
                ,[ref1]
                ,[ref2]
                ,[ref3]
                ,[total_amount]
                ,[is_revese_date]
                ,[revese_date]
                ,[status]
                ,[cancel_reason] FROM ${this.tablename} WHERE id = @id`);
            return result.recordset[0];
        } catch (err) {
            console.error('Error fetching journal entry by ID:', err);
            throw new Error('Error fetching journal entry by ID');
        }
    }

    static async getLastItem(req) {
        try {
            const pool = await getConnection(req);
            // MAX(journal_no), not "journal_no of the last-inserted row" — journal_no
            // is a free-text, user-editable field (see addjournal's "Journal No" input),
            // so the most recently inserted row isn't reliably the highest-numbered one.
            // Using ORDER BY id DESC here let "next number" fall behind and collide with
            // an existing journal_no.
            const result = await pool.request()
                .query(`SELECT MAX(journal_no) AS journal_no FROM ${this.tablename}`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching purchase comparequote: ${error.message}`);
        }
    }

    static async create(data, req, transaction) {

        try {
            const pool = await getConnection(req);
            // let result = await pool.request()
            let request = (transaction ? new sql.Request(transaction) : pool.request());
            // const result = await pool.request()

            const result = await request
                .input('journal_no', sql.Int, data.journal_no)
                .input('posting_date', sql.Date, data.posting_date || null)
                .input('due_date', sql.Date, data.due_date || null)
                .input('document_date', sql.Date, data.document_date || null)
                .input('remarks', sql.Text, data.remarks || null)
                .input('journal_remarks', sql.NVarChar, data.journal_remarks || null)
                .input('origin', sql.NVarChar, data.origin || null)
                .input('origin_no', sql.Int, data.origin_no || null)
                .input('trans_no', sql.Int, data.trans_no || null)
                .input('trans_code', sql.NVarChar, data.trans_code || null)
                .input('bp_project_id', sql.Int, data.bp_project_id || null)
                .input('is_active', sql.Bit, data.is_active ?? 1)
                .input('created_by', sql.Int, data.created_by)
                .input('ref1', sql.NVarChar, data.ref1 || null)
                .input('ref2', sql.NVarChar, data.ref2 || null)
                .input('ref3', sql.NVarChar, data.ref3 || null)
                .input('total_amount', sql.Float, data.total_amount || null)
                .input('is_revese_date', sql.Bit, data.is_revese_date || null)
                .input('revese_date', sql.Date, data.revese_date || null)
                .input('payment_on_account', sql.Bit, data.payment_on_account ?? null)   // NEW
                .input('bill_no', sql.NVarChar(100), data.bill_no || null)
                .input('bill_date', sql.Date, data.bill_date || null)
                .input('status', sql.NVarChar, data.status || 'Open')
                .query(`
                    INSERT INTO ${this.tablename} (
                        journal_no, posting_date, due_date, document_date, remarks, journal_remarks, origin, origin_no, trans_no, trans_code, bp_project_id, is_active, created_by, ref1, ref2, ref3, total_amount, is_revese_date, revese_date, payment_on_account, status, bill_no, bill_date
                    ) VALUES (
                        @journal_no, @posting_date, @due_date, @document_date, @remarks, @journal_remarks, @origin, @origin_no, @trans_no, @trans_code, @bp_project_id, @is_active, @created_by, @ref1, @ref2, @ref3 , @total_amount, @is_revese_date, @revese_date, @payment_on_account, @status, @bill_no, @bill_date
                    );  SELECT SCOPE_IDENTITY() AS id
                `);
            // console.log(` INSERT INTO ${this.tablename} (
            //         journal_no, posting_date, due_date, document_date, remarks, origin, origin_no, trans_no, trans_code, bp_project_id, is_active, created_by, ref1, ref2, ref3, total_amount
            //     ) VALUES (
            //         '${data.journal_no}', '${ data.posting_date}', '${ data.due_date}', '${ data.document_date}', '${ data.remarks}', '${ data.origin}', '${ data.origin_no}', '${ data.trans_no}', '${ data.trans_code}', '${ data.bp_project_id}', '${ data.is_active}', '${ data.created_by}', '${ data.ref1}', '${ data.ref2}', '${ data.ref3 }', '${ data.total_amount }'
            //     );  SELECT SCOPE_IDENTITY() AS id`);


            return result.recordset[0].id;
        } catch (err) {
            console.error('Error creating journal entry:', err);
            throw new Error('Error creating journal entry');
        }
    }

    static async update(id, data, req, transaction) {
        try {
            const pool = await getConnection(req);
            let request = transaction ? new sql.Request(transaction) : pool.request();
            let result = await request
                .input('id', sql.Int, id)
                .input('journal_no', sql.Int, data.journal_no)
                .input('posting_date', sql.Date, data.posting_date || null)
                .input('due_date', sql.Date, data.due_date || null)
                .input('document_date', sql.Date, data.document_date || null)
                .input('remarks', sql.Text, data.remarks || null)
                .input('journal_remarks', sql.NVarChar, data.journal_remarks || null)
                .input('origin', sql.NVarChar, data.origin || null)
                .input('origin_no', sql.Int, data.origin_no || null)
                .input('trans_no', sql.Int, data.trans_no || null)
                .input('trans_code', sql.NVarChar, data.trans_code || null)
                .input('bp_project_id', sql.Int, data.bp_project_id || null)
                .input('is_active', sql.TinyInt, data.is_active)
                .input('total_amount', sql.Float, data.total_amount || null)
                .input('updated_by', sql.Int, data.updated_by)
                .input('bill_no', sql.NVarChar(100), data.bill_no || null)
                .input('bill_date', sql.Date, data.bill_date || null)
                .query(`
                    UPDATE ${this.tablename} SET
                        journal_no = @journal_no,
                        posting_date = @posting_date,
                        due_date = @due_date,
                        document_date = @document_date,
                        remarks = @remarks,
                        journal_remarks = @journal_remarks,
                        origin = @origin,
                        origin_no = @origin_no,
                        trans_no = @trans_no,
                        trans_code = @trans_code,
                        bp_project_id = @bp_project_id,
                        is_active = @is_active,
                        total_amount = @total_amount,
                        bill_no = @bill_no,
                        bill_date = @bill_date,
                        updated_by = @updated_by
                    WHERE id = @id
                `);
            return result.recordset;
        } catch (err) {
            console.error('Error updating journal entry:', err);
            throw new Error('Error updating journal entry');
        }
    }

    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
            return result.recordset;
        } catch (err) {
            console.error('Error deleting journal entry:', err);
            throw new Error('Error deleting journal entry');
        }
    }

    // Cancel a direct journal entry (origin = 'JE'). The original journal row is
    // left untouched except for status/cancel_reason — the value reversal is
    // posted as a brand new journal entry by the controller.
    static async cancelEntry(id, userId, req, transaction) {
        try {
            const pool = await getConnection(req);
            const comment = req.body?.comment || '';
            let request = transaction ? new sql.Request(transaction) : pool.request();
            await request
                .input('id', sql.Int, id)
                .input('updated_by', sql.Int, userId)
                .input('cancel_reason', sql.NVarChar(sql.MAX), comment)
                .query(`
                    UPDATE ${this.tablename} SET
                        status = 'Cancelled',
                        cancel_reason = @cancel_reason,
                        updated_by = @updated_by
                    WHERE id = @id
                `);
        } catch (err) {
            console.error('Error cancelling journal entry:', err);
            throw new Error('Error cancelling journal entry');
        }
    }

    // static async getBalanceSheet(dataFilter) {
    //     try {
    //       console.log("dataFilter:", dataFilter);
    //       const pool = await getConnection(req);


    //     //  let query = `SELECT gl_account_id, sum(credit) as credit, sum(debit) as debit, (sum(debit)-sum(credit)) as balance, (SELECT account_name FROM chart_accounts  WHERE id= A.gl_account_id) As account_name  FROM vw_journal_entry AS A WHERE (A.posting_date BETWEEN @startDate AND @endDate)`;
    //     let query = `SELECT id, account_name, '' as gl_account_id,  '' as credit, '' as debit, '' as balance  FROM chart_accounts WHERE   level = @levelId`;
    //       let countQuery = `SELECT COUNT(*) AS totalRecords FROM vw_journal_entry WHERE (posting_date BETWEEN @startDate AND @endDate)`;
    //       let request = pool.request();

    //       // Apply order_no filter only if it's provided
    //     //   if (dataFilter.search !== null && dataFilter.search !== undefined && dataFilter.search !== '') {
    //     //     query += ` AND order_no = @order_no`;
    //     //     countQuery += ` AND order_no = @order_no`;
    //     //     request.input("order_no", sql.Int, dataFilter.search);
    //     //   }

    //       // Apply status filter only if it's not 'All'
    //     //   if (dataFilter.status !== 'All') {
    //     //     query += ` AND status = @status`;
    //     //     countQuery += ` AND status = @status`;
    //     //     request.input("status", sql.NVarChar, dataFilter.status);
    //     //   }

    //       // Add date range filter
    //       request
    //         .input("startDate", sql.Date, dataFilter.startDate)
    //         .input("endDate", sql.Date, dataFilter.endDate)
    //         .input("levelId", sql.Int, dataFilter.level);
    //       // Calculate the offset for pagination
    //       const perPage = dataFilter.perPage || 10; // Default items per page
    //       const currentPage = dataFilter.currentPage || 1; // Default to page 1
    //       const offset = (currentPage - 1) * perPage;

    //       // Add pagination to the query
    //      //   query += ` GROUP BY A.gl_account_id`
    //       // query += ` ORDER BY posting_date OFFSET @offset ROWS FETCH NEXT @perPage ROWS ONLY`;
    //       // request
    //       //   .input("offset", sql.Int, offset)
    //       //   .input("perPage", sql.Int, perPage);

    //       // Print the constructed query
    //       console.log("Constructed Query:", query);
    //       console.log("Count Query:", countQuery);

    //       // Execute the count query to get the total number of records
    //       const countResult = await request.query(countQuery);
    //       const totalRecords = countResult.recordset[0].totalRecords;
    //       const totalPages = Math.ceil(totalRecords / perPage);

    //       // Execute the main query to get the paginated result set
    //       const result = await request.query(query);
    //       const recordset = result.recordset;

    //       return {
    //         records: recordset,
    //         totalPages: totalPages,
    //         totalRecords: totalRecords,
    //         currentPage: currentPage,
    //         perPage: perPage
    //       };
    //     } catch (err) {
    //       console.error('Error retrieving journal entry:', err);
    //       throw new Error('Error retrieving journal entry');
    //     }
    //   }


    // static async getBalanceSheet(dataFilter) {
    //     try {
    //         console.log("dataFilter:", dataFilter);
    //         const pool = await getConnection(req);

    //         // Fetch all records up to the requested level, including parent-child relationships
    //         let query = `
    //             SELECT id, account_no, account_name, parent_id, level, '' as gl_account_id, '' as credit, '' as debit, '' as balance, 0 as showChildren
    //             FROM chart_accounts 
    //             WHERE level <= @levelId
    //             ORDER BY level, id
    //         `;

    //         let request = pool.request();
    //         request
    //             .input("startDate", sql.Date, dataFilter.startDate)
    //             .input("endDate", sql.Date, dataFilter.endDate)
    //             .input("levelId", sql.Int, dataFilter.level);

    //         console.log("Constructed Query:", query);

    //         // Execute the main query to get all accounts up to the requested level
    //         const result = await request.query(query);
    //         const records = result.recordset;

    //         // Convert flat data to hierarchical structure
    //         const hierarchyData = buildHierarchy(records);
    //         return hierarchyData;
    //         // return {
    //         //     status: 'success',
    //         //     data: hierarchyData
    //         // };
    //     } catch (err) {
    //         console.error('Error retrieving balance sheet:', err);
    //         throw new Error('Error retrieving balance sheet');
    //     }
    // }


    // static async getBalanceSheet(dataFilter) {
    //     try {
    //         console.log("dataFilter:", dataFilter);
    //         const pool = await getConnection(req);

    //         // Fetch all records up to the requested level, including parent-child relationships
    //         let query = `
    //             SELECT 
    //                 CA.id, 
    //                 CA.account_no, 
    //                 CA.account_name, 
    //                 CA.parent_id, 
    //                 CA.level, 
    //                 COALESCE(SUM(A.gl_account_id), 0) AS gl_account_id, 
    //                 COALESCE(SUM(A.credit), 0) AS credit, 
    //                 COALESCE(SUM(A.debit), 0) AS debit, 
    //                 COALESCE(SUM(A.debit) - SUM(A.credit), 0) AS balance, 
    //                 0 AS showChildren
    //             FROM 
    //                 chart_accounts CA
    //             LEFT JOIN 
    //                 vw_journal_entry A ON CA.id = A.gl_account_id AND A.posting_date BETWEEN @startDate AND @endDate
    //             WHERE 
    //                 CA.level <= @levelId
    //             GROUP BY 
    //                 CA.id, CA.account_no, CA.account_name, CA.parent_id, CA.level
    //             ORDER BY 
    //                 CA.level, CA.id
    //         `;

    //         let request = pool.request();
    //         request
    //             .input("startDate", sql.Date, dataFilter.startDate)
    //             .input("endDate", sql.Date, dataFilter.endDate)
    //             .input("levelId", sql.Int, dataFilter.level);

    //         console.log("Constructed Query:", query);

    //         // Execute the main query to get all accounts up to the requested level
    //         const result = await request.query(query);
    //         const records = result.recordset;

    //         // Convert flat data to hierarchical structure
    //         const hierarchyData = buildHierarchy(records);
    //         return hierarchyData;

    //     } catch (err) {
    //         console.error('Error retrieving balance sheet:', err);
    //         throw new Error('Error retrieving balance sheet');
    //     }
    // }


    static async getBalanceSheet(dataFilter, req) {
        try {
            console.log("dataFilter:", dataFilter);
            const pool = await getConnection(req);

            // Fetch all records up to the requested level, including parent-child relationships
            let query = `
                WITH AccountBalances AS (
                    SELECT 
                        CA.id, 
                        CA.account_no, 
                        CA.account_name, 
                        CA.parent_id, 
                        CA.level, 
                        COALESCE(SUM(A.credit), 0) AS total_credit, 
                        COALESCE(SUM(A.debit), 0) AS total_debit,
                        COALESCE(SUM(A.debit) - SUM(A.credit), 0) AS total_balance
                    FROM 
                        chart_accounts CA
                    LEFT JOIN 
                        vw_journal_entry A ON CA.id = A.gl_account_id AND A.posting_date BETWEEN @startDate AND @endDate
                    WHERE 
                        CA.level <= @levelId
                    GROUP BY 
                        CA.id, CA.account_no, CA.account_name, CA.parent_id, CA.level
                )
                SELECT 
                    id, 
                    account_no, 
                    account_name, 
                    parent_id, 
                    level, 
                    total_credit, 
                    total_debit, 
                    total_balance,
                    0 AS showChildren
                FROM 
                    AccountBalances
                ORDER BY 
                    level, id
            `;

            let request = pool.request();
            request
                .input("startDate", sql.Date, dataFilter.startDate)
                .input("endDate", sql.Date, dataFilter.endDate)
                .input("levelId", sql.Int, dataFilter.level);

            console.log("Constructed Query:", query);

            // Execute the main query to get all accounts up to the requested level
            const result = await request.query(query);
            const records = result.recordset;

            // Convert flat data to hierarchical structure
            const hierarchyData = buildHierarchy(records);

            // Calculate totals recursively for each level
            const calculateTotals = (data) => {
                return data.map(account => {
                    if (account.children && account.children.length > 0) {
                        const childrenTotals = calculateTotals(account.children);
                        const childTotals = childrenTotals.reduce((acc, child) => {
                            acc.total_credit += child.total_credit;
                            acc.total_debit += child.total_debit;
                            acc.total_balance += child.total_balance;
                            return acc;
                        }, { total_credit: 0, total_debit: 0, total_balance: 0 });

                        // Combine totals from children with current account totals
                        account.total_credit += childTotals.total_credit;
                        account.total_debit += childTotals.total_debit;
                        account.total_balance += childTotals.total_balance;
                    }
                    return account;
                });
            };

            // Calculate totals for hierarchyData
            const updatedHierarchyData = calculateTotals(hierarchyData);

            // // You can create a total entry for level 1 if desired
            // const level1Totals = {
            //     account_no: "",
            //     account_name: "Total Level 1",
            //     total_credit: updatedHierarchyData.reduce((sum, account) => sum + account.total_credit, 0),
            //     total_debit: updatedHierarchyData.reduce((sum, account) => sum + account.total_debit, 0),
            //     total_balance: updatedHierarchyData.reduce((sum, account) => sum + account.total_balance, 0),
            //     level: 1,
            //     showChildren: 0,
            //     children: [] // No children for the total
            // };

            // // Optionally append the level 1 total to your final result
            // updatedHierarchyData.push(level1Totals);

            return updatedHierarchyData;

        } catch (err) {
            console.error('Error retrieving balance sheet:', err);
            throw new Error('Error retrieving balance sheet');
        }
    }

    //     static async getExpenditure(dataFilter, req) {
    //     try {
    //         console.log("dataFilter:", dataFilter);
    //         const pool = await getConnection(req);

    //         // First, get the month columns based on period
    //         let monthColumns = [];
    //         const startDate = new Date(dataFilter.startDate);
    //         const endDate = new Date(dataFilter.endDate);

    //         if (dataFilter.period === 'monthly') {
    //             let current = new Date(startDate);
    //             while (current <= endDate) {
    //                 monthColumns.push(formatDate(current, 'MMM yyyy'));
    //                 current.setMonth(current.getMonth() + 1);
    //             }
    //         } else if (dataFilter.period === 'quarterly') {
    //             let current = new Date(startDate);
    //             while (current <= endDate) {
    //                 const quarter = Math.floor(current.getMonth() / 3) + 1;
    //                 monthColumns.push('Q' + quarter + ' ' + current.getFullYear());
    //                 current.setMonth(current.getMonth() + 3);
    //             }
    //         } else if (dataFilter.period === 'half-yearly') {
    //             let current = new Date(startDate);
    //             while (current <= endDate) {
    //                 const half = current.getMonth() < 6 ? 'H1' : 'H2';
    //                 monthColumns.push(half + ' ' + current.getFullYear());
    //                 current.setMonth(current.getMonth() + 6);
    //             }
    //         } else if (dataFilter.period === 'yearly') {
    //             let current = new Date(startDate);
    //             while (current <= endDate) {
    //                 monthColumns.push(current.getFullYear().toString());
    //                 current.setFullYear(current.getFullYear() + 1);
    //             }
    //         }

    //         // Build the month-wise query
    //         let monthQuery = `
    //             WITH month_series AS (
    //                 SELECT 
    //                     FORMAT(DATEADD(MONTH, n, @startDate), 'MMM yyyy') AS month,
    //                     DATEADD(MONTH, n, @startDate) AS month_start,
    //                     DATEADD(MONTH, n + 1, @startDate) AS month_end
    //                 FROM (
    //                     SELECT 0 AS n UNION SELECT 1 UNION SELECT 2 UNION SELECT 3 
    //                     UNION SELECT 4 UNION SELECT 5 UNION SELECT 6 UNION SELECT 7
    //                     UNION SELECT 8 UNION SELECT 9 UNION SELECT 10 UNION SELECT 11
    //                 ) AS numbers
    //                 WHERE DATEADD(MONTH, n, @startDate) <= @endDate
    //             ),
    //             account_balances AS (
    //                 SELECT 
    //                     CA.id, 
    //                     CA.account_no, 
    //                     CA.account_name, 
    //                     CA.parent_id, 
    //                     CA.level,
    //                     MS.month,
    //                     MS.month_start,
    //                     MS.month_end,
    //                     COALESCE(SUM(A.credit), 0) AS total_credit, 
    //                     COALESCE(SUM(A.debit), 0) AS total_debit,
    //                     COALESCE(SUM(A.debit) - SUM(A.credit), 0) AS total_balance
    //                 FROM 
    //                     chart_accounts CA
    //                 CROSS JOIN 
    //                     month_series MS
    //                 LEFT JOIN 
    //                     vw_journal_entry A ON CA.id = A.gl_account_id 
    //                     AND A.posting_date >= MS.month_start 
    //                     AND A.posting_date < MS.month_end
    //                 WHERE 
    //                     CA.level <= @levelId
    //                     AND (A.gl_account_id IS NOT NULL OR A.gl_account_id IS NULL)
    //                 GROUP BY 
    //                     CA.id, CA.account_no, CA.account_name, CA.parent_id, CA.level,
    //                     MS.month, MS.month_start, MS.month_end
    //             )
    //             SELECT 
    //                 id, 
    //                 account_no, 
    //                 account_name, 
    //                 parent_id, 
    //                 level, 
    //                 month,
    //                 total_credit, 
    //                 total_debit, 
    //                 total_balance,
    //                 0 AS showChildren
    //             FROM 
    //                 account_balances
    //             ORDER BY 
    //                 level, id, month_start
    //         `;

    //         // Alternative: Pivot the data to get month-wise columns
    //         let pivotQuery = `
    //             WITH month_series AS (
    //                 SELECT 
    //                     FORMAT(DATEADD(MONTH, n, @startDate), 'MMM yyyy') AS month,
    //                     DATEADD(MONTH, n, @startDate) AS month_start,
    //                     DATEADD(MONTH, n + 1, @startDate) AS month_end,
    //                     n
    //                 FROM (
    //                     SELECT 0 AS n UNION SELECT 1 UNION SELECT 2 UNION SELECT 3 
    //                     UNION SELECT 4 UNION SELECT 5 UNION SELECT 6 UNION SELECT 7
    //                     UNION SELECT 8 UNION SELECT 9 UNION SELECT 10 UNION SELECT 11
    //                 ) AS numbers
    //                 WHERE DATEADD(MONTH, n, @startDate) <= @endDate
    //             ),
    //             account_balances AS (
    //                 SELECT 
    //                     CA.id, 
    //                     CA.account_no, 
    //                     CA.account_name, 
    //                     CA.parent_id, 
    //                     CA.level,
    //                     MS.month,
    //                     MS.n,
    //                     COALESCE(SUM(A.debit) - SUM(A.credit), 0) AS total_balance
    //                 FROM 
    //                     chart_accounts CA
    //                 CROSS JOIN 
    //                     month_series MS
    //                 LEFT JOIN 
    //                     vw_journal_entry A ON CA.id = A.gl_account_id 
    //                     AND A.posting_date >= MS.month_start 
    //                     AND A.posting_date < MS.month_end
    //                 WHERE 
    //                     CA.level <= @levelId
    //                 GROUP BY 
    //                     CA.id, CA.account_no, CA.account_name, CA.parent_id, CA.level,
    //                     MS.month, MS.n
    //             )
    //             SELECT 
    //                 id, 
    //                 account_no, 
    //                 account_name, 
    //                 parent_id, 
    //                 level,
    //                 0 AS showChildren,
    //                 ${monthColumns.map((month, index) => 
    //                     `MAX(CASE WHEN month = '${month}' THEN total_balance ELSE 0 END) AS [${month.replace(/\s/g, '_')}]`
    //                 ).join(',\n                ')}
    //             FROM 
    //                 account_balances
    //             GROUP BY 
    //                 id, account_no, account_name, parent_id, level
    //             ORDER BY 
    //                 level, id
    //         `;

    //         let request = pool.request();
    //         request
    //             .input("startDate", sql.Date, dataFilter.startDate)
    //             .input("endDate", sql.Date, dataFilter.endDate)
    //             .input("levelId", sql.Int, dataFilter.level);

    //         console.log("Constructed Query:", pivotQuery);

    //         // Execute the main query to get all accounts up to the requested level with month-wise data
    //         const result = await request.query(pivotQuery);
    //         const records = result.recordset;

    //         // Convert flat data to hierarchical structure
    //         const hierarchyData = buildHierarchy(records);

    //         // Calculate totals for each month recursively
    //         const calculateMonthTotals = (data) => {
    //             return data.map(account => {
    //                 if (account.children && account.children.length > 0) {
    //                     const childrenTotals = calculateMonthTotals(account.children);

    //                     // Sum up month-wise totals from children
    //                     monthColumns.forEach(month => {
    //                         const key = month.replace(/\s/g, '_');
    //                         account[key] = (account[key] || 0) + childrenTotals.reduce((sum, child) => sum + (child[key] || 0), 0);
    //                     });
    //                 }
    //                 return account;
    //             });
    //         };

    //         // Calculate totals for hierarchyData
    //         const updatedHierarchyData = calculateMonthTotals(hierarchyData);

    //         // Add month columns as a separate property for frontend
    //         const response = {
    //             data: updatedHierarchyData,
    //             monthColumns: monthColumns,
    //             period: dataFilter.period
    //         };

    //         return response;

    //     } catch (err) {
    //         console.error('Error retrieving balance sheet:', err);
    //         throw new Error('Error retrieving balance sheet');
    //     }
    // }

    static async getExpenditure_branchwise(dataFilter, req) {
        try {
            console.log("dataFilter:", dataFilter);
            const pool = await getConnection(req);

            const rootId = parseInt(dataFilter.accountIds, 10) || 2173;
            const levelId = parseInt(dataFilter.level, 10) || 5;

            // Always join through to branch_details now — branch is the pivot column,
            // not the month. When branch_id === 'All' we just skip the WHERE filter
            // but still group by branch so every branch gets its own column.
            let query = `
            WITH full_tree AS (
                SELECT id, account_no, account_name, parent_id, level, 1 AS depth
                FROM chart_accounts
                 ${dataFilter.accountIds !== 'All' ? 'WHERE id = @rootId' : 'WHERE id = 2173'}

                UNION ALL

                SELECT CA.id, CA.account_no, CA.account_name, CA.parent_id, CA.level, FT.depth + 1
                FROM chart_accounts CA
                INNER JOIN full_tree FT ON CA.parent_id = FT.id
                WHERE FT.depth < 5
            ),
            closure AS (
                SELECT id AS ancestor_id, id AS descendant_id
                FROM full_tree

                UNION ALL

                SELECT C.ancestor_id, FT.id
                FROM closure C
                INNER JOIN full_tree FT ON FT.parent_id = C.descendant_id
            ),
            tree_flagged AS (
                SELECT 
                    FT.id, FT.account_no, FT.account_name, FT.parent_id, FT.level, FT.depth,
                    CASE WHEN EXISTS (
                        SELECT 1 FROM full_tree C WHERE C.parent_id = FT.id  
                    ) THEN 1 ELSE 0 END AS is_parent
                FROM full_tree FT
                WHERE FT.id <> 2275
                    AND FT.depth = @levelId         
            )
            SELECT 
                TF.id, TF.account_no, TF.account_name, TF.parent_id, TF.level, TF.depth, TF.is_parent,
                B.id   AS branch_id,
                B.name AS branch_name,
                ISNULL(ISNULL(SUM(J.debit), 0.00) - ISNULL(SUM(J.credit), 0.00), 0.00) AS total_gross_value
            FROM tree_flagged TF
            INNER JOIN closure CL ON CL.ancestor_id = TF.id     
            INNER JOIN journal_entry_accounting J 
                ON J.gl_account_id = CL.descendant_id
                AND J.created_at >= @startDate
                AND J.created_at < @endDate
            INNER JOIN journal_entry JE ON JE.id = J.journal_id
            INNER JOIN outgoing_payments O ON O.transaction_no = JE.id
            INNER JOIN outgoing_payments_items OI ON OI.outgoing_payment_id = O.id
            INNER JOIN branch_details B ON B.id = OI.branch_id
            ${dataFilter.branch_id !== 'All' ? 'WHERE OI.branch_id = @branch_id' : ''}
            GROUP BY TF.id, TF.account_no, TF.account_name, TF.parent_id, TF.level, TF.depth, TF.is_parent,
                     B.id, B.name
            ORDER BY TF.level, TF.id;
        `;

            let request = pool.request();
            request
                .input("startDate", sql.Date, dataFilter.startDate)
                .input("endDate", sql.Date, dataFilter.endDate)
                .input("levelId", sql.Int, levelId);

            if (dataFilter.branch_id !== 'All') {
                request.input("branch_id", sql.Int, dataFilter.branch_id);
            }
            if (dataFilter.accountIds !== 'All') {
                request.input("rootId", sql.Int, rootId);
            }

            console.log("Constructed Query:", query);
            const result = await request.query(query);
            const records = result.recordset;
            console.log("Raw records count:", records.length);

            // --- branch columns: built from whatever branches actually appear ---
            // sanitize the same way month labels used to be (spaces -> underscores)
            // so template access via item[key] keeps working.
            const branchColumns = [];       // display labels, in first-seen order
            const branchKeySeen = new Set();

            // --- collapse flat rows into one row per account ---
            const accountMap = new Map();
            records.forEach(record => {
                if (!accountMap.has(record.id)) {
                    accountMap.set(record.id, {
                        id: record.id,
                        account_no: record.account_no,
                        account_name: record.account_name,
                        parent_id: record.parent_id,
                        level: record.level,
                        depth: record.depth,
                        is_parent: record.is_parent,
                        showChildren: 0,
                        children: []
                    });
                }
                const acc = accountMap.get(record.id);

                if (record.branch_name) {
                    const label = record.branch_name;
                    const key = label.replace(/\s/g, '_');
                    if (!branchKeySeen.has(key)) {
                        branchKeySeen.add(key);
                        branchColumns.push(label);
                    }
                    acc[key] = record.total_gross_value;
                }
            });

            // fill in zeros for branches an account has no rows for
            accountMap.forEach(acc => {
                branchColumns.forEach(branch => {
                    const key = branch.replace(/\s/g, '_');
                    if (acc[key] === undefined) acc[key] = 0;
                });
            });

            // --- null out root-level parent_id so buildHierarchy treats them as roots ---
            // const nodesForHierarchy = Array.from(accountMap.values()).map(acc => ({
            //     ...acc,
            //     parent_id: acc.parent_id === rootId ? null : acc.parent_id
            // }));

            // const hierarchyData = buildHierarchy(nodesForHierarchy);

            // return {
            //     data: hierarchyData,
            //     branchColumns: branchColumns,
            //     period: dataFilter.period,
            //     totalRecords: hierarchyData.length
            // };
            const flatData = Array.from(accountMap.values()).sort((a, b) => {
                if (a.account_no < b.account_no) return -1;
                if (a.account_no > b.account_no) return 1;
                return 0;
            });

            return {
                data: flatData,
                branchColumns: branchColumns,
                period: dataFilter.period,
                totalRecords: flatData.length
            };
        } catch (err) {
            console.error('Error retrieving expenditure report:', err);
            throw new Error('Error retrieving expenditure report: ' + err.message);
        }
    }

    //     static async getExpenditure_branchwise(dataFilter, req) {
    //         try {
    //             console.log("dataFilter:", dataFilter);
    //             const pool = await getConnection(req);

    //             const rootId = parseInt(dataFilter.rootId, 10) || 2173;
    //             const levelId = parseInt(dataFilter.level, 10) || 5;

    //             let query
    //             if (dataFilter.branch_id === 'All') {
    //                 query = `
    //             WITH full_tree AS (
    //                 SELECT id, account_no, account_name, parent_id, level, 0 AS depth
    //                 FROM chart_accounts
    //                 WHERE id = 2173

    //                 UNION ALL

    //                 SELECT CA.id, CA.account_no, CA.account_name, CA.parent_id, CA.level, FT.depth + 1
    //                 FROM chart_accounts CA
    //                 INNER JOIN full_tree FT ON CA.parent_id = FT.id
    //                 WHERE FT.depth < 5
    //             ),
    //             closure AS (

    //                 SELECT id AS ancestor_id, id AS descendant_id
    //                 FROM full_tree

    //                 UNION ALL

    //                 SELECT C.ancestor_id, FT.id
    //                 FROM closure C
    //                 INNER JOIN full_tree FT ON FT.parent_id = C.descendant_id
    //             ),
    //             tree_flagged AS (
    //                 SELECT 
    //                     FT.id, FT.account_no, FT.account_name, FT.parent_id, FT.level, FT.depth,
    //                     CASE WHEN EXISTS (
    //                         SELECT 1 FROM full_tree C WHERE C.parent_id = FT.id  
    //                     ) THEN 1 ELSE 0 END AS is_parent
    //                 FROM full_tree FT
    //                 WHERE FT.id <> 2173
    //                     AND FT.depth < @levelId         
    //             )
    //             SELECT 
    //                 TF.id, TF.account_no, TF.account_name, TF.parent_id, TF.level, TF.depth, TF.is_parent,
    //                 FORMAT(J.created_at, 'yyyy-MM') AS month,
    //                 ISNULL(ISNULL(SUM(J.debit), 0.00)-ISNULL(SUM(J.credit), 0.00), 0.00) AS total_gross_value
    //             FROM tree_flagged TF
    //             inner JOIN closure CL ON CL.ancestor_id = TF.id     
    //             inner JOIN journal_entry_accounting J 
    //                 ON J.gl_account_id = CL.descendant_id
    //                 AND J.created_at >= @startDate
    //                 AND J.created_at < @endDate
    //             GROUP BY TF.id, TF.account_no, TF.account_name, TF.parent_id, TF.level, TF.depth, TF.is_parent,
    //                      FORMAT(J.created_at, 'yyyy-MM')
    //             ORDER BY TF.level, TF.id;
    //         `;
    //             } else {
    //                 query = `
    //             WITH full_tree AS (
    //                 SELECT id, account_no, account_name, parent_id, level, 0 AS depth
    //                 FROM chart_accounts
    //                 WHERE id = 2173
    //                 UNION ALL
    //                 SELECT CA.id, CA.account_no, CA.account_name, CA.parent_id, CA.level, FT.depth + 1
    //                 FROM chart_accounts CA
    //                 INNER JOIN full_tree FT ON CA.parent_id = FT.id
    //                 WHERE FT.depth < 5
    //             ),
    //             closure AS (

    //                 SELECT id AS ancestor_id, id AS descendant_id
    //                 FROM full_tree

    //                 UNION ALL

    //                 SELECT C.ancestor_id, FT.id
    //                 FROM closure C
    //                 INNER JOIN full_tree FT ON FT.parent_id = C.descendant_id
    //             ),
    //             tree_flagged AS (
    //                 SELECT 
    //                     FT.id, FT.account_no, FT.account_name, FT.parent_id, FT.level, FT.depth,
    //                     CASE WHEN EXISTS (
    //                         SELECT 1 FROM full_tree C WHERE C.parent_id = FT.id  
    //                     ) THEN 1 ELSE 0 END AS is_parent
    //                 FROM full_tree FT
    //                 WHERE FT.id <> 2173
    //                     AND FT.depth < @levelId         
    //             )
    //             SELECT 
    //                 TF.id, TF.account_no, TF.account_name, TF.parent_id, TF.level, TF.depth, TF.is_parent,
    //                 FORMAT(J.created_at, 'yyyy-MM') AS month,
    //                 ISNULL(ISNULL(SUM(J.debit), 0.00)-ISNULL(SUM(J.credit), 0.00), 0.00) AS total_gross_value
    //             FROM tree_flagged TF
    //             inner JOIN closure CL ON CL.ancestor_id = TF.id     
    //             inner JOIN journal_entry_accounting J 
    //                 ON J.gl_account_id = CL.descendant_id
    //                 AND J.created_at >= @startDate
    //                 AND J.created_at < @endDate
    //                 inner join journal_entry JE on JE.id = J.journal_id
    // inner join outgoing_payments O on O.transaction_no = JE.id
    // inner join outgoing_payments_items Oi on Oi.outgoing_payment_id = O.id
    // where Oi.branch_id = @branch_id
    //             GROUP BY TF.id, TF.account_no, TF.account_name, TF.parent_id, TF.level, TF.depth, TF.is_parent,
    //                      FORMAT(J.created_at, 'yyyy-MM')
    //             ORDER BY TF.level, TF.id;
    //         `;
    //             }

    //             let request = pool.request();
    //             request
    //                 .input("startDate", sql.Date, dataFilter.startDate)
    //                 .input("endDate", sql.Date, dataFilter.endDate)
    //                 .input("levelId", sql.Int, levelId)
    //             if (dataFilter.branch_id !== 'All') {
    //                 request.input("branch_id", sql.Int, dataFilter.branch_id);
    //             }

    //             console.log("Constructed Query:", query);
    //             const result = await request.query(query);
    //             const records = result.recordset;
    //             console.log("Raw records count:", records.length);

    //             // --- month columns (unchanged) ---
    //             const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    //             const monthColumns = [];
    //             const monthKeyToLabel = {};
    //             let current = new Date(dataFilter.startDate);
    //             const endDate = new Date(dataFilter.endDate);
    //             while (current <= endDate) {
    //                 const label = monthNames[current.getMonth()] + ' ' + current.getFullYear();
    //                 const sqlKey = current.getFullYear() + '-' + String(current.getMonth() + 1).padStart(2, '0');
    //                 monthColumns.push(label);
    //                 monthKeyToLabel[sqlKey] = label;
    //                 current.setMonth(current.getMonth() + 1);
    //             }

    //             // --- collapse flat rows into one row per account ---
    //             const accountMap = new Map();
    //             records.forEach(record => {
    //                 if (!accountMap.has(record.id)) {
    //                     accountMap.set(record.id, {
    //                         id: record.id,
    //                         account_no: record.account_no,
    //                         account_name: record.account_name,
    //                         parent_id: record.parent_id,
    //                         level: record.level,
    //                         depth: record.depth,
    //                         is_parent: record.is_parent,
    //                         showChildren: 0,
    //                         children: []
    //                     });
    //                 }
    //                 const acc = accountMap.get(record.id);
    //                 if (record.month) {
    //                     const label = monthKeyToLabel[record.month];
    //                     if (label) acc[label.replace(/\s/g, '_')] = record.total_gross_value;
    //                 }
    //             });

    //             accountMap.forEach(acc => {
    //                 monthColumns.forEach(month => {
    //                     const key = month.replace(/\s/g, '_');
    //                     if (acc[key] === undefined) acc[key] = 0;
    //                 });
    //             });

    //             // --- null out root-level parent_id so buildHierarchy treats them as roots ---
    //             const nodesForHierarchy = Array.from(accountMap.values()).map(acc => ({
    //                 ...acc,
    //                 parent_id: acc.parent_id === rootId ? null : acc.parent_id
    //             }));

    //             const hierarchyData = buildHierarchy(nodesForHierarchy);

    //             // NOTE: no JS-side rollup needed anymore - SQL's closure join already
    //             // gave every node (leaf or header) its correct total, including headers'
    //             // full subtree sums, directly from the query.

    //             return {
    //                 data: hierarchyData,
    //                 monthColumns: monthColumns,
    //                 period: dataFilter.period,
    //                 totalRecords: hierarchyData.length
    //             };

    //         } catch (err) {
    //             console.error('Error retrieving expenditure report:', err);
    //             throw new Error('Error retrieving expenditure report: ' + err.message);
    //         }
    //     }

    static async getExpenditure(dataFilter, req) {
        try {
            console.log("dataFilter:", dataFilter);
            const pool = await getConnection(req);

            const rootId = parseInt(dataFilter.accountIds, 10) || 2173;
            const levelId = parseInt(dataFilter.level, 10) || 5;

            let query = `
            WITH full_tree AS (
                SELECT id, account_no, account_name, parent_id, level, 1 AS depth
                FROM chart_accounts
                ${dataFilter.accountIds !== 'All' ? 'WHERE id = @rootId' : 'WHERE id = 2173'}

                UNION ALL

                SELECT CA.id, CA.account_no, CA.account_name, CA.parent_id, CA.level, FT.depth + 1
                FROM chart_accounts CA
                INNER JOIN full_tree FT ON CA.parent_id = FT.id
                WHERE FT.depth < 6
            ),
            closure AS (
 
                SELECT id AS ancestor_id, id AS descendant_id
                FROM full_tree

                UNION ALL

                SELECT C.ancestor_id, FT.id
                FROM closure C
                INNER JOIN full_tree FT ON FT.parent_id = C.descendant_id
            ),
            tree_flagged AS (
                SELECT 
                    FT.id, FT.account_no, FT.account_name, FT.parent_id, FT.level, FT.depth,
                    CASE WHEN EXISTS (
                        SELECT 1 FROM full_tree C WHERE C.parent_id = FT.id  
                    ) THEN 1 ELSE 0 END AS is_parent
                FROM full_tree FT
                WHERE  FT.id <> 2275
                    AND FT.depth = @levelId     
            )
            SELECT 
                TF.id, TF.account_no, TF.account_name, TF.parent_id, TF.level, TF.depth, TF.is_parent,
                FORMAT(J.created_at, 'yyyy-MM') AS month,
                ISNULL(ISNULL(SUM(J.debit), 0.00)-ISNULL(SUM(J.credit), 0.00), 0.00) AS total_gross_value
            FROM tree_flagged TF
            inner JOIN closure CL ON CL.ancestor_id = TF.id     
            inner JOIN journal_entry_accounting J 
                ON J.gl_account_id = CL.descendant_id
                AND J.created_at >= @startDate
                AND J.created_at < @endDate
                 INNER JOIN journal_entry JE ON JE.id = J.journal_id
            INNER JOIN outgoing_payments O ON O.transaction_no = JE.id
            INNER JOIN outgoing_payments_items OI ON OI.outgoing_payment_id = O.id
            INNER JOIN branch_details B ON B.id = OI.branch_id
            ${dataFilter.branch_id !== 'All' ? 'WHERE OI.branch_id = @branch_id' : ''}
            GROUP BY TF.id, TF.account_no, TF.account_name, TF.parent_id, TF.level, TF.depth, TF.is_parent,
                     FORMAT(J.created_at, 'yyyy-MM')
            ORDER BY TF.level, TF.id;
        `;

            let request = pool.request();
            request
                .input("startDate", sql.Date, dataFilter.startDate)
                .input("endDate", sql.Date, dataFilter.endDate)
                .input("levelId", sql.Int, levelId);
            if (dataFilter.branch_id !== 'All') {
                request.input("branch_id", sql.Int, dataFilter.branch_id);
            }
            if (dataFilter.branch_id !== 'All') {
                request.input("root", sql.Int, dataFilter.branch_id);
            }
            if (dataFilter.accountIds !== 'All') {
                request.input("rootId", sql.Int, dataFilter.accountIds);
            }

            console.log("Constructed Query:", query);
            const result = await request.query(query);
            const records = result.recordset;
            console.log("Raw records count:", records.length);

            // --- month columns (unchanged) ---
            const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
            const monthColumns = [];
            const monthKeyToLabel = {};
            let current = new Date(dataFilter.startDate);
            const endDate = new Date(dataFilter.endDate);
            while (current <= endDate) {
                const label = monthNames[current.getMonth()] + ' ' + current.getFullYear();
                const sqlKey = current.getFullYear() + '-' + String(current.getMonth() + 1).padStart(2, '0');
                monthColumns.push(label);
                monthKeyToLabel[sqlKey] = label;
                current.setMonth(current.getMonth() + 1);
            }

            // --- collapse flat rows into one row per account ---
            const accountMap = new Map();
            records.forEach(record => {
                if (!accountMap.has(record.id)) {
                    accountMap.set(record.id, {
                        id: record.id,
                        account_no: record.account_no,
                        account_name: record.account_name,
                        parent_id: record.parent_id,
                        level: record.level,
                        depth: record.depth,
                        is_parent: record.is_parent,
                        showChildren: 0,
                        children: []
                    });
                }
                const acc = accountMap.get(record.id);
                if (record.month) {
                    const label = monthKeyToLabel[record.month];
                    if (label) acc[label.replace(/\s/g, '_')] = record.total_gross_value;
                }
            });

            accountMap.forEach(acc => {
                monthColumns.forEach(month => {
                    const key = month.replace(/\s/g, '_');
                    if (acc[key] === undefined) acc[key] = 0;
                });
            });


            // const nodesForHierarchy = Array.from(accountMap.values()).map(acc => ({
            //     ...acc,
            //     parent_id: acc.parent_id === rootId ? null : acc.parent_id
            // }));

            // const hierarchyData = buildHierarchy(nodesForHierarchy);


            // return {
            //     data: hierarchyData,
            //     monthColumns: monthColumns,
            //     period: dataFilter.period,
            //     totalRecords: hierarchyData.length
            // };
            const flatData = Array.from(accountMap.values()).sort((a, b) => {
                if (a.account_no < b.account_no) return -1;
                if (a.account_no > b.account_no) return 1;
                return 0;
            });

            return {
                data: flatData,
                monthColumns: monthColumns,
                period: dataFilter.period,
                totalRecords: flatData.length
            };
        } catch (err) {
            console.error('Error retrieving expenditure report:', err);
            throw new Error('Error retrieving expenditure report: ' + err.message);
        }
    }

    static async getExpenditureConsolidate(dataFilter, req) {
        try {
            const pool = await getConnection(req);

            const startDateStr = dataFilter.startDate || '2026-04-01';
            const endDateStr = dataFilter.endDate || '2027-03-31';
            const branchId = dataFilter.branch_id || 'All';

            // 1. Generate columns based on startDate, endDate, and periodType
            const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
            const periodType = (dataFilter.periodType || dataFilter.period || 'monthly').toLowerCase();

            const startD = new Date(startDateStr);
            const endD = new Date(endDateStr);

            let cur = new Date(startD.getFullYear(), startD.getMonth(), 1);
            const endLimit = new Date(endD.getFullYear(), endD.getMonth(), 1);

            const monthColumns = [];
            const colMap = new Map();

            while (cur <= endLimit) {
                const yyyy = cur.getFullYear();
                const mm = cur.getMonth();
                const yy = String(yyyy).slice(-2);
                const mName = monthNames[mm];
                const sqlKey = `${yyyy}-${String(mm + 1).padStart(2, '0')}`;

                let colKey = '';
                let label = '';

                if (periodType === 'quarterly') {
                    let qNum = 1;
                    let qFyYear = yyyy;
                    if (mm >= 3 && mm <= 5) {
                        qNum = 1;
                        qFyYear = yyyy;
                        label = `Q1 (Apr-Jun ${String(qFyYear).slice(-2)})`;
                    } else if (mm >= 6 && mm <= 8) {
                        qNum = 2;
                        qFyYear = yyyy;
                        label = `Q2 (Jul-Sep ${String(qFyYear).slice(-2)})`;
                    } else if (mm >= 9 && mm <= 11) {
                        qNum = 3;
                        qFyYear = yyyy;
                        label = `Q3 (Oct-Dec ${String(qFyYear).slice(-2)})`;
                    } else {
                        qNum = 4;
                        qFyYear = yyyy - 1;
                        label = `Q4 (Jan-Mar ${yy})`;
                    }
                    colKey = `Q${qNum}_${String(qFyYear).slice(-2)}`;
                } else if (periodType === 'half-yearly') {
                    let hNum = 1;
                    let hFyYear = yyyy;
                    if (mm >= 3 && mm <= 8) {
                        hNum = 1;
                        hFyYear = yyyy;
                        label = `H1 (Apr-Sep ${String(hFyYear).slice(-2)})`;
                    } else {
                        hNum = 2;
                        hFyYear = mm >= 9 ? yyyy : yyyy - 1;
                        label = `H2 (Oct-Mar ${String(hFyYear + 1).slice(-2)})`;
                    }
                    colKey = `H${hNum}_${String(hFyYear).slice(-2)}`;
                } else if (periodType === 'yearly') {
                    const fyStart = mm >= 3 ? yyyy : yyyy - 1;
                    label = `${fyStart}-${fyStart + 1}`;
                    colKey = `FY_${String(fyStart).slice(-2)}_${String(fyStart + 1).slice(-2)}`;
                } else {
                    label = `${mName}-${yy}`;
                    colKey = `${mName}_${yy}`;
                }

                if (!colMap.has(colKey)) {
                    const colDef = { sqlKey, sqlKeys: [sqlKey], colKey, label, year: yyyy, month: mm + 1 };
                    colMap.set(colKey, colDef);
                    monthColumns.push(colDef);
                } else {
                    colMap.get(colKey).sqlKeys.push(sqlKey);
                }

                cur.setMonth(cur.getMonth() + 1);
            }

            const getTxVal = (monthsData, c) => {
                if (!monthsData) return 0;
                if (c.sqlKeys && c.sqlKeys.length) {
                    let sum = 0;
                    for (const k of c.sqlKeys) {
                        sum += (monthsData[k] || 0);
                    }
                    return sum;
                }
                return monthsData[c.sqlKey] || 0;
            };

            // 2. Query chart of accounts under Expenditure (2173)
            // Excluding Offset accounts and Material Expenses (2275)
            const accountsQuery = `
                WITH tree AS (
                    SELECT id, account_no, account_name, parent_id, level, category_type, 1 as depth
                    FROM chart_accounts WHERE id = 2173
                    UNION ALL
                    SELECT c.id, c.account_no, c.account_name, c.parent_id, c.level, c.category_type, t.depth + 1
                    FROM chart_accounts c
                    INNER JOIN tree t ON c.parent_id = t.id
                )
                SELECT id, account_no, account_name, parent_id, level, category_type, depth
                FROM tree
                WHERE account_name NOT LIKE '%Offset%'
                  AND account_no NOT LIKE '%Offset%'
                  AND id <> 2275
                  AND parent_id <> 2275
                ORDER BY depth, account_no;
            `;
            const accountsRes = await pool.request().query(accountsQuery);
            const allAccounts = accountsRes.recordset;

            // 3. Query transactions for the date range
            const txQuery = `
            WITH base_tx AS (
            SELECT 
                J.gl_account_id,
                COALESCE(J.debit, 0) - COALESCE(J.credit, 0) AS net_amount,
                COALESCE(
                    J.branch_id,
                    OPI.branch_id,
                    O.branch_id,
                    PI.branch_showroom_id,
                    PI.branch_id,
                    PR.branch_showroom_id,
                    PR.branch_id,
                    PCM.branch_id,
                    PA.branch_id,
                    PRET.branch_id,
                    JE.branch_id
                ) AS branch_id,
                    -- Document date of the source document; falls back to the
                    -- journal's posting date only for entries with no source document
                    -- (e.g. manual journals)
                CAST(COALESCE(
                    CAST(O.document_date AS DATETIME2),
                    CAST(PI.invoice_date AS DATETIME2),
                    CAST(PR.receipt_date AS DATETIME2),
                    CAST(PCM.credit_date AS DATETIME2),
                    CAST(PA.invoice_date AS DATETIME2),
                    CAST(PRET.return_date AS DATETIME2),
                    CAST(JE.posting_date AS DATETIME2),
                    CAST(JE.created_at AS DATETIME2),
                    CAST(J.created_at AS DATETIME2)
                ) AS DATE) AS effective_date
                FROM journal_entry_accounting J
                INNER JOIN journal_entry JE ON JE.id = J.journal_id
                LEFT JOIN outgoing_payments O ON JE.origin = 'OP' AND O.id = JE.origin_no
                LEFT JOIN outgoing_payments_items OPI ON OPI.outgoing_payment_id = O.id 
                                             AND OPI.gl_account_id = J.gl_account_id
                                             AND (OPI.total_payment = J.debit OR (OPI.total_payment = 0 AND J.debit IS NULL))
                LEFT JOIN purchase_invoice PI ON (JE.origin = 'PI' AND PI.id = JE.origin_no) OR PI.journal_id = JE.id
                LEFT JOIN purchase_receipt PR ON (JE.origin IN ('GRPO', 'PR') AND PR.id = JE.origin_no) OR PR.journal_id = JE.id
                LEFT JOIN purchase_creditmemo PCM ON (JE.origin = 'PCM' AND PCM.id = JE.origin_no) OR PCM.journal_id = JE.id
                LEFT JOIN purchase_advancepay PA ON (JE.origin = 'PA' AND PA.id = JE.origin_no) OR PA.journal_id = JE.id
                LEFT JOIN purchase_return PRET ON (JE.origin = 'PRET' AND PRET.id = JE.origin_no) OR PRET.journal_id = JE.id
            )
            SELECT 
                bt.gl_account_id,
                FORMAT(bt.effective_date, 'yyyy-MM') AS month_key,
                SUM(bt.net_amount) AS total_amount
            FROM base_tx bt
            WHERE bt.effective_date >= @startDate
                    AND bt.effective_date <= @endDate
                    ${branchId !== 'All' ? 'AND bt.branch_id = @branch_id' : ''}
                GROUP BY bt.gl_account_id, FORMAT(bt.effective_date, 'yyyy-MM');
            `;

            const request = pool.request();
            request.input('startDate', sql.Date, startDateStr);
            request.input('endDate', sql.Date, endDateStr);
            if (branchId !== 'All') {
                request.input('branch_id', sql.Int, parseInt(branchId, 10));
            }
            const txRes = await request.query(txQuery);

            const txMap = new Map();
            for (const r of txRes.recordset) {
                if (!txMap.has(r.gl_account_id)) {
                    txMap.set(r.gl_account_id, {});
                }
                txMap.get(r.gl_account_id)[r.month_key] = r.total_amount;
            }

            // 4. Categorize accounts into the 3 sections:
            // A. Direct Expenses: accounts under 2189 (50001)
            const directAccountList = allAccounts
                .filter(a => a.parent_id === 2189)
                .sort((a, b) => a.account_no.localeCompare(b.account_no));

            // B. Purchase Accounts: accounts under 2197 (50003), non-offset
            const purchaseAccountList = allAccounts
                .filter(a => a.parent_id === 2197 && !a.account_name.toLowerCase().includes('offset'))
                .sort((a, b) => a.account_no.localeCompare(b.account_no));

            // C. Indirect Expenses: structured by Subheadings (e.g. 50002-01 Salary Account, 50002-02 Rent Expenses)
            // with all detailed leaf accounts included underneath.
            const indirectSubHeadings = allAccounts
                .filter(a => a.parent_id === 2190)
                .sort((a, b) => a.account_no.localeCompare(b.account_no));

            const indirectFlatRows = [];
            const indirectGroups = [];
            const indirectSubtotal = { total: 0 };
            monthColumns.forEach(c => { indirectSubtotal[c.colKey] = 0; });

            for (const subHead of indirectSubHeadings) {
                // Find all child accounts under this subheading
                const childAccounts = allAccounts
                    .filter(a => a.parent_id === subHead.id)
                    .sort((a, b) => a.account_no.localeCompare(b.account_no));

                const groupRow = {
                    id: subHead.id,
                    gl_code: subHead.account_no,
                    gl_name: subHead.account_name,
                    is_subheading: true,
                    is_title: true,
                    category_type: subHead.category_type || 1,
                    has_children: childAccounts.length > 0,
                    total: 0
                };
                monthColumns.forEach(c => { groupRow[c.colKey] = 0; });

                // Direct transactions on the subheading account itself (if any)
                const directTx = txMap.get(subHead.id) || {};
                monthColumns.forEach(c => {
                    const val = getTxVal(directTx, c);
                    groupRow[c.colKey] += val;
                    groupRow.total += val;
                    indirectSubtotal[c.colKey] += val;
                    indirectSubtotal.total += val;
                });

                const childRows = [];
                for (const child of childAccounts) {
                    const cRow = {
                        id: child.id,
                        gl_code: child.account_no,
                        gl_name: child.account_name,
                        parent_id: subHead.id,
                        parent_code: subHead.account_no,
                        is_subheading: false,
                        is_child: true,
                        is_title: child.category_type === 1,
                        category_type: child.category_type || 2,
                        total: 0
                    };
                    const cTx = txMap.get(child.id) || {};
                    monthColumns.forEach(c => {
                        const val = getTxVal(cTx, c);
                        cRow[c.colKey] = val;
                        cRow.total += val;

                        // Roll up into subheading row
                        groupRow[c.colKey] += val;
                        groupRow.total += val;

                        // Add to overall indirect subtotal
                        indirectSubtotal[c.colKey] += val;
                        indirectSubtotal.total += val;
                    });
                    childRows.push(cRow);
                }

                indirectGroups.push({
                    subheading: groupRow,
                    children: childRows
                });

                // Flat sequence: Subheading row, followed by its child rows
                indirectFlatRows.push(groupRow);
                childRows.forEach(cr => indirectFlatRows.push(cr));
            }

            const formatRows = (accList) => {
                const rows = [];
                const subtotal = { total: 0 };
                monthColumns.forEach(c => { subtotal[c.colKey] = 0; });

                accList.forEach(acc => {
                    const row = {
                        id: acc.id,
                        gl_code: acc.account_no,
                        gl_name: acc.account_name,
                        is_subheading: false,
                        is_child: false,
                        is_title: acc.category_type === 1,
                        category_type: acc.category_type || 2,
                        total: 0
                    };

                    const monthsData = txMap.get(acc.id) || {};
                    monthColumns.forEach(c => {
                        const val = getTxVal(monthsData, c);
                        row[c.colKey] = val;
                        row.total += val;
                        subtotal[c.colKey] += val;
                        subtotal.total += val;
                    });

                    rows.push(row);
                });

                return { rows, subtotal };
            };

            const directData = formatRows(directAccountList);
            const purchaseData = formatRows(purchaseAccountList);

            const grandTotal = { total: 0 };
            monthColumns.forEach(c => {
                const sum = directData.subtotal[c.colKey] + indirectSubtotal[c.colKey] + purchaseData.subtotal[c.colKey];
                grandTotal[c.colKey] = sum;
                grandTotal.total += sum;
            });

            return {
                monthColumns: monthColumns.map(c => ({ key: c.colKey, label: c.label, sqlKey: c.sqlKeys ? c.sqlKeys.join(',') : c.sqlKey })),
                purchaseExpenses: {
                    title: 'PURCHASE EXPENSES',
                    rows: purchaseData.rows,
                    subtotal: purchaseData.subtotal
                },
                directExpenses: {
                    title: 'DIRECT EXPENSES',
                    rows: directData.rows,
                    subtotal: directData.subtotal
                },
                indirectExpenses: {
                    title: 'INDIRECT EXPENSES',
                    rows: indirectFlatRows,
                    groups: indirectGroups,
                    subtotal: indirectSubtotal
                },
                grandTotal: grandTotal,
                totalRecords: purchaseData.rows.length + directData.rows.length + indirectFlatRows.length
            };
        } catch (err) {
            console.error('Error retrieving expenditure consolidate report:', err);
            throw new Error('Error retrieving expenditure consolidate report: ' + err.message);
        }
    }

    static async getExpenditureConsolidateBranchwise(dataFilter, req) {
        try {
            const pool = await getConnection(req);

            const startDateStr = dataFilter.startDate || '2026-04-01';
            const endDateStr = dataFilter.endDate || '2027-03-31';

            // 1. Fetch active branches
            const branchRes = await pool.request().query(`
                SELECT id, name, code 
                FROM branch_details 
                WHERE is_active = 1 
                ORDER BY id;
            `);
            const activeBranches = branchRes.recordset;

            // Branch column definitions
            const branchColumns = activeBranches.map(b => ({
                id: b.id,
                key: `branch_${b.id}`,
                label: b.name,
                code: b.code
            }));

            const unassignedKey = 'branch_unassigned';
            const unassignedCol = { id: 0, key: unassignedKey, label: 'Unallocated', code: 'UNALLOCATED' };

            // 2. Fetch chart of accounts under Expenditure (2173)
            const accountsQuery = `
                WITH tree AS (
                    SELECT id, account_no, account_name, parent_id, level, category_type, 1 as depth
                    FROM chart_accounts WHERE id = 2173
                    UNION ALL
                    SELECT c.id, c.account_no, c.account_name, c.parent_id, c.level, c.category_type, t.depth + 1
                    FROM chart_accounts c
                    INNER JOIN tree t ON c.parent_id = t.id
                )
                SELECT id, account_no, account_name, parent_id, level, category_type, depth
                FROM tree
                WHERE account_name NOT LIKE '%Offset%'
                  AND account_no NOT LIKE '%Offset%'
                  AND id <> 2275
                  AND parent_id <> 2275
                ORDER BY depth, account_no;
            `;
            const accountsRes = await pool.request().query(accountsQuery);
            const allAccounts = accountsRes.recordset;

            // 3. Query transactions with branch resolution
            const txQuery = `
    WITH tree AS (
        SELECT id FROM chart_accounts WHERE id = 2173
        UNION ALL
        SELECT c.id FROM chart_accounts c INNER JOIN tree t ON c.parent_id = t.id
    ),
    valid_accounts AS (
        SELECT id FROM tree
    ),
    tx AS (
        SELECT 
            J.id AS j_id,
            J.gl_account_id,
            COALESCE(J.debit, 0) - COALESCE(J.credit, 0) AS net_amount,
            COALESCE(
                J.branch_id,
                OPI.branch_id,
                O.branch_id,
                PI.branch_showroom_id,
                PI.branch_id,
                PR.branch_showroom_id,
                PR.branch_id,
                PCM.branch_id,
                PA.branch_id,
                PRET.branch_id,
                JE.branch_id
            ) AS resolved_branch_id,
            CAST(COALESCE(
                O.document_date,
                PI.invoice_date,
                PR.receipt_date,
                PCM.credit_date,
                PA.invoice_date,
                PRET.return_date,
                JE.posting_date,
                JE.created_at,
                J.created_at
            ) AS DATE) AS effective_date
        FROM journal_entry_accounting J
        INNER JOIN valid_accounts VA ON VA.id = J.gl_account_id
        INNER JOIN journal_entry JE ON JE.id = J.journal_id
        LEFT JOIN outgoing_payments O ON JE.origin = 'OP' AND O.id = JE.origin_no
        LEFT JOIN outgoing_payments_items OPI ON OPI.outgoing_payment_id = O.id 
                                             AND OPI.gl_account_id = J.gl_account_id
                                             AND (OPI.total_payment = J.debit OR (OPI.total_payment = 0 AND J.debit IS NULL))
        LEFT JOIN purchase_invoice PI ON (JE.origin = 'PI' AND PI.id = JE.origin_no) OR PI.journal_id = JE.id
        LEFT JOIN purchase_receipt PR ON (JE.origin IN ('GRPO', 'PR') AND PR.id = JE.origin_no) OR PR.journal_id = JE.id
        LEFT JOIN purchase_creditmemo PCM ON (JE.origin = 'PCM' AND PCM.id = JE.origin_no) OR PCM.journal_id = JE.id
        LEFT JOIN purchase_advancepay PA ON (JE.origin = 'PA' AND PA.id = JE.origin_no) OR PA.journal_id = JE.id
        LEFT JOIN purchase_return PRET ON (JE.origin = 'PRET' AND PRET.id = JE.origin_no) OR PRET.journal_id = JE.id
    )
    SELECT 
        tx.gl_account_id,
        tx.resolved_branch_id,
        SUM(tx.net_amount) AS total_amount
    FROM tx
    WHERE tx.effective_date >= @startDate
      AND tx.effective_date <= @endDate
    GROUP BY tx.gl_account_id, tx.resolved_branch_id;
`;

            const request = pool.request();
            request.input('startDate', sql.Date, startDateStr);
            request.input('endDate', sql.Date, endDateStr);
            const txRes = await request.query(txQuery);

            let hasUnassigned = false;
            const txMap = new Map();

            for (const r of txRes.recordset) {
                if (!txMap.has(r.gl_account_id)) {
                    txMap.set(r.gl_account_id, {});
                }
                const bKey = r.resolved_branch_id ? `branch_${r.resolved_branch_id}` : unassignedKey;
                if (!r.resolved_branch_id) hasUnassigned = true;

                const accMap = txMap.get(r.gl_account_id);
                accMap[bKey] = (accMap[bKey] || 0) + (r.total_amount || 0);
            }

            const finalColumns = [...branchColumns];
            if (hasUnassigned) {
                finalColumns.push(unassignedCol);
            }

            // 4. Categorize sections
            // A. Direct Expenses (2189)
            const directAccountList = allAccounts
                .filter(a => a.parent_id === 2189)
                .sort((a, b) => a.account_no.localeCompare(b.account_no));

            // B. Purchase Accounts (2197)
            const purchaseAccountList = allAccounts
                .filter(a => a.parent_id === 2197 && !a.account_name.toLowerCase().includes('offset'))
                .sort((a, b) => a.account_no.localeCompare(b.account_no));

            // C. Indirect Expenses (2190)
            const indirectSubHeadings = allAccounts
                .filter(a => a.parent_id === 2190)
                .sort((a, b) => a.account_no.localeCompare(b.account_no));

            const indirectFlatRows = [];
            const indirectGroups = [];
            const indirectSubtotal = { total: 0 };
            finalColumns.forEach(c => { indirectSubtotal[c.key] = 0; });

            for (const subHead of indirectSubHeadings) {
                const childAccounts = allAccounts
                    .filter(a => a.parent_id === subHead.id)
                    .sort((a, b) => a.account_no.localeCompare(b.account_no));

                const groupRow = {
                    id: subHead.id,
                    gl_code: subHead.account_no,
                    gl_name: subHead.account_name,
                    is_subheading: true,
                    is_title: true,
                    category_type: subHead.category_type || 1,
                    has_children: childAccounts.length > 0,
                    total: 0
                };
                finalColumns.forEach(c => { groupRow[c.key] = 0; });

                const directTx = txMap.get(subHead.id) || {};
                finalColumns.forEach(c => {
                    const val = directTx[c.key] || 0;
                    groupRow[c.key] += val;
                    groupRow.total += val;
                    indirectSubtotal[c.key] += val;
                    indirectSubtotal.total += val;
                });

                const childRows = [];
                for (const child of childAccounts) {
                    const cRow = {
                        id: child.id,
                        gl_code: child.account_no,
                        gl_name: child.account_name,
                        parent_id: subHead.id,
                        parent_code: subHead.account_no,
                        is_subheading: false,
                        is_child: true,
                        is_title: child.category_type === 1,
                        category_type: child.category_type || 2,
                        total: 0
                    };
                    const cTx = txMap.get(child.id) || {};
                    finalColumns.forEach(c => {
                        const val = cTx[c.key] || 0;
                        cRow[c.key] = val;
                        cRow.total += val;

                        groupRow[c.key] += val;
                        groupRow.total += val;

                        indirectSubtotal[c.key] += val;
                        indirectSubtotal.total += val;
                    });
                    childRows.push(cRow);
                }

                indirectGroups.push({
                    subheading: groupRow,
                    children: childRows
                });

                indirectFlatRows.push(groupRow);
                childRows.forEach(cr => indirectFlatRows.push(cr));
            }

            const formatRows = (accList) => {
                const rows = [];
                const subtotal = { total: 0 };
                finalColumns.forEach(c => { subtotal[c.key] = 0; });

                accList.forEach(acc => {
                    const row = {
                        id: acc.id,
                        gl_code: acc.account_no,
                        gl_name: acc.account_name,
                        is_subheading: false,
                        is_child: false,
                        is_title: acc.category_type === 1,
                        category_type: acc.category_type || 2,
                        total: 0
                    };

                    const bData = txMap.get(acc.id) || {};
                    finalColumns.forEach(c => {
                        const val = bData[c.key] || 0;
                        row[c.key] = val;
                        row.total += val;
                        subtotal[c.key] += val;
                        subtotal.total += val;
                    });

                    rows.push(row);
                });

                return { rows, subtotal };
            };

            const directData = formatRows(directAccountList);
            const purchaseData = formatRows(purchaseAccountList);

            const grandTotal = { total: 0 };
            finalColumns.forEach(c => {
                const sum = directData.subtotal[c.key] + indirectSubtotal[c.key] + purchaseData.subtotal[c.key];
                grandTotal[c.key] = sum;
                grandTotal.total += sum;
            });

            return {
                branchColumns: finalColumns,
                purchaseExpenses: {
                    title: 'PURCHASE EXPENSES',
                    rows: purchaseData.rows,
                    subtotal: purchaseData.subtotal
                },
                directExpenses: {
                    title: 'DIRECT EXPENSES',
                    rows: directData.rows,
                    subtotal: directData.subtotal
                },
                indirectExpenses: {
                    title: 'INDIRECT EXPENSES',
                    rows: indirectFlatRows,
                    groups: indirectGroups,
                    subtotal: indirectSubtotal
                },
                grandTotal: grandTotal,
                totalRecords: purchaseData.rows.length + directData.rows.length + indirectFlatRows.length
            };
        } catch (err) {
            console.error('Error retrieving expenditure consolidate branchwise report:', err);
            throw new Error('Error retrieving expenditure consolidate branchwise report: ' + err.message);
        }
    }
    // static async getExpenditure(dataFilter, req) {
    //     try {
    //         console.log("dataFilter:", dataFilter);
    //         const pool = await getConnection(req);

    //         const rootId = dataFilter.rootId || 2173;   // Expenditure account
    //         const levelId = dataFilter.level || 5;

    //         // Flat query: every account down to the selected level, one row
    //         // per account per month it has activity in. Headers (accounts that
    //         // have children) get 0 for their own direct value - the recursive
    //         // rollup below fills in the real totals from their children.
    //         let query = `
    //         WITH tree AS (
    //             SELECT id, account_no, account_name, parent_id, level, 0 AS depth
    //             FROM chart_accounts
    //             WHERE id = 2173

    //             UNION ALL

    //             SELECT CA.id, CA.account_no, CA.account_name, CA.parent_id, CA.level, T.depth + 1
    //             FROM chart_accounts CA
    //             INNER JOIN tree T ON CA.parent_id = T.id
    //             WHERE T.depth < @levelId
    //         ),
    //         tree_flagged AS (
    //             SELECT 
    //                 T.id, T.account_no, T.account_name, T.parent_id, T.level, T.depth,
    //                 CASE WHEN EXISTS (
    //                     SELECT 1 FROM tree C WHERE C.parent_id = T.id
    //                 ) THEN 1 ELSE 0 END AS is_parent
    //             FROM tree T
    //             WHERE T.id <> 2173
    //         )
    //         SELECT 
    //             TF.id, TF.account_no, TF.account_name, TF.parent_id, TF.level, TF.depth, TF.is_parent,
    //             FORMAT(J.created_at, 'yyyy-MM') AS month,
    //             CASE WHEN TF.is_parent = 1 THEN 0.00 ELSE ISNULL(SUM(J.gross_value), 0.00) END AS total_gross_value
    //         FROM tree_flagged TF
    //         LEFT JOIN journal_entry_accounting J 
    //             ON J.gl_account_id = TF.id
    //             AND TF.is_parent = 0
    //             AND J.created_at >= @startDate
    //             AND J.created_at < @endDate
    //         GROUP BY TF.id, TF.account_no, TF.account_name, TF.parent_id, TF.level, TF.depth, TF.is_parent,
    //                  FORMAT(J.created_at, 'yyyy-MM')
    //         ORDER BY TF.level, TF.id;
    //     `;

    //         let request = pool.request();
    //         request
    //             .input("startDate", sql.Date, dataFilter.startDate)
    //             .input("endDate", sql.Date, dataFilter.endDate)
    //             .input("levelId", sql.Int, levelId);

    //         console.log("Constructed Query:", query);
    //         const result = await request.query(query);
    //         const records = result.recordset;

    //         console.log("1) Raw records count:", records.length);
    //         console.log("1) Raw records sample:", records.slice(0, 5));



    //         // --- Build month columns, same helper logic as your component ---
    //         const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    //         const monthColumns = [];
    //         const monthKeyToLabel = {};
    //         let current = new Date(dataFilter.startDate);
    //         const endDate = new Date(dataFilter.endDate);
    //         while (current <= endDate) {
    //             const label = monthNames[current.getMonth()] + ' ' + current.getFullYear();
    //             const sqlKey = current.getFullYear() + '-' + String(current.getMonth() + 1).padStart(2, '0');
    //             monthColumns.push(label);
    //             monthKeyToLabel[sqlKey] = label;
    //             current.setMonth(current.getMonth() + 1);
    //         }

    //         // --- Collapse the flat (account x month) rows into one row per account ---
    //         const accountMap = new Map();
    //         records.forEach(record => {
    //             if (!accountMap.has(record.id)) {
    //                 accountMap.set(record.id, {
    //                     id: record.id,
    //                     account_no: record.account_no,
    //                     account_name: record.account_name,
    //                     parent_id: record.parent_id,
    //                     level: record.level,
    //                     depth: record.depth,
    //                     is_parent: record.is_parent,
    //                     showChildren: 0,
    //                     children: []
    //                 });
    //             }
    //             const acc = accountMap.get(record.id);
    //             if (record.month) {
    //                 const label = monthKeyToLabel[record.month];
    //                 if (label) acc[label.replace(/\s/g, '_')] = record.total_gross_value;
    //             }
    //         });

    //         // Ensure every account has every month key, defaulting to 0
    //         accountMap.forEach(acc => {
    //             monthColumns.forEach(month => {
    //                 const key = month.replace(/\s/g, '_');
    //                 if (acc[key] === undefined) acc[key] = 0;
    //             });
    //         });

    //         // --- Nest using the same parent_id/id linkage as buildHierarchy ---
    //         const nodesForHierarchy = Array.from(accountMap.values()).map(acc => ({
    //             ...acc,
    //             parent_id: acc.parent_id === rootId ? null : acc.parent_id
    //         }));

    //         const hierarchyData = buildHierarchy(nodesForHierarchy);
    //         console.log("2) accountMap size:", accountMap.size);
    //         console.log("2) hierarchyData length:", hierarchyData.length);
    //         console.log("2) hierarchyData sample:", JSON.stringify(hierarchyData[0], null, 2));

    //         // --- Recursively roll month totals up into parent/header rows ---
    //         const calculateMonthTotals = (nodes) => {
    //             return nodes.map(node => {
    //                 if (node.children && node.children.length > 0) {
    //                     const childNodes = calculateMonthTotals(node.children);
    //                     monthColumns.forEach(month => {
    //                         const key = month.replace(/\s/g, '_');
    //                         node[key] = childNodes.reduce((sum, child) => sum + (child[key] || 0), 0);
    //                     });
    //                 }
    //                 return node;
    //             });
    //         };
    //         const updatedHierarchyData = calculateMonthTotals(hierarchyData);

    //         return {
    //             data: updatedHierarchyData,
    //             monthColumns: monthColumns,
    //             period: dataFilter.period,
    //             totalRecords: updatedHierarchyData.length
    //         };

    //     } catch (err) {
    //         console.error('Error retrieving expenditure report:', err);
    //         throw new Error('Error retrieving expenditure report: ' + err.message);
    //     }
    // }


    //   static async getExpenditure(dataFilter, req) {
    //     try {
    //         console.log("dataFilter:", dataFilter);
    //         const pool = await getConnection(req);

    //         // Get account IDs from filter or use all
    //         const accountIds = dataFilter.accountIds || [];
    //         const accountIdsClause = accountIds.length > 0 ? accountIds.join(',') : '';

    //         let query = `
    //             WITH tree AS (
    //                 SELECT id, account_no, account_name, parent_id, level, 0 AS depth
    //                 FROM chart_accounts
    //                 WHERE id = 2173

    //                 UNION ALL

    //                 SELECT CA.id, CA.account_no, CA.account_name, CA.parent_id, CA.level, T.depth + 1
    //                 FROM chart_accounts CA
    //                 INNER JOIN tree T ON CA.parent_id = T.id
    //                 WHERE T.depth < @levelId
    //             ),
    //             tree_flagged AS (
    //                 SELECT 
    //                     T.id, T.account_no, T.account_name, T.parent_id, T.level, T.depth,
    //                     CASE WHEN EXISTS (
    //                         SELECT 1 FROM tree C WHERE C.parent_id = T.id
    //                     ) THEN 1 ELSE 0 END AS is_parent
    //                 FROM tree T
    //                 WHERE T.id <> 2173
    //             )
    //             SELECT 
    //                 TF.id, TF.account_no, TF.account_name, TF.parent_id, TF.level, TF.depth, TF.is_parent,
    //                 FORMAT(J.created_at, 'yyyy-MM') AS month,
    //                 CASE WHEN TF.is_parent = 1 THEN 0.00 ELSE ISNULL(SUM(J.gross_value), 0.00) END AS total_gross_value
    //             FROM tree_flagged TF
    //             LEFT JOIN journal_entry_accounting J 
    //                 ON J.gl_account_id = TF.id
    //                 AND TF.is_parent = 0
    //                 AND J.created_at >= @startDate
    //                 AND J.created_at < @endDate
    //             GROUP BY TF.id, TF.account_no, TF.account_name, TF.parent_id, TF.level, TF.depth, TF.is_parent,
    //                      FORMAT(J.created_at, 'yyyy-MM')
    //             ORDER BY TF.level, TF.id;
    //         `;

    //         console.log("Query:", query);

    //         let request = pool.request();
    //         request
    //             .input("startDate", sql.Date, dataFilter.startDate)
    //             .input("levelId", sql.Int, dataFilter.level)
    //             .input("endDate", sql.Date, dataFilter.endDate);

    //         const result = await request.query(query);
    //         const records = result.recordset;

    //         console.log('Records count:', records.length);

    //         // Generate month columns (both display label and yyyy-MM key for matching)
    //         const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    //         const monthColumns = [];       // e.g. "Jun 2026" - for display / frontend keys
    //         const monthKeyToLabel = {};    // maps "2026-06" -> "Jun 2026"

    //         const startDate = new Date(dataFilter.startDate);
    //         const endDate = new Date(dataFilter.endDate);
    //         let current = new Date(startDate);
    //         while (current <= endDate) {
    //             const label = monthNames[current.getMonth()] + ' ' + current.getFullYear();
    //             const sqlKey = current.getFullYear() + '-' + String(current.getMonth() + 1).padStart(2, '0');
    //             monthColumns.push(label);
    //             monthKeyToLabel[sqlKey] = label;
    //             current.setMonth(current.getMonth() + 1);
    //         }

    //         // Group flat records by account_name
    //         const accountMap = new Map();

    //         records.forEach(record => {
    //             const key = record.account_name;
    //             if (!accountMap.has(key)) {
    //                 accountMap.set(key, {
    //                     account_name: record.account_name,
    //                     showChildren: 0,
    //                     children: []
    //                 });
    //             }

    //             const account = accountMap.get(key);
    //             const label = monthKeyToLabel[record.month]; // convert "2026-06" -> "Jun 2026"
    //             if (label) {
    //                 const monthKey = label.replace(/\s/g, '_');
    //                 account[monthKey] = record.total_gross_value;
    //             }
    //         });

    //         // Ensure every account has every month key set (defaults to 0), so the
    //         // frontend table doesn't show blanks for months with no transactions
    //         const finalData = Array.from(accountMap.values()).map(account => {
    //             monthColumns.forEach(month => {
    //                 const key = month.replace(/\s/g, '_');
    //                 if (account[key] === undefined) account[key] = 0;
    //             });
    //             return account;
    //         });

    //         return {
    //             data: finalData,
    //             monthColumns: monthColumns,
    //             period: dataFilter.period,
    //             totalRecords: finalData.length
    //         };

    //     } catch (err) {
    //         console.error('Error:', err);
    //         throw new Error('Error retrieving expenditure report: ' + err.message);
    //     }
    // }





    static async getTrialBalance(dataFilter, req) {

        try {
            console.log("dataFilter:", dataFilter);
            const pool = await getConnection(req);

            // Fetch all records up to the requested level, including parent-child relationships
            let query = `
                    WITH AccountBalances AS (
                        SELECT 
                            CA.id, 
                            CA.account_no, 
                            CA.account_name, 
                            CA.parent_id, 
                            CA.level, 
                            COALESCE(SUM(A.credit), 0) AS total_credit, 
                            COALESCE(SUM(A.debit), 0) AS total_debit,
                            COALESCE(SUM(A.debit) - SUM(A.credit), 0) AS total_balance
                        FROM 
                            chart_accounts CA
                        LEFT JOIN 
                            vw_journal_entry A ON CA.id = A.gl_account_id AND A.posting_date BETWEEN @startDate AND @endDate
                        WHERE 
                            CA.level <= @levelId
                        GROUP BY 
                            CA.id, CA.account_no, CA.account_name, CA.parent_id, CA.level
                    )
                    SELECT 
                        id, 
                        account_no, 
                        account_name, 
                        parent_id, 
                        level, 
                        total_credit, 
                        total_debit, 
                        total_balance,
                        0 AS showChildren
                    FROM 
                        AccountBalances
                    ORDER BY 
                        level, id
                `;

            let request = pool.request();
            request
                .input("startDate", sql.Date, dataFilter.startDate)
                .input("endDate", sql.Date, dataFilter.endDate)
                .input("levelId", sql.Int, dataFilter.level);

            console.log("Constructed Query:", query);

            // Execute the main query to get all accounts up to the requested level
            const result = await request.query(query);
            const records = result.recordset;

            // Convert flat data to hierarchical structure
            const hierarchyData = buildHierarchy(records);

            // Calculate totals recursively for each level
            const calculateTotals = (data) => {
                return data.map(account => {
                    if (account.children && account.children.length > 0) {
                        const childrenTotals = calculateTotals(account.children);
                        const childTotals = childrenTotals.reduce((acc, child) => {
                            acc.total_credit += child.total_credit;
                            acc.total_debit += child.total_debit;
                            acc.total_balance += child.total_balance;
                            return acc;
                        }, { total_credit: 0, total_debit: 0, total_balance: 0 });

                        // Combine totals from children with current account totals
                        account.total_credit += childTotals.total_credit;
                        account.total_debit += childTotals.total_debit;
                        account.total_balance += childTotals.total_balance;
                    }
                    return account;
                });
            };

            // Calculate totals for hierarchyData
            const updatedHierarchyData = calculateTotals(hierarchyData);
            const filteredAccounts = updatedHierarchyData;
            // Filter the data to include only the desired accounts
            // const filteredAccounts = updatedHierarchyData.filter(account =>
            //     account.account_name === "Assets" ||
            //     account.account_name === "Liabilities" ||
            //     account.account_name === "Capital and Reserves"
            // );

            // Optionally, you can add a grand total for the filtered accounts
            const grandTotal = {
                account_no: "",
                account_name: "Grand Total",
                total_credit: filteredAccounts.reduce((sum, account) => sum + account.total_credit, 0),
                total_debit: filteredAccounts.reduce((sum, account) => sum + account.total_debit, 0),
                total_balance: filteredAccounts.reduce((sum, account) => sum + account.total_balance, 0),
                level: 1,
                showChildren: 0,
                children: [] // No children for the grand total
            };

            // Append grand total to the filtered accounts
            filteredAccounts.push(grandTotal);

            return filteredAccounts;

        } catch (err) {
            console.error('Error retrieving trial balance sheet:', err);
            throw new Error('Error retrieving trial balance sheet');
        }
    }



    static async getProfitLossStatement(dataFilter, req) {
        try {
            console.log("dataFilter:", dataFilter);
            const pool = await getConnection(req);

            const result = await pool
                .request()
                .input("startDate", sql.Date, dataFilter.startDate)
                .input("endDate", sql.Date, dataFilter.endDate)
                .input("levelId", sql.Int, parseInt(dataFilter.level) || 5)
                .execute("sp_GetProfitLossStatement");

            const records = result.recordset;

            // Build hierarchy from flat records
            const hierarchyData = buildHierarchy(records);

            // P&L shows only Income + Expenses — exclude balance sheet categories
            const EXCLUDED_CATEGORIES = ["Assets", "Liability", "Equity"];
            const filteredAccounts = hierarchyData.filter(
                (account) => !EXCLUDED_CATEGORIES.includes(account.account_name)
            );

            // Revenue accounts are credit-normal, so the raw (debit - credit) balance
            // comes out negative on a real sale. Flip Revenue (and all its children)
            // to a normal positive display value. Expenditure is debit-normal and
            // already displays correctly, so it's left alone.
            const REVENUE_CATEGORIES = ["Revenue", "Income"]; // adjust to match your chart of accounts naming
            filteredAccounts.forEach((account) => {
                if (REVENUE_CATEGORIES.includes(account.account_name)) {
                    flipSign(account);
                }
            });

            // Sum Revenue and Expenditure separately so Net Profit/Loss can be
            // computed explicitly, rather than relying on a blind sum of signed values.
            const totalRevenue = filteredAccounts
                .filter((a) => REVENUE_CATEGORIES.includes(a.account_name))
                .reduce((sum, a) => sum + a.total_balance, 0);

            const totalExpenditure = filteredAccounts
                .filter((a) => !REVENUE_CATEGORIES.includes(a.account_name))
                .reduce((sum, a) => sum + a.total_balance, 0);

            const netProfitOrLoss = totalRevenue - totalExpenditure;

            const grandTotal = {
                account_no: "",
                account_name: netProfitOrLoss >= 0 ? "Net Profit" : "Net Loss",
                total_credit: filteredAccounts.reduce((sum, a) => sum + a.total_credit, 0),
                total_debit: filteredAccounts.reduce((sum, a) => sum + a.total_debit, 0),
                total_balance: netProfitOrLoss,
                level: 1,
                showChildren: 0,
                children: [],
            };

            filteredAccounts.push(grandTotal);

            return filteredAccounts;
        } catch (err) {
            console.error("Error retrieving profit loss statement:", err);
            throw new Error("Error retrieving profit loss statement: " + err.message);
        }
    }

    static async getGrossProfitReport(dataFilter, req) {
        try {
            console.log("dataFilter:", dataFilter);
            const pool = await getConnection(req);

            // "All" from the Angular <select> maps to NULL for the stored proc
            const branchId = dataFilter.branch_id && dataFilter.branch_id !== "All" ? parseInt(dataFilter.branch_id) : null;
            const employeeId = dataFilter.employee_id && dataFilter.employee_id !== "All" ? parseInt(dataFilter.employee_id) : null;
            const customerId = dataFilter.customer_id && dataFilter.customer_id !== "All" ? parseInt(dataFilter.customer_id) : null;

            const result = await pool
                .request()
                .input("startDate", sql.Date, dataFilter.startDate)
                .input("endDate", sql.Date, dataFilter.endDate)
                .input("branchId", sql.Int, branchId)
                .input("employeeId", sql.Int, employeeId)
                .input("customerId", sql.Int, customerId)
                .execute("sp_GetGrossProfitReport");

            const records = result.recordset;

            // Round money fields the same way the P&L output is prepared,
            // so the Angular `number: '1.3-3'` / `'1.2-2'` pipes get clean values.
            const dataList = records.map((row) => ({
                branch_name: row.branch_name,
                employee_code: row.employee_code,
                employee_name: row.employee_name,
                customer_code: row.customer_code,
                customer_name: row.customer_name,
                in_no: row.in_no,
                invoice_date: row.invoice_date,
                sales_value: row.sales_value,
                purchase_cost: row.purchase_cost,
                gp: row.gp,
                gp_percent: row.gp_percent,
            }));

            // Grand totals, computed explicitly rather than trusting a blind sum,
            // in case any row has a null/zero sales_value.
            const totalSalesValue = dataList.reduce((sum, r) => sum + (r.sales_value || 0), 0);
            const totalPurchaseCost = dataList.reduce((sum, r) => sum + (r.purchase_cost || 0), 0);
            const totalGp = totalSalesValue - totalPurchaseCost;
            const totalGpPercent = totalSalesValue === 0 ? 0 : (totalGp / totalSalesValue) * 100;

            return {
                dataList,
                summary: {
                    totalSalesValue,
                    totalPurchaseCost,
                    totalGp,
                    totalGpPercent,
                },
            };
        } catch (err) {
            console.error("Error retrieving gross profit report:", err);
            throw new Error("Error retrieving gross profit report: " + err.message);
        }
    }


    static async getAllSearch(dataFilter, req) {
        try {
            console.log("dataFilter:", dataFilter);
            const pool = await getConnection(req);
            let query = `SELECT *, journal_remarks FROM ${this.tablename} WHERE (document_date BETWEEN @startDate AND @endDate)`;
            let countQuery = `SELECT COUNT(*) AS totalRecords FROM ${this.tablename} WHERE (document_date BETWEEN @startDate AND @endDate)`;
            let request = pool.request();

            // Apply transfer_no filter only if it's provided
            if (dataFilter.search !== null && dataFilter.search !== undefined && dataFilter.search !== '') {
                query += ` AND journal_no = @journal_no`;
                countQuery += ` AND journal_no = @journal_no`;
                request.input("journal_no", sql.Int, dataFilter.search);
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
            query += ` ORDER BY document_date DESC, id DESC OFFSET @offset ROWS FETCH NEXT @perPage ROWS ONLY`;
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
            console.error('Error retrievingjournal entry:', err);
            throw new Error('Error retrievingjournal entry');
        }
    }


    static async getCreditDebitByAccount(account_id, statement_date, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('account_id', sql.Int, account_id)
                .input('statement_date', sql.Date, statement_date)
                .query(`SELECT  A.[id] as document_id
                    ,[journal_no] as document_no
                    ,[posting_date]
                    ,[due_date]
                    ,[document_date]
                    
                    ,[origin] as document_type
                    ,[origin_no]
                    ,'' as memo
                    ,[ref1]
                    ,[ref2]
                    ,[ref3]
                    ,[total_amount]
                    ,[branch_id]
                    ,B.gl_account_id
                    ,B.credit
                    ,B.debit
                    ,B.journal_id
                    ,B.id AS journal_line_id
                    ,CASE WHEN B.credit IS NOT NULL THEN B.credit * -1 ELSE B.debit END as amount
                FROM ${this.tablename} AS A LEFT JOIN journal_entry_accounting AS B ON A.id = B.journal_id 
                WHERE A.origin  IN ('IP', 'OP', 'JE') 
                AND (B.reconcile_status != 'Reconcile' OR B.reconcile_status IS NULL )
                AND B.gl_account_id=@account_id`)

            //AND B.gl_account_id=@account_id
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching purchase invoice: ${error.message}`);
        }
    }

}

// Helper function to build hierarchy
function buildHierarchy(data) {
    const map = {};
    const roots = [];

    // Initialize all accounts in the map by id
    data.forEach(item => {
        map[item.id] = { ...item, children: [] };
    });

    // Populate children based on parent_id
    data.forEach(item => {
        if (item.parent_id) {
            // Add as a child to its parent
            if (map[item.parent_id]) {
                map[item.parent_id].children.push(map[item.id]);
            }
        } else {
            // No parent_id means it's a root level
            roots.push(map[item.id]);
        }
    });

    return roots; // Return the hierarchical structure starting from root levels
}



module.exports = JournalEntry;
