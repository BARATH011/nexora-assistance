const getConnection = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');
const DocumentNumbering = require('./DocumentNumbering');
const XLSX = require('xlsx');
const path = require('path');
// const Stocks = require('./stocks');
class Items {
    static tablename = 'items';

    static async create(data, userId, req) {
        try {
            console.log('installation_required',data.installation_required)
            const pool = await getConnection(req);
            let result = await pool.request()
                // 🧾 Existing fields
                .input('item_code', sql.NVarChar, data.item_code?.toString())
                .input('item_no', sql.NVarChar, data.item_no)
                .input('name', sql.NVarChar, data.name)
                .input('foreign_name', sql.NVarChar, data.foreign_name)
                .input('item_type_id', sql.Int, data.item_type_id)
                .input('item_group_id', sql.Int, data.item_group_id || null)
                .input('uom_group_id', sql.Int, data.uom_group_id || null)
                .input('price_list_id', sql.Int, parseInt(data.price_list_id) || null)
                .input(
                    'unit_price',
                    sql.Float,
                    data.unit_price !== undefined && data.unit_price !== null && data.unit_price !== ''
                        ? parseFloat(data.unit_price)
                        : 0.0
                )
                .input('item_listed', sql.NVarChar, data.item_listed)
                .input('manufacturer_id', sql.Int, parseInt(data.manufacturer_id) || null)
                .input('msdc', sql.NVarChar, data.msdc || null)
                .input('additional_identifier', sql.NVarChar, data.additional_identifier || null)
                .input('shipping_type_id', sql.Int, parseInt(data.shipping_type_id) || null)
                .input('manage_itemby_id', sql.Int, parseInt(data.manage_itemby_id) || null)
                .input('manage_method', sql.NVarChar, data.manage_method || null)
                .input('p_prefered_vendor_id', sql.Int, parseInt(data.p_prefered_vendor_id) || null)
                .input('p_catalog_no', sql.NVarChar, data.p_catalog_no || null)
                .input('p_uom_name', sql.NVarChar, data.p_uom_name || null)
                .input('p_items_per_unit', sql.NVarChar, data.p_items_per_unit || null)
                .input('p_packaging_uom_name', sql.NVarChar, data.p_packaging_uom_name || null)
                .input('p_quantity_per_pack', sql.Int, parseInt(data.p_quantity_per_pack) || null)
                .input('p_customs_group_id', sql.Int, parseInt(data.p_customs_group_id) || null)
                .input('p_tax_group_id', sql.Int, parseInt(data.p_tax_group_id) || null)
                .input('p_length', sql.Int, parseInt(data.p_length) || null)
                .input('p_width', sql.Int, parseInt(data.p_width) || null)
                .input('p_height', sql.Int, parseInt(data.p_height) || null)
                .input('p_weight', sql.Int, parseInt(data.p_weight) || null)
                .input('p_factor1', sql.NVarChar, data.p_factor1 || null)
                .input('p_factor2', sql.NVarChar, data.p_factor2 || null)
                .input('p_factor3', sql.NVarChar, data.p_factor3 || null)
                .input('p_factor4', sql.NVarChar, data.p_factor4 || null)
                .input('s_tax_group_id', sql.Int, parseInt(data.s_tax_group_id) || null)
                .input('s_uom_name', sql.NVarChar, data.s_uom_name || null)
                .input('s_item_per_unit', sql.Int, parseInt(data.s_item_per_unit) || null)
                .input('s_packaging_uom_name', sql.NVarChar, data.s_packaging_uom_name || null)
                .input('s_quantity_per_pack', sql.Int, parseInt(data.s_quantity_per_pack) || null)
                .input('s_width', sql.Int, parseInt(data.s_width) || null)
                .input('s_height', sql.Int, parseInt(data.s_height) || null)
                .input('s_volume', sql.Int, parseInt(data.s_volume) || null)
                .input('s_weight', sql.Int, parseInt(data.s_weight) || null)
                .input('s_factor1', sql.NVarChar, data.s_factor1 || null)
                .input('s_factor2', sql.NVarChar, data.s_factor2 || null)
                .input('s_factor3', sql.NVarChar, data.s_factor3 || null)
                .input('s_factor4', sql.NVarChar, data.s_factor4 || null)
                .input('i_gl_account_id', sql.Int, data.i_gl_account_id || null)
                .input('i_uom_name', sql.NVarChar, data.i_uom_name || null)
                .input('i_weight', sql.Int, parseInt(data.i_weight) || null)
                .input('i_valuation_method_id', sql.Int, parseInt(data.i_valuation_method_id) || null)
                .input('i_purchasing_uom', sql.NVarChar, data.i_purchasing_uom || null)
                .input('i_minimum', sql.Int, parseInt(data.i_minimum) || null)
                .input('i_maximum', sql.Int, parseInt(data.i_maximum) || null)
                .input('pl_planning_method_id', sql.Int, parseInt(data.pl_planning_method_id) || null)
                .input('pl_procurement_method_id', sql.Int, parseInt(data.pl_procurement_method_id) || null)
                .input('pl_order_interval_id', sql.Int, parseInt(data.pl_order_interval_id) || null)
                .input('pl_order_multiple', sql.Int, parseInt(data.pl_order_multiple) || null)
                .input('pl_minimum_order_qty', sql.Int, parseInt(data.pl_minimum_order_qty) || null)
                .input('pl_lead_time', sql.Int, parseInt(data.pl_lead_time) || null)
                .input('pl_tolerance_days', sql.Int, parseInt(data.pl_tolerance_days) || null)
                .input('pr_issue_method_id', sql.Int, parseInt(data.pr_issue_method_id) || null)
                .input('pr_bom_type', sql.NVarChar, data.pr_bom_type || null)
                .input('pr_item_components_no', sql.Int, parseInt(data.pr_item_components_no) || null)
                .input('pr_resource_components_no', sql.Int, parseInt(data.pr_resource_components_no) || null)
                .input('pr_route_stages_no', sql.Int, parseInt(data.pr_route_stages_no) || null)
                .input('pr_production_std_cost', sql.Int, parseInt(data.pr_production_std_cost) || null)
                .input('pr_rejection_norms', sql.Float, parseFloat(data.pr_rejection_norms) || null)
                .input('cost_center_id', sql.Int, data.cost_center_id || null)
                .input('product_image', sql.Text, data.product_image || null)
                .input('product_image_url', sql.Text, data.product_image_url || null)
                .input('installation_required', sql.Bit, data.installation_required || null)

                // 🆕 Fixed Asset Fields
                .input('f_assest_class', sql.NVarChar, data.f_assest_class || null)
                .input('f_assest_group', sql.Int, parseInt(data.f_assest_group) || null)
                .input('f_depreciation_group', sql.Int, parseInt(data.f_depreciation_group) || null)
                .input('f_inventory_no', sql.NVarChar, data.f_inventory_no || null)
                .input('f_serial_no', sql.NVarChar, data.f_serial_no || null)
                .input('f_location_id', sql.Int, parseInt(data.f_location_id) || null)
                .input('f_technician', sql.NVarChar, data.f_technician || null)
                .input('f_employee', sql.NVarChar, data.f_employee || null)
                .input('f_capitalization_date', sql.Date, data.f_capitalization_date || null)
                .input('f_department_id', sql.Int, parseInt(data.f_department_id) || null)
                .input('f_depreciation_area', sql.Int, parseInt(data.f_depreciation_area) || null)
                .input('f_historical_apc', sql.Float, parseFloat(data.f_historical_apc) || null)
                .input('f_acquisition_prod_cost', sql.Float, parseFloat(data.f_acquisition_prod_cost) || null)
                .input('f_net_book_val', sql.Float, parseFloat(data.f_net_book_val) || null)
                .input('f_historical_nbv', sql.Float, parseFloat(data.f_historical_nbv) || null)
                .input('f_quantity', sql.Float, parseFloat(data.f_quantity) || null)
                .input('hsn_code_id', sql.Int, parseInt(data.hsn_code_id) || null)
                .input('hsn_code', sql.NVarChar(50), data.hsn_code || null)
                .input('hsn_description', sql.NVarChar(500), data.hsn_description || null)
                .input('specification', sql.NVarChar(255), data.specification || null)
                // 🆕 Sub Group Fields
                .input('sub_group_1_id', sql.Int, parseInt(data.sub_group_1_id) || null)
                .input('sub_group_2_id', sql.Int, parseInt(data.sub_group_2_id) || null)
                .input('sub_group_3_id', sql.Int, parseInt(data.sub_group_3_id) || null)
                .input('created_by', sql.Int, userId)
                .query(`
        INSERT INTO ${this.tablename} (
          item_code, item_no, name, foreign_name, item_type_id, item_group_id, uom_group_id, price_list_id, unit_price, manufacturer_id,  msdc, item_listed, additional_identifier,
          shipping_type_id, manage_itemby_id, manage_method, p_prefered_vendor_id, p_catalog_no, p_uom_name, p_items_per_unit, p_packaging_uom_name, p_quantity_per_pack,
          p_customs_group_id, p_tax_group_id, p_length, p_width, p_height, p_weight, p_factor1, p_factor2, p_factor3, p_factor4, s_tax_group_id, s_uom_name,
          s_item_per_unit, s_packaging_uom_name, s_quantity_per_pack, s_width, s_height, s_volume, s_weight, s_factor1, s_factor2, s_factor3, s_factor4,
          i_gl_account_id, i_uom_name, i_weight, i_valuation_method_id, i_purchasing_uom, i_minimum, i_maximum, pl_planning_method_id, pl_procurement_method_id,
          pl_order_interval_id, pl_order_multiple, pl_minimum_order_qty, pl_lead_time, pl_tolerance_days, pr_issue_method_id, pr_bom_type, pr_item_components_no,
          pr_resource_components_no, pr_route_stages_no, pr_production_std_cost, pr_rejection_norms, created_by, cost_center_id, product_image, product_image_url,
          f_assest_class, f_assest_group, f_depreciation_group, f_inventory_no, f_serial_no, f_location_id, f_technician, f_employee,
          f_capitalization_date, f_department_id, f_depreciation_area, f_historical_apc, f_acquisition_prod_cost, f_net_book_val, f_historical_nbv, f_quantity,
          hsn_code_id, hsn_code, hsn_description,
          sub_group_1_id, sub_group_2_id, sub_group_3_id,
          specification,installation_required
        ) VALUES (
          @item_code, @item_no, @name, @foreign_name, @item_type_id, @item_group_id, @uom_group_id, @price_list_id, @unit_price, @manufacturer_id,  @msdc, @item_listed, @additional_identifier,
          @shipping_type_id, @manage_itemby_id, @manage_method, @p_prefered_vendor_id, @p_catalog_no, @p_uom_name, @p_items_per_unit, @p_packaging_uom_name, @p_quantity_per_pack,
          @p_customs_group_id, @p_tax_group_id, @p_length, @p_width, @p_height, @p_weight, @p_factor1, @p_factor2, @p_factor3, @p_factor4, @s_tax_group_id, @s_uom_name,
          @s_item_per_unit, @s_packaging_uom_name, @s_quantity_per_pack, @s_width, @s_height, @s_volume, @s_weight, @s_factor1, @s_factor2, @s_factor3, @s_factor4,
          @i_gl_account_id, @i_uom_name, @i_weight, @i_valuation_method_id, @i_purchasing_uom, @i_minimum, @i_maximum, @pl_planning_method_id, @pl_procurement_method_id,
          @pl_order_interval_id, @pl_order_multiple, @pl_minimum_order_qty, @pl_lead_time, @pl_tolerance_days, @pr_issue_method_id, @pr_bom_type, @pr_item_components_no,
          @pr_resource_components_no, @pr_route_stages_no, @pr_production_std_cost, @pr_rejection_norms, @created_by, @cost_center_id, @product_image, @product_image_url,
          @f_assest_class, @f_assest_group, @f_depreciation_group, @f_inventory_no, @f_serial_no, @f_location_id, @f_technician, @f_employee,
          @f_capitalization_date, @f_department_id, @f_depreciation_area, @f_historical_apc, @f_acquisition_prod_cost, @f_net_book_val, @f_historical_nbv, @f_quantity,
          @hsn_code_id, @hsn_code, @hsn_description,
          @sub_group_1_id, @sub_group_2_id, @sub_group_3_id,@specification,@installation_required
        );
        SELECT SCOPE_IDENTITY() AS id
      `);

            return result.recordset[0].id;

        } catch (error) {
            throw new Error(`Error creating items: ${error.message}`);
        }
    }

    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT * FROM ${this.tablename} WHERE id = @id`);
            // console.log('cost_center',result.recordset[0]);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching items by ID: ${error.message}`);
        }
    }

    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`SELECT A.*,  B.name   as cost_center_name, B.cost_center   as cost_center_code
                    FROM ${this.tablename} AS A LEFT JOIN cost_center AS B ON B.id = A.cost_center_id  ORDER BY id`);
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

    static async getByItemlistId(item_listed_id, req) {
        try {
            const pool = await getConnection(req);


            /*const query = `
                SELECT A.*, 
                (SELECT name FROM uom_groups WHERE id=A.uom_group_id) AS uom_name, 
                A.id AS item_id 
                FROM ${this.tablename} AS A 
                WHERE A.item_listed LIKE @item_listed_id AND is_active = 1`;
    */


            // selvi modify

            const query = `
                                SELECT 
                                    A.*, 
                                    U.name AS uom_name, 
                                    A.id AS item_id 
                                FROM 
                                    ${this.tablename} AS A
                                LEFT JOIN 
                                    uom_groups AS U ON A.uom_group_id = U.id
                                WHERE 
                                    A.item_listed LIKE @item_listed_id AND 
                                    A.is_active = 1`;



            console.log("Executing Query:", query); // Log the query string
            console.log("With Parameters: item_listed_id =", `%${item_listed_id}%`); // Log the parameters

            const result = await pool.request()
                .input('item_listed_id', sql.VarChar, `%${item_listed_id}%`)
                .query(query);

            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching items: ${error.message}`);
        }
    }

    static async getByItemGroupId(item_group_id, req) {
        try {
            const pool = await getConnection(req);

            // Define the optimized query using LEFT JOIN
            const query = `
                SELECT A.*, 
                       U.name AS uom_name 
                FROM ${this.tablename} AS A
                LEFT JOIN uom_groups AS U ON A.uom_group_id = U.id
                WHERE A.item_group_id = @item_group_id AND A.is_active = 1
            `;

            // Log the query and its parameters
            console.log("Executing Query:", query);
            console.log("With Parameters: item_group_id =", item_group_id);

            // Execute the query
            const result = await pool.request()
                .input('item_group_id', sql.Int, item_group_id)
                .query(query);

            return result.recordset;
        } catch (error) {
            // Log the error
            console.error('Error fetching items:', error.message);
            throw new Error(`Error fetching items: ${error.message}`);
        }
    }


    static async getByExcludeItemGroupId(req) {
        try {
            const pool = await getConnection(req);

            // Define the optimized query using LEFT JOIN
            const query = `
                SELECT A.*, 
                       U.name AS uom_name 
                FROM ${this.tablename} AS A
                LEFT JOIN uom_groups AS U ON A.uom_group_id = U.id
                WHERE A.item_group_id NOT IN (1, 2, 3) 
                  AND A.item_listed LIKE '%3%' 
                  AND A.is_active = 1
            `;

            // Log the query for debugging
            console.log("Executing Query:", query);

            // Execute the query
            const result = await pool.request()
                .query(query);

            return result.recordset;
        } catch (error) {
            // Log the error and throw a meaningful message
            console.error('Error fetching items:', error.message);
            throw new Error(`Error fetching items: ${error.message}`);
        }
    }

    static async getByMachineExculdeItemGroupId(item_group_id, req) {
        try {
            const pool = await getConnection(req);

            // Optimized query with LEFT JOIN
            const query = `
                SELECT A.*, 
                       U.name AS uom_name 
                FROM ${this.tablename} AS A
                LEFT JOIN uom_groups AS U ON A.uom_group_id = U.id
                WHERE A.item_group_id = @item_group_id 
                  AND A.id NOT IN (SELECT item_id FROM machines) 
                  AND A.is_active = 1
            `;

            // Log the query and parameters
            console.log("Executing Query for Machine Exclusion:", query);
            console.log("With Parameters: item_group_id =", item_group_id);

            // Execute the query
            const result = await pool.request()
                .input('item_group_id', sql.Int, item_group_id)
                .query(query);

            return result.recordset;
        } catch (error) {
            // Log and throw the error
            console.error('Error fetching items (Machine Exclusion):', error.message);
            throw new Error(`Error fetching items (Machine Exclusion): ${error.message}`);
        }
    }
    static async getByVehcileExculdeItemGroupId(item_group_id, req) {
        try {
            const pool = await getConnection(req);

            // Optimized query with LEFT JOIN
            const query = `
                SELECT A.*, 
                       U.name AS uom_name 
                FROM ${this.tablename} AS A
                LEFT JOIN uom_groups AS U ON A.uom_group_id = U.id
                WHERE A.item_group_id = @item_group_id 
                  AND A.id NOT IN (SELECT vehicle_id FROM vehicles) 
                  AND A.is_active = 1
            `;

            // Log the query and parameters
            console.log("Executing Query for Vehicle Exclusion:", query);
            console.log("With Parameters: item_group_id =", item_group_id);

            // Execute the query
            const result = await pool.request()
                .input('item_group_id', sql.Int, item_group_id)
                .query(query);

            return result.recordset;
        } catch (error) {
            // Log and throw the error
            console.error('Error fetching items (Vehicle Exclusion):', error.message);
            throw new Error(`Error fetching items (Vehicle Exclusion): ${error.message}`);
        }
    }

    static async getAllDropDown(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT id, name, item_no, msdc FROM ${this.tablename} where is_active=1`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all positions: ${error}`);
        }
    }

       static async getSpares(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT * FROM ${this.tablename} where is_active=1 and item_group_id=15`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all positions: ${error}`);
        }
    }
    static async update(id, data, userId, req) {
        try {
            console.log("accounts", data.accounts);

            const pool = await getConnection(req);
            const result = await pool.request()

                // --- Existing fields ---
                .input('id', sql.Int, id)
                .input('item_code', sql.NVarChar, data.item_code?.toString() || null)
                .input('item_no', sql.NVarChar, data.item_no)
                .input('name', sql.NVarChar, data.name || null)
                .input('foreign_name', sql.NVarChar, data.foreign_name || null)
                .input('item_type_id', sql.Int, parseInt(data.item_type_id) || null)
                .input('item_group_id', sql.Int, data.item_group_id || null)
                .input('uom_group_id', sql.Int, data.uom_group_id || null)
                .input('price_list_id', sql.Int, parseInt(data.price_list_id) || null)
                .input(
                    'unit_price',
                    sql.Float,
                    data.unit_price !== undefined && data.unit_price !== null && data.unit_price !== ''
                        ? parseFloat(data.unit_price)
                        : 0.0
                )
                .input('item_listed', sql.NVarChar, data.item_listed)
                .input('manufacturer_id', sql.Int, parseInt(data.manufacturer_id) || null)
                .input('msdc', sql.NVarChar, data.msdc || null)
                .input('additional_identifier', sql.NVarChar, data.additional_identifier || null)
                .input('shipping_type_id', sql.Int, parseInt(data.shipping_type_id) || null)
                .input('manage_itemby_id', sql.Int, parseInt(data.manage_itemby_id) || null)
                .input('manage_method', sql.NVarChar, data.manage_method || null)
                .input('p_prefered_vendor_id', sql.Int, parseInt(data.p_prefered_vendor_id) || null)
                .input('p_catalog_no', sql.NVarChar, data.p_catalog_no || null)
                .input('p_uom_name', sql.NVarChar, data.p_uom_name || null)
                .input('p_items_per_unit', sql.NVarChar, data.p_items_per_unit || null)
                .input('p_packaging_uom_name', sql.NVarChar, data.p_packaging_uom_name || null)
                .input('p_quantity_per_pack', sql.Int, parseInt(data.p_quantity_per_pack) || null)
                .input('p_customs_group_id', sql.Int, parseInt(data.p_customs_group_id) || null)
                .input('p_tax_group_id', sql.Int, parseInt(data.p_tax_group_id) || null)
                .input('p_length', sql.Int, parseInt(data.p_length) || null)
                .input('p_width', sql.Int, parseInt(data.p_width) || null)
                .input('p_height', sql.Int, parseInt(data.p_height) || null)
                .input('p_weight', sql.Int, parseInt(data.p_weight) || null)
                .input('p_factor1', sql.NVarChar, data.p_factor1 || null)
                .input('p_factor2', sql.NVarChar, data.p_factor2 || null)
                .input('p_factor3', sql.NVarChar, data.p_factor3 || null)
                .input('p_factor4', sql.NVarChar, data.p_factor4 || null)
                .input('s_tax_group_id', sql.Int, parseInt(data.s_tax_group_id) || null)
                .input('s_uom_name', sql.NVarChar, data.s_uom_name || null)
                .input('s_item_per_unit', sql.Int, parseInt(data.s_item_per_unit) || null)
                .input('s_packaging_uom_name', sql.NVarChar, data.s_packaging_uom_name || null)
                .input('s_quantity_per_pack', sql.Int, parseInt(data.s_quantity_per_pack) || null)
                .input('s_width', sql.Int, parseInt(data.s_width) || null)
                .input('s_height', sql.Int, parseInt(data.s_height) || null)
                .input('s_volume', sql.Int, parseInt(data.s_volume) || null)
                .input('s_weight', sql.Int, parseInt(data.s_weight) || null)
                .input('s_factor1', sql.NVarChar, data.s_factor1 || null)
                .input('s_factor2', sql.NVarChar, data.s_factor2 || null)
                .input('s_factor3', sql.NVarChar, data.s_factor3 || null)
                .input('s_factor4', sql.NVarChar, data.s_factor4 || null)
                .input('i_gl_account_id', sql.Int,
                    data.i_gl_account_id && data.i_gl_account_id !== 'null' && data.i_gl_account_id !== ''
                        ? parseInt(data.i_gl_account_id)
                        : null
                )
                .input('i_uom_name', sql.NVarChar, data.i_uom_name || null)
                .input('i_weight', sql.Int, parseInt(data.i_weight) || null)
                .input('i_valuation_method_id', sql.Int, parseInt(data.i_valuation_method_id) || null)
                .input('i_purchasing_uom', sql.NVarChar, data.i_purchasing_uom || null)
                .input('i_minimum', sql.Int, parseInt(data.i_minimum) || null)
                .input('i_maximum', sql.Int, parseInt(data.i_maximum) || null)
                .input('pl_planning_method_id', sql.Int, parseInt(data.pl_planning_method_id) || null)
                .input('pl_procurement_method_id', sql.Int, parseInt(data.pl_procurement_method_id) || null)
                .input('pl_order_interval_id', sql.Int, parseInt(data.pl_order_interval_id) || null)
                .input('pl_order_multiple', sql.Int, parseInt(data.pl_order_multiple) || null)
                .input('pl_minimum_order_qty', sql.Int, parseInt(data.pl_minimum_order_qty) || null)
                .input('pl_lead_time', sql.Int, parseInt(data.pl_lead_time) || null)
                .input('pl_tolerance_days', sql.Int, parseInt(data.pl_tolerance_days) || null)
                .input('pr_issue_method_id', sql.Int, parseInt(data.pr_issue_method_id) || null)
                .input('pr_bom_type', sql.NVarChar, data.pr_bom_type || null)
                .input('pr_item_components_no', sql.Int, parseInt(data.pr_item_components_no) || null)
                .input('pr_resource_components_no', sql.Int, parseInt(data.pr_resource_components_no) || null)
                .input('pr_route_stages_no', sql.Int, parseInt(data.pr_route_stages_no) || null)
                .input('pr_production_std_cost', sql.Int, parseInt(data.pr_production_std_cost) || null)
                .input('pr_rejection_norms', sql.Float, parseFloat(data.pr_rejection_norms) || null)
                .input('cost_center_id', sql.Int, data.cost_center_id ? parseInt(data.cost_center_id) : null)
                .input('product_image', sql.Text, data.product_image || null)
                .input('product_image_url', sql.Text, data.product_image_url || null)
                .input('is_active', sql.TinyInt, data.is_active)
                .input('updated_by', sql.Int, userId)

                // --- ✅ New f_ fields ---
                .input('f_assest_class', sql.NVarChar, data.f_assest_class || null)
                .input('f_assest_group', sql.Int, parseInt(data.f_assest_group) || null)
                .input('f_depreciation_group', sql.Int, parseInt(data.f_depreciation_group) || null)
                .input('f_inventory_no', sql.NVarChar, data.f_inventory_no || null)
                .input('f_serial_no', sql.NVarChar, data.f_serial_no || null)
                .input('f_location_id', sql.Int, parseInt(data.f_location_id) || null)
                .input('f_technician', sql.NVarChar, data.f_technician || null)
                .input('f_employee', sql.NVarChar, data.f_employee || null)
                .input(
                    'f_capitalization_date',
                    sql.Date,
                    data.f_capitalization_date && !isNaN(new Date(data.f_capitalization_date))
                        ? new Date(data.f_capitalization_date)
                        : null
                )
                .input('f_department_id', sql.Int, parseInt(data.f_department_id) || null)
                .input('f_depreciation_area', sql.Int, parseInt(data.f_depreciation_area) || null)
                .input('f_historical_apc', sql.Float, parseFloat(data.f_historical_apc) || null)
                .input('f_acquisition_prod_cost', sql.Float, parseFloat(data.f_acquisition_prod_cost) || null)
                .input('f_net_book_val', sql.Float, parseFloat(data.f_net_book_val) || null)
                .input('f_historical_nbv', sql.Float, parseFloat(data.f_historical_nbv) || null)
                .input('f_quantity', sql.Float, parseFloat(data.f_quantity) || null)
                .input('hsn_code_id', sql.Int, parseInt(data.hsn_code_id) || null)
                .input('hsn_code', sql.NVarChar(50), data.hsn_code || null)
                .input('hsn_description', sql.NVarChar(500), data.hsn_description || null)

                .input('specification', sql.NVarChar, data.specification || null)

                // 🆕 Sub Group Fields
                .input('sub_group_1_id', sql.Int, parseInt(data.sub_group_1_id) || null)
                .input('sub_group_2_id', sql.Int, parseInt(data.sub_group_2_id) || null)
                .input('sub_group_3_id', sql.Int, parseInt(data.sub_group_3_id) || null)
                .input('installation_required', sql.Bit, data.installation_required || null)

                .query(`
                UPDATE ${this.tablename} SET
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
                      msdc = @msdc,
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
                    pr_rejection_norms = @pr_rejection_norms,
                    cost_center_id = @cost_center_id,
                    product_image = @product_image,
                         product_image_url = @product_image_url,
                    is_active = @is_active,
                    updated_by = @updated_by,
                    
                    
                    f_assest_class = @f_assest_class,
                    f_assest_group = @f_assest_group,
                    f_depreciation_group = @f_depreciation_group,
                    f_inventory_no = @f_inventory_no,
                    f_serial_no = @f_serial_no,
                    f_location_id = @f_location_id,
                    f_technician = @f_technician,
                    f_employee = @f_employee,
                    f_capitalization_date = @f_capitalization_date,
                    f_department_id = @f_department_id,
                    f_depreciation_area = @f_depreciation_area,
                    f_historical_apc = @f_historical_apc,
                    f_acquisition_prod_cost = @f_acquisition_prod_cost,
                    f_net_book_val = @f_net_book_val,
                    f_historical_nbv = @f_historical_nbv,
                    f_quantity = @f_quantity,
                    hsn_code_id = @hsn_code_id,
                    hsn_code = @hsn_code,
                    hsn_description = @hsn_description,
                    sub_group_1_id = @sub_group_1_id,
                    sub_group_2_id = @sub_group_2_id,
                     sub_group_3_id = @sub_group_3_id,
                    specification=@specification,
                    installation_required=@installation_required

                WHERE id = @id
            `);

            return result;
        } catch (error) {
            throw new Error(`Error updating items: ${error.message}`);
        }
    }

    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
            return result;
        } catch (error) {
            throw new Error(`Error deleting items: ${error.message}`);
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
    static async checkDuplicate(data, req) {
        try {
            let query = `SELECT COUNT(*) AS count FROM ${this.tablename} WHERE  ( item_no = @item_no)`;
            if (data.id) {
                query += ` AND id != @id`; // Exclude current record in case of update
            }

            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, data.id || null)
                .input('item_no', sql.VarChar(sql.MAX), data.item_no)
                // .input('name', sql.VarChar(sql.MAX), data.name)
                .query(query);
            return result.recordset[0].count;
        } catch (error) {
            throw new Error(`Error fetching WareHouse by checkDuplicate: ${error.message}`);
        }
    }

    static async getByItemNo(name, req) {
        try {
            const pool = await getConnection(req);
            let result = await pool.request()
                .input('name', sql.NVarChar, name)
                .query(`SELECT * FROM ${this.tablename} WHERE item_no = @name`);
            console.log(`SELECT * FROM ${this.tablename} WHERE item_no = ${name}`)
            console.log("id:", result.recordset[0]?.id)
            return result.recordset[0];
        } catch (err) {
            console.error('Error fetching item group by name:', err);
            throw new Error('Error fetching item group by name');
        }
    }




    ///////////EXCEL UPLOAD//////////////////
    static async insertExcelData(data, userId, req) {
        try {
            console.log(`Processing ${data.length} records...`);

            // Prepare records array for stored procedure
            const records = [];

            for (let i = 0; i < data.length; i++) {
                const row = data[i];

                // Helper to get value matching any candidate key
                const getVal = (...keys) => {
                    for (const key of keys) {
                        if (row[key] !== undefined && row[key] !== null && row[key].toString().trim() !== '') {
                            return row[key].toString().trim();
                        }
                    }
                    return null;
                };

                // Map Excel columns to database fields - support exact user template and legacy aliases
                const itemData = {
                    item_no: getVal('Item No', 'Item No.', 'item_no', 'Item Code', 'Model No'),
                    description: getVal('Description', 'description', 'Item Description', 'name'),
                    item_group: getVal('Item Group', 'item_group', 'Group'),
                    sub_group_1: getVal('Sub Group 1', 'Sub Group - 1', 'sub_group_1'),
                    sub_group_2: getVal('Sub Group 2', 'Sub Group - 2', 'sub_group_2'),
                    sub_group_3: getVal('Sub Group 3', 'Sub Group - 3', 'sub_group_3'),
                    hsn_code: getVal('HSN Code', 'HSN', 'hsn_code'),
                    msdc: getVal('Supplier Model', 'supplier_model', 'msdc'),
                    manufacturer: getVal('Brand & Manufacturer', 'Brand and Manufacturer', 'Manufacturer', 'Brand', 'manufacturer'),
                    manage_item_by: getVal('Manage Item by', 'Manage Item By', 'manage item by', 'manage_item_by') || 'None',
                    preferred_vendor: getVal('Preferred Vendor', 'preferred_vendor', 'Vendor', 'Supplier'),
                    uom_code: getVal('UoM Group', 'UOM Group', 'Uom Group', 'uom_code', 'UOM', 'UoM'),
                    unit_price: row['Unit Price'] ? parseFloat(row['Unit Price']) : 0,
                    installation_required: row['Installation Required'] !== undefined && row['Installation Required'] !== null
                        ? (['1', 'yes', 'true', 'y'].includes(row['Installation Required'].toString().trim().toLowerCase()) ? 1 : 0)
                        : 0,
                    price_list: getVal('Price List', 'price_list', 'price_list_id'),
                    p_uom_name: getVal('Purchasing UoM Name', 'Purchasing UOM Name', 'p_uom_name', 'Purchasing UoM', 'Purchasing UOM'),
                    s_uom_name: getVal('Sales UoM Name', 'Sales UOM Name', 's_uom_name', 'Sales UoM', 'Sales UOM'),
                    item_listed: getVal('Item Listed In', 'item_listed') || '1,2,3',
                    i_gl_account_id: 2
                };

                console.log(`Row ${i + 1}: Item No: ${itemData.item_no}, Description: ${itemData.description}`);
                records.push(itemData);
            }

            // Call stored procedure for all records
            const result = await this.callBatchInsertStoredProcedure(records, userId, req);

            // Parse results
            let results = [];
            if (result.results_json) {
                results = JSON.parse(result.results_json);
            }

            console.log(`Processing complete. Success: ${result.success_count}, Errors: ${result.error_count}`);

            return {
                success: true,
                inserted: result.success_count,
                error_count: result.error_count,
                results: results,
                total_records: records.length
            };

        } catch (error) {
            console.error('Error in insertExcelData:', error);
            console.error('Error stack:', error.stack);
            throw new Error(`Error inserting Excel data: ${error.message}`);
        }
    }

    // static async generateExcelWithStatus(originalData, results) {
    //     try {
    //         // Create a map of results by row number (1-indexed)
    //         const resultsMap = new Map();
    //         results.forEach(result => {
    //             resultsMap.set(result.row_number, result);
    //         });

    //         // Prepare new data array with status column
    //         const newData = [];

    //         // Add headers - preserve original headers and add new ones
    //         const originalHeaders = Object.keys(originalData[0]);
    //         const headers = [...originalHeaders, 'Import Status', 'Error Message'];
    //         newData.push(headers);

    //         // Add data rows with status
    //         originalData.forEach((row, index) => {
    //             const rowNumber = index + 2; // +2 because header is row 1 and array index starts at 0
    //             const result = resultsMap.get(rowNumber);

    //             // Get original row values in the same order as headers
    //             const originalValues = originalHeaders.map(header => row[header]);
    //             const newRow = [...originalValues];

    //             if (result) {
    //                 if (result.status === 'SUCCESS') {
    //                     newRow.push('SUCCESS');
    //                     // newRow.push(result.item_id || '');
    //                     newRow.push('');
    //                 } else if (result.status === 'DUPLICATE') {
    //                     newRow.push('DUPLICATE');
    //                     // newRow.push('');
    //                     newRow.push(result.error_message || 'Duplicate record (same Model No already exists)');
    //                 } else if (result.status === 'ERROR') {
    //                     newRow.push('FAILED');
    //                     // newRow.push('');
    //                     newRow.push(result.error_message || 'Validation or system error');
    //                 } else {
    //                     newRow.push('FAILED');
    //                     // newRow.push('');
    //                     newRow.push(result.error_message || 'Unknown error');
    //                 }
    //             } else {
    //                 newRow.push('UNKNOWN');
    //                 // newRow.push('');
    //                 newRow.push('No result returned from database');
    //             }

    //             newData.push(newRow);
    //         });

    //         // Create worksheet
    //         const ws = XLSX.utils.aoa_to_sheet(newData);

    //         // Auto-size columns
    //         const colWidths = headers.map(header => ({ wch: Math.max(header.length, 15) }));
    //         ws['!cols'] = colWidths;

    //         // Style the header row
    //         const headerRange = XLSX.utils.decode_range(ws['!ref']);
    //         for (let C = headerRange.s.c; C <= headerRange.e.c; ++C) {
    //             const address = XLSX.utils.encode_cell({ r: 0, c: C });
    //             if (!ws[address]) continue;
    //             ws[address].s = {
    //                 font: { bold: true, sz: 12 },
    //                 fill: { fgColor: { rgb: "FFE0E0E0" } }
    //             };
    //         }

    //         // Create workbook
    //         const wb = XLSX.utils.book_new();
    //         XLSX.utils.book_append_sheet(wb, ws, 'Items Import Result');

    //         // Generate buffer
    //         const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

    //         return buffer;

    //     } catch (error) {
    //         console.error('Error generating Excel with status:', error);
    //         throw new Error(`Error generating Excel file: ${error.message}`);
    //     }
    // }

    static async generateExcelWithStatus(originalData, results) {
        try {
            // Create a map of results by row number (1-indexed)
            const resultsMap = new Map();
            results.forEach(result => {
                resultsMap.set(result.row_number, result);
                console.log(`Mapping row ${result.row_number} -> status: ${result.status}`); // Debug log
            });

            // Prepare new data array with status column
            const newData = [];

            // Add headers - preserve original headers and add new ones
            const originalHeaders = Object.keys(originalData[0]);
            const headers = [...originalHeaders, 'Import Status', 'Error Message'];
            newData.push(headers);

            // Add data rows with status
            originalData.forEach((row, index) => {
                // FIX: Use index + 1 to match stored procedure row_number
                // Stored procedure returns row_number starting from 1 for first data row
                const rowNumber = index + 1; // Changed from index + 2 to index + 1
                const result = resultsMap.get(rowNumber);

                console.log(`Row ${index}: Looking for row_number ${rowNumber}, Found: ${!!result}`); // Debug log

                // Get original row values in the same order as headers
                const originalValues = originalHeaders.map(header => row[header]);
                const newRow = [...originalValues];

                if (result) {
                    if (result.status === 'SUCCESS') {
                        newRow.push('SUCCESS');
                        newRow.push(''); // Empty error message for success
                    } else if (result.status === 'DUPLICATE') {
                        newRow.push('DUPLICATE');
                        newRow.push(result.error_message || 'Duplicate record (same Item No already exists)');
                    } else if (result.status === 'ERROR') {
                        newRow.push('FAILED');
                        newRow.push(result.error_message || 'Validation or system error');
                    } else {
                        newRow.push('FAILED');
                        newRow.push(result.error_message || 'Unknown error');
                    }
                } else {
                    newRow.push('UNKNOWN');
                    newRow.push(`No result returned from database for row ${rowNumber}`);
                }

                newData.push(newRow);
            });

            // Create worksheet
            const ws = XLSX.utils.aoa_to_sheet(newData);

            // Auto-size columns
            const colWidths = headers.map(header => ({ wch: Math.max(header.length, 15) }));
            ws['!cols'] = colWidths;

            const headerRange = XLSX.utils.decode_range(ws['!ref']);
            for (let C = headerRange.s.c; C <= headerRange.e.c; ++C) {
                const address = XLSX.utils.encode_cell({ r: 0, c: C });
                if (!ws[address]) continue;
                ws[address].s = {
                    font: { bold: true, sz: 12 },
                    fill: { fgColor: { rgb: "FFE0E0E0" } }
                };
            }


            for (let R = 1; R < newData.length; R++) {
                const statusCell = XLSX.utils.encode_cell({ r: R, c: originalHeaders.length });
                if (ws[statusCell]) {
                    const status = ws[statusCell].v;
                    if (status === 'SUCCESS') {
                        ws[statusCell].s = { fill: { fgColor: { rgb: "FFC6EFCE" } } }; // Green
                    } else if (status === 'DUPLICATE') {
                        ws[statusCell].s = { fill: { fgColor: { rgb: "FFFFEB9C" } } }; // Yellow
                    } else if (status === 'FAILED') {
                        ws[statusCell].s = { fill: { fgColor: { rgb: "FFFFC7CE" } } }; // Red
                    } else if (status === 'UNKNOWN') {
                        ws[statusCell].s = { fill: { fgColor: { rgb: "FFE0E0E0" } } }; // Gray
                    }
                }
            }

            // Create workbook
            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, 'Items Import Result');

            // Generate buffer
            const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

            return buffer;

        } catch (error) {
            console.error('Error generating Excel with status:', error);
            throw new Error(`Error generating Excel file: ${error.message}`);
        }
    }

    static async callBatchInsertStoredProcedure(records, userId, req) {
        try {
            const pool = await getConnection(req);

            // Convert records to JSON string
            const recordsJson = JSON.stringify(records);

            console.log('Sending records to stored procedure:', recordsJson.substring(0, 500)); // Log first 500 chars

            // Create request and call stored procedure
            const result = await pool.request()
                .input('records', sql.NVarChar(sql.MAX), recordsJson)
                .input('user_id', sql.Int, userId)
                .output('success_count', sql.Int)
                .output('error_count', sql.Int)
                .output('results_json', sql.NVarChar(sql.MAX))
                .execute('sp_InsertItemsFromExcel');

            console.log('Stored procedure results:', {
                success_count: result.output.success_count,
                error_count: result.output.error_count,
                results_json_preview: result.output.results_json ? result.output.results_json.substring(0, 500) : null
            });

            return {
                success_count: result.output.success_count,
                error_count: result.output.error_count,
                results_json: result.output.results_json
            };

        } catch (error) {
            console.error('Error calling batch stored procedure:', error);
            throw new Error(`Error in batch stored procedure: ${error.message}`);
        }
    }

    static async getHistory(item_id, req) {
    try {
        const pool = await getConnection(req);
        let rows = [];

        // ============================================================
        // 1. Material Receipt (Qty In)
        // ============================================================
        const mrResult = await pool.request()
            .input('item_id', sql.Int, item_id)
            .query(`
                SELECT
                    'Material Receipt'                   AS doc_type,
                    mr.id                                 AS doc_id,
                    CAST(mr.receipt_no AS NVARCHAR(50))   AS doc_no,
                    mr.receipt_date                       AS document_date,
                    mr.posting_date                       AS posting_date,
                    mri.warehouse_id                      AS warehouse_id,
                    w.warehouse_name                      AS warehouse_name,
                    mr.vendor_name                        AS party_name,
                    CAST(mri.quantity AS FLOAT)           AS qty_in,
                    CAST(CASE WHEN mr.status = 'Cancelled' THEN mri.quantity ELSE 0 END AS FLOAT) AS qty_out,
                    CAST(mri.unit_price AS FLOAT)         AS rate,
                    CAST(mr.status AS NVARCHAR(50))       AS status,
                    CAST(mri.remarks AS NVARCHAR(MAX))    AS remarks
                FROM material_receipt_items mri
                INNER JOIN material_receipt mr ON mr.id = mri.parent_id
                LEFT JOIN warehouses w ON w.id = mri.warehouse_id
                WHERE mri.item_id = @item_id AND ISNULL(mr.is_active, 1) = 1
            `);
        rows = rows.concat(mrResult.recordset);

        // ============================================================
        // 2. Material Issue (Qty Out)
        // ============================================================
        const miResult = await pool.request()
            .input('item_id', sql.Int, item_id)
            .query(`
                SELECT
                    'Material Issue'                     AS doc_type,
                    mi.id                                 AS doc_id,
                    CAST(mi.issue_no AS NVARCHAR(50))     AS doc_no,
                    mi.issue_date                         AS document_date,
                    mi.posting_date                       AS posting_date,
                    mii.warehouse_id                      AS warehouse_id,
                    w.warehouse_name                      AS warehouse_name,
                    mi.vendor_name                        AS party_name,
                    CAST(CASE WHEN mi.status = 'Cancelled' THEN mii.quantity ELSE 0 END AS FLOAT) AS qty_in,
                    CAST(mii.quantity AS FLOAT)           AS qty_out,
                    CAST(mii.unit_price AS FLOAT)         AS rate,
                    CAST(mi.status AS NVARCHAR(50))       AS status,
                    CAST(mii.remarks AS NVARCHAR(MAX))    AS remarks
                FROM material_issue_items mii
                INNER JOIN material_issue mi ON mi.id = mii.parent_id
                LEFT JOIN warehouses w ON w.id = mii.warehouse_id
                WHERE mii.item_id = @item_id AND ISNULL(mi.is_active, 1) = 1
            `);
        rows = rows.concat(miResult.recordset);

        // ============================================================
        // 3. Purchase Order (GRPO) — purchase_receipt (Qty In)
        // ============================================================
        const prResult = await pool.request()
            .input('item_id', sql.Int, item_id)
            .query(`
                SELECT
                    'Purchase Receipt (GRPO)'            AS doc_type,
                    pr.id                                 AS doc_id,
                    CAST(pr.receipt_no AS NVARCHAR(50))   AS doc_no,
                    pr.receipt_date                       AS document_date,
                    pr.posting_date                       AS posting_date,
                    pri.warehouse_id                      AS warehouse_id,
                    w.warehouse_name                      AS warehouse_name,
                    bp.name                                AS party_name,
                    CAST(pri.quantity AS FLOAT)           AS qty_in,
                    CAST(CASE WHEN pr.status = 'Cancelled' THEN pri.quantity ELSE 0 END AS FLOAT) AS qty_out,
                    CAST(pri.unit_price AS FLOAT)         AS rate,
                    CAST(pr.status AS NVARCHAR(50))       AS status,
                    CAST(pri.remarks AS NVARCHAR(MAX))    AS remarks
                FROM purchase_receipt_items pri
                INNER JOIN purchase_receipt pr ON pr.id = pri.receipt_id
                LEFT JOIN warehouses w ON w.id = pri.warehouse_id
                LEFT JOIN businesspartners bp ON bp.id = pr.vendor_id
                WHERE pri.item_id = @item_id AND ISNULL(pr.is_active, 1) = 1
            `);
        rows = rows.concat(prResult.recordset);

        // ============================================================
        // 4. Sales Delivery (Qty Out) — replaces Sales Order
        // ============================================================
        const sdResult = await pool.request()
            .input('item_id', sql.Int, item_id)
            .query(`
                SELECT
                    'Sales Delivery'                      AS doc_type,
                    v.id                                   AS doc_id,
                    CAST(v.delivery_no AS NVARCHAR(50))    AS doc_no,
                    v.delivery_date                        AS document_date,
                    v.posting_date                         AS posting_date,
                    v.warehouse_id                         AS warehouse_id,
                    w.warehouse_name                       AS warehouse_name,
                    v.name                                  AS party_name,
                    CAST(CASE WHEN v.status = 'Cancelled' THEN v.quantity ELSE 0 END AS FLOAT) AS qty_in,
                    CAST(v.quantity AS FLOAT)              AS qty_out,
                    CAST(v.unit_price AS FLOAT)            AS rate,
                    CAST(v.status AS NVARCHAR(50))         AS status,
                    CAST(v.remarks AS NVARCHAR(MAX))       AS remarks
                FROM vw_sales_delivery v
                LEFT JOIN warehouses w ON w.id = v.warehouse_id
                WHERE v.item_id = @item_id AND ISNULL(v.is_active, 1) = 1
            `);
        rows = rows.concat(sdResult.recordset);

        // ============================================================
        // 4b. Sales Invoice (Qty Out) — DIRECT invoices only
        //     (i.e. NOT created from a Sales Delivery — those are
        //     already counted above via vw_sales_delivery)
        // ============================================================
        const siResult = await pool.request()
            .input('item_id', sql.Int, item_id)
            .query(`
                SELECT
                    'Sales Invoice'                       AS doc_type,
                    si.id                                  AS doc_id,
                    CAST(si.invoice_no AS NVARCHAR(50))    AS doc_no,          -- VERIFY column name
                    si.invoice_date                        AS document_date,   -- VERIFY column name
                    si.posting_date                        AS posting_date,
                    sii.warehouse_id                       AS warehouse_id,
                    w.warehouse_name                       AS warehouse_name,
                    bp.name                                 AS party_name,     -- VERIFY join/column
                    CAST(CASE WHEN si.status = 'Cancelled' THEN sii.quantity ELSE 0 END AS FLOAT) AS qty_in,
                    CAST(sii.quantity AS FLOAT)            AS qty_out,
                    CAST(sii.unit_price AS FLOAT)          AS rate,
                    CAST(si.status AS NVARCHAR(50))        AS status,          -- VERIFY column name
                    CAST(sii.remarks AS NVARCHAR(MAX))     AS remarks
                FROM sales_invoice_items sii
                INNER JOIN sales_invoice si ON si.id = sii.invoice_id
                LEFT JOIN warehouses w ON w.id = sii.warehouse_id
                LEFT JOIN businesspartners bp ON bp.id = si.customer_id        -- VERIFY column name
                WHERE sii.item_id = @item_id
                  AND ISNULL(sii.base_type, '') <> 'sales_delivery'
                  AND ISNULL(sii.is_deleted, 0) = 0
                  AND ISNULL(si.is_active, 1) = 1
            `);
        rows = rows.concat(siResult.recordset);

        // ============================================================
        // 5. Purchase Credit Memo (Qty Out — goods returned to vendor)
        // ============================================================
        const pcmResult = await pool.request()
            .input('item_id', sql.Int, item_id)
            .query(`
                SELECT
                    'Purchase Credit Memo'                AS doc_type,
                    v.id                                   AS doc_id,
                    CAST(v.credit_no AS NVARCHAR(50))      AS doc_no,
                    v.credit_date                          AS document_date,
                    v.posting_date                         AS posting_date,
                    v.warehouse_id                         AS warehouse_id,
                    w.warehouse_name                       AS warehouse_name,
                    v.name                                  AS party_name,
                    CAST(CASE WHEN v.status = 'Cancelled' THEN v.quantity ELSE 0 END AS FLOAT) AS qty_in,
                    CAST(v.quantity AS FLOAT)              AS qty_out,
                    CAST(v.unit_price AS FLOAT)            AS rate,
                    CAST(v.status AS NVARCHAR(50))         AS status,
                    CAST(v.remarks AS NVARCHAR(MAX))       AS remarks
                FROM vw_purchase_creditmemo v
                LEFT JOIN warehouses w ON w.id = v.warehouse_id
                WHERE v.item_id = @item_id AND ISNULL(v.is_active, 1) = 1
            `);
        rows = rows.concat(pcmResult.recordset);

        // ============================================================
        // 6. Sales Credit Memo (Qty In — goods returned by customer)
        // ============================================================
        const scmResult = await pool.request()
            .input('item_id', sql.Int, item_id)
            .query(`
                SELECT
                    'Sales Credit Memo'                   AS doc_type,
                    v.id                                   AS doc_id,
                    CAST(v.credit_no AS NVARCHAR(50))      AS doc_no,
                    v.credit_date                          AS document_date,
                    v.posting_date                         AS posting_date,
                    v.warehouse_id                         AS warehouse_id,
                    w.warehouse_name                       AS warehouse_name,
                    v.name                                  AS party_name,
                    CAST(v.quantity AS FLOAT)              AS qty_in,
                    CAST(CASE WHEN v.status = 'Cancelled' THEN v.quantity ELSE 0 END AS FLOAT) AS qty_out,
                    CAST(v.unit_price AS FLOAT)            AS rate,
                    CAST(v.status AS NVARCHAR(50))         AS status,
                    CAST(v.remarks AS NVARCHAR(MAX))       AS remarks
                FROM vw_sales_creditmemo v
                LEFT JOIN warehouses w ON w.id = v.warehouse_id
                WHERE v.item_id = @item_id AND ISNULL(v.is_active, 1) = 1
            `);
        rows = rows.concat(scmResult.recordset);

        // ============================================================
        // 7. Stock Opening (Qty In)
        // ============================================================
        const soResult = await pool.request()
            .input('item_id', sql.Int, item_id)
            .query(`
                SELECT
                    'Stock Opening'                       AS doc_type,
                    so.id                                  AS doc_id,
                    CAST(so.document_no AS NVARCHAR(50))   AS doc_no,
                    so.document_date                       AS document_date,
                    so.posting_date                        AS posting_date,
                    soi.warehouse_id                       AS warehouse_id,
                    w.warehouse_name                       AS warehouse_name,
                    NULL                                    AS party_name,
                    CAST(soi.opening_balance AS FLOAT)     AS qty_in,
                    CAST(0 AS FLOAT)                       AS qty_out,
                    CAST(soi.unit_price AS FLOAT)          AS rate,
                    'Posted'                                AS status,
                    CAST(so.remarks AS NVARCHAR(MAX))      AS remarks
                FROM stock_opening_items soi
                INNER JOIN stock_opening so ON so.id = soi.stock_opening_id
                LEFT JOIN warehouses w ON w.id = soi.warehouse_id
                WHERE soi.item_id = @item_id AND ISNULL(so.is_active, 1) = 1
            `);
        rows = rows.concat(soResult.recordset);

        // Sort chronologically, then by doc id as a tiebreaker
        rows.sort((a, b) => {
            const dateA = new Date(a.document_date);
            const dateB = new Date(b.document_date);
            if (dateA - dateB !== 0) return dateA - dateB;
            return a.doc_id - b.doc_id;
        });

        // Running stock, matching the BP running_balance pattern
        let runningStock = 0;
        const historyList = rows.map(row => {
            runningStock += (row.qty_in || 0) - (row.qty_out || 0);
            return { ...row, running_stock: runningStock };
        });

        return historyList;
    } catch (error) {
        throw new Error(`Error fetching item history: ${error.message}`);
    }
    }
    // static async getHistory(item_id, from_date, to_date, warehouse_id, voucher_name, req) {
    //     try {
    //         const ledgerRows = await Stocks.getItemHistoryLedger(
    //             item_id,
    //             warehouse_id || 'All',
    //             from_date || '1900-01-01',
    //             to_date || new Date().toISOString().slice(0, 10),
    //             voucher_name || 'All',
    //             req
    //         );

    //         const historyList = ledgerRows.map(row => ({
    //             doc_type: row.voucher_name,
    //             doc_id: row.document_id,
    //             doc_no: row.document_no,
    //             document_date: row.document_date,
    //             warehouse_id: row.warehouse_id,
    //             warehouse_name: row.warehouse_name,
    //             party_name: row.customer_name,
    //             qty_in: row.in_qty || 0,
    //             qty_out: row.out_qty || 0,
    //             rate: row.stock_price,
    //             status: row.status,
    //             remarks: row.remarks,
    //             running_stock: row.stock_available
    //         }));

    //         return historyList;
    //     } catch (error) {
    //         throw new Error(`Error fetching item history: ${error.message}`);
    //     }
    // }
}

module.exports = Items;