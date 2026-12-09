const getConnection = require('../server');
const sql = require('mssql');

class FaqMaster {
    static async getAll(req) {
        const pool = await getConnection(req);
        const result = await pool.request()
            .query(`SELECT id, category, question, answer FROM faq_master WHERE is_active = 1 ORDER BY id ASC`);
        return result.recordset;
    }

    static async create(data, userId, req) {
        const pool = await getConnection(req);
        await pool.request()
            .input('category', sql.NVarChar(100), data.category || null)
            .input('question', sql.NVarChar(500), data.question)
            .input('answer', sql.NVarChar(sql.MAX), data.answer)
            .input('created_by', sql.Int, userId)
            .query(`INSERT INTO faq_master (category, question, answer, created_by)
                    VALUES (@category, @question, @answer, @created_by)`);
    }

    static async update(id, data, userId, req) {
        const pool = await getConnection(req);
        await pool.request()
            .input('id', sql.Int, id)
            .input('category', sql.NVarChar(100), data.category || null)
            .input('question', sql.NVarChar(500), data.question)
            .input('answer', sql.NVarChar(sql.MAX), data.answer)
            .input('updated_by', sql.Int, userId)
            .query(`UPDATE faq_master
                    SET category = @category, question = @question, answer = @answer,
                        updated_by = @updated_by, updated_at = SYSDATETIME()
                    WHERE id = @id`);
    }

    static async remove(id, userId, req) {
        const pool = await getConnection(req);
        await pool.request()
            .input('id', sql.Int, id)
            .input('updated_by', sql.Int, userId)
            .query(`UPDATE faq_master SET is_active = 0, updated_by = @updated_by, updated_at = SYSDATETIME()
                    WHERE id = @id`);
    }
}

module.exports = FaqMaster;