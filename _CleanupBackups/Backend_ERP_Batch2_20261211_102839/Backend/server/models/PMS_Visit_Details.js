const getConnection = require('../server');
const sql = require('mssql');

class ServicePMSVisitDetails {
    static tablename = 'pms_visit_details';

    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`SELECT * FROM ${this.tablename}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching PMS visit details: ${error.message}`);
        }
    }

    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`
                    SELECT * FROM ${this.tablename} 
                    WHERE id = @id
                `);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching PMS visit details by ID: ${error.message}`);
        }
    }

    static async getByParentId(parent_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('parent_id', sql.Int, parent_id)
                .query(`
                    SELECT * FROM ${this.tablename} 
                    WHERE pms_id = @parent_id 
                    ORDER BY id
                `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching PMS visit details by parent ID: ${error.message}`);
        }
    }

    static async getBySelectedId(pmsIds, req) {
        try {
            const pool = await getConnection(req);
            const request = pool.request();

            let query = `
                SELECT A.*, 
                FROM ${this.tablename} AS A 
                ORDER BY A.id
            `;

            pmsIds.forEach((id, index) => {
                request.input('id' + index, sql.Int, id);
            });

            const result = await request.query(query);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching PMS visit details by selected IDs: ${error.message}`);
        }
    }

    static async insertMultiple(pms_id, items, userId, req, transaction) {
        try {
            function safeParseInt(value, defaultValue = null) {
                if (value === 'null' || value === null || value === undefined || value === '') {
                    return defaultValue;
                }
                const parsed = parseInt(value);
                return isNaN(parsed) ? defaultValue : parsed;
            }

            function safeString(value, defaultValue = null) {
                if (value === 'null' || value === null || value === undefined || value === '') {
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
                if (data.planned_date || data.actual_date || data.engineer_id) {
                    // Check if record exists
                    const checkResult = await pool.request()
                        .input('id', sql.Int, data.id || null)
                        .query(`
                            SELECT id FROM ${this.tablename} WHERE id = @id
                        `);

                    let request = transaction ? new sql.Request(transaction) : pool.request();

                    request
                        .input('id', sql.Int, data.id || null)
                        .input('pms_id', sql.Int, pms_id)
                        .input('planned_date', sql.Date, safeDate(data.planned_date))
                        .input('actual_date', sql.Date, safeDate(data.actual_date))
                        .input('engineer_id', sql.Int, safeParseInt(data.engineer_id))
                        .input('engineer_name', sql.NVarChar, safeString(data.engineer_name))
                        .input('remarks', sql.NVarChar, safeString(data.remarks))
                        .input('status', sql.NVarChar, safeString(data.status))
                        .input('created_by', sql.Int, userId)
                        .input('created_at', sql.DateTime, new Date())
                        .input('updated_by', sql.Int, userId)
                        .input('updated_at', sql.DateTime, new Date());

                    let result;
                    if (checkResult.recordset.length > 0 && data.id) {
                        // UPDATE
                        result = await request.query(`
                            UPDATE ${this.tablename} SET
                                pms_id = @pms_id,
                                planned_date = @planned_date,
                                actual_date = @actual_date,
                                engineer_id = @engineer_id,
                                engineer_name = @engineer_name,
                                remarks = @remarks,
                                status = @status,
                                updated_by = @updated_by,
                                updated_at = @updated_at
                            WHERE id = @id
                        `);
                        insertedIds.push(data.id);
                    } else {
                        // INSERT
                        result = await request.query(`
                            INSERT INTO ${this.tablename} (
                                pms_id, planned_date, actual_date, engineer_id, engineer_name,
                                remarks, status, created_by, created_at, updated_by, updated_at
                            ) VALUES (
                                @pms_id, @planned_date, @actual_date, @engineer_id, @engineer_name,
                                @remarks, @status, @created_by, @created_at, @updated_by, @updated_at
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
            console.error('Error inserting/updating PMS visit details:', error);
            throw new Error(`Error inserting/updating PMS visit details: ${error.message}`);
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
            throw new Error(`Error deleting PMS visit details: ${error.message}`);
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
                    WHERE pms_id = @parent_id
                `);
        } catch (error) {
            throw new Error(`Error deleting PMS visit details by parent ID: ${error.message}`);
        }
    }
}

module.exports = ServicePMSVisitDetails;