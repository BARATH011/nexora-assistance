const getConnection = require('../server');
const sql = require('mssql');

class ServiceCallEquipment {
    static tablename = 'service_call_equipment';

    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`SELECT * FROM ${this.tablename} WHERE is_deleted = 0 OR is_deleted IS NULL`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching service call equipment: ${error.message}`);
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
            throw new Error(`Error fetching service call equipment by ID: ${error.message}`);
        }
    }

    static async getByParentId(parent_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('parent_id', sql.Int, parent_id)
                .query(`
                    SELECT A.*, B.name AS item_name, B.item_code
                    FROM ${this.tablename} AS A
                    LEFT JOIN items AS B ON A.item_id = B.id
                    WHERE A.service_call_id = @parent_id 
                    AND (A.is_deleted = 0 OR A.is_deleted IS NULL)
                    ORDER BY A.s_no
                `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching service call equipment by parent ID: ${error.message}`);
        }
    }

    static async getBySelectedId(callIds, req) {
        try {
            const pool = await getConnection(req);
            const request = pool.request();

            let query = `
                SELECT A.*, B.name as item_name, B.item_code, C.name as uom_name 
                FROM ${this.tablename} AS A 
                LEFT JOIN items AS B ON A.item_id = B.id 
                LEFT JOIN uom_groups AS C ON A.uom = C.id 
                WHERE (A.is_deleted = 0 OR A.is_deleted IS NULL)
                AND A.service_call_id IN (${callIds.map((_, index) => '@id' + index).join(', ')})
                ORDER BY A.s_no
            `;

            callIds.forEach((id, index) => {
                request.input('id' + index, sql.Int, id);
            });

            const result = await request.query(query);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching service call equipment by selected IDs: ${error.message}`);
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
            const insertedIds = [];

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
                        .input('service_call_id', sql.Int, service_call_id)
                        .input('s_no', sql.NVarChar, safeString(data.s_no))
                        .input('item_id', sql.Int, safeParseInt(data.item_id))
                        .input('item_no', sql.NVarChar, data.item_no)
                        .input('item_code', sql.NVarChar, safeString(data.item_code))
                        .input('description', sql.NVarChar, safeString(data.description))
                        .input('model', sql.NVarChar, safeString(data.model))
                        .input('uom', sql.NVarChar, safeString(data.uom))
                        .input('so_qty', sql.Float, safeParseFloat(data.so_qty))
                        .input('invoice_qty', sql.Float, safeParseFloat(data.invoice_qty, 0))
                        .input('remarks', sql.NVarChar, safeString(data.remarks))
                        .input('created_by', sql.Int, userId)
                        .input('created_at', sql.DateTime, new Date())
                        .input('updated_by', sql.Int, userId)
                        .input('updated_at', sql.DateTime, new Date())
                        .input('motor_warranty_type', sql.Int, data.motor_warranty_type)
                        .input('other_parts_warranty_type', sql.Int, data.other_parts_warranty_type)
                        .input('motor_Spare_request', sql.Int, data.motor_Spare_request)
                        .input('other_parts_Spare_request', sql.Int, data.other_parts_Spare_request)
                        .input('motor_spare_item_id', sql.Int, data.motor_spare_item_id)
                        .input('other_parts_spare_item_id', sql.Int, data.other_parts_spare_item_id)
                        .input('motor_spare_item_no', sql.NVarChar, data.motor_spare_item_no)
                        .input('other_parts_spare_item_no', sql.NVarChar, data.other_parts_spare_item_no)
                        .input('motor_spare_item_name', sql.NVarChar, data.motor_spare_item_name)
                        .input('other_parts_spare_item_name', sql.NVarChar, data.other_parts_spare_item_name)
                        .input('motor_spare_qty', sql.Int, data.motor_spare_qty)
                        .input('other_parts_spare_qty', sql.Int, data.other_parts_spare_qty)
                        .input('motor_spare_cost', sql.Decimal(18, 6), data.motor_spare_cost)
                        .input('other_parts_spare_cost', sql.Decimal(18, 6), data.other_parts_spare_cost)
                        .input('base_type', sql.NVarChar, data.base_type)
                        .input('base_id', sql.Int, data.base_id)
                        .input('base_line_id', sql.Int, data.base_line_id)
                    let result;
                    if (checkResult.recordset.length > 0 && data.id) {
                        result = await request.query(`
                            UPDATE ${this.tablename} SET
                                service_call_id = @service_call_id,
                                s_no = @s_no,
                                item_id = @item_id,
                                item_no = @item_no,
                                item_code = @item_code,
                                description = @description,
                                model = @model,
                                uom = @uom,
                                so_qty = @so_qty,
                                invoice_qty = @invoice_qty,
                                remarks = @remarks,
                                updated_by = @updated_by,
                                updated_at = @updated_at,
                                motor_warranty_type=@motor_warranty_type,
                                other_parts_warranty_type=@other_parts_warranty_type,
                                motor_Spare_request=@motor_Spare_request,
                                other_parts_Spare_request=@other_parts_Spare_request,
                                motor_spare_item_id=@motor_spare_item_id,
                                other_parts_spare_item_id=@other_parts_spare_item_id,
                                motor_spare_item_no=@motor_spare_item_no,
                                other_parts_spare_item_no=@other_parts_spare_item_no,
                                motor_spare_item_name=@motor_spare_item_name,
                                other_parts_spare_item_name=@other_parts_spare_item_name,
                                motor_spare_qty=@motor_spare_qty,
                                other_parts_spare_qty=@other_parts_spare_qty,
                                motor_spare_cost=@motor_spare_cost,
                                other_parts_spare_cost=@other_parts_spare_cost,
                                base_type=@base_type,
                                base_id=@base_id,
                                base_line_id=@base_line_id
                            WHERE id = @id AND (is_deleted = 0 OR is_deleted IS NULL)
                        `);
                        insertedIds.push(data.id);
                    } else {
                        result = await request.query(`
                            INSERT INTO ${this.tablename} (
                                service_call_id, s_no, item_id, item_no, item_code,
                                description, model, uom, so_qty, invoice_qty,
                                remarks, created_by, created_at, updated_by, updated_at,
                                motor_warranty_type,other_parts_warranty_type,
                                motor_Spare_request,other_parts_Spare_request,
                                motor_spare_item_id,other_parts_spare_item_id,
                                motor_spare_item_no,other_parts_spare_item_no,
                                motor_spare_item_name,other_parts_spare_item_name,
                                motor_spare_qty,other_parts_spare_qty,
                                motor_spare_cost,other_parts_spare_cost,base_type,base_id,base_line_id
                            ) VALUES (
                                @service_call_id, @s_no, @item_id, @item_no, @item_code,
                                @description, @model, @uom, @so_qty, @invoice_qty,
                                @remarks, @created_by, @created_at, @updated_by, @updated_at,
                                @motor_warranty_type,@other_parts_warranty_type,
                                @motor_Spare_request,@other_parts_Spare_request,
                                @motor_spare_item_id,@other_parts_spare_item_id,
                                @motor_spare_item_no,@other_parts_spare_item_no,
                                @motor_spare_item_name,@other_parts_spare_item_name,
                                @motor_spare_qty,@other_parts_spare_qty,
                                @motor_spare_cost,@other_parts_spare_cost,
                                @base_type,@base_id,@base_line_id
                            ); SELECT SCOPE_IDENTITY() AS id;
                        `);
                        const newId = result.recordset[0].id;
                        insertedIds.push(newId);
                    }
                }
            }
            return insertedIds;
        } catch (error) {
            console.error('Error inserting/updating service call equipment:', error);
            throw new Error(`Error inserting/updating service call equipment: ${error.message}`);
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
            throw new Error(`Error soft-deleting service call equipment: ${error.message}`);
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
                    WHERE service_call_id = @parent_id
                `);
        } catch (error) {
            throw new Error(`Error soft-deleting service call equipment by parent ID: ${error.message}`);
        }
    }
}

module.exports = ServiceCallEquipment;