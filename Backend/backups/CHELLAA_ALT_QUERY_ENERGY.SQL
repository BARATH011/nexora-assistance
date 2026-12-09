INSERT INTO menu_settings 
(name, current_name, type, url, icon, parent_id, sort_order, created_at, category_id)
VALUES 
('Service', NULL, 'collapse', NULL, 'service', 1, 5, GETDATE(), NULL);



INSERT INTO menu_settings 
(name, current_name, type, url, icon, parent_id, sort_order, created_at, category_id, is_approval, is_serial_no)
VALUES 
('Installation Request', NULL, 'item', 'service/install-req', 'feather icon-list', 6202, 1, GETDATE(), NULL, 0, NULL);

INSERT INTO menu_settings 
(name, current_name, type, url, icon, parent_id, sort_order, created_at, category_id, is_approval, is_serial_no)
VALUES 
('Installation', NULL, 'collapse', NULL, 'feather icon-list', 6202, 1, GETDATE(), NULL, 0, NULL);


UPDATE menu_settings SET parent_id = 6205 where id = 6203

INSERT INTO menu_settings 
(name, current_name, type, url, icon, parent_id, sort_order, created_at, category_id, is_approval, is_serial_no)
VALUES 
('Installation Assignment', NULL, 'item', 'service/install-assign', 'feather icon-list', 6205, 2, GETDATE(), NULL, 0, NULL);

select * from menu_settings


INSERT INTO menu_settings 
(name, current_name, type, url, icon, parent_id, sort_order, created_at, category_id, is_approval, is_serial_no)
VALUES 
('Pre-Installation Check', NULL, 'item', 'service/pre-install-check', 'feather icon-list', 6205, 3, GETDATE(), NULL, 0, NULL);

INSERT INTO menu_settings 
(name, current_name, type, url, icon, parent_id, sort_order, created_at, category_id, is_approval, is_serial_no)
VALUES 
('Installation Completion', NULL, 'item', 'service/install-completion', 'feather icon-list', 6205, 4, GETDATE(), NULL, 0, NULL);


INSERT INTO menu_settings(name, current_name, type, url, icon, parent_id, sort_order, created_at, updated_by, updated_at, category_id, is_approval, is_serial_no)
VALUES (
    
    'Service',
    NULL,
    'collapse',
    NULL,
    'feather icon-list',
    6202, 
    2,
    '2026-01-22 19:59:18.8566667', 
    NULL,
    NULL,
    NULL,
    0,
    NULL
);


INSERT INTO menu_settings 
(name, current_name, type, url, icon, parent_id, sort_order, created_at, category_id, is_approval, is_serial_no)
VALUES 
('Service Type', NULL, 'item', 'service/service-type', 'feather icon-list', 7207, 1, GETDATE(), NULL, 0, NULL);



INSERT INTO menu_settings ( name, current_name, type, url, icon, parent_id, sort_order, created_at, updated_by, updated_at, category_id, is_approval, is_serial_no)
VALUES (
 
    'Service Contract',
    NULL,
    'item',
    'service/service-contract',
    'feather icon-list',
    6205,
    2,
    CURRENT_TIMESTAMP,
    NULL,
    NULL,
    NULL,
    0,
    NULL
);




INSERT INTO menu_settings( name, current_name, type, url, icon, parent_id, sort_order, created_at, updated_by, updated_at, category_id, is_approval, is_serial_no)
VALUES (

  'Service Call',
  NULL,
  'item',
  'service/service-call',
  'feather icon-phone-call',
  6205, 
  6,
  GETDATE(),
  NULL,
  NULL,
  NULL,
  0,
  NULL
);



INSERT INTO menu_settings 
(name, current_name, type, url, icon, parent_id, sort_order, created_at, category_id, is_approval, is_serial_no)
VALUES 
('Engineer Allocation', NULL, 'item', 'service/engineer-allocation', 'feather icon-list', 7209, 7, GETDATE(), NULL, 0, NULL);



INSERT INTO menu_settings 
(name, current_name, type, url, icon, parent_id, sort_order, created_at, category_id, is_approval, is_serial_no)
VALUES 
('Service Execution', NULL, 'item', 'service/service-execution', 'feather icon-list', 7209, 8, GETDATE(), NULL, 0, NULL);

INSERT INTO menu_settings 
(name, current_name, type, url, icon, parent_id, sort_order, created_at, category_id, is_approval, is_serial_no)
VALUES 
('Spare Request', NULL, 'item', 'service/spare-request', 'feather icon-list', 7209, 9, GETDATE(), NULL, 0, NULL);

INSERT INTO menu_settings 
(name, current_name, type, url, icon, parent_id, sort_order, created_at, category_id, is_approval, is_serial_no)
VALUES 
('Service Completion', NULL, 'item', 'service/service-completion', 'feather icon-list', 7209, 9, GETDATE(), NULL, 0, NULL);

INSERT INTO menu_settings 
(name, current_name, type, url, icon, parent_id, sort_order, created_at, category_id, is_approval, is_serial_no)
VALUES 
('Service Feedback', NULL, 'item', 'service/service-feedback', 'feather icon-list', 7209, 10, GETDATE(), NULL, 0, NULL);


INSERT INTO menu_settings(name, current_name, type, url, icon, parent_id, sort_order, created_at, updated_by, updated_at, category_id, is_approval, is_serial_no)
VALUES (
    
    'Complaint',
    NULL,
    'collapse',
    NULL,
    'feather icon-list',
    6202, 
    3,
    '2026-01-22 19:59:18.8566667', 
    NULL,
    NULL,
    NULL,
    0,
    NULL
);



INSERT INTO menu_settings(name, current_name, type, url, icon, parent_id, sort_order, created_at, updated_by, updated_at, category_id, is_approval, is_serial_no)
VALUES (
    
    'Complaint',
    NULL,
    'collapse',
    NULL,
    'feather icon-list',
    6202, 
    3,
    '2026-01-22 19:59:18.8566667', 
    NULL,
    NULL,
    NULL,
    0,
    NULL
);

INSERT INTO menu_settings 
(name, current_name, type, url, icon, parent_id, sort_order, created_at, category_id, is_approval, is_serial_no)
VALUES 
('Customer Complaint', NULL, 'item', 'service/customer-complaint', 'feather icon-list', 8214, 1, GETDATE(), NULL, 0, NULL);


INSERT INTO menu_settings(name, current_name, type, url, icon, parent_id, sort_order, created_at, updated_by, updated_at, category_id, is_approval, is_serial_no)
VALUES (
    
    'Complaint',
    NULL,
    'collapse',
    NULL,
    'feather icon-list',
    6202, 
    3,
    '2026-01-22 19:59:18.8566667', 
    NULL,
    NULL,
    NULL,
    0,
    NULL
);

INSERT INTO menu_settings 
(name, current_name, type, url, icon, parent_id, sort_order, created_at, category_id, is_approval, is_serial_no)
VALUES 
('Customer Complaint', NULL, 'item', 'service/customer-complaint', 'feather icon-list', 8214, 1, GETDATE(), NULL, 0, NULL);

INSERT INTO menu_settings 
(name, current_name, type, url, icon, parent_id, sort_order, created_at, category_id, is_approval, is_serial_no)
VALUES 
('Corrective Action', NULL, 'item', 'service/corrective-action', 'feather icon-list', 8214, 2, GETDATE(), NULL, 0, NULL);


INSERT INTO menu_settings 
(name, current_name, type, url, icon, parent_id, sort_order, created_at, category_id, is_approval, is_serial_no)
VALUES 
('Corrective Action', NULL, 'item', 'service/corrective-action', 'feather icon-list', 8214, 2, GETDATE(), NULL, 0, NULL);



----------------------ENERGY MODULE TABLES-----------------------------------------------

CREATE TABLE installation_request (
    id INT IDENTITY(1,1) PRIMARY KEY,
    status NVARCHAR(50) DEFAULT 'Open',
    branch_id INT NULL,
    owner_id INT NULL,
    request_date DATE NOT NULL,
    request_no NVARCHAR(50) NOT NULL UNIQUE,
    customer_id INT NULL, 
    customer_name NVARCHAR(255) NULL,
    installation_address NVARCHAR(500) NULL,
    sales_order_id INT NULL,
    sales_order_no NVARCHAR(50) NULL,
    sales_employee_id INT NULL,
    sales_employee_name NVARCHAR(255) NULL,
    priority NVARCHAR(50) DEFAULT 'Medium',
    required_installation_date DATE NULL,
    requested_by_id INT NULL,
    requested_by_name NVARCHAR(255) NULL,
    contact_number NVARCHAR(50) NULL,
    email_id NVARCHAR(255) NULL,
    remarks NVARCHAR(MAX) NULL,
    is_active TINYINT DEFAULT 1,
    is_deleted TINYINT DEFAULT 0,
    created_by INT NOT NULL,
    created_at DATETIME DEFAULT GETDATE(),
    updated_by INT NULL,
    updated_at DATETIME NULL
);


CREATE TABLE installation_request_items (
    id INT IDENTITY(1,1) PRIMARY KEY,
    install_req_id INT NOT NULL,
    item_id INT NULL,
    item_no NVARCHAR(100) NOT NULL,
    item_code NVARCHAR(100) NULL,
    description NVARCHAR(500) NULL,
    uom_code NVARCHAR(50) NULL,
    so_qty FLOAT DEFAULT 0,
    invoice_qty FLOAT DEFAULT 0,
    remarks NVARCHAR(500) NULL,
    is_deleted TINYINT DEFAULT 0,
    created_by INT NOT NULL,
    created_at DATETIME DEFAULT GETDATE(),
    updated_by INT NULL,
    updated_at DATETIME NULL,
    FOREIGN KEY (install_req_id) REFERENCES installation_request(id) ON DELETE CASCADE
);


CREATE INDEX idx_install_req_request_no ON installation_request(request_no);
CREATE INDEX idx_install_req_customer_id ON installation_request(customer_id);
CREATE INDEX idx_install_req_status ON installation_request(status);
CREATE INDEX idx_install_req_date ON installation_request(request_date);
CREATE INDEX idx_install_req_items_parent ON installation_request_items(install_req_id);



CREATE TABLE installation_assignment (
    id INT IDENTITY(1,1) PRIMARY KEY,
    status NVARCHAR(50) DEFAULT 'Open',
    branch_id INT NULL,
    owner_id INT NULL,
    assignment_date DATE NOT NULL,
    assignment_num NVARCHAR(50) NOT NULL UNIQUE,
    
    -- Assignment Details
    assigned_engineer_id INT NULL,
    assigned_engineer_name NVARCHAR(255) NULL,
    support_team NVARCHAR(100) NULL,
    team_size INT DEFAULT 1,
    
    -- Customer & Request Details
    customer_id INT NULL,
    customer_name NVARCHAR(255) NULL,
    request_id INT NULL,
    request_no NVARCHAR(50) NULL,
    installation_address NVARCHAR(500) NULL,
    
    -- Sales Order Details
    sales_order_id INT NULL,
    sales_order_no NVARCHAR(50) NULL,
    sales_employee_id INT NULL,
    sales_employee_name NVARCHAR(255) NULL,
    
    -- Dates & Priority
    priority NVARCHAR(50) DEFAULT 'Medium',
    required_installation_date DATE NULL,
    planned_installation_date DATE NULL,
    completion_date DATETIME NULL,
    completion_notes NVARCHAR(MAX) NULL,
    
    -- Requestor Details
    requested_by_id INT NULL,
    requested_by_name NVARCHAR(255) NULL,
    contact_number NVARCHAR(50) NULL,
    email_id NVARCHAR(255) NULL,
    
    -- General
    remarks NVARCHAR(MAX) NULL,
    is_active TINYINT DEFAULT 1,
    is_deleted TINYINT DEFAULT 0,
    created_by INT NOT NULL,
    created_at DATETIME DEFAULT GETDATE(),
    updated_by INT NULL,
    updated_at DATETIME NULL,
    
    -- Indexes
    INDEX idx_install_assign_num (assignment_num),
    INDEX idx_install_assign_customer (customer_id),
    INDEX idx_install_assign_engineer (assigned_engineer_id),
    INDEX idx_install_assign_request (request_id),
    INDEX idx_install_assign_status (status),
    INDEX idx_install_assign_date (assignment_date),
    INDEX idx_install_assign_planned_date (planned_installation_date)
);

CREATE TABLE installation_assignment_items (
    id INT IDENTITY(1,1) PRIMARY KEY,
    install_assign_id INT NOT NULL,
    item_id INT NULL,
    item_no NVARCHAR(100) NOT NULL,
    item_code NVARCHAR(100) NULL,
    description NVARCHAR(500) NULL,
    uom_code NVARCHAR(50) NULL,
    so_qty FLOAT DEFAULT 0,
    invoice_qty FLOAT DEFAULT 0,
    remarks NVARCHAR(500) NULL,
    is_deleted TINYINT DEFAULT 0,
    created_by INT NOT NULL,
    created_at DATETIME DEFAULT GETDATE(),
    updated_by INT NULL,
    updated_at DATETIME NULL,
    
    FOREIGN KEY (install_assign_id) REFERENCES installation_assignment(id) ON DELETE CASCADE,
    INDEX idx_install_assign_items_parent (install_assign_id)
);




-------PRE-INSTALL-CHECK TABLES----
-- Pre-Installation Check Master Table
CREATE TABLE pre_installation_check (
    id INT IDENTITY(1,1) PRIMARY KEY,
    status NVARCHAR(50) DEFAULT 'Open',
    branch_id INT NULL,
    owner_id INT NULL,
    assignment_date DATE NOT NULL,
    assignment_num NVARCHAR(50) NOT NULL UNIQUE,
    
    -- Customer Details
    customer_id INT NULL,
    customer_name NVARCHAR(255) NULL,
    contact_person_name NVARCHAR(255) NULL,
    contact_number NVARCHAR(50) NULL,
    email_id NVARCHAR(255) NULL,
    installation_address NVARCHAR(500) NULL,
    
    -- Related Documents
    installation_assignment_num NVARCHAR(50) NULL,
    
    -- Dates & Priority
    planned_installation_date DATE NULL,
    priority NVARCHAR(50) DEFAULT 'Medium',
    
    -- Employee Details
    sales_employee_id INT NULL,
    sales_employee_name NVARCHAR(255) NULL,
    
    -- Approval Details
    approval_date DATETIME NULL,
    approval_remarks NVARCHAR(MAX) NULL,
    
    -- General
    remarks NVARCHAR(MAX) NULL,
    is_active TINYINT DEFAULT 1,
    is_deleted TINYINT DEFAULT 0,
    created_by INT NOT NULL,
    created_at DATETIME DEFAULT GETDATE(),
    updated_by INT NULL,
    updated_at DATETIME NULL,
    
    INDEX idx_pre_install_check_num (assignment_num),
    INDEX idx_pre_install_check_customer (customer_id),
    INDEX idx_pre_install_check_assignment (installation_assignment_num),
    INDEX idx_pre_install_check_status (status),
    INDEX idx_pre_install_check_date (assignment_date)
);

-- Site Readiness Checklist Table
CREATE TABLE pre_installation_check_site_readiness (
    id INT IDENTITY(1,1) PRIMARY KEY,
    pre_install_check_id INT NOT NULL UNIQUE,
    floor_leveled BIT NULL,
    adequate_space BIT NULL,
    ceiling_height BIT NULL,
    power_supply BIT NULL,
    power_point_location BIT NULL,
    ups_stabilizer BIT NULL,
    remarks NVARCHAR(500) NULL,
    is_deleted TINYINT DEFAULT 0,
    created_by INT NOT NULL,
    created_at DATETIME DEFAULT GETDATE(),
    updated_by INT NULL,
    updated_at DATETIME NULL,
    
    FOREIGN KEY (pre_install_check_id) REFERENCES pre_installation_check(id) ON DELETE CASCADE
);

-- Logistics & Accessibility Checklist Table
CREATE TABLE pre_installation_check_logistics (
    id INT IDENTITY(1,1) PRIMARY KEY,
    pre_install_check_id INT NOT NULL UNIQUE,
    lift_available BIT NULL,
    staircase_access BIT NULL,
    entry_door_size BIT NULL,
    material_unloading BIT NULL,
    working_hours_restriction BIT NULL,
    remarks NVARCHAR(500) NULL,
    is_deleted TINYINT DEFAULT 0,
    created_by INT NOT NULL,
    created_at DATETIME DEFAULT GETDATE(),
    updated_by INT NULL,
    updated_at DATETIME NULL,
    
    FOREIGN KEY (pre_install_check_id) REFERENCES pre_installation_check(id) ON DELETE CASCADE
);

-- Inspection Details Table
CREATE TABLE pre_installation_check_inspection_details (
    id INT IDENTITY(1,1) PRIMARY KEY,
    pre_install_check_id INT NOT NULL UNIQUE,
    inspector_engineer_name NVARCHAR(255) NULL,
    inspector_engineer_id INT NULL,
    inspection_completed_date DATE NULL,
    customer_acknowledgement BIT DEFAULT 0,
    remarks NVARCHAR(500) NULL,
    is_deleted TINYINT DEFAULT 0,
    created_by INT NOT NULL,
    created_at DATETIME DEFAULT GETDATE(),
    updated_by INT NULL,
    updated_at DATETIME NULL,
    
    FOREIGN KEY (pre_install_check_id) REFERENCES pre_installation_check(id) ON DELETE CASCADE
);
------completion details table---
-- Installation Completion Master Table
CREATE TABLE installation_completion (
    id INT IDENTITY(1,1) PRIMARY KEY,
    status NVARCHAR(50) DEFAULT 'Open',
    branch_id INT NULL,
    owner_id INT NULL,
    completion_date DATE NOT NULL,
    completion_num NVARCHAR(50) NOT NULL UNIQUE,
    
    -- Customer Details
    customer_id INT NULL,
    customer_name NVARCHAR(255) NULL,
    contact_person NVARCHAR(255) NULL,
    email_id NVARCHAR(255) NULL,
    installation_address NVARCHAR(500) NULL,
    
    -- Related Documents
    installation_assignment_num NVARCHAR(50) NULL,
    pre_installation_status NVARCHAR(50) NULL,
    
    -- Dates
    installation_start_date DATE NULL,
    installation_end_date DATE NULL,
    
    -- Employee Details
    sales_employee_id INT NULL,
    sales_employee_name NVARCHAR(255) NULL,
    engineer_id INT NULL,
    engineer_name NVARCHAR(255) NULL,
    
    -- Confirmations
    customer_confirmation BIT DEFAULT 0,
    customer_acknowledgement BIT DEFAULT 0,
    
    -- Approval Details
    approval_date DATETIME NULL,
    approval_remarks NVARCHAR(MAX) NULL,
    
    -- General
    remarks NVARCHAR(MAX) NULL,
    is_active TINYINT DEFAULT 1,
    is_deleted TINYINT DEFAULT 0,
    created_by INT NOT NULL,
    created_at DATETIME DEFAULT GETDATE(),
    updated_by INT NULL,
    updated_at DATETIME NULL,
    
    INDEX idx_installation_completion_num (completion_num),
    INDEX idx_installation_completion_customer (customer_id),
    INDEX idx_installation_completion_engineer (engineer_id),
    INDEX idx_installation_completion_assignment (installation_assignment_num),
    INDEX idx_installation_completion_status (status),
    INDEX idx_installation_completion_date (completion_date)
);

-- Installation Completion Items Table
CREATE TABLE installation_completion_items (
    id INT IDENTITY(1,1) PRIMARY KEY,
    installation_completion_id INT NOT NULL,
    item_id INT NULL,
    item_no NVARCHAR(100) NOT NULL,
    model NVARCHAR(100) NULL,
    item_code NVARCHAR(100) NULL,
    description NVARCHAR(500) NULL,
    uom_code NVARCHAR(50) NULL,
    so_qty FLOAT DEFAULT 0,
    invoice_qty FLOAT DEFAULT 0,
    installed_qty FLOAT DEFAULT 0,
    remarks NVARCHAR(500) NULL,
    is_deleted TINYINT DEFAULT 0,
    created_by INT NOT NULL,
    created_at DATETIME DEFAULT GETDATE(),
    updated_by INT NULL,
    updated_at DATETIME NULL,
    
    FOREIGN KEY (installation_completion_id) REFERENCES installation_completion(id) ON DELETE CASCADE,
    INDEX idx_installation_completion_items_parent (installation_completion_id)
);

-- Installation Checklist Table
CREATE TABLE installation_completion_installation_checklist (
    id INT IDENTITY(1,1) PRIMARY KEY,
    installation_completion_id INT NOT NULL UNIQUE,
    equipment_installed_as_per_layout BIT NULL,
    equipment_levelled_secured BIT NULL,
    electrical_connections_completed BIT NULL,
    calibration_testing_done BIT NULL,
    trial_run_successful BIT NULL,
    is_deleted TINYINT DEFAULT 0,
    created_by INT NOT NULL,
    created_at DATETIME DEFAULT GETDATE(),
    updated_by INT NULL,
    updated_at DATETIME NULL,
    
    FOREIGN KEY (installation_completion_id) REFERENCES installation_completion(id) ON DELETE CASCADE
);

-- Safety & Quality Checklist Table
CREATE TABLE installation_completion_safety_quality_checklist (
    id INT IDENTITY(1,1) PRIMARY KEY,
    installation_completion_id INT NOT NULL UNIQUE,
    safety_guards_fixed BIT NULL,
    no_physical_damage BIT NULL,
    noise_vibration_within_limit BIT NULL,
    area_cleaned BIT NULL,
    is_deleted TINYINT DEFAULT 0,
    created_by INT NOT NULL,
    created_at DATETIME DEFAULT GETDATE(),
    updated_by INT NULL,
    updated_at DATETIME NULL,
    
    FOREIGN KEY (installation_completion_id) REFERENCES installation_completion(id) ON DELETE CASCADE
);

-- User Training & Handover Table
CREATE TABLE installation_completion_user_training_handover (
    id INT IDENTITY(1,1) PRIMARY KEY,
    installation_completion_id INT NOT NULL UNIQUE,
    user_training_provided BIT NULL,
    training_duration INT DEFAULT 0,
    user_manual_handed_over BIT NULL,
    warranty_card_explained BIT NULL,
    is_deleted TINYINT DEFAULT 0,
    created_by INT NOT NULL,
    created_at DATETIME DEFAULT GETDATE(),
    updated_by INT NULL,
    updated_at DATETIME NULL,
    
    FOREIGN KEY (installation_completion_id) REFERENCES installation_completion(id) ON DELETE CASCADE
);

-- Pending Issues Table
CREATE TABLE installation_completion_pending_issues (
    id INT IDENTITY(1,1) PRIMARY KEY,
    installation_completion_id INT NOT NULL UNIQUE,
    issue_exists BIT DEFAULT 0,
    issue_details NVARCHAR(MAX) NULL,
    is_deleted TINYINT DEFAULT 0,
    created_by INT NOT NULL,
    created_at DATETIME DEFAULT GETDATE(),
    updated_by INT NULL,
    updated_at DATETIME NULL,
    
    FOREIGN KEY (installation_completion_id) REFERENCES installation_completion(id) ON DELETE CASCADE
);
CREATE TABLE installation_completion_details (
    id INT IDENTITY(1,1) PRIMARY KEY,
    installation_completion_id INT NOT NULL UNIQUE,
    engineer_name NVARCHAR(255) NULL,
    customer_confirmation BIT DEFAULT 0,
    customer_acknowledgement BIT DEFAULT 0,
    remarks NVARCHAR(500) NULL,
    is_deleted TINYINT DEFAULT 0,
    created_by INT NOT NULL,
    created_at DATETIME DEFAULT GETDATE(),
    updated_by INT NULL,
    updated_at DATETIME NULL,
    
    FOREIGN KEY (installation_completion_id) REFERENCES installation_completion(id) ON DELETE CASCADE
);

-----SERVICE TYPE TABLE----


-- Service Type Table
CREATE TABLE service_type (
    id INT IDENTITY(1,1) PRIMARY KEY,
    type_code NVARCHAR(50) NOT NULL UNIQUE,
    service_type_name NVARCHAR(255) NOT NULL,
    is_active TINYINT DEFAULT 1,
    is_deleted TINYINT DEFAULT 0,
    created_by INT NOT NULL,
    created_at DATETIME DEFAULT GETDATE(),
    updated_by INT NULL,
    updated_at DATETIME NULL,
    deleted_at DATETIME NULL,
    
    INDEX idx_service_type_code (type_code),
    INDEX idx_service_type_name (service_type_name),
    INDEX idx_service_type_active (is_active),
    INDEX idx_service_type_deleted (is_deleted)
);

----------------------------SERVICE CONTRACT TABLE----------------------------



CREATE TABLE service_contract (
    id INT IDENTITY(1,1) PRIMARY KEY,
    status NVARCHAR(50) DEFAULT 'Open',
    branch NVARCHAR(50) NULL,
    owner_id INT NULL,
    contract_code NVARCHAR(100) NULL,
    contract_date DATE NOT NULL,
    start_date DATE NULL,
    end_date DATE NULL,
    contract_type NVARCHAR(50) NULL,
    service_type NVARCHAR(255) NULL,
    
    -- Customer Information
    customer_id INT NULL,
    customer_name NVARCHAR(255) NULL,
    branch_location NVARCHAR(255) NULL,
    contact_person NVARCHAR(255) NULL,
    mobile_number NVARCHAR(50) NULL,
    email_id NVARCHAR(255) NULL,
    
    -- Document Number
    contract_no NVARCHAR(50) NOT NULL UNIQUE,
    
    -- Audit Fields
    is_active TINYINT DEFAULT 1,
    is_deleted TINYINT DEFAULT 0,
    created_by INT NOT NULL,
    created_at DATETIME DEFAULT GETDATE(),
    updated_by INT NULL,
    updated_at DATETIME NULL,
    
    INDEX idx_service_contract_no (contract_no),
    INDEX idx_service_contract_customer (customer_id),
    INDEX idx_service_contract_status (status),
    INDEX idx_service_contract_date (contract_date)
);


CREATE TABLE service_contract_customer_details (
    id INT IDENTITY(1,1) PRIMARY KEY,
    service_contract_id INT NOT NULL UNIQUE,
    branch_location NVARCHAR(255) NULL,
    contact_person NVARCHAR(255) NULL,
    mobile_number NVARCHAR(50) NULL,
    email_id NVARCHAR(255) NULL,
    is_deleted TINYINT DEFAULT 0,
    created_by INT NOT NULL,
    created_at DATETIME DEFAULT GETDATE(),
    updated_by INT NULL,
    updated_at DATETIME NULL,
    
    FOREIGN KEY (service_contract_id) REFERENCES service_contract(id) ON DELETE CASCADE
);


CREATE TABLE service_contract_coverage (
    id INT IDENTITY(1,1) PRIMARY KEY,
    service_contract_id INT NOT NULL UNIQUE,
    no_of_preventive_visits INT DEFAULT 0,
    breakdown_visits_allowed INT DEFAULT 0,
    response_time_hours NVARCHAR(50) NULL,
    resolution_time_hours NVARCHAR(50) NULL,
    is_deleted TINYINT DEFAULT 0,
    created_by INT NOT NULL,
    created_at DATETIME DEFAULT GETDATE(),
    updated_by INT NULL,
    updated_at DATETIME NULL,
    
    FOREIGN KEY (service_contract_id) REFERENCES service_contract(id) ON DELETE CASCADE
);


CREATE TABLE service_contract_spare_billing (
    id INT IDENTITY(1,1) PRIMARY KEY,
    service_contract_id INT NOT NULL UNIQUE,
    spares_included NVARCHAR(10) DEFAULT 'No',
    spares_discount_percentage FLOAT DEFAULT 0,
    consumables_included NVARCHAR(10) DEFAULT 'No',
    labour_charges_included NVARCHAR(10) DEFAULT 'No',
    travel_charges_included NVARCHAR(10) DEFAULT 'No',
    is_deleted TINYINT DEFAULT 0,
    created_by INT NOT NULL,
    created_at DATETIME DEFAULT GETDATE(),
    updated_by INT NULL,
    updated_at DATETIME NULL,
    
    FOREIGN KEY (service_contract_id) REFERENCES service_contract(id) ON DELETE CASCADE
);


CREATE TABLE service_contract_commercial_payment (
    id INT IDENTITY(1,1) PRIMARY KEY,
    service_contract_id INT NOT NULL UNIQUE,
    contract_value FLOAT DEFAULT 0,
    gst_percentage FLOAT DEFAULT 0,
    total_contract_amount FLOAT DEFAULT 0,
    billing_frequency NVARCHAR(50) NULL,
    payment_terms NVARCHAR(255) NULL,
    is_deleted TINYINT DEFAULT 0,
    created_by INT NOT NULL,
    created_at DATETIME DEFAULT GETDATE(),
    updated_by INT NULL,
    updated_at DATETIME NULL,
    
    FOREIGN KEY (service_contract_id) REFERENCES service_contract(id) ON DELETE CASCADE
);


CREATE TABLE service_contract_sla_penalty (
    id INT IDENTITY(1,1) PRIMARY KEY,
    service_contract_id INT NOT NULL UNIQUE,
    sla_applicable NVARCHAR(10) DEFAULT 'No',
    penalty_applicable NVARCHAR(10) DEFAULT 'No',
    penalty_percentage_or_amount NVARCHAR(50) NULL,
    service_exclusions NVARCHAR(MAX) NULL,
    is_deleted TINYINT DEFAULT 0,
    created_by INT NOT NULL,
    created_at DATETIME DEFAULT GETDATE(),
    updated_by INT NULL,
    updated_at DATETIME NULL,
    
    FOREIGN KEY (service_contract_id) REFERENCES service_contract(id) ON DELETE CASCADE
);


CREATE TABLE service_contract_internal_controls (
    id INT IDENTITY(1,1) PRIMARY KEY,
    service_contract_id INT NOT NULL UNIQUE,
    assigned_service_manager_id INT NULL,
    assigned_service_technician_id INT NULL,
    is_deleted TINYINT DEFAULT 0,
    created_by INT NOT NULL,
    created_at DATETIME DEFAULT GETDATE(),
    updated_by INT NULL,
    updated_at DATETIME NULL,
    
    FOREIGN KEY (service_contract_id) REFERENCES service_contract(id) ON DELETE CASCADE
);


CREATE TABLE service_contract_remarks_attachments (
    id INT IDENTITY(1,1) PRIMARY KEY,
    service_contract_id INT NOT NULL UNIQUE,
    internal_remarks NVARCHAR(MAX) NULL,
    customer_remarks NVARCHAR(MAX) NULL,
    is_deleted TINYINT DEFAULT 0,
    created_by INT NOT NULL,
    created_at DATETIME DEFAULT GETDATE(),
    updated_by INT NULL,
    updated_at DATETIME NULL,
    
    FOREIGN KEY (service_contract_id) REFERENCES service_contract(id) ON DELETE CASCADE
);


----------------------SERVICE CALL TABLE----------------------------



CREATE TABLE service_call (
    id INT IDENTITY(1,1) PRIMARY KEY,
    status NVARCHAR(50) DEFAULT 'Open',
    branch NVARCHAR(50) NULL,
    owner_id INT NULL,
    service_call_num NVARCHAR(50) NOT NULL UNIQUE,
    service_call_date DATE NOT NULL,
    
    -- Customer Details
    customer_id INT NULL,
    customer_name NVARCHAR(255) NULL,
    branch_location NVARCHAR(255) NULL,
    contact_person NVARCHAR(255) NULL,
    mobile_num NVARCHAR(50) NULL,
    email_id NVARCHAR(255) NULL,
    
    -- Call Details
    call_type NVARCHAR(50) NULL,
    priority NVARCHAR(50) NULL,
    call_status NVARCHAR(50) DEFAULT 'Open',
    
    -- Contract Details
    contract_num NVARCHAR(50) NULL,
    contract_type NVARCHAR(50) NULL,
    contract_status NVARCHAR(50) NULL,
    
    -- Assignment Details
    assigned_engineer_id INT NULL,
    assigned_engineer_name NVARCHAR(255) NULL,
    team_size INT DEFAULT 1,
    support_team NVARCHAR(255) NULL,
    
    -- Completion Details
    completion_date DATETIME NULL,
    completion_notes NVARCHAR(MAX) NULL,
    reassignment_reason NVARCHAR(MAX) NULL,
    
    -- Audit Fields
    is_active TINYINT DEFAULT 1,
    is_deleted TINYINT DEFAULT 0,
    created_by INT NOT NULL,
    created_at DATETIME DEFAULT GETDATE(),
    updated_by INT NULL,
    updated_at DATETIME NULL,
    
    CONSTRAINT idx_service_call_num UNIQUE (service_call_num)
);


CREATE INDEX idx_service_call_customer ON service_call(customer_id);
CREATE INDEX idx_service_call_engineer ON service_call(assigned_engineer_id);
CREATE INDEX idx_service_call_status ON service_call(call_status);
CREATE INDEX idx_service_call_date ON service_call(service_call_date);
CREATE INDEX idx_service_call_contract ON service_call(contract_num);


CREATE TABLE service_call_equipment (
    id INT IDENTITY(1,1) PRIMARY KEY,
    service_call_id INT NOT NULL,
    s_no NVARCHAR(50) NULL,
    item_id INT NULL,
    item_no NVARCHAR(100) NOT NULL,
    item_code NVARCHAR(100) NULL,
    description NVARCHAR(500) NULL,
    model NVARCHAR(255) NULL,
    uom NVARCHAR(50) NULL,
    so_qty FLOAT DEFAULT 0,
    invoice_qty FLOAT DEFAULT 0,
    remarks NVARCHAR(500) NULL,
    is_deleted TINYINT DEFAULT 0,
    created_by INT NOT NULL,
    created_at DATETIME DEFAULT GETDATE(),
    updated_by INT NULL,
    updated_at DATETIME NULL,
    
    FOREIGN KEY (service_call_id) REFERENCES service_call(id) ON DELETE CASCADE
);


CREATE INDEX idx_service_call_equipment_parent ON service_call_equipment(service_call_id);


-----------------------ENGINEER ALLOCATION TABLE----------------------------


-- Engineer Allocation Master Table
CREATE TABLE engineer_allocation (
    id INT IDENTITY(1,1) PRIMARY KEY,
    status NVARCHAR(50) DEFAULT 'Open',
    branch NVARCHAR(50) NULL,
    owner_id INT NULL,
    service_call_num NVARCHAR(50) NULL,
    allocation_num NVARCHAR(50) NOT NULL UNIQUE,
    service_call_date DATE NULL,
    allocation_date DATE NOT NULL,
    
    -- Customer Details
    customer_id INT NULL,
    customer_name NVARCHAR(255) NULL,
    customer_code NVARCHAR(50) NULL,
    
    -- Call Details
    call_type NVARCHAR(50) NULL,
    priority NVARCHAR(50) NULL,
    call_status NVARCHAR(50) NULL,
    
    -- Location & Contact
    branch_location NVARCHAR(255) NULL,
    contact_person NVARCHAR(255) NULL,
    contract_num NVARCHAR(50) NULL,
    mobile_num NVARCHAR(50) NULL,
    contract_type NVARCHAR(50) NULL,
    email_id NVARCHAR(255) NULL,
    
    -- Audit Fields
    is_active TINYINT DEFAULT 1,
    is_deleted TINYINT DEFAULT 0,
    created_by INT NOT NULL,
    created_at DATETIME DEFAULT GETDATE(),
    updated_by INT NULL,
    updated_at DATETIME NULL,
    
    CONSTRAINT idx_engineer_allocation_num UNIQUE (allocation_num)
);

-- Engineer Allocation Details Table
CREATE TABLE engineer_allocation_details (
    id INT IDENTITY(1,1) PRIMARY KEY,
    engineer_allocation_id INT NOT NULL UNIQUE,
    
    -- Assigned Engineer
    assigned_engineer_id INT NULL,
    assigned_engineer_name NVARCHAR(255) NULL,
    support_team NVARCHAR(255) NULL,
    team_size INT DEFAULT 0,
    service_instruction NVARCHAR(MAX) NULL,
    
    -- Reassign Engineer
    reassign_engineer_id INT NULL,
    reassign_engineer_name NVARCHAR(255) NULL,
    reassign_reason NVARCHAR(MAX) NULL,
    
    is_deleted TINYINT DEFAULT 0,
    created_by INT NOT NULL,
    created_at DATETIME DEFAULT GETDATE(),
    updated_by INT NULL,
    updated_at DATETIME NULL,
    
    FOREIGN KEY (engineer_allocation_id) REFERENCES engineer_allocation(id) ON DELETE CASCADE
);

-- Schedule Availability Table
CREATE TABLE schedule_availability (
    id INT IDENTITY(1,1) PRIMARY KEY,
    engineer_allocation_id INT NOT NULL UNIQUE,
    planned_visit_date DATE NULL,
    planned_visit_time NVARCHAR(50) NULL,
    expected_work_duration NVARCHAR(100) NULL,
    remarks NVARCHAR(500) NULL,
    is_deleted TINYINT DEFAULT 0,
    created_by INT NOT NULL,
    created_at DATETIME DEFAULT GETDATE(),
    updated_by INT NULL,
    updated_at DATETIME NULL,
    
    FOREIGN KEY (engineer_allocation_id) REFERENCES engineer_allocation(id) ON DELETE CASCADE
);

-- Engineer Allocation Remarks Table
CREATE TABLE engineer_allocation_remarks (
    id INT IDENTITY(1,1) PRIMARY KEY,
    engineer_allocation_id INT NOT NULL UNIQUE,
    internal_remarks NVARCHAR(MAX) NULL,
    is_deleted TINYINT DEFAULT 0,
    created_by INT NOT NULL,
    created_at DATETIME DEFAULT GETDATE(),
    updated_by INT NULL,
    updated_at DATETIME NULL,
    
    FOREIGN KEY (engineer_allocation_id) REFERENCES engineer_allocation(id) ON DELETE CASCADE
);


CREATE INDEX idx_engineer_allocation_customer ON engineer_allocation(customer_id);

CREATE INDEX idx_engineer_allocation_status ON engineer_allocation(status);
CREATE INDEX idx_engineer_allocation_date ON engineer_allocation(allocation_date);
CREATE INDEX idx_engineer_allocation_service_call ON engineer_allocation(service_call_num);

CREATE INDEX idx_engineer_allocation_details_assigned ON engineer_allocation_details(assigned_engineer_id);
CREATE INDEX idx_engineer_allocation_details_reassign ON engineer_allocation_details(reassign_engineer_id);



-- Service Execution Master Table
CREATE TABLE service_execution (
    id INT IDENTITY(1,1) PRIMARY KEY,
    status NVARCHAR(50) DEFAULT 'Open',
    branch NVARCHAR(50) NULL,
    owner_id INT NULL,
    service_call_num NVARCHAR(50) NULL,
    job_card_num NVARCHAR(50) NOT NULL UNIQUE,
    allocation_num NVARCHAR(50) NULL,
    job_card_date DATE NOT NULL,
    
    -- Customer Details
    customer_id INT NULL,
    customer_code NVARCHAR(50) NULL,
    customer_name NVARCHAR(255) NULL,
    
    -- Call Details
    call_type NVARCHAR(50) DEFAULT 'Breakdown',
    priority NVARCHAR(50) DEFAULT 'Medium',
    branch_location NVARCHAR(255) NULL,
    job_status NVARCHAR(50) DEFAULT 'Open',
    
    -- Contact Details
    contact_person NVARCHAR(255) NULL,
    contract_num NVARCHAR(50) NULL,
    mobile_num NVARCHAR(50) NULL,
    contract_type NVARCHAR(50) DEFAULT 'AMC',
    contract_status NVARCHAR(50) DEFAULT 'Active',
    email_id NVARCHAR(255) NULL,
    
    -- Audit Fields
    is_active TINYINT DEFAULT 1,
    is_deleted TINYINT DEFAULT 0,
    created_by INT NOT NULL,
    created_at DATETIME DEFAULT GETDATE(),
    updated_by INT NULL,
    updated_at DATETIME NULL,
    
    CONSTRAINT idx_service_execution_job_card UNIQUE (job_card_num)
);

-- Equipment Details Table
CREATE TABLE service_execution_equipment (
    id INT IDENTITY(1,1) PRIMARY KEY,
    service_execution_id INT NOT NULL UNIQUE,
    equipment_type NVARCHAR(255) NULL,
    equipment_model NVARCHAR(255) NULL,
    serial_num NVARCHAR(100) NULL,
    warranty_status NVARCHAR(50) DEFAULT 'Out of Warranty',
    is_deleted TINYINT DEFAULT 0,
    created_by INT NOT NULL,
    created_at DATETIME DEFAULT GETDATE(),
    updated_by INT NULL,
    updated_at DATETIME NULL,
    
    FOREIGN KEY (service_execution_id) REFERENCES service_execution(id) ON DELETE CASCADE
);

-- Engineer Visits Table (includes both Visit 1 and Visit 2)
CREATE TABLE service_execution_engineer_visits (
    id INT IDENTITY(1,1) PRIMARY KEY,
    service_execution_id INT NOT NULL UNIQUE,
    
    -- Visit 1
    visit1_engineer_id INT NULL,
    visit1_engineer_name NVARCHAR(255) NULL,
    visit1_travel_start_time NVARCHAR(50) NULL,
    visit1_arrival_time NVARCHAR(50) NULL,
    visit1_work_start_time NVARCHAR(50) NULL,
    visit1_work_end_time NVARCHAR(50) NULL,
    visit1_total_hours NVARCHAR(50) NULL,
    visit1_problem_observed NVARCHAR(MAX) NULL,
    visit1_root_cause NVARCHAR(MAX) NULL,
    visit1_action_taken NVARCHAR(MAX) NULL,
    visit1_equipment_status NVARCHAR(50) DEFAULT 'Working',
    visit1_preventive_recommendation NVARCHAR(MAX) NULL,
    visit1_next_visit_required NVARCHAR(10) DEFAULT 'No',
    visit1_next_visit_date DATE NULL,
    
    -- Visit 2
    visit2_engineer_id INT NULL,
    visit2_engineer_name NVARCHAR(255) NULL,
    visit2_travel_start_time NVARCHAR(50) NULL,
    visit2_arrival_time NVARCHAR(50) NULL,
    visit2_work_start_time NVARCHAR(50) NULL,
    visit2_work_end_time NVARCHAR(50) NULL,
    visit2_total_hours NVARCHAR(50) NULL,
    visit2_problem_observed NVARCHAR(MAX) NULL,
    visit2_root_cause NVARCHAR(MAX) NULL,
    visit2_action_taken NVARCHAR(MAX) NULL,
    
    is_deleted TINYINT DEFAULT 0,
    created_by INT NOT NULL,
    created_at DATETIME DEFAULT GETDATE(),
    updated_by INT NULL,
    updated_at DATETIME NULL,
    
    FOREIGN KEY (service_execution_id) REFERENCES service_execution(id) ON DELETE CASCADE
);

-- Spare Used Table
CREATE TABLE service_execution_spare_used (
    id INT IDENTITY(1,1) PRIMARY KEY,
    service_execution_id INT NOT NULL,
    sl_no INT NULL,
    spare_id INT NULL,
    spare_code NVARCHAR(100) NULL,
    spare_name NVARCHAR(255) NOT NULL,
    qty FLOAT DEFAULT 1,
    unit_price FLOAT DEFAULT 0,
    amount FLOAT DEFAULT 0,
    billable NVARCHAR(20) DEFAULT 'Yes',
    is_deleted TINYINT DEFAULT 0,
    created_by INT NOT NULL,
    created_at DATETIME DEFAULT GETDATE(),
    updated_by INT NULL,
    updated_at DATETIME NULL,
    
    FOREIGN KEY (service_execution_id) REFERENCES service_execution(id) ON DELETE CASCADE
);

-- Additional Charges Table
CREATE TABLE service_execution_additional_charges (
    id INT IDENTITY(1,1) PRIMARY KEY,
    service_execution_id INT NOT NULL UNIQUE,
    labour_charges_applicable NVARCHAR(10) DEFAULT 'No',
    labour_charges FLOAT DEFAULT 0,
    travel_expenses FLOAT DEFAULT 0,
    other_charges FLOAT DEFAULT 0,
    total_service_cost FLOAT DEFAULT 0,
    is_deleted TINYINT DEFAULT 0,
    created_by INT NOT NULL,
    created_at DATETIME DEFAULT GETDATE(),
    updated_by INT NULL,
    updated_at DATETIME NULL,
    
    FOREIGN KEY (service_execution_id) REFERENCES service_execution(id) ON DELETE CASCADE
);

-- Customer Confirmation Table
CREATE TABLE service_execution_customer_confirmation (
    id INT IDENTITY(1,1) PRIMARY KEY,
    service_execution_id INT NOT NULL UNIQUE,
    confirmation NVARCHAR(50) NULL,
    feedback NVARCHAR(MAX) NULL,
    is_deleted TINYINT DEFAULT 0,
    created_by INT NOT NULL,
    created_at DATETIME DEFAULT GETDATE(),
    updated_by INT NULL,
    updated_at DATETIME NULL,
    
    FOREIGN KEY (service_execution_id) REFERENCES service_execution(id) ON DELETE CASCADE
);

-- Create indexes for better performance
CREATE INDEX idx_service_execution_customer ON service_execution(customer_id);

CREATE INDEX idx_service_execution_status ON service_execution(job_status);
CREATE INDEX idx_service_execution_date ON service_execution(job_card_date);
CREATE INDEX idx_service_execution_service_call ON service_execution(service_call_num);

CREATE INDEX idx_spare_used_parent ON service_execution_spare_used(service_execution_id);



-------------------------------------------SPARE REQUEST TABLE----------------------------


-- Spare Request Master Table
CREATE TABLE spare_request (
    id INT IDENTITY(1,1) PRIMARY KEY,
    status NVARCHAR(50) DEFAULT 'Draft',
    branch NVARCHAR(50) NULL,
    owner_id INT NULL,
    spare_request_no NVARCHAR(50) NOT NULL UNIQUE,
    spare_request_date DATE NOT NULL,
    
    -- Reference Numbers
    service_call_no NVARCHAR(50) NULL,
    job_card_no NVARCHAR(50) NULL,
    
    -- Customer Details
    customer_id INT NULL,
    customer_name NVARCHAR(255) NULL,
    branch_location NVARCHAR(255) NULL,
    contact_person NVARCHAR(255) NULL,
    mobile_number NVARCHAR(50) NULL,
    email_id NVARCHAR(255) NULL,
    
    -- Request Details
    request_type NVARCHAR(50) DEFAULT 'Replacement',
    request_priority NVARCHAR(50) DEFAULT 'Normal',
    
    -- Approval Details
    approved_date DATETIME NULL,
    rejected_date DATETIME NULL,
    rejection_reason NVARCHAR(MAX) NULL,
    
    -- Audit Fields
    is_active TINYINT DEFAULT 1,
    is_deleted TINYINT DEFAULT 0,
    created_by INT NOT NULL,
    created_at DATETIME DEFAULT GETDATE(),
    updated_by INT NULL,
    updated_at DATETIME NULL,
    
    CONSTRAINT idx_spare_request_no UNIQUE (spare_request_no)
);

-- Problem Details Table
CREATE TABLE spare_request_problem_details (
    id INT IDENTITY(1,1) PRIMARY KEY,
    spare_request_id INT NOT NULL UNIQUE,
    equipment_type NVARCHAR(255) NULL,
    equipment_model NVARCHAR(255) NULL,
    warranty_details NVARCHAR(500) NULL,
    problem_description NVARCHAR(MAX) NULL,
    is_deleted TINYINT DEFAULT 0,
    created_by INT NOT NULL,
    created_at DATETIME DEFAULT GETDATE(),
    updated_by INT NULL,
    updated_at DATETIME NULL,
    
    FOREIGN KEY (spare_request_id) REFERENCES spare_request(id) ON DELETE CASCADE
);

-- Spare Requirements Table
CREATE TABLE spare_request_requirements (
    id INT IDENTITY(1,1) PRIMARY KEY,
    spare_request_id INT NOT NULL,
    sl_no INT NULL,
    spare_id INT NULL,
    spare_code NVARCHAR(100) NULL,
    spare_name NVARCHAR(255) NOT NULL,
    quantity FLOAT DEFAULT 1,
    unit_price FLOAT DEFAULT 0,
    amount FLOAT DEFAULT 0,
    is_billable NVARCHAR(20) DEFAULT 'Yes',
    unit NVARCHAR(20) DEFAULT 'PCS',
    is_deleted TINYINT DEFAULT 0,
    created_by INT NOT NULL,
    created_at DATETIME DEFAULT GETDATE(),
    updated_by INT NULL,
    updated_at DATETIME NULL,
    
    FOREIGN KEY (spare_request_id) REFERENCES spare_request(id) ON DELETE CASCADE
);

-- Spare Request Remarks Table
CREATE TABLE spare_request_remarks (
    id INT IDENTITY(1,1) PRIMARY KEY,
    spare_request_id INT NOT NULL UNIQUE,
    internal_remarks NVARCHAR(MAX) NULL,
    is_deleted TINYINT DEFAULT 0,
    created_by INT NOT NULL,
    created_at DATETIME DEFAULT GETDATE(),
    updated_by INT NULL,
    updated_at DATETIME NULL,
    
    FOREIGN KEY (spare_request_id) REFERENCES spare_request(id) ON DELETE CASCADE
);

-- Create indexes for better performance
CREATE INDEX idx_spare_request_customer ON spare_request(customer_id);

CREATE INDEX idx_spare_request_status ON spare_request(status);
CREATE INDEX idx_spare_request_date ON spare_request(spare_request_date);
CREATE INDEX idx_spare_request_service_call ON spare_request(service_call_no);
CREATE INDEX idx_spare_request_job_card ON spare_request(job_card_no);

CREATE INDEX idx_spare_requirements_parent ON spare_request_requirements(spare_request_id);


----------------------------------SERVICE COMPLETION TABLE-------------------------------

-- Service Completion Master Table
CREATE TABLE service_completion (
    id INT IDENTITY(1,1) PRIMARY KEY,
    status NVARCHAR(50) DEFAULT 'Open',
    branch NVARCHAR(50) NULL,
    owner_id INT NULL,
    completion_num NVARCHAR(50) NOT NULL UNIQUE,
    completion_date DATE NOT NULL,
    
    -- Reference IDs
    service_call_id INT NULL,
    service_call_num NVARCHAR(50) NULL,
    job_card_id INT NULL,
    job_card_num NVARCHAR(50) NULL,
    
    -- Customer Details
    customer_id INT NULL,
    customer_code NVARCHAR(50) NULL,
    customer_name NVARCHAR(255) NULL,
    branch_location NVARCHAR(255) NULL,
    contact_person NVARCHAR(255) NULL,
    mobile_num NVARCHAR(50) NULL,
    email_id NVARCHAR(255) NULL,
    
    -- Service Details
    service_type NVARCHAR(50) DEFAULT 'Breakdown',
    service_status NVARCHAR(50) DEFAULT 'Completed',
    
    -- Verification Details
    verified_date DATETIME NULL,
    verified_by INT NULL,
    
    -- Audit Fields
    is_active TINYINT DEFAULT 1,
    is_deleted TINYINT DEFAULT 0,
    created_by INT NOT NULL,
    created_at DATETIME DEFAULT GETDATE(),
    updated_by INT NULL,
    updated_at DATETIME NULL,
    
    CONSTRAINT idx_service_completion_num UNIQUE (completion_num)
);

-- Customer Feedback Table
CREATE TABLE service_completion_customer_feedback (
    id INT IDENTITY(1,1) PRIMARY KEY,
    service_completion_id INT NOT NULL UNIQUE,
    customer_confirmation NVARCHAR(50) NULL,
    customer_feedback NVARCHAR(MAX) NULL,
    is_deleted TINYINT DEFAULT 0,
    created_by INT NOT NULL,
    created_at DATETIME DEFAULT GETDATE(),
    updated_by INT NULL,
    updated_at DATETIME NULL,
    
    FOREIGN KEY (service_completion_id) REFERENCES service_completion(id) ON DELETE CASCADE
);

-- Remarks & Attachment Table (Specific model as requested)
CREATE TABLE service_completion_remarks_attachment (
    id INT IDENTITY(1,1) PRIMARY KEY,
    service_completion_id INT NOT NULL UNIQUE,
    internal_remarks NVARCHAR(MAX) NULL,
    customer_remarks NVARCHAR(MAX) NULL,
    is_deleted TINYINT DEFAULT 0,
    created_by INT NOT NULL,
    created_at DATETIME DEFAULT GETDATE(),
    updated_by INT NULL,
    updated_at DATETIME NULL,
    
    FOREIGN KEY (service_completion_id) REFERENCES service_completion(id) ON DELETE CASCADE
);

-- Create indexes for better performance
CREATE INDEX idx_service_completion_customer ON service_completion(customer_id);

CREATE INDEX idx_service_completion_status ON service_completion(status);
CREATE INDEX idx_service_completion_date ON service_completion(completion_date);
CREATE INDEX idx_service_completion_service_call ON service_completion(service_call_id);
CREATE INDEX idx_service_completion_job_card ON service_completion(job_card_id);
CREATE INDEX idx_service_completion_service_call_num ON service_completion(service_call_num);
CREATE INDEX idx_service_completion_job_card_num ON service_completion(job_card_num);











-----------------------SERVICE FEEDBACK TABLES--------------------------
-- Service Feedback Table
CREATE TABLE service_feedback (
    id INT IDENTITY(1,1) PRIMARY KEY,
    status NVARCHAR(50) DEFAULT 'Open',
    branch NVARCHAR(50) NULL,
    owner_id INT NULL,
    feedback_date DATE NOT NULL,
    
    -- Reference Numbers
    service_call_num NVARCHAR(50) NULL,
    service_completion_num NVARCHAR(50) NULL,
    
    -- Customer Details
    customer_id INT NULL,
    customer_code NVARCHAR(50) NULL,
    customer_name NVARCHAR(255) NULL,
    branch_location NVARCHAR(255) NULL,
    contact_person NVARCHAR(255) NULL,
    mobile_num NVARCHAR(50) NULL,
    email_id NVARCHAR(255) NULL,
    
    -- Feedback Ratings
    overall_satisfaction NVARCHAR(50) NULL,
    engineer_behaviour NVARCHAR(50) NULL,
    technical_knowledge NVARCHAR(50) NULL,
    timeliness NVARCHAR(50) NULL,
    
    -- Remarks
    remarks NVARCHAR(MAX) NULL,
    internal_remarks NVARCHAR(MAX) NULL,
    
    -- Audit Fields
    is_active TINYINT DEFAULT 1,
    is_deleted TINYINT DEFAULT 0,
    created_by INT NOT NULL,
    created_at DATETIME DEFAULT GETDATE(),
    updated_by INT NULL,
    updated_at DATETIME NULL,
    
    -- Indexes
    INDEX idx_service_feedback_customer (customer_id),
    INDEX idx_service_feedback_date (feedback_date),
    INDEX idx_service_feedback_status (status),
    INDEX idx_service_feedback_service_call (service_call_num),
    INDEX idx_service_feedback_completion (service_completion_num)
);


-----------CUSTOMER-COMPLAINT---


-- Customer Complaint Master Table
CREATE TABLE customer_complaint (
    id INT IDENTITY(1,1) PRIMARY KEY,
    status NVARCHAR(50) DEFAULT 'Open',
    branch NVARCHAR(50) NULL,
    owner_id INT NULL,
    complaint_num NVARCHAR(50) NOT NULL UNIQUE,
    complaint_date DATE NOT NULL,
    resolution_date DATE NULL,
    
    -- Customer Details
    customer_id INT NULL,
    customer_code NVARCHAR(50) NULL,
    customer_name NVARCHAR(255) NULL,
    branch_location NVARCHAR(255) NULL,
    contact_person NVARCHAR(255) NULL,
    mobile_num NVARCHAR(50) NULL,
    email_id NVARCHAR(255) NULL,
    
    -- Reference Fields
    contract_id INT NULL,
    contract_reference NVARCHAR(100) NULL,
    service_call_id INT NULL,
    service_call_num NVARCHAR(50) NULL,
    service_completion_id INT NULL,
    service_completion_num NVARCHAR(50) NULL,
    invoice_id INT NULL,
    invoice_bill_num NVARCHAR(50) NULL,
    
    -- Complaint Details
    complaint_source NVARCHAR(50) NULL,
    complaint_type NVARCHAR(50) NULL,
    complaint_priority NVARCHAR(50) DEFAULT 'Medium',
    complaint_status NVARCHAR(50) DEFAULT 'Open',
    
    -- Audit Fields
    is_active TINYINT DEFAULT 1,
    is_deleted TINYINT DEFAULT 0,
    created_by INT NOT NULL,
    created_at DATETIME DEFAULT GETDATE(),
    updated_by INT NULL,
    updated_at DATETIME NULL,
    
    CONSTRAINT idx_customer_complaint_num UNIQUE (complaint_num)
);

-- Complaint Details Table
CREATE TABLE customer_complaint_details (
    id INT IDENTITY(1,1) PRIMARY KEY,
    customer_complaint_id INT NOT NULL UNIQUE,
    complaint_description NVARCHAR(MAX) NULL,
    customer_expectation NVARCHAR(MAX) NULL,
    is_deleted TINYINT DEFAULT 0,
    created_by INT NOT NULL,
    created_at DATETIME DEFAULT GETDATE(),
    updated_by INT NULL,
    updated_at DATETIME NULL,
    
    FOREIGN KEY (customer_complaint_id) REFERENCES customer_complaint(id) ON DELETE CASCADE
);

-- Resolution Details Table
CREATE TABLE customer_complaint_resolution (
    id INT IDENTITY(1,1) PRIMARY KEY,
    customer_complaint_id INT NOT NULL UNIQUE,
    assigned_to_id INT NULL,
    resolution_details NVARCHAR(MAX) NULL,
    resolution_date DATE NULL,
    is_deleted TINYINT DEFAULT 0,
    created_by INT NOT NULL,
    created_at DATETIME DEFAULT GETDATE(),
    updated_by INT NULL,
    updated_at DATETIME NULL,
    
    FOREIGN KEY (customer_complaint_id) REFERENCES customer_complaint(id) ON DELETE CASCADE
);

-- Remarks & Attachment Table (Specific model as requested)
CREATE TABLE customer_complaint_remarks_attachment (
    id INT IDENTITY(1,1) PRIMARY KEY,
    customer_complaint_id INT NOT NULL UNIQUE,
    internal_remarks NVARCHAR(MAX) NULL,
    is_deleted TINYINT DEFAULT 0,
    created_by INT NOT NULL,
    created_at DATETIME DEFAULT GETDATE(),
    updated_by INT NULL,
    updated_at DATETIME NULL,
    
    FOREIGN KEY (customer_complaint_id) REFERENCES customer_complaint(id) ON DELETE CASCADE
);

-- Create indexes for better performance
CREATE INDEX idx_customer_complaint_customer ON customer_complaint(customer_id);
CREATE INDEX idx_customer_complaint_num ON customer_complaint(complaint_num);
CREATE INDEX idx_customer_complaint_status ON customer_complaint(complaint_status);
CREATE INDEX idx_customer_complaint_date ON customer_complaint(complaint_date);
CREATE INDEX idx_customer_complaint_service_call ON customer_complaint(service_call_num);
CREATE INDEX idx_customer_complaint_service_completion ON customer_complaint(service_completion_num);
CREATE INDEX idx_customer_complaint_contract ON customer_complaint(contract_reference);

--------CORRECTIVE ACTION TABLE---


- Corrective Action Master Table
CREATE TABLE corrective_action (
    id INT IDENTITY(1,1) PRIMARY KEY,
    status NVARCHAR(50) DEFAULT 'Open',
    branch NVARCHAR(50) NULL,
    owner_id INT NULL,
    action_num NVARCHAR(50) NOT NULL UNIQUE,
    action_date DATE NOT NULL,
    
    -- Complaint Reference
    complaint_id INT NULL,
    complaint_num NVARCHAR(50) NULL,
    complaint_date DATE NULL,
    
    -- Customer Details
    customer_id INT NULL,
    customer_code NVARCHAR(50) NULL,
    customer_name NVARCHAR(255) NULL,
    branch_location NVARCHAR(255) NULL,
    contact_person NVARCHAR(255) NULL,
    mobile_num NVARCHAR(50) NULL,
    email_id NVARCHAR(255) NULL,
    
    -- Contract Reference
    contract_id INT NULL,
    contract_reference NVARCHAR(100) NULL,
    
    -- Audit Fields
    is_active TINYINT DEFAULT 1,
    is_deleted TINYINT DEFAULT 0,
    created_by INT NOT NULL,
    created_at DATETIME DEFAULT GETDATE(),
    updated_by INT NULL,
    updated_at DATETIME NULL,
    
    CONSTRAINT idx_corrective_action_num UNIQUE (action_num)
);

-- Assignment Details Table
CREATE TABLE corrective_action_assignment (
    id INT IDENTITY(1,1) PRIMARY KEY,
    corrective_action_id INT NOT NULL UNIQUE,
    assigned_department NVARCHAR(100) NULL,
    assigned_to_id INT NULL,
    action_taken_remarks NVARCHAR(MAX) NULL,
    followup_date DATE NULL,
    is_deleted TINYINT DEFAULT 0,
    created_by INT NOT NULL,
    created_at DATETIME DEFAULT GETDATE(),
    updated_by INT NULL,
    updated_at DATETIME NULL,
    
    FOREIGN KEY (corrective_action_id) REFERENCES corrective_action(id) ON DELETE CASCADE
);

-- Resolution Details Table
CREATE TABLE corrective_action_resolution (
    id INT IDENTITY(1,1) PRIMARY KEY,
    corrective_action_id INT NOT NULL UNIQUE,
    resolution_summary NVARCHAR(MAX) NULL,
    resolution_date DATE NULL,
    resolution_status NVARCHAR(50) DEFAULT 'Pending',
    customer_acceptance NVARCHAR(50) NULL,
    is_deleted TINYINT DEFAULT 0,
    created_by INT NOT NULL,
    created_at DATETIME DEFAULT GETDATE(),
    updated_by INT NULL,
    updated_at DATETIME NULL,
    
    FOREIGN KEY (corrective_action_id) REFERENCES corrective_action(id) ON DELETE CASCADE
);

-- Attachment Table (Specific model as requested)
CREATE TABLE corrective_action_attachment (
    id INT IDENTITY(1,1) PRIMARY KEY,
    corrective_action_id INT NOT NULL UNIQUE,
    internal_remarks NVARCHAR(MAX) NULL,
    is_deleted TINYINT DEFAULT 0,
    created_by INT NOT NULL,
    created_at DATETIME DEFAULT GETDATE(),
    updated_by INT NULL,
    updated_at DATETIME NULL,
    
    FOREIGN KEY (corrective_action_id) REFERENCES corrective_action(id) ON DELETE CASCADE
);

-- Create indexes for better performance
CREATE INDEX idx_corrective_action_customer ON corrective_action(customer_id);
CREATE INDEX idx_corrective_action_num ON corrective_action(action_num);
CREATE INDEX idx_corrective_action_status ON corrective_action(status);
CREATE INDEX idx_corrective_action_date ON corrective_action(action_date);
CREATE INDEX idx_corrective_action_complaint ON corrective_action(complaint_id);
CREATE INDEX idx_corrective_action_complaint_num ON corrective_action(complaint_num);
CREATE INDEX idx_corrective_action_contract ON corrective_action(contract_reference);


---------------------14-03-2026---------------------------------


INSERT INTO menu_settings(
    [name],
    [current_name],
    [type],
    [url],
    [icon],
    [parent_id],
    [sort_order],
    [created_at],
    [updated_by],
    [updated_at],
    [category_id],
    [is_approval],
    [is_serial_no]
) VALUES (
    'HSN Code',
    NULL,
    'item',
    'masters/hsn-code',
    'feather icon-list',
    3,          
    49,         
    GETDATE(),   
    NULL,     
    NULL,       
    NULL,       
    NULL,        
    0           
);


CREATE TABLE hsn_code (
    id INT IDENTITY(1,1) PRIMARY KEY,
    hsn_code NVARCHAR(50) NOT NULL,
    hsn_description NVARCHAR(500),
    is_active INT DEFAULT 1,
    created_by INT,
    created_at DATETIME DEFAULT GETDATE(),
    updated_by INT,
    updated_at DATETIME,
    deleted_at DATETIME
);


ALTER TABLE hsn_code ADD CONSTRAINT UQ_hsn_code UNIQUE (hsn_code);


CREATE INDEX IX_hsn_code_code ON hsn_code(hsn_code);
CREATE INDEX IX_hsn_code_active ON hsn_code(is_active) WHERE is_active = 1;




ALTER TABLE items ADD
    hsn_code_id INT NULL,
    hsn_code NVARCHAR(50) NULL,
    hsn_description NVARCHAR(500) NULL;

      ALTER TABLE inventory_counting_items
    ADD difference_qty DECIMAL(18, 3) NULL;


    -----------------------------16-03-2026---------------------------------

    
ALTER TABLE bp_group
ADD level INT NULL DEFAULT 1;

ALTER TABLE bp_group
ADD parent_id INT NULL;




ALTER TABLE businesspartners
ADD selected_level1_id INT NULL,
    selected_level2_id INT NULL,
    selected_level3_id INT NULL,
    selected_level4_id INT NULL,
    selected_level5_id INT NULL;














    ----------------------------SP (GET ITEM DETAIL WITH VENDOR (FETCH ITEM COST BASED ON PRICE LIST))--------------------

    USE [energy_db]
GO
/****** Object:  StoredProcedure [dbo].[GetItemDetailsWithVendor]    Script Date: 3/16/2026 4:04:23 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO

ALTER PROCEDURE [dbo].[GetItemDetailsWithVendor]
    @ItemListedId VARCHAR(MAX),
    @VendorId INT
AS
BEGIN
    SET NOCOUNT ON;
    
    -- Get vendor's price list ID first (this is the primary price list source)
    DECLARE @VendorPriceListId INT;
    
    SELECT @VendorPriceListId = price_list_id
    FROM businesspartners
    WHERE id = @VendorId AND is_active = 1;
    
    -- Get all items that are available for purchase (item_listed includes 3 for purchase)
    SELECT  
        A.[id]
        ,A.[item_code]
        ,A.[item_no]
        ,A.[name]
        ,A.[foreign_name]
        ,A.[item_type_id]
        ,A.[item_group_id]
        ,A.[uom_group_id]
        ,A.[price_list_id] AS item_price_list_id
        ,A.[unit_price_id]
        ,A.[manufacturer_id]
        ,A.[additional_identifier]
        ,A.[shipping_type_id]
        ,A.[manage_itemby_id]
        ,A.[item_listed]
        ,A.[is_active]
        ,A.[created_by]
        ,A.[created_at]
        ,A.[updated_by]
        ,A.[updated_at]
        ,A.[p_prefered_vendor_id]
        ,A.[p_catalog_no]
        ,(CASE 
            WHEN (A.[p_uom_name] IS NOT NULL AND A.p_uom_name != 'null') THEN [p_uom_name]
            ELSE CAST(A.uom_group_id AS NVARCHAR(50))
        END) as p_uom_name
        ,A.[p_items_per_unit]
        ,A.[p_packaging_uom_name]
        ,A.[p_quantity_per_pack]
        ,A.[p_customs_group_id]
        ,A.[p_tax_group_id]
        ,A.[p_length]
        ,A.[p_width]
        ,A.[p_height]
        ,A.[p_weight]
        ,A.[p_factor1]
        ,A.[p_factor2]
        ,A.[p_factor3]
        ,A.[p_factor4]
        ,A.[s_tax_group_id]
        ,(CASE 
            WHEN (A.[s_uom_name] IS NOT NULL AND A.[s_uom_name] != 'null') THEN [s_uom_name]
            ELSE CAST(A.uom_group_id AS NVARCHAR(50))
        END) as s_uom_name
        ,A.[s_item_per_unit]
        ,A.[s_packaging_uom_name]
        ,A.[s_quantity_per_pack]
        ,A.[s_width]
        ,A.[s_height]
        ,A.[s_volume]
        ,A.[s_weight]
        ,A.[s_factor1]
        ,A.[s_factor2]
        ,A.[s_factor3]
        ,A.[s_factor4]
        ,A.[i_gl_account_id]
        ,A.[i_uom_name]
        ,A.[i_weight]
        ,A.[i_valuation_method_id]
        ,A.[i_manage_warehouse]
        ,A.[i_purchasing_uom]
        ,A.[i_minimum]
        ,A.[i_maximum]
        ,A.[pl_planning_method_id]
        ,A.[pl_procurement_method_id]
        ,A.[pl_order_interval_id]
        ,A.[pl_order_multiple]
        ,A.[pl_minimum_order_qty]
        ,A.[pl_lead_time]
        ,A.[pl_tolerance_days]
        ,A.[pr_issue_method_id]
        ,A.[pr_bom_type]
        ,A.[pr_item_components_no]
        ,A.[pr_resource_components_no]
        ,A.[pr_route_stages_no]
        ,A.[pr_production_std_cost]
        ,A.[s_package_uom_name]
        ,A.[unit_price] AS default_item_cost  -- Keep original as reference
        ,A.[manage_method]
        ,A.[cost_center_id]
        ,A.[pr_rejection_norms]
        ,A.[product_image]
        ,A.[msdc]
        ,A.[f_assest_class]
        ,A.[f_assest_group]
        ,A.[f_depreciation_group]
        ,A.[f_inventory_no]
        ,A.[f_serial_no]
        ,A.[f_location_id]
        ,A.[f_technician]
        ,A.[f_employee]
        ,A.[f_capitalization_date]
        ,A.[f_department_id]
        ,A.[f_depreciation_area]
        ,A.[f_historical_apc]
        ,A.[f_acquisition_prod_cost]
        ,A.[f_net_book_val]
        ,A.[f_historical_nbv]
        ,A.[f_quantity]
        ,A.id AS item_id
        ,U.name AS uom_name
        ,W.id AS warehouse_id
        ,W.warehouse_name
        ,V.name AS prefered_vendor_name
        ,IG.name AS group_name
        ,IG.profit_percent AS profit_percent
        
        -- Determine which price list to use (vendor's price list FIRST, then fall back to item's price list)
        ,CASE 
            WHEN @VendorPriceListId IS NOT NULL THEN @VendorPriceListId
            ELSE A.price_list_id
        END AS effective_price_list_id
        
        -- Get price from price_list_items based on effective price list
        ,(
            SELECT TOP 1 PLI.price
            FROM price_list_items PLI
            WHERE PLI.price_list_id = 
                CASE 
                    WHEN @VendorPriceListId IS NOT NULL THEN @VendorPriceListId
                    ELSE A.price_list_id
                END
                AND PLI.item_id = A.id
                AND (PLI.is_manual = 1 OR PLI.is_manual IS NULL)
            ORDER BY 
                CASE WHEN PLI.is_manual = 1 THEN 0 ELSE 1 END,
                PLI.id DESC
        ) AS price_from_list
        
        -- Calculate the purchase price (from price list if available, otherwise default_item_cost)
        ,ISNULL(
            (
                SELECT TOP 1 PLI.price
                FROM price_list_items PLI
                WHERE PLI.price_list_id = 
                    CASE 
                        WHEN @VendorPriceListId IS NOT NULL THEN @VendorPriceListId
                        ELSE A.price_list_id
                    END
                    AND PLI.item_id = A.id
                ORDER BY 
                    CASE WHEN PLI.is_manual = 1 THEN 0 ELSE 1 END,
                    PLI.id DESC
            ),
            A.unit_price
        ) AS item_cost  -- This is the actual purchase price to use (renamed from purchase_price)
        
        -- Stock available (safe SUM)
        ,(
            SELECT ISNULL(SUM(s.stock_available), 0)
            FROM Stocks s
            WHERE s.id IN (
                SELECT MAX(id)
                FROM Stocks
                WHERE item_id = A.id
                GROUP BY warehouse_id
            )
        ) AS stock_available

        -- Stock item cost (for inventory valuation purposes only)
        ,(
            SELECT TOP 1 S.item_cost
            FROM Stocks AS S
            WHERE S.item_id = A.id 
              AND S.warehouse_id = W.id
            ORDER BY S.id DESC
        ) AS stock_item_cost

        -- inventory_account_id
        ,CASE 
            WHEN A.i_gl_account_id = 1 THEN (
                SELECT TOP 1 ca_account_id 
                FROM warehouses_accounting 
                WHERE account_id = 4 AND warehouse_id = IW.warehouse_id
                ORDER BY id DESC
            )
            WHEN A.i_gl_account_id = 2 THEN (
                SELECT TOP 1 ca_account_id 
                FROM item_groups_accounting 
                WHERE account_id = 4 AND item_group_id = A.item_group_id
                ORDER BY id DESC
            )
            WHEN A.i_gl_account_id = 3 THEN (
                SELECT TOP 1 ca_account_id 
                FROM item_level_accounting 
                WHERE account_id = 4 AND item_id = A.id
                ORDER BY id DESC
            )
            ELSE NULL
        END AS inventory_account_id

        -- costofgoods_account_id
        ,CASE 
            WHEN A.i_gl_account_id = 1 THEN (
                SELECT TOP 1 ca_account_id 
                FROM warehouses_accounting 
                WHERE account_id = 5 AND warehouse_id = IW.warehouse_id
                ORDER BY id DESC
            )
            WHEN A.i_gl_account_id = 2 THEN (
                SELECT TOP 1 ca_account_id 
                FROM item_groups_accounting 
                WHERE account_id = 5 AND item_group_id = A.item_group_id
                ORDER BY id DESC
            )
            WHEN A.i_gl_account_id = 3 THEN (
                SELECT TOP 1 ca_account_id 
                FROM item_level_accounting 
                WHERE account_id = 5 AND item_id = A.id
                ORDER BY id DESC
            )
            ELSE NULL
        END AS costofgoods_account_id

        -- revenue_account_id
        ,CASE 
            WHEN A.i_gl_account_id = 1 THEN (
                SELECT TOP 1 ca_account_id 
                FROM warehouses_accounting 
                WHERE account_id = 3 AND warehouse_id = IW.warehouse_id
                ORDER BY id DESC
            )
            WHEN A.i_gl_account_id = 2 THEN (
                SELECT TOP 1 ca_account_id 
                FROM item_groups_accounting 
                WHERE account_id = 3 AND item_group_id = A.item_group_id
                ORDER BY id DESC
            )
            WHEN A.i_gl_account_id = 3 THEN (
                SELECT TOP 1 ca_account_id 
                FROM item_level_accounting 
                WHERE account_id = 3 AND item_id = A.id
                ORDER BY id DESC
            )
            ELSE NULL
        END AS revenue_account_id

        -- return_account_id
        ,CASE 
            WHEN A.i_gl_account_id = 1 THEN (
                SELECT TOP 1 ca_account_id 
                FROM warehouses_accounting 
                WHERE account_id = 12 AND warehouse_id = IW.warehouse_id
                ORDER BY id DESC
            )
            WHEN A.i_gl_account_id = 2 THEN (
                SELECT TOP 1 ca_account_id 
                FROM item_groups_accounting 
                WHERE account_id = 12 AND item_group_id = A.item_group_id
                ORDER BY id DESC
            )
            WHEN A.i_gl_account_id = 3 THEN (
                SELECT TOP 1 ca_account_id 
                FROM item_level_accounting 
                WHERE account_id = 12 AND item_id = A.id
                ORDER BY id DESC
            )
            ELSE NULL
        END AS return_account_id

        -- expense_account_id
        ,CASE 
            WHEN A.i_gl_account_id = 1 THEN (
                SELECT TOP 1 ca_account_id 
                FROM warehouses_accounting 
                WHERE account_id = 1 AND warehouse_id = IW.warehouse_id
                ORDER BY id DESC
            )
            WHEN A.i_gl_account_id = 2 THEN (
                SELECT TOP 1 ca_account_id 
                FROM item_groups_accounting 
                WHERE account_id = 1 AND item_group_id = A.item_group_id
                ORDER BY id DESC
            )
            WHEN A.i_gl_account_id = 3 THEN (
                SELECT TOP 1 ca_account_id 
                FROM item_level_accounting 
                WHERE account_id = 1 AND item_id = A.id
                ORDER BY id DESC
            )
            ELSE NULL
        END AS expense_account_id
        
        -- inventory_increase_account_id
        ,CASE 
            WHEN A.i_gl_account_id = 1 THEN (
                SELECT TOP 1 ca_account_id 
                FROM warehouses_accounting 
                WHERE account_id = 10 
                  AND warehouse_id = IW.warehouse_id
                  AND ca_account_id IS NOT NULL
                ORDER BY id DESC
            )
            WHEN A.i_gl_account_id = 2 THEN (
                SELECT TOP 1 ca_account_id 
                FROM item_groups_accounting 
                WHERE account_id = 10 
                  AND item_group_id = A.item_group_id
                  AND ca_account_id IS NOT NULL
                ORDER BY id DESC
            )
            WHEN A.i_gl_account_id = 3 THEN (
                SELECT TOP 1 ca_account_id 
                FROM item_level_accounting 
                WHERE account_id = 10 
                  AND item_id = A.id
                  AND ca_account_id IS NOT NULL
                ORDER BY id DESC
            )
            ELSE NULL
        END AS inventory_increase_account_id

        -- inventory_decrease_account_id
        ,CASE 
            WHEN A.i_gl_account_id = 1 THEN (
                SELECT TOP 1 ca_account_id 
                FROM warehouses_accounting 
                WHERE account_id = 11 
                  AND warehouse_id = IW.warehouse_id
                  AND ca_account_id IS NOT NULL
                ORDER BY id DESC
            )
            WHEN A.i_gl_account_id = 2 THEN (
                SELECT TOP 1 ca_account_id 
                FROM item_groups_accounting 
                WHERE account_id = 11 
                  AND item_group_id = A.item_group_id
                  AND ca_account_id IS NOT NULL
                ORDER BY id DESC
            )
            WHEN A.i_gl_account_id = 3 THEN (
                SELECT TOP 1 ca_account_id 
                FROM item_level_accounting 
                WHERE account_id = 11 
                  AND item_id = A.id
                  AND ca_account_id IS NOT NULL
                ORDER BY id DESC
            )
            ELSE NULL
        END AS inventory_decrease_account_id

    FROM Items AS A
    LEFT JOIN uom_groups AS U 
        ON A.uom_group_id = U.id
    LEFT JOIN businesspartners AS V 
        ON A.p_prefered_vendor_id = V.id
    LEFT JOIN item_warehouse AS IW 
        ON IW.item_id = A.id AND IW.is_default = 1
    LEFT JOIN warehouses AS W 
        ON IW.warehouse_id = W.id
    LEFT JOIN item_groups AS IG 
        ON A.item_group_id = IG.id
    WHERE 
        A.item_listed LIKE '%' + @ItemListedId + '%'
        AND A.is_active = 1
    -- No ORDER BY to maintain natural ordering from the SELECT
END;
GO


ALTER TABLE customer_opening
ADD total_debit FLOAT NULL;

ALTER TABLE customer_opening
ADD total_credit FLOAT NULL;




ALTER TABLE company_details
ADD pan_no NVARCHAR(500) NULL;



ALTER TABLE location
ADD gst_type NVARCHAR(500) NULL;




ALTER TABLE location
ADD county NVARCHAR(500) NULL;
ALTER TABLE location
ADD country_id INT NULL;





ALTER TABLE location 
ADD city NVARCHAR(500) NULL;


ALTER TABLE location 
ADD gst_no NVARCHAR(100) NULL;


ALTER TABLE location 
ADD 
    street_po_box NVARCHAR(200) NULL,
    street_no NVARCHAR(100) NULL,
    block NVARCHAR(100) NULL,
    buliding_floor NVARCHAR(100) NULL,
    zip_code NVARCHAR(50) NULL



    INSERT INTO menu_settings 
(name, current_name, type, url, icon, parent_id, sort_order, created_at, category_id, is_approval, is_serial_no)
VALUES 
('BP Opening', 'BP Opening', 'item', 'finance/bp-opening', 'feather icon-list', 105, null, GETDATE(), NULL, 0, NULL);



---------------------------------21-03-2026-------------------------------------

		-- BP Opening Header Table
CREATE TABLE bp_opening (
    id INT IDENTITY(1,1) PRIMARY KEY,
    document_no NVARCHAR(50) NOT NULL,
    document_date DATE NOT NULL,
    posting_date DATE NOT NULL,
    bp_type NVARCHAR(20) NOT NULL, 
    opening_balance_account_id INT,
    opening_balance_account_no NVARCHAR(50),
    opening_balance_account_name NVARCHAR(255),
    ref_no1 NVARCHAR(100),
    ref_no2 NVARCHAR(100),
    remarks NVARCHAR(MAX),
    journal_id INT,
    is_active TINYINT DEFAULT 1,
    created_by INT,
    created_at DATETIME DEFAULT GETDATE(),
    updated_by INT,
    updated_at DATETIME
);


CREATE TABLE bp_opening_items (
    id INT IDENTITY(1,1) PRIMARY KEY,
    bp_opening_id INT NOT NULL,
    bp_id INT NOT NULL,
    bp_code NVARCHAR(50),
    bp_name NVARCHAR(255),
    opening_balance DECIMAL(18,2) NOT NULL DEFAULT 0,
    invoice_no NVARCHAR(100),
    invoice_date DATE,
    due_date DATE,
    supplier_ref NVARCHAR(100),
    remarks NVARCHAR(MAX),
    created_by INT,
    created_at DATETIME DEFAULT GETDATE(),
    updated_by INT,
    updated_at DATETIME,
    FOREIGN KEY (bp_opening_id) REFERENCES bp_opening(id) ON DELETE CASCADE,
    FOREIGN KEY (bp_id) REFERENCES businesspartners(id)
);


CREATE INDEX IX_bp_opening_document_no ON bp_opening(document_no);
CREATE INDEX IX_bp_opening_document_date ON bp_opening(document_date);
CREATE INDEX IX_bp_opening_bp_type ON bp_opening(bp_type);
CREATE INDEX IX_bp_opening_items_bp_opening_id ON bp_opening_items(bp_opening_id);
CREATE INDEX IX_bp_opening_items_bp_id ON bp_opening_items(bp_id);


------23-03-2026----


ALTER TABLE journal_entry_accounting
ADD control_account_id INT NULL;





/****** Object:  StoredProcedure [dbo].[GetItemDetailsByCodes]    Script Date: 3/17/2026 ******/
SET ANSI_NULLS ON
GO

SET QUOTED_IDENTIFIER ON
GO

CREATE PROCEDURE [dbo].[GetItemDetailsByCodes]
    @ItemCodes NVARCHAR(MAX)
AS
BEGIN
    SET NOCOUNT ON;
    
    BEGIN TRY
        -- Create a temporary table to hold the split item codes
        CREATE TABLE #ItemCodes (ItemCode NVARCHAR(100) PRIMARY KEY);
        
        -- Split the comma-separated string
        DECLARE @Pos INT, @PrevPos INT, @Code NVARCHAR(100)
        SET @Pos = 1
        SET @PrevPos = 1
        
        -- Add a comma at the end to ensure last item is processed
        SET @ItemCodes = @ItemCodes + ','
        
        WHILE @Pos <= LEN(@ItemCodes)
        BEGIN
            IF SUBSTRING(@ItemCodes, @Pos, 1) = ','
            BEGIN
                SET @Code = LTRIM(RTRIM(SUBSTRING(@ItemCodes, @PrevPos, @Pos - @PrevPos)))
                IF @Code != ''
                    INSERT INTO #ItemCodes (ItemCode) VALUES (@Code)
                SET @PrevPos = @Pos + 1
            END
            SET @Pos = @Pos + 1
        END
        
        -- Get all items matching the codes - Use item_no instead of item_code
        SELECT  
            A.[id],
            A.[item_no] AS item_code,  -- Map item_no to item_code for consistency
            A.[item_no],
            A.[name],
            A.[item_group_id],
            A.[uom_group_id],
            A.[manage_itemby_id],
            A.[p_uom_name],
            A.[i_gl_account_id],
            U.name AS uom_name,
            -- Get default warehouse
            (
                SELECT TOP 1 W.id
                FROM item_warehouse IW
                JOIN warehouses W ON IW.warehouse_id = W.id
                WHERE IW.item_id = A.id AND IW.is_default = 1
            ) AS warehouse_id,
            (
                SELECT TOP 1 W.warehouse_code
                FROM item_warehouse IW
                JOIN warehouses W ON IW.warehouse_id = W.id
                WHERE IW.item_id = A.id AND IW.is_default = 1
            ) AS warehouse_code,
            (
                SELECT TOP 1 W.warehouse_name
                FROM item_warehouse IW
                JOIN warehouses W ON IW.warehouse_id = W.id
                WHERE IW.item_id = A.id AND IW.is_default = 1
            ) AS warehouse_name,
            IG.name AS group_name,
          
            -- Get stock available
            ISNULL((
                SELECT SUM(s.stock_available)
                FROM Stocks s
                WHERE s.item_id = A.id
                AND s.id IN (
                    SELECT MAX(id)
                    FROM Stocks
                    WHERE item_id = A.id
                    GROUP BY warehouse_id
                )
            ), 0) AS stock_available,
            
            -- Get latest item cost
            ISNULL((
                SELECT TOP 1 S.item_cost
                FROM Stocks AS S
                WHERE S.item_id = A.id
                ORDER BY S.id DESC
            ), 0) AS item_cost,
            
            -- Get default warehouse ID
            (
                SELECT TOP 1 warehouse_id
                FROM item_warehouse
                WHERE item_id = A.id AND is_default = 1
            ) AS default_warehouse_id,
            
            -- Get account details from item_groups_accounting
            ISNULL((
                SELECT TOP 1 IGA.ca_account_id 
                FROM item_groups_accounting IGA
                WHERE IGA.account_id = 4 AND IGA.item_group_id = A.item_group_id 
                AND IGA.ca_account_id IS NOT NULL
                ORDER BY IGA.id DESC
            ), 0) AS ca_account_id,
            
            ISNULL((
                SELECT TOP 1 C.account_no
                FROM item_groups_accounting IGA
                JOIN chart_accounts C ON IGA.ca_account_id = C.id
                WHERE IGA.account_id = 4 AND IGA.item_group_id = A.item_group_id
                ORDER BY IGA.id DESC
            ), '') AS account_no,
            
            -- Get inventory account ID
            ISNULL((
                SELECT TOP 1 IGA.ca_account_id 
                FROM item_groups_accounting IGA
                WHERE IGA.account_id = 4 AND IGA.item_group_id = A.item_group_id 
                AND IGA.ca_account_id IS NOT NULL
                ORDER BY IGA.id DESC
            ), 0) AS inventory_account_id,
            
            -- Get inventory increase account ID
            ISNULL((
                SELECT TOP 1 IGA.ca_account_id 
                FROM item_groups_accounting IGA
                WHERE IGA.account_id = 10 AND IGA.item_group_id = A.item_group_id 
                AND IGA.ca_account_id IS NOT NULL
                ORDER BY IGA.id DESC
            ), 0) AS inventory_increase_account_id,
            
            -- Get inventory decrease account ID
            ISNULL((
                SELECT TOP 1 IGA.ca_account_id 
                FROM item_groups_accounting IGA
                WHERE IGA.account_id = 11 AND IGA.item_group_id = A.item_group_id 
                AND IGA.ca_account_id IS NOT NULL
                ORDER BY IGA.id DESC
            ), 0) AS inventory_decrease_account_id,
            
            -- Get cost of goods account ID
            ISNULL((
                SELECT TOP 1 IGA.ca_account_id 
                FROM item_groups_accounting IGA
                WHERE IGA.account_id = 5 AND IGA.item_group_id = A.item_group_id 
                AND IGA.ca_account_id IS NOT NULL
                ORDER BY IGA.id DESC
            ), 0) AS costofgoods_account_id,
            
            -- Get revenue account ID
            ISNULL((
                SELECT TOP 1 IGA.ca_account_id 
                FROM item_groups_accounting IGA
                WHERE IGA.account_id = 3 AND IGA.item_group_id = A.item_group_id 
                AND IGA.ca_account_id IS NOT NULL
                ORDER BY IGA.id DESC
            ), 0) AS revenue_account_id,
            
            -- Get expense account ID
            ISNULL((
                SELECT TOP 1 IGA.ca_account_id 
                FROM item_groups_accounting IGA
                WHERE IGA.account_id = 1 AND IGA.item_group_id = A.item_group_id 
                AND IGA.ca_account_id IS NOT NULL
                ORDER BY IGA.id DESC
            ), 0) AS expense_account_id,
            
            -- Get return account ID
            ISNULL((
                SELECT TOP 1 IGA.ca_account_id 
                FROM item_groups_accounting IGA
                WHERE IGA.account_id = 12 AND IGA.item_group_id = A.item_group_id 
                AND IGA.ca_account_id IS NOT NULL
                ORDER BY IGA.id DESC
            ), 0) AS return_account_id
            
        FROM Items AS A
        LEFT JOIN uom_groups AS U ON A.uom_group_id = U.id
        LEFT JOIN item_groups AS IG ON A.item_group_id = IG.id
        WHERE A.item_no IN (SELECT ItemCode FROM #ItemCodes)  
            AND A.is_active = 1;
            
        -- Clean up
        DROP TABLE #ItemCodes;
        
    END TRY
    BEGIN CATCH
        -- Clean up in case of error
        IF OBJECT_ID('tempdb..#ItemCodes') IS NOT NULL
            DROP TABLE #ItemCodes;
            
        -- Re-throw the error
        THROW;
    END CATCH
END
GO

-----------------------26-03-2026-----------------
 
ALTER TABLE businesspartners 
ADD ordering_no NVARCHAR(100) NULL;



-----------------------------STORED PROCEDURE BP MASTER UPLOAD------------------------------------
CREATE PROCEDURE sp_InsertBusinessPartnerBatch
    @records NVARCHAR(MAX), -- JSON array of records
    @user_id INT,
    @success_count INT OUTPUT,
    @error_count INT OUTPUT,
    @results_json NVARCHAR(MAX) OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    
    DECLARE @success INT = 0;
    DECLARE @error INT = 0;
    DECLARE @results TABLE (
        row_number INT,
        status NVARCHAR(20),
        bp_id INT,
        code NVARCHAR(100),
        error_message NVARCHAR(500),
        name NVARCHAR(255),
        mobile NVARCHAR(50),
        vat_no NVARCHAR(50),
        partner_type NVARCHAR(50),
        address NVARCHAR(500),
        consignee_address NVARCHAR(500),
        city NVARCHAR(100),
        state NVARCHAR(100)
    );
    
    DECLARE @index INT = 0;
    DECLARE @total INT;
    DECLARE @name NVARCHAR(255);
    DECLARE @mobile NVARCHAR(50);
    DECLARE @vat_no NVARCHAR(50);
    DECLARE @partner_type NVARCHAR(50);
    DECLARE @address NVARCHAR(500);
    DECLARE @consignee_address NVARCHAR(500);
    DECLARE @city NVARCHAR(100);
    DECLARE @state NVARCHAR(100);
    DECLARE @cleaned_mobile NVARCHAR(50);
    DECLARE @extracted_mobile NVARCHAR(50);
    DECLARE @is_valid_mobile BIT;
    
    -- Parse JSON array
    DECLARE @jsonTable TABLE (
        row_num INT IDENTITY(1,1),
        name NVARCHAR(255),
        mobile NVARCHAR(50),
        vat_no NVARCHAR(50),
        partner_type NVARCHAR(50),
        address NVARCHAR(500),
        consignee_address NVARCHAR(500),
        city NVARCHAR(100),
        state NVARCHAR(100)
    );
    
    INSERT INTO @jsonTable (name, mobile, vat_no, partner_type, address, consignee_address, city, state)
    SELECT 
        JSON_VALUE(value, '$.name'),
        JSON_VALUE(value, '$.mobile'),
        JSON_VALUE(value, '$.vat_no'),
        JSON_VALUE(value, '$.partner_type'),
        JSON_VALUE(value, '$.address'),
        JSON_VALUE(value, '$.consignee_address'),
        JSON_VALUE(value, '$.city'),
        JSON_VALUE(value, '$.state')
    FROM OPENJSON(@records);
    
    SET @total = (SELECT COUNT(*) FROM @jsonTable);
    
    -- Process each record
    WHILE @index < @total
    BEGIN
        SET @index = @index + 1;
        SET @is_valid_mobile = 1;
        SET @extracted_mobile = NULL;
        
        BEGIN TRY
            -- Get record data
            SELECT 
                @name = name,
                @mobile = mobile,
                @vat_no = vat_no,
                @partner_type = partner_type,
                @address = address,
                @consignee_address = consignee_address,
                @city = city,
                @state = state
            FROM @jsonTable 
            WHERE row_num = @index;
            
            -- Clean phone number: remove spaces, line breaks, tabs, and hyphens
            SET @cleaned_mobile = LTRIM(RTRIM(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(@mobile, CHAR(13), ''), CHAR(10), ''), CHAR(9), ''), ' ', ''), '-', '')));
            
            -- Validate required fields
            IF @name IS NULL OR @name = ''
            BEGIN
                INSERT INTO @results (row_number, status, error_message, name, mobile, vat_no, partner_type, address, consignee_address, city, state) 
                VALUES (@index, 'ERROR', 'Buyer name is required', @name, @cleaned_mobile, @vat_no, @partner_type, @address, @consignee_address, @city, @state);
                SET @error = @error + 1;
                CONTINUE;
            END
            
            -- Process phone number (only from mobile column, not from address)
            IF @cleaned_mobile IS NOT NULL AND @cleaned_mobile != ''
            BEGIN
                -- Check if it contains only digits after cleaning
                IF @cleaned_mobile NOT LIKE '%[^0-9]%'
                BEGIN
                    SET @extracted_mobile = @cleaned_mobile;
                    SET @is_valid_mobile = 1;
                END
                ELSE
                BEGIN
                    -- Try to extract first valid 10-digit number from the cleaned string
                    DECLARE @temp_string NVARCHAR(500) = @cleaned_mobile;
                    DECLARE @position INT = 1;
                    DECLARE @char CHAR(1);
                    DECLARE @current_number NVARCHAR(50) = '';
                    DECLARE @found_number NVARCHAR(50) = NULL;
                    
                    -- Loop through each character to extract numbers
                    WHILE @position <= LEN(@temp_string)
                    BEGIN
                        SET @char = SUBSTRING(@temp_string, @position, 1);
                        
                        -- If character is a digit
                        IF @char BETWEEN '0' AND '9'
                        BEGIN
                            SET @current_number = @current_number + @char;
                        END
                        ELSE
                        BEGIN
                            -- If we found a number and it's 10 digits, capture it and stop
                            IF LEN(@current_number) = 10
                            BEGIN
                                SET @found_number = @current_number;
                                BREAK;
                            END
                            -- Reset current number if not 10 digits
                            SET @current_number = '';
                        END
                        
                        SET @position = @position + 1;
                    END
                    
                    -- Check the last number if loop ends
                    IF @found_number IS NULL AND LEN(@current_number) = 10
                    BEGIN
                        SET @found_number = @current_number;
                    END
                    
                    -- If we found a valid 10-digit number, use it
                    IF @found_number IS NOT NULL
                    BEGIN
                        SET @extracted_mobile = @found_number;
                        SET @is_valid_mobile = 1;
                    END
                    ELSE
                    BEGIN
                        -- Invalid - no valid 10-digit number found
                        SET @is_valid_mobile = 0;
                    END
                END
            END
            
            -- Validate phone number only if it's not empty
            IF @cleaned_mobile IS NOT NULL AND @cleaned_mobile != ''
            BEGIN
                IF @is_valid_mobile = 0
                BEGIN
                    INSERT INTO @results (row_number, status, error_message, name, mobile, vat_no, partner_type, address, consignee_address, city, state) 
                    VALUES (@index, 'ERROR', CONCAT('Invalid Phone Number: "', @mobile, '" - Could not extract a valid 10-digit number'), @name, @cleaned_mobile, @vat_no, @partner_type, @address, @consignee_address, @city, @state);
                    SET @error = @error + 1;
                    CONTINUE;
                END
            END
            
            -- Use extracted mobile if available, otherwise use cleaned mobile (will be NULL if empty)
            DECLARE @final_mobile NVARCHAR(50);
            IF @extracted_mobile IS NOT NULL
            BEGIN
                SET @final_mobile = @extracted_mobile;
            END
            ELSE
            BEGIN
                SET @final_mobile = CASE WHEN @cleaned_mobile = '' THEN NULL ELSE @cleaned_mobile END;
            END
            
            -- Check duplicate ONLY by GSTIN (vat_no)
            DECLARE @exists BIT = 0;
            IF @vat_no IS NOT NULL AND @vat_no != ''
            BEGIN
                SELECT @exists = CASE 
                    WHEN EXISTS (SELECT 1 FROM businesspartners WHERE vat_no = @vat_no) 
                    THEN 1 ELSE 0 
                END;
            END
            
            IF @exists = 1
            BEGIN
                INSERT INTO @results (row_number, status, error_message, name, mobile, vat_no, partner_type, address, consignee_address, city, state) 
                VALUES (@index, 'DUPLICATE', CONCAT('Duplicate GSTIN: ', @vat_no, ' already exists in the system'), @name, @final_mobile, @vat_no, @partner_type, @address, @consignee_address, @city, @state);
                SET @error = @error + 1;
                CONTINUE;
            END
            
            -- Generate code using document numbering
            DECLARE @next_number INT;
            DECLARE @prefix NVARCHAR(50);
            DECLARE @no_of_character INT;
            DECLARE @generated_code NVARCHAR(100);
            
            -- Map partner type to document numbering partner_type
            DECLARE @doc_partner_type NVARCHAR(50);
            SET @doc_partner_type = CASE 
                WHEN @partner_type = 'Customers' THEN 'Customer'
                WHEN @partner_type = 'Supplier' THEN 'Supplier'
                ELSE @partner_type
            END;
            
            -- Get the current next_no and update it atomically
            UPDATE document_numbering 
            SET 
                @next_number = next_no,
                next_no = next_no + 1,
                last_no = next_no,
                updated_at = GETDATE(),
                updated_by = @user_id
            WHERE partner_type = @doc_partner_type 
                AND is_active = 1;
            
            -- If no record found, throw error
            IF @next_number IS NULL
            BEGIN
                INSERT INTO @results (row_number, status, error_message, name, mobile, vat_no, partner_type, address, consignee_address, city, state) 
                VALUES (@index, 'ERROR', CONCAT('No document numbering configuration found for partner type: ', @partner_type), @name, @final_mobile, @vat_no, @partner_type, @address, @consignee_address, @city, @state);
                SET @error = @error + 1;
                CONTINUE;
            END
            
            -- Get prefix and no_of_character from the same record
            SELECT 
                @prefix = prefix,
                @no_of_character = no_of_character
            FROM document_numbering 
            WHERE partner_type = @doc_partner_type 
                AND is_active = 1;
            
            -- Generate code: prefix + padded next_number
            SET @generated_code = @prefix + 
                RIGHT(REPLICATE('0', @no_of_character) + CAST(@next_number AS NVARCHAR), @no_of_character);
            
            -- Get group_id for Customers
       -- Get group_id for Customers and Suppliers
DECLARE @group_id INT = NULL;

-- For Customers - get Sundry Debtors group
IF @partner_type = 'Customers' OR @partner_type = 'Customer'
BEGIN
    SELECT @group_id = id 
    FROM bp_group 
    WHERE group_name = 'Sundry Debtors' AND is_active = 1;
    
    -- Debug: Log if group not found
    IF @group_id IS NULL
    BEGIN
        RAISERROR('Warning: Sundry Debtors group not found for customer: %s', 0, 1, @name) WITH NOWAIT;
    END
END
-- For Suppliers - get Sundry Creditors group
ELSE IF @partner_type = 'Supplier' OR @partner_type = 'Suppliers'
BEGIN
    SELECT @group_id = id 
    FROM bp_group 
    WHERE group_name = 'Sundry Creditors' AND is_active = 1;
    
    -- Debug: Log if group not found
    IF @group_id IS NULL
    BEGIN
        RAISERROR('Warning: Sundry Creditors group not found for supplier: %s', 0, 1, @name) WITH NOWAIT;
    END
END
            
            -- Clean address fields (remove extra line breaks and spaces, but keep the original address)
            DECLARE @cleaned_address NVARCHAR(500) = LTRIM(RTRIM(REPLACE(REPLACE(REPLACE(@address, CHAR(13), ''), CHAR(10), ''), '  ', ' ')));
            DECLARE @cleaned_consignee_address NVARCHAR(500) = LTRIM(RTRIM(REPLACE(REPLACE(REPLACE(@consignee_address, CHAR(13), ''), CHAR(10), ''), '  ', ' ')));
            DECLARE @cleaned_city NVARCHAR(100) = LTRIM(RTRIM(REPLACE(REPLACE(REPLACE(@city, CHAR(13), ''), CHAR(10), ''), '  ', ' ')));
            DECLARE @cleaned_state NVARCHAR(100) = LTRIM(RTRIM(REPLACE(REPLACE(REPLACE(@state, CHAR(13), ''), CHAR(10), ''), '  ', ' ')));
            
            -- Start transaction for this record
            BEGIN TRANSACTION;
            
            -- Insert into businesspartners
            DECLARE @bp_id INT;
            
            INSERT INTO businesspartners (
                code, code1, name, foreign_name, mobile, vat_no, partner_type, 
                group_id, is_active, created_by, tax_applicable, created_at
            ) VALUES (
                @generated_code, @partner_type, @name, NULL, 
                @final_mobile,
                @vat_no, @partner_type,
                @group_id, 1, @user_id, 'GST', GETDATE()
            );
            
            SET @bp_id = SCOPE_IDENTITY();
            
            -- Insert billing address
            IF @cleaned_address IS NOT NULL AND @cleaned_address != ''
            BEGIN
                DECLARE @full_billing_address NVARCHAR(MAX) = @cleaned_address;
                IF @cleaned_city IS NOT NULL AND @cleaned_city != '' AND @cleaned_city != 'null' AND @cleaned_city != 'NULL'
                    SET @full_billing_address = @full_billing_address + ', ' + @cleaned_city;
                IF @cleaned_state IS NOT NULL AND @cleaned_state != '' AND @cleaned_state != 'null' AND @cleaned_state != 'NULL'
                    SET @full_billing_address = @full_billing_address + ', ' + @cleaned_state;
                
                INSERT INTO businesspartners_address (
                    bp_id, address_type, address, is_default, is_active, created_by, created_at
                ) VALUES (
                    @bp_id, 'billing_address', @full_billing_address, 1, 1, @user_id, GETDATE()
                );
            END
            
            -- Insert shipping address
            IF @cleaned_consignee_address IS NOT NULL AND @cleaned_consignee_address != ''
            BEGIN
                DECLARE @full_shipping_address NVARCHAR(MAX) = @cleaned_consignee_address;
                IF @cleaned_city IS NOT NULL AND @cleaned_city != '' AND @cleaned_city != 'null' AND @cleaned_city != 'NULL'
                    SET @full_shipping_address = @full_shipping_address + ', ' + @cleaned_city;
                IF @cleaned_state IS NOT NULL AND @cleaned_state != '' AND @cleaned_state != 'null' AND @cleaned_state != 'NULL'
                    SET @full_shipping_address = @full_shipping_address + ', ' + @cleaned_state;
                
                INSERT INTO businesspartners_address (
                    bp_id, address_type, address, is_default, is_active, created_by, created_at
                ) VALUES (
                    @bp_id, 'shipping_address', @full_shipping_address, 1, 1, @user_id, GETDATE()
                );
            END
            
            COMMIT TRANSACTION;
            
            -- Record success
            INSERT INTO @results (row_number, status, bp_id, code, error_message, name, mobile, vat_no, partner_type, address, consignee_address, city, state) 
            VALUES (@index, 'SUCCESS', @bp_id, @generated_code, NULL, @name, 
                    @final_mobile, 
                    @vat_no, @partner_type, @cleaned_address, @cleaned_consignee_address, @cleaned_city, @cleaned_state);
            SET @success = @success + 1;
            
        END TRY
        BEGIN CATCH
            IF @@TRANCOUNT > 0
                ROLLBACK TRANSACTION;
            
            INSERT INTO @results (row_number, status, error_message, name, mobile, vat_no, partner_type, address, consignee_address, city, state) 
            VALUES (@index, 'ERROR', ERROR_MESSAGE(), @name, @cleaned_mobile, @vat_no, @partner_type, @address, @consignee_address, @city, @state);
            SET @error = @error + 1;
        END CATCH
    END
    
    -- Set output parameters
    SET @success_count = @success;
    SET @error_count = @error;
    
    -- Return results as JSON with all original data
    SET @results_json = (
        SELECT 
            row_number,
            status,
            bp_id,
            code,
            error_message,
            name,
            mobile,
            vat_no,
            partner_type,
            address,
            consignee_address,
            city,
            state
        FROM @results
        FOR JSON PATH
    );
    
    RETURN 0;
END
GO



-------------------------------------ITEMS UPLOAD  SP--------------------------------------------

CREATE PROCEDURE sp_InsertItemsFromExcel
    @records NVARCHAR(MAX), -- JSON array of records
    @user_id INT,
    @success_count INT OUTPUT,
    @error_count INT OUTPUT,
    @results_json NVARCHAR(MAX) OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    
    DECLARE @success INT = 0;
    DECLARE @error INT = 0;
    DECLARE @results TABLE (
        row_number INT,
        status NVARCHAR(20),
        item_id INT,
        error_message NVARCHAR(500),
        model_no NVARCHAR(255),
        description NVARCHAR(500),
        item_group NVARCHAR(255),
        sub_group_1 NVARCHAR(255),
        sub_group_2 NVARCHAR(255),
        hsn_code NVARCHAR(50),
        manufacturer NVARCHAR(255),
        manage_item_by NVARCHAR(255),
        item_code NVARCHAR(50),
        uom_code NVARCHAR(50)
    );
    
    DECLARE @index INT = 0;
    DECLARE @total INT;
    DECLARE @model_no NVARCHAR(255);
    DECLARE @description NVARCHAR(500);
    DECLARE @item_group NVARCHAR(255);
    DECLARE @sub_group_1 NVARCHAR(255);
    DECLARE @sub_group_2 NVARCHAR(255);
    DECLARE @hsn_code_val NVARCHAR(50);
    DECLARE @manufacturer NVARCHAR(255);
    DECLARE @manage_item_by NVARCHAR(255);
    DECLARE @item_code NVARCHAR(50);
    DECLARE @uom_code NVARCHAR(50);
    DECLARE @error_msg NVARCHAR(500);
    
    -- Parse JSON array
    DECLARE @jsonTable TABLE (
        row_num INT IDENTITY(1,1),
        model_no NVARCHAR(255),
        description NVARCHAR(500),
        item_group NVARCHAR(255),
        sub_group_1 NVARCHAR(255),
        sub_group_2 NVARCHAR(255),
        hsn_code NVARCHAR(50),
        manufacturer NVARCHAR(255),
        manage_item_by NVARCHAR(255),
        item_code NVARCHAR(50),
        uom_code NVARCHAR(50)
    );
    
    INSERT INTO @jsonTable (model_no, description, item_group, sub_group_1, sub_group_2, hsn_code, manufacturer, manage_item_by, item_code, uom_code)
    SELECT 
        JSON_VALUE(value, '$.model_no'),
        JSON_VALUE(value, '$.description'),
        JSON_VALUE(value, '$.item_group'),
        JSON_VALUE(value, '$.sub_group_1'),
        JSON_VALUE(value, '$.sub_group_2'),
        JSON_VALUE(value, '$.hsn_code'),
        JSON_VALUE(value, '$.manufacturer'),
        JSON_VALUE(value, '$.manage_item_by'),
        JSON_VALUE(value, '$.item_code'),
        JSON_VALUE(value, '$.uom_code')
    FROM OPENJSON(@records);
    
    SET @total = (SELECT COUNT(*) FROM @jsonTable);
    
    -- Process each record
    WHILE @index < @total
    BEGIN
        SET @index = @index + 1;
        SET @error_msg = NULL;
        
        BEGIN TRY
            -- Get record data
            SELECT 
                @model_no = model_no,
                @description = description,
                @item_group = item_group,
                @sub_group_1 = sub_group_1,
                @sub_group_2 = sub_group_2,
                @hsn_code_val = hsn_code,
                @manufacturer = manufacturer,
                @manage_item_by = manage_item_by,
                @item_code = item_code,
                @uom_code = uom_code
            FROM @jsonTable 
            WHERE row_num = @index;
            
            -- Validate required fields
            IF @model_no IS NULL OR @model_no = ''
            BEGIN
                SET @error_msg = 'Model No is required';
                INSERT INTO @results (row_number, status, error_message, model_no, description, item_group, sub_group_1, sub_group_2, hsn_code, manufacturer, manage_item_by, item_code, uom_code) 
                VALUES (@index, 'ERROR', @error_msg, @model_no, @description, @item_group, @sub_group_1, @sub_group_2, @hsn_code_val, @manufacturer, @manage_item_by, @item_code, @uom_code);
                SET @error = @error + 1;
                CONTINUE;
            END
            
            IF @description IS NULL OR @description = ''
            BEGIN
                SET @error_msg = 'Description is required';
                INSERT INTO @results (row_number, status, error_message, model_no, description, item_group, sub_group_1, sub_group_2, hsn_code, manufacturer, manage_item_by, item_code, uom_code) 
                VALUES (@index, 'ERROR', @error_msg, @model_no, @description, @item_group, @sub_group_1, @sub_group_2, @hsn_code_val, @manufacturer, @manage_item_by, @item_code, @uom_code);
                SET @error = @error + 1;
                CONTINUE;
            END
            
            -- Check duplicate by model_no
            DECLARE @exists BIT;
            SELECT @exists = CASE 
                WHEN EXISTS (SELECT 1 FROM items WHERE item_no = @model_no) 
                THEN 1 ELSE 0 
            END;
            
            IF @exists = 1
            BEGIN
                SET @error_msg = 'Duplicate record: Item with same Model No already exists';
                INSERT INTO @results (row_number, status, error_message, model_no, description, item_group, sub_group_1, sub_group_2, hsn_code, manufacturer, manage_item_by, item_code, uom_code) 
                VALUES (@index, 'DUPLICATE', @error_msg, @model_no, @description, @item_group, @sub_group_1, @sub_group_2, @hsn_code_val, @manufacturer, @manage_item_by, @item_code, @uom_code);
                SET @error = @error + 1;
                CONTINUE;
            END
            
            -- Get item_group_id (optional)
            DECLARE @item_group_id INT = NULL;
            IF @item_group IS NOT NULL AND @item_group != ''
            BEGIN
                SELECT @item_group_id = id FROM item_groups WHERE name = @item_group AND is_active = 1;
                IF @item_group_id IS NULL
                BEGIN
                    SET @error_msg = CONCAT('Item Group not found: ', @item_group);
                END
            END
            
            -- Get sub_group_1_id (optional)
            DECLARE @sub_group_1_id INT = NULL;
            IF @sub_group_1 IS NOT NULL AND @sub_group_1 != '' AND @error_msg IS NULL
            BEGIN
                SELECT @sub_group_1_id = id FROM sub_group_1 WHERE name = @sub_group_1 AND is_active = 1;
                IF @sub_group_1_id IS NULL
                BEGIN
                    SET @error_msg = CONCAT('Sub Group 1 not found: ', @sub_group_1);
                END
            END
            
            -- Get sub_group_2_id (optional)
            DECLARE @sub_group_2_id INT = NULL;
            IF @sub_group_2 IS NOT NULL AND @sub_group_2 != '' AND @error_msg IS NULL
            BEGIN
                SELECT @sub_group_2_id = id FROM sub_group_2 WHERE name = @sub_group_2 AND is_active = 1;
                IF @sub_group_2_id IS NULL
                BEGIN
                    SET @error_msg = CONCAT('Sub Group 2 not found: ', @sub_group_2);
                END
            END
            
            -- Get HSN details (optional)
            DECLARE @hsn_code_db NVARCHAR(50) = NULL;
            DECLARE @hsn_description NVARCHAR(500) = NULL;
            DECLARE @hsn_code_id INT = NULL;
            
            IF @hsn_code_val IS NOT NULL AND @hsn_code_val != '' AND @error_msg IS NULL
            BEGIN
                SELECT TOP 1 
                    @hsn_code_id = id,
                    @hsn_code_db = hsn_code,
                    @hsn_description = hsn_description
                FROM hsn_code 
                WHERE hsn_code = @hsn_code_val AND is_active = 1;
                
                IF @hsn_code_id IS NULL
                BEGIN
                    SET @error_msg = CONCAT('HSN Code not found: ', @hsn_code_val);
                END
            END
            
            -- Get manufacturer_id (optional)
            DECLARE @manufacturer_id INT = NULL;
            IF @manufacturer IS NOT NULL AND @manufacturer != '' AND @error_msg IS NULL
            BEGIN
                SELECT @manufacturer_id = id FROM manufacturers WHERE name = @manufacturer AND is_active = 1;
                IF @manufacturer_id IS NULL
                BEGIN
                    SET @error_msg = CONCAT('Manufacturer not found: ', @manufacturer);
                END
            END
            
            -- Get manage_item_by_id (optional)
            DECLARE @manage_item_by_id INT = NULL;
            IF @manage_item_by IS NOT NULL AND @manage_item_by != '' AND @error_msg IS NULL
            BEGIN
                SELECT @manage_item_by_id = id FROM manage_item_by WHERE name = @manage_item_by AND is_active = 1;
                IF @manage_item_by_id IS NULL
                BEGIN
                    SET @error_msg = CONCAT('Manage Item By not found: ', @manage_item_by);
                END
            END
            
            -- Get uom_group_id (optional)
            DECLARE @uom_group_id INT = NULL;
            IF @uom_code IS NOT NULL AND @uom_code != '' AND @error_msg IS NULL
            BEGIN
                SELECT @uom_group_id = id FROM uom_groups WHERE name = @uom_code AND is_active = 1;
                IF @uom_group_id IS NULL
                BEGIN
                    SET @error_msg = CONCAT('UOM Group not found: ', @uom_code);
                END
            END
            
            -- If any validation error occurred, skip insertion
            IF @error_msg IS NOT NULL
            BEGIN
                INSERT INTO @results (row_number, status, error_message, model_no, description, item_group, sub_group_1, sub_group_2, hsn_code, manufacturer, manage_item_by, item_code, uom_code) 
                VALUES (@index, 'ERROR', @error_msg, @model_no, @description, @item_group, @sub_group_1, @sub_group_2, @hsn_code_val, @manufacturer, @manage_item_by, @item_code, @uom_code);
                SET @error = @error + 1;
                CONTINUE;
            END
            
            -- Start transaction for this record
            BEGIN TRANSACTION;
            
            -- Insert into items table
            DECLARE @item_id INT;
            
            INSERT INTO items (
                item_no,
                name,
                item_code,
                item_group_id,
                sub_group_1_id,
                sub_group_2_id,
                hsn_code_id,
                hsn_code,
                hsn_description,
                manufacturer_id,
                manage_itemby_id,
                uom_group_id,
                is_active,
                created_by,
                created_at
            ) VALUES (
                @model_no,
                @description,
                ISNULL(@item_code, '1'), -- item_code set to 1 if not provided
                @item_group_id,
                @sub_group_1_id,
                @sub_group_2_id,
                @hsn_code_id,
                @hsn_code_db,
                @hsn_description,
                @manufacturer_id,
                @manage_item_by_id,
                @uom_group_id,
                1, -- is_active
                @user_id,
                GETDATE()
            );
            
            SET @item_id = SCOPE_IDENTITY();
            
            COMMIT TRANSACTION;
            
            -- Record success
            INSERT INTO @results (row_number, status, item_id, error_message, model_no, description, item_group, sub_group_1, sub_group_2, hsn_code, manufacturer, manage_item_by, item_code, uom_code) 
            VALUES (@index, 'SUCCESS', @item_id, NULL, @model_no, @description, @item_group, @sub_group_1, @sub_group_2, @hsn_code_val, @manufacturer, @manage_item_by, @item_code, @uom_code);
            SET @success = @success + 1;
            
        END TRY
        BEGIN CATCH
            IF @@TRANCOUNT > 0
                ROLLBACK TRANSACTION;
            
            INSERT INTO @results (row_number, status, error_message, model_no, description, item_group, sub_group_1, sub_group_2, hsn_code, manufacturer, manage_item_by, item_code, uom_code) 
            VALUES (@index, 'ERROR', ERROR_MESSAGE(), @model_no, @description, @item_group, @sub_group_1, @sub_group_2, @hsn_code_val, @manufacturer, @manage_item_by, @item_code, @uom_code);
            SET @error = @error + 1;
        END CATCH
    END
    
    -- Set output parameters
    SET @success_count = @success;
    SET @error_count = @error;
    
    -- Return results as JSON with all original data
    SET @results_json = (
        SELECT 
            row_number,
            status,
            item_id,
            error_message,
            model_no,
            description,
            item_group,
            sub_group_1,
            sub_group_2,
            hsn_code,
            manufacturer,
            manage_item_by,
            item_code,
            uom_code
        FROM @results
        FOR JSON PATH
    );
    
    RETURN 0;
END
GO



--------------------------------28-03-2026------------------------------------
ALTER TABLE sales_enquiry
ADD 
    type_of_call NVARCHAR(50) NULL,
    forward NVARCHAR(10) NULL, 
    executive_id INT NULL, 
    budget DECIMAL(18, 3) NULL, 
    next_followup_date DATE NULL, 
    response NVARCHAR(10) NULL, 
    sales_exe_status NVARCHAR(MAX) NULL, 
    sr_visit NVARCHAR(255) NULL, 
    value DECIMAL(18, 3) NULL, 
    order_no NVARCHAR(100) NULL, 
    model_no NVARCHAR(255) NULL, 
    reason_for_cancel NVARCHAR(MAX) NULL, 
    cold_before_price NVARCHAR(MAX) NULL, 
    lost_compet_price NVARCHAR(MAX) NULL;



    ALTER TABLE sales_enquiry
ADD source NVARCHAR(255) NULL;

ALTER TABLE sales_enquiry
ADD tele_caller_id INT NULL;




-----------------------SALES ENQUIRY - EXCEL UPLOAD----------------------------

CREATE PROCEDURE sp_BulkUploadSalesEnquiry
    @jsonData NVARCHAR(MAX),
    @userId INT
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @transactionCount INT = @@TRANCOUNT;
    DECLARE @errorMessage NVARCHAR(MAX);
    DECLARE @successCount INT = 0;
    DECLARE @errorCount INT = 0;
    DECLARE @customerId INT;
    DECLARE @enquiryId INT;
    DECLARE @itemId INT;
    DECLARE @groupId INT;
    DECLARE @customerCode NVARCHAR(50);
    DECLARE @nextNo INT;
    DECLARE @currentDate DATE = GETDATE();
    DECLARE @enquiryNo NVARCHAR(50);
    DECLARE @nextEnquiryNo INT;
    DECLARE @teleCallerId INT;
    DECLARE @executiveId INT;
    DECLARE @prefix NVARCHAR(50);
    DECLARE @suffix NVARCHAR(50);
    DECLARE @seperator NVARCHAR(10);
    DECLARE @noOfCharacter INT;
    DECLARE @isYear BIT;
    DECLARE @docYear INT;
    DECLARE @sampleFormat NVARCHAR(100);
    DECLARE @formattedNumber NVARCHAR(50);
   
    CREATE TABLE #InsertedEnquiries (
        enquiry_id INT,
        enquiry_no NVARCHAR(50),
        customer_name NVARCHAR(255)
    );

    BEGIN TRY
        IF @transactionCount = 0
            BEGIN TRANSACTION;
        ELSE
            SAVE TRANSACTION BulkUploadSavePoint;

      
        SELECT TOP 1 @groupId = id 
        FROM groups 
        WHERE LOWER(name) IN ('sundry debtors', 'sundry debtors', 'sundry debtors', 'sundry debtors')
        AND is_active = 1;

        IF @groupId IS NULL
        BEGIN
            THROW 50001, 'Sundry Debtors group not found in groups table', 1;
        END

      
        SELECT 
            @nextEnquiryNo = next_no,
            @prefix = prefix,
            @suffix = suffix,
            @seperator = seperator,
            @noOfCharacter = TRY_CAST(no_of_character AS INT),
            @isYear = is_year,
            @docYear = year,
            @sampleFormat = sample_format
        FROM document_numbering 
        WHERE document_id = 35;

        IF @nextEnquiryNo IS NULL
            SET @nextEnquiryNo = 1;
        IF @noOfCharacter IS NULL
            SET @noOfCharacter = 4;

        CREATE TABLE #TempEnquiryData (
            rowNum INT IDENTITY(1,1),
            source NVARCHAR(255),
            tele_caller NVARCHAR(255),
            customer_name NVARCHAR(255),
            contact_no NVARCHAR(255),
            area NVARCHAR(255),
            city NVARCHAR(255),
            state NVARCHAR(255),
            enquiry_status NVARCHAR(50),
            type_of_call NVARCHAR(50),
            product NVARCHAR(255),
            forward NVARCHAR(10),
            branch NVARCHAR(255),
            executive NVARCHAR(255),
            budget DECIMAL(18,3),
            next_followup_date NVARCHAR(50),
            remarks NVARCHAR(MAX),
            response NVARCHAR(10),
            sales_exe_status NVARCHAR(MAX),
            sr_visit NVARCHAR(255),
            value DECIMAL(18,3),
            order_no NVARCHAR(100),
            model_no NVARCHAR(255),
            reason_for_cancel NVARCHAR(MAX),
            cold_before_price NVARCHAR(MAX),
            lost_compet_price NVARCHAR(MAX),
            enquiry_date NVARCHAR(50),
            sales_type NVARCHAR(50),
            currency_type NVARCHAR(50)
        );

        INSERT INTO #TempEnquiryData (
            source, tele_caller, customer_name, contact_no, area, city, state, enquiry_status,
            type_of_call, product, forward, branch, executive, budget, next_followup_date,
            remarks, response, sales_exe_status, sr_visit, value, order_no, model_no,
            reason_for_cancel, cold_before_price, lost_compet_price, enquiry_date,
            sales_type, currency_type
        )
        SELECT 
            source, tele_caller, customer_name, contact_no, area, city, state, status,
            type_of_call, product, forward, branch, executive, budget, 
            next_followup_date,
            remarks, response, sales_exe_status, sr_visit, value, order_no, model_no,
            reason_for_cancel, cold_before_price, lost_compet_price,
            enquiry_date,
            sales_type, currency_type
        FROM OPENJSON(@jsonData)
        WITH (
            source NVARCHAR(255) '$.source',
            tele_caller NVARCHAR(255) '$.tele_caller',
            customer_name NVARCHAR(255) '$.customer_name',
            contact_no NVARCHAR(255) '$.contact_no',
            area NVARCHAR(255) '$.area',
            city NVARCHAR(255) '$.city',
            state NVARCHAR(255) '$.state',
            status NVARCHAR(50) '$.status',
            type_of_call NVARCHAR(50) '$.type_of_call',
            product NVARCHAR(255) '$.product',
            forward NVARCHAR(10) '$.forward',
            branch NVARCHAR(255) '$.branch',
            executive NVARCHAR(255) '$.executive',
            budget DECIMAL(18,3) '$.budget',
            next_followup_date NVARCHAR(50) '$.next_followup_date',
            remarks NVARCHAR(MAX) '$.remarks',
            response NVARCHAR(10) '$.response',
            sales_exe_status NVARCHAR(MAX) '$.sales_exe_status',
            sr_visit NVARCHAR(255) '$.sr_visit',
            value DECIMAL(18,3) '$.value',
            order_no NVARCHAR(100) '$.order_no',
            model_no NVARCHAR(255) '$.model_no',
            reason_for_cancel NVARCHAR(MAX) '$.reason_for_cancel',
            cold_before_price NVARCHAR(MAX) '$.cold_before_price',
            lost_compet_price NVARCHAR(MAX) '$.lost_compet_price',
            enquiry_date NVARCHAR(50) '$.enquiry_date',
            sales_type NVARCHAR(50) '$.sales_type',
            currency_type NVARCHAR(50) '$.currency_type'
        );

        -- Process each row
        DECLARE @rowNum INT = 1;
        DECLARE @maxRows INT = (SELECT COUNT(*) FROM #TempEnquiryData);
        
        -- Declare table variable for current row
        DECLARE @currentRow TABLE (
            source NVARCHAR(255), 
            tele_caller NVARCHAR(255), 
            customer_name NVARCHAR(255),
            contact_no NVARCHAR(255), 
            area NVARCHAR(255), 
            city NVARCHAR(255), 
            state NVARCHAR(255),
            enquiry_status NVARCHAR(50), 
            type_of_call NVARCHAR(50), 
            product NVARCHAR(255),
            forward NVARCHAR(10), 
            branch NVARCHAR(255), 
            executive NVARCHAR(255),
            budget DECIMAL(18,3), 
            next_followup_date NVARCHAR(50),
            remarks NVARCHAR(MAX),
            response NVARCHAR(10), 
            sales_exe_status NVARCHAR(MAX), 
            sr_visit NVARCHAR(255),
            value DECIMAL(18,3), 
            order_no NVARCHAR(100), 
            model_no NVARCHAR(255),
            reason_for_cancel NVARCHAR(MAX), 
            cold_before_price NVARCHAR(MAX),
            lost_compet_price NVARCHAR(MAX), 
            enquiry_date NVARCHAR(50),
            sales_type NVARCHAR(50), 
            currency_type NVARCHAR(50)
        );

        WHILE @rowNum <= @maxRows
        BEGIN
            DELETE FROM @currentRow;
            
            INSERT INTO @currentRow
            SELECT 
                source, tele_caller, customer_name, contact_no, area, city, state, enquiry_status,
                type_of_call, product, forward, branch, executive, budget, next_followup_date,
                remarks, response, sales_exe_status, sr_visit, value, order_no, model_no,
                reason_for_cancel, cold_before_price, lost_compet_price, enquiry_date,
                sales_type, currency_type
            FROM #TempEnquiryData
            WHERE rowNum = @rowNum;

            -- Convert date from dd.mm.yyyy to yyyy-mm-dd
            DECLARE @convertedEnquiryDate DATE = NULL;
            DECLARE @convertedFollowupDate DATE = NULL;
            DECLARE @rawEnquiryDate NVARCHAR(50);
            DECLARE @rawFollowupDate NVARCHAR(50);
            
            SELECT @rawEnquiryDate = enquiry_date FROM @currentRow;
            SELECT @rawFollowupDate = next_followup_date FROM @currentRow;
            
            -- Convert enquiry date (format: dd.mm.yyyy)
            IF @rawEnquiryDate IS NOT NULL AND @rawEnquiryDate != ''
            BEGIN
                -- Check if it's in dd.mm.yyyy format
                IF CHARINDEX('.', @rawEnquiryDate) > 0
                BEGIN
                    DECLARE @enqDay INT, @enqMonth INT, @enqYear INT;
                    SET @enqDay = CAST(LEFT(@rawEnquiryDate, CHARINDEX('.', @rawEnquiryDate) - 1) AS INT);
                    DECLARE @tempDate NVARCHAR(50) = SUBSTRING(@rawEnquiryDate, CHARINDEX('.', @rawEnquiryDate) + 1, LEN(@rawEnquiryDate));
                    SET @enqMonth = CAST(LEFT(@tempDate, CHARINDEX('.', @tempDate) - 1) AS INT);
                    SET @enqYear = CAST(SUBSTRING(@tempDate, CHARINDEX('.', @tempDate) + 1, LEN(@tempDate)) AS INT);
                    SET @convertedEnquiryDate = DATEFROMPARTS(@enqYear, @enqMonth, @enqDay);
                END
                -- Check if it's already in yyyy-mm-dd format
                ELSE IF CHARINDEX('-', @rawEnquiryDate) > 0
                BEGIN
                    SET @convertedEnquiryDate = TRY_CAST(@rawEnquiryDate AS DATE);
                END
            END
            
            -- Convert followup date (format: dd.mm.yyyy)
            IF @rawFollowupDate IS NOT NULL AND @rawFollowupDate != ''
            BEGIN
                IF CHARINDEX('.', @rawFollowupDate) > 0
                BEGIN
                    DECLARE @folDay INT, @folMonth INT, @folYear INT;
                    SET @folDay = CAST(LEFT(@rawFollowupDate, CHARINDEX('.', @rawFollowupDate) - 1) AS INT);
                    DECLARE @tempFolDate NVARCHAR(50) = SUBSTRING(@rawFollowupDate, CHARINDEX('.', @rawFollowupDate) + 1, LEN(@rawFollowupDate));
                    SET @folMonth = CAST(LEFT(@tempFolDate, CHARINDEX('.', @tempFolDate) - 1) AS INT);
                    SET @folYear = CAST(SUBSTRING(@tempFolDate, CHARINDEX('.', @tempFolDate) + 1, LEN(@tempFolDate)) AS INT);
                    SET @convertedFollowupDate = DATEFROMPARTS(@folYear, @folMonth, @folDay);
                END
                ELSE IF CHARINDEX('-', @rawFollowupDate) > 0
                BEGIN
                    SET @convertedFollowupDate = TRY_CAST(@rawFollowupDate AS DATE);
                END
            END

            -- Get tele_caller_id
            DECLARE @teleCallerName NVARCHAR(255);
            SELECT @teleCallerName = tele_caller FROM @currentRow;
            
            SET @teleCallerId = NULL;
            IF @teleCallerName IS NOT NULL AND @teleCallerName != ''
            BEGIN
                SELECT TOP 1 @teleCallerId = id 
                FROM employee
                WHERE (first_name + ' ' + last_name = @teleCallerName 
                    OR first_name = @teleCallerName
                    OR LOWER(first_name) LIKE '%' + LOWER(@teleCallerName) + '%')
                AND is_active = 1;
            END

            -- Get executive_id
            DECLARE @executiveName NVARCHAR(255);
            SELECT @executiveName = executive FROM @currentRow;
            
            SET @executiveId = NULL;
            IF @executiveName IS NOT NULL AND @executiveName != ''
            BEGIN
                SELECT TOP 1 @executiveId = id 
                FROM employee
                WHERE (first_name + ' ' + last_name = @executiveName 
                    OR first_name = @executiveName
                    OR LOWER(first_name) LIKE '%' + LOWER(@executiveName) + '%')
                AND is_active = 1;
            END

            -- Get customer details
            DECLARE @custName NVARCHAR(255);
            DECLARE @mobileNo NVARCHAR(255);
            DECLARE @cleanMobile NVARCHAR(255);
            DECLARE @addressText NVARCHAR(MAX);
            
            SELECT 
                @custName = customer_name,
                @mobileNo = contact_no
            FROM @currentRow;

            SET @cleanMobile = @mobileNo;
            IF CHARINDEX('/', @cleanMobile) > 0
                SET @cleanMobile = LEFT(@cleanMobile, CHARINDEX('/', @cleanMobile) - 1);
            
            SET @cleanMobile = LTRIM(RTRIM(@cleanMobile));
            SET @custName = LTRIM(RTRIM(@custName));

            -- Check if customer exists
            SELECT @customerId = id 
            FROM businesspartners 
            WHERE name = @custName OR mobile = @cleanMobile;

            IF @customerId IS NULL
            BEGIN
                -- Get next customer code
                SELECT @nextNo = next_no 
                FROM document_numbering 
                WHERE partner_type = 'Customer' AND is_active = 1;
                
                IF @nextNo IS NULL
                    SET @nextNo = 1;
                
                SET @customerCode = 'C' + CAST(@nextNo AS NVARCHAR(50));
                
                -- Insert new customer
                INSERT INTO businesspartners (
                    code, code1, name, mobile, group_id, partner_type, is_active, 
                    created_by, created_at, updated_by, updated_at
                )
                VALUES (
                    @customerCode, 'Customer', @custName, @cleanMobile, @groupId, 'Customer', 1,
                    @userId, GETDATE(), @userId, GETDATE()
                );
                
                SET @customerId = SCOPE_IDENTITY();
                
                -- Update document numbering for customer
                UPDATE document_numbering 
                SET 
                    last_no = @nextNo,
                    next_no = @nextNo + 1,
                    updated_by = @userId,
                    updated_at = GETDATE()
                WHERE partner_type = 'Customer' AND is_active = 1;
                
                -- Create address text
                SELECT @addressText = CONCAT(
                    ISNULL(area, ''), 
                    CASE WHEN area IS NOT NULL AND city IS NOT NULL THEN ', ' ELSE '' END,
                    ISNULL(city, ''), 
                    CASE WHEN (area IS NOT NULL OR city IS NOT NULL) AND state IS NOT NULL THEN ', ' ELSE '' END,
                    ISNULL(state, ''),
                    CASE WHEN (area IS NOT NULL OR city IS NOT NULL OR state IS NOT NULL) AND @mobileNo IS NOT NULL THEN ' - ' ELSE '' END,
                    ISNULL(@mobileNo, '')
                ) FROM @currentRow;
                
                -- Insert Billing Address
                INSERT INTO businesspartners_address (
                    bp_id, address_type, address, is_default, is_active, 
                    created_by, created_at, updated_by, updated_at
                )
                VALUES (
                    @customerId, 'Billing', @addressText, 1, 1,
                    @userId, GETDATE(), @userId, GETDATE()
                );
                
                -- Insert Shipping Address
                INSERT INTO businesspartners_address (
                    bp_id, address_type, address, is_default, is_active, 
                    created_by, created_at, updated_by, updated_at
                )
                VALUES (
                    @customerId, 'Shipping', @addressText, 1, 1,
                    @userId, GETDATE(), @userId, GETDATE()
                );
            END
            
       
            SET @formattedNumber = RIGHT(REPLICATE('0', @noOfCharacter) + CAST(@nextEnquiryNo AS VARCHAR(10)), @noOfCharacter);
            
            IF @isYear = 1
            BEGIN
                SET @enquiryNo = ISNULL(@prefix, '') + @seperator + CAST(YEAR(GETDATE()) AS VARCHAR(4)) + @seperator + @formattedNumber + ISNULL(@suffix, '');
            END
            ELSE
            BEGIN
                SET @enquiryNo = ISNULL(@prefix, '') + @seperator + @formattedNumber + ISNULL(@suffix, '');
            END
            
            SET @enquiryNo = REPLACE(REPLACE(@enquiryNo, '--', '-'), '//', '/');
            SET @enquiryNo = LTRIM(RTRIM(@enquiryNo));
            
           
            INSERT INTO sales_enquiry (
                customer_id, enquiry_no, status, enquiry_date, name, source, 
                tele_caller_id, type_of_call, forward, executive_id, budget, 
                next_followup_date, remarks, response, sales_exe_status, sr_visit, 
                value, order_no, model_no, reason_for_cancel, cold_before_price, 
                lost_compet_price, sales_type, currency_type, created_by, created_at, 
                updated_by, updated_at
            )
            SELECT 
                @customerId, @enquiryNo, 'Open',
                @convertedEnquiryDate, customer_name, source, 
                @teleCallerId, type_of_call, forward, @executiveId, budget, 
                @convertedFollowupDate, remarks, response, sales_exe_status, sr_visit, 
                value, order_no, model_no, reason_for_cancel, cold_before_price, 
                lost_compet_price, sales_type, currency_type, @userId, GETDATE(), 
                @userId, GETDATE()
            FROM @currentRow;
            
            SET @enquiryId = SCOPE_IDENTITY();
            
            -- Store inserted record
            INSERT INTO #InsertedEnquiries (enquiry_id, enquiry_no, customer_name)
            VALUES (@enquiryId, @enquiryNo, @custName);
            
            -- Update document numbering for enquiries
            UPDATE document_numbering 
            SET 
                last_no = @nextEnquiryNo,
                next_no = @nextEnquiryNo + 1,
                updated_by = @userId,
                updated_at = GETDATE()
            WHERE document_id = 35;
            
            SET @nextEnquiryNo = @nextEnquiryNo + 1;
            
            -- Handle product items
            DECLARE @productName NVARCHAR(255);
            SELECT @productName = product FROM @currentRow;
            
            IF @productName IS NOT NULL AND @productName != ''
            BEGIN
                SELECT TOP 1 @itemId = id 
                FROM items 
                WHERE name LIKE '%' + @productName + '%' OR name = @productName
                AND is_active = 1;
                
                IF @itemId IS NOT NULL
                BEGIN
                    DECLARE @itemNo NVARCHAR(100);
                    DECLARE @unitPrice DECIMAL(18,3);
                    
                    SELECT @itemNo = item_no, @unitPrice = unit_price
                    FROM items WHERE id = @itemId;
                    
                    INSERT INTO sales_enquiry_items (
                        enquiry_id, item_id, item_no, quantity, unit_price, remarks,
                        created_by, created_at, updated_by, updated_at
                    )
                    SELECT 
                        @enquiryId, @itemId, @itemNo, 1, @unitPrice, remarks,
                        @userId, GETDATE(), @userId, GETDATE()
                    FROM @currentRow;
                END
            END
            
            SET @rowNum = @rowNum + 1;
        END
        
        -- Return the inserted records
        SELECT 
            @successCount AS SuccessCount,
            @errorCount AS ErrorCount,
            @maxRows AS TotalRows,
            (SELECT * FROM #InsertedEnquiries FOR JSON PATH) AS InsertedRecords;
        
        IF @transactionCount = 0
            COMMIT TRANSACTION;
            
    END TRY
    BEGIN CATCH
        SET @errorMessage = ERROR_MESSAGE();
        
        IF @transactionCount = 0 AND XACT_STATE() <> 0
            ROLLBACK TRANSACTION;
        
        SELECT 
            0 AS SuccessCount,
            @maxRows AS ErrorCount,
            @maxRows AS TotalRows,
            @errorMessage AS ErrorMessage,
            NULL AS InsertedRecords;
            
        THROW;
    END CATCH
END


----------------------------31-03-2026-----------------------------------

ALTER TABLE batches_setup ALTER COLUMN batch NVARCHAR(100);


---------------SP-------------------

CREATE PROCEDURE sp_CreateStockOpening
    @posting_date DATE,
    @document_date DATE,
    @document_no NVARCHAR(50),
    @ref_no NVARCHAR(100) = NULL,
    @price_source NVARCHAR(50) = 'Item Cost',
    @remarks TEXT = NULL,
    @journal_remark TEXT = NULL,
    @ref_no1 NVARCHAR(100) = NULL,
    @ref_no2 NVARCHAR(100) = NULL,
    @created_by INT,
    @items_json NVARCHAR(MAX),
    @stock_opening_id INT OUTPUT,
    @journal_id INT OUTPUT
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @total_amount             DECIMAL(18,2) = 0;
    DECLARE @inventory_account_name   NVARCHAR(100) = 'Inventory Account';
    DECLARE @inventory_account_id_from_accounting INT;
    DECLARE @opening_balance_gl_account_id        INT;
    DECLARE @opening_balance_account_type_id      INT;
    DECLARE @opening_balance_type_id              INT;
    DECLARE @current_year INT = YEAR(GETDATE());

    BEGIN TRY
        BEGIN TRANSACTION;

        -- =============================================
        -- VALIDATE ACCOUNTS
        -- =============================================
        SELECT @inventory_account_id_from_accounting = id
        FROM accounting
        WHERE name = @inventory_account_name AND is_active = 1;

        IF @inventory_account_id_from_accounting IS NULL
            RAISERROR('Inventory Account not found in accounting table', 16, 1);

        SELECT
            @opening_balance_account_type_id = id,
            @opening_balance_type_id         = type_id
        FROM account_type
        WHERE LTRIM(RTRIM(account_type)) = 'Opening Balance Account';

        IF @opening_balance_account_type_id IS NULL
            RAISERROR('Opening Balance Account not found in account_type table', 16, 1);

        SELECT @opening_balance_gl_account_id = gl_account_id
        FROM gl_account_determination
        WHERE account_type_id = @opening_balance_account_type_id
          AND type_id         = @opening_balance_type_id
          AND year            = @current_year;

        IF @opening_balance_gl_account_id IS NULL
            RAISERROR('Opening Balance GL Account not found for current year', 16, 1);

        -- =============================================
        -- TEMP TABLE: PARSED + ENRICHED ITEMS
        -- =============================================
        CREATE TABLE #TempItems (
            row_num              INT IDENTITY(1,1),   -- used for safe join-back
            unique_id            NVARCHAR(100),
            item_code            NVARCHAR(50),
            item_name            NVARCHAR(500),
            item_description     NVARCHAR(500),
            warehouse_code       NVARCHAR(100),
            opening_balance      DECIMAL(18,3),
            unit_price           DECIMAL(18,3),
            total                DECIMAL(18,3),
            hsn                  NVARCHAR(50),
            brand                NVARCHAR(200),
            preferred_vendor     NVARCHAR(200),
            item_group_name      NVARCHAR(200),
            sub_group_1          NVARCHAR(200),
            sub_group_2          NVARCHAR(200),
            uom                  NVARCHAR(50),
            batch                NVARCHAR(100),
            item_id              INT,
            warehouse_id         INT,
            group_id             INT,
            inventory_account_id INT
        );

        -- =============================================
        -- TEMP TABLE: OUTPUT TARGET (inserted IDs only)
        -- =============================================
        CREATE TABLE #InsertedSOI (
            row_num              INT IDENTITY(1,1),   -- matches #TempItems row_num
            stock_opening_item_id INT
        );

        -- =============================================
        -- TEMP TABLE: FINAL ENRICHED STOCK ITEMS
        -- =============================================
        CREATE TABLE #TempStockItems (
            stock_opening_item_id INT,
            unique_id             NVARCHAR(100),
            item_id               INT,
            warehouse_id          INT,
            opening_balance       DECIMAL(18,3),
            unit_price            DECIMAL(18,3),
            total                 DECIMAL(18,3),
            batch                 NVARCHAR(100),
            inventory_account_id  INT
        );

        -- =============================================
        -- PARSE JSON
        -- =============================================
        INSERT INTO #TempItems (
            unique_id, item_code, item_name, item_description, warehouse_code,
            opening_balance, unit_price, total, hsn, brand, preferred_vendor,
            item_group_name, sub_group_1, sub_group_2, uom, batch
        )
        SELECT
            JSON_VALUE(value, '$.unique_id'),
            JSON_VALUE(value, '$.item_code'),
            JSON_VALUE(value, '$.item_name'),
            JSON_VALUE(value, '$.item_description'),
            JSON_VALUE(value, '$.warehouse_code'),
            CAST(JSON_VALUE(value, '$.opening_balance') AS DECIMAL(18,3)),
            CAST(JSON_VALUE(value, '$.unit_price')      AS DECIMAL(18,3)),
            CAST(JSON_VALUE(value, '$.total')           AS DECIMAL(18,3)),
            JSON_VALUE(value, '$.hsn'),
            JSON_VALUE(value, '$.brand'),
            JSON_VALUE(value, '$.preferred_vendor'),
            JSON_VALUE(value, '$.item_group'),
            JSON_VALUE(value, '$.sub_group_1'),
            JSON_VALUE(value, '$.sub_group_2'),
            JSON_VALUE(value, '$.uom'),
            JSON_VALUE(value, '$.batch')
        FROM OPENJSON(@items_json);

        -- Enrich: item_id
        UPDATE t SET t.item_id = i.id
        FROM #TempItems t
        INNER JOIN items i ON i.item_code = t.item_code OR i.name = t.item_name;

        -- Enrich: warehouse_id
        UPDATE t SET t.warehouse_id = w.id
        FROM #TempItems t
        INNER JOIN warehouses w
            ON w.warehouse_name LIKE '%' + t.warehouse_code + '%'
            OR w.warehouse_code = t.warehouse_code;

        -- Enrich: group_id
        UPDATE t SET t.group_id = i.item_group_id
        FROM #TempItems t
        INNER JOIN items i ON i.id = t.item_id;

        -- Enrich: inventory_account_id
        UPDATE t SET t.inventory_account_id = iga.ca_account_id
        FROM #TempItems t
        INNER JOIN item_groups_accounting iga
            ON iga.item_group_id = t.group_id
        WHERE iga.account_id = @inventory_account_id_from_accounting;

        -- Total amount
        SELECT @total_amount = ISNULL(SUM(total), 0)
        FROM #TempItems
        WHERE item_id IS NOT NULL;

        -- =============================================
        -- INSERT STOCK OPENING HEADER
        -- =============================================
        INSERT INTO stock_opening (
            document_no, posting_date, document_date, ref_no, price_source,
            remarks, journal_remark, created_by, created_at, is_active
        )
        VALUES (
            @document_no, @posting_date, @document_date, @ref_no, @price_source,
            @remarks, @journal_remark, @created_by, GETDATE(), 1
        );

        SET @stock_opening_id = SCOPE_IDENTITY();

        -- =============================================
        -- INSERT STOCK OPENING ITEMS
        -- Capture inserted IDs via OUTPUT into #InsertedSOI
        -- Row order matches #TempItems (filtered by item_id IS NOT NULL)
        -- =============================================
        INSERT INTO stock_opening_items (
            stock_opening_id, item_id, warehouse_id, opening_balance, unit_price,
            total, account_id, created_by, created_at
        )
        OUTPUT inserted.id INTO #InsertedSOI (stock_opening_item_id)
        SELECT
            @stock_opening_id,
            item_id,
            warehouse_id,
            opening_balance,
            unit_price,
            total,
            inventory_account_id,
            @created_by,
            GETDATE()
        FROM #TempItems
        WHERE item_id IS NOT NULL
        ORDER BY row_num;   -- guarantee stable insert order

        -- =============================================
        -- JOIN BACK by row_num to get fully enriched rows
        -- #InsertedSOI row_num 1..N matches #TempItems valid rows 1..N
        -- =============================================
        INSERT INTO #TempStockItems (
            stock_opening_item_id, unique_id, item_id, warehouse_id,
            opening_balance, unit_price, total, batch, inventory_account_id
        )
        SELECT
            soi.stock_opening_item_id,
            t.unique_id,
            t.item_id,
            t.warehouse_id,
            t.opening_balance,
            t.unit_price,
            t.total,
            t.batch,
            t.inventory_account_id
        FROM #InsertedSOI soi
        INNER JOIN (
            -- Re-number only the valid rows to align with #InsertedSOI
            SELECT
                ROW_NUMBER() OVER (ORDER BY row_num) AS rn,
                unique_id, item_id, warehouse_id,
                opening_balance, unit_price, total, batch, inventory_account_id
            FROM #TempItems
            WHERE item_id IS NOT NULL
        ) t ON t.rn = soi.row_num;

        -- =============================================
        -- INSERT BATCHES (1-to-1, no duplicates)
        -- =============================================
        INSERT INTO batches_setup (
            base_type, base_id, base_line_id, batch, qty,
            unit_cost, warehouse_id, is_active, created_by, created_at
        )
        SELECT
            'stock_opening',
            @stock_opening_id,
            t.stock_opening_item_id,
            t.batch,
            CAST(t.opening_balance AS INT),
            CAST(t.unit_price      AS INT),
            t.warehouse_id,
            1,
            @created_by,
            GETDATE()
        FROM #TempStockItems t
        WHERE t.batch IS NOT NULL
          AND t.batch != ''
          AND NOT EXISTS (
              SELECT 1 FROM batches_setup b
              WHERE b.base_type    = 'stock_opening'
                AND b.base_id      = @stock_opening_id
                AND b.base_line_id = t.stock_opening_item_id
                AND b.batch        = t.batch
          );

        -- =============================================
        -- CREATE JOURNAL ENTRY
        -- =============================================
        DECLARE @next_journal_no INT;
        SELECT @next_journal_no = ISNULL(MAX(journal_no), 0) + 1 FROM journal_entry;

        INSERT INTO journal_entry (
            journal_no, posting_date, document_date, remarks, origin, origin_no,
            ref1, total_amount, is_active, created_by, created_at
        )
        VALUES (
            @next_journal_no, @posting_date, @document_date,
            'Open Stock Balance', 'OB', @stock_opening_id,
            'Journal-Open Stock Balance - ' + @document_no,
            @total_amount, 1, @created_by, GETDATE()
        );

        SET @journal_id = SCOPE_IDENTITY();

        UPDATE stock_opening SET journal_id = @journal_id WHERE id = @stock_opening_id;

        -- Debit: grouped by inventory account
        INSERT INTO journal_entry_accounting (
            journal_id, gl_account_id, debit, credit, created_by, created_at
        )
        SELECT
            @journal_id,
            inventory_account_id,
            SUM(total),
            0,
            @created_by,
            GETDATE()
        FROM #TempStockItems
        WHERE item_id IS NOT NULL
          AND total > 0
          AND inventory_account_id IS NOT NULL
        GROUP BY inventory_account_id;

        -- Credit: single opening balance line
        INSERT INTO journal_entry_accounting (
            journal_id, gl_account_id, debit, credit, created_by, created_at
        )
        VALUES (
            @journal_id,
            @opening_balance_gl_account_id,
            0,
            @total_amount,
            @created_by,
            GETDATE()
        );

        -- =============================================
        -- INSERT INTO STOCKS
        -- =============================================
        INSERT INTO stocks (
            item_id, warehouse_id, document_date, posting_date, document_type,
            document_id, document_no, in_qty, stock_price, total_cost,
            created_by, created_at, stock_available
        )
        SELECT
            t.item_id,
            t.warehouse_id,
            @document_date,
            @posting_date,
            'open_stockbalance',
            @stock_opening_id,
            @document_no,
            t.opening_balance,
            t.unit_price,
            t.total,
            @created_by,
            GETDATE(),
            t.opening_balance
        FROM #TempItems t
        WHERE t.item_id IS NOT NULL
          AND t.opening_balance > 0;

        -- =============================================
        -- CLEANUP
        -- =============================================
        DROP TABLE #TempItems;
        DROP TABLE #InsertedSOI;
        DROP TABLE #TempStockItems;

        COMMIT TRANSACTION;

        SELECT
            @stock_opening_id AS stock_opening_id,
            @journal_id       AS journal_id,
            'success'         AS status,
            'Stock Opening created successfully' AS message;

    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;

        IF OBJECT_ID('tempdb..#TempItems')      IS NOT NULL DROP TABLE #TempItems;
        IF OBJECT_ID('tempdb..#InsertedSOI')    IS NOT NULL DROP TABLE #InsertedSOI;
        IF OBJECT_ID('tempdb..#TempStockItems') IS NOT NULL DROP TABLE #TempStockItems;

        SELECT
            'error'         AS status,
            ERROR_MESSAGE() AS message,
            ERROR_NUMBER()  AS error_number,
            ERROR_LINE()    AS error_line;
    END CATCH
END;


-----------------------01-04-2026---------------------------------------

CREATE INDEX IX_Stocks_ItemWarehouse ON Stocks(item_id, warehouse_id, id DESC);
CREATE INDEX IX_WarehouseAccounting ON warehouses_accounting(warehouse_id, account_id, id DESC);
CREATE INDEX IX_ItemGroupAccounting ON item_groups_accounting(item_group_id, account_id, id DESC);
CREATE INDEX IX_ItemLevelAccounting ON item_level_accounting(item_id, account_id, id DESC);
CREATE INDEX IX_ItemWarehouse_Default ON item_warehouse(item_id, is_default);



ALTER PROCEDURE [dbo].[GetItemDetails]
    @ItemListedId VARCHAR(MAX)
AS
BEGIN

SELECT  
       A.[id]
      ,A.[item_code]
      ,A.[item_no]
      ,A.[name]
      ,A.[foreign_name]
      ,A.[item_type_id]
      ,A.[item_group_id]
      ,A.[uom_group_id]
      ,A.[price_list_id]
      ,A.[unit_price_id]
      ,A.[manufacturer_id]
      ,A.[additional_identifier]
      ,A.[shipping_type_id]
      ,A.[manage_itemby_id]
      ,A.[item_listed]
      ,A.[is_active]
      ,A.[created_by]
      ,A.[created_at]
      ,A.[updated_by]
      ,A.[updated_at]
      ,A.[p_prefered_vendor_id]
      ,A.[p_catalog_no]

      ,CASE 
            WHEN (A.[p_uom_name] IS NOT NULL AND A.p_uom_name !='null')  
            THEN [p_uom_name]
            ELSE CAST(A.uom_group_id AS NVARCHAR(50))
       END as p_uom_name

      ,A.[p_items_per_unit]
      ,A.[p_packaging_uom_name]
      ,A.[p_quantity_per_pack]
      ,A.[p_customs_group_id]
      ,A.[p_tax_group_id]
      ,A.[p_length]
      ,A.[p_width]
      ,A.[p_height]
      ,A.[p_weight]
      ,A.[p_factor1]
      ,A.[p_factor2]
      ,A.[p_factor3]
      ,A.[p_factor4]
      ,A.[s_tax_group_id]

      ,CASE 
            WHEN (A.[s_uom_name] IS NOT NULL AND A.[s_uom_name] !='null')  
            THEN [s_uom_name]
            ELSE CAST(A.uom_group_id AS NVARCHAR(50))
       END as s_uom_name

      ,A.[s_item_per_unit]
      ,A.[s_packaging_uom_name]
      ,A.[s_quantity_per_pack]
      ,A.[s_width]
      ,A.[s_height]
      ,A.[s_volume]
      ,A.[s_weight]
      ,A.[s_factor1]
      ,A.[s_factor2]
      ,A.[s_factor3]
      ,A.[s_factor4]
      ,A.[i_gl_account_id]
      ,A.[i_uom_name]
      ,A.[i_weight]
      ,A.[i_valuation_method_id]
      ,A.[i_manage_warehouse]
      ,A.[i_purchasing_uom]
      ,A.[i_minimum]
      ,A.[i_maximum]
      ,A.[pl_planning_method_id]
      ,A.[pl_procurement_method_id]
      ,A.[pl_order_interval_id]
      ,A.[pl_order_multiple]
      ,A.[pl_minimum_order_qty]
      ,A.[pl_lead_time]
      ,A.[pl_tolerance_days]
      ,A.[pr_issue_method_id]
      ,A.[pr_bom_type]
      ,A.[pr_item_components_no]
      ,A.[pr_resource_components_no]
      ,A.[pr_route_stages_no]
      ,A.[pr_production_std_cost]
      ,A.[s_package_uom_name]
      ,A.[unit_price]
      ,A.[manage_method]
      ,A.[cost_center_id]
      ,A.[pr_rejection_norms]
      ,A.[product_image]
      ,A.[msdc]
      ,A.[f_assest_class]
      ,A.[f_assest_group]
      ,A.[f_depreciation_group]
      ,A.[f_inventory_no]
      ,A.[f_serial_no]
      ,A.[f_location_id]
      ,A.[f_technician]
      ,A.[f_employee]
      ,A.[f_capitalization_date]
      ,A.[f_department_id]
      ,A.[f_depreciation_area]
      ,A.[f_historical_apc]
      ,A.[f_acquisition_prod_cost]
      ,A.[f_net_book_val]
      ,A.[f_historical_nbv]
      ,A.[f_quantity]

    ,A.id AS item_id
    ,U.name AS uom_name
    ,W.id AS warehouse_id
    ,W.warehouse_name
    ,V.name AS prefered_vendor_name
    ,IG.name AS group_name
    ,IG.profit_percent

    ,SA.stock_available
    ,LC.item_cost

    -- Accounts
    ,CASE 
        WHEN A.i_gl_account_id = 1 THEN WA_INV.ca_account_id
        WHEN A.i_gl_account_id = 2 THEN IG_INV.ca_account_id
        WHEN A.i_gl_account_id = 3 THEN IL_INV.ca_account_id
     END AS inventory_account_id

    ,CASE 
        WHEN A.i_gl_account_id = 1 THEN WA_COGS.ca_account_id
        WHEN A.i_gl_account_id = 2 THEN IG_COGS.ca_account_id
        WHEN A.i_gl_account_id = 3 THEN IL_COGS.ca_account_id
     END AS costofgoods_account_id

    ,CASE 
        WHEN A.i_gl_account_id = 1 THEN WA_REV.ca_account_id
        WHEN A.i_gl_account_id = 2 THEN IG_REV.ca_account_id
        WHEN A.i_gl_account_id = 3 THEN IL_REV.ca_account_id
     END AS revenue_account_id

    ,CASE 
        WHEN A.i_gl_account_id = 1 THEN WA_EXP.ca_account_id
        WHEN A.i_gl_account_id = 2 THEN IG_EXP.ca_account_id
        WHEN A.i_gl_account_id = 3 THEN IL_EXP.ca_account_id
     END AS expense_account_id

FROM Items A

LEFT JOIN uom_groups U ON A.uom_group_id = U.id
LEFT JOIN businesspartners V ON A.p_prefered_vendor_id = V.id
LEFT JOIN item_warehouse IW ON IW.item_id = A.id AND IW.is_default = 1
LEFT JOIN warehouses W ON IW.warehouse_id = W.id
LEFT JOIN item_groups IG ON A.item_group_id = IG.id

-- Stock Available
OUTER APPLY (
    SELECT SUM(stock_available) AS stock_available
    FROM Stocks s
    WHERE s.id IN (
        SELECT MAX(id)
        FROM Stocks
        WHERE item_id = A.id
        GROUP BY warehouse_id
    )
) SA

-- Last Cost
OUTER APPLY (
    SELECT TOP 1 item_cost
    FROM Stocks
    WHERE item_id = A.id AND warehouse_id = W.id
    ORDER BY id DESC
) LC

-- Warehouse Accounts
OUTER APPLY (SELECT TOP 1 ca_account_id FROM warehouses_accounting WHERE account_id = 4 AND warehouse_id = IW.warehouse_id AND ca_account_id IS NOT NULL ORDER BY id DESC) WA_INV
OUTER APPLY (SELECT TOP 1 ca_account_id FROM warehouses_accounting WHERE account_id = 5 AND warehouse_id = IW.warehouse_id AND ca_account_id IS NOT NULL ORDER BY id DESC) WA_COGS
OUTER APPLY (SELECT TOP 1 ca_account_id FROM warehouses_accounting WHERE account_id = 3 AND warehouse_id = IW.warehouse_id AND ca_account_id IS NOT NULL ORDER BY id DESC) WA_REV
OUTER APPLY (SELECT TOP 1 ca_account_id FROM warehouses_accounting WHERE account_id = 1 AND warehouse_id = IW.warehouse_id AND ca_account_id IS NOT NULL ORDER BY id DESC) WA_EXP

-- Item Group Accounts
OUTER APPLY (SELECT TOP 1 ca_account_id FROM item_groups_accounting WHERE account_id = 4 AND item_group_id = A.item_group_id AND ca_account_id IS NOT NULL ORDER BY id DESC) IG_INV
OUTER APPLY (SELECT TOP 1 ca_account_id FROM item_groups_accounting WHERE account_id = 5 AND item_group_id = A.item_group_id AND ca_account_id IS NOT NULL ORDER BY id DESC) IG_COGS
OUTER APPLY (SELECT TOP 1 ca_account_id FROM item_groups_accounting WHERE account_id = 3 AND item_group_id = A.item_group_id AND ca_account_id IS NOT NULL ORDER BY id DESC) IG_REV
OUTER APPLY (SELECT TOP 1 ca_account_id FROM item_groups_accounting WHERE account_id = 1 AND item_group_id = A.item_group_id AND ca_account_id IS NOT NULL ORDER BY id DESC) IG_EXP

-- Item Level Accounts
OUTER APPLY (SELECT TOP 1 ca_account_id FROM item_level_accounting WHERE account_id = 4 AND item_id = A.id AND ca_account_id IS NOT NULL ORDER BY id DESC) IL_INV
OUTER APPLY (SELECT TOP 1 ca_account_id FROM item_level_accounting WHERE account_id = 5 AND item_id = A.id AND ca_account_id IS NOT NULL ORDER BY id DESC) IL_COGS
OUTER APPLY (SELECT TOP 1 ca_account_id FROM item_level_accounting WHERE account_id = 3 AND item_id = A.id AND ca_account_id IS NOT NULL ORDER BY id DESC) IL_REV
OUTER APPLY (SELECT TOP 1 ca_account_id FROM item_level_accounting WHERE account_id = 1 AND item_id = A.id AND ca_account_id IS NOT NULL ORDER BY id DESC) IL_EXP

WHERE 
    A.item_listed LIKE '%'+@ItemListedId+'%'
    AND A.is_active = 1;

END


-----------------------02-04-2026---------------------------------------

ALTER TABLE sales_quotation_items 
ADD mrp_unit_price FLOAT NULL,
    selling_price FLOAT NULL;

    	ALTER TABLE sales_orders_items 
ADD mrp_unit_price FLOAT NULL,
    selling_price FLOAT NULL;

    
	ALTER TABLE sales_delivery_items 
ADD mrp_unit_price FLOAT NULL,
    selling_price FLOAT NULL;

    	ALTER TABLE sales_returnrequest_items 
ADD mrp_unit_price FLOAT NULL,
    selling_price FLOAT NULL;


    ALTER TABLE sales_invoice_items 
ADD mrp_unit_price FLOAT NULL,
    selling_price FLOAT NULL;

    
	ALTER TABLE sales_creditmemo_items 
ADD mrp_unit_price FLOAT NULL,
    selling_price FLOAT NULL;

    



---------------------09-04-2026---------------------------------------

INSERT INTO menu_settings ( name, current_name, type, url, icon, parent_id, sort_order, created_at, updated_by, updated_at, category_id, is_approval, is_serial_no) 
VALUES (
   
    'Source', 
    'Source', 
    'item', 
    'masters/source', 
    'feather icon-list', 
    3,  
    null,  
     GETDATE(), 
    NULL, 
    NULL, 
    NULL, 
    0, 
    NULL
);




CREATE TABLE [source] (
    [id] INT IDENTITY(1,1) NOT NULL,
    [source_code] NVARCHAR(50) NOT NULL,
    [source] NVARCHAR(100) NOT NULL,
    [is_active] TINYINT DEFAULT 1,
    [created_by] INT NULL,
    [updated_by] INT NULL,
    [created_at] DATETIME DEFAULT GETDATE(),
    [updated_at] DATETIME NULL,

);


CREATE INDEX [idx_source_is_active] ON [source]([is_active]);
CREATE INDEX [idx_source_created_by] ON [source]([created_by]);
CREATE INDEX [idx_source_updated_by] ON [source]([updated_by]);
CREATE INDEX [idx_source_created_at] ON [source]([created_at]);



ALTER TABLE sales_enquiry
ADD 
    tele_caller_status NVARCHAR(255) NULL,
    executive_status NVARCHAR(255) NULL;



    ALTER TABLE sales_enquiry
ADD enquiry_detail NVARCHAR(100) NULL;



ALTER TABLE sales_enquiry
ADD enquiry_brand NVARCHAR(255) NULL;





ALTER TABLE employee
ADD emp_branch_id INT NULL;





--------------------------------------EMPLOYEE INSERT DATA-------------------------------

USE energy_db;
GO

INSERT INTO employee (
    first_name,
    last_name,
    position_id,
    department_id,
    emp_branch_id,
    is_active,
    created_by,
    created_at,
    status
) 
SELECT 
    first_name,
    last_name,
    (SELECT id FROM positions WHERE name = position_name) AS position_id,
    (SELECT id FROM departments WHERE name = department_name) AS department_id,
    (SELECT id FROM branch_details WHERE name = branch_name) AS emp_branch_id,
    1 AS is_active,
    1 AS created_by,
    GETDATE() AS created_at,
    1 AS status
FROM (
    VALUES 
    -- S.No 14
    ('Alfred', 'Kiran', 'Sr Sales Executive', 'Commercial Sales', 'Cbe Commercial'),
    -- S.No 16
    ('Manoj', NULL, 'Sales Executive', 'Commercial Sales', 'Cbe Commercial'),
    -- S.No 43
    ('John', NULL, 'Sales Executive', 'Showroom Sales', 'Cbe Commercial'),
    -- S.No 39
    ('Shivachandran', NULL, 'Sales Executive', 'Showroom Sales', 'Cbe Showroom'),
    -- S.No 40
    ('Prasanna', 'kumar', 'Sales Executive', 'Showroom Sales', 'Cbe Showroom'),
    -- S.No 41
    ('Vignesh', NULL, 'Sr Sales Executive', 'Showroom Sales', 'Cbe Showroom'),
    -- S.No 12
    ('Srinivasan', NULL, 'Sr.Com Field sales', 'Commercial Sales', 'Chennai Commercial'),
    -- S.No 13
    ('Vinoth', 'Kumar', 'Sr.Com Field sales', 'Commercial Sales', 'Chennai Commercial'),
    -- S.No 21
    ('Satheesh', NULL, 'Jr.Service Engineer', 'Service', 'Chennai Service'),
    -- S.No 22
    ('Hari', 'Krishnan K', 'Sr.Service Engineer-Head', 'Service', 'Chennai Service'),
    -- S.No 23
    ('Udhayakumar', NULL, 'Jr.Service Engineer', 'Service', 'Chennai Service'),
    -- S.No 24
    ('Krishnamoorthi', NULL, 'Service Engineer', 'Service', 'Chennai Service'),
    -- S.No 25
    ('Gowtham', NULL, 'Service Engineer', 'Service', 'Chennai Service'),
    -- S.No 37
    ('Ragavan', NULL, 'Sales Executive', 'Showroom Sales', 'Chennai Showroom'),
    -- S.No 38
    ('Nirmal', NULL, 'Sr. Showroom sales', 'Showroom Sales', 'Chennai Showroom'),
    -- S.No 26
    ('Purushothaman', 'M', 'Jr.Service Engineer', 'Service', 'Coimbatore Service'),
    -- S.No 27
    ('Praveen', NULL, 'Service Engineer', 'Service', 'Coimbatore Service'),
    -- S.No 28
    ('Mathan', 'kumar', 'Jr.Service Engineer', 'Service', 'Coimbatore Service'),
    -- S.No 29
    ('Velmurugan', NULL, 'Jr.Service Engineer', 'Service', 'Coimbatore Service'),
    -- S.No 30
    ('Gandhi', 'Krishnan', 'Sr.Service Engineer', 'Service', 'Coimbatore Service'),
    -- S.No 31
    ('Chelladurai', NULL, 'Service Engineer', 'Service', 'Coimbatore Service'),
    -- S.No 32
    ('Raghu', NULL, 'Service Engineer', 'Service', 'Coimbatore Service'),
    -- S.No 1
    ('Mathi', NULL, 'Partner', 'Management', 'Headoffice'),
    -- S.No 2
    ('Varun', NULL, 'Partner', 'Management', 'Headoffice'),
    -- S.No 3
    ('Sasitha', NULL, 'Sr Accounts Manager', 'Accounts', 'Headoffice'),
    -- S.No 4
    ('Venuka', 'Devi', 'Sr.Sales Coordinator', 'Admin/Coordinator', 'Headoffice'),
    -- S.No 5
    ('Yuvarani', NULL, 'Ass Accunts', 'Accounts', 'Headoffice'),
    -- S.No 6
    ('Praveen', 'Kumar', 'Ass Accunts', 'Accounts', 'Headoffice'),
    -- S.No 7
    ('Deveeswari', NULL, 'Ass Accunts', 'Accounts', 'Headoffice'),
    -- S.No 8
    ('Vadivukkarasi', NULL, 'Ass Accunts', 'Accounts', 'Headoffice'),
    -- S.No 9
    ('Priyadharshini', NULL, 'Bpo - Executive', 'BPO', 'Headoffice'),
    -- S.No 10
    ('Deepa', NULL, 'Bpo - Trainee', 'BPO', 'Headoffice'),
    -- S.No 11
    ('Madhumitha', NULL, 'Bpo - Trainee', 'BPO', 'Headoffice'),
    -- S.No 18
    ('Shyam', 'Prakash R', 'Customer care', 'Customer Care', 'Headoffice'),
    -- S.No 19
    ('Vaishnavi', 'Devi S', 'Ass.Customer care', 'Customer Care', 'Headoffice'),
    -- S.No 20
    ('Divyabharathi', 'D', 'Hr Executive', 'Human Resource', 'Headoffice'),
    -- S.No 33
    ('Bijurajan', NULL, 'Service Engineer', 'Service', 'Kerala Service'),
    -- S.No 34
    ('Chinnasamy', 'D', 'Service Engineer', 'Service', 'Madurai Service'),
    -- S.No 35
    ('Ajith', 'krishnan', 'Jr.Service Engineer', 'Service', 'Madurai Service'),
    -- S.No 42
    ('Prema', 'S', 'Sales Executive', 'Showroom Sales', 'Madurai Showroom'),
    -- S.No 15
    ('Vairamuthu', NULL, 'Sales Executive', 'Commercial Sales', 'Mdr Commercial'),
    -- S.No 45
    ('Satik', 'Basha', 'Warehouse - Incharge', 'Warehouse', 'Peedampalli'),
    -- S.No 46
    ('Aravind', NULL, 'Ass Warehouse incharge', 'Warehouse', 'Peedampalli'),
    -- S.No 47
    ('Rajeshkumar', 'T', 'Warehouse - Incharge', 'Warehouse', 'Peedampalli'),
    -- S.No 17
    ('Jagan', 'C', 'Sales Executive', 'Commercial Sales', 'Tcy Commercial'),
    -- S.No 36
    ('Pradeep', NULL, 'Sr.Service Engineer', 'Service', 'Trichy Service'),
    -- S.No 44
    ('B.Karthikeyan', NULL, 'Sr Sales Executive', 'Showroom Sales', 'Trichy Showroom')
) AS employees(first_name, last_name, position_name, department_name, branch_name);


	ALTER TABLE sales_enquiry
ADD tele_caller_remarks NVARCHAR(MAX) NULL;


ALTER TABLE sales_enquiry
ADD quote_value DECIMAL(18, 3) NULL,
    order_lost_value DECIMAL(18, 3) NULL;


    
ALTER TABLE sales_enquiry 
ADD executive_notification_sent BIT DEFAULT 0;

--------------17-04-2026-----------

ALTER TABLE sales_quotation 
ADD enquiry_id INT NULL,
    enquiry_no NVARCHAR(50) NULL;



    
CREATE TABLE city (
    id INT IDENTITY(1,1) PRIMARY KEY,
    code VARCHAR(50),
    name VARCHAR(100) NOT NULL,
    state_id INT NOT NULL,
    is_active TINYINT DEFAULT 1,
    created_by INT,
    created_at DATETIME DEFAULT GETDATE(),
    updated_by INT,
    updated_at DATETIME NULL,
    short_code VARCHAR(10),
    FOREIGN KEY (state_id) REFERENCES states(id)
);


ALTER TABLE businesspartners_address
ADD city_id NVARCHAR(50);


ALTER TABLE businesspartners_address
ALTER COLUMN city_id INT NULL;

-----------------18-04-2026--------------------

npm install node-cron moment

----


ALTER TABLE sales_enquiry
ADD 
    tele_caller_notification_sent BIT DEFAULT 0,
    tele_caller_notification_sent_at DATETIME NULL,
    executive_due_date_notification_sent BIT DEFAULT 0,
    executive_due_date_notification_sent_at DATETIME NULL,
    upcoming_reminder_sent BIT DEFAULT 0;


    ------------------------------------20-04-2026-------------------------

    
CREATE TABLE sales_order_attachments (
  id          INT IDENTITY(1,1) PRIMARY KEY,
  document_no VARCHAR(100)  NULL,
  document_id INT           NULL,       
  parent_id   INT           NOT NULL DEFAULT 0,
  document_type NVARCHAR(100) NOT NULL DEFAULT 'sales_order',
  filename    VARCHAR(255)  NOT NULL,
  filepath    VARCHAR(500)  NOT NULL,
  filetype    NVARCHAR(100) NULL,
  size        INT           NULL,
  created_by  INT           NULL,
  created_at  DATETIME      DEFAULT GETDATE(),
  updated_by  INT           NULL,
  updated_at  DATETIME      NULL
);


ALTER TABLE sales_orders 
ADD special_discount_percent FLOAT DEFAULT 0,
    special_discount FLOAT DEFAULT 0;


	ALTER TABLE sales_quotation 
ADD special_discount_percent FLOAT DEFAULT 0,
    special_discount FLOAT DEFAULT 0;




    update menu_settings set name = 'Sales Enquiry Reports' where id = 4173



-------------------27-04-2026--------------

INSERT INTO menu_settings (
    name,
    current_name,
    type,
    url,
    icon,
    parent_id,
    sort_order,
    created_at,
    is_approval,
    is_serial_no
)
VALUES (
    'Enquiry Product Code',             
    'Enquiry Product Code',              
    'item',            
    'masters/enquiry-product-code',
    'feather icon-list', 
    3,                      
    NULL,
    GETDATE(),
    0,
    NULL
);



		INSERT INTO menu_settings (
    name,
    current_name,
    type,
    url,
    icon,
    parent_id,
    sort_order,
    created_at,
    is_approval,
    is_serial_no
)
VALUES (
    'City',             
    'City',              
    'item',            
    'master/city',
    'feather icon-list', 
    3,                      
    NULL,
    GETDATE(),
    0,
    NULL
);

CREATE TABLE enquiry_product_code (
    id                   INT           IDENTITY(1,1) PRIMARY KEY,
    enquiry_product_code NVARCHAR(50)  NOT NULL,
    enquiry_product_name NVARCHAR(200) NOT NULL,
    is_active            TINYINT       DEFAULT 1,
    created_by           INT,
    created_at           DATETIME      DEFAULT GETDATE(),
    updated_by           INT,
    updated_at           DATETIME      NULL
);























--------------------------SALES ENQUIRY EXCEL UPLOAD----------------------

ALTER PROCEDURE [dbo].[sp_BulkUploadSalesEnquiry]
    @jsonData NVARCHAR(MAX),
    @userId INT
AS
BEGIN
    SET NOCOUNT ON;
    DECLARE @transactionCount INT = @@TRANCOUNT;
    DECLARE @errorMessage NVARCHAR(MAX);
    DECLARE @successCount INT = 0;
    DECLARE @errorCount INT = 0;
    DECLARE @customerId INT;
    DECLARE @enquiryId INT;
    DECLARE @itemId INT;
    DECLARE @groupId INT;
    DECLARE @customerCode NVARCHAR(50);
    DECLARE @nextNo INT;
    DECLARE @currentDate DATE = GETDATE();
    DECLARE @enquiryNo NVARCHAR(50);
    DECLARE @nextEnquiryNo INT;
    DECLARE @teleCallerId INT;
    DECLARE @executiveId INT;
    DECLARE @prefix NVARCHAR(50);
    DECLARE @suffix NVARCHAR(50);
    DECLARE @seperator NVARCHAR(10);
    DECLARE @noOfCharacter INT;
    DECLARE @isYear BIT;
    DECLARE @docYear INT;
    DECLARE @sampleFormat NVARCHAR(100);
    DECLARE @formattedNumber NVARCHAR(50);
   
    CREATE TABLE #InsertedEnquiries (
        enquiry_id INT,
        enquiry_no NVARCHAR(50),
        customer_name NVARCHAR(255)
    );

    BEGIN TRY
        IF @transactionCount = 0
            BEGIN TRANSACTION;
        ELSE
            SAVE TRANSACTION BulkUploadSavePoint;

        -- Get Sundry Debtors group
        SELECT TOP 1 @groupId = id 
        FROM groups 
        WHERE LOWER(name) LIKE '%sundry debtors%'
        AND is_active = 1;

        IF @groupId IS NULL
        BEGIN
            THROW 50001, 'Sundry Debtors group not found in groups table', 1;
        END

        -- Get document numbering
        SELECT 
            @nextEnquiryNo = next_no,
            @prefix = ISNULL(prefix, ''),
            @suffix = ISNULL(suffix, ''),
            @seperator = ISNULL(seperator, ''),
            @noOfCharacter = ISNULL(TRY_CAST(no_of_character AS INT), 4),
            @isYear = ISNULL(is_year, 0),
            @docYear = year,
            @sampleFormat = sample_format
        FROM document_numbering 
        WHERE document_id = 35;

        IF @nextEnquiryNo IS NULL
            SET @nextEnquiryNo = 1;

        -- Create temp table with all columns from Excel
        CREATE TABLE #TempEnquiryData (
            rowNum INT IDENTITY(1,1),
            sno NVARCHAR(50),
            enquiry_date NVARCHAR(50),
            source NVARCHAR(255),
            tele_caller NVARCHAR(255),
            customer_name NVARCHAR(255),
            contact_no NVARCHAR(255),
            area NVARCHAR(255),
            city NVARCHAR(255),
            state NVARCHAR(255),
            enquiry_status NVARCHAR(50),
            type_of_call NVARCHAR(50),
            product NVARCHAR(255),
            forward NVARCHAR(10),
            branch NVARCHAR(255),
            executive NVARCHAR(255),
            budget DECIMAL(18,3),
            next_followup_date NVARCHAR(50),
            remarks NVARCHAR(MAX),
            response NVARCHAR(10),
            sales_exe_status NVARCHAR(MAX),
            sr_visit NVARCHAR(255),
            value DECIMAL(18,3),
            order_no NVARCHAR(100),
            model_no NVARCHAR(255),
            reason_for_cancel NVARCHAR(MAX),
            cold_before_price NVARCHAR(MAX),
            lost_compet_price NVARCHAR(MAX),
            sales_type NVARCHAR(50),
            currency_type NVARCHAR(50)
        );

        -- Insert data from JSON
        INSERT INTO #TempEnquiryData (
            sno, enquiry_date, source, tele_caller, customer_name, contact_no, 
            area, city, state, enquiry_status, type_of_call, product, 
            forward, branch, executive, budget, next_followup_date,
            remarks, response, sales_exe_status, sr_visit, value, 
            order_no, model_no, reason_for_cancel, cold_before_price, 
            lost_compet_price, sales_type, currency_type
        )
        SELECT 
            sno, enquiry_date, source, tele_caller, customer_name, contact_no, 
            area, city, state, enquiry_status, type_of_call, product, 
            forward, branch, executive, budget, 
            next_followup_date,
            remarks, response, sales_exe_status, sr_visit, value, 
            order_no, model_no, reason_for_cancel, cold_before_price, 
            lost_compet_price, sales_type, currency_type
        FROM OPENJSON(@jsonData)
        WITH (
            sno NVARCHAR(50) '$.sno',
            enquiry_date NVARCHAR(50) '$.enquiry_date',
            source NVARCHAR(255) '$.source',
            tele_caller NVARCHAR(255) '$.tele_caller',
            customer_name NVARCHAR(255) '$.customer_name',
            contact_no NVARCHAR(255) '$.contact_no',
            area NVARCHAR(255) '$.area',
            city NVARCHAR(255) '$.city',
            state NVARCHAR(255) '$.state',
            enquiry_status NVARCHAR(50) '$.enquiry_status',
            type_of_call NVARCHAR(50) '$.type_of_call',
            product NVARCHAR(255) '$.product',
            forward NVARCHAR(10) '$.forward',
            branch NVARCHAR(255) '$.branch',
            executive NVARCHAR(255) '$.executive',
            budget DECIMAL(18,3) '$.budget',
            next_followup_date NVARCHAR(50) '$.next_followup_date',
            remarks NVARCHAR(MAX) '$.remarks',
            response NVARCHAR(10) '$.response',
            sales_exe_status NVARCHAR(MAX) '$.sales_exe_status',
            sr_visit NVARCHAR(255) '$.sr_visit',
            value DECIMAL(18,3) '$.value',
            order_no NVARCHAR(100) '$.order_no',
            model_no NVARCHAR(255) '$.model_no',
            reason_for_cancel NVARCHAR(MAX) '$.reason_for_cancel',
            cold_before_price NVARCHAR(MAX) '$.cold_before_price',
            lost_compet_price NVARCHAR(MAX) '$.lost_compet_price',
            sales_type NVARCHAR(50) '$.sales_type',
            currency_type NVARCHAR(50) '$.currency_type'
        );

        DECLARE @rowNum INT = 1;
        DECLARE @maxRows INT = (SELECT COUNT(*) FROM #TempEnquiryData);
        
        WHILE @rowNum <= @maxRows
        BEGIN
            BEGIN TRY
                -- Get current row data
                DECLARE @source NVARCHAR(255), @teleCallerName NVARCHAR(255), @custName NVARCHAR(255);
                DECLARE @mobileNo NVARCHAR(255), @areaName NVARCHAR(255), @cityName NVARCHAR(255);
                DECLARE @stateName NVARCHAR(255), @enquiryStatus NVARCHAR(50), @typeOfCall NVARCHAR(50);
                DECLARE @productName NVARCHAR(255), @forwardVal NVARCHAR(10), @branchName NVARCHAR(255);
                DECLARE @executiveName NVARCHAR(255), @budget DECIMAL(18,3), @rawFollowupDate NVARCHAR(50);
                DECLARE @remarksText NVARCHAR(MAX), @responseVal NVARCHAR(10), @salesExeStatus NVARCHAR(MAX);
                DECLARE @srVisitVal NVARCHAR(255), @valueVal DECIMAL(18,3), @orderNoVal NVARCHAR(100);
                DECLARE @modelNoVal NVARCHAR(255), @reasonForCancel NVARCHAR(MAX);
                DECLARE @coldBeforePrice NVARCHAR(MAX), @lostCompetPrice NVARCHAR(MAX);
                DECLARE @rawEnquiryDate NVARCHAR(50), @salesTypeVal NVARCHAR(50), @currencyTypeVal NVARCHAR(50);
                
                SELECT 
                    @source = source,
                    @teleCallerName = tele_caller,
                    @custName = LTRIM(RTRIM(customer_name)),
                    @mobileNo = contact_no,
                    @areaName = area,
                    @cityName = city,
                    @stateName = state,
                    @enquiryStatus = enquiry_status,
                    @typeOfCall = type_of_call,
                    @productName = product,
                    @forwardVal = forward,
                    @branchName = branch,
                    @executiveName = executive,
                    @budget = budget,
                    @rawFollowupDate = next_followup_date,
                    @remarksText = remarks,
                    @responseVal = response,
                    @salesExeStatus = sales_exe_status,
                    @srVisitVal = sr_visit,
                    @valueVal = value,
                    @orderNoVal = order_no,
                    @modelNoVal = model_no,
                    @reasonForCancel = reason_for_cancel,
                    @coldBeforePrice = cold_before_price,
                    @lostCompetPrice = lost_compet_price,
                    @rawEnquiryDate = enquiry_date,
                    @salesTypeVal = sales_type,
                    @currencyTypeVal = currency_type
                FROM #TempEnquiryData
                WHERE rowNum = @rowNum;

                -- Skip if customer name is null or empty
                IF @custName IS NULL OR @custName = ''
                BEGIN
                    SET @errorCount = @errorCount + 1;
                    SET @rowNum = @rowNum + 1;
                    CONTINUE;
                END

                -- Convert dates
                DECLARE @convertedEnquiryDate DATE = NULL;
                DECLARE @convertedFollowupDate DATE = NULL;

				DECLARE @enquiryDetailsId INT = NULL;

IF @productName IS NOT NULL AND @productName != ''
BEGIN
    SET @productName = LTRIM(RTRIM(@productName));
    
    SELECT TOP 1 @enquiryDetailsId = id 
    FROM enquiry_product_code 
    WHERE enquiry_product_name = @productName;
    
    -- If not found, keep as NULL (don't insert new record)
    IF @enquiryDetailsId IS NULL
    BEGIN
        SET @enquiryDetailsId = NULL;
    END
END
                
                -- Convert enquiry date (dd.mm.yyyy format)
                IF @rawEnquiryDate IS NOT NULL AND @rawEnquiryDate != ''
                BEGIN
                    IF CHARINDEX('.', @rawEnquiryDate) > 0
                    BEGIN
                        DECLARE @enqDay INT, @enqMonth INT, @enqYear INT;
                        SET @enqDay = TRY_CAST(PARSENAME(REPLACE(@rawEnquiryDate, '.', '.'), 3) AS INT);
                        SET @enqMonth = TRY_CAST(PARSENAME(REPLACE(@rawEnquiryDate, '.', '.'), 2) AS INT);
                        SET @enqYear = TRY_CAST(PARSENAME(REPLACE(@rawEnquiryDate, '.', '.'), 1) AS INT);
                        
                        IF @enqYear BETWEEN 0 AND 99 
                            SET @enqYear = @enqYear + 2000;
                        
                        IF @enqYear IS NOT NULL AND @enqMonth IS NOT NULL AND @enqDay IS NOT NULL
                        BEGIN
                            SET @convertedEnquiryDate = DATEFROMPARTS(@enqYear, @enqMonth, @enqDay);
                        END
                    END
                    ELSE
                    BEGIN
                        SET @convertedEnquiryDate = TRY_CAST(@rawEnquiryDate AS DATE);
                    END
                END
                
                -- If enquiry date is still NULL, use current date
                IF @convertedEnquiryDate IS NULL
                    SET @convertedEnquiryDate = GETDATE();
                
                -- Convert followup date
                IF @rawFollowupDate IS NOT NULL AND @rawFollowupDate != ''
                BEGIN
                    IF CHARINDEX('.', @rawFollowupDate) > 0
                    BEGIN
                        DECLARE @folDay INT, @folMonth INT, @folYear INT;
                        SET @folDay = TRY_CAST(PARSENAME(REPLACE(@rawFollowupDate, '.', '.'), 3) AS INT);
                        SET @folMonth = TRY_CAST(PARSENAME(REPLACE(@rawFollowupDate, '.', '.'), 2) AS INT);
                        SET @folYear = TRY_CAST(PARSENAME(REPLACE(@rawFollowupDate, '.', '.'), 1) AS INT);
                        
                        IF @folYear BETWEEN 0 AND 99 
                            SET @folYear = @folYear + 2000;
                        
                        IF @folYear IS NOT NULL AND @folMonth IS NOT NULL AND @folDay IS NOT NULL
                        BEGIN
                            SET @convertedFollowupDate = DATEFROMPARTS(@folYear, @folMonth, @folDay);
                        END
                    END
                    ELSE
                    BEGIN
                        SET @convertedFollowupDate = TRY_CAST(@rawFollowupDate AS DATE);
                    END
                END

                -- Get tele_caller_id
                SET @teleCallerId = NULL;
                IF @teleCallerName IS NOT NULL AND @teleCallerName != ''
                BEGIN
                    SELECT TOP 1 @teleCallerId = id 
                    FROM employee
                    WHERE (first_name + ' ' + last_name = @teleCallerName 
                        OR first_name = @teleCallerName
                        OR first_name LIKE '%' + @teleCallerName + '%')
                    AND is_active = 1;
                END

                -- Get executive_id
                SET @executiveId = NULL;
                IF @executiveName IS NOT NULL AND @executiveName != ''
                BEGIN
                    SELECT TOP 1 @executiveId = id 
                    FROM employee
                    WHERE (first_name + ' ' + last_name = @executiveName 
                        OR first_name = @executiveName)
                    AND is_active = 1;
                END

                -- Clean mobile number
           DECLARE @cleanMobile NVARCHAR(255);
SET @cleanMobile = @mobileNo;
IF CHARINDEX('/', @cleanMobile) > 0
    SET @cleanMobile = LEFT(@cleanMobile, CHARINDEX('/', @cleanMobile) - 1);
IF CHARINDEX('(', @cleanMobile) > 0
    SET @cleanMobile = LEFT(@cleanMobile, CHARINDEX('(', @cleanMobile) - 1);
IF CHARINDEX(')', @cleanMobile) > 0
    SET @cleanMobile = LEFT(@cleanMobile, CHARINDEX(')', @cleanMobile) - 1);

SET @cleanMobile = LTRIM(RTRIM(REPLACE(REPLACE(@cleanMobile, ' ', ''), CHAR(13), '')));

-- Check if customer exists ONLY by mobile number
SET @customerId = NULL;

IF @cleanMobile IS NOT NULL AND @cleanMobile != ''
BEGIN
    SELECT @customerId = id 
    FROM businesspartners 
    WHERE mobile = @cleanMobile;
END

-- If no customer found by mobile, create new customer
IF @customerId IS NULL
BEGIN
    -- Get next customer code
    SELECT @nextNo = next_no 
    FROM document_numbering 
    WHERE partner_type = 'Customer' AND is_active = 1;
    
    IF @nextNo IS NULL
        SET @nextNo = 1;
    
    SET @customerCode = 'C' + CAST(@nextNo AS NVARCHAR(50));
    
    -- Insert new customer
    INSERT INTO businesspartners (
        code, code1, name, mobile, group_id, partner_type, is_active, 
        created_by, created_at, updated_by, updated_at
    )
    VALUES (
        @customerCode, 'Customer', @custName, 
        CASE WHEN @cleanMobile != '' THEN @cleanMobile ELSE NULL END, 
        @groupId, 'Customer', 1,
        @userId, GETDATE(), @userId, GETDATE()
    );
    
    SET @customerId = SCOPE_IDENTITY();
    
    -- Update document numbering
    UPDATE document_numbering 
    SET 
        last_no = @nextNo,
        next_no = @nextNo + 1,
        updated_by = @userId,
        updated_at = GETDATE()
    WHERE partner_type = 'Customer' AND is_active = 1;
    
    -- Create address
    DECLARE @addressText NVARCHAR(MAX);
    SET @addressText = CONCAT(
        ISNULL(@areaName, ''), 
        CASE WHEN @areaName IS NOT NULL AND @cityName IS NOT NULL THEN ', ' ELSE '' END,
        ISNULL(@cityName, ''), 
        CASE WHEN (@areaName IS NOT NULL OR @cityName IS NOT NULL) AND @stateName IS NOT NULL THEN ', ' ELSE '' END,
        ISNULL(@stateName, '')
    );
    
    IF @addressText != ''
    BEGIN
        INSERT INTO businesspartners_address (
            bp_id, address_type, address, is_default, is_active, 
            created_by, created_at, updated_by, updated_at
        )
        VALUES 
        (@customerId, 'Billing', @addressText, 1, 1, @userId, GETDATE(), @userId, GETDATE()),
        (@customerId, 'Shipping', @addressText, 1, 1, @userId, GETDATE(), @userId, GETDATE());
    END
END
                
                -- Generate enquiry number
                SET @formattedNumber = RIGHT(REPLICATE('0', @noOfCharacter) + CAST(@nextEnquiryNo AS VARCHAR(10)), @noOfCharacter);
                
                IF @isYear = 1
                BEGIN
                    SET @enquiryNo = CASE 
                        WHEN @prefix != '' THEN @prefix + @seperator ELSE '' END 
                        + CAST(YEAR(@convertedEnquiryDate) AS VARCHAR(4)) 
                        + CASE WHEN @seperator != '' THEN @seperator ELSE '' END 
                        + @formattedNumber 
                        + CASE WHEN @suffix != '' THEN @seperator + @suffix ELSE '' END;
                END
                ELSE
                BEGIN
                    SET @enquiryNo = CASE 
                        WHEN @prefix != '' THEN @prefix + @seperator ELSE '' END 
                        + @formattedNumber 
                        + CASE WHEN @suffix != '' THEN @seperator + @suffix ELSE '' END;
                END
                
                SET @enquiryNo = REPLACE(REPLACE(@enquiryNo, '--', '-'), '//', '/');
                SET @enquiryNo = LTRIM(RTRIM(@enquiryNo));
                
                -- Insert enquiry with corrected field mappings
                -- status from Excel goes to tele_caller_status (not to status field)
                -- status field is hardcoded to 'Open'
                -- narration = sales_exe_status
                -- tele_caller_remarks = remarks
            INSERT INTO sales_enquiry (
    customer_id, enquiry_no, status, enquiry_date, name, source, 
    tele_caller_id, type_of_call, forward, executive_id, budget, 
    next_followup_date, remarks, tele_caller_remarks, tele_caller_status,
    response, narration, sales_exe_status, sr_visit, 
    value, order_no, model_no, reason_for_cancel, cold_before_price, 
    lost_compet_price, sales_type, currency_type, enquiry_details_id, created_by, created_at, 
    updated_by, updated_at
)
VALUES (
    @customerId, @enquiryNo, 'Open', 
    @convertedEnquiryDate, @custName, 
    (SELECT TOP 1 source_code FROM source WHERE source = @source),
    @teleCallerId, @typeOfCall, @forwardVal, @executiveId, @budget, 
    @convertedFollowupDate, 
    NULL, -- remarks
    @remarksText, -- tele_caller_remarks
    @enquiryStatus, -- tele_caller_status
    @responseVal, 
    @salesExeStatus, -- narration
    'Warm', -- sales_exe_status
    @srVisitVal, 
    @valueVal, @orderNoVal, @modelNoVal, @reasonForCancel, @coldBeforePrice, 
    @lostCompetPrice, 
    'sales', -- sales_type
    @currencyTypeVal, 
    @enquiryDetailsId, -- enquiry_details_id from enquiry_product_code (NULL if not found)
    @userId, GETDATE(), 
    @userId, GETDATE()
);

                
                SET @enquiryId = SCOPE_IDENTITY();
                
                -- Store inserted record
                INSERT INTO #InsertedEnquiries (enquiry_id, enquiry_no, customer_name)
                VALUES (@enquiryId, @enquiryNo, @custName);
                
                -- Update document numbering
                UPDATE document_numbering 
                SET 
                    last_no = @nextEnquiryNo,
                    next_no = @nextEnquiryNo + 1,
                    updated_by = @userId,
                    updated_at = GETDATE()
                WHERE document_id = 35;
                
                SET @nextEnquiryNo = @nextEnquiryNo + 1;
                SET @successCount = @successCount + 1;
                
                -- Handle product items
                IF @productName IS NOT NULL AND @productName != '' AND @productName != 'Gym Setup' AND @productName != 'Gym Set up'
                BEGIN
                    SELECT TOP 1 @itemId = id 
                    FROM items 
                    WHERE name LIKE '%' + @productName + '%' OR name = @productName;
                    
                    IF @itemId IS NOT NULL
                    BEGIN
                        DECLARE @itemNo NVARCHAR(100);
                        DECLARE @unitPrice DECIMAL(18,3);
                        
                        SELECT @itemNo = item_no, @unitPrice = unit_price
                        FROM items WHERE id = @itemId;
                        
                        INSERT INTO sales_enquiry_items (
                            enquiry_id, item_id, item_no, quantity, unit_price, remarks,
                            created_by, created_at, updated_by, updated_at
                        )
                        VALUES (
                            @enquiryId, @itemId, @itemNo, 1, 
                            ISNULL(@unitPrice, 0), @remarksText,
                            @userId, GETDATE(), @userId, GETDATE()
                        );
                    END
                END
                
            END TRY
            BEGIN CATCH
                SET @errorCount = @errorCount + 1;
                PRINT 'Error processing row ' + CAST(@rowNum AS VARCHAR) + ': ' + ERROR_MESSAGE();
            END CATCH
            
            SET @rowNum = @rowNum + 1;
        END
        
        -- Return results
        SELECT 
            @successCount AS SuccessCount,
            @errorCount AS ErrorCount,
            @maxRows AS TotalRows,
            NULL AS ErrorMessage,
            (SELECT * FROM #InsertedEnquiries FOR JSON PATH) AS InsertedRecords;
        
        IF @transactionCount = 0
            COMMIT TRANSACTION;
            
    END TRY
    BEGIN CATCH
        SET @errorMessage = ERROR_MESSAGE();
        
        IF @transactionCount = 0 AND XACT_STATE() <> 0
            ROLLBACK TRANSACTION;
        
        SELECT 
            0 AS SuccessCount,
            @maxRows AS ErrorCount,
            @maxRows AS TotalRows,
            @errorMessage AS ErrorMessage,
            NULL AS InsertedRecords;
    END CATCH
    
    DROP TABLE #TempEnquiryData;
    DROP TABLE #InsertedEnquiries;
END
GO




CREATE FUNCTION dbo.fn_ConvertExcelDate(@dateString NVARCHAR(50))
RETURNS DATE
AS
BEGIN
    DECLARE @result DATE = NULL;
    DECLARE @day INT, @month INT, @year INT;
    DECLARE @dotPos INT;
    DECLARE @tempDate NVARCHAR(50);
    
    IF @dateString IS NULL OR @dateString = ''
        RETURN NULL;
    
    SET @dateString = LTRIM(RTRIM(@dateString));
    
    -- Handle dd.mm.yyyy format (your Excel format)
    IF CHARINDEX('.', @dateString) > 0
    BEGIN
        SET @dotPos = CHARINDEX('.', @dateString);
        SET @day = TRY_CAST(LEFT(@dateString, @dotPos - 1) AS INT);
        SET @tempDate = SUBSTRING(@dateString, @dotPos + 1, LEN(@dateString));
        
        SET @dotPos = CHARINDEX('.', @tempDate);
        IF @dotPos > 0
        BEGIN
            SET @month = TRY_CAST(LEFT(@tempDate, @dotPos - 1) AS INT);
            SET @year = TRY_CAST(SUBSTRING(@tempDate, @dotPos + 1, LEN(@tempDate)) AS INT);
            
            IF @year IS NOT NULL AND @month IS NOT NULL AND @day IS NOT NULL
            BEGIN
                IF @year BETWEEN 0 AND 99 
                    SET @year = @year + 2000;
                
                -- Direct date construction without TRY-CATCH
                IF @year BETWEEN 1900 AND 9999 
                   AND @month BETWEEN 1 AND 12 
                   AND @day BETWEEN 1 AND 31
                BEGIN
                    SET @result = DATEFROMPARTS(@year, @month, @day);
                END
            END
        END
    END
    -- Handle yyyy-mm-dd format
    ELSE IF CHARINDEX('-', @dateString) > 0
        SET @result = TRY_CAST(@dateString AS DATE);
    -- Handle mm/dd/yyyy format
    ELSE IF CHARINDEX('/', @dateString) > 0
        SET @result = TRY_CAST(@dateString AS DATE);
    
    RETURN @result;
END
GO


-----theme settings table---

SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE TABLE [dbo].[theme_settings](
	[id] [int] IDENTITY(1,1) NOT NULL,
	[name] [nvarchar](max) NULL,
	[default_value] [nvarchar](max) NULL,
	[current_value] [nvarchar](max) NULL,
	[created_at] [datetime2](7) NOT NULL,
	[updated_by] [int] NULL,
	[updated_at] [datetime2](7) NULL,
 CONSTRAINT [PK_theme_settings] PRIMARY KEY CLUSTERED 
(
	[id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO


ALTER TABLE theme_settings
ADD created_by INT NULL;


   ALTER TABLE sales_orders
    ADD customer_order_no NVARCHAR(100) NULL;


    	    ALTER TABLE sales_delivery
    ADD customer_order_no NVARCHAR(100) NULL;


    -------------updated bp with contact----------

    USE [energy_db]
GO
/****** Object:  StoredProcedure [dbo].[GetBusinessPartnersWithContactPersons]    Script Date: 5/13/2026 6:41:19 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
ALTER PROCEDURE [dbo].[GetBusinessPartnersWithContactPersons]
    @partner_type NVARCHAR(50) = NULL
AS
BEGIN
    SET NOCOUNT ON;

    BEGIN TRY
        IF @partner_type IS NULL OR @partner_type = 'All'
        BEGIN
            SELECT 
                bp.*,
                JSON_QUERY((SELECT 
                    cp.*,
                    CONCAT(cp.first_name, ' ', cp.last_name) AS name
                 FROM bp_contact_person cp
                 WHERE cp.bp_id = bp.id
                 FOR JSON PATH
                )) AS contact_persons_json,
                JSON_QUERY((SELECT 
                    bpa.id,
                    bpa.address_type,
                    bpa.address,
                    bpa.is_default,
                    bpa.is_active,
                    bpa.zip_code,
                    JSON_QUERY((
                        SELECT 
                            c.id,
                            c.code,
                            c.name AS name,
                            c.short_code,
                            c.is_active
                        FROM city c
                        WHERE c.id = bpa.city_id
                        FOR JSON PATH, WITHOUT_ARRAY_WRAPPER
                    )) AS city,
                    JSON_QUERY((
                        SELECT 
                            s.id,
                            s.code,
                            s.name AS name,
                            s.short_code,
                            s.is_active,
                            s.country_id
                        FROM states s
                        WHERE s.id = bpa.state_id
                        FOR JSON PATH, WITHOUT_ARRAY_WRAPPER
                    )) AS state,
                    JSON_QUERY((
                        SELECT 
                            cnt.id,
                            cnt.name AS name,
                            cnt.is_active
                        FROM country cnt
                        WHERE cnt.id = bpa.country_id
                        FOR JSON PATH, WITHOUT_ARRAY_WRAPPER
                    )) AS country
                 FROM businesspartners_address bpa
                 WHERE bpa.bp_id = bp.id
                 FOR JSON PATH
                )) AS addresses_json
            FROM businesspartners bp;
        END
        ELSE IF @partner_type = 'supplier_vendor'
        BEGIN
            SELECT 
                bp.*,
                JSON_QUERY((SELECT 
                    cp.*,
                    CONCAT(cp.first_name, ' ', cp.last_name) AS name
                 FROM bp_contact_person cp
                 WHERE cp.bp_id = bp.id
                 FOR JSON PATH
                )) AS contact_persons_json,
                JSON_QUERY((SELECT 
                    bpa.id,
                    bpa.address_type,
                    bpa.address,
                    bpa.is_default,
                    bpa.is_active,
                    bpa.zip_code,
                    JSON_QUERY((
                        SELECT 
                            c.id,
                            c.code,
                            c.name AS name,
                            c.short_code,
                            c.is_active
                        FROM city c
                        WHERE c.id = bpa.city_id
                        FOR JSON PATH, WITHOUT_ARRAY_WRAPPER
                    )) AS city,
                    JSON_QUERY((
                        SELECT 
                            s.id,
                            s.code,
                            s.name AS name,
                            s.short_code,
                            s.is_active,
                            s.country_id
                        FROM states s
                        WHERE s.id = bpa.state_id
                        FOR JSON PATH, WITHOUT_ARRAY_WRAPPER
                    )) AS state,
                    JSON_QUERY((
                        SELECT 
                            cnt.id,
                            cnt.name AS name,
                            cnt.is_active
                        FROM country cnt
                        WHERE cnt.id = bpa.country_id
                        FOR JSON PATH, WITHOUT_ARRAY_WRAPPER
                    )) AS country
                 FROM businesspartners_address bpa
                 WHERE bpa.bp_id = bp.id
                 FOR JSON PATH
                )) AS addresses_json
            FROM businesspartners bp
            WHERE bp.partner_type IN ('Supplier', 'Vendor');
        END
        ELSE
        BEGIN
            SELECT 
                bp.*,
                JSON_QUERY((SELECT 
                    cp.*,
                    CONCAT(cp.first_name, ' ', cp.last_name) AS name
                 FROM bp_contact_person cp
                 WHERE cp.bp_id = bp.id
                 FOR JSON PATH
                )) AS contact_persons_json,
                JSON_QUERY((SELECT 
                    bpa.id,
                    bpa.address_type,
                    bpa.address,
                    bpa.is_default,
                    bpa.is_active,
                    bpa.zip_code,
                    JSON_QUERY((
                        SELECT 
                            c.id,
                            c.code,
                            c.name AS name,
                            c.short_code,
                            c.is_active
                        FROM city c
                        WHERE c.id = bpa.city_id
                        FOR JSON PATH, WITHOUT_ARRAY_WRAPPER
                    )) AS city,
                    JSON_QUERY((
                        SELECT 
                            s.id,
                            s.code,
                            s.name AS name,
                            s.short_code,
                            s.is_active,
                            s.country_id
                        FROM states s
                        WHERE s.id = bpa.state_id
                        FOR JSON PATH, WITHOUT_ARRAY_WRAPPER
                    )) AS state,
                    JSON_QUERY((
                        SELECT 
                            cnt.id,
                            cnt.name AS name,
                            cnt.is_active
                        FROM country cnt
                        WHERE cnt.id = bpa.country_id
                        FOR JSON PATH, WITHOUT_ARRAY_WRAPPER
                    )) AS country
                 FROM businesspartners_address bpa
                 WHERE bpa.bp_id = bp.id
                 FOR JSON PATH
                )) AS addresses_json
            FROM businesspartners bp
            WHERE bp.partner_type = @partner_type;
        END
    END TRY
    BEGIN CATCH
        DECLARE @ErrorMessage NVARCHAR(4000) = ERROR_MESSAGE();
        DECLARE @ErrorSeverity INT = ERROR_SEVERITY();
        DECLARE @ErrorState INT = ERROR_STATE();
        
        RAISERROR (@ErrorMessage, @ErrorSeverity, @ErrorState);
    END CATCH
END


-------------------------------------ITEM GET WAREHOUSE WISE STOCK ADDED----------------


USE [energy_db]
GO
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO

ALTER PROCEDURE [dbo].[GetItemDetails]
    @ItemListedId VARCHAR(MAX)
AS
BEGIN
    SET NOCOUNT ON;

    -- =========================================================
    -- TEMP TABLE 1: Active item IDs matching the filter
    -- Pre-filters once to avoid repeating WHERE on every join
    -- =========================================================
    SELECT A.id AS item_id
    INTO #FilteredItems
    FROM Items AS A
    WHERE (@ItemListedId IS NULL OR A.item_listed LIKE '%' + @ItemListedId + '%')
      AND A.is_active = 1;

    CREATE INDEX IX_FilteredItems_ItemId ON #FilteredItems(item_id);

    -- =========================================================
    -- TEMP TABLE 2: Price lists (existing logic, unchanged)
    -- Scoped to filtered items only for performance
    -- =========================================================
    SELECT 
        Q.item_id,
        MAX(CASE WHEN P.name = 'MRP'            THEN Q.price END) AS mrp_unit_price,
        MAX(CASE WHEN P.name = 'SELLING PRICE'  THEN Q.price END) AS selling_unit_price,
        MAX(CASE WHEN P.name = 'APPROVAL PRICE' THEN Q.price END) AS approval_price,
        MAX(CASE WHEN P.name = 'DEALER PRICE'   THEN Q.price END) AS dealer_price
    INTO #PriceListTemp
    FROM price_list P
    INNER JOIN price_list_items Q ON P.id = Q.price_list_id
    INNER JOIN #FilteredItems FI  ON Q.item_id = FI.item_id
    WHERE P.name IN ('MRP', 'SELLING PRICE', 'APPROVAL PRICE', 'DEALER PRICE')
    GROUP BY Q.item_id;

    CREATE INDEX IX_PriceListTemp_ItemId ON #PriceListTemp(item_id);

    -- =========================================================
    -- TEMP TABLE 3: Latest stock snapshot per (item_id, warehouse_id)
    -- ROW_NUMBER picks the most recent Stocks row per warehouse.
    -- Replaces the two correlated subqueries in the original SP
    -- (stock_available and item_cost) — major performance gain.
    -- =========================================================
    SELECT
        item_id,
        warehouse_id,
        stock_available,
        item_cost
    INTO #LatestStock
    FROM (
        SELECT
            s.item_id,
            s.warehouse_id,
            s.stock_available,
            s.item_cost,
            ROW_NUMBER() OVER (PARTITION BY s.item_id, s.warehouse_id ORDER BY s.id DESC) AS rn
        FROM Stocks s
        INNER JOIN #FilteredItems FI ON s.item_id = FI.item_id
    ) ranked
    WHERE rn = 1;

    CREATE INDEX IX_LatestStock ON #LatestStock(item_id, warehouse_id);

    -- =========================================================
    -- TEMP TABLE 4: Total stock per item
    -- Sums stock_available across all warehouses per item
    -- =========================================================
    SELECT
        item_id,
        SUM(stock_available) AS total_stock_available
    INTO #TotalStock
    FROM #LatestStock
    GROUP BY item_id;

    CREATE INDEX IX_TotalStock_ItemId ON #TotalStock(item_id);

    -- =========================================================
    -- TEMP TABLE 5: Warehouse-wise stock
    -- Drives from item_warehouse (all assigned warehouses),
    -- LEFT JOINs latest stock, filters to stock_available > 0.
    -- Covers warehouse 1,2,3,4,5,6...N — no hardcoding needed.
    -- =========================================================
   SELECT
    IW.item_id,
    IW.warehouse_id,
    W.warehouse_name,
    IW.is_default,
    ISNULL(LS.stock_available, 0) AS stock_available,
    LS.item_cost
INTO #WarehouseStock
FROM item_warehouse IW
INNER JOIN #FilteredItems FI ON IW.item_id = FI.item_id
INNER JOIN warehouses     W  ON IW.warehouse_id = W.id
LEFT JOIN  #LatestStock   LS ON LS.item_id = IW.item_id
                            AND LS.warehouse_id = IW.warehouse_id
WHERE ISNULL(LS.stock_available, 0) > 0

UNION

-- Fallback: items that have stock in Stocks table
-- but are NOT registered in item_warehouse
SELECT
    LS.item_id,
    LS.warehouse_id,
    W.warehouse_name,
    0 AS is_default,         -- no item_warehouse row, so not a default warehouse
    LS.stock_available,
    LS.item_cost
FROM #LatestStock LS
INNER JOIN #FilteredItems FI ON LS.item_id = FI.item_id
INNER JOIN warehouses     W  ON LS.warehouse_id = W.id
WHERE LS.stock_available > 0
  AND NOT EXISTS (
      SELECT 1
      FROM item_warehouse IW2
      WHERE IW2.item_id = LS.item_id
        AND IW2.warehouse_id = LS.warehouse_id
  );

CREATE INDEX IX_WarehouseStock ON #WarehouseStock(item_id, warehouse_id);
    -- =========================================================
    -- RESULT SET 1: Main item details (existing logic, unchanged)
    -- stock_available → from #TotalStock  (replaces correlated subquery)
    -- item_cost       → from #LatestStock (replaces correlated subquery)
    -- =========================================================
    SELECT  
        A.[id], A.[item_code], A.[item_no], A.[name], A.[foreign_name],
        A.[item_type_id], A.[item_group_id], A.[uom_group_id], A.[price_list_id],
        A.[unit_price_id], A.[manufacturer_id], A.[additional_identifier],
        A.[shipping_type_id], A.[manage_itemby_id], A.[item_listed], A.[is_active],
        A.[created_by], A.[created_at], A.[updated_by], A.[updated_at],
        A.[p_prefered_vendor_id], A.[p_catalog_no],
        CASE 
            WHEN (A.[p_uom_name] IS NOT NULL AND A.p_uom_name != 'null') THEN A.[p_uom_name]
            ELSE CAST(A.uom_group_id AS NVARCHAR(50))
        END AS p_uom_name,
        A.[p_items_per_unit], A.[p_packaging_uom_name], A.[p_quantity_per_pack],
        A.[p_customs_group_id], A.[p_tax_group_id], A.[p_length], A.[p_width],
        A.[p_height], A.[p_weight], A.[p_factor1], A.[p_factor2], A.[p_factor3], A.[p_factor4],
        A.[s_tax_group_id],
        CASE 
            WHEN (A.[s_uom_name] IS NOT NULL AND A.[s_uom_name] != 'null') THEN A.[s_uom_name]
            ELSE CAST(A.uom_group_id AS NVARCHAR(50))
        END AS s_uom_name,
        A.[s_item_per_unit], A.[s_packaging_uom_name], A.[s_quantity_per_pack],
        A.[s_width], A.[s_height], A.[s_volume], A.[s_weight], A.[s_factor1],
        A.[s_factor2], A.[s_factor3], A.[s_factor4], A.[i_gl_account_id], A.[i_uom_name],
        A.[i_weight], A.[i_valuation_method_id], A.[i_manage_warehouse], A.[i_purchasing_uom],
        A.[i_minimum], A.[i_maximum], A.[pl_planning_method_id], A.[pl_procurement_method_id],
        A.[pl_order_interval_id], A.[pl_order_multiple], A.[pl_minimum_order_qty],
        A.[pl_lead_time], A.[pl_tolerance_days], A.[pr_issue_method_id], A.[pr_bom_type],
        A.[pr_item_components_no], A.[pr_resource_components_no], A.[pr_route_stages_no],
        A.[pr_production_std_cost], A.[s_package_uom_name], A.[unit_price], A.[manage_method],
        A.[cost_center_id], A.[pr_rejection_norms], A.[product_image], A.[msdc],
        A.[f_assest_class], A.[f_assest_group], A.[f_depreciation_group], A.[f_inventory_no],
        A.[f_serial_no], A.[f_location_id], A.[f_technician], A.[f_employee],
        A.[f_capitalization_date], A.[f_department_id], A.[f_depreciation_area],
        A.[f_historical_apc], A.[f_acquisition_prod_cost], A.[f_net_book_val],
        A.[f_historical_nbv], A.[f_quantity],
        A.id AS item_id,
        U.name  AS uom_name,
        W.id    AS warehouse_id,
        W.warehouse_name,
        V.name  AS prefered_vendor_name,
        IG.name AS group_name,
        IG.profit_percent AS profit_percent,

        -- Total stock across all warehouses (from pre-aggregated temp table)
        ISNULL(TS.total_stock_available, 0) AS stock_available,

        -- Item cost for the default warehouse (from pre-aggregated temp table)
        DWS.item_cost,

        -- Inventory Account (account_id = 4)
        CASE 
            WHEN A.i_gl_account_id = 1 THEN wa_inv.ca_account_id
            WHEN A.i_gl_account_id = 2 THEN iga_inv.ca_account_id
            WHEN A.i_gl_account_id = 3 THEN ila_inv.ca_account_id
            ELSE NULL
        END AS inventory_account_id,

        -- Cost of Goods Sold Account (account_id = 5)
        CASE 
            WHEN A.i_gl_account_id = 1 THEN wa_cogs.ca_account_id
            WHEN A.i_gl_account_id = 2 THEN iga_cogs.ca_account_id
            WHEN A.i_gl_account_id = 3 THEN ila_cogs.ca_account_id
            ELSE NULL
        END AS costofgoods_account_id,

        -- Revenue Account (account_id = 3)
        CASE 
            WHEN A.i_gl_account_id = 1 THEN wa_rev.ca_account_id
            WHEN A.i_gl_account_id = 2 THEN iga_rev.ca_account_id
            WHEN A.i_gl_account_id = 3 THEN ila_rev.ca_account_id
            ELSE NULL
        END AS revenue_account_id,

        -- Return Account (account_id = 12)
        CASE 
            WHEN A.i_gl_account_id = 1 THEN wa_ret.ca_account_id
            WHEN A.i_gl_account_id = 2 THEN iga_ret.ca_account_id
            WHEN A.i_gl_account_id = 3 THEN ila_ret.ca_account_id
            ELSE NULL
        END AS return_account_id,

        -- Expense Account (account_id = 1)
        CASE 
            WHEN A.i_gl_account_id = 1 THEN wa_exp.ca_account_id
            WHEN A.i_gl_account_id = 2 THEN iga_exp.ca_account_id
            WHEN A.i_gl_account_id = 3 THEN ila_exp.ca_account_id
            ELSE NULL
        END AS expense_account_id,

        -- Price lists (from existing temp table)
        P.mrp_unit_price,
        P.selling_unit_price,
        P.approval_price,
        P.dealer_price

    FROM Items AS A
    INNER JOIN #FilteredItems    FI       ON A.id = FI.item_id
    LEFT JOIN  uom_groups        AS U     ON A.uom_group_id = U.id
    LEFT JOIN  businesspartners  AS V     ON A.p_prefered_vendor_id = V.id
    LEFT JOIN  item_warehouse    AS IW    ON IW.item_id = A.id AND IW.is_default = 1
    LEFT JOIN  warehouses        AS W     ON IW.warehouse_id = W.id
    LEFT JOIN  item_groups       AS IG    ON A.item_group_id = IG.id
    LEFT JOIN  #PriceListTemp    P        ON A.id = P.item_id
    LEFT JOIN  #TotalStock       TS       ON A.id = TS.item_id
    LEFT JOIN  #LatestStock      DWS      ON A.id = DWS.item_id
                                        AND DWS.warehouse_id = IW.warehouse_id

    -- Inventory Account (4)
    LEFT JOIN warehouses_accounting  wa_inv  ON wa_inv.warehouse_id   = IW.warehouse_id  AND wa_inv.account_id  = 4
    LEFT JOIN item_groups_accounting iga_inv ON iga_inv.item_group_id = A.item_group_id  AND iga_inv.account_id = 4
    LEFT JOIN item_level_accounting  ila_inv ON ila_inv.item_id       = A.id             AND ila_inv.account_id = 4

    -- Cost of Goods Sold Account (5)
    LEFT JOIN warehouses_accounting  wa_cogs  ON wa_cogs.warehouse_id   = IW.warehouse_id AND wa_cogs.account_id  = 5
    LEFT JOIN item_groups_accounting iga_cogs ON iga_cogs.item_group_id = A.item_group_id AND iga_cogs.account_id = 5
    LEFT JOIN item_level_accounting  ila_cogs ON ila_cogs.item_id       = A.id            AND ila_cogs.account_id = 5

    -- Revenue Account (3)
    LEFT JOIN warehouses_accounting  wa_rev  ON wa_rev.warehouse_id   = IW.warehouse_id   AND wa_rev.account_id  = 3
    LEFT JOIN item_groups_accounting iga_rev ON iga_rev.item_group_id = A.item_group_id   AND iga_rev.account_id = 3
    LEFT JOIN item_level_accounting  ila_rev ON ila_rev.item_id       = A.id              AND ila_rev.account_id = 3

    -- Return Account (12)
    LEFT JOIN warehouses_accounting  wa_ret  ON wa_ret.warehouse_id   = IW.warehouse_id   AND wa_ret.account_id  = 12
    LEFT JOIN item_groups_accounting iga_ret ON iga_ret.item_group_id = A.item_group_id   AND iga_ret.account_id = 12
    LEFT JOIN item_level_accounting  ila_ret ON ila_ret.item_id       = A.id              AND ila_ret.account_id = 12

    -- Expense Account (1)
    LEFT JOIN warehouses_accounting  wa_exp  ON wa_exp.warehouse_id   = IW.warehouse_id   AND wa_exp.account_id  = 1
    LEFT JOIN item_groups_accounting iga_exp ON iga_exp.item_group_id = A.item_group_id   AND iga_exp.account_id = 1
    LEFT JOIN item_level_accounting  ila_exp ON ila_exp.item_id       = A.id              AND ila_exp.account_id = 1;

    -- =========================================================
    -- RESULT SET 2: Warehouse-wise stock breakdown per item
    -- NEW — one row per warehouse that has stock_available > 0
    -- Default warehouse always listed first (is_default DESC)
    -- =========================================================
    SELECT
        item_id,
        warehouse_id,
        warehouse_name,
        is_default,
        stock_available,
        item_cost
    FROM #WarehouseStock
    ORDER BY item_id, is_default DESC, warehouse_id;

    -- =========================================================
    -- Cleanup all temp tables
    -- =========================================================
    DROP TABLE #FilteredItems;
    DROP TABLE #PriceListTemp;
    DROP TABLE #LatestStock;
    DROP TABLE #TotalStock;
    DROP TABLE #WarehouseStock;
END;




ALTER TABLE sales_orders_items
ADD 
    selected_warehouse_name NVARCHAR(255) NULL,
    selected_warehouse_stock FLOAT NULL;


    ----------------item stock warehouses-------------

CREATE OR ALTER PROCEDURE dbo.GetWarehouseStocksByItemId
    @ItemId INT
AS
BEGIN
    SET NOCOUNT ON;
    
    -- Use the same logic as your GetItemDetails #WarehouseStock temp table
    WITH LatestStock AS (
        SELECT
            item_id,
            warehouse_id,
            stock_available,
            item_cost,
            ROW_NUMBER() OVER (PARTITION BY item_id, warehouse_id ORDER BY id DESC) AS rn
        FROM Stocks
        WHERE item_id = @ItemId
    )
    SELECT
        IW.item_id,
        IW.warehouse_id,
        W.warehouse_name,
        IW.is_default,
        ISNULL(LS.stock_available, 0) AS stock_available,
        LS.item_cost
    FROM item_warehouse IW
    INNER JOIN warehouses W ON IW.warehouse_id = W.id
    LEFT JOIN LatestStock LS ON LS.item_id = IW.item_id
                            AND LS.warehouse_id = IW.warehouse_id
                            AND LS.rn = 1
    WHERE IW.item_id = @ItemId
      AND ISNULL(LS.stock_available, 0) > 0
      AND W.is_active = 1
    
    UNION
    
    -- Include warehouses that have stock but not in item_warehouse
    SELECT
        LS.item_id,
        LS.warehouse_id,
        W.warehouse_name,
        0 AS is_default,
        LS.stock_available,
        LS.item_cost
    FROM LatestStock LS
    INNER JOIN warehouses W ON LS.warehouse_id = W.id
    WHERE LS.item_id = @ItemId
      AND LS.stock_available > 0
      AND LS.rn = 1
      AND NOT EXISTS (
          SELECT 1 FROM item_warehouse IW2 
          WHERE IW2.item_id = LS.item_id 
            AND IW2.warehouse_id = LS.warehouse_id
      )
    ORDER BY is_default DESC, warehouse_name;
END;

------------------------------16-05-2026-------------------------------
ALTER TABLE items ADD product_image_url NVARCHAR(MAX) NULL;

--------------------------------ITEM MASTER IMAGE URL ------------------------

CREATE OR ALTER VIEW dbo.vw_ItemFullDetails
AS
SELECT
  
    I.id,
    I.item_code,
    I.item_no,
    I.name,
    I.foreign_name,
    I.item_type_id,
    I.item_group_id,
    I.uom_group_id,
    I.price_list_id,
    I.unit_price_id,
    I.manufacturer_id,
    I.additional_identifier,
    I.shipping_type_id,
    I.manage_itemby_id,
    I.item_listed,
    I.is_active,
    I.created_by,
    I.created_at,
    I.updated_by,
    I.updated_at,
    I.p_prefered_vendor_id,
    I.p_catalog_no,
    I.p_uom_name,
    I.p_items_per_unit,
    I.p_packaging_uom_name,
    I.p_quantity_per_pack,
    I.p_customs_group_id,
    I.p_tax_group_id,
    I.p_length,
    I.p_width,
    I.p_height,
    I.p_weight,
    I.p_factor1,
    I.p_factor2,
    I.p_factor3,
    I.p_factor4,
    I.s_tax_group_id,
    I.s_uom_name,
    I.s_item_per_unit,
    I.s_packaging_uom_name,
    I.s_quantity_per_pack,
    I.s_width,
    I.s_height,
    I.s_volume,
    I.s_weight,
    I.s_factor1,
    I.s_factor2,
    I.s_factor3,
    I.s_factor4,
    I.i_gl_account_id,
    I.i_uom_name,
    I.i_weight,
    I.i_valuation_method_id,
    I.i_manage_warehouse,
    I.i_purchasing_uom,
    I.i_minimum,
    I.i_maximum,
    I.pl_planning_method_id,
    I.pl_procurement_method_id,
    I.pl_order_interval_id,
    I.pl_order_multiple,
    I.pl_minimum_order_qty,
    I.pl_lead_time,
    I.pl_tolerance_days,
    I.pr_issue_method_id,
    I.pr_bom_type,
    I.pr_item_components_no,
    I.pr_resource_components_no,
    I.pr_route_stages_no,
    I.pr_production_std_cost,
    I.s_package_uom_name,
    I.unit_price,
    I.manage_method,
    I.cost_center_id,
    I.pr_rejection_norms,
    I.product_image,
    I.msdc,
    I.f_assest_class,
    I.f_assest_group,
    I.f_depreciation_group,
    I.f_inventory_no,
    I.f_serial_no,
    I.f_location_id,
    I.f_technician,
    I.f_employee,
    I.f_capitalization_date,
    I.f_department_id,
    I.f_depreciation_area,
    I.f_historical_apc,
    I.f_acquisition_prod_cost,
    I.f_net_book_val,
    I.f_historical_nbv,
    I.f_quantity,
    I.hsn_code,
    I.hsn_code_id,
    I.hsn_description,
    I.sub_group_1_id,
    I.sub_group_2_id,
    I.specification,
    I.product_image_url,  
    
    UG.name AS uom_name,
    BP.id AS vendor_id,
    BP.name AS prefered_vendor_name,
    IG.id AS group_id,
    IG.name AS group_name,
    WH.id AS warehouse_id,
    WH.warehouse_name,
    ST.stock_available,
    ST.item_cost,
    CC.name AS cost_center_name,
    CC.cost_center AS cost_center_code

FROM items I

LEFT JOIN uom_groups UG
    ON UG.id = I.uom_group_id

LEFT JOIN businesspartners BP
    ON BP.id = I.p_prefered_vendor_id

LEFT JOIN item_groups IG
    ON IG.id = I.item_group_id

LEFT JOIN cost_center CC
    ON CC.id = I.cost_center_id

OUTER APPLY
(
    SELECT TOP 1 *
    FROM item_warehouse IW
    WHERE IW.item_id = I.id
    ORDER BY IW.id ASC
) IW

LEFT JOIN warehouses WH
    ON WH.id = IW.warehouse_id

LEFT JOIN stocks ST
    ON ST.item_id = I.id
    AND ST.warehouse_id = WH.id;
GO

------------SP FOR GETTING SINGLE ITEM---
CREATE OR ALTER PROCEDURE dbo.sp_GetSingleItemById
    @ItemId INT
AS
BEGIN
    SET NOCOUNT ON;
    
    -- Result set 1: Main Item Details (Single row - no warehouse joins here)
    SELECT TOP 1
        I.id,
        I.item_code,
        I.item_no,
        I.name,
        I.foreign_name,
        I.item_type_id,
        I.item_group_id,
        I.uom_group_id,
        I.price_list_id,
        I.unit_price_id,
        I.manufacturer_id,
        I.additional_identifier,
        I.shipping_type_id,
        I.manage_itemby_id,
        I.item_listed,
        I.is_active,
        I.created_by,
        I.created_at,
        I.updated_by,
        I.updated_at,
        I.p_prefered_vendor_id,
        I.p_catalog_no,
        I.p_uom_name,
        I.p_items_per_unit,
        I.p_packaging_uom_name,
        I.p_quantity_per_pack,
        I.p_customs_group_id,
        I.p_tax_group_id,
        I.p_length,
        I.p_width,
        I.p_height,
        I.p_weight,
        I.p_factor1,
        I.p_factor2,
        I.p_factor3,
        I.p_factor4,
        I.s_tax_group_id,
        I.s_uom_name,
        I.s_item_per_unit,
        I.s_packaging_uom_name,
        I.s_quantity_per_pack,
        I.s_width,
        I.s_height,
        I.s_volume,
        I.s_weight,
        I.s_factor1,
        I.s_factor2,
        I.s_factor3,
        I.s_factor4,
        I.i_gl_account_id,
        I.i_uom_name,
        I.i_weight,
        I.i_valuation_method_id,
        I.i_manage_warehouse,
        I.i_purchasing_uom,
        I.i_minimum,
        I.i_maximum,
        I.pl_planning_method_id,
        I.pl_procurement_method_id,
        I.pl_order_interval_id,
        I.pl_order_multiple,
        I.pl_minimum_order_qty,
        I.pl_lead_time,
        I.pl_tolerance_days,
        I.pr_issue_method_id,
        I.pr_bom_type,
        I.pr_item_components_no,
        I.pr_resource_components_no,
        I.pr_route_stages_no,
        I.pr_production_std_cost,
        I.s_package_uom_name,
        I.unit_price,
        I.manage_method,
        I.cost_center_id,
        I.pr_rejection_norms,
        I.product_image,
        I.msdc,
        I.f_assest_class,
        I.f_assest_group,
        I.f_depreciation_group,
        I.f_inventory_no,
        I.f_serial_no,
        I.f_location_id,
        I.f_technician,
        I.f_employee,
        I.f_capitalization_date,
        I.f_department_id,
        I.f_depreciation_area,
        I.f_historical_apc,
        I.f_acquisition_prod_cost,
        I.f_net_book_val,
        I.f_historical_nbv,
        I.f_quantity,
        I.hsn_code,
        I.hsn_code_id,
        I.hsn_description,
        I.sub_group_1_id,
        I.sub_group_2_id,
        I.specification,
        I.product_image_url,
        -- Cost Center
        CC.name AS cost_center_name,
        CC.cost_center AS cost_center_code,
        -- Item Group
        IG.id AS group_id,
        IG.name AS group_name,
        -- Inventory Account
        IGA.ca_account_id AS inventory_account_id
    FROM items I
    LEFT JOIN cost_center CC ON CC.id = I.cost_center_id
    LEFT JOIN item_groups IG ON IG.id = I.item_group_id
    LEFT JOIN item_groups_accounting IGA ON IGA.item_group_id = I.item_group_id AND IGA.account_id = 4
    WHERE I.id = @ItemId;
    
    -- Result set 2: Attachments
    SELECT 
        id,
        parent_type,
        parent_id,
        filename,
        filepath,
        filetype,
        ROUND(CAST(size AS FLOAT) / 1024 / 1024, 2) AS size,
        created_by,
        created_at,
        updated_by,
        updated_at
    FROM files 
    WHERE parent_type = 'items' AND parent_id = @ItemId;
    
    -- Result set 3: Warehouse List with Stock (ALL warehouses)
    SELECT 
        W.id AS warehouse_id,
        IW.id AS item_warehouse_id,
        IW.item_id,
        IW.is_locked,
        IW.is_default,
        W.warehouse_code,
        W.warehouse_name,
        W.location_id,
        W.is_active AS warehouse_is_active,
        ISNULL(ST.stock_available, 0) AS stock_available,
        ISNULL(ST.item_cost, 0) AS item_cost
    FROM warehouses W
    LEFT JOIN item_warehouse IW ON IW.warehouse_id = W.id AND IW.item_id = @ItemId
    LEFT JOIN (
        SELECT item_id, warehouse_id, stock_available, item_cost,
               ROW_NUMBER() OVER (PARTITION BY item_id, warehouse_id ORDER BY id DESC) as rn
        FROM stocks
    ) ST ON ST.item_id = @ItemId AND ST.warehouse_id = W.id AND ST.rn = 1
    WHERE W.is_active = 1
    ORDER BY W.warehouse_name;
    
    -- Result set 4: Item Level Accounts
    SELECT 
        A.id,
        A.name,
        A.id AS account_id,
        ILA.ca_account_id,
        CA.account_no,
        CA.account_name
    FROM accounting A
    LEFT JOIN item_level_accounting ILA ON ILA.account_id = A.id AND ILA.item_id = @ItemId
    LEFT JOIN chart_accounts CA ON CA.id = ILA.ca_account_id
    WHERE A.is_active = 1
    ORDER BY A.id;
    
END
GO


-----------------ITEM MASTER UPDATE FUNCTION SP------------------------

CREATE PROCEDURE [dbo].[sp_UpdateItem]
    @id INT,
    @userId INT,
    @updateData NVARCHAR(MAX),
    @success BIT OUTPUT,
    @message NVARCHAR(500) OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    
    BEGIN TRY
        BEGIN TRANSACTION;
        
        DECLARE @item_id INT = @id;
        DECLARE @duplicateCount INT = 0;
        
        -- Step 1: Check duplicate (same as checkDuplicate method)
        SELECT @duplicateCount = COUNT(*)
        FROM items
        WHERE item_no = JSON_VALUE(@updateData, '$.item_no')
          AND id != @id;
        
        IF @duplicateCount > 0
        BEGIN
            SET @success = 0;
            SET @message = 'Items with name ''' + JSON_VALUE(@updateData, '$.name') + ''' and code ''' + JSON_VALUE(@updateData, '$.item_no') + ''' already exists.';
            ROLLBACK TRANSACTION;
            RETURN;
        END
        
        -- Step 2: Update items table
        UPDATE items SET
            item_code = JSON_VALUE(@updateData, '$.item_code'),
            item_no = JSON_VALUE(@updateData, '$.item_no'),
            name = JSON_VALUE(@updateData, '$.name'),
            foreign_name = JSON_VALUE(@updateData, '$.foreign_name'),
            item_type_id = TRY_CAST(JSON_VALUE(@updateData, '$.item_type_id') AS INT),
            item_group_id = TRY_CAST(JSON_VALUE(@updateData, '$.item_group_id') AS INT),
            uom_group_id = TRY_CAST(JSON_VALUE(@updateData, '$.uom_group_id') AS INT),
            price_list_id = TRY_CAST(JSON_VALUE(@updateData, '$.price_list_id') AS INT),
            unit_price = TRY_CAST(JSON_VALUE(@updateData, '$.unit_price') AS FLOAT),
            item_listed = JSON_VALUE(@updateData, '$.item_listed'),
            manufacturer_id = TRY_CAST(JSON_VALUE(@updateData, '$.manufacturer_id') AS INT),
            msdc = JSON_VALUE(@updateData, '$.msdc'),
            additional_identifier = JSON_VALUE(@updateData, '$.additional_identifier'),
            shipping_type_id = TRY_CAST(JSON_VALUE(@updateData, '$.shipping_type_id') AS INT),
            manage_itemby_id = TRY_CAST(JSON_VALUE(@updateData, '$.manage_itemby_id') AS INT),
            manage_method = JSON_VALUE(@updateData, '$.manage_method'),
            p_prefered_vendor_id = TRY_CAST(JSON_VALUE(@updateData, '$.p_prefered_vendor_id') AS INT),
            p_catalog_no = JSON_VALUE(@updateData, '$.p_catalog_no'),
            p_uom_name = JSON_VALUE(@updateData, '$.p_uom_name'),
            p_items_per_unit = JSON_VALUE(@updateData, '$.p_items_per_unit'),
            p_packaging_uom_name = JSON_VALUE(@updateData, '$.p_packaging_uom_name'),
            p_quantity_per_pack = TRY_CAST(JSON_VALUE(@updateData, '$.p_quantity_per_pack') AS INT),
            p_customs_group_id = TRY_CAST(JSON_VALUE(@updateData, '$.p_customs_group_id') AS INT),
            p_tax_group_id = TRY_CAST(JSON_VALUE(@updateData, '$.p_tax_group_id') AS INT),
            p_length = TRY_CAST(JSON_VALUE(@updateData, '$.p_length') AS INT),
            p_width = TRY_CAST(JSON_VALUE(@updateData, '$.p_width') AS INT),
            p_height = TRY_CAST(JSON_VALUE(@updateData, '$.p_height') AS INT),
            p_weight = TRY_CAST(JSON_VALUE(@updateData, '$.p_weight') AS INT),
            p_factor1 = JSON_VALUE(@updateData, '$.p_factor1'),
            p_factor2 = JSON_VALUE(@updateData, '$.p_factor2'),
            p_factor3 = JSON_VALUE(@updateData, '$.p_factor3'),
            p_factor4 = JSON_VALUE(@updateData, '$.p_factor4'),
            s_tax_group_id = TRY_CAST(JSON_VALUE(@updateData, '$.s_tax_group_id') AS INT),
            s_uom_name = JSON_VALUE(@updateData, '$.s_uom_name'),
            s_item_per_unit = TRY_CAST(JSON_VALUE(@updateData, '$.s_item_per_unit') AS INT),
            s_packaging_uom_name = JSON_VALUE(@updateData, '$.s_packaging_uom_name'),
            s_quantity_per_pack = TRY_CAST(JSON_VALUE(@updateData, '$.s_quantity_per_pack') AS INT),
            s_width = TRY_CAST(JSON_VALUE(@updateData, '$.s_width') AS INT),
            s_height = TRY_CAST(JSON_VALUE(@updateData, '$.s_height') AS INT),
            s_volume = TRY_CAST(JSON_VALUE(@updateData, '$.s_volume') AS INT),
            s_weight = TRY_CAST(JSON_VALUE(@updateData, '$.s_weight') AS INT),
            s_factor1 = JSON_VALUE(@updateData, '$.s_factor1'),
            s_factor2 = JSON_VALUE(@updateData, '$.s_factor2'),
            s_factor3 = JSON_VALUE(@updateData, '$.s_factor3'),
            s_factor4 = JSON_VALUE(@updateData, '$.s_factor4'),
            i_gl_account_id = CASE 
                WHEN JSON_VALUE(@updateData, '$.i_gl_account_id') IS NOT NULL 
                     AND JSON_VALUE(@updateData, '$.i_gl_account_id') != 'null'
                     AND JSON_VALUE(@updateData, '$.i_gl_account_id') != ''
                THEN TRY_CAST(JSON_VALUE(@updateData, '$.i_gl_account_id') AS INT)
                ELSE NULL
            END,
            i_uom_name = JSON_VALUE(@updateData, '$.i_uom_name'),
            i_weight = TRY_CAST(JSON_VALUE(@updateData, '$.i_weight') AS INT),
            i_valuation_method_id = TRY_CAST(JSON_VALUE(@updateData, '$.i_valuation_method_id') AS INT),
            i_purchasing_uom = JSON_VALUE(@updateData, '$.i_purchasing_uom'),
            i_minimum = TRY_CAST(JSON_VALUE(@updateData, '$.i_minimum') AS INT),
            i_maximum = TRY_CAST(JSON_VALUE(@updateData, '$.i_maximum') AS INT),
            pl_planning_method_id = TRY_CAST(JSON_VALUE(@updateData, '$.pl_planning_method_id') AS INT),
            pl_procurement_method_id = TRY_CAST(JSON_VALUE(@updateData, '$.pl_procurement_method_id') AS INT),
            pl_order_interval_id = TRY_CAST(JSON_VALUE(@updateData, '$.pl_order_interval_id') AS INT),
            pl_order_multiple = TRY_CAST(JSON_VALUE(@updateData, '$.pl_order_multiple') AS INT),
            pl_minimum_order_qty = TRY_CAST(JSON_VALUE(@updateData, '$.pl_minimum_order_qty') AS INT),
            pl_lead_time = TRY_CAST(JSON_VALUE(@updateData, '$.pl_lead_time') AS INT),
            pl_tolerance_days = TRY_CAST(JSON_VALUE(@updateData, '$.pl_tolerance_days') AS INT),
            pr_issue_method_id = TRY_CAST(JSON_VALUE(@updateData, '$.pr_issue_method_id') AS INT),
            pr_bom_type = JSON_VALUE(@updateData, '$.pr_bom_type'),
            pr_item_components_no = TRY_CAST(JSON_VALUE(@updateData, '$.pr_item_components_no') AS INT),
            pr_resource_components_no = TRY_CAST(JSON_VALUE(@updateData, '$.pr_resource_components_no') AS INT),
            pr_route_stages_no = TRY_CAST(JSON_VALUE(@updateData, '$.pr_route_stages_no') AS INT),
            pr_production_std_cost = TRY_CAST(JSON_VALUE(@updateData, '$.pr_production_std_cost') AS INT),
            pr_rejection_norms = TRY_CAST(JSON_VALUE(@updateData, '$.pr_rejection_norms') AS FLOAT),
            cost_center_id = CASE 
                WHEN JSON_VALUE(@updateData, '$.cost_center_id') IS NOT NULL 
                     AND JSON_VALUE(@updateData, '$.cost_center_id') != ''
                THEN TRY_CAST(JSON_VALUE(@updateData, '$.cost_center_id') AS INT)
                ELSE NULL
            END,
            product_image = JSON_VALUE(@updateData, '$.product_image'),
            product_image_url = JSON_VALUE(@updateData, '$.product_image_url'),
            is_active = TRY_CAST(JSON_VALUE(@updateData, '$.is_active') AS TINYINT),
            updated_by = @userId,
            f_assest_class = JSON_VALUE(@updateData, '$.f_assest_class'),
            f_assest_group = TRY_CAST(JSON_VALUE(@updateData, '$.f_assest_group') AS INT),
            f_depreciation_group = TRY_CAST(JSON_VALUE(@updateData, '$.f_depreciation_group') AS INT),
            f_inventory_no = JSON_VALUE(@updateData, '$.f_inventory_no'),
            f_serial_no = JSON_VALUE(@updateData, '$.f_serial_no'),
            f_location_id = TRY_CAST(JSON_VALUE(@updateData, '$.f_location_id') AS INT),
            f_technician = JSON_VALUE(@updateData, '$.f_technician'),
            f_employee = JSON_VALUE(@updateData, '$.f_employee'),
            f_capitalization_date = TRY_CAST(JSON_VALUE(@updateData, '$.f_capitalization_date') AS DATE),
            f_department_id = TRY_CAST(JSON_VALUE(@updateData, '$.f_department_id') AS INT),
            f_depreciation_area = TRY_CAST(JSON_VALUE(@updateData, '$.f_depreciation_area') AS INT),
            f_historical_apc = TRY_CAST(JSON_VALUE(@updateData, '$.f_historical_apc') AS FLOAT),
            f_acquisition_prod_cost = TRY_CAST(JSON_VALUE(@updateData, '$.f_acquisition_prod_cost') AS FLOAT),
            f_net_book_val = TRY_CAST(JSON_VALUE(@updateData, '$.f_net_book_val') AS FLOAT),
            f_historical_nbv = TRY_CAST(JSON_VALUE(@updateData, '$.f_historical_nbv') AS FLOAT),
            f_quantity = TRY_CAST(JSON_VALUE(@updateData, '$.f_quantity') AS FLOAT),
            hsn_code_id = TRY_CAST(JSON_VALUE(@updateData, '$.hsn_code_id') AS INT),
            hsn_code = JSON_VALUE(@updateData, '$.hsn_code'),
            hsn_description = JSON_VALUE(@updateData, '$.hsn_description'),
            sub_group_1_id = TRY_CAST(JSON_VALUE(@updateData, '$.sub_group_1_id') AS INT),
            sub_group_2_id = TRY_CAST(JSON_VALUE(@updateData, '$.sub_group_2_id') AS INT),
            specification = JSON_VALUE(@updateData, '$.specification')
        WHERE id = @id;
        
        -- Step 3: Handle accounts
        IF JSON_VALUE(@updateData, '$.accounts') IS NOT NULL
        BEGIN
            -- Create temp table for account IDs
            SELECT * INTO #tempAccountIds FROM OPENJSON(JSON_QUERY(@updateData, '$.accounts'))
            WITH (id INT '$.id');
            
            -- Delete accounts not in the list
            DELETE FROM item_level_accounting 
            WHERE item_id = @item_id 
              AND id NOT IN (SELECT id FROM #tempAccountIds WHERE id IS NOT NULL);
            
            -- Insert new accounts
            INSERT INTO item_level_accounting (item_id, account_id, ca_account_id, created_by)
            SELECT 
                @item_id,
                account_id,
                ca_account_id,
                @userId
            FROM OPENJSON(JSON_QUERY(@updateData, '$.accounts'))
            WITH (
                id INT '$.id',
                account_id INT '$.account_id',
                ca_account_id INT '$.ca_account_id'
            )
            WHERE account_id IS NOT NULL
              AND (id IS NULL OR id = 0)
              AND NOT EXISTS (SELECT 1 FROM item_level_accounting WHERE item_id = @item_id AND account_id = account_id);
            
            -- Update existing accounts
            UPDATE ila
            SET ca_account_id = j.ca_account_id,
                updated_by = @userId
            FROM item_level_accounting ila
            INNER JOIN OPENJSON(JSON_QUERY(@updateData, '$.accounts'))
            WITH (
                id INT '$.id',
                account_id INT '$.account_id',
                ca_account_id INT '$.ca_account_id'
            ) AS j ON ila.id = j.id
            WHERE ila.item_id = @item_id AND j.id IS NOT NULL AND j.id > 0;
            
            DROP TABLE #tempAccountIds;
        END
        
        -- Step 4: Handle warehouse
        IF JSON_VALUE(@updateData, '$.warehouse_list') IS NOT NULL
        BEGIN
            -- Create temp table for warehouse IDs
            SELECT * INTO #tempWarehouseIds FROM OPENJSON(JSON_QUERY(@updateData, '$.warehouse_list'))
            WITH (id INT '$.id');
            
            -- Delete warehouses not in list
            DELETE FROM item_warehouse 
            WHERE item_id = @item_id 
              AND id NOT IN (SELECT id FROM #tempWarehouseIds WHERE id IS NOT NULL);
            
            -- Insert new warehouses
            INSERT INTO item_warehouse (item_id, warehouse_id, is_locked, is_default, created_by)
            SELECT 
                @item_id,
                warehouse_id,
                is_locked,
                is_default,
                @userId
            FROM OPENJSON(JSON_QUERY(@updateData, '$.warehouse_list'))
            WITH (
                id NVARCHAR(50) '$.id',
                warehouse_id INT '$.warehouse.id',
                is_locked BIT '$.is_locked',
                is_default BIT '$.is_default'
            )
            WHERE (id IS NULL OR id = '' OR id = 'null')
              AND warehouse_id IS NOT NULL AND warehouse_id != 0;
            
            -- Update existing warehouses
            UPDATE iw
            SET warehouse_id = j.warehouse_id,
                is_locked = j.is_locked,
                is_default = j.is_default,
                updated_by = @userId
            FROM item_warehouse iw
            INNER JOIN OPENJSON(JSON_QUERY(@updateData, '$.warehouse_list'))
            WITH (
                id INT '$.id',
                warehouse_id INT '$.warehouse.id',
                is_locked BIT '$.is_locked',
                is_default BIT '$.is_default'
            ) AS j ON iw.id = j.id
            WHERE iw.item_id = @item_id AND j.id IS NOT NULL AND j.id > 0;
            
            DROP TABLE #tempWarehouseIds;
        END
        
        COMMIT TRANSACTION;
        
        SET @success = 1;
        SET @message = 'Item updated successfully';
        
        -- Return all items
        SELECT A.*, B.name AS cost_center_name, B.cost_center AS cost_center_code
        FROM items AS A 
        LEFT JOIN cost_center AS B ON B.id = A.cost_center_id  
        ORDER BY A.id;
        
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        
        SET @success = 0;
        SET @message = ERROR_MESSAGE();
        
        SELECT ERROR_MESSAGE() AS ErrorMessage;
    END CATCH
END




-----------------GETITEMMASTER----
USE [energy_db]
GO

ALTER PROCEDURE [dbo].[GetItemsMaster]
(
    @PageNumber INT = 1,
    @PageSize INT = 50,
    @Search VARCHAR(200) = ''
)
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @Offset INT = (@PageNumber - 1) * @PageSize;
    
    -- Get filtered items with row number for pagination
    WITH FilteredItems AS (
        SELECT 
            I.id,
            I.item_code,
            I.item_no,
            I.name,
            I.foreign_name,
            I.item_type_id,
            I.item_group_id,
            I.uom_group_id,
            I.price_list_id,
            I.unit_price_id,
        
            I.manage_itemby_id,
            I.item_listed,
            I.is_active,
       
            I.p_catalog_no,
            I.p_uom_name,
            I.p_items_per_unit,
            I.p_packaging_uom_name,
            I.p_quantity_per_pack,
            I.p_customs_group_id,
            I.p_tax_group_id,
       
            I.s_tax_group_id,
            I.s_uom_name,
            I.s_item_per_unit,
            I.s_packaging_uom_name,
            I.s_quantity_per_pack,
     
            I.i_gl_account_id,
            I.i_uom_name,
            I.i_weight,
            I.i_valuation_method_id,
            I.i_manage_warehouse,
            I.i_purchasing_uom,
        
      
            I.unit_price,
            I.manage_method,
            I.cost_center_id,
            I.pr_rejection_norms,
            I.product_image,
            I.msdc,
            I.f_assest_class,
            I.f_assest_group,
            I.f_depreciation_group,
            I.f_inventory_no,
            I.f_serial_no,
            I.f_location_id,
            I.f_technician,
            I.f_employee,
       
            I.f_quantity,
    
            I.sub_group_1_id,
            I.sub_group_2_id,
            I.specification,
            I.product_image_url,
            ROW_NUMBER() OVER (ORDER BY I.item_code ASC) AS RowNum,
            COUNT(*) OVER () AS TotalRecords
        FROM items I
        WHERE I.is_active = 1
          AND (@Search = '' 
               OR I.name LIKE '%' + @Search + '%' 
               OR I.item_code LIKE '%' + @Search + '%'
               OR I.item_no LIKE '%' + @Search + '%')
    ),
 
    FirstWarehouse AS (
        SELECT 
            IW.item_id,
            IW.id AS item_warehouse_id,
            IW.warehouse_id,
            IW.is_locked,
            IW.is_default,
            W.warehouse_name,
            W.warehouse_code,
            ROW_NUMBER() OVER (PARTITION BY IW.item_id ORDER BY IW.id ASC) AS rn
        FROM item_warehouse IW
        LEFT JOIN warehouses W ON W.id = IW.warehouse_id
    ),
    -- Get latest stock per item-warehouse
    LatestStock AS (
        SELECT 
            S.item_id,
            S.warehouse_id,
            S.stock_available,
            S.item_cost,
            ROW_NUMBER() OVER (PARTITION BY S.item_id, S.warehouse_id ORDER BY S.id DESC) AS rn
        FROM stocks S
    )
    SELECT 
        FI.id,
        FI.item_code,
        FI.item_no,
        FI.name,
        FI.foreign_name,
        FI.item_type_id,
        FI.item_group_id,
        FI.uom_group_id,
        FI.price_list_id,
        FI.unit_price_id,
        FI.manufacturer_id,
        FI.additional_identifier,
        FI.shipping_type_id,
        FI.manage_itemby_id,
        FI.item_listed,
    


        FI.s_item_per_unit,
        FI.s_packaging_uom_name,
        FI.s_quantity_per_pack,

        FI.i_gl_account_id,
        FI.i_uom_name,
        FI.i_weight,
        FI.i_valuation_method_id,
        FI.i_manage_warehouse,
        FI.i_purchasing_uom,
        FI.i_minimum,
        FI.i_maximum,
  
        FI.pr_route_stages_no,
        FI.pr_production_std_cost,
        FI.s_package_uom_name,
        FI.unit_price,
        FI.manage_method,
        FI.cost_center_id,
        FI.pr_rejection_norms,
        FI.product_image,
        FI.msdc,
        FI.f_assest_class,
        FI.f_assest_group,
        FI.f_depreciation_group,
        FI.f_inventory_no,

        FI.sub_group_1_id,
        FI.sub_group_2_id,
        FI.specification,
        FI.product_image_url,
        FI.TotalRecords,
        UG.name AS uom_name,
        BP.id AS vendor_id,
        BP.name AS prefered_vendor_name,
        IG.name AS group_name,
        CC.name AS cost_center_name,
        CC.cost_center AS cost_center_code,
        FW.warehouse_name,
        FW.warehouse_id,
        FW.is_locked,
        FW.is_default,
        ISNULL(LS.stock_available, 0) AS stock_available,
        ISNULL(LS.item_cost, 0) AS item_cost
    FROM FilteredItems FI
    LEFT JOIN uom_groups UG ON UG.id = FI.uom_group_id
    LEFT JOIN businesspartners BP ON BP.id = FI.p_prefered_vendor_id
    LEFT JOIN item_groups IG ON IG.id = FI.item_group_id
    LEFT JOIN cost_center CC ON CC.id = FI.cost_center_id
    LEFT JOIN FirstWarehouse FW ON FW.item_id = FI.id AND FW.rn = 1
    LEFT JOIN LatestStock LS ON LS.item_id = FI.id AND LS.warehouse_id = FW.warehouse_id AND LS.rn = 1
    WHERE FI.RowNum BETWEEN @Offset + 1 AND @Offset + @PageSize
    ORDER BY FI.item_code ASC;
END
GO

CREATE NONCLUSTERED INDEX IX_items_search_active ON items(is_active, item_code) 
INCLUDE (name, item_no, item_group_id, uom_group_id, cost_center_id, unit_price);

CREATE NONCLUSTERED INDEX IX_item_warehouse_item_id ON item_warehouse(item_id) 
INCLUDE (warehouse_id, is_locked, is_default);
 
CREATE NONCLUSTERED INDEX IX_stocks_item_warehouse_id ON stocks(item_id, warehouse_id) 
INCLUDE (stock_available, item_cost);

CREATE NONCLUSTERED INDEX IX_uom_groups_id ON uom_groups(id) INCLUDE (name);
CREATE NONCLUSTERED INDEX IX_businesspartners_id ON businesspartners(id) INCLUDE (name);
CREATE NONCLUSTERED INDEX IX_item_groups_id ON item_groups(id) INCLUDE (name);
CREATE NONCLUSTERED INDEX IX_cost_center_id ON cost_center(id) INCLUDE (name, cost_center);



-------------------19-05-2026---------------------------



ALTER TABLE sales_delivery 
ADD special_discount_percent DECIMAL(18,2) DEFAULT 0,
    special_discount DECIMAL(18,2) DEFAULT 0;



    	ALTER TABLE sales_invoice 
ADD special_discount_percent DECIMAL(18,2) DEFAULT 0,
    special_discount DECIMAL(18,2) DEFAULT 0;


    ALTER TABLE sales_invoice 
ADD customer_order_no NVARCHAR(MAX) NULL;


----------------------profit loss report sp----------------------------
USE [energy_db]
GO
/****** Object:  StoredProcedure [dbo].[sp_GetProfitLossStatement]    Script Date: 5/22/2026 9:20:39 AM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
CREATE PROCEDURE [dbo].[sp_GetProfitLossStatement]
    @startDate  DATE,
    @endDate    DATE,
    @levelId    INT
AS
BEGIN
    SET NOCOUNT ON;

    WITH AccountBalances AS (
        SELECT 
            CA.id, 
            CA.account_no, 
            CA.account_name, 
            CA.parent_id, 
            CA.level, 
            COALESCE(SUM(A.credit), 0) AS total_credit, 
            COALESCE(SUM(A.debit),  0) AS total_debit
        FROM chart_accounts CA
        LEFT JOIN vw_journal_entry A 
            ON CA.id = A.gl_account_id
            AND A.posting_date BETWEEN @startDate AND @endDate
        -- ✅ Removed: WHERE CA.level <= @levelId
        GROUP BY CA.id, CA.account_no, CA.account_name, CA.parent_id, CA.level
    ),
    RolledUp AS (
        SELECT 
            id, account_no, account_name, parent_id, level,
            total_credit, total_debit,
            id AS root_id
        FROM AccountBalances
        UNION ALL
        SELECT 
            P.id, P.account_no, P.account_name, P.parent_id, P.level,
            C.total_credit, C.total_debit,
            C.root_id
        FROM AccountBalances P
        INNER JOIN RolledUp C ON P.id = C.parent_id
    ),
    FinalBalances AS (
        SELECT
            id, account_no, account_name, parent_id, level,
            SUM(total_credit)                    AS total_credit,
            SUM(total_debit)                     AS total_debit,
            SUM(total_debit) - SUM(total_credit) AS total_balance
        FROM RolledUp
        GROUP BY id, account_no, account_name, parent_id, level
    )
    SELECT 
        id, 
        account_no, 
        account_name, 
        parent_id, 
        level, 
        total_credit, 
        total_debit, 
        total_balance,
        0 AS showChildren
    FROM FinalBalances
    WHERE level <= @levelId      -- ✅ Filter moved here, after rollup is complete
    ORDER BY level, id  OPTION (MAXRECURSION 0);  -- ← Add this to all 3 SPs
END;

------------



INSERT INTO menu_settings (
 
    name,
    current_name,
    type,
    url,
    icon,
    parent_id,
    sort_order,
    created_at,
    updated_by,
    updated_at,
    category_id,
    is_approval,
    is_serial_no
)
VALUES (

    'Sub Group 3',
    'Sub Group 3',
    'item',
    'masters/sub-group-3',
    'feather icon-list',
    106,
    13,
    '2026-03-27 06:26:06.1400000',
    NULL,
    NULL,
    NULL,
    0,
    NULL
);



CREATE TABLE sub_group_3 (
    id INT IDENTITY(1,1) PRIMARY KEY,
    name NVARCHAR(255) NOT NULL,
    sub_group_2_id INT NOT NULL,
    is_active TINYINT DEFAULT 1,
    created_by INT,
    created_at DATETIME DEFAULT GETDATE(),
    updated_by INT,
    updated_at DATETIME,


    INDEX IX_sub_group_3_sub_group_2_id (sub_group_2_id),
    INDEX IX_sub_group_3_is_active (is_active)
);



		----------------------migration-----sub group2 to 3----------------------

		-- ============================================
-- Complete Migration Script: sub_group_2 to sub_group_3
-- ============================================


-- Step 2: Clear existing data in sub_group_3 (optional - be careful!)
-- DELETE FROM sub_group_3;

-- Step 3: Insert data from sub_group_2 to sub_group_3
INSERT INTO sub_group_3 (name, sub_group_2_id, is_active, created_by, created_at, updated_by, updated_at)
SELECT 
    name,
    sub_group_1_id AS sub_group_2_id,
    is_active,
    created_by,
    created_at,
    updated_by,
    updated_at
FROM sub_group_2
WHERE sub_group_1_id IS NOT NULL  -- Ensure we don't insert null values
ORDER BY id;

-- Step 4: Verify the migration
DECLARE @source_count INT, @target_count INT;

SELECT @source_count = COUNT(*) FROM sub_group_2;
SELECT @target_count = COUNT(*) FROM sub_group_3;

PRINT 'Source Table (sub_group_2) count: ' + CAST(@source_count AS VARCHAR);
PRINT 'Target Table (sub_group_3) count: ' + CAST(@target_count AS VARCHAR);

IF @source_count = @target_count
    PRINT '✓ Migration successful: All records copied';
ELSE
    PRINT '✗ Warning: Record count mismatch!';

-- Step 5: Show sample of migrated data (first 10 records)
SELECT TOP 10 
    'Original' AS source,
    s2.id AS original_id,
    s2.name,
    s2.sub_group_1_id AS original_sub_group_1_id,
    NULL AS new_sub_group_2_id
FROM sub_group_2 s2
UNION ALL
SELECT TOP 10 
    'Migrated' AS source,
    NULL AS original_id,
    s3.name,
    NULL AS original_sub_group_1_id,
    s3.sub_group_2_id AS new_sub_group_2_id
FROM sub_group_3 s3
ORDER BY source, name;

-- Step 6: Check for any data anomalies
SELECT 
    CASE 
        WHEN s3.sub_group_2_id IS NULL THEN 'NULL sub_group_2_id'
        WHEN s3.name IS NULL OR s3.name = '' THEN 'Empty name'
        ELSE 'Valid'
    END AS data_quality,
    COUNT(*) AS count
FROM sub_group_3 s3
GROUP BY 
    CASE 
        WHEN s3.sub_group_2_id IS NULL THEN 'NULL sub_group_2_id'
        WHEN s3.name IS NULL OR s3.name = '' THEN 'Empty name'
        ELSE 'Valid'
    END;




    	-----------------------------------
	-- ============================================
-- Migration Script: sub_group_1 to sub_group_2
-- Using DELETE instead of TRUNCATE (handles FK constraints)
-- ============================================

-- Step 1: Backup existing sub_group_2 data (safety measure)
SELECT * INTO sub_group_2_backup_20260521 
FROM sub_group_2;

PRINT '✓ Backup created: sub_group_2_backup_20260521';

-- Step 2: Delete all records from sub_group_2 (this will work with FK constraints)
DELETE FROM sub_group_2;
PRINT '✓ Existing sub_group_2 data deleted';

-- Step 3: Reset identity counter to start from 1 (optional)
-- This ensures new IDs will start fresh
DBCC CHECKIDENT ('sub_group_2', RESEED, 0);
PRINT '✓ Identity counter reset';

-- Step 4: Enable identity insert to preserve original IDs from sub_group_1
SET IDENTITY_INSERT sub_group_2 ON;

-- Step 5: Insert data from sub_group_1 to sub_group_2
-- Mapping: item_group_id becomes sub_group_1_id
INSERT INTO sub_group_2 (id, name, sub_group_1_id, is_active, created_by, created_at, updated_by, updated_at)
SELECT 
    id,                                    -- Preserve original ID from sub_group_1
    name,
    item_group_id AS sub_group_1_id,       -- Convert item_group_id to sub_group_1_id
    is_active,
    created_by,
    created_at,
    updated_by,
    updated_at
FROM sub_group_1
WHERE item_group_id IS NOT NULL            -- Ensure we don't insert null values
ORDER BY id;

-- Step 6: Disable identity insert
SET IDENTITY_INSERT sub_group_2 OFF;

-- Step 7: Verify the migration
DECLARE @source_count INT, @target_count INT;

SELECT @source_count = COUNT(*) FROM sub_group_1;
SELECT @target_count = COUNT(*) FROM sub_group_2;

PRINT '============================================';
PRINT 'MIGRATION VERIFICATION';
PRINT '============================================';
PRINT 'Source Table (sub_group_1) count: ' + CAST(@source_count AS VARCHAR);
PRINT 'Target Table (sub_group_2) count: ' + CAST(@target_count AS VARCHAR);

IF @source_count = @target_count
    PRINT '✓ Migration successful: All records copied with IDs preserved';
ELSE
    PRINT '✗ Warning: Record count mismatch!';


    -----for migrating  item groups to sub_group 1----


    
-- Find all tables and constraints referencing sub_group_1
SELECT 
    OBJECT_NAME(fk.parent_object_id) AS Table_Name,
    fk.name AS Constraint_Name,
    COL_NAME(fc.parent_object_id, fc.parent_column_id) AS Column_Name
FROM sys.foreign_keys fk
INNER JOIN sys.foreign_key_columns fc ON fk.object_id = fc.constraint_object_id
WHERE OBJECT_NAME(fk.referenced_object_id) = 'sub_group_1'
ORDER BY Table_Name;


-- Drop ALL constraints (add based on your query results)
IF EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_sub_group_2_sub_group_1')
    ALTER TABLE sub_group_2 DROP CONSTRAINT FK_sub_group_2_sub_group_1;

-- Add more constraints if found:
-- IF EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_items_sub_group_1')
--     ALTER TABLE items DROP CONSTRAINT FK_items_sub_group_1;
-- 
-- IF EXISTS (SELECT * FROM sys.foreign_keys WHERE name = 'FK_products_sub_group_1')
--     ALTER TABLE products DROP CONSTRAINT FK_products_sub_group_1;

PRINT '✓ All foreign key constraints dropped';

-- ============================================
-- Script: Replace sub_group_1 with item_groups data
-- Handles Foreign Key Constraints Properly
-- ============================================
-- ============================================
-- Complete Working Script to Replace sub_group_1
-- ============================================

-- Step 1: Find all foreign key constraints
DECLARE @sql NVARCHAR(MAX) = '';

SELECT @sql = @sql + 'ALTER TABLE ' + QUOTENAME(OBJECT_NAME(fk.parent_object_id)) + 
               ' DROP CONSTRAINT ' + QUOTENAME(fk.name) + ';' + CHAR(13)
FROM sys.foreign_keys fk
WHERE OBJECT_NAME(fk.referenced_object_id) = 'sub_group_1';

-- Display the drop commands
PRINT @sql;

-- Execute the drop commands
EXEC sp_executesql @sql;
PRINT '✓ All foreign key constraints dropped';

-- Step 4: Drop the table
DROP TABLE IF EXISTS sub_group_1;
PRINT '✓ Dropped sub_group_1 table';

-- Step 5: Recreate the table
CREATE TABLE sub_group_1 (
    id INT IDENTITY(1,1) PRIMARY KEY,
    name NVARCHAR(200) NOT NULL,
    item_group_id INT NULL,
    is_active TINYINT NOT NULL DEFAULT 1,
    created_by INT NULL,
    created_at DATETIME NULL DEFAULT GETDATE(),
    updated_by INT NULL,
    updated_at DATETIME NULL,
    
    INDEX IX_sub_group_1_item_group_id (item_group_id),
    INDEX IX_sub_group_1_is_active (is_active)
);
PRINT '✓ Recreated sub_group_1 table';

-- Step 6: Insert the 4 records
SET IDENTITY_INSERT sub_group_1 ON;

INSERT INTO sub_group_1 (id, name, item_group_id, is_active, created_by, created_at, updated_by, updated_at)
VALUES 
    (1, 'Commercial', NULL, 1, 1, '2026-03-27 11:37:58.303', NULL, NULL),
    (2, 'Accessories', NULL, 1, 1, '2026-03-31 22:48:43.110', NULL, NULL),
    (3, 'Domestic', NULL, 1, 1, '2026-04-01 02:43:44.173', NULL, NULL),
    (4, 'Dumbells and Weightplates', NULL, 1, 21, '2026-05-19 01:06:45.547', NULL, NULL);

SET IDENTITY_INSERT sub_group_1 OFF;
PRINT '✓ Inserted 4 records';

-- Step 7: Verify the data
SELECT * FROM sub_group_1 ORDER BY id;

-- Step 8: Note: You need to manually re-add foreign key constraints
-- based on what was originally there. Run this to see what was dropped:
SELECT 
    OBJECT_NAME(fk.parent_object_id) AS Table_Name,
    fk.name AS Constraint_Name,
    COL_NAME(fc.parent_object_id, fc.parent_column_id) AS Column_Name
FROM sys.foreign_keys fk
INNER JOIN sys.foreign_key_columns fc ON fk.object_id = fc.constraint_object_id
WHERE OBJECT_NAME(fk.referenced_object_id) = 'sub_group_1';
-- (This will now show no results since constraints are dropped)



ALTER TABLE items
ADD sub_group_3_id INT NULL;



-------------------26-05-2026-----------------------------------

IF NOT EXISTS (SELECT 1 FROM settings WHERE name = 'purchase_account_enabled')
BEGIN
    INSERT INTO settings (name, default_value, current_value, created_at, updated_by, updated_at, purchase_account_enabled)
    VALUES ('purchase_account_enabled', '0', '0', GETDATE(), NULL, NULL, 0);
    
    PRINT 'Setting row purchase_account_enabled added successfully';
END
ELSE
BEGIN
    PRINT 'Setting row purchase_account_enabled already exists';
END





select * from accounting

update accounting set name = 'Expense / Purchase Account' where id = 1

update accounting set name = 'Revenue / Sales Account' where id = 3

update accounting set name = 'GRNI Account' where id = 6


INSERT INTO accounting (
    name,
    account_code,
    account_name,
    is_active,
    created_by,
    created_at,
    updated_by,
    updated_at
)
VALUES (
    'Purchase Offset Account',
    NULL,
    NULL,
    1,
    1,
    GETDATE(), 
    NULL,
    NULL
);



ALTER TABLE accounting
ADD sort_order INT NULL;



UPDATE accounting
SET sort_order = 
    CASE name
        -- Purchase/Expense accounts (1-100 range)
        WHEN 'Expense / Purchase Account' THEN 10
        WHEN 'Purchase Offset Account' THEN 15
        WHEN 'GRNI Account' THEN 20
        WHEN 'Variance Account' THEN 25
        WHEN 'Price Difference Account' THEN 30
        WHEN 'Purchase Credit Account' THEN 35
        WHEN 'Purchase Credit Account - Foreign' THEN 40
        WHEN 'Purchase Credit Account - EU' THEN 45
        WHEN 'Expense Account - EU' THEN 50
        WHEN 'Expense Account - Foreign' THEN 55
        
        -- Inventory accounts (101-200 range)
        WHEN 'Inventory Account' THEN 110
        WHEN 'Cost of Goods Sold Account' THEN 120
        WHEN 'Negative Inventory Adjustment Account' THEN 130
        WHEN 'Inventory offset - Decrease Account' THEN 140
        WHEN 'Inventory offset - Increase Account' THEN 150
        WHEN 'Goods Clearing Account' THEN 160
        WHEN 'G/L Decrease Account' THEN 170
        WHEN 'G/L Increase Account' THEN 180
        
        -- Revenue/Sales accounts (201-300 range)
        WHEN 'Revenue / Sales Account' THEN 210
        WHEN 'Sales Returns Account' THEN 220
        WHEN 'Sales Credit Account' THEN 230
        WHEN 'Sales Credit Account - Foreign' THEN 240
        WHEN 'Sales Credit Account - EU' THEN 250
        WHEN 'Revenue Account - EU' THEN 260
        WHEN 'Reveune Account - Foreign' THEN 270
        
        -- Other accounts (301+ range)
        WHEN 'Exchange Rate Differences Account' THEN 310
        
        -- Default for any new accounts
        ELSE 999
    END
WHERE name IS NOT NULL;


-------------------------28-05-2026-------------------
ALTER TABLE sales_orders_items
ADD sold_price DECIMAL(18, 2) NULL DEFAULT 0;


-------------------------29-05-2026------------------------------------
DROP PROCEDURE IF EXISTS [dbo].[sp_CreateStockOpening];
GO

CREATE PROCEDURE [dbo].[sp_CreateStockOpening]
    @posting_date DATE,
    @document_date DATE,
    @document_no NVARCHAR(50),
    @ref_no NVARCHAR(100) = NULL,
    @price_source NVARCHAR(50) = 'Item Cost',
    @remarks TEXT = NULL,
    @journal_remark TEXT = NULL,
    @ref_no1 NVARCHAR(100) = NULL,
    @ref_no2 NVARCHAR(100) = NULL,
    @created_by INT,
    @items_json NVARCHAR(MAX),
    @stock_opening_id INT OUTPUT,
    @journal_id INT OUTPUT
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @total_amount DECIMAL(18,2) = 0;
    DECLARE @inventory_gl_account_id INT = 2273;  -- Stock in Hand - Inventory
    DECLARE @opening_balance_gl_account_id INT = 2272;  -- STOCK OPENING BALANCE

    BEGIN TRY
        BEGIN TRANSACTION;

        -- TEMP TABLE FOR ITEMS
        CREATE TABLE #TempItems (
            row_num INT IDENTITY(1,1),
            unique_id NVARCHAR(100),
            item_code NVARCHAR(50),
            item_name NVARCHAR(500),
            warehouse_code NVARCHAR(100),
            opening_balance DECIMAL(18,3),
            unit_price DECIMAL(18,3),
            total DECIMAL(18,3),
            batch NVARCHAR(100),
            item_id INT,
            warehouse_id INT
        );

        -- PARSE JSON
        INSERT INTO #TempItems (
            unique_id, item_code, item_name, warehouse_code,
            opening_balance, unit_price, total, batch
        )
        SELECT
            JSON_VALUE(value, '$.unique_id'),
            JSON_VALUE(value, '$.item_code'),
            JSON_VALUE(value, '$.item_name'),
            JSON_VALUE(value, '$.warehouse_code'),
            CAST(JSON_VALUE(value, '$.opening_balance') AS DECIMAL(18,3)),
            CAST(JSON_VALUE(value, '$.unit_price') AS DECIMAL(18,3)),
            CAST(JSON_VALUE(value, '$.total') AS DECIMAL(18,3)),
            JSON_VALUE(value, '$.batch')
        FROM OPENJSON(@items_json);

        -- Debug: Show what warehouse codes we received
        SELECT 'Received warehouse codes' as Debug, warehouse_code FROM #TempItems;

        -- MATCH ITEMS (using item_no)
        UPDATE t 
        SET t.item_id = i.id
        FROM #TempItems t
        INNER JOIN items i ON i.item_no = t.item_code;

        -- If no items matched, show error
        IF NOT EXISTS (SELECT 1 FROM #TempItems WHERE item_id IS NOT NULL)
        BEGIN
            DECLARE @sampleItem NVARCHAR(50);
            SELECT TOP 1 @sampleItem = item_code FROM #TempItems;
            RAISERROR('Item "%s" not found in items table', 16, 1, @sampleItem);
        END

        -- Calculate total = opening_balance * unit_price if not provided
        UPDATE #TempItems 
        SET total = opening_balance * unit_price
        WHERE item_id IS NOT NULL AND (total IS NULL OR total = 0);

        -- =============================================
        -- MATCH WAREHOUSES - IMPROVED VERSION
        -- =============================================
        -- Strategy 1: Match by warehouse_code directly
        UPDATE t 
        SET t.warehouse_id = w.id
        FROM #TempItems t
        INNER JOIN warehouses w ON w.warehouse_code = t.warehouse_code;

        -- Strategy 2: If not found, try matching by warehouse_name
        UPDATE t 
        SET t.warehouse_id = w.id
        FROM #TempItems t
        INNER JOIN warehouses w ON w.warehouse_name = t.warehouse_code
        WHERE t.warehouse_id IS NULL;

        -- Strategy 3: If not found, try partial match on warehouse_name (for cases like "Peedampalli" matching "Peedampalli")
        UPDATE t 
        SET t.warehouse_id = w.id
        FROM #TempItems t
        INNER JOIN warehouses w ON w.warehouse_name LIKE '%' + t.warehouse_code + '%'
        WHERE t.warehouse_id IS NULL;

        -- Strategy 4: If not found, try matching by warehouse_code in warehouse_name
        UPDATE t 
        SET t.warehouse_id = w.id
        FROM #TempItems t
        INNER JOIN warehouses w ON w.warehouse_name LIKE '%' + w.warehouse_code + '%'
        WHERE t.warehouse_id IS NULL AND t.warehouse_code = w.warehouse_code;

        -- Debug: Show warehouse matching results
        SELECT 'Warehouse matching results' as Debug, 
               t.warehouse_code as InputWarehouse, 
               t.warehouse_id,
               w.warehouse_code as FoundWarehouseCode,
               w.warehouse_name as FoundWarehouseName
        FROM #TempItems t
        LEFT JOIN warehouses w ON w.id = t.warehouse_id;

        -- If warehouse not found, use first active warehouse
        IF EXISTS (SELECT 1 FROM #TempItems WHERE warehouse_id IS NULL)
        BEGIN
            DECLARE @defaultWarehouse INT;
            SELECT TOP 1 @defaultWarehouse = id FROM warehouses WHERE is_active = 1;
            
            UPDATE #TempItems 
            SET warehouse_id = @defaultWarehouse
            WHERE warehouse_id IS NULL;
            
            -- Debug: Show which warehouse was used as default
            SELECT 'Using default warehouse' as Debug, @defaultWarehouse as DefaultWarehouseId;
        END

        -- CALCULATE TOTAL AMOUNT
        SELECT @total_amount = ISNULL(SUM(total), 0)
        FROM #TempItems
        WHERE item_id IS NOT NULL;

        -- =============================================
        -- INSERT STOCK OPENING HEADER
        -- =============================================
        INSERT INTO stock_opening (
            document_no, posting_date, document_date, ref_no, price_source,
            remarks, journal_remark, created_by, created_at, is_active
        )
        VALUES (
            @document_no, @posting_date, @document_date, @ref_no, @price_source,
            @remarks, @journal_remark, @created_by, GETDATE(), 1
        );

        SET @stock_opening_id = SCOPE_IDENTITY();

        -- =============================================
        -- INSERT STOCK OPENING ITEMS
        -- =============================================
        INSERT INTO stock_opening_items (
            stock_opening_id, item_id, warehouse_id, opening_balance, unit_price,
            total, account_id, quantity, created_by, created_at
        )
        SELECT
            @stock_opening_id,
            t.item_id,
            t.warehouse_id,
            t.opening_balance,
            t.unit_price,
            t.total,
            @inventory_gl_account_id,
            t.opening_balance,
            @created_by,
            GETDATE()
        FROM #TempItems t
        WHERE t.item_id IS NOT NULL;

        -- INSERT BATCHES (if batch provided)
        IF EXISTS (SELECT 1 FROM #TempItems WHERE batch IS NOT NULL AND batch != '')
        BEGIN
            INSERT INTO batches_setup (
                base_type, base_id, base_line_id, batch, qty,
                unit_cost, warehouse_id, is_active, created_by, created_at, item_id, remaining_qty
            )
            SELECT
                'stock_opening',
                @stock_opening_id,
                soi.id,
                t.batch,
                CAST(t.opening_balance AS INT),
                CAST(t.unit_price AS INT),
                t.warehouse_id,
                1,
                @created_by,
                GETDATE(),
                t.item_id,
                CAST(t.opening_balance AS INT)
            FROM #TempItems t
            INNER JOIN stock_opening_items soi 
                ON soi.stock_opening_id = @stock_opening_id 
                AND soi.item_id = t.item_id
            WHERE t.batch IS NOT NULL AND t.batch != '';
        END

        -- =============================================
        -- INSERT OR UPDATE STOCKS
        -- =============================================
        DECLARE @item_id INT, @warehouse_id INT, @qty DECIMAL(18,3), @price DECIMAL(18,3), @total DECIMAL(18,3);
        
        DECLARE stock_cursor CURSOR FOR
        SELECT item_id, warehouse_id, opening_balance, unit_price, total
        FROM #TempItems
        WHERE item_id IS NOT NULL;
        
        OPEN stock_cursor;
        
        FETCH NEXT FROM stock_cursor INTO @item_id, @warehouse_id, @qty, @price, @total;
        
        WHILE @@FETCH_STATUS = 0
        BEGIN
            -- Check if stock record exists for this item and warehouse
            IF EXISTS (SELECT 1 FROM stocks WHERE item_id = @item_id AND warehouse_id = @warehouse_id AND document_type = 'open_stockbalance')
            BEGIN
                -- Update existing stock: Add to existing quantity and update average cost
                UPDATE stocks 
                SET 
                    in_qty = ISNULL(in_qty, 0) + @qty,
                    total_cost = ISNULL(total_cost, 0) + @total,
                    stock_available = ISNULL(stock_available, 0) + @qty,
                    stock_price = (ISNULL(total_cost, 0) + @total) / (ISNULL(in_qty, 0) + @qty),  -- Weighted average
                    updated_by = @created_by,
                    updated_at = GETDATE()
                WHERE item_id = @item_id AND warehouse_id = @warehouse_id AND document_type = 'open_stockbalance';
            END
            ELSE
            BEGIN
                -- Insert new stock record
                INSERT INTO stocks (
                    item_id, warehouse_id, document_date, posting_date, document_type,
                    document_id, document_no, in_qty, stock_price, total_cost,
                    created_by, created_at, stock_available, item_cost
                )
                VALUES (
                    @item_id,
                    @warehouse_id,
                    @document_date,
                    @posting_date,
                    'open_stockbalance',
                    @stock_opening_id,
                    @document_no,
                    @qty,
                    @price,
                    @total,
                    @created_by,
                    GETDATE(),
                    @qty,
                    @price
                );
            END
            
            FETCH NEXT FROM stock_cursor INTO @item_id, @warehouse_id, @qty, @price, @total;
        END
        
        CLOSE stock_cursor;
        DEALLOCATE stock_cursor;

        -- =============================================
        -- CREATE JOURNAL ENTRY
        -- =============================================
        IF @total_amount > 0
        BEGIN
            DECLARE @next_journal_no INT;
            SELECT @next_journal_no = ISNULL(MAX(journal_no), 0) + 1 FROM journal_entry;

            INSERT INTO journal_entry (
                journal_no, posting_date, document_date, remarks, origin, origin_no,
                ref1, total_amount, is_active, created_by, created_at
            )
            VALUES (
                @next_journal_no, @posting_date, @document_date,
                'Open Stock Balance', 'OB', @stock_opening_id,
                'Journal-Open Stock Balance - ' + @document_no,
                @total_amount, 1, @created_by, GETDATE()
            );

            SET @journal_id = SCOPE_IDENTITY();

            UPDATE stock_opening SET journal_id = @journal_id WHERE id = @stock_opening_id;

            -- Debit entry to Inventory Account (Stock in Hand)
            INSERT INTO journal_entry_accounting (
                journal_id, gl_account_id, debit, credit, created_by, created_at, remarks
            )
            VALUES (
                @journal_id,
                @inventory_gl_account_id,
                @total_amount,
                0,
                @created_by,
                GETDATE(),
                'Stock Opening Debit - Inventory'
            );

            -- Credit entry to Opening Balance Account
            INSERT INTO journal_entry_accounting (
                journal_id, gl_account_id, debit, credit, created_by, created_at, remarks
            )
            VALUES (
                @journal_id,
                @opening_balance_gl_account_id,
                0,
                @total_amount,
                @created_by,
                GETDATE(),
                'Stock Opening Credit - Opening Balance'
            );
        END

        -- CLEANUP
        DROP TABLE #TempItems;

        COMMIT TRANSACTION;

        -- Return success
        SELECT 
            @stock_opening_id AS stock_opening_id,
            ISNULL(@journal_id, 0) AS journal_id,
            'success' AS status,
            'Stock Opening created successfully with journal entry' AS message;

    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;

        IF OBJECT_ID('tempdb..#TempItems') IS NOT NULL 
            DROP TABLE #TempItems;
            
        IF CURSOR_STATUS('global', 'stock_cursor') >= 0
        BEGIN
            CLOSE stock_cursor;
            DEALLOCATE stock_cursor;
        END

        SELECT
            'error' AS status,
            ERROR_MESSAGE() AS message,
            ERROR_NUMBER() AS error_number,
            ERROR_LINE() AS error_line;
    END CATCH
END;
GO




------------------------------------------19-06-2026-------------------------------------------------------------

		INSERT INTO menu_settings (
    name,
    current_name,
    type,
    url,
    icon,
    parent_id,
    sort_order,
    created_at,
    updated_by,
    updated_at,
    category_id,
    is_approval,
    is_serial_no
)
VALUES (
    'Stock In/Out Reports',
    NULL,
    'item',
    'reports/stock-in-out-reports',
    'feather icon-list',
    9,
    null,
    GETDATE(),
    NULL,
    NULL,
    NULL,
    0,
    NULL
);


-------------------------------26-06-2026----------------------

ALTER TABLE journal_entry_accounting
ADD
    debit_fc DECIMAL(18,9) NULL,
    credit_fc DECIMAL(18,9) NULL;

    ----------------------30-06-2026---------------------------------

    ALTER TABLE bp_opening_items
   ADD sales_emp_id INT NULL,
    branch_id INT NULL;


    ---------------------------------------02-07-2026---------------------------------------
    

ALTER TABLE sales_enquiry
ADD referred_by NVARCHAR(255) NULL;

ALTER TABLE sales_enquiry
ADD referral_contact NVARCHAR(255) NULL;



ALTER TABLE sales_enquiry_items
ADD sold_price DECIMAL(18,3) NULL DEFAULT 0;




ALTER TABLE sales_enquiry_items
ADD is_deleted BIT NULL DEFAULT 0;

UPDATE sales_enquiry_items
SET is_deleted = 0
WHERE is_deleted IS NULL;


ALTER TABLE sales_quotation 
ADD tele_caller_name NVARCHAR(255) NULL,
    referred_by NVARCHAR(255) NULL,
    referral_contact NVARCHAR(255) NULL;

    ALTER TABLE sales_orders 
ADD tele_caller_name NVARCHAR(255) NULL,
    referred_by NVARCHAR(255) NULL,
    referral_contact NVARCHAR(255) NULL;


    -----04-07-2026--------------------

    ALTER TABLE sales_enquiry
ADD 
    special_discount_percent FLOAT NULL,
    special_discount FLOAT NULL;


    --------07--07-2026------------------------
    ALTER TABLE journal_entry ADD journal_remarks NVARCHAR(MAX) NULL;

    --------------------08-07-2026-----------------------------
    ALTER TABLE sales_orders ADD future_gst_no NVARCHAR(50) NULL;

    ALTER TABLE sales_orders ADD attach_document_type NVARCHAR(50) NULL;


---------------------------09-07-2026-----------------------------
ALTER TABLE incoming_payments ADD branch_id INT NULL;

ALTER TABLE incoming_payments ADD sales_emp_id INT NULL;


---------------------14-07-2026----------------------------------------

ALTER TABLE sales_orders ADD tax_rate_id INT NULL;

-----14-07-2026--------------------------------

ALTER TABLE sales_quotation_items
ADD sold_price DECIMAL(18, 3) NULL;



-----16-07-2026-------------------

CREATE TABLE batch_transfer_log (
  id INT IDENTITY(1,1) PRIMARY KEY,
  batch_id INT NOT NULL,
  from_warehouse_id INT NOT NULL,
  to_warehouse_id INT NOT NULL,
  transfer_id INT NOT NULL,
  quantity INT NOT NULL,
  created_by INT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT GETDATE()
);

ALTER TABLE batch_transfer_log
ADD 
  source_batch_id INT NULL,
  new_batch_id INT NULL,
  transfer_type NVARCHAR(20) NULL,
  batch_number NVARCHAR(100) NULL;

  ALTER TABLE batch_transfer_log
ADD item_id INT NULL;


ALTER TABLE batch_transfer_log 
ALTER COLUMN batch_id INT NULL;

-------------------------18-07-2026-----------------
ALTER TABLE gl_opening
ADD opening_balance_account_id INT NULL;


ALTER TABLE gl_opening_items
ADD gl_account_id INT NULL;

ALTER TABLE gl_opening
ADD journal_id INT NULL;



---internal reconcillation table---

-- =========================================================
-- Table: internal_reconciliation (header/parent table)
-- =========================================================
CREATE TABLE internal_reconciliation (
    id                        INT IDENTITY(1,1) PRIMARY KEY,
    reconcile_no              NVARCHAR(50)      NOT NULL DEFAULT '0',
    bp_type                   NVARCHAR(50)      NOT NULL DEFAULT 'Customer',
    bp_id                     INT               NULL,
    bp_name                   NVARCHAR(255)     NULL,
    reconciliation_currency   NVARCHAR(10)      NOT NULL DEFAULT 'OMR',
    reconciliation_date       DATE              NULL,
    review_notes              NVARCHAR(MAX)     NULL,
    total_reconciled          DECIMAL(18,3)     NOT NULL DEFAULT 0,
    status                    NVARCHAR(20)      NOT NULL DEFAULT 'Open',
    journal_id                INT               NULL,
    created_by                INT               NULL,
    created_at                DATETIME          NOT NULL DEFAULT GETDATE(),
    updated_by                INT               NULL,
    updated_at                DATETIME          NULL
);
GO

-- Optional but recommended: FK to journal_entry (used in getById's LEFT JOIN)
ALTER TABLE internal_reconciliation
    ADD CONSTRAINT FK_internal_reconciliation_journal_entry
    FOREIGN KEY (journal_id) REFERENCES journal_entry(id);
GO

-- Helpful indexes
CREATE INDEX IX_internal_reconciliation_reconcile_no ON internal_reconciliation(reconcile_no);
CREATE INDEX IX_internal_reconciliation_status ON internal_reconciliation(status);
CREATE INDEX IX_internal_reconciliation_date ON internal_reconciliation(reconciliation_date);
GO


-- =========================================================
-- Table: internal_reconciliation_items (child/line items)
-- =========================================================
CREATE TABLE internal_reconciliation_items (
    id                    INT IDENTITY(1,1) PRIMARY KEY,
    parent_id             INT               NOT NULL,
    origin                NVARCHAR(50)      NULL,        -- e.g. 'OB', 'SI', 'PI', 'JV', 'BP_OPENING'
    origin_no             NVARCHAR(50)      NULL,
    posting_date          DATE              NULL,
    amount                DECIMAL(18,3)     NOT NULL DEFAULT 0,
    balance_due           DECIMAL(18,3)     NOT NULL DEFAULT 0,
    amount_to_reconcile   DECIMAL(18,3)     NOT NULL DEFAULT 0,
    details               NVARCHAR(MAX)     NULL,
    selected              BIT               NOT NULL DEFAULT 0,

    CONSTRAINT FK_internal_reconciliation_items_parent
        FOREIGN KEY (parent_id) REFERENCES internal_reconciliation(id)
        ON DELETE CASCADE
);
GO

-- Helpful indexes
CREATE INDEX IX_internal_reconciliation_items_parent_id ON internal_reconciliation_items(parent_id);
CREATE INDEX IX_internal_reconciliation_items_origin ON internal_reconciliation_items(origin);
GO


ALTER TABLE sales_invoice ADD is_internal_reconsilation BIT NOT NULL DEFAULT 0;
ALTER TABLE purchase_invoice ADD is_internal_reconsilation BIT NOT NULL DEFAULT 0;

ALTER TABLE journal_entry_accounting ADD is_internal_reconsilation BIT NOT NULL DEFAULT 0;


ALTER TABLE sales_invoice 
ADD base_id INT NULL,
    base_line_id INT NULL;

ALTER TABLE purchase_invoice 
ADD base_id INT NULL,
    base_line_id INT NULL;


    
	ALTER TABLE journal_entry_accounting 
ADD 
    base_id INT NULL,
    base_line_id INT NULL,
    balance_amount DECIMAL(18,3) NULL;


    ALTER TABLE businesspartners
ADD branch_showroom_id INT NULL;


-------------20-07-2026------------------------------
USE [energy_db]
GO

-- =========================================================
-- Table: material_receipt
-- =========================================================
IF OBJECT_ID('dbo.material_receipt', 'U') IS NOT NULL
    DROP TABLE dbo.material_receipt;
GO

CREATE TABLE dbo.material_receipt (
    id                  INT IDENTITY(1,1) PRIMARY KEY,
    receipt_no          INT NULL,
    status              NVARCHAR(50) NULL,
    receipt_date        DATE NULL,
    posting_date        DATE NULL,
    document_date       DATE NULL,
    name                NVARCHAR(MAX) NULL,
    price_list_id       INT NULL,
    ref1                NVARCHAR(50) NULL,
    ref2                NVARCHAR(50) NULL,
    total               FLOAT NULL,
    remarks             TEXT NULL,
    journal_id          INT NULL,
    journal_remark      NVARCHAR(50) NULL,
    bp_project_id       INT NULL,
    is_active           TINYINT NULL DEFAULT 1,
    bp_type             NVARCHAR(50) NULL,
    vendor_id           INT NULL,
    vendor_name         NVARCHAR(255) NULL,
    contact_person_id   NVARCHAR(50) NULL,
    created_by          INT NULL,
    created_at          DATETIME NULL DEFAULT GETDATE(),
    updated_by          INT NULL,
    updated_at          DATETIME NULL
);
GO

CREATE INDEX IX_material_receipt_receipt_no ON dbo.material_receipt(receipt_no);
CREATE INDEX IX_material_receipt_receipt_date ON dbo.material_receipt(receipt_date);
CREATE INDEX IX_material_receipt_status ON dbo.material_receipt(status);
GO

-- =========================================================
-- Table: material_receipt_items
-- =========================================================
IF OBJECT_ID('dbo.material_receipt_items', 'U') IS NOT NULL
    DROP TABLE dbo.material_receipt_items;
GO

CREATE TABLE dbo.material_receipt_items (
    id                      INT IDENTITY(1,1) PRIMARY KEY,
    parent_id               INT NULL,
    item_id                 INT NULL,
    quantity                FLOAT NULL,
    unit_price              FLOAT NULL,
    total                   FLOAT NULL,
    warehouse_id            INT NULL,
    inventory_account_id    INT NULL,
    item_cost               FLOAT NULL,
    uom_code                NVARCHAR(50) NULL,
    cost_center_id          INT NULL,
    remarks                 TEXT NULL,
    status                  INT NULL,
    remaining_qty           INT NULL,
    order_id                INT NULL,
    base_type               NVARCHAR(50) NULL,
    base_id                 INT NULL,
    base_line_id            INT NULL,
    bp_project_id           INT NULL,
    created_by              INT NULL,
    created_at              DATETIME NULL DEFAULT GETDATE(),
    updated_by              INT NULL,
    updated_at              DATETIME NULL,
    CONSTRAINT FK_material_receipt_items_parent
        FOREIGN KEY (parent_id) REFERENCES dbo.material_receipt(id)
);
GO

CREATE INDEX IX_material_receipt_items_parent_id ON dbo.material_receipt_items(parent_id);
CREATE INDEX IX_material_receipt_items_item_id ON dbo.material_receipt_items(item_id);
GO


-----------------------21-07-2026--------------------------
ALTER TABLE journal_entry
ADD payment_on_account BIT NULL;



-----------------------------------24-07-2026----------------------------------



ALTER TABLE sales_adv_payment_items
ADD selling_price FLOAT NULL,
    mrp_unit_price FLOAT NULL;


    ALTER TABLE outgoing_payments_items ADD branch_id INT NULL;



    ---Reports---


    

INSERT INTO menu_settings
(

    name,
    current_name,
    type,
    url,
    icon,
    parent_id,
    sort_order,
    created_at,
    updated_by,
    updated_at,
    category_id,
    is_approval,
    is_serial_no
)
VALUES
(
    
    'Enquiry Reports',
    NULL,
    'collapse',
    NULL,
    'feather icon-list',
    6,
    1,                          
    GETDATE(),
    NULL,
    NULL,
    0,
    NULL,
    NULL
);




INSERT INTO menu_settings
(

    name,
    current_name,
    type,
    url,
    icon,
    parent_id,
    sort_order,
    created_at,
    updated_by,
    updated_at,
    category_id,
    is_approval,
    is_serial_no
)
VALUES
(

    'Enquiry Closed Calls',
    'Enquiry Closed Calls',
    'item',
    'reports/enquiry-closed-calls',
    'feather icon-list',
    8241,
    NULL,
    GETDATE(),
    NULL,
    NULL,
    0,
    0,
    NULL
);


----------------------29-07-2026---------------------
INSERT INTO menu_settings (
    name,
    current_name,
    type,
    url,
    icon,
    parent_id,
    sort_order,
    created_at,
    updated_by,
    updated_at,
    category_id,
    is_approval,
    is_serial_no
) VALUES (
    'Showroom Source Wise Combined',
    'Showroom Source Wise Combined',
    'item',
    'reports/showroom-source-wise-combined',
    'feather icon-pie-chart',
    9,
    NULL,
    GETDATE(),
    NULL,
    NULL,
    0,
    0,
    NULL
);


ALTER TABLE sales_creditmemo 
ADD is_internal_reconsilation BIT NOT NULL DEFAULT 0;


ALTER TABLE sales_adv_pay 
ADD is_internal_reconsilation BIT NOT NULL DEFAULT 0;


ALTER TABLE sales_creditmemo ADD customer_order_no NVARCHAR(100) NULL;


-------06-08-2026------------------------------------
ALTER TABLE contra
ADD footer_remarks NVARCHAR(MAX) NULL;


---------------------07-08-2026--------------------------------

ALTER TABLE journal_entry_accounting
ADD branch_id INT NULL;