const getConnection = require('../server');
const sql = require('mssql');

class CorrectiveAction {
    static tablename = 'corrective_action';

    static async create(data, userId, req, transaction) {
        try {
            const pool = await getConnection(req);
            const request = transaction ? new sql.Request(transaction) : pool.request();

            const result = await request
                .input('status', sql.NVarChar, data.status || 'Open')
                .input('branch', sql.NVarChar, data.branch || null)
                .input('owner_id', sql.Int, data.owner_id || null)
                .input('action_num', sql.NVarChar, data.action_num)
                .input('action_date', sql.Date, data.action_date || new Date())
                .input('complaint_id', sql.Int, data.complaint_id || null)
                .input('complaint_num', sql.NVarChar, data.complaint_num || null)
                .input('complaint_date', sql.Date, data.complaint_date || null)
                .input('customer_id', sql.Int, data.customer_id || null)
                .input('customer_code', sql.NVarChar, data.customer_code || null)
                .input('customer_name', sql.NVarChar, data.customer_name || null)
                .input('branch_location', sql.NVarChar, data.branch_location || null)
                .input('contact_person', sql.NVarChar, data.contact_person || null)
                .input('mobile_num', sql.NVarChar, data.mobile_num || null)
                .input('email_id', sql.NVarChar, data.email_id || null)
                .input('contract_id', sql.Int, data.contract_id || null)
                .input('contract_reference', sql.NVarChar, data.contract_reference || null)
                .input('created_by', sql.Int, userId)
                .input('created_at', sql.DateTime, new Date())
                .query(`
                    INSERT INTO ${this.tablename} (
                        status, branch, owner_id, action_num, action_date,
                        complaint_id, complaint_num, complaint_date,
                        customer_id, customer_code, customer_name,
                        branch_location, contact_person, mobile_num, email_id,
                        contract_id, contract_reference,
                        created_by, created_at
                    ) VALUES (
                        @status, @branch, @owner_id, @action_num, @action_date,
                        @complaint_id, @complaint_num, @complaint_date,
                        @customer_id, @customer_code, @customer_name,
                        @branch_location, @contact_person, @mobile_num, @email_id,
                        @contract_id, @contract_reference,
                        @created_by, @created_at
                    );
                    SELECT SCOPE_IDENTITY() AS id;
                `);

            return result.recordset[0].id;
        } catch (error) {
            throw new Error(`Error creating corrective action: ${error.message}`);
        }
    }

    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`
                    SELECT 
                        id, status, branch, owner_id,
                        action_num,
                        FORMAT(action_date, 'yyyy-MM-dd') as action_date,
                        complaint_id, complaint_num,
                        FORMAT(complaint_date, 'yyyy-MM-dd') as complaint_date,
                        customer_id, customer_code, customer_name,
                        branch_location, contact_person, mobile_num, email_id,
                        contract_id, contract_reference,
                        is_active, is_deleted,
                        created_by, created_at, updated_by, updated_at
                    FROM ${this.tablename} 
                    WHERE is_deleted = 0 OR is_deleted IS NULL
                    ORDER BY id DESC
                `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching corrective actions: ${error.message}`);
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
                        action_num,
                        FORMAT(action_date, 'yyyy-MM-dd') as action_date,
                        complaint_id, complaint_num,
                        FORMAT(complaint_date, 'yyyy-MM-dd') as complaint_date,
                        customer_id, customer_code, customer_name,
                        branch_location, contact_person, mobile_num, email_id,
                        contract_id, contract_reference,
                        is_active, is_deleted,
                        created_by, created_at, updated_by, updated_at
                    FROM ${this.tablename}
                    WHERE id = @id AND (is_deleted = 0 OR is_deleted IS NULL)
                `);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching corrective action by ID: ${error.message}`);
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
                        id, action_num, customer_name,
                        FORMAT(action_date, 'yyyy-MM-dd') as action_date,
                        complaint_num, status
                    FROM ${this.tablename} 
                    WHERE (is_deleted = 0 OR is_deleted IS NULL)
                    ORDER BY id DESC
                `;
            } else {
                query = `
                    SELECT 
                        id, action_num, customer_name,
                        FORMAT(action_date, 'yyyy-MM-dd') as action_date,
                        complaint_num, status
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
            throw new Error(`Error fetching corrective actions by customer ID: ${error.message}`);
        }
    }

    static async getByComplaintId(complaint_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('complaint_id', sql.Int, complaint_id)
                .query(`
                    SELECT 
                        id, action_num, customer_name,
                        FORMAT(action_date, 'yyyy-MM-dd') as action_date,
                        status
                    FROM ${this.tablename} 
                    WHERE complaint_id = @complaint_id 
                    AND (is_deleted = 0 OR is_deleted IS NULL)
                    ORDER BY id DESC
                `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching corrective actions by complaint ID: ${error.message}`);
        }
    }

    static async getByComplaintNum(complaint_num, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('complaint_num', sql.NVarChar, complaint_num)
                .query(`
                    SELECT 
                        id, action_num, customer_name,
                        FORMAT(action_date, 'yyyy-MM-dd') as action_date,
                        status
                    FROM ${this.tablename} 
                    WHERE complaint_num = @complaint_num 
                    AND (is_deleted = 0 OR is_deleted IS NULL)
                    ORDER BY id DESC
                `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching corrective actions by complaint number: ${error.message}`);
        }
    }

    static async getByContractRef(contract_reference, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('contract_reference', sql.NVarChar, contract_reference)
                .query(`
                    SELECT 
                        id, action_num, customer_name,
                        FORMAT(action_date, 'yyyy-MM-dd') as action_date,
                        complaint_num, status
                    FROM ${this.tablename} 
                    WHERE contract_reference = @contract_reference 
                    AND (is_deleted = 0 OR is_deleted IS NULL)
                    ORDER BY id DESC
                `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching corrective actions by contract reference: ${error.message}`);
        }
    }

    static async getLastItem(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`
                    SELECT TOP 1 action_num 
                    FROM ${this.tablename} 
                    WHERE (is_deleted = 0 OR is_deleted IS NULL)
                    ORDER BY id DESC
                `);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching last corrective action: ${error.message}`);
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
                .input('action_num', sql.NVarChar, data.action_num)
                .input('action_date', sql.Date, data.action_date)
                .input('complaint_id', sql.Int, data.complaint_id)
                .input('complaint_num', sql.NVarChar, data.complaint_num)
                .input('complaint_date', sql.Date, data.complaint_date)
                .input('customer_id', sql.Int, data.customer_id)
                .input('customer_code', sql.NVarChar, data.customer_code)
                .input('customer_name', sql.NVarChar, data.customer_name)
                .input('branch_location', sql.NVarChar, data.branch_location)
                .input('contact_person', sql.NVarChar, data.contact_person)
                .input('mobile_num', sql.NVarChar, data.mobile_num)
                .input('email_id', sql.NVarChar, data.email_id)
                .input('contract_id', sql.Int, data.contract_id)
                .input('contract_reference', sql.NVarChar, data.contract_reference)
                .input('updated_by', sql.Int, userId)
                .input('updated_at', sql.DateTime, new Date())
                .query(`
                    UPDATE ${this.tablename}
                    SET 
                        status = @status,
                        branch = @branch,
                        owner_id = @owner_id,
                        action_num = @action_num,
                        action_date = @action_date,
                        complaint_id = @complaint_id,
                        complaint_num = @complaint_num,
                        complaint_date = @complaint_date,
                        customer_id = @customer_id,
                        customer_code = @customer_code,
                        customer_name = @customer_name,
                        branch_location = @branch_location,
                        contact_person = @contact_person,
                        mobile_num = @mobile_num,
                        email_id = @email_id,
                        contract_id = @contract_id,
                        contract_reference = @contract_reference,
                        updated_by = @updated_by,
                        updated_at = @updated_at
                    WHERE id = @id
                `);
        } catch (error) {
            throw new Error(`Error updating corrective action: ${error.message}`);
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
            throw new Error(`Error updating corrective action status: ${error.message}`);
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
            throw new Error(`Error deleting corrective action: ${error.message}`);
        }
    }

    static async getAllSearch(dataFilter, req) {
        try {
            const pool = await getConnection(req);
            let request = pool.request();

            let query = `
                SELECT * FROM ${this.tablename} 
                WHERE (is_deleted = 0 OR is_deleted IS NULL)
                AND (action_date BETWEEN @startDate AND @endDate)
            `;
            
            let countQuery = `
                SELECT COUNT(*) AS totalRecords 
                FROM ${this.tablename} 
                WHERE (is_deleted = 0 OR is_deleted IS NULL)
                AND (action_date BETWEEN @startDate AND @endDate)
            `;

            if (dataFilter.search && dataFilter.search !== '') {
                query += ` AND action_num = @search`;
                countQuery += ` AND action_num = @search`;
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

            if (dataFilter.complaint_id) {
                query += ` AND complaint_id = @complaint_id`;
                countQuery += ` AND complaint_id = @complaint_id`;
                request.input("complaint_id", sql.Int, dataFilter.complaint_id);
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
            console.error('Error searching corrective actions:', error);
            throw new Error(`Error searching corrective actions: ${error.message}`);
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
                        action_num,
                        FORMAT(action_date, 'yyyy-MM-dd') as action_date,
                        complaint_id, complaint_num,
                        FORMAT(complaint_date, 'yyyy-MM-dd') as complaint_date,
                        customer_id, customer_code, customer_name,
                        branch_location, contact_person, mobile_num, email_id,
                        contract_id, contract_reference,
                        is_active, is_deleted,
                        created_by, created_at, updated_by, updated_at
                    FROM ${this.tablename} 
                    WHERE action_num = @document_no 
                    AND (is_deleted = 0 OR is_deleted IS NULL)
                `);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching corrective action by document no: ${error.message}`);
        }
    }

    static async getFirstLastNextPrevDocumentNo(document_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('document_id', sql.Int, document_id || null)
                .query(`
                    WITH ranked_actions AS (
                        SELECT 
                            id,
                            action_num as document_no,
                            ROW_NUMBER() OVER (ORDER BY id) AS row_num
                        FROM ${this.tablename} 
                        WHERE (is_deleted = 0 OR is_deleted IS NULL)
                    ),
                    first_action AS (
                        SELECT TOP 1 
                            id AS first_id,
                            action_num AS first_document_no
                        FROM ${this.tablename}
                        WHERE (is_deleted = 0 OR is_deleted IS NULL)
                        ORDER BY id ASC
                    ),
                    last_action AS (
                        SELECT TOP 1 
                            id AS last_id,
                            action_num AS last_document_no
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
                        WHERE document_id = 56 
                        ORDER BY id DESC
                        UNION ALL
                        SELECT TOP 1 
                            CASE
                                WHEN ISNUMERIC(document_no) = 1 
                                    THEN CAST((CAST(document_no AS INT) + 1) AS NVARCHAR)
                                ELSE document_no
                            END AS document_no  
                        FROM ranked_actions 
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
                        FROM first_action first
                        CROSS JOIN last_action last
                        CROSS JOIN document_format df
                        LEFT JOIN (
                            SELECT 
                                curr.id,
                                curr.document_no as current_document_no,
                                prev.id AS prev_id,
                                prev.document_no AS previous_document_no,
                                nxt.id AS next_id,
                                nxt.document_no AS next_document_no
                            FROM ranked_actions curr 
                            LEFT JOIN ranked_actions prev ON curr.row_num = prev.row_num + 1
                            LEFT JOIN ranked_actions nxt ON curr.row_num = nxt.row_num - 1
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
            throw new Error(`Error cancelling corrective action: ${error.message}`);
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
            throw new Error(`Error closing corrective action: ${error.message}`);
        }
    }

    static async completeAction(id, completionData, userId, req) {
        try {
            const pool = await getConnection(req);

            await pool.request()
                .input('id', sql.Int, id)
                .input('status', sql.NVarChar, 'Completed')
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
            throw new Error(`Error completing corrective action: ${error.message}`);
        }
    }

    static async assignAction(id, assignData, userId, req) {
        try {
            const pool = await getConnection(req);

            await pool.request()
                .input('id', sql.Int, id)
                .input('status', sql.NVarChar, 'In Progress')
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
            throw new Error(`Error assigning corrective action: ${error.message}`);
        }
    }
}

module.exports = CorrectiveAction;