const getConnection = require('../server');
const sql = require('mssql');

class LogisticsAccessibilityChecklist {
    static tablename = 'pre_installation_check_logistics';

    static async getByParentId(parent_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('parent_id', sql.Int, parent_id)
                .query(`
                    SELECT * FROM ${this.tablename} 
                    WHERE pre_install_check_id = @parent_id 
                    AND (is_deleted = 0 OR is_deleted IS NULL)
                `);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching logistics & accessibility checklist: ${error.message}`);
        }
    }

    static async insertOrUpdate(check_id, data, userId, req, transaction) {
        try {
            const pool = await getConnection(req);
            
            const checkResult = await pool.request()
                .input('parent_id', sql.Int, check_id)
                .query(`
                    SELECT id FROM ${this.tablename} 
                    WHERE pre_install_check_id = @parent_id 
                    AND (is_deleted = 0 OR is_deleted IS NULL)
                `);

            let request = transaction ? new sql.Request(transaction) : pool.request();
            
            request
                .input('pre_install_check_id', sql.Int, check_id)
                .input('lift_available', sql.Bit, data.lift_available === null ? null : (data.lift_available || 0))
                .input('staircase_access', sql.Bit, data.staircase_access === null ? null : (data.staircase_access || 0))
                .input('entry_door_size', sql.Bit, data.entry_door_size === null ? null : (data.entry_door_size || 0))
                .input('material_unloading', sql.Bit, data.material_unloading === null ? null : (data.material_unloading || 0))
                .input('working_hours_restriction', sql.Bit, data.working_hours_restriction === null ? null : (data.working_hours_restriction || 0))
                .input('remarks', sql.NVarChar, data.remarks || null)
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
                            lift_available = @lift_available,
                            staircase_access = @staircase_access,
                            entry_door_size = @entry_door_size,
                            material_unloading = @material_unloading,
                            working_hours_restriction = @working_hours_restriction,
                            remarks = @remarks,
                            updated_by = @updated_by,
                            updated_at = @updated_at
                        WHERE id = @id
                    `);
                return id;
            } else {
                const result = await request.query(`
                    INSERT INTO ${this.tablename} (
                        pre_install_check_id, lift_available, staircase_access, entry_door_size,
                        material_unloading, working_hours_restriction,
                        remarks, created_by, created_at, updated_by, updated_at
                    ) VALUES (
                        @pre_install_check_id, @lift_available, @staircase_access, @entry_door_size,
                        @material_unloading, @working_hours_restriction,
                        @remarks, @created_by, @created_at, @updated_by, @updated_at
                    );
                    SELECT SCOPE_IDENTITY() AS id;
                `);
                return result.recordset[0].id;
            }
        } catch (error) {
            console.error('Error inserting/updating logistics & accessibility checklist:', error);
            throw new Error(`Error inserting/updating logistics & accessibility checklist: ${error.message}`);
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
            throw new Error(`Error soft-deleting logistics & accessibility checklist: ${error.message}`);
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
                    WHERE pre_install_check_id = @parent_id
                `);
        } catch (error) {
            throw new Error(`Error soft-deleting logistics & accessibility checklist by parent ID: ${error.message}`);
        }
    }
}

module.exports = LogisticsAccessibilityChecklist;