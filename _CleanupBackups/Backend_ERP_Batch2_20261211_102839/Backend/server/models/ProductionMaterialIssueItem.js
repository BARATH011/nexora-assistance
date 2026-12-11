const sql = require('mssql');
const getConnection = require('../server'); // Assuming you have a server module for database connection

class ProductionMaterialIssueItem {
    static tablename = 'production_material_issue_items';

    // Insert or Update Multiple Records
//     static async insertOrUpdateMultiple(issue_id, records, user_id, req) {
//         const pool = await getConnection(req);
//         const transaction = new sql.Transaction(pool);

//         try {
//             await transaction.begin();

//             for (let data of records) {
//                 const result =await transaction.request()
//                     .input('issue_id', sql.Int, issue_id)
//                     .input('indent_id', sql.Int, data.indent_id || null)
//                     .input('PID', sql.Int, data.PID || null)
//                     .input('wo_id', sql.Int, data.wo_id || null)
//                     .input('wo_no', sql.Int, data.wo_no ?? null)
//                     .input('wo_line_id', sql.Int, data.wo_line_id || null)
//                     .input('item_id', sql.Int, data.item_id || null)
//                     .input('item_no', sql.NVarChar(50), data.item_no.toString() || null)
//                     .input('item_name', sql.NVarChar(sql.MAX), data.item_name || null)

//                     .input('uom_code', sql.NVarChar(50), data.uom_code || null)
//                     .input('indent_qty', sql.Int, data.indent_qty || null)
//                     .input('remarks', sql.Text, data.remarks || null)
//                     .input('base_line_id', sql.Int, data.base_line_id || null)
//                     .input('indent_no', sql.NVarChar(50), data.indent_no || null)
//                     .input('net_wgt', sql.Int, data.net_wgt || null)
//                     .input('puepose', sql.NVarChar(sql.MAX), data.puepose || null)
//                     .input('pending_qty', sql.Float, data.pending_qty || null)
//                     .input('excess_qty', sql.Float, data.excess_qty || null)
//                     .input('to_warehouse_id', sql.Int, data.to_warehouse_id || null)
//                     .input('to_warehouse_binno', sql.NVarChar(sql.MAX), data.to_warehouse_binno || null)
//                     .input('multi_to_bin', sql.NVarChar(sql.MAX), data.multi_to_bin || null)
//                     .input('from_warehouse_id', sql.Int, data.from_warehouse_id || null)
//                     .input('from_warehouse_binno', sql.NVarChar(sql.MAX), data.from_warehouse_binno || null)
//                     .input('multi_from_bin', sql.Float, data.multi_from_bin || null)
//                     .input('stock', sql.Float, data.stock || null)
//                     .input('item_cost', sql.Float, data.item_cost || null)
//                     .input('issue_qty', sql.Float, data.issue_qty || null)
//                     .input('issued_qty', sql.Float, data.issued_qty || null)
//                     .input('serial_batch_issue_method', sql.NVarChar(100), data.serial_batch_issue_method || null)
//                     .input('alt_item_name', sql.NVarChar(sql.MAX), data.alt_item_name || null)
//                     .input('issue_packing_uom', sql.NVarChar(100), data.issue_packing_uom || null)
//                     .input('show_wo_allocated_batches', sql.Int, data.show_wo_allocated_batches || null)
//                     .input('tax_code', sql.NVarChar(100), data.tax_code || null)
//                     .input('weight', sql.Float, data.weight || null)
//                     .input('selected_serial_batch_qty', sql.Float, data.selected_serial_batch_qty || null)
//                     .input('project_stock', sql.Float, data.project_stock || null)
//                     .input('reason_for_not_issued', sql.NVarChar(sql.MAX), data.reason_for_not_issued || null)
//                     .input('st_ref_no', sql.NVarChar(sql.MAX), data.st_ref_no || null)
//                     .input('gr_ref_no', sql.NVarChar(sql.MAX), data.gr_ref_no || null)
//                     .input('gl_ref_no', sql.NVarChar(sql.MAX), data.gl_ref_no || null)
//                     .input('insp_qty', sql.Float, data.insp_qty || null)
//                     .input('accept_qty', sql.Float, data.accept_qty || null)
//                     .input('no_of_rolls', sql.Int, data.no_of_rolls || null)
//                     .input('rejected_qty', sql.Float, data.rejected_qty || null)
//                     .input('rework_qty', sql.Float, data.rework_qty || null)
//                     .input('nc_qty', sql.Float, data.nc_qty || null)
//                     .input('inhouse_rew_in_qty', sql.Float, data.inhouse_rew_in_qty || null)
//                     .input('inhouse_rew_out_qty', sql.Float, data.inhouse_rew_out_qty || null)
//                     .input('length', sql.Float, data.length || null)
//                     .input('width', sql.Float, data.width || null)
//                     .input('width1', sql.Float, data.width1|| null)
//                     .input('height', sql.Float, data.height|| null)
//                     .input('height1', sql.Float, data.height1 || null)
                     
//                     .input('thickness', sql.Float,  data.thickness || null)
//                     .input('diameter', sql.Float, data.diameter || null)
//                     .input('created_by', sql.Int, user_id)
//                     .input('created_at', sql.DateTime, new Date())
//                     .input('updated_by', sql.Int, user_id)
//                     .input('updated_at', sql.DateTime, new Date())
//                     .query(`
//                         IF EXISTS (SELECT 1 FROM ${this.tablename} WHERE item_id = @item_id AND issue_id = @issue_id)
//                             UPDATE ${this.tablename}
//                             SET  
//                                 indent_id = @indent_id,
//                                 PID = @PID,
//                                 wo_id = @wo_id,
//                                 wo_no = @wo_no,
//                                 wo_line_id = @wo_line_id,
//                                 item_id = @item_id,
//                                 item_no = @item_no,
//                                 item_name = @item_name,
                               
//                                 uom_code = @uom_code,
//                                 indent_qty = @indent_qty,
//                                 remarks = @remarks,
//                                 base_line_id = @base_line_id,
//                                 indent_no = @indent_no,
//                                 net_wgt = @net_wgt,
//                                 puepose = @puepose,
//                                 pending_qty = @pending_qty,
//                                 excess_qty = @excess_qty,
//                                 to_warehouse_id = @to_warehouse_id,
//                                 to_warehouse_binno = @to_warehouse_binno,
//                                 multi_to_bin = @multi_to_bin,
//                                 from_warehouse_id = @from_warehouse_id,
//                                 from_warehouse_binno = @from_warehouse_binno,
//                                 multi_from_bin = @multi_from_bin,
//                                 stock = @stock,
//                                 item_cost = @item_cost,
//                                 issue_qty = @issue_qty,
//                                 issued_qty = @issued_qty,
//                                 serial_batch_issue_method = @serial_batch_issue_method,
//                                 alt_item_name = @alt_item_name,
//                                 issue_packing_uom = @issue_packing_uom,
//                                 show_wo_allocated_batches = @show_wo_allocated_batches,
//                                 tax_code = @tax_code,
//                                 weight = @weight,
//                                 selected_serial_batch_qty = @selected_serial_batch_qty,
//                                 project_stock = @project_stock,
//                                 reason_for_not_issued = @reason_for_not_issued,
//                                 st_ref_no = @st_ref_no,
//                                 gr_ref_no = @gr_ref_no,
//                                 gl_ref_no = @gl_ref_no,
//                                 insp_qty = @insp_qty,
//                                 accept_qty = @accept_qty,
//                                 no_of_rolls = @no_of_rolls,
//                                 rejected_qty = @rejected_qty,
//                                 rework_qty = @rework_qty,
//                                 nc_qty = @nc_qty,
//                                 inhouse_rew_in_qty = @inhouse_rew_in_qty,
//                                 inhouse_rew_out_qty = @inhouse_rew_out_qty,
//                                 length = @length,
//                                 width = @width,
//                                 width1 = @width1,
//                                 height = @height,
//                                 height1 = @height1,
//                                 diameter = @diameter,
//                                 thickness = @thickness,
//                                  updated_by = @updated_by, 
//                                  updated_at = @updated_at
//                             WHERE item_id = @item_id AND issue_id = @issue_id;
//                         ELSE
//                             INSERT INTO ${this.tablename} (issue_id,
//                                 indent_id, 
//                                 PID, 
//                                 wo_id, 
//                                 wo_no, 
//                                 wo_line_id, 
//                                 item_id, 
//                                 item_no, 
//                                 item_name, 
                                 
//                                 uom_code, 
//                                 indent_qty, 
//                                 remarks, 
//                                 base_line_id, 
//                                 indent_no, 
//                                 net_wgt, 
//                                 puepose, 
//                                 pending_qty, 
//                                 excess_qty, 
//                                 to_warehouse_id, 
//                                 to_warehouse_binno, 
//                                 multi_to_bin, 
//                                 from_warehouse_id, 
//                                 from_warehouse_binno, 
//                                 multi_from_bin, 
//                                 stock, 
//                                 item_cost, 
//                                 issue_qty,
//                                 issued_qty, 
//                                 serial_batch_issue_method, 
//                                 alt_item_name, 
//                                 issue_packing_uom, 
//                                 show_wo_allocated_batches, 
//                                 tax_code, 
//                                 weight, 
//                                 selected_serial_batch_qty, 
//                                 project_stock, 
//                                 reason_for_not_issued, 
//                                 st_ref_no, 
//                                 gr_ref_no, 
//                                 gl_ref_no, 
//                                 insp_qty, 
//                                 accept_qty, 
//                                 no_of_rolls, 
//                                 rejected_qty, 
//                                 rework_qty, 
//                                 nc_qty, 
//                                 inhouse_rew_in_qty, 
//                                 inhouse_rew_out_qty, 
//                                 length,
//                                 width,
//                                 width1,
//                                 height,
//                                 height1,
//                                 diameter,
//                                 thickness
//                                 ,created_by, created_at)
//                             VALUES (@issue_id,
//                                 @indent_id,
//                                 @PID,
//                                 @wo_id,
//                                 @wo_no,
//                                 @wo_line_id,
//                                 @item_id,
//                                 @item_no,
//                                 @item_name,
                              
//                                 @uom_code,
//                                 @indent_qty,
//                                 @remarks,
//                                 @base_line_id,
//                                 @indent_no,
//                                 @net_wgt,
//                                 @puepose,
//                                 @pending_qty,
//                                 @excess_qty,
//                                 @to_warehouse_id,
//                                 @to_warehouse_binno,
//                                 @multi_to_bin,
//                                 @from_warehouse_id,
//                                 @from_warehouse_binno,
//                                 @multi_from_bin,
//                                 @stock,
//                                 @item_cost,
//                                 @issue_qty,
//                                 @issued_qty,
//                                 @serial_batch_issue_method,
//                                 @alt_item_name,
//                                 @issue_packing_uom,
//                                 @show_wo_allocated_batches,
//                                 @tax_code,
//                                 @weight,
//                                 @selected_serial_batch_qty,
//                                 @project_stock,
//                                 @reason_for_not_issued,
//                                 @st_ref_no,
//                                 @gr_ref_no,
//                                 @gl_ref_no,
//                                 @insp_qty,
//                                 @accept_qty,
//                                 @no_of_rolls,
//                                 @rejected_qty,
//                                 @rework_qty,
//                                 @nc_qty,
//                                 @inhouse_rew_in_qty,
//                                 @inhouse_rew_out_qty,
//                                 @length,
//                                 @width,
//                                 @width1,
//                                 @height,
//                                 @height1,
//                                 @diameter,
//                                 @thickness,
//                                 @created_by, @created_at);


                           

//                     `);


//                     await transaction.request()
//                                             .input('issue_qty', sql.Float, parseFloat(data.issue_qty) || 0)
//                                             .input('PID', sql.Int, parseInt(data.PID))
//                                             .input('wo_no', sql.Int, parseInt(data.wo_no))
                                            
//                                             .query(`
//                                                 UPDATE production_indent_items
//                                                 SET issue_qty =  isnull(issue_qty,0)+${data.issue_qty}
//                                                 WHERE id = ${data.PID}
//                                                 AND wo_no = ${data.wo_no};
//                         `);
                    
                    
//                     console.log(`UPDATE production_indent_items
//                                 SET issue_qty =  isnull(issue_qty,0)+${data.issue_qty}
//                                 WHERE id = ${data.PID}
//                                 AND wo_no = ${data.wo_no};`)

//             const updatedRows = result.recordset?.[0]?.affectedRows || 0;
// console.log(`Updated production_indent_items for item_no ${data.id} — rows affected: ${data.wo_no}`);

// if (updatedRows === 0) {
// console.warn(`⚠️ No matching row found in production_indent_items for:`, {
// id: data.id,
// wo_no: data.wo_no
// });
// }


                    
//             }

//             await transaction.commit();
//             return { success: true, message: "Records inserted or updated successfully" };
//         } catch (error) {
//             await transaction.rollback();
//             throw new Error(`Transaction failed: ${error.message}`);
//         }
//     }
    // static async updateIssuedQty(issue_id, items, user_id, req, transaction) {
    //     try {
    //         for (const item of items) {
    //             const indent_id = item.PID;
    //             const item_no = item.item_no;
    //             const issue_qty = item.issue_qty || 0;
    //             const updated_by = user_id;
    //             const updated_at = new Date();
    
    //             // 👇 Log the query & values
    //             console.log(`
    //                 Running SQL Query:
    //                 UPDATE production_indent_items
    //                 SET 
    //                     issue_qty = issue_qty + @issue_qty,
    //                     updated_by = @updated_by,
    //                     updated_at = @updated_at
    //                 WHERE id = @indent_id ;
    
    //                 Parameters:
    //                 indent_id: ${indent_id},
    //                 item_no: ${item_no},
    //                 issue_qty: ${issue_qty},
    //                 updated_by: ${updated_by},
    //                 updated_at: ${updated_at.toISOString()}
    //             `);
    
    //             await transaction.request()
    //                 .input('indent_id', sql.Int, indent_id)
    //                 .input('item_no', sql.NVarChar(50), item_no)
    //                 .input('issue_qty', sql.Float, issue_qty)
    //                 .input('updated_by', sql.Int, updated_by)
    //                 .input('updated_at', sql.DateTime, updated_at)
    //                 .query(`
    //                     UPDATE production_indent_items
    //                     SET 
    //                         issue_qty = issue_qty+@issue_qty,
    //                         updated_by = @updated_by,
    //                         updated_at = @updated_at
    //                     WHERE id = @indent_id ;
    //                 `);
    //         }
    
    //         return { success: true, message: "Issue quantities updated successfully" };
    //     } catch (error) {
    //         throw new Error(`Failed to update issue quantities: ${error.message}`);
    //     }
    // }
    

    // Retrieve All Records
 
 static async insertOrUpdateMultiple(issue_id, records, user_id, req) {
    const pool = await getConnection(req);
    const transaction = new sql.Transaction(pool);

    try {
        await transaction.begin();

        for (let data of records) {

            await transaction.request()
                .input('issue_id', sql.Int, issue_id)
                .input('indent_id', sql.Int, data.indent_id || null)
                .input('PID', sql.Int, data.PID || null)
                .input('wo_no', sql.Int, data.wo_no || null)
                .input('item_id', sql.Int, data.item_id || null)
                .input('item_no', sql.NVarChar(50), data.item_no?.toString() || null)
                .input('item_name', sql.NVarChar(sql.MAX), data.item_name || null)
                .input('uom_code', sql.NVarChar(50), data.uom_code || null)
                .input('indent_qty', sql.Float, data.indent_qty || null)
                .input('remarks', sql.Text, data.remarks || null)
                .input('net_wgt', sql.Float, data.net_wgt || null)
                .input('puepose', sql.NVarChar(sql.MAX), data.purpose || null) 
                .input('pending_qty', sql.Float, data.pending_qty || null)
                .input('to_warehouse_id', sql.Int, data.to_warehouse_id || null)
                .input('from_warehouse_id', sql.Int, data.from_warehouse_id || null)
                .input('issued_qty', sql.Float, data.issue_qty || null)
                .input('alt_item_name', sql.NVarChar(sql.MAX), data.alt_item_name || null)
                 .input('alt_item_id', sql.Int, data.alt_item_id || null)               
        .input('alt_item_code', sql.NVarChar(50), data.alt_item_code || null)  
                .input('created_by', sql.Int, user_id)
                .input('created_at', sql.DateTime, new Date())
                .input('updated_by', sql.Int, user_id)
                .input('updated_at', sql.DateTime, new Date())
                .query(`
                    IF EXISTS (SELECT 1 FROM ${this.tablename} WHERE item_id = @item_id AND issue_id = @issue_id)
                        UPDATE ${this.tablename}
                        SET  
                            indent_id = @indent_id,
                            
                            wo_no = @wo_no,
                            item_id = @item_id,
                            item_no = @item_no,
                            item_name = @item_name,
                            uom_code = @uom_code,
                            indent_qty = @indent_qty,
                            remarks = @remarks,
                            net_wgt = @net_wgt,
                            puepose = @puepose,
                            pending_qty = @pending_qty,
                            to_warehouse_id = @to_warehouse_id,
                            from_warehouse_id = @from_warehouse_id,
                            issued_qty = @issued_qty,
                            alt_item_name = @alt_item_name,
                            alt_item_id = @alt_item_id,        
                    alt_item_code = @alt_item_code,  
                            updated_by = @updated_by, 
                            updated_at = @updated_at
                        WHERE item_id = @item_id AND issue_id = @issue_id;
                    ELSE
                        INSERT INTO ${this.tablename} (
                            issue_id,
                            indent_id, 
                          
                            wo_no, 
                            item_id, 
                            item_no, 
                            item_name, 
                            uom_code, 
                            indent_qty, 
                            remarks, 
                            net_wgt, 
                            puepose, 
                            pending_qty, 
                            to_warehouse_id, 
                            from_warehouse_id, 
                            issued_qty,
                            alt_item_name,
                              alt_item_id,         
                    alt_item_code,        
                            created_by, 
                            created_at
                        )
                        VALUES (
                            @issue_id,
                            @indent_id,
                            
                            @wo_no,
                            @item_id,
                            @item_no,
                            @item_name,
                            @uom_code,
                            @indent_qty,
                            @remarks,
                            @net_wgt,
                            @puepose,
                            @pending_qty,
                            @to_warehouse_id,
                            @from_warehouse_id,
                            @issued_qty,
                            @alt_item_name,
                               @alt_item_id,       
                    @alt_item_code,     
                            @created_by, 
                            @created_at
                        );
                `);

      
            if (data.PID && data.wo_no && data.issue_qty) {
                const updateResult = await transaction.request()
                    .input('issue_qty', sql.Float, parseFloat(data.issue_qty) || 0)
                    .input('PID', sql.Int, parseInt(data.PID))
                    .input('wo_no', sql.Int, parseInt(data.wo_no))
                    .query(`
                        UPDATE production_indent_items
                        SET issue_qty = ISNULL(issue_qty, 0) + @issue_qty
                        WHERE id = @PID AND wo_no = @wo_no;
                    `);

                const updatedRows = updateResult.rowsAffected[0];
                console.log(`Updated production_indent_items for PID ${data.PID}, wo_no ${data.wo_no} — rows affected: ${updatedRows}`);

                if (updatedRows === 0) {
                    console.warn(`⚠️ No matching row found in production_indent_items for:`, {
                        PID: data.PID,
                        wo_no: data.wo_no
                    });
                }
            }
        }

        await transaction.commit();
        return { success: true, message: "Records inserted or updated successfully" };
    } catch (error) {
        await transaction.rollback();
        throw new Error(`Transaction failed: ${error.message}`);
    }
}
    static async getAll(req) {
        const pool = await getConnection(req);
        const result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
        return result.recordset;
    }

    // Retrieve Records by Issue ID
    static async getByIssueId(issue_id, req) {
        const pool = await getConnection(req);
        const result = await pool.request()
            .input('issue_id', sql.Int, issue_id)
            // .query(`SELECT A.*, B.item_no, B.name as item_name FROM ${this.tablename} as A
            //     LEFT JOIN items AS B ON A.item_id = B.id
            //      WHERE issue_id = @issue_id`);
            .query(`SELECT * FROM ${this.tablename} WHERE issue_id = @issue_id`);
        return result.recordset;
    }
}

module.exports = ProductionMaterialIssueItem;
