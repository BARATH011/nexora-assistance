const getConnection = require('../server');
const sql = require('mssql');

class Parameter {
    static tablename = "parameters";

    static async create(data, req) {
        try {
            const pool = await getConnection(req);

            const result = await pool.request()
                .input('code', sql.NVarChar(50), data.code)
                .input('parameter_type', sql.NVarChar(50), data.parameter_type)
                .input('category', sql.NVarChar(50), data.category)
                .input('parameter_name', sql.NVarChar(100), data.parameter_name)
                .input('uom_id', sql.Int, data.uom_id)  
                .input('remarks', sql.Text, data.remarks || null)
                .input('is_active', sql.TinyInt, data.is_active || 1)
                .input('created_by', sql.Int, data.created_by)
                .input('created_at', sql.DateTime, new Date())
                .query(`INSERT INTO ${this.tablename} (
                    code, parameter_type, category, parameter_name, uom_id, 
                    remarks, is_active, created_by, created_at
                ) VALUES (
                    @code, @parameter_type, @category, @parameter_name, @uom_id, 
                    @remarks, @is_active, @created_by, @created_at
                ); SELECT SCOPE_IDENTITY() AS id`);

            return result.recordset[0].id;
        } catch (error) {
            throw new Error(`Error creating Parameter: ${error.message}`);
        }
    }

    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT 
                id,
                code,
                parameter_type,
                category,
                parameter_name,
                uom_id,
                remarks,
                is_active,
                created_by,
                created_at,
                updated_by,
                updated_at
                FROM ${this.tablename}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching Parameters: ${error.message}`);
        }
    }

    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT 
                    id,
                    code,
                    parameter_type,
                    category,
                    parameter_name,
                    uom_id,
                    remarks,
                    is_active,
                    created_by,
                    created_at,
                    updated_by,
                    updated_at
                    FROM ${this.tablename} WHERE id = @id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching Parameter: ${error.message}`);
        }
    }

    static async getByCode(code, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('code', sql.NVarChar(50), code)
                .query(`SELECT id, code FROM ${this.tablename} WHERE code = @code`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching Parameter by code: ${error.message}`);
        }
    }

    static async update(id, data, req) {
        try {
            const pool = await getConnection(req);
   const uomId = data.uom ? parseInt(data.uom_id) : null;
            await pool.request()
                .input('id', sql.Int, id)
                .input('code', sql.NVarChar(50), data.code)
                .input('parameter_type', sql.NVarChar(50), data.parameter_type)
                .input('category', sql.NVarChar(50), data.category)
                .input('parameter_name', sql.NVarChar(100), data.parameter_name)
                .input('uom_id', sql.Int, data.uom_id)  
                .input('remarks', sql.Text, data.remarks || null)
                .input('is_active', sql.TinyInt, data.is_active)
                .input('updated_by', sql.Int, data.updated_by)
                .input('updated_at', sql.DateTime, new Date())
                .query(`UPDATE ${this.tablename} SET
                    code = @code,
                    parameter_type = @parameter_type,
                    category = @category,
                    parameter_name = @parameter_name,
                    uom_id = @uom_id,
                    remarks = @remarks,
                    is_active = @is_active,
                    updated_by = @updated_by,
                    updated_at = @updated_at
                    WHERE id = @id`);
        } catch (error) {
            throw new Error(`Error updating Parameter: ${error.message}`);
        }
    }

    static async getLastItem(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`
                SELECT TOP 1 code 
                FROM ${this.tablename}
                ORDER BY code DESC
            `);

            let lastParamCode = result.recordset[0]?.code || 'PARAM000000';
            const lastNumber = parseInt(lastParamCode.replace('PARAM', ''), 10);
            const nextNumber = (lastNumber + 1).toString().padStart(6, '0');
            return `PARAM${nextNumber}`;
        } catch (error) {
            throw new Error(`Error fetching last Parameter code: ${error.message}`);
        }
    }
}

module.exports = Parameter;