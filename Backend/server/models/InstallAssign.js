const getConnection = require('../server');
const sql = require('mssql');

class InstallAssign {
    static tablename = 'installation_assignment';

    static async create(data, req, transaction) {
        try {
            const pool = await getConnection(req);
            const request = transaction ? new sql.Request(transaction) : pool.request();

            const result = await request
                .input('status', sql.NVarChar, data.status || 'Open')
                .input('branch_id', sql.Int, data.branch_id || null)
                .input('owner_id', sql.Int, data.owner_id || null)
                .input('assignment_date', sql.Date, data.assignment_date || new Date())
                .input('assignment_num', sql.NVarChar, data.assignment_num)
                .input('assigned_engineer_id', sql.Int, data.assigned_engineer_id || null)
                .input('assigned_engineer_name', sql.NVarChar, data.assigned_engineer_name || null)
                .input('support_team', sql.NVarChar, data.support_team || null)
                .input('team_size', sql.Int, data.team_size || 1)
                .input('customer_id', sql.Int, data.customer_id || null)
                .input('customer_name', sql.NVarChar, data.customer_name || null)
                .input('request_id', sql.Int, data.request_id || null)
                .input('request_no', sql.NVarChar, data.request_no || null)
                .input('installation_address', sql.NVarChar, data.installation_address || null)
                .input('sales_order_id', sql.Int, data.sales_order_id || null)
                .input('sales_order_no', sql.NVarChar, data.sales_order_no || null)
                .input('sales_employee_id', sql.Int, data.sales_employee_id || null)
                .input('sales_employee_name', sql.NVarChar, data.sales_employee_name || null)
                .input('priority', sql.NVarChar, data.priority || 'Medium')
                .input('required_installation_date', sql.Date, data.required_installation_date || null)
                .input('planned_installation_date', sql.Date, data.planned_installation_date || null)
                .input('requested_by_id', sql.Int, data.requested_by_id || null)
                .input('requested_by_name', sql.NVarChar, data.requested_by_name || null)
                .input('contact_number', sql.NVarChar, data.contact_number || null)
                .input('email_id', sql.NVarChar, data.email_id || null)
                .input('remarks', sql.Text, data.remarks || null)
                .input('created_by', sql.Int, data.created_by)
                .input('created_at', sql.DateTime, new Date())
                .query(`
                    INSERT INTO ${this.tablename} (
                        status, branch_id, owner_id, assignment_date, assignment_num,
                        assigned_engineer_id, assigned_engineer_name, support_team, team_size,
                        customer_id, customer_name, request_id, request_no, installation_address,
                        sales_order_id, sales_order_no, sales_employee_id, sales_employee_name,
                        priority, required_installation_date, planned_installation_date,
                        requested_by_id, requested_by_name, contact_number, email_id,
                        remarks, created_by, created_at
                    ) VALUES (
                        @status, @branch_id, @owner_id, @assignment_date, @assignment_num,
                        @assigned_engineer_id, @assigned_engineer_name, @support_team, @team_size,
                        @customer_id, @customer_name, @request_id, @request_no, @installation_address,
                        @sales_order_id, @sales_order_no, @sales_employee_id, @sales_employee_name,
                        @priority, @required_installation_date, @planned_installation_date,
                        @requested_by_id, @requested_by_name, @contact_number, @email_id,
                        @remarks, @created_by, @created_at
                    );
                    SELECT SCOPE_IDENTITY() AS id;
                `);

            return result.recordset[0].id;
        } catch (error) {
            throw new Error(`Error creating installation assignment: ${error.message}`);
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
                        assignment_num, assigned_engineer_id, assigned_engineer_name,
                        support_team, team_size, customer_id, customer_name,
                        request_id, request_no, installation_address,
                        sales_order_id, sales_order_no, sales_employee_id, sales_employee_name,
                        priority, FORMAT(required_installation_date, 'yyyy-MM-dd') as required_installation_date,
                        FORMAT(planned_installation_date, 'yyyy-MM-dd') as planned_installation_date,
                        requested_by_id, requested_by_name, contact_number, email_id,
                        remarks, is_active, is_deleted, created_by, created_at, updated_by, updated_at
                    FROM ${this.tablename} 
                    WHERE is_deleted = 0 OR is_deleted IS NULL
                    ORDER BY id DESC
                `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching installation assignments: ${error.message}`);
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
                        assignment_num, assigned_engineer_id, assigned_engineer_name,
                        support_team, team_size, customer_id, customer_name,
                        request_id, request_no, installation_address,
                        sales_order_id, sales_order_no, sales_employee_id, sales_employee_name,
                        priority, FORMAT(required_installation_date, 'yyyy-MM-dd') as required_installation_date,
                        FORMAT(planned_installation_date, 'yyyy-MM-dd') as planned_installation_date,
                        requested_by_id, requested_by_name, contact_number, email_id,
                        remarks, is_active, is_deleted, created_by, created_at, updated_by, updated_at, cancel_reason
                    FROM ${this.tablename}
                    WHERE id = @id AND (is_deleted = 0 OR is_deleted IS NULL)
                `);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching installation assignment by ID: ${error.message}`);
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
                        assigned_engineer_name, priority, status,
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
                        assigned_engineer_name, priority, status,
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
            throw new Error(`Error fetching installation assignments by customer ID: ${error.message}`);
        }
    }

    static async getByInstallReqId(request_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('request_id', sql.Int, request_id)
                .query(`
                    SELECT 
                        id, assignment_num, assigned_engineer_name,
                        FORMAT(assignment_date, 'yyyy-MM-dd') as assignment_date,
                        priority, status,
                        FORMAT(planned_installation_date, 'yyyy-MM-dd') as planned_installation_date
                    FROM ${this.tablename} 
                    WHERE request_id = @request_id 
                    AND (is_deleted = 0 OR is_deleted IS NULL)
                    ORDER BY id DESC
                `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching installation assignments by request ID: ${error.message}`);
        }
    }

    static async getByEngineerId(engineer_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('engineer_id', sql.Int, engineer_id)
                .query(`
                    SELECT 
                        id, assignment_num, customer_name,
                        FORMAT(assignment_date, 'yyyy-MM-dd') as assignment_date,
                        priority, status,
                        FORMAT(planned_installation_date, 'yyyy-MM-dd') as planned_installation_date,
                        installation_address
                    FROM ${this.tablename} 
                    WHERE assigned_engineer_id = @engineer_id 
                    AND (is_deleted = 0 OR is_deleted IS NULL)
                    AND status IN ('Open', 'Pending', 'Approved', 'In Progress')
                    ORDER BY planned_installation_date ASC
                `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching installation assignments by engineer ID: ${error.message}`);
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
            throw new Error(`Error fetching last installation assignment: ${error.message}`);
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
                .input('assignment_date', sql.Date, data.assignment_date)
                .input('assignment_num', sql.NVarChar, data.assignment_num)
                .input('assigned_engineer_id', sql.Int, data.assigned_engineer_id || null)
                .input('assigned_engineer_name', sql.NVarChar, data.assigned_engineer_name || null)
                .input('support_team', sql.NVarChar, data.support_team || null)
                .input('team_size', sql.Int, data.team_size || 1)
                .input('customer_id', sql.Int, data.customer_id || null)
                .input('customer_name', sql.NVarChar, data.customer_name || null)
                .input('request_id', sql.Int, data.request_id || null)
                .input('request_no', sql.NVarChar, data.request_no || null)
                .input('installation_address', sql.NVarChar, data.installation_address || null)
                .input('sales_order_id', sql.Int, data.sales_order_id || null)
                .input('sales_order_no', sql.NVarChar, data.sales_order_no || null)
                .input('sales_employee_id', sql.Int, data.sales_employee_id || null)
                .input('sales_employee_name', sql.NVarChar, data.sales_employee_name || null)
                .input('priority', sql.NVarChar, data.priority)
                .input('required_installation_date', sql.Date, data.required_installation_date || null)
                .input('planned_installation_date', sql.Date, data.planned_installation_date || null)
                .input('requested_by_id', sql.Int, data.requested_by_id || null)
                .input('requested_by_name', sql.NVarChar, data.requested_by_name || null)
                .input('contact_number', sql.NVarChar, data.contact_number || null)
                .input('email_id', sql.NVarChar, data.email_id || null)
                .input('remarks', sql.Text, data.remarks || null)
                .input('updated_by', sql.Int, data.updated_by)
                .input('updated_at', sql.DateTime, new Date())
                .query(`
                    UPDATE ${this.tablename}
                    SET 
                        status = @status,
                        branch_id = @branch_id,
                        owner_id = @owner_id,
                        assignment_date = @assignment_date,
                        assignment_num = @assignment_num,
                        assigned_engineer_id = @assigned_engineer_id,
                        assigned_engineer_name = @assigned_engineer_name,
                        support_team = @support_team,
                        team_size = @team_size,
                        customer_id = @customer_id,
                        customer_name = @customer_name,
                        request_id = @request_id,
                        request_no = @request_no,
                        installation_address = @installation_address,
                        sales_order_id = @sales_order_id,
                        sales_order_no = @sales_order_no,
                        sales_employee_id = @sales_employee_id,
                        sales_employee_name = @sales_employee_name,
                        priority = @priority,
                        required_installation_date = @required_installation_date,
                        planned_installation_date = @planned_installation_date,
                        requested_by_id = @requested_by_id,
                        requested_by_name = @requested_by_name,
                        contact_number = @contact_number,
                        email_id = @email_id,
                        remarks = @remarks,
                        updated_by = @updated_by,
                        updated_at = @updated_at
                    WHERE id = @id
                `);
        } catch (error) {
            throw new Error(`Error updating installation assignment: ${error.message}`);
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
            throw new Error(`Error updating installation assignment status: ${error.message}`);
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
            throw new Error(`Error deleting installation assignment: ${error.message}`);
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

            // Apply search filter (assignment number)
            if (dataFilter.search && dataFilter.search !== '' && dataFilter.search !== null && dataFilter.search !== undefined) {
                query += ` AND assignment_num = @search`;
                countQuery += ` AND assignment_num = @search`;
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

            // Apply engineer filter
            if (dataFilter.engineer_id) {
                query += ` AND assigned_engineer_id = @engineer_id`;
                countQuery += ` AND assigned_engineer_id = @engineer_id`;
                request.input("engineer_id", sql.Int, dataFilter.engineer_id);
            }

            // Apply request filter
            if (dataFilter.request_id) {
                query += ` AND request_id = @request_id`;
                countQuery += ` AND request_id = @request_id`;
                request.input("request_id", sql.Int, dataFilter.request_id);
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
            console.error('Error searching installation assignments:', error);
            throw new Error(`Error searching installation assignments: ${error.message}`);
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
                        assignment_num, assigned_engineer_id, assigned_engineer_name,
                        support_team, team_size, customer_id, customer_name,
                        request_id, request_no, installation_address,
                        sales_order_id, sales_order_no, sales_employee_id, sales_employee_name,
                        priority, FORMAT(required_installation_date, 'yyyy-MM-dd') as required_installation_date,
                        FORMAT(planned_installation_date, 'yyyy-MM-dd') as planned_installation_date,
                        requested_by_id, requested_by_name, contact_number, email_id,
                        remarks, is_active, is_deleted, created_by, created_at, updated_by, updated_at
                    FROM ${this.tablename} 
                    WHERE assignment_num = @document_no 
                    AND (is_deleted = 0 OR is_deleted IS NULL)
                `);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching installation assignment by document no: ${error.message}`);
        }
    }

    static async getFirstLastNextPrevDocumentNo(document_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('document_id', sql.Int, document_id || null)
                .query(`
                    WITH ranked_assignments AS (
                        SELECT 
                            id,
                            assignment_num as document_no,
                            ROW_NUMBER() OVER (ORDER BY id) AS row_num
                        FROM ${this.tablename} 
                        WHERE (is_deleted = 0 OR is_deleted IS NULL)
                    ),
                    first_assignment AS (
                        SELECT TOP 1 
                            id AS first_id,
                            assignment_num AS first_document_no
                        FROM ${this.tablename}
                        WHERE (is_deleted = 0 OR is_deleted IS NULL)
                        ORDER BY id ASC
                    ),
                    last_assignment AS (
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
                        WHERE document_id = 45 
                        ORDER BY id DESC
                        UNION ALL
                        SELECT TOP 1 
                            CASE
                                WHEN ISNUMERIC(document_no) = 1 
                                    THEN CAST((CAST(document_no AS INT) + 1) AS NVARCHAR)
                                ELSE document_no
                            END AS document_no  
                        FROM ranked_assignments 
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
                        FROM first_assignment first
                        CROSS JOIN last_assignment last
                        CROSS JOIN document_format df
                        LEFT JOIN (
                            SELECT 
                                curr.id,
                                curr.document_no as current_document_no,
                                prev.id AS prev_id,
                                prev.document_no AS previous_document_no,
                                nxt.id AS next_id,
                                nxt.document_no AS next_document_no
                            FROM ranked_assignments curr 
                            LEFT JOIN ranked_assignments prev ON curr.row_num = prev.row_num + 1
                            LEFT JOIN ranked_assignments nxt ON curr.row_num = nxt.row_num - 1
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
            throw new Error(`Error cancelling installation assignment: ${error.message}`);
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
                    WHERE id = @id AND status != 'Completed'
                `);
        } catch (error) {
            throw new Error(`Error closing installation assignment: ${error.message}`);
        }
    }

    static async completeEntry(id, userId, req) {
        try {
            const pool = await getConnection(req);
            const completion_notes = req.body.completion_notes || '';

            await pool.request()
                .input('id', sql.Int, id)
                .input('updated_by', sql.Int, userId)
                .input('completion_notes', sql.NVarChar, completion_notes)
                .input('completion_date', sql.DateTime, new Date())
                .query(`
                    UPDATE ${this.tablename}
                    SET 
                        status = 'Completed',
                        updated_by = @updated_by,
                        updated_at = GETDATE(),
                        completion_date = @completion_date,
                        completion_notes = @completion_notes
                    WHERE id = @id
                `);
        } catch (error) {
            throw new Error(`Error completing installation assignment: ${error.message}`);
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
                        assigned_engineer_name, priority,
                        FORMAT(planned_installation_date, 'yyyy-MM-dd') as planned_installation_date,
                        installation_address
                    FROM ${this.tablename} 
                    WHERE status = @status 
                    AND (is_deleted = 0 OR is_deleted IS NULL)
                    ORDER BY planned_installation_date ASC
                `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching installation assignments by status: ${error.message}`);
        }
    }

    static async getAllOpenDropDown(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`
                    SELECT 
                        id,
                        assignment_num + ' - ' + customer_name as name
                    FROM ${this.tablename} 
                    WHERE status IN ('Open', 'Pending', 'Approved')
                    AND (is_deleted = 0 OR is_deleted IS NULL)
                    ORDER BY id DESC
                `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching open installation assignments: ${error.message}`);
        }
    }
}

module.exports = InstallAssign;