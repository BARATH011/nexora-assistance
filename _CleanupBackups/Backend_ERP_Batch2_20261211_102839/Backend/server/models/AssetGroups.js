const getConnection = require('../server');
const sql = require('mssql');

class AssetGroups {
    static tablename = 'asset_groups';

    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
            return result.recordset;
        } catch (err) {
            console.error('Error fetching asset groups:', err);
            throw new Error('Error fetching asset groups');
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
            console.error('Error fetching asset group by ID:', err);
            throw new Error('Error fetching asset group by ID');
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
                .query(`
                    INSERT INTO ${this.tablename} (
                        name,  created_by,  uom_group_id, planning_method_id, procurement_method_id, order_interval_id, order_multiple, minimum_order_qty, lead_time, tolerance_days, valuation_method_id
                    ) VALUES (
                        @name,  @created_by, @uom_group_id, @planning_method_id, @procurement_method_id, @order_interval_id, @order_multiple, @minimum_order_qty, @lead_time, @tolerance_days, @valuation_method_id
                    );SELECT SCOPE_IDENTITY() AS id
                `);
            return result.recordset[0].id;
        } catch (err) {
            console.error('Error creating asset group:', err);
            throw new Error('Error creating asset group');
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
                        valuation_method_id = @valuation_method_id
                    WHERE id = @id
                `);
            return result.recordset;
        } catch (err) {
            console.error('Error updating asset group:', err);
            throw new Error('Error updating asset group');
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
            console.error('Error deleting asset group:', err);
            throw new Error('Error deleting asset group');
        }
    }
}

module.exports = AssetGroups;
