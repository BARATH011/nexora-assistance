const getConnection = require('../server');
const sql = require('mssql');

class ServicePMS {
    static tablename = 'service_pms';

    static async create(data, userId, req, transaction) {
        try {
            const pool = await getConnection(req);
            const request = transaction ? new sql.Request(transaction) : pool.request();

            const result = await request
                .input('pms_no', sql.NVarChar, data.pms_no || null)
                .input('customer_id', sql.Int, data.customer_id || null)
                .input('customer_name', sql.NVarChar, data.customer_name || null)
                .input('pms_date', sql.Date, data.document_date || null)
                .input('branch_location', sql.NVarChar, data.branch_location || null)
                .input('start_date', sql.Date, data.start_date || null)
                .input('end_date', sql.Date, data.end_date || null)
                .input('contact_person', sql.NVarChar, data.contact_person || null)
                .input('mobile_num', sql.NVarChar, data.mobile_num || null)
                .input('email_id', sql.NVarChar, data.email_id || null)
                .input('posting_date', sql.Date, data.posting_date || new Date())
                .input('no_of_visits', sql.Int, data.no_of_visits || null)
                .input('visits_allowed', sql.Int, data.visits_allowed || null)
                .input('status', sql.NVarChar, data.status || 'Open')
                .input('owner_id', sql.Int, data.owner_id || null)
                .input('document_id', sql.Int, data.document_id || null)
                .input('created_by', sql.Int, userId)
                .input('created_at', sql.DateTime, new Date())
                .input('document_name', sql.NVarChar, data.document_name || null)
                .input('invoice_no', sql.NVarChar, data.invoice_no || null)
                .input('invoice_date', sql.Date, data.invoice_date || null)
                .query(`
                    INSERT INTO ${this.tablename} (
                        pms_no, customer_id, customer_name, pms_date,
                        branch_location, start_date, end_date,
                        contact_person, mobile_num, email_id, posting_date,
                        no_of_visits, visits_allowed, status, owner_id,
                        document_id, created_by, created_at,document_name,invoice_no,invoice_date
                    ) VALUES (
                        @pms_no, @customer_id, @customer_name, @pms_date,
                        @branch_location, @start_date, @end_date,
                        @contact_person, @mobile_num, @email_id, @posting_date,
                        @no_of_visits, @visits_allowed, @status, @owner_id,
                        @document_id, @created_by, @created_at,@document_name,@invoice_no,@invoice_date
                    );
                    SELECT SCOPE_IDENTITY() AS id;
                `);

            return result.recordset[0].id;
        } catch (error) {
            throw new Error(`Error creating service PMS: ${error.message}`);
        }
    }

    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`
                    SELECT 
                        id, pms_no, customer_id, customer_name,
                        FORMAT(pms_date, 'yyyy-MM-dd') as pms_date,
                        branch_location,
                        FORMAT(start_date, 'yyyy-MM-dd') as start_date,
                        FORMAT(end_date, 'yyyy-MM-dd') as end_date,
                        contact_person, mobile_num, email_id,
                        FORMAT(posting_date, 'yyyy-MM-dd') as posting_date,
                        no_of_visits, visits_allowed, status, owner_id,
                        document_id,document_name,invoice_no,
                        FORMAT(invoice_date, 'yyyy-MM-dd') as invoice_date,
                        created_by, created_at, updated_by, updated_at
                    FROM ${this.tablename}
                    ORDER BY id DESC
                `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching service PMS: ${error.message}`);
        }
    }

      static async UpdateCount(id, userId, req, transaction = null) {
        try {
            const pool = await getConnection(req);
            const request = transaction ? transaction.request() : pool.request();

            // const result = await request
            //     .input('id', sql.Int, id)
            //     .query(`
            //         UPDATE ${this.tablename} 
            //         SET no_of_visits = no_of_visits + 1 
            //         WHERE id = @id
            //     `);
            // console.log('UpdateCount rows affected:', result.rowsAffected);
            // if (!result.rowsAffected[0]) {
            //     console.warn(`No row updated for id=${id} in ${this.tablename}`);
            // }
            const checkRequest = transaction ? transaction.request() : pool.request();
            const checkResult = await checkRequest
                .input('id', sql.Int, id)
                .query(`
                    SELECT no_of_visits, visits_allowed
                    FROM ${this.tablename}
                    WHERE id = @id
                `);

            if (checkResult.recordset.length > 0) {
                const { no_of_visits, visits_allowed } = checkResult.recordset[0];
                if (visits_allowed > 0 && no_of_visits >= visits_allowed) {
                    await this.updateParentStatus(id, 'Closed', userId, req, transaction);
                    console.log(`Service contract ${id} auto-closed: visits completed (${no_of_visits}/${visits_allowed}).`);
                }
            }

            // return result.rowsAffected[0];
        } catch (error) {
            throw new Error(`Error soft-updating the count service coverage: ${error.message}`);
        }
    }

    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`
                    SELECT 
                        a.id, a.pms_no, a.customer_id, a.customer_name,
                        FORMAT(a.pms_date, 'yyyy-MM-dd') as document_date,
                        a.branch_location,a.document_name,
                        FORMAT(a.start_date, 'yyyy-MM-dd') as start_date,
                        FORMAT(a.end_date, 'yyyy-MM-dd') as end_date,
                        a.contact_person, a.mobile_num, a.email_id,
                        FORMAT(a.posting_date, 'yyyy-MM-dd') as posting_date,
                        a.no_of_visits, a.visits_allowed, a.status, a.cancel_reason, a.owner_id,
                        a.document_id,
                        a.created_by, a.created_at, a.updated_by, a.updated_at,
                        FORMAT(a.invoice_date, 'yyyy-MM-dd') as invoice_date,
                        COALESCE(a.invoice_no, CASE
                        WHEN a.document_name = 'service_invoice' THEN
                            (SELECT si.service_invoice_no
                             FROM service_invoice si
                             WHERE si.id = a.document_id)
                        ELSE
                       (select distinct ir.invoice_no from installation_request ir
inner join installation_completion_items ici on ici.base_id = ir.id
inner join installation_completion ic on ic.id = ici.installation_completion_id
inner join service_pms sp on sp.document_id = ic.id
where ic.id = sp.document_id and sp.id = @id)
END) as invoice_no
                    FROM ${this.tablename} a
                    WHERE a.id = @id
                `);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching service PMS by ID: ${error.message}`);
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
                        id, pms_no, customer_name,
                        FORMAT(pms_date, 'yyyy-MM-dd') as pms_date,
                        status,
                        FORMAT(start_date, 'yyyy-MM-dd') as start_date,
                        FORMAT(end_date, 'yyyy-MM-dd') as end_date
                    FROM ${this.tablename}
                    WHERE status = 'Open'
                    ORDER BY id DESC
                `;
            } else {
                query = `
                    SELECT
                        id, pms_no, customer_name,
                        FORMAT(pms_date, 'yyyy-MM-dd') as pms_date,
                        status,
                        FORMAT(start_date, 'yyyy-MM-dd') as start_date,
                        FORMAT(end_date, 'yyyy-MM-dd') as end_date
                    FROM ${this.tablename}
                    WHERE customer_id = @customer_id
                    ORDER BY id DESC
                `;
                request.input('customer_id', sql.Int, customer_id);
            }

            const result = await request.query(query);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching service PMS by customer ID: ${error.message}`);
        }
    }

    static async getByPmsNo(pms_no, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('pms_no', sql.NVarChar, pms_no)
                .query(`
                    SELECT 
                        id, pms_no, customer_name,
                        FORMAT(pms_date, 'yyyy-MM-dd') as pms_date,
                        status,
                        FORMAT(start_date, 'yyyy-MM-dd') as start_date,
                        FORMAT(end_date, 'yyyy-MM-dd') as end_date
                    FROM ${this.tablename} 
                    WHERE pms_no = @pms_no 
                `);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching service PMS by pms no: ${error.message}`);
        }
    }

    static async getLastItem(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`
                    SELECT TOP 1 pms_no 
                    FROM ${this.tablename} 
                    ORDER BY id DESC
                `);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching last service PMS: ${error.message}`);
        }
    }

    static async update(id, data, userId, req, transaction) {
        try {
            const pool = await getConnection(req);
            const request = transaction ? new sql.Request(transaction) : pool.request();

            await request
                .input('id', sql.Int, id)
                .input('pms_no', sql.NVarChar, data.pms_no || null)
                .input('customer_id', sql.Int, data.customer_id || null)
                .input('customer_name', sql.NVarChar, data.customer_name || null)
                .input('pms_date', sql.Date, data.pms_date || null)
                .input('branch_location', sql.NVarChar, data.branch_location || null)
                .input('start_date', sql.Date, data.start_date || null)
                .input('end_date', sql.Date, data.end_date || null)
                .input('contact_person', sql.NVarChar, data.contact_person || null)
                .input('mobile_num', sql.NVarChar, data.mobile_num || null)
                .input('email_id', sql.NVarChar, data.email_id || null)
                .input('posting_date', sql.Date, data.posting_date || null)
                .input('no_of_visits', sql.Int, data.no_of_visits || null)
                .input('visits_allowed', sql.Int, data.visits_allowed || null)
                .input('status', sql.NVarChar, data.status || null)
                .input('owner_id', sql.Int, data.owner_id || null)
                .input('document_id', sql.Int, data.document_id || null)
                .input('updated_by', sql.Int, userId)
                .input('updated_at', sql.DateTime, new Date())
                .input('document_name', sql.NVarChar, data.document_name || null)
                .input('invoice_no', sql.NVarChar, data.invoice_no || null)
                .input('invoice_date', sql.Date, data.invoice_date || null)
                .query(`
                    UPDATE ${this.tablename}
                    SET
                        pms_no = @pms_no,
                        customer_id = @customer_id,
                        customer_name = @customer_name,
                        pms_date = @pms_date,
                        branch_location = @branch_location,
                        start_date = @start_date,
                        end_date = @end_date,
                        contact_person = @contact_person,
                        mobile_num = @mobile_num,
                        email_id = @email_id,
                        posting_date = @posting_date,
                        no_of_visits = @no_of_visits,
                        visits_allowed = @visits_allowed,
                        status = @status,
                        owner_id = @owner_id,
                        document_id = @document_id,
                        updated_by = @updated_by,
                        updated_at = @updated_at,
                        document_name=@document_name,
                        invoice_no=@invoice_no,
                        invoice_date=@invoice_date
                    WHERE id = @id
                `);
        } catch (error) {
            throw new Error(`Error updating service PMS: ${error.message}`);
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
            throw new Error(`Error updating service PMS status: ${error.message}`);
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
            throw new Error(`Error deleting service PMS: ${error.message}`);
        }
    }

    static async getAllSearch(dataFilter, req) {
        try {
            const pool = await getConnection(req);
            let request = pool.request();

            let query = `
                SELECT * FROM ${this.tablename} 
                WHERE 
                (pms_date BETWEEN @startDate AND @endDate)
            `;
            
            let countQuery = `
                SELECT COUNT(*) AS totalRecords 
                FROM ${this.tablename} 
                WHERE (pms_date BETWEEN @startDate AND @endDate)
            `;

            if (dataFilter.search && dataFilter.search !== '') {
                query += ` AND pms_no = @search`;
                countQuery += ` AND pms_no = @search`;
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

            if (dataFilter.owner_id) {
                query += ` AND owner_id = @owner_id`;
                countQuery += ` AND owner_id = @owner_id`;
                request.input("owner_id", sql.Int, dataFilter.owner_id);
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
            console.error('Error searching service PMS:', error);
            throw new Error(`Error searching service PMS: ${error.message}`);
        }
    }

    static async getSearchDocumentNo(document_no, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('document_no', sql.NVarChar, document_no)
                .query(`
                    SELECT 
                        id, pms_no, customer_id, customer_name,
                        FORMAT(pms_date, 'yyyy-MM-dd') as pms_date,
                        branch_location,
                        FORMAT(start_date, 'yyyy-MM-dd') as start_date,
                        FORMAT(end_date, 'yyyy-MM-dd') as end_date,
                        contact_person, mobile_num, email_id,
                        FORMAT(posting_date, 'yyyy-MM-dd') as posting_date,
                        no_of_visits, visits_allowed, status, owner_id,
                        document_id,
                        created_by, created_at, updated_by, updated_at
                    FROM ${this.tablename} 
                    WHERE pms_no = @document_no 
                `);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching service PMS by document no: ${error.message}`);
        }
    }

    static async getFirstLastNextPrevDocumentNo(document_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('document_id', sql.Int, document_id || null)
                .query(`
                    WITH ranked_pms AS (
                        SELECT 
                            id,
                            pms_no as document_no,
                            ROW_NUMBER() OVER (ORDER BY id) AS row_num
                        FROM ${this.tablename} 
                    ),
                    first_pms AS (
                        SELECT TOP 1 
                            id AS first_id,
                            pms_no AS first_document_no
                        FROM ${this.tablename}
                        ORDER BY id ASC
                    ),
                    last_pms AS (
                        SELECT TOP 1 
                            id AS last_id,
                            pms_no AS last_document_no
                        FROM ${this.tablename}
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
                        WHERE document_id = 48 
                        ORDER BY id DESC
                        UNION ALL
                        SELECT TOP 1 
                            CASE
                                WHEN ISNUMERIC(document_no) = 1 
                                    THEN CAST((CAST(document_no AS INT) + 1) AS NVARCHAR)
                                ELSE document_no
                            END AS document_no  
                        FROM ranked_pms 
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
                        FROM first_pms first
                        CROSS JOIN last_pms last
                        CROSS JOIN document_format df
                        LEFT JOIN (
                            SELECT 
                                curr.id,
                                curr.document_no as current_document_no,
                                prev.id AS prev_id,
                                prev.document_no AS previous_document_no,
                                nxt.id AS next_id,
                                nxt.document_no AS next_document_no
                            FROM ranked_pms curr 
                            LEFT JOIN ranked_pms prev ON curr.row_num = prev.row_num + 1
                            LEFT JOIN ranked_pms nxt ON curr.row_num = nxt.row_num - 1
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
            throw new Error(`Error cancelling service PMS: ${error.message}`);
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
            throw new Error(`Error closing service PMS: ${error.message}`);
        }
    }

    static async renewPMS(id, renewalData, userId, req) {
        try {
            const pool = await getConnection(req);
            
            // Get the original PMS
            const originalPMS = await this.getById(id, req);
            
            // Create new PMS with updated dates
            const newPMSData = {
                ...originalPMS,
                pms_no: renewalData.new_pms_no,
                pms_date: renewalData.new_pms_date || new Date(),
                start_date: renewalData.new_start_date,
                end_date: renewalData.new_end_date,
                status: 'Open',
                no_of_visits: renewalData.no_of_visits || originalPMS.no_of_visits,
                visits_allowed: renewalData.visits_allowed || originalPMS.visits_allowed
            };
            
            // Remove ID and timestamps
            delete newPMSData.id;
            delete newPMSData.created_at;
            delete newPMSData.updated_at;
            
            const newId = await this.create(newPMSData, userId, req, null);
            
            return newId;
        } catch (error) {
            throw new Error(`Error renewing service PMS: ${error.message}`);
        }
    }

    static async closeExpiredPMS(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`
                    UPDATE ${this.tablename}
                    SET status = 'Closed',
                        updated_at = GETDATE()
                 --   WHERE (CAST(end_date AS DATE) = CAST(GETDATE() AS DATE) OR end_date IS NULL)
                    WHERE end_date <= CAST(GETDATE() AS DATE)
                    AND status NOT IN ('Closed', 'Cancelled')
                `);
            return result.rowsAffected[0];
        } catch (error) {
            throw new Error(`Error closing expired service PMS: ${error.message}`);
        }
    }

    // Flip a PMS to 'Pending' 2 days before any not-yet-completed visit's
    // planned_date, and back to 'Open' once that visit is completed
    // (actual_date filled in) and no other visit is currently due. Never
    // touches a PMS that's already 'Closed'/'Cancelled' — once closed, this
    // cycling stops for good, matching every other status-writing path here.
    static async syncVisitDueStatus(req) {
        try {
            const pool = await getConnection(req);

            const pendingResult = await pool.request()
                .query(`
                    UPDATE sp
                    SET sp.status = 'Pending', sp.updated_at = GETDATE()
                    FROM ${this.tablename} sp
                    WHERE sp.status NOT IN ('Pending', 'Closed', 'Cancelled')
                      AND EXISTS (
                        SELECT 1 FROM pms_visit_details pvd
                        WHERE pvd.pms_id = sp.id
                          AND pvd.actual_date IS NULL
                          AND pvd.planned_date IS NOT NULL
                          AND pvd.planned_date <= DATEADD(DAY, 2, CAST(GETDATE() AS DATE))
                      )
                `);

            const openResult = await pool.request()
                .query(`
                    UPDATE sp
                    SET sp.status = 'Open', sp.updated_at = GETDATE()
                    FROM ${this.tablename} sp
                    WHERE sp.status = 'Pending'
                      AND NOT EXISTS (
                        SELECT 1 FROM pms_visit_details pvd
                        WHERE pvd.pms_id = sp.id
                          AND pvd.actual_date IS NULL
                          AND pvd.planned_date IS NOT NULL
                          AND pvd.planned_date <= DATEADD(DAY, 2, CAST(GETDATE() AS DATE))
                      )
                `);

            return {
                flippedToPending: pendingResult.rowsAffected[0],
                flippedToOpen: openResult.rowsAffected[0],
            };
        } catch (error) {
            throw new Error(`Error syncing service PMS visit-due status: ${error.message}`);
        }
    }
    static async getByPmsId (pmsId, req) {
    const pool = await getConnection(req);
    const result = await pool.request()
        .input('pms_id', sql.Int, pmsId)
        .query(`
            SELECT
                id,
                service_call_num,
                service_call_date,
                assigned_engineer_id,
                assigned_engineer_name,
                remarks,
                pms_id,
                created_at
            FROM service_call
            WHERE pms_id = @pms_id
            ORDER BY service_call_date DESC
        `);
    return result.recordset;
};

    // PMS links back to its source document (Installation Completion or Service
    // Invoice) via the generic document_id/document_name pair, not a dedicated FK.
    static async getByDocumentId(documentId, documentName, req) {
        const pool = await getConnection(req);
        const result = await pool.request()
            .input('document_id', sql.Int, documentId)
            .input('document_name', sql.NVarChar, documentName)
            .query(`
                SELECT id, pms_no, status
                FROM ${this.tablename}
                WHERE document_id = @document_id AND document_name = @document_name
            `);
        return result.recordset;
    }
}

module.exports = ServicePMS;