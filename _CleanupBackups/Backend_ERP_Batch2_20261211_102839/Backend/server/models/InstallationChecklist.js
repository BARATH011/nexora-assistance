const getConnection = require('../server');
const sql = require('mssql');

class InstallationChecklist {
    static tablename = 'installation_completion_installation_checklist';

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
            throw new Error(`Error fetching installation checklist: ${error.message}`);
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
                .input('equipment_installed_as_per_layout', sql.Bit, data.equipment_installed_as_per_layout === null ? null : (data.equipment_installed_as_per_layout || 0))
                .input('equipment_levelled_secured', sql.Bit, data.equipment_levelled_secured === null ? null : (data.equipment_levelled_secured || 0))
                .input('electrical_connections_completed', sql.Bit, data.electrical_connections_completed === null ? null : (data.electrical_connections_completed || 0))
                .input('calibration_testing_done', sql.Bit, data.calibration_testing_done === null ? null : (data.calibration_testing_done || 0))
                .input('trial_run_successful', sql.Bit, data.trial_run_successful === null ? null : (data.trial_run_successful || 0))
                .input('stabilizer_connection', sql.Bit, data.stabilizer_connection === null ? null : (data.stabilizer_connection || 0))
                .input('physical_damage', sql.Bit, data.physical_damage === null ? null : (data.physical_damage || 0))
                .input('issue_exists', sql.Bit, data.issue_exists === null ? null : (data.issue_exists || 0))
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
                            equipment_installed_as_per_layout = @equipment_installed_as_per_layout,
                            equipment_levelled_secured = @equipment_levelled_secured,
                            electrical_connections_completed = @electrical_connections_completed,
                            calibration_testing_done = @calibration_testing_done,
                            trial_run_successful = @trial_run_successful,
                            updated_by = @updated_by,
                            updated_at = @updated_at,
                            stabilizer_connection=@stabilizer_connection,
                            physical_damage=@physical_damage,
                            issue_exists=@issue_exists
                        WHERE id = @id
                    `);
                return id;
            } else {
                const result = await request.query(`
                    INSERT INTO ${this.tablename} (
                        installation_completion_id, 
                        equipment_installed_as_per_layout, equipment_levelled_secured,
                        electrical_connections_completed, calibration_testing_done, trial_run_successful,
                        created_by, created_at, updated_by, updated_at,stabilizer_connection,physical_damage,
                        issue_exists
                    ) VALUES (
                        @installation_completion_id,
                        @equipment_installed_as_per_layout, @equipment_levelled_secured,
                        @electrical_connections_completed, @calibration_testing_done, @trial_run_successful,
                        @created_by, @created_at, @updated_by, @updated_at,@stabilizer_connection,
                        @physical_damage,@issue_exists
                    );
                    SELECT SCOPE_IDENTITY() AS id;
                `);
                return result.recordset[0].id;
            }
        } catch (error) {
            console.error('Error inserting/updating installation checklist:', error);
            throw new Error(`Error inserting/updating installation checklist: ${error.message}`);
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
            throw new Error(`Error soft-deleting installation checklist: ${error.message}`);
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
            throw new Error(`Error soft-deleting installation checklist by parent ID: ${error.message}`);
        }
    }
}

module.exports = InstallationChecklist;