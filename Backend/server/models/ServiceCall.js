const getConnection = require('../server');
const sql = require('mssql');

class ServiceCall {
    static tablename = 'service_call';

    static async create(data, userId, req, transaction) {
        try {
            const pool = await getConnection(req);
            const request = transaction ? new sql.Request(transaction) : pool.request();

            const result = await request
                .input('status', sql.NVarChar, data.status || 'Open')
                .input('branch', sql.NVarChar, data.branch || null)
                .input('owner_id', sql.Int, data.owner_id || null)
                .input('service_call_num', sql.NVarChar, data.service_call_num)
                .input('service_call_date', sql.Date, data.service_call_date || new Date())
                .input('customer_id', sql.Int, data.customer_id || null)
                .input('customer_name', sql.NVarChar, data.customer_name || null)
                .input('branch_location', sql.NVarChar, data.branch_location || null)
                .input('contact_person', sql.NVarChar, data.contact_person || null)
                .input('mobile_num', sql.NVarChar, data.mobile_num || null)
                .input('email_id', sql.NVarChar, data.email_id || null)
                .input('call_type', sql.NVarChar, data.call_type || null)
                .input('priority', sql.NVarChar, data.priority || null)
                .input('call_status', sql.NVarChar, data.call_status || 'Open')
                .input('contract_num', sql.NVarChar, data.contract_num || null)
                .input('contract_type', sql.NVarChar, data.contract_type || null)
                .input('contract_status', sql.NVarChar, data.contract_status || null)
                .input('assigned_engineer_id', sql.Int, data.assigned_engineer_id || null)
                .input('assigned_engineer_name', sql.NVarChar, data.assigned_engineer_name || null)
                .input('team_size', sql.Int, data.team_size || 1)
                .input('support_team', sql.NVarChar, data.support_team || null)
                .input('created_by', sql.Int, userId)
                .input('created_at', sql.DateTime, new Date())
                .input('install_completion_number', sql.NVarChar, data.install_completion_number || null)
                .input('invoice_no', sql.NVarChar, data.invoice_no || null)
                .input('invoice_date', sql.Date, data.invoice_date || null)
                .input('pms_id', sql.Int, data.pms_id || null)
                .input('service_invoice', sql.Int, data.service_invoice || null)
                .query(`
                    INSERT INTO ${this.tablename} (
                        status, branch, owner_id, service_call_num, service_call_date,
                        customer_id, customer_name, branch_location,
                        contact_person, mobile_num, email_id,
                        call_type, priority, call_status,
                        contract_num, contract_type, contract_status,
                        assigned_engineer_id, assigned_engineer_name,
                        team_size, support_team,
                        created_by, created_at,install_completion_number,invoice_no,invoice_date,pms_id,service_invoice
                    ) VALUES (
                        @status, @branch, @owner_id, @service_call_num, @service_call_date,
                        @customer_id, @customer_name, @branch_location,
                        @contact_person, @mobile_num, @email_id,
                        @call_type, @priority, @call_status,
                        @contract_num, @contract_type, @contract_status,
                        @assigned_engineer_id, @assigned_engineer_name,
                        @team_size, @support_team,
                        @created_by, @created_at,@install_completion_number,@invoice_no,@invoice_date,@pms_id,
                        @service_invoice
                    );
                    SELECT SCOPE_IDENTITY() AS id;
                `);

            return result.recordset[0].id;
        } catch (error) {
            throw new Error(`Error creating service call: ${error.message}`);
        }
    }

    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`
                    SELECT 
                        id, status, branch, owner_id,
                        service_call_num,
                        FORMAT(service_call_date, 'yyyy-MM-dd') as service_call_date,
                        customer_id, customer_name, branch_location,
                        contact_person, mobile_num, email_id,
                        call_type, priority, call_status,
                        contract_num, contract_type, contract_status,
                        assigned_engineer_id, assigned_engineer_name,
                        team_size, support_team,
                        is_active, is_deleted,
                        created_by, created_at, updated_by, updated_at,install_completion_number,invoice_no,
                        FORMAT(invoice_date, 'yyyy-MM-dd') as invoice_date,
                        journal_id,pms_id,service_invoice,spare_delivery_status
                    FROM ${this.tablename}
                    WHERE is_deleted = 0 OR is_deleted IS NULL
                    ORDER BY id DESC
                `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching service calls: ${error.message}`);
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
                        service_call_num,
                        FORMAT(service_call_date, 'yyyy-MM-dd') as service_call_date,
                        customer_id, customer_name, branch_location,
                        contact_person, mobile_num, email_id,
                        call_type, priority, call_status,
                        contract_num, contract_type, contract_status,
                        assigned_engineer_id, assigned_engineer_name,
                        team_size, support_team,
                        is_active, is_deleted,
                        created_by, created_at, updated_by, updated_at,install_completion_number,
                        journal_id,(select journal_no from journal_entry where id =journal_id) as journal_no,
                        invoice_no, FORMAT(invoice_date, 'yyyy-MM-dd') as invoice_date, pms_id,
                        (select pms_no from service_pms where id=pms_id) as pms_no,service_invoice,
                        spare_delivery_status, cancel_reason
                    FROM ${this.tablename}
                    WHERE id = @id AND (is_deleted = 0 OR is_deleted IS NULL)
                `);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching service call by ID: ${error.message}`);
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
                        id, service_call_num, customer_name,
                        FORMAT(service_call_date, 'yyyy-MM-dd') as service_call_date,
                        call_type, priority, call_status,
                        assigned_engineer_name,branch_location,spare_delivery_status
                    FROM ${this.tablename}
                    WHERE (is_deleted = 0 OR is_deleted IS NULL)
                    ORDER BY id DESC
                `;
            } else {
                query = `
                    SELECT
                        id, service_call_num, customer_name,
                        FORMAT(service_call_date, 'yyyy-MM-dd') as service_call_date,
                        call_type, priority, call_status,
                        assigned_engineer_name,branch_location,spare_delivery_status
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
            throw new Error(`Error fetching service calls by customer ID: ${error.message}`);
        }
    }

      static async getByCustomerIdforService(customer_id, req) {
        try {
            const pool = await getConnection(req);
            let query;
            let request = pool.request();

            // A call that already has a Service Invoice raised against it (linked
            // via service_invoice.contract_id) has nothing left to copy — exclude it.
            const notAlreadyInvoiced = `
                AND NOT EXISTS (
                    SELECT 1 FROM service_invoice si WHERE si.contract_id = ${this.tablename}.id
                )`;

            if (customer_id === 'All') {
                query = `
                    SELECT
                        id, service_call_num, customer_name,
                        FORMAT(service_call_date, 'yyyy-MM-dd') as service_call_date,
                        call_type, priority, call_status,
                        assigned_engineer_name,branch_location
                    FROM ${this.tablename}
                    WHERE (is_deleted = 0 OR is_deleted IS NULL) AND (service_invoice <> 1 OR service_invoice IS NULL)
                    ${notAlreadyInvoiced}
                    ORDER BY id DESC
                `;
            } else {
                query = `
                    SELECT
                        id, service_call_num, customer_name,
                        FORMAT(service_call_date, 'yyyy-MM-dd') as service_call_date,
                        call_type, priority, call_status,
                        assigned_engineer_name,branch_location
                    FROM ${this.tablename}
                    WHERE customer_id = @customer_id
                    AND (is_deleted = 0 OR is_deleted IS NULL)  AND (service_invoice = 1 OR service_invoice IS NULL)
                    ${notAlreadyInvoiced}
                    ORDER BY id DESC
                `;
                request.input('customer_id', sql.Int, customer_id);
            }

            const result = await request.query(query);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching service calls by customer ID: ${error.message}`);
        }
    }

    static async getByEngineerId(engineer_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('engineer_id', sql.Int, engineer_id)
                .query(`
                    SELECT 
                        id, service_call_num, customer_name,
                        FORMAT(service_call_date, 'yyyy-MM-dd') as service_call_date,
                        call_type, priority, call_status,
                        branch_location, contact_person, mobile_num
                    FROM ${this.tablename} 
                    WHERE assigned_engineer_id = @engineer_id 
                    AND (is_deleted = 0 OR is_deleted IS NULL)
                    AND call_status IN ('Assigned', 'In Progress')
                    ORDER BY service_call_date DESC
                `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching service calls by engineer ID: ${error.message}`);
        }
    }

    static async getByContractNo(contract_num, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('contract_num', sql.NVarChar, contract_num)
                .query(`
                    SELECT 
                        id, service_call_num, customer_name,
                        FORMAT(service_call_date, 'yyyy-MM-dd') as service_call_date,
                        call_type, priority, call_status,
                        assigned_engineer_name
                    FROM ${this.tablename} 
                    WHERE contract_num = @contract_num 
                    AND (is_deleted = 0 OR is_deleted IS NULL)
                    ORDER BY service_call_date DESC
                `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching service calls by contract number: ${error.message}`);
        }
    }

    static async getByStatus(status, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('status', sql.NVarChar, status)
                .query(`
                    SELECT 
                        id, service_call_num, customer_name,
                        FORMAT(service_call_date, 'yyyy-MM-dd') as service_call_date,
                        call_type, priority,
                        assigned_engineer_name
                    FROM ${this.tablename} 
                    WHERE call_status = @status 
                    AND (is_deleted = 0 OR is_deleted IS NULL)
                    ORDER BY service_call_date DESC
                `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching service calls by status: ${error.message}`);
        }
    }

    static async getLastItem(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`
                    SELECT TOP 1 service_call_num 
                    FROM ${this.tablename} 
                    WHERE (is_deleted = 0 OR is_deleted IS NULL)
                    ORDER BY id DESC
                `);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching last service call: ${error.message}`);
        }
    }

    static async update(id, data, userId, req, transaction) {
        try {
            const pool = await getConnection(req);
            const request = transaction ? new sql.Request(transaction) : pool.request();

            await request
                .input('id', sql.Int, id)
                .input('status', sql.NVarChar, data.status)
                .input('branch', sql.NVarChar, data.branch || null)
                .input('owner_id', sql.Int, data.owner_id || null)
                .input('service_call_num', sql.NVarChar, data.service_call_num)
                .input('service_call_date', sql.Date, data.service_call_date)
                .input('customer_id', sql.Int, data.customer_id)
                .input('customer_name', sql.NVarChar, data.customer_name)
                .input('branch_location', sql.NVarChar, data.branch_location)
                .input('contact_person', sql.NVarChar, data.contact_person)
                .input('mobile_num', sql.NVarChar, data.mobile_num)
                .input('email_id', sql.NVarChar, data.email_id)
                .input('call_type', sql.NVarChar, data.call_type)
                .input('priority', sql.NVarChar, data.priority)
                .input('call_status', sql.NVarChar, data.call_status)
                .input('contract_num', sql.NVarChar, data.contract_num)
                .input('contract_type', sql.NVarChar, data.contract_type)
                .input('contract_status', sql.NVarChar, data.contract_status)
                .input('assigned_engineer_id', sql.Int, data.assigned_engineer_id)
                .input('assigned_engineer_name', sql.NVarChar, data.assigned_engineer_name)
                .input('team_size', sql.Int, data.team_size)
                .input('support_team', sql.NVarChar, data.support_team)
                .input('updated_by', sql.Int, userId)
                .input('updated_at', sql.DateTime, new Date())
                .input('install_completion_number', sql.NVarChar, data.install_completion_number)
                .input('invoice_no', sql.NVarChar, data.invoice_no)
                .input('invoice_date', sql.Date, data.invoice_date || null)
                .input('pms_id', sql.Int, data.pms_id || null)
                .input('service_invoice', sql.Int, data.service_invoice || null)
                .query(`
                    UPDATE ${this.tablename}
                    SET 
                        status = @status,
                        branch = @branch,
                        owner_id = @owner_id,
                        service_call_num = @service_call_num,
                        service_call_date = @service_call_date,
                        customer_id = @customer_id,
                        customer_name = @customer_name,
                        branch_location = @branch_location,
                        contact_person = @contact_person,
                        mobile_num = @mobile_num,
                        email_id = @email_id,
                        call_type = @call_type,
                        priority = @priority,
                        call_status = @call_status,
                        contract_num = @contract_num,
                        contract_type = @contract_type,
                        contract_status = @contract_status,
                        assigned_engineer_id = @assigned_engineer_id,
                        assigned_engineer_name = @assigned_engineer_name,
                        team_size = @team_size,
                        support_team = @support_team,
                        updated_by = @updated_by,
                        updated_at = @updated_at,
                        install_completion_number=@install_completion_number,
                        invoice_no=@invoice_no,
                        invoice_date=@invoice_date,
                        pms_id=@pms_id,
                        service_invoice=@service_invoice
                    WHERE id = @id
                `);
        } catch (error) {
            throw new Error(`Error updating service call: ${error.message}`);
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
            throw new Error(`Error updating service call status: ${error.message}`);
        }
    }

    // Tracks spare fulfillment separately from the call's own status/call_status,
    // which other flows (e.g. the Spare Items modal) already drive.
    static async updateSpareDeliveryStatus(id, spare_delivery_status, userId, req, transaction) {
        try {
            const pool = await getConnection(req);
            const request = transaction ? new sql.Request(transaction) : pool.request();

            await request
                .input('id', sql.Int, id)
                .input('spare_delivery_status', sql.NVarChar, spare_delivery_status)
                .input('updated_by', sql.Int, userId)
                .input('updated_at', sql.DateTime, new Date())
                .query(`
                    UPDATE ${this.tablename}
                    SET
                        spare_delivery_status = @spare_delivery_status,
                        updated_by = @updated_by,
                        updated_at = @updated_at
                    WHERE id = @id
                `);
        } catch (error) {
            throw new Error(`Error updating service call spare delivery status: ${error.message}`);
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
            throw new Error(`Error deleting service call: ${error.message}`);
        }
    }

    static async getAllSearch(dataFilter, req) {
        try {
            const pool = await getConnection(req);
            let request = pool.request();

            let query = `
                SELECT * FROM ${this.tablename} 
                WHERE (is_deleted = 0 OR is_deleted IS NULL)
                AND (service_call_date BETWEEN @startDate AND @endDate)
            `;

            let countQuery = `
                SELECT COUNT(*) AS totalRecords 
                FROM ${this.tablename} 
                WHERE (is_deleted = 0 OR is_deleted IS NULL)
                AND (service_call_date BETWEEN @startDate AND @endDate)
            `;

            if (dataFilter.search && dataFilter.search !== '') {
                query += ` AND service_call_num = @search`;
                countQuery += ` AND service_call_num = @search`;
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

            if (dataFilter.engineer_id) {
                query += ` AND assigned_engineer_id = @engineer_id`;
                countQuery += ` AND assigned_engineer_id = @engineer_id`;
                request.input("engineer_id", sql.Int, dataFilter.engineer_id);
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
            console.error('Error searching service calls:', error);
            throw new Error(`Error searching service calls: ${error.message}`);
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
                        service_call_num,
                        FORMAT(service_call_date, 'yyyy-MM-dd') as service_call_date,
                        customer_id, customer_name, branch_location,
                        contact_person, mobile_num, email_id,
                        call_type, priority, call_status,
                        contract_num, contract_type, contract_status,
                        assigned_engineer_id, assigned_engineer_name,
                        team_size, support_team,
                        is_active, is_deleted,
                        created_by, created_at, updated_by, updated_at,install_completion_number
                    FROM ${this.tablename} 
                    WHERE service_call_num = @document_no 
                    AND (is_deleted = 0 OR is_deleted IS NULL)
                `);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching service call by document no: ${error.message}`);
        }
    }

    static async getFirstLastNextPrevDocumentNo(document_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('document_id', sql.Int, document_id || null)
                .query(`
                    WITH ranked_calls AS (
                        SELECT 
                            id,
                            service_call_num as document_no,
                            ROW_NUMBER() OVER (ORDER BY id) AS row_num
                        FROM ${this.tablename} 
                        WHERE (is_deleted = 0 OR is_deleted IS NULL)
                    ),
                    first_call AS (
                        SELECT TOP 1 
                            id AS first_id,
                            service_call_num AS first_document_no
                        FROM ${this.tablename}
                        WHERE (is_deleted = 0 OR is_deleted IS NULL)
                        ORDER BY id ASC
                    ),
                    last_call AS (
                        SELECT TOP 1 
                            id AS last_id,
                            service_call_num AS last_document_no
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
                        WHERE document_id = 49 
                        ORDER BY id DESC
                        UNION ALL
                        SELECT TOP 1 
                            CASE
                                WHEN ISNUMERIC(document_no) = 1 
                                    THEN CAST((CAST(document_no AS INT) + 1) AS NVARCHAR)
                                ELSE document_no
                            END AS document_no  
                        FROM ranked_calls 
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
                        FROM first_call first
                        CROSS JOIN last_call last
                        CROSS JOIN document_format df
                        LEFT JOIN (
                            SELECT 
                                curr.id,
                                curr.document_no as current_document_no,
                                prev.id AS prev_id,
                                prev.document_no AS previous_document_no,
                                nxt.id AS next_id,
                                nxt.document_no AS next_document_no
                            FROM ranked_calls curr 
                            LEFT JOIN ranked_calls prev ON curr.row_num = prev.row_num + 1
                            LEFT JOIN ranked_calls nxt ON curr.row_num = nxt.row_num - 1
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

    static async cancelEntry(id, userId, req, transaction = null) {
        try {
            const pool = await getConnection(req);
            const request = transaction ? new sql.Request(transaction) : pool.request();
            const comment = req.body.comment || '';

            await request
                .input('id', sql.Int, id)
                .input('updated_by', sql.Int, userId)
                .input('cancel_reason', sql.NVarChar(sql.MAX), comment)
                .query(`
                    UPDATE ${this.tablename}
                    SET
                        call_status = 'Cancelled',
                        cancel_reason = @cancel_reason,
                        updated_by = @updated_by,
                        updated_at = GETDATE()
                    WHERE id = @id
                `);
        } catch (error) {
            throw new Error(`Error cancelling service call: ${error.message}`);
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
                        call_status = 'Closed',
                        updated_by = @updated_by,
                        updated_at = GETDATE()
                    WHERE id = @id
                `);
        } catch (error) {
            throw new Error(`Error closing service call: ${error.message}`);
        }
    }

    static async getServiceCallJournalId(serviceCallId, req, transaction) {
        const request = transaction ? new sql.Request(transaction) : new sql.Request();
        const result = await request
            .input('sc_id', sql.Int, serviceCallId)
            .query(`SELECT journal_id FROM service_call WHERE id = @sc_id`);
        return result.recordset[0]?.journal_id || null;
    };

    static async completeServiceCall(id, completionData, userId, req) {
        try {
            const pool = await getConnection(req);

            await pool.request()
                .input('id', sql.Int, id)
                .input('completion_notes', sql.NVarChar, completionData.completion_notes || null)
                .input('completion_date', sql.DateTime, new Date())
                .input('updated_by', sql.Int, userId)
                .input('updated_at', sql.DateTime, new Date())
                .query(`
                    UPDATE ${this.tablename}
                    SET 
                        call_status = 'Completed',
                        completion_date = @completion_date,
                        completion_notes = @completion_notes,
                        updated_by = @updated_by,
                        updated_at = @updated_at
                    WHERE id = @id
                `);
        } catch (error) {
            throw new Error(`Error completing service call: ${error.message}`);
        }
    }

    static async assignEngineer(id, assignData, userId, req) {
        try {
            const pool = await getConnection(req);

            await pool.request()
                .input('id', sql.Int, id)
                .input('assigned_engineer_id', sql.Int, assignData.assigned_engineer_id)
                .input('assigned_engineer_name', sql.NVarChar, assignData.assigned_engineer_name)
                .input('team_size', sql.Int, assignData.team_size || 1)
                .input('support_team', sql.NVarChar, assignData.support_team || null)
                .input('updated_by', sql.Int, userId)
                .input('updated_at', sql.DateTime, new Date())
                .query(`
                    UPDATE ${this.tablename}
                    SET 
                        assigned_engineer_id = @assigned_engineer_id,
                        assigned_engineer_name = @assigned_engineer_name,
                        team_size = @team_size,
                        support_team = @support_team,
                        call_status = 'Assigned',
                        updated_by = @updated_by,
                        updated_at = @updated_at
                    WHERE id = @id
                `);
        } catch (error) {
            throw new Error(`Error assigning engineer: ${error.message}`);
        }
    }

    static async reassignEngineer(id, reassignData, userId, req) {
        try {
            const pool = await getConnection(req);

            await pool.request()
                .input('id', sql.Int, id)
                .input('assigned_engineer_id', sql.Int, reassignData.assigned_engineer_id)
                .input('assigned_engineer_name', sql.NVarChar, reassignData.assigned_engineer_name)
                .input('team_size', sql.Int, reassignData.team_size || 1)
                .input('support_team', sql.NVarChar, reassignData.support_team || null)
                .input('reassignment_reason', sql.NVarChar, reassignData.reassignment_reason || null)
                .input('updated_by', sql.Int, userId)
                .input('updated_at', sql.DateTime, new Date())
                .query(`
                    UPDATE ${this.tablename}
                    SET 
                        assigned_engineer_id = @assigned_engineer_id,
                        assigned_engineer_name = @assigned_engineer_name,
                        team_size = @team_size,
                        support_team = @support_team,
                        reassignment_reason = @reassignment_reason,
                        updated_by = @updated_by,
                        updated_at = @updated_at
                    WHERE id = @id
                `);
        } catch (error) {
            throw new Error(`Error reassigning engineer: ${error.message}`);
        }
    }

    static async updateParentStatusByCallNum(service_call_num, status, userId, req, transaction) {
        try {
            const pool = await getConnection(req);
            const request = transaction ? new sql.Request(transaction) : pool.request();

            await request
                .input('service_call_num', sql.NVarChar, service_call_num)
                .input('status', sql.NVarChar, status)
                .input('updated_by', sql.Int, userId)
                .input('updated_at', sql.DateTime, new Date())
                .query(`
                UPDATE ${this.tablename}
                SET 
                    status = @status,
                    updated_by = @updated_by,
                    updated_at = @updated_at
                WHERE service_call_num = @service_call_num
            `);
        } catch (error) {
            throw new Error(`Error updating service call status: ${error.message}`);
        }
    }
    static async getAllCompletedDropDown(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`
                SELECT 
                    service_call_num + ' - ' + customer_name as name,
                    service_call_num as id
                FROM ${this.tablename} 
                WHERE call_status IN ('Completed', 'Closed')
                AND (is_deleted = 0 OR is_deleted IS NULL)
                ORDER BY id DESC
            `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching completed service calls: ${error.message}`);
        }
    }

    static async updateJournalId(id, journal_id, userId, req, transaction) {
        try {
            const pool = await getConnection(req);
            let request = transaction ? new sql.Request(transaction) : pool.request();
            await request
                .input('id', sql.Int, id)
                .input('journal_id', sql.Int, journal_id)
                .input('updated_by', sql.Int, userId)

                .query(`UPDATE ${this.tablename} SET
          journal_id = @journal_id,  
         updated_by = @updated_by
       WHERE id = @id`);

        } catch (error) {
            throw new Error(`Error updating ${this.tablename}: ${error.message}`);
        }
    }

    // Service Call only links back to its originating Installation Completion by
    // document number text (install_completion_number = completion_num) — there's
    // no FK id column for this relationship.
    static async getByInstallCompletionNum(completionNum, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('completion_num', sql.NVarChar, completionNum)
                .query(`
                    SELECT id, service_call_num, call_status
                    FROM ${this.tablename}
                    WHERE install_completion_number = @completion_num
                `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching service calls by installation completion number: ${error.message}`);
        }
    }
}

module.exports = ServiceCall;