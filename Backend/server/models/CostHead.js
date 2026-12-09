const getConnection = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');

class CostHead {
    static tablename = "cost_heads";

    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all cost_heads: ${error.message}`);
        }
    }

    static async getAllDropDown(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT id, name FROM ${this.tablename} where is_active=1`);
            //  console.log("contry:",result.recordset);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all cost_heads: ${error.message}`);
        }
    }

    static async getBySelected(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT id, name, cost_type, selected, is_active FROM ${this.tablename} where is_active=1 and selected =1`);
            //  console.log("contry:",result.recordset);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all cost_heads: ${error.message}`);
        }
    }

    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool
                .request()
                .input("id", sql.Int, id)
                .query(`SELECT [id], [cost_type], [name], [remarks], [is_active], [selected], [created_by], [created_at], [updated_by], [updated_at] FROM ${this.tablename} WHERE id = @id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching costheads by ID: ${error.message}`);
        }
    }

    static async insertOrUpdate(data, userId, req) {
        try {
            const pool = await getConnection(req);
            const request = pool.request();

            request
                .input("id", sql.Int, data.id || null)
                .input("cost_type", sql.NVarChar(50), data.cost_type || null)
                .input("name", sql.NVarChar, data.name || null)
                .input("remarks", sql.NVarChar, data.remarks || null)
                .input("is_active", sql.Int, data.is_active || null)
                .input("selected", sql.Int, data.selected || null)
                .input("created_by", sql.Int, data.id ? null : userId)
                .input("created_at", sql.DateTime, data.id ? null : new Date())
                .input("updated_by", sql.Int, data.id ? userId : null)
                .input("updated_at", sql.DateTime, data.id ? new Date() : null);

            const query = `
                MERGE INTO ${this.tablename} AS Target
                USING (SELECT @id AS id) AS Source
                ON Target.id = Source.id
                WHEN MATCHED THEN 
                  UPDATE SET
                   selected = @selected,
                    cost_type = @cost_type,
                    name = @name,
                    remarks = @remarks,
                    is_active = @is_active,
                    updated_by = @updated_by,
                    updated_at = GETDATE()
                WHEN NOT MATCHED THEN 
                  INSERT (cost_type, name, remarks, is_active, created_by, created_at, selected)
                  VALUES (@cost_type, @name, @remarks, @is_active, @created_by, GETDATE(), @selected);
                SELECT SCOPE_IDENTITY() AS id;
            `;

            const result = await request.query(query);
            return data.id || result.recordset[0]?.id || null;
        } catch (error) {
            throw new Error(`Error inserting or updating costheads: ${error.message}`);
        }
    }

    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            await pool.request().input("id", sql.Int, id).query(`DELETE FROM ${this.tablename} WHERE id = @id`);
            return { success: true };
        } catch (error) {
            throw new Error(`Error deleting costheads: ${error.message}`);
        }
    }

    static async checkDuplicate(data, req) {
        try {
            let query = `SELECT COUNT(*) AS count FROM ${this.tablename} WHERE  (name = @name or cost_type = @cost_type)`;
            if (data.id) {
                query += ` AND id != @id`; // Exclude current record in case of update
            }

            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, data.id || null)
                .input('cost_type', sql.VarChar(sql.MAX), data.cost_type)
                .input('name', sql.VarChar(sql.MAX), data.name)
                .query(query);
            return result.recordset[0].count;
        } catch (error) {
            throw new Error(`Error fetching ${this.tablename} by checkDuplicate: ${error.message}`);
        }
    }



    static async insertOrUpdateMultiple(records, userId, req) {
        const pool = await getConnection(req);
        const transaction = new sql.Transaction(pool);

        try {
            console.log("Starting transaction for cost heads:", records);
            await transaction.begin();

            for (const data of records) {

                try {
                    const request = await transaction.request()
                        .input("id", sql.Int, data.id || null)
                        .input("cost_type", sql.NVarChar(50), data.cost_type || null)
                        .input("name", sql.NVarChar, data.name || null)
                        .input("remarks", sql.NVarChar, data.remarks || null)
                        .input("is_active", sql.Int, data.is_active || null)
                        .input("selected", sql.Int, data.selected || null)
                        .input("created_by", sql.Int, data.id ? null : userId)
                        .input("created_at", sql.DateTime, data.id ? null : new Date())
                        .input("updated_by", sql.Int, data.id ? userId : null)
                        .input("updated_at", sql.DateTime, data.id ? new Date() : null);

                    const query = `
                MERGE INTO ${this.tablename} AS Target
                USING (SELECT @id AS id) AS Source
                ON Target.id = Source.id
                WHEN MATCHED THEN 
                  UPDATE SET
                   selected = @selected,
                    cost_type = @cost_type,
                    name = @name,
                    remarks = @remarks,
                    is_active = @is_active,
                    updated_by = @updated_by,
                    updated_at = GETDATE()
                WHEN NOT MATCHED THEN 
                  INSERT (cost_type, name, remarks, is_active, created_by, created_at, selected)
                  VALUES (@cost_type, @name, @remarks, @is_active, @created_by, GETDATE(), @selected);
                SELECT SCOPE_IDENTITY() AS id;
            `;

                    const result = await request.query(query);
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


    static async getByCostType(type, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('type', sql.NVarChar, type)
                .query(`SELECT * FROM ${this.tablename} where cost_type = @type and selected = 1`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all ${this.tablename}: ${error.message}`);
        }
    }

}

module.exports = CostHead;
