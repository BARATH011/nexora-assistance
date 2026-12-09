// models/Holiday.js
const getConnection = require('../server');
const sql = require('mssql');

class Holiday {
    static tablename = "holidays";
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT * FROM ${this.tablename}`);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching holidays: ${error.message}`);
        }
    }

    static async getById(holidayId, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, holidayId)
                .query(`SELECT * FROM ${this.tablename} WHERE id = @id`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching holiday with id ${holidayId}: ${error.message}`);
        }
    }

   static async insert(holidayData, req) {
    const { name, userId } = holidayData;
    try {
        const pool = await getConnection(req);
        const result = await pool.request()
            .input('name', sql.NVarChar, name)
            .input('user_id', sql.Int, userId)
            .query(`INSERT INTO ${this.tablename} (name, created_by) 
                    VALUES (@name, @user_id);
                    SELECT SCOPE_IDENTITY() AS id;`);
        
        const insertedId = result.recordset[0].id;
        console.log("insertedId", insertedId);
        
        
        return {
            ...result,
            insertedId: insertedId
        };
    } catch (error) {
        throw new Error(`Error inserting holiday data into database: ${error.message}`);
    }
}

    static async update(holidayId, holidayData, req) {
        const { name, userId } = holidayData;
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, holidayId)
                .input('name', sql.NVarChar, name)
                .input('user_id', sql.Int, userId)
                .query(`UPDATE ${this.tablename} SET name = @name, updated_by =@user_id WHERE id = @id`);
            return result;
        } catch (error) {
            throw new Error(`Error updating holiday with id ${holidayId}: ${error.message}`);
        }
    }
}

module.exports = Holiday;
