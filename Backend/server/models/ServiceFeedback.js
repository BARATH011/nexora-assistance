const getConnection = require('../server');
const sql = require('mssql');

class ServiceFeedback {
    static tablename = 'service_feedback';

    static async create(data, userId, req, transaction) {
        try {
            const pool = await getConnection(req);
            const request = transaction ? new sql.Request(transaction) : pool.request();

            const result = await request
                .input('status', sql.NVarChar, data.status || 'Open')
                .input('branch', sql.NVarChar, data.branch || null)
                .input('owner_id', sql.Int, data.owner_id || null)
                .input('feedback_date', sql.Date, data.feedback_date || new Date())
                .input('service_call_num', sql.NVarChar, data.service_call_num || null)
                .input('service_completion_num', sql.NVarChar, data.service_completion_num || null)
                .input('customer_id', sql.Int, data.customer_id || null)
                .input('customer_code', sql.NVarChar, data.customer_code || null)
                .input('customer_name', sql.NVarChar, data.customer_name || null)
                .input('branch_location', sql.NVarChar, data.branch_location || null)
                .input('contact_person', sql.NVarChar, data.contact_person || null)
                .input('mobile_num', sql.NVarChar, data.mobile_num || null)
                .input('email_id', sql.NVarChar, data.email_id || null)
                .input('overall_satisfaction', sql.NVarChar, data.overall_satisfaction || null)
                .input('engineer_behaviour', sql.NVarChar, data.engineer_behaviour || null)
                .input('technical_knowledge', sql.NVarChar, data.technical_knowledge || null)
                .input('timeliness', sql.NVarChar, data.timeliness || null)
                .input('remarks', sql.NVarChar, data.remarks || null)
                .input('internal_remarks', sql.NVarChar, data.internal_remarks || null)
                .input('created_by', sql.Int, userId)
                .input('created_at', sql.DateTime, new Date())
                .query(`
                    INSERT INTO ${this.tablename} (
                        status, branch, owner_id, feedback_date,
                        service_call_num, service_completion_num,
                        customer_id, customer_code, customer_name,
                        branch_location, contact_person, mobile_num, email_id,
                        overall_satisfaction, engineer_behaviour, technical_knowledge,
                        timeliness, remarks, internal_remarks,
                        created_by, created_at
                    ) VALUES (
                        @status, @branch, @owner_id, @feedback_date,
                        @service_call_num, @service_completion_num,
                        @customer_id, @customer_code, @customer_name,
                        @branch_location, @contact_person, @mobile_num, @email_id,
                        @overall_satisfaction, @engineer_behaviour, @technical_knowledge,
                        @timeliness, @remarks, @internal_remarks,
                        @created_by, @created_at
                    );
                    SELECT SCOPE_IDENTITY() AS id;
                `);

            return result.recordset[0].id;
        } catch (error) {
            throw new Error(`Error creating service feedback: ${error.message}`);
        }
    }

    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`
                    SELECT 
                        id, status, branch, owner_id,
                        FORMAT(feedback_date, 'yyyy-MM-dd') as feedback_date,
                        service_call_num, service_completion_num,
                        customer_id, customer_code, customer_name,
                        branch_location, contact_person, mobile_num, email_id,
                        overall_satisfaction, engineer_behaviour, technical_knowledge,
                        timeliness, remarks, internal_remarks,
                        is_active, is_deleted,
                        created_by, created_at, updated_by, updated_at
                    FROM ${this.tablename} 
                    WHERE is_deleted = 0 OR is_deleted IS NULL
                    ORDER BY id DESC
                `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching service feedbacks: ${error.message}`);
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
                        FORMAT(feedback_date, 'yyyy-MM-dd') as feedback_date,
                        service_call_num, service_completion_num,
                        customer_id, customer_code, customer_name,
                        branch_location, contact_person, mobile_num, email_id,
                        overall_satisfaction, engineer_behaviour, technical_knowledge,
                        timeliness, remarks, internal_remarks,
                        is_active, is_deleted,
                        created_by, created_at, updated_by, updated_at,
                        cancel_reason
                    FROM ${this.tablename}
                    WHERE id = @id AND (is_deleted = 0 OR is_deleted IS NULL)
                `);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching service feedback by ID: ${error.message}`);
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
                        id, customer_name, service_call_num,
                        FORMAT(feedback_date, 'yyyy-MM-dd') as feedback_date,
                        overall_satisfaction, status
                    FROM ${this.tablename} 
                    WHERE (is_deleted = 0 OR is_deleted IS NULL)
                    ORDER BY id DESC
                `;
            } else {
                query = `
                    SELECT 
                        id, customer_name, service_call_num,
                        FORMAT(feedback_date, 'yyyy-MM-dd') as feedback_date,
                        overall_satisfaction, status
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
            throw new Error(`Error fetching service feedbacks by customer ID: ${error.message}`);
        }
    }

    static async getByServiceCallNum(service_call_num, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('service_call_num', sql.NVarChar, service_call_num)
                .query(`
                    SELECT 
                        id, customer_name,
                        FORMAT(feedback_date, 'yyyy-MM-dd') as feedback_date,
                        overall_satisfaction, status
                    FROM ${this.tablename} 
                    WHERE service_call_num = @service_call_num 
                    AND (is_deleted = 0 OR is_deleted IS NULL)
                    ORDER BY id DESC
                `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching service feedbacks by service call number: ${error.message}`);
        }
    }

    static async getByServiceCompletionNum(service_completion_num, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('service_completion_num', sql.NVarChar, service_completion_num)
                .query(`
                    SELECT 
                        id, customer_name,
                        FORMAT(feedback_date, 'yyyy-MM-dd') as feedback_date,
                        overall_satisfaction, status
                    FROM ${this.tablename} 
                    WHERE service_completion_num = @service_completion_num 
                    AND (is_deleted = 0 OR is_deleted IS NULL)
                    ORDER BY id DESC
                `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching service feedbacks by service completion number: ${error.message}`);
        }
    }

    static async getLastItem(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`
                    SELECT TOP 1 id 
                    FROM ${this.tablename} 
                    WHERE (is_deleted = 0 OR is_deleted IS NULL)
                    ORDER BY id DESC
                `);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching last service feedback: ${error.message}`);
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
                .input('feedback_date', sql.Date, data.feedback_date)
                .input('service_call_num', sql.NVarChar, data.service_call_num)
                .input('service_completion_num', sql.NVarChar, data.service_completion_num)
                .input('customer_id', sql.Int, data.customer_id)
                .input('customer_code', sql.NVarChar, data.customer_code)
                .input('customer_name', sql.NVarChar, data.customer_name)
                .input('branch_location', sql.NVarChar, data.branch_location)
                .input('contact_person', sql.NVarChar, data.contact_person)
                .input('mobile_num', sql.NVarChar, data.mobile_num)
                .input('email_id', sql.NVarChar, data.email_id)
                .input('overall_satisfaction', sql.NVarChar, data.overall_satisfaction)
                .input('engineer_behaviour', sql.NVarChar, data.engineer_behaviour)
                .input('technical_knowledge', sql.NVarChar, data.technical_knowledge)
                .input('timeliness', sql.NVarChar, data.timeliness)
                .input('remarks', sql.NVarChar, data.remarks)
                .input('internal_remarks', sql.NVarChar, data.internal_remarks)
                .input('updated_by', sql.Int, userId)
                .input('updated_at', sql.DateTime, new Date())
                .query(`
                    UPDATE ${this.tablename}
                    SET 
                        status = @status,
                        branch = @branch,
                        owner_id = @owner_id,
                        feedback_date = @feedback_date,
                        service_call_num = @service_call_num,
                        service_completion_num = @service_completion_num,
                        customer_id = @customer_id,
                        customer_code = @customer_code,
                        customer_name = @customer_name,
                        branch_location = @branch_location,
                        contact_person = @contact_person,
                        mobile_num = @mobile_num,
                        email_id = @email_id,
                        overall_satisfaction = @overall_satisfaction,
                        engineer_behaviour = @engineer_behaviour,
                        technical_knowledge = @technical_knowledge,
                        timeliness = @timeliness,
                        remarks = @remarks,
                        internal_remarks = @internal_remarks,
                        updated_by = @updated_by,
                        updated_at = @updated_at
                    WHERE id = @id
                `);
        } catch (error) {
            throw new Error(`Error updating service feedback: ${error.message}`);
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
            throw new Error(`Error deleting service feedback: ${error.message}`);
        }
    }

    static async getAllSearch(dataFilter, req) {
        try {
            const pool = await getConnection(req);
            let request = pool.request();

            let query = `
                SELECT * FROM ${this.tablename} 
                WHERE (is_deleted = 0 OR is_deleted IS NULL)
                AND (feedback_date BETWEEN @startDate AND @endDate)
            `;
            
            let countQuery = `
                SELECT COUNT(*) AS totalRecords 
                FROM ${this.tablename} 
                WHERE (is_deleted = 0 OR is_deleted IS NULL)
                AND (feedback_date BETWEEN @startDate AND @endDate)
            `;

            if (dataFilter.search && dataFilter.search !== '') {
                query += ` AND (customer_name LIKE '%' + @search + '%' OR service_call_num LIKE '%' + @search + '%')`;
                countQuery += ` AND (customer_name LIKE '%' + @search + '%' OR service_call_num LIKE '%' + @search + '%')`;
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
            console.error('Error searching service feedbacks:', error);
            throw new Error(`Error searching service feedbacks: ${error.message}`);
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
                        FORMAT(feedback_date, 'yyyy-MM-dd') as feedback_date,
                        service_call_num, service_completion_num,
                        customer_id, customer_code, customer_name,
                        branch_location, contact_person, mobile_num, email_id,
                        overall_satisfaction, engineer_behaviour, technical_knowledge,
                        timeliness, remarks, internal_remarks,
                        is_active, is_deleted,
                        created_by, created_at, updated_by, updated_at
                    FROM ${this.tablename} 
                    WHERE id = @document_no OR service_call_num = @document_no
                    AND (is_deleted = 0 OR is_deleted IS NULL)
                `);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching service feedback by document no: ${error.message}`);
        }
    }

    static async getFirstLastNextPrevDocumentNo(document_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('document_id', sql.Int, document_id || null)
                .query(`
                    WITH ranked_feedbacks AS (
                        SELECT 
                            id,
                            CAST(id AS NVARCHAR) as document_no,
                            ROW_NUMBER() OVER (ORDER BY id) AS row_num
                        FROM ${this.tablename} 
                        WHERE (is_deleted = 0 OR is_deleted IS NULL)
                    ),
                    first_feedback AS (
                        SELECT TOP 1 
                            id AS first_id,
                            CAST(id AS NVARCHAR) AS first_document_no
                        FROM ${this.tablename}
                        WHERE (is_deleted = 0 OR is_deleted IS NULL)
                        ORDER BY id ASC
                    ),
                    last_feedback AS (
                        SELECT TOP 1 
                            id AS last_id,
                            CAST(id AS NVARCHAR) AS last_document_no
                        FROM ${this.tablename}
                        WHERE (is_deleted = 0 OR is_deleted IS NULL)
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
                            (ISNULL(CAST(last.last_id AS INT), 0) + 1) as next_new_document_no
                        FROM first_feedback first
                        CROSS JOIN last_feedback last
                        LEFT JOIN (
                            SELECT 
                                curr.id,
                                CAST(curr.id AS NVARCHAR) as current_document_no,
                                prev.id AS prev_id,
                                CAST(prev.id AS NVARCHAR) AS previous_document_no,
                                nxt.id AS next_id,
                                CAST(nxt.id AS NVARCHAR) AS next_document_no
                            FROM ranked_feedbacks curr 
                            LEFT JOIN ranked_feedbacks prev ON curr.row_num = prev.row_num + 1
                            LEFT JOIN ranked_feedbacks nxt ON curr.row_num = nxt.row_num - 1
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
                        cancel_reason = @cancel_reason,
                        updated_by = @updated_by,
                        updated_at = GETDATE()
                    WHERE id = @id
                `);
        } catch (error) {
            throw new Error(`Error cancelling service feedback: ${error.message}`);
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
            throw new Error(`Error closing service feedback: ${error.message}`);
        }
    }
}

module.exports = ServiceFeedback;