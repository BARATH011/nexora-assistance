const getConnection = require('../server');
const sql = require('mssql');

class InstallationCompletionItems {
    static tablename = 'installation_completion_items';

    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`SELECT * FROM ${this.tablename} WHERE is_deleted = 0 OR is_deleted IS NULL`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching installation completion items: ${error.message}`);
        }
    }

    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`
                    SELECT * FROM ${this.tablename} 
                    WHERE id = @id AND (is_deleted = 0 OR is_deleted IS NULL)
                `);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching installation completion item by ID: ${error.message}`);
        }
    }

    static async getByParentId(parent_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('parent_id', sql.Int, parent_id)
                .query(`
                        SELECT T0.*, T1.motor_warranty_period_start_date, T1.other_parts_warranty_period_start_date,
                        T1.motor_warranty_period_end_date, T1.other_parts_warranty_period_end_date
                        FROM installation_completion_items T0
                        INNER JOIN installation_request_items T1 ON T1.id = T0.base_line_id
                        WHERE T0.installation_completion_id = @parent_id
                        AND (T0.is_deleted = 0 OR T0.is_deleted IS NULL)
                        ORDER BY T0.id;
                `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching installation completion items by parent ID: ${error.message}`);
        }
    }

    static async getBySelectedId(completionIds, req) {
        try {
            const pool = await getConnection(req);
            const request = pool.request();

            let query = `
                SELECT A.*, B.name as item_name, B.item_code, C.name as uom_name 
                FROM ${this.tablename} AS A 
                LEFT JOIN items AS B ON A.item_id = B.id 
                LEFT JOIN uom_groups AS C ON A.uom_code = C.id 
                WHERE (A.is_deleted = 0 OR A.is_deleted IS NULL)
                AND A.installation_completion_id IN (${completionIds.map((_, index) => '@id' + index).join(', ')})
            `;

            completionIds.forEach((id, index) => {
                request.input('id' + index, sql.Int, id);
            });

            const result = await request.query(query);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching installation completion items by selected IDs: ${error.message}`);
        }
    }

    static async insertMultiple(completion_id, items, userId, req, transaction) {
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

            for (const data of items) {
                if (data.item_no && data.item_no !== '') {
                    const checkResult = await pool.request()
                        .input('id', sql.Int, data.id)
                        .query(`
                            SELECT id FROM ${this.tablename} WHERE id = @id
                        `);

                    let request = transaction ? new sql.Request(transaction) : pool.request();

                    request
                        .input('id', sql.Int, data.id)
                        .input('installation_completion_id', sql.Int, completion_id)
                        .input('item_id', sql.Int, safeParseInt(data.item_id))
                        .input('item_no', sql.NVarChar, data.item_no)
                        .input('model', sql.NVarChar, safeString(data.model))
                        .input('item_code', sql.NVarChar, safeString(data.item_code))
                        .input('description', sql.NVarChar, safeString(data.description))
                        .input('uom_code', sql.NVarChar, safeString(data.uom_code))
                        .input('so_qty', sql.Float, safeParseFloat(data.so_qty))
                        .input('invoice_qty', sql.Float, safeParseFloat(data.invoice_qty, 0))
                        .input('installed_qty', sql.Float, safeParseFloat(data.installed_qty, 0))
                        .input('remarks', sql.NVarChar, safeString(data.remarks))
                        .input('created_by', sql.Int, userId)
                        .input('created_at', sql.DateTime, new Date())
                        .input('updated_by', sql.Int, userId)
                        .input('updated_at', sql.DateTime, new Date())
                        .input('base_id', sql.Int, data.base_id || null)
                        .input('base_line_id', sql.Int, data.base_line_id || null)
                        .input('base_type', sql.NVarChar, data.base_type || null);

                    if (checkResult.recordset.length > 0 && data.id) {
                        await request.query(`
                            UPDATE ${this.tablename} SET
                                installation_completion_id = @installation_completion_id,
                                item_id = @item_id,
                                item_no = @item_no,
                                model = @model,
                                item_code = @item_code,
                                description = @description,
                                uom_code = @uom_code,
                                so_qty = @so_qty,
                                invoice_qty = @invoice_qty,
                                installed_qty = @installed_qty,
                                remarks = @remarks,
                                updated_by = @updated_by,
                                updated_at = @updated_at,
                                base_id=@base_id,
                                base_line_id=@base_line_id,
                                base_type=@base_type
                            WHERE id = @id AND (is_deleted = 0 OR is_deleted IS NULL)
                        `);
                    } else {
                        await request.query(`
                            INSERT INTO ${this.tablename} (
                                installation_completion_id, item_id, item_no, model, item_code, description,
                                uom_code, so_qty, invoice_qty, installed_qty, remarks,
                                created_by, created_at, updated_by, updated_at,base_id,
                                base_line_id,base_type
                            ) VALUES (
                                @installation_completion_id, @item_id, @item_no, @model, @item_code, @description,
                                @uom_code, @so_qty, @invoice_qty, @installed_qty, @remarks,
                                @created_by, @created_at, @updated_by, @updated_at,@base_id,
                                @base_line_id,@base_type
                            )
                        `);
                    }
                }
            }
            return true;
        } catch (error) {
            console.error('Error inserting/updating installation completion items:', error);
            throw new Error(`Error inserting/updating installation completion items: ${error.message}`);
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
            throw new Error(`Error soft-deleting installation completion item: ${error.message}`);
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
            throw new Error(`Error soft-deleting installation completion items by parent ID: ${error.message}`);
        }
    }
}

module.exports = InstallationCompletionItems;