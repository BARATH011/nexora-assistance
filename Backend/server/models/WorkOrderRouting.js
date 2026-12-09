const getConnection = require('../server');
const sql = require('mssql');

class WorkOrderRouting {
    static tablename = 'work_orders_routings';


    // Get all WorkOrderRouting records
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`
        SELECT A.*, C.item_no, C.name AS item_name, D.name AS uom_code
        FROM ${this.tablename} AS A
        LEFT JOIN items AS C ON A.item_id = C.id
        LEFT JOIN uom_groups AS D ON C.uom_group_id = D.id
      `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching WorkOrderRouting records: ${error.message}`);
        }
    }

    // Get WorkOrderRouting record by id
    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT A.*, C.item_no, C.name AS item_name, D.name AS uom_code 
                        FROM ${this.tablename} AS A
                        LEFT JOIN items AS C ON A.item_id = C.id
                        LEFT JOIN uom_groups AS D ON C.uom_group_id = D.id
                        WHERE A.id = @id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching WorkOrderRouting record: ${error.message}`);
        }
    }

    // Get WorkOrderRouting records by Work Order ID
    static async getByWoId(wo_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('wo_id', sql.Int, wo_id)
                // .query(`SELECT A.*, C.item_no, C.name AS item_name, D.name AS uom_code 
                //         FROM ${this.tablename} AS A
                //         LEFT JOIN items AS C ON A.item_id = C.id
                //         LEFT JOIN uom_groups AS D ON C.uom_group_id = D.id
                //         WHERE A.wo_id = @wo_id`);
                .query(`SELECT A.*
                    FROM ${this.tablename} AS A
                    
                    WHERE A.wo_id = @wo_id`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching WorkOrderRouting records by Work Order ID: ${error.message}`);
        }
    }

    // Create a new WorkOrderRouting record
    static async create(data, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('wo_id', sql.Int, data.wo_id)
                .input('bom_id', sql.Int, data.bom_id || null)
                .input('item_id', sql.Int, data.item_id || null)
                .input('quantity', sql.Float, data.quantity || null)
                .input('warehouse_id', sql.Int, data.warehouse_id || null)
                .input('issue_method', sql.Int, data.issue_method || null)
                .input('product_std_cost', sql.Float, data.product_std_cost || null)
                .input('total_product_cost', sql.Float, data.total_product_cost || null)
                .input('price_list_id', sql.Int, data.price_list_id || null)
                .input('unit_price', sql.Float, data.unit_price || null)
                .input('total', sql.Float, data.total || null)
                .input('item_no', sql.Float, data.item_no || null)
                .input('item_name', sql.NVarChar, data.item_name || null)
                .input('uom_code', sql.NVarChar, data.uom_code || null)
                .input('yarn_fabric_color', sql.NVarChar, data.yarn_fabric_color || null)
                .input('base_qty', sql.Float, data.base_qty || null)
                .input('plan_qty', sql.Float, data.plan_qty || null)
                .input('combo', sql.NVarChar, data.combo || null)
                .input('weight', sql.Float, data.weight || null)
                .input('qty', sql.Int, data.qty || null)
                .input('fabric_garment_color', sql.NVarChar, data.fabric_garment_color || null)
                .input('scrap_qty', sql.Float, data.scrap_qty || null)
                .input('scrap_size', sql.Float, data.scrap_size || null)
                .input('scrap_uom', sql.Float, data.scrap_uom || null)
                .input('indent_qty', sql.NVarChar, data.indent_qty || null)
                .input('consumption', sql.NVarChar, data.consumption || null)
                .input('stock_issue_whse', sql.NVarChar, data.stock_issue_whse || null)
                .input('store_stock', sql.NVarChar, data.store_stock || null)
                .input('bom_stock', sql.NVarChar, data.bom_stock || null)
                .input('consumption_color', sql.NVarChar, data.consumption_color || null)
                .input('production_stock', sql.NVarChar, data.production_stock || null)
                .input('qc_stock', sql.Float, data.qc_stock || null)
                .input('issue_from_other_wo', sql.NVarChar, data.issue_from_other_wo || null)
                .input('consumption_component', sql.NVarChar, data.consumption_component || null)
                .input('stk_alk_ind_qty', sql.Float, data.stk_alk_ind_qty || null)
                .input('committed_qty', sql.Float, data.committed_qty || null)
                .input('qc_procurement', sql.NVarChar, data.qc_procurement || null)
                .input('enable_routing', sql.NVarChar, data.enable_routing || null)
                .input('purchase_indent_qty', sql.Float, data.purchase_indent_qty || null)
                .input('issue_qty', sql.Int, data.issue_qty || null)
                .input('open_issue_qty', sql.Int, data.open_issue_qty || null)
                .input('dia', sql.NVarChar, data.dia || null)
                .input('issued_qty_without_indent', sql.NVarChar, data.issued_qty_without_indent || null)
                .input('dc_qty', sql.Int, data.dc_qty || null)
                .input('iu_dc_qty', sql.Int, data.iu_dc_qty || null)
                .input('barcode', sql.NVarChar, data.barcode || null)
                .input('consumed_qty', sql.Int, data.consumed_qty || null)
                .input('ret_ind_qty', sql.Int, data.ret_ind_qty || null)
                .input('returned_qty', sql.Int, data.returned_qty || null)
                .input('cons_value', sql.NVarChar, data.cons_value || null)
                .input('length', sql.NVarChar, data.length || null)
                .input('width', sql.NVarChar, data.width || null)
                .input('inner_dia', sql.NVarChar, data.inner_dia || null)
                .input('no_of_roll', sql.Int, data.no_of_roll || null)
                .input('part_no', sql.NVarChar, data.part_no || null)
                .input('part_description', sql.NVarChar, data.part_description || null)
                .input('drawing_no', sql.NVarChar, data.drawing_no || null)
                .input('pencentage_gpl', sql.NVarChar, data.pencentage_gpl || null)
                .input('rev_no', sql.NVarChar, data.rev_no || null)
                .input('tag_no', sql.NVarChar, data.tag_no || null)
                .input('item_type', sql.NVarChar, data.item_type || null)
                .input('grp_name', sql.NVarChar, data.grp_name || null)
                .input('bulk_issue', sql.NVarChar, data.bulk_issue || null)
                .input('cancelled', sql.NVarChar, data.cancelled || null)
                .input('make', sql.NVarChar, data.make || null)
                .input('current_status', sql.NVarChar, data.current_status || null)
                .input('width1', sql.NVarChar, data.width1 || null)
                .input('height1', sql.NVarChar, data.height1 || null)
                .input('child_no', sql.NVarChar, data.child_no || null)
                .input('diameter', sql.NVarChar, data.diameter || null)
                .input('item_spec', sql.NVarChar, data.item_spec || null)
                .input('height', sql.NVarChar, data.height || null)
                .input('tray_layer_shelves', sql.NVarChar, data.tray_layer_shelves || null)
                .input('serial_no_mapping', sql.NVarChar, data.serial_no_mapping || null)
                .input('prefix', sql.NVarChar, data.prefix || null)
                .input('serial_no_copy_to_parent_item', sql.NVarChar, data.serial_no_copy_to_parent_item || null)
                .input('narration', sql.NVarChar, data.narration || null)
                .input('remarks', sql.Text, data.remarks || null)
                .input('created_by', sql.Int, data.created_by)
                .input('created_at', sql.DateTime, new Date())
                .query(`
          INSERT INTO ${this.tablename} (wo_id, bom_id, item_id, quantity, warehouse_id, issue_method, product_std_cost, total_product_cost, price_list_id, unit_price, total, remarks, created_by, created_at)
          VALUES (@wo_id, @bom_id, @item_id, @quantity, @warehouse_id, @issue_method, @product_std_cost, @total_product_cost, @price_list_id, @unit_price, @total, @remarks, @created_by, @created_at);
          SELECT SCOPE_IDENTITY() AS id
        `);
            return result.recordset[0].id;
        } catch (error) {
            throw new Error(`Error creating WorkOrderRouting record: ${error.message}`);
        }
    }

    // Update a WorkOrderRouting record by id
    static async update(id, data, req) {
        try {
            const pool = await getConnection(req);
            await pool.request()
                .input('wo_id', sql.Int, data.wo_id)
                .input('bom_id', sql.Int, data.bom_id || null)
                .input('item_id', sql.Int, data.item_id || null)
                .input('quantity', sql.Float, data.quantity || null)
                .input('warehouse_id', sql.Int, data.warehouse_id || null)
                .input('issue_method', sql.Int, data.issue_method || null)
                .input('product_std_cost', sql.Float, data.product_std_cost || null)
                .input('total_product_cost', sql.Float, data.total_product_cost || null)
                .input('price_list_id', sql.Int, data.price_list_id || null)
                .input('unit_price', sql.Float, data.unit_price || null)
                .input('total', sql.Float, data.total || null)
                .input('item_no', sql.Float, data.item_no || null)
                .input('item_name', sql.NVarChar, data.item_name || null)
                .input('uom_code', sql.NVarChar, data.uom_code || null)
                .input('yarn_fabric_color', sql.NVarChar, data.yarn_fabric_color || null)
                .input('base_qty', sql.Float, data.base_qty || null)
                .input('plan_qty', sql.Float, data.plan_qty || null)
                .input('combo', sql.NVarChar, data.combo || null)
                .input('weight', sql.Float, data.weight || null)
                .input('qty', sql.Int, data.qty || null)
                .input('fabric_garment_color', sql.NVarChar, data.fabric_garment_color || null)
                .input('scrap_qty', sql.Float, data.scrap_qty || null)
                .input('scrap_size', sql.Float, data.scrap_size || null)
                .input('scrap_uom', sql.Float, data.scrap_uom || null)
                .input('indent_qty', sql.NVarChar, data.indent_qty || null)
                .input('consumption', sql.NVarChar, data.consumption || null)
                .input('stock_issue_whse', sql.NVarChar, data.stock_issue_whse || null)
                .input('store_stock', sql.NVarChar, data.store_stock || null)
                .input('bom_stock', sql.NVarChar, data.bom_stock || null)
                .input('consumption_color', sql.NVarChar, data.consumption_color || null)
                .input('production_stock', sql.NVarChar, data.production_stock || null)
                .input('qc_stock', sql.Float, data.qc_stock || null)
                .input('issue_from_other_wo', sql.NVarChar, data.issue_from_other_wo || null)
                .input('consumption_component', sql.NVarChar, data.consumption_component || null)
                .input('stk_alk_ind_qty', sql.Float, data.stk_alk_ind_qty || null)
                .input('committed_qty', sql.Float, data.committed_qty || null)
                .input('qc_procurement', sql.NVarChar, data.qc_procurement || null)
                .input('enable_routing', sql.NVarChar, data.enable_routing || null)
                .input('purchase_indent_qty', sql.Float, data.purchase_indent_qty || null)
                .input('issue_qty', sql.Int, data.issue_qty || null)
                .input('open_issue_qty', sql.Int, data.open_issue_qty || null)
                .input('dia', sql.NVarChar, data.dia || null)
                .input('issued_qty_without_indent', sql.NVarChar, data.issued_qty_without_indent || null)
                .input('dc_qty', sql.Int, data.dc_qty || null)
                .input('iu_dc_qty', sql.Int, data.iu_dc_qty || null)
                .input('barcode', sql.NVarChar, data.barcode || null)
                .input('consumed_qty', sql.Int, data.consumed_qty || null)
                .input('ret_ind_qty', sql.Int, data.ret_ind_qty || null)
                .input('returned_qty', sql.Int, data.returned_qty || null)
                .input('cons_value', sql.NVarChar, data.cons_value || null)
                .input('length', sql.NVarChar, data.length || null)
                .input('width', sql.NVarChar, data.width || null)
                .input('inner_dia', sql.NVarChar, data.inner_dia || null)
                .input('no_of_roll', sql.Int, data.no_of_roll || null)
                .input('part_no', sql.NVarChar, data.part_no || null)
                .input('part_description', sql.NVarChar, data.part_description || null)
                .input('drawing_no', sql.NVarChar, data.drawing_no || null)
                .input('pencentage_gpl', sql.NVarChar, data.pencentage_gpl || null)
                .input('rev_no', sql.NVarChar, data.rev_no || null)
                .input('tag_no', sql.NVarChar, data.tag_no || null)
                .input('item_type', sql.NVarChar, data.item_type || null)
                .input('grp_name', sql.NVarChar, data.grp_name || null)
                .input('bulk_issue', sql.NVarChar, data.bulk_issue || null)
                .input('cancelled', sql.NVarChar, data.cancelled || null)
                .input('make', sql.NVarChar, data.make || null)
                .input('current_status', sql.NVarChar, data.current_status || null)
                .input('width1', sql.NVarChar, data.width1 || null)
                .input('height1', sql.NVarChar, data.height1 || null)
                .input('child_no', sql.NVarChar, data.child_no || null)
                .input('diameter', sql.NVarChar, data.diameter || null)
                .input('item_spec', sql.NVarChar, data.item_spec || null)
                .input('height', sql.NVarChar, data.height || null)
                .input('tray_layer_shelves', sql.NVarChar, data.tray_layer_shelves || null)
                .input('serial_no_mapping', sql.NVarChar, data.serial_no_mapping || null)
                .input('prefix', sql.NVarChar, data.prefix || null)
                .input('serial_no_copy_to_parent_item', sql.NVarChar, data.serial_no_copy_to_parent_item || null)
                .input('narration', sql.NVarChar, data.narration || null)
                .input('remarks', sql.Text, data.remarks || null)
                .input('updated_by', sql.Int, data.updated_by)
                .input('updated_at', sql.DateTime, new Date())
                .query(`
          UPDATE ${this.tablename}
          SET wo_id = @wo_id, bom_id = @bom_id, item_id = @item_id, quantity = @quantity, warehouse_id = @warehouse_id, issue_method = @issue_method, product_std_cost = @product_std_cost, total_product_cost = @total_product_cost, price_list_id = @price_list_id, unit_price = @unit_price, total = @total, remarks = @remarks, updated_by = @updated_by, updated_at = @updated_at
          WHERE id = @id
        `);
        } catch (error) {
            throw new Error(`Error updating WorkOrderRouting record: ${error.message}`);
        }
    }

    // Delete a WorkOrderRouting record by id
    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            await pool.request()
                .input('id', sql.Int, id)
                .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
        } catch (error) {
            throw new Error(`Error deleting WorkOrderRouting record: ${error.message}`);
        }
    }

    // Insert or update multiple WorkOrderRouting records for a Work Order
    static async insertOrUpdateMultiple(wo_id, records, user_id, req) {
        try {
            const pool = await getConnection(req);
            const transaction = new sql.Transaction(pool);

            await transaction.begin();

            for (const data of records) {
                const checkResult = await new sql.Request(transaction)
                    .input('id', sql.Int, data.id)
                    .input('wo_id', sql.Int, data.wo_id)
                    .query(`SELECT id FROM ${this.tablename} WHERE id=@id and wo_id = @wo_id`);

                const requestAction = new sql.Request(transaction);
                if (data.item_id !== "") {
                    if (checkResult.recordset.length > 0) {
                        // Update existing record
                        await requestAction
                            .input('id', sql.Int, checkResult.recordset[0].id)
                            .input('wo_id', sql.Int, wo_id)

                            .input('routing_id', sql.Int, data.routing_id)
                            .input('process_id', sql.Int, data.process_id)
                            .input('process_description', sql.NVarChar, data.process_description || null)
                            .input('sequence_no', sql.Int, data.sequence_no || null)
                            .input('work_place', sql.NVarChar, data.work_place || null)
                            .input('work_center', sql.NVarChar, data.work_center || null)
                            .input('inventory_type', sql.Bit, data.inventory_type || null)
                            .input('item_id', sql.Int, data.item_id || null)
                            .input('item_no', sql.NVarChar, data.item_no || null)
                            .input('item_name', sql.NVarChar, data.item_name || null)
                            .input('specification', sql.NVarChar, data.specification || null)
                            .input('drawing_no', sql.NVarChar, data.drawing_no || null)
                            .input('revision_no', sql.NVarChar, data.revision_no || null)
                            .input('inprocess_qc', sql.Bit, data.inprocess_qc || null)
                            .input('final_qc', sql.Bit, data.final_qc || null)
                            .input('serial_batch_creation', sql.Bit, data.serial_batch_creation || null)
                            .input('scrap_item_id', sql.Int, data.scrap_item_id || null)
                            .input('scrap_item_no', sql.NVarChar, data.scrap_item_no || null)
                            .input('scrap_item_name', sql.NVarChar, data.scrap_item_name || null)
                            .input('scrap_item_uom', sql.NVarChar, data.scrap_item_uom || null)
                            .input('scrap_qty', sql.Float, data.scrap_qty || null)
                            .input('setup_time', sql.Int, data.setup_time || null)
                            .input('setup_time_measer', sql.Int, data.setup_time_measer || null)
                            .input('cycle_time', sql.Int, data.cycle_time || null)
                            .input('cycle_time_measer', sql.Int, data.cycle_time_measer || null)
                            .input('lead_time', sql.Int, data.lead_time || null)
                            .input('inspection_time', sql.Int, data.inspection_time || null)
                            .input('inspection_time_measer', sql.Int, data.inspection_time_measer || null)
                            .input('qty_per_hr', sql.Int, data.qty_per_hr || null)
                            .input('mc_expense_acct', sql.Float, data.mc_expense_acct || null)
                            .input('tool_expense_acct', sql.Float, data.tool_expense_acct || null)
                            .input('labour_expense_acct', sql.Float, data.labour_expense_acct || null)
                            .input('conversion_cost', sql.Float, data.conversion_cost || null)
                            .input('subcontract_cost', sql.Float, data.subcontract_cost || null)
                            .input('consumable_cost', sql.Float, data.consumable_cost || null)
                            .input('labour_cost', sql.Float, data.labour_cost || null)
                            .input('tool_cost', sql.Float, data.tool_cost || null)
                            .input('unit_cost', sql.Float, data.unit_cost || null)
                            .input('remarks', sql.Text, data.remarks || null)
                            .input('material_cost', sql.Float, data.material_cost || null)
                            .input('vendor_id', sql.Int, data.vendor_id || null)
                            .input('vendor_code', sql.NVarChar, data.vendor_code || null)
                            .input('vendor_name', sql.NVarChar, data.vendor_name || null)
                            .input('machine_no', sql.NVarChar, data.machine_no || null)
                            .input('barcode', sql.NVarChar, data.barcode || null)
                            .input('setup_time_measr', sql.NVarChar, data.setup_time_measr || null)
                            .input('new_sequence_no', sql.Int, data.new_sequence_no || null)
                            .input('sup_process_id', sql.Int, data.sup_process_id || null)
                            .input('sup_process_name', sql.NVarChar, data.sup_process_name || null)
                            .input('sup_seq', sql.Int, data.sup_seq || null)
                            .input('new_sup_seq', sql.Int, data.new_sup_seq || null)
                            .input('parallel_process', sql.NVarChar, data.parallel_process || null)
                            .input('process_less_percent', sql.Float, data.process_less_percent || null)
                            .input('bom_details', sql.NVarChar, data.bom_details || null)
                            .input('cycle_time_measr', sql.NVarChar, data.cycle_time_measr || null)
                            .input('by_product_details', sql.NVarChar, data.by_product_details || null)
                            .input('component_details', sql.NVarChar, data.component_details || null)
                            .input('serial_batch_details', sql.NVarChar, data.serial_batch_details || null)
                            .input('size_color_details', sql.NVarChar, data.size_color_details || null)
                            .input('size_color_component_details', sql.NVarChar, data.size_color_component_details || null)
                            .input('start_date', sql.Date, data.start_date || null)
                            .input('end_date', sql.Date, data.end_date || null)
                            .input('transfer_planned_rate', sql.Float, data.transfer_planned_rate || null)
                            .input('wo_qty', sql.Float, data.wo_qty || null)
                            .input('scrap_item', sql.NVarChar, data.scrap_item || null)
                            .input('scrap_uom', sql.NVarChar, data.scrap_uom || null)
                            .input('in_qty', sql.Float, data.in_qty || null)
                            .input('cut_no_tracking', sql.NVarChar, data.cut_no_tracking || null)
                            .input('out_qty', sql.Float, data.out_qty || null)
                            .input('acc_qty', sql.Float, data.acc_qty || null)
                            .input('rework_qty', sql.Float, data.rework_qty || null)
                            .input('reject_qty', sql.Float, data.reject_qty || null)
                            .input('color_size_tracking', sql.NVarChar, data.color_size_tracking || null)
                            .input('procurement_qty', sql.Float, data.procurement_qty || null)
                            .input('purchase_indent_qty', sql.Float, data.purchase_indent_qty || null)
                            .input('daily_plan_qty', sql.Float, data.daily_plan_qty || null)
                            .input('dc_qty', sql.Float, data.dc_qty || null)
                            .input('component_tracking', sql.NVarChar, data.component_tracking || null)
                            .input('wip_qty', sql.Float, data.wip_qty || null)
                            .input('iu_order_qty', sql.Float, data.iu_order_qty || null)
                            .input('iu_dc_qty', sql.Float, data.iu_dc_qty || null)
                            .input('iu_reject_dc_qty', sql.Float, data.iu_reject_dc_qty || null)
                            .input('req_sequence', sql.Int, data.req_sequence || null)
                            .input('nc_qty', sql.Float, data.nc_qty || null)
                            .input('qc_qty', sql.Float, data.qc_qty || null)
                            .input('final_qc_qty', sql.Float, data.final_qc_qty || null)
                            .input('inhouse_rew_qty', sql.Float, data.inhouse_rew_qty || null)
                            .input('rew_wip_qty', sql.Float, data.rew_wip_qty || null)
                            .input('rew_in_qty', sql.Float, data.rew_in_qty || null)
                            .input('rew_out_qty', sql.Float, data.rew_out_qty || null)
                            .input('salvage_qty', sql.Float, data.salvage_qty || null)
                            .input('jo_qty', sql.Float, data.jo_qty || null)
                            .input('inventory', sql.Float, data.inventory || null)
                            .input('sc_value', sql.Float, data.sc_value || null)
                            .input('sc_qty', sql.Float, data.sc_qty || null)
                            .input('place', sql.NVarChar, data.place || null)
                            .input('inprocess_qty', sql.Float, data.inprocess_qty || null)
                            .input('enable_routing', sql.NVarChar, data.enable_routing || null)
                            .input('serial_no_creation', sql.NVarChar, data.serial_no_creation || null)
                            .input('meltlog_sheet', sql.NVarChar, data.meltlog_sheet || null)
                            .input('by_product_cost', sql.Float, data.by_product_cost || null)
                            .input('item_code', sql.NVarChar, data.item_code || null)
                            .input('mc_cost', sql.Float, data.mc_cost || null)
                            .input('wip_value', sql.NVarChar, data.wip_value || null)
                            .input('mls_status', sql.NVarChar, data.mls_status || null)
                            .input('length', sql.Float, data.length || null)
                            .input('width', sql.Float, data.width || null)
                            .input('thickness', sql.Float, data.thickness || null)
                            .input('density', sql.Float, data.density || null)
                            .input('barcode_details', sql.NVarChar, data.barcode_details || null)
                            .input('third_party_qc', sql.NVarChar, data.third_party_qc || null)
                            .input('setup_cost', sql.Float, data.setup_cost || null)
                            .input('tpi_qty', sql.Float, data.tpi_qty || null)
                            .input('tpi_value', sql.NVarChar, data.tpi_value || null)
                            .input('excess_qty', sql.Float, data.excess_qty || null)
                            .input('dim1_code', sql.NVarChar, data.dim1_code || null)
                            .input('dim1_name', sql.NVarChar, data.dim1_name || null)
                            .input('dim2_code', sql.NVarChar, data.dim2_code || null)
                            .input('dim2_name', sql.NVarChar, data.dim2_name || null)
                            .input('dim3_code', sql.NVarChar, data.dim3_code || null)
                            .input('dim3_name', sql.NVarChar, data.dim3_name || null)
                            .input('dim4_code', sql.NVarChar, data.dim4_code || null)
                            .input('dim4_name', sql.NVarChar, data.dim4_name || null)
                            .input('dim5_code', sql.NVarChar, data.dim5_code || null)
                            .input('dim5_name', sql.NVarChar, data.dim5_name || null)
                            .input('qty_in_nos', sql.Int, data.qty_in_nos || null)
                            .input('split_qty', sql.Float, data.split_qty || null)
                            .input('split_qty1', sql.Float, data.split_qty1 || null)
                            .input('transfer_in_qty', sql.Float, data.transfer_in_qty || null)
                            .input('transfer_out_qty', sql.Float, data.transfer_out_qty || null)
                            .input('rework_cost', sql.Float, data.rework_cost || null)
                            .input('split_in_value', sql.Float, data.split_in_value || null)
                            .input('split_out_value', sql.Float, data.split_out_value || null)
                            .input('trans_in_value', sql.Float, data.trans_in_value || null)
                            .input('trans_out_value', sql.Float, data.trans_out_value || null)
                            .input('prev_oper_reject_qty', sql.Float, data.prev_oper_reject_qty || null)
                            .input('trans_out_qty1', sql.Float, data.trans_out_qty1 || null)
                            .input('prev_oper_stock', sql.Float, data.prev_oper_stock || null)
                            .input('reopen_qty', sql.Float, data.reopen_qty || null)

                            .input('updated_by', sql.Int, user_id)
                            .input('updated_at', sql.DateTime, new Date())
                            .query(`
              UPDATE ${this.tablename}
              SET wo_id = @wo_id,
                routing_id = @routing_id,
                process_id = @process_id,
                process_description = @process_description,
                sequence_no = @sequence_no,
                work_place = @work_place,
                work_center = @work_center,
                inventory_type = @inventory_type,
                item_id = @item_id,
                item_no = @item_no,
                item_name = @item_name,
                specification = @specification,
                drawing_no = @drawing_no,
                revision_no = @revision_no,
                inprocess_qc = @inprocess_qc,
                final_qc = @final_qc,
                serial_batch_creation = @serial_batch_creation,
                scrap_item_id = @scrap_item_id,
                scrap_item_no = @scrap_item_no,
                scrap_item_name = @scrap_item_name,
                scrap_item_uom = @scrap_item_uom,
                scrap_qty = @scrap_qty,
                setup_time = @setup_time,
                setup_time_measer = @setup_time_measer,
                cycle_time = @cycle_time,
                cycle_time_measer = @cycle_time_measer,
                lead_time = @lead_time,
                inspection_time = @inspection_time,
                inspection_time_measer = @inspection_time_measer,
                qty_per_hr = @qty_per_hr,
                mc_expense_acct = @mc_expense_acct,
                tool_expense_acct = @tool_expense_acct,
                labour_expense_acct = @labour_expense_acct,
                conversion_cost = @conversion_cost,
                subcontract_cost = @subcontract_cost,
                consumable_cost = @consumable_cost,
                labour_cost = @labour_cost,
                tool_cost = @tool_cost,
                unit_cost = @unit_cost,
                remarks = @remarks,
                material_cost = @material_cost,
                vendor_id = @vendor_id,
                vendor_code = @vendor_code,
                vendor_name = @vendor_name,
                machine_no = @machine_no,
                barcode = @barcode,
                setup_time_measr = @setup_time_measr,
                new_sequence_no = @new_sequence_no,
                sup_process_id = @sup_process_id,
                sup_process_name = @sup_process_name,
                sup_seq = @sup_seq,
                new_sup_seq = @new_sup_seq,
                parallel_process = @parallel_process,
                process_less_percent = @process_less_percent,
                bom_details = @bom_details,
                cycle_time_measr = @cycle_time_measr,
                by_product_details = @by_product_details,
                component_details = @component_details,
                serial_batch_details = @serial_batch_details,
                size_color_details = @size_color_details,
                size_color_component_details = @size_color_component_details,
                start_date = @start_date,
                end_date = @end_date,
                transfer_planned_rate = @transfer_planned_rate,
                wo_qty = @wo_qty,
                scrap_item = @scrap_item,
                scrap_uom = @scrap_uom,
                in_qty = @in_qty,
                cut_no_tracking = @cut_no_tracking,
                out_qty = @out_qty,
                acc_qty = @acc_qty,
                rework_qty = @rework_qty,
                reject_qty = @reject_qty,
                color_size_tracking = @color_size_tracking,
                procurement_qty = @procurement_qty,
                purchase_indent_qty = @purchase_indent_qty,
                daily_plan_qty = @daily_plan_qty,
                dc_qty = @dc_qty,
                component_tracking = @component_tracking,
                wip_qty = @wip_qty,
                iu_order_qty = @iu_order_qty,
                iu_dc_qty = @iu_dc_qty,
                iu_reject_dc_qty = @iu_reject_dc_qty,
                req_sequence = @req_sequence,
                nc_qty = @nc_qty,
                qc_qty = @qc_qty,
                final_qc_qty = @final_qc_qty,
                inhouse_rew_qty = @inhouse_rew_qty,
                rew_wip_qty = @rew_wip_qty,
                rew_in_qty = @rew_in_qty,
                rew_out_qty = @rew_out_qty,
                salvage_qty = @salvage_qty,
                jo_qty = @jo_qty,
                inventory = @inventory,
                sc_value = @sc_value,
                sc_qty = @sc_qty,
                place = @place,
                inprocess_qty = @inprocess_qty,
                enable_routing = @enable_routing,
                serial_no_creation = @serial_no_creation,
                meltlog_sheet = @meltlog_sheet,
                by_product_cost = @by_product_cost,
                item_code = @item_code,
                mc_cost = @mc_cost,
                wip_value = @wip_value,
                mls_status = @mls_status,
                length = @length,
                width = @width,
                thickness = @thickness,
                density = @density,
                barcode_details = @barcode_details,
                third_party_qc = @third_party_qc,
                setup_cost = @setup_cost,
                tpi_qty = @tpi_qty,
                tpi_value = @tpi_value,
                excess_qty = @excess_qty,
                dim1_code = @dim1_code,
                dim1_name = @dim1_name,
                dim2_code = @dim2_code,
                dim2_name = @dim2_name,
                dim3_code = @dim3_code,
                dim3_name = @dim3_name,
                dim4_code = @dim4_code,
                dim4_name = @dim4_name,
                dim5_code = @dim5_code,
                dim5_name = @dim5_name,
                qty_in_nos = @qty_in_nos,
                split_qty = @split_qty,
                split_qty1 = @split_qty1,
                transfer_in_qty = @transfer_in_qty,
                transfer_out_qty = @transfer_out_qty,
                rework_cost = @rework_cost,
                split_in_value = @split_in_value,
                split_out_value = @split_out_value,
                trans_in_value = @trans_in_value,
                trans_out_value = @trans_out_value,
                prev_oper_reject_qty = @prev_oper_reject_qty,
                trans_out_qty1 = @trans_out_qty1,
                prev_oper_stock = @prev_oper_stock,
                reopen_qty = @reopen_qty,
                
                updated_by = @updated_by,
                updated_at = @updated_at

              WHERE id = @id
            `);
                    } else {
                        // Insert new record
                        await requestAction
                            .input('wo_id', sql.Int, wo_id)
                            .input('routing_id', sql.Int, data.routing_id)
                            .input('process_id', sql.Int, data.process_id)
                            .input('process_description', sql.NVarChar, data.process_description || null)
                            .input('sequence_no', sql.Int, data.sequence_no || null)
                            .input('work_place', sql.NVarChar, data.work_place || null)
                            .input('work_center', sql.NVarChar, data.work_center || null)
                            .input('inventory_type', sql.Bit, data.inventory_type || null)
                            .input('item_id', sql.Int, data.item_id || null)
                            .input('item_no', sql.NVarChar, data.item_no || null)
                            .input('item_name', sql.NVarChar, data.item_name || null)
                            .input('specification', sql.NVarChar, data.specification || null)
                            .input('drawing_no', sql.NVarChar, data.drawing_no || null)
                            .input('revision_no', sql.NVarChar, data.revision_no || null)
                            .input('inprocess_qc', sql.Bit, data.inprocess_qc || null)
                            .input('final_qc', sql.Bit, data.final_qc || null)
                            .input('serial_batch_creation', sql.Bit, data.serial_batch_creation || null)
                            .input('scrap_item_id', sql.Int, data.scrap_item_id || null)
                            .input('scrap_item_no', sql.NVarChar, data.scrap_item_no || null)
                            .input('scrap_item_name', sql.NVarChar, data.scrap_item_name || null)
                            .input('scrap_item_uom', sql.NVarChar, data.scrap_item_uom || null)
                            .input('scrap_qty', sql.Float, data.scrap_qty || null)
                            .input('setup_time', sql.Int, data.setup_time || null)
                            .input('setup_time_measer', sql.Int, data.setup_time_measer || null)
                            .input('cycle_time', sql.Int, data.cycle_time || null)
                            .input('cycle_time_measer', sql.Int, data.cycle_time_measer || null)
                            .input('lead_time', sql.Int, data.lead_time || null)
                            .input('inspection_time', sql.Int, data.inspection_time || null)
                            .input('inspection_time_measer', sql.Int, data.inspection_time_measer || null)
                            .input('qty_per_hr', sql.Int, data.qty_per_hr || null)
                            .input('mc_expense_acct', sql.Float, data.mc_expense_acct || null)
                            .input('tool_expense_acct', sql.Float, data.tool_expense_acct || null)
                            .input('labour_expense_acct', sql.Float, data.labour_expense_acct || null)
                            .input('conversion_cost', sql.Float, data.conversion_cost || null)
                            .input('subcontract_cost', sql.Float, data.subcontract_cost || null)
                            .input('consumable_cost', sql.Float, data.consumable_cost || null)
                            .input('labour_cost', sql.Float, data.labour_cost || null)
                            .input('tool_cost', sql.Float, data.tool_cost || null)
                            .input('unit_cost', sql.Float, data.unit_cost || null)
                            .input('remarks', sql.Text, data.remarks || null)
                            .input('material_cost', sql.Float, data.material_cost || null)
                            .input('vendor_id', sql.Int, data.vendor_id || null)
                            .input('vendor_code', sql.NVarChar, data.vendor_code || null)
                            .input('vendor_name', sql.NVarChar, data.vendor_name || null)
                            .input('machine_no', sql.NVarChar, data.machine_no || null)
                            .input('barcode', sql.NVarChar, data.barcode || null)
                            .input('setup_time_measr', sql.NVarChar, data.setup_time_measr || null)
                            .input('new_sequence_no', sql.Int, data.new_sequence_no || null)
                            .input('sup_process_id', sql.Int, data.sup_process_id || null)
                            .input('sup_process_name', sql.NVarChar, data.sup_process_name || null)
                            .input('sup_seq', sql.Int, data.sup_seq || null)
                            .input('new_sup_seq', sql.Int, data.new_sup_seq || null)
                            .input('parallel_process', sql.NVarChar, data.parallel_process || null)
                            .input('process_less_percent', sql.Float, data.process_less_percent || null)
                            .input('bom_details', sql.NVarChar, data.bom_details || null)
                            .input('cycle_time_measr', sql.NVarChar, data.cycle_time_measr || null)
                            .input('by_product_details', sql.NVarChar, data.by_product_details || null)
                            .input('component_details', sql.NVarChar, data.component_details || null)
                            .input('serial_batch_details', sql.NVarChar, data.serial_batch_details || null)
                            .input('size_color_details', sql.NVarChar, data.size_color_details || null)
                            .input('size_color_component_details', sql.NVarChar, data.size_color_component_details || null)
                            .input('start_date', sql.Date, data.start_date || null)
                            .input('end_date', sql.Date, data.end_date || null)
                            .input('transfer_planned_rate', sql.Float, data.transfer_planned_rate || null)
                            .input('wo_qty', sql.Int, data.wo_qty || null)
                            .input('scrap_item', sql.NVarChar, data.scrap_item || null)
                            .input('scrap_uom', sql.NVarChar, data.scrap_uom || null)
                            .input('in_qty', sql.Float, data.in_qty || null)
                            .input('cut_no_tracking', sql.NVarChar, data.cut_no_tracking || null)
                            .input('out_qty', sql.Float, data.out_qty || null)
                            .input('acc_qty', sql.Float, data.acc_qty || null)
                            .input('rework_qty', sql.Float, data.rework_qty || null)
                            .input('reject_qty', sql.Float, data.reject_qty || null)
                            .input('color_size_tracking', sql.NVarChar, data.color_size_tracking || null)
                            .input('procurement_qty', sql.Float, data.procurement_qty || null)
                            .input('purchase_indent_qty', sql.Float, data.purchase_indent_qty || null)
                            .input('daily_plan_qty', sql.Float, data.daily_plan_qty || null)
                            .input('dc_qty', sql.Float, data.dc_qty || null)
                            .input('component_tracking', sql.NVarChar, data.component_tracking || null)
                            .input('wip_qty', sql.Float, data.wip_qty || null)
                            .input('iu_order_qty', sql.Float, data.iu_order_qty || null)
                            .input('iu_dc_qty', sql.Float, data.iu_dc_qty || null)
                            .input('iu_reject_dc_qty', sql.Float, data.iu_reject_dc_qty || null)
                            .input('req_sequence', sql.Int, data.req_sequence || null)
                            .input('nc_qty', sql.Float, data.nc_qty || null)
                            .input('qc_qty', sql.Float, data.qc_qty || null)
                            .input('final_qc_qty', sql.Float, data.final_qc_qty || null)
                            .input('inhouse_rew_qty', sql.Float, data.inhouse_rew_qty || null)
                            .input('rew_wip_qty', sql.Float, data.rew_wip_qty || null)
                            .input('rew_in_qty', sql.Float, data.rew_in_qty || null)
                            .input('rew_out_qty', sql.Float, data.rew_out_qty || null)
                            .input('salvage_qty', sql.Float, data.salvage_qty || null)
                            .input('jo_qty', sql.Float, data.jo_qty || null)
                            .input('inventory', sql.Float, data.inventory || null)
                            .input('sc_value', sql.Float, data.sc_value || null)
                            .input('sc_qty', sql.Float, data.sc_qty || null)
                            .input('place', sql.NVarChar, data.place || null)
                            .input('inprocess_qty', sql.Float, data.inprocess_qty || null)
                            .input('enable_routing', sql.NVarChar, data.enable_routing || null)
                            .input('serial_no_creation', sql.NVarChar, data.serial_no_creation || null)
                            .input('meltlog_sheet', sql.NVarChar, data.meltlog_sheet || null)
                            .input('by_product_cost', sql.Float, data.by_product_cost || null)
                            .input('item_code', sql.NVarChar, data.item_code || null)
                            .input('mc_cost', sql.Float, data.mc_cost || null)
                            .input('wip_value', sql.NVarChar, data.wip_value || null)
                            .input('mls_status', sql.NVarChar, data.mls_status || null)
                            .input('length', sql.Float, data.length || null)
                            .input('width', sql.Float, data.width || null)
                            .input('thickness', sql.Float, data.thickness || null)
                            .input('density', sql.Float, data.density || null)
                            .input('barcode_details', sql.NVarChar, data.barcode_details || null)
                            .input('third_party_qc', sql.NVarChar, data.third_party_qc || null)
                            .input('setup_cost', sql.Float, data.setup_cost || null)
                            .input('tpi_qty', sql.Float, data.tpi_qty || null)
                            .input('tpi_value', sql.NVarChar, data.tpi_value || null)
                            .input('excess_qty', sql.Float, data.excess_qty || null)
                            .input('dim1_code', sql.NVarChar, data.dim1_code || null)
                            .input('dim1_name', sql.NVarChar, data.dim1_name || null)
                            .input('dim2_code', sql.NVarChar, data.dim2_code || null)
                            .input('dim2_name', sql.NVarChar, data.dim2_name || null)
                            .input('dim3_code', sql.NVarChar, data.dim3_code || null)
                            .input('dim3_name', sql.NVarChar, data.dim3_name || null)
                            .input('dim4_code', sql.NVarChar, data.dim4_code || null)
                            .input('dim4_name', sql.NVarChar, data.dim4_name || null)
                            .input('dim5_code', sql.NVarChar, data.dim5_code || null)
                            .input('dim5_name', sql.NVarChar, data.dim5_name || null)
                            .input('qty_in_nos', sql.Int, data.qty_in_nos || null)
                            .input('split_qty', sql.Float, data.split_qty || null)
                            .input('split_qty1', sql.Float, data.split_qty1 || null)
                            .input('transfer_in_qty', sql.Float, data.transfer_in_qty || null)
                            .input('transfer_out_qty', sql.Float, data.transfer_out_qty || null)
                            .input('rework_cost', sql.Float, data.rework_cost || null)
                            .input('split_in_value', sql.Float, data.split_in_value || null)
                            .input('split_out_value', sql.Float, data.split_out_value || null)
                            .input('trans_in_value', sql.Float, data.trans_in_value || null)
                            .input('trans_out_value', sql.Float, data.trans_out_value || null)
                            .input('prev_oper_reject_qty', sql.Float, data.prev_oper_reject_qty || null)
                            .input('trans_out_qty1', sql.Float, data.trans_out_qty1 || null)
                            .input('prev_oper_stock', sql.Float, data.prev_oper_stock || null)
                            .input('reopen_qty', sql.Float, data.reopen_qty || null)
                            .input('created_by', sql.Int, user_id)
                            .input('created_at', sql.DateTime, new Date())
                            .query(`
                            INSERT INTO ${this.tablename} (wo_id,
                                routing_id, 
                                process_id, 
                                process_description, 
                                sequence_no, 
                                work_place, 
                                work_center, 
                                inventory_type, 
                                item_id, 
                                item_no, 
                                item_name, 
                                specification, 
                                drawing_no, 
                                revision_no, 
                                inprocess_qc, 
                                final_qc, 
                                serial_batch_creation, 
                                scrap_item_id, 
                                scrap_item_no, 
                                scrap_item_name, 
                                scrap_item_uom, 
                                scrap_qty, 
                                setup_time, 
                                setup_time_measer, 
                                cycle_time, 
                                cycle_time_measer, 
                                lead_time, 
                                inspection_time, 
                                inspection_time_measer, 
                                qty_per_hr, 
                                mc_expense_acct, 
                                tool_expense_acct, 
                                labour_expense_acct, 
                                conversion_cost, 
                                subcontract_cost, 
                                consumable_cost, 
                                labour_cost, 
                                tool_cost, 
                                unit_cost, 
                                remarks, 
                                material_cost, 
                                vendor_id, 
                                vendor_code, 
                                vendor_name, 
                                machine_no, 
                                barcode, 
                                setup_time_measr, 
                                new_sequence_no, 
                                sup_process_id, 
                                sup_process_name, 
                                sup_seq, 
                                new_sup_seq, 
                                parallel_process, 
                                process_less_percent, 
                                bom_details, 
                                cycle_time_measr, 
                                by_product_details, 
                                component_details, 
                                serial_batch_details, 
                                size_color_details, 
                                size_color_component_details, 
                                start_date, 
                                end_date, 
                                transfer_planned_rate, 
                                wo_qty, 
                                scrap_item, 
                                scrap_uom, 
                                in_qty, 
                                cut_no_tracking, 
                                out_qty, 
                                acc_qty, 
                                rework_qty, 
                                reject_qty, 
                                color_size_tracking, 
                                procurement_qty, 
                                purchase_indent_qty, 
                                daily_plan_qty, 
                                dc_qty, 
                                component_tracking, 
                                wip_qty, 
                                iu_order_qty, 
                                iu_dc_qty, 
                                iu_reject_dc_qty, 
                                req_sequence, 
                                nc_qty, 
                                qc_qty, 
                                final_qc_qty, 
                                inhouse_rew_qty, 
                                rew_wip_qty, 
                                rew_in_qty, 
                                rew_out_qty, 
                                salvage_qty, 
                                jo_qty, 
                                inventory, 
                                sc_value, 
                                sc_qty, 
                                place, 
                                inprocess_qty, 
                                enable_routing, 
                                serial_no_creation, 
                                meltlog_sheet, 
                                by_product_cost, 
                                item_code, 
                                mc_cost, 
                                wip_value, 
                                mls_status, 
                                length, 
                                width, 
                                thickness, 
                                density, 
                                barcode_details, 
                                third_party_qc, 
                                setup_cost, 
                                tpi_qty, 
                                tpi_value, 
                                excess_qty, 
                                dim1_code, 
                                dim1_name, 
                                dim2_code, 
                                dim2_name, 
                                dim3_code, 
                                dim3_name, 
                                dim4_code, 
                                dim4_name, 
                                dim5_code, 
                                dim5_name, 
                                qty_in_nos, 
                                split_qty, 
                                split_qty1, 
                                transfer_in_qty, 
                                transfer_out_qty, 
                                rework_cost, 
                                split_in_value, 
                                split_out_value, 
                                trans_in_value, 
                                trans_out_value, 
                                prev_oper_reject_qty, 
                                trans_out_qty1, 
                                prev_oper_stock, 
                                reopen_qty, 
                                
                                created_by ,
                                created_at)
                                            VALUES (@wo_id,
                                @routing_id,
                                @process_id,
                                @process_description,
                                @sequence_no,
                                @work_place,
                                @work_center,
                                @inventory_type,
                                @item_id,
                                @item_no,
                                @item_name,
                                @specification,
                                @drawing_no,
                                @revision_no,
                                @inprocess_qc,
                                @final_qc,
                                @serial_batch_creation,
                                @scrap_item_id,
                                @scrap_item_no,
                                @scrap_item_name,
                                @scrap_item_uom,
                                @scrap_qty,
                                @setup_time,
                                @setup_time_measer,
                                @cycle_time,
                                @cycle_time_measer,
                                @lead_time,
                                @inspection_time,
                                @inspection_time_measer,
                                @qty_per_hr,
                                @mc_expense_acct,
                                @tool_expense_acct,
                                @labour_expense_acct,
                                @conversion_cost,
                                @subcontract_cost,
                                @consumable_cost,
                                @labour_cost,
                                @tool_cost,
                                @unit_cost,
                                @remarks,
                                @material_cost,
                                @vendor_id,
                                @vendor_code,
                                @vendor_name,
                                @machine_no,
                                @barcode,
                                @setup_time_measr,
                                @new_sequence_no,
                                @sup_process_id,
                                @sup_process_name,
                                @sup_seq,
                                @new_sup_seq,
                                @parallel_process,
                                @process_less_percent,
                                @bom_details,
                                @cycle_time_measr,
                                @by_product_details,
                                @component_details,
                                @serial_batch_details,
                                @size_color_details,
                                @size_color_component_details,
                                @start_date,
                                @end_date,
                                @transfer_planned_rate,
                                @wo_qty,
                                @scrap_item,
                                @scrap_uom,
                                @in_qty,
                                @cut_no_tracking,
                                @out_qty,
                                @acc_qty,
                                @rework_qty,
                                @reject_qty,
                                @color_size_tracking,
                                @procurement_qty,
                                @purchase_indent_qty,
                                @daily_plan_qty,
                                @dc_qty,
                                @component_tracking,
                                @wip_qty,
                                @iu_order_qty,
                                @iu_dc_qty,
                                @iu_reject_dc_qty,
                                @req_sequence,
                                @nc_qty,
                                @qc_qty,
                                @final_qc_qty,
                                @inhouse_rew_qty,
                                @rew_wip_qty,
                                @rew_in_qty,
                                @rew_out_qty,
                                @salvage_qty,
                                @jo_qty,
                                @inventory,
                                @sc_value,
                                @sc_qty,
                                @place,
                                @inprocess_qty,
                                @enable_routing,
                                @serial_no_creation,
                                @meltlog_sheet,
                                @by_product_cost,
                                @item_code,
                                @mc_cost,
                                @wip_value,
                                @mls_status,
                                @length,
                                @width,
                                @thickness,
                                @density,
                                @barcode_details,
                                @third_party_qc,
                                @setup_cost,
                                @tpi_qty,
                                @tpi_value,
                                @excess_qty,
                                @dim1_code,
                                @dim1_name,
                                @dim2_code,
                                @dim2_name,
                                @dim3_code,
                                @dim3_name,
                                @dim4_code,
                                @dim4_name,
                                @dim5_code,
                                @dim5_name,
                                @qty_in_nos,
                                @split_qty,
                                @split_qty1,
                                @transfer_in_qty,
                                @transfer_out_qty,
                                @rework_cost,
                                @split_in_value,
                                @split_out_value,
                                @trans_in_value,
                                @trans_out_value,
                                @prev_oper_reject_qty,
                                @trans_out_qty1,
                                @prev_oper_stock,
                                @reopen_qty,
                                @created_by ,
                                @created_at)
            `);
                    }
                }
            }

            await transaction.commit();
        } catch (error) {
            throw new Error(`Error inserting or updating multiple WorkOrderRouting records: ${error.message}`);
        }
    }
    static async getByWorkorderId(wo_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('wo_id', sql.Int, wo_id)
                // .query(`SELECT A.*, C.item_no, C.name AS item_name, D.name AS uom_code 
                //         FROM ${this.tablename} AS A
                //         LEFT JOIN items AS C ON A.item_id = C.id
                //         LEFT JOIN uom_groups AS D ON C.uom_group_id = D.id
                //         WHERE A.wo_id = @wo_id`);
                .query(`SELECT A.*, B.wo_no, FORMAT(B.document_date, 'yyyy-MM-dd') as wo_date, B.consumption_type
                    FROM ${this.tablename} AS A
                     LEFT JOIN work_orders AS B ON A.wo_id = B.id
                    WHERE A.wo_id = @wo_id`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching WorkOrderItem records by Work Order ID: ${error.message}`);
        }
    }
    //getByWorkorderId_new
    static async getByWorkorderId_new(wo_id, opp_id, req) {
        try {
            const pool = await getConnection(req);
    
            // Convert to numbers to ensure type-safe comparison
            wo_id = Number(wo_id);
            opp_id = Number(opp_id);
    
            const request = pool.request()
                .input('wo_id', sql.Int, wo_id)
                .input('opp_id', sql.Int, opp_id);
    
            // Base query
            let query = `
                SELECT A.*, B.wo_no, FORMAT(B.document_date, 'yyyy-MM-dd') AS wo_date, B.consumption_type,
                A.id AS wo_line_id,
                 (ISNULL(A.wo_qty,0)) AS balance_qty

                FROM ${this.tablename} AS A
                LEFT JOIN work_orders AS B ON A.wo_id = B.id
                WHERE A.wo_id = @wo_id`;
        //(ISNULL(A.wo_qty,0) - ISNULL(A.produce_qty,0)) AS balance_qty
            // Add extra filter only if opp_id is NOT 0
            if (opp_id !== 0) {
                query += ` AND A.process_id = @opp_id`;
            }
    
            // Debug log
            console.log("Executing Routing Query:", query);
            console.log("With Parameters:", { wo_id, opp_id });
    
            const result = await request.query(query);
            return result.recordset;
    
        } catch (error) {
            throw new Error(`Error fetching WorkOrderRouting records by Work Order ID: ${error.message}`);
        }
    }
    
    static async getdailywoReport(start_date, end_date, req) {
        try {
    
          const pool = await getConnection(req);
    
          let query = `SELECT distinct a.wo_no WORNo,a.document_date WODate,a.item_id,b.item_no ProductCode,b.name ProductName,
                        c.process_id OperID,c.process_description OperName,
                        ISNULL(C.wo_qty,0) as WOQty,
                        ISNULL(C.accept_qty,0) AS AcceptQty,
                        ISNULL(C.rework_qty,0) AS ReworkQty,
                        ISNULL(C.reject_qty,0) AS RejectQty,

                        (isnull(C.wo_qty,0)-isnull(C.indent_qty,0)) BalanceQty

                        FROM work_orders as a 
                        left join items as b on b.id=a.item_id
                        left join work_orders_routings as c on c.wo_id=a.id

                            where a.document_date BETWEEN @start_date AND @end_date;
                `
    
          let request = pool.request()
            .input("start_date", sql.Date, start_date)
            .input("end_date", sql.Date, end_date);
    
          // Print the constructed query
          // console.log("Constructed Query:", query);
    
          // console.log("year:", year);
          // console.log("month:", month);
          // Execute the main query to get the paginated result set
          const result = await request.query(query);
          const recordset = result.recordset;
    
          return recordset;
    
        } catch (err) {
          console.error('Error retrieving getWODailySummary:', err);
          throw new Error('Error retrieving getWODailySummary');
        }
      } 
    static async updateWorkOrderRoutingQty(req,records) {
        try {
            const pool = await getConnection(req);
            const transaction = new sql.Transaction(pool);

            await transaction.begin();
            const user_id = req.user?.id || 1; // fallback to 1 or fetch from session/token

            for (const data of records) {
                const checkResult = await new sql.Request(transaction)
                    .input('wo_id', sql.Int, data.wo_id)
                    .input('operation_id', sql.Int, data.operation_id)
                    .query(`SELECT id FROM ${this.tablename} WHERE wo_id = @wo_id AND operation_id=@operation_id`);

                const requestAction = new sql.Request(transaction);
                if (data.item_id !== "") {
                    if (checkResult.recordset.length > 0) {
                        // Update existing record
                        await requestAction
                            .input('id', sql.Int, checkResult.recordset[0].id)
                            .input('wo_id', sql.Int, data.wo_id ||null)

                            .input('quantity', sql.Float, data.quantity || null)

                            .input('base_qty', sql.Float, data.base_qty || null)
                            .input('plan_qty', sql.Float, data.plan_qty || null)

                            .input('qty', sql.Int, data.qty || null)

                            .input('scrap_qty', sql.Float, data.scrap_qty || null)

                            .input('indent_qty', sql.NVarChar, data.indent_qty || null)

                            .input('stk_alk_ind_qty', sql.Float, data.stk_alk_ind_qty || null)
                            .input('committed_qty', sql.Float, data.committed_qty || null)

                            .input('purchase_indent_qty', sql.Float, data.purchase_indent_qty || null)
                            .input('issue_qty', sql.Int, data.issue_qty || null)
                            .input('open_issue_qty', sql.Int, data.open_issue_qty || null)

                            .input('issued_qty_without_indent', sql.NVarChar, data.issued_qty_without_indent || null)
                            .input('dc_qty', sql.Int, data.dc_qty || null)
                            .input('iu_dc_qty', sql.Int, data.iu_dc_qty || null)

                            .input('consumed_qty', sql.Int, data.consumed_qty || null)
                            .input('ret_ind_qty', sql.Int, data.ret_ind_qty || null)
                            .input('returned_qty', sql.Int, data.returned_qty || null)

                            .input('updated_by', sql.Int, user_id)
                            .input('updated_at', sql.DateTime, new Date())
                            .query(`
                                    UPDATE ${this.tablename}
                                    SET wo_id = @wo_id,
                                        quantity  = @quantity ,
                                        base_qty  = @base_qty ,
                                        plan_qty  = @plan_qty ,
                                        qty  = @qty ,
                                        scrap_qty = @scrap_qty,
                                        indent_qty  = @indent_qty ,
                                        stk_alk_ind_qty = @stk_alk_ind_qty,
                                        committed_qty  = @committed_qty ,
                                        purchase_indent_qty  = @purchase_indent_qty ,
                                        issue_qty  = @issue_qty ,
                                        open_issue_qty  = @open_issue_qty ,
                                        issued_qty_without_indent  = @issued_qty_without_indent ,
                                        dc_qty  = @dc_qty ,
                                        iu_dc_qty = @iu_dc_qty,
                                        consumed_qty  = @consumed_qty ,
                                        ret_ind_qty  = @ret_ind_qty ,
                                        returned_qty  = @returned_qty ,
                                        updated_by = @updated_by,
                                        updated_at = @updated_at

                                    WHERE id = @id
                                `);
                    }
                }
            }


            await transaction.commit();
        } catch (error) {
            throw new Error(`Error inserting or updating multiple WorkOrderItem records: ${error.message}`);
        }
    }
}

module.exports = WorkOrderRouting;
