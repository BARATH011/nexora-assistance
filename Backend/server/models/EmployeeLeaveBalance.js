const getConnection = require('../server'); // Assuming you have a server module for database connection
const sql = require('mssql');

class EmployeeLeaveBalance {
     static tablename = 'employee_leave_balance';
     
   
    static async getByEmpId(employee_id, req) {
        try {
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('employee_id', sql.Int, employee_id)
                .query(`SELECT  *  FROM ${this.tablename}   WHERE employee_id = @employee_id ORDER BY id DESC`);
            return result.recordset[0];
        } catch (error) {
            throw new Error(`Error fetching employee by ID: ${error.message}`);
        }
    }

    // static async create(employeeData, createdBy, req) {
    //     try {
    //         const pool = await getConnection(req);
    //         const result = await pool.request()
    //             .input('first_name', sql.NVarChar, employeeData.first_name)
    //             .input('middle_name', sql.NVarChar, employeeData.middle_name)
    //             .input('last_name', sql.NVarChar, employeeData.last_name)
    //             .input('emp_no', sql.NVarChar, employeeData.emp_no)
    //             .input('emp_code', sql.NVarChar, employeeData.emp_code)
    //             .input('ex_emp_no', sql.NVarChar, employeeData.ex_emp_no)
    //             .input('emp_type_id', sql.Int, employeeData.emp_type_id)
    //             .input('job_title', sql.NVarChar, employeeData.job_title)
    //             .input('position_id', sql.Int, employeeData.position_id)
    //             .input('department_id', sql.Int, employeeData.department_id)
    //             .input('branch_id', sql.Int, employeeData.branch_id)
    //             .input('manager_id', sql.Int, employeeData.manager_id)
    //             .input('user_code_id', sql.Int, employeeData.user_code_id)
    //             .input('sales_emp_id', sql.Int, employeeData.sales_emp_id)
    //             .input('cost_center_id', sql.Int, employeeData.cost_center_id)
    //             .input('off_phone', sql.NVarChar, employeeData.off_phone)
    //             .input('ext_code', sql.NVarChar, employeeData.ext_code)
    //             .input('mobile_no', sql.NVarChar, employeeData.mobile_no)
    //             .input('pager', sql.NVarChar, employeeData.pager)
    //             .input('home_phone', sql.NVarChar, employeeData.home_phone)
    //             .input('fax', sql.NVarChar, employeeData.fax)
    //             .input('email_id', sql.NVarChar, employeeData.email_id)
    //             .input('linked_vendor_id', sql.Int, employeeData.linked_vendor_id)
    //             .input('wa_street', sql.NVarChar, employeeData.wa_street)
    //             .input('wa_street_no', sql.NVarChar, employeeData.wa_street_no)
    //             .input('wa_block', sql.NVarChar, employeeData.wa_block)
    //             .input('wa_build_floor', sql.NVarChar, employeeData.wa_build_floor)
    //             .input('wa_zip_code', sql.NVarChar, employeeData.wa_zip_code)
    //             .input('wa_city', sql.NVarChar, employeeData.wa_city)
    //             .input('wa_county', sql.NVarChar, employeeData.wa_county)
    //             .input('wa_country_id', sql.Int, employeeData.wa_country_id)
    //             .input('wa_state_id', sql.Int, employeeData.wa_state_id)
    //             .input('ha_street', sql.NVarChar, employeeData.ha_street)
    //             .input('ha_street_no', sql.NVarChar, employeeData.ha_street_no)
    //             .input('ha_block', sql.NVarChar, employeeData.ha_block)
    //             .input('ha_build_floor', sql.NVarChar, employeeData.ha_build_floor)
    //             .input('ha_zip_code', sql.NVarChar, employeeData.ha_zip_code)
    //             .input('ha_city', sql.NVarChar, employeeData.ha_city)
    //             .input('ha_county', sql.NVarChar, employeeData.ha_county)
    //             .input('ha_country_id', sql.Int, employeeData.ha_country_id)
    //             .input('ha_state_id', sql.Int, employeeData.ha_state_id)
    //             .input('start_date', sql.Date, employeeData.start_date)
    //             .input('status', sql.Int, employeeData.status)
    //             .input('termination_date', sql.Date, employeeData.termination_date)
    //             .input('termination_reason_id', sql.Int, employeeData.termination_reason_id)
    //             .input('gender', sql.NVarChar, employeeData.gender)
    //             .input('dob', sql.Date, employeeData.dob)
    //             .input('birth_country_id', sql.Int, employeeData.birth_country_id)
    //             .input('marital_status', sql.NVarChar, employeeData.marital_status)
    //             .input('no_of_child', sql.Int, employeeData.no_of_child)
    //             .input('id_no', sql.NVarChar, employeeData.id_no)
    //             .input('citizenship_id', sql.Int, employeeData.citizenship_id)
    //             .input('passport_no', sql.NVarChar, employeeData.passport_no)
    //             .input('passport_exp_date', sql.Date, employeeData.passport_exp_date)
    //             .input('passport_issue_date', sql.Date, employeeData.passport_issue_date)
    //             .input('passport_issuer', sql.NVarChar, employeeData.passport_issuer)
    //             .input('visa_no', sql.NVarChar, employeeData.visa_no || null)
    //             .input('visa_date', sql.Date, employeeData.visa_date || null)
    //             .input('visa_expire_date', sql.Date, employeeData.visa_expire_date || null)
    //             .input('lc_designation', sql.NVarChar, employeeData.lc_designation || null)
    //             .input('salary', sql.Float, employeeData.salary)
    //             .input('salary_type', sql.NVarChar, employeeData.salary_type)
    //             .input('emp_costs', sql.Float, employeeData.emp_costs)
    //             .input('emp_costs_type', sql.NVarChar, employeeData.emp_costs_type)
    //             .input('bank_id', sql.Int, employeeData.bank_id)
    //             .input('bank_account_no', sql.NVarChar, employeeData.bank_account_no)
    //             .input('bank_branch', sql.NVarChar, employeeData.bank_branch)
    //             .input('remarks', sql.Text, employeeData.remarks)
    //             .input('created_by', sql.Int, createdBy)
    //             .input('actual_annual_leave', sql.Decimal, employeeData.actual_annual_leave)
    //             .input('annual_leave_open_balance', sql.Decimal, employeeData.annual_leave_open_balance)
    //             .query(`
    //                 INSERT INTO Employee (
    //                     first_name, middle_name, last_name, emp_no, emp_code, ex_emp_no, emp_type_id, job_title,
    //                     position_id, department_id, branch_id, manager_id, user_code_id, sales_emp_id, cost_center_id,
    //                     off_phone, ext_code, mobile_no, pager, home_phone, fax, email_id, linked_vendor_id,
    //                     wa_street, wa_street_no, wa_block, wa_build_floor, wa_zip_code, wa_city, wa_county,
    //                     wa_country_id, wa_state_id, ha_street, ha_street_no, ha_block, ha_build_floor, ha_zip_code,
    //                     ha_city, ha_county, ha_country_id, ha_state_id, start_date, status, termination_date,
    //                     termination_reason_id, gender, dob, birth_country_id, marital_status, no_of_child, id_no,
    //                     citizenship_id, passport_no, passport_exp_date, passport_issue_date, passport_issuer,visa_no, visa_date, visa_expire_date, lc_designation,
    //                     salary, salary_type, emp_costs, emp_costs_type, bank_id, bank_account_no, bank_branch,
    //                     remarks, created_by, actual_annual_leave, annual_leave_open_balance
    //                 )
    //                 VALUES (
    //                     @first_name, @middle_name, @last_name, @emp_no, @emp_code, @ex_emp_no, @emp_type_id, @job_title,
    //                     @position_id, @department_id, @branch_id, @manager_id, @user_code_id, @sales_emp_id, @cost_center_id,
    //                     @off_phone, @ext_code, @mobile_no, @pager, @home_phone, @fax, @email_id, @linked_vendor_id,
    //                     @wa_street, @wa_street_no, @wa_block, @wa_build_floor, @wa_zip_code, @wa_city, @wa_county,
    //                     @wa_country_id, @wa_state_id, @ha_street, @ha_street_no, @ha_block, @ha_build_floor, @ha_zip_code,
    //                     @ha_city, @ha_county, @ha_country_id, @ha_state_id, @start_date, @status, @termination_date,
    //                     @termination_reason_id, @gender, @dob, @birth_country_id, @marital_status, @no_of_child, @id_no,
    //                     @citizenship_id, @passport_no, @passport_exp_date, @passport_issue_date, @passport_issuer, @visa_no, @visa_date, @visa_expire_date, @lc_designation,
    //                     @salary, @salary_type, @emp_costs, @emp_costs_type, @bank_id, @bank_account_no, @bank_branch,
    //                     @remarks, @created_by, @actual_annual_leave, @annual_leave_open_balance
    //                 )
    //             `);
    //         return result;
    //     } catch (error) {
    //         throw new Error(`Error creating employee: ${error.message}`);
    //     }
    // }


    // static async update(employeeData, updatedBy, req) {
    //     try {
    //         const pool = await getConnection(req);
    //         const result = await pool.request()
    //             .input('id', sql.Int, employeeData.id)
    //             .input('first_name', sql.NVarChar, employeeData.first_name)
    //             .input('middle_name', sql.NVarChar, employeeData.middle_name)
    //             .input('last_name', sql.NVarChar, employeeData.last_name)
    //             .input('emp_no', sql.NVarChar, employeeData.emp_no)
    //             .input('emp_code', sql.NVarChar, employeeData.emp_code)
    //             .input('ex_emp_no', sql.NVarChar, employeeData.ex_emp_no)
    //             .input('emp_type_id', sql.Int, employeeData.emp_type_id)
    //             .input('job_title', sql.NVarChar, employeeData.job_title)
    //             .input('position_id', sql.Int, employeeData.position_id)
    //             .input('department_id', sql.Int, employeeData.department_id)
    //             .input('branch_id', sql.Int, employeeData.branch_id)
    //             .input('manager_id', sql.Int, employeeData.manager_id)
    //             .input('user_code_id', sql.Int, employeeData.user_code_id)
    //             .input('sales_emp_id', sql.Int, employeeData.sales_emp_id)
    //             .input('cost_center_id', sql.Int, employeeData.cost_center_id)
    //             .input('off_phone', sql.NVarChar, employeeData.off_phone)
    //             .input('ext_code', sql.NVarChar, employeeData.ext_code)
    //             .input('mobile_no', sql.NVarChar, employeeData.mobile_no)
    //             .input('pager', sql.NVarChar, employeeData.pager)
    //             .input('home_phone', sql.NVarChar, employeeData.home_phone)
    //             .input('fax', sql.NVarChar, employeeData.fax)
    //             .input('email_id', sql.NVarChar, employeeData.email_id)
    //             .input('linked_vendor_id', sql.Int, employeeData.linked_vendor_id)
    //             .input('wa_street', sql.NVarChar, employeeData.wa_street)
    //             .input('wa_street_no', sql.NVarChar, employeeData.wa_street_no)
    //             .input('wa_block', sql.NVarChar, employeeData.wa_block)
    //             .input('wa_build_floor', sql.NVarChar, employeeData.wa_build_floor)
    //             .input('wa_zip_code', sql.NVarChar, employeeData.wa_zip_code)
    //             .input('wa_city', sql.NVarChar, employeeData.wa_city)
    //             .input('wa_county', sql.NVarChar, employeeData.wa_county)
    //             .input('wa_country_id', sql.Int, employeeData.wa_country_id)
    //             .input('wa_state_id', sql.Int, employeeData.wa_state_id)
    //             .input('ha_street', sql.NVarChar, employeeData.ha_street)
    //             .input('ha_street_no', sql.NVarChar, employeeData.ha_street_no)
    //             .input('ha_block', sql.NVarChar, employeeData.ha_block)
    //             .input('ha_build_floor', sql.NVarChar, employeeData.ha_build_floor)
    //             .input('ha_zip_code', sql.NVarChar, employeeData.ha_zip_code)
    //             .input('ha_city', sql.NVarChar, employeeData.ha_city)
    //             .input('ha_county', sql.NVarChar, employeeData.ha_county)
    //             .input('ha_country_id', sql.Int, employeeData.ha_country_id)
    //             .input('ha_state_id', sql.Int, employeeData.ha_state_id)
    //             .input('start_date', sql.Date, employeeData.start_date)
    //             .input('status', sql.Int, employeeData.status)
    //             .input('termination_date', sql.Date, employeeData.termination_date)
    //             .input('termination_reason_id', sql.Int, employeeData.termination_reason_id)
    //             .input('gender', sql.NVarChar, employeeData.gender)
    //             .input('dob', sql.Date, employeeData.dob)
    //             .input('birth_country_id', sql.Int, employeeData.birth_country_id)
    //             .input('marital_status', sql.NVarChar, employeeData.marital_status)
    //             .input('no_of_child', sql.Int, employeeData.no_of_child)
    //             .input('id_no', sql.NVarChar, employeeData.id_no)
    //             .input('citizenship_id', sql.Int, employeeData.citizenship_id)
    //             .input('passport_no', sql.NVarChar, employeeData.passport_no)
    //             .input('passport_exp_date', sql.Date, employeeData.passport_exp_date)
    //             .input('passport_issue_date', sql.Date, employeeData.passport_issue_date)
    //             .input('passport_issuer', sql.NVarChar, employeeData.passport_issuer)
    //             .input('visa_no', sql.NVarChar, employeeData.visa_no || null)
    //             .input('visa_date', sql.Date, employeeData.visa_date || null)
    //             .input('visa_expire_date', sql.Date, employeeData.visa_expire_date || null)
    //             .input('lc_designation', sql.NVarChar, employeeData.lc_designation || null)
    //             .input('salary', sql.Float, employeeData.salary)
    //             .input('salary_type', sql.NVarChar, employeeData.salary_type)
    //             .input('emp_costs', sql.Float, employeeData.emp_costs)
    //             .input('emp_costs_type', sql.NVarChar, employeeData.emp_costs_type)
    //             .input('bank_id', sql.Int, employeeData.bank_id)
    //             .input('bank_account_no', sql.NVarChar, employeeData.bank_account_no)
    //             .input('bank_branch', sql.NVarChar, employeeData.bank_branch)
    //             .input('remarks', sql.Text, employeeData.remarks)
    //             .input('is_active', sql.TinyInt, employeeData.is_active)
    //             // Add other input parameters for employee data
    //             .input('updated_by', sql.Int, updatedBy)
    //               .input('actual_annual_leave', sql.Decimal, employeeData.actual_annual_leave)
    //             .input('annual_leave_open_balance', sql.Decimal, employeeData.annual_leave_open_balance)
    //             .query(`UPDATE employee SET 
    //             first_name = @first_name,
    //             middle_name = @middle_name,
    //             last_name = @last_name,
    //             emp_no = @emp_no,
    //             emp_code = @emp_code,
    //             ex_emp_no = @ex_emp_no,
    //             emp_type_id = @emp_type_id,
    //             job_title = @job_title,
    //             position_id = @position_id,
    //             department_id = @department_id,
    //             branch_id = @branch_id,
    //             manager_id = @manager_id,
    //             user_code_id = @user_code_id,
    //             sales_emp_id = @sales_emp_id,
    //             cost_center_id = @cost_center_id,
    //             off_phone = @off_phone,
    //             ext_code = @ext_code,
    //             mobile_no = @mobile_no,
    //             pager = @pager,
    //             home_phone = @home_phone,
    //             fax = @fax,
    //             email_id = @email_id,
    //             linked_vendor_id = @linked_vendor_id,
    //             wa_street = @wa_street,
    //             wa_street_no = @wa_street_no,
    //             wa_block = @wa_block,
    //             wa_build_floor = @wa_build_floor,
    //             wa_zip_code = @wa_zip_code,
    //             wa_city = @wa_city,
    //             wa_county = @wa_county,
    //             wa_country_id = @wa_country_id,
    //             wa_state_id = @wa_state_id,
    //             ha_street = @ha_street,
    //             ha_street_no = @ha_street_no,
    //             ha_block = @ha_block,
    //             ha_build_floor = @ha_build_floor,
    //             ha_zip_code = @ha_zip_code,
    //             ha_city = @ha_city,
    //             ha_county = @ha_county,
    //             ha_country_id = @ha_country_id,
    //             ha_state_id = @ha_state_id,
    //             start_date = @start_date,
    //             status = @status,
    //             termination_date = @termination_date,
    //             termination_reason_id = @termination_reason_id,
    //             gender = @gender,
    //             dob = @dob,
    //             birth_country_id = @birth_country_id,
    //             marital_status = @marital_status,
    //             no_of_child = @no_of_child,
    //             id_no = @id_no,
    //             citizenship_id = @citizenship_id,
    //             passport_no = @passport_no,
    //             passport_exp_date = @passport_exp_date,
    //             passport_issue_date = @passport_issue_date,
    //             passport_issuer = @passport_issuer,
    //              visa_no = @visa_no,
    //                 visa_date = @visa_date,
    //                 visa_expire_date = @visa_expire_date,
    //                 lc_designation = @lc_designation,
    //             salary = @salary,
    //             salary_type = @salary_type,
    //             emp_costs = @emp_costs,
    //             emp_costs_type = @emp_costs_type,
    //             bank_id = @bank_id,
    //             bank_account_no = @bank_account_no,
    //             bank_branch = @bank_branch,
    //             remarks = @remarks,
    //             is_active = @is_active,
    //             actual_annual_leave = @actual_annual_leave,
    //             annual_leave_open_balance = @annual_leave_open_balance,
    //             updated_by = @updated_by, updated_at = GETDATE() WHERE id = @id`);
    //         return result;
    //     } catch (error) {
    //         throw new Error(`Error updating employee: ${error.message}`);
    //     }
    // }

      
}

module.exports = EmployeeLeaveBalance;
