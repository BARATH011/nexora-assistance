const getConnection = require('../server');
const sql = require('mssql');

class ServiceContract {
    static tablename = 'service_contract';

    static async create(data, userId, req, transaction) {
        try {
            const pool = await getConnection(req);
            const request = transaction ? new sql.Request(transaction) : pool.request();

            const result = await request
                .input('status', sql.NVarChar, data.status || 'Open')
                .input('branch', sql.NVarChar, data.branch || null)
                .input('owner_id', sql.Int, data.owner_id || null)
                .input('contract_code', sql.NVarChar, data.contract_code || null)
                .input('contract_date', sql.Date, data.contract_date || new Date())
                .input('start_date', sql.Date, data.start_date || null)
                .input('end_date', sql.Date, data.end_date || null)
                .input('contract_type', sql.NVarChar, data.contract_type || null)
                .input('service_type', sql.NVarChar, data.service_type || null)
                .input('customer_id', sql.Int, data.customer_id || null)
                .input('customer_name', sql.NVarChar, data.customer_name || null)
                .input('branch_location', sql.NVarChar, data.branch_location || null)
                .input('contact_person', sql.NVarChar, data.contact_person || null)
                .input('mobile_number', sql.NVarChar, data.mobile_number || null)
                .input('email_id', sql.NVarChar, data.email_id || null)
                .input('contract_no', sql.NVarChar, data.contract_no)
                .input('created_by', sql.Int, userId)
                .input('created_at', sql.DateTime, new Date())
                .input('invoice_no', sql.NVarChar, data.invoice_no)
                .input('completion_num', sql.NVarChar, data.completion_num)
                .query(`
                    INSERT INTO ${this.tablename} (
                        status, branch, owner_id, contract_code, contract_date,
                        start_date, end_date, contract_type, service_type,
                        customer_id, customer_name, branch_location,
                        contact_person, mobile_number, email_id,
                        contract_no, created_by, created_at,invoice_no,completion_num
                    ) VALUES (
                        @status, @branch, @owner_id, @contract_code, @contract_date,
                        @start_date, @end_date, @contract_type, @service_type,
                        @customer_id, @customer_name, @branch_location,
                        @contact_person, @mobile_number, @email_id,
                        @contract_no, @created_by, @created_at,@invoice_no,@completion_num
                    );
                    SELECT SCOPE_IDENTITY() AS id;
                `);

            return result.recordset[0].id;
        } catch (error) {
            throw new Error(`Error creating service contract: ${error.message}`);
        }
    }

    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`
                    SELECT 
                        id, status, branch, owner_id, contract_code,
                        FORMAT(contract_date, 'yyyy-MM-dd') as contract_date,
                        FORMAT(start_date, 'yyyy-MM-dd') as start_date,
                        FORMAT(end_date, 'yyyy-MM-dd') as end_date,
                        contract_type, service_type,
                        customer_id, customer_name, branch_location,
                        contact_person, mobile_number, email_id,
                        contract_no, is_active, is_deleted,
                        created_by, created_at, updated_by, updated_at,invoice_no,completion_num
                    FROM ${this.tablename} 
                    WHERE is_deleted = 0 OR is_deleted IS NULL
                    ORDER BY id DESC
                `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching service contracts: ${error.message}`);
        }
    }

    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`
                    SELECT 
                        id, status, branch, owner_id, contract_code,
                        FORMAT(contract_date, 'yyyy-MM-dd') as contract_date,
                        FORMAT(start_date, 'yyyy-MM-dd') as start_date,
                        FORMAT(end_date, 'yyyy-MM-dd') as end_date,
                        contract_type, service_type,
                        customer_id, customer_name, branch_location,
                        contact_person, mobile_number, email_id,
                        contract_no, is_active, is_deleted,
                        created_by, created_at, updated_by, updated_at,invoice_no,completion_num,
                        cancel_reason,
                        (select service_type_name from service_type where id = contract_type) as contract_name
                    FROM ${this.tablename} 
                    WHERE id = @id AND (is_deleted = 0 OR is_deleted IS NULL)
                `);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching service contract by ID: ${error.message}`);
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
                        id, contract_no, customer_name,
                        FORMAT(contract_date, 'yyyy-MM-dd') as contract_date,
                        contract_type, status,
                        (select service_type_name from service_type where id = contract_type) as contract_name,
                        FORMAT(start_date, 'yyyy-MM-dd') as start_date,
                        FORMAT(end_date, 'yyyy-MM-dd') as end_date
                    FROM ${this.tablename} 
                    WHERE (is_deleted = 0 OR is_deleted IS NULL) and status ='Open'
                    ORDER BY id DESC
                `;
            } else {
                query = `
                    SELECT 
                        id, contract_no, customer_name,
                        FORMAT(contract_date, 'yyyy-MM-dd') as contract_date,
                        contract_type, status,
                         (select service_type_name from service_type where id = contract_type) as contract_name,
                        FORMAT(start_date, 'yyyy-MM-dd') as start_date,
                        FORMAT(end_date, 'yyyy-MM-dd') as end_date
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
            throw new Error(`Error fetching service contracts by customer ID: ${error.message}`);
        }
    }

    static async getByContractNo(contract_no, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('contract_no', sql.NVarChar, contract_no)
                .query(`
                    SELECT 
                        id, contract_no, customer_name,
                        FORMAT(contract_date, 'yyyy-MM-dd') as contract_date,
                        contract_type, status,
                        FORMAT(start_date, 'yyyy-MM-dd') as start_date,
                        FORMAT(end_date, 'yyyy-MM-dd') as end_date
                    FROM ${this.tablename} 
                    WHERE contract_no = @contract_no 
                    AND (is_deleted = 0 OR is_deleted IS NULL)
                `);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching service contract by contract no: ${error.message}`);
        }
    }

    static async getLastItem(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`
                    SELECT TOP 1 contract_no 
                    FROM ${this.tablename} 
                    WHERE (is_deleted = 0 OR is_deleted IS NULL)
                    ORDER BY id DESC
                `);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching last service contract: ${error.message}`);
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
                .input('contract_code', sql.NVarChar, data.contract_code || null)
                .input('contract_date', sql.Date, data.contract_date)
                .input('start_date', sql.Date, data.start_date)
                .input('end_date', sql.Date, data.end_date)
                .input('contract_type', sql.NVarChar, data.contract_type)
                .input('service_type', sql.NVarChar, data.service_type)
                .input('customer_id', sql.Int, data.customer_id)
                .input('customer_name', sql.NVarChar, data.customer_name)
                .input('branch_location', sql.NVarChar, data.branch_location)
                .input('contact_person', sql.NVarChar, data.contact_person)
                .input('mobile_number', sql.NVarChar, data.mobile_number)
                .input('email_id', sql.NVarChar, data.email_id)
                .input('contract_no', sql.NVarChar, data.contract_no)
                .input('updated_by', sql.Int, userId)
                .input('updated_at', sql.DateTime, new Date())
                .input('invoice_no', sql.NVarChar, data.invoice_no)
                .input('completion_num', sql.NVarChar, data.completion_num)
                .query(`
                    UPDATE ${this.tablename}
                    SET 
                        status = @status,
                        branch = @branch,
                        owner_id = @owner_id,
                        contract_code = @contract_code,
                        contract_date = @contract_date,
                        start_date = @start_date,
                        end_date = @end_date,
                        contract_type = @contract_type,
                        service_type = @service_type,
                        customer_id = @customer_id,
                        customer_name = @customer_name,
                        branch_location = @branch_location,
                        contact_person = @contact_person,
                        mobile_number = @mobile_number,
                        email_id = @email_id,
                        contract_no = @contract_no,
                        updated_by = @updated_by,
                        updated_at = @updated_at,
                        invoice_no=@invoice_no,
                        completion_num=@completion_num
                    WHERE id = @id
                `);
        } catch (error) {
            throw new Error(`Error updating service contract: ${error.message}`);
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
            throw new Error(`Error updating service contract status: ${error.message}`);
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
            throw new Error(`Error deleting service contract: ${error.message}`);
        }
    }

    static async getAllSearch(dataFilter, req) {
        try {
            const pool = await getConnection(req);
            let request = pool.request();

            let query = `
                SELECT *, (select service_type_name from service_type where id = contract_type) as contract_name FROM ${this.tablename} 
                WHERE (is_deleted = 0 OR is_deleted IS NULL)
                AND (contract_date BETWEEN @startDate AND @endDate)
            `;
            
            let countQuery = `
                SELECT COUNT(*) AS totalRecords 
                FROM ${this.tablename} 
                WHERE (is_deleted = 0 OR is_deleted IS NULL)
                AND (contract_date BETWEEN @startDate AND @endDate)
            `;

            if (dataFilter.search && dataFilter.search !== '') {
                query += ` AND contract_no = @search`;
                countQuery += ` AND contract_no = @search`;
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

            if (dataFilter.contract_type) {
                query += ` AND contract_type = @contract_type`;
                countQuery += ` AND contract_type = @contract_type`;
                request.input("contract_type", sql.NVarChar, dataFilter.contract_type);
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
            console.error('Error searching service contracts:', error);
            throw new Error(`Error searching service contracts: ${error.message}`);
        }
    }

    static async getSearchDocumentNo(document_no, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('document_no', sql.NVarChar, document_no)
                .query(`
                    SELECT 
                        id, status, branch, owner_id, contract_code,
                        FORMAT(contract_date, 'yyyy-MM-dd') as contract_date,
                        FORMAT(start_date, 'yyyy-MM-dd') as start_date,
                        FORMAT(end_date, 'yyyy-MM-dd') as end_date,
                        contract_type, service_type,
                        customer_id, customer_name, branch_location,
                        contact_person, mobile_number, email_id,
                        contract_no, is_active, is_deleted,
                        created_by, created_at, updated_by, updated_at,invoice_no,completion_num
                    FROM ${this.tablename} 
                    WHERE contract_no = @document_no 
                    AND (is_deleted = 0 OR is_deleted IS NULL)
                `);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching service contract by document no: ${error.message}`);
        }
    }

    static async getFirstLastNextPrevDocumentNo(document_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('document_id', sql.Int, document_id || null)
                .query(`
                    WITH ranked_contracts AS (
                        SELECT 
                            id,
                            contract_no as document_no,
                            ROW_NUMBER() OVER (ORDER BY id) AS row_num
                        FROM ${this.tablename} 
                        WHERE (is_deleted = 0 OR is_deleted IS NULL)
                    ),
                    first_contract AS (
                        SELECT TOP 1 
                            id AS first_id,
                            contract_no AS first_document_no
                        FROM ${this.tablename}
                        WHERE (is_deleted = 0 OR is_deleted IS NULL)
                        ORDER BY id ASC
                    ),
                    last_contract AS (
                        SELECT TOP 1 
                            id AS last_id,
                            contract_no AS last_document_no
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
                        WHERE document_id = 48 
                        ORDER BY id DESC
                        UNION ALL
                        SELECT TOP 1 
                            CASE
                                WHEN ISNUMERIC(document_no) = 1 
                                    THEN CAST((CAST(document_no AS INT) + 1) AS NVARCHAR)
                                ELSE document_no
                            END AS document_no  
                        FROM ranked_contracts 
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
                        FROM first_contract first
                        CROSS JOIN last_contract last
                        CROSS JOIN document_format df
                        LEFT JOIN (
                            SELECT 
                                curr.id,
                                curr.document_no as current_document_no,
                                prev.id AS prev_id,
                                prev.document_no AS previous_document_no,
                                nxt.id AS next_id,
                                nxt.document_no AS next_document_no
                            FROM ranked_contracts curr 
                            LEFT JOIN ranked_contracts prev ON curr.row_num = prev.row_num + 1
                            LEFT JOIN ranked_contracts nxt ON curr.row_num = nxt.row_num - 1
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
            throw new Error(`Error cancelling service contract: ${error.message}`);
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
            throw new Error(`Error closing service contract: ${error.message}`);
        }
    }

    static async renewContract(id, renewalData, userId, req) {
        try {
            const pool = await getConnection(req);
            
            // Get the original contract
            const originalContract = await this.getById(id, req);
            
            // Create new contract with updated dates
            const newContractData = {
                ...originalContract,
                contract_no: renewalData.new_contract_no,
                start_date: renewalData.new_start_date,
                end_date: renewalData.new_end_date,
                status: 'Open',
                contract_code: renewalData.contract_code || originalContract.contract_code
            };
            
            // Remove ID and timestamps
            delete newContractData.id;
            delete newContractData.created_at;
            delete newContractData.updated_at;
            
            const newId = await this.create(newContractData, userId, req, null);
            
            return newId;
        } catch (error) {
            throw new Error(`Error renewing service contract: ${error.message}`);
        }
    }
    static async closeExpiredContracts(req) {
    try {
        const pool = await getConnection(req);
        const result = await pool.request()
            .query(`
                UPDATE ${this.tablename}
                SET status = 'Closed',
                    updated_at = GETDATE()
                WHERE end_date <= CAST(GETDATE() AS DATE)
                AND status NOT IN ('Closed', 'Cancelled')
                AND (is_deleted = 0 OR is_deleted IS NULL)
            `);
        return result.rowsAffected[0];
    } catch (error) {
        throw new Error(`Error closing expired service contracts: ${error.message}`);
    }
}
}

module.exports = ServiceContract;