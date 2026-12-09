



-- Sales Tables
ALTER TABLE sales_adv_payment_items
ADD is_deleted BIT NOT NULL DEFAULT 0;

ALTER TABLE sales_creditmemo_items
ADD is_deleted BIT NOT NULL DEFAULT 0;

ALTER TABLE sales_delivery_items
ADD is_deleted BIT NOT NULL DEFAULT 0;

ALTER TABLE sales_enquiry_items
ADD is_deleted BIT NOT NULL DEFAULT 0;

ALTER TABLE sales_orders_items
ADD is_deleted BIT NOT NULL DEFAULT 0;

ALTER TABLE sales_quotation_items
ADD is_deleted BIT NOT NULL DEFAULT 0;

ALTER TABLE sales_returnrequest_items
ADD is_deleted BIT NOT NULL DEFAULT 0;

ALTER TABLE sales_invoice_items
ADD is_deleted BIT NOT NULL DEFAULT 0;

-- Purchase Tables
ALTER TABLE purchase_orders_items
ADD is_deleted BIT NOT NULL DEFAULT 0;

ALTER TABLE purchase_advancepay_items
ADD is_deleted BIT NOT NULL DEFAULT 0;

ALTER TABLE purchase_creditmemo_items
ADD is_deleted BIT NOT NULL DEFAULT 0;

ALTER TABLE purchase_enquiry_items
ADD is_deleted BIT NOT NULL DEFAULT 0;

ALTER TABLE purchase_indents_items
ADD is_deleted BIT NOT NULL DEFAULT 0;

ALTER TABLE purchase_invoice_items
ADD is_deleted BIT NOT NULL DEFAULT 0;

ALTER TABLE purchase_quotation_items
ADD is_deleted BIT NOT NULL DEFAULT 0;

ALTER TABLE purchase_return_items
ADD is_deleted BIT NOT NULL DEFAULT 0;

----10-07-2025---(Item Cost field queries)

ALTER TABLE sales_creditmemo_items 
ADD item_cost FLOAT NULL;


ALTER TABLE sales_delivery_items 
ADD item_cost FLOAT NULL;

ALTER TABLE sales_invoice_items 
ADD item_cost FLOAT NULL;

ALTER TABLE sales_returnrequest_items 
ADD item_cost FLOAT NULL;  



-----------------------------------------------10-09-2025--------------------------------------------------------------


ALTER TABLE leaves ADD
    is_payable_leave BIT DEFAULT 0,
    remarks NVARCHAR(500) NULL,
    max_monthly_apply INT NULL,
    min_continuous INT NULL,
    max_continuous INT NULL,
    min_conti_dur_prob INT NULL,
    max_conti_dur_prob INT NULL,
    effective_from DATE NULL,
    is_carry_fwd_nextyear BIT DEFAULT 0,
    max_leave_carry_fwd INT NULL;


    ---------------------10-10-2025----------------------------------------------------------------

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
                         
    'Employee Type',                
    NULL,                            
    'item',                          
    'masters/employee-type',          
    'feather icon-list',            
    3,                               
    34,                               
    GETDATE(),                       
    NULL,                             
    NULL,                             
    NULL,                          
    0,                               
    0                                
);



-----Newly Added Employee Table Queries(10-10-2025)---------


	CREATE TABLE employee_leave_details (
    id INT IDENTITY(1,1) PRIMARY KEY,
    employee_id INT NOT NULL,
    leave_id INT NOT NULL,
    total_leaves DECIMAL(10,2) NULL,
    remarks NVARCHAR(MAX) NULL,
    created_by INT NOT NULL,
    created_at DATETIME NOT NULL DEFAULT GETDATE(),
    updated_by INT NULL,
    updated_at DATETIME NULL,
    FOREIGN KEY (employee_id) REFERENCES employee(id) ON DELETE CASCADE,
    FOREIGN KEY (leave_id) REFERENCES leaves(id)
);

-- Create index 
CREATE INDEX idx_employee_leave_details_employee_id ON employee_leave_details(employee_id);
CREATE INDEX idx_employee_leave_details_leave_id ON employee_leave_details(leave_id);


CREATE TABLE employee_dependants (
    id INT IDENTITY(1,1) PRIMARY KEY,
    employee_id INT NOT NULL,
    relationship_type NVARCHAR(50) NOT NULL,
    full_name NVARCHAR(255) NOT NULL,
    passport_no NVARCHAR(100) NULL,
    passport_exp_date DATE NULL,
    passport_issue_date DATE NULL,
    visa_no NVARCHAR(100) NULL,
    visa_date DATE NULL,
    visa_expire_date DATE NULL,
    created_by INT NOT NULL,
    created_at DATETIME NOT NULL DEFAULT GETDATE(),
    updated_by INT NULL,
    updated_at DATETIME NULL,
    FOREIGN KEY (employee_id) REFERENCES employee(id) ON DELETE CASCADE
);

-- Create index 
CREATE INDEX idx_employee_dependants_employee_id ON employee_dependants(employee_id);
CREATE INDEX idx_employee_dependants_relationship ON employee_dependants(relationship_type);



CREATE TABLE employee_trainings (
    id INT IDENTITY(1,1) PRIMARY KEY,
    employee_id INT NOT NULL,
    training_name NVARCHAR(255) NOT NULL,
    training_date DATE NULL,
    training_type NVARCHAR(50) NULL,
    certificate_name NVARCHAR(255) NULL,
    certificate_date DATE NULL,
    certificate_no NVARCHAR(100) NULL,
    certificate_expire_date DATE NULL,
    created_by INT NOT NULL,
    created_at DATETIME NOT NULL DEFAULT GETDATE(),
    updated_by INT NULL,
    updated_at DATETIME NULL,
    FOREIGN KEY (employee_id) REFERENCES employee(id) ON DELETE CASCADE
);

-- Create index
CREATE INDEX idx_employee_trainings_employee_id ON employee_trainings(employee_id);
CREATE INDEX idx_employee_trainings_training_date ON employee_trainings(training_date);
CREATE INDEX idx_employee_trainings_training_type ON employee_trainings(training_type);



CREATE TABLE employee_other_cards (
    id INT IDENTITY(1,1) PRIMARY KEY,
    employee_id INT NOT NULL,
    card_type NVARCHAR(50) NULL,
    card_name NVARCHAR(255) NULL,
    card_no NVARCHAR(100) NULL,
    issue_date DATE NULL,
    expire_date DATE NULL,
    created_by INT NOT NULL,
    created_at DATETIME NOT NULL DEFAULT GETDATE(),
    updated_by INT NULL,
    updated_at DATETIME NULL,
    FOREIGN KEY (employee_id) REFERENCES employee(id) ON DELETE CASCADE
);

-- Create index 
CREATE INDEX idx_employee_other_cards_employee_id ON employee_other_cards(employee_id);
CREATE INDEX idx_employee_other_cards_card_type ON employee_other_cards(card_type);
CREATE INDEX idx_employee_other_cards_expire_date ON employee_other_cards(expire_date);



CREATE TABLE employee_increment_details (
    id INT IDENTITY(1,1) PRIMARY KEY,
    employee_id INT NOT NULL,
    effective_date DATE NOT NULL,
    pay_element_id INT NOT NULL,
    increment_amount DECIMAL(15,2) NULL,
    remarks NVARCHAR(MAX) NULL,
    created_by INT NOT NULL,
    created_at DATETIME NOT NULL DEFAULT GETDATE(),
    updated_by INT NULL,
    updated_at DATETIME NULL,
    FOREIGN KEY (employee_id) REFERENCES employee(id) ON DELETE CASCADE,
    FOREIGN KEY (pay_element_id) REFERENCES pay_elements(id)
);

-- Create index 
CREATE INDEX idx_employee_increment_details_employee_id ON employee_increment_details(employee_id);
CREATE INDEX idx_employee_increment_details_pay_element_id ON employee_increment_details(pay_element_id);
CREATE INDEX idx_employee_increment_details_effective_date ON employee_increment_details(effective_date);



ALTER TABLE employee 
ADD visa_no NVARCHAR(100) NULL,
    visa_date DATE NULL,
    visa_expire_date DATE NULL,
    lc_designation NVARCHAR(255) NULL;


---------------------------------------------------------11-10-2025------------------------------------

	ALTER TABLE employee_increment_details ADD pay_element_name NVARCHAR(255) NULL;
	CREATE INDEX idx_employee_increment_details_pay_element_name ON employee_increment_details(pay_element_name);

    ---------------------------------------------------------16-10-2025------------------------------------
-----GENERAL LEDGER MENU-----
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
  
    'General Ledger', 
    NULL,
    'item',
    'reports/general-ledger', 
    'feather icon-list', 
    9, 
    16, 
    GETDATE(),
    NULL,
    NULL,
    NULL,
    0,
    NULL
);

-------17-10-2025------------------

--STOCK MOVEMENT MENU-----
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
    'Stock Movement',
    NULL,
    'item',
    'reports/stock-movement',
    'feather icon-list',
    9,
    17, 
    GETDATE(),
    NULL,
    NULL,
    NULL,
    0,
    NULL
);



---------------------------18-10-2025-------------------------------


ALTER TABLE purchase_advancepay ADD due_date DATE;

ALTER TABLE purchase_comparequote ADD due_date DATE;

ALTER TABLE purchase_creditmemo ADD due_date DATE;

ALTER TABLE purchase_enquiry ADD due_date DATE;

ALTER TABLE purchase_indents ADD due_date DATE;


ALTER TABLE purchase_invoice ADD due_date DATE;


ALTER TABLE purchase_orders ADD due_date DATE;

ALTER TABLE purchase_quotation ADD due_date DATE;


ALTER TABLE purchase_receipt ADD due_date DATE;

ALTER TABLE purchase_requests ADD due_date DATE;

ALTER TABLE purchase_return ADD due_date DATE;

ALTER TABLE sales_quotation ADD due_date DATE;

ALTER TABLE sales_enquiry ADD due_date DATE;

ALTER TABLE sales_orders ADD due_date DATE;

ALTER TABLE sales_delivery ADD due_date DATE;


ALTER TABLE sales_returnrequest ADD due_date DATE;


ALTER TABLE sales_invoice ADD due_date DATE;


ALTER TABLE sales_creditmemo ADD due_date DATE;


ALTER TABLE sales_adv_pay ADD due_date DATE;

-------------------23-10-2025-------------------------------

ALTER TABLE bp_project 
ADD project_value DECIMAL(18, 2) NULL;


ALTER TABLE bp_project 
ADD scope_of_supply NVARCHAR(MAX) NULL;

ALTER TABLE items 
ADD msdc NVARCHAR(255) NULL;

ALTER TABLE uom_groups 
ADD unit_of_measurement NVARCHAR(255) NULL;

ALTER TABLE sales_returnrequest 
ADD reason_id INT NULL;


ALTER TABLE sales_returnrequest 
ADD narration NVARCHAR(MAX) NULL;

ALTER TABLE sales_creditmemo 
ADD reason_id INT NULL;


ALTER TABLE sales_creditmemo 
ADD narration NVARCHAR(MAX) NULL;

ALTER TABLE sales_quotation 
ADD lead_time NVARCHAR(255) NULL;

ALTER TABLE sales_quotation_items 
ADD standard_price FLOAT NULL;

ALTER TABLE sales_quotation_items 
ADD profit_percent FLOAT NULL;


-------30-10-2025--------------------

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
    'Contra',
    NULL,
    'item',
    'finance/contra',
    'feather icon-list',
    105,  
    6,    
    GETDATE(),
    NULL,
    NULL,
    NULL,
    NULL,
    1
);



---CONTRA TABLE----
CREATE TABLE contra (
    id INT IDENTITY(1,1) PRIMARY KEY,
    contra_no INT NOT NULL,
    posting_date DATE,
    due_date DATE,
    document_date DATE,
    remarks TEXT,
    origin NVARCHAR(10),
    origin_no INT,
    trans_no INT,
    trans_code NVARCHAR(50),
    bp_project_id INT,
    is_active TINYINT DEFAULT 1,
    created_by INT,
    created_at DATETIME DEFAULT GETDATE(),
    updated_by INT,
    updated_at DATETIME DEFAULT GETDATE(),
    ref1 NVARCHAR(255),
    ref2 NVARCHAR(255),
    ref3 NVARCHAR(255),
    total_amount FLOAT,
    is_revese_date BIT DEFAULT 0,
    revese_date DATE,
    status NVARCHAR(50) DEFAULT 'Active',
    branch_id INT
);


CREATE INDEX idx_contra_contra_no ON contra(contra_no);
CREATE INDEX idx_contra_document_date ON contra(document_date);
CREATE INDEX idx_contra_posting_date ON contra(posting_date);
CREATE INDEX idx_contra_origin ON contra(origin);
CREATE INDEX idx_contra_status ON contra(status);
CREATE INDEX idx_contra_bp_project_id ON contra(bp_project_id);

----CONTRA ACCOUNTING---
CREATE TABLE contra_accounting (
    id INT IDENTITY(1,1) PRIMARY KEY,
    contra_id INT NOT NULL,
    gl_account_id INT NOT NULL,
    debit FLOAT,
    credit FLOAT,
    tax_amount FLOAT,
    gross_value FLOAT,
    bas_amount FLOAT,
    remarks TEXT,
    created_by INT,
    created_at DATETIME DEFAULT GETDATE(),
    updated_by INT,
    updated_at DATETIME DEFAULT GETDATE(),
    debit_sc FLOAT,
    credit_sc FLOAT,
    lc_currency_id INT,
    sc_currency_id INT,
    cost_head_1 INT,
    cost_head_2 INT,
    cost_head_3 INT,
    cost_head_4 INT,
    cost_head_5 INT,
    cost_head_1_type NVARCHAR(50),
    cost_head_2_type NVARCHAR(50),
    cost_head_3_type NVARCHAR(50),
    cost_head_4_type NVARCHAR(50),
    cost_head_5_type NVARCHAR(50),
    reconcile_status NVARCHAR(50)
);


CREATE INDEX idx_contra_accounting_contra_id ON contra_accounting(contra_id);
CREATE INDEX idx_contra_accounting_gl_account_id ON contra_accounting(gl_account_id);
CREATE INDEX idx_contra_accounting_reconcile_status ON contra_accounting(reconcile_status);
CREATE INDEX idx_contra_accounting_cost_heads ON contra_accounting(cost_head_1, cost_head_2, cost_head_3);

ALTER TABLE chart_accounts 
ADD account_type NVARCHAR(50) NULL;

ALTER TABLE chart_accounts 
ADD currency_id INT NULL;

ALTER TABLE chart_accounts 
ALTER COLUMN account_type NVARCHAR(100) NULL;


---------------------------------20-11-2025------------------------------------
ALTER TABLE sales_quotation 
ADD terms_conditions NVARCHAR(MAX) NULL;


ALTER TABLE sales_quotation_items 
ADD technical_specification NVARCHAR(MAX) NULL;


ALTER TABLE sales_enquiry 
ADD narration NVARCHAR(MAX) NULL;


ALTER TABLE sales_enquiry_items 
ADD technical_specification NVARCHAR(MAX) NULL;

ALTER TABLE sales_quotation
ADD narration NVARCHAR(MAX) NULL;


ALTER TABLE sales_orders
ADD narration NVARCHAR(MAX) NULL;

ALTER TABLE sales_delivery
ADD narration NVARCHAR(MAX) NULL;

ALTER TABLE sales_invoice
ADD narration NVARCHAR(MAX) NULL;



ALTER TABLE sales_adv_pay
ADD narration NVARCHAR(MAX) NULL;


---------------------------29-11-2025-----------------------
ALTER TABLE purchase_orders ADD other_reference NVARCHAR(100) NULL;


ALTER TABLE purchase_quotation ADD inco_terms NVARCHAR(100) NULL;


-----------------------------01-12-2025-------------------------------

ALTER TABLE sales_orders_items 
ADD revision_rate DECIMAL(18, 5) NULL DEFAULT 0;



ALTER TABLE purchase_orders_items 
ADD revision_rate FLOAT NULL DEFAULT 0;


----------------------------04-12-2025------------------------------------
  ALTER TABLE purchase_enquiry 
    ADD purchase_type NVARCHAR(50) NULL;

    ALTER TABLE purchase_quotation 
    ADD purchase_type NVARCHAR(50) NULL;

    	ALTER TABLE purchase_comparequote 
    ADD purchase_type NVARCHAR(50) NULL;

    --------09-12-2025-----------------------------

    ALTER TABLE sales_orders
ADD convert_currency_id INT NULL;


---------------25-12-2025------------------------
ALTER TABLE sales_adv_pay 
ADD print_type_id INT NULL,
    print_type_name NVARCHAR(100) NULL;

    	ALTER TABLE purchase_advancepay 
ADD print_type_id INT NULL,
    print_type_name NVARCHAR(100) NULL;
