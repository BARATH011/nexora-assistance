const getConnection = require('../server');
const sql = require('mssql');

class TankerFuelTransferItems {
    static tablename = "tanker_fuel_transfer_items";

    // Get all records
    static async getAll( req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all fuel distribution items: ${error.message}`);
        }
    }

    // Get record by ID
    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().input("id", sql.Int, id).query(`SELECT * FROM ${this.tablename} WHERE id = @id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching fuel distribution item by ID: ${error.message}`);
        }
    }

    // Get records by Parent ID (parent_id)
    static async getByParentId(parent_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool
                .request()
                .input("parent_id", sql.Int, parent_id)
                .query(`SELECT A.*,  C.ref_no, C.vehicle_name, C.registration_no, D.item_no FROM ${this.tablename} AS A 
                    
                     LEFT JOIN vehicles AS C ON A.vehicle_id=C.id 
                      LEFT JOIN items AS D ON C.vehicle_id =D.id 
                    WHERE A.parent_id = @parent_id`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching items by Parent ID: ${error.message}`);
        }
    }

    // Insert or Update a single record
    static async insertOrUpdate(data, req) {
        try {
            const pool = await getConnection(req);
            const request = pool.request();

            const fields = {
                id: sql.Int,
                parent_id: sql.Int,


                vehicle_id: sql.Int,
                warehouse_id: sql.Int,
                quantity: sql.Float,
                remarks: sql.Text,
                created_by: sql.Int,
                created_at: sql.DateTime,
                updated_by: sql.Int,
                updated_at: sql.DateTime,
            };

            // Add input parameters dynamically
            Object.entries(fields).forEach(([key, type]) => {
                request.input(key, type, data[key] === undefined ? null : data[key]);
            });

            const query = `
        MERGE INTO ${this.tablename} AS Target
        USING (SELECT @id AS id) AS Source
        ON Target.id = Source.id
        WHEN MATCHED THEN 
          UPDATE SET 
            parent_id = @parent_id,
            
            vehicle_id = @vehicle_id,
            warehouse_id = @warehouse_id
            quantity = @quantity,
            remarks = @remarks,
            updated_by = @updated_by,
            updated_at = GETDATE()
        WHEN NOT MATCHED THEN 
          INSERT (parent_id,   vehicle_id, warehouse_id,  quantity, remarks, created_by, created_at)
          VALUES (@parent_id,   @vehicle_id, @warehouse_id, @quantity, @remarks, @created_by, GETDATE());
      `;

            const result = await request.query(query);
            return result;
        } catch (error) {
            throw new Error(`Error inserting or updating fuel distribution item: ${error.message}`);
        }
    }

    // Insert or Update multiple records
    static async insertOrUpdateMultiple(parent_id, itemsData, userId, req) {
        const pool = await getConnection(req);
        const transaction = pool.transaction();

        try {
            await transaction.begin();

            for (const item of itemsData) {
                // Validate if vehicle_id exists and is not null
                if (item.vehicle_id != null && item.vehicle_id !== '') {
                    const request = transaction.request();
                    request
                        .input("id", sql.Int, item.id || null)
                        .input("parent_id", sql.Int, parent_id)
                        .input("vehicle_id", sql.Int, item.vehicle_id || null)
                        .input("warehouse_id", sql.Int, item.warehouse_id || null) // Corrected mapping
                        .input("driver_name", sql.NVarChar, item.driver_name || null) // Corrected mapping
                        .input("prev_stock", sql.Float, item.prev_stock || null) // Corrected mapping
                        .input("quantity", sql.Float, item.quantity || null) // Corrected mapping
                        .input("remarks", sql.Text, item.remarks || null)
                        .input("created_by", sql.Int, item.id ? null : userId)
                        .input("updated_by", sql.Int, item.id ? userId : null)
                        .input("created_at", sql.DateTime, item.id ? null : new Date())
                        .input("updated_at", sql.DateTime, item.id ? new Date() : null);

                    await request.query(`
                        MERGE INTO ${this.tablename} AS Target
                        USING (SELECT @id AS id) AS Source
                        ON Target.id = Source.id
                        WHEN MATCHED THEN 
                            UPDATE SET 
                                parent_id = @parent_id,
                                vehicle_id = @vehicle_id,
                                warehouse_id = @warehouse_id,
                                driver_name = @driver_name,
                                prev_stock = @prev_stock,
                                quantity = @quantity,
                                remarks = @remarks,
                                updated_by = @updated_by,
                                updated_at = GETDATE()
                        WHEN NOT MATCHED THEN 
                            INSERT (parent_id,  vehicle_id, warehouse_id, driver_name, prev_stock, quantity, remarks, created_by, created_at)
                            VALUES (@parent_id, @vehicle_id, @warehouse_id, @driver_name, @prev_stock, @quantity, @remarks, @created_by, GETDATE());
                    `);
                }
            }

            await transaction.commit();
            return { message: "All items inserted or updated successfully." };
        } catch (error) {
            await transaction.rollback();
            throw new Error(`Error inserting or updating multiple fuel distribution items: ${error.message}`);
        }
    }


    // Delete a record
    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().input("id", sql.Int, id).query(`DELETE FROM ${this.tablename} WHERE id = @id`);
            return result;
        } catch (error) {
            throw new Error(`Error deleting fuel distribution item: ${error.message}`);
        }
    }
}

module.exports = TankerFuelTransferItems;
