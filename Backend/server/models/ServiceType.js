// models/ServiceType.js
const getConnection = require('../server');
const sql = require('mssql');

class ServiceType {
    static tablename = 'service_type';

    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`SELECT * FROM ${this.tablename} WHERE is_deleted = 0 OR is_deleted IS NULL ORDER BY id DESC`);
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
                .query(`SELECT * FROM ${this.tablename} WHERE id = @id AND (is_deleted = 0 OR is_deleted IS NULL)`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching ${this.tablename} from the database: ${error.message}`);
        }
    }

    static async getAllDropDown(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`SELECT id, type_code, service_type_name as name FROM ${this.tablename} WHERE is_active = 1 AND (is_deleted = 0 OR is_deleted IS NULL) ORDER BY service_type_name`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all ${this.tablename} for dropdown: ${error.message}`);
        }
    }

    static async insert(serviceTypeData, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('type_code', sql.NVarChar, serviceTypeData.type_code)
                .input('service_type_name', sql.NVarChar, serviceTypeData.service_type_name)
                .input('is_active', sql.TinyInt, serviceTypeData.is_active !== undefined ? serviceTypeData.is_active : 1)
                .input('created_by', sql.Int, serviceTypeData.created_by)
                .query(`
                    INSERT INTO ${this.tablename} 
                    (type_code, service_type_name, is_active, created_by) 
                    VALUES (@type_code, @service_type_name, @is_active, @created_by)
                `);
            return result;
        } catch (error) {
            throw new Error(`Error inserting ${this.tablename} data into the database: ${error.message}`);
        }
    }

    static async update(id, serviceTypeData, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .input('type_code', sql.NVarChar, serviceTypeData.type_code)
                .input('service_type_name', sql.NVarChar, serviceTypeData.service_type_name)
                .input('is_active', sql.TinyInt, serviceTypeData.is_active)
                .input('updated_by', sql.Int, serviceTypeData.updated_by)
                .query(`
                    UPDATE ${this.tablename} 
                    SET 
                        type_code = @type_code, 
                        service_type_name = @service_type_name, 
                        is_active = @is_active, 
                        updated_by = @updated_by,
                        updated_at = GETDATE()
                    WHERE id = @id
                `);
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
                .query(`
                    UPDATE ${this.tablename} 
                    SET is_deleted = 1, 
                        deleted_at = GETDATE() 
                    WHERE id = @id
                `);
            return result;
        } catch (error) {
            throw new Error(`Error soft-deleting ${this.tablename} from the database: ${error.message}`);
        }
    }

    static async checkDuplicate(data, req) {
        try {
            let query = `SELECT COUNT(*) AS count FROM ${this.tablename} WHERE type_code = @type_code`;
            if (data.id) {
                query += ` AND id != @id`; // Exclude current record in case of update
            }

            const pool = await getConnection(req);
            const request = pool.request()
                .input('type_code', sql.NVarChar, data.type_code);
            
            if (data.id) {
                request.input('id', sql.Int, data.id);
            }
            
            const result = await request.query(query);
            return result.recordset[0].count > 0;
        } catch (error) {
            throw new Error(`Error checking duplicate ${this.tablename}: ${error.message}`);
        }
    }

    static async getByCode(type_code, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('type_code', sql.NVarChar, type_code)
                .query(`SELECT * FROM ${this.tablename} WHERE type_code = @type_code AND (is_deleted = 0 OR is_deleted IS NULL)`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching ${this.tablename} by code: ${error.message}`);
        }
    }

    static async getActive(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .query(`SELECT * FROM ${this.tablename} WHERE is_active = 1 AND (is_deleted = 0 OR is_deleted IS NULL) ORDER BY service_type_name`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching active ${this.tablename}: ${error.message}`);
        }
    }
}

module.exports = ServiceType;