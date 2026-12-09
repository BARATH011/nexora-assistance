const getConnection = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');

class PMChecklist {
    static tableName = 'pm_checklist';

    static async checkDuplicate(data, req) {
        try {
            let query = `SELECT COUNT(*) AS count FROM ${this.tableName} WHERE  (name = @name or checklist_no = @checklist_no)`;
            if (data.id) {
                query += ` AND id != @id`; // Exclude current record in case of update
            }

            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, data.id || null)
                .input('checklist_no', sql.VarChar(sql.MAX), data.checklist_no.toString())
                .input('name', sql.VarChar(sql.MAX), data.name)
                .query(query);
            return result.recordset[0].count;
        } catch (error) {
            throw new Error(`Error fetching WareHouse by checkDuplicate: ${error.message}`);
        }
    }
    // Fetch all PM Checklists
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`SELECT * FROM ${this.tableName}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all PM Checklists: ${error.message}`);
        }
    }

    // Fetch a PM Checklist by ID
    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT * FROM ${this.tableName} WHERE id = @id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching PM Checklist by ID: ${error.message}`);
        }
    }

    // Fetch the last added PM Checklist
    static async getLastItem(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`SELECT TOP 1 * FROM ${this.tableName} ORDER BY id DESC`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching the last PM Checklist: ${error.message}`);
        }
    }

    // Insert or Update a PM Checklist
    static async insertOrUpdate(checklist, createdBy, req) {
        try {
            const pool = await getConnection(req);
            const request = pool.request();

            const result =  await request
                .input('id', sql.Int, checklist.id)
                .input('type_id', sql.Int, checklist.type_id || null)
                .input('checklist_type', sql.NVarChar(sql.MAX), checklist.checklist_type || null)
                .input('checklist_no', sql.NVarChar(50), checklist.checklist_no.toString() || null)
                .input('name', sql.NVarChar(sql.MAX), checklist.name)
                .input('freq_in_kmhr', sql.NVarChar(50), checklist.freq_in_kmhr || null)
                .input('freq_type', sql.NVarChar(50), checklist.freq_type || null)

                .input('frequency', sql.NVarChar(50), checklist.frequency || null)
                .input('service_km', sql.Float, checklist.service_km || null)

                .input('category_id', sql.Int, checklist.category_id || null)
                .input('prepared_by', sql.Int, checklist.prepared_by || null)
                .input('authorised_by', sql.Int, checklist.authorised_by || null)
                .input('remarks', sql.Text, checklist.remarks || null)
                .input('is_active', sql.TinyInt, checklist.is_active)
                .input('created_by', sql.Int, createdBy)
                .input('created_at', sql.DateTime, checklist.created_at || new Date())
                .input('updated_by', sql.Int, createdBy || null)
                .input('updated_at', sql.DateTime, checklist.updated_at || new Date())
                .query(`
                    MERGE ${this.tableName} AS target
                    USING (SELECT @id AS id) AS source
                    ON target.id = source.id
                    WHEN MATCHED THEN
                        UPDATE SET 
                            type_id = @type_id,
                            checklist_type = @checklist_type,
                            checklist_no = @checklist_no,
                            name = @name,
                            freq_in_kmhr = @freq_in_kmhr,
                            freq_type = @freq_type,
                            frequency = @frequency,
                            service_km = @service_km,
                            category_id = @category_id,
                            prepared_by = @prepared_by,
                            authorised_by = @authorised_by,
                            remarks = @remarks,
                            is_active = @is_active,
                            updated_by = @updated_by,
                            updated_at = @updated_at
                    WHEN NOT MATCHED THEN
                        INSERT (
                            type_id, checklist_type, checklist_no, name, freq_in_kmhr, freq_type, frequency, service_km, category_id, prepared_by, authorised_by, remarks, is_active, created_by, created_at
                        ) VALUES (
                            @type_id, @checklist_type, @checklist_no, @name, @freq_in_kmhr, @freq_type, @frequency, @service_km, @category_id, @prepared_by, @authorised_by, @remarks, @is_active, @created_by, @created_at
                        ); SELECT SCOPE_IDENTITY() AS id
                `);
                return result.recordset[0].id;
        } catch (error) {
            throw new Error(`Error inserting/updating PM Checklist: ${error.message}`);
        }
    }

    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            await pool.request()
                .input('id', sql.Int, id)
                .query(`DELETE FROM ${this.tableName} WHERE id = @id`);
        } catch (error) {
            throw new Error(`Error deleting ${this.tableName}  record: ${error.message}`);
        }
    }
}

module.exports = PMChecklist;
