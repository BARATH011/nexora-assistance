const getConnection = require('../server');
const sql = require('mssql');

class PendingIssues {
    static tablename = 'installation_completion_issue';

    // ---------- helpers ----------
    static safeParseInt(value, defaultValue = null) {
        if (value === 'null' || value === null || value === undefined || value === '') {
            return defaultValue;
        }
        const parsed = parseInt(value);
        return isNaN(parsed) ? defaultValue : parsed;
    }

    static safeString(value, defaultValue = '') {
        if (value === 'null' || value === null || value === undefined) {
            return defaultValue;
        }
        return value.toString();
    }

    // ---------- reads ----------
    static async getByParentId(parent_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('parent_id', sql.Int, parent_id)
                .query(`
                    SELECT * FROM ${this.tablename}
                    WHERE completion_id = @parent_id
                    AND (is_deleted = 0 OR is_deleted IS NULL)
                    ORDER BY id
                `);

            const rows = result.recordset;
            return rows
        } catch (error) {
            throw new Error(`Error fetching pending issues by parent ID: ${error.message}`);
        }
    }

    // ---------- writes ----------
    static async insertOrUpdate(completion_id, data, userId, req, transaction) {
        try {
            const pool = await getConnection(req);
            // const issue_exists = this.safeParseInt(data.issue_exists);

            // Only rows with an item actually selected are persisted
            const validIssues = (data || []).filter(row => row.item_no && row.item_no !== '');

            for (const row of validIssues) {
                const checkResult = await pool.request()
                    .input('id', sql.Int, this.safeParseInt(row.id))
                    .query(`SELECT id FROM ${this.tablename} WHERE id = @id`);

                let request = transaction ? new sql.Request(transaction) : pool.request();
                console.log("Inserting/updating pending issue row:", row);
                request
                    .input('id', sql.Int, this.safeParseInt(row.id))
                    .input('completion_id', sql.Int, completion_id)
                    // .input('issue_exists', sql.Int, issue_exists)
                    .input('item_id', sql.Int, this.safeParseInt(row.item_id))
                    .input('item_no', sql.NVarChar, this.safeString(row.item_no))
                    .input('item_name', sql.NVarChar, this.safeString(row.item_name))
                    .input('issue_details', sql.NVarChar, this.safeString(row.issue_details))
                    .input('issue_status', sql.Int, this.safeParseInt(row.issue_status))
                    .input('issue_qty', sql.Decimal(18, 3), row.issue_qty === '' || row.issue_qty === null || row.issue_qty === undefined ? null : parseFloat(row.issue_qty))
                    .input('created_by', sql.Int, userId)
                    .input('created_at', sql.DateTime, new Date())
                    .input('updated_by', sql.Int, userId)
                    .input('updated_at', sql.DateTime, new Date());

                if (checkResult.recordset.length > 0 && row.id) {
                    await request.query(`
                        UPDATE ${this.tablename} SET
                            item_id = @item_id,
                            item_no = @item_no,
                            item_name = @item_name,
                            issue_details = @issue_details,
                            issue_status = @issue_status,
                            issue_qty = @issue_qty,
                            updated_by = @updated_by,
                            updated_at = @updated_at
                        WHERE id = @id AND (is_deleted = 0 OR is_deleted IS NULL)
                    `);
                } else {
                    await request.query(`
                        INSERT INTO ${this.tablename} (
                            completion_id, item_id, item_no, item_name,
                            issue_details, issue_status, issue_qty,
                            created_by, created_at, updated_by, updated_at
                        ) VALUES (
                            @completion_id, @item_id, @item_no, @item_name,
                            @issue_details, @issue_status, @issue_qty,
                            @created_by, @created_at, @updated_by, @updated_at
                        )
                    `);
                }
            }

            // If issue_exists is set to No/NA and there are no valid item rows left,
            // still record the flag so it isn't lost (edge case: user flips to "No" and clears items)
            if (validIssues.length === 0) {
                const existing = await pool.request()
                    .input('parent_id', sql.Int, completion_id)
                    .query(`
                        SELECT TOP 1 id FROM ${this.tablename}
                        WHERE completion_id = @parent_id
                        AND (is_deleted = 0 OR is_deleted IS NULL)
                    `);

                if (existing.recordset.length === 0) {
                    let flagRequest = transaction ? new sql.Request(transaction) : pool.request();
                    await flagRequest
                        .input('completion_id', sql.Int, completion_id)
                        // .input('issue_exists', sql.Int, issue_exists)
                        .input('created_by', sql.Int, userId)
                        .input('created_at', sql.DateTime, new Date())
                        .input('updated_by', sql.Int, userId)
                        .input('updated_at', sql.DateTime, new Date())
                        .query(`
                            INSERT INTO ${this.tablename} (
                                completion_id,
                                created_by, created_at, updated_by, updated_at
                            ) VALUES (
                                @completion_id,
                                @created_by, @created_at, @updated_by, @updated_at
                            )
                        `);
                }
            }

            return true;
        } catch (error) {
            console.error('Error inserting/updating pending issues:', error);
            throw new Error(`Error inserting/updating pending issues: ${error.message}`);
        }
    }

    // ---------- deletes ----------
    static async delete(id, req, transaction = null) {
        try {
            const pool = await getConnection(req);
            const request = transaction ? new sql.Request(transaction) : pool.request();

            await request
                .input('id', sql.Int, id)
                .query(`
                    UPDATE ${this.tablename}
                    SET is_deleted = 1
                    WHERE id = @id
                `);
        } catch (error) {
            throw new Error(`Error soft-deleting pending issue: ${error.message}`);
        }
    }

    static async deleteByParentId(parent_id, req, transaction = null) {
        try {
            const pool = await getConnection(req);
            const request = transaction ? new sql.Request(transaction) : pool.request();

            await request
                .input('parent_id', sql.Int, parent_id)
                .query(`
                    UPDATE ${this.tablename}
                    SET is_deleted = 1
                    WHERE completion_id = @parent_id
                `);
        } catch (error) {
            throw new Error(`Error soft-deleting pending issues by parent ID: ${error.message}`);
        }
    }
}

module.exports = PendingIssues;