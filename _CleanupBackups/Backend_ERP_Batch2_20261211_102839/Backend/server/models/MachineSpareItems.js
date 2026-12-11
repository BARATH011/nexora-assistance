const getConnection = require('../server');
const sql = require('mssql');

class MachineSpareItems {
    static tablename = 'machine_spare_items';


    // Method to check if a specific record exists by machine_id and spec_id
    static async exists(machine_id, item_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('machine_id', sql.Int, machine_id)
                .input('item_id', sql.Int, item_id)
                .query(`SELECT id FROM ${this.tablename} WHERE machine_id = @machine_id AND item_id = @item_id`);

            return result.recordset.length > 0 ? result.recordset[0].id : null;
        } catch (error) {
            throw new Error(`Error checking if record exists: ${error.message}`);
        }
    }


    static async insertOrUpdate(data, user_id, req) {
        try {
            // Check if the record already exists
            const existingId = await MachineSpareItems.exists(data.machine_id, data.item_id, req);

            if (existingId && (data.item_id != '' || data.item_id != 0)) {
                // If it exists, update the record
                data.updated_by = user_id;
                return await this.update(existingId, data, req);
            } else {
                // Otherwise, create a new record
                data.created_by = user_id;
                return await this.create(data, req);
            }
        } catch (error) {
            throw new Error(`Error in insertOrUpdate operation: ${error.message}`);
        }
    }

    // Insert or Update Multiple MachineSpareItems records
    static async insertOrUpdateMultiple(machine_id, records, user_id, req) {
        try {
            const results = [];

            for (const record of records) {
                record.machine_id = machine_id;
                if (record.item_id != "") {
                    const result = await this.insertOrUpdate(record, user_id, req);
                    results.push(result);
                }
            }

            return results; // Return array of results (either ids for new records or updated record ids)
        } catch (error) {
            throw new Error(`Error in insertOrUpdateMultiple operation: ${error.message}`);
        }
    }

    // Create MachineSpareItems with duplicate check
    static async create(data, req) {
        try {
            // Check if a duplicate MachineSpareItems exists


            const pool = await getConnection(req);
            const result = await pool.request()
                .input('machine_id', sql.Int, data.machine_id)
                .input('item_id', sql.Int, data.item_id)
                .input('spare_life', sql.NVarChar, data.spare_life)
                .input('std_strokes_qty', sql.Int, data.std_strokes_qty)
                .input('life_comp', sql.NVarChar, data.life_comp)
                .input('created_by', sql.Int, data.created_by)
                .input('created_at', sql.DateTime, new Date())
                .query(`
          INSERT INTO ${this.tablename} (machine_id, item_id, spare_life, std_strokes_qty, life_comp, created_by, created_at)
          VALUES (@machine_id, @item_id, @spare_life, @std_strokes_qty, @life_comp, @created_by, @created_at);
          SELECT SCOPE_IDENTITY() AS id
        `);
            return result.recordset[0].id;
        } catch (error) {
            throw new Error(`${error.message}`);
        }
    }

    // Update MachineSpareItems with duplicate check
    static async update(id, data, req) {
        try {

            const pool = await getConnection(req);
            await pool.request()
                .input('id', sql.Int, id)
                .input('machine_id', sql.Int, data.machine_id)
                .input('item_id', sql.Int, data.item_id)
                .input('spare_life', sql.NVarChar, data.spare_life)
                .input('std_strokes_qty', sql.Int, data.std_strokes_qty)
                .input('life_comp', sql.NVarChar, data.life_comp)
                .input('updated_by', sql.Int, data.updated_by)
                .input('updated_at', sql.DateTime, new Date())
                .query(`
          UPDATE ${this.tablename} SET
            machine_id = @machine_id,
            item_id = @item_id,
            spare_life = @spare_life,
            std_strokes_qty = @std_strokes_qty,
            life_comp = @life_comp,
            updated_by = @updated_by,
            updated_at = @updated_at
          WHERE id = @id
        `);
            return id;
        } catch (error) {
            throw new Error(`Error updating MachineSpareItems record: ${error.message}`);
        }
    }

    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`
        SELECT A.id, A.machine_id, A.item_id, B.name as item_name, A.spare_life, A.std_strokes_qty, A.life_comp,
        FORMAT(A.created_at, 'yyyy-MM-dd') as created_at, 
        FORMAT(A.updated_at, 'yyyy-MM-dd') as updated_at 
        FROM ${this.tablename} AS A, items as B WHERE A.item_id = B.id
      `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching MachineSpareItems records: ${error.message}`);
        }
    }

    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT * FROM ${this.tablename} WHERE id = @id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching MachineSpareItems record: ${error.message}`);
        }
    }

    static async getByParentId(machine_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('machine_id', sql.Int, machine_id)
                .query(`SELECT A.id, A.machine_id, A.item_id, B.item_no, B.name as item_name, A.spare_life, A.std_strokes_qty, A.life_comp,
        FORMAT(A.created_at, 'yyyy-MM-dd') as created_at, 
        FORMAT(A.updated_at, 'yyyy-MM-dd') as updated_at 
        FROM ${this.tablename} AS A,  items as B WHERE A.item_id = B.id AND A.machine_id = @machine_id`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching MachineSpareItems record: ${error.message}`);
        }
    }

    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            await pool.request()
                .input('id', sql.Int, id)
                .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
        } catch (error) {
            throw new Error(`Error deleting MachineSpareItems record: ${error.message}`);
        }
    }
}

module.exports = MachineSpareItems;
