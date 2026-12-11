const getConnection = require('../server');
const sql = require('mssql');

class EngineerAllocationDetails {
    static tablename = 'engineer_allocation_details';

    static async getByParentId(parent_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('parent_id', sql.Int, parent_id)
                .query(`
                    SELECT * FROM ${this.tablename} 
                    WHERE engineer_allocation_id = @parent_id 
                    AND (is_deleted = 0 OR is_deleted IS NULL)
                `);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching engineer allocation details: ${error.message}`);
        }
    }

    static async getByEngineerId(engineer_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('engineer_id', sql.Int, engineer_id)
                .query(`
                    SELECT 
                        ead.*,
                        ea.customer_name,
                        ea.branch_location,
                        ea.contact_person,
                        ea.mobile_num,
                        ea.allocation_num,
                        ea.service_call_num,
                        FORMAT(sa.planned_visit_date, 'yyyy-MM-dd') as planned_visit_date,
                        sa.planned_visit_time,
                        sa.expected_work_duration
                    FROM ${this.tablename} ead
                    INNER JOIN engineer_allocation ea ON ead.engineer_allocation_id = ea.id
                    LEFT JOIN schedule_availability sa ON ead.engineer_allocation_id = sa.engineer_allocation_id
                    WHERE (ead.assigned_engineer_id = @engineer_id OR ead.reassign_engineer_id = @engineer_id)
                    AND (ead.is_deleted = 0 OR ead.is_deleted IS NULL)
                    AND (ea.is_deleted = 0 OR ea.is_deleted IS NULL)
                    ORDER BY sa.planned_visit_date DESC
                `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching engineer allocations by engineer ID: ${error.message}`);
        }
    }

    static async insertOrUpdate(allocation_id, data, userId, req, transaction) {
        try {
            const pool = await getConnection(req);
            
            const checkResult = await pool.request()
                .input('parent_id', sql.Int, allocation_id)
                .query(`
                    SELECT id FROM ${this.tablename} 
                    WHERE engineer_allocation_id = @parent_id 
                    AND (is_deleted = 0 OR is_deleted IS NULL)
                `);

            let request = transaction ? new sql.Request(transaction) : pool.request();
            
            request
                .input('engineer_allocation_id', sql.Int, allocation_id)
                .input('assigned_engineer_id', sql.Int, data.assigned_engineer_id || null)
                .input('assigned_engineer_name', sql.NVarChar, data.assigned_engineer?.name || data.assigned_engineer_name || null)
                .input('support_team', sql.NVarChar, data.support_team || null)
                .input('team_size', sql.Int, data.team_size || 0)
                .input('service_instruction', sql.NVarChar, data.service_instruction || null)
                .input('reassign_engineer_id', sql.Int, data.reassign_engineer_id || null)
                .input('reassign_engineer_name', sql.NVarChar, data.reassign_engineer?.name || data.reassign_engineer_name || null)
                .input('reassign_reason', sql.NVarChar, data.reassign_reason || null)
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
                            assigned_engineer_id = @assigned_engineer_id,
                            assigned_engineer_name = @assigned_engineer_name,
                            support_team = @support_team,
                            team_size = @team_size,
                            service_instruction = @service_instruction,
                            reassign_engineer_id = @reassign_engineer_id,
                            reassign_engineer_name = @reassign_engineer_name,
                            reassign_reason = @reassign_reason,
                            updated_by = @updated_by,
                            updated_at = @updated_at
                        WHERE id = @id
                    `);
                return id;
            } else {
                const result = await request.query(`
                    INSERT INTO ${this.tablename} (
                        engineer_allocation_id,
                        assigned_engineer_id, assigned_engineer_name,
                        support_team, team_size, service_instruction,
                        reassign_engineer_id, reassign_engineer_name, reassign_reason,
                        created_by, created_at, updated_by, updated_at
                    ) VALUES (
                        @engineer_allocation_id,
                        @assigned_engineer_id, @assigned_engineer_name,
                        @support_team, @team_size, @service_instruction,
                        @reassign_engineer_id, @reassign_engineer_name, @reassign_reason,
                        @created_by, @created_at, @updated_by, @updated_at
                    );
                    SELECT SCOPE_IDENTITY() AS id;
                `);
                return result.recordset[0].id;
            }
        } catch (error) {
            console.error('Error inserting/updating engineer allocation details:', error);
            throw new Error(`Error inserting/updating engineer allocation details: ${error.message}`);
        }
    }

    static async reallocate(allocation_id, data, userId, req) {
        try {
            const pool = await getConnection(req);
            
            const result = await pool.request()
                .input('allocation_id', sql.Int, allocation_id)
                .input('reassign_engineer_id', sql.Int, data.reassign_engineer_id)
                .input('reassign_engineer_name', sql.NVarChar, data.reassign_engineer_name)
                .input('reassign_reason', sql.NVarChar, data.reassign_reason || null)
                .input('updated_by', sql.Int, userId)
                .input('updated_at', sql.DateTime, new Date())
                .query(`
                    UPDATE ${this.tablename}
                    SET 
                        reassign_engineer_id = @reassign_engineer_id,
                        reassign_engineer_name = @reassign_engineer_name,
                        reassign_reason = @reassign_reason,
                        updated_by = @updated_by,
                        updated_at = @updated_at
                    WHERE engineer_allocation_id = @allocation_id
                `);
            
            return result;
        } catch (error) {
            throw new Error(`Error reallocating engineer: ${error.message}`);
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
            throw new Error(`Error soft-deleting engineer allocation details: ${error.message}`);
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
                    WHERE engineer_allocation_id = @parent_id
                `);
        } catch (error) {
            throw new Error(`Error soft-deleting engineer allocation details by parent ID: ${error.message}`);
        }
    }
}

module.exports = EngineerAllocationDetails;