const getConnection = require('../server');
const sql = require('mssql');

class SiteReadinessChecklist {
    static tablename = 'pre_installation_check_site_readiness';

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
            throw new Error(`Error fetching site readiness checklist: ${error.message}`);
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
                .input('floor_leveled', sql.Bit, data.floor_leveled === null ? null : (data.floor_leveled || 0))
                .input('adequate_space', sql.Bit, data.adequate_space === null ? null : (data.adequate_space || 0))
                .input('ceiling_height', sql.Bit, data.ceiling_height === null ? null : (data.ceiling_height || 0))
                .input('power_supply', sql.Bit, data.power_supply === null ? null : (data.power_supply || 0))
                .input('power_point_location', sql.Bit, data.power_point_location === null ? null : (data.power_point_location || 0))
                .input('ups_stabilizer', sql.Bit, data.ups_stabilizer === null ? null : (data.ups_stabilizer || 0))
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
                            floor_leveled = @floor_leveled,
                            adequate_space = @adequate_space,
                            ceiling_height = @ceiling_height,
                            power_supply = @power_supply,
                            power_point_location = @power_point_location,
                            ups_stabilizer = @ups_stabilizer,
                            remarks = @remarks,
                            updated_by = @updated_by,
                            updated_at = @updated_at
                        WHERE id = @id
                    `);
                return id;
            } else {
                const result = await request.query(`
                    INSERT INTO ${this.tablename} (
                        pre_install_check_id, floor_leveled, adequate_space, ceiling_height,
                        power_supply, power_point_location, ups_stabilizer,
                        remarks, created_by, created_at, updated_by, updated_at
                    ) VALUES (
                        @pre_install_check_id, @floor_leveled, @adequate_space, @ceiling_height,
                        @power_supply, @power_point_location, @ups_stabilizer,
                        @remarks, @created_by, @created_at, @updated_by, @updated_at
                    );
                    SELECT SCOPE_IDENTITY() AS id;
                `);
                return result.recordset[0].id;
            }
        } catch (error) {
            console.error('Error inserting/updating site readiness checklist:', error);
            throw new Error(`Error inserting/updating site readiness checklist: ${error.message}`);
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
            throw new Error(`Error soft-deleting site readiness checklist: ${error.message}`);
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
            throw new Error(`Error soft-deleting site readiness checklist by parent ID: ${error.message}`);
        }
    }
}

module.exports = SiteReadinessChecklist;