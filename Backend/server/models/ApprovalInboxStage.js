const getConnection = require('../server'); // Adjust the path according to your project structure
const sql = require('mssql');

class ApprovalInboxStage {
    static tablename = "approval_inbox_stage";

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



    // 🔹 Insert or Update Multiple Records
    static async insertOrUpdateMultiple(parent_id, dataArray, userId, req, transaction = null) {
    const pool = await getConnection(req);
    
    let isExternalTransaction = !!transaction;

    try {
        if (!isExternalTransaction) {
            transaction = pool.transaction();
            await transaction.begin();
        }

        for (const [i, data] of dataArray.entries()) {
            const status = i === 0 ? 'Pending' : ''; // Only first item gets "Pending"
            let request = transaction ? new sql.Request(transaction) : pool.request();
            // Check if record exists
            const { recordset: [existing] } = await request
                .input("parent_id", sql.Int, parent_id)
                .input("stage_id", sql.Int, data.stage_id)
                .query(`SELECT id FROM ${this.tablename} WHERE parent_id = @parent_id AND stage_id = @stage_id`);

            if (existing) {
                // Update existing record
                await request
                    .input("id", sql.Int, existing.id)
                    .input("status", sql.NVarChar(50), status)
                    .input("updated_by", sql.Int, userId)
                    .input("updated_at", sql.DateTime, new Date())
                    .query(`
                        UPDATE ${this.tablename}
                        SET status = @status, updated_by = @updated_by, updated_at = @updated_at
                        WHERE id = @id
                    `);
            } else {
                // Insert new record
                await request
                   // .input("parent_id", sql.Int, parent_id)
                   //.input("stage_id", sql.Int, data.stage_id)
                    .input("status", sql.NVarChar(50), status)
                    .input("created_by", sql.Int, userId)
                    .input("created_at", sql.DateTime, new Date())
                    .query(`
                        INSERT INTO ${this.tablename} 
                        (parent_id, stage_id, status, created_by, created_at)
                        VALUES (@parent_id, @stage_id, @status, @created_by, @created_at)
                    `);
            }
        }

        if (!isExternalTransaction) {
            await transaction.commit();
        }

        return { success: true, message: "Records processed successfully" };
    } catch (err) {
        if (transaction && !isExternalTransaction) {
            await transaction.rollback();
        }
        throw err; // Re-throw for the caller to handle
    } finally {
        if (pool && !isExternalTransaction) {
            await pool.close();
        }
    }
}

    // static async insertOrUpdateMultiple(parent_id, dataArray, userId, req, transaction) {
    //     let pool;
    //     try {
    //         console.log("dataArray:",dataArray)
    //         pool = await getConnection(req);
    //         let i = 0;
    //         for (const data of dataArray) {
    //             let auth_status = '';
    //             if (i == 0) {
    //                 auth_status = 'Pending';
    //             }
    //             else {
    //                 auth_status = '';
    //             }
    //             i++;
    //             let result = await pool.request()
    //                 .input("parent_id", sql.Int, parent_id)
    //                 .input("stage_id", sql.Int, data.stage_id)

    //                 .query(`
    //                     SELECT id FROM ${this.tablename} 
    //                     WHERE parent_id = @parent_id AND stage_id = @stage_id
    //                 `);

    //             const existingRecord = result.recordset[0];

    //             if (existingRecord) {
    //                 // **Update Existing Record**
    //                 // result = await pool.request()
    //                 let request1 = (transaction ? new sql.Request(transaction) : pool.request())

    //                 await request1
    //                     .input("id", sql.Int, existingRecord.id)
    //                     //.input("authorized_date", sql.DateTime, .authorized_date || null)
    //                     .input("status", sql.NVarChar(50), auth_status || null)
    //                     // .input("comments", sql.Text, data.comments || null)
    //                     .input("updated_by", sql.Int, userId)
    //                     .input("updated_at", sql.DateTime, new Date())
    //                     .query(`
    //                         UPDATE ${this.tablename}
    //                         SET status = @status,
    //                             updated_by = @updated_by, updated_at = @updated_at
    //                         WHERE id = @id
    //                     `);
    //             } else {
    //                 // **Insert New Record**
    //                 //result = await pool.request()
    //                 let request1 = (transaction ? new sql.Request(transaction) : pool.request())
    //                 // const result = await pool.request()
    //                 let result1 = await request1
    //                     .input("parent_id", sql.Int, parent_id)

    //                     .input("stage_id", sql.Int, data.stage_id)
    //                     //.input("authorized_date", sql.DateTime, data.authorized_date || null)
    //                     .input("status", sql.NVarChar(50), auth_status || null)
    //                     // .input("comments", sql.Text, data.comments || null)
    //                     .input("created_by", sql.Int, userId)
    //                     .input("created_at", sql.DateTime, new Date())
    //                     .query(`
    //                         INSERT INTO ${this.tablename} (parent_id, stage_id, status, created_by, created_at)
    //                         VALUES (@parent_id, @stage_id, @status, @created_by, @created_at)
    //                     `);
    //             }
    //         }

    //         return { success: true, message: "Insert or Update Successful" };
    //     } catch (err) {
    //         console.error("Error in insertOrUpdateMultiple:", err);
    //         throw err;
    //     }
    // }

    // 🔹 Update Status
    static async updateStageStatus(parent_id, stage_id, status, userId, req, transaction) {
        try {
            const pool = await getConnection(req);
               let request = (transaction ? new sql.Request(transaction) : pool.request());
            const result = await request 
                .input("parent_id", sql.Int, parent_id)
                .input("stage_id", sql.Int, stage_id)
                .input("status", sql.NVarChar(50), status)

                .input("updated_by", sql.Int, userId)
                .input("updated_at", sql.DateTime, new Date())
                .query(`
                    UPDATE ${this.tablename} 
                    SET status = @status, updated_by = @updated_by, updated_at = @updated_at
                    WHERE parent_id = @parent_id AND stage_id = @stage_id
                `);

            return { success: true, affectedRows: result.rowsAffected[0] };
        } catch (err) {
            console.error("Error in updateStatus:", err);
            throw err;
        }
    }


    static async getNextStageByTemplateId(parent_id, templateId, current_stage_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('parent_id', sql.Int, parent_id)
                .input('templateId', sql.Int, templateId)
                .input('current_stage_id', sql.Int, current_stage_id)
                .query(`SELECT A.*, B.stage_name, B.stage_description FROM ${this.tablename} AS A 
                    LEFT JOIN approval_stage_setup AS B ON A.stage_id=B.id 
                    WHERE A.parent_id = @parent_id AND A.stage_id != @current_stage_id AND A.status IS NULL `);
            console.log(`SELECT A.*, B.stage_name, B.stage_description FROM ${this.tablename} AS A 
                    LEFT JOIN approval_stage_setup AS B ON A.stage_id=B.id 
                    WHERE A.parent_id = ${parent_id} AND A.stage_id != ${current_stage_id} AND  A.status IS NULL `);

            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching stage by templateId ID: ${error.message}`);
        }
    }


}

module.exports = ApprovalInboxStage;
