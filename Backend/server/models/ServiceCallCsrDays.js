const getConnection = require('../server');
const sql = require('mssql');

class ServiceCallCsrDays {
    static tablename = 'service_call_csr_days';

    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`
                    SELECT id, service_call_id,
                        FORMAT(planned_date, 'yyyy-MM-dd') as planned_date,
                        FORMAT(actual_visit_date, 'yyyy-MM-dd') as actual_visit_date,
                        engineer_id, engineer_name, remarks,
                        created_by, created_at, updated_by, updated_at
                    FROM ${this.tablename}
                `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching service call CSR days: ${error.message}`);
        }
    }

    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`
                    SELECT id, service_call_id,
                        FORMAT(planned_date, 'yyyy-MM-dd') as planned_date,
                        FORMAT(actual_visit_date, 'yyyy-MM-dd') as actual_visit_date,
                        engineer_id, engineer_name, remarks,
                        created_by, created_at, updated_by, updated_at
                    FROM ${this.tablename}
                    WHERE id = @id
                `);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching service call CSR day by ID: ${error.message}`);
        }
    }

    static async getlastEnggname(service_call_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('service_call_id', sql.Int, service_call_id)
                .query(`
                    SELECT engineer_id, engineer_name
                    FROM ${this.tablename}
                    WHERE service_call_id = @service_call_id
                    ORDER BY id DESC
                `);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching service call CSR day by ID: ${error.message}`);
        }
    }

    static async getByParentId(parent_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('parent_id', sql.Int, parent_id)
                .query(`
                    SELECT id, service_call_id,
                        FORMAT(planned_date, 'yyyy-MM-dd') as planned_date,
                        FORMAT(actual_visit_date, 'yyyy-MM-dd') as actual_visit_date,
                        engineer_id, engineer_name, remarks,
                        created_by, created_at, updated_by, updated_at
                    FROM ${this.tablename}
                    WHERE service_call_id = @parent_id
                    ORDER BY id
                `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching service call CSR days by parent ID: ${error.message}`);
        }
    }

    static async insertMultiple(service_call_id, items, userId, req, transaction) {
        try {
            function safeParseInt(value, defaultValue = null) {
                if (value === 'null' || value === null || value === undefined || value === '') {
                    return defaultValue;
                }
                const parsed = parseInt(value);
                return isNaN(parsed) ? defaultValue : parsed;
            }

            function safeString(value, defaultValue = null) {
                if (value === 'null' || value === null || value === undefined) {
                    return defaultValue;
                }
                return value.toString();
            }

            function safeDate(value) {
                if (!value || value === 'null' || value === 'NaN-NaN-NaN' || value === 'N/A') {
                    return null;
                }
                return value;
            }

            const pool = await getConnection(req);
            const insertedIds = [];

            for (const data of items) {
                if (data.planned_date || data.actual_visit_date || data.engineer_id) {
                    const checkResult = await pool.request()
                        .input('id', sql.Int, data.id || null)
                        .query(`
                            SELECT id FROM ${this.tablename} WHERE id = @id
                        `);

                    let request = transaction ? new sql.Request(transaction) : pool.request();

                    request
                        .input('id', sql.Int, data.id || null)
                        .input('service_call_id', sql.Int, service_call_id)
                        .input('planned_date', sql.Date, safeDate(data.planned_date))
                        .input('actual_visit_date', sql.Date, safeDate(data.actual_visit_date))
                        .input('engineer_id', sql.Int, safeParseInt(data.engineer_id))
                        .input('engineer_name', sql.NVarChar, safeString(data.engineer_name))
                        .input('remarks', sql.NVarChar, safeString(data.remarks))
                        .input('created_by', sql.Int, userId)
                        .input('created_at', sql.DateTime, new Date())
                        .input('updated_by', sql.Int, userId)
                        .input('updated_at', sql.DateTime, new Date());

                    let result;
                    if (checkResult.recordset.length > 0 && data.id) {
                        result = await request.query(`
                            UPDATE ${this.tablename} SET
                                service_call_id = @service_call_id,
                                planned_date = @planned_date,
                                actual_visit_date = @actual_visit_date,
                                engineer_id = @engineer_id,
                                engineer_name = @engineer_name,
                                remarks = @remarks,
                                updated_by = @updated_by,
                                updated_at = @updated_at
                            WHERE id = @id
                        `);
                        insertedIds.push(data.id);
                    } else {
                        result = await request.query(`
                            INSERT INTO ${this.tablename} (
                                service_call_id, planned_date, actual_visit_date, engineer_id, engineer_name,
                                remarks, created_by, created_at, updated_by, updated_at
                            ) VALUES (
                                @service_call_id, @planned_date, @actual_visit_date, @engineer_id, @engineer_name,
                                @remarks, @created_by, @created_at, @updated_by, @updated_at
                            );
                            SELECT SCOPE_IDENTITY() AS id;
                        `);
                        const newId = result.recordset[0].id;
                        insertedIds.push(newId);
                    }
                }
            }
            return insertedIds;
        } catch (error) {
            console.error('Error inserting/updating service call CSR days:', error);
            throw new Error(`Error inserting/updating service call CSR days: ${error.message}`);
        }
    }

    static async delete(id, req, transaction = null) {
        try {
            const pool = await getConnection(req);
            const request = transaction ? transaction.request() : pool.request();

            await request
                .input('id', sql.Int, id)
                .query(`
                    DELETE FROM ${this.tablename}
                    WHERE id = @id
                `);
        } catch (error) {
            throw new Error(`Error deleting service call CSR day: ${error.message}`);
        }
    }

    static async deleteByParentId(parent_id, req, transaction = null) {
        try {
            const pool = await getConnection(req);
            const request = transaction ? transaction.request() : pool.request();

            await request
                .input('parent_id', sql.Int, parent_id)
                .query(`
                    DELETE FROM ${this.tablename}
                    WHERE service_call_id = @parent_id
                `);
        } catch (error) {
            throw new Error(`Error deleting service call CSR days by parent ID: ${error.message}`);
        }
    }
}

module.exports = ServiceCallCsrDays;
