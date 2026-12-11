const getConnection = require('../server');
const sql = require('mssql');

class EngineerAllocation {
    static tablename = 'engineer_allocation';

    static async create(data, userId, req, transaction) {
        try {
            const pool = await getConnection(req);
            const request = transaction ? new sql.Request(transaction) : pool.request();

            const result = await request
                .input('status', sql.NVarChar, data.status || 'Open')
                .input('branch', sql.NVarChar, data.branch || null)
                .input('owner_id', sql.Int, data.owner_id || null)
                .input('service_call_num', sql.NVarChar, data.service_call_num || null)
                .input('allocation_num', sql.NVarChar, data.allocation_num)
                .input('service_call_date', sql.Date, data.service_call_date || null)
                .input('allocation_date', sql.Date, data.allocation_date || new Date())
                .input('customer_id', sql.Int, data.customer_id || null)
                .input('customer_name', sql.NVarChar, data.customer_name || null)
                .input('customer_code', sql.NVarChar, data.customer_code || null)
                .input('call_type', sql.NVarChar, data.call_type || null)
                .input('priority', sql.NVarChar, data.priority || null)
                .input('call_status', sql.NVarChar, data.call_status || null)
                .input('branch_location', sql.NVarChar, data.branch_location || null)
                .input('contact_person', sql.NVarChar, data.contact_person || null)
                .input('contract_num', sql.NVarChar, data.contract_num || null)
                .input('mobile_num', sql.NVarChar, data.mobile_num || null)
                .input('contract_type', sql.NVarChar, data.contract_type || null)
                .input('email_id', sql.NVarChar, data.email_id || null)
                .input('created_by', sql.Int, userId)
                .input('created_at', sql.DateTime, new Date())
                .query(`
                    INSERT INTO ${this.tablename} (
                        status, branch, owner_id, service_call_num, allocation_num,
                        service_call_date, allocation_date,
                        customer_id, customer_name, customer_code,
                        call_type, priority, call_status,
                        branch_location, contact_person, contract_num,
                        mobile_num, contract_type, email_id,
                        created_by, created_at
                    ) VALUES (
                        @status, @branch, @owner_id, @service_call_num, @allocation_num,
                        @service_call_date, @allocation_date,
                        @customer_id, @customer_name, @customer_code,
                        @call_type, @priority, @call_status,
                        @branch_location, @contact_person, @contract_num,
                        @mobile_num, @contract_type, @email_id,
                        @created_by, @created_at
                    );
                    SELECT SCOPE_IDENTITY() AS id;
                `);

            return result.recordset[0].id;
        } catch (error) {
            throw new Error(`Error creating engineer allocation: ${error.message}`);
        }
    }

    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`
                    SELECT 
                        id, status, branch, owner_id,
                        service_call_num, allocation_num,
                        FORMAT(service_call_date, 'yyyy-MM-dd') as service_call_date,
                        FORMAT(allocation_date, 'yyyy-MM-dd') as allocation_date,
                        customer_id, customer_name, customer_code,
                        call_type, priority, call_status,
                        branch_location, contact_person, contract_num,
                        mobile_num, contract_type, email_id,
                        is_active, is_deleted,
                        created_by, created_at, updated_by, updated_at
                    FROM ${this.tablename} 
                    WHERE is_deleted = 0 OR is_deleted IS NULL
                    ORDER BY id DESC
                `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching engineer allocations: ${error.message}`);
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
                        service_call_num, allocation_num,
                        FORMAT(service_call_date, 'yyyy-MM-dd') as service_call_date,
                        FORMAT(allocation_date, 'yyyy-MM-dd') as allocation_date,
                        customer_id, customer_name, customer_code,
                        call_type, priority, call_status,
                        branch_location, contact_person, contract_num,
                        mobile_num, contract_type, email_id,
                        is_active, is_deleted,
                        created_by, created_at, updated_by, updated_at, cancel_reason
                    FROM ${this.tablename}
                    WHERE id = @id AND (is_deleted = 0 OR is_deleted IS NULL)
                `);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching engineer allocation by ID: ${error.message}`);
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
                        id, allocation_num, customer_name,
                        FORMAT(allocation_date, 'yyyy-MM-dd') as allocation_date,
                        call_type, priority, call_status,
                        service_call_num
                    FROM ${this.tablename} 
                    WHERE (is_deleted = 0 OR is_deleted IS NULL)
                    ORDER BY id DESC
                `;
            } else {
                query = `
                    SELECT 
                        id, allocation_num, customer_name,
                        FORMAT(allocation_date, 'yyyy-MM-dd') as allocation_date,
                        call_type, priority, call_status,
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
            throw new Error(`Error fetching engineer allocations by customer ID: ${error.message}`);
        }
    }

    static async getByServiceCallId(service_call_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('service_call_id', sql.Int, service_call_id)
                .query(`
                    SELECT 
                        ea.id, ea.allocation_num, ea.customer_name,
                        FORMAT(ea.allocation_date, 'yyyy-MM-dd') as allocation_date,
                        ea.call_type, ea.priority, ea.call_status,
                        ead.assigned_engineer_name
                    FROM ${this.tablename} ea
                    LEFT JOIN engineer_allocation_details ead ON ea.id = ead.engineer_allocation_id
                    WHERE ea.service_call_num = (SELECT service_call_num FROM service_call WHERE id = @service_call_id)
                    AND (ea.is_deleted = 0 OR ea.is_deleted IS NULL)
                    ORDER BY ea.id DESC
                `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching engineer allocations by service call ID: ${error.message}`);
        }
    }

    static async getLastItem(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`
                    SELECT TOP 1 allocation_num 
                    FROM ${this.tablename} 
                    WHERE (is_deleted = 0 OR is_deleted IS NULL)
                    ORDER BY id DESC
                `);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching last engineer allocation: ${error.message}`);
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
                .input('service_call_num', sql.NVarChar, data.service_call_num)
                .input('allocation_num', sql.NVarChar, data.allocation_num)
                .input('service_call_date', sql.Date, data.service_call_date)
                .input('allocation_date', sql.Date, data.allocation_date)
                .input('customer_id', sql.Int, data.customer_id)
                .input('customer_name', sql.NVarChar, data.customer_name)
                .input('customer_code', sql.NVarChar, data.customer_code)
                .input('call_type', sql.NVarChar, data.call_type)
                .input('priority', sql.NVarChar, data.priority)
                .input('call_status', sql.NVarChar, data.call_status)
                .input('branch_location', sql.NVarChar, data.branch_location)
                .input('contact_person', sql.NVarChar, data.contact_person)
                .input('contract_num', sql.NVarChar, data.contract_num)
                .input('mobile_num', sql.NVarChar, data.mobile_num)
                .input('contract_type', sql.NVarChar, data.contract_type)
                .input('email_id', sql.NVarChar, data.email_id)
                .input('updated_by', sql.Int, userId)
                .input('updated_at', sql.DateTime, new Date())
                .query(`
                    UPDATE ${this.tablename}
                    SET 
                        status = @status,
                        branch = @branch,
                        owner_id = @owner_id,
                        service_call_num = @service_call_num,
                        allocation_num = @allocation_num,
                        service_call_date = @service_call_date,
                        allocation_date = @allocation_date,
                        customer_id = @customer_id,
                        customer_name = @customer_name,
                        customer_code = @customer_code,
                        call_type = @call_type,
                        priority = @priority,
                        call_status = @call_status,
                        branch_location = @branch_location,
                        contact_person = @contact_person,
                        contract_num = @contract_num,
                        mobile_num = @mobile_num,
                        contract_type = @contract_type,
                        email_id = @email_id,
                        updated_by = @updated_by,
                        updated_at = @updated_at
                    WHERE id = @id
                `);
        } catch (error) {
            throw new Error(`Error updating engineer allocation: ${error.message}`);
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
            throw new Error(`Error updating engineer allocation status: ${error.message}`);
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
            throw new Error(`Error deleting engineer allocation: ${error.message}`);
        }
    }

    static async getAllSearch(dataFilter, req) {
        try {
            const pool = await getConnection(req);
            let request = pool.request();

            let query = `
                SELECT * FROM ${this.tablename} 
                WHERE (is_deleted = 0 OR is_deleted IS NULL)
                AND (allocation_date BETWEEN @startDate AND @endDate)
            `;
            
            let countQuery = `
                SELECT COUNT(*) AS totalRecords 
                FROM ${this.tablename} 
                WHERE (is_deleted = 0 OR is_deleted IS NULL)
                AND (allocation_date BETWEEN @startDate AND @endDate)
            `;

            if (dataFilter.search && dataFilter.search !== '') {
                query += ` AND allocation_num = @search`;
                countQuery += ` AND allocation_num = @search`;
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

            if (dataFilter.call_type) {
                query += ` AND call_type = @call_type`;
                countQuery += ` AND call_type = @call_type`;
                request.input("call_type", sql.NVarChar, dataFilter.call_type);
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
            console.error('Error searching engineer allocations:', error);
            throw new Error(`Error searching engineer allocations: ${error.message}`);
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
                        service_call_num, allocation_num,
                        FORMAT(service_call_date, 'yyyy-MM-dd') as service_call_date,
                        FORMAT(allocation_date, 'yyyy-MM-dd') as allocation_date,
                        customer_id, customer_name, customer_code,
                        call_type, priority, call_status,
                        branch_location, contact_person, contract_num,
                        mobile_num, contract_type, email_id,
                        is_active, is_deleted,
                        created_by, created_at, updated_by, updated_at
                    FROM ${this.tablename} 
                    WHERE allocation_num = @document_no 
                    AND (is_deleted = 0 OR is_deleted IS NULL)
                `);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching engineer allocation by document no: ${error.message}`);
        }
    }

    static async getFirstLastNextPrevDocumentNo(document_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('document_id', sql.Int, document_id || null)
                .query(`
                    WITH ranked_allocations AS (
                        SELECT 
                            id,
                            allocation_num as document_no,
                            ROW_NUMBER() OVER (ORDER BY id) AS row_num
                        FROM ${this.tablename} 
                        WHERE (is_deleted = 0 OR is_deleted IS NULL)
                    ),
                    first_allocation AS (
                        SELECT TOP 1 
                            id AS first_id,
                            allocation_num AS first_document_no
                        FROM ${this.tablename}
                        WHERE (is_deleted = 0 OR is_deleted IS NULL)
                        ORDER BY id ASC
                    ),
                    last_allocation AS (
                        SELECT TOP 1 
                            id AS last_id,
                            allocation_num AS last_document_no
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
                        WHERE document_id = 50 
                        ORDER BY id DESC
                        UNION ALL
                        SELECT TOP 1 
                            CASE
                                WHEN ISNUMERIC(document_no) = 1 
                                    THEN CAST((CAST(document_no AS INT) + 1) AS NVARCHAR)
                                ELSE document_no
                            END AS document_no  
                        FROM ranked_allocations 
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
                        FROM first_allocation first
                        CROSS JOIN last_allocation last
                        CROSS JOIN document_format df
                        LEFT JOIN (
                            SELECT 
                                curr.id,
                                curr.document_no as current_document_no,
                                prev.id AS prev_id,
                                prev.document_no AS previous_document_no,
                                nxt.id AS next_id,
                                nxt.document_no AS next_document_no
                            FROM ranked_allocations curr 
                            LEFT JOIN ranked_allocations prev ON curr.row_num = prev.row_num + 1
                            LEFT JOIN ranked_allocations nxt ON curr.row_num = nxt.row_num - 1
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
                        cancel_reason = @cancel_reason
                    WHERE id = @id
                `);
        } catch (error) {
            throw new Error(`Error cancelling engineer allocation: ${error.message}`);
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
            throw new Error(`Error closing engineer allocation: ${error.message}`);
        }
    }
}

module.exports = EngineerAllocation;