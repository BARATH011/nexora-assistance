const getConnection = require('../server');
const sql = require('mssql');

class CustomerComplaint {
    static tablename = 'customer_complaint';

    static async create(data, userId, req, transaction) {
        try {
            const pool = await getConnection(req);
            const request = transaction ? new sql.Request(transaction) : pool.request();

            const result = await request
                .input('status', sql.NVarChar, data.status || 'Open')
                .input('branch', sql.NVarChar, data.branch || null)
                .input('owner_id', sql.Int, data.owner_id || null)
                .input('complaint_num', sql.NVarChar, data.complaint_num)
                .input('complaint_date', sql.Date, data.complaint_date || new Date())
                .input('resolution_date', sql.Date, data.resolution_date || null)
                .input('customer_id', sql.Int, data.customer_id || null)
                .input('customer_code', sql.NVarChar, data.customer_code || null)
                .input('customer_name', sql.NVarChar, data.customer_name || null)
                .input('branch_location', sql.NVarChar, data.branch_location || null)
                .input('contact_person', sql.NVarChar, data.contact_person || null)
                .input('mobile_num', sql.NVarChar, data.mobile_num || null)
                .input('email_id', sql.NVarChar, data.email_id || null)
                .input('contract_id', sql.Int, data.contract_id || null)
                .input('contract_reference', sql.NVarChar, data.contract_reference || null)
                .input('service_call_id', sql.Int, data.service_call_id || null)
                .input('service_call_num', sql.NVarChar, data.service_call_num || null)
                .input('service_completion_id', sql.Int, data.service_completion_id || null)
                .input('service_completion_num', sql.NVarChar, data.service_completion_num || null)
                .input('invoice_id', sql.Int, data.invoice_id || null)
                .input('invoice_bill_num', sql.NVarChar, data.invoice_bill_num || null)
                .input('complaint_source', sql.NVarChar, data.complaint_source || null)
                .input('complaint_type', sql.NVarChar, data.complaint_type || null)
                .input('complaint_priority', sql.NVarChar, data.complaint_priority || 'Medium')
                .input('complaint_status', sql.NVarChar, data.complaint_status || 'Open')
                .input('created_by', sql.Int, userId)
                .input('created_at', sql.DateTime, new Date())
                .query(`
                    INSERT INTO ${this.tablename} (
                        status, branch, owner_id, complaint_num, complaint_date, resolution_date,
                        customer_id, customer_code, customer_name,
                        branch_location, contact_person, mobile_num, email_id,
                        contract_id, contract_reference,
                        service_call_id, service_call_num,
                        service_completion_id, service_completion_num,
                        invoice_id, invoice_bill_num,
                        complaint_source, complaint_type, complaint_priority, complaint_status,
                        created_by, created_at
                    ) VALUES (
                        @status, @branch, @owner_id, @complaint_num, @complaint_date, @resolution_date,
                        @customer_id, @customer_code, @customer_name,
                        @branch_location, @contact_person, @mobile_num, @email_id,
                        @contract_id, @contract_reference,
                        @service_call_id, @service_call_num,
                        @service_completion_id, @service_completion_num,
                        @invoice_id, @invoice_bill_num,
                        @complaint_source, @complaint_type, @complaint_priority, @complaint_status,
                        @created_by, @created_at
                    );
                    SELECT SCOPE_IDENTITY() AS id;
                `);

            return result.recordset[0].id;
        } catch (error) {
            throw new Error(`Error creating customer complaint: ${error.message}`);
        }
    }

    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`
                    SELECT 
                        id, status, branch, owner_id,
                        complaint_num,
                        FORMAT(complaint_date, 'yyyy-MM-dd') as complaint_date,
                        FORMAT(resolution_date, 'yyyy-MM-dd') as resolution_date,
                        customer_id, customer_code, customer_name,
                        branch_location, contact_person, mobile_num, email_id,
                        contract_id, contract_reference,
                        service_call_id, service_call_num,
                        service_completion_id, service_completion_num,
                        invoice_id, invoice_bill_num,
                        complaint_source, complaint_type, complaint_priority, complaint_status,
                        is_active, is_deleted,
                        created_by, created_at, updated_by, updated_at
                    FROM ${this.tablename} 
                    WHERE is_deleted = 0 OR is_deleted IS NULL
                    ORDER BY id DESC
                `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching customer complaints: ${error.message}`);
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
                        complaint_num,
                        FORMAT(complaint_date, 'yyyy-MM-dd') as complaint_date,
                        FORMAT(resolution_date, 'yyyy-MM-dd') as resolution_date,
                        customer_id, customer_code, customer_name,
                        branch_location, contact_person, mobile_num, email_id,
                        contract_id, contract_reference,
                        service_call_id, service_call_num,
                        service_completion_id, service_completion_num,
                        invoice_id, invoice_bill_num,
                        complaint_source, complaint_type, complaint_priority, complaint_status,
                        is_active, is_deleted,
                        created_by, created_at, updated_by, updated_at
                    FROM ${this.tablename}
                    WHERE id = @id AND (is_deleted = 0 OR is_deleted IS NULL)
                `);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching customer complaint by ID: ${error.message}`);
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
                        id, complaint_num, customer_name,
                        FORMAT(complaint_date, 'yyyy-MM-dd') as complaint_date,
                        complaint_type, complaint_priority, complaint_status
                    FROM ${this.tablename} 
                    WHERE (is_deleted = 0 OR is_deleted IS NULL)
                    ORDER BY id DESC
                `;
            } else {
                query = `
                    SELECT 
                        id, complaint_num, customer_name,
                        FORMAT(complaint_date, 'yyyy-MM-dd') as complaint_date,
                        complaint_type, complaint_priority, complaint_status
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
            throw new Error(`Error fetching customer complaints by customer ID: ${error.message}`);
        }
    }

    static async getByServiceCallNum(service_call_num, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('service_call_num', sql.NVarChar, service_call_num)
                .query(`
                    SELECT 
                        id, complaint_num, customer_name,
                        FORMAT(complaint_date, 'yyyy-MM-dd') as complaint_date,
                        complaint_type, complaint_priority, complaint_status
                    FROM ${this.tablename} 
                    WHERE service_call_num = @service_call_num 
                    AND (is_deleted = 0 OR is_deleted IS NULL)
                    ORDER BY id DESC
                `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching customer complaints by service call number: ${error.message}`);
        }
    }

    static async getByServiceCompletionNum(service_completion_num, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('service_completion_num', sql.NVarChar, service_completion_num)
                .query(`
                    SELECT 
                        id, complaint_num, customer_name,
                        FORMAT(complaint_date, 'yyyy-MM-dd') as complaint_date,
                        complaint_type, complaint_priority, complaint_status
                    FROM ${this.tablename} 
                    WHERE service_completion_num = @service_completion_num 
                    AND (is_deleted = 0 OR is_deleted IS NULL)
                    ORDER BY id DESC
                `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching customer complaints by service completion number: ${error.message}`);
        }
    }

    static async getByContractRef(contract_reference, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('contract_reference', sql.NVarChar, contract_reference)
                .query(`
                    SELECT 
                        id, complaint_num, customer_name,
                        FORMAT(complaint_date, 'yyyy-MM-dd') as complaint_date,
                        complaint_type, complaint_priority, complaint_status
                    FROM ${this.tablename} 
                    WHERE contract_reference = @contract_reference 
                    AND (is_deleted = 0 OR is_deleted IS NULL)
                    ORDER BY id DESC
                `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching customer complaints by contract reference: ${error.message}`);
        }
    }

    static async getLastItem(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`
                    SELECT TOP 1 complaint_num 
                    FROM ${this.tablename} 
                    WHERE (is_deleted = 0 OR is_deleted IS NULL)
                    ORDER BY id DESC
                `);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching last customer complaint: ${error.message}`);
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
                .input('complaint_num', sql.NVarChar, data.complaint_num)
                .input('complaint_date', sql.Date, data.complaint_date)
                .input('resolution_date', sql.Date, data.resolution_date)
                .input('customer_id', sql.Int, data.customer_id)
                .input('customer_code', sql.NVarChar, data.customer_code)
                .input('customer_name', sql.NVarChar, data.customer_name)
                .input('branch_location', sql.NVarChar, data.branch_location)
                .input('contact_person', sql.NVarChar, data.contact_person)
                .input('mobile_num', sql.NVarChar, data.mobile_num)
                .input('email_id', sql.NVarChar, data.email_id)
                .input('contract_id', sql.Int, data.contract_id)
                .input('contract_reference', sql.NVarChar, data.contract_reference)
                .input('service_call_id', sql.Int, data.service_call_id)
                .input('service_call_num', sql.NVarChar, data.service_call_num)
                .input('service_completion_id', sql.Int, data.service_completion_id)
                .input('service_completion_num', sql.NVarChar, data.service_completion_num)
                .input('invoice_id', sql.Int, data.invoice_id)
                .input('invoice_bill_num', sql.NVarChar, data.invoice_bill_num)
                .input('complaint_source', sql.NVarChar, data.complaint_source)
                .input('complaint_type', sql.NVarChar, data.complaint_type)
                .input('complaint_priority', sql.NVarChar, data.complaint_priority)
                .input('complaint_status', sql.NVarChar, data.complaint_status)
                .input('updated_by', sql.Int, userId)
                .input('updated_at', sql.DateTime, new Date())
                .query(`
                    UPDATE ${this.tablename}
                    SET 
                        status = @status,
                        branch = @branch,
                        owner_id = @owner_id,
                        complaint_num = @complaint_num,
                        complaint_date = @complaint_date,
                        resolution_date = @resolution_date,
                        customer_id = @customer_id,
                        customer_code = @customer_code,
                        customer_name = @customer_name,
                        branch_location = @branch_location,
                        contact_person = @contact_person,
                        mobile_num = @mobile_num,
                        email_id = @email_id,
                        contract_id = @contract_id,
                        contract_reference = @contract_reference,
                        service_call_id = @service_call_id,
                        service_call_num = @service_call_num,
                        service_completion_id = @service_completion_id,
                        service_completion_num = @service_completion_num,
                        invoice_id = @invoice_id,
                        invoice_bill_num = @invoice_bill_num,
                        complaint_source = @complaint_source,
                        complaint_type = @complaint_type,
                        complaint_priority = @complaint_priority,
                        complaint_status = @complaint_status,
                        updated_by = @updated_by,
                        updated_at = @updated_at
                    WHERE id = @id
                `);
        } catch (error) {
            throw new Error(`Error updating customer complaint: ${error.message}`);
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
                        complaint_status = @status,
                        updated_by = @updated_by,
                        updated_at = @updated_at
                    WHERE id = @id
                `);
        } catch (error) {
            throw new Error(`Error updating customer complaint status: ${error.message}`);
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
            throw new Error(`Error deleting customer complaint: ${error.message}`);
        }
    }

    static async getAllSearch(dataFilter, req) {
        try {
            const pool = await getConnection(req);
            let request = pool.request();

            let query = `
                SELECT * FROM ${this.tablename} 
                WHERE (is_deleted = 0 OR is_deleted IS NULL)
                AND (complaint_date BETWEEN @startDate AND @endDate)
            `;
            
            let countQuery = `
                SELECT COUNT(*) AS totalRecords 
                FROM ${this.tablename} 
                WHERE (is_deleted = 0 OR is_deleted IS NULL)
                AND (complaint_date BETWEEN @startDate AND @endDate)
            `;

            if (dataFilter.search && dataFilter.search !== '') {
                query += ` AND complaint_num = @search`;
                countQuery += ` AND complaint_num = @search`;
                request.input("search", sql.NVarChar, dataFilter.search);
            }

            if (dataFilter.status && dataFilter.status !== 'All') {
                query += ` AND complaint_status = @status`;
                countQuery += ` AND complaint_status = @status`;
                request.input("status", sql.NVarChar, dataFilter.status);
            }

            if (dataFilter.customer_id) {
                query += ` AND customer_id = @customer_id`;
                countQuery += ` AND customer_id = @customer_id`;
                request.input("customer_id", sql.Int, dataFilter.customer_id);
            }

            if (dataFilter.complaint_type) {
                query += ` AND complaint_type = @complaint_type`;
                countQuery += ` AND complaint_type = @complaint_type`;
                request.input("complaint_type", sql.NVarChar, dataFilter.complaint_type);
            }

            if (dataFilter.complaint_priority) {
                query += ` AND complaint_priority = @complaint_priority`;
                countQuery += ` AND complaint_priority = @complaint_priority`;
                request.input("complaint_priority", sql.NVarChar, dataFilter.complaint_priority);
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
            console.error('Error searching customer complaints:', error);
            throw new Error(`Error searching customer complaints: ${error.message}`);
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
                        complaint_num,
                        FORMAT(complaint_date, 'yyyy-MM-dd') as complaint_date,
                        FORMAT(resolution_date, 'yyyy-MM-dd') as resolution_date,
                        customer_id, customer_code, customer_name,
                        branch_location, contact_person, mobile_num, email_id,
                        contract_id, contract_reference,
                        service_call_id, service_call_num,
                        service_completion_id, service_completion_num,
                        invoice_id, invoice_bill_num,
                        complaint_source, complaint_type, complaint_priority, complaint_status,
                        is_active, is_deleted,
                        created_by, created_at, updated_by, updated_at
                    FROM ${this.tablename} 
                    WHERE complaint_num = @document_no 
                    AND (is_deleted = 0 OR is_deleted IS NULL)
                `);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching customer complaint by document no: ${error.message}`);
        }
    }

    static async getFirstLastNextPrevDocumentNo(document_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('document_id', sql.Int, document_id || null)
                .query(`
                    WITH ranked_complaints AS (
                        SELECT 
                            id,
                            complaint_num as document_no,
                            ROW_NUMBER() OVER (ORDER BY id) AS row_num
                        FROM ${this.tablename} 
                        WHERE (is_deleted = 0 OR is_deleted IS NULL)
                    ),
                    first_complaint AS (
                        SELECT TOP 1 
                            id AS first_id,
                            complaint_num AS first_document_no
                        FROM ${this.tablename}
                        WHERE (is_deleted = 0 OR is_deleted IS NULL)
                        ORDER BY id ASC
                    ),
                    last_complaint AS (
                        SELECT TOP 1 
                            id AS last_id,
                            complaint_num AS last_document_no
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
                        WHERE document_id = 55 
                        ORDER BY id DESC
                        UNION ALL
                        SELECT TOP 1 
                            CASE
                                WHEN ISNUMERIC(document_no) = 1 
                                    THEN CAST((CAST(document_no AS INT) + 1) AS NVARCHAR)
                                ELSE document_no
                            END AS document_no  
                        FROM ranked_complaints 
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
                        FROM first_complaint first
                        CROSS JOIN last_complaint last
                        CROSS JOIN document_format df
                        LEFT JOIN (
                            SELECT 
                                curr.id,
                                curr.document_no as current_document_no,
                                prev.id AS prev_id,
                                prev.document_no AS previous_document_no,
                                nxt.id AS next_id,
                                nxt.document_no AS next_document_no
                            FROM ranked_complaints curr 
                            LEFT JOIN ranked_complaints prev ON curr.row_num = prev.row_num + 1
                            LEFT JOIN ranked_complaints nxt ON curr.row_num = nxt.row_num - 1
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
                        complaint_status = 'Cancelled',
                        cancel_reason = @cancel_reason,
                        updated_by = @updated_by,
                        updated_at = GETDATE()
                    WHERE id = @id
                `);
        } catch (error) {
            throw new Error(`Error cancelling customer complaint: ${error.message}`);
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
                        complaint_status = 'Closed',
                        updated_by = @updated_by,
                        updated_at = GETDATE()
                    WHERE id = @id
                `);
        } catch (error) {
            throw new Error(`Error closing customer complaint: ${error.message}`);
        }
    }

    static async resolveComplaint(id, resolutionData, userId, req) {
        try {
            const pool = await getConnection(req);

            await pool.request()
                .input('id', sql.Int, id)
                .input('resolution_date', sql.Date, resolutionData.resolution_date || new Date())
                .input('complaint_status', sql.NVarChar, 'Resolved')
                .input('updated_by', sql.Int, userId)
                .input('updated_at', sql.DateTime, new Date())
                .query(`
                    UPDATE ${this.tablename}
                    SET 
                        resolution_date = @resolution_date,
                        complaint_status = @complaint_status,
                        updated_by = @updated_by,
                        updated_at = @updated_at
                    WHERE id = @id
                `);
        } catch (error) {
            throw new Error(`Error resolving customer complaint: ${error.message}`);
        }
    }

    static async assignComplaint(id, assignData, userId, req) {
        try {
            const pool = await getConnection(req);

            await pool.request()
                .input('id', sql.Int, id)
                .input('assigned_to_id', sql.Int, assignData.assigned_to_id)
                .input('complaint_status', sql.NVarChar, 'In Progress')
                .input('updated_by', sql.Int, userId)
                .input('updated_at', sql.DateTime, new Date())
                .query(`
                    UPDATE ${this.tablename}
                    SET 
                        complaint_status = @complaint_status,
                        updated_by = @updated_by,
                        updated_at = @updated_at
                    WHERE id = @id
                `);
        } catch (error) {
            throw new Error(`Error assigning customer complaint: ${error.message}`);
        }
    }

    static async getAllOpenDropDown(req) {
    try {
        const pool = await getConnection(req);
        const result = await pool.request()
            .query(`
                SELECT 
                    complaint_num + ' - ' + customer_name as name,
                    id,
                    complaint_num
                FROM ${this.tablename} 
                WHERE complaint_status IN ('Open', 'In Progress')
                AND (is_deleted = 0 OR is_deleted IS NULL)
                ORDER BY id DESC
            `);
        return result.recordset;
    } catch (error) {
        throw new Error(`Error fetching open complaints: ${error.message}`);
    }
}

static async updateActionStatus(id, status, userId, req, transaction) {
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
                    complaint_status = @status,
                    updated_by = @updated_by,
                    updated_at = @updated_at
                WHERE id = @id
            `);
    } catch (error) {
        throw new Error(`Error updating complaint status: ${error.message}`);
    }
}
}

module.exports = CustomerComplaint;