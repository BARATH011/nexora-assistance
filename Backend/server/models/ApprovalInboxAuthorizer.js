const getConnection = require('../server'); // Adjust the path according to your project structure
const sql = require('mssql');

class ApprovalInboxAuthorizer {
    static tablename = "approval_inbox_authorizer";

    // 🔹 Get all records
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
            return result.recordset;
        } catch (err) {
            console.error("Error in getAll:", err);
            throw err;
        }
    }

    // 🔹 Get by ID
    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input("id", sql.Int, id)
                .query(`SELECT * FROM ${this.tablename} WHERE id = @id`);
            return result.recordset[0] || null;
        } catch (err) {
            console.error("Error in getById:", err);
            throw err;
        }
    }

    // 🔹 Get by Parent ID
    static async getByParentId(parent_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input("parent_id", sql.Int, parent_id)
                .query(`SELECT * FROM ${this.tablename} WHERE parent_id = @parent_id`);
            return result.recordset;
        } catch (err) {
            console.error("Error in getByParentId:", err);
            throw err;
        }
    }

    static async getByParentIdStageId(parent_id, stage_id, req) {
        try {

            const pool = await getConnection(req);

            let request = pool.request()
            request.input("parent_id", sql.Int, parent_id);
            request.input("stage_id", sql.Int, stage_id);
            console.log("inboxId:", parent_id);
            console.log("stage_id:", stage_id);
            let result = await request.query(`SELECT * FROM ${this.tablename} WHERE parent_id = @parent_id AND stage_id =@stage_id`);
            //  console.log(`SELECT * FROM ${this.tablename} WHERE parent_id = ${parent_id} AND stage_id = ${stage_id}`)
            return result.recordset;
        } catch (err) {
            console.error("Error in getByParentId:", err);
            throw err;
        }
    }

    static async getAuthorizerByParentIdStageId(parent_id, stage_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input("parent_id", sql.Int, parent_id)
                .input("stage_id", sql.Int, stage_id)
                .query(`SELECT authorizer_id FROM ${this.tablename} WHERE parent_id = @parent_id AND stage_id = @stage_id AND status <> 'Pending'`);
            return result.recordset;
        } catch (err) {
            console.error("Error in getByParentId:", err);
            throw err;
        }
    }

    static async getOpenedByParentId(parent_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input("parent_id", sql.Int, parent_id)
                .query(`SELECT * FROM ${this.tablename} WHERE parent_id = @parent_id AND status = 'Pending'`);
            return result.recordset;
        } catch (err) {
            console.error("Error in getOpenedByParentId:", err);
            throw err;
        }
    }

    static async getNotOpenedByParentId(parent_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input("parent_id", sql.Int, parent_id)
                .query(`SELECT TOP (1) * FROM ${this.tablename} WHERE parent_id = @parent_id AND status IS NULL`);
            return result.recordset[0];
        } catch (err) {
            console.error("Error in getOpenedByParentId:", err);
            throw err;
        }
    }


    static async getByParentIdUserId(parent_id, stage_id, authorizer_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input("parent_id", sql.Int, parent_id)
                .input("stage_id", sql.Int, stage_id)
                .input("authorizer_id", sql.Int, authorizer_id)
                .query(`SELECT * FROM ${this.tablename} WHERE parent_id = @parent_id AND stage_id = @stage_id AND authorizer_id = @authorizer_id AND status ='Pending'`);
            console.log(`SELECT * FROM ${this.tablename} WHERE parent_id = ${parent_id} AND stage_id = ${stage_id}  AND authorizer_id = ${authorizer_id} AND status ='Pending'`)
            return result.recordset[0];
        } catch (err) {
            console.error("Error in getByParentId:", err);
            throw err;
        }
    }

    // 🔹 Insert or Update Multiple Records
    static async insertOrUpdateMultiple(parent_id, stage_id, dataArray, userId, req, transaction) {
        let pool;
        try {
            pool = await getConnection(req);
            let i = 0;
            for (const authorizer_id of dataArray) {
                let auth_status = 'Pending';
                // if(i == 0)
                // {
                //     auth_status = 'Pending';
                // }
                // else 
                // {
                //     auth_status = ''; 
                // }
                i++;
                let request = (transaction ? new sql.Request(transaction) : pool.request());
                let result = await request
                    .input("parent_id", sql.Int, parent_id)
                    .input("stage_id", sql.Int, stage_id)
                    .input("authorizer_id", sql.Int, authorizer_id)
                    .query(`
                        SELECT id FROM ${this.tablename} 
                        WHERE parent_id = @parent_id AND stage_id = @stage_id AND authorizer_id = @authorizer_id
                    `);

                const existingRecord = result.recordset[0];

                if (existingRecord) {
                    // **Update Existing Record**
                    // result = await pool.request()

                    // const result = await pool.request()
                    await request
                        .input("id", sql.Int, existingRecord.id)
                        //.input("authorized_date", sql.DateTime, .authorized_date || null)
                        .input("status", sql.NVarChar(50), auth_status || null)
                        // .input("comments", sql.Text, data.comments || null)
                        .input("updated_by", sql.Int, userId)
                        .input("updated_at", sql.DateTime, new Date())
                        .query(`
                            UPDATE ${this.tablename}
                            SET status = @status,
                                updated_by = @updated_by, updated_at = @updated_at
                            WHERE id = @id
                        `);
                } else {
                    // **Insert New Record**
                    // result = await pool.request()

                    // const result = await pool.request()
                    await request
                        //.input("parent_id", sql.Int, parent_id)
                        //.input("authorizer_id", sql.Int, authorizer_id)
                        //.input("stage_id", sql.Int, stage_id)
                        //.input("authorized_date", sql.DateTime, data.authorized_date || null)
                        .input("status", sql.NVarChar(50), auth_status || null)
                        // .input("comments", sql.Text, data.comments || null)
                        .input("created_by", sql.Int, userId)
                        .input("created_at", sql.DateTime, new Date())
                        .query(`
                            INSERT INTO ${this.tablename} (parent_id, stage_id, authorizer_id, status, created_by, created_at)
                            VALUES (@parent_id, @stage_id, @authorizer_id, @status, @created_by, @created_at)
                        `);
                }
            }

            return { success: true, message: "Insert or Update Successful" };
        } catch (err) {
            console.error("Error in insertOrUpdateMultiple:", err);
            throw err;
        }
    }

    // 🔹 Update Status
    static async updateStatus(id, status, comments, userId, req, transaction) {
        try {
            const pool = await getConnection(req);
            let request = (transaction ? new sql.Request(transaction) : pool.request());
            const result = await request
                .input("id", sql.Int, id)
                .input("status", sql.NVarChar(50), status)
                .input("authorized_date", sql.DateTime, new Date())
                .input("comments", sql.Text, comments || null)
                .input("updated_by", sql.Int, userId)
                .input("updated_at", sql.DateTime, new Date())
                .query(`
                    UPDATE ${this.tablename} 
                    SET status = @status, authorized_date = @authorized_date, comments = @comments, updated_by = @updated_by, updated_at = @updated_at
                    WHERE id = @id
                `);
              

            return { success: true, affectedRows: result.rowsAffected[0] };
        } catch (err) {
            console.error("Error in updateStatus:", err);
            throw err;
        }
    }

    static async getAuthorizerDetails(document_type, document_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('document_type', sql.NVarChar, document_type)
                .input('document_id', sql.Int, document_id)
                .query(`SELECT A.*, CONCAT(D.first_name, ' ', D.last_name) as authorizer_name, E.stage_name FROM ${this.tablename} AS A 
                    LEFT JOIN approval_inbox AS B ON A.parent_id = B.id 
                     LEFT JOIN users AS C ON A.authorizer_id = C.id
                     LEFT JOIN employee AS D ON C.emp_id = D.id
                      LEFT JOIN approval_stage_setup AS E ON A.stage_id = E.id
                    WHERE B.document_type = @document_type AND B.document_id = @document_id order by A.id`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching approval inbox data by ID: ${error.message}`);
        }
    }

    static async getAuthorizer(document_type, document_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('document_type', sql.NVarChar, document_type)
                .input('document_id', sql.Int, document_id)
                .query(`SELECT A.*, CONCAT(D.first_name, ' ', D.last_name) as authorizer_name, E.stage_name, C.signature FROM ${this.tablename} AS A 
                    LEFT JOIN approval_inbox AS B ON A.parent_id = B.id 
                     LEFT JOIN users AS C ON A.authorizer_id = C.id
                     LEFT JOIN employee AS D ON C.emp_id = D.id
                      LEFT JOIN approval_stage_setup AS E ON A.stage_id = E.id
                    WHERE B.document_type = @document_type AND B.document_id = @document_id AND A.status <> 'Pending' ORDER BY A.id`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching approval inbox data by ID: ${error.message}`);
        }
    }
}

module.exports = ApprovalInboxAuthorizer;
