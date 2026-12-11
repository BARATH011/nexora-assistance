const getConnection = require('../server');
const sql = require('mssql');

class SpareRequirements {
    static tablename = 'spare_request_requirements';

    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`SELECT * FROM ${this.tablename} WHERE is_deleted = 0 OR is_deleted IS NULL`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching spare requirements: ${error.message}`);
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
            throw new Error(`Error fetching spare requirement by ID: ${error.message}`);
        }
    }

    static async getByParentId(parent_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('parent_id', sql.Int, parent_id)
                .query(`
                    SELECT * FROM ${this.tablename} 
                    WHERE spare_request_id = @parent_id 
                    AND (is_deleted = 0 OR is_deleted IS NULL)
                    ORDER BY sl_no
                `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching spare requirements by parent ID: ${error.message}`);
        }
    }

    static async getBySelectedId(requestIds, req) {
        try {
            const pool = await getConnection(req);
            const request = pool.request();

            let query = `
                SELECT A.*, B.name as spare_name, B.item_code as spare_code 
                FROM ${this.tablename} AS A 
                LEFT JOIN items AS B ON A.spare_id = B.id 
                WHERE (A.is_deleted = 0 OR A.is_deleted IS NULL)
                AND A.spare_request_id IN (${requestIds.map((_, index) => '@id' + index).join(', ')})
                ORDER BY A.sl_no
            `;

            requestIds.forEach((id, index) => {
                request.input('id' + index, sql.Int, id);
            });

            const result = await request.query(query);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching spare requirements by selected IDs: ${error.message}`);
        }
    }

    static async insertMultiple(request_id, items, userId, req, transaction) {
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
                if (data.spare_name && data.spare_name !== '') {
                    const checkResult = await pool.request()
                        .input('id', sql.Int, data.id)
                        .query(`
                            SELECT id FROM ${this.tablename} WHERE id = @id
                        `);

                    let request = transaction ? new sql.Request(transaction) : pool.request();
                    
                    // Calculate amount if qty and unit_price are provided
                    const qty = safeParseFloat(data.quantity, 1);
                    const unit_price = safeParseFloat(data.unit_price, 0);
                    const amount = qty * unit_price;
                    
                    request
                        .input('id', sql.Int, data.id)
                        .input('spare_request_id', sql.Int, request_id)
                        .input('sl_no', sql.Int, safeParseInt(data.sl_no, 1))
                        .input('spare_id', sql.Int, safeParseInt(data.spare_id))
                        .input('spare_code', sql.NVarChar, safeString(data.spare_code))
                        .input('spare_name', sql.NVarChar, data.spare_name)
                        .input('quantity', sql.Float, qty)
                        .input('unit_price', sql.Float, unit_price)
                        .input('amount', sql.Float, amount)
                        .input('is_billable', sql.NVarChar, data.is_billable || 'Yes')
                        .input('unit', sql.NVarChar, data.unit || 'PCS')
                        .input('created_by', sql.Int, userId)
                        .input('created_at', sql.DateTime, new Date())
                        .input('updated_by', sql.Int, userId)
                        .input('updated_at', sql.DateTime, new Date());

                    if (checkResult.recordset.length > 0 && data.id) {
                        await request.query(`
                            UPDATE ${this.tablename} SET
                                spare_request_id = @spare_request_id,
                                sl_no = @sl_no,
                                spare_id = @spare_id,
                                spare_code = @spare_code,
                                spare_name = @spare_name,
                                quantity = @quantity,
                                unit_price = @unit_price,
                                amount = @amount,
                                is_billable = @is_billable,
                                unit = @unit,
                                updated_by = @updated_by,
                                updated_at = @updated_at
                            WHERE id = @id AND (is_deleted = 0 OR is_deleted IS NULL)
                        `);
                    } else {
                        await request.query(`
                            INSERT INTO ${this.tablename} (
                                spare_request_id, sl_no, spare_id, spare_code,
                                spare_name, quantity, unit_price, amount,
                                is_billable, unit,
                                created_by, created_at, updated_by, updated_at
                            ) VALUES (
                                @spare_request_id, @sl_no, @spare_id, @spare_code,
                                @spare_name, @quantity, @unit_price, @amount,
                                @is_billable, @unit,
                                @created_by, @created_at, @updated_by, @updated_at
                            )
                        `);
                    }
                }
            }
            return true;
        } catch (error) {
            console.error('Error inserting/updating spare requirements:', error);
            throw new Error(`Error inserting/updating spare requirements: ${error.message}`);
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
            throw new Error(`Error soft-deleting spare requirement: ${error.message}`);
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
                    WHERE spare_request_id = @parent_id
                `);
        } catch (error) {
            throw new Error(`Error soft-deleting spare requirements by parent ID: ${error.message}`);
        }
    }
}

module.exports = SpareRequirements;