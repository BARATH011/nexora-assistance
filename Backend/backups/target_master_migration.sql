-- =====================================================================
-- Target Master & Employee Target Report Migration Script
-- Database: efs_live_db
-- =====================================================================

-- 1. Create employee_targets table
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
    PRINT 'Created employee_targets table successfully.';
END
GO

-- 2. Insert Menu Settings for Target Master (Admin Controls)
IF NOT EXISTS (SELECT 1 FROM menu_settings WHERE url = 'masters/target')
BEGIN
    INSERT INTO menu_settings (name, current_name, type, url, icon, parent_id, sort_order, created_at, is_active)
    VALUES ('Target', 'Target', 'item', 'masters/target', 'feather icon-target', 3, 35, GETDATE(), 1);
    PRINT 'Inserted Target Master in menu_settings.';
END
GO

-- 3. Grant User Permissions in users_menu_access for active users
INSERT INTO users_menu_access (user_id, menu_id, is_list, is_addnew, is_edit, is_view, created_by, created_at)
SELECT u.id, m.id, 1, 1, 1, 1, 1, GETDATE()
FROM users u
CROSS JOIN menu_settings m
WHERE m.url = 'masters/target'
AND NOT EXISTS (
    SELECT 1 FROM users_menu_access uma 
    WHERE uma.user_id = u.id AND uma.menu_id = m.id
);
PRINT 'Granted user_menu_access permissions for Target Master.';
GO

-- 4. Add start_date, end_date, and is_deleted columns to employee_targets
IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('employee_targets') AND name = 'start_date')
BEGIN
    ALTER TABLE employee_targets ADD start_date DATE NULL;
    ALTER TABLE employee_targets ADD end_date DATE NULL;
    PRINT 'Added start_date and end_date to employee_targets.';
END
GO

IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('employee_targets') AND name = 'is_deleted')
BEGIN
    ALTER TABLE employee_targets ADD is_deleted TINYINT NULL DEFAULT NULL;
    PRINT 'Added is_deleted to employee_targets.';
END
GO

-- 5. Create financial_years table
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
    PRINT 'Created financial_years table.';
END
GO

