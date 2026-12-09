const getConnection = require('../server');
const sql = require('mssql');

class WorkOrderItem {
    static tablename = 'work_orders_items';

    // Get all WorkOrderItem records
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`
        SELECT A.*, B.wo_no,B.document_date, A.id as wo_line_id
        FROM ${this.tablename} AS A
        LEFT JOIN work_orders AS B ON A.wo_id = B.id
        
        WHERE B.status = 'Released'
      `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching WorkOrderItem records: ${error.message}`);
        }
    }

    // Get WorkOrderItem record by id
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
            throw new Error(`Error fetching WorkOrderItem record: ${error.message}`);
        }
    }

    // Get WorkOrderItem records by Work Order ID
    static async getByWoId(wo_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('wo_id', sql.Int, wo_id)
                .query(`SELECT A.*,   D.name AS uom_code_name 
                        FROM ${this.tablename} AS A
                        LEFT JOIN items AS C ON A.item_id = C.id
                        LEFT JOIN uom_groups AS D ON C.uom_group_id = D.id
                        WHERE A.wo_id = @wo_id`);
                // .query(`SELECT A.*
                //     FROM ${this.tablename} AS A
                    
                //     WHERE A.wo_id = @wo_id`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching WorkOrderItem records by Work Order ID: ${error.message}`);
        }
    }

    // Create a new WorkOrderItem record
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
                .input('item_no', sql.NVarChar, data.item_no  || null)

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
            throw new Error(`Error creating WorkOrderItem record: ${error.message}`);
        }
    }

    // Update a WorkOrderItem record by id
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
            throw new Error(`Error updating WorkOrderItem record: ${error.message}`);
        }
    }

    // static async updateRemainingQty(records, userId, req) {
    //     try {
    //         const pool = await getConnection(req);
    //         const transaction = new sql.Transaction(pool);

    //         await transaction.begin();
    //         for (const data of records) {
    //             console.log("data.wo_line_id:", data.wo_line_id);
    //             console.log("data.remaining_base_qty:", data.remaining_base_qty);
    //             const checkResult = await new sql.Request(transaction)
    //                 .input('id', sql.Int, data.wo_line_id)
    //                 .query(`SELECT id, remaining_base_qty FROM ${this.tablename} WHERE id = @id`);

    //             const requestAction = new sql.Request(transaction);
    //             if (data.wo_line_id !== "") {
    //                 if (checkResult.recordset.length > 0) {

    //                     let old_remaining_base_qty = checkResult.recordset[0].remaining_base_qty || 0;
    //                     if (data.remaining_base_qty != "") {
    //                         data.remaining_base_qty = old_remaining_base_qty - data.remaining_base_qty;
    //                     }
    //                     // Update existing record
    //                     await requestAction
    //                         .input('id', sql.Int, data.wo_line_id)
    //                         .input('remaining_base_qty', sql.Int, data.remaining_base_qty || 0)
    //                         .input('updated_by', sql.Int, userId)
    //                         .input('updated_at', sql.DateTime, new Date())
    //                         .query(`
    //                             UPDATE ${this.tablename}
    //                             SET remaining_base_qty = @remaining_base_qty, updated_by = @updated_by, updated_at = @updated_at
    //                             WHERE id = @id
    //                             `);
    //                 }
    //             }
    //         }
    //         await transaction.commit();
    //     } catch (error) {
    //         throw new Error(`Error updating WorkOrderItem record: ${error.message}`);
    //     }
    // }

    // Delete a WorkOrderItem record by id
   
    static async updateRemainingQty(items, userId, req, transaction) {
        try {
          // Define table type
          const tvp = new sql.Table(); 
          tvp.columns.add('wo_id', sql.Int);
          tvp.columns.add('operId', sql.Int);
          tvp.columns.add('item_no', sql.NVarChar(50));
          tvp.columns.add('indent_qty', sql.Float);
          tvp.columns.add('updated_by', sql.Int);
      
          // Add rows
          for (const item of items) {
            tvp.rows.add(
              Number(item.wo_no), 
              Number(item.process_id), 
              item.item_no, 
              Number(item.indent_qty), 
              Number(userId)
            );
          }
      
          // Create request with transaction
          const request = new sql.Request(transaction);
          request.input('IndentData', tvp);
      
          // Execute stored procedure
          const result = await request.execute('UpdateIndentQtyBulk');
      
          console.log('✅ updateRemainingQty success:', result.rowsAffected);
          return result;
        } catch (err) {
          console.error('❌ updateRemainingQty error:', err.message);
          throw err;
        }
      }
      


   
   
   
   
   
    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            await pool.request()
                .input('id', sql.Int, id)
                .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
        } catch (error) {
            throw new Error(`Error deleting WorkOrderItem record: ${error.message}`);
        }
    }

    // Insert or update multiple WorkOrderItem records for a Work Order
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
                            .input('bom_id', sql.Int, data.bom_id || null)
                            .input('item_id', sql.Int, data.item_id || null)
                            .input('operId', sql.Int, data.operId || null)
                            .input('operName', sql.NVarChar, data.operName || null)
                            .input('quantity', sql.Float, data.quantity || null)
                            .input('warehouse_id', sql.Int, data.warehouse_id || null)
                            .input('issue_method', sql.Int, data.issue_method || null)
                            .input('product_std_cost', sql.Float, data.product_std_cost || null)
                            .input('total_product_cost', sql.Float, data.total_product_cost || null)
                            .input('price_list_id', sql.Int, data.price_list_id || null)
                            .input('unit_price', sql.Float, data.unit_price || null)
                            .input('total', sql.Float, data.total || null)
                            .input('item_no', sql.NVarChar, data.item_no || null)

                            .input('item_name', sql.NVarChar, data.item_name || null)
                            .input('uom_code', sql.NVarChar, data.uom_code.toString() || null)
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
                            .input('updated_by', sql.Int, user_id)
                            .input('updated_at', sql.DateTime, new Date())
                            .query(`
              UPDATE ${this.tablename}
              SET wo_id = @wo_id,
                bom_id  = @bom_id ,
                item_id  = @item_id ,
                operId= @operId,
                operName= @operName,
                quantity  = @quantity ,
                warehouse_id = @warehouse_id,
                issue_method  = @issue_method ,
                product_std_cost  = @product_std_cost ,
                total_product_cost = @total_product_cost,
                price_list_id  = @price_list_id ,
                unit_price  = @unit_price ,
                total  = @total ,
                item_no = @item_no ,
                item_name  = @item_name ,
                uom_code  = @uom_code ,
                yarn_fabric_color  = @yarn_fabric_color ,
                base_qty  = @base_qty ,
                plan_qty  = @plan_qty ,
                combo = @combo,
                weight  = @weight ,
                qty  = @qty ,
                fabric_garment_color  = @fabric_garment_color ,
                scrap_qty = @scrap_qty,
                scrap_size  = @scrap_size ,
                scrap_uom  = @scrap_uom ,
                indent_qty  = @indent_qty ,
                consumption = @consumption,
                stock_issue_whse  = @stock_issue_whse ,
                store_stock  = @store_stock ,
                bom_stock = @bom_stock,
                consumption_color  = @consumption_color ,
                production_stock  = @production_stock ,
                qc_stock = @qc_stock,
                issue_from_other_wo  = @issue_from_other_wo ,
                consumption_component  = @consumption_component ,
                stk_alk_ind_qty = @stk_alk_ind_qty,
                committed_qty  = @committed_qty ,
                qc_procurement  = @qc_procurement ,
                enable_routing = @enable_routing,
                purchase_indent_qty  = @purchase_indent_qty ,
                issue_qty  = @issue_qty ,
                open_issue_qty  = @open_issue_qty ,
                dia = @dia,
                issued_qty_without_indent  = @issued_qty_without_indent ,
                dc_qty  = @dc_qty ,
                iu_dc_qty = @iu_dc_qty,
                barcode  = @barcode ,
                consumed_qty  = @consumed_qty ,
                ret_ind_qty  = @ret_ind_qty ,
                returned_qty  = @returned_qty ,
                cons_value  = @cons_value ,
                length  = @length ,
                width  = @width ,
                inner_dia = @inner_dia,
                no_of_roll  = @no_of_roll ,
                part_no  = @part_no ,
                part_description  = @part_description ,
                drawing_no = @drawing_no,
                pencentage_gpl  = @pencentage_gpl ,
                rev_no  = @rev_no ,
                tag_no  = @tag_no ,
                item_type = @item_type,
                grp_name  = @grp_name ,
                bulk_issue  = @bulk_issue ,
                cancelled  = @cancelled ,
                make = @make,
                current_status  = @current_status ,
                width1  = @width1 ,
                height1  = @height1 ,
                child_no = @child_no,
                diameter  = @diameter ,
                item_spec  = @item_spec ,
                height  = @height ,
                tray_layer_shelves = @tray_layer_shelves,
                serial_no_mapping  = @serial_no_mapping ,
                prefix  = @prefix ,
                serial_no_copy_to_parent_item   = @serial_no_copy_to_parent_item  ,
                narration  = @narration ,
                remarks = @remarks,
                updated_by = @updated_by,
                updated_at = @updated_at

              WHERE id = @id
            `);
                    } else {
                        // Insert new record
                        await requestAction
                            .input('wo_id', sql.Int, wo_id)
                            .input('bom_id', sql.Int, data.bom_id || null)
                            .input('item_id', sql.Int, data.item_id || null)
                            .input('operId', sql.Int, data.operId || null)
                            .input('operName', sql.NVarChar, data.operName || null)
                            .input('quantity', sql.Float, data.quantity || null)
                            .input('warehouse_id', sql.Int, data.warehouse_id || null)
                            .input('issue_method', sql.Int, data.issue_method || null)
                            .input('product_std_cost', sql.Float, data.product_std_cost || null)
                            .input('total_product_cost', sql.Float, data.total_product_cost || null)
                            .input('price_list_id', sql.Int, data.price_list_id || null)
                            .input('unit_price', sql.Float, data.unit_price || null)
                            .input('total', sql.Float, data.total || null)
                            .input('item_no', sql.NVarChar, data.item_no || null)
                            .input('item_name', sql.NVarChar, data.item_name || null)
                            .input('uom_code', sql.NVarChar, data.uom_code.toString() || null)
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
                            .input('created_by', sql.Int, user_id)
                            .input('created_at', sql.DateTime, new Date())
                            .query(`
              INSERT INTO ${this.tablename} (wo_id,
bom_id ,
item_id ,
operId,
operName,
quantity ,
warehouse_id,
issue_method ,
product_std_cost ,
total_product_cost,
price_list_id ,
unit_price ,
total ,
item_no ,
item_name ,
uom_code ,
yarn_fabric_color ,
base_qty ,
plan_qty ,
combo,
weight ,
qty ,
fabric_garment_color ,
scrap_qty,
scrap_size ,
scrap_uom ,
indent_qty ,
consumption,
stock_issue_whse ,
store_stock ,
bom_stock,
consumption_color ,
production_stock ,
qc_stock,
issue_from_other_wo ,
consumption_component ,
stk_alk_ind_qty,
committed_qty ,
qc_procurement ,
enable_routing,
purchase_indent_qty ,
issue_qty ,
open_issue_qty ,
dia,
issued_qty_without_indent ,
dc_qty ,
iu_dc_qty,
barcode ,
consumed_qty ,
ret_ind_qty ,
returned_qty ,
cons_value ,
length ,
width ,
inner_dia,
no_of_roll ,
part_no ,
part_description ,
drawing_no,
pencentage_gpl ,
rev_no ,
tag_no ,
item_type,
grp_name ,
bulk_issue ,
cancelled ,
make,
current_status ,
width1 ,
height1 ,
child_no,
diameter ,
item_spec ,
height ,
tray_layer_shelves,
serial_no_mapping ,
prefix ,
serial_no_copy_to_parent_item  ,
narration ,
remarks,
created_by ,
created_at)
              VALUES (@wo_id,
@bom_id ,
@item_id ,
@operId,
@operName,
@quantity ,
@warehouse_id,
@issue_method ,
@product_std_cost ,
@total_product_cost,
@price_list_id ,
@unit_price ,
@total ,
@item_no,
@item_name ,
@uom_code ,
@yarn_fabric_color ,
@base_qty ,
@plan_qty ,
@combo,
@weight ,
@qty ,
@fabric_garment_color ,
@scrap_qty,
@scrap_size ,
@scrap_uom ,
@indent_qty ,
@consumption,
@stock_issue_whse ,
@store_stock ,
@bom_stock,
@consumption_color ,
@production_stock ,
@qc_stock,
@issue_from_other_wo ,
@consumption_component ,
@stk_alk_ind_qty,
@committed_qty ,
@qc_procurement ,
@enable_routing,
@purchase_indent_qty ,
@issue_qty ,
@open_issue_qty ,
@dia,
@issued_qty_without_indent ,
@dc_qty ,
@iu_dc_qty,
@barcode ,
@consumed_qty ,
@ret_ind_qty ,
@returned_qty ,
@cons_value ,
@length ,
@width ,
@inner_dia,
@no_of_roll ,
@part_no ,
@part_description ,
@drawing_no,
@pencentage_gpl ,
@rev_no ,
@tag_no ,
@item_type,
@grp_name ,
@bulk_issue ,
@cancelled ,
@make,
@current_status ,
@width1 ,
@height1 ,
@child_no,
@diameter ,
@item_spec ,
@height ,
@tray_layer_shelves,
@serial_no_mapping ,
@prefix ,
@serial_no_copy_to_parent_item  ,
@narration ,
@remarks,
@created_by ,
@created_at)
            `);
                    }
                }
            }

            await transaction.commit();
        } catch (error) {
            throw new Error(`Error inserting or updating multiple WorkOrderItem records: ${error.message}`);
        }
    }



    static async findItems(ids, req) {
        try {
            const pool = await getConnection(req);

            // If no ids are provided, return an empty array
            if (!ids || ids.length === 0) {
                return [];
            }

            // Use a single query to fetch all items with the provided ids
            const result = await pool.request()
                .input('ids', sql.VarChar(sql.MAX), ids.join(','))  // Join ids array into a comma-separated string
                .query(`
                    SELECT A.*, 

                           A.id AS base_line_id, 
                           C.item_no, 
                           C.name AS description, 
                           D.name AS uom_group_id 
                    FROM ${this.tablename} AS A
                    LEFT JOIN work_orders AS B ON A.wo_id = B.id
                    LEFT JOIN items AS C ON A.item_id = C.id
                    LEFT JOIN uom_groups AS D ON C.uom_group_id = D.id
                    WHERE A.id IN (${ids.join(',')})
                `);

            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching BillMaterialItem records: ${error.message}`);
        }
    }

    static async getItemDetails(wo_id, req) {
        try {
            const pool = await getConnection(req);
    
            const result = await pool.request()
             .input('wo_id', sql.Int, wo_id)  // 👈 pass the work order ID safely
                .query(`
                    SELECT A.*, 
                           A.wo_id AS wo_no, 
                           A.id AS wo_line_id,
                           C.name AS description, 
                           D.name AS uom_group_id,
                           Z.item_no AS h_item_no
                    FROM ${this.tablename} AS A
                    LEFT JOIN work_orders AS B ON A.wo_id = B.id
                    LEFT JOIN items AS C ON A.item_id = C.id
                    LEFT JOIN items AS Z ON A.bom_id = Z.id
                    LEFT JOIN uom_groups AS D ON C.uom_group_id = D.id
                    WHERE A.wo_id = @wo_id
                `);
    
            return result.recordset;
        } catch (error) {
            console.error("SQL error:", error);
            throw new Error(`Error fetching WorkOrderItem records: ${error.message}`);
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
                    ,A.operId AS process_id,A.OperName AS process_name
                    FROM ${this.tablename} AS A
                     LEFT JOIN work_orders AS B ON A.wo_id = B.id
                    WHERE A.wo_id = @wo_id`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching WorkOrderItem records by Work Order ID: ${error.message}`);
        }
    }

    static async getByWorkorderId_new(wo_id, opp_id, req) {
        try {
            const pool = await getConnection(req);
    
            // Convert to numbers
            wo_id = Number(wo_id);
            opp_id = Number(opp_id);
    
            let request = pool.request()
                .input('wo_id', sql.Int, wo_id)
                .input('opp_id', sql.Int, opp_id);
    
            let query = `
                SELECT A.*, B.wo_no, FORMAT(B.document_date, 'yyyy-MM-dd') as wo_date, 
                        B.consumption_type, A.operId AS process_id, A.OperName AS process_name,
                        A.uom_code AS uom_name, 
                        A.id AS wo_line_id
                    FROM ${this.tablename} AS A
                    LEFT JOIN work_orders AS B ON A.wo_id = B.id
                WHERE A.wo_id = @wo_id`;
    
            if (opp_id !== 0) {
                query += ` AND A.operId = @opp_id`;
            }
    
            console.log("Executing SQL Query:", query);
            console.log("With Parameters:", { wo_id, opp_id });
    
            const result = await request.query(query);
          
            return result.recordset;
    
        } catch (error) {
            throw new Error(`Error fetching WorkOrderItem records by Work Order ID: ${error.message}`);
        }
    }
    


    static async getdailywoItemReport(start_date, end_date, req) {
        try {
            const pool = await getConnection(req);
    
            let query = `
                SELECT DISTINCT
                    a.wo_no AS [WONO],
                    a.document_date AS [WorkOrderDate],
                    d.item_no AS [ProductCode],
                    d.name AS [ProductName],
                    b.operId AS [OperationID],
                    f.process_description AS [OperationName],
                    c.item_no AS [ItemCode],
                    c.name AS [ItemName],
                    g.warehouse_name AS [WareHouse],
                    ISNULL(b.plan_qty, 0) AS [Planned_Qty],
                    ISNULL(b.indent_qty, 0) AS [Indent_qty],
                    ISNULL(b.issue_qty, 0) AS [Issue_qty],
                    ISNULL(b.consumed_qty, 0) AS [Consume_qty],
                    (ISNULL(b.plan_qty, 0) - ISNULL(b.indent_qty, 0)) AS Balance_qty
                FROM work_orders a
                INNER JOIN work_orders_items b ON a.id = b.wo_id
                LEFT JOIN items c ON c.id = b.item_id
                LEFT JOIN items d ON d.id = a.item_id
                LEFT JOIN work_orders_routings f ON f.wo_id = a.id AND f.process_id = b.operId
                LEFT JOIN warehouses g ON g.id = b.warehouse_id
                WHERE a.document_date BETWEEN @start_date AND @end_date;
            `;
    
            let request = pool.request()
                .input("start_date", sql.Date, start_date)
                .input("end_date", sql.Date, end_date);
    
            // ✅ Console the query and parameters
            // console.log("Executing SQL Query:\n", query.trim());
            // console.log("With Parameters:", {
            //     start_date,
            //     end_date
            // });
    
            const result = await request.query(query);
            return result.recordset;
    
        } catch (err) {
            console.error('Error retrieving getWODailyItemSummary:', err);
            throw new Error('Error retrieving getWODailyItemSummary');
        }
    }
    
    // static async updateWorkOrderRoutingQty() {
    //     try {
    //         const pool = await getConnection(req);
    //         const transaction = new sql.Transaction(pool);

    //         await transaction.begin();

    //         for (const data of records) {
    //             const checkResult = await new sql.Request(transaction)
    //                 .input('wo_id', sql.Int, data.wo_id)
    //                 .input('operation_id', sql.Int, data.operation_id)
    //                 .query(`SELECT id FROM ${this.tablename} WHERE wo_id = @wo_id AND operation_id=@operation_id`);

    //             const requestAction = new sql.Request(transaction);
    //             if (data.item_id !== "") {
    //                 if (checkResult.recordset.length > 0) {
    //                     // Update existing record
    //                     await requestAction
    //                         .input('id', sql.Int, checkResult.recordset[0].id)
    //                         .input('wo_id', sql.Int, wo_id)

    //                         .input('quantity', sql.Float, data.quantity || null)

    //                         .input('base_qty', sql.Float, data.base_qty || null)
    //                         .input('plan_qty', sql.Float, data.plan_qty || null)

    //                         .input('qty', sql.Int, data.qty || null)

    //                         .input('scrap_qty', sql.Float, data.scrap_qty || null)

    //                         .input('indent_qty', sql.NVarChar, data.indent_qty || null)

    //                         .input('stk_alk_ind_qty', sql.Float, data.stk_alk_ind_qty || null)
    //                         .input('committed_qty', sql.Float, data.committed_qty || null)

    //                         .input('purchase_indent_qty', sql.Float, data.purchase_indent_qty || null)
    //                         .input('issue_qty', sql.Int, data.issue_qty || null)
    //                         .input('open_issue_qty', sql.Int, data.open_issue_qty || null)

    //                         .input('issued_qty_without_indent', sql.NVarChar, data.issued_qty_without_indent || null)
    //                         .input('dc_qty', sql.Int, data.dc_qty || null)
    //                         .input('iu_dc_qty', sql.Int, data.iu_dc_qty || null)

    //                         .input('consumed_qty', sql.Int, data.consumed_qty || null)
    //                         .input('ret_ind_qty', sql.Int, data.ret_ind_qty || null)
    //                         .input('returned_qty', sql.Int, data.returned_qty || null)

    //                         .input('updated_by', sql.Int, user_id)
    //                         .input('updated_at', sql.DateTime, new Date())
    //                         .query(`
    //                                 UPDATE ${this.tablename}
    //                                 SET wo_id = @wo_id,
    //                                     quantity  = @quantity ,
    //                                     base_qty  = @base_qty ,
    //                                     plan_qty  = @plan_qty ,
    //                                     qty  = @qty ,
    //                                     scrap_qty = @scrap_qty,
    //                                     indent_qty  = @indent_qty ,
    //                                     stk_alk_ind_qty = @stk_alk_ind_qty,
    //                                     committed_qty  = @committed_qty ,
    //                                     purchase_indent_qty  = @purchase_indent_qty ,
    //                                     issue_qty  = @issue_qty ,
    //                                     open_issue_qty  = @open_issue_qty ,
    //                                     issued_qty_without_indent  = @issued_qty_without_indent ,
    //                                     dc_qty  = @dc_qty ,
    //                                     iu_dc_qty = @iu_dc_qty,
    //                                     consumed_qty  = @consumed_qty ,
    //                                     ret_ind_qty  = @ret_ind_qty ,
    //                                     returned_qty  = @returned_qty ,
    //                                     updated_by = @updated_by,
    //                                     updated_at = @updated_at

    //                                 WHERE id = @id
    //                             `);
    //                 }
    //             }
    //         }


    //         await transaction.commit();
    //     } catch (error) {
    //         throw new Error(`Error inserting or updating multiple WorkOrderItem records: ${error.message}`);
    //     }
    // }
}

module.exports = WorkOrderItem;
