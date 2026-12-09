// models/pay_period.js
const sql = require('mssql');
const getConnection = require('../server'); // Assuming you have a server module for database connection

class PayPeriod {
    static tablename = 'pay_period';

    constructor(data) {
        this.pay_period_code = data.pay_period_code;
        this.name = data.name;
        this.from_date = data.from_date;
        this.to_date = data.to_date;
        this.pay_month = data.pay_month;
        this.no_of_workingdays = data.no_of_workingdays;
        this.remarks = data.remarks;
        this.is_active = data.is_active;
        this.created_by = data.created_by;
        this.created_at = data.created_at;
        this.updated_by = data.updated_by;
        this.updated_at = data.updated_at;
    }

    static async isDuplicate(code, name, id = null, req) {
        try {
            const pool = await getConnection(req);
            let query = `SELECT COUNT(*) AS count FROM ${this.tablename} WHERE (pay_period_code = @code OR name = @name)`;
            if (id) {
                query += ` AND id != @id`;
            }

            const result = await pool.request()
                .input('code', sql.NVarChar, code.toString())
                .input('name', sql.NVarChar, name)
                .input('id', sql.Int, id || null)
                .query(query);

            return result.recordset[0].count > 0; // Returns true if a duplicate exists
        } catch (error) {
            throw new Error(`Error checking for duplicates: ${error.message}`);
        }
    }

    static async create(data, req) {
        try {
            const isDuplicate = await PayPeriod.isDuplicate(data.pay_period_code, data.name, null, req);
            if (isDuplicate) {
                throw new Error('A PayPeriod with the same code or name already exists.');
            }

            const pool = await getConnection(req);
            const result = await pool.request()
                .input('pay_period_code', sql.NVarChar(50), data.pay_period_code)
                .input('name', sql.NVarChar(sql.MAX), data.name)
                .input('from_date', sql.Date, data.from_date || null)
                .input('to_date', sql.Date, data.to_date || null)
                .input('pay_month', sql.NVarChar(50), data.pay_month || null)
                .input('no_of_workingdays', sql.Int, data.no_of_workingdays || null)
                .input('remarks', sql.Text, data.remarks || null)
                .input('is_active', sql.TinyInt, data.is_active || 1)
                .input('created_by', sql.Int, data.created_by)
                .input('created_at', sql.DateTime, new Date())
                .query(`
                    INSERT INTO ${this.tablename} (
                        pay_period_code, name, from_date, to_date, pay_month,
                        no_of_workingdays, remarks, is_active, created_by, created_at
                    ) VALUES (
                        @pay_period_code, @name, @from_date, @to_date, @pay_month,
                        @no_of_workingdays, @remarks, @is_active, @created_by, @created_at
                    );
                
            `);
            return result;
        } catch (error) {
            throw new Error(`${error.message}`);
        }
    }

    static async update(id, data, req) {
        try {

            const isDuplicate = await PayPeriod.isDuplicate(data.pay_period_code, data.name, id, req);
            if (isDuplicate) {
                throw new Error('A PayPeriod with the same code or name already exists.');
            }

            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .input('pay_period_code', sql.NVarChar(50), data.pay_period_code)
                .input('name', sql.NVarChar(sql.MAX), data.name)
                .input('from_date', sql.Date, data.from_date || null)
                .input('to_date', sql.Date, data.to_date || null)
                .input('pay_month', sql.NVarChar(50), data.pay_month || null)
                .input('no_of_workingdays', sql.Int, data.no_of_workingdays || null)
                .input('remarks', sql.Text, data.remarks || null)
                .input('is_active', sql.TinyInt, data.is_active || 1)
                .input('updated_by', sql.Int, data.updated_by)
                .input('updated_at', sql.DateTime, new Date())
                .query(`
                IF EXISTS (SELECT 1 FROM ${this.tablename} WHERE id = @id)
                BEGIN
                    UPDATE ${this.tablename}
                    SET name = @name,
                        pay_period_code = @pay_period_code,
                        from_date = @from_date,
                        to_date = @to_date,
                        pay_month = @pay_month,
                        no_of_workingdays = @no_of_workingdays,
                        remarks = @remarks,
                        is_active = @is_active,
                        updated_by = @updated_by,
                        updated_at = @updated_at
                    WHERE id = @id;
                END
               
            `);
            return result;
        } catch (error) {
            throw new Error(`${error.message}`);
        }
    }

    static async insertOrUpdate(data, user_id, req) {
        const pool = await getConnection(req);
        const transaction = new sql.Transaction(pool);

        try {
            await transaction.begin();

            await transaction.request()
                .input('pay_period_code', sql.NVarChar(50), data.pay_period_code)
                .input('name', sql.NVarChar(sql.MAX), data.name)
                .input('from_date', sql.Date, data.from_date || null)
                .input('to_date', sql.Date, data.to_date || null)
                .input('pay_month', sql.NVarChar(50), data.pay_month || null)
                .input('no_of_workingdays', sql.Int, data.no_of_workingdays || null)
                .input('remarks', sql.Text, data.remarks || null)
                .input('is_active', sql.TinyInt, data.is_active || 1)
                .input('created_by', sql.Int, user_id)
                .input('created_at', sql.DateTime, new Date())
                .input('updated_by', sql.Int, user_id)
                .input('updated_at', sql.DateTime, new Date())
                .query(`
                    IF EXISTS (SELECT 1 FROM ${this.tablename} WHERE pay_period_code = @pay_period_code)
                    BEGIN
                        UPDATE ${this.tablename}
                        SET name = @name,
                            from_date = @from_date,
                            to_date = @to_date,
                            pay_month = @pay_month,
                            no_of_workingdays = @no_of_workingdays,
                            remarks = @remarks,
                            is_active = @is_active,
                            updated_by = @updated_by,
                            updated_at = @updated_at
                        WHERE pay_period_code = @pay_period_code;
                    END
                    ELSE
                    BEGIN
                        INSERT INTO ${this.tablename} (
                            pay_period_code, name, from_date, to_date, pay_month,
                            no_of_workingdays, remarks, is_active, created_by, created_at
                        ) VALUES (
                            @pay_period_code, @name, @from_date, @to_date, @pay_month,
                            @no_of_workingdays, @remarks, @is_active, @created_by, @created_at
                        );
                    END
                `);

            await transaction.commit();
            return { success: true, message: "Record inserted or updated successfully" };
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

    static async getAllDropDown(req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request().query(`SELECT id, name FROM  ${this.tablename} WHERE is_active=1`);
            //  console.log("contry:",result.recordset);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching all positions: ${error.message}`);
        }
    }

    static async getById(id, req) {
        const pool = await getConnection(req);
        const result = await pool.request()
            .input('id', sql.Int, id)
            .query(`SELECT [id]
      ,[pay_period_code]
      ,[name]
      ,FORMAT(from_date, 'yyyy-MM-dd') as [from_date]
      ,FORMAT(to_date, 'yyyy-MM-dd') as [to_date]
      ,[pay_month]
      ,[no_of_workingdays]
      ,[remarks]
      ,[is_active] FROM ${this.tablename} WHERE id = @id`);
        return result.recordset[0];
    }

    static async deleteById(id, req) {
        const pool = await getConnection(req);
        await pool.request()
            .input('id', sql.Int, id)
            .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
        return { success: true, message: "Record deleted successfully" };
    }
}

module.exports = PayPeriod;
