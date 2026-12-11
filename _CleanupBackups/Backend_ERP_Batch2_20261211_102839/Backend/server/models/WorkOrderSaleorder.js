const getConnection = require('../server');
const sql = require('mssql');

class WorkOrderSaleorder {
    static tablename = 'work_orders_saleorders';

    // Get all WorkOrderSaleorder records
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`
        SELECT A.*, C.item_no, C.name AS item_name, D.name AS uom_code
        FROM ${this.tablename} AS A
        LEFT JOIN items AS C ON A.item_id = C.id
        LEFT JOIN uom_groups AS D ON C.uom_group_id = D.id
      `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching WorkOrderSaleorder records: ${error.message}`);
        }
    }

    // Get WorkOrderSaleorder record by id
    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT A.*, C.item_no, C.name AS item_name, D.name AS uom_code 
                        FROM ${this.tablename} AS A
                        LEFT JOIN items AS C ON A.item_id = C.id
                        LEFT JOIN uom_groups AS D ON C.uom_group_id = D.id
                        WHERE A.id = @id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching WorkOrderSaleorder record: ${error.message}`);
        }
    }

    // Get WorkOrderSaleorder records by Work Order ID
    static async getByWoId(wo_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('wo_id', sql.Int, wo_id)

                .query(`SELECT A.*, B.order_no, B.name, B.order_date, B.valid_until as delivery_date, C.quantity, B.status
                    FROM ${this.tablename} AS A
                     LEFT JOIN sales_orders AS B ON A.order_id=B.id
                     LEFT JOIN sales_orders_items as C ON A.order_id=C.order_id AND A.line_item_id = C.id 
                    WHERE A.wo_id = @wo_id`);

            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching WorkOrderSaleorder records by Work Order ID: ${error.message}`);
        }
    }

    // Create a new WorkOrderSaleorder record
    static async create(data, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('wo_id', sql.Int, data.wo_id)
                .input('order_id', sql.Int, data.order_id || null)
                .input('line_item_id', sql.Int, data.line_item_id || null)
                .input('item_id', sql.Int, data.item_id || null)
               
                .input('planned_qty', sql.Int, data.planned_qty || null)
                .input('remaining_qty', sql.Int, data.remaining_qty || null)
                .input('created_by', sql.Int, data.created_by)
                .input('created_at', sql.DateTime, new Date())
                .query(`
          INSERT INTO ${this.tablename}  (order_id,
                    line_item_id,
                    item_id,
                    
                    planned_qty,
                    remaining_qty,
                    created_by,
                    created_at)
              VALUES (@wo_id,
                    @order_id,
                    @line_item_id,
                    @item_id,
                    
                    @planned_qty,
                    @remaining_qty,
                    @created_by,
                    @created_at));
          SELECT SCOPE_IDENTITY() AS id
        `);
            return result.recordset[0].id;
        } catch (error) {
            throw new Error(`Error creating WorkOrderSaleorder record: ${error.message}`);
        }
    }

    // Update a WorkOrderSaleorder record by id
    static async update(id, data, req) {
        try {
            const pool = await getConnection(req);
            await pool.request()
                .input('wo_id', sql.Int, data.wo_id)

                .input('order_id', sql.Int, data.order_id || null)
                .input('line_item_id', sql.Int, data.line_item_id || null)
                .input('item_id', sql.Int, data.item_id || null)

                .input('updated_by', sql.Int, data.updated_by)
                .input('updated_at', sql.DateTime, new Date())
                .query(`
          UPDATE ${this.tablename}
          SET 
           wo_id = @wo_id,
                order_id = @order_id,
                line_item_id = @line_item_id,
                item_id = @item_id,
                updated_by = @updated_by,
                updated_at = @updated_at
          WHERE id = @id
        `);
        } catch (error) {
            throw new Error(`Error updating WorkOrderSaleorder record: ${error.message}`);
        }
    }

    // Delete a WorkOrderSaleorder record by id
    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            await pool.request()
                .input('id', sql.Int, id)
                .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
        } catch (error) {
            throw new Error(`Error deleting WorkOrderSaleorder record: ${error.message}`);
        }
    }

    // Insert or update multiple WorkOrderSaleorder records for a Work Order
    static async insertOrUpdateMultiple(wo_id, records, user_id, req) {
        try {
            const pool = await getConnection(req);
            const transaction = new sql.Transaction(pool);

            await transaction.begin();

            for (const data of records) {
                const checkResult = await new sql.Request(transaction)
                    .input('id', sql.Int, data.id)
                    .query(`SELECT id FROM ${this.tablename} WHERE id = @id`);

                const requestAction = new sql.Request(transaction);
                if (data.item_id !== "") {
                    if (checkResult.recordset.length > 0) {
                        // Update existing record
                        await requestAction
                            .input('id', sql.Int, checkResult.recordset[0].id)
                            .input('wo_id', sql.Int, wo_id)
                            .input('order_id', sql.Int, data.order_id || null)
                            .input('line_item_id', sql.Int, data.line_item_id || null)
                            .input('item_id', sql.Int, data.item_id || null)
                             
                            .input('planned_qty', sql.Int, data.planned_qty || null)
                            .input('remaining_qty', sql.Int, data.remaining_qty || null)
                            .input('updated_by', sql.Int, user_id)
                            .input('updated_at', sql.DateTime, new Date())
                            .query(`
              UPDATE ${this.tablename}
              SET wo_id = @wo_id,
                order_id = @order_id,
                line_item_id = @line_item_id,
                item_id = @item_id,
               
                planned_qty = @planned_qty,
                remaining_qty = @remaining_qty,
                updated_by = @updated_by,
                updated_at = @updated_at

              WHERE id = @id
            `);
                    } else {
                        // Insert new record
                        await requestAction
                            .input('wo_id', sql.Int, wo_id)

                            .input('order_id', sql.Int, data.order_id || null)
                            .input('line_item_id', sql.Int, data.line_item_id || null)
                            .input('item_id', sql.Int, data.item_id || null)
                             
                            .input('planned_qty', sql.Int, data.planned_qty || null)
                            .input('remaining_qty', sql.Int, data.remaining_qty || null)
                            .input('created_by', sql.Int, user_id)
                            .input('created_at', sql.DateTime, new Date())
                            .query(`
              INSERT INTO ${this.tablename} (wo_id,
                    order_id,
                    line_item_id,
                    item_id,
                   
                    planned_qty,
                    remaining_qty,
                    created_by,
                    created_at)
              VALUES (@wo_id,
                    @order_id,
                    @line_item_id,
                    @item_id,
                  
                    @planned_qty,
                    @remaining_qty,
                    @created_by,
                    @created_at)
            `);
                    }
                }
            }

            await transaction.commit();
        } catch (error) {
            throw new Error(`Error inserting or updating multiple WorkOrderSaleorder records: ${error.message}`);
        }
    }
}

module.exports = WorkOrderSaleorder;
