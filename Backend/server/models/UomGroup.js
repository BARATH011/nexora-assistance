const  getConnection  = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');
 
class UomGroup {
    static tablename = 'uom_groups';

    static async create(costCenterData, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                 
                .input('name', sql.VarChar, costCenterData.name)
                .input('unit_of_measurement', sql.NVarChar, costCenterData.unit_of_measurement || null)
                .input('is_active', sql.TinyInt, costCenterData.is_active || 1)
                .input('created_by', sql.Int, costCenterData.created_by)
                
                .query(`INSERT INTO ${this.tablename}  (  name, unit_of_measurement, is_active,  created_by)
                        VALUES (  @name, @unit_of_measurement,  @is_active, @created_by)`);
            return result;
        } catch (error) {
            throw new Error(`Error creating uom groups: ${error.message}`);
        }
    }

    static async getById(id, req) {
        try {
            // id can come in as an array (e.g. a stale/duplicated query result),
            // text, or null/undefined from upstream data; only a clean integer
            // is ever a valid uom_groups id.
            const resolvedId = Array.isArray(id) ? id.find(v => v != null) : id;
            if (resolvedId === null || resolvedId === undefined || resolvedId === '' || isNaN(Number(resolvedId))) {
                return null;
            }

            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, Number(resolvedId))
                .query(`SELECT * FROM ${this.tablename}  WHERE id = @id`);
               // console.log('uom_groups',result.recordset[0]);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching uom groups by ID: ${error.message}`);
        }
    }

    static async getByName(name, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('name', sql.NVarChar, name)
                .query(`SELECT * FROM ${this.tablename}  WHERE name = @name`);
               // console.log('uom_groups',result.recordset[0]);
            return result.recordset[0].id;
        } catch (error) {
            throw new Error(`Error fetching uom groups by ID: ${error.message}`);
        }
    }

    static async getByIds(ids, req) {
        if (!ids || ids.length === 0) return [];
    
        try {
            const pool = await getConnection(req);
            
            // Convert array to a comma-separated string for SQL IN clause
            const idList = ids.join(',');
    
            const result = await pool.request()
                .query(`SELECT * FROM ${this.tablename} WHERE id IN (${idList})`);
            
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching vendors by IDs: ${error.message}`);
        }
    }

    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`SELECT * FROM ${this.tablename}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all uom groupss: ${error.message}`);
        }
    }

    static async getAllDropDown(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT id, name FROM ${this.tablename} WHERE is_active = 1 `);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all positions: ${error}`);
        }
    }

    static async update(id, costCenterData, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
               
                .input('name', sql.VarChar, costCenterData.name)
                .input('unit_of_measurement', sql.NVarChar, costCenterData.unit_of_measurement || null)
                .input('is_active', sql.TinyInt, costCenterData.is_active)
                .input('updated_by', sql.Int, costCenterData.updated_by)
                .query(`UPDATE ${this.tablename} 
                        SET name = @name, unit_of_measurement = @unit_of_measurement,  is_active = @is_active, updated_by = @updated_by
                        WHERE id = @id`);
            return result;
        } catch (error) {
            throw new Error(`Error updating uom groups: ${error.message}`);
        }
    }

    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query('DELETE FROM ${this.tablename}  WHERE id = @id');
            return result;
        } catch (error) {
            throw new Error(`Error deleting uom groups: ${error.message}`);
        }
    }

    static async checkDuplicate(data, req) {
        try {
            let query = `SELECT COUNT(*) AS count FROM ${this.tablename} WHERE  name = @name`;
            if (data.id) {
                query += ` AND id != @id`; // Exclude current record in case of update
            }

            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, data.id || null)
                .input('name', sql.VarChar(sql.MAX), data.name)
                .query(query);
            return result.recordset[0].count;
        } catch (error) {
            throw new Error(`Error fetching uom group by checkDuplicate: ${error.message}`);
        }
    }
}

module.exports = UomGroup;
