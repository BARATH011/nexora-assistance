CREATE TABLE daily_plan (
    id INT IDENTITY(1,1) PRIMARY KEY,
    location_id INT NOT NULL,
    document_no NVARCHAR(50) NOT NULL,
    document_date DATE NOT NULL,
    shift NVARCHAR(50) NOT NULL,
    from_time TIME NOT NULL,
    to_time TIME NOT NULL,
    operation_id INT NOT NULL,
    production_date DATE NOT NULL,
    work_center_id INT NOT NULL,
    status NVARCHAR(20) DEFAULT 'Open',
    prepared_by INT,
    remarks TEXT,
    created_by INT NOT NULL,
    created_at DATETIME NOT NULL,
    updated_by INT,
    updated_at DATETIME
);






/////////////daily plan ITEMS/////////////

CREATE TABLE daily_plan_items (
    id INT IDENTITY(1,1) PRIMARY KEY,
    daily_plan_id INT NOT NULL,
    wo_item_code NVARCHAR(50),
    wo_item NVARCHAR(MAX),
    wo_no INT,
    wo_line_id INT,
    wo_id INT,
    process_id INT,
    process_name NVARCHAR(100),
    item_no NVARCHAR(50),
    item_id INT,
    item_name NVARCHAR(MAX),
    base_qty FLOAT,
    wo_qty FLOAT,
    plan_qty FLOAT,
    oper_code NVARCHAR(50),
    oper_name NVARCHAR(100),
    sequence NVARCHAR(50),
    machine_code NVARCHAR(50),
    machine_name NVARCHAR(100),
    operator_code NVARCHAR(50),
    operator_name NVARCHAR(100),
    from_time TIME,
    to_time TIME,
    remarks NVARCHAR(MAX),
    created_by INT,
    created_at DATETIME,
    updated_by INT,
    updated_at DATETIME,
    FOREIGN KEY (daily_plan_id) REFERENCES daily_plan(id)
);