const getConnection = require('../server');
const sql = require('mssql');

class Install_Com_Assign_Engg {
    static tablename = 'installation_completion_assigned_engineer';

    static async create(pid, Engg_data, created_by, req, transaction) {
        try {
            const pool = await getConnection(req);
            const request = transaction ? new sql.Request(transaction) : pool.request();
            let result
            for (const data of Engg_data) {
                result = await request
                    .input('id', sql.Int, data.id || null)
                    .input('installation_completion_id', sql.Int, pid || null)
                    .input('emp_id', sql.Int, data.emp_id || null)
                    .input('emp_no', sql.NVarChar, data.emp_no || null)
                    .input('emp_name', sql.NVarChar, data.emp_name || null)
                    .input('team_lead', sql.NVarChar, data.team_lead || null)
                    .input('team_lead_id', sql.Int, data.team_lead_id || null)
                    .input('manager_id', sql.Int, data.manager_id || null)
                    .input('created_by', sql.Int, created_by)
                    .input('created_at', sql.DateTime, new Date())
                    .query(`
                    INSERT INTO ${this.tablename} (
                        installation_completion_id, emp_id, emp_no, emp_name, team_lead, team_lead_id,
                        manager_id, created_by, created_at
                    ) VALUES (
                        @installation_completion_id, @emp_id, @emp_no, @emp_name, @team_lead, @team_lead_id,
                        @manager_id, @created_by, @created_at
                    );
                    SELECT SCOPE_IDENTITY() AS id;
                `);
            }

            return result.recordset;
        } catch (error) {
            throw new Error(`Error creating installation assignment: ${error.message}`);
        }
    }

    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`
                    SELECT 
                        *
                    FROM ${this.tablename} 
                    WHERE is_deleted = 0 OR is_deleted IS NULL
                    ORDER BY id DESC
                `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching installation assignments: ${error.message}`);
        }
    }

    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`
                    SELECT  
                       *
                    FROM ${this.tablename} 
                    WHERE id = @id AND (is_deleted = 0 OR is_deleted IS NULL)
                `);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching installation assignment by ID: ${error.message}`);
        }
    }

    static async getByParentId(parent, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('installation_completion_id', sql.Int, parent)
                .query(`
                    SELECT  
                       *
                    FROM ${this.tablename} 
                    WHERE installation_completion_id = @installation_completion_id AND (is_deleted = 0 OR is_deleted IS NULL)
                `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching installation assignment by ID: ${error.message}`);
        }
    }

    static async insertMultiple(pid, Engg_data, created_by, req, transaction) {
        try {
            function safeParseInt(value, defaultValue = null) {
                if (value === 'null' || value === null || value === undefined || value === '') {
                    return defaultValue;
                }
                const parsed = parseInt(value);
                return isNaN(parsed) ? defaultValue : parsed;
            }

            function safeParseFloat(value, defaultValue = null) {
                if (value === 'null' || value === null || value === undefined || value === '') {
                    return defaultValue;
                }
                const parsed = parseFloat(value);
                return isNaN(parsed) ? defaultValue : parsed;
            }

            function safeString(value, defaultValue = '') {
                if (value === 'null' || value === null || value === undefined) {
                    return defaultValue;
                }
                return value.toString();
            }

            const pool = await getConnection(req);

            for (const data of Engg_data) {
                if (data.emp_id && data.emp_id !== '') {
                    // Check if item exists
                    const checkResult = await pool.request()
                        .input('id', sql.Int, data.id)
                        .query(`
                            SELECT id FROM ${this.tablename} WHERE id = @id
                        `);

                    let request = transaction ? new sql.Request(transaction) : pool.request();

                    request
                        .input('id', sql.Int, data.id || null)
                        .input('installation_completion_id', sql.Int, pid || null)
                        .input('emp_id', sql.Int, data.emp_id || null)
                        .input('emp_no', sql.NVarChar, data.emp_no || null)
                        .input('emp_name', sql.NVarChar, data.emp_name || null)
                        .input('team_lead', sql.NVarChar, data.team_lead || null)
                        .input('team_lead_id', sql.Int, data.team_lead_id || null)
                        .input('manager_id', sql.Int, data.manager_id || null)
                        .input('created_by', sql.Int, created_by)
                        .input('created_at', sql.DateTime, new Date())
                        .input('updated_by', sql.Int, created_by)
                        .input('updated_at', sql.DateTime, new Date());

                    if (checkResult.recordset.length > 0 && data.id) {
                        // Update existing item
                        await request.query(`
                            UPDATE ${this.tablename} SET
                            installation_completion_id = @installation_completion_id,
                            emp_id = @emp_id,
                            emp_no = @emp_no,
                            emp_name = @emp_name,
                            team_lead = @team_lead,
                            team_lead_id = @team_lead_id,
                            manager_id = @manager_id,
                            updated_by = @updated_by,
                            updated_at = @updated_at
                            WHERE id = @id AND (is_deleted = 0 OR is_deleted IS NULL)
                        `);
                    } else {
                        // Insert new item
                        await request.query(`
                            INSERT INTO ${this.tablename} (
                               installation_completion_id, emp_id, emp_no, emp_name, team_lead, team_lead_id,
                        manager_id, created_by, created_at
                            ) VALUES (
                                  @installation_completion_id, @emp_id, @emp_no, @emp_name, @team_lead, @team_lead_id,
                        @manager_id, @created_by, @created_at
                            );SELECT SCOPE_IDENTITY() AS id;
                        `);
                    }
                }
            }
            return true;
        } catch (error) {
            console.error('Error inserting/updating installation request items:', error);
            throw new Error(`Error inserting/updating installation request items: ${error.message}`);
        }
    }


    static async getByEngineerId(engineer_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('engineer_id', sql.Int, engineer_id)
                .query(`
                    SELECT 
                        id, assignment_num, customer_name,
                        FORMAT(assignment_date, 'yyyy-MM-dd') as assignment_date,
                        priority, status,
                        FORMAT(planned_installation_date, 'yyyy-MM-dd') as planned_installation_date,
                        installation_address
                    FROM ${this.tablename} 
                    WHERE assigned_engineer_id = @engineer_id 
                    AND (is_deleted = 0 OR is_deleted IS NULL)
                    AND status IN ('Open', 'Pending', 'Approved', 'In Progress')
                    ORDER BY planned_installation_date ASC
                `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching installation assignments by engineer ID: ${error.message}`);
        }
    }

    static async getLastItem(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`
                    SELECT TOP 1 assignment_num 
                    FROM ${this.tablename} 
                    WHERE (is_deleted = 0 OR is_deleted IS NULL)
                    ORDER BY id DESC
                `);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching last installation assignment: ${error.message}`);
        }
    }

    static async update(id, engineers, req, transaction) {
        try {
            const pool = await getConnection(req);
            const request = transaction ? new sql.Request(transaction) : pool.request();
            for (const data of engineers) {
                await request
                    .input('id', sql.Int, data.id)
                    .input('installation_completion_id', sql.Int, data.installation_completion_id || null)
                    .input('emp_id', sql.Int, data.emp_id || null)
                    .input('emp_no', sql.NVarChar, data.emp_no || null)
                    .input('emp_name', sql.NVarChar, data.emp_name || null)
                    .input('team_lead', sql.NVarChar, data.team_lead || null)
                    .input('team_lead_id', sql.Int, data.team_lead_id || null)
                    .input('manager_id', sql.Int, data.manager_id || null)
                    .input('updated_by', sql.Int, data.updated_by)
                    .input('updated_at', sql.DateTime, new Date())
                    .query(`
                    UPDATE ${this.tablename}
                    SET 
                        installation_completion_id = @installation_completion_id,
                        emp_id = @emp_id,
                        emp_no = @emp_no,
                        emp_name = @emp_name,
                        team_lead = @team_lead,
                        team_lead_id = @team_lead_id,
                        manager_id = @manager_id,
                        updated_by = @updated_by,
                        updated_at = @updated_at
                    WHERE id = @id
                `);
            }
        } catch (error) {
            throw new Error(`Error updating installation assignment: ${error.message}`);
        }
    }

    static async updateParentStatus(id, status, userId, req, transaction) {
        try {
            const pool = await getConnection(req);
            const request = transaction ? new sql.Request(transaction) : pool.request();

            await request
                .input('id', sql.Int, id)
                .input('status', sql.NVarChar, status)
                .input('updated_by', sql.Int, userId)
                .input('updated_at', sql.DateTime, new Date())
                .query(`
                    UPDATE ${this.tablename}
                    SET 
                        status = @status,
                        updated_by = @updated_by,
                        updated_at = @updated_at
                    WHERE id = @id
                `);
        } catch (error) {
            throw new Error(`Error updating installation assignment status: ${error.message}`);
        }
    }

    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            await pool.request()
                .input('id', sql.Int, id)
                .query(`
                    UPDATE ${this.tablename}
                    SET is_deleted = 1
                    WHERE id = @id
                `);
        } catch (error) {
            throw new Error(`Error deleting installation assignment: ${error.message}`);
        }
    }



    static async getAllOpenDropDown(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`
                    SELECT 
                        id,
                        assignment_num + ' - ' + customer_name as name
                    FROM ${this.tablename} 
                    WHERE status IN ('Open', 'Pending', 'Approved')
                    AND (is_deleted = 0 OR is_deleted IS NULL)
                    ORDER BY id DESC
                `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching open installation assignments: ${error.message}`);
        }
    }
}

module.exports = Install_Com_Assign_Engg;