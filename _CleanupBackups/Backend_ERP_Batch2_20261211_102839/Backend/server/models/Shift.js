const getConnection = require('../server');
const sql = require('mssql');

class Shift {
    static tablename = "shift";
    static async create(data, req) {
        try {
            const pool = await getConnection(req);

            const result = await pool.request()
                .input('code', sql.NVarChar(50), data.code)
                .input('name', sql.NVarChar(sql.MAX), data.name || null)
                .input('description', sql.NVarChar(sql.MAX), data.description || null)
                .input('start_time', sql.Int, data.start_time || null)
                .input('end_time', sql.Int, data.end_time || null)
                .input('lunch_time', sql.Int, data.lunch_time || null)
                .input('remarks', sql.Text, data.remarks || null)
                .input('is_active', sql.TinyInt, data.is_active || 1)
                .input('created_by', sql.Int, data.created_by)
                .input('created_at', sql.DateTime, new Date())
                .query(`INSERT INTO ${this.tablename} (
                    code, name, description, start_time, end_time, lunch_time, remarks, is_active, created_by, created_at
                ) VALUES (
                    @code, @name, @description, @start_time, @end_time, @lunch_time, @remarks, @is_active, @created_by, @created_at
                ); SELECT SCOPE_IDENTITY() AS id`);

            return result.recordset[0].id;
        } catch (error) {
            throw new Error(`Error creating Shift: ${error.message}`);
        }
    }


    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT 
                id,
                code,
                name,
                description,
                RIGHT('0' + CAST(start_time / 60 AS VARCHAR(2)), 2) + ':' + RIGHT('0' + CAST(start_time % 60 AS VARCHAR(2)), 2) AS start_time,
                RIGHT('0' + CAST(end_time / 60 AS VARCHAR(2)), 2) + ':' + RIGHT('0' + CAST(end_time % 60 AS VARCHAR(2)), 2) AS end_time,
                RIGHT('0' + CAST(lunch_time / 60 AS VARCHAR(2)), 2) + ':' + RIGHT('0' + CAST(lunch_time % 60 AS VARCHAR(2)), 2) AS lunch_time,
                remarks,
                is_active,
                created_by,
                created_at,
                updated_by,
                updated_at
                FROM ${this.tablename}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching Shifts: ${error.message}`);
        }
    }

    static async getById(id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT   id,
                    code,
                    name,
                    description,
                    RIGHT('0' + CAST(start_time / 60 AS VARCHAR(2)), 2) + ':' + RIGHT('0' + CAST(start_time % 60 AS VARCHAR(2)), 2) AS start_time,
                    RIGHT('0' + CAST(end_time / 60 AS VARCHAR(2)), 2) + ':' + RIGHT('0' + CAST(end_time % 60 AS VARCHAR(2)), 2) AS end_time,
                    RIGHT('0' + CAST(lunch_time / 60 AS VARCHAR(2)), 2) + ':' + RIGHT('0' + CAST(lunch_time % 60 AS VARCHAR(2)), 2) AS lunch_time,
                    remarks,
                    is_active,
                    created_by,
                    created_at,
                    updated_by,
                    updated_at FROM ${this.tablename} WHERE id = @id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching Shift: ${error.message}`);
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
            throw new Error(`Error fetching Shift by code: ${error.message}`);
        }
    }

    static async update(id, data, req) {
        try {
            const pool = await getConnection(req);



            // Proceed with the update if no duplicate code is found
            await pool.request()
                .input('id', sql.Int, id)
                .input('code', sql.NVarChar(50), data.code)
                .input('name', sql.NVarChar(sql.MAX), data.name || null)
                .input('description', sql.NVarChar(sql.MAX), data.description || null)
                .input('start_time', sql.Int, data.start_time || null)
                .input('end_time', sql.Int, data.end_time || null)
                .input('lunch_time', sql.Int, data.lunch_time || null)
                .input('remarks', sql.Text, data.remarks || null)
                .input('is_active', sql.TinyInt, data.is_active)
                .input('updated_by', sql.Int, data.updated_by)
                .input('updated_at', sql.DateTime, new Date())
                .query(`UPDATE ${this.tablename} SET
                    code = @code, 
                    name = @name, 
                    description = @description, 
                    start_time = @start_time, 
                    end_time = @end_time, 
                    lunch_time = @lunch_time, 
                    remarks = @remarks, 
                    is_active = @is_active,
                    updated_by = @updated_by, 
                    updated_at = @updated_at
                    WHERE id = @id`);
        } catch (error) {
            throw new Error(`Error updating Shift: ${error.message}`);
        }
    }


    static async delete(id, req) {
        try {
            const pool = await getConnection(req);
            await pool.request()
                .input('id', sql.Int, id)
                .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
        } catch (error) {
            throw new Error(`Error deleting Shift: ${error.message}`);
        }
    }

    static async getAllDropDown( req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT id, name FROM ${this.tablename} WHERE is_active = 1`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching active Shifts: ${error.message}`);
        }
    }

    static async getLastItem(req) {
        try {
            const pool = await getConnection(req); // Your database connection
            const result = await pool.request().query(`
          SELECT TOP 1 code 
          FROM ${this.tablename}
          ORDER BY code DESC
        `);

            let lastSpecNo = result.recordset[0]?.code || 'SHFT000000';
            const lastNumber = parseInt(lastSpecNo.replace('SHFT', ''), 10);
            const nextNumber = (lastNumber + 1).toString().padStart(6, '0'); // Pad the number with leading zeros
            return `SHFT${nextNumber}`;
        } catch (error) {
            throw new Error(`Error fetching TechnicalSpecification by code: ${error.message}`);
        }
    };
}

module.exports = Shift;
