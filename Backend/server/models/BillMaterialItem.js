const getConnection = require('../server');
const sql = require('mssql');

class BillMaterialItem {
    static tablename = 'bom_items';

    // Get all BillMaterialItem records
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`
        SELECT A.*, A.id As base_line_id, C.item_no, C.name AS description, D.name as uom_group_id FROM ${this.tablename} AS A 
        LEFT JOIN bom AS B ON A.bom_id=B.id 
        LEFT JOIN items AS C ON A.item_id = C.id
        LEFT JOIN uom_groups AS D ON C.uom_group_id = D.id
      `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching BillMaterialItem records: ${error.message}`);
        }
    }
    //GetBomList
    static async GetBomList(id, req) {
        try {
            const pool = await getConnection(req);

            // Execute the query and store the result in a const
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT A.*, 
                    A.id AS base_line_id, 
                    C.item_no, 
                    C.name AS description, 
                    D.name AS uom_group_id 
                    FROM ${this.tablename} AS A 
                    LEFT JOIN bom AS B ON A.bom_id = B.id 
                    LEFT JOIN items AS C ON A.item_id = C.id 
                    LEFT JOIN uom_groups AS D ON C.uom_group_id = D.id 
                    WHERE bom_id = @id`);

            // Return the recordset directly
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching BillMaterialItem records: ${error.message}`);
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


    // Get a BillMaterialItem record by id
    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT * FROM ${this.tablename} WHERE id = @id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching BillMaterialItem record: ${error.message}`);
        }
    }

    // Get BillMaterialItem records by BOM ID (parent id)
    static async getByBomId(bom_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('bom_id', sql.Int, bom_id)
                .query(`SELECT A.*, B.item_no, B.name as item_name FROM ${this.tablename} AS A 
                    LEFT JOIN items as B ON A.item_id = B.id 
                    
                    WHERE A.bom_id = @bom_id`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching BillMaterialItem records by BOM ID: ${error.message}`);
        }
    }

    // Create a new BillMaterialItem record
    static async create(data, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('bom_id', sql.Int, data.bom_id)
                .input('item_id', sql.Int, data.item_id)
                .input('quantity', sql.Float, data.quantity)
                .input('uom_code', sql.Int, data.uom_code)
                .input('warehouse_id', sql.Int, data.warehouse_id || null)
                .input('issue_method', sql.Int, data.issue_method || null)
                .input('product_std_cost', sql.Float, data.product_std_cost || null)
                .input('total_product_cost', sql.Float, data.total_product_cost || null)
                .input('price_list_id', sql.Int, data.price_list_id || null)
                .input('unit_price', sql.Float, data.unit_price || null)
                .input('total', sql.Float, data.total || null)
                .input('remarks', sql.NVarChar, data.remarks || null)
                .input('created_by', sql.Int, data.created_by)
                .input('created_at', sql.DateTime, new Date())
                .query(`
          INSERT INTO ${this.tablename} (bom_id, item_id, quantity, warehouse_id, issue_method, product_std_cost, total_product_cost, price_list_id, unit_price, total, remarks, created_by, created_at)
          VALUES (@bom_id, @item_id, @quantity, @warehouse_id, @issue_method, @product_std_cost, @total_product_cost, @price_list_id, @unit_price, @total, @remarks, @created_by, @created_at);
          SELECT SCOPE_IDENTITY() AS id
        `);
            return result.recordset[0].id;
        } catch (error) {
            throw new Error(`Error creating BillMaterialItem record: ${error.message}`);
        }
    }

    // Update a BillMaterialItem record by id
    static async update(id, data, req) {
        try {
            const pool = await getConnection(req);
            await pool.request()
                .input('id', sql.Int, id)
                .input('bom_id', sql.Int, data.bom_id)
                .input('item_id', sql.Int, data.item_id)
                .input('quantity', sql.Float, data.quantity)
                .input('uom_code', sql.Int, data.uom_code)
                .input('warehouse_id', sql.Int, data.warehouse_id || null)
                .input('issue_method', sql.Int, data.issue_method || null)
                .input('product_std_cost', sql.Float, data.product_std_cost || null)
                .input('total_product_cost', sql.Float, data.total_product_cost || null)
                .input('price_list_id', sql.Int, data.price_list_id || null)
                .input('unit_price', sql.Float, data.unit_price || null)
                .input('total', sql.Float, data.total || null)
                .input('remarks', sql.NVarChar, data.remarks || null)
                .input('updated_by', sql.Int, data.updated_by)
                .input('updated_at', sql.DateTime, new Date())
                .query(`
          UPDATE ${this.tablename}
          SET bom_id = @bom_id, item_id = @item_id, quantity = @quantity, warehouse_id = @warehouse_id, issue_method = @issue_method, product_std_cost = @product_std_cost, total_product_cost = @total_product_cost, price_list_id = @price_list_id, unit_price = @unit_price, total = @total, remarks = @remarks, updated_by = @updated_by, updated_at = @updated_at
          WHERE id = @id
        `);
        } catch (error) {
            throw new Error(`Error updating BillMaterialItem record: ${error.message}`);
        }
    }

    // Delete a BillMaterialItem record by id
    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            await pool.request()
                .input('id', sql.Int, id)
                .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
        } catch (error) {
            throw new Error(`Error deleting BillMaterialItem record: ${error.message}`);
        }
    }

    // Insert or update multiple BillMaterialItem records for a BOM
    static async insertOrUpdateMultiple(bom_id, records, user_id, req) {
        try {
            const pool = await getConnection(req);

            for (const record of records) {
                console.log("Processing record:", record); // Logs each record being processed

                // Check if record exists
                const checkQuery = `SELECT id FROM ${this.tablename} WHERE id = @id`;
                console.log("Check Query:", checkQuery);
                const checkResult = await pool.request()
                    .input('id', sql.Int, record.id)
                    .query(checkQuery);

                console.log("Check result for record ID:", record.id, checkResult.recordset);

                if (record.item_id != "") {
                    const requestAction = pool.request();

                    // Log all inputs
                    console.log("Input parameters for action:", {
                        id: checkResult.recordset[0]?.id || null,
                        bom_id,
                        item_id: record.item_id,
                        quantity: record.quantity,
                        uom_code: record.uom_code,
                        warehouse_id: record.warehouse_id,
                        issue_method: record.issue_method,
                        product_std_cost: record.product_std_cost,
                        total_product_cost: record.total_product_cost,
                        price_list_id: record.price_list_id,
                        unit_price: record.unit_price,
                        total: record.total,
                        remarks: record.remarks,
                        updated_by: user_id,
                        updated_at: new Date()
                    });

                    requestAction
                        .input('id', sql.Int, checkResult.recordset[0]?.id || null)
                        .input('bom_id', sql.Int, bom_id)
                        .input('item_id', sql.Int, record.item_id)
                        .input('quantity', sql.Float, record.quantity)
                        .input('uom_code', sql.Int, record.uom_code)
                        .input('warehouse_id', sql.Int, record.warehouse_id || null)
                        //.input('issue_method', sql.Int, record.issue_method || null)
                        .input('product_std_cost', sql.Float, record.product_std_cost || null)
                        .input('total_product_cost', sql.Float, record.total_product_cost || null)
                        //.input('price_list_id', sql.Int, record.price_list_id || null)
                        //.input('unit_price', sql.Float, record.unit_price || null)
                        //.input('total', sql.Float, record.total || null)
                        .input('remarks', sql.NVarChar, record.remarks || null)
                        .input('updated_by', sql.Int, user_id)
                        .input('updated_at', sql.DateTime, new Date());

                    if (checkResult.recordset.length > 0) {
                        const updateQuery = `
                            UPDATE ${this.tablename}
                            SET bom_id = @bom_id, item_id = @item_id, quantity = @quantity, uom_code = @uom_code, warehouse_id = @warehouse_id, 
                                 product_std_cost = @product_std_cost, 
                                total_product_cost = @total_product_cost,  
                                  remarks = @remarks, 
                                updated_by = @updated_by, updated_at = @updated_at
                            WHERE id = @id
                        `;
                        console.log("Update Query:", updateQuery);
                        await requestAction.query(updateQuery);

                        console.log("Record updated successfully:", checkResult.recordset[0]?.id);
                    } else {
                        const insertQuery = `
                            INSERT INTO ${this.tablename} (bom_id, item_id, quantity, uom_code, warehouse_id, product_std_cost, 
                                total_product_cost,    remarks, created_by, created_at)
                            VALUES (@bom_id, @item_id, @quantity, @uom_code, @warehouse_id,  @product_std_cost, 
                                @total_product_cost,    @remarks, @created_by, @created_at)
                        `;
                        console.log("Insert Query:", insertQuery);
                        requestAction
                            .input('created_by', sql.Int, user_id)
                            .input('created_at', sql.DateTime, new Date());
                        await requestAction.query(insertQuery);

                        console.log("Record inserted successfully for item ID:", record.item_id);
                    }
                }
            }

            console.log("Transaction committed successfully for BOM ID:", bom_id);
            return true;
        } catch (error) {
            console.error("Error during insertOrUpdateMultiple:", error.message);
            throw new Error(`Error inserting or updating multiple BillMaterialItem records: ${error.message}`);
        }
    }



    static async getBySelectedId(productIds, bom_type, req) {
        try {
            const pool = await getConnection(req);
            const request = pool.request();

            // Construct the query string with parameterized inputs
            let query = `SELECT  A.*, C.item_no, C.name as item_name
            FROM ${this.tablename} as A
            LEFT JOIN bom AS B ON A.bom_id = B.id
            LEFT JOIN items as C ON A.item_id = C.id
            WHERE  B.bom_type = @bom_type 
            AND B.product_id IN (${productIds.map((id, index) => '@id' + index).join(', ')})`;

            // Bind the parameters dynamically
            productIds.forEach((id, index) => {
                request.input('id' + index, sql.Int, id);
            });
            request.input('bom_type', sql.NVarChar, bom_type);
            // Execute the query
            let result = await request.query(query);

            return result.recordset;
        } catch (err) {
            console.error('Error retrieving purchase order items:', err);
            throw new Error('Error retrieving purchase order items');
        }
    }

}

module.exports = BillMaterialItem;
