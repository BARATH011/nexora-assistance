const getConnection = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');

class ProductionMrgItem {
    static tablename = 'production_mrg_items';
    // Insert or Update multiple records based on `indent_id`
    static async insertOrUpdateMultiple(mrg_id, records, user_id, req) {
        const pool = await getConnection(req);
        const transaction = new sql.Transaction(pool);

        try {
            await transaction.begin();

            for (let data of records) {
                await transaction.request()
                    .input('mrg_id', sql.Int, mrg_id)
                    .input('indent_id', sql.Int, data.indent_id)
                    .input('wo_line_id', sql.Int, data.wo_line_id)
                    
                    .input('item_id', sql.Int, data.item_id)
                    
                    .input('uom_code', sql.NVarChar(50), data.uom_code != null ? String(data.uom_code) : null)


                    .input('base_no', sql.NVarChar(50), data.base_no  || null)
                    .input('io_no', sql.NVarChar(50), data.io_no  || null)
                    .input('warehouse_id', sql.Int, data.warehouse_id  || null)
                    
                    .input('stock', sql.Float, data.stock  || null)
                    .input('item_spec', sql.NVarChar(100), data.item_spec  || null)
                    .input('store_stock', sql.Float, data.store_stock  || null)
                    .input('color', sql.NVarChar(100), data.color  || null)
                    .input('production_stock', sql.Float, data.production_stock  || null)
                    .input('qc_stock', sql.Float, data.qc_stock || null)
                    .input('default_warehouse_stock', sql.Float, data.default_warehouse_stock || null)
                    .input('size', sql.Int, data.size || null)
                    .input('total_stock', sql.Float, data.total_stock || null)
                    .input('pending_qty', sql.Float, data.pending_qty || null)
                    .input('combo', sql.NVarChar(sql.MAX), data.combo || null)
                    .input('indent_qty', sql.Float, data.indent_qty || null)
                    .input('excess_qty', sql.Float, data.excess_qty || null)
                    .input('unused_qty', sql.Float, data.unused_qty || null)
                    .input('yarn_fabric_color', sql.NVarChar(100), data.yarn_fabric_color || null)
                    .input('defect_qty', sql.Float, data.defect_qty || null)
                    .input('issue_qty', sql.Float, data.issue_qty || null)
                    .input('return_qty', sql.Float, data.return_qty || null)
                    .input('required_date', sql.Date, data.required_date || null)
                    .input('purpose', sql.NVarChar(100), data.purpose || null)
                    .input('cancel', sql.NVarChar(100), data.cancel || null)
                    .input('asset_code', sql.NVarChar(100), data.asset_code || null)
                    .input('asset_name', sql.NVarChar(100), data.asset_name || null)
                    .input('open_issued_qty', sql.Float, data.open_issued_qty || null)
                    .input('asset_serial_no', sql.NVarChar(100), data.asset_serial_no || null)
                    .input('financial_project_code', sql.NVarChar(100), data.financial_project_code || null)
                    .input('financial_project_name', sql.NVarChar(100), data.financial_project_name || null)
                    .input('dim1_code', sql.NVarChar(sql.MAX), data.dim1_code || null)
                    .input('dim1_name', sql.NVarChar(sql.MAX), data.dim1_name || null)
                    .input('dim2_code', sql.NVarChar(sql.MAX), data.dim2_code || null)
                    .input('dim2_name', sql.NVarChar(sql.MAX), data.dim2_name || null)
                    .input('dim3_code', sql.NVarChar(sql.MAX), data.dim3_code || null)
                    .input('dim3_name', sql.NVarChar(sql.MAX), data.dim3_name || null)
                    .input('dim4_code', sql.NVarChar(sql.MAX), data.dim4_code || null)
                    .input('dim4_name', sql.NVarChar(sql.MAX), data.dim4_name || null)
                    .input('dim5_code', sql.NVarChar(sql.MAX), data.dim5_code || null)
                    .input('dim5_name', sql.NVarChar(sql.MAX), data.dim5_name || null)
                    .input('remarks', sql.Text, data.remarks || null)
                    .input('created_by', sql.Int, user_id)
                    .input('created_at', sql.DateTime, new Date())
                    .input('updated_by', sql.Int, user_id)
                    .input('updated_at', sql.DateTime, new Date())
                    .query(`
            IF EXISTS (SELECT 1 FROM ${this.tablename} WHERE item_id = @item_id AND mrg_id = @mrg_id)
              UPDATE ${this.tablename}
              SET  
                    indent_id = @indent_id,
                    wo_line_id = @wo_line_id,
                    uom_code = @uom_code,
                    remarks = @remarks,
                    base_no = @base_no,
                    io_no = @io_no,
                    warehouse_id = @warehouse_id,
                   
                    stock = @stock,
                    item_spec = @item_spec,
                    store_stock = @store_stock,
                    color = @color,
                    production_stock = @production_stock,
                    qc_stock = @qc_stock,
                    default_warehouse_stock = @default_warehouse_stock,
                    size = @size,
                    total_stock = @total_stock,
                    pending_qty = @pending_qty,
                    combo = @combo,
                    indent_qty = @indent_qty,
                    excess_qty = @excess_qty,
                    unused_qty = @unused_qty,
                    yarn_fabric_color = @yarn_fabric_color,
                    defect_qty = @defect_qty,
                    issue_qty = @issue_qty,
                    return_qty = @return_qty,
                    required_date = @required_date,
                    purpose = @purpose,
                    cancel = @cancel,
                    asset_code = @asset_code,
                    asset_name = @asset_name,
                    open_issued_qty = @open_issued_qty,
                    asset_serial_no = @asset_serial_no,
                    financial_project_code = @financial_project_code,
                    financial_project_name = @financial_project_name,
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
                    updated_by = @updated_by,
                    updated_at = @updated_at
              WHERE item_id = @item_id AND mrg_id = @mrg_id;
            ELSE
              INSERT INTO ${this.tablename} (indent_id, wo_line_id, item_id, uom_code, mrg_id, base_no, io_no, warehouse_id, stock, item_spec,
            store_stock, color, production_stock, qc_stock, default_warehouse_stock, size, total_stock,
            pending_qty, combo, indent_qty, excess_qty, unused_qty, yarn_fabric_color, defect_qty,
            issue_qty, return_qty, required_date, purpose, cancel, asset_code, asset_name, open_issued_qty,
            asset_serial_no, financial_project_code, financial_project_name, dim1_code, dim1_name, dim2_code,
            dim2_name, dim3_code, dim3_name, dim4_code, dim4_name, dim5_code, dim5_name, remarks,
            created_by, created_at)
              VALUES (@indent_id, @wo_line_id, @item_id, @uom_code, @mrg_id, @base_no, @io_no, @warehouse_id, @stock, @item_spec,
            @store_stock, @color, @production_stock, @qc_stock, @default_warehouse_stock, @size, @total_stock,
            @pending_qty, @combo, @indent_qty, @excess_qty, @unused_qty, @yarn_fabric_color, @defect_qty,
            @issue_qty, @return_qty, @required_date, @purpose, @cancel, @asset_code, @asset_name, @open_issued_qty,
            @asset_serial_no, @financial_project_code, @financial_project_name, @dim1_code, @dim1_name, @dim2_code,
            @dim2_name, @dim3_code, @dim3_name, @dim4_code, @dim4_name, @dim5_code, @dim5_name, @remarks,
            @created_by, @created_at );
          `);
            }

            await transaction.commit();
            return { success: true, message: "Records inserted or updated successfully" };
        } catch (error) {
            await transaction.rollback();
            throw new Error(`Transaction failed: ${error.message}`);
        }
    };

    // Get records by `indent_id`
    // static async getByMRGId(mrg_id, req) {
    //     try {
    //         const pool = await getConnection(req);
    //         const result = await pool.request()
    //             .input('mrg_id', sql.Int, mrg_id)
    //             .query(`SELECT A.*, B.item_no, B.name as item_name, C.name AS uom_name, 
    //               CONCAT(D.warehouse_code, ' - ', D.warehouse_name) as from_warehouse_name,
    //               CONCAT(E.warehouse_code, ' - ', E.warehouse_name) as to_warehouse_name FROM ${this.tablename} as A
    //                 LEFT JOIN items AS B ON A.item_id = B.id
    //                 LEFT JOIN uom_groups AS C ON A.uom_code = C.id
    //                  LEFT JOIN warehouses AS D ON A.from_warehouse_id = D.id
    //                     LEFT JOIN warehouses AS E ON A.to_warehouse_id = E.id
    //                  WHERE A.mrg_id = @mrg_id`);

    //         return result.recordset;
    //     } catch (error) {
    //         throw new Error(`Failed to fetch records by mrg_id: ${error.message}`);
    //     }
    // };

    // Get records by `mrg_id`
static async getByMRGId(mrg_id, req) {
    try {
        const pool = await getConnection(req);
        const result = await pool.request()
            .input('mrg_id', sql.Int, mrg_id)
            .query(`
                SELECT 
                    A.*, 
                    B.item_no, 
                    B.name AS item_name, 
                    C.name AS uom_name,
                    CONCAT(D.warehouse_code, ' - ', D.warehouse_name) AS warehouse_name
                FROM ${this.tablename} AS A
                LEFT JOIN items AS B ON A.item_id = B.id
                LEFT JOIN uom_groups AS C ON A.uom_code = C.id
                LEFT JOIN warehouses AS D ON A.warehouse_id = D.id
                WHERE A.mrg_id = @mrg_id
            `);

        return result.recordset;
    } catch (error) {
        throw new Error(`Failed to fetch records by mrg_id: ${error.message}`);
    }
};


    // Find multiple items by an array of `ids`
    static async findItems(ids, req) {
        try {
            const pool = await getConnection(req);
            const request = pool.request();

            // Add each id as a separate parameter to prevent SQL injection
            ids.forEach((id, index) => request.input(`id${index}`, sql.Int, id));

            const query = `
        SELECT * FROM ${this.tablename}
        WHERE id IN (${ids.map((_, index) => `@id${index}`).join(', ')})
      `;

            const result = await request.query(query);
            return result.recordset;
        } catch (error) {
            throw new Error(`Failed to find items by ids: ${error.message}`);
        }
    };

    // Get all records in the table
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Failed to fetch all records: ${error.message}`);
        }
    };

// In your ProductionMrgItem model file, update the method
// static async getGeneralIndentDetails(id, wo_id, req) {
//   try {
//     const pool = await getConnection(req);
    
//     // Query using only the actual field names from production_mrg_items table
//     const query = `
//       SELECT 
//         pmi.indent_id as IndentID,
//         pmi.created_at as IndentDate,
//         pmi.item_id,
//         pmi.uom_code,
//         pmi.base_no,
//         pmi.io_no,
//         pmi.warehouse_id,
//         pmi.stock,
//         pmi.item_spec,
//         pmi.store_stock,
//         pmi.color,
//         pmi.production_stock,
//         pmi.qc_stock,
//         pmi.default_warehouse_stock,
//         pmi.size,
//         pmi.total_stock,
//         pmi.pending_qty,
//         pmi.combo,
//         pmi.indent_qty as IndentQty,
//         pmi.excess_qty,
//         pmi.unused_qty,
//         pmi.yarn_fabric_color,
//         pmi.defect_qty,
//         pmi.issue_qty as IssueQty,
//         pmi.return_qty,
//         pmi.required_date,
//         pmi.purpose,
//         pmi.cancel,
//         pmi.asset_code,
//         pmi.asset_name,
//         pmi.open_issued_qty,
//         pmi.asset_serial_no,
//         pmi.financial_project_code,
//         pmi.financial_project_name,
//         pmi.dim1_code,
//         pmi.dim1_name,
//         pmi.dim2_code,
//         pmi.dim2_name,
//         pmi.dim3_code,
//         pmi.dim3_name,
//         pmi.dim4_code,
//         pmi.dim4_name,
//         pmi.dim5_code,
//         pmi.dim5_name,
//         pmi.remarks,
//         pmi.id as PID,
//         pmi.wo_line_id as WONO_set,
//         -- Calculate BalanceQty based on indent_qty and issue_qty
//         (pmi.indent_qty - ISNULL(pmi.issue_qty, 0)) as BalanceQty,
//         -- Join with items table to get item details
//         i.item_no as ItemCode,
//         i.name as ItemName,
//         -- You may need to join with other tables for additional information
//         NULL as ProductCode,
//         NULL as ProductName,
//         NULL as OperationID,
//         NULL as OperationName,
//         NULL as BaseQty
//       FROM production_mrg_items pmi
//       LEFT JOIN items i ON pmi.item_id = i.id
//       WHERE pmi.indent_id IS NOT NULL
//       AND (pmi.indent_qty - ISNULL(pmi.issue_qty, 0)) > 0
//       AND (@id = 'GENERAL_INDENT' OR pmi.indent_id = @id)
//       AND (@wo_id = 0 OR pmi.wo_line_id = @wo_id)
//       ORDER BY pmi.created_at DESC
//     `;
    
//     const result = await pool.request()
//       .input('id', sql.NVarChar, id)
//       .input('wo_id', sql.NVarChar, wo_id)
//       .query(query);
    
//     return result.recordset;
//   } catch (error) {
//     throw new Error(`Error fetching General Indent details: ${error.message}`);
//   }
// }

static async getGeneralIndentDetails(id, wo_id, req) {
  try {
    const pool = await getConnection(req);
    
    const query = `
      SELECT 
        pmi.*,
        i.item_no as ItemCode,
        i.name as ItemName,
        (pmi.indent_qty - ISNULL(pmi.issue_qty, 0)) as BalanceQty
      FROM production_mrg_items pmi
      LEFT JOIN items i ON pmi.item_id = i.id
      WHERE (pmi.indent_qty - ISNULL(pmi.issue_qty, 0)) > 0
      ORDER BY pmi.created_at DESC
    `;
    
    const result = await pool.request().query(query);
    return result.recordset;
  } catch (error) {
    throw new Error(`Error fetching General Indent details: ${error.message}`);
  }
}
}

module.exports = ProductionMrgItem;
