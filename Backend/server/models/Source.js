// models/Source.js
const getConnection = require('../server');
const sql = require('mssql');

class Source {
    static tablename = 'source';
    
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`SELECT id, source_code, source, is_active, created_by, updated_by, created_at, updated_at 
                        FROM ${this.tablename} 
                        ORDER BY id DESC`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching ${this.tablename} from the database: ${error.message}`);
        }
    }
    
    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT id, source_code, source, is_active, created_by, updated_by, created_at, updated_at 
                        FROM ${this.tablename} 
                        WHERE id = @id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching ${this.tablename} from the database: ${error.message}`);
        }
    }
    
    static async getAllDropDown(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`SELECT id, source_code, source 
                        FROM ${this.tablename} 
                        WHERE is_active = 1 
                        ORDER BY source`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all ${this.tablename} for dropdown: ${error.message}`);
        }
    }
    
    static async insert(sourceData, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('source_code', sql.NVarChar, sourceData.source_code)
                .input('source', sql.NVarChar, sourceData.source)
                .input('is_active', sql.TinyInt, sourceData.is_active !== undefined ? sourceData.is_active : 1)
                .input('created_by', sql.Int, sourceData.created_by)
                .query(`INSERT INTO ${this.tablename} (source_code, source, is_active, created_by) 
                        VALUES (@source_code, @source, @is_active, @created_by)`);
            return result;
        } catch (error) {
            throw new Error(`Error inserting ${this.tablename} data into the database: ${error.message}`);
        }
    }

    static async update(id, sourceData, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .input('source_code', sql.NVarChar, sourceData.source_code)
                .input('source', sql.NVarChar, sourceData.source)
                .input('is_active', sql.TinyInt, sourceData.is_active)
                .input('updated_by', sql.Int, sourceData.updated_by)
                .query(`UPDATE ${this.tablename} 
                        SET source_code = @source_code, 
                            source = @source, 
                            is_active = @is_active, 
                            updated_by = @updated_by,
                            updated_at = GETDATE() 
                        WHERE id = @id`);
            return result;
        } catch (error) {
            throw new Error(`Error updating ${this.tablename} data in the database: ${error.message}`);
        }
    }

    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
            return result;
        } catch (error) {
            throw new Error(`Error deleting ${this.tablename} data from the database: ${error.message}`);
        }
    }

   static async checkDuplicate(data, req) {
    try {
        console.log('Checking duplicate for data:', data);
        
        let query = `SELECT COUNT(*) AS count FROM ${this.tablename} 
                    WHERE (source_code = @source_code OR source = @source)`;
        
        // For update mode, exclude the current record
        if (data.id && data.id !== '' && data.id !== 0 && data.id !== 'null' && data.id !== null) {
            query += ` AND id != @id`;
        }

        const pool = await getConnection(req);
        const request = pool.request()
            .input('source_code', sql.NVarChar, data.source_code)
            .input('source', sql.NVarChar, data.source);
        
        if (data.id && data.id !== '' && data.id !== 0 && data.id !== 'null' && data.id !== null) {
            request.input('id', sql.Int, parseInt(data.id));
        }
        
        const result = await request.query(query);
        const count = result.recordset[0].count;
        
        console.log(`Found ${count} duplicate records`);
        console.log(`Query: ${query}`);
        console.log(`Parameters: source_code=${data.source_code}, source=${data.source}, id=${data.id}`);
        
    
        return count > 0;
    } catch (error) {
        throw new Error(`Error checking duplicate ${this.tablename}: ${error.message}`);
    }
}
}

module.exports = Source;