
30/10/2025

ALTER TABLE payment_check
ADD type VARCHAR(255);

ALTER TABLE outgoing_payments_items
ADD
    cost_head_1 INT NULL,
    cost_head_2 INT NULL,
    cost_head_3 INT NULL,
    cost_head_4 INT NULL,
    cost_head_5 INT NULL,
    cost_head_1_type NVARCHAR(50) NULL,
    cost_head_2_type NVARCHAR(50) NULL,
    cost_head_3_type NVARCHAR(50) NULL,
    cost_head_4_type NVARCHAR(50) NULL,
    cost_head_5_type NVARCHAR(50) NULL;


	ALTER TABLE bank_reconciliation_items
ADD
    cleared_date date NULL;

    
    1/11/2025

    ALTER TABLE incoming_payments_items
ADD
    cost_head_1 INT NULL,
    cost_head_2 INT NULL,
    cost_head_3 INT NULL,
    cost_head_4 INT NULL,
    cost_head_5 INT NULL,
    cost_head_1_type NVARCHAR(50) NULL,
    cost_head_2_type NVARCHAR(50) NULL,
    cost_head_3_type NVARCHAR(50) NULL,
    cost_head_4_type NVARCHAR(50) NULL,
    cost_head_5_type NVARCHAR(50) NULL;

	ALTER TABLE pm_check_details
ADD
    cleared_date date NULL;

    	ALTER TABLE payment_check
ADD
    cleared_date date NULL;


    	ALTER TABLE payment_check
ADD
    base_type varchar(20) NULL;

	ALTER TABLE payment_check
ADD
    base_id Int NULL;

    03/11/2025
    ALTER TABLE pm_check_details
ALTER COLUMN country_id int null;




09/12/2025

ALTER TABLE material_receipt
ADD 
    bp_type NVARCHAR(50) NULL,
    vendor_id INT NULL,
    vendor_name NVARCHAR(255) NULL,
    contact_person_id NVARCHAR(50) NULL;


	ALTER TABLE material_issue
ADD 
    bp_type NVARCHAR(50) NULL,
    vendor_id INT NULL,
    vendor_name NVARCHAR(255) NULL,
    contact_person_id NVARCHAR(50) NULL;


    12/12/2025

    USE [mazain_db]
GO
/****** Object:  StoredProcedure [dbo].[GetItemDetails]    Script Date: 12/12/2025 1:31:10 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
ALTER PROCEDURE [dbo].[GetItemDetails]
    @ItemListedId VARCHAR(MAX)
AS
BEGIN
    -- Get all items matching the condition
   
SELECT  
    A.*,
	A.id AS item_id ,
  U.name AS uom_name, 
   W.id AS warehouse_id,
    W.warehouse_name AS warehouse_name,
   V.name AS prefered_vendor_name,
    
    IG.name AS group_name,
	 IG.profit_percent AS profit_percent,  --- add this line only
	
        
		(  select sum(stock_available) from stocks A  join
 (select MAX(id) as id, item_id, warehouse_id
 from  Stocks AS S WHERE  S.item_id = A.id group by item_id, warehouse_id) B ON A.id=B.id ) as stock_available
		,(select TOP 1 item_cost from  Stocks AS S WHERE  S.item_id = A.id AND S.warehouse_id = W.id ORDER BY id DESC) as item_cost,
    	(CASE 
        WHEN A.i_gl_account_id = 1 THEN (select ca_account_id from warehouses_accounting where account_id = 4  AND warehouse_id = IW.warehouse_id)
        WHEN A.i_gl_account_id = 2 THEN (select ca_account_id from item_groups_accounting where account_id = 4 AND item_group_id = A.item_group_id)
        WHEN A.i_gl_account_id = 3 THEN (select ca_account_id from item_level_accounting where account_id = 4 AND item_id = A.id) 
    
        ELSE '' 
    END) AS inventory_account_id,
	(CASE 
        WHEN A.i_gl_account_id = 1 THEN (select ca_account_id from warehouses_accounting where account_id = 5  AND warehouse_id = IW.warehouse_id)
        WHEN A.i_gl_account_id = 2 THEN (select ca_account_id from item_groups_accounting where account_id = 5 AND item_group_id = A.item_group_id)
        WHEN A.i_gl_account_id = 3 THEN (select ca_account_id from item_level_accounting where account_id = 5 AND item_id = A.id) 
    
        ELSE '' 
    END) AS costofgoods_account_id,
	(CASE 
        WHEN A.i_gl_account_id = 1 THEN (select ca_account_id from warehouses_accounting where account_id = 3  AND warehouse_id = IW.warehouse_id)
        WHEN A.i_gl_account_id = 2 THEN (select ca_account_id from item_groups_accounting where account_id = 3 AND item_group_id = A.item_group_id)
        WHEN A.i_gl_account_id = 3 THEN (select ca_account_id from item_level_accounting where account_id = 3 AND item_id = A.id) 
    
        ELSE '' 
    END) AS revenue_account_id,
		(CASE 
        WHEN A.i_gl_account_id = 1 THEN (select ca_account_id from warehouses_accounting where account_id = 12 AND warehouse_id = IW.warehouse_id)
        WHEN A.i_gl_account_id = 2 THEN (select ca_account_id from item_groups_accounting where account_id = 12 AND item_group_id = A.item_group_id)
        WHEN A.i_gl_account_id = 3 THEN (select ca_account_id from item_level_accounting where account_id = 12 AND item_id = A.id) 
    
        ELSE '' 
    END) AS return_account_id,
	(CASE 
        WHEN A.i_gl_account_id = 1 THEN (select ca_account_id from warehouses_accounting where account_id = 1 AND warehouse_id = IW.warehouse_id)
        WHEN A.i_gl_account_id = 2 THEN (select ca_account_id from item_groups_accounting where account_id = 1 AND item_group_id = A.item_group_id)
        WHEN A.i_gl_account_id = 3 THEN (select ca_account_id from item_level_accounting where account_id = 1 AND item_id = A.id) 
    
        ELSE '' 
    END) AS expense_account_id,
	(CASE 
	WHEN A.item_listed LIKE '%1%' THEN 'Inventory' ELSE 'Non-Inventory' END) AS item_type,
	CC.cost_center as cost_center_code,
	CC.name as cost_center_name
FROM 
    Items AS A
LEFT JOIN uom_groups AS U ON A.uom_group_id = U.id
LEFT JOIN businesspartners AS V ON A.p_prefered_vendor_id = V.id
LEFT JOIN (select * from item_warehouse where is_default = 1) AS IW ON IW.item_id = A.id
LEFT JOIN warehouses AS W ON IW.warehouse_id = W.id

LEFT JOIN item_groups AS IG ON A.item_group_id = IG.id
LEFT JOIN (select * from item_groups_accounting where account_id = 4) AS IGA ON A.item_group_id = IGA.item_group_id
LEFT JOIN cost_center AS CC ON A.cost_center_id = CC.id

    WHERE 
        A.item_listed LIKE '%' + @ItemListedId + '%' AND 
        A.is_active = 1;
END;



////////////////
ALTER TABLE item_groups
ADD profit_percent float null;



ALTER TABLE sales_invoice_items
ADD technical_specification nvarchar(max) null;




INSERT INTO menu_settings 
(name, current_name, type, url, icon, parent_id, sort_order, created_at, category_id, is_approval, is_serial_no)
VALUES 
('BP Group', NULL, 'item', 'masters/bp-group', 'feather icon-list', 3, 34, GETDATE(), NULL, 0, NULL);




CREATE TABLE bp_group (
    id INT PRIMARY KEY IDENTITY(1,1),
    group_name NVARCHAR(255) NOT NULL,
    description NVARCHAR(MAX),
    accounts_receivable_id INT,
    down_payment_clearing_account_id INT,
    is_active TINYINT DEFAULT 1,
    created_by INT,
    created_at DATETIME DEFAULT GETDATE(),
    updated_by INT,
    updated_at DATETIME,
    FOREIGN KEY (accounts_receivable_id) REFERENCES chart_accounts(id),
    FOREIGN KEY (down_payment_clearing_account_id) REFERENCES chart_accounts(id)
);


CREATE INDEX idx_bp_group_name ON bp_group(group_name);
CREATE INDEX idx_bp_group_active ON bp_group(is_active);







////////////////////////////////////////////////////////////////////////////////
IF EXISTS (SELECT * FROM sys.objects WHERE type = 'P' AND name = 'GetAllocationAccountId')
    DROP PROCEDURE GetAllocationAccountId;
GO

CREATE PROCEDURE GetAllocationAccountId
    @item_id INT,
    @warehouse_id INT = NULL,
    @allocation_account_id INT OUTPUT,
    @error_message NVARCHAR(500) OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        DECLARE @i_gl_account_id INT;
        DECLARE @item_group_id INT;
        DECLARE @temp_warehouse_id INT;

        -- Get item details
        SELECT 
            @i_gl_account_id = i_gl_account_id,
            @item_group_id = item_group_id
        FROM items 
        WHERE id = @item_id;

        IF @i_gl_account_id IS NULL
        BEGIN
            SET @error_message = 'Item not found or i_gl_account_id is not set.';
            SET @allocation_account_id = NULL;
            RETURN;
        END

        -- Get warehouse 
        IF @warehouse_id IS NOT NULL
        BEGIN
            SELECT @temp_warehouse_id = warehouse_id
            FROM item_warehouse 
            WHERE item_id = @item_id 
            AND warehouse_id = @warehouse_id
            AND is_active = 1;
        END

        -- Get allocation account 
        SELECT @allocation_account_id = 
            CASE 
                WHEN @i_gl_account_id = 1 AND @temp_warehouse_id IS NOT NULL THEN (
                    SELECT TOP 1 ca_account_id 
                    FROM warehouses_accounting 
                    WHERE account_id = 6 AND warehouse_id = @temp_warehouse_id
                    ORDER BY id DESC
                )
                WHEN @i_gl_account_id = 2 THEN (
                    SELECT TOP 1 ca_account_id 
                    FROM item_groups_accounting 
                    WHERE account_id = 6 AND item_group_id = @item_group_id
                    ORDER BY id DESC
                )
                WHEN @i_gl_account_id = 3 THEN (
                    SELECT TOP 1 ca_account_id 
                    FROM item_level_accounting 
                    WHERE account_id = 6 AND item_id = @item_id
                    ORDER BY id DESC
                )
                ELSE NULL
            END;

        IF @allocation_account_id IS NULL
        BEGIN
            SET @error_message = 'No Allocation Account configured for ';
            
            IF @i_gl_account_id = 1
                SET @error_message = @error_message + 'Warehouse ID ' + CAST(ISNULL(@temp_warehouse_id, @warehouse_id) AS NVARCHAR(10));
            ELSE IF @i_gl_account_id = 2
                SET @error_message = @error_message + 'Item Group ID ' + CAST(@item_group_id AS NVARCHAR(10));
            ELSE IF @i_gl_account_id = 3
                SET @error_message = @error_message + 'Item ID ' + CAST(@item_id AS NVARCHAR(10));
            ELSE
                SET @error_message = @error_message + 'Unknown GL Account Type';
        END
        ELSE
        BEGIN
            SET @error_message = NULL;
        END

    END TRY
    BEGIN CATCH
        SET @error_message = ERROR_MESSAGE();
        SET @allocation_account_id = NULL;
    END CATCH
END
GO


------------------------------------------------Working - Dynamic  Accont Id------------------------------------------------------------------



IF EXISTS (SELECT * FROM sys.objects WHERE type = 'P' AND name = 'GetAllocationAccountId')
    DROP PROCEDURE GetAllocationAccountId;
GO

CREATE PROCEDURE GetAllocationAccountId
    @item_id INT,
    @warehouse_id INT = NULL,
    @allocation_account_id INT OUTPUT,
    @error_message NVARCHAR(500) OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        DECLARE @i_gl_account_id INT;
        DECLARE @item_group_id INT;
        DECLARE @temp_warehouse_id INT;
        DECLARE @allocation_account_type_id INT;
        DECLARE @item_group_name NVARCHAR(255);
        DECLARE @warehouse_name NVARCHAR(255);
        DECLARE @item_name NVARCHAR(255);
        DECLARE @gl_accounts_by_name NVARCHAR(50);

     
        SELECT @allocation_account_type_id = id 
        FROM accounting 
        WHERE name = 'Allocation Account' AND is_active = 1;

        IF @allocation_account_type_id IS NULL
        BEGIN
            SET @error_message = 'Allocation Account is not configured in the accounting table.';
            SET @allocation_account_id = NULL;
            RETURN;
        END

  
        SELECT 
            @i_gl_account_id = i.i_gl_account_id,
            @item_group_id = i.item_group_id,
            @item_name = i.name,
            @item_group_name = ig.name,
            @gl_accounts_by_name = gb.name
        FROM items i
        LEFT JOIN item_groups ig ON i.item_group_id = ig.id
        LEFT JOIN gl_accounts_by gb ON i.i_gl_account_id = gb.id
        WHERE i.id = @item_id;

        IF @i_gl_account_id IS NULL
        BEGIN
            SET @error_message = 'Item not found or i_gl_account_id is not set.';
            SET @allocation_account_id = NULL;
            RETURN;
        END

     
        IF @warehouse_id IS NOT NULL
        BEGIN
            SELECT 
                @temp_warehouse_id = iw.warehouse_id,
                @warehouse_name = w.warehouse_name
            FROM item_warehouse iw
            LEFT JOIN warehouses w ON iw.warehouse_id = w.id
            WHERE iw.item_id = @item_id 
            AND iw.warehouse_id = @warehouse_id
            AND iw.is_active = 1;
        END

      
        SELECT @allocation_account_id = 
            CASE 
                WHEN @i_gl_account_id = 1 AND @temp_warehouse_id IS NOT NULL THEN (
                    SELECT TOP 1 ca_account_id 
                    FROM warehouses_accounting 
                    WHERE account_id = @allocation_account_type_id 
                    AND warehouse_id = @temp_warehouse_id
                    ORDER BY id DESC
                )
                WHEN @i_gl_account_id = 2 THEN (
                    SELECT TOP 1 ca_account_id 
                    FROM item_groups_accounting 
                    WHERE account_id = @allocation_account_type_id 
                    AND item_group_id = @item_group_id
                    ORDER BY id DESC
                )
                WHEN @i_gl_account_id = 3 THEN (
                    SELECT TOP 1 ca_account_id 
                    FROM item_level_accounting 
                    WHERE account_id = @allocation_account_type_id 
                    AND item_id = @item_id
                    ORDER BY id DESC
                )
                ELSE NULL
            END;

        IF @allocation_account_id IS NULL
        BEGIN
            SET @error_message = 'No Allocation Account configured for ';
            
            IF @i_gl_account_id = 1
            BEGIN
                IF @warehouse_name IS NOT NULL
                    SET @error_message = @error_message + 'Warehouse: ' + @warehouse_name;
                ELSE IF @temp_warehouse_id IS NOT NULL
                    SET @error_message = @error_message + 'Warehouse ID: ' + CAST(@temp_warehouse_id AS NVARCHAR(10));
                ELSE
                    SET @error_message = @error_message + 'Warehouse ID: ' + CAST(@warehouse_id AS NVARCHAR(10));
            END
            ELSE IF @i_gl_account_id = 2
            BEGIN
                IF @item_group_name IS NOT NULL
                    SET @error_message = @error_message + 'Item Group: ' + @item_group_name;
                ELSE
                    SET @error_message = @error_message + 'Item Group ID: ' + CAST(@item_group_id AS NVARCHAR(10));
            END
            ELSE IF @i_gl_account_id = 3
            BEGIN
                IF @item_name IS NOT NULL
                    SET @error_message = @error_message + 'Item: ' + @item_name;
                ELSE
                    SET @error_message = @error_message + 'Item ID: ' + CAST(@item_id AS NVARCHAR(10));
            END
            ELSE
                SET @error_message = @error_message + 'Unknown GL Account Type';
            
          
            IF @item_name IS NOT NULL
                SET @error_message = @error_message + ' (Item: ' + @item_name + ', GL Accounts By: ' + ISNULL(@gl_accounts_by_name, 'Unknown') + ')';
            ELSE
                SET @error_message = @error_message + ' (Item ID: ' + CAST(@item_id AS NVARCHAR(10)) + ')';
        END
        ELSE
        BEGIN
            SET @error_message = NULL;
        END

    END TRY
    BEGIN CATCH
        SET @error_message = ERROR_MESSAGE();
        SET @allocation_account_id = NULL;
    END CATCH
END
GO




14/03/2026

INSERT INTO menu_settings 
(name, current_name, type, url, icon, parent_id, sort_order, created_at, category_id, is_approval, is_serial_no)
VALUES 
('Landed Costs', NULL, 'item', '/purchase/landedcost', 'feather icon-list', 7, 11, GETDATE(), NULL, 1, 1);


CREATE TABLE landed_costs (
    id INT PRIMARY KEY,
    landed_costs NVARCHAR(100)
);

INSERT INTO landed_costs (id, landed_costs)
VALUES 
(1, 'Landed Costs'),
(2, 'Freight Charges'),
(3, 'Other Charges');



-- ============================================================
--  LANDED COST – Table DDL
--  Tables: landcosts  |  landcosts_items  |  landcosts_cost
-- ============================================================

-- ── 1. HEADER TABLE ─────────────────────────────────────────
CREATE TABLE landcosts (
    id                   INT IDENTITY(1,1) PRIMARY KEY,

    -- Header fields
    vendor_id            INT            NOT NULL,
    landcost_no          NVARCHAR(50)   NOT NULL,
    series               NVARCHAR(50)   NULL,
    status               NVARCHAR(30)   NOT NULL DEFAULT 'Open',  -- Open | Closed | Cancelled
    posting_date         DATE           NOT NULL,
    due_date             DATE           NOT NULL,
    branch_id            INT            NULL,
    reference            NVARCHAR(100)  NULL,

    -- Currency
    currency_id          INT            NOT NULL,
    currency_type        NVARCHAR(50)   NULL,
    exchange_rate        FLOAT          NULL,

    -- Vendors tab
    payment_term_id      INT            NULL,
    contact_person_id    INT            NULL,
    vendor_ref_no        NVARCHAR(100)  NULL,
    vendor_address       NVARCHAR(500)  NULL,

    -- Details tab
    purchase_type        NVARCHAR(50)   NULL,
    bp_project_id        INT            NULL,
    project_name         NVARCHAR(200)  NULL,
    delivery_date        DATE           NULL,
    bill_no              NVARCHAR(100)  NULL,
    bill_date            DATE           NULL,

    -- General tab
    narration            NVARCHAR(MAX)  NULL,
    owner_id             INT            NULL,

    -- Totals (Items tab footer)
    journal_no           NVARCHAR(100)  NULL,
    total_freight_charges FLOAT         NULL,
    before_tax           FLOAT          NULL,
    amount_to_balance    FLOAT          NULL,
    tax1                 FLOAT          NULL,
    tax2                 FLOAT          NULL,
    total                FLOAT          NULL,

    -- Audit
    is_active            TINYINT        NOT NULL DEFAULT 1,
    created_by           INT            NOT NULL,
    created_at           DATETIME       NOT NULL DEFAULT GETDATE(),
    updated_by           INT            NULL,
    updated_at           DATETIME       NULL,


);

-- ── 2. ITEMS TAB TABLE ──────────────────────────────────────
CREATE TABLE landcosts_items (
    id                   INT IDENTITY(1,1) PRIMARY KEY,
    landcost_id          INT            NOT NULL,

    -- Item identification
    item_id              INT            NULL,
    item_no              NVARCHAR(50)   NULL,
    item_name            NVARCHAR(200)  NULL,

    -- Quantity & price
    quantity             FLOAT          NULL,
    uom_code             INT            NULL,
    unit_price           FLOAT          NULL,
    price_before_discount FLOAT         NULL,
    discount_percent     FLOAT          NULL,
    discount             FLOAT          NULL,
    total_lc             FLOAT          NULL,   -- Total (LC)

    -- Tax
    tax_code             INT            NULL,   -- FK → tax_groups.id
    tax_value            FLOAT          NULL,

    -- Cost allocation
    alloc_costs_val      FLOAT          NULL,   -- Alloc. Cost
    total_costs          FLOAT          NULL,   -- Total Cost

    -- Warehouse
    warehouse_id         INT            NULL,
    whse_price           FLOAT          NULL,   -- Whse Price

    -- Copy-from traceability
    base_type            NVARCHAR(50)   NULL,   -- 'GoodsReceipt' | 'Orders' | ''
    base_id              INT            NULL,
    base_line_id         INT            NULL,

    -- Derived totals
    sub_total            FLOAT          NULL,
    tax_amount           FLOAT          NULL,

    -- Audit
    is_active            TINYINT        NOT NULL DEFAULT 1,
    created_by           INT            NOT NULL,
    created_at           DATETIME       NOT NULL DEFAULT GETDATE(),
    updated_by           INT            NULL,
    updated_at           DATETIME       NULL,

    CONSTRAINT FK_landcosts_items_header    FOREIGN KEY (landcost_id)  REFERENCES landcosts(id),
    CONSTRAINT FK_landcosts_items_item      FOREIGN KEY (item_id)      REFERENCES items(id),
    CONSTRAINT FK_landcosts_items_uom       FOREIGN KEY (uom_code)     REFERENCES uom_groups(id),
    CONSTRAINT FK_landcosts_items_warehouse FOREIGN KEY (warehouse_id) REFERENCES warehouses(id),
    CONSTRAINT FK_landcosts_items_tax       FOREIGN KEY (tax_code)     REFERENCES tax_groups(id)
);

-- ── 3. COSTS TAB TABLE (Fixed + Variable) ──────────────────
CREATE TABLE landcosts_cost (
    id                   INT IDENTITY(1,1) PRIMARY KEY,
    landcost_id          INT            NOT NULL,

    -- Sub-tab discriminator
    cost_type            NVARCHAR(20)   NOT NULL,  -- 'fixed' | 'variable'

    -- Cost row fields  (same columns for both sub-tabs)
    landed_cost_id       INT            NULL,       -- FK → landed_costs_master.id
    allocation_by        NVARCHAR(50)   NULL,       -- e.g. 'Quantity', 'Equal', 'Weight'
    amount               FLOAT          NULL,
    factor               FLOAT          NULL,
    include_for_customs  TINYINT        NOT NULL DEFAULT 0,

    -- Audit
    is_active            TINYINT        NOT NULL DEFAULT 1,
    created_by           INT            NOT NULL,
    created_at           DATETIME       NOT NULL DEFAULT GETDATE(),
    updated_by           INT            NULL,
    updated_at           DATETIME       NULL,

    CONSTRAINT FK_landcosts_cost_header FOREIGN KEY (landcost_id) REFERENCES landcosts(id)
    -- CONSTRAINT FK_landcosts_cost_lc FOREIGN KEY (landed_cost_id) REFERENCES landed_costs_master(id)
);

-- ── INDEXES ─────────────────────────────────────────────────
CREATE INDEX IX_landcosts_vendor_id    ON landcosts(vendor_id);
CREATE INDEX IX_landcosts_posting_date ON landcosts(posting_date);
CREATE INDEX IX_landcosts_status       ON landcosts(status);

CREATE INDEX IX_lc_items_landcost_id   ON landcosts_items(landcost_id);
CREATE INDEX IX_lc_items_item_id       ON landcosts_items(item_id);

CREATE INDEX IX_lc_cost_landcost_id    ON landcosts_cost(landcost_id);
CREATE INDEX IX_lc_cost_type           ON landcosts_cost(cost_type);



19-03-2026

Alter table landcosts
Add total_base_value float null;


Alter table landcosts
Add total_expense float null;


Alter table landcosts_items
Add base_doc_value float null;

Alter table landcosts_items
Add expenditure float null;

26/03/2026

 INSERT INTO menu_settings 
(name, current_name, type, url, icon, parent_id, sort_order, created_at, category_id, is_approval, is_serial_no)
VALUES 
('Sub Group 1', 'Sub Group 1', 'item', 'masters/sub-group-1', 'feather icon-list', 106, 12, GETDATE(), NULL, 0, NULL);

 INSERT INTO menu_settings 
(name, current_name, type, url, icon, parent_id, sort_order, created_at, category_id, is_approval, is_serial_no)
VALUES 
('Sub Group 2', 'Sub Group 2', 'item', 'masters/sub-group-2', 'feather icon-list', 106, 13, GETDATE(), NULL, 0, NULL);


CREATE TABLE sub_group_1 (
    id          INT IDENTITY(1,1) PRIMARY KEY,
    name        NVARCHAR(200)   NOT NULL,
    item_group_id INT           NOT NULL,
    is_active   TINYINT         NOT NULL DEFAULT 1,
    created_by  INT             NULL,
    created_at  DATETIME        DEFAULT GETDATE(),
    updated_by  INT             NULL,
    updated_at  DATETIME        NULL,
    CONSTRAINT FK_subgroup1_itemgroup FOREIGN KEY (item_group_id)
        REFERENCES item_groups(id)
);
 
-- 2. Sub Group 2  (linked to sub_group_1)
CREATE TABLE sub_group_2 (
    id              INT IDENTITY(1,1) PRIMARY KEY,
    name            NVARCHAR(200)   NOT NULL,
    sub_group_1_id  INT             NOT NULL,
    is_active       TINYINT         NOT NULL DEFAULT 1,
    created_by      INT             NULL,
    created_at      DATETIME        DEFAULT GETDATE(),
    updated_by      INT             NULL,
    updated_at      DATETIME        NULL,
    CONSTRAINT FK_subgroup2_subgroup1 FOREIGN KEY (sub_group_1_id)
        REFERENCES sub_group_1(id)
);


-- 3. Add sub group columns to items table
ALTER TABLE items
    ADD sub_group_1_id INT NULL,
        sub_group_2_id INT NULL;
 
ALTER TABLE items
    ADD CONSTRAINT FK_items_subgroup1 FOREIGN KEY (sub_group_1_id)
        REFERENCES sub_group_1(id);
 
ALTER TABLE items
    ADD CONSTRAINT FK_items_subgroup2 FOREIGN KEY (sub_group_2_id)
        REFERENCES sub_group_2(id);


06-04-2026

        ALTER TABLE items
ADD specification nvarchar(255);
