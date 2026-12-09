const sql = require('mssql');
const getConnection = require('../server'); // Adjust this according to your setup

const Machine = {
    // Method to create a new machine
    create: async (data, req) => {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('description', sql.NVarChar(sql.MAX), data.description)
                .input('location_id', sql.Int, data.location_id)
                .input('department_id', sql.Int, data.department_id)
                .input('item_group_id', sql.Int, data.item_group_id)
                .input('warehouse_id', sql.Int, data.warehouse_id)
                .input('item_id', sql.Int, data.item_id)
                .input('machine_category_id', sql.Int, data.machine_category_id)
                .input('name', sql.NVarChar(sql.MAX), data.name)
                .input('type', sql.NVarChar(50), data.type)
                .input('serial_no', sql.NVarChar(50), data.serial_no)
                .input('manufactured_by', sql.Int, data.manufactured_by)
                .input('purchased_from', sql.NVarChar(sql.MAX), data.purchased_from)
                .input('incharge_id', sql.Int, data.incharge_id)
                .input('ownership', sql.NVarChar(sql.MAX), data.ownership)
                .input('invoice_no', sql.NVarChar(sql.MAX), data.invoice_no)
                .input('invoice_date', sql.Date, data.invoice_date)
                .input('installation_date', sql.Date, data.installation_date)
                .input('amc_warrenty_type', sql.NVarChar(50), data.amc_warrenty_type)
                .input('amc_warrenty_vendor_id', sql.Int, data.amc_warrenty_vendor_id)
                .input('start_date', sql.Date, data.start_date)
                .input('end_date', sql.Date, data.end_date)
                .input('pm_check_list_no', sql.NVarChar, data.pm_check_list_no ? data.pm_check_list_no.toString() : null || null)
                .input('setup_time', sql.Int, data.setup_time)
                .input('std_stokes', sql.NVarChar(sql.MAX), data.std_stokes)
                .input('recondition_freq', sql.NVarChar(sql.MAX), data.recondition_freq)
                .input('setup_cost', sql.Float, data.setup_cost)
                .input('purchase_price', sql.Float, data.purchase_price)
                .input('acceptance_criteria', sql.NVarChar(sql.MAX), data.acceptance_criteria)
                .input('model_no', sql.NVarChar(sql.MAX), data.model_no)
                .input('made_in', sql.NVarChar(sql.MAX), data.made_in)
                .input('weight', sql.NVarChar(sql.MAX), data.weight)
                .input('availability_day', sql.NVarChar(sql.MAX), data.availability_day)
                .input('life_type', sql.NVarChar(sql.MAX), data.life_type)
                .input('total_life', sql.Int, data.total_life)
                .input('rate_per_hour', sql.Float, data.rate_per_hour)
                .input('calibration_req', sql.NVarChar(sql.MAX), data.calibration_req)
                .input('calibration_freq', sql.NVarChar(sql.MAX), data.calibration_freq)
                .input('last_calibration_date', sql.Date, data.last_calibration_date)
                .input('completed_strokes', sql.NVarChar(sql.MAX), data.completed_strokes)
                .input('stroke_cmp_afet_recnd', sql.NVarChar(sql.MAX), data.stroke_cmp_afet_recnd)
                .input('completed_life_cycle', sql.NVarChar(sql.MAX), data.completed_life_cycle)
                .input('last_recondition_date', sql.Date, data.last_recondition_date)
                .input('other_cost_per_hour', sql.Float, data.other_cost_per_hour)
                .input('short_id', sql.Int, data.short_id)
                .input('capacity_in_wgt', sql.Float, data.capacity_in_wgt)
                .input('no_of_heats', sql.Int, data.no_of_heats)
                .input('machine_no', sql.NVarChar(sql.MAX), data.machine_no)
                .input('status', sql.TinyInt, data.status)
                .input('remarks', sql.Text, data.remarks)
                // .input('is_active', sql.TinyInt, data.is_active)
                .input('created_by', sql.Int, data.created_by)
                .input('created_at', sql.DateTime, new Date())
                .input('updated_by', sql.Int, data.updated_by)
                .input('updated_at', sql.DateTime, data.updated_at)
                .input('amort_life', sql.NVarChar, data.amort_life_comp)
                .input('amort_life_comp', sql.NVarChar, data.amort_life_comp)
                .input('amort_value', sql.NVarChar, data.amort_value)
                .input('amort_val_recover', sql.NVarChar, data.amort_val_recover)
                .input('recond_qty1', sql.Int, data.recond_qty1)
                .input('recond_qty2', sql.Int, data.recond_qty2)
                .input('recond_qty3', sql.Int, data.recond_qty3)
                .input('recond_qty4', sql.Int, data.recond_qty4)
                .input('recond_qty5', sql.Int, data.recond_qty5)
                .input('recond1_cmpltd_qty', sql.Int, data.recond1_cmpltd_qty)
                .input('recond2_cmpltd_qty', sql.Int, data.recond2_cmpltd_qty)
                .input('recond3_cmpltd_qty', sql.Int, data.recond3_cmpltd_qty)
                .input('recond4_cmpltd_qty', sql.Int, data.recond4_cmpltd_qty)
                .input('recond5_cmpltd_qty', sql.Int, data.recond5_cmpltd_qty)
                .input('project_id', sql.Int, data.project_id)
                .input('branch_id', sql.Int, data?.branch_id || null)
                .query(`INSERT INTO machines 
          (description, location_id, department_id, item_group_id, warehouse_id, item_id, machine_category_id, name, type, serial_no, 
          manufactured_by, purchased_from, incharge_id, ownership, invoice_no, invoice_date, installation_date, amc_warrenty_type, 
          amc_warrenty_vendor_id, start_date, end_date, pm_check_list_no, setup_time, std_stokes, recondition_freq, setup_cost, 
          purchase_price, acceptance_criteria, model_no, made_in, weight, availability_day, life_type, total_life, rate_per_hour, 
          calibration_req, calibration_freq, last_calibration_date, completed_strokes, stroke_cmp_afet_recnd, completed_life_cycle, 
          last_recondition_date, other_cost_per_hour, short_id, capacity_in_wgt, no_of_heats, machine_no, remarks, branch_id,  
          created_by, created_at, status , amort_life, amort_life_comp, amort_value, amort_val_recover, recond_qty1, recond_qty2, recond_qty3, recond_qty4, recond_qty5, recond1_cmpltd_qty, recond2_cmpltd_qty, recond3_cmpltd_qty, recond4_cmpltd_qty, recond5_cmpltd_qty, project_id)
          VALUES (@description, @location_id, @department_id, @item_group_id, @warehouse_id, @item_id, @machine_category_id, @name, 
          @type, @serial_no, @manufactured_by, @purchased_from, @incharge_id, @ownership, @invoice_no, @invoice_date, 
          @installation_date, @amc_warrenty_type, @amc_warrenty_vendor_id, @start_date, @end_date, @pm_check_list_no, @setup_time, 
          @std_stokes, @recondition_freq, @setup_cost, @purchase_price, @acceptance_criteria, @model_no, @made_in, @weight, 
          @availability_day, @life_type, @total_life, @rate_per_hour, @calibration_req, @calibration_freq, @last_calibration_date, 
          @completed_strokes, @stroke_cmp_afet_recnd, @completed_life_cycle, @last_recondition_date, @other_cost_per_hour, @short_id, 
          @capacity_in_wgt, @no_of_heats, @machine_no, @remarks, @branch_id,  @created_by, @created_at, @status, 
          @amort_life, @amort_life_comp, @amort_value, @amort_val_recover, @recond_qty1, @recond_qty2, @recond_qty3, @recond_qty4, @recond_qty5, 
          @recond1_cmpltd_qty, @recond2_cmpltd_qty, @recond3_cmpltd_qty, @recond4_cmpltd_qty, @recond5_cmpltd_qty, @project_id
          ); SELECT SCOPE_IDENTITY() AS id`);

            return result.recordset[0]?.id;
        } catch (error) {
            throw new Error(`Error creating Machine: ${error.message}`);
        }
    },

    // Method to get all machines
    getAll: async (req) => {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query('SELECT A.*, B.item_no, (select name from machine_category where id=A.machine_category_id) machine_category FROM machines AS A, items as B WHERE A.item_id = B.id');
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching machines: ${error.message}`);
        }
    },
    getToolListOnly: async (operation_id, type, req) => {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
            .input('operation_id', sql.Int, operation_id)
            .input('type', sql.NVarChar, type)
            .query(`SELECT 
                            A.id AS machine_id, 
                            A.* 
                        FROM machines A 
                        WHERE A.type = @type`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching machines: ${error.message}`);
        }
    },
    // Method to get a machine by ID
    getById: async (id, req) => {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT 
                    id as machine_id,
            [id]
            ,[description]
            ,[location_id]
            ,[department_id]
            ,[item_group_id]
            ,[warehouse_id]
            ,[item_id]
            ,[machine_category_id]
            ,[name]
            ,[type]
            ,[serial_no]
            ,[manufactured_by]
            ,[purchased_from]
            ,[incharge_id]
            ,[ownership]
            ,[invoice_no]
            ,FORMAT(invoice_date, 'yyyy-MM-dd') as [invoice_date]
            ,FORMAT(installation_date, 'yyyy-MM-dd') as [installation_date]
            ,[amc_warrenty_type]
            ,[amc_warrenty_vendor_id]
            ,FORMAT(start_date, 'yyyy-MM-dd') as [start_date]
            ,FORMAT(end_date, 'yyyy-MM-dd') as [end_date]
            ,[pm_check_list_no]
            ,[setup_time]
            ,[std_stokes]
            ,[recondition_freq]
            ,[setup_cost]
            ,[purchase_price]
            ,[acceptance_criteria]
            ,[model_no]
            ,[made_in]
            ,[weight]
            ,[availability_day]
            ,[life_type]
            ,[total_life]
            ,[rate_per_hour]
            ,[calibration_req]
            ,[calibration_freq]
            ,FORMAT(last_calibration_date, 'yyyy-MM-dd') as [last_calibration_date]
            ,[completed_strokes]
            ,[stroke_cmp_afet_recnd]
            ,[completed_life_cycle]
            ,FORMAT(last_recondition_date, 'yyyy-MM-dd') as [last_recondition_date]
            ,[other_cost_per_hour]
            ,[short_id]
            ,[capacity_in_wgt]
            ,[no_of_heats]
            ,[machine_no]
            ,[status]
            ,[remarks]
            ,[is_active] 
            ,[amort_life]
            ,[amort_life_comp]
            ,[amort_value]
            ,[amort_val_recover]
            ,[recond_qty1]
            ,[recond_qty2]
            ,[recond_qty3]
            ,[recond_qty4]
            ,[recond_qty5]
            ,[recond1_cmpltd_qty]
            ,[recond2_cmpltd_qty]
            ,[recond3_cmpltd_qty]
            ,[recond4_cmpltd_qty]
            ,[recond5_cmpltd_qty]
            ,[project_id]
            ,[branch_id]
            FROM machines WHERE id = @id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching Machine with id ${id}: ${error.message}`);
        }
    },

    // Method to update an existing machine by ID
    update: async (id, data, req) => {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .input('description', sql.NVarChar(sql.MAX), data.description)
                .input('location_id', sql.Int, data.location_id || null)
                .input('department_id', sql.Int, data.department_id || null)
                .input('item_group_id', sql.Int, data.item_group_id || null)
                .input('warehouse_id', sql.Int, data.warehouse_id || null)
                .input('item_id', sql.Int, data.item_id || null)
                .input('machine_category_id', sql.Int, data.machine_category_id || null)
                .input('name', sql.NVarChar(sql.MAX), data.name || null)
                .input('type', sql.NVarChar(50), data.type || null)
                .input('serial_no', sql.NVarChar(50), data.serial_no || null)
                .input('manufactured_by', sql.Int, data.manufactured_by || null)
                .input('purchased_from', sql.NVarChar(sql.MAX), data.purchased_from || null)
                .input('incharge_id', sql.Int, data.incharge_id || null)
                .input('ownership', sql.NVarChar(sql.MAX), data.ownership || null)
                .input('invoice_no', sql.NVarChar(sql.MAX), data.invoice_no || null)
                .input('invoice_date', sql.Date, data.invoice_date || null)
                .input('installation_date', sql.Date, data.installation_date || null)
                .input('amc_warrenty_type', sql.NVarChar(50), data.amc_warrenty_type || null)
                .input('amc_warrenty_vendor_id', sql.Int, data.amc_warrenty_vendor_id || null)
                .input('start_date', sql.Date, data.start_date || null)
                .input('end_date', sql.Date, data.end_date || null)
                .input('pm_check_list_no', sql.NVarChar, data.pm_check_list_no ? data.pm_check_list_no.toString() : null || null)
                .input('setup_time', sql.Int, data.setup_time || null)
                .input('std_stokes', sql.NVarChar(sql.MAX), data.std_stokes || null)
                .input('recondition_freq', sql.NVarChar(sql.MAX), data.recondition_freq || null)
                .input('setup_cost', sql.Float, data.setup_cost || null)
                .input('purchase_price', sql.Float, data.purchase_price || null)
                .input('acceptance_criteria', sql.NVarChar(sql.MAX), data.acceptance_criteria || null)
                .input('model_no', sql.NVarChar(sql.MAX), data.model_no || null)
                .input('made_in', sql.NVarChar(sql.MAX), data.made_in || null)
                .input('weight', sql.NVarChar(sql.MAX), data.weight || null)
                .input('availability_day', sql.NVarChar(sql.MAX), data.availability_day || null)
                .input('life_type', sql.NVarChar(sql.MAX), data.life_type || null)
                .input('total_life', sql.Int, data.total_life || null)
                .input('rate_per_hour', sql.Float, data.rate_per_hour || null)
                .input('calibration_req', sql.NVarChar(sql.MAX), data.calibration_req || null)
                .input('calibration_freq', sql.NVarChar(sql.MAX), data.calibration_freq || null)
                .input('last_calibration_date', sql.Date, data.last_calibration_date || null)
                .input('completed_strokes', sql.NVarChar(sql.MAX), data.completed_strokes || null)
                .input('stroke_cmp_afet_recnd', sql.NVarChar(sql.MAX), data.stroke_cmp_afet_recnd || null)
                .input('completed_life_cycle', sql.NVarChar(sql.MAX), data.completed_life_cycle || null)
                .input('last_recondition_date', sql.Date, data.last_recondition_date || null)
                .input('other_cost_per_hour', sql.Float, data.other_cost_per_hour || null)
                .input('short_id', sql.Int, data.short_id || null)
                .input('capacity_in_wgt', sql.Float, data.capacity_in_wgt || null)
                .input('no_of_heats', sql.Int, data.no_of_heats || null)
                .input('machine_no', sql.NVarChar(sql.MAX), data.machine_no || null)
                .input('status', sql.TinyInt, data.status || null)
                .input('remarks', sql.Text, data.remarks || null)
                .input('is_active', sql.TinyInt, data.is_active)
                .input('updated_by', sql.Int, data.updated_by)
                .input('updated_at', sql.DateTime, new Date())
                .input('amort_life', sql.NVarChar, data.amort_life_comp || null)
                .input('amort_life_comp', sql.NVarChar, data.amort_life_comp || null)
                .input('amort_value', sql.NVarChar, data.amort_value || null)
                .input('amort_val_recover', sql.NVarChar, data.amort_val_recover || null)
                .input('recond_qty1', sql.Int, data.recond_qty1 || null)
                .input('recond_qty2', sql.Int, data.recond_qty2 || null)
                .input('recond_qty3', sql.Int, data.recond_qty3 || null)
                .input('recond_qty4', sql.Int, data.recond_qty4 || null)
                .input('recond_qty5', sql.Int, data.recond_qty5 || null)
                .input('recond1_cmpltd_qty', sql.Int, data.recond1_cmpltd_qty || null)
                .input('recond2_cmpltd_qty', sql.Int, data.recond2_cmpltd_qty || null)
                .input('recond3_cmpltd_qty', sql.Int, data.recond3_cmpltd_qty || null)
                .input('recond4_cmpltd_qty', sql.Int, data.recond4_cmpltd_qty || null)
                .input('recond5_cmpltd_qty', sql.Int, data.recond5_cmpltd_qty || null)
                .input('project_id', sql.Int, data.project_id || null)
                .input('branch_id', sql.Int, data?.branch_id || null)

                .query(`UPDATE machines SET 
          description = @description, location_id = @location_id, department_id = @department_id, item_group_id = @item_group_id, 
          warehouse_id = @warehouse_id, item_id = @item_id, machine_category_id = @machine_category_id, name = @name, 
          type = @type, serial_no = @serial_no, manufactured_by = @manufactured_by, purchased_from = @purchased_from, 
          incharge_id = @incharge_id, ownership = @ownership, invoice_no = @invoice_no, invoice_date = @invoice_date, 
          installation_date = @installation_date, amc_warrenty_type = @amc_warrenty_type, amc_warrenty_vendor_id = @amc_warrenty_vendor_id, 
          start_date = @start_date, end_date = @end_date, pm_check_list_no = @pm_check_list_no, setup_time = @setup_time, 
          std_stokes = @std_stokes, recondition_freq = @recondition_freq, setup_cost = @setup_cost, purchase_price = @purchase_price, 
          acceptance_criteria = @acceptance_criteria, model_no = @model_no, made_in = @made_in, weight = @weight, availability_day = @availability_day, 
          life_type = @life_type, total_life = @total_life, rate_per_hour = @rate_per_hour, calibration_req = @calibration_req, 
          calibration_freq = @calibration_freq, last_calibration_date = @last_calibration_date, completed_strokes = @completed_strokes, 
          stroke_cmp_afet_recnd = @stroke_cmp_afet_recnd, completed_life_cycle = @completed_life_cycle, last_recondition_date = @last_recondition_date, 
          other_cost_per_hour = @other_cost_per_hour, short_id = @short_id, capacity_in_wgt = @capacity_in_wgt, no_of_heats = @no_of_heats, 
          machine_no = @machine_no, remarks = @remarks, is_active = @is_active, updated_by = @updated_by, updated_at = @updated_at, status = @status,
          amort_life = @amort_life,	amort_life_comp = @amort_life_comp,	amort_value = @amort_value,	 amort_val_recover = @amort_val_recover,
          recond_qty1 = @recond_qty1, recond_qty2 = @recond_qty2, recond_qty3 = @recond_qty3, recond_qty4 = @recond_qty4, recond_qty5 = @recond_qty5,
          recond1_cmpltd_qty = @recond1_cmpltd_qty,	 recond2_cmpltd_qty = @recond2_cmpltd_qty,	 recond3_cmpltd_qty = @recond3_cmpltd_qty,	 recond4_cmpltd_qty = @recond4_cmpltd_qty,	 
          recond5_cmpltd_qty = @recond5_cmpltd_qty, project_id = @project_id, branch_id = @branch_id
         WHERE id = @id`);

            return result.rowsAffected;
        } catch (error) {
            throw new Error(`Error updating Machine with id ${id}: ${error.message}`);
        }
    },

    // Method to delete a machine by ID
    delete: async (id, req) => {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query('DELETE FROM machines WHERE id = @id');
            return result.rowsAffected;
        } catch (error) {
            throw new Error(`Error deleting Machine with id ${id}: ${error.message}`);
        }
    },

    updateStatus: async (machine_id, status_id, user_id, req) => {

        try {
            const pool = await getConnection(req);
            const transaction = pool.transaction();

            await transaction.begin();



            const request = transaction.request();

            request
                .input('machine_id', sql.Int, machine_id)
                .input('status_id', sql.Float, status_id)
                .input('updated_by', sql.Int, user_id)
                .input("updated_at", sql.DateTime, new Date());

            const query = `
                                MERGE INTO machines AS Target
                                USING (SELECT @machine_id AS machine_id) AS Source
                                ON Target.id = Source.machine_id
                                WHEN MATCHED THEN 
                                    UPDATE SET
                                    status = @status_id,
                                    updated_by = @updated_by,
                                    updated_at = @updated_at;
                                `;

            await request.query(query);



            await transaction.commit();
            return { success: true };
        } catch (error) {
            throw new Error(`Error inserting or updating multiple logsheet items: ${error.message}`);
        }

    },

    getFleetReport: async (dataFilter, req) => {

        try {
            console.log("dataFilter:", dataFilter);
            const pool = await getConnection(req);


            let query = `SELECT A.id as machine_id,
            A.[id]
            ,A.[description]
            ,A.[location_id]
            ,A.[department_id]
            ,A.[item_group_id]
            ,A.[warehouse_id]
            ,A.[item_id]
            ,A.[machine_category_id]
            ,A.[name]
            ,A.[type]
            ,A.[serial_no]
            ,A.[manufactured_by]
            ,A.[purchased_from]
            ,A.[incharge_id]
            ,A.[ownership]
            ,A.[invoice_no]
            ,FORMAT(A.invoice_date, 'yyyy-MM-dd') as [invoice_date]
            ,FORMAT(A.installation_date, 'yyyy-MM-dd') as [installation_date]
            ,A.[amc_warrenty_type]
            ,A.[amc_warrenty_vendor_id]
            ,FORMAT(A.start_date, 'yyyy-MM-dd') as [start_date]
            ,FORMAT(A.end_date, 'yyyy-MM-dd') as [end_date]
            ,A.[pm_check_list_no]
            ,A.[setup_time]
            ,A.[std_stokes]
            ,A.[recondition_freq]
            ,A.[setup_cost]
            ,A.[purchase_price]
            ,A.[acceptance_criteria]
            ,A.[model_no]
            ,A.[made_in]
            ,A.[weight]
            ,A.[availability_day]
            ,A.[life_type]
            ,A.[total_life]
            ,A.[rate_per_hour]
            ,A.[calibration_req]
            ,A.[calibration_freq]
            ,FORMAT(A.last_calibration_date, 'yyyy-MM-dd') as [last_calibration_date]
            ,A.[completed_strokes]
            ,A.[stroke_cmp_afet_recnd]
            ,A.[completed_life_cycle]
            ,FORMAT(A.last_recondition_date, 'yyyy-MM-dd') as [last_recondition_date]
            ,A.[other_cost_per_hour]
            ,A.[short_id]
            ,A.[capacity_in_wgt]
            ,A.[no_of_heats]
            ,A.[machine_no]
            ,A.[status]
            ,A.[remarks]
            ,A.[is_active] 
            ,A.[amort_life]
            ,A.[amort_life_comp]
            ,A.[amort_value]
            ,A.[amort_val_recover]
            ,A.[recond_qty1]
            ,A.[recond_qty2]
            ,A.[recond_qty3]
            ,A.[recond_qty4]
            ,A.[recond_qty5]
            ,A.[recond1_cmpltd_qty]
            ,A.[recond2_cmpltd_qty]
            ,A.[recond3_cmpltd_qty]
            ,A.[recond4_cmpltd_qty]
            ,A.[recond5_cmpltd_qty]
            ,A.[project_id]
            ,A.[branch_id]
            , B.item_no as fleet_no FROM machines AS A LEFT JOIN items AS B ON A.item_id=B.id WHERE 1=1 `;
            let countQuery = `SELECT COUNT(*) AS totalRecords FROM machines AS A LEFT JOIN items AS B ON A.item_id=B.id WHERE 1=1 `;
            let request = pool.request();

            // Apply carriedout_no filter only if it's provided
            if (dataFilter.search !== null && dataFilter.search !== undefined && dataFilter.search !== '') {
                query += ` AND B.item_no = @search`;
                countQuery += ` AND B.item_no = @search`;
                request.input("search", sql.NVarChar, dataFilter.search);
            }

            // Calculate the offset for pagination
            const perPage = dataFilter.perPage || 10; // Default items per page
            const currentPage = dataFilter.currentPage || 1; // Default to page 1
            const offset = (currentPage - 1) * perPage;

            // Add pagination to the query
            // query += ` ORDER BY order_date OFFSET @offset ROWS FETCH NEXT @perPage ROWS ONLY`;
            // request
            //   .input("offset", sql.Int, offset)
            //   .input("perPage", sql.Int, perPage);

            // Print the constructed query
            console.log("Constructed Query:", query);
            console.log("Count Query:", countQuery);

            // Execute the count query to get the total number of records
            const countResult = await request.query(countQuery);
            const totalRecords = countResult.recordset[0].totalRecords;
            const totalPages = Math.ceil(totalRecords / perPage);

            // Execute the main query to get the paginated result set
            const result = await request.query(query);
            const recordset = result.recordset;

            return {
                records: recordset,
                totalPages: totalPages,
                totalRecords: totalRecords,
                currentPage: currentPage,
                perPage: perPage
            };
        } catch (err) {
            console.error('Error retrieving vehicle:', err);
            throw new Error('Error retrieving vehicle');
        }
    },

    updateClosingKMByMacineId: async (machine_id, data, user_id, req) => {

        try {
            const pool = await getConnection(req);
            const transaction = pool.transaction();

            await transaction.begin();
            const request = transaction.request();
            request
                .input('machine_id', sql.Int, machine_id)
                 .input('closing_km', sql.Float, data.closing_km)
                .input('driver_name', sql.NVarChar, data.driver_name || null)
                .input('updated_by', sql.Int, user_id)
                .input("updated_at", sql.DateTime, new Date());
            //closing_km = @closing_km,
            const query = `
                                MERGE INTO machines AS Target
                                USING (SELECT @machine_id AS machine_id) AS Source
                                ON Target.id = Source.machine_id
                                WHEN MATCHED THEN 
                                    UPDATE SET
                                    driver_name = @driver_name,
                                    closing_km = @closing_km,
                                    updated_by = @updated_by,
                                    updated_at = @updated_at;
                                `;

            await request.query(query);

            await transaction.commit();
            return { success: true };
        } catch (error) {
            throw new Error(`Error inserting or updating multiple logsheet items: ${error.message}`);
        }

    }

};

module.exports = Machine;
