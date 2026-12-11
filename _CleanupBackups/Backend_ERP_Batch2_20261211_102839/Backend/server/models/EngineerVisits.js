const getConnection = require('../server');
const sql = require('mssql');

class EngineerVisits {
    static tablename = 'service_execution_engineer_visits';

    static async getByParentId(parent_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('parent_id', sql.Int, parent_id)
                .query(`
                    SELECT * FROM ${this.tablename} 
                    WHERE service_execution_id = @parent_id 
                    AND (is_deleted = 0 OR is_deleted IS NULL)
                `);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching engineer visits: ${error.message}`);
        }
    }

    static async insertOrUpdate(execution_id, data, userId, req, transaction) {
        try {
            const pool = await getConnection(req);
            
            const checkResult = await pool.request()
                .input('parent_id', sql.Int, execution_id)
                .query(`
                    SELECT id FROM ${this.tablename} 
                    WHERE service_execution_id = @parent_id 
                    AND (is_deleted = 0 OR is_deleted IS NULL)
                `);

            let request = transaction ? new sql.Request(transaction) : pool.request();
            
            // Visit 1 data
            const visit1 = data.visit1 || {};
            // Visit 2 data
            const visit2 = data.visit2 || {};
            
            request
                .input('service_execution_id', sql.Int, execution_id)
                // Visit 1
                .input('visit1_engineer_id', sql.Int, visit1.engineer_id || null)
                .input('visit1_engineer_name', sql.NVarChar, visit1.engineer?.name || visit1.engineer_name || null)
                .input('visit1_travel_start_time', sql.NVarChar, visit1.travel_start_time || null)
                .input('visit1_arrival_time', sql.NVarChar, visit1.arrival_time || null)
                .input('visit1_work_start_time', sql.NVarChar, visit1.work_start_time || null)
                .input('visit1_work_end_time', sql.NVarChar, visit1.work_end_time || null)
                .input('visit1_total_hours', sql.NVarChar, visit1.total_hours || null)
                .input('visit1_problem_observed', sql.NVarChar, visit1.problem_observed || null)
                .input('visit1_root_cause', sql.NVarChar, visit1.root_cause || null)
                .input('visit1_action_taken', sql.NVarChar, visit1.action_taken || null)
                .input('visit1_equipment_status', sql.NVarChar, visit1.equipment_status || 'Working')
                .input('visit1_preventive_recommendation', sql.NVarChar, visit1.preventive_recommendation || null)
                .input('visit1_next_visit_required', sql.NVarChar, visit1.next_visit_required || 'No')
                .input('visit1_next_visit_date', sql.Date, visit1.next_visit_date || null)
                // Visit 2
                .input('visit2_engineer_id', sql.Int, visit2.engineer_id || null)
                .input('visit2_engineer_name', sql.NVarChar, visit2.engineer?.name || visit2.engineer_name || null)
                .input('visit2_travel_start_time', sql.NVarChar, visit2.travel_start_time || null)
                .input('visit2_arrival_time', sql.NVarChar, visit2.arrival_time || null)
                .input('visit2_work_start_time', sql.NVarChar, visit2.work_start_time || null)
                .input('visit2_work_end_time', sql.NVarChar, visit2.work_end_time || null)
                .input('visit2_total_hours', sql.NVarChar, visit2.total_hours || null)
                .input('visit2_problem_observed', sql.NVarChar, visit2.problem_observed || null)
                .input('visit2_root_cause', sql.NVarChar, visit2.root_cause || null)
                .input('visit2_action_taken', sql.NVarChar, visit2.action_taken || null)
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
                            visit1_engineer_id = @visit1_engineer_id,
                            visit1_engineer_name = @visit1_engineer_name,
                            visit1_travel_start_time = @visit1_travel_start_time,
                            visit1_arrival_time = @visit1_arrival_time,
                            visit1_work_start_time = @visit1_work_start_time,
                            visit1_work_end_time = @visit1_work_end_time,
                            visit1_total_hours = @visit1_total_hours,
                            visit1_problem_observed = @visit1_problem_observed,
                            visit1_root_cause = @visit1_root_cause,
                            visit1_action_taken = @visit1_action_taken,
                            visit1_equipment_status = @visit1_equipment_status,
                            visit1_preventive_recommendation = @visit1_preventive_recommendation,
                            visit1_next_visit_required = @visit1_next_visit_required,
                            visit1_next_visit_date = @visit1_next_visit_date,
                            visit2_engineer_id = @visit2_engineer_id,
                            visit2_engineer_name = @visit2_engineer_name,
                            visit2_travel_start_time = @visit2_travel_start_time,
                            visit2_arrival_time = @visit2_arrival_time,
                            visit2_work_start_time = @visit2_work_start_time,
                            visit2_work_end_time = @visit2_work_end_time,
                            visit2_total_hours = @visit2_total_hours,
                            visit2_problem_observed = @visit2_problem_observed,
                            visit2_root_cause = @visit2_root_cause,
                            visit2_action_taken = @visit2_action_taken,
                            updated_by = @updated_by,
                            updated_at = @updated_at
                        WHERE id = @id
                    `);
                return id;
            } else {
                const result = await request.query(`
                    INSERT INTO ${this.tablename} (
                        service_execution_id,
                        visit1_engineer_id, visit1_engineer_name, visit1_travel_start_time,
                        visit1_arrival_time, visit1_work_start_time, visit1_work_end_time,
                        visit1_total_hours, visit1_problem_observed, visit1_root_cause,
                        visit1_action_taken, visit1_equipment_status, visit1_preventive_recommendation,
                        visit1_next_visit_required, visit1_next_visit_date,
                        visit2_engineer_id, visit2_engineer_name, visit2_travel_start_time,
                        visit2_arrival_time, visit2_work_start_time, visit2_work_end_time,
                        visit2_total_hours, visit2_problem_observed, visit2_root_cause,
                        visit2_action_taken,
                        created_by, created_at, updated_by, updated_at
                    ) VALUES (
                        @service_execution_id,
                        @visit1_engineer_id, @visit1_engineer_name, @visit1_travel_start_time,
                        @visit1_arrival_time, @visit1_work_start_time, @visit1_work_end_time,
                        @visit1_total_hours, @visit1_problem_observed, @visit1_root_cause,
                        @visit1_action_taken, @visit1_equipment_status, @visit1_preventive_recommendation,
                        @visit1_next_visit_required, @visit1_next_visit_date,
                        @visit2_engineer_id, @visit2_engineer_name, @visit2_travel_start_time,
                        @visit2_arrival_time, @visit2_work_start_time, @visit2_work_end_time,
                        @visit2_total_hours, @visit2_problem_observed, @visit2_root_cause,
                        @visit2_action_taken,
                        @created_by, @created_at, @updated_by, @updated_at
                    );
                    SELECT SCOPE_IDENTITY() AS id;
                `);
                return result.recordset[0].id;
            }
        } catch (error) {
            console.error('Error inserting/updating engineer visits:', error);
            throw new Error(`Error inserting/updating engineer visits: ${error.message}`);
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
            throw new Error(`Error soft-deleting engineer visits: ${error.message}`);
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
                    WHERE service_execution_id = @parent_id
                `);
        } catch (error) {
            throw new Error(`Error soft-deleting engineer visits by parent ID: ${error.message}`);
        }
    }
}

module.exports = EngineerVisits;