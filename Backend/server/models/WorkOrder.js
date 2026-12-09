const getConnection = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');

class WorkOrder {
    static tablename = 'work_orders';

    static async create(data, req, request = null) {
        try {
            const poolOrRequest = request || await getConnection(req);
            const reqObj = request || poolOrRequest.request();
            const result = await reqObj
                .input('location_id', sql.Int, data.location_id)
                .input('wo_no', sql.Int, data.wo_no)
                .input('order_for', sql.NVarChar, data.order_for)
                .input('document_date', sql.Date, data.document_date)
                .input('item_id', sql.Int, data.item_id)
                .input('due_date', sql.Date, data.due_date)
                .input('drawing_no', sql.NVarChar, data.drawing_no)
                .input('warehouse_id', sql.Int, data.warehouse_id)
                .input('wip_tracking', sql.NVarChar, data.wip_tracking)
                .input('start_date', sql.Date, data.start_date)
                .input('end_date', sql.Date, data.end_date)
                .input('origin', sql.NVarChar, data.origin)
                .input('no_of_roll', sql.Int, data.no_of_roll)
                .input('no_of_mlr', sql.Int, data.no_of_mlr)
                .input('consumption_type', sql.NVarChar, data.consumption_type)
                .input('committed_date', sql.Date, data.committed_date)
                .input('std_item_code', sql.NVarChar, data.std_item_code)
                .input('qty_breakup_by', sql.Int, data.qty_breakup_by)
                .input('alt_bom_crm', sql.NVarChar, data.alt_bom_crm)
                .input('status', sql.NVarChar, data.status)
                .input('is_make_order', sql.Bit, data.is_make_order)
                .input('make_order_qty', sql.Float, data.make_order_qty)
                .input('is_make_stock', sql.Bit, data.is_make_stock)
                .input('make_stock_qty', sql.Float, data.make_stock_qty)
                .input('is_forecasts', sql.Bit, data.is_forecasts)
                .input('forecasts', sql.Float, data.forecasts)
                .input('is_min_stock', sql.Bit, data.is_min_stock)
                .input('min_stock', sql.Float, data.min_stock)
                .input('incl_rejection_norms', sql.Bit, data.incl_rejection_norms)
                .input('rejection_percent', sql.Float, data.rejection_percent)
                .input('rejection_qty', sql.Float, data.rejection_qty)
                .input('is_batch_qty', sql.Bit, data.is_batch_qty)
                .input('batch_qty', sql.Float, data.batch_qty)
                .input('total_order_qty', sql.Float, data.total_order_qty)
                .input('total_bom_qty', sql.Float, data.total_bom_qty)
                .input('serial_batch_no', sql.NVarChar, data.serial_batch_no)
                .input('prepared_by', sql.Int, data.prepared_by)
                .input('wo_start_date', sql.Date, data.wo_start_date)
                .input('wo_end_date', sql.Date, data.wo_end_date)
                .input('remarks_for_hold', sql.Text, data.remarks_for_hold)
                .input('is_post_je', sql.Bit, data.is_post_je)
                .input('je_ref_no', sql.NVarChar, data.je_ref_no)
                .input('print_source', sql.NVarChar, data.print_source)
                .input('heat_no', sql.NVarChar, data.heat_no)
                .input('bar_code', sql.NVarChar, data.bar_code)
                .input('sap_wo_series', sql.NVarChar, data.sap_wo_series)
                .input('internal_order_no', sql.NVarChar, data.internal_order_no)
                .input('wo_closing_by', sql.Int, data.wo_closing_by)
                .input('product_indent', sql.NVarChar, data.product_indent)
                .input('dimension1', sql.NVarChar, data.dimension1)
                .input('dimension2', sql.NVarChar, data.dimension2)
                .input('dimension3', sql.NVarChar, data.dimension3)
                .input('dimension4', sql.NVarChar, data.dimension4)
                .input('dimension5', sql.NVarChar, data.dimension5)
                .input('project_code', sql.NVarChar, data.project_code)
                .input('color_code_by', sql.Int, data.color_code_by)
                .input('process_stock_item', sql.NVarChar, data.process_stock_item)
                .input('created_by', sql.Int, data.created_by)
                .input('created_at', sql.DateTime, new Date())
                .input('produced_qty', sql.Float, data.produced_qty)
                .input('accepted_qty', sql.Float, data.accepted_qty)
                .input('rework_qty', sql.Float, data.rework_qty)
                .input('rejected_qty', sql.Float, data.rejected_qty)
                .input('nc_qty', sql.Float, data.nc_qty)
                .input('scrap_converted_qty', sql.Float, data.scrap_converted_qty)
                .input('under_inprocess_qc', sql.Float, data.under_inprocess_qc)
                .input('under_final_qc', sql.Float, data.under_final_qc)
                .input('total_issue_value', sql.Float, data.total_issue_value)
                .input('total_consumption', sql.Float, data.total_consumption)
                .input('total_producation_value', sql.Float, data.total_producation_value)
                .input('total_rejection_value', sql.Float, data.total_rejection_value)
                .input('total_scrap_value', sql.Float, data.total_scrap_value)
                .input('total_salvage_value', sql.Float, data.total_salvage_value)
                .input('total_rework_value', sql.Float, data.total_rework_value)
                .input('wip_varient_amount', sql.Float, data.wip_varient_amount)
                .input('total_machine_cost', sql.Float, data.total_machine_cost)
                .input('total_tool_cost', sql.Float, data.total_tool_cost)
                .input('total_labour_cost', sql.Float, data.total_labour_cost)
                .input('total_sc_cost', sql.Float, data.total_sc_cost)
                .input('split_inout_value', sql.Float, data.split_inout_value)
                .input('trans_inout_value', sql.Float, data.trans_inout_value)
                .input('cost_qty', sql.Float, data.cost_qty)
                .input('std_prod_cost', sql.Float, data.std_prod_cost)
    
                .query(`
                    INSERT INTO ${this.tablename} (
                        location_id, wo_no, order_for, document_date, item_id, due_date, drawing_no, warehouse_id, wip_tracking,
                        start_date, end_date, origin, no_of_roll, no_of_mlr, consumption_type, committed_date, std_item_code, qty_breakup_by, alt_bom_crm, status,
                        is_make_order, make_order_qty, is_make_stock, make_stock_qty, is_forecasts, forecasts, is_min_stock, min_stock, incl_rejection_norms, 
                        rejection_percent, rejection_qty, is_batch_qty, batch_qty, total_order_qty, total_bom_qty, serial_batch_no, prepared_by, wo_start_date, wo_end_date, 
                        remarks_for_hold, is_post_je, je_ref_no, print_source, heat_no, bar_code, sap_wo_series, internal_order_no, wo_closing_by, product_indent, 
                        dimension1, dimension2, dimension3, dimension4, dimension5, project_code, color_code_by, process_stock_item, created_by, created_at,
                        produced_qty, accepted_qty, rework_qty, rejected_qty, nc_qty, scrap_converted_qty, under_inprocess_qc, under_final_qc,
                        total_issue_value, total_consumption, total_producation_value, total_rejection_value, total_scrap_value, total_salvage_value, 
                        total_rework_value, wip_varient_amount, total_machine_cost, total_tool_cost, total_labour_cost, total_sc_cost, split_inout_value, 
                        trans_inout_value, cost_qty, std_prod_cost
                    ) 
                    VALUES (
                        @location_id, @wo_no, @order_for, @document_date, @item_id, @due_date, @drawing_no, @warehouse_id, @wip_tracking,
                        @start_date, @end_date, @origin, @no_of_roll, @no_of_mlr, @consumption_type, @committed_date, @std_item_code, @qty_breakup_by, @alt_bom_crm, @status,
                        @is_make_order, @make_order_qty, @is_make_stock, @make_stock_qty, @is_forecasts, @forecasts, @is_min_stock, @min_stock, @incl_rejection_norms, 
                        @rejection_percent, @rejection_qty, @is_batch_qty, @batch_qty, @total_order_qty, @total_bom_qty, @serial_batch_no, @prepared_by, @wo_start_date, @wo_end_date, 
                        @remarks_for_hold, @is_post_je, @je_ref_no, @print_source, @heat_no, @bar_code, @sap_wo_series, @internal_order_no, @wo_closing_by, @product_indent, 
                        @dimension1, @dimension2, @dimension3, @dimension4, @dimension5, @project_code, @color_code_by, @process_stock_item, @created_by, @created_at,
                        @produced_qty, @accepted_qty, @rework_qty, @rejected_qty, @nc_qty, @scrap_converted_qty, @under_inprocess_qc, @under_final_qc,
                        @total_issue_value, @total_consumption, @total_producation_value, @total_rejection_value, @total_scrap_value, @total_salvage_value, 
                        @total_rework_value, @wip_varient_amount, @total_machine_cost, @total_tool_cost, @total_labour_cost, @total_sc_cost, @split_inout_value, 
                        @trans_inout_value, @cost_qty, @std_prod_cost
                    ); 
                    SELECT SCOPE_IDENTITY() AS id`);
    
            return result.recordset[0].id;
        } catch (error) {
            throw new Error(`Error creating work order: ${error.message}`);
        }
    }
    

    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT A.id as WOID,A.document_date as WODate,A.id
                                                              ,A.wo_no , A.item_id as product_id
															  ,B.item_no AS product_code,B.name AS product_name
                                                              FROM ${this.tablename} AS A 
                                                              LEFT JOIN items AS B ON B.id=A.item_id
                                                              where A.status='Released'`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching work orders: ${error.message}`);
        }
    }

    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT [id]
      ,[location_id]
      ,[wo_no]
      ,[order_for]
      ,FORMAT(document_date, 'yyyy-MM-dd') as [document_date]
      ,[item_id]
      ,FORMAT(due_date, 'yyyy-MM-dd') as [due_date]
      ,[drawing_no]
      ,[warehouse_id]
      ,[wip_tracking]
      ,FORMAT(start_date, 'yyyy-MM-dd') as [start_date]
      ,FORMAT(end_date, 'yyyy-MM-dd') as [end_date]
      ,[origin]
      ,[no_of_roll]
      ,[no_of_mlr]
      ,[consumption_type]
      ,FORMAT(committed_date, 'yyyy-MM-dd') as [committed_date]
      ,[std_item_code]
      ,[qty_breakup_by]
      ,[alt_bom_crm]
      ,[status]
      ,[is_make_order]
      ,[make_order_qty]
      ,[is_make_stock]
      ,[make_stock_qty]
      ,[is_forecasts]
      ,[forecasts]
      ,[is_min_stock]
      ,[min_stock]
      ,[incl_rejection_norms]
      ,[rejection_percent]
      ,[rejection_qty]
      ,[is_batch_qty]
      ,[batch_qty]
      ,[total_order_qty]
      ,[total_bom_qty]
      ,[serial_batch_no]
      ,[prepared_by]
      ,FORMAT(wo_start_date, 'yyyy-MM-dd') as [wo_start_date]
      ,FORMAT(wo_end_date, 'yyyy-MM-dd') as [wo_end_date]
      ,[remarks_for_hold]
      ,[is_post_je]
      ,[je_ref_no]
      ,[print_source]
      ,[heat_no]
      ,[bar_code]
      ,[sap_wo_series]
      ,[internal_order_no]
      ,[wo_closing_by]
      ,[product_indent]
      ,[dimension1]
      ,[dimension2]
      ,[dimension3]
      ,[dimension4]
      ,[dimension5]
      ,[project_code]
      ,[color_code_by]
      ,[process_stock_item]
      ,[produced_qty]
      ,[accepted_qty]
      ,[rework_qty]
      ,[rejected_qty]
      ,[nc_qty]
      ,[scrap_converted_qty]
      ,[under_inprocess_qc]
      ,[under_final_qc]
      ,[total_issue_value]
      ,[total_consumption]
      ,[total_producation_value]
      ,[total_rejection_value]
      ,[total_scrap_value]
      ,[total_salvage_value]
      ,[total_rework_value]
      ,[wip_varient_amount]
      ,[total_machine_cost]
      ,[total_tool_cost]
      ,[total_labour_cost]
      ,[total_sc_cost]
      ,[split_inout_value]
      ,[trans_inout_value]
      ,[cost_qty]
      ,[std_prod_cost]
        FROM ${this.tablename} WHERE id = @id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching work order: ${error.message}`);
        }
    }

    static async update(id, data, req) {
        try {
            const pool = await getConnection(req);
            await pool.request()
                .input('id', sql.Int, id)
                .input('location_id', sql.Int, data.location_id)
                .input('wo_no', sql.Int, data.wo_no)
                .input('order_for', sql.NVarChar, data.order_for)
                .input('document_date', sql.Date, data.document_date)
                .input('item_id', sql.Int, data.item_id)
                .input('due_date', sql.Date, data.due_date)
                .input('drawing_no', sql.NVarChar, data.drawing_no)
                .input('warehouse_id', sql.Int, data.warehouse_id)
                .input('wip_tracking', sql.NVarChar, data.wip_tracking)
                .input('start_date', sql.Date, data.start_date)
                .input('end_date', sql.Date, data.end_date)
                .input('origin', sql.NVarChar, data.origin)
                .input('no_of_roll', sql.Int, data.no_of_roll)
                .input('no_of_mlr', sql.Int, data.no_of_mlr)
                .input('consumption_type', sql.NVarChar, data.consumption_type)
                .input('committed_date', sql.Date, data.committed_date)
                .input('std_item_code', sql.NVarChar, data.std_item_code)
                .input('qty_breakup_by', sql.Int, data.qty_breakup_by)
                .input('alt_bom_crm', sql.NVarChar, data.alt_bom_crm)
                .input('status', sql.NVarChar, data.status)
                .input('is_make_order', sql.Bit, data.is_make_order)
                .input('make_order_qty', sql.Float, data.make_order_qty)
                .input('is_make_stock', sql.Bit, data.is_make_stock)
                .input('make_stock_qty', sql.Float, data.make_stock_qty)
                .input('is_forecasts', sql.Bit, data.is_forecasts)
                .input('forecasts', sql.Float, data.forecasts)
                .input('is_min_stock', sql.Bit, data.is_min_stock)
                .input('min_stock', sql.Float, data.min_stock)
                .input('incl_rejection_norms', sql.Bit, data.incl_rejection_norms)
                .input('rejection_percent', sql.Float, data.rejection_percent)
                .input('rejection_qty', sql.Float, data.rejection_qty)
                .input('is_batch_qty', sql.Bit, data.is_batch_qty)
                .input('batch_qty', sql.Float, data.batch_qty)
                .input('total_order_qty', sql.Float, data.total_order_qty)
                .input('total_bom_qty', sql.Float, data.total_bom_qty)

                .input('serial_batch_no', sql.NVarChar, data.serial_batch_no)
                .input('prepared_by', sql.Int, data.prepared_by)
                .input('wo_start_date', sql.Date, data.wo_start_date)
                .input('wo_end_date', sql.Date, data.wo_end_date)
                .input('remarks_for_hold', sql.Text, data.remarks_for_hold)
                .input('is_post_je', sql.Bit, data.is_post_je)
                .input('je_ref_no', sql.NVarChar, data.je_ref_no)
                .input('print_source', sql.NVarChar, data.print_source)
                .input('heat_no', sql.NVarChar, data.heat_no)
                .input('bar_code', sql.NVarChar, data.bar_code)
                .input('sap_wo_series', sql.NVarChar, data.sap_wo_series)
                .input('internal_order_no', sql.NVarChar, data.internal_order_no)
                .input('wo_closing_by', sql.Int, data.wo_closing_by)
                .input('product_indent', sql.NVarChar, data.product_indent)
                .input('dimension1', sql.NVarChar, data.dimension1)
                .input('dimension2', sql.NVarChar, data.dimension2)
                .input('dimension3', sql.NVarChar, data.dimension3)
                .input('dimension4', sql.NVarChar, data.dimension4)
                .input('dimension5', sql.NVarChar, data.dimension5)
                .input('project_code', sql.NVarChar, data.project_code)
                .input('color_code_by', sql.Int, data.color_code_by)
                .input('process_stock_item', sql.NVarChar, data.process_stock_item)
                .input('updated_by', sql.Int, data.updated_by)
                .input('updated_at', sql.DateTime, new Date())

                .input('produced_qty', sql.Float, data.produced_qty)
                .input('accepted_qty', sql.Float, data.accepted_qty)
                .input('rework_qty', sql.Float, data.rework_qty)
                .input('rejected_qty', sql.Float, data.rejected_qty)
                .input('nc_qty', sql.Float, data.nc_qty)
                .input('scrap_converted_qty', sql.Float, data.scrap_converted_qty)
                .input('under_inprocess_qc', sql.Float, data.under_inprocess_qc)
                .input('under_final_qc', sql.Float, data.under_final_qc)
                .input('total_issue_value', sql.Float, data.total_issue_value)
                .input('total_consumption', sql.Float, data.total_consumption)
                .input('total_producation_value', sql.Float, data.total_producation_value)
                .input('total_rejection_value', sql.Float, data.total_rejection_value)
                .input('total_scrap_value', sql.Float, data.total_scrap_value)
                .input('total_salvage_value', sql.Float, data.total_salvage_value)
                .input('total_rework_value', sql.Float, data.total_rework_value)
                .input('wip_varient_amount', sql.Float, data.wip_varient_amount)
                .input('total_machine_cost', sql.Float, data.total_machine_cost)
                .input('total_tool_cost', sql.Float, data.total_tool_cost)
                .input('total_labour_cost', sql.Float, data.total_labour_cost)
                .input('total_sc_cost', sql.Float, data.total_sc_cost)
                .input('split_inout_value', sql.Float, data.split_inout_value)
                .input('trans_inout_value', sql.Float, data.trans_inout_value)
                .input('cost_qty', sql.Float, data.cost_qty)
                .input('std_prod_cost', sql.Float, data.std_prod_cost)

                .query(`UPDATE ${this.tablename} SET location_id = @location_id, wo_no = @wo_no, order_for = @order_for, document_date = @document_date, item_id = @item_id,
                    due_date = @due_date, drawing_no = @drawing_no, warehouse_id = @warehouse_id, wip_tracking = @wip_tracking, start_date = @start_date, 
                    end_date = @end_date, origin = @origin, no_of_roll = @no_of_roll, no_of_mlr = @no_of_mlr, consumption_type = @consumption_type, committed_date = @committed_date, 
                    std_item_code = @std_item_code, qty_breakup_by = @qty_breakup_by, alt_bom_crm = @alt_bom_crm, status = @status, is_make_order = @is_make_order, 
                    make_order_qty = @make_order_qty, is_make_stock = @is_make_stock, make_stock_qty = @make_stock_qty, is_forecasts = @is_forecasts, forecasts = @forecasts, 
                    is_min_stock = @is_min_stock, min_stock = @min_stock, incl_rejection_norms = @incl_rejection_norms, rejection_percent = @rejection_percent, rejection_qty = @rejection_qty, 
                    is_batch_qty = @is_batch_qty, batch_qty = @batch_qty, total_order_qty = @total_order_qty, total_bom_qty = @total_bom_qty, serial_batch_no = @serial_batch_no, prepared_by = @prepared_by, 
                    wo_start_date = @wo_start_date, wo_end_date = @wo_end_date, remarks_for_hold = @remarks_for_hold, is_post_je = @is_post_je, je_ref_no = @je_ref_no, print_source = @print_source, 
                    heat_no = @heat_no, bar_code = @bar_code, sap_wo_series = @sap_wo_series, internal_order_no = @internal_order_no, wo_closing_by = @wo_closing_by, product_indent = @product_indent, 
                    dimension1 = @dimension1, dimension2 = @dimension2, dimension3 = @dimension3, dimension4 = @dimension4, dimension5 = @dimension5, project_code = @project_code, color_code_by = @color_code_by, process_stock_item = @process_stock_item,
                    updated_by = @updated_by, updated_at = @updated_at, 
                    produced_qty = @produced_qty,
                    accepted_qty = @accepted_qty,
                    rework_qty = @rework_qty,
                    rejected_qty = @rejected_qty,
                    nc_qty = @nc_qty,
                    scrap_converted_qty = @scrap_converted_qty,
                    under_inprocess_qc = @under_inprocess_qc,
                    under_final_qc = @under_final_qc,
                    total_issue_value = @total_issue_value,
                    total_consumption = @total_consumption,
                    total_producation_value = @total_producation_value,
                    total_rejection_value = @total_rejection_value,
                    total_scrap_value = @total_scrap_value,
                    total_salvage_value = @total_salvage_value,
                    total_rework_value = @total_rework_value,
                    wip_varient_amount = @wip_varient_amount,
                    total_machine_cost = @total_machine_cost,
                    total_tool_cost = @total_tool_cost,
                    total_labour_cost = @total_labour_cost,
                    total_sc_cost = @total_sc_cost,
                    split_inout_value = @split_inout_value,
                    trans_inout_value = @trans_inout_value,
                    cost_qty = @cost_qty,
                    std_prod_cost = @std_prod_cost

                    WHERE id = @id`);



            return true;
        } catch (error) {
            throw new Error(`Error updating work order: ${error.message}`);
        }
    }

    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            await pool.request()
                .input('id', sql.Int, id)
                .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
            return true;
        } catch (error) {
            throw new Error(`Error deleting work order: ${error.message}`);
        }
    }

    static async getAllSearch(dataFilter, req) {
        try {
            const pool = await getConnection(req);
            let query = `SELECT A.*,B.name as item_description FROM ${this.tablename} AS A LEFT JOIN items AS B ON A.item_id = B.id WHERE 1=1`; // Start with a default query
            let countQuery = `SELECT COUNT(*) AS totalRecords FROM ${this.tablename} WHERE 1=1`;

            let params = [];

            // Dynamically build query based on filters in dataFilter object
            if (dataFilter.location_id) {
                query += ' AND location_id = @location_id';
                countQuery += ' AND location_id = @location_id';
                params.push({ name: 'location_id', type: sql.Int, value: dataFilter.location_id });
            }

            if (dataFilter.wo_no) {
                query += ' AND wo_no = @wo_no';
                countQuery += ' AND wo_no = @wo_no';
                params.push({ name: 'wo_no', type: sql.Int, value: dataFilter.wo_no });
            }

            if (dataFilter.status !== 'All') {
                query += ' AND status = @status';
                countQuery += ' AND status = @status';
                params.push({ name: 'status', type: sql.NVarChar, value: dataFilter.status });
            }

            if (dataFilter.order_for) {
                query += ' AND order_for LIKE @order_for';
                countQuery += ' AND order_for LIKE @order_for';
                params.push({ name: 'order_for', type: sql.NVarChar, value: `%${dataFilter.order_for}%` });
            }

            //   if (dataFilter.startDate && dataFilter.endDate) {
            //     query += ' AND document_date BETWEEN @start_date AND @end_date';
            //     params.push({ name: 'start_date', type: sql.Date, value: dataFilter.startDate });
            //     params.push({ name: 'end_date', type: sql.Date, value: dataFilter.endDate });
            //   }

            // Calculate the offset for pagination
            const perPage = dataFilter.perPage || 10; // Default items per page
            const currentPage = dataFilter.currentPage || 1; // Default to page 1
            const offset = (currentPage - 1) * perPage;

            // Add pagination to the query
            query += ` ORDER BY document_date OFFSET @offset ROWS FETCH NEXT @perPage ROWS ONLY`;
            params.push({ name: 'offset', type: sql.Int, value: offset });
            params.push({ name: 'perPage', type: sql.Int, value: perPage });



            // Create a request and add the dynamic parameters
            const request = pool.request();
            params.forEach(param => {
                request.input(param.name, param.type, param.value);
            });
            console.log("query:", query)
            const result = await request.query(query);
            const recordset = result.recordset;

            const countResult = await request.query(countQuery);
            const totalRecords = countResult.recordset[0].totalRecords;
            const totalPages = Math.ceil(totalRecords / perPage);

            return {
                records: recordset,
                totalPages: totalPages,
                totalRecords: totalRecords,
                currentPage: currentPage,
                perPage: perPage
            };
        } catch (error) {
            throw new Error(`Error fetching filtered work orders: ${error.message}`);
        }
    }

    static async getLastItem(req) {
        try {
            const pool = await getConnection(req); // Your database connection
            const result = await pool.request().query(`
          SELECT TOP 1 wo_no 
          FROM ${this.tablename}
          ORDER BY wo_no DESC
        `);

            let lastNumber = result.recordset[0]?.wo_no || 0;
            // const lastNumber = parseInt(lastSpecNo.replace('RSN', ''), 10);
            lastNumber = parseInt(lastNumber)

            const nextNumber = (lastNumber + 1); // Pad the number with leading zeros
            console.log('nextNumber:', nextNumber);
            return `${nextNumber}`;
        } catch (error) {
            throw new Error(`Error fetching Wog by code: ${error.message}`);
        }
    }


    static async getSearchDocumentNo(document_no, req) {
        try {
          const pool = await getConnection(req);
          const result = await pool.request()
            .input('document_no', sql.Int, document_no)
            .query(`SELECT [id]
                ,[location_id]
                ,[wo_no]
                ,[order_for]
                ,FORMAT(document_date, 'yyyy-MM-dd') as [document_date]
                ,[item_id]
                ,FORMAT(due_date, 'yyyy-MM-dd') as [due_date]
                ,[drawing_no]
                ,[warehouse_id]
                ,[wip_tracking]
                ,FORMAT(start_date, 'yyyy-MM-dd') as [start_date]
                ,FORMAT(end_date, 'yyyy-MM-dd') as [end_date]
                ,[origin]
                ,[no_of_roll]
                ,[no_of_mlr]
                ,[consumption_type]
                ,FORMAT(committed_date, 'yyyy-MM-dd') as [committed_date]
                ,[std_item_code]
                ,[qty_breakup_by]
                ,[alt_bom_crm]
                ,[status]
                ,[is_make_order]
                ,[make_order_qty]
                ,[is_make_stock]
                ,[make_stock_qty]
                ,[is_forecasts]
                ,[forecasts]
                ,[is_min_stock]
                ,[min_stock]
                ,[incl_rejection_norms]
                ,[rejection_percent]
                ,[rejection_qty]
                ,[is_batch_qty]
                ,[batch_qty]
                ,[total_order_qty]
                ,[total_bom_qty]
                ,[serial_batch_no]
                ,[prepared_by]
                ,FORMAT(wo_start_date, 'yyyy-MM-dd') as [wo_start_date]
                ,FORMAT(wo_end_date, 'yyyy-MM-dd') as [wo_end_date]
                ,[remarks_for_hold]
                ,[is_post_je]
                ,[je_ref_no]
                ,[print_source]
                ,[heat_no]
                ,[bar_code]
                ,[sap_wo_series]
                ,[internal_order_no]
                ,[wo_closing_by]
                ,[product_indent]
                ,[dimension1]
                ,[dimension2]
                ,[dimension3]
                ,[dimension4]
                ,[dimension5]
                ,[project_code]
                ,[color_code_by]
                ,[process_stock_item]
                ,[produced_qty]
                ,[accepted_qty]
                ,[rework_qty]
                ,[rejected_qty]
                ,[nc_qty]
                ,[scrap_converted_qty]
                ,[under_inprocess_qc]
                ,[under_final_qc]
                ,[total_issue_value]
                ,[total_consumption]
                ,[total_producation_value]
                ,[total_rejection_value]
                ,[total_scrap_value]
                ,[total_salvage_value]
                ,[total_rework_value]
                ,[wip_varient_amount]
                ,[total_machine_cost]
                ,[total_tool_cost]
                ,[total_labour_cost]
                ,[total_sc_cost]
                ,[split_inout_value]
                ,[trans_inout_value]
                ,[cost_qty]
                ,[std_prod_cost]
                  FROM ${this.tablename} WHERE wo_no = @document_no`);
          return result.recordset[0];
        } catch (error) {
          throw new Error(`Error fetching ${this.tablename}: ${error.message}`);
        }
      }

      static async getByOperationId(process_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
            .input('process_id', sql.Int, process_id)
            .query(`SELECT * FROM ${this.tablename}  WHERE id = (SELECT wo_id FROM work_orders_routings WHERE process_id = @process_id)`);
            console.log(`SELECT * FROM ${this.tablename}  WHERE id = (SELECT wo_id FROM work_orders_routings WHERE process_id = ${process_id})`)
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching work orders: ${error.message}`);
        }
    }

          static async getByworkorder_item(id, opp_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
           
            .query(`select distinct A.id as WorkOrderID,A.item_id,
                            ISNULL(A.rejected_qty, 0.000) AS rejected_qty,
                            ISNULL(A.rework_qty, 0.000) AS rework_qty,
                            ISNULL(A.accepted_qty, 0.000) AS accepted_qty,
                            ISNULL(A.produced_qty, 0.000) AS produced_qty,
                        B.item_no as ItemCode,B.name as ItemName,
                        C.name as uom
                        from work_orders A
                        LEFT JOIN items AS B ON B.id=A.item_id
                        LEFT JOIN uom_groups AS C ON C.id=B.uom_group_id
                        LEFT JOIN work_orders_routings AS D ON D.wo_id=A.id
                        where A.status='Released' and D.work_place='Subcontract'`);
            
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching work orders: ${error.message}`);
        }
    }
          static async getBywork_orderdetails_basedItemID(id, opp_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
           .input('item_id', sql.Int, opp_id)
            .query(`select A.id as WorkOrderID,A.item_id,
                            ISNULL(A.rejected_qty, 0.000) AS rejected_qty,
                            ISNULL(A.rework_qty, 0.000) AS rework_qty,
                            ISNULL(A.accepted_qty, 0.000) AS accepted_qty,
                            ISNULL(A.produced_qty, 0.000) AS produced_qty,
                        B.item_no as ItemCode,B.name as ItemName,C.name as uom
                        from work_orders A
                        LEFT JOIN items AS B ON B.id=A.item_id
                        LEFT JOIN uom_groups AS C ON C.id=B.uom_group_id
                        `);
            
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching work orders: ${error.message}`);
        }
    }

          static async getBywork_ALLorderdetails_basedItemID(id, opp_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
           //.input('item_id', sql.Int, opp_id)
            .query(`select 
                        C.item_no as production_code,
                        C.name AS production_name,
                        A.*

                        from work_orders_routings A
                        LEFT JOIN work_orders AS B ON B.id=A.wo_id
                        LEFT JOIN items AS C ON C.id=B.item_id
                         `);
            
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching work orders: ${error.message}`);
        }
    }


          static async getwork_orderroutings_basedsubcontract( WorkOrderID,id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
           .input('wo_id', sql.Int, WorkOrderID)
            .query(`select 
                        C.item_no as production_code,
                        C.name AS production_name,
                        B.total_order_qty,
                        A.id as wo_routings_line_id,
                        A.wo_id,
                        A.process_id,
                        A.process_description,
                        A.sequence_no
                       

                        from work_orders_routings A
                        LEFT JOIN work_orders AS B ON B.id=A.wo_id
                        LEFT JOIN items AS C ON C.id=B.item_id
                        where A.wo_id IN  (@wo_id)`);
            
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching work orders: ${error.message}`);
        }
    }
    
              static async getwork_orderitems_basedsubcontract( WorkOrderID, id,req) {
       try {
    const pool = await getConnection(req);

    // 🔍 Build query
    const query = `
      SELECT  
        Z.process_id,
        C.item_no AS production_code,
        C.name AS production_name,
        B.item_id,
        B.total_order_qty,
        D.name AS uom_code,
        E.warehouse_name AS warehouse_name,
        A.wo_id,
        A.id as wo_items_line_id,
        A.uom_code,
        A.base_qty,
        A.consumed_qty,
        A.plan_qty,
        A.item_no,
        A.item_name,
        D.id AS uom_id,
        E.id AS warehouse_id
      FROM work_orders_items AS A
      LEFT JOIN work_orders AS B ON B.id = A.wo_id
      LEFT JOIN items AS C ON C.id = B.item_id
      LEFT JOIN uom_groups AS D ON D.id = A.uom_code
      LEFT JOIN warehouses AS E ON E.id = A.warehouse_id
      LEFT JOIN comp_routing_bom AS Z ON Z.bom_id=A.item_id
      WHERE A.wo_id IN (@wo_id)
    `;

    // 🖥️ Log query + params for debugging
    console.log("Executing Query:", query);
    console.log("With Parameters:", { WorkOrderID });

    const result = await pool.request()
      .input('wo_id', sql.Int, WorkOrderID)
      .query(query);

    console.log("✅ Query Result:", result.recordset);

    return result.recordset;
  } catch (error) {
    console.error("❌ Error fetching work orders:", error.message);
    throw new Error(`Error fetching work orders: ${error.message}`);
  }
    }

    static async getByWoReleased(id, opp_id, req) {
        try {
          const pool = await getConnection(req);
          const result = await pool.request()
            .input('id', id)
            .input('opp_id', opp_id)
            .execute('Getworkorder_details'); // execute stored procedure
          return result.recordset;
        } catch (error) {
          throw new Error(`Error fetching work orders: ${error.message}`);
        }
      }
      

//getByWoReleased
 

    // static async getByOperationId(process_id) {
    //     try {
    //         const pool = await getConnection(req);
    //         const result = await pool.request()
    //         .input('process_id', sql.Int, process_id)
    //         .query(`SELECT * FROM ${this.tablename}  WHERE id = (SELECT wo_id FROM work_orders_routings WHERE process_id = @process_id)`);
    //         console.log(`SELECT * FROM ${this.tablename}  WHERE id = (SELECT wo_id FROM work_orders_routings WHERE process_id = ${process_id})`)
    //         return result.recordset;
    //     } catch (error) {
    //         throw new Error(`Error fetching work orders: ${error.message}`);
    //     }
    // }

}

module.exports = WorkOrder;
