const getConnection = require('../server');
const sql = require('mssql');

class InstallReqItems {
    static tablename = 'installation_request_items';

    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`SELECT * FROM ${this.tablename} WHERE is_deleted = 0 OR is_deleted IS NULL`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching installation request items: ${error.message}`);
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
            throw new Error(`Error fetching installation request item by ID: ${error.message}`);
        }
    }

    static async getByParentId(parent_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('parent_id', sql.Int, parent_id)
                .query(`
                    SELECT A.*,B.name as item_name FROM ${this.tablename} A
                    LEFT JOIN items AS B ON A.item_id = B.id 
                    WHERE install_req_id = @parent_id 
                    AND (is_deleted = 0 OR is_deleted IS NULL)
                    ORDER BY id
                `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching installation request items by parent ID: ${error.message}`);
        }
    }

    static async getBySelectedId(installReqIds, req) {
        try {
            const pool = await getConnection(req);
            const request = pool.request();

            let query = `
                SELECT A.*, B.name as item_name, B.item_code, C.name as uom_name 
                FROM ${this.tablename} AS A 
                LEFT JOIN items AS B ON A.item_id = B.id 
                LEFT JOIN uom_groups AS C ON A.uom_code = C.id 
                WHERE (A.is_deleted = 0 OR A.is_deleted IS NULL)
                AND A.install_req_id IN (${installReqIds.map((_, index) => '@id' + index).join(', ')})
            `;

            installReqIds.forEach((id, index) => {
                request.input('id' + index, sql.Int, id);
            });

            const result = await request.query(query);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching installation request items by selected IDs: ${error.message}`);
        }
    }

    static async insertMultiple(install_req_id, items, userId, req, transaction) {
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
                    // Check if item exists
                    const checkResult = await pool.request()
                        .input('id', sql.Int, data.id)
                        .query(`
                            SELECT id FROM ${this.tablename} WHERE id = @id
                        `);
                    if (data.motor_warranty_period_end_date == "NaN-NaN-NaN" ||data.motor_warranty_period_end_date =="N/A" || !data.motor_warranty_period_end_date) {
                        data.motor_warranty_period_end_date = null;
                    }
                    if (data.other_parts_warranty_period_end_date == "NaN-NaN-NaN" ||data.other_parts_warranty_period_end_date=="N/A" || !data.other_parts_warranty_period_end_date) {
                        data.other_parts_warranty_period_end_date = null;
                    }
                    if (data.motor_warranty_period_start_date == "NaN-NaN-NaN" ||data.motor_warranty_period_start_date=="N/A" || !data.motor_warranty_period_start_date) {
                        data.motor_warranty_period_start_date = null;
                    }
                    if (data.other_parts_warranty_period_start_date == "NaN-NaN-NaN" ||data.other_parts_warranty_period_start_date=="N/A" || !data.other_parts_warranty_period_start_date) {
                        data.other_parts_warranty_period_start_date = null;
                    }

                    let request = transaction ? new sql.Request(transaction) : pool.request();

                    request
                        .input('id', sql.Int, data.id)
                        .input('install_req_id', sql.Int, install_req_id)
                        .input('item_id', sql.Int, safeParseInt(data.item_id))
                        .input('item_no', sql.NVarChar, data.item_no)
                        .input('item_code', sql.NVarChar, safeString(data.item_code))
                        .input('description', sql.NVarChar, safeString(data.description))
                        .input('uom_code', sql.NVarChar, safeString(data.uom_code))
                        .input('so_qty', sql.Float, safeParseFloat(data.so_qty))
                        .input('invoice_qty', sql.Float, safeParseFloat(data.invoice_qty, 0))
                        .input('remarks', sql.NVarChar, safeString(data.remarks))
                        .input('created_by', sql.Int, userId)
                        .input('created_at', sql.DateTime, new Date())
                        .input('updated_by', sql.Int, userId)
                        .input('updated_at', sql.DateTime, new Date())
                        .input('motor_warranty', sql.Int, data.motor_warranty || null)
                        .input('other_parts_warranty', sql.Int, data.other_parts_warranty || null)
                        .input('motor_warranty_period_end_date', sql.Date, data.motor_warranty_period_end_date || null)
                        .input('other_parts_warranty_period_end_date', sql.Date, data.other_parts_warranty_period_end_date || null)
                        .input('motor_warranty_period_start_date', sql.Date, data.motor_warranty_period_start_date || null)
                        .input('other_parts_warranty_period_start_date', sql.Date, data.other_parts_warranty_period_start_date || null)
                        .input('base_id', sql.Int, data.base_id || null)
                        .input('base_line_id', sql.Int, data.base_line_id || null)
                        .input('base_type', sql.NVarChar, data.base_type || null)

                    if (checkResult.recordset.length > 0 && data.id) {
                        // Update existing item
                        await request.query(`
                            UPDATE ${this.tablename} SET
                                install_req_id = @install_req_id,
                                item_id = @item_id,
                                item_no = @item_no,
                                item_code = @item_code,
                                description = @description,
                                uom_code = @uom_code,
                                so_qty = @so_qty,
                                invoice_qty = @invoice_qty,
                                remarks = @remarks,
                                updated_by = @updated_by,
                                updated_at = @updated_at,
                                 motor_warranty = @motor_warranty,
                            other_parts_warranty = @other_parts_warranty,
                            motor_warranty_period_end_date = @motor_warranty_period_end_date,
                            other_parts_warranty_period_end_date = @other_parts_warranty_period_end_date,
                            motor_warranty_period_start_date=@motor_warranty_period_start_date,
                            other_parts_warranty_period_start_date=@other_parts_warranty_period_start_date,
                            base_id=@base_id,
                            base_line_id=@base_line_id,
                            base_type=@base_type
                            WHERE id = @id AND (is_deleted = 0 OR is_deleted IS NULL)
                        `);
                    } else {
                        // Insert new item
                        await request.query(`
                            INSERT INTO ${this.tablename} (
                                install_req_id, item_id, item_no, item_code, description,
                                uom_code, so_qty, invoice_qty, remarks,
                                created_by, created_at, updated_by, updated_at,motor_warranty,
                            other_parts_warranty,motor_warranty_period_end_date,other_parts_warranty_period_end_date,
                            motor_warranty_period_start_date,other_parts_warranty_period_start_date,base_id,base_line_id,
                            base_type
                            ) VALUES (
                                @install_req_id, @item_id, @item_no, @item_code, @description,
                                @uom_code, @so_qty, @invoice_qty, @remarks,
                                @created_by, @created_at, @updated_by, @updated_at,@motor_warranty,
                            @other_parts_warranty,@motor_warranty_period_end_date,@other_parts_warranty_period_end_date,
                            @motor_warranty_period_start_date,@other_parts_warranty_period_start_date,@base_id,@base_line_id,
                            @base_type
                            )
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
            throw new Error(`Error soft-deleting installation request item: ${error.message}`);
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
                    WHERE install_req_id = @parent_id
                `);
        } catch (error) {
            throw new Error(`Error soft-deleting installation request items by parent ID: ${error.message}`);
        }
    }
}

module.exports = InstallReqItems;