const getConnection = require('../server');
const sql = require('mssql');

class ItemGroups {
    static tablename = 'item_groups';

    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
            return result.recordset;
        } catch (err) {
            console.error('Error fetching item groups:', err);
            throw new Error('Error fetching item groups');
        }
    }
    static async getAllDropDown(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT id, name FROM ${this.tablename} where is_active=1`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all positions: ${error}`);
        }
    }

    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT * FROM ${this.tablename} WHERE id = @id`);
            return result.recordset[0];
        } catch (err) {
            console.error('Error fetching item group by ID:', err);
            throw new Error('Error fetching item group by ID');
        }
    }

    static async getByIds(ids, req) {
        if (!ids || ids.length === 0) return [];
    
        try {
            const pool = await getConnection(req);
            
            // Convert array to a comma-separated string for SQL IN clause
            const idList = ids.join(',');
    
            const result = await pool.request()
                .query(`SELECT * FROM ${this.tablename} WHERE id IN (${idList})`);
            
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching vendors by IDs: ${error.message}`);
        }
    }
    static async getByName(name, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('name', sql.NVarChar, name)
                .query(`SELECT * FROM ${this.tablename} WHERE name = @name`);
            return result.recordset[0]?.id;
        } catch (err) {
            console.error('Error fetching item group by name:', err);
            throw new Error('Error fetching item group by name');
        }
    }

    static async create(data, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('name', sql.VarChar, data.name)
                //.input('is_active', sql.TinyInt, data.is_active)
                .input('created_by', sql.Int, data.created_by)
                // .input('created_at', sql.DateTime, data.created_at || new Date())
                // .input('updated_by', sql.Int, data.updated_by)
                //  .input('updated_at', sql.DateTime, data.updated_at || new Date())
                .input('uom_group_id', sql.Int, data.uom_group_id)
                .input('planning_method_id', sql.Int, data.planning_method_id)
                .input('procurement_method_id', sql.Int, data.procurement_method_id)
                .input('order_interval_id', sql.Int, data.order_interval_id)
                .input('order_multiple', sql.Int, data.order_multiple)
                .input('minimum_order_qty', sql.Int, data.minimum_order_qty)
                .input('lead_time', sql.NVarChar, data.lead_time)
                .input('tolerance_days', sql.Int, data.tolerance_days)
                .input('valuation_method_id', sql.Int, data.valuation_method_id)
                .input('profit_percent', sql.Float, data.profit_percent)
                .query(`
                    INSERT INTO ${this.tablename} (
                        name,  created_by,  uom_group_id, planning_method_id, procurement_method_id, 
                        order_interval_id, order_multiple, minimum_order_qty, lead_time, tolerance_days,
                         valuation_method_id,profit_percent
                    ) VALUES (
                        @name,  @created_by, @uom_group_id, @planning_method_id, @procurement_method_id,
                         @order_interval_id, @order_multiple, @minimum_order_qty, @lead_time, @tolerance_days,
                          @valuation_method_id,@profit_percent
                    );SELECT SCOPE_IDENTITY() AS id
                `);
            return result.recordset[0].id;
        } catch (err) {
            console.error('Error creating item group:', err);
            throw new Error('Error creating item group');
        }
    }

    static async update(id, data, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                .input('name', sql.VarChar, data.name)
                .input('is_active', sql.TinyInt, data.is_active)
                // .input('created_by', sql.Int, data.created_by)
                //.input('created_at', sql.DateTime, data.created_at)
                .input('updated_by', sql.Int, data.updated_by)
                // .input('updated_at', sql.DateTime, data.updated_at || new Date())
                .input('uom_group_id', sql.Int, data.uom_group_id)
                .input('planning_method_id', sql.Int, data.planning_method_id)
                .input('procurement_method_id', sql.Int, data.procurement_method_id)
                .input('order_interval_id', sql.Int, data.order_interval_id)
                .input('order_multiple', sql.Int, data.order_multiple)
                .input('minimum_order_qty', sql.Int, data.minimum_order_qty)
                .input('lead_time', sql.NVarChar, data.lead_time)
                .input('tolerance_days', sql.Int, data.tolerance_days)
                .input('valuation_method_id', sql.Int, data.valuation_method_id)
                .input('profit_percent', sql.Float, data.profit_percent)

                .query(`
                    UPDATE ${this.tablename} SET
                        name = @name,
                        is_active = @is_active,
                       
                        updated_by = @updated_by,
                      
                        uom_group_id = @uom_group_id,
                        planning_method_id = @planning_method_id,
                        procurement_method_id = @procurement_method_id,
                        order_interval_id = @order_interval_id,
                        order_multiple = @order_multiple,
                        minimum_order_qty = @minimum_order_qty,
                        lead_time = @lead_time,
                        tolerance_days = @tolerance_days,
                        valuation_method_id = @valuation_method_id,
                        profit_percent=@profit_percent
                    WHERE id = @id
                `);
            return result.recordset;
        } catch (err) {
            console.error('Error updating item group:', err);
            throw new Error('Error updating item group');
        }
    }

    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('id', sql.Int, id)
                .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
            return result.recordset;
        } catch (err) {
            console.error('Error deleting item group:', err);
            throw new Error('Error deleting item group');
        }
    }

    static async checkDuplicate(data, req) {
        try {
            let query = `SELECT COUNT(*) AS count FROM ${this.tablename} WHERE  name = @name`;
            if (data.id) {
                query += ` AND id != @id`; // Exclude current record in case of update
            }

            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, data.id || null)
                .input('name', sql.VarChar(sql.MAX), data.name)
                .query(query);
            return result.recordset[0].count;
        } catch (error) {
            throw new Error(`Error fetching Item group by checkDuplicate: ${error.message}`);
        }
    }
}

module.exports = ItemGroups;
