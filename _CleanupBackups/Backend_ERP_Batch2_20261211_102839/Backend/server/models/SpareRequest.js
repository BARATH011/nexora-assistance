const getConnection = require('../server');
const sql = require('mssql');

class SpareRequest {
    static tablename = 'spare_request';

    static async create(data, userId, req, transaction) {
        try {
            const pool = await getConnection(req);
            const request = transaction ? new sql.Request(transaction) : pool.request();

            const result = await request
                .input('status', sql.NVarChar, data.status || 'Draft')
                .input('branch', sql.NVarChar, data.branch || null)
                .input('owner_id', sql.Int, data.owner_id || null)
                .input('spare_request_no', sql.NVarChar, data.spare_request_no)
                .input('spare_request_date', sql.Date, data.spare_request_date || new Date())
                .input('service_call_no', sql.NVarChar, data.service_call_no || null)
                .input('job_card_no', sql.NVarChar, data.job_card_no || null)
                .input('customer_id', sql.Int, data.customer_id || null)
                .input('customer_name', sql.NVarChar, data.customer_name || null)
                .input('branch_location', sql.NVarChar, data.branch_location || null)
                .input('contact_person', sql.NVarChar, data.contact_person || null)
                .input('mobile_number', sql.NVarChar, data.mobile_number || null)
                .input('email_id', sql.NVarChar, data.email_id || null)
                .input('request_type', sql.NVarChar, data.request_type || 'Replacement')
                .input('request_priority', sql.NVarChar, data.request_priority || 'Normal')
                .input('created_by', sql.Int, userId)
                .input('created_at', sql.DateTime, new Date())
                .query(`
                    INSERT INTO ${this.tablename} (
                        status, branch, owner_id, spare_request_no, spare_request_date,
                        service_call_no, job_card_no,
                        customer_id, customer_name, branch_location,
                        contact_person, mobile_number, email_id,
                        request_type, request_priority,
                        created_by, created_at
                    ) VALUES (
                        @status, @branch, @owner_id, @spare_request_no, @spare_request_date,
                        @service_call_no, @job_card_no,
                        @customer_id, @customer_name, @branch_location,
                        @contact_person, @mobile_number, @email_id,
                        @request_type, @request_priority,
                        @created_by, @created_at
                    );
                    SELECT SCOPE_IDENTITY() AS id;
                `);

            return result.recordset[0].id;
        } catch (error) {
            throw new Error(`Error creating spare request: ${error.message}`);
        }
    }

    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`
                    SELECT 
                        id, status, branch, owner_id,
                        spare_request_no,
                        FORMAT(spare_request_date, 'yyyy-MM-dd') as spare_request_date,
                        service_call_no, job_card_no,
                        customer_id, customer_name, branch_location,
                        contact_person, mobile_number, email_id,
                        request_type, request_priority,
                        is_active, is_deleted,
                        created_by, created_at, updated_by, updated_at
                    FROM ${this.tablename} 
                    WHERE is_deleted = 0 OR is_deleted IS NULL
                    ORDER BY id DESC
                `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching spare requests: ${error.message}`);
        }
    }

    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`
                    SELECT 
                        id, status, cancel_reason, branch, owner_id,
                        spare_request_no,
                        FORMAT(spare_request_date, 'yyyy-MM-dd') as spare_request_date,
                        service_call_no, job_card_no,
                        customer_id, customer_name, branch_location,
                        contact_person, mobile_number, email_id,
                        request_type, request_priority,
                        is_active, is_deleted,
                        created_by, created_at, updated_by, updated_at
                    FROM ${this.tablename}
                    WHERE id = @id AND (is_deleted = 0 OR is_deleted IS NULL)
                `);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching spare request by ID: ${error.message}`);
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
                        id, spare_request_no, customer_name,
                        FORMAT(spare_request_date, 'yyyy-MM-dd') as spare_request_date,
                        request_type, request_priority, status,
                        service_call_no
                    FROM ${this.tablename} 
                    WHERE (is_deleted = 0 OR is_deleted IS NULL)
                    ORDER BY id DESC
                `;
            } else {
                query = `
                    SELECT 
                        id, spare_request_no, customer_name,
                        FORMAT(spare_request_date, 'yyyy-MM-dd') as spare_request_date,
                        request_type, request_priority, status,
                        service_call_no
                    FROM ${this.tablename} 
                    WHERE customer_id = @customer_id 
                    AND (is_deleted = 0 OR is_deleted IS NULL)
                    ORDER BY id DESC
                `;
                request.input('customer_id', sql.Int, customer_id);
            }

            const result = await request.query(query);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching spare requests by customer ID: ${error.message}`);
        }
    }

    static async getByServiceCallNo(service_call_no, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('service_call_no', sql.NVarChar, service_call_no)
                .query(`
                    SELECT 
                        id, spare_request_no, customer_name,
                        FORMAT(spare_request_date, 'yyyy-MM-dd') as spare_request_date,
                        request_type, request_priority, status
                    FROM ${this.tablename} 
                    WHERE service_call_no = @service_call_no 
                    AND (is_deleted = 0 OR is_deleted IS NULL)
                    ORDER BY id DESC
                `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching spare requests by service call number: ${error.message}`);
        }
    }

    static async getByJobCardNo(job_card_no, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('job_card_no', sql.NVarChar, job_card_no)
                .query(`
                    SELECT 
                        id, spare_request_no, customer_name,
                        FORMAT(spare_request_date, 'yyyy-MM-dd') as spare_request_date,
                        request_type, request_priority, status
                    FROM ${this.tablename} 
                    WHERE job_card_no = @job_card_no 
                    AND (is_deleted = 0 OR is_deleted IS NULL)
                    ORDER BY id DESC
                `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching spare requests by job card number: ${error.message}`);
        }
    }

    static async getLastItem(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`
                    SELECT TOP 1 spare_request_no 
                    FROM ${this.tablename} 
                    WHERE (is_deleted = 0 OR is_deleted IS NULL)
                    ORDER BY id DESC
                `);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching last spare request: ${error.message}`);
        }
    }

    static async update(id, data, userId, req, transaction) {
        try {
            const pool = await getConnection(req);
            const request = transaction ? new sql.Request(transaction) : pool.request();

            await request
                .input('id', sql.Int, id)
                .input('status', sql.NVarChar, data.status)
                .input('branch', sql.NVarChar, data.branch)
                .input('owner_id', sql.Int, data.owner_id)
                .input('spare_request_no', sql.NVarChar, data.spare_request_no)
                .input('spare_request_date', sql.Date, data.spare_request_date)
                .input('service_call_no', sql.NVarChar, data.service_call_no)
                .input('job_card_no', sql.NVarChar, data.job_card_no)
                .input('customer_id', sql.Int, data.customer_id)
                .input('customer_name', sql.NVarChar, data.customer_name)
                .input('branch_location', sql.NVarChar, data.branch_location)
                .input('contact_person', sql.NVarChar, data.contact_person)
                .input('mobile_number', sql.NVarChar, data.mobile_number)
                .input('email_id', sql.NVarChar, data.email_id)
                .input('request_type', sql.NVarChar, data.request_type)
                .input('request_priority', sql.NVarChar, data.request_priority)
                .input('updated_by', sql.Int, userId)
                .input('updated_at', sql.DateTime, new Date())
                .query(`
                    UPDATE ${this.tablename}
                    SET 
                        status = @status,
                        branch = @branch,
                        owner_id = @owner_id,
                        spare_request_no = @spare_request_no,
                        spare_request_date = @spare_request_date,
                        service_call_no = @service_call_no,
                        job_card_no = @job_card_no,
                        customer_id = @customer_id,
                        customer_name = @customer_name,
                        branch_location = @branch_location,
                        contact_person = @contact_person,
                        mobile_number = @mobile_number,
                        email_id = @email_id,
                        request_type = @request_type,
                        request_priority = @request_priority,
                        updated_by = @updated_by,
                        updated_at = @updated_at
                    WHERE id = @id
                `);
        } catch (error) {
            throw new Error(`Error updating spare request: ${error.message}`);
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
            throw new Error(`Error updating spare request status: ${error.message}`);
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
            throw new Error(`Error deleting spare request: ${error.message}`);
        }
    }

    static async getAllSearch(dataFilter, req) {
        try {
            const pool = await getConnection(req);
            let request = pool.request();

            let query = `
                SELECT * FROM ${this.tablename} 
                WHERE (is_deleted = 0 OR is_deleted IS NULL)
                AND (spare_request_date BETWEEN @startDate AND @endDate)
            `;
            
            let countQuery = `
                SELECT COUNT(*) AS totalRecords 
                FROM ${this.tablename} 
                WHERE (is_deleted = 0 OR is_deleted IS NULL)
                AND (spare_request_date BETWEEN @startDate AND @endDate)
            `;

            if (dataFilter.search && dataFilter.search !== '') {
                query += ` AND spare_request_no = @search`;
                countQuery += ` AND spare_request_no = @search`;
                request.input("search", sql.NVarChar, dataFilter.search);
            }

            if (dataFilter.status && dataFilter.status !== 'All') {
                query += ` AND status = @status`;
                countQuery += ` AND status = @status`;
                request.input("status", sql.NVarChar, dataFilter.status);
            }

            if (dataFilter.customer_id) {
                query += ` AND customer_id = @customer_id`;
                countQuery += ` AND customer_id = @customer_id`;
                request.input("customer_id", sql.Int, dataFilter.customer_id);
            }

            if (dataFilter.request_type) {
                query += ` AND request_type = @request_type`;
                countQuery += ` AND request_type = @request_type`;
                request.input("request_type", sql.NVarChar, dataFilter.request_type);
            }

            request
                .input("startDate", sql.Date, dataFilter.startDate || new Date(new Date().setMonth(new Date().getMonth() - 1)))
                .input("endDate", sql.Date, dataFilter.endDate || new Date());

            const perPage = dataFilter.perPage || 50;
            const currentPage = dataFilter.currentPage || 1;
            const offset = (currentPage - 1) * perPage;

            query += ` ORDER BY id DESC OFFSET @offset ROWS FETCH NEXT @perPage ROWS ONLY`;
            request
                .input("offset", sql.Int, offset)
                .input("perPage", sql.Int, perPage);

            const countResult = await request.query(countQuery);
            const totalRecords = countResult.recordset[0].totalRecords;
            const totalPages = Math.ceil(totalRecords / perPage);

            const result = await request.query(query);

            return {
                records: result.recordset,
                totalPages: totalPages,
                totalRecords: totalRecords,
                currentPage: currentPage,
                perPage: perPage
            };
        } catch (error) {
            console.error('Error searching spare requests:', error);
            throw new Error(`Error searching spare requests: ${error.message}`);
        }
    }

    static async getSearchDocumentNo(document_no, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('document_no', sql.NVarChar, document_no)
                .query(`
                    SELECT 
                        id, status, branch, owner_id,
                        spare_request_no,
                        FORMAT(spare_request_date, 'yyyy-MM-dd') as spare_request_date,
                        service_call_no, job_card_no,
                        customer_id, customer_name, branch_location,
                        contact_person, mobile_number, email_id,
                        request_type, request_priority,
                        is_active, is_deleted,
                        created_by, created_at, updated_by, updated_at
                    FROM ${this.tablename} 
                    WHERE spare_request_no = @document_no 
                    AND (is_deleted = 0 OR is_deleted IS NULL)
                `);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching spare request by document no: ${error.message}`);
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
                            spare_request_no as document_no,
                            ROW_NUMBER() OVER (ORDER BY id) AS row_num
                        FROM ${this.tablename} 
                        WHERE (is_deleted = 0 OR is_deleted IS NULL)
                    ),
                    first_request AS (
                        SELECT TOP 1 
                            id AS first_id,
                            spare_request_no AS first_document_no
                        FROM ${this.tablename}
                        WHERE (is_deleted = 0 OR is_deleted IS NULL)
                        ORDER BY id ASC
                    ),
                    last_request AS (
                        SELECT TOP 1 
                            id AS last_id,
                            spare_request_no AS last_document_no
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
                        WHERE document_id = 52 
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
                .input('cancel_reason', sql.NVarChar(sql.MAX), comment)
                .query(`
                    UPDATE ${this.tablename}
                    SET
                        status = 'Cancelled',
                        cancel_reason = @cancel_reason,
                        updated_by = @updated_by,
                        updated_at = GETDATE()
                    WHERE id = @id
                `);
        } catch (error) {
            throw new Error(`Error cancelling spare request: ${error.message}`);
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
                        updated_at = GETDATE()
                    WHERE id = @id
                `);
        } catch (error) {
            throw new Error(`Error closing spare request: ${error.message}`);
        }
    }

    static async approveRequest(id, userId, req) {
        try {
            const pool = await getConnection(req);

            await pool.request()
                .input('id', sql.Int, id)
                .input('updated_by', sql.Int, userId)
                .input('updated_at', sql.DateTime, new Date())
                .query(`
                    UPDATE ${this.tablename}
                    SET 
                        status = 'Approved',
                        approved_date = GETDATE(),
                        updated_by = @updated_by,
                        updated_at = @updated_at
                    WHERE id = @id
                `);
        } catch (error) {
            throw new Error(`Error approving spare request: ${error.message}`);
        }
    }

    static async rejectRequest(id, rejectData, userId, req) {
        try {
            const pool = await getConnection(req);

            await pool.request()
                .input('id', sql.Int, id)
                .input('rejection_reason', sql.NVarChar, rejectData.rejection_reason || null)
                .input('updated_by', sql.Int, userId)
                .input('updated_at', sql.DateTime, new Date())
                .query(`
                    UPDATE ${this.tablename}
                    SET 
                        status = 'Rejected',
                        rejection_reason = @rejection_reason,
                        rejected_date = GETDATE(),
                        updated_by = @updated_by,
                        updated_at = @updated_at
                    WHERE id = @id
                `);
        } catch (error) {
            throw new Error(`Error rejecting spare request: ${error.message}`);
        }
    }
}

module.exports = SpareRequest;