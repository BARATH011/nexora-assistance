const getConnection = require('../server');
const sql = require('mssql');

class InstallationCompletion {
    static tablename = 'installation_completion';

    static async create(data, engineer_name, userId, req, transaction) {
        try {
            const pool = await getConnection(req);
            const request = transaction ? new sql.Request(transaction) : pool.request();

            // Extract installation_details values
            const customer_confirmation = data.installation_details?.customer_confirmation || 0;
            const customer_acknowledgement = data.installation_details?.customer_acknowledgement || 0;
            const engineer_id = data.engineer_id || null;

            const result = await request
                .input('status', sql.NVarChar, data.status || 'Open')
                .input('branch_id', sql.Int, data.branch || data.branch_id || null)
                .input('owner_id', sql.Int, data.owner_id || null)
                .input('completion_date', sql.Date, data.completion_date || new Date())
                .input('completion_num', sql.NVarChar, data.completion_num)
                .input('customer_id', sql.Int, data.customer_id || null)
                .input('customer_name', sql.NVarChar, data.customer_name || null)
                .input('contact_person', sql.NVarChar, data.contact_person || null)
                .input('email_id', sql.NVarChar, data.email_id || null)
                .input('installation_address', sql.NVarChar, data.installation_address || null)
                .input('installation_assignment_num', sql.NVarChar, data.installation_assignment_num || null)
                .input('pre_installation_status', sql.NVarChar, data.pre_installation_status || null)
                .input('installation_start_date', sql.Date, data.installation_start_date || null)
                .input('installation_end_date', sql.Date, data.installation_end_date || null)
                .input('sales_employee_id', sql.Int, data.sales_employee_id || null)
                .input('sales_employee_name', sql.NVarChar, data.sales_employee_name || null)
                .input('contact_number', sql.NVarChar, data.contact_number || null)
                .input('engineer_id', sql.Int, engineer_id)
                .input('engineer_name', sql.NVarChar, engineer_name || null)
                .input('customer_confirmation', sql.Bit, customer_confirmation)
                .input('customer_acknowledgement', sql.Bit, customer_acknowledgement)
                .input('remarks', sql.Text, data.remarks || null)
                .input('created_by', sql.Int, userId)
                .input('created_at', sql.DateTime, new Date())
                .input('installation_request_num', sql.NVarChar, data.installation_request_num || null)
                .input('invoice_id', sql.Int, data.invoice_id || null)
                .query(`
                    INSERT INTO ${this.tablename} (
                        status, branch_id, owner_id, completion_date, completion_num,
                        customer_id, customer_name, contact_person, email_id, installation_address,
                        installation_assignment_num, pre_installation_status,
                        installation_start_date, installation_end_date,
                        sales_employee_id, sales_employee_name,
                        engineer_id, engineer_name,
                        customer_confirmation, customer_acknowledgement,
                        remarks, created_by, created_at,installation_request_num,contact_number,invoice_id
                    ) VALUES (
                        @status, @branch_id, @owner_id, @completion_date, @completion_num,
                        @customer_id, @customer_name, @contact_person, @email_id, @installation_address,
                        @installation_assignment_num, @pre_installation_status,
                        @installation_start_date, @installation_end_date,
                        @sales_employee_id, @sales_employee_name,
                        @engineer_id, @engineer_name,
                        @customer_confirmation, @customer_acknowledgement,
                        @remarks, @created_by, @created_at,@installation_request_num,@contact_number,
                        @invoice_id
                    );
                    SELECT SCOPE_IDENTITY() AS id;
                `);

            return result.recordset[0].id;
        } catch (error) {
            throw new Error(`Error creating installation completion: ${error.message}`);
        }
    }

    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`
                    SELECT 
                        id, status, branch_id, owner_id,
                        FORMAT(completion_date, 'yyyy-MM-dd') as completion_date,
                        completion_num, customer_id, customer_name, contact_person, email_id,
                        installation_address, installation_assignment_num,
                        pre_installation_status,
                        FORMAT(installation_start_date, 'yyyy-MM-dd') as installation_start_date,
                        FORMAT(installation_end_date, 'yyyy-MM-dd') as installation_end_date,
                        sales_employee_id, sales_employee_name,
                        engineer_id, engineer_name,
                        customer_confirmation, customer_acknowledgement,invoice_id,
                        remarks, is_active, is_deleted, created_by, created_at, updated_by, updated_at,installation_request_num,contact_number
                    FROM ${this.tablename} 
                    WHERE is_deleted = 0 OR is_deleted IS NULL
                    ORDER BY id DESC
                `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching installation completions: ${error.message}`);
        }
    }

    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                // .query(`
                //     SELECT 
                //         id, status, branch_id, owner_id,
                //         FORMAT(completion_date, 'yyyy-MM-dd') as completion_date,
                //         completion_num, customer_id, customer_name, contact_person, email_id,
                //         installation_address, installation_assignment_num,
                //         pre_installation_status,
                //         FORMAT(installation_start_date, 'yyyy-MM-dd') as installation_start_date,
                //         FORMAT(installation_end_date, 'yyyy-MM-dd') as installation_end_date,
                //         sales_employee_id, sales_employee_name,
                //         engineer_id, engineer_name,
                //         customer_confirmation, customer_acknowledgement,
                //         remarks, is_active, is_deleted, created_by, created_at, updated_by, updated_at,installation_request_num
                //     FROM ${this.tablename} 
                //     WHERE id = @id AND (is_deleted = 0 OR is_deleted IS NULL)
                // `);
                .query(`
                    SELECT 
                        ic.id, ic.status, ic.branch_id, ic.owner_id,
                        FORMAT(ic.completion_date, 'yyyy-MM-dd') as completion_date,
                        ic.completion_num, ic.customer_id, ic.customer_name, ic.contact_person, ic.email_id,
                        ic.installation_address, ic.installation_assignment_num,
                        ic.pre_installation_status,invoice_id,
                        FORMAT(ic.installation_start_date, 'yyyy-MM-dd') as installation_start_date,
                        FORMAT(ic.installation_end_date, 'yyyy-MM-dd') as installation_end_date,
                        ic.sales_employee_id, ic.sales_employee_name,
                        ic.engineer_id, ic.engineer_name,
                        ic.customer_confirmation, ic.customer_acknowledgement,
                        ic.remarks, ic.is_active, ic.is_deleted, ic.created_by, ic.created_at, ic.updated_by, ic.updated_at, ic.cancel_reason,
                        ic.installation_request_num, ic.contact_number,
                        inv.invoice_no,invd.invoice_date,
                        is_amc_added,document_id,
                        (select pms_visit_details from sales_orders where id = (select distinct si.order_id from sales_invoice i
inner join sales_invoice_items si on si.invoice_id = i.id
inner join installation_request_items iri on iri.base_id=i.id
inner join installation_request ir on ir.id = iri.install_req_id
inner join installation_completion_items ici on ici.base_id=ir.id
inner join installation_completion ic on ic.id=ici.installation_completion_id
where ic.id=@id)) as no_of_visit_allowed
                     FROM ${this.tablename} ic
                       OUTER APPLY (
                            SELECT STRING_AGG(x.invoice_no, ', ') AS invoice_no
                                FROM (
                                    SELECT DISTINCT ir.invoice_no
                                    FROM installation_request ir
                                    INNER JOIN installation_completion_items ici ON ici.base_id = ir.id
                                    WHERE ici.installation_completion_id = ic.id
                                ) x
                            ) inv
                             OUTER APPLY (
        SELECT TOP 1 FORMAT(si.invoice_date, 'yyyy-MM-dd') AS invoice_date
        FROM installation_completion_items ici
        INNER JOIN installation_request ir ON ir.id = ici.base_id
        INNER JOIN installation_request_items iri ON iri.install_req_id = ir.id
        INNER JOIN sales_invoice si ON si.id = iri.base_id
        WHERE ici.installation_completion_id = ic.id
        ORDER BY si.invoice_date DESC
    ) invd
                    WHERE ic.id = @id AND (ic.is_deleted = 0 OR ic.is_deleted IS NULL)
                `);

            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching installation completion by ID: ${error.message}`);
        }
    }

    //  static async getByCustomerIdForAMC(customer_id, req) {
    //         try {
    //             const pool = await getConnection(req);
    //             let query;
    //             let request = pool.request();

    //             if (customer_id === 'All') {
    //                 query = `
    //                     SELECT 
    //                         id, completion_num, customer_name,installation_address,sales_employee_name,
    //                         FORMAT(completion_date, 'yyyy-MM-dd') as completion_date,
    //                         engineer_name, status,
    //                         FORMAT(installation_end_date, 'yyyy-MM-dd') as installation_end_date
    //                     FROM ${this.tablename} 
    //                     WHERE (is_deleted = 0 OR is_deleted IS NULL)
    //                     and 
    //                     ORDER BY id DESC
    //                 `;
    //             } else {
    //                 query = `
    //                     SELECT distinct
    //                         ic.id, ic.completion_num, ic.customer_name,ic.installation_address,ic.sales_employee_name,
    //                         FORMAT(ic.completion_date, 'yyyy-MM-dd') as completion_date,
    //                         ic.engineer_name, ic.status,
    //                         FORMAT(ic.installation_end_date, 'yyyy-MM-dd') as installation_end_date
    //                     FROM ${this.tablename} ic
    //                     inner join service_pms sp on sp.customer_id = ic.customer_id
    //                     WHERE ic.customer_id = @customer_id and ic.is_pms_added=1
    //                     and sp.status = 'Closed'
    //                     AND (ic.is_deleted = 0 OR ic.is_deleted IS NULL)
    //                     ORDER BY ic.id DESC
    //                 `;
    //                 request.input('customer_id', sql.Int, customer_id);
    //             }

    //             const result = await request.query(query);
    //             return result.recordset;
    //         } catch (error) {
    //             throw new Error(`Error fetching installation completions by customer ID: ${error.message}`);
    //         }
    //     }
    static async getByCustomerIdForAMC(customer_id, req) {
        try {
            const pool = await getConnection(req);
            const request = pool.request();

            // Eligible when no line still has an active warranty (NULL dates count as ended)
            const warrantyEndedFilter = `
            AND NOT EXISTS (
                SELECT 1
                FROM installation_completion_items ici
                INNER JOIN installation_request_items iri ON iri.id = ici.base_line_id
                WHERE ici.installation_completion_id = ic.id
                  AND (ici.is_deleted = 0 OR ici.is_deleted IS NULL)
                  AND (
                        iri.motor_warranty_period_end_date >= CAST(GETDATE() AS DATE)
                     OR iri.other_parts_warranty_period_end_date >= CAST(GETDATE() AS DATE)
                  )
            )
        `;

            let query;

            if (customer_id === 'All') {
                query = `
                SELECT
                    ic.id, ic.completion_num, ic.customer_name, ic.installation_address, ic.sales_employee_name,
                    FORMAT(ic.completion_date, 'yyyy-MM-dd') AS completion_date,
                    ic.engineer_name, ic.status,
                    FORMAT(ic.installation_end_date, 'yyyy-MM-dd') AS installation_end_date
                FROM ${this.tablename} ic
                WHERE (ic.is_deleted = 0 OR ic.is_deleted IS NULL)
                ${warrantyEndedFilter}
                ORDER BY ic.id DESC
            `;
            } else {
                query = `
                SELECT
                    ic.id, ic.completion_num, ic.customer_name, ic.installation_address, ic.sales_employee_name,
                    FORMAT(ic.completion_date, 'yyyy-MM-dd') AS completion_date,
                    ic.engineer_name, ic.status,
                    FORMAT(ic.installation_end_date, 'yyyy-MM-dd') AS installation_end_date
                FROM ${this.tablename} ic
                WHERE ic.customer_id = @customer_id
                  AND (ic.is_deleted = 0 OR ic.is_deleted IS NULL)
                  ${warrantyEndedFilter}
                ORDER BY ic.id DESC
            `;
                request.input('customer_id', sql.Int, customer_id);
            }

            const result = await request.query(query);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching installation completions by customer ID: ${error.message}`);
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
                        id, completion_num, customer_name,installation_address,sales_employee_name,
                        FORMAT(completion_date, 'yyyy-MM-dd') as completion_date,
                        engineer_name, status,
                        FORMAT(installation_end_date, 'yyyy-MM-dd') as installation_end_date
                    FROM ${this.tablename} 
                    WHERE (is_deleted = 0 OR is_deleted IS NULL)
                    and 
                    ORDER BY id DESC
                `;
            } else {
                query = `
                    SELECT 
                        id, completion_num, customer_name,installation_address,sales_employee_name,
                        FORMAT(completion_date, 'yyyy-MM-dd') as completion_date,
                        engineer_name, status,
                        FORMAT(installation_end_date, 'yyyy-MM-dd') as installation_end_date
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
            throw new Error(`Error fetching installation completions by customer ID: ${error.message}`);
        }
    }

    static async getByAssignmentId(assignment_num, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('assignment_num', sql.NVarChar, assignment_num)
                .query(`
                    SELECT 
                        id, completion_num, customer_name,
                        FORMAT(completion_date, 'yyyy-MM-dd') as completion_date,
                        engineer_name, status,
                        FORMAT(installation_end_date, 'yyyy-MM-dd') as installation_end_date
                    FROM ${this.tablename} 
                    WHERE installation_assignment_num = @assignment_num 
                    AND (is_deleted = 0 OR is_deleted IS NULL)
                    ORDER BY id DESC
                `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching installation completions by assignment ID: ${error.message}`);
        }
    }

    static async getByEngineerId(engineer_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('engineer_id', sql.Int, engineer_id)
                .query(`
                    SELECT 
                        id, completion_num, customer_name,
                        FORMAT(completion_date, 'yyyy-MM-dd') as completion_date,
                        status,
                        FORMAT(installation_end_date, 'yyyy-MM-dd') as installation_end_date,
                        installation_address
                    FROM ${this.tablename} 
                    WHERE engineer_id = @engineer_id 
                    AND (is_deleted = 0 OR is_deleted IS NULL)
                    ORDER BY completion_date DESC
                `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching installation completions by engineer ID: ${error.message}`);
        }
    }

    static async getLastItem(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`
                    SELECT TOP 1 completion_num 
                    FROM ${this.tablename} 
                    WHERE (is_deleted = 0 OR is_deleted IS NULL)
                    ORDER BY id DESC
                `);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching last installation completion: ${error.message}`);
        }
    }

    static async update(id, data, engineer_name, userId, req, transaction) {
        try {
            const pool = await getConnection(req);
            const request = transaction ? new sql.Request(transaction) : pool.request();

            const customer_confirmation = data.installation_details?.customer_confirmation || data.customer_confirmation || 0;
            const customer_acknowledgement = data.installation_details?.customer_acknowledgement || data.customer_acknowledgement || 0;
            const engineer_id = data.engineer_id || null;

            await request
                .input('id', sql.Int, id)
                .input('status', sql.NVarChar, data.status)
                .input('branch_id', sql.Int, data.branch || data.branch_id || null)
                .input('owner_id', sql.Int, data.owner_id || null)
                .input('completion_date', sql.Date, data.completion_date)
                .input('completion_num', sql.NVarChar, data.completion_num)
                .input('customer_id', sql.Int, data.customer_id || null)
                .input('customer_name', sql.NVarChar, data.customer_name || null)
                .input('contact_person', sql.NVarChar, data.contact_person || null)
                .input('email_id', sql.NVarChar, data.email_id || null)
                .input('installation_address', sql.NVarChar, data.installation_address || null)
                .input('installation_assignment_num', sql.NVarChar, data.installation_assignment_num || null)
                .input('pre_installation_status', sql.NVarChar, data.pre_installation_status || null)
                .input('installation_start_date', sql.Date, data.installation_start_date || null)
                .input('installation_end_date', sql.Date, data.installation_end_date || null)
                .input('sales_employee_id', sql.Int, data.sales_employee_id || null)
                .input('sales_employee_name', sql.NVarChar, data.sales_employee_name || null)
                .input('contact_number', sql.NVarChar, data.contact_number || null)
                .input('engineer_id', sql.Int, engineer_id)
                .input('engineer_name', sql.NVarChar, engineer_name)
                .input('customer_confirmation', sql.Bit, customer_confirmation)
                .input('customer_acknowledgement', sql.Bit, customer_acknowledgement)
                .input('remarks', sql.Text, data.remarks || null)
                .input('updated_by', sql.Int, userId)
                .input('updated_at', sql.DateTime, new Date())
                .input('installation_request_num', sql.NVarChar, data.installation_request_num)
                .input('invoice_id', sql.Int, data.invoice_id)
                .query(`
                    UPDATE ${this.tablename}
                    SET 
                        status = @status,
                        branch_id = @branch_id,
                        owner_id = @owner_id,
                        completion_date = @completion_date,
                        completion_num = @completion_num,
                        customer_id = @customer_id,
                        customer_name = @customer_name,
                        contact_person = @contact_person,
                        email_id = @email_id,
                        installation_address = @installation_address,
                        installation_assignment_num = @installation_assignment_num,
                        pre_installation_status = @pre_installation_status,
                        installation_start_date = @installation_start_date,
                        installation_end_date = @installation_end_date,
                        sales_employee_id = @sales_employee_id,
                        sales_employee_name = @sales_employee_name,
                        engineer_id = @engineer_id,
                        engineer_name = @engineer_name,
                        customer_confirmation = @customer_confirmation,
                        customer_acknowledgement = @customer_acknowledgement,
                        remarks = @remarks,
                        updated_by = @updated_by,
                        updated_at = @updated_at,
                        installation_request_num=@installation_request_num,
                        contact_number=@contact_number,
                        invoice_id=@invoice_id
                    WHERE id = @id
                `);
        } catch (error) {
            throw new Error(`Error updating installation completion: ${error.message}`);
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
            throw new Error(`Error updating installation completion status: ${error.message}`);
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
            throw new Error(`Error deleting installation completion: ${error.message}`);
        }
    }

    static async getAllSearch(dataFilter, req) {
        try {
            const pool = await getConnection(req);
            let request = pool.request();

            let query = `
                SELECT * FROM ${this.tablename} 
                WHERE (is_deleted = 0 OR is_deleted IS NULL)
                AND (completion_date BETWEEN @startDate AND @endDate)
            `;

            let countQuery = `
                SELECT COUNT(*) AS totalRecords 
                FROM ${this.tablename} 
                WHERE (is_deleted = 0 OR is_deleted IS NULL)
                AND (completion_date BETWEEN @startDate AND @endDate)
            `;

            if (dataFilter.search && dataFilter.search !== '' && dataFilter.search !== null && dataFilter.search !== undefined) {
                query += ` AND completion_num = @search`;
                countQuery += ` AND completion_num = @search`;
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

            if (dataFilter.engineer_id) {
                query += ` AND engineer_id = @engineer_id`;
                countQuery += ` AND engineer_id = @engineer_id`;
                request.input("engineer_id", sql.Int, dataFilter.engineer_id);
            }

            if (dataFilter.assignment_num) {
                query += ` AND installation_assignment_num = @assignment_num`;
                countQuery += ` AND installation_assignment_num = @assignment_num`;
                request.input("assignment_num", sql.NVarChar, dataFilter.assignment_num);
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
            console.error('Error searching installation completions:', error);
            throw new Error(`Error searching installation completions: ${error.message}`);
        }
    }

    static async getSearchDocumentNo(document_no, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('document_no', sql.NVarChar, document_no)
                // .query(`
                //     SELECT 
                //         id, status, branch_id, owner_id,
                //         FORMAT(completion_date, 'yyyy-MM-dd') as completion_date,
                //         completion_num, customer_id, customer_name, contact_person, email_id,
                //         installation_address, installation_assignment_num,
                //         pre_installation_status,
                //         FORMAT(installation_start_date, 'yyyy-MM-dd') as installation_start_date,
                //         FORMAT(installation_end_date, 'yyyy-MM-dd') as installation_end_date,
                //         sales_employee_id, sales_employee_name,
                //         engineer_id, engineer_name,
                //         customer_confirmation, customer_acknowledgement,
                //         remarks, is_active, is_deleted, created_by, created_at, updated_by, updated_at,installation_request_num
                //     FROM ${this.tablename} 
                //     WHERE completion_num = @document_no 
                //     AND (is_deleted = 0 OR is_deleted IS NULL)
                // `);
                .query(`
                                        SELECT 
    ic.id, ic.status, ic.branch_id, ic.owner_id,
    FORMAT(ic.completion_date, 'yyyy-MM-dd') as completion_date,
    ic.completion_num, ic.customer_id, ic.customer_name, ic.contact_person, ic.email_id,
    ic.installation_address, ic.installation_assignment_num,
    ic.pre_installation_status,
    FORMAT(ic.installation_start_date, 'yyyy-MM-dd') as installation_start_date,
    FORMAT(ic.installation_end_date, 'yyyy-MM-dd') as installation_end_date,
    ic.sales_employee_id, ic.sales_employee_name,
    ic.engineer_id, ic.engineer_name,
    ic.customer_confirmation, ic.customer_acknowledgement,
    ic.remarks, ic.is_active, ic.is_deleted, ic.created_by, ic.created_at, ic.updated_by, ic.updated_at,
    ic.installation_request_num,
    inv.invoice_no,ic.contact_number,ic.invoice_id,
select pms_visit_details from sales_orders where id = (select distinct si.order_id from sales_invoice i
inner join sales_invoice_items si on si.invoice_id = i.id
inner join installation_request_items iri on iri.base_id=i.id
inner join installation_request ir on ir.id = iri.install_req_id
inner join installation_completion_items ici on ici.base_id=ir.id
inner join installation_completion ic on ic.id=ici.installation_completion_id
where ic.id=13) as no_of_visit_allowed
FROM installation_completion ic
OUTER APPLY (
   SELECT STRING_AGG(x.invoice_no, ', ') AS invoice_no
    FROM (
        SELECT DISTINCT ir.invoice_no
        FROM installation_request ir
        INNER JOIN installation_completion_items ici ON ici.base_id = ir.id
        WHERE ici.installation_completion_id = ic.id
    ) x
) inv
WHERE ic.completion_num = @document_no AND (is_deleted = 0 OR is_deleted IS NULL)
`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching installation completion by document no: ${error.message}`);
        }
    }

    static async getFirstLastNextPrevDocumentNo(document_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('document_id', sql.Int, document_id || null)
                .query(`
                    WITH ranked_completions AS (
                        SELECT 
                            id,
                            completion_num as document_no,
                            ROW_NUMBER() OVER (ORDER BY id) AS row_num
                        FROM ${this.tablename} 
                        WHERE (is_deleted = 0 OR is_deleted IS NULL)
                    ),
                    first_completion AS (
                        SELECT TOP 1 
                            id AS first_id,
                            completion_num AS first_document_no
                        FROM ${this.tablename}
                        WHERE (is_deleted = 0 OR is_deleted IS NULL)
                        ORDER BY id ASC
                    ),
                    last_completion AS (
                        SELECT TOP 1 
                            id AS last_id,
                            completion_num AS last_document_no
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
                        WHERE document_id = 47 
                        ORDER BY id DESC
                        UNION ALL
                        SELECT TOP 1 
                            CASE
                                WHEN ISNUMERIC(document_no) = 1 
                                    THEN CAST((CAST(document_no AS INT) + 1) AS NVARCHAR)
                                ELSE document_no
                            END AS document_no  
                        FROM ranked_completions 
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
                        FROM first_completion first
                        CROSS JOIN last_completion last
                        CROSS JOIN document_format df
                        LEFT JOIN (
                            SELECT 
                                curr.id,
                                curr.document_no as current_document_no,
                                prev.id AS prev_id,
                                prev.document_no AS previous_document_no,
                                nxt.id AS next_id,
                                nxt.document_no AS next_document_no
                            FROM ranked_completions curr 
                            LEFT JOIN ranked_completions prev ON curr.row_num = prev.row_num + 1
                            LEFT JOIN ranked_completions nxt ON curr.row_num = nxt.row_num - 1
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
            throw new Error(`Error cancelling installation completion: ${error.message}`);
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
            throw new Error(`Error closing installation completion: ${error.message}`);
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
            throw new Error(`Error approving installation completion: ${error.message}`);
        }
    }

    static async getByStatus(status, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('status', sql.NVarChar, status)
                .query(`
                    SELECT 
                        id, completion_num, customer_name,
                        FORMAT(completion_date, 'yyyy-MM-dd') as completion_date,
                        engineer_name,
                        FORMAT(installation_end_date, 'yyyy-MM-dd') as installation_end_date,
                        installation_address
                    FROM ${this.tablename} 
                    WHERE status = @status 
                    AND (is_deleted = 0 OR is_deleted IS NULL)
                    ORDER BY completion_date DESC
                `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching installation completions by status: ${error.message}`);
        }
    }

    static async updatepms(id, document_id, req, transaction = null) {
        try {
            const pool = await getConnection(req);
            const request = transaction ? transaction.request() : pool.request();

            const result = await request
                .input('id', sql.Int, id)
                .input('document_id', sql.Int, document_id)
                .query(`
                    UPDATE ${this.tablename} 
                    SET is_pms_added = 1,document_id=@document_id 
                    WHERE id = @id
                `);
            console.log('UpdateCount rows affected:', result.rowsAffected);
            return result.rowsAffected[0];
        } catch (error) {
            throw new Error(`Error soft-updating the count service coverage: ${error.message}`);
        }
    }

    static async updateamc(id, document_id, req, transaction = null) {
        try {
            const pool = await getConnection(req);
            const request = transaction ? transaction.request() : pool.request();
            const result = await request
                .input('id', sql.Int, id)
                .input('document_id', sql.Int, document_id)
                .query(`
                    UPDATE ${this.tablename} 
                    SET is_amc_added = 1,document_id=@document_id 
                    WHERE id = @id
                `);
            console.log('UpdateCount rows affected:', result.rowsAffected);
            return result.rowsAffected[0];
        } catch (error) {
            throw new Error(`Error soft-updating the count service coverage: ${error.message}`);
        }
    }

    static async getByCompletionNum(completionNum, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('completion_num', sql.NVarChar, completionNum)
                .query(`
                    SELECT id, completion_num, status
                    FROM ${this.tablename}
                    WHERE completion_num = @completion_num
                `);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching installation completion by completion number: ${error.message}`);
        }
    }

}

module.exports = InstallationCompletion;