const getConnection = require('../server');
const sql = require('mssql');

class ServiceAMCItems {
    static tablename = 'service_amc_items';

    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`SELECT * FROM ${this.tablename} WHERE is_deleted = 0 OR is_deleted IS NULL`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching service amc items: ${error.message}`);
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
            throw new Error(`Error fetching service amc items by ID: ${error.message}`);
        }
    }

    static async getByParentId(parent_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('parent_id', sql.Int, parent_id)
                .query(`
                    SELECT * FROM ${this.tablename} 
                    WHERE amc_id = @parent_id 
                    AND (is_deleted = 0 OR is_deleted IS NULL)
                    ORDER BY id
                `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching service amc items by parent ID: ${error.message}`);
        }
    }

    static async getBySelectedId(amcIds, req) {
        try {
            const pool = await getConnection(req);
            const request = pool.request();

            let query = `
                SELECT A.*, B.item_name AS item_master_name, B.item_no AS item_master_no, 
                       C.uom_name 
                FROM ${this.tablename} AS A 
                LEFT JOIN items AS B ON A.item_id = B.id 
                LEFT JOIN uom_groups AS C ON A.uom = C.id 
                WHERE (A.is_deleted = 0 OR A.is_deleted IS NULL)
                AND A.amc_id IN (${amcIds.map((_, index) => '@id' + index).join(', ')})
                ORDER BY A.id
            `;

            amcIds.forEach((id, index) => {
                request.input('id' + index, sql.Int, id);
            });

            const result = await request.query(query);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching service amc items by selected IDs: ${error.message}`);
        }
    }

    static async insertMultiple(amc_id, items, userId, req, transaction) {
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
                if (data.item_no && data.item_no !== '') {
                    // Check if record exists
                    const checkResult = await pool.request()
                        .input('id', sql.Int, data.id || null)
                        .query(`
                            SELECT id FROM ${this.tablename} WHERE id = @id
                        `);

                    let request = transaction ? new sql.Request(transaction) : pool.request();

                    request
                        .input('id', sql.Int, data.id || null)
                        .input('amc_id', sql.Int, amc_id)
                        .input('item_id', sql.Int, safeParseInt(data.item_id))
                        .input('item_no', sql.NVarChar, safeString(data.item_no))
                        .input('item_name', sql.NVarChar, safeString(data.item_name))
                        .input('uom', sql.Int, safeParseInt(data.uom))
                        .input('qty', sql.Int, safeParseInt(data.qty, 0))
                        .input('motor_warranty_period_start_date', sql.Date, safeDate(data.motor_warranty_period_start_date))
                        .input('motor_warranty_period_end_date', sql.Date, safeDate(data.motor_warranty_period_end_date))
                        .input('other_parts_warranty_period_start_date', sql.Date, safeDate(data.other_parts_warranty_period_start_date))
                        .input('other_parts_warranty_period_end_date', sql.Date, safeDate(data.other_parts_warranty_period_end_date))
                        .input('remarks', sql.NVarChar, safeString(data.remarks))
                        .input('base_type', sql.NVarChar, safeString(data.base_type))
                        .input('base_id', sql.Int, safeParseInt(data.base_id))
                        .input('base_line_id', sql.Int, safeParseInt(data.base_line_id))
                        .input('created_by', sql.Int, userId)
                        .input('created_at', sql.DateTime, new Date())
                        .input('updated_by', sql.Int, userId)
                        .input('updated_at', sql.DateTime, new Date());

                    let result;
                    if (checkResult.recordset.length > 0 && data.id) {
                        // UPDATE
                        result = await request.query(`
                            UPDATE ${this.tablename} SET
                                amc_id = @amc_id,
                                item_id = @item_id,
                                item_no = @item_no,
                                item_name = @item_name,
                                uom = @uom,
                                qty = @qty,
                                motor_warranty_period_start_date = @motor_warranty_period_start_date,
                                motor_warranty_period_end_date = @motor_warranty_period_end_date,
                                other_parts_warranty_period_start_date = @other_parts_warranty_period_start_date,
                                other_parts_warranty_period_end_date = @other_parts_warranty_period_end_date,
                                remarks = @remarks,
                                base_type = @base_type,
                                base_id = @base_id,
                                base_line_id = @base_line_id,
                                updated_by = @updated_by,
                                updated_at = @updated_at
                            WHERE id = @id AND (is_deleted = 0 OR is_deleted IS NULL)
                        `);
                        insertedIds.push(data.id);
                    } else {
                        // INSERT
                        result = await request.query(`
                            INSERT INTO ${this.tablename} (
                                amc_id, item_id, item_no, item_name, uom, qty,
                                motor_warranty_period_start_date, motor_warranty_period_end_date,
                                other_parts_warranty_period_start_date, other_parts_warranty_period_end_date,
                                remarks, base_type, base_id, base_line_id,
                                created_by, created_at, updated_by, updated_at
                            ) VALUES (
                                @amc_id, @item_id, @item_no, @item_name, @uom, @qty,
                                @motor_warranty_period_start_date, @motor_warranty_period_end_date,
                                @other_parts_warranty_period_start_date, @other_parts_warranty_period_end_date,
                                @remarks, @base_type, @base_id, @base_line_id,
                                @created_by, @created_at, @updated_by, @updated_at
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
            console.error('Error inserting/updating service amc items:', error);
            throw new Error(`Error inserting/updating service amc items: ${error.message}`);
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
            throw new Error(`Error soft-deleting service amc items: ${error.message}`);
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
                    WHERE amc_id = @parent_id
                `);
        } catch (error) {
            throw new Error(`Error soft-deleting service amc items by parent ID: ${error.message}`);
        }
    }
}

module.exports = ServiceAMCItems;