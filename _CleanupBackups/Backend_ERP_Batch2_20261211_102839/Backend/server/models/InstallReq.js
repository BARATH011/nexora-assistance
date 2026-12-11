const getConnection = require('../server');
const sql = require('mssql');

class InstallReq {
    static tablename = 'installation_request';

    static async create(data, req, transaction) {
        try {
            let pool;
            let request;

            if (transaction) {
                // If transaction is provided, use it
                pool = await getConnection(req);
                request = new sql.Request(transaction);
            } else {
                // If no transaction, get pool and create request
                pool = await getConnection(req);
                request = pool.request();
            }
            console.log('requst', request)
            const result = await request
                .input('status', sql.NVarChar, data.status || 'Open')
                .input('branch_id', sql.Int, data.branch_id || null)
                .input('owner_id', sql.Int, data.owner_id || null)
                .input('request_date', sql.Date, data.request_date || new Date())
                .input('request_no', sql.NVarChar, data.request_no)
                .input('customer_id', sql.Int, data.customer_id || null)
                .input('customer_name', sql.NVarChar, data.customer_name || null)
                .input('installation_address', sql.NVarChar, data.installation_address || null)
                .input('sales_order_id', sql.Int, data.sales_order_id || null)
                .input('sales_order_no', sql.NVarChar, data.sales_order_no || null)
                .input('sales_employee_id', sql.Int, data.sales_employee_id || null)
                .input('sales_employee_name', sql.NVarChar, data.sales_employee_name || null)
                .input('priority', sql.NVarChar, data.priority || 'Medium')
                .input('required_installation_date', sql.Date, data.required_installation_date || null)
                .input('prepared_by_id', sql.Int, data.prepared_by_id || null)
                .input('prepared_by_name', sql.NVarChar, data.prepared_by_name || null)
                .input('contact_number', sql.NVarChar, data.contact_number || null)
                .input('email_id', sql.NVarChar, data.email_id || null)
                .input('remarks', sql.Text, data.remarks || null)
                .input('created_by', sql.Int, data.created_by)
                .input('created_at', sql.DateTime, new Date())
                .input('motor_warranty', sql.Int, data.motor_warranty || null)
                .input('other_parts_warranty', sql.Int, data.other_parts_warranty || null)
                .input('consumable_warranty', sql.Int, data.consumable_warranty || null)
                .input('invoice_no', sql.NVarChar, data.invoice_no || null)
                .input('site_ready_for_install', sql.Int, data.site_ready_for_install || null)
                .input('order_id', sql.Int, data.order_id || null)
                .input('allowed_visit', sql.Int, data.allowed_visit || null)
                .query(`
                    INSERT INTO ${this.tablename} (
                        status, branch_id, owner_id, request_date, request_no, 
                        customer_id, customer_name, installation_address, 
                        sales_order_id, sales_order_no, sales_employee_id, sales_employee_name,
                        priority, required_installation_date, 
                        prepared_by_id, prepared_by_name, contact_number, email_id,
                        remarks, created_by, created_at,motor_warranty,other_parts_warranty,consumable_warranty,invoice_no,
                        site_ready_for_install,order_id,allowed_visit
                    ) VALUES (
                        @status, @branch_id, @owner_id, @request_date, @request_no,
                        @customer_id, @customer_name, @installation_address,
                        @sales_order_id, @sales_order_no, @sales_employee_id, @sales_employee_name,
                        @priority, @required_installation_date,
                        @prepared_by_id, @prepared_by_name, @contact_number, @email_id,
                        @remarks, @created_by, @created_at, @motor_warranty,@other_parts_warranty,@consumable_warranty,@invoice_no,
                        @site_ready_for_install,@order_id,@allowed_visit
                    );
                    SELECT SCOPE_IDENTITY() AS id;
                `);

            return result.recordset[0].id;
        } catch (error) {
            throw new Error(`Error creating installation request: ${error.message}`);
        }
    }

    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`
                    SELECT 
                        id, status, branch_id, owner_id, 
                        FORMAT(request_date, 'yyyy-MM-dd') as request_date,
                        request_no, customer_id, customer_name, installation_address,
                        sales_order_id, sales_order_no, sales_employee_id, sales_employee_name,
                        priority, FORMAT(required_installation_date, 'yyyy-MM-dd') as required_installation_date,
                        prepared_by_id, prepared_by_name, contact_number, email_id,
                        remarks, is_active, created_by, created_at, updated_by, updated_at,
                        motor_warranty,other_parts_warranty,consumable_warranty,invoice_no,
                        site_ready_for_install,order_id,allowed_visit
                    FROM ${this.tablename} 
                    WHERE is_deleted = 0 OR is_deleted IS NULL
                    ORDER BY id DESC
                `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching installation requests: ${error.message}`);
        }
    }

    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`
                    SELECT 
                        id, status, branch_id, owner_id,
                        FORMAT(request_date, 'yyyy-MM-dd') as request_date,
                        request_no, customer_id, customer_name, installation_address,
                        sales_order_id, sales_order_no, sales_employee_id, sales_employee_name,
                        priority, FORMAT(required_installation_date, 'yyyy-MM-dd') as required_installation_date,
                        prepared_by_id, prepared_by_name, contact_number, email_id,
                        remarks, is_active, is_deleted, created_by, created_at, updated_by, updated_at, cancel_reason,
                        motor_warranty,other_parts_warranty,consumable_warranty,invoice_no,
                (select invoice_date from sales_invoice where invoice_no=installation_request.invoice_no) as invoice_date,site_ready_for_install,
                        order_id,allowed_visit,
                        CASE WHEN EXISTS (
                            SELECT 1
                            FROM installation_completion_items ici
                            INNER JOIN installation_request_items iri ON iri.id = ici.base_line_id
                            WHERE iri.install_req_id = installation_request.id
                              AND (ici.is_deleted = 0 OR ici.is_deleted IS NULL)
                        ) THEN 1 ELSE 0 END AS has_completion
                    FROM ${this.tablename}
                    WHERE id = @id AND (is_deleted = 0 OR is_deleted IS NULL)
                `);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching installation request by ID: ${error.message}`);
        }
    }

    static async getByCustomerId(customer_id, req) {
        try {
            const pool = await getConnection(req);
            let query;
            let request = pool.request();

            if (customer_id === 'All') {
                query = `
                    SELECT 
                        id, request_no, customer_name, 
                        FORMAT(request_date, 'yyyy-MM-dd') as request_date,
                        status, priority
                    FROM ${this.tablename} 
                    WHERE (is_deleted = 0 OR is_deleted IS NULL)
                    AND status = 'Open'
                `;
            } else {
                query = `
                    SELECT 
                        id, request_no, customer_name, 
                        FORMAT(request_date, 'yyyy-MM-dd') as request_date,
                        status, priority
                    FROM ${this.tablename} 
                    WHERE customer_id = @customer_id 
                    AND (is_deleted = 0 OR is_deleted IS NULL)
                    AND status = 'Open'
                `;
                request.input('customer_id', sql.Int, customer_id);
            }

            const result = await request.query(query);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching installation requests by customer ID: ${error.message}`);
        }
    }

    static async getLastItem(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`
                    SELECT TOP 1 request_no 
                    FROM ${this.tablename} 
                    WHERE (is_deleted = 0 OR is_deleted IS NULL)
                    ORDER BY id DESC
                `);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching last installation request: ${error.message}`);
        }
    }

    static async update(id, data, req, transaction) {
        try {
            const pool = await getConnection(req);
            const request = transaction ? new sql.Request(transaction) : pool.request();

            await request
                .input('id', sql.Int, id)
                .input('status', sql.NVarChar, data.status)
                .input('branch_id', sql.Int, data.branch_id || null)
                .input('owner_id', sql.Int, data.owner_id || null)
                .input('request_date', sql.Date, data.request_date)
                .input('request_no', sql.NVarChar, data.request_no)
                .input('customer_id', sql.Int, data.customer_id || null)
                .input('customer_name', sql.NVarChar, data.customer_name || null)
                .input('installation_address', sql.NVarChar, data.installation_address || null)
                .input('sales_order_id', sql.Int, data.sales_order_id || null)
                .input('sales_order_no', sql.NVarChar, data.sales_order_no || null)
                .input('sales_employee_id', sql.Int, data.sales_employee_id || null)
                .input('sales_employee_name', sql.NVarChar, data.sales_employee_name || null)
                .input('priority', sql.NVarChar, data.priority)
                .input('required_installation_date', sql.Date, data.required_installation_date || null)
                .input('prepared_by_id', sql.Int, data.prepared_by_id || null)
                .input('prepared_by_name', sql.NVarChar, data.prepared_by_name || null)
                .input('contact_number', sql.NVarChar, data.contact_number || null)
                .input('email_id', sql.NVarChar, data.email_id || null)
                .input('remarks', sql.Text, data.remarks || null)
                .input('updated_by', sql.Int, data.updated_by)
                .input('updated_at', sql.DateTime, new Date())
                .input('motor_warranty', sql.Int, data.motor_warranty || null)
                .input('other_parts_warranty', sql.Int, data.other_parts_warranty || null)
                .input('consumable_warranty', sql.Int, data.consumable_warranty || null)
                .input('invoice_no', sql.NVarChar, data.invoice_no || null)
                .input('site_ready_for_install', sql.Int, data.site_ready_for_install || null)
                .input('order_id', sql.Int, data.order_id || null)
                .input('allowed_visit', sql.Int, data.allowed_visit || null)
                .query(`
                    UPDATE ${this.tablename}
                    SET 
                        status = @status,
                        branch_id = @branch_id,
                        owner_id = @owner_id,
                        request_date = @request_date,
                        request_no = @request_no,
                        customer_id = @customer_id,
                        customer_name = @customer_name,
                        installation_address = @installation_address,
                        sales_order_id = @sales_order_id,
                        sales_order_no = @sales_order_no,
                        sales_employee_id = @sales_employee_id,
                        sales_employee_name = @sales_employee_name,
                        priority = @priority,
                        required_installation_date = @required_installation_date,
                        prepared_by_id = @prepared_by_id,
                        prepared_by_name = @prepared_by_name,
                        contact_number = @contact_number,
                        email_id = @email_id,
                        remarks = @remarks,
                        updated_by = @updated_by,
                        updated_at = @updated_at,
                          motor_warranty=@motor_warranty,
                          other_parts_warranty=@other_parts_warranty,
                          consumable_warranty=@consumable_warranty,
                          invoice_no=@invoice_no,
                          site_ready_for_install=@site_ready_for_install,
                          order_id=@order_id,
                          allowed_visit=@allowed_visit
                    WHERE id = @id
                `);
        } catch (error) {
            throw new Error(`Error updating installation request: ${error.message}`);
        }
    }

    static async updateParentStatus(id, status, userId, req, transaction) {
        try {
            const pool = await getConnection(req);
            const request = transaction ? new sql.Request(transaction) : pool.request();

            await request
                .input('id', sql.Int, id)
                .input('status', sql.NVarChar, status)
                .input('updated_by', sql.Int, userId)
                .input('updated_at', sql.DateTime, new Date())
                .query(`
                    UPDATE ${this.tablename}
                    SET 
                        status = @status,
                        updated_by = @updated_by,
                        updated_at = @updated_at
                    WHERE id = @id
                `);
        } catch (error) {
            throw new Error(`Error updating installation request status: ${error.message}`);
        }
    }

    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            await pool.request()
                .input('id', sql.Int, id)
                .query(`
                    UPDATE ${this.tablename}
                    SET is_deleted = 1
                    WHERE id = @id
                `);
        } catch (error) {
            throw new Error(`Error deleting installation request: ${error.message}`);
        }
    }

    static async getAllSearch(dataFilter, req) {
        try {
            const pool = await getConnection(req);
            let request = pool.request();

            let query = `
                SELECT * FROM ${this.tablename} 
                WHERE (is_deleted = 0 OR is_deleted IS NULL)
                AND (request_date BETWEEN @startDate AND @endDate)
            `;

            let countQuery = `
                SELECT COUNT(*) AS totalRecords 
                FROM ${this.tablename} 
                WHERE (is_deleted = 0 OR is_deleted IS NULL)
                AND (request_date BETWEEN @startDate AND @endDate)
            `;

            // Apply search filter
            if (dataFilter.search && dataFilter.search !== '' && dataFilter.search !== null && dataFilter.search !== undefined) {
                query += ` AND request_no = @search`;
                countQuery += ` AND request_no = @search`;
                request.input("search", sql.NVarChar, dataFilter.search);
            }

            // Apply status filter
            if (dataFilter.status && dataFilter.status !== 'All') {
                query += ` AND status = @status`;
                countQuery += ` AND status = @status`;
                request.input("status", sql.NVarChar, dataFilter.status);
            }

            // Apply priority filter
            if (dataFilter.priority && dataFilter.priority !== 'All') {
                query += ` AND priority = @priority`;
                countQuery += ` AND priority = @priority`;
                request.input("priority", sql.NVarChar, dataFilter.priority);
            }

            // Apply customer filter
            if (dataFilter.customer_id) {
                query += ` AND customer_id = @customer_id`;
                countQuery += ` AND customer_id = @customer_id`;
                request.input("customer_id", sql.Int, dataFilter.customer_id);
            }

            // Date range
            request
                .input("startDate", sql.Date, dataFilter.startDate || new Date(new Date().setMonth(new Date().getMonth() - 1)))
                .input("endDate", sql.Date, dataFilter.endDate || new Date());

            // Pagination
            const perPage = dataFilter.perPage || 50;
            const currentPage = dataFilter.currentPage || 1;
            const offset = (currentPage - 1) * perPage;

            query += ` ORDER BY id DESC OFFSET @offset ROWS FETCH NEXT @perPage ROWS ONLY`;
            request
                .input("offset", sql.Int, offset)
                .input("perPage", sql.Int, perPage);

            // Execute count query
            const countResult = await request.query(countQuery);
            const totalRecords = countResult.recordset[0].totalRecords;
            const totalPages = Math.ceil(totalRecords / perPage);

            // Execute main query
            const result = await request.query(query);

            return {
                records: result.recordset,
                totalPages: totalPages,
                totalRecords: totalRecords,
                currentPage: currentPage,
                perPage: perPage
            };
        } catch (error) {
            console.error('Error searching installation requests:', error);
            throw new Error(`Error searching installation requests: ${error.message}`);
        }
    }

    static async getSearchDocumentNo(document_no, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('document_no', sql.NVarChar, document_no)
                .query(`
                    SELECT 
                        id, status, branch_id, owner_id,
                        FORMAT(request_date, 'yyyy-MM-dd') as request_date,
                        request_no, customer_id, customer_name, installation_address,
                        sales_order_id, sales_order_no, sales_employee_id, sales_employee_name,
                        priority, FORMAT(required_installation_date, 'yyyy-MM-dd') as required_installation_date,
                        prepared_by_id, prepared_by_name, contact_number, email_id,
                        remarks, is_active, is_deleted, created_by, created_at, updated_by, updated_at,
                        motor_warranty,other_parts_warranty,consumable_warranty,invoice_no,site_ready_for_install
                    FROM ${this.tablename} 
                    WHERE request_no = @document_no 
                    AND (is_deleted = 0 OR is_deleted IS NULL)
                `);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching installation request by document no: ${error.message}`);
        }
    }

    static async getFirstLastNextPrevDocumentNo(document_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('document_id', sql.Int, document_id || null)
                .query(`
                    WITH ranked_requests AS (
                        SELECT 
                            id,
                            request_no as document_no,
                            ROW_NUMBER() OVER (ORDER BY id) AS row_num
                        FROM ${this.tablename} 
                        WHERE (is_deleted = 0 OR is_deleted IS NULL)
                    ),
                    first_request AS (
                        SELECT TOP 1 
                            id AS first_id,
                            request_no AS first_document_no
                        FROM ${this.tablename}
                        WHERE (is_deleted = 0 OR is_deleted IS NULL)
                        ORDER BY id ASC
                    ),
                    last_request AS (
                        SELECT TOP 1 
                            id AS last_id,
                            request_no AS last_document_no
                        FROM ${this.tablename}
                        WHERE (is_deleted = 0 OR is_deleted IS NULL)
                        ORDER BY id DESC
                    ),
                    document_format AS (
                        SELECT TOP 1 
                            CONCAT(
                                prefix, 
                                CASE WHEN is_year = 1 THEN CONCAT(seperator, year) ELSE '' END, 
                                seperator, 
                                RIGHT(CONCAT(REPLICATE('0', no_of_character), next_no), no_of_character),
                                CASE WHEN suffix <> '' THEN CONCAT(seperator, suffix) ELSE '' END 
                            ) AS document_no 
                        FROM document_numbering 
                        WHERE document_id = 44 
                        ORDER BY id DESC
                        UNION ALL
                        SELECT TOP 1 
                            CASE
                                WHEN ISNUMERIC(document_no) = 1 
                                    THEN CAST((CAST(document_no AS INT) + 1) AS NVARCHAR)
                                ELSE document_no
                            END AS document_no  
                        FROM ranked_requests 
                        ORDER BY id DESC
                    ),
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
                        FROM first_request first
                        CROSS JOIN last_request last
                        CROSS JOIN document_format df
                        LEFT JOIN (
                            SELECT 
                                curr.id,
                                curr.document_no as current_document_no,
                                prev.id AS prev_id,
                                prev.document_no AS previous_document_no,
                                nxt.id AS next_id,
                                nxt.document_no AS next_document_no
                            FROM ranked_requests curr 
                            LEFT JOIN ranked_requests prev ON curr.row_num = prev.row_num + 1
                            LEFT JOIN ranked_requests nxt ON curr.row_num = nxt.row_num - 1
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
                    FROM final_result
                `);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching document navigation: ${error.message}`);
        }
    }

    static async cancelEntry(id, userId, req) {
        try {
            const pool = await getConnection(req);
            const comment = req.body.comment || '';

            await pool.request()
                .input('id', sql.Int, id)
                .input('updated_by', sql.Int, userId)
                .input('remarks', sql.NVarChar, comment)
                .input('cancel_reason', sql.NVarChar(sql.MAX), comment)
                .query(`
                    UPDATE ${this.tablename}
                    SET
                        status = 'Cancelled',
                        updated_by = @updated_by,
                        updated_at = GETDATE(),
                        remarks = @remarks,
                        cancel_reason = @cancel_reason
                    WHERE id = @id
                `);
        } catch (error) {
            throw new Error(`Error cancelling installation request: ${error.message}`);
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
                        updated_at = GETDATE(),
                        remarks = @remarks
                    WHERE id = @id AND status = 'Open'
                `);
        } catch (error) {
            throw new Error(`Error closing installation request: ${error.message}`);
        }
    }
}

module.exports = InstallReq;