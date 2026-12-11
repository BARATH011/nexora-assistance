const getConnection = require('../server');
const sql = require('mssql');

class PreInstallCheck {
    static tablename = 'pre_installation_check';

    static async create(data, userId, req, transaction) {
        try {
            const pool = await getConnection(req);
            const request = transaction ? new sql.Request(transaction) : pool.request();

            const result = await request
                .input('status', sql.NVarChar, data.status || 'Open')
                .input('branch_id', sql.Int, data.branch || data.branch_id || null)
                .input('owner_id', sql.Int, data.owner_id || null)
                .input('assignment_date', sql.Date, data.assignment_date || new Date())
                .input('assignment_num', sql.NVarChar, data.assignment_num)
                .input('customer_id', sql.Int, data.customer_id || null)
                .input('customer_name', sql.NVarChar, data.customer_name || null)
                .input('contact_person_name', sql.NVarChar, data.contact_person_name || null)
                .input('contact_number', sql.NVarChar, data.contact_number || null)
                .input('email_id', sql.NVarChar, data.email_id || null)
                .input('installation_address', sql.NVarChar, data.installation_address || null)
                .input('installation_assignment_num', sql.NVarChar, data.installation_assignment_num || null)
                .input('planned_installation_date', sql.Date, data.planned_installation_date || null)
                .input('priority', sql.NVarChar, data.priority || 'Medium')
                .input('sales_employee_id', sql.Int, data.sales_employee_id || null)
                .input('sales_employee_name', sql.NVarChar, data.sales_employee_name || null)
                .input('remarks', sql.Text, data.remarks || null)
                .input('created_by', sql.Int, userId)
                .input('created_at', sql.DateTime, new Date())
                .query(`
                    INSERT INTO ${this.tablename} (
                        status, branch_id, owner_id, assignment_date, assignment_num,
                        customer_id, customer_name, contact_person_name, contact_number, email_id,
                        installation_address, installation_assignment_num,
                        planned_installation_date, priority,
                        sales_employee_id, sales_employee_name,
                        remarks, created_by, created_at
                    ) VALUES (
                        @status, @branch_id, @owner_id, @assignment_date, @assignment_num,
                        @customer_id, @customer_name, @contact_person_name, @contact_number, @email_id,
                        @installation_address, @installation_assignment_num,
                        @planned_installation_date, @priority,
                        @sales_employee_id, @sales_employee_name,
                        @remarks, @created_by, @created_at
                    );
                    SELECT SCOPE_IDENTITY() AS id;
                `);

            return result.recordset[0].id;
        } catch (error) {
            throw new Error(`Error creating pre-installation check: ${error.message}`);
        }
    }

    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`
                    SELECT 
                        id, status, branch_id, owner_id,
                        FORMAT(assignment_date, 'yyyy-MM-dd') as assignment_date,
                        assignment_num, customer_id, customer_name,
                        contact_person_name, contact_number, email_id,
                        installation_address, installation_assignment_num,
                        FORMAT(planned_installation_date, 'yyyy-MM-dd') as planned_installation_date,
                        priority, sales_employee_id, sales_employee_name,
                        remarks, is_active, is_deleted, created_by, created_at, updated_by, updated_at
                    FROM ${this.tablename} 
                    WHERE is_deleted = 0 OR is_deleted IS NULL
                    ORDER BY id DESC
                `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching pre-installation checks: ${error.message}`);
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
                        FORMAT(assignment_date, 'yyyy-MM-dd') as assignment_date,
                        assignment_num, customer_id, customer_name,
                        contact_person_name, contact_number, email_id,
                        installation_address, installation_assignment_num,
                        FORMAT(planned_installation_date, 'yyyy-MM-dd') as planned_installation_date,
                        priority, sales_employee_id, sales_employee_name,
                        remarks, is_active, is_deleted, created_by, created_at, updated_by, updated_at, cancel_reason
                    FROM ${this.tablename}
                    WHERE id = @id AND (is_deleted = 0 OR is_deleted IS NULL)
                `);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching pre-installation check by ID: ${error.message}`);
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
                        id, assignment_num, customer_name,
                        FORMAT(assignment_date, 'yyyy-MM-dd') as assignment_date,
                        priority, status,
                        FORMAT(planned_installation_date, 'yyyy-MM-dd') as planned_installation_date
                    FROM ${this.tablename} 
                    WHERE (is_deleted = 0 OR is_deleted IS NULL)
                    ORDER BY id DESC
                `;
            } else {
                query = `
                    SELECT 
                        id, assignment_num, customer_name,
                        FORMAT(assignment_date, 'yyyy-MM-dd') as assignment_date,
                        priority, status,
                        FORMAT(planned_installation_date, 'yyyy-MM-dd') as planned_installation_date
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
            throw new Error(`Error fetching pre-installation checks by customer ID: ${error.message}`);
        }
    }

    static async getByAssignmentId(assignment_num, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('assignment_num', sql.NVarChar, assignment_num)
                .query(`
                    SELECT 
                        id, assignment_num, customer_name,
                        FORMAT(assignment_date, 'yyyy-MM-dd') as assignment_date,
                        priority, status,
                        FORMAT(planned_installation_date, 'yyyy-MM-dd') as planned_installation_date
                    FROM ${this.tablename} 
                    WHERE installation_assignment_num = @assignment_num 
                    AND (is_deleted = 0 OR is_deleted IS NULL)
                    ORDER BY id DESC
                `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching pre-installation checks by assignment ID: ${error.message}`);
        }
    }

    static async getByInspectorId(inspector_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('inspector_id', sql.Int, inspector_id)
                .query(`
                    SELECT 
                        pic.id, pic.assignment_num, pic.customer_name,
                        FORMAT(pic.assignment_date, 'yyyy-MM-dd') as assignment_date,
                        pic.priority, pic.status,
                        FORMAT(pic.planned_installation_date, 'yyyy-MM-dd') as planned_installation_date,
                        pic.installation_address
                    FROM ${this.tablename} pic
                    INNER JOIN pre_installation_check_inspection_details insp ON pic.id = insp.pre_install_check_id
                    WHERE insp.inspector_engineer_id = @inspector_id 
                    AND (pic.is_deleted = 0 OR pic.is_deleted IS NULL)
                    AND (insp.is_deleted = 0 OR insp.is_deleted IS NULL)
                    ORDER BY pic.planned_installation_date ASC
                `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching pre-installation checks by inspector ID: ${error.message}`);
        }
    }

    static async getLastItem(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`
                    SELECT TOP 1 assignment_num 
                    FROM ${this.tablename} 
                    WHERE (is_deleted = 0 OR is_deleted IS NULL)
                    ORDER BY id DESC
                `);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching last pre-installation check: ${error.message}`);
        }
    }

    static async update(id, data, userId, req, transaction) {
        try {
            const pool = await getConnection(req);
            const request = transaction ? new sql.Request(transaction) : pool.request();

            await request
                .input('id', sql.Int, id)
                .input('status', sql.NVarChar, data.status)
                .input('branch_id', sql.Int, data.branch || data.branch_id || null)
                .input('owner_id', sql.Int, data.owner_id || null)
                .input('assignment_date', sql.Date, data.assignment_date)
                .input('assignment_num', sql.NVarChar, data.assignment_num)
                .input('customer_id', sql.Int, data.customer_id || null)
                .input('customer_name', sql.NVarChar, data.customer_name || null)
                .input('contact_person_name', sql.NVarChar, data.contact_person_name || null)
                .input('contact_number', sql.NVarChar, data.contact_number || null)
                .input('email_id', sql.NVarChar, data.email_id || null)
                .input('installation_address', sql.NVarChar, data.installation_address || null)
                .input('installation_assignment_num', sql.NVarChar, data.installation_assignment_num || null)
                .input('planned_installation_date', sql.Date, data.planned_installation_date || null)
                .input('priority', sql.NVarChar, data.priority)
                .input('sales_employee_id', sql.Int, data.sales_employee_id || null)
                .input('sales_employee_name', sql.NVarChar, data.sales_employee_name || null)
                .input('remarks', sql.Text, data.remarks || null)
                .input('updated_by', sql.Int, userId)
                .input('updated_at', sql.DateTime, new Date())
                .query(`
                    UPDATE ${this.tablename}
                    SET 
                        status = @status,
                        branch_id = @branch_id,
                        owner_id = @owner_id,
                        assignment_date = @assignment_date,
                        assignment_num = @assignment_num,
                        customer_id = @customer_id,
                        customer_name = @customer_name,
                        contact_person_name = @contact_person_name,
                        contact_number = @contact_number,
                        email_id = @email_id,
                        installation_address = @installation_address,
                        installation_assignment_num = @installation_assignment_num,
                        planned_installation_date = @planned_installation_date,
                        priority = @priority,
                        sales_employee_id = @sales_employee_id,
                        sales_employee_name = @sales_employee_name,
                        remarks = @remarks,
                        updated_by = @updated_by,
                        updated_at = @updated_at
                    WHERE id = @id
                `);
        } catch (error) {
            throw new Error(`Error updating pre-installation check: ${error.message}`);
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
            throw new Error(`Error updating pre-installation check status: ${error.message}`);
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
            throw new Error(`Error deleting pre-installation check: ${error.message}`);
        }
    }

    static async getAllSearch(dataFilter, req) {
        try {
            const pool = await getConnection(req);
            let request = pool.request();

            let query = `
                SELECT * FROM ${this.tablename} 
                WHERE (is_deleted = 0 OR is_deleted IS NULL)
                AND (assignment_date BETWEEN @startDate AND @endDate)
            `;
            
            let countQuery = `
                SELECT COUNT(*) AS totalRecords 
                FROM ${this.tablename} 
                WHERE (is_deleted = 0 OR is_deleted IS NULL)
                AND (assignment_date BETWEEN @startDate AND @endDate)
            `;

            if (dataFilter.search && dataFilter.search !== '' && dataFilter.search !== null && dataFilter.search !== undefined) {
                query += ` AND assignment_num = @search`;
                countQuery += ` AND assignment_num = @search`;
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
            console.error('Error searching pre-installation checks:', error);
            throw new Error(`Error searching pre-installation checks: ${error.message}`);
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
                        FORMAT(assignment_date, 'yyyy-MM-dd') as assignment_date,
                        assignment_num, customer_id, customer_name,
                        contact_person_name, contact_number, email_id,
                        installation_address, installation_assignment_num,
                        FORMAT(planned_installation_date, 'yyyy-MM-dd') as planned_installation_date,
                        priority, sales_employee_id, sales_employee_name,
                        remarks, is_active, is_deleted, created_by, created_at, updated_by, updated_at
                    FROM ${this.tablename} 
                    WHERE assignment_num = @document_no 
                    AND (is_deleted = 0 OR is_deleted IS NULL)
                `);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching pre-installation check by document no: ${error.message}`);
        }
    }

    static async getFirstLastNextPrevDocumentNo(document_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('document_id', sql.Int, document_id || null)
                .query(`
                    WITH ranked_checks AS (
                        SELECT 
                            id,
                            assignment_num as document_no,
                            ROW_NUMBER() OVER (ORDER BY id) AS row_num
                        FROM ${this.tablename} 
                        WHERE (is_deleted = 0 OR is_deleted IS NULL)
                    ),
                    first_check AS (
                        SELECT TOP 1 
                            id AS first_id,
                            assignment_num AS first_document_no
                        FROM ${this.tablename}
                        WHERE (is_deleted = 0 OR is_deleted IS NULL)
                        ORDER BY id ASC
                    ),
                    last_check AS (
                        SELECT TOP 1 
                            id AS last_id,
                            assignment_num AS last_document_no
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
                        WHERE document_id = 46 
                        ORDER BY id DESC
                        UNION ALL
                        SELECT TOP 1 
                            CASE
                                WHEN ISNUMERIC(document_no) = 1 
                                    THEN CAST((CAST(document_no AS INT) + 1) AS NVARCHAR)
                                ELSE document_no
                            END AS document_no  
                        FROM ranked_checks 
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
                        FROM first_check first
                        CROSS JOIN last_check last
                        CROSS JOIN document_format df
                        LEFT JOIN (
                            SELECT 
                                curr.id,
                                curr.document_no as current_document_no,
                                prev.id AS prev_id,
                                prev.document_no AS previous_document_no,
                                nxt.id AS next_id,
                                nxt.document_no AS next_document_no
                            FROM ranked_checks curr 
                            LEFT JOIN ranked_checks prev ON curr.row_num = prev.row_num + 1
                            LEFT JOIN ranked_checks nxt ON curr.row_num = nxt.row_num - 1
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
            throw new Error(`Error cancelling pre-installation check: ${error.message}`);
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
                    WHERE id = @id
                `);
        } catch (error) {
            throw new Error(`Error closing pre-installation check: ${error.message}`);
        }
    }

    static async approveEntry(id, userId, req) {
        try {
            const pool = await getConnection(req);
            const approval_remarks = req.body.approval_remarks || '';

            await pool.request()
                .input('id', sql.Int, id)
                .input('updated_by', sql.Int, userId)
                .input('approval_remarks', sql.NVarChar, approval_remarks)
                .query(`
                    UPDATE ${this.tablename}
                    SET 
                        status = 'Approved',
                        updated_by = @updated_by,
                        updated_at = GETDATE(),
                        approval_date = GETDATE(),
                        approval_remarks = @approval_remarks
                    WHERE id = @id
                `);
        } catch (error) {
            throw new Error(`Error approving pre-installation check: ${error.message}`);
        }
    }

    static async getByStatus(status, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('status', sql.NVarChar, status)
                .query(`
                    SELECT 
                        id, assignment_num, customer_name,
                        FORMAT(assignment_date, 'yyyy-MM-dd') as assignment_date,
                        priority,
                        FORMAT(planned_installation_date, 'yyyy-MM-dd') as planned_installation_date,
                        installation_address
                    FROM ${this.tablename} 
                    WHERE status = @status 
                    AND (is_deleted = 0 OR is_deleted IS NULL)
                    ORDER BY planned_installation_date ASC
                `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching pre-installation checks by status: ${error.message}`);
        }
    }
}

module.exports = PreInstallCheck;