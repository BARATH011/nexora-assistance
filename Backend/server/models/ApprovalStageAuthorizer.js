// models/ApprovalStageAuthorizer.js
const getConnection = require('../server'); // Adjust the path as needed
const sql = require('mssql');

class ApprovalStageAuthorizer {
    static tablename = "approval_stage_authorizer";
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all approval stage authorizers: ${error.message}`);
        }
    }

    static async getByStageId(stage_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('stage_id', sql.Int, stage_id)
                .query(`SELECT * FROM ${this.tablename}  WHERE stage_id = @stage_id`);
                //AS A LEFT JOIN users AS B ON A.authorizer_id=B.id
                console.log(`SELECT * FROM ${this.tablename}  WHERE stage_id = ${stage_id}`)
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching authorizers by stage ID: ${error.message}`);
        }
    }

    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT * FROM ${this.tablename} WHERE id = @id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching approval stage authorizer by ID: ${error.message}`);
        }
    }

    static async create(data, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('stage_id', sql.Int, data.stage_id)
                .input('authorizer_id', sql.Int, data.authorizer_id)
                .input('created_by', sql.Int, data.created_by)
                .query(`
                    INSERT INTO ${this.tablename} (stage_id, authorizer_id, created_by, created_at)
                    VALUES (@stage_id, @authorizer_id, @created_by, CURRENT_TIMESTAMP);
                `);
            return result;
        } catch (error) {
            throw new Error(`Error creating approval stage authorizer: ${error.message}`);
        }
    }

    static async update(data, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, data.id)
                .input('stage_id', sql.Int, data.stage_id)
                .input('authorizer_id', sql.Int, data.authorizer_id)
                .input('updated_by', sql.Int, data.updated_by)
                .query(`
                    UPDATE ${this.tablename}
                    SET stage_id = @stage_id,
                        authorizer_id = @authorizer_id,
                        updated_by = @updated_by,
                        updated_at = CURRENT_TIMESTAMP
                    WHERE id = @id;
                `);
            return result;
        } catch (error) {
            throw new Error(`Error updating approval stage authorizer: ${error.message}`);
        }
    }

    static async deleteById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
            return result;
        } catch (error) {
            throw new Error(`Error deleting approval stage authorizer with ID ${id}: ${error.message}`);
        }
    }

    

    static async insertOrUpdateMultiple(parent_id, records, userId, req) {
        const pool = await getConnection(req);
        const transaction = new sql.Transaction(pool);

        try {
            await transaction.begin();

            const request = new sql.Request(transaction); // Use a single request object

            for (const record of records) {
                // Use a unique parameter name for each record to avoid conflicts
                if (record.authorizer_id != "") {
                    request
                        .input('id', sql.Int, record.id || null)
                        .input('stage_id', sql.Int, parent_id)
                        .input('authorizer_id', sql.Int, record.authorizer_id)
                        .input('department_id', sql.Int, record.department_id)
                        .input('created_by', sql.Int, userId)
                        .input('updated_by', sql.Int, userId);

                    await request.query(`
                            IF EXISTS (SELECT 1 FROM ${this.tablename} WHERE id = @id)
                            BEGIN
                                UPDATE ${this.tablename}
                                SET stage_id = @stage_id,
                                    authorizer_id = @authorizer_id,
                                    department_id = @department_id,
                                    updated_by = @updated_by,
                                    updated_at = CURRENT_TIMESTAMP
                                WHERE id = @id;
                            END
                            ELSE
                            BEGIN
                                INSERT INTO ${this.tablename} (stage_id, authorizer_id, department_id, created_by, created_at)
                                VALUES (@stage_id, @authorizer_id, @department_id, @created_by, CURRENT_TIMESTAMP);
                            END
                            `);

                    // Clear input parameters to avoid conflicts
                    request.parameters = {};
                }
            }

            await transaction.commit();
            return true;
        } catch (error) {
            try {
                // Rollback the transaction if an error occurs
                await transaction.rollback();
            } catch (rollbackError) {
                console.error('Error rolling back transaction:', rollbackError);
            }
            throw new Error(`Error inserting or updating multiple Approval stage items: ${error.message}`);
        }
    }
}

module.exports = ApprovalStageAuthorizer;
