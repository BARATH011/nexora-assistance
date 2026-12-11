const sql = require('mssql');
const getConnection = require('../server'); // Assuming this file provides the database connection

class ProductionIndentItem {
    static tablename = 'production_indent_items'
    // Function to create a new production indent item
    static async create(data, req) {
        try {
            const pool = await getConnection(req);
    
            const result = await pool.request()
            .input('indent_id', sql.Int, data.indent_id || null)
            .input('wo_id', sql.Int, data.wo_id || null)
            .input('wo_no', sql.NVarChar(50), data.wo_no || null)
            .input('wo_line_id', sql.Int, data.wo_line_id || null)
            .input('item_no', sql.NVarChar(50), data.item_no || null)
            .input('item_name', sql.NVarChar(sql.MAX), data.item_name || null)
            .input('uom_code', sql.NVarChar(50), data.uom_code || null)
            .input('process_id', sql.Int, data.process_id || null)
            .input('process_name', sql.NVarChar(100), data.process_name || null)
            .input('sequence_no', sql.NVarChar(sql.MAX), data.sequence_no || null)
            .input('sp_oper_code', sql.NVarChar(sql.MAX), data.sp_oper_code || null)
            .input('sp_oper_name', sql.NVarChar(sql.MAX), data.sp_oper_name || null)
            .input('sp_sequence', sql.Int, data.sp_sequence || null)
            .input('prefered_vendor_code', sql.NVarChar(sql.MAX), data.prefered_vendor_code || null)
            .input('vendor_name', sql.NVarChar(sql.MAX), data.vendor_name || null)
            .input('part_no', sql.NVarChar(sql.MAX), data.part_no || null)
            .input('io_no', sql.NVarChar(sql.MAX), data.io_no || null)
            .input('item_spec', sql.NVarChar(sql.MAX), data.item_spec || null)
            .input('part_description', sql.NVarChar(sql.MAX), data.part_description || null)
            .input('size', sql.Int, data.size || null)
            .input('drawing_no', sql.NVarChar(sql.MAX), data.drawing_no || null)
            .input('color', sql.NVarChar(sql.MAX), data.color || null)
            .input('tag_no', sql.NVarChar(sql.MAX), data.tag_no || null)
            .input('combo', sql.NVarChar(sql.MAX), data.combo || null)
            .input('sheet_no', sql.NVarChar(sql.MAX), data.sheet_no || null)
            .input('yarn_fabric_color', sql.NVarChar(sql.MAX), data.yarn_fabric_color || null)
            .input('width', sql.Float, data.width || null)
            .input('thickness', sql.Float, data.thickness || null)
            .input('warehouse_code', sql.NVarChar(sql.MAX), data.warehouse_code || null)
            .input('issue_warehouse', sql.Int, data.issue_warehouse || null)
            .input('in_stock', sql.Float, data.in_stock || null)
            .input('stock_issue_warehouse', sql.Int, data.stock_issue_warehouse || null)
            .input('stores_sub_cont_stock', sql.Int, data.stores_sub_cont_stock || null)
            .input('bom_warehouse_stock', sql.Float, data.bom_warehouse_stock || null)
            .input('production_stock', sql.Float, data.production_stock || null)
            .input('qc_stock', sql.Float, data.qc_stock || null)
            .input('qty_in_nos', sql.Float, data.qty_in_nos || null)
            .input('base_qty', sql.Float, data.base_qty || null)
            .input('required_qty', sql.Float, data.required_qty || null)
            .input('indent_qty', sql.Float, data.indent_qty || null)
            .input('required_date', sql.Date, data.required_date || null)
            .input('project_id', sql.Int, data.project_id || null)
            .input('project_name', sql.NVarChar(sql.MAX), data.project_name || null)
            .input('dim1_code', sql.NVarChar(sql.MAX), data.dim1_code || null)
            .input('dim1_name', sql.NVarChar(sql.MAX), data.dim1_name || null)
            .input('width1', sql.Float, data.width1 || null)
            .input('dim2_code', sql.NVarChar(sql.MAX), data.dim2_code || null)
            .input('dim2_name', sql.NVarChar(sql.MAX), data.dim2_name || null)
            .input('dim3_code', sql.NVarChar(sql.MAX), data.dim3_code || null)
            .input('height', sql.Float, data.height || null)
            .input('dim3_name', sql.NVarChar(sql.MAX), data.dim3_name || null)
            .input('dim4_code', sql.NVarChar(sql.MAX), data.dim4_code || null)
            .input('dim4_name', sql.NVarChar(sql.MAX), data.dim4_name || null)
            .input('height1', sql.Float, data.height1 || null)
            .input('dim5_code', sql.NVarChar(sql.MAX), data.dim5_code || null)
            .input('dim5_name', sql.NVarChar(sql.MAX), data.dim5_name || null)
            .input('dia', sql.Float, data.dia || null)
            .input('allocated_qty', sql.Float, data.allocated_qty || null)
            .input('procurement_qty', sql.Float, data.procurement_qty || null)
            .input('issue_qty', sql.Float, data.issue_qty || null)
            .input('purchase_indent_qty', sql.Float, data.purchase_indent_qty || null)
            .input('return_ind_qty', sql.Float, data.return_ind_qty || null)
            .input('return_qty', sql.Float, data.return_qty || null)
            .input('cancel', sql.Float, data.cancel || null)
            .input('open_issue_qty', sql.Float, data.open_issue_qty || null)
            .input('remarks', sql.NVarChar(sql.MAX), data.remarks || null)
            .input('created_by', sql.Int, data.created_by || null)
            .input('created_at', sql.DateTime, new Date())
            .input('updated_by', sql.Int, data.updated_by || null)
            .input('updated_at', sql.DateTime, data.updated_at || null)
            
                .query(`
                    INSERT INTO ${this.tablename} (
                        indent_id, wo_id, wo_no, wo_line_id, item_no, item_name, uom_code,
                        process_id, process_name, sequence_no, sp_oper_code, sp_oper_name, sp_sequence,
                        prefered_vendor_code, vendor_name, part_no, io_no, item_spec, part_description,
                        size, drawing_no, color, tag_no, combo, sheet_no, yarn_fabric_color, width,
                        thickness, warehouse_code, issue_warehouse, in_stock, stock_issue_warehouse,
                        stores_sub_cont_stock, bom_warehouse_stock, production_stock, qc_stock,
                        qty_in_nos, base_qty, required_qty, indent_qty, required_date, project_id,
                        project_name, dim1_code, dim1_name, width1, dim2_code, dim2_name, dim3_code,
                        height, dim3_name, dim4_code, dim4_name, height1, dim5_code, dim5_name, dia,
                        allocated_qty, procurement_qty, issue_qty, purchase_indent_qty, return_ind_qty,
                        return_qty, cancel, open_issue_qty, remarks, created_by, created_at,
                        updated_by, updated_at
                    ) VALUES (
                        @indent_id, @wo_id, @wo_no, @wo_line_id, @item_no, @item_name, @uom_code,
                        @process_id, @process_name, @sequence_no, @sp_oper_code, @sp_oper_name, @sp_sequence,
                        @prefered_vendor_code, @vendor_name, @part_no, @io_no, @item_spec, @part_description,
                        @size, @drawing_no, @color, @tag_no, @combo, @sheet_no, @yarn_fabric_color, @width,
                        @thickness, @warehouse_code, @issue_warehouse, @in_stock, @stock_issue_warehouse,
                        @stores_sub_cont_stock, @bom_warehouse_stock, @production_stock, @qc_stock,
                        @qty_in_nos, @base_qty, @required_qty, @indent_qty, @required_date, @project_id,
                        @project_name, @dim1_code, @dim1_name, @width1, @dim2_code, @dim2_name, @dim3_code,
                        @height, @dim3_name, @dim4_code, @dim4_name, @height1, @dim5_code, @dim5_name, @dia,
                        @allocated_qty, @procurement_qty, @issue_qty, @purchase_indent_qty, @return_ind_qty,
                        @return_qty, @cancel, @open_issue_qty, @remarks, @created_by, @created_at,
                        @updated_by, @updated_at
                    )
                `);
    
            return result;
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

    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`
        SELECT A.indent_id AS IndentID,A.created_at AS IndentDate,A.item_no AS ProductCode,A.item_name AS ProductName,
A.process_id AS OperationID,A.process_name AS OperationName,
A.item_id as ItemID,C.item_code AS ItemCode,C.name AS ItemName,

ISNULL(A.base_qty,0) AS BaseQty,ISNULL(A.indent_qty,0) AS IndentQty,ISNULL(A.issue_qty,0) AS IssueQty,
(isnull(A.indent_qty,0)-isnull(A.issue_qty,0)) BalanceQty
FROM production_indent_items AS A 
LEFT JOIN production_indent AS B ON A.indent_id=B.id 
LEFT JOIN items AS C ON C.id=A.item_id
where B.status='open'
AND  (isnull(A.indent_qty,0)-isnull(A.issue_qty,0)) >0
       
      `);
      
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching Production Indent records: ${error.message}`);
        }
    }

    static async getPIndentDetails(id, wo_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
              .input('id', id)
              .input('wo_id', sql.Int, parseInt(wo_id))

              .execute('GetIndent_details'); // execute stored procedure
            return result.recordset;
          } catch (error) {
            throw new Error(`Error fetching ProductionIndent: ${error.message}`);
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
                    LEFT JOIN bom AS B ON A.bom_id = B.id
                    LEFT JOIN items AS C ON A.item_id = C.id
                    LEFT JOIN uom_groups AS D ON C.uom_group_id = D.id
                    WHERE A.id IN (${ids.join(',')})
                `);
    
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching BillMaterialItem records: ${error.message}`);
        }
    }
        //getItemDetails

        static async getItemDetails(ids, req) {
            try {
                const pool = await getConnection(req);
        
                const result = await pool.request()
                    .query(`
                         SELECT A.*, 

                           A.id AS base_line_id, 
                          
                           C.name AS description, 
                           D.name AS uom_group_id 
                    FROM ${this.tablename} AS A
                   
                    LEFT JOIN items AS C ON A.item_id = C.id
                    LEFT JOIN uom_groups AS D ON C.uom_group_id = D.id
                    `);
                   
        
                return result.recordset;
            } catch (error) {
                console.error("SQL error:", error);
                throw new Error(`Error fetching WorkOrderItem records: ${error.message}`);
            }
        }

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


    static async getByIndentId(indentId, req) {
        try {
            const pool = await getConnection(req);
            const request = pool.request();
            request.input('indentId', sql.Int, indentId);

            const result = await request.query(`SELECT A.*, C.item_no AS wo_item, D.code as preferedvendor_code,  CONCAT(E.warehouse_code, ' - ', E.warehouse_name) as warehouse_name FROM ${this.tablename} AS A 
                LEFT JOIN work_orders AS B ON A.wo_id = B.id  
                LEFT JOIN items as C on C.id=B.item_id
                LEFT JOIN businesspartners as D on D.id=A.prefered_vendor_code
                LEFT JOIN warehouses as E on E.id=A.warehouse_code
                    WHERE A.indent_id = @indentId;
                `);
            return result.recordset; // Return all records found with the matching indent_id

        } catch (error) {
            throw new Error(`Failed to retrieve records: ${error.message}`);
        }
    }



static async insertOrUpdateMultiple(indent_id, records, user_id, req) {
    const pool = await getConnection(req);
    const transaction = new sql.Transaction(pool);
    
    try {
        console.log("Starting transaction for indent_id:", indent_id);
        await transaction.begin();

        for (const item of records) {
            console.log("Processing item:", item.item_no);
            
            // Generate default values for required fields if not provided
            const id = item.id || 0;
            const currentDate = new Date();

            // Convert all numeric fields properly
            const base_qty = parseFloat(item.base_qty) || 0;
            const indent_qty = parseFloat(item.indent_qty) || 0;
            const required_qty = parseFloat(item.required_qty1) || 0;
            const in_stock = parseFloat(item.in_stock) || 0;

            try {
                const result =  await transaction.request()
                    .input('id', sql.Int, id)
                    .input('indent_id', sql.Int, indent_id)
                    .input('wo_id', sql.Int, parseInt(item.wo_id) || 0)
                    .input('wo_no', sql.NVarChar(50), item.wo_no?.toString() || '')
                    .input('wo_line_id', sql.Int, parseInt(item.wo_line_id) || 0)
                    .input('item_id', sql.Int, parseInt(item.item_id) || 0)
                    .input('item_no', sql.NVarChar(50), item.item_no || '')
                    .input('item_name', sql.NVarChar(sql.MAX), item.item_name || '')
                    .input('uom_code', sql.NVarChar(50), item?.uom_code?.toString() || '')
                    .input('process_id', sql.Int, parseInt(item.process_id) || 0)
                    .input('process_name', sql.NVarChar(100), item.process_name || '') // Changed to NVARCHAR
                    .input('sequence_no', sql.NVarChar(50), item.sequence_no || '')
                    .input('sp_oper_code', sql.NVarChar(50), item.sp_oper_code || '')
                    .input('sp_oper_name', sql.NVarChar(sql.MAX), item.sp_oper_name || '')
                    .input('sp_sequence', sql.Int, parseInt(item.sp_sequence) || 0)
                    .input('prefered_vendor_code', sql.NVarChar(50), item.prefered_vendor_code.toString() || '')
                    .input('vendor_name', sql.NVarChar(sql.MAX), item.vendor_name || '')
                    .input('part_no', sql.NVarChar(50), item.part_no || '')
                    .input('io_no', sql.NVarChar(50), item.io_no || '')
                    .input('item_spec', sql.NVarChar(sql.MAX), item.item_spec || '')
                    .input('part_description', sql.NVarChar(sql.MAX), item.part_description || '')
                    .input('size', sql.NVarChar(50), item.size || '')
                    .input('drawing_no', sql.NVarChar(50), item.drawing_no || '')
                    .input('color', sql.NVarChar(50), item.color || '')
                    .input('tag_no', sql.NVarChar(50), item.tag_no || '')
                    .input('combo', sql.NVarChar(50), item.combo || '')
                    .input('sheet_no', sql.NVarChar(50), item.sheet_no || '')
                    .input('yarn_fabric_color', sql.NVarChar(50), item.yarn_fabric_color || '')
                    .input('width', sql.Float, (item.width) || 0)
                    .input('thickness', sql.Float, (item.thickness) || 0)
                    .input('warehouse_code', sql.NVarChar(50), item.warehouse_code.toString() || '')
                    .input('issue_warehouse', sql.Int, item.issue_warehouse || '')
                    .input('in_stock', sql.Float, in_stock)
                    .input('stock_issue_warehouse', sql.Int, (item.stock_issue_warehouse) || 0)
                    .input('stores_sub_cont_stock', sql.Int, (item.stores_sub_cont_stock) || 0)
                    .input('bom_warehouse_stock', sql.Float, (item.bom_warehouse_stock) || 0)
                    .input('production_stock', sql.Float, (item.production_stock) || 0)
                    .input('qc_stock', sql.Float, (item.qc_stock) || 0)
                    .input('qty_in_nos', sql.Float, (item.qty_in_nos) || 0)
                    .input('base_qty', sql.Float, (base_qty))
                    .input('required_qty', sql.Float, (required_qty))
                    .input('indent_qty', sql.Float, (indent_qty))
                    .input('required_date', sql.Date, item.required_date || currentDate)
                    .input('project_id', sql.Int, parseInt(item.project_id) || 0)
                    .input('project_name', sql.NVarChar(100), item.project_name || '')
                    .input('dim1_code', sql.NVarChar(50), item.dim1_code || '')
                    .input('dim1_name', sql.NVarChar(100), item.dim1_name || '')
                    .input('width1', sql.Float, (item.width1) || 0)
                    .input('dim2_code', sql.NVarChar(50), item.dim2_code || '')
                    .input('dim2_name', sql.NVarChar(100), item.dim2_name || '')
                    .input('dim3_code', sql.NVarChar(50), item.dim3_code || '')
                    .input('height', sql.Float, (item.height) || 0)
                    .input('dim3_name', sql.NVarChar(100), item.dim3_name || '')
                    .input('dim4_code', sql.NVarChar(50), item.dim4_code || '')
                    .input('dim4_name', sql.NVarChar(100), item.dim4_name || '')
                    .input('height1', sql.Float, (item.height1) || 0)
                    .input('dim5_code', sql.NVarChar(50), item.dim5_code || '')
                    .input('dim5_name', sql.NVarChar(100), item.dim5_name || '')
                    .input('dia', sql.Float, (item.dia) || 0)
                    .input('allocated_qty', sql.Float, (item.allocated_qty) || 0)
                    .input('procurement_qty', sql.Float, (item.procurement_qty) || 0)
                    .input('issue_qty', sql.Float, (item.issue_qty) || 0)
                    .input('purchase_indent_qty', sql.Float, (item.purchase_indent_qty) || 0)
                    .input('return_ind_qty', sql.Float, (item.return_ind_qty) || 0)
                    .input('return_qty', sql.Float, (item.return_qty) || 0)
                    .input('cancel', sql.Float, (item.cancel) || 0)
                    .input('open_issue_qty', sql.Float, (item.open_issue_qty) || 0)
                    .input('remarks', sql.NVarChar(sql.MAX), item.remarks || '')
                    .input('created_by', sql.Int, user_id)
                    .input('created_at', sql.DateTime, item.created_at || currentDate)
                    .input('updated_by', sql.Int, user_id)
                    .input('updated_at', sql.DateTime, item.updated_at || currentDate)
                    .query(`
                        MERGE ${this.tablename} AS target
                        USING (SELECT 
                            @id as id, 
                            @wo_id AS wo_id, 
                            @indent_id AS indent_id, 
                            @item_no AS item_no,
                            @process_id AS process_id
                        ) AS source
                        ON (target.id = source.id OR 
                           (target.wo_id = source.wo_id AND 
                            target.indent_id = source.indent_id AND 
                            target.item_no = source.item_no AND
                            target.process_id = source.process_id))
                        WHEN MATCHED THEN
                            UPDATE SET
                                wo_no = @wo_no,
                                wo_id=@wo_id,
                                wo_line_id = @wo_line_id,
                                item_id = @item_id,
                                item_name = @item_name,
                                uom_code = @uom_code,
                                process_id = @process_id,
                                process_name = @process_name,
                                sequence_no = @sequence_no,
                                sp_oper_code = @sp_oper_code,
                                sp_oper_name = @sp_oper_name,
                                sp_sequence = @sp_sequence,
                                prefered_vendor_code = @prefered_vendor_code,
                                vendor_name = @vendor_name,
                                part_no = @part_no,
                                io_no = @io_no,
                                item_spec = @item_spec,
                                part_description = @part_description,
                                size = @size,
                                drawing_no = @drawing_no,
                                color = @color,
                                tag_no = @tag_no,
                                combo = @combo,
                                sheet_no = @sheet_no,
                                yarn_fabric_color = @yarn_fabric_color,
                                width = @width,
                                thickness = @thickness,
                                warehouse_code = @warehouse_code,
                                issue_warehouse = @issue_warehouse,
                                in_stock = @in_stock,
                                stock_issue_warehouse = @stock_issue_warehouse,
                                stores_sub_cont_stock = @stores_sub_cont_stock,
                                bom_warehouse_stock = @bom_warehouse_stock,
                                production_stock = @production_stock,
                                qc_stock = @qc_stock,
                                qty_in_nos = @qty_in_nos,
                                base_qty = @base_qty,
                                required_qty = @required_qty,
                                indent_qty = @indent_qty,
                                required_date = @required_date,
                                project_id = @project_id,
                                project_name = @project_name,
                                dim1_code = @dim1_code,
                                dim1_name = @dim1_name,
                                width1 = @width1,
                                dim2_code = @dim2_code,
                                dim2_name = @dim2_name,
                                dim3_code = @dim3_code,
                                height = @height,
                                dim3_name = @dim3_name,
                                dim4_code = @dim4_code,
                                dim4_name = @dim4_name,
                                height1 = @height1,
                                dim5_code = @dim5_code,
                                dim5_name = @dim5_name,
                                dia = @dia,
                                allocated_qty = @allocated_qty,
                                procurement_qty = @procurement_qty,
                                issue_qty = @issue_qty,
                                purchase_indent_qty = @purchase_indent_qty,
                                return_ind_qty = @return_ind_qty,
                                return_qty = @return_qty,
                                cancel = @cancel,
                                open_issue_qty = @open_issue_qty,
                                remarks = @remarks,
                                updated_by = @updated_by,
                                updated_at = @updated_at
                        WHEN NOT MATCHED THEN
                            INSERT (
                                wo_id, indent_id, wo_no, wo_line_id, item_id, item_no, item_name, 
                                uom_code, process_id, process_name, sequence_no, sp_oper_code, 
                                sp_oper_name, sp_sequence, prefered_vendor_code, vendor_name, 
                                part_no, io_no, item_spec, part_description, size, drawing_no, 
                                color, tag_no, combo, sheet_no, yarn_fabric_color, width, 
                                thickness, warehouse_code, issue_warehouse, in_stock, 
                                stock_issue_warehouse, stores_sub_cont_stock, bom_warehouse_stock, 
                                production_stock, qc_stock, qty_in_nos, base_qty, required_qty, 
                                indent_qty, required_date, project_id, project_name, dim1_code, 
                                dim1_name, width1, dim2_code, dim2_name, dim3_code, height, 
                                dim3_name, dim4_code, dim4_name, height1, dim5_code, dim5_name, 
                                dia, allocated_qty, procurement_qty, issue_qty, purchase_indent_qty, 
                                return_ind_qty, return_qty, cancel, open_issue_qty, remarks, 
                                created_by, created_at, updated_by, updated_at
                            )
                            VALUES (
                                @wo_id, @indent_id, @wo_no, @wo_line_id, @item_id, @item_no, @item_name, 
                                @uom_code, @process_id, @process_name, @sequence_no, @sp_oper_code, 
                                @sp_oper_name, @sp_sequence, @prefered_vendor_code, @vendor_name, 
                                @part_no, @io_no, @item_spec, @part_description, @size, @drawing_no, 
                                @color, @tag_no, @combo, @sheet_no, @yarn_fabric_color, @width, 
                                @thickness, @warehouse_code, @issue_warehouse, @in_stock, 
                                @stock_issue_warehouse, @stores_sub_cont_stock, @bom_warehouse_stock, 
                                @production_stock, @qc_stock, @qty_in_nos, @base_qty, @required_qty, 
                                @indent_qty, @required_date, @project_id, @project_name, @dim1_code, 
                                @dim1_name, @width1, @dim2_code, @dim2_name, @dim3_code, @height, 
                                @dim3_name, @dim4_code, @dim4_name, @height1, @dim5_code, @dim5_name, 
                                @dia, @allocated_qty, @procurement_qty, @issue_qty, @purchase_indent_qty, 
                                @return_ind_qty, @return_qty, @cancel, @open_issue_qty, @remarks, 
                                @created_by, @created_at, @updated_by, @updated_at
                            );

                              

                                
                  

            

                    `);

                                        await transaction.request()
                        .input('indent_qty', sql.Float, (item.indent_qty) || 0)
                        .input('wo_line_id', sql.Int, parseInt(item.wo_line_id))
                        .input('process_id', sql.Int, parseInt(item.process_id))
                        .input('item_id', sql.Int, parseInt(item.item_id))
                        .query(`
                            UPDATE work_orders_items
                            SET indent_qty = isnull(indent_qty,0) + ${item.indent_qty}
                            WHERE id =${item.wo_line_id}
                            AND operId = ${item.process_id}
                            AND item_id = ${item.item_id};
    `);

    console.log(`UPDATE work_orders_items
                            SET indent_qty = isnull(indent_qty,0) + ${item.indent_qty}
                            WHERE id =${item.wo_line_id}
                            AND operId = ${item.process_id}
                            AND item_id = ${item.item_id};`)
// console.log(`UPDATE work_orders_items
//                                 SET indent_qty = ${item.indent_qty}
//                                 WHERE id = ${item.wo_id}
//                                 AND operId =${item.process_id}
//                                 AND item_id = ${item.item_id};`)

//                     const updatedRows = result.recordset?.[0]?.affectedRows || 0;
// console.log(`Updated work_orders_items for item_no ${item.item_no} — rows affected: ${updatedRows}`);

// if (updatedRows === 0) {
//   console.warn(`⚠️ No matching row found in work_orders_items for:`, {
//     wo_id: item.wo_id,
//     process_id: item.process_id,
//     item_id: item.item_id
//   });
// }
            } catch (itemError) {
                console.error(`Error processing item ${item.item_no}:`, {
                    error: itemError.message,
                    item: JSON.stringify(item, null, 2)
                });
                throw itemError;
            }
        }

        await transaction.commit();
        console.log("Transaction completed successfully");
        return { success: true, message: 'Records inserted or updated successfully.' };

    } catch (error) {
        console.error("Transaction error:", error.message);
        if (transaction) {
            try {
                await transaction.rollback();
                console.log("Transaction rolled back");
            } catch (rollbackError) {
                console.error("Rollback failed:", rollbackError.message);
            }
        }
        throw new Error(`Transaction failed: ${error.message}`);
    }
}


}

module.exports = ProductionIndentItem;
