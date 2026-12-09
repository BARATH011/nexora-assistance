const getConnection = require('../server');
const sql = require('mssql');

class ServiceCompletion {
    static tablename = 'service_completion';

    static async create(data, userId, req, transaction) {
        try {
            const pool = await getConnection(req);
            const request = transaction ? new sql.Request(transaction) : pool.request();

            const result = await request
                .input('status', sql.NVarChar, data.status || 'Open')
                .input('branch', sql.NVarChar, data.branch || null)
                .input('owner_id', sql.Int, data.owner_id || null)
                .input('completion_num', sql.NVarChar, data.completion_num)
                .input('completion_date', sql.Date, data.completion_date || new Date())
                .input('service_call_id', sql.Int, data.service_call_id || null)
                .input('service_call_num', sql.NVarChar, data.service_call_num || null)
                .input('job_card_id', sql.Int, data.job_card_id || null)
                .input('job_card_num', sql.NVarChar, data.job_card_num || null)
                .input('customer_id', sql.Int, data.customer_id || null)
                .input('customer_code', sql.NVarChar, data.customer_code || null)
                .input('customer_name', sql.NVarChar, data.customer_name || null)
                .input('branch_location', sql.NVarChar, data.branch_location || null)
                .input('contact_person', sql.NVarChar, data.contact_person || null)
                .input('mobile_num', sql.NVarChar, data.mobile_num || null)
                .input('email_id', sql.NVarChar, data.email_id || null)
                .input('service_type', sql.NVarChar, data.service_type || 'Breakdown')
                .input('service_status', sql.NVarChar, data.service_status || 'Completed')
                .input('created_by', sql.Int, userId)
                .input('created_at', sql.DateTime, new Date())
                .query(`
                    INSERT INTO ${this.tablename} (
                        status, branch, owner_id, completion_num, completion_date,
                        service_call_id, service_call_num,
                        job_card_id, job_card_num,
                        customer_id, customer_code, customer_name,
                        branch_location, contact_person, mobile_num, email_id,
                        service_type, service_status,
                        created_by, created_at
                    ) VALUES (
                        @status, @branch, @owner_id, @completion_num, @completion_date,
                        @service_call_id, @service_call_num,
                        @job_card_id, @job_card_num,
                        @customer_id, @customer_code, @customer_name,
                        @branch_location, @contact_person, @mobile_num, @email_id,
                        @service_type, @service_status,
                        @created_by, @created_at
                    );
                    SELECT SCOPE_IDENTITY() AS id;
                `);

            return result.recordset[0].id;
        } catch (error) {
            throw new Error(`Error creating service completion: ${error.message}`);
        }
    }

    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`
                    SELECT 
                        id, status, branch, owner_id,
                        completion_num,
                        FORMAT(completion_date, 'yyyy-MM-dd') as completion_date,
                        service_call_id, service_call_num,
                        job_card_id, job_card_num,
                        customer_id, customer_code, customer_name,
                        branch_location, contact_person, mobile_num, email_id,
                        service_type, service_status,
                        is_active, is_deleted,
                        created_by, created_at, updated_by, updated_at
                    FROM ${this.tablename} 
                    WHERE is_deleted = 0 OR is_deleted IS NULL
                    ORDER BY id DESC
                `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching service completions: ${error.message}`);
        }
    }

    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`
                    SELECT 
                        id, status, branch, owner_id,
                        completion_num,
                        FORMAT(completion_date, 'yyyy-MM-dd') as completion_date,
                        service_call_id, service_call_num,
                        job_card_id, job_card_num,
                        customer_id, customer_code, customer_name,
                        branch_location, contact_person, mobile_num, email_id,
                        service_type, service_status,
                        is_active, is_deleted,
                        created_by, created_at, updated_by, updated_at,
                        cancel_reason
                    FROM ${this.tablename}
                    WHERE id = @id AND (is_deleted = 0 OR is_deleted IS NULL)
                `);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching service completion by ID: ${error.message}`);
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
                        id, completion_num, customer_name,
                        FORMAT(completion_date, 'yyyy-MM-dd') as completion_date,
                        service_type, service_status,
                        service_call_num
                    FROM ${this.tablename} 
                    WHERE (is_deleted = 0 OR is_deleted IS NULL)
                    ORDER BY id DESC
                `;
            } else {
                query = `
                    SELECT 
                        id, completion_num, customer_name,
                        FORMAT(completion_date, 'yyyy-MM-dd') as completion_date,
                        service_type, service_status,
                        service_call_num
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
            throw new Error(`Error fetching service completions by customer ID: ${error.message}`);
        }
    }

    static async getByServiceCallId(service_call_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('service_call_id', sql.Int, service_call_id)
                .query(`
                    SELECT 
                        id, completion_num, customer_name,
                        FORMAT(completion_date, 'yyyy-MM-dd') as completion_date,
                        service_type, service_status
                    FROM ${this.tablename} 
                    WHERE service_call_id = @service_call_id 
                    AND (is_deleted = 0 OR is_deleted IS NULL)
                    ORDER BY id DESC
                `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching service completions by service call ID: ${error.message}`);
        }
    }

    static async getByJobCardId(job_card_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('job_card_id', sql.Int, job_card_id)
                .query(`
                    SELECT 
                        id, completion_num, customer_name,
                        FORMAT(completion_date, 'yyyy-MM-dd') as completion_date,
                        service_type, service_status
                    FROM ${this.tablename} 
                    WHERE job_card_id = @job_card_id 
                    AND (is_deleted = 0 OR is_deleted IS NULL)
                    ORDER BY id DESC
                `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching service completions by job card ID: ${error.message}`);
        }
    }

    static async getByServiceCallNum(service_call_num, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('service_call_num', sql.NVarChar, service_call_num)
                .query(`
                    SELECT 
                        id, completion_num, customer_name,
                        FORMAT(completion_date, 'yyyy-MM-dd') as completion_date,
                        service_type, service_status
                    FROM ${this.tablename} 
                    WHERE service_call_num = @service_call_num 
                    AND (is_deleted = 0 OR is_deleted IS NULL)
                    ORDER BY id DESC
                `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching service completions by service call number: ${error.message}`);
        }
    }

    static async getByJobCardNum(job_card_num, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('job_card_num', sql.NVarChar, job_card_num)
                .query(`
                    SELECT 
                        id, completion_num, customer_name,
                        FORMAT(completion_date, 'yyyy-MM-dd') as completion_date,
                        service_type, service_status
                    FROM ${this.tablename} 
                    WHERE job_card_num = @job_card_num 
                    AND (is_deleted = 0 OR is_deleted IS NULL)
                    ORDER BY id DESC
                `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching service completions by job card number: ${error.message}`);
        }
    }

    static async getLastItem(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`
                    SELECT TOP 1 completion_num 
                    FROM ${this.tablename} 
                    WHERE (is_deleted = 0 OR is_deleted IS NULL)
                    ORDER BY id DESC
                `);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching last service completion: ${error.message}`);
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
                .input('completion_num', sql.NVarChar, data.completion_num)
                .input('completion_date', sql.Date, data.completion_date)
                .input('service_call_id', sql.Int, data.service_call_id)
                .input('service_call_num', sql.NVarChar, data.service_call_num)
                .input('job_card_id', sql.Int, data.job_card_id)
                .input('job_card_num', sql.NVarChar, data.job_card_num)
                .input('customer_id', sql.Int, data.customer_id)
                .input('customer_code', sql.NVarChar, data.customer_code)
                .input('customer_name', sql.NVarChar, data.customer_name)
                .input('branch_location', sql.NVarChar, data.branch_location)
                .input('contact_person', sql.NVarChar, data.contact_person)
                .input('mobile_num', sql.NVarChar, data.mobile_num)
                .input('email_id', sql.NVarChar, data.email_id)
                .input('service_type', sql.NVarChar, data.service_type)
                .input('service_status', sql.NVarChar, data.service_status)
                .input('updated_by', sql.Int, userId)
                .input('updated_at', sql.DateTime, new Date())
                .query(`
                    UPDATE ${this.tablename}
                    SET 
                        status = @status,
                        branch = @branch,
                        owner_id = @owner_id,
                        completion_num = @completion_num,
                        completion_date = @completion_date,
                        service_call_id = @service_call_id,
                        service_call_num = @service_call_num,
                        job_card_id = @job_card_id,
                        job_card_num = @job_card_num,
                        customer_id = @customer_id,
                        customer_code = @customer_code,
                        customer_name = @customer_name,
                        branch_location = @branch_location,
                        contact_person = @contact_person,
                        mobile_num = @mobile_num,
                        email_id = @email_id,
                        service_type = @service_type,
                        service_status = @service_status,
                        updated_by = @updated_by,
                        updated_at = @updated_at
                    WHERE id = @id
                `);
        } catch (error) {
            throw new Error(`Error updating service completion: ${error.message}`);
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
            throw new Error(`Error updating service completion status: ${error.message}`);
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
            throw new Error(`Error deleting service completion: ${error.message}`);
        }
    }

    static async getAllSearch(dataFilter, req) {
        try {
            const pool = await getConnection(req);
            let request = pool.request();

            let query = `
                SELECT * FROM ${this.tablename} 
                WHERE (is_deleted = 0 OR is_deleted IS NULL)
                AND (completion_date BETWEEN @startDate AND @endDate)
            `;
            
            let countQuery = `
                SELECT COUNT(*) AS totalRecords 
                FROM ${this.tablename} 
                WHERE (is_deleted = 0 OR is_deleted IS NULL)
                AND (completion_date BETWEEN @startDate AND @endDate)
            `;

            if (dataFilter.search && dataFilter.search !== '') {
                query += ` AND completion_num = @search`;
                countQuery += ` AND completion_num = @search`;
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

            if (dataFilter.service_type) {
                query += ` AND service_type = @service_type`;
                countQuery += ` AND service_type = @service_type`;
                request.input("service_type", sql.NVarChar, dataFilter.service_type);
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
            console.error('Error searching service completions:', error);
            throw new Error(`Error searching service completions: ${error.message}`);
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
                        completion_num,
                        FORMAT(completion_date, 'yyyy-MM-dd') as completion_date,
                        service_call_id, service_call_num,
                        job_card_id, job_card_num,
                        customer_id, customer_code, customer_name,
                        branch_location, contact_person, mobile_num, email_id,
                        service_type, service_status,
                        is_active, is_deleted,
                        created_by, created_at, updated_by, updated_at
                    FROM ${this.tablename} 
                    WHERE completion_num = @document_no 
                    AND (is_deleted = 0 OR is_deleted IS NULL)
                `);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching service completion by document no: ${error.message}`);
        }
    }

    static async getFirstLastNextPrevDocumentNo(document_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('document_id', sql.Int, document_id || null)
                .query(`
                    WITH ranked_completions AS (
                        SELECT 
                            id,
                            completion_num as document_no,
                            ROW_NUMBER() OVER (ORDER BY id) AS row_num
                        FROM ${this.tablename} 
                        WHERE (is_deleted = 0 OR is_deleted IS NULL)
                    ),
                    first_completion AS (
                        SELECT TOP 1 
                            id AS first_id,
                            completion_num AS first_document_no
                        FROM ${this.tablename}
                        WHERE (is_deleted = 0 OR is_deleted IS NULL)
                        ORDER BY id ASC
                    ),
                    last_completion AS (
                        SELECT TOP 1 
                            id AS last_id,
                            completion_num AS last_document_no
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
                        WHERE document_id = 53 
                        ORDER BY id DESC
                        UNION ALL
                        SELECT TOP 1 
                            CASE
                                WHEN ISNUMERIC(document_no) = 1 
                                    THEN CAST((CAST(document_no AS INT) + 1) AS NVARCHAR)
                                ELSE document_no
                            END AS document_no  
                        FROM ranked_completions 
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
                        FROM first_completion first
                        CROSS JOIN last_completion last
                        CROSS JOIN document_format df
                        LEFT JOIN (
                            SELECT 
                                curr.id,
                                curr.document_no as current_document_no,
                                prev.id AS prev_id,
                                prev.document_no AS previous_document_no,
                                nxt.id AS next_id,
                                nxt.document_no AS next_document_no
                            FROM ranked_completions curr 
                            LEFT JOIN ranked_completions prev ON curr.row_num = prev.row_num + 1
                            LEFT JOIN ranked_completions nxt ON curr.row_num = nxt.row_num - 1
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
                        service_status = 'Cancelled',
                        cancel_reason = @cancel_reason,
                        updated_by = @updated_by,
                        updated_at = GETDATE()
                    WHERE id = @id
                `);
        } catch (error) {
            throw new Error(`Error cancelling service completion: ${error.message}`);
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
            throw new Error(`Error closing service completion: ${error.message}`);
        }
    }

    static async verifyCompletion(id, userId, req) {
        try {
            const pool = await getConnection(req);

            await pool.request()
                .input('id', sql.Int, id)
                .input('updated_by', sql.Int, userId)
                .input('updated_at', sql.DateTime, new Date())
                .query(`
                    UPDATE ${this.tablename}
                    SET 
                        status = 'Verified',
                        verified_date = GETDATE(),
                        verified_by = @updated_by,
                        updated_by = @updated_by,
                        updated_at = @updated_at
                    WHERE id = @id
                `);
        } catch (error) {
            throw new Error(`Error verifying service completion: ${error.message}`);
        }
    }

    static async getAllDropDown(req) {
    try {
        const pool = await getConnection(req);
        const result = await pool.request()
            .query(`
                SELECT 
                    completion_num + ' - ' + customer_name as name,
                    completion_num as id
                FROM ${this.tablename} 
                WHERE status IN ('Completed', 'Verified', 'Approved')
                AND (is_deleted = 0 OR is_deleted IS NULL)
                ORDER BY id DESC
            `);
        return result.recordset;
    } catch (error) {
        throw new Error(`Error fetching service completions for dropdown: ${error.message}`);
    }
}

static async getByCompletionNum(completion_num, req) {
    try {
        const pool = await getConnection(req);
        const result = await pool.request()
            .input('completion_num', sql.NVarChar, completion_num)
            .query(`
                SELECT TOP 1 * FROM ${this.tablename} 
                WHERE completion_num = @completion_num 
                AND (is_deleted = 0 OR is_deleted IS NULL)
                ORDER BY id DESC
            `);
        return result.recordset[0];
    } catch (error) {
        throw new Error(`Error fetching service completion by completion number: ${error.message}`);
    }
}
}

module.exports = ServiceCompletion;