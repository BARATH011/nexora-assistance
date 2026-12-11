const getConnection = require('../server'); // Assuming you have this utility for connecting to SQL Server
const sql = require('mssql');

class ComponentRoutingBom {
    static tablename = 'comp_routing_bom';

    // Method to get all records
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all CompRoutingBom records: ${error.message}`);
        }
    }

    // Method to get record by ID
    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT * FROM ${this.tablename} WHERE id = @id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching CompRoutingBom record: ${error.message}`);
        }
    }

    // Method to get record by routing_id
    static async getByRoutingId(routing_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('routing_id', sql.Int, routing_id)
                .query(`SELECT X.*,Y.* FROM ${this.tablename} AS X LEFT JOIN   
                (SELECT 
                    
                    A.item_id,
                   
                    A.warehouse_id,
                    
                    A.product_std_cost,
                    A.total_product_cost,
                   
                    A.product_std_cost as unit_price,
                    A.total_product_cost as total,
                    
                    A.id As base_line_id, 
                    C.item_no, 
                    C.name AS description, 
                    D.name as uom_group_id 
                FROM bom_items AS A 
                LEFT JOIN bom AS B ON A.bom_id=B.id 
                LEFT JOIN items AS C ON A.item_id = C.id
                LEFT JOIN uom_groups AS D ON C.uom_group_id = D.id) AS Y ON X.bom_id = Y.base_line_id WHERE X.routing_id = @routing_id`)
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching CompRoutingBom records by routing_id: ${error.message}`);
        }
    }

    // Insert or update a single record
    static async insertOrUpdate(data, user_id, req) {
        try {
            const pool = await getConnection(req);
            const transaction = new sql.Transaction(pool);

            await transaction.begin();
            const request = new sql.Request(transaction);

            // Check if the record exists
            const checkResult = await request
                .input('id', sql.Int, data.id)
                .query(`SELECT id FROM ${this.tablename} WHERE id = @id`);

            if (checkResult.recordset.length > 0) {
                // Update existing record
                await request
                    .input('id', sql.Int, data.id)
                    .input('routing_id', sql.Int, data.routing_id)
                    .input('bom_id', sql.Int, data.bom_id)
                    .input('updated_by', sql.Int, user_id)
                    .input('updated_at', sql.DateTime, new Date())
                    .query(`
            UPDATE ${this.tablename} 
            SET routing_id = @routing_id, bom_id = @bom_id, updated_by = @updated_by, updated_at = @updated_at 
            WHERE id = @id
          `);
            } else {
                // Insert new record
                await request
                    .input('routing_id', sql.Int, data.routing_id)
                    .input('bom_id', sql.Int, data.bom_id)
                    .input('created_by', sql.Int, user_id)
                    .input('created_at', sql.DateTime, new Date())
                    .query(`
            INSERT INTO ${this.tablename} (routing_id, bom_id, created_by, created_at)
            VALUES (@routing_id, @bom_id, @created_by, @created_at)
          `);
            }

            await transaction.commit();
        } catch (error) {
            throw new Error(`Error inserting or updating CompRoutingBom record: ${error.message}`);
        }
    }

    // Insert or update multiple records
    static async insertOrUpdateMultiple(routing_id, records, user_id, req) {
        try {
            const pool = await getConnection(req);
            const transaction = new sql.Transaction(pool);

            await transaction.begin();

            const request = new sql.Request(transaction);

            for (const record of records) {
                // Check if the record exists
                const requestCheck = new sql.Request(transaction);
                const checkResult = await requestCheck
                    .input('id', sql.Int, record.id)
                    .query(`SELECT id FROM ${this.tablename} WHERE id = @id`);
                const requestAction = new sql.Request(transaction);

                const remarksValue = record.remarks ? record.remarks.toString() : null; // Handle null safely


                if (checkResult.recordset.length > 0) {
                    // Update existing record
                    await requestAction
                        .input('id', sql.Int, record.id)
                        .input('routing_id', sql.Int, routing_id)
                        .input('process_id', sql.Int, record.process_id)
                        .input('bom_id', sql.Int, record.base_line_id)
                        .input('quantity', sql.Int, record.quantity || null)
                        .input('last_purchase_price', sql.Float, record.last_purchase_price || null)
                        .input('remarks', sql.Text, remarksValue)
                        .input('activity_tool_cost', sql.Float, record.activity_tool_cost || null)
                        .input('total_cost', sql.Float, record.total_cost || null)
                        .input('updated_by', sql.Int, user_id)
                        .input('updated_at', sql.DateTime, new Date())
                        .query(`
              UPDATE ${this.tablename} 
              SET routing_id = @routing_id, process_id = @process_id, bom_id = @bom_id, quantity = @quantity, last_purchase_price = @last_purchase_price, remarks = @remarks, activity_tool_cost = @activity_tool_cost, total_cost = @total_cost, updated_by = @updated_by, updated_at = @updated_at 
              WHERE id = @id
            `);
                } else {
                    // Insert new record
                    await requestAction
                        .input('routing_id', sql.Int, routing_id)
                        .input('process_id', sql.Int, record.process_id)
                        .input('bom_id', sql.Int, record.base_line_id)
                        .input('quantity', sql.Int, record.quantity || null)
                        .input('last_purchase_price', sql.Float, record.last_purchase_price || null)
                        .input('remarks', sql.Text, remarksValue)
                        .input('activity_tool_cost', sql.Float, record.activity_tool_cost || null)
                        .input('total_cost', sql.Float, record.total_cost || null)
                        .input('created_by', sql.Int, user_id)
                        .input('created_at', sql.DateTime, new Date())
                        .query(`
              INSERT INTO ${this.tablename} (routing_id, process_id, bom_id, quantity, last_purchase_price, remarks, activity_tool_cost, total_cost, created_by, created_at)
              VALUES (@routing_id, @process_id, @bom_id, @quantity, @last_purchase_price, @remarks, @activity_tool_cost, @total_cost, @created_by, @created_at)
            `);
                }
            }

            await transaction.commit();
        } catch (error) {
            throw new Error(`Error inserting or updating multiple CompRoutingBom records: ${error.message}`);
        }
    }

    // Delete record by ID
    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            await pool.request()
                .input('id', sql.Int, id)
                .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
        } catch (error) {
            throw new Error(`Error deleting CompRoutingBom record: ${error.message}`);
        }
    }
}

module.exports = ComponentRoutingBom;
