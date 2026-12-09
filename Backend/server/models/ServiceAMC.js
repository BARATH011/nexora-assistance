const getConnection = require('../server');
const sql = require('mssql');

class ServiceAMC {
    static tablename = 'service_amc';

    static async create(data, userId, req, transaction) {
        try {
            const pool = await getConnection(req);
            const request = transaction ? new sql.Request(transaction) : pool.request();

            const result = await request
                .input('amc_no', sql.NVarChar, data.amc_no || null)
                .input('customer_id', sql.Int, data.customer_id || null)
                .input('customer_name', sql.NVarChar, data.customer_name || null)
                .input('amc_date', sql.Date, data.document_date || null)
                .input('branch_location', sql.NVarChar, data.branch_location || null)
                .input('start_date', sql.Date, data.start_date || null)
                .input('end_date', sql.Date, data.end_date || null)
                .input('contact_person', sql.NVarChar, data.contact_person || null)
                .input('mobile_num', sql.NVarChar, data.mobile_num || null)
                .input('email_id', sql.NVarChar, data.email_id || null)
                .input('posting_date', sql.Date, data.posting_date || new Date())
                .input('no_of_visits', sql.Int, data.no_of_visits || null)
                .input('visits_allowed', sql.Int, data.visits_allowed || null)
                .input('no_of_installments', sql.Int, data.no_of_installments || null)
                .input('status', sql.NVarChar, data.status || 'Open')
                .input('owner_id', sql.Int, data.owner_id || null)
                .input('installation_completion_id', sql.Int, data.installation_completion_id || null)
                .input('created_by', sql.Int, userId)
                .input('created_at', sql.DateTime, new Date())
                .input('motor_warranty', sql.Int, data.motor_warranty || null)
                .input('other_parts_warranty', sql.Int, data.other_parts_warranty || null)
                .input('consumable_warranty', sql.Int, data.consumable_warranty || null)
                .input('remarks', sql.NVarChar, data.remarks || null)
                .input('tax_amount', sql.Decimal, data.tax_amount || null)
                .input('tax_rate_id', sql.Int, data.tax_rate_id || null)
                .input('total_contract_amount', sql.Decimal, data.total_contract_amount || null)
                .input('journal_id', sql.Int, data.journal_id || null)
                .input('invoice_no', sql.NVarChar, data.invoice_no || null)
                .input('invoice_date', sql.Date, data.invoice_date || null)
                .input('contract_value', sql.Decimal, data.contract_value || null)
                .input('source_pms_id', sql.Int, data.source_pms_id || null)
                .query(`
                    INSERT INTO ${this.tablename} (
                        amc_no, customer_id, customer_name, amc_date,
                        branch_location, start_date, end_date,
                        contact_person, mobile_num, email_id, posting_date,
                        no_of_visits, visits_allowed, no_of_installments, status, owner_id,
                        installation_completion_id, created_by, created_at,
                        motor_warranty,other_parts_warranty,consumable_warranty,
                        remarks,tax_amount,tax_rate_id,total_contract_amount,
                        invoice_no,invoice_date,contract_value,source_pms_id
                    ) VALUES (
                        @amc_no, @customer_id, @customer_name, @amc_date,
                        @branch_location, @start_date, @end_date,
                        @contact_person, @mobile_num, @email_id, @posting_date,
                        @no_of_visits, @visits_allowed, @no_of_installments, @status, @owner_id,
                        @installation_completion_id, @created_by, @created_at,
                        @motor_warranty,@other_parts_warranty,@consumable_warranty,
                        @remarks,@tax_amount,@tax_rate_id,@total_contract_amount,
                        @invoice_no,@invoice_date,@contract_value,@source_pms_id
                    );
                    SELECT SCOPE_IDENTITY() AS id;
                `);

            return result.recordset[0].id;
        } catch (error) {
            // error.message was coming back empty; log the full error (code,
            // originalError, precedingErrors) so the real cause is visible.
            console.error('ServiceAMC.create raw error:', error);
            console.error('ServiceAMC.create originalError:', error.originalError);
            console.error('ServiceAMC.create precedingErrors:', error.precedingErrors);
            const detail = error.originalError?.message || error.message || JSON.stringify(error);
            throw new Error(`Error creating service AMC: ${detail}`);
        }
    }

    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`
                    SELECT 
                        id, amc_no, customer_id, customer_name,
                        FORMAT(amc_date, 'yyyy-MM-dd') as amc_date,
                        branch_location,
                        FORMAT(start_date, 'yyyy-MM-dd') as start_date,
                        FORMAT(end_date, 'yyyy-MM-dd') as end_date,
                        contact_person, mobile_num, email_id,
                        FORMAT(posting_date, 'yyyy-MM-dd') as posting_date,
                        no_of_visits, visits_allowed, status, owner_id,
                        installation_completion_id,
                        created_by, created_at, updated_by, updated_at,
                        motor_warranty,other_parts_warranty,consumable_warranty,
                        remarks,tax_amount,tax_rate_id,total_contract_amount,journal_id,
                        invoice_no, FORMAT(invoice_date, 'yyyy-MM-dd') as invoice_date,contract_value
                    FROM ${this.tablename}
                    ORDER BY id DESC
                `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching service AMC: ${error.message}`);
        }
    }

    static async UpdateCount(id, userId, req, transaction = null) {
        try {
            const pool = await getConnection(req);
            const request = transaction ? transaction.request() : pool.request();

            const result = await request
                .input('id', sql.Int, id)
                .query(`
                    UPDATE ${this.tablename} 
                    SET no_of_visits = no_of_visits + 1 
                    WHERE id = @id
                `);
            console.log('UpdateCount rows affected:', result.rowsAffected);
            if (!result.rowsAffected[0]) {
                console.warn(`No row updated for id=${id} in ${this.tablename}`);
            }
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

            return result.rowsAffected[0];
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
                        id, amc_no, customer_id, customer_name,
                        FORMAT(amc_date, 'yyyy-MM-dd') as document_date,
                        branch_location,
                        FORMAT(start_date, 'yyyy-MM-dd') as start_date,
                        FORMAT(end_date, 'yyyy-MM-dd') as end_date,
                        contact_person, mobile_num, email_id,
                        FORMAT(posting_date, 'yyyy-MM-dd') as posting_date,
                        no_of_visits, visits_allowed, no_of_installments, status, owner_id,
                        installation_completion_id,
                        created_by, created_at, updated_by, updated_at,
                        motor_warranty,other_parts_warranty,consumable_warranty,
                                                (select distinct i.invoice_date from sales_invoice i
                                          inner join installation_request_items iri on iri.base_id=i.id
                                          inner join installation_request ir on ir.id=iri.install_req_id
inner join installation_completion_items ici on ici.base_id = ir.id
inner join installation_completion ic on ic.id = ici.installation_completion_id
where ic.id=sa.installation_completion_id) as invoice_date,
                        (select distinct ir.invoice_no from installation_request ir
inner join installation_completion_items ici on ici.base_id = ir.id
inner join installation_completion ic on ic.id = ici.installation_completion_id
where ic.id=sa.installation_completion_id) as invoice_no,
remarks,tax_amount,tax_rate_id,total_contract_amount,contract_value,journal_id,source_pms_id,cancel_reason
                    FROM ${this.tablename} sa
                    WHERE id = @id
                `);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching service amc by ID: ${error.message}`);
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
                        id, amc_no, customer_name,
                        FORMAT(amc_date, 'yyyy-MM-dd') as amc_date,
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
                        id, amc_no, customer_name,
                        FORMAT(amc_date, 'yyyy-MM-dd') as amc_date,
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
            throw new Error(`Error fetching service amc by customer ID: ${error.message}`);
        }
    }

    static async updateJournalId(id, journal_id, userId, req, transaction) {
        try {
            const pool = await getConnection(req);
            const request = transaction ? new sql.Request(transaction) : pool.request();
            await request
                .input('id', sql.Int, id)
                .input('journal_id', sql.Int, journal_id)
                .input('updated_by', sql.Int, userId)
                .query(`UPDATE ${this.tablename}
              SET journal_id = @journal_id, updated_by = @updated_by
              WHERE id = @id`);
        } catch (error) {
            throw new Error(`Error updating ${this.tablename}: ${error.message}`);
        }
    }

    static async getJournalId(id, req, transaction = null) {
        const pool = await getConnection(req);
        const request = transaction ? new sql.Request(transaction) : pool.request();
        const result = await request
            .input('id', sql.Int, id)
            .query(`SELECT journal_id FROM ${this.tablename} WHERE id = @id`);
        return result.recordset[0]?.journal_id || null;
    }

    static async getByamcNo(amc_no, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('amc_no', sql.NVarChar, amc_no)
                .query(`
                    SELECT 
                        id, amc_no, customer_name,
                        FORMAT(amc_date, 'yyyy-MM-dd') as amc_date,
                        status,
                        FORMAT(start_date, 'yyyy-MM-dd') as start_date,
                        FORMAT(end_date, 'yyyy-MM-dd') as end_date
                    FROM ${this.tablename} 
                    WHERE amc_no = @amc_no 
                `);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching service amc by amc no: ${error.message}`);
        }
    }

    static async getLastItem(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`
                    SELECT TOP 1 amc_no 
                    FROM ${this.tablename} 
                    ORDER BY id DESC
                `);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching last service amc: ${error.message}`);
        }
    }

    static async update(id, data, userId, req, transaction) {
        try {
            const pool = await getConnection(req);
            const request = transaction ? new sql.Request(transaction) : pool.request();

            await request
                .input('id', sql.Int, id)
                .input('amc_no', sql.NVarChar, data.amc_no || null)
                .input('customer_id', sql.Int, data.customer_id || null)
                .input('customer_name', sql.NVarChar, data.customer_name || null)
                .input('amc_date', sql.Date, data.document_date || data.amc_date || null)
                .input('branch_location', sql.NVarChar, data.branch_location || null)
                .input('start_date', sql.Date, data.start_date || null)
                .input('end_date', sql.Date, data.end_date || null)
                .input('contact_person', sql.NVarChar, data.contact_person || null)
                .input('mobile_num', sql.NVarChar, data.mobile_num || null)
                .input('email_id', sql.NVarChar, data.email_id || null)
                .input('posting_date', sql.Date, data.posting_date || null)
                .input('no_of_visits', sql.Int, data.no_of_visits || null)
                .input('visits_allowed', sql.Int, data.visits_allowed || null)
                .input('no_of_installments', sql.Int, data.no_of_installments || null)
                .input('status', sql.NVarChar, data.status || null)
                .input('owner_id', sql.Int, data.owner_id || null)
                .input('installation_completion_id', sql.Int, data.installation_completion_id || null)
                .input('updated_by', sql.Int, userId)
                .input('updated_at', sql.DateTime, new Date())
                .input('motor_warranty', sql.Int, data.motor_warranty || null)
                .input('other_parts_warranty', sql.Int, data.other_parts_warranty || null)
                .input('consumable_warranty', sql.Int, data.consumable_warranty || null)
                .input('remarks', sql.NVarChar, data.remarks || null)
                .input('tax_amount', sql.Decimal, data.tax_amount || null)
                .input('tax_rate_id', sql.Int, data.tax_rate_id || null)
                .input('total_contract_amount', sql.Decimal, data.total_contract_amount || null)
                .input('journal_id', sql.Int, data.journal_id || null)
                .input('invoice_no', sql.NVarChar, data.invoice_no || null)
                .input('invoice_date', sql.Date, data.invoice_date || null)
                .input('contract_value', sql.Decimal, data.contract_value || null)
                .input('source_pms_id', sql.Int, data.source_pms_id || null)
                .query(`
                    UPDATE ${this.tablename}
                    SET
                        amc_no = @amc_no,
                        customer_id = @customer_id,
                        customer_name = @customer_name,
                        amc_date = @amc_date,
                        branch_location = @branch_location,
                        start_date = @start_date,
                        end_date = @end_date,
                        contact_person = @contact_person,
                        mobile_num = @mobile_num,
                        email_id = @email_id,
                        posting_date = @posting_date,
                        no_of_visits = @no_of_visits,
                        visits_allowed = @visits_allowed,
                        no_of_installments = @no_of_installments,
                        status = @status,
                        owner_id = @owner_id,
                        installation_completion_id = @installation_completion_id,
                        updated_by = @updated_by,
                        updated_at = @updated_at,
                        motor_warranty=@motor_warranty,
                        other_parts_warranty=@other_parts_warranty,
                        consumable_warranty=@consumable_warranty,
                        remarks = @remarks,
                        tax_amount = @tax_amount,
                        tax_rate_id = @tax_rate_id,
                        total_contract_amount = @total_contract_amount,
                        journal_id =@journal_id,
                        contract_value = @contract_value,
                        invoice_no = @invoice_no,
                        invoice_date = @invoice_date,
                        source_pms_id = @source_pms_id
                    WHERE id = @id
                `);
        } catch (error) {
            throw new Error(`Error updating service amc: ${error.message}`);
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
            throw new Error(`Error updating service amc status: ${error.message}`);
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
            throw new Error(`Error deleting service amc: ${error.message}`);
        }
    }

    static async getAllSearch(dataFilter, req) {
        try {
            const pool = await getConnection(req);
            let request = pool.request();

            let query = `
                SELECT * FROM ${this.tablename} 
                WHERE 
                (amc_date BETWEEN @startDate AND @endDate)
            `;

            let countQuery = `
                SELECT COUNT(*) AS totalRecords 
                FROM ${this.tablename} 
                WHERE (amc_date BETWEEN @startDate AND @endDate)
            `;

            if (dataFilter.search && dataFilter.search !== '') {
                query += ` AND amc_no = @search`;
                countQuery += ` AND amc_no = @search`;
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
            console.error('Error searching service amc:', error);
            throw new Error(`Error searching service amc: ${error.message}`);
        }
    }

    static async getSearchDocumentNo(document_no, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('document_no', sql.NVarChar, document_no)
                .query(`
                    SELECT 
                        id, amc_no, customer_id, customer_name,
                        FORMAT(amc_date, 'yyyy-MM-dd') as amc_date,
                        branch_location,
                        FORMAT(start_date, 'yyyy-MM-dd') as start_date,
                        FORMAT(end_date, 'yyyy-MM-dd') as end_date,
                        contact_person, mobile_num, email_id,
                        FORMAT(posting_date, 'yyyy-MM-dd') as posting_date,
                        no_of_visits, visits_allowed, status, owner_id,
                        installation_completion_id,
                        created_by, created_at, updated_by, updated_at
                    FROM ${this.tablename} 
                    WHERE amc_no = @document_no 
                `);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching service amc by document no: ${error.message}`);
        }
    }

    static async getFirstLastNextPrevDocumentNo(document_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('document_id', sql.Int, document_id || null)
                .query(`
                    WITH ranked_amc AS (
                        SELECT 
                            id,
                            amc_no as document_no,
                            ROW_NUMBER() OVER (ORDER BY id) AS row_num
                        FROM ${this.tablename} 
                    ),
                    first_amc AS (
                        SELECT TOP 1 
                            id AS first_id,
                            amc_no AS first_document_no
                        FROM ${this.tablename}
                        ORDER BY id ASC
                    ),
                    last_amc AS (
                        SELECT TOP 1 
                            id AS last_id,
                            amc_no AS last_document_no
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
                        FROM ranked_amc 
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
                        FROM first_amc first
                        CROSS JOIN last_amc last
                        CROSS JOIN document_format df
                        LEFT JOIN (
                            SELECT 
                                curr.id,
                                curr.document_no as current_document_no,
                                prev.id AS prev_id,
                                prev.document_no AS previous_document_no,
                                nxt.id AS next_id,
                                nxt.document_no AS next_document_no
                            FROM ranked_amc curr 
                            LEFT JOIN ranked_amc prev ON curr.row_num = prev.row_num + 1
                            LEFT JOIN ranked_amc nxt ON curr.row_num = nxt.row_num - 1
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
                        status = 'Cancelled',
                        cancel_reason = @cancel_reason,
                        updated_by = @updated_by,
                        updated_at = GETDATE()
                    WHERE id = @id
                `);
        } catch (error) {
            throw new Error(`Error cancelling service amc: ${error.message}`);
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
            throw new Error(`Error closing service amc: ${error.message}`);
        }
    }

    static async renewamc(id, renewalData, userId, req) {
        try {
            const pool = await getConnection(req);

            // Get the original amc
            const originalamc = await this.getById(id, req);

            // Create new amc with updated dates
            const newamcData = {
                ...originalamc,
                amc_no: renewalData.new_amc_no,
                amc_date: renewalData.new_amc_date || new Date(),
                start_date: renewalData.new_start_date,
                end_date: renewalData.new_end_date,
                status: 'Open',
                no_of_visits: renewalData.no_of_visits || originalamc.no_of_visits,
                visits_allowed: renewalData.visits_allowed || originalamc.visits_allowed
            };

            // Remove ID and timestamps
            delete newamcData.id;
            delete newamcData.created_at;
            delete newamcData.updated_at;

            const newId = await this.create(newamcData, userId, req, null);

            return newId;
        } catch (error) {
            throw new Error(`Error renewing service amc: ${error.message}`);
        }
    }

    static async closeExpiredamc(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`
                    UPDATE ${this.tablename}
                    SET status = 'Closed',
                        updated_at = GETDATE()
                    WHERE end_date <= CAST(GETDATE() AS DATE)
                    AND status NOT IN ('Closed', 'Cancelled')
                `);
            return result.rowsAffected[0];
        } catch (error) {
            throw new Error(`Error closing expired service amc: ${error.message}`);
        }
    }
    // Installment-driven Pending/Open cycle for an AMC and its linked PMS: an
    // overdue, not-fully-paid installment holds both at 'Pending'; once every
    // overdue installment is paid off, both go back to 'Open' — unless the
    // PMS is independently held 'Pending' by its own visit-due cycle
    // (ServicePMS.syncVisitDueStatus), which this never overrides. Never
    // touches an AMC/PMS that's already 'Closed'/'Cancelled'. Idempotent —
    // safe to call from the nightly cron and right after a payment is recorded.
    static async syncInstallmentPendingStatus(req) {
        try {
            const pool = await getConnection(req);

            const toPending = await pool.request().query(`
                UPDATE sa
                SET sa.status = 'Pending', sa.updated_at = GETDATE()
                FROM ${this.tablename} sa
                WHERE sa.status = 'Open'
                AND EXISTS (
                    SELECT 1 FROM service_amc_installments ai
                    WHERE ai.amc_id = sa.id
                    AND (ai.is_deleted = 0 OR ai.is_deleted IS NULL)
                    AND ai.installment_date < CAST(GETDATE() AS DATE)
                    AND ISNULL(ai.payment_status, 'Pending') <> 'Paid'
                )
            `);

            const toOpen = await pool.request().query(`
                UPDATE sa
                SET sa.status = 'Open', sa.updated_at = GETDATE()
                FROM ${this.tablename} sa
                WHERE sa.status = 'Pending'
                AND NOT EXISTS (
                    SELECT 1 FROM service_amc_installments ai
                    WHERE ai.amc_id = sa.id
                    AND (ai.is_deleted = 0 OR ai.is_deleted IS NULL)
                    AND ai.installment_date < CAST(GETDATE() AS DATE)
                    AND ISNULL(ai.payment_status, 'Pending') <> 'Paid'
                )
            `);

            // Cascade to the linked PMS. There's no pms_id column on service_amc —
            // the auto-created PMS instead points back at its AMC via
            // document_id/document_name (set in buildPmsPayloadFromAmc on the
            // frontend), so that's how the link has to be found here.
            await pool.request().query(`
                UPDATE sp
                SET sp.status = 'Pending', sp.updated_at = GETDATE()
                FROM service_pms sp
                INNER JOIN ${this.tablename} sa ON sa.id = sp.document_id AND sp.document_name = 'amc'
                WHERE sp.status = 'Open' AND sa.status = 'Pending'
            `);

            await pool.request().query(`
                UPDATE sp
                SET sp.status = 'Open', sp.updated_at = GETDATE()
                FROM service_pms sp
                INNER JOIN ${this.tablename} sa ON sa.id = sp.document_id AND sp.document_name = 'amc'
                WHERE sp.status = 'Pending' AND sa.status = 'Open'
                AND NOT EXISTS (
                    SELECT 1 FROM pms_visit_details pvd
                    WHERE pvd.pms_id = sp.id
                    AND pvd.actual_date IS NULL
                    AND pvd.planned_date IS NOT NULL
                    AND pvd.planned_date <= DATEADD(DAY, 2, CAST(GETDATE() AS DATE))
                )
            `);

            return {
                amcFlippedToPending: toPending.rowsAffected[0],
                amcFlippedToOpen: toOpen.rowsAffected[0],
            };
        } catch (error) {
            throw new Error(`Error syncing AMC installment pending status: ${error.message}`);
        }
    }

    static async getByamcId(amcId, req) {
        const pool = await getConnection(req);
        const result = await pool.request()
            .input('amc_id', sql.Int, amcId)
            .query(`
            SELECT
                id,
                service_call_num,
                service_call_date,
                assigned_engineer_id,
                assigned_engineer_name,
                remarks,
                amc_id,
                created_at
            FROM service_call
            WHERE amc_id = @amc_id
            ORDER BY service_call_date DESC
        `);
        return result.recordset;
    };

    static async getByInstallationCompletionId(installationCompletionId, req) {
        const pool = await getConnection(req);
        const result = await pool.request()
            .input('installation_completion_id', sql.Int, installationCompletionId)
            .query(`
                SELECT id, amc_no, status
                FROM ${this.tablename}
                WHERE installation_completion_id = @installation_completion_id
            `);
        return result.recordset;
    }

    // PMS ids already turned into an AMC, so the "Copy From PMS" picker can
    // exclude them without changing what PMS/getByCustomerId returns for its
    // other callers (Service Call, Service Invoice).
    static async getUsedSourcePmsIds(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`SELECT source_pms_id FROM ${this.tablename} WHERE source_pms_id IS NOT NULL`);
            return result.recordset.map(r => r.source_pms_id);
        } catch (error) {
            throw new Error(`Error fetching used source PMS ids: ${error.message}`);
        }
    }
}

module.exports = ServiceAMC;