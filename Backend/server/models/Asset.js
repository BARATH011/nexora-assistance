const  getConnection  = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');
 
class Asset {
     

    static async create(data, userId, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
            .input('item_code', sql.NVarChar, data.item_code)
            .input('item_no', sql.NVarChar, data.item_no)
            .input('name', sql.NVarChar, data.name)
            .input('foreign_name', sql.NVarChar, data.foreign_name)
            .input('item_type_id', sql.Int, data.item_type_id)
            .input('item_group_id', sql.Int, data.item_group_id)
            .input('uom_group_id', sql.Int, data.uom_group_id)
            .input('price_list_id', sql.Int, data.price_list_id)
            .input('unit_price', sql.Float, data.unit_price) // Changed to unit_price
            .input('manufacturer_id', sql.Int, data.manufacturer_id)
            .input('item_listed', sql.NVarChar, data.item_listed)
            .input('additional_identifier', sql.NVarChar, data.additional_identifier)
            .input('shipping_type_id', sql.Int, data.shipping_type_id)
            .input('manage_itemby_id', sql.Int, data.manage_itemby_id)
            .input('manage_method', sql.NVarChar, data.manage_method)
            .input('p_prefered_vendor_id', sql.Int, data.p_prefered_vendor_id)
            .input('p_catalog_no', sql.NVarChar, data.p_catalog_no)
            .input('p_uom_name', sql.NVarChar, data.p_uom_name)
            .input('p_items_per_unit', sql.NVarChar, data.p_items_per_unit)
            .input('p_packaging_uom_name', sql.NVarChar, data.p_packaging_uom_name)
            .input('p_quantity_per_pack', sql.Int, data.p_quantity_per_pack)
            .input('p_customs_group_id', sql.Int, data.p_customs_group_id)
            .input('p_tax_group_id', sql.Int, data.p_tax_group_id)
            .input('p_length', sql.Int, data.p_length)
            .input('p_width', sql.Int, data.p_width)
            .input('p_height', sql.Int, data.p_height)
            .input('p_weight', sql.Int, data.p_weight)
            .input('p_factor1', sql.NVarChar, data.p_factor1)
            .input('p_factor2', sql.NVarChar, data.p_factor2)
            .input('p_factor3', sql.NVarChar, data.p_factor3)
            .input('p_factor4', sql.NVarChar, data.p_factor4)
            .input('s_tax_group_id', sql.Int, data.s_tax_group_id)
            .input('s_uom_name', sql.NVarChar, data.s_uom_name)
            .input('s_item_per_unit', sql.Int, data.s_item_per_unit)
            .input('s_packaging_uom_name', sql.NVarChar, data.s_packaging_uom_name)
            .input('s_quantity_per_pack', sql.Int, data.s_quantity_per_pack)
            .input('s_width', sql.Int, data.s_width)
            .input('s_height', sql.Int, data.s_height)
            .input('s_volume', sql.Int, data.s_volume)
            .input('s_weight', sql.Int, data.s_weight)
            .input('s_factor1', sql.NVarChar, data.s_factor1)
            .input('s_factor2', sql.NVarChar, data.s_factor2)
            .input('s_factor3', sql.NVarChar, data.s_factor3)
            .input('s_factor4', sql.NVarChar, data.s_factor4)
            .input('i_gl_account_id', sql.Int, data.i_gl_account_id)
            .input('i_uom_name', sql.NVarChar, data.i_uom_name)
            .input('i_weight', sql.Int, data.i_weight)
            .input('i_valuation_method_id', sql.Int, data.i_valuation_method_id)
            .input('i_purchasing_uom', sql.NVarChar, data.i_purchasing_uom)
            .input('i_minimum', sql.Int, data.i_minimum)
            .input('i_maximum', sql.Int, data.i_maximum)
            .input('pl_planning_method_id', sql.Int, data.pl_planning_method_id)
            .input('pl_procurement_method_id', sql.Int, data.pl_procurement_method_id)
            .input('pl_order_interval_id', sql.Int, data.pl_order_interval_id)
            .input('pl_order_multiple', sql.Int, data.pl_order_multiple)
            .input('pl_minimum_order_qty', sql.Int, data.pl_minimum_order_qty)
            .input('pl_lead_time', sql.Int, data.pl_lead_time)
            .input('pl_tolerance_days', sql.Int, data.pl_tolerance_days)
            .input('pr_issue_method_id', sql.Int, data.pr_issue_method_id)
            .input('pr_bom_type', sql.NVarChar, data.pr_bom_type)
            .input('pr_item_components_no', sql.Int, data.pr_item_components_no)
            .input('pr_resource_components_no', sql.Int, data.pr_resource_components_no)
            .input('pr_route_stages_no', sql.Int, data.pr_route_stages_no)
            .input('pr_production_std_cost', sql.Int, data.pr_production_std_cost)
            .input('created_by', sql.Int, userId)
            .query(`
                INSERT INTO assets (
                    item_code, item_no, name, foreign_name, item_type_id, item_group_id, uom_group_id, price_list_id, unit_price, manufacturer_id, item_listed, additional_identifier,
                    shipping_type_id, manage_itemby_id, manage_method, p_prefered_vendor_id, p_catalog_no, p_uom_name, p_items_per_unit, p_packaging_uom_name, p_quantity_per_pack,
                    p_customs_group_id, p_tax_group_id, p_length, p_width, p_height, p_weight, p_factor1, p_factor2, p_factor3, p_factor4, s_tax_group_id, s_uom_name,
                    s_item_per_unit, s_packaging_uom_name, s_quantity_per_pack, s_width, s_height, s_volume, s_weight, s_factor1, s_factor2, s_factor3, s_factor4,
                    i_gl_account_id, i_uom_name, i_weight, i_valuation_method_id, i_purchasing_uom, i_minimum, i_maximum, pl_planning_method_id, pl_procurement_method_id,
                    pl_order_interval_id, pl_order_multiple, pl_minimum_order_qty, pl_lead_time, pl_tolerance_days, pr_issue_method_id, pr_bom_type, pr_item_components_no,
                    pr_resource_components_no, pr_route_stages_no, pr_production_std_cost, created_by
                ) VALUES (
                    @item_code, @item_no, @name, @foreign_name, @item_type_id, @item_group_id, @uom_group_id, @price_list_id, @unit_price, @manufacturer_id, @item_listed, @additional_identifier,
                    @shipping_type_id, @manage_itemby_id, @manage_method, @p_prefered_vendor_id, @p_catalog_no, @p_uom_name, @p_items_per_unit, @p_packaging_uom_name, @p_quantity_per_pack,
                    @p_customs_group_id, @p_tax_group_id, @p_length, @p_width, @p_height, @p_weight, @p_factor1, @p_factor2, @p_factor3, @p_factor4, @s_tax_group_id, @s_uom_name,
                    @s_item_per_unit, @s_packaging_uom_name, @s_quantity_per_pack, @s_width, @s_height, @s_volume, @s_weight, @s_factor1, @s_factor2, @s_factor3, @s_factor4,
                    @i_gl_account_id, @i_uom_name, @i_weight, @i_valuation_method_id, @i_purchasing_uom, @i_minimum, @i_maximum, @pl_planning_method_id, @pl_procurement_method_id,
                    @pl_order_interval_id, @pl_order_multiple, @pl_minimum_order_qty, @pl_lead_time, @pl_tolerance_days, @pr_issue_method_id, @pr_bom_type, @pr_item_components_no,
                    @pr_resource_components_no, @pr_route_stages_no, @pr_production_std_cost, @created_by
                )
            `);
        return result;
        } catch (error) {
            throw new Error(`Error creating assets: ${error.message}`);
        }
    }

    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query('SELECT * FROM assets WHERE id = @id');
               // console.log('cost_center',result.recordset[0]);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching assets by ID: ${error.message}`);
        }
    }

    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query('SELECT * FROM assets');
                const recordset = result.recordset;
                // let perPage = 10;
                // const totalRecords = recordset.length
                // const totalPages = Math.ceil(totalRecords / perPage);
                // return {
                //     records: recordset,
                //     totalPages: totalPages,
                //     totalRecords: totalRecords,
                //     currentPage: currentPage,
                //     perPage: perPage
                //   };

                return recordset;
           
        } catch (error) {
            throw new Error(`Error fetching all cost centers: ${error.message}`);
        }
    }

    static async getByItemlistId(item_listed_id, req){
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
            .input('item_listed_id', sql.Int, item_listed_id)
            .query(`SELECT * FROM assets where item_listed LIKE '%${item_listed_id}%' and is_active =1`);
            console.log(`SELECT * FROM assets where item_listed LIKE '%${item_listed_id}%' and is_active =1`)
            return result.recordset;
        //    const recordset = result.recordset;
        //    let perPage = 10;
        //    let currentPage = 1;
        //    const totalRecords = recordset.length
        //    const totalPages = Math.ceil(totalRecords / perPage);
        //    return {
        //        records: recordset,
        //        totalPages: totalPages,
        //        totalRecords: totalRecords,
        //        currentPage: currentPage,
        //        perPage: perPage
        //      };
          } catch (error) {
            throw new Error(`Error fetching assets: ${error.message}`);
          }
    }

    static async getAllDropDown(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query('SELECT id, name, item_no FROM assets where is_active=1');
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all positions: ${error}`);
        }
    }
    static async update(id, data, userId, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
         
            .input('id', sql.Int, id)
            .input('item_code', sql.NVarChar, data.item_code)
            .input('item_no', sql.NVarChar, data.item_no)
            .input('name', sql.NVarChar, data.name)
            .input('foreign_name', sql.NVarChar, data.foreign_name)
            .input('item_type_id', sql.Int, data.item_type_id)
            .input('item_group_id', sql.Int, data.item_group_id)
            .input('uom_group_id', sql.Int, data.uom_group_id)
            .input('price_list_id', sql.Int, data.price_list_id)
            .input('unit_price', sql.Float, data.unit_price) // Changed to unit_price
            .input('item_listed', sql.NVarChar, data.item_listed)
            .input('manufacturer_id', sql.Int, data.manufacturer_id)
            .input('additional_identifier', sql.NVarChar, data.additional_identifier)
            .input('shipping_type_id', sql.Int, data.shipping_type_id)
            .input('manage_itemby_id', sql.Int, data.manage_itemby_id)
            .input('manage_method', sql.NVarChar, data.manage_method)
            .input('p_prefered_vendor_id', sql.Int, data.p_prefered_vendor_id)
            .input('p_catalog_no', sql.NVarChar, data.p_catalog_no)
            .input('p_uom_name', sql.NVarChar, data.p_uom_name)
            .input('p_items_per_unit', sql.NVarChar, data.p_items_per_unit)
            .input('p_packaging_uom_name', sql.NVarChar, data.p_packaging_uom_name)
            .input('p_quantity_per_pack', sql.Int, data.p_quantity_per_pack)
            .input('p_customs_group_id', sql.Int, data.p_customs_group_id)
            .input('p_tax_group_id', sql.Int, data.p_tax_group_id)
            .input('p_length', sql.Int, data.p_length)
            .input('p_width', sql.Int, data.p_width)
            .input('p_height', sql.Int, data.p_height)
            .input('p_weight', sql.Int, data.p_weight)
            .input('p_factor1', sql.NVarChar, data.p_factor1)
            .input('p_factor2', sql.NVarChar, data.p_factor2)
            .input('p_factor3', sql.NVarChar, data.p_factor3)
            .input('p_factor4', sql.NVarChar, data.p_factor4)
            .input('s_tax_group_id', sql.Int, data.s_tax_group_id)
            .input('s_uom_name', sql.NVarChar, data.s_uom_name)
            .input('s_item_per_unit', sql.Int, data.s_item_per_unit)
            .input('s_packaging_uom_name', sql.NVarChar, data.s_packaging_uom_name)
            .input('s_quantity_per_pack', sql.Int, data.s_quantity_per_pack)
            .input('s_width', sql.Int, data.s_width)
            .input('s_height', sql.Int, data.s_height)
            .input('s_volume', sql.Int, data.s_volume)
            .input('s_weight', sql.Int, data.s_weight)
            .input('s_factor1', sql.NVarChar, data.s_factor1)
            .input('s_factor2', sql.NVarChar, data.s_factor2)
            .input('s_factor3', sql.NVarChar, data.s_factor3)
            .input('s_factor4', sql.NVarChar, data.s_factor4)
            .input('i_gl_account_id', sql.Int, data.i_gl_account_id)
            .input('i_uom_name', sql.NVarChar, data.i_uom_name)
            .input('i_weight', sql.Int, data.i_weight)
            .input('i_valuation_method_id', sql.Int, data.i_valuation_method_id)
            .input('i_purchasing_uom', sql.NVarChar, data.i_purchasing_uom)
            .input('i_minimum', sql.Int, data.i_minimum)
            .input('i_maximum', sql.Int, data.i_maximum)
            .input('pl_planning_method_id', sql.Int, data.pl_planning_method_id)
            .input('pl_procurement_method_id', sql.Int, data.pl_procurement_method_id)
            .input('pl_order_interval_id', sql.Int, data.pl_order_interval_id)
            .input('pl_order_multiple', sql.Int, data.pl_order_multiple)
            .input('pl_minimum_order_qty', sql.Int, data.pl_minimum_order_qty)
            .input('pl_lead_time', sql.Int, data.pl_lead_time)
            .input('pl_tolerance_days', sql.Int, data.pl_tolerance_days)
            .input('pr_issue_method_id', sql.Int, data.pr_issue_method_id)
            .input('pr_bom_type', sql.NVarChar, data.pr_bom_type)
            .input('pr_item_components_no', sql.Int, data.pr_item_components_no)
            .input('pr_resource_components_no', sql.Int, data.pr_resource_components_no)
            .input('pr_route_stages_no', sql.Int, data.pr_route_stages_no)
            .input('pr_production_std_cost', sql.Int, data.pr_production_std_cost)
            .input('updated_by', sql.Int, userId)
            .input('is_active', sql.TinyInt, data.is_active)
            .query(`
                UPDATE assets SET
                    item_code = @item_code,
                    item_no = @item_no,
                    name = @name,
                    foreign_name = @foreign_name,
                    item_type_id = @item_type_id,
                    item_group_id = @item_group_id,
                    uom_group_id = @uom_group_id,
                    price_list_id = @price_list_id,
                    unit_price = @unit_price,
                    item_listed = @item_listed,
                    manufacturer_id = @manufacturer_id,
                    additional_identifier = @additional_identifier,
                    shipping_type_id = @shipping_type_id,
                    manage_itemby_id = @manage_itemby_id,
                    manage_method = @manage_method,
                    p_prefered_vendor_id = @p_prefered_vendor_id,
                    p_catalog_no = @p_catalog_no,
                    p_uom_name = @p_uom_name,
                    p_items_per_unit = @p_items_per_unit,
                    p_packaging_uom_name = @p_packaging_uom_name,
                    p_quantity_per_pack = @p_quantity_per_pack,
                    p_customs_group_id = @p_customs_group_id,
                    p_tax_group_id = @p_tax_group_id,
                    p_length = @p_length,
                    p_width = @p_width,
                    p_height = @p_height,
                    p_weight = @p_weight,
                    p_factor1 = @p_factor1,
                    p_factor2 = @p_factor2,
                    p_factor3 = @p_factor3,
                    p_factor4 = @p_factor4,
                    s_tax_group_id = @s_tax_group_id,
                    s_uom_name = @s_uom_name,
                    s_item_per_unit = @s_item_per_unit,
                    s_packaging_uom_name = @s_packaging_uom_name,
                    s_quantity_per_pack = @s_quantity_per_pack,
                    s_width = @s_width,
                    s_height = @s_height,
                    s_volume = @s_volume,
                    s_weight = @s_weight,
                    s_factor1 = @s_factor1,
                    s_factor2 = @s_factor2,
                    s_factor3 = @s_factor3,
                    s_factor4 = @s_factor4,
                    i_gl_account_id = @i_gl_account_id,
                    i_uom_name = @i_uom_name,
                    i_weight = @i_weight,
                    i_valuation_method_id = @i_valuation_method_id,
                    i_purchasing_uom = @i_purchasing_uom,
                    i_minimum = @i_minimum,
                    i_maximum = @i_maximum,
                    pl_planning_method_id = @pl_planning_method_id,
                    pl_procurement_method_id = @pl_procurement_method_id,
                    pl_order_interval_id = @pl_order_interval_id,
                    pl_order_multiple = @pl_order_multiple,
                    pl_minimum_order_qty = @pl_minimum_order_qty,
                    pl_lead_time = @pl_lead_time,
                    pl_tolerance_days = @pl_tolerance_days,
                    pr_issue_method_id = @pr_issue_method_id,
                    pr_bom_type = @pr_bom_type,
                    pr_item_components_no = @pr_item_components_no,
                    pr_resource_components_no = @pr_resource_components_no,
                    pr_route_stages_no = @pr_route_stages_no,
                    pr_production_std_cost = @pr_production_std_cost,
                    is_active = @is_active, updated_by = @updated_by
                        WHERE id = @id`);
            return result;
        } catch (error) {
            throw new Error(`Error updating assets: ${error.message}`);
        }
    }

    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query('DELETE FROM assets WHERE id = @id');
            return result;
        } catch (error) {
            throw new Error(`Error deleting assets: ${error.message}`);
        }
    }
}

module.exports = Asset;
