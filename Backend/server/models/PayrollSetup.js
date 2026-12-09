// models/payroll_setup.js
const sql = require('mssql');
const getConnection = require('../server');
const moment = require('moment-timezone');
require('dotenv').config();

class PayrollSetup {
    static tablename = 'payroll_setup';

    constructor(data) {
        this.no_of_hours_per_day = data.no_of_hours_per_day;
        this.start_time = data.start_time;
        this.end_time = data.end_time;
        this.lunch_start_time = data.lunch_start_time;
        this.lunch_end_time = data.lunch_end_time;
        this.social_insurance_ec = data.social_insurance_ec;
        this.social_insurance_ec1 = data.social_insurance_ec1;
        this.weekdays_ot_allow_factor = data.weekdays_ot_allow_factor;
        this.weekdays_ot_allow_factor1 = data.weekdays_ot_allow_factor1;
        this.night_duty_allow_factor = data.night_duty_allow_factor;
        this.social_insurance_deduction = data.social_insurance_deduction;
        this.salary_pay_account = data.salary_pay_account;
        this.ot_account_code = data.ot_account_code;
        this.remarks = data.remarks;
        this.is_active = data.is_active;
        this.created_by = data.created_by;
        this.created_at = data.created_at;
        this.updated_by = data.updated_by;
        this.updated_at = data.updated_at;
    }

    // Retrieve all payroll setup records
    static async getAll(req) {
        const pool = await getConnection(req);
        try {
            const result = await pool.request()
                .query(`SELECT * FROM ${this.tablename}`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Failed to retrieve records: ${error.message}`);
        }
    }

    // Retrieve a payroll setup record by ID
    static async getById(id, req) {
        const pool = await getConnection(req);
        try {
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`SELECT * FROM ${this.tablename} WHERE id = @id`);
            return result.recordset[0] || null;
        } catch (error) {
            throw new Error(`Failed to retrieve record with id ${id}: ${error.message}`);
        }
    }

    // Create a new payroll setup record
    static async create(record, user_id, req) {
        const pool = await getConnection(req);
        try {
            let start_time = '';
            if (record.start_time != "") {
                start_time = await this.convertToHHMMSS(record.start_time);
            }
            let end_time = '';
            if (record.start_time != "") {
                end_time = await this.convertToHHMMSS(record.end_time);
            }
            let lunch_start_time = '';
            if (record.lunch_start_time != "") {
                lunch_start_time = await this.convertToHHMMSS(record.lunch_start_time);
            }
            let lunch_end_time = '';
            if (record.lunch_end_time != "") {
                lunch_end_time = await this.convertToHHMMSS(record.lunch_end_time);
            }

            const result = await pool.request()
                .input('no_of_hours_per_day', sql.Int, record.no_of_hours_per_day || null)
                .input('start_time', sql.NVarChar(8), start_time || null)
                .input('end_time', sql.NVarChar(8), end_time || null)
                .input('lunch_start_time', sql.NVarChar(8), lunch_start_time || null)
                .input('lunch_end_time', sql.NVarChar(8), lunch_end_time || null)
                .input('social_insurance_ec', sql.NVarChar(50), record.social_insurance_ec || null)
                .input('social_insurance_ec1', sql.NVarChar(50), record.social_insurance_ec1 || null)
                .input('weekdays_ot_allow_factor', sql.NVarChar(50), record.weekdays_ot_allow_factor || null)
                .input('weekdays_ot_allow_factor1', sql.NVarChar(50), record.weekdays_ot_allow_factor1 || null)
                .input('night_duty_allow_factor', sql.NVarChar(50), record.night_duty_allow_factor || null)
                .input('social_insurance_deduction', sql.NVarChar(50), record.social_insurance_deduction || null)
                .input('salary_pay_account', sql.NVarChar(50), record.salary_pay_account || null)
                .input('ot_account_code', sql.NVarChar(50), record.ot_account_code || null)
                .input('week_end', sql.NVarChar, record.week_end || null)
                .input('weekend_ot_allow_factor', sql.NVarChar, record.weekend_ot_allow_factor || null)
                .input('remarks', sql.Text, record.remarks || null)
                .input('is_active', sql.TinyInt, record.is_active || 0)
                .input('created_by', sql.Int, user_id)
                .input('created_at', sql.DateTime, new Date())
                .query(`
                    INSERT INTO ${this.tablename} (
                        no_of_hours_per_day, start_time, end_time, lunch_start_time, lunch_end_time,
                        social_insurance_ec, social_insurance_ec1, weekdays_ot_allow_factor,
                        weekdays_ot_allow_factor1, night_duty_allow_factor, social_insurance_deduction,
                        salary_pay_account, ot_account_code, remarks, is_active, created_by, created_at, week_end, weekend_ot_allow_factor
                    )
                    VALUES (
                        @no_of_hours_per_day, @start_time, @end_time, @lunch_start_time, @lunch_end_time,
                        @social_insurance_ec, @social_insurance_ec1, @weekdays_ot_allow_factor,
                        @weekdays_ot_allow_factor1, @night_duty_allow_factor, @social_insurance_deduction,
                        @salary_pay_account, @ot_account_code, @remarks, @is_active, @created_by, @created_at, @week_end, @weekend_ot_allow_factor
                    );
                    SELECT SCOPE_IDENTITY() AS id;
                `);
            return { id: result.recordset[0].id, message: "Payroll setup record created successfully" };
        } catch (error) {
            throw new Error(`Failed to create payroll setup record: ${error.message}`);
        }
    }

    // Update an existing payroll setup record by ID
    static async update(id, record, user_id, req) {
        const pool = await getConnection(req);
        try {
            let start_time = '';
            if (record.start_time != "") {
                start_time = await this.convertToHHMMSS(record.start_time);
            }
            let end_time = '';
            if (record.start_time != "") {
                end_time = await this.convertToHHMMSS(record.end_time);
            }
            let lunch_start_time = '';
            if (record.lunch_start_time != "") {
                lunch_start_time = await this.convertToHHMMSS(record.lunch_start_time);
            }
            let lunch_end_time = '';
            if (record.lunch_end_time != "") {
                lunch_end_time = await this.convertToHHMMSS(record.lunch_end_time);
            }
            let grace_time = '';
            if (record.grace_time != "") {
                grace_time = await this.convertToHHMMSS(record.grace_time);
            }
            const result = await pool.request()
                .input('id', sql.Int, id)
                .input('no_of_hours_per_day', sql.Int, record.no_of_hours_per_day || null)
                .input('start_time', sql.NVarChar(8), start_time || null)
                .input('end_time', sql.NVarChar(8), end_time || null)
                .input('lunch_start_time', sql.NVarChar(8), lunch_start_time || null)
                .input('lunch_end_time', sql.NVarChar(8), lunch_end_time || null)
                .input('grace_time', sql.NVarChar(8), grace_time || null)
                .input('social_insurance_ec', sql.NVarChar(50), record.social_insurance_ec || null)
                .input('social_insurance_ec1', sql.NVarChar(50), record.social_insurance_ec1 || null)
                .input('weekdays_ot_allow_factor', sql.NVarChar(50), record.weekdays_ot_allow_factor || null)
                .input('weekdays_ot_allow_factor1', sql.NVarChar(50), record.weekdays_ot_allow_factor1 || null)
                .input('night_duty_allow_factor', sql.NVarChar(50), record.night_duty_allow_factor || null)
                .input('social_insurance_deduction', sql.NVarChar(50), record.social_insurance_deduction || null)
                .input('salary_pay_account', sql.NVarChar(50), record.salary_pay_account || null)
                .input('ot_account_code', sql.NVarChar(50), record.ot_account_code || null)
                .input('week_end', sql.NVarChar, record.week_end || null)
                .input('weekend_ot_allow_factor', sql.NVarChar, record.weekend_ot_allow_factor || null)
                .input('remarks', sql.Text, record.remarks || null)
                .input('is_active', sql.TinyInt, record.is_active || 0)
                .input('updated_by', sql.Int, user_id)
                .input('updated_at', sql.DateTime, new Date())
                .query(`
                    UPDATE ${this.tablename}
                    SET no_of_hours_per_day = @no_of_hours_per_day,
                        start_time = @start_time,
                        end_time = @end_time,
                        lunch_start_time = @lunch_start_time,
                        lunch_end_time = @lunch_end_time,
                        grace_time = @grace_time,
                        social_insurance_ec = @social_insurance_ec,
                        social_insurance_ec1 = @social_insurance_ec1,
                        weekdays_ot_allow_factor = @weekdays_ot_allow_factor,
                        weekdays_ot_allow_factor1 = @weekdays_ot_allow_factor1,
                        night_duty_allow_factor = @night_duty_allow_factor,
                        social_insurance_deduction = @social_insurance_deduction,
                        salary_pay_account = @salary_pay_account,
                        ot_account_code = @ot_account_code,
                        week_end = @week_end,
                        weekend_ot_allow_factor = @weekend_ot_allow_factor,
                        remarks = @remarks,
                        is_active = @is_active,
                        updated_by = @updated_by,
                        updated_at = @updated_at
                    WHERE id = @id;
                `);
            return { success: true, message: "Payroll setup record updated successfully" };
        } catch (error) {
            throw new Error(`Failed to update payroll setup record: ${error.message}`);
        }
    }

    static async deleteById(id, req) {
        const pool = await getConnection(req);
        await pool.request()
            .input('id', sql.Int, id)
            .query(`DELETE FROM ${this.tablename} WHERE id = @id`);
        return { success: true, message: "Record deleted successfully" };
    }

    static async convertToHHMMSS(timeString) {
        console.log("timeString:", timeString);
        const localTime = moment.tz(timeString, 'HH:mm:ss', process.env.TZ);
        // Convert to UTC
        const utcTime = localTime.clone().utc().format('HH:mm:ss');
        return utcTime;
        // Ensure the input is in the format "HH:MM"
        // if (/^\d{2}:\d{2}$/.test(timeString)) {
        //     return timeString + ':00'; // Add ":00" to represent the seconds part
        // } else {
        //     throw new Error('Invalid time format. Expected format is HH:MM');
        // }
    }

    static async convertUTCTOLocal(utctimeString) {
        // Parse the UTC time
        const utcTime = moment.utc(utctimeString);

        // Convert to local time in the specified timezone
        const localTime = utcTime.tz(process.env.TZ).format('YYYY-MM-DD HH:mm:ss');
        return localTime;
        // Ensure the input is in the format "HH:MM"
        // if (/^\d{2}:\d{2}$/.test(timeString)) {
        //     return timeString + ':00'; // Add ":00" to represent the seconds part
        // } else {
        //     throw new Error('Invalid time format. Expected format is HH:MM');
        // }
    }
}

module.exports = PayrollSetup;
