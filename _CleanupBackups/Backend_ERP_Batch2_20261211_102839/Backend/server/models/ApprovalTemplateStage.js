const sql = require('mssql');
const getConnection = require('../server'); // Adjust the path as needed

class ApprovalTemplateStage {
    static tablename = 'approval_template_stage';

    // Get all approval template stages
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all approval template stages: ${error.message}`);
        }
    }

    // Get an approval template stage by ID
    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT * FROM ${this.tablename} WHERE id = @id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching approval template stage by ID: ${error.message}`);
        }
    }

    static async getByTemplateId(templateId, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('templateId', sql.Int, templateId)
                .query(`SELECT A.*, B.stage_name, B.stage_description FROM ${this.tablename} AS A LEFT JOIN approval_stage_setup AS B ON A.stage_id=B.id WHERE template_id = @templateId`);
           
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching stage by templateId ID: ${error.message}`);
        }
    }

        static async getNextStageByTemplateId(templateId, current_stage_id, req) {
            try {
                const pool = await getConnection(req);
                const result = await pool.request()
                    .input('templateId', sql.Int, templateId)
                    .input('current_stage_id', sql.Int, current_stage_id)
                    .query(`SELECT A.*, B.stage_name, B.stage_description FROM ${this.tablename} AS A 
                        LEFT JOIN approval_stage_setup AS B ON A.stage_id=B.id 
                        WHERE A.template_id = @templateId AND A.stage_id != @current_stage_id AND A.status != 'Approved' `);
                        console.log(`SELECT A.*, B.stage_name, B.stage_description FROM ${this.tablename} AS A 
                        LEFT JOIN approval_stage_setup AS B ON A.stage_id=B.id 
                        WHERE A.template_id = @templateId AND A.stage_id != ${current_stage_id} AND A.status != 'Approved'`);
            
                return result.recordset[0];
            } catch (error) {
                throw new Error(`Error fetching stage by templateId ID: ${error.message}`);
            }
        }

    // Create a new approval template stage
    static async create(stageData, createdBy, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('template_id', sql.Int, stageData.template_id)
                .input('stage_id', sql.Int, stageData.stage_id)
                .input('created_by', sql.Int, createdBy)
                .query(`
          INSERT INTO ${this.tablename} (template_id, stage_id, created_by, created_at)
          VALUES (@template_id, @stage_id, @created_by, CURRENT_TIMESTAMP);
        `);
            return result.rowsAffected[0]; // Return the number of rows affected
        } catch (error) {
            throw new Error(`Error creating approval template stage: ${error.message}`);
        }
    }

    // Update an existing approval template stage
    static async update(stageData, updatedBy, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, stageData.id)
                .input('template_id', sql.Int, stageData.template_id)
                .input('stage_id', sql.Int, stageData.stage_id)
                .input('updated_by', sql.Int, updatedBy)
                .query(`
          UPDATE ${this.tablename}
          SET template_id = @template_id,
              stage_id = @stage_id,
              updated_by = @updated_by,
              updated_at = CURRENT_TIMESTAMP
          WHERE id = @id;
        `);
            return result.rowsAffected[0]; // Return the number of rows affected
        } catch (error) {
            throw new Error(`Error updating approval template stage: ${error.message}`);
        }
    }

    // Delete an approval template stage
    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
            return result.rowsAffected[0]; // Return the number of rows affected
        } catch (error) {
            throw new Error(`Error deleting approval template stage: ${error.message}`);
        }
    }

    // Insert or update multiple records
    static async insertOrUpdateMultiple(templateId, records, userId, req) {
        const pool = await getConnection(req);
        const transaction = new sql.Transaction(pool);

        try {
            await transaction.begin();
 
            for (const [index, record] of records.entries()) {
                const request = new sql.Request(transaction);
                if (record.stage_id != "") {
                    // Use unique parameter names for each record
                    request
                        .input(`id_${index}`, sql.Int, record.id || null)
                        .input(`template_id_${index}`, sql.Int, templateId)
                        .input(`stage_id_${index}`, sql.Int, record.stage_id)
                        .input(`created_by_${index}`, sql.Int, userId)
                        .input(`updated_by_${index}`, sql.Int, userId);

                    await request.query(`
                        IF EXISTS (SELECT 1 FROM ${this.tablename} WHERE id = @id_${index})
                        BEGIN
                            UPDATE ${this.tablename}
                            SET template_id = @template_id_${index},
                                stage_id = @stage_id_${index},
                                updated_by = @updated_by_${index},
                                updated_at = CURRENT_TIMESTAMP
                            WHERE id = @id_${index};
                        END
                        ELSE
                        BEGIN
                            INSERT INTO ${this.tablename} (template_id, stage_id, created_by, created_at)
                            VALUES (@template_id_${index}, @stage_id_${index}, @created_by_${index}, CURRENT_TIMESTAMP);
                        END
                        `);
                }
            }

            await transaction.commit();
            return { message: 'Records inserted or updated successfully.' };
        } catch (error) {
            try {
                // Rollback the transaction if an error occurs
                await transaction.rollback();
            } catch (rollbackError) {
                console.error('Error rolling back transaction:', rollbackError);
            }
            throw new Error(`Error inserting or updating multiple approval template stages: ${error.message}`);
        }
    }
}

module.exports = ApprovalTemplateStage;
