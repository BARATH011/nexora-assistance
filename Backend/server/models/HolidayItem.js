// models/HolidayItems.js
const sql = require('mssql');
const getConnection = require('../server');

class HolidayItem {
    static tablename = 'holidays_items';

    constructor(data) {
        this.holiday_id = data.holiday_id;
        this.start_date = data.start_date;
        this.end_date = data.end_date;
        this.remarks = data.remarks;
        this.created_by = data.created_by;
        this.created_at = data.created_at;
        this.updated_by = data.updated_by;
        this.updated_at = data.updated_at;
    }

    static async insertOrUpdate(data, user_id,req) {
        const pool = await getConnection(req);
        const transaction = new sql.Transaction(pool);

        try {
            await transaction.begin();

            await transaction.request()
                .input('holiday_id', sql.Int, data.holiday_id)
                .input('start_date', sql.Date, data.start_date || null)
                .input('end_date', sql.Date, data.end_date || null)
                .input('remarks', sql.Text, data.remarks || null)
                .input('created_by', sql.Int, user_id)
                .input('created_at', sql.DateTime, new Date())
                .input('updated_by', sql.Int, user_id)
                .input('updated_at', sql.DateTime, new Date())
                .query(`
                    IF EXISTS (SELECT 1 FROM ${this.tablename} WHERE holiday_id = @holiday_id AND start_date = @start_date AND end_date = @end_date)
                    BEGIN
                        UPDATE ${this.tablename}
                        SET remarks = @remarks,
                            updated_by = @updated_by,
                            updated_at = @updated_at
                        WHERE holiday_id = @holiday_id AND start_date = @start_date AND end_date = @end_date;
                    END
                    ELSE
                    BEGIN
                        INSERT INTO ${this.tablename} (
                            holiday_id, start_date, end_date, remarks, created_by, created_at
                        ) VALUES (
                            @holiday_id, @start_date, @end_date, @remarks, @created_by, @created_at
                        );
                    END
                `);

            await transaction.commit();
            return { success: true, message: "Holiday item inserted or updated successfully" };
        } catch (error) {
            await transaction.rollback();
            throw new Error(`Transaction failed: ${error.message}`);
        }
    }

    static async getAll(req) {
        const pool = await getConnection(req);
        const result = await pool.request()
            .query(`SELECT * FROM ${this.tablename}`);
        return result.recordset;
    }

    static async getByHolidayId(holiday_id, req) {
        const pool = await getConnection(req);
        const result = await pool.request()
            .input('holiday_id', sql.Int, holiday_id)
            .query(`SELECT 
                [id]
                ,[holiday_id]
                ,FORMAT(start_date, 'yyyy-MM-dd') as [start_date]
                ,FORMAT(end_date, 'yyyy-MM-dd') as [end_date]
                ,[remarks]
                FROM ${this.tablename} WHERE holiday_id = @holiday_id`);
        return result.recordset;
    }

    static async deleteById(id, req) {
        const pool = await getConnection(req);
        await pool.request()
            .input('id', sql.Int, id)
            .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
        return { success: true, message: "Holiday item deleted successfully" };
    }

    static async insertOrUpdateMultiple(holiday_id, records, user_id, req) {
        const pool = await getConnection(req);
        const transaction = new sql.Transaction(pool);

        try {
            await transaction.begin();

            for (let data of records) {
                if (data.start_date != '') {
                    await transaction.request()
                        .input('holiday_id', sql.Int, holiday_id)
                        .input('start_date', sql.Date, data.start_date || null)
                        .input('end_date', sql.Date, data.end_date || null)
                        .input('remarks', sql.Text, data.remarks || null)
                        .input('created_by', sql.Int, user_id)
                        .input('created_at', sql.DateTime, new Date())
                        .input('updated_by', sql.Int, user_id)
                        .input('updated_at', sql.DateTime, new Date())
                        .query(`
                        IF EXISTS (SELECT 1 FROM ${this.tablename} WHERE holiday_id = @holiday_id AND start_date = @start_date AND end_date = @end_date)
                        BEGIN
                            UPDATE ${this.tablename}
                            SET remarks = @remarks,
                                updated_by = @updated_by,
                                updated_at = @updated_at
                            WHERE holiday_id = @holiday_id AND start_date = @start_date AND end_date = @end_date;
                        END
                        ELSE
                        BEGIN
                            INSERT INTO ${this.tablename} (
                                holiday_id, start_date, end_date, remarks, created_by, created_at
                            ) VALUES (
                                @holiday_id, @start_date, @end_date, @remarks, @created_by, @created_at
                            );
                        END
                    `);
                }
            }

            await transaction.commit();
            return { success: true, message: "Multiple holiday items inserted or updated successfully" };
        } catch (error) {
            await transaction.rollback();
            throw new Error(`Transaction failed: ${error.message}`);
        }
    }


}

module.exports = HolidayItem;
