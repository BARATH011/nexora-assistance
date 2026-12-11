const getConnection = require('../server');
const sql = require('mssql');

class ScheduleAvailability {
    static tablename = 'schedule_availability';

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
            throw new Error(`Error fetching schedule availability: ${error.message}`);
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
                .input('planned_visit_date', sql.Date, data.planned_visit_date || null)
                .input('planned_visit_time', sql.NVarChar, data.planned_visit_time || null)
                .input('expected_work_duration', sql.NVarChar, data.expected_work_duration || null)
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
                            planned_visit_date = @planned_visit_date,
                            planned_visit_time = @planned_visit_time,
                            expected_work_duration = @expected_work_duration,
                            remarks = @remarks,
                            updated_by = @updated_by,
                            updated_at = @updated_at
                        WHERE id = @id
                    `);
                return id;
            } else {
                const result = await request.query(`
                    INSERT INTO ${this.tablename} (
                        engineer_allocation_id,
                        planned_visit_date, planned_visit_time, expected_work_duration,
                        remarks, created_by, created_at, updated_by, updated_at
                    ) VALUES (
                        @engineer_allocation_id,
                        @planned_visit_date, @planned_visit_time, @expected_work_duration,
                        @remarks, @created_by, @created_at, @updated_by, @updated_at
                    );
                    SELECT SCOPE_IDENTITY() AS id;
                `);
                return result.recordset[0].id;
            }
        } catch (error) {
            console.error('Error inserting/updating schedule availability:', error);
            throw new Error(`Error inserting/updating schedule availability: ${error.message}`);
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
            throw new Error(`Error soft-deleting schedule availability: ${error.message}`);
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
            throw new Error(`Error soft-deleting schedule availability by parent ID: ${error.message}`);
        }
    }
}

module.exports = ScheduleAvailability;