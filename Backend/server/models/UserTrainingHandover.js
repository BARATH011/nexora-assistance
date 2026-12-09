const getConnection = require('../server');
const sql = require('mssql');

class UserTrainingHandover {
    static tablename = 'installation_completion_user_training_handover';

    static async getByParentId(parent_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('parent_id', sql.Int, parent_id)
                .query(`
                    SELECT * FROM ${this.tablename} 
                    WHERE installation_completion_id = @parent_id 
                    AND (is_deleted = 0 OR is_deleted IS NULL)
                `);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching user training & handover: ${error.message}`);
        }
    }

    static async insertOrUpdate(completion_id, data, userId, req, transaction) {
        try {
            const pool = await getConnection(req);
            
            const checkResult = await pool.request()
                .input('parent_id', sql.Int, completion_id)
                .query(`
                    SELECT id FROM ${this.tablename} 
                    WHERE installation_completion_id = @parent_id 
                    AND (is_deleted = 0 OR is_deleted IS NULL)
                `);

            let request = transaction ? new sql.Request(transaction) : pool.request();
            
            request
                .input('installation_completion_id', sql.Int, completion_id)
                .input('user_training_provided', sql.Bit, data.user_training_provided === null ? null : (data.user_training_provided || 0))
                .input('training_duration', sql.Int, data.training_duration || 0)
                .input('user_manual_handed_over', sql.Bit, data.user_manual_handed_over === null ? null : (data.user_manual_handed_over || 0))
                .input('warranty_card_explained', sql.Bit, data.warranty_card_explained === null ? null : (data.warranty_card_explained || 0))
                .input('created_by', sql.Int, userId)
                .input('created_at', sql.DateTime, new Date())
                .input('updated_by', sql.Int, userId)
                .input('updated_at', sql.DateTime, new Date());

            if (checkResult.recordset.length > 0) {
                const id = checkResult.recordset[0].id;
                await request
                    .input('id', sql.Int, id)
                    .query(`
                        UPDATE ${this.tablename} SET
                            user_training_provided = @user_training_provided,
                            training_duration = @training_duration,
                            user_manual_handed_over = @user_manual_handed_over,
                            warranty_card_explained = @warranty_card_explained,
                            updated_by = @updated_by,
                            updated_at = @updated_at
                        WHERE id = @id
                    `);
                return id;
            } else {
                const result = await request.query(`
                    INSERT INTO ${this.tablename} (
                        installation_completion_id,
                        user_training_provided, training_duration,
                        user_manual_handed_over, warranty_card_explained,
                        created_by, created_at, updated_by, updated_at
                    ) VALUES (
                        @installation_completion_id,
                        @user_training_provided, @training_duration,
                        @user_manual_handed_over, @warranty_card_explained,
                        @created_by, @created_at, @updated_by, @updated_at
                    );
                    SELECT SCOPE_IDENTITY() AS id;
                `);
                return result.recordset[0].id;
            }
        } catch (error) {
            console.error('Error inserting/updating user training & handover:', error);
            throw new Error(`Error inserting/updating user training & handover: ${error.message}`);
        }
    }

    static async delete(id, req, transaction = null) {
        try {
            const pool = await getConnection(req);
            const request = transaction ? transaction.request() : pool.request();

            await request
                .input('id', sql.Int, id)
                .query(`
                    UPDATE ${this.tablename} 
                    SET is_deleted = 1 
                    WHERE id = @id
                `);
        } catch (error) {
            throw new Error(`Error soft-deleting user training & handover: ${error.message}`);
        }
    }

    static async deleteByParentId(parent_id, req, transaction = null) {
        try {
            const pool = await getConnection(req);
            const request = transaction ? transaction.request() : pool.request();

            await request
                .input('parent_id', sql.Int, parent_id)
                .query(`
                    UPDATE ${this.tablename} 
                    SET is_deleted = 1 
                    WHERE installation_completion_id = @parent_id
                `);
        } catch (error) {
            throw new Error(`Error soft-deleting user training & handover by parent ID: ${error.message}`);
        }
    }
}

module.exports = UserTrainingHandover;