const getConnection = require('../server'); // Adjust the path according to your project structure
const sql = require('mssql');

class ApprovalInbox {
    static tablename = 'approval_inbox';

    // Fetch all records from ApprovalInbox
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching approval inbox data: ${error.message}`);
        }
    }

    // Fetch a single record by ID
    static async getById(id, userId, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .input('authorizer_id', sql.Int, userId)
                .query(`SELECT A.id, 
    A.document_type, 
    A.document_id, 
    A.template_id, 
    A.stage_id AS current_stage, 
    B.stage_id,
    A.created_by, 
    A.status AS overall_status,  
    A.created_at, 
    B.status AS stage_status,
    C.authorizer_id,
    C.authorized_date,
    C.status AS auth_status,
    C.comments,
   CASE 
    WHEN B.status = 'Approved' AND C.status IS NOT NULL  THEN 'Approved'
    WHEN B.status = 'Rejected' AND C.status IS NOT NULL  THEN 'Rejected'
    ELSE 'Pending'
END AS status,

    (SELECT STRING_AGG(stage_id, ',') 
     FROM approval_inbox_stage 
     WHERE parent_id = A.id) AS stage_ids,

	  (SELECT STRING_AGG(authorizer_id, ',') 
     FROM approval_inbox_authorizer 
     WHERE parent_id = A.id) AS authorizer_ids   FROM approval_inbox AS A
                                LEFT JOIN approval_inbox_stage AS B ON A.id = B.parent_id
                              LEFT JOIN approval_inbox_authorizer AS C ON A.id = C.parent_id AND B.stage_id = C.stage_id
                              WHERE  A.id = @id
                              AND C.authorizer_id = @authorizer_id              
                 `);



            // .query(`SELECT * FROM ${this.tablename} WHERE id = @id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching approval inbox data by ID: ${error.message}`);
        }
    }

    // Fetch records by document type
    static async getByDocumentType(documentType, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('documentType', sql.NVarChar(20), documentType)
                .query(`SELECT * FROM ${this.tablename} WHERE document_type = @documentType`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching approval inbox data by document type: ${error.message}`);
        }
    }

    // Insert a new record
    static async insert(data, userId, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('document_type', sql.NVarChar(20), data.document_type)
                .input('document_id', sql.Int, data.document_id)
                .input('template_id', sql.Int, data.template_id)
                .input('stage_id', sql.Int, data.stage_id)

                .input('status', sql.Int, data.status)
                .input('created_by', sql.Int, userId)
                .input('created_at', sql.DateTime, new Date())
                .query(`
                    INSERT INTO ${this.tablename} (document_type, document_id, template_id, stage_id,    status, created_by, created_at) 
                    VALUES (@document_type, @document_id, @template_id, @stage_id,  @status, @created_by, @created_at)
                `);
            return result;
        } catch (error) {
            throw new Error(`Error inserting approval inbox data: ${error.message}`);
        }
    }

    // Update an existing record
    static async updateStatus(data, userId, req, transaction) {
        try {
            const pool = await getConnection(req);
            let request = (transaction ? new sql.Request(transaction) : pool.request());
            const result = await request ///pool.request()
                .input('id', sql.Int, data.id)

                .input('document_id', sql.Int, data.document_id)



                .input('status', sql.NVarChar, data.status)
                //.input('comments', sql.Text, data.comments)
                .input('updated_by', sql.Int, userId)
                .input('updated_at', sql.DateTime, new Date())
                .query(`
                    UPDATE ${this.tablename} 
                    SET  status = @status, updated_by = @updated_by
                    WHERE id = @id
                `);
            return result;
        } catch (error) {
            throw new Error(`Error updating approval inbox data: ${error.message}`);
        }
    }

    // Update an NextStage existing record
    static async updateNextStage(inbox_id, stage_id, userId, req, transaction) {
        try {
            const pool = await getConnection(req);
            let request = (transaction ? new sql.Request(transaction) : pool.request());
            const result = await request
                .input('id', sql.Int, inbox_id)
                .input('stage_id', sql.Int, stage_id)

                .input('updated_by', sql.Int, userId)
                .input('updated_at', sql.DateTime, new Date())
                .query(`
                    UPDATE ${this.tablename} 
                    SET  stage_id = @stage_id, updated_by = @updated_by
                    WHERE id = @id
                `);
            return result;
        } catch (error) {
            throw new Error(`Error updating approval inbox data: ${error.message}`);
        }
    }

    // Delete a record by ID
    static async deleteById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
            return result;
        } catch (error) {
            throw new Error(`Error deleting approval inbox data: ${error.message}`);
        }
    }

    static async insertOrUpdate(data, userId, req, transaction) {
        let pool;

        try {
            pool = await getConnection(req);
            let checkRequest = (transaction ? new sql.Request(transaction) : pool.request());
            const result = await checkRequest
                .input('document_type', sql.NVarChar, data.document_type)
                .input('document_id', sql.Int, data.document_id)
                .query(`
              SELECT id 
              FROM ${this.tablename}  
              WHERE document_type = @document_type 
                AND document_id = @document_id
            `);

            const existingRecord = result.recordset[0];
            let request = (transaction ? new sql.Request(transaction) : pool.request());
            request
                .input('document_type', sql.NVarChar, data.document_type)
                .input('document_id', sql.Int, data.document_id)
                .input('template_id', sql.Int, data.template_id)
                .input('stage_id', sql.Int, data.stage_id)

                //  .input('authorized_by', sql.Int, data.authorized_by)
                //  .input('authorized_date', sql.DateTime, data.authorized_date)
                .input('status', sql.NVarChar, 'Pending')
                .input('created_by', sql.Int, userId)

                .input('updated_by', sql.Int, userId)
                .input('authorizer_id', sql.NVarChar, data.authorizer_id)
            // if (existingRecord) {
            //     // Record exists, update it
            //     request
            //         .input('id', sql.Int, existingRecord.id);
            //     let result1 = await request.query(`
            //     UPDATE ${this.tablename} 
            //     SET 
            //       document_type = @document_type,
            //       document_id = @document_id,
            //       template_id = @template_id,
            //       stage_id = @stage_id,

            //       status = @status,

            //       updated_by = @updated_by

            //     WHERE id = @id
            //   `);

            //     return { action: 'update', id: existingRecord.id, affectedRows: result1.rowsAffected[0] };
            // } else {
            // Record does not exist, insert it
            let result2 = await request
                .query(`
                INSERT INTO ${this.tablename}  
                  (document_type, document_id, template_id, stage_id,   status, created_by)
                VALUES 
                  (@document_type, @document_id, @template_id, @stage_id,  @status, @created_by);
                SELECT SCOPE_IDENTITY() AS id;
              `);

            return { action: 'insert', id: result2.recordset[0].id };
            // }
        } catch (err) {
            console.error('SQL error', err);
            throw err;
        }
    }


    static async getAllSearch(dataFilter, userId, req) {
        try {
            const pool = await getConnection(req);
            const request = pool.request();

            // Format dates
            const eDate = dataFilter.endDate + "T23:59:59.999Z";
            const startDate = new Date(dataFilter.startDate);
            const endDate = new Date(eDate);

            //console.log("userId:", userId);

            // Pagination setup
            const hasSearch = !!(dataFilter.search && String(dataFilter.search).trim() !== '');
            // While searching, fetch all rows; the controller filters and paginates them
            const perPage = 100000;   // always fetch all rows; the controller sorts by Document Date and paginates
            const currentPage = 1;
            const offset = (currentPage - 1) * perPage;

            // Base queries
            let baseQuery = ` FROM approval_inbox AS A
                                LEFT JOIN approval_inbox_stage AS B ON A.id = B.parent_id
                              LEFT JOIN approval_inbox_authorizer AS C ON A.id = C.parent_id AND B.stage_id = C.stage_id
                              WHERE (A.created_at BETWEEN @startDate AND @endDate)
                              AND C.authorizer_id = @authorizer_id
                               `;
            let selectQuery = `SELECT  A.id, 
    A.document_type, 
    A.document_id, 
    A.template_id, 
    A.stage_id AS current_stage, 
    B.stage_id,
    A.created_by, 
    A.status AS overall_status,  
    A.created_at, 
    B.status AS stage_status,
    C.authorizer_id,
    C.authorized_date,
    C.status AS auth_status,
     C.comments,
   CASE 
    WHEN B.status = 'Approved' AND C.status IS NOT NULL  THEN 'Approved'
    WHEN B.status = 'Rejected' AND C.status IS NOT NULL  THEN 'Rejected'
     WHEN B.status = 'Pending' AND C.status = 'Approved'  THEN 'Approved'
     WHEN B.status = 'Pending' AND C.status = 'Rejected'  THEN 'Rejected'
     WHEN A.status = 'Approved' AND  B.status = 'Pending' AND C.status = 'Pending'  THEN 'Approved'
      WHEN A.status = 'Rejected' AND  B.status = 'Pending' AND C.status = 'Pending'  THEN 'Rejected'
    ELSE 'Pending'
END AS status,
    
    (SELECT STRING_AGG(stage_id, ',') 
     FROM approval_inbox_stage 
     WHERE parent_id = A.id) AS stage_ids,

	  (SELECT STRING_AGG(authorizer_id, ',') 
     FROM approval_inbox_authorizer 
     WHERE parent_id = A.id) AS authorizer_ids ` + baseQuery;
            let countQuery = `SELECT COUNT(*) AS totalRecords ` + baseQuery;

            // Apply search filter
            // Search is applied in the controller (search function) after document details are loaded

            // Apply status filter (same CASE logic as the "status" column shown in the grid)
            if (dataFilter.status && dataFilter.status !== 'All') {
                const statusCondition = ` AND (CASE 
                    WHEN B.status = 'Approved' AND C.status IS NOT NULL  THEN 'Approved'
                    WHEN B.status = 'Rejected' AND C.status IS NOT NULL  THEN 'Rejected'
                    WHEN B.status = 'Pending' AND C.status = 'Approved'  THEN 'Approved'
                    WHEN B.status = 'Pending' AND C.status = 'Rejected'  THEN 'Rejected'
                    WHEN A.status = 'Approved' AND B.status = 'Pending' AND C.status = 'Pending'  THEN 'Approved'
                    WHEN A.status = 'Rejected' AND B.status = 'Pending' AND C.status = 'Pending'  THEN 'Rejected'
                    ELSE 'Pending'
                END) = @status `;
                selectQuery += statusCondition;
                countQuery += statusCondition;
                request.input("status", sql.NVarChar, dataFilter.status);
            }

            // Add pagination
            selectQuery += ` ORDER BY A.created_at DESC, A.id DESC OFFSET @offset ROWS FETCH NEXT @perPage ROWS ONLY`;

            // Bind parameters
            request.input("startDate", sql.DateTime, startDate)
                .input("endDate", sql.DateTime, endDate)
                .input("authorizer_id", sql.Int, userId)
                .input("offset", sql.Int, offset)
                .input("perPage", sql.Int, perPage);

            // Execute both queries in a single request
            // console.log("Executing Queries...");
            //console.log("Count Query:", countQuery);
            // console.log("Main Query:", selectQuery);

            const [countResult, result] = await Promise.all([
                request.query(countQuery),
                request.query(selectQuery)
            ]);

            console.log("Count Query:", countQuery);
            console.log("Select Query:", selectQuery);
            console.log("Parameters:", {
                startDate,
                endDate,
                authorizer_id: userId,
                offset,
                perPage,
                document_type: dataFilter.search || "N/A" // Log the search parameter
            });

            const totalRecords = countResult.recordset[0].totalRecords;
            const totalPages = Math.ceil(totalRecords / perPage);
            const records = result.recordset;

            //console.table(records);

            return {
                records,
                totalPages,
                totalRecords,
                currentPage,
                perPage
            };
        } catch (err) {
            console.error("Error retrieving approval inbox:", err);
            throw new Error("Error retrieving approval inbox");
        }
    }

    static async getLatestByDocument(document_type, document_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('document_type', sql.NVarChar, document_type)
                .input('document_id', sql.Int, document_id)
                .query(`SELECT TOP 1 id, status, template_id, stage_id, created_at, updated_at 
                        FROM ${this.tablename} 
                        WHERE document_type = @document_type AND document_id = @document_id 
                        ORDER BY id DESC`);
            return result.recordset[0] || null;
        } catch (error) {
            throw new Error(`Error fetching latest approval: ${error.message}`);
        }
    }

    static async cancelPendingOrRejectedByDocument(document_type, document_id, userId, req, transaction) {
        try {
            const pool = await getConnection(req);
            const request = transaction ? new sql.Request(transaction) : pool.request();
            await request
                .input('document_type', sql.NVarChar, document_type)
                .input('document_id', sql.Int, document_id)
                .input('updated_by', sql.Int, userId)
                .query(`
                    UPDATE approval_inbox_authorizer 
                    SET status = 'Cancelled' 
                    WHERE parent_id IN (
                        SELECT id FROM ${this.tablename} 
                        WHERE document_type = @document_type AND document_id = @document_id AND status IN ('Pending', 'Rejected')
                    );
                    UPDATE ${this.tablename} 
                    SET status = 'Cancelled', updated_by = @updated_by, updated_at = GETDATE()
                    WHERE document_type = @document_type 
                      AND document_id = @document_id 
                      AND status IN ('Pending', 'Rejected');
                `);
        } catch (error) {
            throw new Error(`Error cancelling approval inbox data: ${error.message}`);
        }
    }
}

module.exports = ApprovalInbox;
