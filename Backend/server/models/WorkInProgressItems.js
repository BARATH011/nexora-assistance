const getConnection = require('../server');
const sql = require('mssql');

class WorkInProgressItems {
    static tableName = 'work_inprogress_items';

    // Fetch all records
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`SELECT * FROM ${this.tableName}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all records: ${error.message}`);
        }
    }

    // Fetch a record by ID
    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT * FROM ${this.tableName} WHERE id = @id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching record by ID: ${error.message}`);
        }
    }

    // Fetch records by WIP ID
    static async getByWipId(Inprogress_id, req) {
        try {
            const query = `
                SELECT A.*,  B.item_code 
                FROM ${this.tableName} AS A
                LEFT JOIN items AS B ON A.item_no = B.item_no 
                WHERE A.Inprogress_id = @Inprogress_id`;

            // console.log("Executing SQL Query:");
            // console.log(query);
            // console.log("With Parameters: { Inprogress_id: ", Inprogress_id, "}");

            const pool = await getConnection(req);
            const result = await pool.request()
                .input('Inprogress_id', sql.Int, Inprogress_id)
                .query(query);

            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching records by WIP ID: ${error.message}`);
        }
    }


    // Insert or Update multiple records
    static async insertOrUpdateMultiple(Inprogress_id, records, created_by, req, request = null) {
        let transaction;
        try {
            const poolOrRequest = request || await getConnection(req);
            const pool = request ? request.parent : poolOrRequest;

            transaction = new sql.Transaction(pool);
            await transaction.begin();

            for (const data of records) {
                if (data.item_id !== "") {
                    const checkRequest = new sql.Request(transaction);
                    const checkResult = await checkRequest
                        .input('id', sql.Int, data.id)
                        .query(`SELECT id FROM ${this.tableName} WHERE id = @id`);

                    const requestAction = new sql.Request(transaction);

                    if (checkResult.recordset.length > 0) {
                        // Update existing record
                        await requestAction
                            .input('id', sql.Int, checkResult.recordset[0].id)
                            .input('Inprogress_id', sql.Int, Inprogress_id)
                            .input('wo_no', sql.Int, data.wo_no || null)
                            .input('wo_line_id', sql.Int, data.wo_line_id || null)
                            .input('wo_date', sql.Date, data.wo_date || null)
                            .input('consumption_type', sql.VarChar, data.consumption_type || null)
                            .input('item_no', sql.VarChar, data.item_no || null)
                            .input('item_name', sql.VarChar, data.item_name || null)
                            .input('process_id', sql.VarChar, data.process_id ? String(data.process_id) : null)
                            .input('process_name', sql.VarChar, data.process_name || null)
                            .input('sequence', sql.Int, data.sequence || 0)
                            .input('plan_qty', sql.Float, data.plan_qty || null)
                            .input('base_qty', sql.Float, data.base_qty || null)
                            .input('OPP_produce_qty', sql.Float, data.OPP_produce_qty || null)
                            .input('consumed_qty', sql.Float, data.consumed_qty || null)
                            .input('heat_no', sql.VarChar, data.heat_no || null)
                            .input('inprocess_qc', sql.VarChar, data.inprocess_qc || null)
                            .input('final_qc', sql.VarChar, data.final_qc || null)
                            .input('serial_no_creation', sql.VarChar, data.serial_no_creation || null)
                            .input('machine_code', sql.VarChar, data.machine_code || null)
                            .input('machine_name', sql.VarChar, data.machine_name || null)
                            .input('forgin_name', sql.VarChar, data.forgin_name || null)
                            .input('wip_account', sql.VarChar, data.wip_account || null)
                            .input('mc_expense_account', sql.VarChar, data.mc_expense_account || null)
                            .input('tools_expense_account', sql.VarChar, data.tools_expense_account || null)
                            .input('actual_time', sql.VarChar, data.actual_time || null)
                            .input('actual_time_seconds', sql.VarChar, data.actual_time_seconds || null)
                            .input('from_time', sql.VarChar, data.from_time || null)
                            .input('to_time', sql.VarChar, data.to_time || null)
                            .input('include_lunch', sql.VarChar, data.include_lunch || null)
                            .input('lunch_time', sql.VarChar, data.lunch_time || null)
                            .input('total_time_mins', sql.VarChar, data.total_time_mins || null)
                            .input('stoppage_time', sql.VarChar, data.stoppage_time || null)
                            .input('setup_time', sql.VarChar, data.setup_time || null)
                            .input('production_hours', sql.VarChar, data.production_hours || null)
                            .input('ot_applicable', sql.VarChar, data.ot_applicable || null)
                            .input('ot_from_time', sql.VarChar, data.ot_from_time || null)
                            .input('ot_to_time', sql.VarChar, data.ot_to_time || null)
                            .input('ot_total_time', sql.VarChar, data.ot_total_time || null)
                            .input('ot_stoppage_time', sql.VarChar, data.ot_stoppage_time || null)
                            .input('total_ot_hours', sql.VarChar, data.total_ot_hours || null)
                            .input('stock', sql.VarChar, data.stock || null)
                            .input('prev_operation_stock', sql.VarChar, data.prev_operation_stock || null)
                            .input('pending_qty', sql.Int, data.pending_qty || null)
                            .input('material_issue_qty', sql.Int, data.material_issue_qty || null)
                            .input('production_qty', sql.Int, data.production_qty || null)
                            .input('accepted_qty', sql.Int, data.accepted_qty || null)
                            .input('accepted_warehouse_bin', sql.VarChar, data.accepted_warehouse_bin || null)
                            .input('accepted_warehouse_bin_absentry', sql.VarChar, data.accepted_warehouse_bin_absentry || null)
                            .input('rework_qty', sql.Int, data.rework_qty || null)
                            .input('rework_warehouse_id_', sql.Int, data.rework_warehouse_id_ || null)
                            .input('rework_warehouse_bin', sql.VarChar, data.rework_warehouse_bin || null)
                            .input('rework_warehouse_bin_absentry', sql.VarChar, data.rework_warehouse_bin_absentry || null)
                            .input('rejected_qty', sql.Int, data.rejected_qty || null)
                            .input('rejected_warehouse_id', sql.Int, data.rejected_warehouse_id || null)
                            .input('rejected_warehouse_bin', sql.VarChar, data.rejected_warehouse_bin || null)
                            .input('rejected_warehouse_bin_absentry', sql.VarChar, data.rejected_warehouse_bin_absentry || null)
                            .input('nc_qty', sql.Int, data.nc_qty || null)
                            .input('nc_warehouse_id', sql.Int, data.nc_warehouse_id || null)
                            .input('scrap_item_no', sql.Int, data.scrap_item_no || null)
                            .input('scrap_item_uom', sql.Int, data.scrap_item_uom || null)
                            .input('scrap_item_qty', sql.Int, data.scrap_item_qty || null)
                            .input('total_scrap_item_qty', sql.Int, data.total_scrap_item_qty || null)
                            .input('scrap_warehouse', sql.VarChar, data.scrap_warehouse || null)
                            .input('status', sql.VarChar, data.status || null)
                            .input('operation_id', sql.Int, data.operation_id || null)
                            .input('operation_name', sql.VarChar, data.operation_name || null)
                            .input('employee_id', sql.Int, data.employee_id || null)
                            .input('labour_type', sql.VarChar, data.labour_type || null)
                            .input('labour_hour_rate', sql.VarChar, data.labour_hour_rate || null)
                            .input('labour_expense_account', sql.VarChar, data.labour_expense_account || null)
                            .input('contractor_id', sql.Int, data.contractor_id || null)
                            .input('contractor_name', sql.VarChar, data.contractor_name || null)
                            .input('std_mc_cost', sql.Int, data.std_mc_cost || null)
                            .input('variance', sql.VarChar, data.variance || null)
                            .input('material_cost', sql.Int, data.material_cost || null)
                            .input('by_product_cost', sql.Int, data.by_product_cost || null)
                            .input('final_material_cost', sql.Int, data.final_material_cost || null)
                            .input('item_cost', sql.Int, data.item_cost || null)
                            .input('je_ref_no', sql.VarChar, data.je_ref_no || null)
                            .input('st_ref_no', sql.VarChar, data.st_ref_no || null)
                            .input('gr_ref_no', sql.VarChar, data.gr_ref_no || null)
                            .input('reject_qty_gr_ref_no', sql.VarChar, data.reject_qty_gr_ref_no || null)
                            .input('sgr_ref_no', sql.VarChar, data.sgr_ref_no || null)
                            .input('split_je_ref_no', sql.VarChar, data.split_je_ref_no || null)
                            .input('cancel_je_ref_no', sql.VarChar, data.cancel_je_ref_no || null)
                            .input('cancel_st_ref_no', sql.VarChar, data.cancel_st_ref_no || null)
                            .input('cancel_gr_ref_no', sql.VarChar, data.cancel_gr_ref_no || null)
                            .input('cancel_reject_qty_gr_ref_no', sql.VarChar, data.cancel_reject_qty_gr_ref_no || null)
                            .input('cancel_sgr_ref_no', sql.VarChar, data.cancel_sgr_ref_no || null)
                            .input('split_je_status', sql.VarChar, data.split_je_status || null)
                            .input('updated_at', sql.DateTime, new Date())
                            .input('updated_by', sql.Int, created_by)
                            .query(`UPDATE ${this.tableName} SET
                            Inprogress_id = @Inprogress_id,
                            wo_no = @wo_no,
                            wo_line_id = @wo_line_id,
                            wo_date = @wo_date,
                            consumption_type = @consumption_type,
                            item_no = @item_no,
                            item_name = @item_name,
                            process_id = @process_id,
                            process_name = @process_name,
                            sequence = @sequence,
                            plan_qty = @plan_qty,
                            base_qty = @base_qty,
                            OPP_produce_qty = @OPP_produce_qty,
                            consumed_qty = @consumed_qty,
                            heat_no = @heat_no,
                            inprocess_qc = @inprocess_qc,
                            final_qc = @final_qc,
                            serial_no_creation = @serial_no_creation,
                            machine_code = @machine_code,
                            machine_name = @machine_name,
                            forgin_name = @forgin_name,
                            wip_account = @wip_account,
                            mc_expense_account = @mc_expense_account,
                            tools_expense_account = @tools_expense_account,
                            actual_time = @actual_time,
                            actual_time_seconds = @actual_time_seconds,
                            from_time = @from_time,
                            to_time = @to_time,
                            include_lunch = @include_lunch,
                            lunch_time = @lunch_time,
                            total_time_mins = @total_time_mins,
                            stoppage_time = @stoppage_time,
                            setup_time = @setup_time,
                            production_hours = @production_hours,
                            ot_applicable = @ot_applicable,
                            ot_from_time = @ot_from_time,
                            ot_to_time = @ot_to_time,
                            ot_total_time = @ot_total_time,
                            ot_stoppage_time = @ot_stoppage_time,
                            total_ot_hours = @total_ot_hours,
                            stock = @stock,
                            prev_operation_stock = @prev_operation_stock,
                            pending_qty = @pending_qty,
                            material_issue_qty = @material_issue_qty,
                            production_qty = @production_qty,
                            accepted_qty = @accepted_qty,
                            accepted_warehouse_bin = @accepted_warehouse_bin,
                            accepted_warehouse_bin_absentry = @accepted_warehouse_bin_absentry,
                            rework_qty = @rework_qty,
                            rework_warehouse_id_ = @rework_warehouse_id_,
                            rework_warehouse_bin = @rework_warehouse_bin,
                            rework_warehouse_bin_absentry = @rework_warehouse_bin_absentry,
                            rejected_qty = @rejected_qty,
                            rejected_warehouse_id = @rejected_warehouse_id,
                            rejected_warehouse_bin = @rejected_warehouse_bin,
                            rejected_warehouse_bin_absentry = @rejected_warehouse_bin_absentry,
                            nc_qty = @nc_qty,
                            nc_warehouse_id = @nc_warehouse_id,
                            scrap_item_no = @scrap_item_no,
                            scrap_item_uom = @scrap_item_uom,
                            scrap_item_qty = @scrap_item_qty,
                            total_scrap_item_qty = @total_scrap_item_qty,
                            scrap_warehouse = @scrap_warehouse,
                            status = @status,
                            operation_id = @operation_id,
                            operation_name = @operation_name,
                            employee_id = @employee_id,
                            labour_type = @labour_type,
                            labour_hour_rate = @labour_hour_rate,
                            labour_expense_account = @labour_expense_account,
                            contractor_id = @contractor_id,
                            contractor_name = @contractor_name,
                            std_mc_cost = @std_mc_cost,
                            variance = @variance,
                            material_cost = @material_cost,
                            by_product_cost = @by_product_cost,
                            final_material_cost = @final_material_cost,
                            item_cost = @item_cost,
                            je_ref_no = @je_ref_no,
                            st_ref_no = @st_ref_no,
                            gr_ref_no = @gr_ref_no,
                            reject_qty_gr_ref_no = @reject_qty_gr_ref_no,
                            sgr_ref_no = @sgr_ref_no,
                            split_je_ref_no = @split_je_ref_no,
                            cancel_je_ref_no = @cancel_je_ref_no,
                            cancel_st_ref_no = @cancel_st_ref_no,
                            cancel_gr_ref_no = @cancel_gr_ref_no,
                            cancel_reject_qty_gr_ref_no = @cancel_reject_qty_gr_ref_no,
                            cancel_sgr_ref_no = @cancel_sgr_ref_no,
                            split_je_status = @split_je_status,
                            updated_at = @updated_at,
                            updated_by = @updated_by
                        WHERE id = @id`);

                        await new sql.Request(transaction)
                            .input('plan_qty', sql.Float, parseFloat(data.plan_qty) || 0)
                            .input('OPP_produce_qty', sql.Float, parseInt(data.OPP_produce_qty))
                            .input('consumed_qty', sql.Float, parseInt(data.consumed_qty))
                            .input('id', sql.Int, parseInt(data.wo_line_id))
                            .query(`UPDATE work_orders_items
                            SET 
                            OPP_produce_qty = isnull(OPP_produce_qty,0) + ${data.OPP_produce_qty},
                            consumed_qty = isnull(consumed_qty,0) + ${data.consumed_qty}
                            WHERE id =${data.wo_line_id};`);

                    } else {
                        // Insert new record
                        await requestAction
                            .input('Inprogress_id', sql.Int, Inprogress_id)
                            .input('wo_no', sql.Int, data.wo_no || null)
                            .input('wo_line_id', sql.Int, data.wo_line_id || null)
                            .input('wo_date', sql.Date, data.wo_date || null)
                            .input('consumption_type', sql.VarChar, data.consumption_type || null)
                            .input('item_no', sql.VarChar, data.item_no || null)
                            .input('item_name', sql.VarChar, data.item_name || null)
                            .input('process_id', sql.VarChar, data.process_id ? String(data.process_id) : null)
                            .input('process_name', sql.VarChar, data.process_name || null)
                            .input('sequence', sql.Int, data.sequence || 0)
                            .input('plan_qty', sql.Float, data.plan_qty || null)
                            .input('base_qty', sql.Float, data.base_qty || null)
                            .input('OPP_produce_qty', sql.Float, data.OPP_produce_qty || null)
                            .input('consumed_qty', sql.Float, data.consumed_qty || null)
                            .input('heat_no', sql.VarChar, data.heat_no || null)
                            .input('inprocess_qc', sql.VarChar, data.inprocess_qc || null)
                            .input('final_qc', sql.VarChar, data.final_qc || null)
                            .input('serial_no_creation', sql.VarChar, data.serial_no_creation || null)
                            .input('machine_code', sql.VarChar, data.machine_code || null)
                            .input('machine_name', sql.VarChar, data.machine_name || null)
                            .input('forgin_name', sql.VarChar, data.forgin_name || null)
                            .input('wip_account', sql.VarChar, data.wip_account || null)
                            .input('mc_expense_account', sql.VarChar, data.mc_expense_account || null)
                            .input('tools_expense_account', sql.VarChar, data.tools_expense_account || null)
                            .input('actual_time', sql.VarChar, data.actual_time || null)
                            .input('actual_time_seconds', sql.VarChar, data.actual_time_seconds || null)
                            .input('from_time', sql.VarChar, data.from_time || null)
                            .input('to_time', sql.VarChar, data.to_time || null)
                            .input('include_lunch', sql.VarChar, data.include_lunch || null)
                            .input('lunch_time', sql.VarChar, data.lunch_time || null)
                            .input('total_time_mins', sql.VarChar, data.total_time_mins || null)
                            .input('stoppage_time', sql.VarChar, data.stoppage_time || null)
                            .input('setup_time', sql.VarChar, data.setup_time || null)
                            .input('production_hours', sql.VarChar, data.production_hours || null)
                            .input('ot_applicable', sql.VarChar, data.ot_applicable || null)
                            .input('ot_from_time', sql.VarChar, data.ot_from_time || null)
                            .input('ot_to_time', sql.VarChar, data.ot_to_time || null)
                            .input('ot_total_time', sql.VarChar, data.ot_total_time || null)
                            .input('ot_stoppage_time', sql.VarChar, data.ot_stoppage_time || null)
                            .input('total_ot_hours', sql.VarChar, data.total_ot_hours || null)
                            .input('stock', sql.VarChar, data.stock || null)
                            .input('prev_operation_stock', sql.VarChar, data.prev_operation_stock || null)
                            .input('pending_qty', sql.Int, data.pending_qty || null)
                            .input('material_issue_qty', sql.Int, data.material_issue_qty || null)
                            .input('production_qty', sql.Int, data.production_qty || null)
                            .input('accepted_qty', sql.Int, data.accepted_qty || null)
                            .input('accepted_warehouse_bin', sql.VarChar, data.accepted_warehouse_bin || null)
                            .input('accepted_warehouse_bin_absentry', sql.VarChar, data.accepted_warehouse_bin_absentry || null)
                            .input('rework_qty', sql.Int, data.rework_qty || null)
                            .input('rework_warehouse_id_', sql.Int, data.rework_warehouse_id_ || null)
                            .input('rework_warehouse_bin', sql.VarChar, data.rework_warehouse_bin || null)
                            .input('rework_warehouse_bin_absentry', sql.VarChar, data.rework_warehouse_bin_absentry || null)
                            .input('rejected_qty', sql.Int, data.rejected_qty || null)
                            .input('rejected_warehouse_id', sql.Int, data.rejected_warehouse_id || null)
                            .input('rejected_warehouse_bin', sql.VarChar, data.rejected_warehouse_bin || null)
                            .input('rejected_warehouse_bin_absentry', sql.VarChar, data.rejected_warehouse_bin_absentry || null)
                            .input('nc_qty', sql.Int, data.nc_qty || null)
                            .input('nc_warehouse_id', sql.Int, data.nc_warehouse_id || null)
                            .input('scrap_item_no', sql.Int, data.scrap_item_no || null)
                            .input('scrap_item_uom', sql.Int, data.scrap_item_uom || null)
                            .input('scrap_item_qty', sql.Int, data.scrap_item_qty || null)
                            .input('total_scrap_item_qty', sql.Int, data.total_scrap_item_qty || null)
                            .input('scrap_warehouse', sql.VarChar, data.scrap_warehouse || null)
                            .input('status', sql.VarChar, data.status || null)
                            .input('operation_id', sql.Int, data.operation_id || null)
                            .input('operation_name', sql.VarChar, data.operation_name || null)
                            .input('employee_id', sql.Int, data.employee_id || null)
                            .input('labour_type', sql.VarChar, data.labour_type || null)
                            .input('labour_hour_rate', sql.VarChar, data.labour_hour_rate || null)
                            .input('labour_expense_account', sql.VarChar, data.labour_expense_account || null)
                            .input('contractor_id', sql.Int, data.contractor_id || null)
                            .input('contractor_name', sql.VarChar, data.contractor_name || null)
                            .input('std_mc_cost', sql.Int, data.std_mc_cost || null)
                            .input('variance', sql.VarChar, data.variance || null)
                            .input('material_cost', sql.Int, data.material_cost || null)
                            .input('by_product_cost', sql.Int, data.by_product_cost || null)
                            .input('final_material_cost', sql.Int, data.final_material_cost || null)
                            .input('item_cost', sql.Int, data.item_cost || null)
                            .input('je_ref_no', sql.VarChar, data.je_ref_no || null)
                            .input('st_ref_no', sql.VarChar, data.st_ref_no || null)
                            .input('gr_ref_no', sql.VarChar, data.gr_ref_no || null)
                            .input('reject_qty_gr_ref_no', sql.VarChar, data.reject_qty_gr_ref_no || null)
                            .input('sgr_ref_no', sql.VarChar, data.sgr_ref_no || null)
                            .input('split_je_ref_no', sql.VarChar, data.split_je_ref_no || null)
                            .input('cancel_je_ref_no', sql.VarChar, data.cancel_je_ref_no || null)
                            .input('cancel_st_ref_no', sql.VarChar, data.cancel_st_ref_no || null)
                            .input('cancel_gr_ref_no', sql.VarChar, data.cancel_gr_ref_no || null)
                            .input('cancel_reject_qty_gr_ref_no', sql.VarChar, data.cancel_reject_qty_gr_ref_no || null)
                            .input('cancel_sgr_ref_no', sql.VarChar, data.cancel_sgr_ref_no || null)
                            .input('split_je_status', sql.VarChar, data.split_je_status || null)
                            .input('created_at', sql.DateTime, new Date())
                            .input('created_by', sql.Int, created_by)
                            .query(`INSERT INTO ${this.tableName} (
                            Inprogress_id, wo_no, wo_line_id, wo_date, consumption_type, item_no, item_name, process_id,
                            process_name, sequence, plan_qty, base_qty, OPP_produce_qty, consumed_qty, heat_no, inprocess_qc,
                            final_qc, serial_no_creation, machine_code, machine_name, forgin_name, wip_account, mc_expense_account,
                            tools_expense_account, actual_time, actual_time_seconds, from_time, to_time, include_lunch, lunch_time,
                            total_time_mins, stoppage_time, setup_time, production_hours, ot_applicable, ot_from_time, ot_to_time,
                            ot_total_time, ot_stoppage_time, total_ot_hours, stock, prev_operation_stock, pending_qty, material_issue_qty,
                            production_qty, accepted_qty, accepted_warehouse_bin, accepted_warehouse_bin_absentry, rework_qty,
                            rework_warehouse_id_, rework_warehouse_bin, rework_warehouse_bin_absentry, rejected_qty, rejected_warehouse_id,
                            rejected_warehouse_bin, rejected_warehouse_bin_absentry, nc_qty, nc_warehouse_id, scrap_item_no, scrap_item_uom,
                            scrap_item_qty, total_scrap_item_qty, scrap_warehouse, status, operation_id, operation_name, employee_id,
                            labour_type, labour_hour_rate, labour_expense_account, contractor_id, contractor_name, std_mc_cost, variance,
                            material_cost, by_product_cost, final_material_cost, item_cost, je_ref_no, st_ref_no, gr_ref_no,
                            reject_qty_gr_ref_no, sgr_ref_no, split_je_ref_no, cancel_je_ref_no, cancel_st_ref_no, cancel_gr_ref_no,
                            cancel_reject_qty_gr_ref_no, cancel_sgr_ref_no, split_je_status, created_at, created_by
                        ) VALUES (
                            @Inprogress_id, @wo_no, @wo_line_id, @wo_date, @consumption_type, @item_no, @item_name, @process_id,
                            @process_name, @sequence, @plan_qty, @base_qty, @OPP_produce_qty, @consumed_qty, @heat_no, @inprocess_qc,
                            @final_qc, @serial_no_creation, @machine_code, @machine_name, @forgin_name, @wip_account, @mc_expense_account,
                            @tools_expense_account, @actual_time, @actual_time_seconds, @from_time, @to_time, @include_lunch, @lunch_time,
                            @total_time_mins, @stoppage_time, @setup_time, @production_hours, @ot_applicable, @ot_from_time, @ot_to_time,
                            @ot_total_time, @ot_stoppage_time, @total_ot_hours, @stock, @prev_operation_stock, @pending_qty, @material_issue_qty,
                            @production_qty, @accepted_qty, @accepted_warehouse_bin, @accepted_warehouse_bin_absentry, @rework_qty,
                            @rework_warehouse_id_, @rework_warehouse_bin, @rework_warehouse_bin_absentry, @rejected_qty, @rejected_warehouse_id,
                            @rejected_warehouse_bin, @rejected_warehouse_bin_absentry, @nc_qty, @nc_warehouse_id, @scrap_item_no, @scrap_item_uom,
                            @scrap_item_qty, @total_scrap_item_qty, @scrap_warehouse, @status, @operation_id, @operation_name, @employee_id,
                            @labour_type, @labour_hour_rate, @labour_expense_account, @contractor_id, @contractor_name, @std_mc_cost, @variance,
                            @material_cost, @by_product_cost, @final_material_cost, @item_cost, @je_ref_no, @st_ref_no, @gr_ref_no,
                            @reject_qty_gr_ref_no, @sgr_ref_no, @split_je_ref_no, @cancel_je_ref_no, @cancel_st_ref_no, @cancel_gr_ref_no,
                            @cancel_reject_qty_gr_ref_no, @cancel_sgr_ref_no, @split_je_status, @created_at, @created_by
                        )`);

                        await new sql.Request(transaction)
                            .input('plan_qty', sql.Float, parseFloat(data.plan_qty) || 0)
                            .input('OPP_produce_qty', sql.Float, parseInt(data.OPP_produce_qty) || 0)
                            .input('consumed_qty', sql.Float, parseInt(data.consumed_qty) || 0)
                            .input('id', sql.Int, parseInt(data.wo_line_id))
                            .query(`UPDATE work_orders_items
                            SET 
                            OPP_produce_qty = isnull(OPP_produce_qty,0) + @OPP_produce_qty,
                            consumed_qty = isnull(consumed_qty,0) + @consumed_qty
                            WHERE id =@id;`);
                    }
                }
            }

            await transaction.commit();
        } catch (error) {
            if (transaction) {
                await transaction.rollback();
            }
            throw new Error(`Error inserting or updating multiple WorkInProgressItems records: ${error.message}`);
        }
    }

    // Delete a record by ID
    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`DELETE FROM ${this.tableName} WHERE id = @id`);
            return result.rowsAffected[0];
        } catch (error) {
            throw new Error(`Error deleting record: ${error.message}`);
        }
    }
}

module.exports = WorkInProgressItems;
