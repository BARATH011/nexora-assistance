const getConnection = require('../server');
const sql = require('mssql');

class Target {
    static tableName = 'employee_targets';

    /**
     * Ensure table and initial menu settings exist
     */
    static async ensureTable(req) {
        try {
            const pool = await getConnection(req);
            await pool.request().query(`
                IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'employee_targets')
                BEGIN
                    CREATE TABLE employee_targets (
                        id INT IDENTITY(1,1) PRIMARY KEY,
                        financial_year NVARCHAR(50) NOT NULL,
                        employee_id INT NOT NULL,
                        monthly_target FLOAT DEFAULT 0,
                        apr_target FLOAT DEFAULT 0,
                        may_target FLOAT DEFAULT 0,
                        jun_target FLOAT DEFAULT 0,
                        jul_target FLOAT DEFAULT 0,
                        aug_target FLOAT DEFAULT 0,
                        sep_target FLOAT DEFAULT 0,
                        oct_target FLOAT DEFAULT 0,
                        nov_target FLOAT DEFAULT 0,
                        dec_target FLOAT DEFAULT 0,
                        jan_target FLOAT DEFAULT 0,
                        feb_target FLOAT DEFAULT 0,
                        mar_target FLOAT DEFAULT 0,
                        annual_target FLOAT DEFAULT 0,
                        remarks NVARCHAR(MAX) NULL,
                        is_active TINYINT NOT NULL DEFAULT 1,
                        created_by INT NULL,
                        created_at DATETIME DEFAULT GETDATE(),
                        updated_by INT NULL,
                        updated_at DATETIME NULL,
                        CONSTRAINT FK_employee_targets_employee FOREIGN KEY (employee_id) REFERENCES employee(id)
                    );

                    CREATE NONCLUSTERED INDEX IX_employee_targets_fy_emp 
                    ON employee_targets (financial_year, employee_id);
                END

                IF NOT EXISTS (SELECT 1 FROM menu_settings WHERE url = 'masters/target')
                BEGIN
                    INSERT INTO menu_settings (name, current_name, type, url, icon, parent_id, sort_order, created_at, is_active)
                    VALUES ('Target', 'Target', 'item', 'masters/target', 'feather icon-target', 3, 35, GETDATE(), 1);
                END

                INSERT INTO users_menu_access (user_id, menu_id, is_list, is_addnew, is_edit, is_view, created_by, created_at)
                SELECT u.id, m.id, 1, 1, 1, 1, 1, GETDATE()
                FROM users u
                CROSS JOIN menu_settings m
                WHERE m.url = 'masters/target'
                AND NOT EXISTS (
                    SELECT 1 FROM users_menu_access uma 
                    WHERE uma.user_id = u.id AND uma.menu_id = m.id
                );

                IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('employee_targets') AND name = 'start_date')
                BEGIN
                    ALTER TABLE employee_targets ADD start_date DATE NULL;
                    ALTER TABLE employee_targets ADD end_date DATE NULL;
                END

                IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('employee_targets') AND name = 'is_deleted')
                BEGIN
                    ALTER TABLE employee_targets ADD is_deleted TINYINT NULL DEFAULT NULL;
                END

                IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'financial_years')
                BEGIN
                    CREATE TABLE financial_years (
                        id INT IDENTITY(1,1) PRIMARY KEY,
                        name NVARCHAR(50) NOT NULL,
                        start_date DATE NOT NULL,
                        end_date DATE NOT NULL,
                        is_active TINYINT NOT NULL DEFAULT 1,
                        created_by INT NULL,
                        created_at DATETIME DEFAULT GETDATE(),
                        updated_by INT NULL,
                        updated_at DATETIME NULL
                    );
                END

                IF NOT EXISTS (SELECT 1 FROM financial_years WHERE name = '2026-2027')
                BEGIN
                    INSERT INTO financial_years (name, start_date, end_date, is_active) VALUES
                    ('2024-2025', '2024-04-01', '2025-03-31', 1),
                    ('2025-2026', '2025-04-01', '2026-03-31', 1),
                    ('2026-2027', '2026-04-01', '2027-03-31', 1),
                    ('2027-2028', '2027-04-01', '2028-03-31', 1),
                    ('2028-2029', '2028-04-01', '2029-03-31', 1);
                END
            `);
        } catch (error) {
            console.error('Error ensuring Target table:', error.message);
        }
    }

    /**
     * Get all targets with optional filtering
     */
    static async getAll(filters = {}, req) {
        try {
            await this.ensureTable(req);
            const pool = await getConnection(req);

            let query = `
                SELECT 
                    t.*,
                    FORMAT(t.start_date, 'yyyy-MM-dd') AS start_date,
                    FORMAT(t.end_date, 'yyyy-MM-dd') AS end_date,
                    CONCAT(ISNULL(e.first_name, ''), ' ', ISNULL(e.last_name, '')) AS employee_name,
                    e.emp_no,
                    e.mobile_no AS office_mobile_no,
                    e.mobile_no,
                    d.name AS department_name,
                    pos.name AS position_name,
                    bd.name AS branch_name
                FROM ${this.tableName} t
                INNER JOIN employee e ON t.employee_id = e.id
                LEFT JOIN departments d ON e.department_id = d.id
                LEFT JOIN positions pos ON e.position_id = pos.id
                LEFT JOIN branch_details bd ON e.branch_id = bd.id
                WHERE t.is_active = 1 AND (t.is_deleted IS NULL OR t.is_deleted != 1)
            `;

            const request = pool.request();

            if (filters.from_date && filters.to_date) {
                query += ` AND ((t.start_date >= @from_date AND t.end_date <= @to_date) OR (t.start_date IS NULL AND t.financial_year = @financial_year))`;
                request.input('from_date', sql.Date, filters.from_date);
                request.input('to_date', sql.Date, filters.to_date);
            }

            if (filters.financial_year && filters.financial_year !== 'All') {
                query += ` AND t.financial_year = @financial_year`;
                request.input('financial_year', sql.NVarChar, filters.financial_year);
            }

            if (filters.employee_id && filters.employee_id !== 'All') {
                query += ` AND t.employee_id = @employee_id`;
                request.input('employee_id', sql.Int, parseInt(filters.employee_id));
            }

            query += ` ORDER BY t.financial_year DESC, e.first_name ASC`;

            const result = await request.query(query);
            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching targets: ${error.message}`);
        }
    }

    /**
     * Get target by ID
     */
    static async getById(id, req) {
        try {
            await this.ensureTable(req);
            const pool = await getConnection(req);
            const result = await pool.request()
                .input('id', sql.Int, id)
                .query(`
                    SELECT 
                        t.*,
                        FORMAT(t.start_date, 'yyyy-MM-dd') AS start_date,
                        FORMAT(t.end_date, 'yyyy-MM-dd') AS end_date,
                        CONCAT(ISNULL(e.first_name, ''), ' ', ISNULL(e.last_name, '')) AS employee_name,
                        e.emp_no,
                        e.mobile_no AS office_mobile_no,
                        e.mobile_no,
                        d.name AS department_name,
                        pos.name AS position_name,
                        bd.name AS branch_name
                    FROM ${this.tableName} t
                    INNER JOIN employee e ON t.employee_id = e.id
                    LEFT JOIN departments d ON e.department_id = d.id
                    LEFT JOIN positions pos ON e.position_id = pos.id
                    LEFT JOIN branch_details bd ON e.branch_id = bd.id
                    WHERE t.id = @id AND (t.is_deleted IS NULL OR t.is_deleted != 1)
                `);
            return result.recordset[0] || null;
        } catch (error) {
            throw new Error(`Error fetching target by ID: ${error.message}`);
        }
    }

    /**
     * Check if duplicate target exists for employee & financial year
     */
    static async checkDuplicate(employeeId, financialYear, excludeId = null, req) {
        try {
            const pool = await getConnection(req);
            let query = `
                SELECT COUNT(*) AS count 
                FROM ${this.tableName} 
                WHERE employee_id = @employee_id 
                  AND financial_year = @financial_year 
                  AND is_active = 1
                  AND (is_deleted IS NULL OR is_deleted != 1)
            `;
            if (excludeId) {
                query += ` AND id != @excludeId`;
            }

            const request = pool.request()
                .input('employee_id', sql.Int, employeeId)
                .input('financial_year', sql.NVarChar, financialYear);

            if (excludeId) {
                request.input('excludeId', sql.Int, excludeId);
            }

            const result = await request.query(query);
            return result.recordset[0].count > 0;
        } catch (error) {
            throw new Error(`Error checking duplicate target: ${error.message}`);
        }
    }

    /**
     * Create target record
     */
    static async create(data, userId, req) {
        try {
            await this.ensureTable(req);
            const isDup = await this.checkDuplicate(data.employee_id, data.financial_year, null, req);
            if (isDup) {
                throw new Error(`A target already exists for this employee in Financial Year ${data.financial_year}`);
            }

            const apr = parseFloat(data.apr_target) || 0;
            const may = parseFloat(data.may_target) || 0;
            const jun = parseFloat(data.jun_target) || 0;
            const jul = parseFloat(data.jul_target) || 0;
            const aug = parseFloat(data.aug_target) || 0;
            const sep = parseFloat(data.sep_target) || 0;
            const oct = parseFloat(data.oct_target) || 0;
            const nov = parseFloat(data.nov_target) || 0;
            const dec = parseFloat(data.dec_target) || 0;
            const jan = parseFloat(data.jan_target) || 0;
            const feb = parseFloat(data.feb_target) || 0;
            const mar = parseFloat(data.mar_target) || 0;
            const annual = apr + may + jun + jul + aug + sep + oct + nov + dec + jan + feb + mar;

            const pool = await getConnection(req);
            const result = await pool.request()
                .input('financial_year', sql.NVarChar(50), data.financial_year)
                .input('start_date', sql.Date, data.start_date || null)
                .input('end_date', sql.Date, data.end_date || null)
                .input('employee_id', sql.Int, data.employee_id)
                .input('monthly_target', sql.Float, parseFloat(data.monthly_target) || 0)
                .input('apr_target', sql.Float, apr)
                .input('may_target', sql.Float, may)
                .input('jun_target', sql.Float, jun)
                .input('jul_target', sql.Float, jul)
                .input('aug_target', sql.Float, aug)
                .input('sep_target', sql.Float, sep)
                .input('oct_target', sql.Float, oct)
                .input('nov_target', sql.Float, nov)
                .input('dec_target', sql.Float, dec)
                .input('jan_target', sql.Float, jan)
                .input('feb_target', sql.Float, feb)
                .input('mar_target', sql.Float, mar)
                .input('annual_target', sql.Float, annual)
                .input('remarks', sql.NVarChar(sql.MAX), data.remarks || null)
                .input('is_active', sql.TinyInt, data.is_active !== undefined ? data.is_active : 1)
                .input('created_by', sql.Int, userId || data.created_by || null)
                .query(`
                    INSERT INTO ${this.tableName} (
                        financial_year, start_date, end_date, employee_id, monthly_target,
                        apr_target, may_target, jun_target,
                        jul_target, aug_target, sep_target,
                        oct_target, nov_target, dec_target,
                        jan_target, feb_target, mar_target,
                        annual_target, remarks, is_active, created_by, created_at
                    ) VALUES (
                        @financial_year, @start_date, @end_date, @employee_id, @monthly_target,
                        @apr_target, @may_target, @jun_target,
                        @jul_target, @aug_target, @sep_target,
                        @oct_target, @nov_target, @dec_target,
                        @jan_target, @feb_target, @mar_target,
                        @annual_target, @remarks, @is_active, @created_by, GETDATE()
                    );
                    SELECT SCOPE_IDENTITY() AS id;
                `);
            return result.recordset[0].id;
        } catch (error) {
            throw new Error(`Error creating target: ${error.message}`);
        }
    }

    /**
     * Update target record
     */
    static async update(id, data, userId, req) {
        try {
            await this.ensureTable(req);
            const isDup = await this.checkDuplicate(data.employee_id, data.financial_year, id, req);
            if (isDup) {
                throw new Error(`A target already exists for this employee in Financial Year ${data.financial_year}`);
            }

            const apr = parseFloat(data.apr_target) || 0;
            const may = parseFloat(data.may_target) || 0;
            const jun = parseFloat(data.jun_target) || 0;
            const jul = parseFloat(data.jul_target) || 0;
            const aug = parseFloat(data.aug_target) || 0;
            const sep = parseFloat(data.sep_target) || 0;
            const oct = parseFloat(data.oct_target) || 0;
            const nov = parseFloat(data.nov_target) || 0;
            const dec = parseFloat(data.dec_target) || 0;
            const jan = parseFloat(data.jan_target) || 0;
            const feb = parseFloat(data.feb_target) || 0;
            const mar = parseFloat(data.mar_target) || 0;
            const annual = apr + may + jun + jul + aug + sep + oct + nov + dec + jan + feb + mar;

            const pool = await getConnection(req);
            await pool.request()
                .input('id', sql.Int, id)
                .input('financial_year', sql.NVarChar(50), data.financial_year)
                .input('start_date', sql.Date, data.start_date || null)
                .input('end_date', sql.Date, data.end_date || null)
                .input('employee_id', sql.Int, data.employee_id)
                .input('monthly_target', sql.Float, parseFloat(data.monthly_target) || 0)
                .input('apr_target', sql.Float, apr)
                .input('may_target', sql.Float, may)
                .input('jun_target', sql.Float, jun)
                .input('jul_target', sql.Float, jul)
                .input('aug_target', sql.Float, aug)
                .input('sep_target', sql.Float, sep)
                .input('oct_target', sql.Float, oct)
                .input('nov_target', sql.Float, nov)
                .input('dec_target', sql.Float, dec)
                .input('jan_target', sql.Float, jan)
                .input('feb_target', sql.Float, feb)
                .input('mar_target', sql.Float, mar)
                .input('annual_target', sql.Float, annual)
                .input('remarks', sql.NVarChar(sql.MAX), data.remarks || null)
                .input('is_active', sql.TinyInt, data.is_active !== undefined ? data.is_active : 1)
                .input('updated_by', sql.Int, userId || data.updated_by || null)
                .query(`
                    UPDATE ${this.tableName} SET
                        financial_year = @financial_year,
                        start_date = @start_date,
                        end_date = @end_date,
                        employee_id = @employee_id,
                        monthly_target = @monthly_target,
                        apr_target = @apr_target,
                        may_target = @may_target,
                        jun_target = @jun_target,
                        jul_target = @jul_target,
                        aug_target = @aug_target,
                        sep_target = @sep_target,
                        oct_target = @oct_target,
                        nov_target = @nov_target,
                        dec_target = @dec_target,
                        jan_target = @jan_target,
                        feb_target = @feb_target,
                        mar_target = @mar_target,
                        annual_target = @annual_target,
                        remarks = @remarks,
                        is_active = @is_active,
                        updated_by = @updated_by,
                        updated_at = GETDATE()
                    WHERE id = @id
                `);
            return true;
        } catch (error) {
            throw new Error(`Error updating target: ${error.message}`);
        }
    }

    /**
     * Delete target (soft delete: set is_deleted = 1)
     */
    static async delete(id, req) {
        try {
            await this.ensureTable(req);
            const pool = await getConnection(req);
            const userId = req.user?.id || null;
            await pool.request()
                .input('id', sql.Int, id)
                .input('updated_by', sql.Int, userId)
                .query(`
                    UPDATE ${this.tableName} 
                    SET is_deleted = 1,
                        updated_by = @updated_by,
                        updated_at = GETDATE() 
                    WHERE id = @id
                `);
            return true;
        } catch (error) {
            throw new Error(`Error deleting target: ${error.message}`);
        }
    }

    /**
     * Get dropdown data for target screen
     */
    static async getDropdownData(req) {
        try {
            await this.ensureTable(req);
            const pool = await getConnection(req);

            // Active employees
            const empResult = await pool.request().query(`
                SELECT 
                    e.id,
                    CONCAT(ISNULL(e.first_name, ''), ' ', ISNULL(e.last_name, '')) AS name,
                    e.emp_no,
                    e.department_id,
                    d.name AS department_name,
                    pos.name AS position_name,
                    bd.name AS branch_name,
                    e.mobile_no AS office_mobile_no,
                    e.mobile_no
                FROM employee e
                LEFT JOIN departments d ON e.department_id = d.id
                LEFT JOIN positions pos ON e.position_id = pos.id
                LEFT JOIN branch_details bd ON e.branch_id = bd.id
                WHERE e.is_active = 1
                ORDER BY e.first_name ASC
            `);

            // Branches
            const branchResult = await pool.request().query(`
                SELECT id, name FROM branch_details WHERE is_active = 1 ORDER BY name ASC
            `);

            // Existing FYs in DB (financial_years table + distinct in employee_targets)
            const existingFyResult = await pool.request().query(`
                SELECT DISTINCT financial_year FROM ${this.tableName} WHERE is_active = 1 AND (is_deleted IS NULL OR is_deleted != 1)
            `);
            const existingFys = existingFyResult.recordset.map(r => r.financial_year);

            const fyMasterResult = await pool.request().query(`
                SELECT id, name, FORMAT(start_date, 'yyyy-MM-dd') AS start_date, FORMAT(end_date, 'yyyy-MM-dd') AS end_date, is_active
                FROM financial_years
                WHERE is_active = 1
                ORDER BY start_date DESC
            `);
            const fyMasterList = fyMasterResult.recordset;
            fyMasterList.forEach(f => existingFys.push(f.name));

            // Compute Financial Year options: rolling 3 years past up to 15 years future (e.g. 2023-2024 to 2041-2042)
            const today = new Date();
            const currentMonth = today.getMonth() + 1; // 1 - 12
            const currentYear = today.getFullYear();
            const baseStartYear = currentMonth >= 4 ? currentYear : currentYear - 1;

            const fySet = new Set(existingFys);
            for (let i = -3; i <= 15; i++) {
                const sy = baseStartYear + i;
                fySet.add(`${sy}-${sy + 1}`);
            }

            // Sort chronologically by start year
            const financialYears = Array.from(fySet).sort((a, b) => {
                const aYear = parseInt(a.split('-')[0]) || 0;
                const bYear = parseInt(b.split('-')[0]) || 0;
                return aYear - bYear;
            });

            return {
                employees: empResult.recordset,
                branches: branchResult.recordset,
                financial_years: financialYears,
                financial_year_records: fyMasterList,
                current_financial_year: `${baseStartYear}-${baseStartYear + 1}`
            };
        } catch (error) {
            throw new Error(`Error fetching dropdown data: ${error.message}`);
        }
    }

    /**
     * Target Report: Compare set targets with actual sales per month for the FY
     */
    static async getTargetReport(params, req) {
        try {
            await this.ensureTable(req);
            const { financial_year, employee_id, branch_id } = params;

            if (!financial_year) {
                throw new Error('Financial Year is required for Target Report.');
            }

            // Parse FY start and end years (e.g. '2026-2027')
            const parts = financial_year.split('-');
            const startYear = parseInt(parts[0]);
            const endYear = parseInt(parts[1] || (startYear + 1));

            // Date bounds for the financial year (Apr 1 startYear to Mar 31 endYear)
            const fyStartDate = `${startYear}-04-01`;
            const fyEndDate = `${endYear}-03-31`;

            const pool = await getConnection(req);

            // 1. Fetch Target records for this FY
            let targetQuery = `
                SELECT 
                    t.*,
                    CONCAT(ISNULL(e.first_name, ''), ' ', ISNULL(e.last_name, '')) AS employee_name,
                    e.emp_no,
                    e.branch_id,
                    d.name AS department_name,
                    bd.name AS branch_name
                FROM ${this.tableName} t
                INNER JOIN employee e ON t.employee_id = e.id
                LEFT JOIN departments d ON e.department_id = d.id
                LEFT JOIN branch_details bd ON e.branch_id = bd.id
                WHERE t.financial_year = @financial_year AND t.is_active = 1
            `;

            const targetRequest = pool.request()
                .input('financial_year', sql.NVarChar, financial_year);

            if (employee_id && employee_id !== 'All') {
                targetQuery += ` AND t.employee_id = @employee_id`;
                targetRequest.input('employee_id', sql.Int, parseInt(employee_id));
            }

            if (branch_id && branch_id !== 'All') {
                targetQuery += ` AND e.branch_id = @branch_id`;
                targetRequest.input('branch_id', sql.Int, parseInt(branch_id));
            }

            targetQuery += ` ORDER BY e.first_name ASC`;
            const targetsResult = await targetRequest.query(targetQuery);
            const targets = targetsResult.recordset;

            // 2. Fetch actual sales per month per employee in this FY from sales_invoice
            let salesQuery = `
                SELECT 
                    si.sales_emp_id,
                    MONTH(si.invoice_date) AS inv_month,
                    YEAR(si.invoice_date) AS inv_year,
                    SUM(ISNULL(si.total, 0)) AS total_sales,
                    COUNT(si.id) AS invoice_count
                FROM sales_invoice si
                WHERE si.is_active = 1
                  AND si.sales_emp_id IS NOT NULL
                  AND si.invoice_date >= @fyStartDate
                  AND si.invoice_date <= @fyEndDate
            `;

            const salesRequest = pool.request()
                .input('fyStartDate', sql.Date, fyStartDate)
                .input('fyEndDate', sql.Date, fyEndDate);

            if (employee_id && employee_id !== 'All') {
                salesQuery += ` AND si.sales_emp_id = @emp_id`;
                salesRequest.input('emp_id', sql.Int, parseInt(employee_id));
            }

            salesQuery += ` GROUP BY si.sales_emp_id, MONTH(si.invoice_date), YEAR(si.invoice_date)`;
            const salesResult = await salesRequest.query(salesQuery);

            // Index sales by `${sales_emp_id}_${month}_${year}`
            const salesMap = {};
            salesResult.recordset.forEach(s => {
                const key = `${s.sales_emp_id}_${s.inv_month}_${s.inv_year}`;
                salesMap[key] = parseFloat(s.total_sales) || 0;
            });

            // FY Month definitions in sequence: Apr to Mar
            const monthsDef = [
                { key: 'apr', name: 'April', month: 4, year: startYear, order: 1 },
                { key: 'may', name: 'May', month: 5, year: startYear, order: 2 },
                { key: 'jun', name: 'June', month: 6, year: startYear, order: 3 },
                { key: 'jul', name: 'July', month: 7, year: startYear, order: 4 },
                { key: 'aug', name: 'August', month: 8, year: startYear, order: 5 },
                { key: 'sep', name: 'September', month: 9, year: startYear, order: 6 },
                { key: 'oct', name: 'October', month: 10, year: startYear, order: 7 },
                { key: 'nov', name: 'November', month: 11, year: startYear, order: 8 },
                { key: 'dec', name: 'December', month: 12, year: startYear, order: 9 },
                { key: 'jan', name: 'January', month: 1, year: endYear, order: 10 },
                { key: 'feb', name: 'February', month: 2, year: endYear, order: 11 },
                { key: 'mar', name: 'March', month: 3, year: endYear, order: 12 }
            ];

            // Build the comprehensive report rows
            const reportRows = targets.map((t, idx) => {
                let totalTarget = 0;
                let totalAchieved = 0;
                const monthlyBreakdown = [];

                const row = {
                    s_no: idx + 1,
                    target_id: t.id,
                    employee_id: t.employee_id,
                    employee_name: t.employee_name,
                    emp_no: t.emp_no,
                    department_name: t.department_name,
                    branch_name: t.branch_name,
                    financial_year: t.financial_year,
                    remarks: t.remarks
                };

                monthsDef.forEach(m => {
                    const targetVal = parseFloat(t[`${m.key}_target`]) || 0;
                    const salesKey = `${t.employee_id}_${m.month}_${m.year}`;
                    const achievedVal = salesMap[salesKey] || 0;
                    const varianceVal = achievedVal - targetVal;
                    const pctVal = targetVal > 0 ? (achievedVal / targetVal) * 100 : (achievedVal > 0 ? 100 : 0);

                    totalTarget += targetVal;
                    totalAchieved += achievedVal;

                    // Row flat fields
                    row[`${m.key}_target`] = targetVal;
                    row[`${m.key}_achieved`] = achievedVal;
                    row[`${m.key}_variance`] = varianceVal;
                    row[`${m.key}_pct`] = parseFloat(pctVal.toFixed(1));

                    monthlyBreakdown.push({
                        month_key: m.key,
                        month_name: m.name,
                        calendar_month: m.month,
                        year: m.year,
                        fiscal_order: m.order,
                        target: targetVal,
                        achieved: achievedVal,
                        variance: varianceVal,
                        achievement_pct: parseFloat(pctVal.toFixed(1)),
                        is_achieved: achievedVal >= targetVal
                    });
                });

                row.annual_target = totalTarget;
                row.total_achieved = totalAchieved;
                row.total_variance = totalAchieved - totalTarget;
                row.total_achievement_pct = totalTarget > 0 ? parseFloat(((totalAchieved / totalTarget) * 100).toFixed(1)) : 0;
                row.monthly_breakdown = monthlyBreakdown;

                return row;
            });

            // Overall Summary Totals
            const grandTotalTarget = reportRows.reduce((sum, r) => sum + r.annual_target, 0);
            const grandTotalAchieved = reportRows.reduce((sum, r) => sum + r.total_achieved, 0);
            const grandTotalVariance = grandTotalAchieved - grandTotalTarget;
            const grandTotalPct = grandTotalTarget > 0 ? parseFloat(((grandTotalAchieved / grandTotalTarget) * 100).toFixed(1)) : 0;

            return {
                financial_year,
                months_def: monthsDef,
                report_data: reportRows,
                summary: {
                    total_employees: reportRows.length,
                    grand_total_target: grandTotalTarget,
                    grand_total_achieved: grandTotalAchieved,
                    grand_total_variance: grandTotalVariance,
                    grand_total_pct: grandTotalPct
                }
            };
        } catch (error) {
            throw new Error(`Error generating Target Report: ${error.message}`);
        }
    }

    /**
     * Carry forward targets from source FY to target FY for selected employees
     */
    static async carryForward(data, userId, req) {
        try {
            await this.ensureTable(req);
            const pool = await getConnection(req);

            const {
                source_financial_year,
                target_financial_year,
                employee_ids = [],
                adjustment_type = 'same', // 'same', 'percentage', 'flat'
                adjustment_value = 0,
                overwrite_existing = false
            } = data;

            if (!source_financial_year || !target_financial_year) {
                throw new Error('Both Source and Target Financial Years are required.');
            }

            if (source_financial_year === target_financial_year) {
                throw new Error('Target Financial Year must be different from Source Financial Year.');
            }

            // Fetch source targets
            let query = `
                SELECT * FROM ${this.tableName}
                WHERE financial_year = @source_financial_year AND is_active = 1 AND (is_deleted IS NULL OR is_deleted != 1)
            `;
            const reqSource = pool.request()
                .input('source_financial_year', sql.NVarChar(50), source_financial_year);

            if (Array.isArray(employee_ids) && employee_ids.length > 0) {
                const validIds = employee_ids.map(id => parseInt(id)).filter(id => !isNaN(id));
                if (validIds.length > 0) {
                    query += ` AND employee_id IN (${validIds.join(',')})`;
                }
            }

            const sourceResult = await reqSource.query(query);
            const sourceTargets = sourceResult.recordset;

            if (sourceTargets.length === 0) {
                return {
                    success: true,
                    carried_forward_count: 0,
                    updated_count: 0,
                    skipped_count: 0,
                    message: `No active targets found for ${source_financial_year} to carry forward.`
                };
            }

            let carriedForwardCount = 0;
            let updatedCount = 0;
            let skippedCount = 0;

            const months = [
                'apr_target', 'may_target', 'jun_target',
                'jul_target', 'aug_target', 'sep_target',
                'oct_target', 'nov_target', 'dec_target',
                'jan_target', 'feb_target', 'mar_target'
            ];

            const adjPercent = adjustment_type === 'percentage' ? (parseFloat(adjustment_value) || 0) : 0;
            const adjFlat = adjustment_type === 'flat' ? (parseFloat(adjustment_value) || 0) : 0;
            const multiplier = 1 + (adjPercent / 100);

            for (const st of sourceTargets) {
                // Calculate adjusted month targets
                const newMonthTargets = {};
                let newAnnual = 0;

                for (const m of months) {
                    let val = parseFloat(st[m]) || 0;
                    if (adjPercent !== 0) {
                        val = Math.round(val * multiplier);
                    } else if (adjFlat !== 0) {
                        val = Math.max(0, val + adjFlat);
                    }
                    newMonthTargets[m] = val;
                    newAnnual += val;
                }

                let baseMonthly = parseFloat(st.monthly_target) || 0;
                if (adjPercent !== 0) {
                    baseMonthly = Math.round(baseMonthly * multiplier);
                } else if (adjFlat !== 0) {
                    baseMonthly = Math.max(0, baseMonthly + adjFlat);
                }

                // Check if target already exists in destination FY
                const checkRes = await pool.request()
                    .input('emp_id', sql.Int, st.employee_id)
                    .input('target_fy', sql.NVarChar(50), target_financial_year)
                    .query(`
                        SELECT id FROM ${this.tableName}
                        WHERE employee_id = @emp_id AND financial_year = @target_fy AND is_active = 1 AND (is_deleted IS NULL OR is_deleted != 1)
                    `);

                const existingRecord = checkRes.recordset[0];

                if (existingRecord) {
                    if (overwrite_existing) {
                        // Update existing record
                        const updateReq = pool.request()
                            .input('id', sql.Int, existingRecord.id)
                            .input('monthly_target', sql.Float, baseMonthly)
                            .input('apr_target', sql.Float, newMonthTargets.apr_target)
                            .input('may_target', sql.Float, newMonthTargets.may_target)
                            .input('jun_target', sql.Float, newMonthTargets.jun_target)
                            .input('jul_target', sql.Float, newMonthTargets.jul_target)
                            .input('aug_target', sql.Float, newMonthTargets.aug_target)
                            .input('sep_target', sql.Float, newMonthTargets.sep_target)
                            .input('oct_target', sql.Float, newMonthTargets.oct_target)
                            .input('nov_target', sql.Float, newMonthTargets.nov_target)
                            .input('dec_target', sql.Float, newMonthTargets.dec_target)
                            .input('jan_target', sql.Float, newMonthTargets.jan_target)
                            .input('feb_target', sql.Float, newMonthTargets.feb_target)
                            .input('mar_target', sql.Float, newMonthTargets.mar_target)
                            .input('annual_target', sql.Float, newAnnual)
                            .input('updated_by', sql.Int, userId || null)
                            .input('remarks', sql.NVarChar(sql.MAX), st.remarks ? `Carried forward from ${source_financial_year}. ${st.remarks}` : `Carried forward from ${source_financial_year}`);

                        await updateReq.query(`
                            UPDATE ${this.tableName} SET
                                monthly_target = @monthly_target,
                                apr_target = @apr_target,
                                may_target = @may_target,
                                jun_target = @jun_target,
                                jul_target = @jul_target,
                                aug_target = @aug_target,
                                sep_target = @sep_target,
                                oct_target = @oct_target,
                                nov_target = @nov_target,
                                dec_target = @dec_target,
                                jan_target = @jan_target,
                                feb_target = @feb_target,
                                mar_target = @mar_target,
                                annual_target = @annual_target,
                                remarks = @remarks,
                                updated_by = @updated_by,
                                updated_at = GETDATE()
                            WHERE id = @id
                        `);
                        updatedCount++;
                    } else {
                        skippedCount++;
                    }
                } else {
                    // Insert new target record
                    const insertReq = pool.request()
                        .input('financial_year', sql.NVarChar(50), target_financial_year)
                        .input('employee_id', sql.Int, st.employee_id)
                        .input('monthly_target', sql.Float, baseMonthly)
                        .input('apr_target', sql.Float, newMonthTargets.apr_target)
                        .input('may_target', sql.Float, newMonthTargets.may_target)
                        .input('jun_target', sql.Float, newMonthTargets.jun_target)
                        .input('jul_target', sql.Float, newMonthTargets.jul_target)
                        .input('aug_target', sql.Float, newMonthTargets.aug_target)
                        .input('sep_target', sql.Float, newMonthTargets.sep_target)
                        .input('oct_target', sql.Float, newMonthTargets.oct_target)
                        .input('nov_target', sql.Float, newMonthTargets.nov_target)
                        .input('dec_target', sql.Float, newMonthTargets.dec_target)
                        .input('jan_target', sql.Float, newMonthTargets.jan_target)
                        .input('feb_target', sql.Float, newMonthTargets.feb_target)
                        .input('mar_target', sql.Float, newMonthTargets.mar_target)
                        .input('annual_target', sql.Float, newAnnual)
                        .input('remarks', sql.NVarChar(sql.MAX), st.remarks ? `Carried forward from ${source_financial_year}. ${st.remarks}` : `Carried forward from ${source_financial_year}`)
                        .input('created_by', sql.Int, userId || null);

                    await insertReq.query(`
                        INSERT INTO ${this.tableName} (
                            financial_year, employee_id, monthly_target,
                            apr_target, may_target, jun_target,
                            jul_target, aug_target, sep_target,
                            oct_target, nov_target, dec_target,
                            jan_target, feb_target, mar_target,
                            annual_target, remarks, is_active, created_by, created_at
                        ) VALUES (
                            @financial_year, @employee_id, @monthly_target,
                            @apr_target, @may_target, @jun_target,
                            @jul_target, @aug_target, @sep_target,
                            @oct_target, @nov_target, @dec_target,
                            @jan_target, @feb_target, @mar_target,
                            @annual_target, @remarks, 1, @created_by, GETDATE()
                        );
                    `);
                    carriedForwardCount++;
                }
            }

            return {
                success: true,
                carried_forward_count: carriedForwardCount,
                updated_count: updatedCount,
                skipped_count: skippedCount,
                source_financial_year,
                target_financial_year,
                message: `Successfully carried forward targets to ${target_financial_year} (${carriedForwardCount} created, ${updatedCount} updated, ${skippedCount} skipped).`
            };
        } catch (error) {
            throw new Error(`Error carrying forward targets: ${error.message}`);
        }
    }

    /**
     * Get all financial years (from financial_years table + distinct in targets)
     */
    static async getFinancialYears(req) {
        try {
            await this.ensureTable(req);
            const pool = await getConnection(req);

            const result = await pool.request().query(`
                SELECT 
                    id,
                    name,
                    FORMAT(start_date, 'yyyy-MM-dd') AS start_date,
                    FORMAT(end_date, 'yyyy-MM-dd') AS end_date,
                    is_active
                FROM financial_years
                WHERE is_active = 1
                ORDER BY start_date DESC, name DESC
            `);

            return result.recordset;
        } catch (error) {
            throw new Error(`Error fetching financial years: ${error.message}`);
        }
    }

    /**
     * Save a new financial year record
     */
    static async saveFinancialYear(data, userId, req) {
        try {
            await this.ensureTable(req);
            const pool = await getConnection(req);

            const { name, start_date, end_date, is_active = 1 } = data;

            if (!name || !start_date || !end_date) {
                throw new Error('Financial Year Name, Start Date, and End Date are required.');
            }

            // Check if already exists by name
            const check = await pool.request()
                .input('name', sql.NVarChar(50), name)
                .query(`SELECT id FROM financial_years WHERE name = @name`);

            if (check.recordset.length > 0) {
                const id = check.recordset[0].id;
                await pool.request()
                    .input('id', sql.Int, id)
                    .input('start_date', sql.Date, start_date)
                    .input('end_date', sql.Date, end_date)
                    .input('is_active', sql.TinyInt, is_active)
                    .input('updated_by', sql.Int, userId || null)
                    .query(`
                        UPDATE financial_years SET
                            start_date = @start_date,
                            end_date = @end_date,
                            is_active = @is_active,
                            updated_by = @updated_by,
                            updated_at = GETDATE()
                        WHERE id = @id
                    `);
                return { id, name, start_date, end_date, is_active, updated: true };
            } else {
                const insRes = await pool.request()
                    .input('name', sql.NVarChar(50), name)
                    .input('start_date', sql.Date, start_date)
                    .input('end_date', sql.Date, end_date)
                    .input('is_active', sql.TinyInt, is_active)
                    .input('created_by', sql.Int, userId || null)
                    .query(`
                        INSERT INTO financial_years (name, start_date, end_date, is_active, created_by, created_at)
                        VALUES (@name, @start_date, @end_date, @is_active, @created_by, GETDATE());
                        SELECT SCOPE_IDENTITY() AS id;
                    `);
                return { id: insRes.recordset[0].id, name, start_date, end_date, is_active, created: true };
            }
        } catch (error) {
            throw new Error(`Error saving financial year: ${error.message}`);
        }
    }

    static async getAllForDashboard(filters = {}, req) {
        try {
            const pool = await getConnection(req);

            let query = `
            SELECT
                t.*,
                FORMAT(t.start_date, 'yyyy-MM-dd') AS start_date,
                FORMAT(t.end_date, 'yyyy-MM-dd') AS end_date,
                CONCAT(ISNULL(e.first_name, ''), ' ', ISNULL(e.last_name, '')) AS employee_name,
                e.emp_no,
                e.mobile_no AS office_mobile_no,
                e.mobile_no,
                d.name AS department_name,
                pos.name AS position_name,
                bd.name AS branch_name
            FROM employee_targets t
            INNER JOIN employee e ON t.employee_id = e.id
            LEFT JOIN departments d ON e.department_id = d.id
            LEFT JOIN positions pos ON e.position_id = pos.id
            LEFT JOIN branch_details bd ON e.branch_id = bd.id
            WHERE t.is_active = 1
                AND (t.is_deleted IS NULL OR t.is_deleted != 1)
            `;

            const request = pool.request();

            if (filters.from_date && filters.to_date) {
            query += `
                AND (
                (t.start_date >= @from_date AND t.end_date <= @to_date)
                OR (t.start_date IS NULL AND t.financial_year = @financial_year)
                )
            `;

            request.input('from_date', sql.Date, filters.from_date);
            request.input('to_date', sql.Date, filters.to_date);

            if (filters.financial_year) {
                request.input('financial_year', sql.VarChar, filters.financial_year);
            }
            }

            if (filters.financial_year && filters.financial_year !== 'All') {
            query += ` AND t.financial_year = @financial_year_filter`;
            request.input(
                'financial_year_filter',
                sql.VarChar,
                filters.financial_year
            );
            }

            if (filters.employee_id && filters.employee_id !== 'All') {
            query += ` AND t.employee_id = @employee_id`;
            request.input('employee_id', sql.Int, Number(filters.employee_id));
            }

            query += `
            ORDER BY t.financial_year DESC, e.first_name ASC
            `;

            const result = await request.query(query);
            return result.recordset || [];

        } catch (error) {
            console.error('Error fetching dashboard employee targets:', error);
            throw error;
        }
        }
}

module.exports = Target;
