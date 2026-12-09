const getConnection = require("../server"); // Assuming you have a server module for database connection
const sql = require("mssql");

class Employee {
  static async getAll(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query(`
            SELECT 
                e.*, 
                CONCAT(e.first_name, ' ', ISNULL(e.last_name, '')) as name,
                d.name as department_name,
                p.name as position_name,
                b.name as branch_name,
                cb.branch_name as company_branch_name,
                CONCAT(m.first_name, ' ', ISNULL(m.last_name, '')) as manager_name,
                u.name as user_name,
                u.code as user_code,
                et.name as emp_type_name,
                es.name as emp_status_name,
                tr.name as termination_reason_name,
                se.name as sales_emp_name,
                cc.name as cost_center_name,
                bp.name as linked_vendor_name,
                bk.bank_name,
                c_citz.name as citizenship_name,
                c_birth.name as birth_country_name,
                c_wa.name as wa_country_name,
                s_wa.name as wa_state_name,
                c_ha.name as ha_country_name,
                s_ha.name as ha_state_name,
                (
                    SELECT STRING_AGG(w.warehouse_name, ', ')
                    FROM warehouses w
                    WHERE w.id IN (
                        SELECT TRY_CAST(value AS INT) 
                        FROM STRING_SPLIT(CAST(ISNULL(e.warehouse_id, '') AS NVARCHAR(MAX)), ',') 
                        WHERE RTRIM(value) <> ''
                    )
                ) AS warehouse_name
            FROM employee e
            LEFT JOIN departments d ON e.department_id = d.id
            LEFT JOIN positions p ON e.position_id = p.id
            LEFT JOIN branch_details b ON e.branch_id = b.id
            LEFT JOIN branch cb ON e.company_branch_id = cb.id
            LEFT JOIN employee m ON e.manager_id = m.id
            LEFT JOIN users u ON e.user_code_id = u.id
            LEFT JOIN employee_type et ON e.emp_type_id = et.id
            LEFT JOIN emp_status es ON e.status = es.id
            LEFT JOIN termination_reasons tr ON e.termination_reason_id = tr.id
            LEFT JOIN sales_employee se ON e.sales_emp_id = se.id
            LEFT JOIN cost_center cc ON e.cost_center_id = cc.id
            LEFT JOIN businesspartners bp ON e.linked_vendor_id = bp.id
            LEFT JOIN banks bk ON e.bank_id = bk.id
            LEFT JOIN country c_citz ON e.citizenship_id = c_citz.id
            LEFT JOIN country c_birth ON e.birth_country_id = c_birth.id
            LEFT JOIN country c_wa ON e.wa_country_id = c_wa.id
            LEFT JOIN states s_wa ON e.wa_state_id = s_wa.id
            LEFT JOIN country c_ha ON e.ha_country_id = c_ha.id
            LEFT JOIN states s_ha ON e.ha_state_id = s_ha.id
        `);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching employees: ${error.message}`);
    }
  }

  static async getAllUser(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool
        .request()
        .query(
          `SELECT A.*, CONCAT(A.first_name, ' ', ISNULL(A.last_name, '')) as name
           FROM employee AS A
           LEFT JOIN users AS B ON A.id = B.emp_id `,
        );
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching employees: ${error.message}`);
    }
  }

  static async getAllDropDown(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool
        .request()
        .query(
          `SELECT id, concat(first_name, ' ', last_name) as name, email_id, mobile_no FROM employee where is_active=1`,
        );
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching all employee: ${error}`);
    }
  }
  static async getById(id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().input("id", sql.Int, id)
        .query(`SELECT A.id, A.first_name, A.middle_name, A.last_name, A.emp_no, A.emp_code, A.ex_emp_no, A.emp_type_id, A.job_title,
                A.position_id, A.department_id, A.branch_id, A.company_branch_id, A.warehouse_id, A.restrict_warehouse, A.manager_id, A.user_code_id, A.sales_emp_id, A.cost_center_id,
                A.off_phone, A.ext_code, A.mobile_no, A.pager, A.home_phone, A.fax, A.email_id, A.linked_vendor_id,
                A.wa_street, A.wa_street_no, A.wa_block, A.wa_build_floor, A.wa_zip_code, A.wa_city, A.wa_county,
                A.wa_country_id, A.wa_state_id, A.ha_street, A.ha_street_no, A.ha_block, A.ha_build_floor, A.ha_zip_code,
                A.ha_city, A.ha_county, A.ha_country_id, A.ha_state_id,  FORMAT(A.start_date, 'yyyy-MM-dd') as start_date, A.status, FORMAT(A.termination_date, 'yyyy-MM-dd') as termination_date,
                A.termination_reason_id, A.gender, FORMAT(A.dob, 'yyyy-MM-dd') as dob, A.birth_country_id, A.marital_status, A.no_of_child, A.id_no,
                A.citizenship_id, A.passport_no, FORMAT(A.passport_exp_date, 'yyyy-MM-dd') as passport_exp_date, FORMAT(A.passport_issue_date, 'yyyy-MM-dd') as passport_issue_date, A.passport_issuer, 
                 A.visa_no,
                FORMAT(A.visa_date, 'yyyy-MM-dd') as visa_date,
                FORMAT(A.visa_expire_date, 'yyyy-MM-dd') as visa_expire_date,
                A.lc_designation,
                A.salary, A.salary_type, A.emp_costs, A.emp_costs_type, A.bank_id, A.bank_account_no, A.bank_branch,
                A.remarks, A.is_active, A.created_by, concat(A.first_name, ' ', A.last_name) as name, B.signature,
                 annual_leave_open_balance  FROM employee AS A LEFT JOIN users AS B ON A.id = B.emp_id WHERE A.id = @id`);
      return result.recordset[0];
    } catch (error) {
      throw new Error(`Error fetching employee by ID: ${error.message}`);
    }
  }

  static async create(employeeData, createdBy, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool
        .request()
        .input("first_name", sql.NVarChar, employeeData.first_name)
        .input("middle_name", sql.NVarChar, employeeData.middle_name)
        .input("last_name", sql.NVarChar, employeeData.last_name)
        .input("emp_no", sql.NVarChar, employeeData.emp_no)
        .input("emp_code", sql.NVarChar, employeeData.emp_code)
        .input("ex_emp_no", sql.NVarChar, employeeData.ex_emp_no)
        .input("emp_type_id", sql.Int, employeeData.emp_type_id)
        .input("job_title", sql.NVarChar, employeeData.job_title)
        .input("position_id", sql.Int, employeeData.position_id)
        .input("department_id", sql.Int, employeeData.department_id)
        .input("branch_id", sql.Int, employeeData.branch_id)
        .input(
          "company_branch_id",
          sql.Int,
          employeeData.company_branch_id || null,
        )
        .input("warehouse_id", sql.NVarChar, employeeData.warehouse_id || null)
        .input("restrict_warehouse", sql.Bit, employeeData.restrict_warehouse ? 1 : 0)
        .input("manager_id", sql.Int, employeeData.manager_id)
        .input("user_code_id", sql.Int, employeeData.user_code_id)
        .input("sales_emp_id", sql.Int, employeeData.sales_emp_id)
        .input("cost_center_id", sql.Int, employeeData.cost_center_id)
        .input("off_phone", sql.NVarChar, employeeData.off_phone)
        .input("ext_code", sql.NVarChar, employeeData.ext_code)
        .input("mobile_no", sql.NVarChar, employeeData.mobile_no)
        .input("pager", sql.NVarChar, employeeData.pager)
        .input("home_phone", sql.NVarChar, employeeData.home_phone)
        .input("fax", sql.NVarChar, employeeData.fax)
        .input("email_id", sql.NVarChar, employeeData.email_id)
        .input("linked_vendor_id", sql.Int, employeeData.linked_vendor_id)
        .input("wa_street", sql.NVarChar, employeeData.wa_street)
        .input("wa_street_no", sql.NVarChar, employeeData.wa_street_no)
        .input("wa_block", sql.NVarChar, employeeData.wa_block)
        .input("wa_build_floor", sql.NVarChar, employeeData.wa_build_floor)
        .input("wa_zip_code", sql.NVarChar, employeeData.wa_zip_code)
        .input("wa_city", sql.NVarChar, employeeData.wa_city)
        .input("wa_county", sql.NVarChar, employeeData.wa_county)
        .input("wa_country_id", sql.Int, employeeData.wa_country_id)
        .input("wa_state_id", sql.Int, employeeData.wa_state_id)
        .input("ha_street", sql.NVarChar, employeeData.ha_street)
        .input("ha_street_no", sql.NVarChar, employeeData.ha_street_no)
        .input("ha_block", sql.NVarChar, employeeData.ha_block)
        .input("ha_build_floor", sql.NVarChar, employeeData.ha_build_floor)
        .input("ha_zip_code", sql.NVarChar, employeeData.ha_zip_code)
        .input("ha_city", sql.NVarChar, employeeData.ha_city)
        .input("ha_county", sql.NVarChar, employeeData.ha_county)
        .input("ha_country_id", sql.Int, employeeData.ha_country_id)
        .input("ha_state_id", sql.Int, employeeData.ha_state_id)
        .input("start_date", sql.Date, employeeData.start_date)
        .input("status", sql.Int, employeeData.status)
        .input("termination_date", sql.Date, employeeData.termination_date)
        .input(
          "termination_reason_id",
          sql.Int,
          employeeData.termination_reason_id,
        )
        .input("gender", sql.NVarChar, employeeData.gender)
        .input("dob", sql.Date, employeeData.dob)
        .input("birth_country_id", sql.Int, employeeData.birth_country_id)
        .input("marital_status", sql.NVarChar, employeeData.marital_status)
        .input("no_of_child", sql.Int, employeeData.no_of_child)
        .input("id_no", sql.NVarChar, employeeData.id_no)
        .input("citizenship_id", sql.Int, employeeData.citizenship_id)
        .input("passport_no", sql.NVarChar, employeeData.passport_no)
        .input("passport_exp_date", sql.Date, employeeData.passport_exp_date)
        .input(
          "passport_issue_date",
          sql.Date,
          employeeData.passport_issue_date,
        )
        .input("passport_issuer", sql.NVarChar, employeeData.passport_issuer)
        .input("visa_no", sql.NVarChar, employeeData.visa_no || null)
        .input("visa_date", sql.Date, employeeData.visa_date || null)
        .input(
          "visa_expire_date",
          sql.Date,
          employeeData.visa_expire_date || null,
        )
        .input(
          "lc_designation",
          sql.NVarChar,
          employeeData.lc_designation || null,
        )
        .input("salary", sql.Float, employeeData.salary)
        .input("salary_type", sql.NVarChar, employeeData.salary_type)
        .input("emp_costs", sql.Float, employeeData.emp_costs)
        .input("emp_costs_type", sql.NVarChar, employeeData.emp_costs_type)
        .input("bank_id", sql.Int, employeeData.bank_id)
        .input("bank_account_no", sql.NVarChar, employeeData.bank_account_no)
        .input("bank_branch", sql.NVarChar, employeeData.bank_branch)
        .input("remarks", sql.Text, employeeData.remarks)
        .input("created_by", sql.Int, createdBy)
        .input(
          "actual_annual_leave",
          sql.Decimal,
          employeeData.actual_annual_leave,
        )
        .input(
          "annual_leave_open_balance",
          sql.Decimal,
          employeeData.annual_leave_open_balance,
        ).query(`
                    INSERT INTO Employee (
                        first_name, middle_name, last_name, emp_no, emp_code, ex_emp_no, emp_type_id, job_title,
                        position_id, department_id, branch_id, company_branch_id, warehouse_id, restrict_warehouse, manager_id, user_code_id, sales_emp_id, cost_center_id,
                        off_phone, ext_code, mobile_no, pager, home_phone, fax, email_id, linked_vendor_id,
                        wa_street, wa_street_no, wa_block, wa_build_floor, wa_zip_code, wa_city, wa_county,
                        wa_country_id, wa_state_id, ha_street, ha_street_no, ha_block, ha_build_floor, ha_zip_code,
                        ha_city, ha_county, ha_country_id, ha_state_id, start_date, status, termination_date,
                        termination_reason_id, gender, dob, birth_country_id, marital_status, no_of_child, id_no,
                        citizenship_id, passport_no, passport_exp_date, passport_issue_date, passport_issuer,visa_no, visa_date, visa_expire_date, lc_designation,
                        salary, salary_type, emp_costs, emp_costs_type, bank_id, bank_account_no, bank_branch,
                        remarks, created_by, annual_leave_open_balance
                    )
                    VALUES (
                        @first_name, @middle_name, @last_name, @emp_no, @emp_code, @ex_emp_no, @emp_type_id, @job_title,
                        @position_id, @department_id, @branch_id, @company_branch_id, @warehouse_id, @restrict_warehouse, @manager_id,@company_branch_id, @warehouse_id, @manager_id, @user_code_id, @sales_emp_id, @cost_center_id,
                        @off_phone, @ext_code, @mobile_no, @pager, @home_phone, @fax, @email_id, @linked_vendor_id,
                        @wa_street, @wa_street_no, @wa_block, @wa_build_floor, @wa_zip_code, @wa_city, @wa_county,
                        @wa_country_id, @wa_state_id, @ha_street, @ha_street_no, @ha_block, @ha_build_floor, @ha_zip_code,
                        @ha_city, @ha_county, @ha_country_id, @ha_state_id, @start_date, @status, @termination_date,
                        @termination_reason_id, @gender, @dob, @birth_country_id, @marital_status, @no_of_child, @id_no,
                        @citizenship_id, @passport_no, @passport_exp_date, @passport_issue_date, @passport_issuer, @visa_no, @visa_date, @visa_expire_date, @lc_designation,
                        @salary, @salary_type, @emp_costs, @emp_costs_type, @bank_id, @bank_account_no, @bank_branch,
                        @remarks, @created_by, @annual_leave_open_balance
                    ); SELECT SCOPE_IDENTITY() AS id;
                `);

      return result.recordset[0]?.id || null;
    } catch (error) {
      throw new Error(`Error creating employee: ${error.message}`);
    }
  }

  static async update(employeeData, updatedBy, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool
        .request()
        .input("id", sql.Int, employeeData.id)
        .input("first_name", sql.NVarChar, employeeData.first_name)
        .input("middle_name", sql.NVarChar, employeeData.middle_name)
        .input("last_name", sql.NVarChar, employeeData.last_name)
        .input("emp_no", sql.NVarChar, employeeData.emp_no)
        .input("emp_code", sql.NVarChar, employeeData.emp_code)
        .input("ex_emp_no", sql.NVarChar, employeeData.ex_emp_no)
        .input("emp_type_id", sql.Int, employeeData.emp_type_id)
        .input("job_title", sql.NVarChar, employeeData.job_title)
        .input("position_id", sql.Int, employeeData.position_id)
        .input("department_id", sql.Int, employeeData.department_id)
        .input("branch_id", sql.Int, employeeData.branch_id)
        .input(
          "company_branch_id",
          sql.Int,
          employeeData.company_branch_id || null,
        )
        .input("warehouse_id", sql.NVarChar, employeeData.warehouse_id || null)
        .input("restrict_warehouse", sql.Bit, (employeeData.restrict_warehouse === undefined || employeeData.restrict_warehouse === null) ? null : (employeeData.restrict_warehouse ? 1 : 0))
        .input("manager_id", sql.Int, employeeData.manager_id)
        .input("user_code_id", sql.Int, employeeData.user_code_id)
        .input("sales_emp_id", sql.Int, employeeData.sales_emp_id)
        .input("cost_center_id", sql.Int, employeeData.cost_center_id)
        .input("off_phone", sql.NVarChar, employeeData.off_phone)
        .input("ext_code", sql.NVarChar, employeeData.ext_code)
        .input("mobile_no", sql.NVarChar, employeeData.mobile_no)
        .input("pager", sql.NVarChar, employeeData.pager)
        .input("home_phone", sql.NVarChar, employeeData.home_phone)
        .input("fax", sql.NVarChar, employeeData.fax)
        .input("email_id", sql.NVarChar, employeeData.email_id)
        .input("linked_vendor_id", sql.Int, employeeData.linked_vendor_id)
        .input("wa_street", sql.NVarChar, employeeData.wa_street)
        .input("wa_street_no", sql.NVarChar, employeeData.wa_street_no)
        .input("wa_block", sql.NVarChar, employeeData.wa_block)
        .input("wa_build_floor", sql.NVarChar, employeeData.wa_build_floor)
        .input("wa_zip_code", sql.NVarChar, employeeData.wa_zip_code)
        .input("wa_city", sql.NVarChar, employeeData.wa_city)
        .input("wa_county", sql.NVarChar, employeeData.wa_county)
        .input("wa_country_id", sql.Int, employeeData.wa_country_id)
        .input("wa_state_id", sql.Int, employeeData.wa_state_id)
        .input("ha_street", sql.NVarChar, employeeData.ha_street)
        .input("ha_street_no", sql.NVarChar, employeeData.ha_street_no)
        .input("ha_block", sql.NVarChar, employeeData.ha_block)
        .input("ha_build_floor", sql.NVarChar, employeeData.ha_build_floor)
        .input("ha_zip_code", sql.NVarChar, employeeData.ha_zip_code)
        .input("ha_city", sql.NVarChar, employeeData.ha_city)
        .input("ha_county", sql.NVarChar, employeeData.ha_county)
        .input("ha_country_id", sql.Int, employeeData.ha_country_id)
        .input("ha_state_id", sql.Int, employeeData.ha_state_id)
        .input("start_date", sql.Date, employeeData.start_date)
        .input("status", sql.Int, employeeData.status)
        .input("termination_date", sql.Date, employeeData.termination_date)
        .input(
          "termination_reason_id",
          sql.Int,
          employeeData.termination_reason_id,
        )
        .input("gender", sql.NVarChar, employeeData.gender)
        .input("dob", sql.Date, employeeData.dob)
        .input("birth_country_id", sql.Int, employeeData.birth_country_id)
        .input("marital_status", sql.NVarChar, employeeData.marital_status)
        .input("no_of_child", sql.Int, employeeData.no_of_child)
        .input("id_no", sql.NVarChar, employeeData.id_no)
        .input("citizenship_id", sql.Int, employeeData.citizenship_id)
        .input("passport_no", sql.NVarChar, employeeData.passport_no)
        .input("passport_exp_date", sql.Date, employeeData.passport_exp_date)
        .input(
          "passport_issue_date",
          sql.Date,
          employeeData.passport_issue_date,
        )
        .input("passport_issuer", sql.NVarChar, employeeData.passport_issuer)
        .input("visa_no", sql.NVarChar, employeeData.visa_no || null)
        .input("visa_date", sql.Date, employeeData.visa_date || null)
        .input(
          "visa_expire_date",
          sql.Date,
          employeeData.visa_expire_date || null,
        )
        .input(
          "lc_designation",
          sql.NVarChar,
          employeeData.lc_designation || null,
        )
        .input("salary", sql.Float, employeeData.salary)
        .input("salary_type", sql.NVarChar, employeeData.salary_type)
        .input("emp_costs", sql.Float, employeeData.emp_costs)
        .input("emp_costs_type", sql.NVarChar, employeeData.emp_costs_type)
        .input("bank_id", sql.Int, employeeData.bank_id)
        .input("bank_account_no", sql.NVarChar, employeeData.bank_account_no)
        .input("bank_branch", sql.NVarChar, employeeData.bank_branch)
        .input("remarks", sql.Text, employeeData.remarks)
        .input("is_active", sql.TinyInt, employeeData.is_active)
        // Add other input parameters for employee data
        .input("updated_by", sql.Int, updatedBy)
        .input(
          "actual_annual_leave",
          sql.Decimal,
          employeeData.actual_annual_leave,
        )
        .input(
          "annual_leave_open_balance",
          sql.Decimal,
          employeeData.annual_leave_open_balance,
        ).query(`UPDATE employee SET 
                first_name = @first_name,
                middle_name = @middle_name,
                last_name = @last_name,
                emp_no = @emp_no,
                emp_code = @emp_code,
                ex_emp_no = @ex_emp_no,
                emp_type_id = @emp_type_id,
                job_title = @job_title,
                position_id = @position_id,
                department_id = @department_id,
                branch_id = @branch_id,
                company_branch_id = @company_branch_id,
                warehouse_id = @warehouse_id,
                restrict_warehouse = ISNULL(@restrict_warehouse, restrict_warehouse),
                manager_id = @manager_id,
                user_code_id = @user_code_id,
                sales_emp_id = @sales_emp_id,
                cost_center_id = @cost_center_id,
                off_phone = @off_phone,
                ext_code = @ext_code,
                mobile_no = @mobile_no,
                pager = @pager,
                home_phone = @home_phone,
                fax = @fax,
                email_id = @email_id,
                linked_vendor_id = @linked_vendor_id,
                wa_street = @wa_street,
                wa_street_no = @wa_street_no,
                wa_block = @wa_block,
                wa_build_floor = @wa_build_floor,
                wa_zip_code = @wa_zip_code,
                wa_city = @wa_city,
                wa_county = @wa_county,
                wa_country_id = @wa_country_id,
                wa_state_id = @wa_state_id,
                ha_street = @ha_street,
                ha_street_no = @ha_street_no,
                ha_block = @ha_block,
                ha_build_floor = @ha_build_floor,
                ha_zip_code = @ha_zip_code,
                ha_city = @ha_city,
                ha_county = @ha_county,
                ha_country_id = @ha_country_id,
                ha_state_id = @ha_state_id,
                start_date = @start_date,
                status = @status,
                termination_date = @termination_date,
                termination_reason_id = @termination_reason_id,
                gender = @gender,
                dob = @dob,
                birth_country_id = @birth_country_id,
                marital_status = @marital_status,
                no_of_child = @no_of_child,
                id_no = @id_no,
                citizenship_id = @citizenship_id,
                passport_no = @passport_no,
                passport_exp_date = @passport_exp_date,
                passport_issue_date = @passport_issue_date,
                passport_issuer = @passport_issuer,
                 visa_no = @visa_no,
                    visa_date = @visa_date,
                    visa_expire_date = @visa_expire_date,
                    lc_designation = @lc_designation,
                salary = @salary,
                salary_type = @salary_type,
                emp_costs = @emp_costs,
                emp_costs_type = @emp_costs_type,
                bank_id = @bank_id,
                bank_account_no = @bank_account_no,
                bank_branch = @bank_branch,
                remarks = @remarks,
                is_active = @is_active,
                
                annual_leave_open_balance = @annual_leave_open_balance,
                updated_by = @updated_by, updated_at = GETDATE() WHERE id = @id`);
      return result;
    } catch (error) {
      throw new Error(`Error updating employee: ${error.message}`);
    }
  }

  // Add other static methods as needed

  static async getEmployeeListByType(emp_type_id, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool
        .request()
        .input("emp_type_id", sql.Int, emp_type_id)
        .query(`SELECT id as employee_id, first_name, middle_name, last_name, emp_no, emp_code, ex_emp_no, emp_type_id, job_title,
                position_id, department_id, branch_id, manager_id, user_code_id, sales_emp_id, cost_center_id,
                off_phone, ext_code, mobile_no, pager, home_phone, fax, email_id, linked_vendor_id,
                wa_street, wa_street_no, wa_block, wa_build_floor, wa_zip_code, wa_city, wa_county,
                wa_country_id, wa_state_id, ha_street, ha_street_no, ha_block, ha_build_floor, ha_zip_code,
                ha_city, ha_county, ha_country_id, ha_state_id,  FORMAT(start_date, 'yyyy-MM-dd') as start_date, status, FORMAT(termination_date, 'yyyy-MM-dd') as termination_date,
                termination_reason_id, gender, FORMAT(dob, 'yyyy-MM-dd') as dob, birth_country_id, marital_status, no_of_child, id_no,
                citizenship_id, passport_no, FORMAT(passport_exp_date, 'yyyy-MM-dd') as passport_exp_date, FORMAT(passport_issue_date, 'yyyy-MM-dd') as passport_issue_date, passport_issuer,
                salary, salary_type, emp_costs, emp_costs_type, bank_id, bank_account_no, bank_branch, annual_leave_open_balance,
                remarks, is_active, created_by  FROM employee WHERE emp_type_id = @emp_type_id`);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching employee by ID: ${error.message}`);
    }
  }

  static async updateLeaveBalance(employeeData, updatedBy, req) {
    try {
      const pool = await getConnection(req);
      const result = await pool
        .request()
        .input("employee_id", sql.Int, employeeData.employee_id)
        .input("balance_leave", sql.Int, employeeData.proposed_balance)
        .input("last_check_date", sql.Date, new Date())
        .query(`UPDATE employee SET 
                    balance_leave = @balance_leave,
                    last_check_date = @last_check_date
                WHERE id = @employee_id`);
      return result;
    } catch (error) {
      throw new Error(`Error updating employee: ${error.message}`);
    }
  }

  static async getLeaveBalanceByEmpIdLeaveId(employee_id, leave_id, req) {
    try {
      let query = "";
      if (leave_id == 1) {
        query = `SELECT 
                        X.*, Y.applied_leave,
                        (COALESCE(X.annual_leave_open_balance, 0) + COALESCE(X.actual_annual_leave, 0) - COALESCE(Y.applied_leave, 0)) as balance_leave   
                    FROM (
                        SELECT   
                            A.annual_leave_open_balance, 
                            B.actual_annual_leave, 
                            B.employee_id,  
                            B.leave_id 
                        FROM employee AS A 
                        LEFT JOIN employee_leave_balance AS B ON A.id = B.employee_id 
                        WHERE B.employee_id = @employee_id AND B.leave_id = @leave_id
                    ) AS X
                    LEFT JOIN (
                        SELECT 
                            employee_id, 
                            leave_id, 
                            SUM(no_of_days_leave_req) as applied_leave  
                        FROM leave_applications 
                        WHERE employee_id = @employee_id AND leave_id = @leave_id 
                        GROUP BY employee_id, leave_id
                    ) AS Y ON X.employee_id = Y.employee_id AND X.leave_id = Y.leave_id;`;
      } else {
        query = `SELECT 
                        X.*, Y.applied_leave,
                        (COALESCE(X.total_leaves, 0)  - COALESCE(Y.applied_leave, 0)) as balance_leave   
                    FROM (
                        SELECT   
                        
                            employee_id,  
                            leave_id,
                            total_leaves
                        FROM 
                        employee_leave_details   
                        WHERE employee_id = @employee_id AND leave_id = @leave_id
                    ) AS X
                    LEFT JOIN (
                        SELECT 
                            employee_id, 
                            leave_id, 
                            SUM(no_of_days_leave_req) as applied_leave  
                        FROM leave_applications 
                        WHERE employee_id = @employee_id AND leave_id = @leave_id
                        GROUP BY employee_id, leave_id
                    ) AS Y ON X.employee_id = Y.employee_id AND X.leave_id = Y.leave_id;`;
      }
      const pool = await getConnection(req);
      const result = await pool
        .request()
        .input("employee_id", sql.Int, employee_id)
        .input("leave_id", sql.Int, leave_id)
        .query(query);
      return result.recordset[0] || { balance_leave: 0 };
    } catch (error) {
      throw new Error(`Error fetching employee by ID: ${error.message}`);
    }
  }

  static async getTeleCallers(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool.request().query(`
                SELECT 
                    e.id, 
                    e.first_name, 
                    e.last_name, 
                    e.emp_no, 
                    e.email_id,
                    e.mobile_no,
                    e.emp_code,
                    CONCAT(e.first_name, ' ', e.last_name) as name,
                    d.name as department_name
                FROM employee e
                INNER JOIN departments d ON e.department_id = d.id
                WHERE d.name = 'BPO' 
                    AND e.is_active = 1
                    AND (e.status = 1 OR e.status IS NULL)  -- Active status
                ORDER BY e.first_name, e.last_name
            `);
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching tele callers: ${error.message}`);
    }
  }

   static async getEngineers(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool
        .request()
        .query(
          `SELECT T1.*, T1.emp_code, concat(T1.first_name, ' ', T1.last_name) as name,
          (select concat(T2.first_name, ' ', T2.last_name) from employee T2 where T2.id = T1.manager_id) as team_lead  FROM employee T1 where position_id in (53,54,55) and is_active=1`,
        );
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching all employee: ${error}`);
    }
  }
  
     static async getHOD(req) {
    try {
      const pool = await getConnection(req);
      const result = await pool
        .request()
        .query(
          `SELECT T1.*, T1.emp_code, concat(T1.first_name, ' ', T1.last_name) as name,
          (select concat(T2.first_name, ' ', T2.last_name) from employee T2 where T2.id = T1.manager_id) as team_lead  FROM employee T1 where position_id in (54,57) and is_active=1`,
        );
      return result.recordset;
    } catch (error) {
      throw new Error(`Error fetching all employee: ${error}`);
    }
  }
}

module.exports = Employee;
