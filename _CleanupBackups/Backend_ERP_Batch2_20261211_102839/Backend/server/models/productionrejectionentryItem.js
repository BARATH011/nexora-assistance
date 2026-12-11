const sql = require('mssql');
const getConnection = require('../server'); // Assuming this file provides the database connection

class productionrejectionentryItem {
    static tablename = 'production_rejection_entry_items'
    // Function to create a new production indent item
 static async create(data, req) {
    try {
        const pool = await getConnection(req);

        const result = await pool.request()
            .input('rejection_id', sql.Int, data.rejection_id || null)
            .input('wo_id', sql.Int, data.wo_id || null)
            .input('item_code', sql.NVarChar(10), data.item_code || null)
            .input('item_name', sql.NVarChar(sql.MAX), data.item_name || null)
            .input('uom', sql.NVarChar(10), data.uom || null)
            .input('rejected_qty', sql.Float, data.rejected_qty || null)
            .input('scrap_item_no', sql.NVarChar(10), data.scrap_item_no || null)
            .input('scrap_item_name', sql.NVarChar(sql.MAX), data.scrap_item_name || null)
            .input('scrap_whs', sql.Int, data.scrap_whs || null)
            .input('scrap_qty', sql.Float, data.scrap_qty || null)
            .input('scrap_item_id', sql.Int, data.scrap_item_id || null)
            .input('salvage_item_no', sql.NVarChar(10), data.salvage_item_no || null)
            .input('salvage_item_id', sql.Int, data.salvage_item_id || null)
            .input('salvage_whs', sql.Int, data.salvage_whs || null)
            .input('salvage_qty', sql.Float, data.salvage_qty || null)
            .input('remarks', sql.NVarChar(sql.MAX), data.remarks || null)
            .input('salvage_item_name', sql.NVarChar(sql.MAX), data.salvage_item_name || null)
            .query(`
                INSERT INTO ${this.tablename} (
                    rejection_id, wo_id, item_code, item_name, uom, rejected_qty,
                    scrap_item_no, scrap_item_name, scrap_whs, scrap_qty, scrap_item_id,
                    salvage_item_no, salvage_item_id, salvage_whs, salvage_qty,
                    remarks, salvage_item_name
                ) VALUES (
                    @rejection_id, @wo_id, @item_code, @item_name, @uom, @rejected_qty,
                    @scrap_item_no, @scrap_item_name, @scrap_whs, @scrap_qty, @scrap_item_id,
                    @salvage_item_no, @salvage_item_id, @salvage_whs, @salvage_qty,
                    @remarks, @salvage_item_name
                );
                SELECT SCOPE_IDENTITY() AS id;
            `);

        return result.recordset[0].id;
    } catch (error) {
        console.error('Error in create:', error);
        throw error;
    }
}

    

    // Function to get all production indent items
    // static async getAll() {
    //     try {
    //         const pool = await getConnection(req);
    //         const result = await pool.request().query(`SELECT * FROM  ${this.tablename} `);
    //         return result.recordset;
    //     } catch (error) {
    //         throw error;
    //     }
    // };




  
        //getItemDetails

   // Function to get production indent item by ID
static async getById(id, req) {
    try {
        // Validate input
        if (!id || isNaN(id)) {
            throw new Error('Invalid ID provided to getById');
        }

        // Get DB connection
        const pool = await getConnection(req);

        // Execute query
        const result = await pool.request()
            .input('id', sql.Int, id)
            .query(`SELECT * FROM ${this.tablename} WHERE id = @id`);

        // Return first row or null if not found
        return result.recordset[0] || null;

    } catch (error) {
        console.error('Error in getById:', error.message);
        throw new Error(`Failed to fetch record by ID: ${error.message}`);
    }
}

static async getByRejectionId(id, req) {
    try {
        // Validate input
        if (!id || isNaN(id)) {
            throw new Error('Invalid ID provided to getById');
        }

        // Get DB connection
        const pool = await getConnection(req);

        // Execute query
        const result = await pool.request()
            .input('id', sql.Int, id)
            .query(`SELECT * FROM ${this.tablename} WHERE rejection_id = @id`);

        // Return first row or null if not found
        return result.recordset|| null;

    } catch (error) {
        console.error('Error in getById:', error.message);
        throw new Error(`Failed to fetch record by ID: ${error.message}`);
    }
}



    // Insert or update multiple records in one transaction
//     static async insertOrUpdateMultiple(indent_id, records, user_id, req) {
//         // let transaction;
//         const pool = await getConnection(req);
// const transaction = new sql.Transaction(pool);
//         try {
//             console.log("insertingIndentItems", indent_id, user_id);
//             const pool = await getConnection(req); 
//             // transaction = new sql.Transaction(pool);

//             await transaction.begin();

//             for (const item of records) {
//                 console.log("itemsss", item);
                
//                 await transaction.request()
//                     .input('id', sql.Int, item.id)
//                     .input('indent_id', sql.Int, indent_id)
//                     .input('wo_id', sql.Int, item.wo_id)
//                     .input('wo_no', sql.NVarChar(50), item.wo_no.toString())
//                     .input('wo_line_id', sql.Int, item.wo_line_id)
//                     .input('item_id', sql.Int, item.item_id)
//                     .input('item_no', sql.NVarChar(50), item.item_no)
//                     .input('item_name', sql.NVarChar(sql.MAX), item.item_name)
//                     .input('uom_code', sql.NVarChar(50), item.uom_code)
//                     .input('process_id', sql.Int, item.process_id)
//                     .input('process_name', sql.Float, item.process_name)
//                     .input('sequence_no', sql.NVarChar(sql.MAX), item.sequence_no)
//                     .input('sp_oper_code', sql.NVarChar(sql.MAX), item.sp_oper_code)
//                     .input('sp_oper_name', sql.NVarChar(sql.MAX), item.sp_oper_name)
//                     .input('sp_sequence', sql.Int, item.sp_sequence)
//                     .input('prefered_vendor_code', sql.NVarChar(sql.MAX), item.prefered_vendor_code)
//                     .input('vendor_name', sql.NVarChar(sql.MAX), item.vendor_name)
//                     .input('part_no', sql.NVarChar(sql.MAX), item.part_no)
//                     .input('io_no', sql.NVarChar(sql.MAX), item.io_no)
//                     .input('item_spec', sql.NVarChar(sql.MAX), item.item_spec)
//                     .input('part_description', sql.NVarChar(sql.MAX), item.part_description)
//                     .input('size', sql.Int, item.size)
//                     .input('drawing_no', sql.NVarChar(sql.MAX), item.drawing_no)
//                     .input('color', sql.NVarChar(sql.MAX), item.color)
//                     .input('tag_no', sql.NVarChar(sql.MAX), item.tag_no)
//                     .input('combo', sql.NVarChar(sql.MAX), item.combo)
//                     .input('sheet_no', sql.NVarChar(sql.MAX), item.sheet_no)
//                     .input('yarn_fabric_color', sql.NVarChar(sql.MAX), item.yarn_fabric_color)
//                     .input('width', sql.Float, item.width)
//                     .input('thickness', sql.Float, item.thickness)
//                     .input('warehouse_code', sql.NVarChar(sql.MAX), item.warehouse_code)
//                     .input('issue_warehouse', sql.Int, item.issue_warehouse)
//                     .input('in_stock', sql.Float, item.in_stock)
//                     .input('stock_issue_warehouse', sql.Int, item.stock_issue_warehouse)
//                     .input('stores_sub_cont_stock', sql.Int, item.stores_sub_cont_stock)
//                     .input('bom_warehouse_stock', sql.Float, item.bom_warehouse_stock)
//                     .input('production_stock', sql.Float, item.production_stock)
//                     .input('qc_stock', sql.Float, item.qc_stock)
//                     .input('qty_in_nos', sql.Float, item.qty_in_nos)
//                     .input('base_qty', sql.Float, item.base_qty)
//                     .input('required_qty', sql.Float, item.required_qty)
//                     .input('indent_qty', sql.Float, item.indent_qty)
//                     .input('required_date', sql.Date, item.required_date)
//                     .input('project_id', sql.Int, item.project_id)
//                     .input('project_name', sql.NVarChar(sql.MAX), item.project_name)
//                     .input('dim1_code', sql.NVarChar(sql.MAX), item.dim1_code)
//                     .input('dim1_name', sql.NVarChar(sql.MAX), item.dim1_name)
//                     .input('width1', sql.Float, item.width1)
//                     .input('dim2_code', sql.NVarChar(sql.MAX), item.dim2_code)
//                     .input('dim2_name', sql.NVarChar(sql.MAX), item.dim2_name)
//                     .input('dim3_code', sql.NVarChar(sql.MAX), item.dim3_code)
//                     .input('height', sql.Float, item.height)
//                     .input('dim3_name', sql.NVarChar(sql.MAX), item.dim3_name)
//                     .input('dim4_code', sql.NVarChar(sql.MAX), item.dim4_code)
//                     .input('dim4_name', sql.Int, item.dim4_name)
//                     .input('height1', sql.Float, item.height1)
//                     .input('dim5_code', sql.NVarChar(sql.MAX), item.dim5_code)
//                     .input('dim5_name', sql.NVarChar(sql.MAX), item.dim5_name)
//                     .input('dia', sql.Float, item.dia)
//                     .input('allocated_qty', sql.Float, item.allocated_qty)
//                     .input('procurement_qty', sql.Float, item.procurement_qty)
//                     .input('issue_qty', sql.Float, item.issue_qty)
//                     .input('purchase_indent_qty', sql.Float, item.purchase_indent_qty)
//                     .input('return_ind_qty', sql.Float, item.return_ind_qty)
//                     .input('return_qty', sql.Float, item.return_qty)
//                     .input('cancel', sql.Float, item.cancel)
//                     .input('open_issue_qty', sql.Float, item.open_issue_qty)
//                     .input('remarks', sql.Text, item.remarks)
//                     .input('created_by', sql.Int, user_id)
//                     .input('created_at', sql.DateTime, item.created_at || new Date())
//                     .input('updated_by', sql.Int, user_id)
//                     .input('updated_at', sql.DateTime, item.updated_at || new Date())
//                     .query(`
//             MERGE  ${this.tablename}  AS target
//             USING (SELECT @id as id, @wo_id AS wo_id, @indent_id AS indent_id) AS source
//             ON target.wo_id = source.wo_id AND target.indent_id = source.indent_id AND target.id = source.id
//             WHEN MATCHED THEN
//               UPDATE SET
//                 wo_no = @wo_no,
//                 wo_line_id = @wo_line_id,
//                 item_id = @item_id,
//                 item_no = @item_no,
//                 item_name = @item_name,
//                 uom_code = @uom_code,
//                 process_id = @process_id,
//                 process_name = @process_name,
//                 sequence_no = @sequence_no,
//                 sp_oper_code = @sp_oper_code,
//                 sp_oper_name = @sp_oper_name,
//                 sp_sequence = @sp_sequence,
//                 prefered_vendor_code = @prefered_vendor_code,
//                 vendor_name = @vendor_name,
//                 part_no = @part_no,
//                 io_no = @io_no,
//                 item_spec = @item_spec,
//                 part_description = @part_description,
//                 size = @size,
//                 drawing_no = @drawing_no,
//                 color = @color,
//                 tag_no = @tag_no,
//                 combo = @combo,
//                 sheet_no = @sheet_no,
//                 yarn_fabric_color = @yarn_fabric_color,
//                 width = @width,
//                 thickness = @thickness,
//                 warehouse_code = @warehouse_code,
//                 issue_warehouse = @issue_warehouse,
//                 in_stock = @in_stock,
//                 stock_issue_warehouse = @stock_issue_warehouse,
//                 stores_sub_cont_stock = @stores_sub_cont_stock,
//                 bom_warehouse_stock = @bom_warehouse_stock,
//                 production_stock = @production_stock,
//                 qc_stock = @qc_stock,
//                 qty_in_nos = @qty_in_nos,
//                 base_qty = @base_qty,
//                 required_qty = @required_qty,
//                 indent_qty = @indent_qty,
//                 required_date = @required_date,
//                 project_id = @project_id,
//                 project_name = @project_name,
//                 dim1_code = @dim1_code,
//                 dim1_name = @dim1_name,
//                 width1 = @width1,
//                 dim2_code = @dim2_code,
//                 dim2_name = @dim2_name,
//                 dim3_code = @dim3_code,
//                 height = @height,
//                 dim3_name = @dim3_name,
//                 dim4_code = @dim4_code,
//                 dim4_name = @dim4_name,
//                 height1 = @height1,
//                 dim5_code = @dim5_code,
//                 dim5_name = @dim5_name,
//                 dia = @dia,
//                 allocated_qty = @allocated_qty,
//                 procurement_qty = @procurement_qty,
//                 issue_qty = @issue_qty,
//                 purchase_indent_qty = @purchase_indent_qty,
//                 return_ind_qty = @return_ind_qty,
//                 return_qty = @return_qty,
//                 cancel = @cancel,
//                 open_issue_qty = @open_issue_qty,
//                 remarks = @remarks,
//                 created_by = @created_by,
//                 created_at = @created_at,
//                 updated_by = @updated_by,
//                 updated_at = @updated_at
//             WHEN NOT MATCHED THEN
//               INSERT (wo_id, indent_id, wo_no, wo_line_id, item_id, item_no, item_name, uom_code, process_id, process_name, sequence_no, sp_oper_code, sp_oper_name, sp_sequence, prefered_vendor_code, vendor_name, part_no, io_no, item_spec, part_description, size, drawing_no, color, tag_no, combo, sheet_no, yarn_fabric_color, width, thickness, warehouse_code, issue_warehouse, in_stock, stock_issue_warehouse, stores_sub_cont_stock, bom_warehouse_stock, production_stock, qc_stock, qty_in_nos, base_qty, required_qty, indent_qty, required_date, project_id, project_name, dim1_code, dim1_name, width1, dim2_code, dim2_name, dim3_code, height, dim3_name, dim4_code, dim4_name, height1, dim5_code, dim5_name, dia, allocated_qty, procurement_qty, issue_qty, purchase_indent_qty, return_ind_qty, return_qty, cancel, open_issue_qty, remarks, created_by, created_at, updated_by, updated_at)
//               VALUES (@wo_id, @indent_id, @wo_no, @wo_line_id, @item_id, @item_no, @item_name, @uom_code, @process_id, @process_name, @sequence_no, @sp_oper_code, @sp_oper_name, @sp_sequence, @prefered_vendor_code, @vendor_name, @part_no, @io_no, @item_spec, @part_description, @size, @drawing_no, @color, @tag_no, @combo, @sheet_no, @yarn_fabric_color, @width, @thickness, @warehouse_code, @issue_warehouse, @in_stock, @stock_issue_warehouse, @stores_sub_cont_stock, @bom_warehouse_stock, @production_stock, @qc_stock, @qty_in_nos, @base_qty, @required_qty, @indent_qty, @required_date, @project_id, @project_name, @dim1_code, @dim1_name, @width1, @dim2_code, @dim2_name, @dim3_code, @height, @dim3_name, @dim4_code, @dim4_name, @height1, @dim5_code, @dim5_name, @dia, @allocated_qty, @procurement_qty, @issue_qty, @purchase_indent_qty, @return_ind_qty, @return_qty, @cancel, @open_issue_qty, 
//               @remarks, @created_by, @created_at, @updated_by, @updated_at);
//           `);
//             }

//             await transaction.commit();
//             console.log("finishing");
            
//             return { success: true, message: 'Records inserted or updated successfully.' };

//         } catch (error) {
//             if (transaction) await transaction.rollback();
//             throw new Error(`Transaction failed: ${error.message}`);
//         }
//     }


static async insertOrUpdateMultiple(rejection_id, records, user_id, req) {
    try {
        const pool = await getConnection(req);
        const transaction = new sql.Transaction(pool);

        await transaction.begin();

        for (const data of records) {
            const checkResult = await new sql.Request(transaction)
                .input('id', sql.Int, data.id || null)
                .query(`SELECT id FROM ${this.tablename} WHERE id = @id`);

            const requestAction = new sql.Request(transaction);

            if (checkResult.recordset.length > 0) {
                // ✅ Update existing record
                await requestAction
                    .input('id', sql.Int, data.id)
                    .input('rejection_id', sql.Int, rejection_id)
                    .input('wo_id', sql.Int, data.wo_id || null)
                    .input('item_code', sql.NVarChar(10), data.item_code || null)
                    .input('item_name', sql.NVarChar, data.item_name || null)
                    .input('uom', sql.NVarChar(10), data.uom || null)
                    .input('rejected_qty', sql.Float, data.rejected_qty || null)
                    .input('scrap_item_no', sql.NVarChar(10), data.scrap_item_no || null)
                    .input('scrap_item_name', sql.NVarChar, data.scrap_item_name || null)
                    .input('scrap_whs', sql.Int, data.scrap_whs || null)
                    .input('scrap_qty', sql.Float, data.scrap_qty || null)
                    .input('scrap_item_id', sql.Int, data.scrap_item_id || null)
                    .input('salvage_item_no', sql.NVarChar(10), data.salvage_item_no || null)
                    .input('salvage_item_id', sql.Int, data.salvage_item_id || null)
                    .input('salvage_whs', sql.Int, data.salvage_whs || null)
                    .input('salvage_qty', sql.Float, data.salvage_qty || null)
                    .input('salvage_item_name', sql.NVarChar, data.salvage_item_name || null)
                    .input('remarks', sql.NVarChar, data.remarks || null)
                    .query(`
                        UPDATE ${this.tablename}
                        SET rejection_id = @rejection_id,
                            wo_id = @wo_id,
                            item_code = @item_code,
                            item_name = @item_name,
                            uom = @uom,
                            rejected_qty = @rejected_qty,
                            scrap_item_no = @scrap_item_no,
                            scrap_item_name = @scrap_item_name,
                            scrap_whs = @scrap_whs,
                            scrap_qty = @scrap_qty,
                            scrap_item_id = @scrap_item_id,
                            salvage_item_no = @salvage_item_no,
                            salvage_item_id = @salvage_item_id,
                            salvage_whs = @salvage_whs,
                            salvage_qty = @salvage_qty,
                            salvage_item_name = @salvage_item_name,
                            remarks = @remarks
                        WHERE id = @id
                    `);
            } else {
                // ✅ Insert new record
                await requestAction
                    .input('rejection_id', sql.Int, rejection_id)
                    .input('wo_id', sql.Int, data.wo_id || null)
                    .input('item_code', sql.NVarChar(10), data.item_code || null)
                    .input('item_name', sql.NVarChar, data.item_name || null)
                    .input('uom', sql.NVarChar(10), data.uom || null)
                    .input('rejected_qty', sql.Float, data.rejected_qty || null)
                    .input('scrap_item_no', sql.NVarChar(10), data.scrap_item_no || null)
                    .input('scrap_item_name', sql.NVarChar, data.scrap_item_name || null)
                    .input('scrap_whs', sql.Int, data.scrap_whs || null)
                    .input('scrap_qty', sql.Float, data.scrap_qty || null)
                    .input('scrap_item_id', sql.Int, data.scrap_item_id || null)
                    .input('salvage_item_no', sql.NVarChar(10), data.salvage_item_no || null)
                    .input('salvage_item_id', sql.Int, data.salvage_item_id || null)
                    .input('salvage_whs', sql.Int, data.salvage_whs || null)
                    .input('salvage_qty', sql.Float, data.salvage_qty || null)
                    .input('salvage_item_name', sql.NVarChar, data.salvage_item_name || null)
                    .input('remarks', sql.NVarChar, data.remarks || null)
                    .query(`
                        INSERT INTO ${this.tablename} (
                            rejection_id, wo_id, item_code, item_name, uom, rejected_qty,
                            scrap_item_no, scrap_item_name, scrap_whs, scrap_qty, scrap_item_id,
                            salvage_item_no, salvage_item_id, salvage_whs, salvage_qty, salvage_item_name, remarks
                        ) VALUES (
                            @rejection_id, @wo_id, @item_code, @item_name, @uom, @rejected_qty,
                            @scrap_item_no, @scrap_item_name, @scrap_whs, @scrap_qty, @scrap_item_id,
                            @salvage_item_no, @salvage_item_id, @salvage_whs, @salvage_qty, @salvage_item_name, @remarks
                        )
                    `);
            }
        }

        await transaction.commit();
    } catch (error) {
        throw new Error(`Error inserting or updating multiple records in ${this.tablename}: ${error.message}`);
    }
}



}

module.exports = productionrejectionentryItem;
