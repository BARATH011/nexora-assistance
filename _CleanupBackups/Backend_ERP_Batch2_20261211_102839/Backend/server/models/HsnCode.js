const getConnection = require('../server');
const sql = require('mssql');

class HsnCode {
    static tableName = 'hsn_code';

    // Fetch all HSN codes
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`SELECT * FROM ${this.tableName} WHERE deleted_at IS NULL ORDER BY hsn_code`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all HSN codes: ${error.message}`);
        }
    }

    // Fetch an HSN code by ID
    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT * FROM ${this.tableName} WHERE id = @id AND deleted_at IS NULL`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching HSN code by ID: ${error.message}`);
        }
    }

    // Insert or Update HSN code
    static async insertOrUpdate(hsnCode, createdBy, req) {
        try {
            const pool = await getConnection(req);
            const transaction = new sql.Transaction(pool);
            await transaction.begin();

            const request = transaction.request();
            const result = await request
                .input('id', sql.Int, hsnCode.id || null)
                .input('hsn_code', sql.NVarChar(50), hsnCode.hsn_code)
                .input('hsn_description', sql.NVarChar(500), hsnCode.hsn_description || '')
                .input('is_active', sql.Int, hsnCode.is_active !== undefined ? hsnCode.is_active : 1)
                .input('created_by', sql.Int, createdBy)
                .input('created_at', sql.DateTime, new Date())
                .query(`
                    MERGE ${this.tableName} AS target
                    USING (SELECT @id AS id) AS source
                    ON target.id = source.id
                    WHEN MATCHED THEN
                        UPDATE SET 
                            hsn_code = @hsn_code,
                            hsn_description = @hsn_description,
                            is_active = @is_active,
                            updated_by = @created_by,
                            updated_at = @created_at
                    WHEN NOT MATCHED THEN
                        INSERT (
                            hsn_code, 
                            hsn_description, 
                            is_active, 
                            created_by, 
                            created_at
                        ) VALUES (
                            @hsn_code, 
                            @hsn_description, 
                            @is_active, 
                            @created_by, 
                            @created_at
                        )
                    OUTPUT inserted.id;
                `);

            await transaction.commit();
            
            if (result.recordset && result.recordset.length > 0) {
                return result.recordset[0].id;
            }
            return null;
        } catch (error) {
            throw new Error(`Error inserting/updating HSN code: ${error.message}`);
        }
    }

    // Soft delete an HSN code
    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            await pool.request()
                .input('id', sql.Int, id)
                .input('deleted_at', sql.DateTime, new Date())
                .query(`UPDATE ${this.tableName} SET deleted_at = @deleted_at WHERE id = @id`);
        } catch (error) {
            throw new Error(`Error deleting HSN code: ${error.message}`);
        }
    }

    // Hard delete (permanent)
    static async hardDelete(id, req) {
        try {
            const pool = await getConnection(req);
            await pool.request()
                .input('id', sql.Int, id)
                .query(`DELETE FROM ${this.tableName} WHERE id = @id`);
        } catch (error) {
            throw new Error(`Error permanently deleting HSN code: ${error.message}`);
        }
    }

    // Check for duplicate HSN code
    static async checkDuplicate(data, req) {
        try {
            let query = `SELECT TOP 1 * FROM ${this.tableName} WHERE hsn_code = @hsn_code AND deleted_at IS NULL`;
            
            if (data.id) {
                query += ` AND id != @id`;
            }

            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, data.id || null)
                .input('hsn_code', sql.NVarChar(50), data.hsn_code)
                .query(query);
            
            return result.recordset[0] || null;
        } catch (error) {
            throw new Error(`Error checking duplicate HSN code: ${error.message}`);
        }
    }

    // Get last item for next reference
    static async getLastItem(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`SELECT TOP 1 * FROM ${this.tableName} WHERE deleted_at IS NULL ORDER BY id DESC`);
            return result.recordset[0] || null;
        } catch (error) {
            throw new Error(`Error fetching last HSN code: ${error.message}`);
        }
    }

    // Get active HSN codes only
    static async getActiveHsnCodes(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`SELECT * FROM ${this.tableName} WHERE is_active = 1 AND deleted_at IS NULL ORDER BY hsn_code`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching active HSN codes: ${error.message}`);
        }
    }

    // Search HSN codes by code or description
    static async search(searchTerm, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('searchTerm', sql.NVarChar(100), `%${searchTerm}%`)
                .query(`SELECT * FROM ${this.tableName} 
                       WHERE (hsn_code LIKE @searchTerm 
                       OR hsn_description LIKE @searchTerm)
                       AND deleted_at IS NULL
                       ORDER BY hsn_code`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error searching HSN codes: ${error.message}`);
        }
    }

    // Bulk insert HSN codes
    static async bulkInsert(hsnCodes, createdBy, req) {
        try {
            const pool = await getConnection(req);
            const transaction = new sql.Transaction(pool);
            await transaction.begin();

            for (const hsnCode of hsnCodes) {
                const request = transaction.request();
                await request
                    .input('hsn_code', sql.NVarChar(50), hsnCode.hsn_code)
                    .input('hsn_description', sql.NVarChar(500), hsnCode.hsn_description || '')
                    .input('is_active', sql.Int, hsnCode.is_active !== undefined ? hsnCode.is_active : 1)
                    .input('created_by', sql.Int, createdBy)
                    .input('created_at', sql.DateTime, new Date())
                    .query(`
                        INSERT INTO ${this.tableName} (
                            hsn_code, 
                            hsn_description, 
                            is_active, 
                            created_by, 
                            created_at
                        ) VALUES (
                            @hsn_code, 
                            @hsn_description, 
                            @is_active, 
                            @created_by, 
                            @created_at
                        )
                    `);
            }

            await transaction.commit();
            return true;
        } catch (error) {
            throw new Error(`Error bulk inserting HSN codes: ${error.message}`);
        }
    }
}

module.exports = HsnCode;