const getConnection = require('../server');
const sql = require('mssql');

class InwardInspectionItem {
  static tablename = 'inward_inspection_items';

  static async getByInspectionId(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request()
        .input('inspection_id', sql.Int, id)
        .query(`
          SELECT 
            id, inspection_id, item_code, item_name, new_item_code, new_item_name,
            bar_code, fg_code, item_cost, invnt_uom, purchase_uom, baseline,
            stock_item, item_spec, combo, long_desc, make, specification,
            design, yarn_fabric_color, oper_code, oper_name, wo_no,
            close_work_order, sub_process_code, sub_process_name, sub_process_seq,
            sequence, no_of_operations, batch_no, heat_lot_no, cut_bundle_no,
            comp_code, comp_name, drawing_no, revision_no, po_remarks, price,
            po_no, po_entry, grn, grn_quantity, pending_quantity, conversion_factor,
            inspection_quantity, excess_qty, cpn_no, cpn_entry, insp_plan,
            general_special, sample_quantity, rejection_norms, reduced,
            from_warehouse, from_whs_bin, accept_quantity, accept_whs, acc_whs_bin,
            rework_quantity, in_house_rvw, rework_whs, rew_whs_bin, rejected_qty,
            reject_whs, rej_whs_bin, re_open_qty, material_rej_qty, machine_rej_qty,
            nc_quantity, nc_whs, nc_whs_bin, insp_rep_recvd, insp_rep_no,
            FORMAT(insp_rep_dt, 'yyyy-MM-dd') as insp_rep_dt, test_cert_recvd,
            test_cert_no, FORMAT(test_cert_dt, 'yyyy-MM-dd') as test_cert_dt,
            corr_act_recvd, corr_act_no, FORMAT(corr_act_dt, 'yyyy-MM-dd') as corr_act_dt,
            dc_no, FORMAT(dc_dt, 'yyyy-MM-dd') as dc_dt, invoice_no,
            FORMAT(invoice_dt, 'yyyy-MM-dd') as invoice_dt, prj_code, remarks,
            wog, st_ref_no, grn_ref, internal_order_no
          FROM ${this.tablename}
          WHERE inspection_id = @inspection_id
        `);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching inward inspection items: ${error.message}`);
    }
  }

  static async insertOrUpdateMultiple(inspection_id, items, userId, req, transaction) {
    let pool;
    try {
      pool = await getConnection(req);
      const results = [];

      for (const item of items) {
        const request = transaction ? new sql.Request(transaction) : pool.request();

        // Check if item exists
        const id = item.id || null;
        const checkResult = await request
          .input('id', sql.Int, id)
          .query(`SELECT id FROM ${this.tablename} WHERE id = @id`);

        const exists = checkResult.recordset.length > 0;

        // Prepare operation request
        const opRequest = transaction ? new sql.Request(transaction) : pool.request();
        
        opRequest
          .input('inspection_id', sql.Int, inspection_id)
          .input('item_code', sql.NVarChar, item.item_code || '')
          .input('item_name', sql.NVarChar, item.item_name || '')
          .input('new_item_code', sql.NVarChar, item.new_item_code || '')
          .input('new_item_name', sql.NVarChar, item.new_item_name || '')
          .input('bar_code', sql.NVarChar, item.bar_code || '')
          .input('fg_code', sql.NVarChar, item.fg_code || '')
          .input('item_cost', sql.Float, item.item_cost || 0)
          .input('invnt_uom', sql.NVarChar, item.invnt_uom || '')
          .input('purchase_uom', sql.NVarChar, item.purchase_uom || '')
          .input('baseline', sql.NVarChar, item.baseline || '')
          .input('stock_item', sql.Bit, item.stock_item || 0)
          .input('item_spec', sql.NVarChar, item.item_spec || '')
          .input('combo', sql.NVarChar, item.combo || '')
          .input('long_desc', sql.NVarChar, item.long_desc || '')
          .input('make', sql.NVarChar, item.make || '')
          .input('specification', sql.NVarChar, item.specification || '')
          .input('design', sql.NVarChar, item.design || '')
          .input('yarn_fabric_color', sql.NVarChar, item.yarn_fabric_color || '')
          .input('oper_code', sql.NVarChar, item.oper_code || '')
          .input('oper_name', sql.NVarChar, item.oper_name || '')
          .input('wo_no', sql.NVarChar, item.wo_no || '')
          .input('close_work_order', sql.Bit, item.close_work_order || 0)
          .input('sub_process_code', sql.NVarChar, item.sub_process_code || '')
          .input('sub_process_name', sql.NVarChar, item.sub_process_name || '')
          .input('sub_process_seq', sql.NVarChar, item.sub_process_seq || '')
          .input('sequence', sql.NVarChar, item.sequence || '')
          .input('no_of_operations', sql.Int, item.no_of_operations || 0)
          .input('batch_no', sql.NVarChar, item.batch_no || '')
          .input('heat_lot_no', sql.NVarChar, item.heat_lot_no || '')
          .input('cut_bundle_no', sql.NVarChar, item.cut_bundle_no || '')
          .input('comp_code', sql.NVarChar, item.comp_code || '')
          .input('comp_name', sql.NVarChar, item.comp_name || '')
          .input('drawing_no', sql.NVarChar, item.drawing_no || '')
          .input('revision_no', sql.NVarChar, item.revision_no || '')
          .input('po_remarks', sql.NVarChar, item.po_remarks || '')
          .input('price', sql.Float, item.price || 0)
          .input('po_no', sql.NVarChar, item.po_no || '')
          .input('po_entry', sql.NVarChar, item.po_entry || '')
          .input('grn', sql.NVarChar, item.grn || '')
          .input('grn_quantity', sql.Float, item.grn_quantity || 0)
          .input('pending_quantity', sql.Float, item.pending_quantity || 0)
          .input('conversion_factor', sql.Float, item.conversion_factor || 0)
          .input('inspection_quantity', sql.Float, item.inspection_quantity || 0)
          .input('excess_qty', sql.Float, item.excess_qty || 0)
          .input('cpn_no', sql.NVarChar, item.cpn_no || '')
          .input('cpn_entry', sql.NVarChar, item.cpn_entry || '')
          .input('insp_plan', sql.NVarChar, item.insp_plan || '')
          .input('general_special', sql.NVarChar, item.general_special || '')
          .input('sample_quantity', sql.Float, item.sample_quantity || 0)
          .input('rejection_norms', sql.NVarChar, item.rejection_norms || '')
          .input('reduced', sql.Bit, item.reduced || 0)
          .input('from_warehouse', sql.NVarChar, item.from_warehouse || '')
          .input('from_whs_bin', sql.NVarChar, item.from_whs_bin || '')
          .input('accept_quantity', sql.Float, item.accept_quantity || 0)
          .input('accept_whs', sql.NVarChar, item.accept_whs || '')
          .input('acc_whs_bin', sql.NVarChar, item.acc_whs_bin || '')
          .input('rework_quantity', sql.Float, item.rework_quantity || 0)
          .input('in_house_rvw', sql.Bit, item.in_house_rvw || 0)
          .input('rework_whs', sql.NVarChar, item.rework_whs || '')
          .input('rew_whs_bin', sql.NVarChar, item.rew_whs_bin || '')
          .input('rejected_qty', sql.Float, item.rejected_qty || 0)
          .input('reject_whs', sql.NVarChar, item.reject_whs || '')
          .input('rej_whs_bin', sql.NVarChar, item.rej_whs_bin || '')
          .input('re_open_qty', sql.Float, item.re_open_qty || 0)
          .input('material_rej_qty', sql.Float, item.material_rej_qty || 0)
          .input('machine_rej_qty', sql.Float, item.machine_rej_qty || 0)
          .input('nc_quantity', sql.Float, item.nc_quantity || 0)
          .input('nc_whs', sql.NVarChar, item.nc_whs || '')
          .input('nc_whs_bin', sql.NVarChar, item.nc_whs_bin || '')
          .input('insp_rep_recvd', sql.Bit, item.insp_rep_recvd || 0)
          .input('insp_rep_no', sql.NVarChar, item.insp_rep_no || '')
          .input('insp_rep_dt', sql.Date, item.insp_rep_dt || null)
          .input('test_cert_recvd', sql.Bit, item.test_cert_recvd || 0)
          .input('test_cert_no', sql.NVarChar, item.test_cert_no || '')
          .input('test_cert_dt', sql.Date, item.test_cert_dt || null)
          .input('corr_act_recvd', sql.Bit, item.corr_act_recvd || 0)
          .input('corr_act_no', sql.NVarChar, item.corr_act_no || '')
          .input('corr_act_dt', sql.Date, item.corr_act_dt || null)
          .input('dc_no', sql.NVarChar, item.dc_no || '')
          .input('dc_dt', sql.Date, item.dc_dt || null)
          .input('invoice_no', sql.NVarChar, item.invoice_no || '')
          .input('invoice_dt', sql.Date, item.invoice_dt || null)
          .input('prj_code', sql.NVarChar, item.prj_code || '')
          .input('remarks', sql.NVarChar, item.remarks || '')
          .input('wog', sql.NVarChar, item.wog || '')
          .input('st_ref_no', sql.NVarChar, item.st_ref_no || '')
          .input('grn_ref', sql.NVarChar, item.grn_ref || '')
          .input('internal_order_no', sql.NVarChar, item.internal_order_no || '')
          .input('created_by', sql.Int, userId);

        if (exists && id) {
          // Update existing item
          await opRequest
            .input('id', sql.Int, id)
            .query(`
              UPDATE ${this.tablename}
              SET 
                item_code = @item_code,
                item_name = @item_name,
                new_item_code = @new_item_code,
                new_item_name = @new_item_name,
                bar_code = @bar_code,
                fg_code = @fg_code,
                item_cost = @item_cost,
                invnt_uom = @invnt_uom,
                purchase_uom = @purchase_uom,
                baseline = @baseline,
                stock_item = @stock_item,
                item_spec = @item_spec,
                combo = @combo,
                long_desc = @long_desc,
                make = @make,
                specification = @specification,
                design = @design,
                yarn_fabric_color = @yarn_fabric_color,
                oper_code = @oper_code,
                oper_name = @oper_name,
                wo_no = @wo_no,
                close_work_order = @close_work_order,
                sub_process_code = @sub_process_code,
                sub_process_name = @sub_process_name,
                sub_process_seq = @sub_process_seq,
                sequence = @sequence,
                no_of_operations = @no_of_operations,
                batch_no = @batch_no,
                heat_lot_no = @heat_lot_no,
                cut_bundle_no = @cut_bundle_no,
                comp_code = @comp_code,
                comp_name = @comp_name,
                drawing_no = @drawing_no,
                revision_no = @revision_no,
                po_remarks = @po_remarks,
                price = @price,
                po_no = @po_no,
                po_entry = @po_entry,
                grn = @grn,
                grn_quantity = @grn_quantity,
                pending_quantity = @pending_quantity,
                conversion_factor = @conversion_factor,
                inspection_quantity = @inspection_quantity,
                excess_qty = @excess_qty,
                cpn_no = @cpn_no,
                cpn_entry = @cpn_entry,
                insp_plan = @insp_plan,
                general_special = @general_special,
                sample_quantity = @sample_quantity,
                rejection_norms = @rejection_norms,
                reduced = @reduced,
                from_warehouse = @from_warehouse,
                from_whs_bin = @from_whs_bin,
                accept_quantity = @accept_quantity,
                accept_whs = @accept_whs,
                acc_whs_bin = @acc_whs_bin,
                rework_quantity = @rework_quantity,
                in_house_rvw = @in_house_rvw,
                rework_whs = @rework_whs,
                rew_whs_bin = @rew_whs_bin,
                rejected_qty = @rejected_qty,
                reject_whs = @reject_whs,
                rej_whs_bin = @rej_whs_bin,
                re_open_qty = @re_open_qty,
                material_rej_qty = @material_rej_qty,
                machine_rej_qty = @machine_rej_qty,
                nc_quantity = @nc_quantity,
                nc_whs = @nc_whs,
                nc_whs_bin = @nc_whs_bin,
                insp_rep_recvd = @insp_rep_recvd,
                insp_rep_no = @insp_rep_no,
                insp_rep_dt = @insp_rep_dt,
                test_cert_recvd = @test_cert_recvd,
                test_cert_no = @test_cert_no,
                test_cert_dt = @test_cert_dt,
                corr_act_recvd = @corr_act_recvd,
                corr_act_no = @corr_act_no,
                corr_act_dt = @corr_act_dt,
                dc_no = @dc_no,
                dc_dt = @dc_dt,
                invoice_no = @invoice_no,
                invoice_dt = @invoice_dt,
                prj_code = @prj_code,
                remarks = @remarks,
                wog = @wog,
                st_ref_no = @st_ref_no,
                grn_ref = @grn_ref,
                internal_order_no = @internal_order_no,
                updated_by = @created_by,
                updated_at = GETDATE()
              WHERE id = @id
            `);
          results.push({ id, action: 'updated' });
        } else {
          // Insert new item
          const insertResult = await opRequest.query(`
            INSERT INTO ${this.tablename} (
              inspection_id, item_code, item_name, new_item_code, new_item_name,
              bar_code, fg_code, item_cost, invnt_uom, purchase_uom,
              baseline, stock_item, item_spec, combo, long_desc,
              make, specification, design, yarn_fabric_color, oper_code,
              oper_name, wo_no, close_work_order, sub_process_code, sub_process_name,
              sub_process_seq, sequence, no_of_operations, batch_no, heat_lot_no,
              cut_bundle_no, comp_code, comp_name, drawing_no, revision_no,
              po_remarks, price, po_no, po_entry, grn,
              grn_quantity, pending_quantity, conversion_factor, inspection_quantity,
              excess_qty, cpn_no, cpn_entry, insp_plan, general_special,
              sample_quantity, rejection_norms, reduced, from_warehouse,
              from_whs_bin, accept_quantity, accept_whs, acc_whs_bin, rework_quantity,
              in_house_rvw, rework_whs, rew_whs_bin, rejected_qty, reject_whs,
              rej_whs_bin, re_open_qty, material_rej_qty, machine_rej_qty, nc_quantity,
              nc_whs, nc_whs_bin, insp_rep_recvd, insp_rep_no, insp_rep_dt,
              test_cert_recvd, test_cert_no, test_cert_dt, corr_act_recvd, corr_act_no,
              corr_act_dt, dc_no, dc_dt, invoice_no, invoice_dt,
              prj_code, remarks, wog, st_ref_no, grn_ref,
              internal_order_no, created_by
            ) VALUES (
              @inspection_id, @item_code, @item_name, @new_item_code, @new_item_name,
              @bar_code, @fg_code, @item_cost, @invnt_uom, @purchase_uom,
              @baseline, @stock_item, @item_spec, @combo, @long_desc,
              @make, @specification, @design, @yarn_fabric_color, @oper_code,
              @oper_name, @wo_no, @close_work_order, @sub_process_code, @sub_process_name,
              @sub_process_seq, @sequence, @no_of_operations, @batch_no, @heat_lot_no,
              @cut_bundle_no, @comp_code, @comp_name, @drawing_no, @revision_no,
              @po_remarks, @price, @po_no, @po_entry, @grn,
              @grn_quantity, @pending_quantity, @conversion_factor, @inspection_quantity,
              @excess_qty, @cpn_no, @cpn_entry, @insp_plan, @general_special,
              @sample_quantity, @rejection_norms, @reduced, @from_warehouse,
              @from_whs_bin, @accept_quantity, @accept_whs, @acc_whs_bin, @rework_quantity,
              @in_house_rvw, @rework_whs, @rew_whs_bin, @rejected_qty, @reject_whs,
              @rej_whs_bin, @re_open_qty, @material_rej_qty, @machine_rej_qty, @nc_quantity,
              @nc_whs, @nc_whs_bin, @insp_rep_recvd, @insp_rep_no, @insp_rep_dt,
              @test_cert_recvd, @test_cert_no, @test_cert_dt, @corr_act_recvd, @corr_act_no,
              @corr_act_dt, @dc_no, @dc_dt, @invoice_no, @invoice_dt,
              @prj_code, @remarks, @wog, @st_ref_no, @grn_ref,
              @internal_order_no, @created_by
            );
            SELECT SCOPE_IDENTITY() AS new_id;
          `);
          const newId = insertResult.recordset[0].new_id;
          results.push({ id: newId, action: 'inserted' });
        }
      }

      return results;
    } catch (error) {
      console.error("Error in inward inspection items operation:", error);
      throw new Error(`Database operation failed: ${error.message}`);
    }
  }
}

module.exports = InwardInspectionItem;