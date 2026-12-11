const getConnection = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');

class JobEstimatesIndirect {
    static tablename = "job_estimates_indirect";

    // Get all records
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all job estimates direct records: ${error.message}`);
        }
    }

    // Get record by ID
    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input("id", sql.Int, id)
                .query(`SELECT * FROM ${this.tablename} WHERE id = @id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching job estimates direct record by ID: ${error.message}`);
        }
    }

    // Get records by Job Costing ID
    static async getByJobEstimateId(jobestimate_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input("jobestimate_id", sql.Int, jobestimate_id)
                .query(`SELECT A.*, B.sort_code as costcenter_code, B.name as costcenter_name FROM ${this.tablename} AS A LEFT JOIN cost_center as B ON A.costcenter_id = B.id WHERE A.jobestimate_id = @jobestimate_id`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching job estimates direct records by Job Costing ID: ${error.message}`);
        }
    }

    // Insert or Update a single record
    static async insertOrUpdate(data, req) {
        try {
            const pool = await getConnection(req);

            const result = await pool.request()
                .input("id", sql.Int, data.id)
                .input("jobestimate_id", sql.Int, data.jobestimate_id)
                .input("costcenter_id", sql.Int, data.costcenter_id)
                .input("unit", sql.NVarChar(50), data.unit)
                .input("quantity", sql.Float, data.quantity)
                .input("unit_price", sql.Float, data.unit_price)
                .input("total_cost", sql.Float, data.total_cost)
                .input("remarks", sql.Text, data.remarks)
                .input("created_by", sql.Int, data.created_by)
                .input("updated_by", sql.Int, data.updated_by || null)
                .input("created_at", sql.DateTime, data.created_at || new Date())
                .input("updated_at", sql.DateTime, data.updated_at || new Date())
                .query(`
                    MERGE ${this.tablename} AS target
                    USING (SELECT @id AS id) AS source
                    ON target.id = source.id
                    WHEN MATCHED THEN
                        UPDATE SET 
                            jobestimate_id = @jobestimate_id, costcenter_id = @costcenter_id, unit = @unit, quantity = @quantity,
                            unit_price = @unit_price, total_cost = @total_cost, remarks = @remarks,
                            updated_by = @updated_by, updated_at = @updated_at
                    WHEN NOT MATCHED THEN
                        INSERT (
                            jobestimate_id, costcenter_id, unit, quantity, unit_price, total_cost, remarks, 
                            created_by, created_at
                        ) VALUES (
                            @jobestimate_id, @costcenter_id, @unit, @quantity, @unit_price, @total_cost, @remarks, 
                            @created_by, @created_at
                        )
                    OUTPUT INSERTED.id;
                `);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error inserting or updating job estimates direct record: ${error.message}`);
        }
    }

    // Insert or Update multiple records
    static async insertOrUpdateMultiple(jobestimate_id, dataArray, userId, req) {
        try {
            if (!Array.isArray(dataArray) || dataArray.length === 0) {
                throw new Error("Input data must be a non-empty array.");
            }

            const pool = await getConnection(req);
            const transaction = new sql.Transaction(pool);

            await transaction.begin();

            for (const data of dataArray) {
                if (data.costcenter_id != "" && data.costcenter_id != null) {
                    await transaction.request()
                        .input("id", sql.Int, data.id)
                        .input("jobestimate_id", sql.Int, jobestimate_id)
                        .input("costcenter_id", sql.Int, data.costcenter_id)
                        .input("unit", sql.NVarChar(50), data.unit || null)
                        .input("quantity", sql.Float, data.quantity || null)
                        .input("unit_price", sql.Float, data.unit_price || null)
                        .input("total_cost", sql.Float, data.total_cost || null)
                        .input("remarks", sql.Text, data.remarks || null)
                        .input("created_by", sql.Int, userId)
                        .input("updated_by", sql.Int, userId || null)
                        .input("created_at", sql.DateTime, data.created_at || new Date())
                        .input("updated_at", sql.DateTime, data.updated_at || new Date())
                        .query(`
                        MERGE ${this.tablename} AS target
                        USING (SELECT @id AS id) AS source
                        ON target.id = source.id
                        WHEN MATCHED THEN
                            UPDATE SET 
                                jobestimate_id = @jobestimate_id, costcenter_id = @costcenter_id, unit = @unit, 
                                quantity = @quantity, unit_price = @unit_price, total_cost = @total_cost, 
                                remarks = @remarks, updated_by = @updated_by, updated_at = @updated_at
                        WHEN NOT MATCHED THEN
                            INSERT (
                                jobestimate_id, costcenter_id, unit, quantity, unit_price, total_cost, remarks, 
                                created_by, created_at
                            ) VALUES (
                                @jobestimate_id, @costcenter_id, @unit, @quantity, @unit_price, @total_cost, @remarks, 
                                @created_by, @created_at
                            );
                    `);
                }
            }
            await transaction.commit();
            return { success: true, message: "All records processed successfully." };
        } catch (error) {
            throw new Error(`Error in insertOrUpdateMultiple: ${error.message}`);
        }
    }

    // Delete a record by ID
    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            await pool.request()
                .input("id", sql.Int, id)
                .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
            return { success: true };
        } catch (error) {
            throw new Error(`Error deleting job estimates direct record: ${error.message}`);
        }
    }


}

module.exports = JobEstimatesIndirect;
