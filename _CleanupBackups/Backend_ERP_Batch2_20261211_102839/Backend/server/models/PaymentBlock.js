// models/PaymentBlock.js
const getConnection = require('../server');
const sql = require('mssql');

class PaymentBlock {
    static async getAll(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query('SELECT * FROM payment_block');
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching payment_block: ${error.message}`);
        }
    }

    static async getById(manufacturersId, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, manufacturersId)
                .query('SELECT * FROM payment_block WHERE id = @id');
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching payment_block with id ${manufacturersId}: ${error.message}`);
        }
    }

    static async insert(manufacturersData, req) {
        const { name, userId } = manufacturersData;
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('name', sql.NVarChar, name)
                .input('user_id', sql.Int, userId)
                .query('INSERT INTO payment_block (name, created_by) VALUES (@name, @user_id)');
            return result;
        } catch (error) {
            throw new Error(`Error inserting payment_block data into database: ${error.message}`);
        }
    }

    static async update(manufacturersId, manufacturersData, req) {
        const { name, userId } = manufacturersData;
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, manufacturersId)
                .input('name', sql.NVarChar, name)
                .input('user_id', sql.Int, userId)
                .query('UPDATE payment_block SET name = @name, updated_by =@user_id WHERE id = @id');
            return result;
        } catch (error) {
            throw new Error(`Error updating payment_block with id ${manufacturersId}: ${error.message}`);
        }
    }
}

module.exports = PaymentBlock;
