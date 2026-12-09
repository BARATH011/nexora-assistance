const getConnection = require('../server');
const sql = require('mssql');

class ComponentRouting {
    static tablename = 'comp_routing';
    static tablename1 = 'comp_routing_items';
    static tablename2 = 'comp_routing_bom';
    static tablename3 = 'comp_routing_machines';
    static tablename4 = 'comp_routing_tools';


    // Get all component routings
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`
        SELECT A.*, B.item_no FROM ${this.tablename} AS A LEFT JOIN items AS B ON A.item_id=B.id 
      `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching ComponentRouting records: ${error.message}`);
        }
    }

    // Get a component routing by ID
    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT 
            A.[id]
            ,A.[location_id]
            ,A.[routing_no]
            ,A.[item_id]
            ,FORMAT(A.document_date, 'yyyy-MM-dd') AS [document_date]
            ,A.[item_description]
            ,A.[revision_level]
            ,A.[drawing_no]
            ,A.[status]
            ,A.[item_revision_level]
            ,FORMAT(A.last_modified_date, 'yyyy-MM-dd') AS [last_modified_date]
            ,A.[issue_no]
            ,FORMAT(A.issue_date, 'yyyy-MM-dd') AS [issue_date]
            ,A.[control_plan_no]
            ,A.[finishing_type]
            ,A.[control_plan_level]
            ,A.[cutting_length]
            ,FORMAT(A.control_plan_date, 'yyyy-MM-dd') AS [control_plan_date]
            ,A.[prefered_by]
            ,A.[total_material_cost]
            ,A.[total_tool_cost]
            ,A.[total_subcontract_cost]
            ,A.[total_machine_cost]
            ,A.[total_consumable_cost]
            ,A.[total_labour_cost]
            ,A.[std_prod_cost]
            ,A.[pfc_no]
            ,A.[remarks]
            ,A.[is_active] 
            ,B.item_no 
            ,C.id as BOM_id
            FROM ${this.tablename} AS A
            LEFT JOIN items AS B ON A.item_id=B.id 
            LEFT JOIN bom AS C ON C.product_id= B.id
            WHERE A.id = @id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching ComponentRouting record: ${error.message}`);
        }
    }


  
            
    // Get a component routing by ID
    static async getByItemId(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT 
            A.[id]
            ,A.[location_id]
            ,A.[routing_no]
            ,A.[item_id]
            ,FORMAT(A.document_date, 'yyyy-MM-dd') AS [document_date]
            ,A.[item_description]
            ,A.[revision_level]
            ,A.[drawing_no]
            ,A.[status]
            ,A.[item_revision_level]
            ,FORMAT(A.last_modified_date, 'yyyy-MM-dd') AS [last_modified_date]
            ,A.[issue_no]
            ,FORMAT(A.issue_date, 'yyyy-MM-dd') AS [issue_date]
            ,A.[control_plan_no]
            ,A.[finishing_type]
            ,A.[control_plan_level]
            ,A.[cutting_length]
            ,FORMAT(A.control_plan_date, 'yyyy-MM-dd') AS [control_plan_date]
            ,A.[prefered_by]
            ,A.[total_material_cost]
            ,A.[total_tool_cost]
            ,A.[total_subcontract_cost]
            ,A.[total_machine_cost]
            ,A.[total_consumable_cost]
            ,A.[total_labour_cost]
            ,A.[std_prod_cost]
            ,A.[pfc_no]
            ,A.[remarks]
            ,A.[is_active] 
            ,B.item_no FROM ${this.tablename} AS A LEFT JOIN items AS B ON A.item_id=B.id WHERE A.item_id = @id`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching ComponentRouting record: ${error.message}`);
        }
    }

    // Get BillMaterialItem records by BOM ID (parent id)
    // static async getByCRMBomId(routing_id,req) {
    //     try {
    //         const pool = await getConnection(req);
    //         const result = await pool.request()
    //             .input('routing_id', sql.Int, routing_id)
    //             .query(`SELECT A.*, B.item_no, B.name as item_name,  C.name as uom_code 
	// 				FROM bom_items AS A 
    //                 LEFT JOIN items as B ON A.item_id = B.id 
    //                 LEFT JOIN uom_groups as C ON B.uom_group_id = C.id 
    //                 WHERE A.id in (select Z.bom_id from comp_routing_bom as Z where Z.routing_id=@routing_id)`);
    //         return result.recordset;
    //     } catch (error) {
    //         throw new Error(`Error fetching BillMaterialItem records by BOM ID: ${error.message}`);
    //     }
    // }

        // Get BillMaterialItem records by BOM ID (parent id)
        static async getByCRMBomId(routing_id,req) {
            try {
                const pool = await getConnection(req);
                const result = await pool.request()
                    .input('routing_id', sql.Int, routing_id)
                    .query(`SELECT A.*, B.item_no, B.name as item_name,  C.name as uom_code_name 
                        ,F.process_id AS operId,H.description AS operName, B.pr_rejection_norms
                        FROM bom_items AS A 
                        LEFT JOIN items as B ON A.item_id = B.id 
                        LEFT JOIN uom_groups as C ON B.uom_group_id = C.id 
                        LEFT JOIN comp_routing_bom AS F ON F.bom_id = A.id 
					    LEFT JOIN operations AS H ON H.id=F.process_id
                        WHERE A.id in (select Z.bom_id from comp_routing_bom as Z where Z.routing_id=@routing_id)
                        
                         `);
                return result.recordset;
            } catch (error) {
                throw new Error(`Error fetching BillMaterialItem records by BOM ID: ${error.message}`);
            }
        }

    // Create a new component routing
    static async create(data, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('location_id', sql.Int, data.location_id)
                .input('routing_no', sql.Int, data.routing_no)
                .input('item_id', sql.Int, data.item_id)
                .input('document_date', sql.Date, data.document_date)
                .input('item_description', sql.NVarChar, data.item_description || null)
                .input('revision_level', sql.Int, data.revision_level || null)
                .input('drawing_no', sql.Int, data.drawing_no || null)
                .input('status', sql.NVarChar, data.status || null)
                .input('item_revision_level', sql.Int, data.item_revision_level || null)
                .input('last_modified_date', sql.Date, data.last_modified_date || null)
                .input('issue_no', sql.Int, data.issue_no || null)
                .input('issue_date', sql.Date, data.issue_date || null)
                .input('control_plan_no', sql.Int, data.control_plan_no || null)
                .input('finishing_type', sql.NVarChar, data.finishing_type || null)
                .input('control_plan_level', sql.Int, data.control_plan_level || null)
                .input('cutting_length', sql.Int, data.cutting_length || null)
                .input('control_plan_date', sql.Date, data.control_plan_date || null)
                .input('prefered_by', sql.Int, data.prefered_by || null)
                .input('total_material_cost', sql.Float, data.total_material_cost || null)
                .input('total_tool_cost', sql.Float, data.total_tool_cost || null)
                .input('total_subcontract_cost', sql.Float, data.total_subcontract_cost || null)
                .input('total_machine_cost', sql.Float, data.total_machine_cost || null)
                .input('total_consumable_cost', sql.Float, data.total_consumable_cost || null)
                .input('total_labour_cost', sql.Float, data.total_labour_cost || null)
                .input('std_prod_cost', sql.Float, data.std_prod_cost || null)
                .input('remarks', sql.Text, data.remarks || null)
                // .input('is_active', sql.TinyInt, data.is_active)
                .input('created_by', sql.Int, data.created_by)
                .input('created_at', sql.DateTime, new Date())
                .input('pfc_no', sql.NVarChar, data.pfc_no)
                .query(`
          INSERT INTO ${this.tablename} (location_id, routing_no, item_id, document_date, item_description, 
          revision_level, drawing_no, status, item_revision_level, last_modified_date, issue_no, issue_date, 
          control_plan_no, finishing_type, control_plan_level, cutting_length, control_plan_date, prefered_by, 
          total_material_cost, total_tool_cost, total_subcontract_cost, total_machine_cost, total_consumable_cost, 
          total_labour_cost, std_prod_cost, remarks, created_by, created_at, pfc_no) 
          VALUES (@location_id, @routing_no, @item_id, @document_date, @item_description, @revision_level, 
          @drawing_no, @status, @item_revision_level, @last_modified_date, @issue_no, @issue_date, @control_plan_no, 
          @finishing_type, @control_plan_level, @cutting_length, @control_plan_date, @prefered_by, 
          @total_material_cost, @total_tool_cost, @total_subcontract_cost, @total_machine_cost, @total_consumable_cost, 
          @total_labour_cost, @std_prod_cost, @remarks,   @created_by, @created_at, @pfc_no);
          SELECT SCOPE_IDENTITY() AS id;
        `);
            return result.recordset[0].id;
        } catch (error) {
            throw new Error(`Error creating ComponentRouting record: ${error.message}`);
        }
    }

    // Update a component routing
    static async update(id, data, req) {
        try {
            const pool = await getConnection(req);
            console.log("data.total_subcontract_cost:", data.total_subcontract_cost)
            await pool.request()
                .input('id', sql.Int, id)
                .input('location_id', sql.Int, data.location_id)
                .input('routing_no', sql.Int, data.routing_no)
                .input('item_id', sql.Int, data.item_id)
                .input('document_date', sql.Date, data.document_date)
                .input('item_description', sql.NVarChar, data.item_description || null)
                .input('revision_level', sql.Int, data.revision_level || null)
                .input('drawing_no', sql.Int, data.drawing_no || null)
                .input('status', sql.NVarChar, data.status || null)
                .input('item_revision_level', sql.Int, data.item_revision_level || null)
                .input('last_modified_date', sql.Date, data.last_modified_date || null)
                .input('issue_no', sql.Int, data.issue_no || null)
                .input('issue_date', sql.Date, data.issue_date || null)
                .input('control_plan_no', sql.Int, data.control_plan_no || null)
                .input('finishing_type', sql.NVarChar, data.finishing_type || null)
                .input('control_plan_level', sql.Int, data.control_plan_level || null)
                .input('cutting_length', sql.Int, data.cutting_length || null)
                .input('control_plan_date', sql.Date, data.control_plan_date || null)
                .input('prefered_by', sql.Int, data.prefered_by || null)
                .input('total_material_cost', sql.Float, data.total_material_cost || null)
                .input('total_tool_cost', sql.Float, data.total_tool_cost || null)
                .input('total_subcontract_cost', sql.Float, data.total_subcontract_cost || null)
                .input('total_machine_cost', sql.Float, data.total_machine_cost || null)
                .input('total_consumable_cost', sql.Float, data.total_consumable_cost || null)
                .input('total_labour_cost', sql.Float, data.total_labour_cost || null)
                .input('std_prod_cost', sql.Float, data.std_prod_cost || null)
                .input('remarks', sql.Text, data.remarks || null)
                .input('is_active', sql.TinyInt, data.is_active)
                .input('updated_by', sql.Int, data.updated_by)
                .input('updated_at', sql.DateTime, new Date())
                .input('pfc_no', sql.NVarChar, data.pfc_no)

                .query(`
          UPDATE ${this.tablename} 
          SET location_id = @location_id, routing_no = @routing_no, item_id = @item_id, document_date = @document_date, 
          item_description = @item_description, revision_level = @revision_level, drawing_no = @drawing_no, status = @status, 
          item_revision_level = @item_revision_level, last_modified_date = @last_modified_date, issue_no = @issue_no, 
          issue_date = @issue_date, control_plan_no = @control_plan_no, finishing_type = @finishing_type, 
          control_plan_level = @control_plan_level, cutting_length = @cutting_length, control_plan_date = @control_plan_date, 
          prefered_by = @prefered_by, total_material_cost = @total_material_cost, total_tool_cost = @total_tool_cost, 
          total_subcontract_cost = @total_subcontract_cost, total_machine_cost = @total_machine_cost, 
          total_consumable_cost = @total_consumable_cost, total_labour_cost = @total_labour_cost, std_prod_cost = @std_prod_cost, 
          remarks = @remarks, is_active = @is_active, updated_by = @updated_by, updated_at = @updated_at, pfc_no = @pfc_no
          WHERE id = @id
        `);
        } catch (error) {
            throw new Error(`Error updating ComponentRouting record: ${error.message}`);
        }
    }

    // Delete a component routing by ID
    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            await pool.request()
                .input('id', sql.Int, id)
                .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
        } catch (error) {
            throw new Error(`Error deleting ComponentRouting record: ${error.message}`);
        }
    }

    static async getLastItem(req) {
        try {
            const pool = await getConnection(req); // Your database connection
            const result = await pool.request().query(`
                    SELECT TOP 1 * 
                    FROM ${this.tablename}
                    ORDER BY routing_no DESC
                    `);

            // let lastSpecNo = result.recordset[0]?.routing_no || 'CMRT000000';
            //  const lastNumber = parseInt(lastSpecNo.replace('CMRT', ''), 10);
            //const nextNumber = (lastNumber + 1).toString().padStart(6, '0');
            const lastNumber = result.recordset[0]?.routing_no || 0;
            const nextNumber = (lastNumber + 1).toString(); // Pad the number with leading zeros
            return `${nextNumber}`;
        } catch (error) {
            throw new Error(`Error fetching ComponentRouting by code: ${error.message}`);
        }
    }

     // Insert or update multiple Process_insertOrUpdateMultiple records for a Process
     static async Process_insertOrUpdateMultiple(routing_id, records, user_id, req) {
        try {
            const pool = await getConnection(req);
    
            for (const record of records) {
                console.log("Processing record:", record); // Logs each record being processed
    
                // Check if record exists(set operation process)
                const checkQuery = `SELECT id FROM ${this.tablename1} WHERE id = @id`;
                console.log("Check Query:", checkQuery);
                const checkResult = await pool.request()
                    .input('id', sql.Int, record.id)
                    .query(checkQuery);
    
                console.log("Check result for record ID:", record.id, checkResult.recordset);
    
                if (record.process_id != "") {
                    const requestAction = pool.request();
    
                    // Log all inputs
                    console.log("Input parameters for action:", {
                        id: checkResult.recordset[0]?.id || null,
                        routing_id,
                        process_id: record.process_id,
                        process_description: record.process_id,
                        sequence_no: record.sequence_no,
                        work_place: record.work_place,
                        work_center: record.work_center,
                        inventory_type: record.inventory_type,
                        item_id: record.item_id,
                        item_no: record.item_no,
                        item_name: record.item_name,
                        specification: record.specification,
                        drawing_no: record.drawing_no,
                        revision_no: record.revision_no,
                        inprocess_qc: record.inprocess_qc,
                        final_qc: record.final_qc,
                        serial_batch_creation: record.serial_batch_creation,
                        scrap_item_id: record.scrap_item_id,
                        scrap_item_no: record.scrap_item_no,
                        scrap_item_name: record.scrap_item_name,
                        scrap_item_uom: record.scrap_item_uom,
                        scrap_qty: record.scrap_qty,
                        setup_time: record.setup_time,
                        setup_time_measer: record.setup_time_measer,
                        cycle_time: record.cycle_time,
                        cycle_time_measer: record.cycle_time_measer,
                        lead_time: record.lead_time,
                        inspection_time: record.inspection_time,
                        inspection_time_measer: record.inspection_time_measer,
                        qty_per_hr: record.qty_per_hr,
                        mc_expense_acct: record.mc_expense_acct,
                        tool_expense_acct: record.tool_expense_acct,
                        labour_expense_acct: record.labour_expense_acct,
                        conversion_cost: record.conversion_cost,
                        subcontract_cost: record.subcontract_cost,
                        consumable_cost: record.consumable_cost,
                        labour_cost: record.labour_cost,
                        tool_cost: record.tool_cost,
                        unit_cost: record.unit_cost,
                        remarks: record.remarks,
                        material_cost: record.material_cost,
                        vendor_id: record.vendor_id,
                        vendor_code: record.vendor_code,
                        vendor_name: record.vendor_name,
                        created_by: user_id,
                        created_at:  new Date(),
                        updated_by: user_id,
                        updated_at:  new Date()
                    });
    
                    requestAction
                    .input('id', sql.Int, record.id || null)
                   
                    .input('routing_id', sql.Int, routing_id)
                    .input('process_id', sql.Int, record.process_id)
                    .input('process_description', sql.NVarChar, record.process_description || null)
                    .input('sequence_no', sql.Int, record.sequence_no || null)
                    .input('work_place', sql.NVarChar, record.work_place || null)
                    .input('work_center', sql.NVarChar, record.work_center || null)
                    .input('inventory_type', sql.Bit, record.inventory_type || null)
                    .input('item_id', sql.Int, record.item_id || null)
                    .input('item_no', sql.NVarChar, record.item_no || null)
                    .input('item_name', sql.NVarChar, record.item_name || null)
                    .input('specification', sql.NVarChar, record.specification || null)
                    .input('drawing_no', sql.NVarChar, record.drawing_no || null)
                    .input('revision_no', sql.NVarChar, record.revision_no || null)
                    .input('inprocess_qc', sql.Bit, record.inprocess_qc || null)
                    .input('final_qc', sql.Bit, record.final_qc || null)
                    .input('serial_batch_creation', sql.Bit, record.serial_batch_creation || null)
                    .input('scrap_item_id', sql.Int, record.scrap_item_id || null)
                    .input('scrap_item_no', sql.NVarChar, record.scrap_item_no || null)
                    .input('scrap_item_name', sql.NVarChar, record.scrap_item_name || null)
                    .input('scrap_item_uom', sql.NVarChar, record.scrap_item_uom || null)
                    .input('scrap_qty', sql.Int, record.scrap_qty || null)
                    .input('setup_time', sql.NVarChar, record.setup_time || null)
                    .input('setup_time_measer', sql.NVarChar, record.setup_time_measer || null)
                    .input('cycle_time', sql.NVarChar, record.cycle_time || null)
                    .input('cycle_time_measer', sql.NVarChar, record.cycle_time_measer || null)
                    .input('lead_time', sql.NVarChar, record.lead_time || null)
                    .input('inspection_time', sql.NVarChar, record.inspection_time || null)
                    .input('inspection_time_measer', sql.NVarChar, record.inspection_time_measer || null)
                    .input('qty_per_hr', sql.Float, record.qty_per_hr || null)
                    .input('mc_expense_acct', sql.NVarChar, record.mc_expense_acct || null)
                    .input('tool_expense_acct', sql.NVarChar, record.tool_expense_acct || null)
                    .input('labour_expense_acct', sql.NVarChar, record.labour_expense_acct || null)
                    .input('conversion_cost', sql.Float, record.conversion_cost || null)
                    .input('subcontract_cost', sql.Float, record.subcontract_cost || null)
                    .input('consumable_cost', sql.Float, record.consumable_cost || null)
                    .input('labour_cost', sql.Float, record.labour_cost || null)
                    .input('tool_cost', sql.Float, record.tool_cost || null)
                    .input('unit_cost', sql.Float, record.unit_cost || null)
                    .input('remarks', sql.Text, record.remarks || null)
                    .input('material_cost', sql.Float, record.material_cost || null)
                    .input('vendor_id', sql.Int, record.vendor_id || null)
                    .input('vendor_code', sql.NVarChar, record.vendor_code || null)
                    .input('vendor_name', sql.NVarChar, record.vendor_name || null)
                    
                    .input('updated_by', sql.Int, record.updated_by || null)
                    .input('updated_at', sql.DateTime, record.updated_at || null)
                    
    
                    if (checkResult.recordset.length > 0) {
                        const updateQuery = `
                           UPDATE ${this.tablename1}
                            SET routing_id = @routing_id,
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
                                
                                updated_by = @updated_by,
                                updated_at = @updated_at
                            WHERE id = @id;

                        `;
                        console.log("Update Query:", updateQuery);
                        await requestAction.query(updateQuery);
    
                        console.log("Record updated successfully:", checkResult.recordset[0]?.id);
                    } else {
                        const insertQuery = `
                           INSERT INTO ${this.tablename1} (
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
                                    created_by,
                                    created_at
                                )
                                VALUES (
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
                                    @created_by,
                                    @created_at
                                );

                        `;
                        console.log("Insert Query:", insertQuery);
                        requestAction
                            .input('created_by', sql.Int, user_id)
                            .input('created_at', sql.DateTime, new Date());
                        await requestAction.query(insertQuery);
    
                        console.log("Record inserted successfully for item ID:", record.process_id);
                    }
                }
            }
    
            console.log("Transaction committed successfully for Process ID:", routing_id);
            return true;
        } catch (error) {
            console.error("Error during insertOrUpdateMultiple:", error.message);
            throw new Error(`Error inserting or updating multiple Process records: ${error.message}`);
        }
    }
    //// Insert or update multiple BOM_insertOrUpdateMultiple records for a BOM
    static async BOM_insertOrUpdateMultiple(routing_id, records, user_id, req) {

        

        try {
            const pool = await getConnection(req);
           
    
            for (const record of records) {
                console.log("Processing record:", record); // Logs each record being processed
    
                // Check if record exists(set operation process)
                const checkQuery = `SELECT id FROM ${this.tablename2} WHERE bom_id = @bom_id`;
                console.log("Check Query:", checkQuery);
                const checkResult = await pool.request()
                    .input('bom_id', sql.Int, record.base_line_id)
                    .query(checkQuery);
    
                console.log("Check result for record ID:", record.id, checkResult.recordset);
    
                if (record.bom_id != null && record.bom_id !== "") {
                    const requestAction = pool.request();
    
                    // Log all inputs
                    console.log("Input parameters for action:", {
                        id: checkResult.recordset[0]?.id || null,
                        routing_id,
                        process_id: record.process_id || null,
                        bom_id: record.base_line_id || null,
                        quantity: record.quantity || null,
                        last_purchase_price: record.last_purchase_price || null,
                        remarks: record.remarks || null,
                        unit_cost: record.unit_cost || null,
                        total_cost: record.total_cost || null,
                        created_by: user_id,
                        created_at: new Date(),
                        updated_by: user_id,
                        updated_at: new Date()
                        
                    });
    
                    requestAction
                    .input('id', sql.Int, record.id || null)
                    .input('routing_id', sql.Int, routing_id)
                    .input('process_id', sql.Int, record.process_id || null)
                    .input('bom_id', sql.Int, record.base_line_id)
                    .input('quantity', sql.Int, record.quantity || null)
                    .input('last_purchase_price', sql.Float, record.last_purchase_price || null)
                    .input('remarks', sql.Text, record.remarks || null)
                    .input('unit_cost', sql.Float, record.unit_cost || null)
                    .input('total_cost', sql.Float, record.total_cost || null)
                    
                    .input('updated_by', sql.Int, record.updated_by || null)
                    .input('updated_at', sql.DateTime, record.updated_at || null)

                    
    
                    if (checkResult.recordset.length > 0) {
                        const updateQuery = `
                  UPDATE ${this.tablename2}
                    SET routing_id = @routing_id,
                        process_id = @process_id,
                        bom_id = @bom_id,
                        quantity = @quantity,
                        last_purchase_price = @last_purchase_price,
                        remarks = @remarks,
                        unit_cost = @unit_cost,
                        total_cost = @total_cost,
                        updated_by = @updated_by,
                        updated_at = @updated_at
                    WHERE id = @id;


                        `;
                        console.log("Update Query:", updateQuery);
                        await requestAction.query(updateQuery);
    
                        console.log("Record updated successfully:", checkResult.recordset[0]?.id);
                    } else {
                        const insertQuery = `
                           INSERT INTO ${this.tablename2} (
                                routing_id,
                                process_id,
                                bom_id,
                                quantity,
                                last_purchase_price,
                                remarks,
                                unit_cost,
                                total_cost,
                                created_by,
                                created_at
                            ) VALUES (
                                @routing_id,
                                @process_id,
                                @bom_id,
                                @quantity,
                                @last_purchase_price,
                                @remarks,
                                @unit_cost,
                                @total_cost,
                                @created_by,
                                @created_at
                            );


                        `;
                        console.log("Insert Query:", insertQuery);
                        requestAction
                            .input('created_by', sql.Int, user_id)
                            .input('created_at', sql.DateTime, new Date());
                        await requestAction.query(insertQuery);
    
                        console.log("Record inserted successfully for BOM ID:", record.bom_id);
                    }
                }
                
            }
    
            console.log("Transaction committed successfully for Process ID:", routing_id);
            return true;
        } catch (error) {
            console.error("Error during insertOrUpdateMultiple:", error.message);
            throw new Error(`Error inserting or updating multiple Process records: ${error.message}`);
        }
    }

     //// Insert or update multiple Machine_insertOrUpdateMultiple records for a BOM
     static async Machine_insertOrUpdateMultiple(routing_id, records, user_id, req) {

        

        try {
            const pool = await getConnection(req);
           
    
            for (const record of records) {
                console.log("Processing record:", record); // Logs each record being processed
    
                // Check if record exists(set operation process)
                const checkQuery = `SELECT id FROM ${this.tablename3} WHERE machine_id = @machine_id`;
                console.log("Check Query:", checkQuery);
                const checkResult = await pool.request()
                    .input('machine_id', sql.Int, record.machine_id)
                    .query(checkQuery);
    
                console.log("Check result for record ID:", record.id, checkResult.recordset);
    
                if (record.machine_id != null && record.machine_id !== "") {
                    const requestAction = pool.request();
    
                    // Log all inputs
                    console.log("Input parameters for action:", {
                        id: checkResult.recordset[0]?.id || null,
                        routing_id,
                        process_id: record.process_id || null,
                        machine_id: record.machine_id || null, // updated from bom_id
                        qty: record.qty || null,
                        setup_time_min_qty: record.setup_time_min_qty || null,
                        setup_time_measr_min_qty: record.setup_time_measr_min_qty || null,
                        setup_time: record.setup_time || null,
                        setup_time_measr: record.setup_time_measr || null,
                        alt_setup_time: record.alt_setup_time || null,
                        alt_setup_time_measr: record.alt_setup_time_measr || null,
                        setup_time2: record.setup_time2 || null,
                        setup_time2_measr: record.setup_time2_measr || null,
                        setup_time3: record.setup_time3 || null,
                        setup_time3_measr: record.setup_time3_measr || null,
                        machine_process_time: record.machine_process_time || null,
                        machine_process_time_measr: record.machine_process_time_measr || null,
                        handling_time: record.handling_time || null,
                        handling_time_measr: record.handling_time_measr || null,
                        qty_per_hr: record.qty_per_hr || null,
                        mc_hr_rate: record.mc_hr_rate || null,
                        activity_cost: record.activity_cost || null,
                        labour_qty: record.labour_qty || null,
                        labour_type: record.labour_type || null,
                        labour_rate_per_hour: record.labour_rate_per_hour || null,
                        activity_labour_cost: record.activity_labour_cost || null,
                        consumable_cost: record.consumable_cost || null,
                        total: record.total || null,
                        created_by: user_id,
                        created_at: new Date(),
                        updated_by: user_id,
                        updated_at: new Date()

                        
                    });
    
                    requestAction
                    .input('id', sql.Int, record.id || null)
                    .input('routing_id', sql.Int, routing_id)
                    .input('process_id', sql.Int, record.process_id || null)
                    .input('machine_id', sql.Int, record.machine_id || null)
                    .input('qty', sql.Float, record.qty || null)
                    .input('setup_time_min_qty', sql.Float, record.setup_time_min_qty || null)
                    .input('setup_time_measr_min_qty', sql.Float, record.setup_time_measr_min_qty || null)
                    .input('setup_time', sql.Float, record.setup_time || null)
                    .input('setup_time_measr', sql.Float, record.setup_time_measr || null)
                    .input('alt_setup_time', sql.Float, record.alt_setup_time || null)
                    .input('alt_setup_time_measr', sql.Float, record.alt_setup_time_measr || null)
                    .input('setup_time2', sql.Float, record.setup_time2 || null)
                    .input('setup_time2_measr', sql.Float, record.setup_time2_measr || null)
                    .input('setup_time3', sql.Float, record.setup_time3 || null)
                    .input('setup_time3_measr', sql.Float, record.setup_time3_measr || null)
                    .input('machine_process_time', sql.Float, record.machine_process_time || null)
                    .input('machine_process_time_measr', sql.Float, record.machine_process_time_measr || null)
                    .input('handling_time', sql.Float, record.handling_time || null)
                    .input('handling_time_measr', sql.Float, record.handling_time_measr || null)
                    .input('qty_per_hr', sql.Float, record.qty_per_hr || null)
                    .input('mc_hr_rate', sql.Float, record.mc_hr_rate || null)
                    .input('activity_cost', sql.Float, record.activity_cost || null)
                    .input('labour_qty', sql.Float, record.labour_qty || null)
                    .input('labour_type', sql.Int, record.labour_type || null)
                    .input('labour_rate_per_hour', sql.Float, record.labour_rate_per_hour || null)
                    .input('activity_labour_cost', sql.Float, record.activity_labour_cost || null)
                    .input('consumable_cost', sql.Float, record.consumable_cost || null)
                    .input('total', sql.Float, record.total || null)
                    
                    .input('updated_by', sql.Int, user_id)
                    .input('updated_at', sql.DateTime, new Date())


                    
    
                    if (checkResult.recordset.length > 0) {
                        const updateQuery = `
                  UPDATE ${this.tablename3}
                    SET 
                        routing_id = @routing_id,
                        process_id = @process_id,
                        machine_id = @machine_id,
                        qty = @qty,
                        setup_time_min_qty = @setup_time_min_qty,
                        setup_time_measr_min_qty = @setup_time_measr_min_qty,
                        setup_time = @setup_time,
                        setup_time_measr = @setup_time_measr,
                        alt_setup_time = @alt_setup_time,
                        alt_setup_time_measr = @alt_setup_time_measr,
                        setup_time2 = @setup_time2,
                        setup_time2_measr = @setup_time2_measr,
                        setup_time3 = @setup_time3,
                        setup_time3_measr = @setup_time3_measr,
                        machine_process_time = @machine_process_time,
                        machine_process_time_measr = @machine_process_time_measr,
                        handling_time = @handling_time,
                        handling_time_measr = @handling_time_measr,
                        qty_per_hr = @qty_per_hr,
                        mc_hr_rate = @mc_hr_rate,
                        activity_cost = @activity_cost,
                        labour_qty = @labour_qty,
                        labour_type = @labour_type,
                        labour_rate_per_hour = @labour_rate_per_hour,
                        activity_labour_cost = @activity_labour_cost,
                        consumable_cost = @consumable_cost,
                        total = @total,
                        updated_by = @updated_by,
                        updated_at = @updated_at 
                        WHERE id = @id;



                        `;
                        console.log("Update Query:", updateQuery);
                        await requestAction.query(updateQuery);
    
                        console.log("Record updated successfully:", checkResult.recordset[0]?.id);
                    } else {
                        const insertQuery = `
                           INSERT INTO ${this.tablename3} (
                                routing_id,
                                process_id,
                                machine_id,
                                qty,
                                setup_time_min_qty,
                                setup_time_measr_min_qty,
                                setup_time,
                                setup_time_measr,
                                alt_setup_time,
                                alt_setup_time_measr,
                                setup_time2,
                                setup_time2_measr,
                                setup_time3,
                                setup_time3_measr,
                                machine_process_time,
                                machine_process_time_measr,
                                handling_time,
                                handling_time_measr,
                                qty_per_hr,
                                mc_hr_rate,
                                activity_cost,
                                labour_qty,
                                labour_type,
                                labour_rate_per_hour,
                                activity_labour_cost,
                                consumable_cost,
                                total,
                                created_by,
                                created_at
                            ) VALUES (
                                @routing_id,
                                @process_id,
                                @machine_id,
                                @qty,
                                @setup_time_min_qty,
                                @setup_time_measr_min_qty,
                                @setup_time,
                                @setup_time_measr,
                                @alt_setup_time,
                                @alt_setup_time_measr,
                                @setup_time2,
                                @setup_time2_measr,
                                @setup_time3,
                                @setup_time3_measr,
                                @machine_process_time,
                                @machine_process_time_measr,
                                @handling_time,
                                @handling_time_measr,
                                @qty_per_hr,
                                @mc_hr_rate,
                                @activity_cost,
                                @labour_qty,
                                @labour_type,
                                @labour_rate_per_hour,
                                @activity_labour_cost,
                                @consumable_cost,
                                @total,
                                @created_by,
                                @created_at
                            );



                        `;
                        console.log("Insert Query:", insertQuery);
                        requestAction
                            .input('created_by', sql.Int, user_id)
                            .input('created_at', sql.DateTime, new Date());
                        await requestAction.query(insertQuery);
    
                        console.log("Record inserted successfully for BOM ID:", record.bom_id);
                    }
                }
                
            }
    
            console.log("Transaction committed successfully for Process ID:", routing_id);
            return true;
        } catch (error) {
            console.error("Error during insertOrUpdateMultiple:", error.message);
            throw new Error(`Error inserting or updating multiple Process records: ${error.message}`);
        }
    }

     //// Insert or update multiple Tools_insertOrUpdateMultiple records for a BOM
     static async Tools_insertOrUpdateMultiple(routing_id, records, user_id, req) {

        

        try {
            const pool = await getConnection(req);
           
    
            for (const record of records) {
                console.log("Processing record:", record); // Logs each record being processed
    
                // Check if record exists(set operation process)
                const checkQuery = `SELECT id FROM ${this.tablename4} WHERE machine_id = @machine_id`;
                console.log("Check Query:", checkQuery);
                const checkResult = await pool.request()
                    .input('machine_id', sql.Int, record.machine_id)
                    .query(checkQuery);
    
                console.log("Check result for record ID:", record.id, checkResult.recordset);
    
                if (record.machine_id != null && record.machine_id !== "") {
                    const requestAction = pool.request();
    
                    // Log all inputs
                    console.log("Input parameters for action:", {
                        id: checkResult.recordset[0]?.id || null,
                        routing_id,
                        process_id: record.process_id || null,
                        machine_id: record.machine_id || null,
                        machine_no: record.machine_no || null,
                        description: record.description || null,
                        total_life: record.total_life || null,
                        tool_cost: record.tool_cost || null,
                        std_strokes_qty: record.std_strokes_qty || null,
                        no_of_tools: record.no_of_tools || null,
                        activity_cost: record.activity_cost || null,
                        created_by: user_id,
                        created_at: new Date(),
                        updated_by: user_id,
                        updated_at: new Date()
                        
                    });
    
                    requestAction
                    .input('id', sql.Int, record.id || null)
                    .input('routing_id', sql.Int, routing_id)
                    .input('process_id', sql.Int, record.process_id || null)
                    .input('machine_id', sql.Int, record.machine_id || null)
                    .input('machine_no', sql.NVarChar, record.machine_no || null)
                    .input('description', sql.NVarChar, record.description || null)
                    .input('total_life', sql.Int, record.total_life || null)
                    .input('tool_cost', sql.Float, record.tool_cost || null)
                    .input('std_strokes_qty', sql.Int, record.std_strokes_qty || null)
                    .input('no_of_tools', sql.Int, record.no_of_tools || null)
                    .input('activity_cost', sql.Float, record.activity_cost || null)
                    
                    .input('updated_by', sql.Int, user_id)
                    .input('updated_at', sql.DateTime, new Date())


                    
    
                    if (checkResult.recordset.length > 0) {
                        const updateQuery = `
                 UPDATE ${this.tablename4}
                    SET 
                        routing_id = @routing_id,
                        process_id = @process_id,
                        machine_id = @machine_id,
                        machine_no = @machine_no,
                        description = @description,
                        total_life = @total_life,
                        tool_cost = @tool_cost,
                        std_strokes_qty = @std_strokes_qty,
                        no_of_tools = @no_of_tools,
                        activity_cost = @activity_cost,
                        updated_by = @updated_by,
                        updated_at = @updated_at
                    WHERE id = @id;



                        `;
                        console.log("Update Query:", updateQuery);
                        await requestAction.query(updateQuery);
    
                        console.log("Record updated successfully:", checkResult.recordset[0]?.id);
                    } else {
                        const insertQuery = `
                          INSERT INTO ${this.tablename4} (
                                        routing_id,
                                        process_id,
                                        machine_id,
                                        machine_no,
                                        description,
                                        total_life,
                                        tool_cost,
                                        std_strokes_qty,
                                        no_of_tools,
                                        activity_cost,
                                        created_by,
                                        created_at
                                    ) VALUES (
                                        @routing_id,
                                        @process_id,
                                        @machine_id,
                                        @machine_no,
                                        @description,
                                        @total_life,
                                        @tool_cost,
                                        @std_strokes_qty,
                                        @no_of_tools,
                                        @activity_cost,
                                        @created_by,
                                        @created_at
                                    );



                        `;
                        console.log("Insert Query:", insertQuery);
                        requestAction
                            .input('created_by', sql.Int, user_id)
                            .input('created_at', sql.DateTime, new Date());
                        await requestAction.query(insertQuery);
    
                        console.log("Record inserted successfully for Tools ID:", record.machine_id);
                    }
                }
                
            }
    
            console.log("Transaction committed successfully for Process ID:", routing_id);
            return true;
        } catch (error) {
            console.error("Error during insertOrUpdateMultiple:", error.message);
            throw new Error(`Error inserting or updating multiple Process records: ${error.message}`);
        }
    }
}

module.exports = ComponentRouting;
