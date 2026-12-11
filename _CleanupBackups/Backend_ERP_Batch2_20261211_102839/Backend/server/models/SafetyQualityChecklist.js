const getConnection = require('../server');
const sql = require('mssql');

class SafetyQualityChecklist {
    static tablename = 'installation_completion_safety_quality_checklist';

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
            throw new Error(`Error fetching safety & quality checklist: ${error.message}`);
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
                .input('safety_guards_fixed', sql.Bit, data.safety_guards_fixed === null ? null : (data.safety_guards_fixed || 0))
                .input('no_physical_damage', sql.Bit, data.no_physical_damage === null ? null : (data.no_physical_damage || 0))
                .input('noise_vibration_within_limit', sql.Bit, data.noise_vibration_within_limit === null ? null : (data.noise_vibration_within_limit || 0))
                .input('area_cleaned', sql.Bit, data.area_cleaned === null ? null : (data.area_cleaned || 0))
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
                            safety_guards_fixed = @safety_guards_fixed,
                            no_physical_damage = @no_physical_damage,
                            noise_vibration_within_limit = @noise_vibration_within_limit,
                            area_cleaned = @area_cleaned,
                            updated_by = @updated_by,
                            updated_at = @updated_at
                        WHERE id = @id
                    `);
                return id;
            } else {
                const result = await request.query(`
                    INSERT INTO ${this.tablename} (
                        installation_completion_id,
                        safety_guards_fixed, no_physical_damage,
                        noise_vibration_within_limit, area_cleaned,
                        created_by, created_at, updated_by, updated_at
                    ) VALUES (
                        @installation_completion_id,
                        @safety_guards_fixed, @no_physical_damage,
                        @noise_vibration_within_limit, @area_cleaned,
                        @created_by, @created_at, @updated_by, @updated_at
                    );
                    SELECT SCOPE_IDENTITY() AS id;
                `);
                return result.recordset[0].id;
            }
        } catch (error) {
            console.error('Error inserting/updating safety & quality checklist:', error);
            throw new Error(`Error inserting/updating safety & quality checklist: ${error.message}`);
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
            throw new Error(`Error soft-deleting safety & quality checklist: ${error.message}`);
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
            throw new Error(`Error soft-deleting safety & quality checklist by parent ID: ${error.message}`);
        }
    }
}

module.exports = SafetyQualityChecklist;