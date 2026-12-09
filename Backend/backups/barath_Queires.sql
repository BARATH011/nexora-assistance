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


-- insert query gor enquiry product code
INSERT INTO enquiry_product_code (
    enquiry_product_code,
    enquiry_product_name,
    is_active,
    created_by
)
VALUES
('EPC0002', 'ELLIPTICAL', 1, 1),
('EPC0003', 'BIKES', 1, 1),
('EPC0004', 'HOME GYM', 1, 1),
('EPC0005', 'GYM SETUP', 1, 1)

---------------------------Alter Employee Table-----------------------

ALTER TABLE employee
ADD company_branch_id INT NULL;


SELECT COLUMN_NAME
FROM INFORMATION_SCHEMA.COLUMNS
WHERE TABLE_NAME = 'employee'
AND COLUMN_NAME IN ('company_branch_id', 'branch_id');



--------------------stored procedure for the sales enquiry monthly report ------------------------

USE [energy_db]
GO
/****** Object:  StoredProcedure [dbo].[sp_SalesEnquiryMonthlyReport]    Script Date: 03-06-2026 12:48:15 ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
ALTER PROCEDURE [dbo].[sp_SalesEnquiryMonthlyReport]
(
    @FromDate DATE = NULL,
    @ToDate DATE = NULL,
    @SourceCode NVARCHAR(50) = NULL,
    @CompanyId INT = NULL,
    @CustomerId INT = NULL,
    @TeleCallerId INT = NULL,
    @SalesExecutiveId INT = NULL,
    @BranchShowroomId INT = NULL,
    @ProductId INT = NULL,
    @EnquiryBrand NVARCHAR(255) = NULL,
    @Search NVARCHAR(100) = NULL,
    @PageNumber INT = 1,
    @PageSize INT = 50
)
AS
BEGIN
    SET NOCOUNT ON;

    SELECT
        ROW_NUMBER() OVER (ORDER BY se.enquiry_date DESC, se.id DESC) AS sno,
        se.id,
        se.enquiry_no,
        se.enquiry_date AS [date],
        ISNULL(src.source, se.source) AS source,
        tc.name AS tele_caller,
        ISNULL(bp.name, se.name) AS customer_name,
        bp.mobile AS contact_no,
        se.status,
        CASE 
            WHEN se.type_of_call = 'International' THEN 'Commercial'
            ELSE se.type_of_call
        END AS type_of_call,
        ISNULL(epc.enquiry_product_name, se.enquiry_detail) AS product,
        se.enquiry_brand AS brand,
        se.forward,
        ISNULL(bd.name, br.branch_name) AS branch,
        cd.company_name AS company,
        exe.name AS executive,
        se.budget,
        se.next_followup_date,
        se.tele_caller_remarks,
        se.tele_caller_status,
        se.remarks,
        se.response,
        se.executive_status,
        se.narration AS executive_remarks,
        se.sr_visit,
        ISNULL(se.value, itemData.total_value) AS value,
        se.order_no,
        se.model_no AS model,
        se.reason_for_cancel,
        se.cold_before_price,
        se.lost_compet_price
    FROM sales_enquiry se
    LEFT JOIN businesspartners bp ON bp.id = se.customer_id
    LEFT JOIN source src ON src.source_code = se.source
    LEFT JOIN (
        SELECT emp_id, name, 
               ROW_NUMBER() OVER (PARTITION BY emp_id ORDER BY id) AS rn
        FROM users
    ) tc ON tc.emp_id = se.tele_caller_id AND tc.rn = 1
    LEFT JOIN (
        SELECT emp_id, name, 
               ROW_NUMBER() OVER (PARTITION BY emp_id ORDER BY id) AS rn
        FROM users
    ) exe ON exe.emp_id = ISNULL(se.executive_id, se.sales_emp_id) AND exe.rn = 1
    LEFT JOIN branch br ON br.id = se.branch_id
    LEFT JOIN company_details cd ON cd.id = ISNULL(br.company_id, se.branch_id)
    LEFT JOIN branch_details bd ON bd.id = se.branch_showroom_id
    LEFT JOIN enquiry_product_code epc ON epc.id = se.enquiry_details_id

    OUTER APPLY (
        SELECT
            STRING_AGG(sei.item_no, ', ') AS item_products,
            SUM(ISNULL(sei.total, 0)) AS total_value
        FROM sales_enquiry_items sei
        WHERE sei.enquiry_id = se.id
    ) itemData

    WHERE
        ISNULL(se.is_active, 1) = 1
        AND (@FromDate IS NULL OR se.enquiry_date >= @FromDate)
        AND (@ToDate IS NULL OR se.enquiry_date <= @ToDate)
        AND (@SourceCode IS NULL OR @SourceCode = '' OR se.source = @SourceCode)
        AND (@CompanyId IS NULL OR ISNULL(br.company_id, se.branch_id) = @CompanyId)
        AND (@CustomerId IS NULL OR se.customer_id = @CustomerId)
        AND (@TeleCallerId IS NULL OR se.tele_caller_id = @TeleCallerId)
        AND (@SalesExecutiveId IS NULL OR ISNULL(se.executive_id, se.sales_emp_id) = @SalesExecutiveId)
        AND (@BranchShowroomId IS NULL OR se.branch_showroom_id = @BranchShowroomId)
        AND (@EnquiryBrand IS NULL OR @EnquiryBrand = '' OR se.enquiry_brand = @EnquiryBrand)
        AND (@ProductId IS NULL OR se.enquiry_details_id = @ProductId)
        AND (
            @Search IS NULL OR @Search = ''
            OR se.enquiry_no LIKE '%' + @Search + '%'
            OR ISNULL(bp.name, se.name) LIKE '%' + @Search + '%'
            OR bp.mobile LIKE '%' + @Search + '%'
            OR se.status LIKE '%' + @Search + '%'
            OR se.type_of_call LIKE '%' + @Search + '%'
        )
    ORDER BY se.enquiry_date DESC, se.id DESC
    OFFSET CASE WHEN @PageSize = 0 THEN 0 ELSE (@PageNumber - 1) * @PageSize END ROWS
    FETCH NEXT CASE WHEN @PageSize = 0 THEN 2147483647 ELSE @PageSize END ROWS ONLY;

    SELECT COUNT(1) AS totalRecords
    FROM sales_enquiry se
    LEFT JOIN businesspartners bp ON bp.id = se.customer_id
    LEFT JOIN branch br ON br.id = se.branch_id
    WHERE
        ISNULL(se.is_active, 1) = 1
        AND (@FromDate IS NULL OR se.enquiry_date >= @FromDate)
        AND (@ToDate IS NULL OR se.enquiry_date <= @ToDate)
        AND (@SourceCode IS NULL OR @SourceCode = '' OR se.source = @SourceCode)
        AND (@CompanyId IS NULL OR ISNULL(br.company_id, se.branch_id) = @CompanyId)
        AND (@CustomerId IS NULL OR se.customer_id = @CustomerId)
        AND (@TeleCallerId IS NULL OR se.tele_caller_id = @TeleCallerId)
        AND (@SalesExecutiveId IS NULL OR ISNULL(se.executive_id, se.sales_emp_id) = @SalesExecutiveId)
        AND (@BranchShowroomId IS NULL OR se.branch_showroom_id = @BranchShowroomId)
        AND (@EnquiryBrand IS NULL OR @EnquiryBrand = '' OR se.enquiry_brand = @EnquiryBrand)
        AND (
            @ProductId IS NULL
            OR EXISTS (
                SELECT 1
                FROM sales_enquiry_items sei2
                WHERE sei2.enquiry_id = se.id
                  AND sei2.item_id = @ProductId
            )
        )
        AND (
            @Search IS NULL OR @Search = ''
            OR se.enquiry_no LIKE '%' + @Search + '%'
            OR ISNULL(bp.name, se.name) LIKE '%' + @Search + '%'
            OR bp.mobile LIKE '%' + @Search + '%'
            OR se.status LIKE '%' + @Search + '%'
            OR se.type_of_call LIKE '%' + @Search + '%'
        );
END;


--------------------- Alter Sales Enquiry Table ---------------------
ALTER TABLE sales_enquiry
ADD enquiry_details_id INT NULL;



-----------------Stored Procedure for Sales Quotation Report-----------------

CREATE OR ALTER PROCEDURE sp_GetSalesQuotationReport
    @fromDate DATE = NULL,
    @toDate DATE = NULL,
    @companyId INT = NULL,
    @salesEmployeeId INT = NULL,
    @pageNumber INT = 1,
    @pageSize INT = 50,
    @search NVARCHAR(100) = NULL
AS
BEGIN
    SET NOCOUNT ON;

    SELECT
        sq.quotation_no,
        sq.name,

        ISNULL(c.company_name, ISNULL(br.branch_name, '')) AS company,

        LTRIM(RTRIM(
            ISNULL(emp.first_name, '') + ' ' +
            ISNULL(emp.middle_name, '') + ' ' +
            ISNULL(emp.last_name, '')
        )) AS sales_executive,

        sq.quotation_date AS enquiry_date

    FROM sales_quotation sq

    LEFT JOIN employee emp
        ON emp.id = sq.sales_emp_id

    LEFT JOIN branch br
        ON br.id = sq.branch_id

    LEFT JOIN company c
        ON c.id = br.company_id

    WHERE
        (@fromDate IS NULL OR CAST(sq.quotation_date AS DATE) >= @fromDate)
        AND (@toDate IS NULL OR CAST(sq.quotation_date AS DATE) <= @toDate)
        AND (@companyId IS NULL OR sq.branch_id = @companyId)
        AND (@salesEmployeeId IS NULL OR sq.sales_emp_id = @salesEmployeeId)
        AND (
            @search IS NULL OR @search = ''
            OR sq.quotation_no LIKE '%' + @search + '%'
            OR sq.name LIKE '%' + @search + '%'
            OR ISNULL(c.company_name, ISNULL(br.branch_name, '')) LIKE '%' + @search + '%'
            OR LTRIM(RTRIM(
                ISNULL(emp.first_name, '') + ' ' +
                ISNULL(emp.middle_name, '') + ' ' +
                ISNULL(emp.last_name, '')
            )) LIKE '%' + @search + '%'
        )

    ORDER BY sq.quotation_date DESC;
END;


------------------stored procedure steps for the item / material screen ------------------

CREATE INDEX IX_items_item_group_id
ON items(item_group_id);

CREATE INDEX IX_items_uom_group_id
ON items(uom_group_id);

CREATE INDEX IX_items_vendor
ON items(p_prefered_vendor_id);

CREATE INDEX IX_item_warehouse_item
ON item_warehouse(item_id);

CREATE INDEX IX_item_warehouse_default
ON item_warehouse(item_id, is_default);

CREATE INDEX IX_stocks_item_warehouse
ON stocks(item_id, warehouse_id);

CREATE INDEX IX_item_warehouse_item_id
ON item_warehouse(item_id, id);

CREATE INDEX IX_items_active_id
ON items(is_active, id DESC);



CREATE OR ALTER VIEW dbo.vw_ItemFullDetails
AS

SELECT

    I.*,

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


CREATE OR ALTER PROCEDURE dbo.GetItemDetails
(
    @ItemListedId VARCHAR(50)
)
AS
BEGIN

    SET NOCOUNT ON;

    SELECT *
    FROM dbo.vw_ItemFullDetails
    WHERE
        item_listed LIKE '%' + @ItemListedId + '%'
        AND is_active = 1
    ORDER BY id DESC;

END
GO

EXEC dbo.GetItemDetails @ItemListedId = '3';


CREATE OR ALTER PROCEDURE dbo.GetAllItems
AS
BEGIN

    SET NOCOUNT ON;

    SELECT *
    FROM dbo.vw_ItemFullDetails
    WHERE is_active = 1
    ORDER BY id DESC;

END
GO


CREATE OR ALTER PROCEDURE dbo.GetItemsMaster
(
    @PageNumber INT = 1,
    @PageSize INT = 50,
    @Search VARCHAR(200) = ''
)
AS
BEGIN

    SET NOCOUNT ON;

    DECLARE @Offset INT;

    SET @Offset = (@PageNumber - 1) * @PageSize;

    SELECT COUNT(*) AS TotalRecords
    FROM dbo.vw_ItemFullDetails
    WHERE
        is_active = 1
        AND
        (
            @Search = ''
            OR name LIKE @Search + '%'
            OR item_code LIKE @Search + '%'
            OR item_no LIKE @Search + '%'
            OR group_name LIKE @Search + '%'
            OR uom_name LIKE @Search + '%'
        );

    SELECT *
    FROM dbo.vw_ItemFullDetails
    WHERE
        is_active = 1
        AND
        (
            @Search = ''
            OR name LIKE @Search + '%'
            OR item_code LIKE @Search + '%'
            OR item_no LIKE @Search + '%'
            OR group_name LIKE @Search + '%'
            OR uom_name LIKE @Search + '%'
        )

    ORDER BY id DESC

    OFFSET @Offset ROWS
    FETCH NEXT @PageSize ROWS ONLY;

END
GO



USE [energy_db]
GO
/****** Object:  StoredProcedure [dbo].[sp_GetSalesDeliveryRegisterReport]    Script Date: 25-06-2026 11:41:35 ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
ALTER PROCEDURE [dbo].[sp_GetSalesDeliveryRegisterReport]
    @start_date DATE,
    @end_date DATE,
    @status VARCHAR(20) = 'All',
    @customer_id INT = NULL,
    @item_no VARCHAR(50) = NULL,
    @company_id INT = NULL,
    @branch_id INT = NULL
AS
BEGIN
    SET NOCOUNT ON;

    SELECT 
        
        it.item_no,
        it.name AS item_name,
        
       
        bp.name AS customer_name,
        bp.code AS customer_code,
        bp.mobile AS customer_contact,
        bp.email AS customer_email,
       
        comp.company_name AS company_name,
       
        br.branch_name AS branch_name,
        br.branch_code AS branch_code,
       
        wh.warehouse_name AS warehouse_name,
        wh.warehouse_code AS warehouse_code,
        
        
        se.name AS sales_employee_name,
       
        sd.id AS delivery_id,
        sd.delivery_no,
        sd.customer_order_no,
        sd.delivery_date AS document_date,
        sd.posting_date,
        sd.due_date,
        sd.status,
        sd.total AS total_amount,
        sd.sub_total,
        sd.discount AS discount_amount,
        sd.discount_percent,
        sd.tax AS tax_amount,
        sd.freight AS freight_amount,
        sd.freight_tax_amount,
        sd.round_off,
        sd.special_discount,
        sd.special_discount_percent,
        sd.gross_amount,
        sd.narration,
        sd.remarks,
        sd.sales_type,
        
        sdi.id AS delivery_item_id,
        sdi.quantity,
        sdi.unit_price,
        sdi.discount_percent AS item_discount_percent,
        sdi.discount AS item_discount_amount,
        sdi.total_after_discount AS item_total_after_discount,
        sdi.tax_code,
        sdi.tax_rate,
        sdi.tax_amount AS item_tax_amount,
        sdi.remarks AS item_remarks,
        sdi.warehouse_id AS item_warehouse_id,
        
      
        uom.name AS uom_name,
        
       
        tg.name AS tax_group_name,
        tg.rate_percentage AS tax_rate_percentage,
        
       
        sd.created_at,
        sd.created_by,
        sd.updated_at AS modified_at,
        sd.updated_by AS modified_by,
        
        
        sd.customer_id,
        sd.branch_id,
        sd.branch_showroom_id
        
    FROM 
        sales_delivery sd
        INNER JOIN sales_delivery_items sdi ON sd.id = sdi.delivery_id
        INNER JOIN items it ON sdi.item_id = it.id
        INNER JOIN businesspartners bp ON sd.customer_id = bp.id
        LEFT JOIN company_details comp ON sd.branch_id = comp.id
        LEFT JOIN branch br ON sd.branch_showroom_id = br.id  
        LEFT JOIN warehouses wh ON sdi.warehouse_id = wh.id
        LEFT JOIN uom_groups uom ON sdi.uom_code = uom.id
        LEFT JOIN tax_groups tg ON sdi.tax_code = tg.id
        LEFT JOIN sales_employee se ON sd.sales_emp_id = se.id
        
    WHERE 
        sd.delivery_date BETWEEN @start_date AND @end_date
        AND (@status = 'All' OR sd.status = @status)
        AND (@customer_id IS NULL OR sd.customer_id = @customer_id)
        AND (@item_no IS NULL OR it.item_no LIKE '%' + @item_no + '%' OR it.name LIKE '%' + @item_no + '%')
        AND (@company_id IS NULL OR sd.branch_id = @company_id)
        AND (@branch_id IS NULL OR sd.branch_showroom_id = @branch_id)
        AND sd.is_active = 1
        
    ORDER BY 
        sd.delivery_date DESC, 
        sd.delivery_no DESC,
        sdi.id ASC;
END




USE [energy_db]
GO
/****** Object:  StoredProcedure [dbo].[sp_GetSalesInvoiceRegisterReport]    Script Date: 25-06-2026 11:42:11 ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
ALTER PROCEDURE [dbo].[sp_GetSalesInvoiceRegisterReport]
    @startDate DATE,
    @endDate  DATE,
    @status NVARCHAR(50) = 'All',
    @customerId INT  = NULL,
    @companyId  INT  = NULL,
    @branchId   INT  = NULL,
    @itemNo  NVARCHAR(100) = NULL
AS
BEGIN
    SET NOCOUNT ON;

    SELECT
        si.id,
        si.invoice_no,
        si.posting_date,
        si.document_date,
        si.due_date,
        si.status,
        si.customer_order_no,

        c.name AS customer_name,
        c.code   AS customer_code,

        co.name  AS company_name,

        b.nameAS branch_name,

        
        ISNULL(e.first_name, '') + ' ' + ISNULL(e.last_name, '') AS sales_emp_name,

        
        i.item_no,
        i.nameAS item_name,
        w.name AS warehouse_name,
        sii.quantity,
        sii.uom_code,
        sii.selling_price,
        sii.sold_price,
        sii.discount_pct,
        sii.tax_code,
        sii.tax_rate,
        sii.tax_amount AS line_tax_amount,
        sii.total_lc AS line_total

    FROM sales_invoice si
    LEFT JOIN sales_invoice_items  sii ON sii.invoice_id  = si.id
                                       AND ISNULL(sii.is_deleted, 0) = 0
    LEFT JOIN customers   c   ON c.id    = si.customer_id
    LEFT JOIN companies   co  ON co.id  = si.company_id
    LEFT JOIN branches    b   ON b.id    = si.branch_id
    LEFT JOIN employees    e   ON e.id  = si.sales_emp_id
    LEFT JOIN warehouses     w   ON w.id    = sii.warehouse_id
    LEFT JOIN items    i   ON i.id    = sii.item_id

    WHERE CAST(si.document_date AS DATE) BETWEEN @startDate AND @endDate
      AND (@status  = 'All' OR si.status  = @status)
      AND (@customerId IS NULL OR si.customer_id  = @customerId)
      AND (@companyId IS NULL OR si.company_id = @companyId)
      AND (@branchId IS NULL OR si.branch_id  = @branchId)
      AND (@itemNo IS NULL OR i.item_no LIKE '%' + @itemNo + '%')
      AND ISNULL(si.is_deleted, 0) = 0

    ORDER BY si.document_date DESC, si.invoice_no;
END

---------------------------alter business partner table------------------------------------

ALTER TABLE businesspartners ADD country_id INT NULL;





/****** Object:  StoredProcedure [dbo].[sp_GetSingleItemById]    Script Date: 6/26/2026 12:23:10 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
ALTER PROCEDURE [dbo].[sp_GetSingleItemById]
    @ItemId INT
AS
BEGIN
    SET NOCOUNT ON;
    
    -- Create temp table for pricing to avoid multiple joins
    SELECT 
        item_id,
        MAX(CASE WHEN price_list_name = 'MRP' THEN price END) AS mrp_unit_price,
        MAX(CASE WHEN price_list_name = 'SELLING PRICE' THEN price END) AS selling_unit_price,
        MAX(CASE WHEN price_list_name = 'APPROVAL PRICE' THEN price END) AS approval_price,
        MAX(CASE WHEN price_list_name = 'DEALER PRICE' THEN price END) AS dealer_price
    INTO #ItemPricing
    FROM (
        SELECT 
            PLI.item_id,
            PL.name AS price_list_name,
            PLI.price
        FROM price_list_items PLI
        INNER JOIN price_list PL ON PL.id = PLI.price_list_id
        WHERE PLI.item_id = @ItemId
          AND PL.name IN ('MRP', 'SELLING PRICE', 'APPROVAL PRICE', 'DEALER PRICE')
    ) AS PricingData
    GROUP BY item_id;
    
    -- Get accounting lookups for accounts
    -- Get warehouse accounting
    SELECT warehouse_id, account_id, ca_account_id
    INTO #WarehouseAccounting
    FROM warehouses_accounting
    WHERE account_id IN (1, 3, 4, 5, 12, 27);
    
    CREATE INDEX IX_WarehouseAccounting ON #WarehouseAccounting(warehouse_id, account_id);
    
    -- Get item group accounting
    SELECT item_group_id, account_id, ca_account_id
    INTO #ItemGroupAccounting
    FROM item_groups_accounting
    WHERE account_id IN (1, 3, 4, 5, 12, 27);
    
    CREATE INDEX IX_ItemGroupAccounting ON #ItemGroupAccounting(item_group_id, account_id);
    
    -- Get item level accounting
    SELECT item_id, account_id, ca_account_id
    INTO #ItemLevelAccounting
    FROM item_level_accounting
    WHERE account_id IN (1, 3, 4, 5, 12, 27) AND item_id = @ItemId;
    
    CREATE INDEX IX_ItemLevelAccounting ON #ItemLevelAccounting(item_id, account_id);
    
    -- Get warehouse information for accounting lookups (get default warehouse)
    DECLARE @DefaultWarehouseId INT;
    SELECT TOP 1 @DefaultWarehouseId = IW.warehouse_id
    FROM item_warehouse IW
    WHERE IW.item_id = @ItemId AND IW.is_default = 1;
    
    DECLARE @ItemGroupId INT;
    SELECT @ItemGroupId = item_group_id FROM items WHERE id = @ItemId;
    
    DECLARE @IGLAccountId INT;
    SELECT @IGLAccountId = i_gl_account_id FROM items WHERE id = @ItemId;
    
    -- Calculate account details based on i_gl_account_id
    DECLARE @InventoryAccountId INT, @CostofGoodsAccountId INT, @RevenueAccountId INT, 
            @ReturnAccountId INT, @ExpenseAccountId INT, @PurchaseOffsetAccountId INT;
    
    -- Inventory Account (account_id = 4)
    SELECT @InventoryAccountId = 
        CASE @IGLAccountId
            WHEN 1 THEN (SELECT TOP 1 ca_account_id FROM #WarehouseAccounting WHERE warehouse_id = @DefaultWarehouseId AND account_id = 4)
            WHEN 2 THEN (SELECT TOP 1 ca_account_id FROM #ItemGroupAccounting WHERE item_group_id = @ItemGroupId AND account_id = 4)
            WHEN 3 THEN (SELECT TOP 1 ca_account_id FROM #ItemLevelAccounting WHERE item_id = @ItemId AND account_id = 4)
        END;
    
    -- Cost of Goods Sold Account (account_id = 5)
    SELECT @CostofGoodsAccountId = 
        CASE @IGLAccountId
            WHEN 1 THEN (SELECT TOP 1 ca_account_id FROM #WarehouseAccounting WHERE warehouse_id = @DefaultWarehouseId AND account_id = 5)
            WHEN 2 THEN (SELECT TOP 1 ca_account_id FROM #ItemGroupAccounting WHERE item_group_id = @ItemGroupId AND account_id = 5)
            WHEN 3 THEN (SELECT TOP 1 ca_account_id FROM #ItemLevelAccounting WHERE item_id = @ItemId AND account_id = 5)
        END;
    
    -- Revenue Account (account_id = 3)
    SELECT @RevenueAccountId = 
        CASE @IGLAccountId
            WHEN 1 THEN (SELECT TOP 1 ca_account_id FROM #WarehouseAccounting WHERE warehouse_id = @DefaultWarehouseId AND account_id = 3)
            WHEN 2 THEN (SELECT TOP 1 ca_account_id FROM #ItemGroupAccounting WHERE item_group_id = @ItemGroupId AND account_id = 3)
            WHEN 3 THEN (SELECT TOP 1 ca_account_id FROM #ItemLevelAccounting WHERE item_id = @ItemId AND account_id = 3)
        END;
    
    -- Return Account (account_id = 12)
    SELECT @ReturnAccountId = 
        CASE @IGLAccountId
            WHEN 1 THEN (SELECT TOP 1 ca_account_id FROM #WarehouseAccounting WHERE warehouse_id = @DefaultWarehouseId AND account_id = 12)
            WHEN 2 THEN (SELECT TOP 1 ca_account_id FROM #ItemGroupAccounting WHERE item_group_id = @ItemGroupId AND account_id = 12)
            WHEN 3 THEN (SELECT TOP 1 ca_account_id FROM #ItemLevelAccounting WHERE item_id = @ItemId AND account_id = 12)
        END;
    
    -- Expense Account (account_id = 1)
    SELECT @ExpenseAccountId = 
        CASE @IGLAccountId
            WHEN 1 THEN (SELECT TOP 1 ca_account_id FROM #WarehouseAccounting WHERE warehouse_id = @DefaultWarehouseId AND account_id = 1)
            WHEN 2 THEN (SELECT TOP 1 ca_account_id FROM #ItemGroupAccounting WHERE item_group_id = @ItemGroupId AND account_id = 1)
            WHEN 3 THEN (SELECT TOP 1 ca_account_id FROM #ItemLevelAccounting WHERE item_id = @ItemId AND account_id = 1)
        END;
    
    -- Purchase Offset Account (account_id = 27)
    SELECT @PurchaseOffsetAccountId = 
        CASE @IGLAccountId
            WHEN 1 THEN (SELECT TOP 1 ca_account_id FROM #WarehouseAccounting WHERE warehouse_id = @DefaultWarehouseId AND account_id = 27)
            WHEN 2 THEN (SELECT TOP 1 ca_account_id FROM #ItemGroupAccounting WHERE item_group_id = @ItemGroupId AND account_id = 27)
            WHEN 3 THEN (SELECT TOP 1 ca_account_id FROM #ItemLevelAccounting WHERE item_id = @ItemId AND account_id = 27)
        END;
    
    -- Result set 1: Main Item Details (Single row)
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
        I.sub_group_3_id,
        I.specification,
        I.product_image_url,
        -- Cost Center
        CC.name AS cost_center_name,
        CC.cost_center AS cost_center_code,
        -- Item Group
        IG.id AS group_id,
        IG.name AS group_name,
        IG.profit_percent,
        -- UOM Name
        U.name AS uom_name,
        -- Inventory Account
        IGA.ca_account_id AS inventory_account_id,
        -- Total stock (sum of latest stock from all warehouses)
        ISNULL((SELECT SUM(stock_available) 
                FROM (
                    SELECT stock_available,
                           ROW_NUMBER() OVER (PARTITION BY warehouse_id ORDER BY id DESC) as rn
                    FROM stocks 
                    WHERE item_id = @ItemId
                ) s 
                WHERE s.rn = 1), 0) AS stock_available,
        -- Pricing Details
        IP.mrp_unit_price,
        IP.selling_unit_price,
        IP.approval_price,
        IP.dealer_price,
        -- NEW ACCOUNT DETAILS (added without removing any existing fields)
        @InventoryAccountId AS inventory_account_id_detailed,
        @CostofGoodsAccountId AS costofgoods_account_id,
        @RevenueAccountId AS revenue_account_id,
        @ReturnAccountId AS return_account_id,
        @ExpenseAccountId AS expense_account_id,
        @PurchaseOffsetAccountId AS purchase_offset_account_id
    FROM items I
    LEFT JOIN cost_center CC ON CC.id = I.cost_center_id
    LEFT JOIN item_groups IG ON IG.id = I.item_group_id
    LEFT JOIN item_groups_accounting IGA ON IGA.item_group_id = I.item_group_id AND IGA.account_id = 4
    LEFT JOIN uom_groups U ON I.uom_group_id = U.id
    LEFT JOIN #ItemPricing IP ON IP.item_id = I.id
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
    
-- Result set 3: Warehouse List with Stock
SELECT 
    IW.item_id,
    IW.warehouse_id,
    W.warehouse_name,
    ISNULL(IW.is_default, 0) AS is_default,
    ISNULL(ST.stock_available, 0) AS stock_available,
    ISNULL(ST.item_cost, 0) AS item_cost,
    -- Committed qty from open Sales Order lines
    ISNULL((
        SELECT SUM(SOI.remaining_qty)
        FROM sales_orders_items SOI
        INNER JOIN sales_orders SO ON SO.id = SOI.order_id
        WHERE SOI.item_id = IW.item_id
          AND SOI.warehouse_id = IW.warehouse_id
          AND SOI.remaining_qty > 0
          AND (SOI.is_deleted = 0 OR SOI.is_deleted IS NULL)
          AND SO.status NOT IN ('closed', 'cancelled')
          AND SO.is_active = 1
    ), 0) AS committed_qty,
    -- Ordered qty from open Purchase Order lines
    ISNULL((
        SELECT SUM(POI.remaining_qty)
        FROM purchase_orders_items POI
        INNER JOIN purchase_orders PO ON PO.id = POI.order_id
        WHERE POI.item_id = IW.item_id
          AND POI.warehouse_id = IW.warehouse_id
          AND POI.remaining_qty > 0
          AND POI.is_deleted = 0
          AND PO.status NOT IN ('closed', 'cancelled')
          AND PO.is_active = 1
    ), 0) AS ordered_qty
FROM item_warehouse IW
INNER JOIN warehouses W ON IW.warehouse_id = W.id
OUTER APPLY (
    SELECT TOP 1 stock_available, item_cost
    FROM stocks 
    WHERE item_id = IW.item_id 
        AND warehouse_id = IW.warehouse_id
    ORDER BY id DESC
) ST
WHERE IW.item_id = @ItemId 
    AND W.is_active = 1

UNION ALL

-- Include warehouses that have stock but not in item_warehouse
SELECT
    @ItemId AS item_id,
    ST.warehouse_id,
    W.warehouse_name,
    0 AS is_default,
    ST.stock_available,
    ST.item_cost,
    ISNULL((
        SELECT SUM(SOI.remaining_qty)
        FROM sales_orders_items SOI
        INNER JOIN sales_orders SO ON SO.id = SOI.order_id
        WHERE SOI.item_id = @ItemId
          AND SOI.warehouse_id = ST.warehouse_id
          AND SOI.remaining_qty > 0
          AND (SOI.is_deleted = 0 OR SOI.is_deleted IS NULL)
          AND SO.status NOT IN ('closed', 'cancelled')
          AND SO.is_active = 1
    ), 0) AS committed_qty,
    ISNULL((
        SELECT SUM(POI.remaining_qty)
        FROM purchase_orders_items POI
        INNER JOIN purchase_orders PO ON PO.id = POI.order_id
        WHERE POI.item_id = @ItemId
          AND POI.warehouse_id = ST.warehouse_id
          AND POI.remaining_qty > 0
          AND POI.is_deleted = 0
          AND PO.status NOT IN ('closed', 'cancelled')
          AND PO.is_active = 1
    ), 0) AS ordered_qty
FROM (
    SELECT TOP 1 WITH TIES
        warehouse_id, 
        stock_available, 
        item_cost
    FROM stocks 
    WHERE item_id = @ItemId
    ORDER BY ROW_NUMBER() OVER (PARTITION BY warehouse_id ORDER BY id DESC)
) ST
INNER JOIN warehouses W ON ST.warehouse_id = W.id
WHERE ST.stock_available > 0
    AND W.is_active = 1
    AND NOT EXISTS (
        SELECT 1 FROM item_warehouse IW2 
        WHERE IW2.item_id = @ItemId 
            AND IW2.warehouse_id = ST.warehouse_id
    )
ORDER BY is_default DESC, warehouse_name;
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
    
    -- Cleanup
    DROP TABLE #ItemPricing;
    DROP TABLE #WarehouseAccounting;
    DROP TABLE #ItemGroupAccounting;
    DROP TABLE #ItemLevelAccounting;
    
END


---------------------sold price column for the sales delivery items -------------------


ALTER TABLE sales_delivery_items
ADD sold_price DECIMAL(18,3) NULL DEFAULT 0;




UPDATE sales_delivery_items
SET sold_price = sub_total / quantity
WHERE quantity IS NOT NULL AND quantity > 0
  AND total IS NOT NULL;

--------------------------------sold price column for the sales invoice items -------------------

ALTER TABLE sales_invoice_items
ADD sold_price DECIMAL(18,3) NULL DEFAULT 0;


UPDATE sales_invoice_items
SET sold_price = total / quantity
WHERE quantity IS NOT NULL AND quantity > 0
  AND total IS NOT NULL;

---------------------------------------store procedure for business partner report-----------------------------
USE [efs_live_db]
GO
/****** Object:  StoredProcedure [dbo].[GetBusinessPartnersWithContactPersons]    Script Date: 03-07-2026 04:30:49 PM ******/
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

        -- Step 1: Identify which BPs to fetch based on partner_type
        -- This avoids duplicate SELECT blocks entirely
        DECLARE @fetchAll BIT = 0;
        IF @partner_type IS NULL OR @partner_type = 'All'
            SET @fetchAll = 1;

        -- Step 2: Pre-aggregate contact persons ONCE across all BPs
        -- Instead of SQL running this subquery per row, we compute it once
        ;WITH ContactPersonsCTE AS (
            SELECT 
                cp.bp_id,
                (
                    SELECT 
                        cp2.*,
                        CONCAT(cp2.first_name, ' ', cp2.last_name) AS name
                    FROM bp_contact_person cp2
                    WHERE cp2.bp_id = cp.bp_id
                    FOR JSON PATH
                ) AS contact_persons_json
            FROM bp_contact_person cp
            GROUP BY cp.bp_id
        ),

        -- Step 3: Pre-aggregate addresses with city/state/country ONCE
        -- The nested city/state/country lookups are the biggest bottleneck
        AddressesCTE AS (
            SELECT 
                bpa.bp_id,
                (
                    SELECT 
                        bpa2.id,
                        bpa2.address_type,
                        bpa2.address,
                        bpa2.is_default,
                        bpa2.is_active,
                        bpa2.zip_code,
                        JSON_QUERY((
                            SELECT c.id, c.code, c.name, c.short_code, c.is_active
                            FROM city c
                            WHERE c.id = bpa2.city_id
                            FOR JSON PATH, WITHOUT_ARRAY_WRAPPER
                        )) AS city,
                        JSON_QUERY((
                            SELECT s.id, s.code, s.name, s.short_code, s.is_active, s.country_id
                            FROM states s
                            WHERE s.id = bpa2.state_id
                            FOR JSON PATH, WITHOUT_ARRAY_WRAPPER
                        )) AS state,
                        JSON_QUERY((
                            SELECT cnt.id, cnt.name, cnt.is_active
                            FROM country cnt
                            WHERE cnt.id = bpa2.country_id
                            FOR JSON PATH, WITHOUT_ARRAY_WRAPPER
                        )) AS country
                    FROM businesspartners_address bpa2
                    WHERE bpa2.bp_id = bpa.bp_id
                    FOR JSON PATH
                ) AS addresses_json
            FROM businesspartners_address bpa
            GROUP BY bpa.bp_id
        )

        -- Step 4: Single clean SELECT — join pre-aggregated data
          SELECT 
            bp.id,
            bp.code,
            bp.code1,
            bp.foreign_name,
            bp.group_id,
            bp.currency_id,
            bp.federal_tax_id,
            bp.telephone,
            bp.mobile,
            bp.fax,
            bp.email,
            bp.website,
            bp.password,
            bp.shippingtype_id,
            bp.industry_id,
            bp.businesspartner_type_id,
            bp.contact_person,
            bp.payment_terms_id,
            bp.interest_arrears,
            bp.price_list_id,
            bp.total_discount,
            bp.credit_limit,
            bp.commitment_limit,
            bp.dunning_term_id,
            bp.effective_discount_group_id,
            bp.effective_price_id,
            bp.bank_country_id,
            bp.bank_name,
            bp.bank_code,
            bp.account,
            bp.swift_code,
            bp.bank_account_name,
            bp.branch,
            bp.ctrl_int_id,
            bp.iban,
            bp.mandate_id,
            bp.signature_date,
            bp.credit_card_type_id,
            bp.credit_card_no,
            bp.exp_date,
            bp.id_no,
            bp.avg_delay,
            bp.priority_id,
            bp.default_iban,
            bp.holidays_id,
            bp.payment_dates,
            bp.hb_country_id,
            bp.hb_bank_id,
            bp.hb_account_no,
            bp.hb_branch,
            bp.hb_iban,
            bp.hb_swift_code,
            bp.hb_control_no,
            bp.reference_details,
            bp.payment_block,
            bp.payment_block_id,
            bp.single_payment,
            bp.collection_authorization,
            bp.bank_charges_allocation_code_id,
            bp.remarks,
            bp.is_active,
            bp.created_by,
            bp.created_at,
            bp.updated_by,
            bp.updated_at,
            bp.partner_type,
            bp.lead_time,
            bp.vat_no,
            bp.sales_emp_id,
            bp.cr_no,
            bp.accounts_downpayment_id,
            bp.accounts_receivable_id,
            bp.cr_expiry_date,
            bp.vat_expiry_date,
            bp.type_of_supply,
            bp.tax_applicable,
            bp.selected_level1_id,
            bp.selected_level2_id,
            bp.selected_level3_id,
            bp.selected_level4_id,
            bp.selected_level5_id,
            bp.ordering_no,
            bp.country_id,
            bp.salutation,   -- remove this line if the column truly doesn't exist
            LTRIM(RTRIM(
                CASE 
                    WHEN bp.salutation IS NOT NULL AND bp.salutation <> ''
                        THEN bp.salutation + '. ' + ISNULL(bp.name, '')
                    ELSE bp.name
                END
            )) AS name,
            ISNULL(cp.contact_persons_json, '[]')  AS contact_persons_json,
            ISNULL(addr.addresses_json,     '[]')  AS addresses_json
        FROM businesspartners bp
        LEFT JOIN ContactPersonsCTE cp   ON cp.bp_id  = bp.id
        LEFT JOIN AddressesCTE      addr ON addr.bp_id = bp.id
        WHERE 
            @fetchAll = 1
            OR (@partner_type = 'supplier_vendor' AND bp.partner_type IN ('Supplier', 'Vendor'))
            OR bp.partner_type = @partner_type;

    END TRY
    BEGIN CATCH
        DECLARE @ErrorMessage  NVARCHAR(4000) = ERROR_MESSAGE();
        DECLARE @ErrorSeverity INT            = ERROR_SEVERITY();
        DECLARE @ErrorState    INT            = ERROR_STATE();
        RAISERROR(@ErrorMessage, @ErrorSeverity, @ErrorState);
    END CATCH
END


--------------alter business partner table to add salutation column----------------------------

ALTER TABLE businesspartners
ADD salutation VARCHAR(10) NULL;





----------------general ledger account table to add account type column----------------------------

UPDATE menu_settings
SET category_id = 3,
    is_approval = 1
WHERE id = 51;

-----------------stored procedure to get general ledger report----------------------------

USE [efs_live_db]
GO
/****** Object:  StoredProcedure [dbo].[sp_GetGeneralLedgerReport]    Script Date: 08-07-2026 04:18:25 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
ALTER PROCEDURE [dbo].[sp_GetGeneralLedgerReport]
    -- Filter Parameters
    @FromDate DATE = NULL,
    @ToDate DATE = NULL,
    @DateType VARCHAR(20) = 'Document Date',
    @BusinessPartnerCode VARCHAR(50) = NULL,
    @BusinessPartnerName VARCHAR(255) = NULL,
    @SelectedPartners NVARCHAR(MAX) = NULL,
    @AccountCode VARCHAR(50) = NULL,
    @AccountName VARCHAR(255) = NULL,
    @SelectedAccounts NVARCHAR(MAX) = NULL,
    @TransactionCode VARCHAR(50) = NULL,
    @TransactionName VARCHAR(255) = NULL,
    @TransactionCodes NVARCHAR(MAX) = NULL,
    @VoucherType VARCHAR(50) = NULL,
    @ReconciliationStatus VARCHAR(20) = 'All',
    @SelectionCriteria VARCHAR(50) = NULL
AS
BEGIN
    SET NOCOUNT ON;

    -- =====================================================================
    -- 1. Parse Input Parameters
    -- =====================================================================

    DECLARE @PartnerIds TABLE (Id INT);
    IF @SelectedPartners IS NOT NULL AND @SelectedPartners <> '' AND @SelectedPartners <> 'null'
    BEGIN
        INSERT INTO @PartnerIds (Id)
        SELECT TRY_CONVERT(INT, LTRIM(RTRIM(value)))
        FROM STRING_SPLIT(@SelectedPartners, ',')
        WHERE TRY_CONVERT(INT, LTRIM(RTRIM(value))) IS NOT NULL;
    END;

    DECLARE @AccountIds TABLE (Id INT);
    IF @SelectedAccounts IS NOT NULL AND @SelectedAccounts <> '' AND @SelectedAccounts <> 'null'
    BEGIN
        INSERT INTO @AccountIds (Id)
        SELECT TRY_CONVERT(INT, LTRIM(RTRIM(value)))
        FROM STRING_SPLIT(@SelectedAccounts, ',')
        WHERE TRY_CONVERT(INT, LTRIM(RTRIM(value))) IS NOT NULL;
    END;

    DECLARE @TransactionCodeList TABLE (Code VARCHAR(50));
    IF @TransactionCodes IS NOT NULL AND @TransactionCodes <> '' AND @TransactionCodes <> 'null'
    BEGIN
        INSERT INTO @TransactionCodeList (Code)
        SELECT LTRIM(RTRIM(value))
        FROM STRING_SPLIT(@TransactionCodes, ',')
        WHERE LTRIM(RTRIM(value)) <> '';
    END;

    -- Clean up filters - ensure they're NULL if empty/placeholder
    IF @AccountCode = '' OR @AccountCode = 'null' SET @AccountCode = NULL;
    IF @AccountName = '' OR @AccountName = 'null' SET @AccountName = NULL;
    IF @BusinessPartnerCode = '' OR @BusinessPartnerCode = 'null' SET @BusinessPartnerCode = NULL;
    IF @BusinessPartnerName = '' OR @BusinessPartnerName = 'null' SET @BusinessPartnerName = NULL;
    IF @TransactionCode = '' OR @TransactionCode = 'null' SET @TransactionCode = NULL;
    IF @TransactionName = '' OR @TransactionName = 'null' SET @TransactionName = NULL;
    IF @VoucherType = '' OR @VoucherType = 'null' SET @VoucherType = NULL;

    -- =====================================================================
    -- 2. Get Customer/Vendor Account IDs (Accounts Receivable/Payable)
    -- =====================================================================

    SELECT id AS AccountId
    INTO #CustomerVendorAccounts
    FROM chart_accounts
    WHERE account_no LIKE '11%'
       OR account_no LIKE '12%'
       OR account_no LIKE '21%'
       OR account_no LIKE '22%'
       OR account_name LIKE '%receivable%'
       OR account_name LIKE '%payable%'
       OR account_name LIKE '%customer%'
       OR account_name LIKE '%vendor%'
       OR account_name LIKE '%debtor%'
       OR account_name LIKE '%creditor%';

    -- =====================================================================
    -- 3. CTE: Normalized Transactions
    -- =====================================================================

    WITH NormalizedTransactions AS (
        -- Sales Invoice (SI)
        SELECT
            je.document_date AS DocumentDate,
            je.posting_date AS PostingDate,
            je.due_date AS DueDate,
            je.journal_no AS VoucherNumber,
            'Sales Invoice' AS VoucherType,
            'SI' AS TransactionCode,
            'Sales Invoice' AS TransactionName,
            bp.id AS PartnerId,
            bp.code AS PartnerCode,
            bp.name AS PartnerName,
            ca.account_no AS AccountCode,
            ca.account_name AS AccountName,
            ca.id AS AccountId,
            CAST(si.invoice_no AS NVARCHAR(50)) AS ReferenceNumber,
            CAST(je.remarks AS NVARCHAR(MAX)) AS Narration,
            SUM(CASE WHEN cva.AccountId IS NOT NULL OR ca.id IS NULL THEN ISNULL(jea.debit,0)  ELSE 0 END) AS DebitAmount,
            SUM(CASE WHEN cva.AccountId IS NOT NULL OR ca.id IS NULL THEN ISNULL(jea.credit,0) ELSE 0 END) AS CreditAmount,
            SUM(CASE WHEN cva.AccountId IS NOT NULL OR ca.id IS NULL THEN ISNULL(jea.debit,0) - ISNULL(jea.credit,0) ELSE 0 END) AS NetAmount,
            si.total AS DocumentTotal,
            'sales_invoice' AS SourceTable,
            si.id AS SourceDocumentId,
            je.id AS JournalEntryId,
            MIN(jea.id) AS AccountingEntryId,
            NULL AS ReconciliationStatus,
            je.document_date AS SortDate,
            je.posting_date AS SortPostingDate,
            je.journal_no AS SortVoucherNumber,
            si.id AS SortDocumentId
        FROM sales_invoice si
        INNER JOIN journal_entry je ON si.journal_id = je.id
        INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
        LEFT JOIN chart_accounts ca ON jea.gl_account_id = ca.id
        INNER JOIN businesspartners bp ON si.customer_id = bp.id
        LEFT JOIN #CustomerVendorAccounts cva ON jea.gl_account_id = cva.AccountId
        WHERE je.is_active = 1
        GROUP BY
            je.document_date, je.posting_date, je.due_date, je.journal_no,
            bp.id, bp.code, bp.name, ca.account_no, ca.account_name, ca.id,
            si.invoice_no, CAST(je.remarks AS NVARCHAR(MAX)),
            si.total, si.id, je.id

        UNION ALL

        -- Sales Advance Payment (SAP) - Fixed to prevent double counting while keeping account
SELECT
    je.document_date AS DocumentDate,
    je.posting_date AS PostingDate,
    je.due_date AS DueDate,
    je.journal_no AS VoucherNumber,
    'Sales Advance Payment' AS VoucherType,
    'SAP' AS TransactionCode,
    'Sales Advance Payment' AS TransactionName,
    bp.id AS PartnerId,
    bp.code AS PartnerCode,
    bp.name AS PartnerName,
    -- Keep the account from customer
    ISNULL(ca_customer.account_no, '') AS AccountCode,
    ISNULL(ca_customer.account_name, '') AS AccountName,
    ISNULL(ca_customer.id, 0) AS AccountId,
    CAST(sap.invoice_no AS NVARCHAR(50)) AS ReferenceNumber,
    CAST(COALESCE(MAX(CAST(je.remarks AS NVARCHAR(MAX))), 'Sales Advance Payment') AS NVARCHAR(MAX)) AS Narration,
    -- Use sap.total directly, not sum of bas_amount
    sap.total AS DebitAmount,
    0 AS CreditAmount,
    sap.total AS NetAmount,
    sap.total AS DocumentTotal,
    'sales_adv_pay' AS SourceTable,
    sap.id AS SourceDocumentId,
    je.id AS JournalEntryId,
    NULL AS AccountingEntryId,
    NULL AS ReconciliationStatus,
    je.document_date AS SortDate,
    je.posting_date AS SortPostingDate,
    je.journal_no AS SortVoucherNumber,
    sap.id AS SortDocumentId
FROM sales_adv_pay sap
INNER JOIN journal_entry je ON sap.journal_id = je.id
INNER JOIN businesspartners bp ON sap.customer_id = bp.id
LEFT JOIN chart_accounts ca_customer ON ca_customer.id = bp.accounts_receivable_id
WHERE je.is_active = 1
    AND sap.is_active = 1
    AND sap.total > 0
GROUP BY
    je.document_date, 
    je.posting_date, 
    je.due_date, 
    je.journal_no,
    bp.id, 
    bp.code, 
    bp.name, 
    sap.invoice_no, 
    sap.total, 
    sap.id, 
    je.id,
    ca_customer.account_no,
    ca_customer.account_name,
    ca_customer.id

	UNION ALL

        -- Sales Credit Memo (SCM) - Fixed with proper Account ID
SELECT
    je.document_date AS DocumentDate,
    je.posting_date AS PostingDate,
    je.due_date AS DueDate,
    je.journal_no AS VoucherNumber,
    'Sales Credit Memo' AS VoucherType,
    'SCM' AS TransactionCode,
    'Sales Credit Memo' AS TransactionName,
    bp.id AS PartnerId,
    bp.code AS PartnerCode,
    bp.name AS PartnerName,
    -- Get the account from the customer account
    ISNULL(ca_customer.account_no, '') AS AccountCode,
    ISNULL(ca_customer.account_name, '') AS AccountName,
    ISNULL(ca_customer.id, 0) AS AccountId,
    CAST(scm.credit_no AS NVARCHAR(50)) AS ReferenceNumber,
    CAST(je.remarks AS NVARCHAR(MAX)) AS Narration,
    SUM(CASE WHEN cva.AccountId IS NOT NULL OR ca.id IS NULL THEN ISNULL(jea.debit,0) ELSE 0 END) AS DebitAmount,
    SUM(CASE WHEN cva.AccountId IS NOT NULL OR ca.id IS NULL THEN ISNULL(jea.credit,0) ELSE 0 END) AS CreditAmount,
    SUM(CASE WHEN cva.AccountId IS NOT NULL OR ca.id IS NULL THEN ISNULL(jea.debit,0) - ISNULL(jea.credit,0) ELSE 0 END) AS NetAmount,
    scm.total AS DocumentTotal,
    'sales_creditmemo' AS SourceTable,
    scm.id AS SourceDocumentId,
    je.id AS JournalEntryId,
    MIN(jea.id) AS AccountingEntryId,
    NULL AS ReconciliationStatus,
    je.document_date AS SortDate,
    je.posting_date AS SortPostingDate,
    je.journal_no AS SortVoucherNumber,
    scm.id AS SortDocumentId
FROM sales_creditmemo scm
INNER JOIN journal_entry je ON scm.journal_id = je.id
INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
LEFT JOIN chart_accounts ca ON jea.gl_account_id = ca.id
INNER JOIN businesspartners bp ON scm.customer_id = bp.id
LEFT JOIN chart_accounts ca_customer ON ca_customer.id = bp.accounts_receivable_id
LEFT JOIN #CustomerVendorAccounts cva ON jea.gl_account_id = cva.AccountId
WHERE je.is_active = 1
GROUP BY
    je.document_date, je.posting_date, je.due_date, je.journal_no,
    bp.id, bp.code, bp.name, 
    ca_customer.account_no, ca_customer.account_name, ca_customer.id,
    scm.credit_no, CAST(je.remarks AS NVARCHAR(MAX)),
    scm.total, scm.id, je.id

        UNION ALL

        -- Purchase Invoice (PI)
        SELECT
            je.document_date AS DocumentDate,
            je.posting_date AS PostingDate,
            je.due_date AS DueDate,
            je.journal_no AS VoucherNumber,
            'Purchase Invoice' AS VoucherType,
            'PI' AS TransactionCode,
            'Purchase Invoice' AS TransactionName,
            bp.id AS PartnerId,
            bp.code AS PartnerCode,
            bp.name AS PartnerName,
            ca.account_no AS AccountCode,
            ca.account_name AS AccountName,
            ca.id AS AccountId,
            CAST(pi.invoice_no AS NVARCHAR(50)) AS ReferenceNumber,
            CAST(je.remarks AS NVARCHAR(MAX)) AS Narration,
            SUM(CASE WHEN cva.AccountId IS NOT NULL OR ca.id IS NULL THEN ISNULL(jea.debit,0)  ELSE 0 END) AS DebitAmount,
            SUM(CASE WHEN cva.AccountId IS NOT NULL OR ca.id IS NULL THEN ISNULL(jea.credit,0) ELSE 0 END) AS CreditAmount,
            SUM(CASE WHEN cva.AccountId IS NOT NULL OR ca.id IS NULL THEN ISNULL(jea.debit,0) - ISNULL(jea.credit,0) ELSE 0 END) AS NetAmount,
            pi.total AS DocumentTotal,
            'purchase_invoice' AS SourceTable,
            pi.id AS SourceDocumentId,
            je.id AS JournalEntryId,
            MIN(jea.id) AS AccountingEntryId,
            NULL AS ReconciliationStatus,
            je.document_date AS SortDate,
            je.posting_date AS SortPostingDate,
            je.journal_no AS SortVoucherNumber,
            pi.id AS SortDocumentId
        FROM purchase_invoice pi
        INNER JOIN journal_entry je ON pi.journal_id = je.id
        INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
        LEFT JOIN chart_accounts ca ON jea.gl_account_id = ca.id
        INNER JOIN businesspartners bp ON pi.vendor_id = bp.id
        LEFT JOIN #CustomerVendorAccounts cva ON jea.gl_account_id = cva.AccountId
        WHERE je.is_active = 1
        GROUP BY
            je.document_date, je.posting_date, je.due_date, je.journal_no,
            bp.id, bp.code, bp.name, ca.account_no, ca.account_name, ca.id,
            pi.invoice_no, CAST(je.remarks AS NVARCHAR(MAX)),
            pi.total, pi.id, je.id

        UNION ALL

        -- Purchase Credit Memo (PCM)
        SELECT
            je.document_date AS DocumentDate,
            je.posting_date AS PostingDate,
            je.due_date AS DueDate,
            je.journal_no AS VoucherNumber,
            'Purchase Credit Memo' AS VoucherType,
            'PCM' AS TransactionCode,
            'Purchase Credit Memo' AS TransactionName,
            bp.id AS PartnerId,
            bp.code AS PartnerCode,
            bp.name AS PartnerName,
            ca.account_no AS AccountCode,
            ca.account_name AS AccountName,
            ca.id AS AccountId,
            CAST(pcm.credit_no AS NVARCHAR(50)) AS ReferenceNumber,
            CAST(je.remarks AS NVARCHAR(MAX)) AS Narration,
            SUM(CASE WHEN cva.AccountId IS NOT NULL OR ca.id IS NULL THEN ISNULL(jea.debit,0)  ELSE 0 END) AS DebitAmount,
            SUM(CASE WHEN cva.AccountId IS NOT NULL OR ca.id IS NULL THEN ISNULL(jea.credit,0) ELSE 0 END) AS CreditAmount,
            SUM(CASE WHEN cva.AccountId IS NOT NULL OR ca.id IS NULL THEN ISNULL(jea.debit,0) - ISNULL(jea.credit,0) ELSE 0 END) AS NetAmount,
            pcm.total AS DocumentTotal,
            'purchase_creditmemo' AS SourceTable,
            pcm.id AS SourceDocumentId,
            je.id AS JournalEntryId,
            MIN(jea.id) AS AccountingEntryId,
            NULL AS ReconciliationStatus,
            je.document_date AS SortDate,
            je.posting_date AS SortPostingDate,
            je.journal_no AS SortVoucherNumber,
            pcm.id AS SortDocumentId
        FROM purchase_creditmemo pcm
        INNER JOIN journal_entry je ON pcm.journal_id = je.id
        INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
        LEFT JOIN chart_accounts ca ON jea.gl_account_id = ca.id
        INNER JOIN businesspartners bp ON pcm.vendor_id = bp.id
        LEFT JOIN #CustomerVendorAccounts cva ON jea.gl_account_id = cva.AccountId
        WHERE je.is_active = 1
        GROUP BY
            je.document_date, je.posting_date, je.due_date, je.journal_no,
            bp.id, bp.code, bp.name, ca.account_no, ca.account_name, ca.id,
            pcm.credit_no, CAST(je.remarks AS NVARCHAR(MAX)),
            pcm.total, pcm.id, je.id

        UNION ALL

        -- Incoming Payments (IP) - Fixed with proper Account ID
SELECT
    je.document_date AS DocumentDate,
    je.posting_date AS PostingDate,
    je.due_date AS DueDate,
    je.journal_no AS VoucherNumber,
    'Incoming Payment' AS VoucherType,
    'IP' AS TransactionCode,
    'Incoming Payment' AS TransactionName,
    bp.id AS PartnerId,
    bp.code AS PartnerCode,
    bp.name AS PartnerName,
    -- Get the account from the customer account
    ISNULL(ca_customer.account_no, '') AS AccountCode,
    ISNULL(ca_customer.account_name, '') AS AccountName,
    ISNULL(ca_customer.id, 0) AS AccountId,
    CAST(ip.incoming_no AS NVARCHAR(50)) AS ReferenceNumber,
    CAST(COALESCE(je.remarks, ip.journal_remarks, ip.remarks) AS NVARCHAR(MAX)) AS Narration,
    SUM(CASE WHEN cva.AccountId IS NOT NULL OR ca.id IS NULL THEN ISNULL(jea.debit,0) ELSE 0 END) AS DebitAmount,
    SUM(CASE WHEN cva.AccountId IS NOT NULL OR ca.id IS NULL THEN ISNULL(jea.credit,0) ELSE 0 END) AS CreditAmount,
    SUM(CASE WHEN cva.AccountId IS NOT NULL OR ca.id IS NULL THEN ISNULL(jea.debit,0) - ISNULL(jea.credit,0) ELSE 0 END) AS NetAmount,
    ip.total_amount AS DocumentTotal,
    'incoming_payments' AS SourceTable,
    ip.id AS SourceDocumentId,
    je.id AS JournalEntryId,
    MIN(jea.id) AS AccountingEntryId,
    NULL AS ReconciliationStatus,
    je.document_date AS SortDate,
    je.posting_date AS SortPostingDate,
    je.journal_no AS SortVoucherNumber,
    ip.id AS SortDocumentId
FROM incoming_payments ip
INNER JOIN journal_entry je ON ip.transaction_no = je.id
INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
LEFT JOIN chart_accounts ca ON jea.gl_account_id = ca.id
INNER JOIN businesspartners bp ON ip.vendor_id = bp.id
LEFT JOIN chart_accounts ca_customer ON ca_customer.id = bp.accounts_receivable_id
LEFT JOIN #CustomerVendorAccounts cva ON jea.gl_account_id = cva.AccountId
WHERE je.is_active = 1
GROUP BY
    je.document_date, je.posting_date, je.due_date, je.journal_no,
    bp.id, bp.code, bp.name, 
    ca_customer.account_no, ca_customer.account_name, ca_customer.id,
    ip.incoming_no, CAST(COALESCE(je.remarks, ip.journal_remarks, ip.remarks) AS NVARCHAR(MAX)),
    ip.total_amount, ip.id, je.id

        UNION ALL

        -- Outgoing Payments (OP) - Fixed with proper Account ID
SELECT
    je.document_date AS DocumentDate,
    je.posting_date AS PostingDate,
    je.due_date AS DueDate,
    je.journal_no AS VoucherNumber,
    'Outgoing Payment' AS VoucherType,
    'OP' AS TransactionCode,
    'Outgoing Payment' AS TransactionName,
    bp.id AS PartnerId,
    bp.code AS PartnerCode,
    bp.name AS PartnerName,
    -- Get the account from the customer account
    ISNULL(ca_customer.account_no, '') AS AccountCode,
    ISNULL(ca_customer.account_name, '') AS AccountName,
    ISNULL(ca_customer.id, 0) AS AccountId,
    CAST(op.outgoing_no AS NVARCHAR(50)) AS ReferenceNumber,
    CAST(COALESCE(je.remarks, op.journal_remarks, op.remarks) AS NVARCHAR(MAX)) AS Narration,
    SUM(CASE WHEN cva.AccountId IS NOT NULL OR ca.id IS NULL THEN ISNULL(jea.debit,0) ELSE 0 END) AS DebitAmount,
    SUM(CASE WHEN cva.AccountId IS NOT NULL OR ca.id IS NULL THEN ISNULL(jea.credit,0) ELSE 0 END) AS CreditAmount,
    SUM(CASE WHEN cva.AccountId IS NOT NULL OR ca.id IS NULL THEN ISNULL(jea.debit,0) - ISNULL(jea.credit,0) ELSE 0 END) AS NetAmount,
    op.total_amount AS DocumentTotal,
    'outgoing_payments' AS SourceTable,
    op.id AS SourceDocumentId,
    je.id AS JournalEntryId,
    MIN(jea.id) AS AccountingEntryId,
    NULL AS ReconciliationStatus,
    je.document_date AS SortDate,
    je.posting_date AS SortPostingDate,
    je.journal_no AS SortVoucherNumber,
    op.id AS SortDocumentId
FROM outgoing_payments op
INNER JOIN journal_entry je ON op.transaction_no = je.id
INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
LEFT JOIN chart_accounts ca ON jea.gl_account_id = ca.id
INNER JOIN businesspartners bp ON op.vendor_id = bp.id
LEFT JOIN chart_accounts ca_customer ON ca_customer.id = bp.accounts_receivable_id
LEFT JOIN #CustomerVendorAccounts cva ON jea.gl_account_id = cva.AccountId
WHERE je.is_active = 1
GROUP BY
    je.document_date, je.posting_date, je.due_date, je.journal_no,
    bp.id, bp.code, bp.name,
    ca_customer.account_no, ca_customer.account_name, ca_customer.id,
    op.outgoing_no, CAST(COALESCE(je.remarks, op.journal_remarks, op.remarks) AS NVARCHAR(MAX)),
    op.total_amount, op.id, je.id

        UNION ALL

        -- Journal Entry (JE)
        SELECT
            je.document_date AS DocumentDate,
            je.posting_date AS PostingDate,
            je.due_date AS DueDate,
            je.journal_no AS VoucherNumber,
            'Journal Entry' AS VoucherType,
            'JE' AS TransactionCode,
            'Journal Entry' AS TransactionName,
            bp.id AS PartnerId,
            bp.code AS PartnerCode,
            bp.name AS PartnerName,
            ca.account_no AS AccountCode,
            ca.account_name AS AccountName,
            ca.id AS AccountId,
            CAST(je.journal_no AS NVARCHAR(50)) AS ReferenceNumber,
            CAST(je.remarks AS NVARCHAR(MAX)) AS Narration,
            SUM(ISNULL(jea.debit, 0)) AS DebitAmount,
            SUM(ISNULL(jea.credit, 0)) AS CreditAmount,
            SUM(ISNULL(jea.debit, 0) - ISNULL(jea.credit, 0)) AS NetAmount,
            NULL AS DocumentTotal,
            'journal_entry' AS SourceTable,
            je.id AS SourceDocumentId,
            je.id AS JournalEntryId,
            MIN(jea.id) AS AccountingEntryId,
            NULL AS ReconciliationStatus,
            je.document_date AS SortDate,
            je.posting_date AS SortPostingDate,
            je.journal_no AS SortVoucherNumber,
            je.id AS SortDocumentId
        FROM journal_entry je
        INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
        LEFT JOIN chart_accounts ca ON jea.gl_account_id = ca.id
        INNER JOIN businesspartners bp ON jea.gl_account_id = bp.id
        WHERE 
            je.origin = 'JE'
            AND jea.remarks IS NOT NULL
            AND (
                UPPER(CONVERT(NVARCHAR(MAX), jea.remarks)) LIKE '%CUSTOMER%' 
                OR UPPER(CONVERT(NVARCHAR(MAX), jea.remarks)) LIKE '%VENDOR%' 
                OR UPPER(CONVERT(NVARCHAR(MAX), jea.remarks)) LIKE '%SUPPLIER%'
            )
        GROUP BY
            je.document_date, je.posting_date, je.due_date, je.journal_no,
            ca.account_no, ca.account_name, ca.id,
            CAST(je.remarks AS NVARCHAR(MAX)), je.id,
            bp.id, bp.code, bp.name

        UNION ALL

        -- Contra Entry (CE)
        SELECT
            c.document_date AS DocumentDate,
            c.posting_date AS PostingDate,
            c.due_date AS DueDate,
            c.contra_no AS VoucherNumber,
            'Contra Entry' AS VoucherType,
            'CE' AS TransactionCode,
            'Contra Entry' AS TransactionName,
            NULL AS PartnerId,
            NULL AS PartnerCode,
            NULL AS PartnerName,
            ca.account_no AS AccountCode,
            ca.account_name AS AccountName,
            ca.id AS AccountId,
            CAST(c.contra_no AS NVARCHAR(50)) AS ReferenceNumber,
            CAST(c.remarks AS NVARCHAR(MAX)) AS Narration,
            SUM(CASE WHEN cva.AccountId IS NOT NULL THEN ISNULL(cacc.debit,0)  ELSE 0 END) AS DebitAmount,
            SUM(CASE WHEN cva.AccountId IS NOT NULL THEN ISNULL(cacc.credit,0) ELSE 0 END) AS CreditAmount,
            SUM(CASE WHEN cva.AccountId IS NOT NULL THEN ISNULL(cacc.debit,0) - ISNULL(cacc.credit,0) ELSE 0 END) AS NetAmount,
            NULL AS DocumentTotal,
            'contra' AS SourceTable,
            c.id AS SourceDocumentId,
            c.id AS JournalEntryId,
            MIN(cacc.id) AS AccountingEntryId,
            NULL AS ReconciliationStatus,
            c.document_date AS SortDate,
            c.posting_date AS SortPostingDate,
            c.contra_no AS SortVoucherNumber,
            c.id AS SortDocumentId
        FROM contra c
        INNER JOIN contra_accounting cacc ON c.id = cacc.contra_id
        INNER JOIN chart_accounts ca ON cacc.gl_account_id = ca.id
        LEFT JOIN #CustomerVendorAccounts cva ON cacc.gl_account_id = cva.AccountId
        WHERE c.is_active = 1
        GROUP BY
            c.document_date, c.posting_date, c.due_date, c.contra_no,
            ca.account_no, ca.account_name, ca.id,
            CAST(c.remarks AS NVARCHAR(MAX)), c.id
    ),

    -- =====================================================================
    -- 4. Get BP Opening Balance ANCHOR (STRICTLY BEFORE FromDate)
    --    FIX: changed <= to <  so the anchor never sits ON the FromDate
    --    itself. Otherwise, when FromDate advances onto the anchor's own
    --    date, the anchor keeps being re-selected and the balance appears
    --    "frozen" instead of moving forward with new transactions.
    -- =====================================================================

    BPOpeningBalances AS (
        SELECT
            bod.bp_id AS PartnerId,
            bod.opening_balance AS OpeningBalance,
            CASE @DateType
                WHEN 'Document Date' THEN bo.document_date
                WHEN 'Posting Date' THEN bo.posting_date
                WHEN 'Due Date' THEN bod.due_date
                ELSE bo.document_date
            END AS AnchorDate,
            ROW_NUMBER() OVER (
                PARTITION BY bod.bp_id
                ORDER BY
                    CASE @DateType
                        WHEN 'Document Date' THEN bo.document_date
                        WHEN 'Posting Date' THEN bo.posting_date
                        WHEN 'Due Date' THEN bod.due_date
                        ELSE bo.document_date
                    END DESC
            ) AS rn
        FROM bp_opening_items bod
        INNER JOIN bp_opening bo ON bod.bp_opening_id = bo.id
        WHERE bo.is_active = 1
            AND (
                (@DateType = 'Document Date' AND bo.document_date < @FromDate)
                OR (@DateType = 'Posting Date' AND bo.posting_date < @FromDate)
                OR (@DateType = 'Due Date' AND bod.due_date < @FromDate)
            )
    ),


     -- =====================================================================
    -- 5. Most recent BP Opening Balance (anchor) per partner
    -- =====================================================================

    LatestBPOpeningBalances AS (
        SELECT PartnerId, OpeningBalance, AnchorDate
        FROM BPOpeningBalances
        WHERE rn = 1
    ),

   -- =====================================================================
    -- 6. Unified per-partner ledger: anchor opening balance + every
    --    qualifying transaction, so we can compute ONE continuous running
    --    balance instead of an anchor+gap split (which was silently
    --    resolving to 0 and freezing the opening balance).
    -- =====================================================================

    UnifiedPartnerLedger AS (
        -- the BP Opening anchor itself, as a synthetic "day zero" entry
        SELECT
            lob.PartnerId,
            lob.AnchorDate AS EventDate,
            lob.OpeningBalance AS NetAmount,
            0 AS SortPriority          -- anchor sorts before same-day txns
        FROM LatestBPOpeningBalances lob

        UNION ALL

        -- every transaction that would ever affect this partner's balance,
        -- same filters as FilteredTransactions, but with NO date-range cap
        SELECT
            nt.PartnerId,
            CASE @DateType
                WHEN 'Document Date' THEN nt.DocumentDate
                WHEN 'Posting Date'  THEN nt.PostingDate
                WHEN 'Due Date'      THEN nt.DueDate
                ELSE nt.DocumentDate
            END AS EventDate,
            nt.NetAmount,
            1 AS SortPriority
        FROM NormalizedTransactions nt
        WHERE nt.PartnerId IS NOT NULL
            AND (@BusinessPartnerCode IS NULL OR nt.PartnerCode = @BusinessPartnerCode)
            AND (@BusinessPartnerName IS NULL OR nt.PartnerName LIKE '%' + @BusinessPartnerName + '%')
            AND (NOT EXISTS (SELECT 1 FROM @PartnerIds) OR nt.PartnerId IN (SELECT Id FROM @PartnerIds))
            AND (@AccountCode IS NULL OR nt.AccountCode = @AccountCode)
            AND (@AccountName IS NULL OR nt.AccountName LIKE '%' + @AccountName + '%')
            AND (NOT EXISTS (SELECT 1 FROM @AccountIds) OR nt.AccountId IN (SELECT Id FROM @AccountIds))
            AND (@TransactionCode IS NULL OR nt.TransactionCode = @TransactionCode)
            AND (@TransactionName IS NULL OR nt.TransactionName LIKE '%' + @TransactionName + '%')
            AND (NOT EXISTS (SELECT 1 FROM @TransactionCodeList) OR nt.TransactionCode IN (SELECT Code FROM @TransactionCodeList))
            AND (@VoucherType IS NULL OR nt.VoucherType = @VoucherType)
    ),

    -- Collapse same partner+date+priority rows into ONE row first, so the
    -- running-sum window function never has to break a tie between rows
    -- that share an EventDate (e.g. an invoice's multiple GL lines, where
    -- only one line carries the real NetAmount and the rest are 0). Ties
    -- there previously let the engine pick a row with a partial running
    -- total, freezing the opening balance.
    UnifiedPartnerLedgerAgg AS (
        SELECT PartnerId, EventDate, SortPriority, SUM(NetAmount) AS NetAmount
        FROM UnifiedPartnerLedger
        GROUP BY PartnerId, EventDate, SortPriority
    ),

    -- running total across the WHOLE history per partner (anchor included)
    UnifiedRunningBalance AS (
        SELECT
            PartnerId,
            EventDate,
            SortPriority,
            SUM(NetAmount) OVER (
                PARTITION BY PartnerId
                ORDER BY EventDate, SortPriority
                ROWS UNBOUNDED PRECEDING
            ) AS RunningTotal
        FROM UnifiedPartnerLedgerAgg
    ),

    -- =====================================================================
    -- 7. Opening Balance = running total of the LAST event strictly
    --    before @FromDate. This is literally "yesterday's closing balance",
    --    which is what advances correctly as FromDate moves forward.
    -- =====================================================================

    OpeningBalances AS (
        SELECT PartnerId, RunningTotal AS OpeningBalance
        FROM (
            SELECT
                PartnerId,
                RunningTotal,
                ROW_NUMBER() OVER (PARTITION BY PartnerId ORDER BY EventDate DESC, SortPriority DESC) AS rn
            FROM UnifiedRunningBalance
            WHERE EventDate < @FromDate
        ) x
        WHERE rn = 1
    ),

    -- =====================================================================
    -- 8. Filter Transactions (for the date range)
    -- =====================================================================

    FilteredTransactions AS (
        SELECT *
        FROM NormalizedTransactions
        WHERE 1 = 1
            AND (DebitAmount <> 0 OR CreditAmount <> 0 OR ReconciliationStatus IS NOT NULL)
            AND PartnerId IS NOT NULL
            AND (
                (@DateType = 'Document Date' AND DocumentDate BETWEEN @FromDate AND @ToDate)
                OR (@DateType = 'Posting Date' AND PostingDate BETWEEN @FromDate AND @ToDate)
                OR (@DateType = 'Due Date' AND DueDate BETWEEN @FromDate AND @ToDate)
            )
            AND (@BusinessPartnerCode IS NULL OR PartnerCode = @BusinessPartnerCode)
            AND (@BusinessPartnerName IS NULL OR PartnerName LIKE '%' + @BusinessPartnerName + '%')
            AND (NOT EXISTS (SELECT 1 FROM @PartnerIds) OR PartnerId IN (SELECT Id FROM @PartnerIds))
            AND (@AccountCode IS NULL OR AccountCode = @AccountCode)
            AND (@AccountName IS NULL OR AccountName LIKE '%' + @AccountName + '%')
            AND (NOT EXISTS (SELECT 1 FROM @AccountIds) OR AccountId IN (SELECT Id FROM @AccountIds))
            AND (@TransactionCode IS NULL OR TransactionCode = @TransactionCode)
            AND (@TransactionName IS NULL OR TransactionName LIKE '%' + @TransactionName + '%')
            AND (
                NOT EXISTS (SELECT 1 FROM @TransactionCodeList) 
                OR TransactionCode IN (SELECT Code FROM @TransactionCodeList)
            )
            AND (@VoucherType IS NULL OR VoucherType = @VoucherType)
    ),

    -- =====================================================================
    -- 9. Add Opening Balance to Transactions
    -- =====================================================================

    TransactionsWithOpeningBalance AS (
        SELECT 
            ft.*,
            ISNULL(ob.OpeningBalance, 0) AS OpeningBalance
        FROM FilteredTransactions ft
        LEFT JOIN OpeningBalances ob ON ft.PartnerId = ob.PartnerId
    ),

    -- =====================================================================
    -- 10. Calculate Running Balance
    -- =====================================================================

    TransactionsWithRunningBalance AS (
        SELECT
            *,
            OpeningBalance +
            SUM(ISNULL(NetAmount, 0))
            OVER (
                PARTITION BY PartnerId
                ORDER BY
                    SortDate,
                    SortPostingDate,
                    SortVoucherNumber,
                    SortDocumentId
                ROWS UNBOUNDED PRECEDING
            ) AS RunningBalance
        FROM TransactionsWithOpeningBalance
    )

    -- =====================================================================
    -- 11. Final Output
    -- =====================================================================

    SELECT
        DocumentDate,
        PostingDate,
        DueDate,
        VoucherNumber,
        VoucherType,
        TransactionCode,
        TransactionName,
        PartnerId,
        PartnerCode,
        PartnerName,
        AccountCode,
        AccountName,
        ReferenceNumber,
        Narration,
        ISNULL(DebitAmount, 0) AS DebitAmount,
        ISNULL(CreditAmount, 0) AS CreditAmount,
        ISNULL(NetAmount, 0) AS NetAmount,
        DocumentTotal,
        ISNULL(OpeningBalance, 0) AS OpeningBalance,
        ISNULL(RunningBalance, 0) AS RunningBalance,
        SourceTable,
        SourceDocumentId,
        JournalEntryId,
        AccountingEntryId,
        ReconciliationStatus
    FROM TransactionsWithRunningBalance
    ORDER BY
        SortDate,
        SortPostingDate,
        SortVoucherNumber,
        SortDocumentId;

    -- Clean up temp table
    DROP TABLE #CustomerVendorAccounts;

END;

---------------------14-07-2026 05:53:13 PM---------------------

USE [efs_live_db]
GO
/****** Object:  StoredProcedure [dbo].[sp_GetGeneralLedgerReport]    Script Date: 14-07-2026 05:53:13 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
ALTER PROCEDURE [dbo].[sp_GetGeneralLedgerReport]
    -- Filter Parameters
    @FromDate DATE = NULL,
    @ToDate DATE = NULL,
    @DateType VARCHAR(20) = 'Document Date',
    @BusinessPartnerCode VARCHAR(50) = NULL,
    @BusinessPartnerName VARCHAR(255) = NULL,
    @SelectedPartners NVARCHAR(MAX) = NULL,
    @AccountCode VARCHAR(50) = NULL,
    @AccountName VARCHAR(255) = NULL,
    @SelectedAccounts NVARCHAR(MAX) = NULL,
    @TransactionCode VARCHAR(50) = NULL,
    @TransactionName VARCHAR(255) = NULL,
    @TransactionCodes NVARCHAR(MAX) = NULL,
    @VoucherType VARCHAR(50) = NULL,
    @ReconciliationStatus VARCHAR(20) = 'All',
    @SelectionCriteria VARCHAR(50) = NULL
AS
BEGIN
    SET NOCOUNT ON;

    -- =====================================================================
    -- 1. Parse Input Parameters
    -- =====================================================================

    DECLARE @PartnerIds TABLE (Id INT);
    IF @SelectedPartners IS NOT NULL AND @SelectedPartners <> '' AND @SelectedPartners <> 'null'
    BEGIN
        INSERT INTO @PartnerIds (Id)
        SELECT TRY_CONVERT(INT, LTRIM(RTRIM(value)))
        FROM STRING_SPLIT(@SelectedPartners, ',')
        WHERE TRY_CONVERT(INT, LTRIM(RTRIM(value))) IS NOT NULL;
    END;

    DECLARE @AccountIds TABLE (Id INT);
    IF @SelectedAccounts IS NOT NULL AND @SelectedAccounts <> '' AND @SelectedAccounts <> 'null'
    BEGIN
        INSERT INTO @AccountIds (Id)
        SELECT TRY_CONVERT(INT, LTRIM(RTRIM(value)))
        FROM STRING_SPLIT(@SelectedAccounts, ',')
        WHERE TRY_CONVERT(INT, LTRIM(RTRIM(value))) IS NOT NULL;
    END;

    DECLARE @TransactionCodeList TABLE (Code VARCHAR(50));
    IF @TransactionCodes IS NOT NULL AND @TransactionCodes <> '' AND @TransactionCodes <> 'null'
    BEGIN
        INSERT INTO @TransactionCodeList (Code)
        SELECT LTRIM(RTRIM(value))
        FROM STRING_SPLIT(@TransactionCodes, ',')
        WHERE LTRIM(RTRIM(value)) <> '';
    END;

    -- Clean up filters - ensure they're NULL if empty/placeholder
    IF @AccountCode = '' OR @AccountCode = 'null' SET @AccountCode = NULL;
    IF @AccountName = '' OR @AccountName = 'null' SET @AccountName = NULL;
    IF @BusinessPartnerCode = '' OR @BusinessPartnerCode = 'null' SET @BusinessPartnerCode = NULL;
    IF @BusinessPartnerName = '' OR @BusinessPartnerName = 'null' SET @BusinessPartnerName = NULL;
    IF @TransactionCode = '' OR @TransactionCode = 'null' SET @TransactionCode = NULL;
    IF @TransactionName = '' OR @TransactionName = 'null' SET @TransactionName = NULL;
    IF @VoucherType = '' OR @VoucherType = 'null' SET @VoucherType = NULL;

    -- =====================================================================
    -- 2. Get Customer/Vendor Account IDs (Accounts Receivable/Payable)
    -- =====================================================================

    SELECT id AS AccountId
    INTO #CustomerVendorAccounts
    FROM chart_accounts
    WHERE account_no LIKE '11%'
       OR account_no LIKE '12%'
       OR account_no LIKE '21%'
       OR account_no LIKE '22%'
       OR account_name LIKE '%receivable%'
       OR account_name LIKE '%payable%'
       OR account_name LIKE '%customer%'
       OR account_name LIKE '%vendor%'
       OR account_name LIKE '%debtor%'
       OR account_name LIKE '%creditor%';

    -- =====================================================================
    -- 3. CTE: Normalized Transactions
    -- =====================================================================

    WITH NormalizedTransactions AS (
        -- Sales Invoice (SI)
        SELECT
            je.document_date AS DocumentDate,
            je.posting_date AS PostingDate,
            je.due_date AS DueDate,
            je.journal_no AS VoucherNumber,
            'Sales Invoice' AS VoucherType,
            'SI' AS TransactionCode,
            'Sales Invoice' AS TransactionName,
            bp.id AS PartnerId,
            bp.code AS PartnerCode,
            bp.name AS PartnerName,
            ca.account_no AS AccountCode,
            ca.account_name AS AccountName,
            ca.id AS AccountId,
            CAST(si.invoice_no AS NVARCHAR(50)) AS ReferenceNumber,
            CAST(je.remarks AS NVARCHAR(MAX)) AS Narration,
            SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0)  ELSE 0 END) AS DebitAmount,
SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.credit,0) ELSE 0 END) AS CreditAmount,
SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0) - ISNULL(jea.credit,0) ELSE 0 END) AS NetAmount,
            si.total AS DocumentTotal,
            'sales_invoice' AS SourceTable,
            si.id AS SourceDocumentId,
            je.id AS JournalEntryId,
            MIN(jea.id) AS AccountingEntryId,
            NULL AS ReconciliationStatus,
            je.document_date AS SortDate,
            je.posting_date AS SortPostingDate,
            je.journal_no AS SortVoucherNumber,
            si.id AS SortDocumentId
        FROM sales_invoice si
        INNER JOIN journal_entry je ON si.journal_id = je.id
        INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
        LEFT JOIN chart_accounts ca ON jea.gl_account_id = ca.id
        INNER JOIN businesspartners bp ON si.customer_id = bp.id
        LEFT JOIN #CustomerVendorAccounts cva ON jea.gl_account_id = cva.AccountId
        WHERE je.is_active = 1
        GROUP BY
            je.document_date, je.posting_date, je.due_date, je.journal_no,
            bp.id, bp.code, bp.name, ca.account_no, ca.account_name, ca.id,
            si.invoice_no, CAST(je.remarks AS NVARCHAR(MAX)),
            si.total, si.id, je.id

        UNION ALL

        -- Sales Advance Payment (SAP) - Fixed to prevent double counting while keeping account
SELECT
    je.document_date AS DocumentDate,
    je.posting_date AS PostingDate,
    je.due_date AS DueDate,
    je.journal_no AS VoucherNumber,
    'Sales Advance Payment' AS VoucherType,
    'SAP' AS TransactionCode,
    'Sales Advance Payment' AS TransactionName,
    bp.id AS PartnerId,
    bp.code AS PartnerCode,
    bp.name AS PartnerName,
    -- Keep the account from customer
    ISNULL(ca_customer.account_no, '') AS AccountCode,
    ISNULL(ca_customer.account_name, '') AS AccountName,
    ISNULL(ca_customer.id, 0) AS AccountId,
    CAST(sap.invoice_no AS NVARCHAR(50)) AS ReferenceNumber,
    CAST(COALESCE(MAX(CAST(je.remarks AS NVARCHAR(MAX))), 'Sales Advance Payment') AS NVARCHAR(MAX)) AS Narration,
    -- Use sap.total directly, not sum of bas_amount
    sap.total AS DebitAmount,
    0 AS CreditAmount,
    sap.total AS NetAmount,
    sap.total AS DocumentTotal,
    'sales_adv_pay' AS SourceTable,
    sap.id AS SourceDocumentId,
    je.id AS JournalEntryId,
    NULL AS AccountingEntryId,
    NULL AS ReconciliationStatus,
    je.document_date AS SortDate,
    je.posting_date AS SortPostingDate,
    je.journal_no AS SortVoucherNumber,
    sap.id AS SortDocumentId
FROM sales_adv_pay sap
INNER JOIN journal_entry je ON sap.journal_id = je.id
INNER JOIN businesspartners bp ON sap.customer_id = bp.id
LEFT JOIN chart_accounts ca_customer ON ca_customer.id = bp.accounts_receivable_id
WHERE je.is_active = 1
    AND sap.is_active = 1
    AND sap.total > 0
GROUP BY
    je.document_date, 
    je.posting_date, 
    je.due_date, 
    je.journal_no,
    bp.id, 
    bp.code, 
    bp.name, 
    sap.invoice_no, 
    sap.total, 
    sap.id, 
    je.id,
    ca_customer.account_no,
    ca_customer.account_name,
    ca_customer.id

	UNION ALL

        -- Sales Credit Memo (SCM) - Fixed with proper Account ID
SELECT
    je.document_date AS DocumentDate,
    je.posting_date AS PostingDate,
    je.due_date AS DueDate,
    je.journal_no AS VoucherNumber,
    'Sales Credit Memo' AS VoucherType,
    'SCM' AS TransactionCode,
    'Sales Credit Memo' AS TransactionName,
    bp.id AS PartnerId,
    bp.code AS PartnerCode,
    bp.name AS PartnerName,
    -- Get the account from the customer account
    ISNULL(ca_customer.account_no, '') AS AccountCode,
    ISNULL(ca_customer.account_name, '') AS AccountName,
    ISNULL(ca_customer.id, 0) AS AccountId,
    CAST(scm.credit_no AS NVARCHAR(50)) AS ReferenceNumber,
    CAST(je.remarks AS NVARCHAR(MAX)) AS Narration,
    SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0) ELSE 0 END) AS DebitAmount,
SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.credit,0) ELSE 0 END) AS CreditAmount,
SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0) - ISNULL(jea.credit,0) ELSE 0 END) AS NetAmount,
    scm.total AS DocumentTotal,
    'sales_creditmemo' AS SourceTable,
    scm.id AS SourceDocumentId,
    je.id AS JournalEntryId,
    MIN(jea.id) AS AccountingEntryId,
    NULL AS ReconciliationStatus,
    je.document_date AS SortDate,
    je.posting_date AS SortPostingDate,
    je.journal_no AS SortVoucherNumber,
    scm.id AS SortDocumentId
FROM sales_creditmemo scm
INNER JOIN journal_entry je ON scm.journal_id = je.id
INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
LEFT JOIN chart_accounts ca ON jea.gl_account_id = ca.id
INNER JOIN businesspartners bp ON scm.customer_id = bp.id
LEFT JOIN chart_accounts ca_customer ON ca_customer.id = bp.accounts_receivable_id
LEFT JOIN #CustomerVendorAccounts cva ON jea.gl_account_id = cva.AccountId
WHERE je.is_active = 1
GROUP BY
    je.document_date, je.posting_date, je.due_date, je.journal_no,
    bp.id, bp.code, bp.name, 
    ca_customer.account_no, ca_customer.account_name, ca_customer.id,
    scm.credit_no, CAST(je.remarks AS NVARCHAR(MAX)),
    scm.total, scm.id, je.id

        UNION ALL

        -- Purchase Invoice (PI)
        SELECT
            je.document_date AS DocumentDate,
            je.posting_date AS PostingDate,
            je.due_date AS DueDate,
            je.journal_no AS VoucherNumber,
            'Purchase Invoice' AS VoucherType,
            'PI' AS TransactionCode,
            'Purchase Invoice' AS TransactionName,
            bp.id AS PartnerId,
            bp.code AS PartnerCode,
            bp.name AS PartnerName,
            ca.account_no AS AccountCode,
            ca.account_name AS AccountName,
            ca.id AS AccountId,
            CAST(pi.invoice_no AS NVARCHAR(50)) AS ReferenceNumber,
            CAST(je.remarks AS NVARCHAR(MAX)) AS Narration,
            SUM(CASE WHEN cva.AccountId IS NOT NULL OR ca.id IS NULL THEN ISNULL(jea.debit,0)  ELSE 0 END) AS DebitAmount,
SUM(CASE WHEN cva.AccountId IS NOT NULL OR ca.id IS NULL THEN ISNULL(jea.credit,0) ELSE 0 END) AS CreditAmount,
SUM(CASE WHEN cva.AccountId IS NOT NULL OR ca.id IS NULL THEN ISNULL(jea.debit,0) - ISNULL(jea.credit,0) ELSE 0 END) AS NetAmount,
            pi.total AS DocumentTotal,
            'purchase_invoice' AS SourceTable,
            pi.id AS SourceDocumentId,
            je.id AS JournalEntryId,
            MIN(jea.id) AS AccountingEntryId,
            NULL AS ReconciliationStatus,
            je.document_date AS SortDate,
            je.posting_date AS SortPostingDate,
            je.journal_no AS SortVoucherNumber,
            pi.id AS SortDocumentId
        FROM purchase_invoice pi
        INNER JOIN journal_entry je ON pi.journal_id = je.id
        INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
        LEFT JOIN chart_accounts ca ON jea.gl_account_id = ca.id
        INNER JOIN businesspartners bp ON pi.vendor_id = bp.id
        LEFT JOIN #CustomerVendorAccounts cva ON jea.gl_account_id = cva.AccountId
        WHERE je.is_active = 1
        GROUP BY
            je.document_date, je.posting_date, je.due_date, je.journal_no,
            bp.id, bp.code, bp.name, ca.account_no, ca.account_name, ca.id,
            pi.invoice_no, CAST(je.remarks AS NVARCHAR(MAX)),
            pi.total, pi.id, je.id

        UNION ALL

        -- Purchase Credit Memo (PCM)
        SELECT
            je.document_date AS DocumentDate,
            je.posting_date AS PostingDate,
            je.due_date AS DueDate,
            je.journal_no AS VoucherNumber,
            'Purchase Credit Memo' AS VoucherType,
            'PCM' AS TransactionCode,
            'Purchase Credit Memo' AS TransactionName,
            bp.id AS PartnerId,
            bp.code AS PartnerCode,
            bp.name AS PartnerName,
            ca.account_no AS AccountCode,
            ca.account_name AS AccountName,
            ca.id AS AccountId,
            CAST(pcm.credit_no AS NVARCHAR(50)) AS ReferenceNumber,
            CAST(je.remarks AS NVARCHAR(MAX)) AS Narration,
           SUM(CASE WHEN cva.AccountId IS NOT NULL OR ca.id IS NULL THEN ISNULL(jea.debit,0)  ELSE 0 END) AS DebitAmount,
SUM(CASE WHEN cva.AccountId IS NOT NULL OR ca.id IS NULL THEN ISNULL(jea.credit,0) ELSE 0 END) AS CreditAmount,
SUM(CASE WHEN cva.AccountId IS NOT NULL OR ca.id IS NULL THEN ISNULL(jea.debit,0) - ISNULL(jea.credit,0) ELSE 0 END) AS NetAmount,
            pcm.total AS DocumentTotal,
            'purchase_creditmemo' AS SourceTable,
            pcm.id AS SourceDocumentId,
            je.id AS JournalEntryId,
            MIN(jea.id) AS AccountingEntryId,
            NULL AS ReconciliationStatus,
            je.document_date AS SortDate,
            je.posting_date AS SortPostingDate,
            je.journal_no AS SortVoucherNumber,
            pcm.id AS SortDocumentId
        FROM purchase_creditmemo pcm
        INNER JOIN journal_entry je ON pcm.journal_id = je.id
        INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
        LEFT JOIN chart_accounts ca ON jea.gl_account_id = ca.id
        INNER JOIN businesspartners bp ON pcm.vendor_id = bp.id
        LEFT JOIN #CustomerVendorAccounts cva ON jea.gl_account_id = cva.AccountId
        WHERE je.is_active = 1
        GROUP BY
            je.document_date, je.posting_date, je.due_date, je.journal_no,
            bp.id, bp.code, bp.name, ca.account_no, ca.account_name, ca.id,
            pcm.credit_no, CAST(je.remarks AS NVARCHAR(MAX)),
            pcm.total, pcm.id, je.id

        UNION ALL

        -- Incoming Payments (IP) - Fixed with proper Account ID
SELECT
    je.document_date AS DocumentDate,
    je.posting_date AS PostingDate,
    je.due_date AS DueDate,
    je.journal_no AS VoucherNumber,
    'Incoming Payment' AS VoucherType,
    'IP' AS TransactionCode,
    'Incoming Payment' AS TransactionName,
    bp.id AS PartnerId,
    bp.code AS PartnerCode,
    bp.name AS PartnerName,
    -- Get the account from the customer account
    ISNULL(ca_customer.account_no, '') AS AccountCode,
    ISNULL(ca_customer.account_name, '') AS AccountName,
    ISNULL(ca_customer.id, 0) AS AccountId,
    CAST(ip.incoming_no AS NVARCHAR(50)) AS ReferenceNumber,
    CAST(COALESCE(je.remarks, ip.journal_remarks, ip.remarks) AS NVARCHAR(MAX)) AS Narration,
    SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0) ELSE 0 END) AS DebitAmount,
SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.credit,0) ELSE 0 END) AS CreditAmount,
SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0) - ISNULL(jea.credit,0) ELSE 0 END) AS NetAmount,
    ip.total_amount AS DocumentTotal,
    'incoming_payments' AS SourceTable,
    ip.id AS SourceDocumentId,
    je.id AS JournalEntryId,
    MIN(jea.id) AS AccountingEntryId,
    NULL AS ReconciliationStatus,
    je.document_date AS SortDate,
    je.posting_date AS SortPostingDate,
    je.journal_no AS SortVoucherNumber,
    ip.id AS SortDocumentId
FROM incoming_payments ip
INNER JOIN journal_entry je ON ip.transaction_no = je.id
INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
LEFT JOIN chart_accounts ca ON jea.gl_account_id = ca.id
INNER JOIN businesspartners bp ON ip.vendor_id = bp.id
LEFT JOIN chart_accounts ca_customer ON ca_customer.id = bp.accounts_receivable_id
LEFT JOIN #CustomerVendorAccounts cva ON jea.gl_account_id = cva.AccountId
WHERE je.is_active = 1
GROUP BY
    je.document_date, je.posting_date, je.due_date, je.journal_no,
    bp.id, bp.code, bp.name, 
    ca_customer.account_no, ca_customer.account_name, ca_customer.id,
    ip.incoming_no, CAST(COALESCE(je.remarks, ip.journal_remarks, ip.remarks) AS NVARCHAR(MAX)),
    ip.total_amount, ip.id, je.id

        UNION ALL

        -- Outgoing Payments (OP) - Fixed with proper Account ID
SELECT
    je.document_date AS DocumentDate,
    je.posting_date AS PostingDate,
    je.due_date AS DueDate,
    je.journal_no AS VoucherNumber,
    'Outgoing Payment' AS VoucherType,
    'OP' AS TransactionCode,
    'Outgoing Payment' AS TransactionName,
    bp.id AS PartnerId,
    bp.code AS PartnerCode,
    bp.name AS PartnerName,
    -- Get the account from the customer account
    ISNULL(ca_customer.account_no, '') AS AccountCode,
    ISNULL(ca_customer.account_name, '') AS AccountName,
    ISNULL(ca_customer.id, 0) AS AccountId,
    CAST(op.outgoing_no AS NVARCHAR(50)) AS ReferenceNumber,
    CAST(COALESCE(je.remarks, op.journal_remarks, op.remarks) AS NVARCHAR(MAX)) AS Narration,
    SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0) ELSE 0 END) AS DebitAmount,
SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.credit,0) ELSE 0 END) AS CreditAmount,
SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0) - ISNULL(jea.credit,0) ELSE 0 END) AS NetAmount,
    op.total_amount AS DocumentTotal,
    'outgoing_payments' AS SourceTable,
    op.id AS SourceDocumentId,
    je.id AS JournalEntryId,
    MIN(jea.id) AS AccountingEntryId,
    NULL AS ReconciliationStatus,
    je.document_date AS SortDate,
    je.posting_date AS SortPostingDate,
    je.journal_no AS SortVoucherNumber,
    op.id AS SortDocumentId
FROM outgoing_payments op
INNER JOIN journal_entry je ON op.transaction_no = je.id
INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
LEFT JOIN chart_accounts ca ON jea.gl_account_id = ca.id
INNER JOIN businesspartners bp ON op.vendor_id = bp.id
LEFT JOIN chart_accounts ca_customer ON ca_customer.id = bp.accounts_receivable_id
LEFT JOIN #CustomerVendorAccounts cva ON jea.gl_account_id = cva.AccountId
WHERE je.is_active = 1
GROUP BY
    je.document_date, je.posting_date, je.due_date, je.journal_no,
    bp.id, bp.code, bp.name,
    ca_customer.account_no, ca_customer.account_name, ca_customer.id,
    op.outgoing_no, CAST(COALESCE(je.remarks, op.journal_remarks, op.remarks) AS NVARCHAR(MAX)),
    op.total_amount, op.id, je.id

        UNION ALL

        -- Journal Entry (JE)
        SELECT
            je.document_date AS DocumentDate,
            je.posting_date AS PostingDate,
            je.due_date AS DueDate,
            je.journal_no AS VoucherNumber,
            'Journal Entry' AS VoucherType,
            'JE' AS TransactionCode,
            'Journal Entry' AS TransactionName,
            bp.id AS PartnerId,
            bp.code AS PartnerCode,
            bp.name AS PartnerName,
            ca.account_no AS AccountCode,
            ca.account_name AS AccountName,
            ca.id AS AccountId,
            CAST(je.journal_no AS NVARCHAR(50)) AS ReferenceNumber,
            CAST(je.remarks AS NVARCHAR(MAX)) AS Narration,
            SUM(ISNULL(jea.debit, 0)) AS DebitAmount,
            SUM(ISNULL(jea.credit, 0)) AS CreditAmount,
            SUM(ISNULL(jea.debit, 0) - ISNULL(jea.credit, 0)) AS NetAmount,
            NULL AS DocumentTotal,
            'journal_entry' AS SourceTable,
            je.id AS SourceDocumentId,
            je.id AS JournalEntryId,
            MIN(jea.id) AS AccountingEntryId,
            NULL AS ReconciliationStatus,
            je.document_date AS SortDate,
            je.posting_date AS SortPostingDate,
            je.journal_no AS SortVoucherNumber,
            je.id AS SortDocumentId
        FROM journal_entry je
        INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
        LEFT JOIN chart_accounts ca ON jea.gl_account_id = ca.id
        INNER JOIN businesspartners bp ON jea.gl_account_id = bp.id
        WHERE 
            je.origin = 'JE'
            AND jea.remarks IS NOT NULL
            AND (
                UPPER(CONVERT(NVARCHAR(MAX), jea.remarks)) LIKE '%CUSTOMER%' 
                OR UPPER(CONVERT(NVARCHAR(MAX), jea.remarks)) LIKE '%VENDOR%' 
                OR UPPER(CONVERT(NVARCHAR(MAX), jea.remarks)) LIKE '%SUPPLIER%'
            )
        GROUP BY
            je.document_date, je.posting_date, je.due_date, je.journal_no,
            ca.account_no, ca.account_name, ca.id,
            CAST(je.remarks AS NVARCHAR(MAX)), je.id,
            bp.id, bp.code, bp.name

        UNION ALL

        -- Contra Entry (CE)
        SELECT
            c.document_date AS DocumentDate,
            c.posting_date AS PostingDate,
            c.due_date AS DueDate,
            c.contra_no AS VoucherNumber,
            'Contra Entry' AS VoucherType,
            'CE' AS TransactionCode,
            'Contra Entry' AS TransactionName,
            NULL AS PartnerId,
            NULL AS PartnerCode,
            NULL AS PartnerName,
            ca.account_no AS AccountCode,
            ca.account_name AS AccountName,
            ca.id AS AccountId,
            CAST(c.contra_no AS NVARCHAR(50)) AS ReferenceNumber,
            CAST(c.remarks AS NVARCHAR(MAX)) AS Narration,
            SUM(CASE WHEN cva.AccountId IS NOT NULL THEN ISNULL(cacc.debit,0)  ELSE 0 END) AS DebitAmount,
            SUM(CASE WHEN cva.AccountId IS NOT NULL THEN ISNULL(cacc.credit,0) ELSE 0 END) AS CreditAmount,
            SUM(CASE WHEN cva.AccountId IS NOT NULL THEN ISNULL(cacc.debit,0) - ISNULL(cacc.credit,0) ELSE 0 END) AS NetAmount,
            NULL AS DocumentTotal,
            'contra' AS SourceTable,
            c.id AS SourceDocumentId,
            c.id AS JournalEntryId,
            MIN(cacc.id) AS AccountingEntryId,
            NULL AS ReconciliationStatus,
            c.document_date AS SortDate,
            c.posting_date AS SortPostingDate,
            c.contra_no AS SortVoucherNumber,
            c.id AS SortDocumentId
        FROM contra c
        INNER JOIN contra_accounting cacc ON c.id = cacc.contra_id
        INNER JOIN chart_accounts ca ON cacc.gl_account_id = ca.id
        LEFT JOIN #CustomerVendorAccounts cva ON cacc.gl_account_id = cva.AccountId
        WHERE c.is_active = 1
        GROUP BY
            c.document_date, c.posting_date, c.due_date, c.contra_no,
            ca.account_no, ca.account_name, ca.id,
            CAST(c.remarks AS NVARCHAR(MAX)), c.id

        UNION ALL

        -- Business Partner Opening Balance (BOB)
        SELECT
            bo.document_date AS DocumentDate,
            bo.posting_date AS PostingDate,
            boi.due_date AS DueDate,
            je.journal_no AS VoucherNumber,
            'BP Opening Balance' AS VoucherType,
            'BOB' AS TransactionCode,
            'BP Opening Balance' AS TransactionName,
            boi.bp_id AS PartnerId,
            boi.bp_code AS PartnerCode,
            boi.bp_name AS PartnerName,
            bo.opening_balance_account_no AS AccountCode,
            bo.opening_balance_account_name AS AccountName,
            bo.opening_balance_account_id AS AccountId,
            CAST(boi.invoice_no AS NVARCHAR(50)) AS ReferenceNumber,
            CAST(ISNULL(boi.remarks, bo.remarks) AS NVARCHAR(MAX)) AS Narration,
            CASE WHEN boi.opening_balance > 0 THEN boi.opening_balance ELSE 0 END AS DebitAmount,
            CASE WHEN boi.opening_balance < 0 THEN ABS(boi.opening_balance) ELSE 0 END AS CreditAmount,
            boi.opening_balance AS NetAmount,
            boi.opening_balance AS DocumentTotal,
            'bp_opening' AS SourceTable,
            boi.id AS SourceDocumentId,
            bo.journal_id AS JournalEntryId,
            NULL AS AccountingEntryId,
            NULL AS ReconciliationStatus,
            bo.document_date AS SortDate,
            bo.posting_date AS SortPostingDate,
            je.journal_no AS SortVoucherNumber,
            boi.id AS SortDocumentId
        FROM bp_opening_items boi
        INNER JOIN bp_opening bo ON boi.bp_opening_id = bo.id
        LEFT JOIN journal_entry je ON bo.journal_id = je.id
        WHERE bo.is_active = 1
    ),

    -- =====================================================================
    -- 4. Get BP Opening Balance ANCHOR (STRICTLY BEFORE FromDate)
    --    FIX: changed <= to <  so the anchor never sits ON the FromDate
    --    itself. Otherwise, when FromDate advances onto the anchor's own
    --    date, the anchor keeps being re-selected and the balance appears
    --    "frozen" instead of moving forward with new transactions.
    -- =====================================================================

    BPOpeningBalances AS (
        SELECT
            bod.bp_id AS PartnerId,
            bod.opening_balance AS OpeningBalance,
            CASE @DateType
                WHEN 'Document Date' THEN bo.document_date
                WHEN 'Posting Date' THEN bo.posting_date
                WHEN 'Due Date' THEN bod.due_date
                ELSE bo.document_date
            END AS AnchorDate,
            ROW_NUMBER() OVER (
                PARTITION BY bod.bp_id
                ORDER BY
                    CASE @DateType
                        WHEN 'Document Date' THEN bo.document_date
                        WHEN 'Posting Date' THEN bo.posting_date
                        WHEN 'Due Date' THEN bod.due_date
                        ELSE bo.document_date
                    END DESC
            ) AS rn
        FROM bp_opening_items bod
        INNER JOIN bp_opening bo ON bod.bp_opening_id = bo.id
        WHERE bo.is_active = 1
            AND (
                (@DateType = 'Document Date' AND bo.document_date < @FromDate)
                OR (@DateType = 'Posting Date' AND bo.posting_date < @FromDate)
                OR (@DateType = 'Due Date' AND bod.due_date < @FromDate)
            )
    ),


     -- =====================================================================
    -- 5. Most recent BP Opening Balance (anchor) per partner
    -- =====================================================================

    LatestBPOpeningBalances AS (
        SELECT PartnerId, OpeningBalance, AnchorDate
        FROM BPOpeningBalances
        WHERE rn = 1
    ),

   -- =====================================================================
    -- 6. Unified per-partner ledger: anchor opening balance + every
    --    qualifying transaction, so we can compute ONE continuous running
    --    balance instead of an anchor+gap split (which was silently
    --    resolving to 0 and freezing the opening balance).
    -- =====================================================================

    UnifiedPartnerLedger AS (
        -- the BP Opening anchor itself, as a synthetic "day zero" entry
        SELECT
            lob.PartnerId,
            lob.AnchorDate AS EventDate,
            lob.OpeningBalance AS NetAmount,
            0 AS SortPriority          -- anchor sorts before same-day txns
        FROM LatestBPOpeningBalances lob

        UNION ALL

        -- every transaction that would ever affect this partner's balance,
        -- same filters as FilteredTransactions, but with NO date-range cap
        SELECT
            nt.PartnerId,
            CASE @DateType
                WHEN 'Document Date' THEN nt.DocumentDate
                WHEN 'Posting Date'  THEN nt.PostingDate
                WHEN 'Due Date'      THEN nt.DueDate
                ELSE nt.DocumentDate
            END AS EventDate,
            nt.NetAmount,
            1 AS SortPriority
        FROM NormalizedTransactions nt
        WHERE nt.PartnerId IS NOT NULL
            AND nt.SourceTable <> 'bp_opening'
            AND (@BusinessPartnerCode IS NULL OR nt.PartnerCode = @BusinessPartnerCode)
            AND (@BusinessPartnerName IS NULL OR nt.PartnerName LIKE '%' + @BusinessPartnerName + '%')
            AND (NOT EXISTS (SELECT 1 FROM @PartnerIds) OR nt.PartnerId IN (SELECT Id FROM @PartnerIds))
            AND (@AccountCode IS NULL OR nt.AccountCode = @AccountCode)
            AND (@AccountName IS NULL OR nt.AccountName LIKE '%' + @AccountName + '%')
            AND (NOT EXISTS (SELECT 1 FROM @AccountIds) OR nt.AccountId IN (SELECT Id FROM @AccountIds))
            AND (@TransactionCode IS NULL OR nt.TransactionCode = @TransactionCode)
            AND (@TransactionName IS NULL OR nt.TransactionName LIKE '%' + @TransactionName + '%')
            AND (NOT EXISTS (SELECT 1 FROM @TransactionCodeList) OR nt.TransactionCode IN (SELECT Code FROM @TransactionCodeList))
            AND (@VoucherType IS NULL OR nt.VoucherType = @VoucherType)
    ),

    -- Collapse same partner+date+priority rows into ONE row first, so the
    -- running-sum window function never has to break a tie between rows
    -- that share an EventDate (e.g. an invoice's multiple GL lines, where
    -- only one line carries the real NetAmount and the rest are 0). Ties
    -- there previously let the engine pick a row with a partial running
    -- total, freezing the opening balance.
    UnifiedPartnerLedgerAgg AS (
        SELECT PartnerId, EventDate, SortPriority, SUM(NetAmount) AS NetAmount
        FROM UnifiedPartnerLedger
        GROUP BY PartnerId, EventDate, SortPriority
    ),

    -- running total across the WHOLE history per partner (anchor included)
    UnifiedRunningBalance AS (
        SELECT
            PartnerId,
            EventDate,
            SortPriority,
            SUM(NetAmount) OVER (
                PARTITION BY PartnerId
                ORDER BY EventDate, SortPriority
                ROWS UNBOUNDED PRECEDING
            ) AS RunningTotal
        FROM UnifiedPartnerLedgerAgg
    ),

    -- =====================================================================
    -- 7. Opening Balance = running total of the LAST event strictly
    --    before @FromDate. This is literally "yesterday's closing balance",
    --    which is what advances correctly as FromDate moves forward.
    -- =====================================================================

    OpeningBalances AS (
        SELECT PartnerId, RunningTotal AS OpeningBalance
        FROM (
            SELECT
                PartnerId,
                RunningTotal,
                ROW_NUMBER() OVER (PARTITION BY PartnerId ORDER BY EventDate DESC, SortPriority DESC) AS rn
            FROM UnifiedRunningBalance
            WHERE EventDate < @FromDate
        ) x
        WHERE rn = 1
    ),

    -- =====================================================================
    -- 8. Filter Transactions (for the date range)
    -- =====================================================================

    FilteredTransactions AS (
        SELECT *
        FROM NormalizedTransactions
        WHERE 1 = 1
            AND (DebitAmount <> 0 OR CreditAmount <> 0 OR ReconciliationStatus IS NOT NULL)
            AND PartnerId IS NOT NULL
            AND (
                (@DateType = 'Document Date' AND DocumentDate BETWEEN @FromDate AND @ToDate)
                OR (@DateType = 'Posting Date' AND PostingDate BETWEEN @FromDate AND @ToDate)
                OR (@DateType = 'Due Date' AND DueDate BETWEEN @FromDate AND @ToDate)
            )
            AND (@BusinessPartnerCode IS NULL OR PartnerCode = @BusinessPartnerCode)
            AND (@BusinessPartnerName IS NULL OR PartnerName LIKE '%' + @BusinessPartnerName + '%')
            AND (NOT EXISTS (SELECT 1 FROM @PartnerIds) OR PartnerId IN (SELECT Id FROM @PartnerIds))
            AND (@AccountCode IS NULL OR AccountCode = @AccountCode)
            AND (@AccountName IS NULL OR AccountName LIKE '%' + @AccountName + '%')
            AND (NOT EXISTS (SELECT 1 FROM @AccountIds) OR AccountId IN (SELECT Id FROM @AccountIds))
            AND (@TransactionCode IS NULL OR TransactionCode = @TransactionCode)
            AND (@TransactionName IS NULL OR TransactionName LIKE '%' + @TransactionName + '%')
            AND (
                NOT EXISTS (SELECT 1 FROM @TransactionCodeList) 
                OR TransactionCode IN (SELECT Code FROM @TransactionCodeList)
            )
            AND (@VoucherType IS NULL OR VoucherType = @VoucherType)
    ),

    -- =====================================================================
    -- 9. Add Opening Balance to Transactions
    -- =====================================================================

    TransactionsWithOpeningBalance AS (
        SELECT 
            ft.*,
            ISNULL(ob.OpeningBalance, 0) AS OpeningBalance
        FROM FilteredTransactions ft
        LEFT JOIN OpeningBalances ob ON ft.PartnerId = ob.PartnerId
    ),

    -- =====================================================================
    -- 10. Calculate Running Balance
    -- =====================================================================

    TransactionsWithRunningBalance AS (
        SELECT
            *,
            OpeningBalance +
            SUM(ISNULL(NetAmount, 0))
            OVER (
                PARTITION BY PartnerId
                ORDER BY
                    SortDate,
                    SortPostingDate,
                    SortVoucherNumber,
                    SortDocumentId
                ROWS UNBOUNDED PRECEDING
            ) AS RunningBalance
        FROM TransactionsWithOpeningBalance
    )

    -- =====================================================================
    -- 11. Final Output
    -- =====================================================================

    SELECT
        DocumentDate,
        PostingDate,
        DueDate,
        VoucherNumber,
        VoucherType,
        TransactionCode,
        TransactionName,
        PartnerId,
        PartnerCode,
        PartnerName,
        AccountCode,
        AccountName,
        ReferenceNumber,
        Narration,
        ISNULL(DebitAmount, 0) AS DebitAmount,
        ISNULL(CreditAmount, 0) AS CreditAmount,
        ISNULL(NetAmount, 0) AS NetAmount,
        DocumentTotal,
        ISNULL(OpeningBalance, 0) AS OpeningBalance,
        ISNULL(RunningBalance, 0) AS RunningBalance,
        SourceTable,
        SourceDocumentId,
        JournalEntryId,
        AccountingEntryId,
        ReconciliationStatus
    FROM TransactionsWithRunningBalance
    ORDER BY
        SortDate,
        SortPostingDate,
        SortVoucherNumber,
        SortDocumentId;

    -- Clean up temp table
    DROP TABLE #CustomerVendorAccounts;

END;


/****** Object:  StoredProcedure [dbo].[sp_GetCustomerReceivableAging]    Script Date: 17-07-2026 02:57:32 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO

ALTER PROCEDURE [dbo].[sp_GetCustomerReceivableAging]
  @fdate DATE,
  @tdate DATE,
  @adate DATE,
  @customerCodes NVARCHAR(MAX),  -- Comma-separated list of codes
  @dateType NVARCHAR(50) = 'posting_date',
  @aging_1 INT = 30,
  @aging_2 INT = 60,
  @aging_3 INT = 90,
  @aging_4 INT = 120,
  @intervalType NVARCHAR(10) = 'Days'  -- 'Days' or 'Months'
AS
BEGIN
  SET NOCOUNT ON;

  -- =====================================================================
  -- Date column per source table, based on @dateType
  -- (unchanged existing pattern, extended to the new source tables)
  -- =====================================================================
  DECLARE @dateColumn NVARCHAR(100);      -- sales_invoice (existing)
  SET @dateColumn =
    CASE @dateType
      WHEN 'Posting Date' THEN 'si.posting_date'
      WHEN 'Due Date' THEN 'si.due_date'
      WHEN 'Document Date' THEN 'si.invoice_date'
      ELSE 'si.posting_date'
    END;
  DECLARE @dateColumn2 NVARCHAR(100) = REPLACE(@dateColumn, 'si.', 'si2.');

  DECLARE @dateColumnSAP NVARCHAR(100);   -- sales_adv_pay
  SET @dateColumnSAP =
    CASE @dateType
      WHEN 'Posting Date' THEN 'sap.posting_date'
      WHEN 'Due Date' THEN 'sap.due_date'
      WHEN 'Document Date' THEN 'sap.invoice_date'
      ELSE 'sap.posting_date'
    END;
  DECLARE @dateColumnSAP2 NVARCHAR(100) = REPLACE(@dateColumnSAP, 'sap.', 'sap2.');

  DECLARE @dateColumnSCM NVARCHAR(100);   -- sales_creditmemo
  SET @dateColumnSCM =
    CASE @dateType
      WHEN 'Posting Date' THEN 'scm.posting_date'
      WHEN 'Due Date' THEN 'scm.due_date'
      WHEN 'Document Date' THEN 'scm.credit_date'
      ELSE 'scm.posting_date'
    END;
  DECLARE @dateColumnSCM2 NVARCHAR(100) = REPLACE(@dateColumnSCM, 'scm.', 'scm2.');

  DECLARE @dateColumnIP NVARCHAR(100);    -- incoming_payments
  SET @dateColumnIP =
    CASE @dateType
      WHEN 'Posting Date' THEN 'ip.posting_date'
      WHEN 'Due Date' THEN 'ip.due_date'
      WHEN 'Document Date' THEN 'ip.document_date'
      ELSE 'ip.posting_date'
    END;
  DECLARE @dateColumnIP2 NVARCHAR(100) = REPLACE(@dateColumnIP, 'ip.', 'ip2.');

  DECLARE @dateColumnIPBP NVARCHAR(100) = REPLACE(@dateColumnIP, 'ip.', 'ipbp.');  -- NEW: BP Opening payment date

  DECLARE @dateColumnJE NVARCHAR(100);    -- journal_entry (CUSTOMER-tagged)
  SET @dateColumnJE =
    CASE @dateType
      WHEN 'Posting Date' THEN 'je.posting_date'
      WHEN 'Due Date' THEN 'je.due_date'
      WHEN 'Document Date' THEN 'je.document_date'
      ELSE 'je.posting_date'
    END;
  DECLARE @dateColumnJE2 NVARCHAR(100) = REPLACE(@dateColumnJE, 'je.', 'je2.');

  DECLARE @sql NVARCHAR(MAX);

  -- =====================================================================
  -- Aging CASE-block builder. Same DATEDIFF logic as the original,
  -- parameterized by: date column, the "open amount" expression, and
  -- the row type label. Used once per source table below.
  -- =====================================================================
  DECLARE @unit NVARCHAR(10) = CASE WHEN @intervalType = 'Days' THEN 'DAY' ELSE 'MONTH' END;

  DECLARE @agingBlock NVARCHAR(MAX);
  SET @agingBlock =
    'DATEDIFF(' + @unit + ', {DATECOL}, @adate) AS DateDiff,

    CASE WHEN DATEDIFF(' + @unit + ', {DATECOL}, @adate) < 0
      THEN {AMT} ELSE 0 END AS future_rem_balance,

    CASE WHEN DATEDIFF(' + @unit + ', {DATECOL}, @adate)
      BETWEEN 1 AND ' + CAST(@aging_1 AS NVARCHAR) + '
      THEN {AMT} ELSE 0 END AS aging_1,

    CASE WHEN DATEDIFF(' + @unit + ', {DATECOL}, @adate)
      BETWEEN ' + CAST(@aging_1 + 1 AS NVARCHAR) + ' AND ' + CAST(@aging_2 AS NVARCHAR) + '
      THEN {AMT} ELSE 0 END AS aging_2,

    CASE WHEN DATEDIFF(' + @unit + ', {DATECOL}, @adate)
      BETWEEN ' + CAST(@aging_2 + 1 AS NVARCHAR) + ' AND ' + CAST(@aging_3 AS NVARCHAR) + '
      THEN {AMT} ELSE 0 END AS aging_3,

    CASE WHEN DATEDIFF(' + @unit + ', {DATECOL}, @adate)
      BETWEEN ' + CAST(@aging_3 + 1 AS NVARCHAR) + ' AND ' + CAST(@aging_4 AS NVARCHAR) + '
      THEN {AMT} ELSE 0 END AS aging_4,

    CASE WHEN DATEDIFF(' + @unit + ', {DATECOL}, @adate) > ' + CAST(@aging_4 AS NVARCHAR) + '
      THEN {AMT} ELSE 0 END AS aging_5
    ';

  DECLARE @agingBlockSI  NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumn),  '{AMT}', 'ISNULL(si.balance_amount, 0)');
  DECLARE @agingBlockSAP NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnSAP), '{AMT}', '-ISNULL(sap.balance_amount, 0)');
  DECLARE @agingBlockSCM NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnSCM), '{AMT}', '-ISNULL(scm.balance_amount, 0)');
  DECLARE @agingBlockIP  NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnIP),  '{AMT}', '-ISNULL(ip.open_balance, 0)');
  DECLARE @agingBlockIPBP NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnIP), '{AMT}', '-ISNULL(ipi.total_payment, 0)');  -- NEW
  DECLARE @agingBlockJE  NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnJE),  '{AMT}', '(ISNULL(jea.debit,0) - ISNULL(jea.credit,0))');

  -- =====================================================================
  -- Main dynamic SQL: 3 recordsets, same as before, with additional
  -- UNION ALL branches added to recordset 1 (line items) and the
  -- opening-balance calc in recordset 2.
  -- =====================================================================
  SET @sql = CAST('
    -- =================================================================
    -- Recordset 1: Line items across all customer-facing document types
    -- =================================================================

    -- Sales Invoice (existing, unchanged)
    SELECT
        c.code AS customer_code,
        c.name AS customer_name,
        si.id,
        si.invoice_no AS doc_no,
        si.invoice_date AS doc_date,
        si.posting_date,
        si.due_date,
        pt.name AS payment_term,
        si.customer_ref_no,
		si.customer_order_no,
        ''Invoice'' AS type,
        si.total AS doc_total,
        ISNULL(si.balance_amount, 0) AS balance_due,
        ' AS NVARCHAR(MAX)) + @agingBlockSI + ',
        (SELECT CONCAT(first_name, '' '', last_name) FROM employee WHERE id = si.sales_emp_id) AS SalesPerson,
        (SELECT name FROM branch_details WHERE id = si.branch_showroom_id) AS BranchName,
        si.remarks
    FROM dbo.sales_invoice si
	INNER JOIN dbo.businesspartners c ON si.customer_id = c.id
	LEFT JOIN dbo.payment_terms pt ON pt.id = si.payment_term_id
	WHERE si.is_active = 1
      AND si.balance_amount != 0
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
      AND ' + @dateColumn + ' BETWEEN @fdate AND @tdate

    UNION ALL
    -- Sales Advance Payment (unapplied portion, treated as a credit against receivable)
    SELECT
        c.code AS customer_code,
        c.name AS customer_name,
        sap.id,
        sap.invoice_no AS doc_no,
        sap.invoice_date AS doc_date,
        sap.posting_date,
        sap.due_date,
        pt.name AS payment_term,
        sap.customer_ref_no,
		NULL AS customer_order_no,
        ''Advance Payment'' AS type,
        sap.total AS doc_total,
        -ISNULL(sap.balance_amount, 0) AS balance_due,
        ' + @agingBlockSAP + ',
        (SELECT CONCAT(first_name, '' '', last_name) FROM employee WHERE id = sap.sales_emp_id) AS SalesPerson,
        (SELECT name FROM branch_details WHERE id = sap.branch_id) AS BranchName,
        sap.remarks
    FROM dbo.sales_adv_pay sap
    INNER JOIN dbo.businesspartners c ON sap.customer_id = c.id
    LEFT JOIN dbo.payment_terms pt ON pt.id = sap.payment_term_id
    WHERE sap.is_active = 1
      AND sap.balance_amount != 0
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
      AND ' + @dateColumnSAP + ' BETWEEN @fdate AND @tdate

    UNION ALL
    -- Sales Credit Memo (unapplied portion, treated as a credit against receivable)
    SELECT
        c.code AS customer_code,
        c.name AS customer_name,
        scm.id,
        scm.credit_no AS doc_no,
        scm.credit_date AS doc_date,
        scm.posting_date,
        scm.due_date,
        pt.name AS payment_term,
        scm.customer_ref_no,
		NULL AS customer_order_no,
        ''Credit Memo'' AS type,
        scm.total AS doc_total,
        -ISNULL(scm.balance_amount, 0) AS balance_due,
        ' + @agingBlockSCM + ',
        (SELECT CONCAT(first_name, '' '', last_name) FROM employee WHERE id = scm.sales_emp_id) AS SalesPerson,
        (SELECT name FROM branch_details WHERE id = scm.branch_showroom_id) AS BranchName,
        scm.remarks
    FROM dbo.sales_creditmemo scm
    INNER JOIN dbo.businesspartners c ON scm.customer_id = c.id
    LEFT JOIN dbo.payment_terms pt ON pt.id = scm.payment_term_id
    WHERE scm.is_active = 1
      AND scm.balance_amount != 0
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
      AND ' + @dateColumnSCM + ' BETWEEN @fdate AND @tdate

    UNION ALL
    -- Incoming Payment, on-account portion only (money received, not yet applied to any invoice)
    SELECT
        c.code AS customer_code,
        c.name AS customer_name,
        ip.id,
        ip.incoming_no AS doc_no,
        ip.document_date AS doc_date,
        ip.posting_date,
        ip.due_date,
        NULL AS payment_term,
        ip.reference AS customer_ref_no,
		NULL AS customer_order_no,
        ''Incoming Payment (On Account)'' AS type,
        ip.total_amount AS doc_total,
        -ISNULL(ip.open_balance, 0) AS balance_due,
        ' + @agingBlockIP + ',
        (SELECT CONCAT(first_name, '' '', last_name) FROM employee WHERE id = ip.sales_emp_id) AS SalesPerson,
        (SELECT name FROM branch_details WHERE id = ip.branch_showroom_id) AS BranchName,
        ip.remarks
    FROM dbo.incoming_payments ip
    INNER JOIN dbo.businesspartners c ON ip.vendor_id = c.id
    WHERE ip.payment_on_account = 1
      AND ip.open_balance != 0
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
      AND ' + @dateColumnIP + ' BETWEEN @fdate AND @tdate

    

    UNION ALL
    -- Journal Entry, CUSTOMER-tagged lines (mirrors sp_GetGeneralLedgerReport''s JE branch,
    -- including its gl_account_id = businesspartners.id join)
    SELECT
        c.code AS customer_code,
        c.name AS customer_name,
        je.id,
        CAST(je.journal_no AS NVARCHAR(50)) AS doc_no,
        je.document_date AS doc_date,
        je.posting_date,
        je.due_date,
        NULL AS payment_term,
        NULL AS customer_ref_no,
		NULL AS customer_order_no,
        ''Journal Entry'' AS type,
        je.total_amount AS doc_total,
        (ISNULL(jea.debit,0) - ISNULL(jea.credit,0)) AS balance_due,
        ' + @agingBlockJE + ',
        NULL AS SalesPerson,
        (SELECT name FROM branch_details WHERE id = je.branch_id) AS BranchName,
        CAST(je.remarks AS NVARCHAR(MAX)) AS remarks
    FROM dbo.journal_entry je
    INNER JOIN dbo.journal_entry_accounting jea ON je.id = jea.journal_id
    INNER JOIN dbo.businesspartners c ON jea.gl_account_id = c.id
    WHERE je.origin = ''JE''
      AND ISNULL(je.is_active, 1) = 1
      AND jea.remarks IS NOT NULL
      AND UPPER(CONVERT(NVARCHAR(MAX), jea.remarks)) LIKE ''%CUSTOMER%''
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
      AND ' + @dateColumnJE + ' BETWEEN @fdate AND @tdate

    ORDER BY customer_code, doc_date;

    -- =================================================================
    -- Recordset 2: Opening balance per customer
    -- = latest BP Opening anchor (if any)
    --   + all SI/SAP/SCM/IP/JE amounts strictly before @fdate
    -- =================================================================
    ;WITH BPOpeningPayments AS (
    SELECT
        ipi.invoice_id AS bp_opening_id,   -- this is bp_opening.id (the header), NOT bp_opening_items.id
        SUM(ipi.total_payment) AS collected_amount
    FROM dbo.incoming_payments_items ipi
    INNER JOIN dbo.incoming_payments ipbp ON ipi.incoming_payment_id = ipbp.id
    WHERE ipi.document_type = ''Bp Opening''
      AND ' + @dateColumnIPBP + ' < @fdate
    GROUP BY ipi.invoice_id
),
BPAnchor AS (
    SELECT
        bod.bp_id,
        bod.opening_balance - ISNULL(bop.collected_amount, 0) AS opening_balance,
        bo.document_date,
        ROW_NUMBER() OVER (PARTITION BY bod.bp_id ORDER BY bo.document_date DESC) AS rn
    FROM dbo.bp_opening_items bod
    INNER JOIN dbo.bp_opening bo ON bod.bp_opening_id = bo.id
    LEFT JOIN BPOpeningPayments bop ON bop.bp_opening_id = bo.id   -- FIX: join on header id
    WHERE bo.is_active = 1
      AND bo.document_date < @fdate
),
LatestAnchor AS (
    SELECT bp_id, opening_balance, document_date
    FROM BPAnchor
    WHERE rn = 1
)
    SELECT
        c.code AS customer_code,
        ISNULL(la.opening_balance, 0)
        + ISNULL((
            SELECT SUM(si2.balance_amount)
            FROM dbo.sales_invoice si2
            WHERE si2.customer_id = c.id
              AND si2.is_active = 1
              AND si2.balance_amount != 0
              AND ' + @dateColumn2 + ' < @fdate
              AND (la.document_date IS NULL OR ' + @dateColumn2 + ' > la.document_date)
        ), 0)
        - ISNULL((
            SELECT SUM(sap2.balance_amount)
            FROM dbo.sales_adv_pay sap2
            WHERE sap2.customer_id = c.id
              AND sap2.is_active = 1
              AND sap2.balance_amount != 0
              AND ' + @dateColumnSAP2 + ' < @fdate
              AND (la.document_date IS NULL OR ' + @dateColumnSAP2 + ' > la.document_date)
        ), 0)
        - ISNULL((
            SELECT SUM(scm2.balance_amount)
            FROM dbo.sales_creditmemo scm2
            WHERE scm2.customer_id = c.id
              AND scm2.is_active = 1
              AND scm2.balance_amount != 0
              AND ' + @dateColumnSCM2 + ' < @fdate
              AND (la.document_date IS NULL OR ' + @dateColumnSCM2 + ' > la.document_date)
        ), 0)
        - ISNULL((
            SELECT SUM(ip2.open_balance)
            FROM dbo.incoming_payments ip2
            WHERE ip2.vendor_id = c.id
              AND ip2.payment_on_account = 1
              AND ip2.open_balance != 0
              AND ' + @dateColumnIP2 + ' < @fdate
              AND (la.document_date IS NULL OR ' + @dateColumnIP2 + ' > la.document_date)
        ), 0)
        + ISNULL((
            SELECT SUM(ISNULL(jea2.debit,0) - ISNULL(jea2.credit,0))
            FROM dbo.journal_entry je2
            INNER JOIN dbo.journal_entry_accounting jea2 ON je2.id = jea2.journal_id
            WHERE jea2.gl_account_id = c.id
              AND je2.origin = ''JE''
              AND ISNULL(je2.is_active, 1) = 1
              AND jea2.remarks IS NOT NULL
              AND UPPER(CONVERT(NVARCHAR(MAX), jea2.remarks)) LIKE ''%CUSTOMER%''
              AND ' + @dateColumnJE2 + ' < @fdate
              AND (la.document_date IS NULL OR ' + @dateColumnJE2 + ' > la.document_date)
        ), 0) AS opening_balance
    FROM dbo.businesspartners c
    LEFT JOIN LatestAnchor la ON la.bp_id = c.id
    WHERE c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
    ;

    -- =================================================================
    -- Recordset 3: Invoice payment matching (existing, unchanged --
    -- still Sales Invoice specific, since this join is about matching
    -- an invoice to the incoming payment lines that settled it)
    -- =================================================================
    ;WITH InvoicePayments AS (
        SELECT
            ipi.invoice_id,
            ip.incoming_no,
            ip.id AS incoming_payment_id,
            ipi.total_payment,
            ROW_NUMBER() OVER (PARTITION BY ipi.invoice_id ORDER BY ip.posting_date DESC, ip.id DESC) AS rn
        FROM dbo.incoming_payments_items ipi
        INNER JOIN dbo.incoming_payments ip ON ipi.incoming_payment_id = ip.id
        INNER JOIN dbo.sales_invoice si3 ON ipi.invoice_id = si3.id
        WHERE si3.customer_id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
    )
    SELECT
        invoice_id,
        SUM(total_payment) AS collected_amount,
        MAX(CASE WHEN rn = 1 THEN incoming_no END) AS incoming_no,
        MAX(CASE WHEN rn = 1 THEN incoming_payment_id END) AS incoming_payment_id
    FROM InvoicePayments
    GROUP BY invoice_id;

    -- =================================================================
    -- Recordset 4: Incoming payments collected against BP Opening
    -- DURING the report period (@fdate..@tdate). This is merged into
    -- the "Opening Balance" summary row on the frontend, NOT added as
    -- its own document row.
    -- =================================================================
    SELECT
        c.code AS customer_code,
        SUM(ipi.total_payment) AS opening_balance_collected,
        MAX(ip.incoming_no) AS incoming_no,
        MAX(ip.id) AS incoming_payment_id
    FROM dbo.incoming_payments_items ipi
    INNER JOIN dbo.incoming_payments ip ON ipi.incoming_payment_id = ip.id
    INNER JOIN dbo.bp_opening bo ON bo.id = ipi.invoice_id
    INNER JOIN dbo.bp_opening_items boi ON boi.bp_opening_id = bo.id AND boi.bp_id = ip.vendor_id
    INNER JOIN dbo.businesspartners c ON c.id = ip.vendor_id
    WHERE ipi.document_type = ''Bp Opening''
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
      AND ' + @dateColumnIP + ' BETWEEN @fdate AND @tdate
      AND bo.document_date < @fdate
    GROUP BY c.code;
  ';                       -- <<< the ONE closing quote now goes here

  EXEC sp_executesql
      @sql,
      N'@fdate DATE, @tdate DATE, @adate DATE, @customerCodes NVARCHAR(MAX), @intervalType NVARCHAR(10)',
      @fdate = @fdate,
      @tdate = @tdate,
      @adate = @adate,
      @customerCodes = @customerCodes,
      @intervalType = @intervalType;
END;



USE [energy_live_db]
GO
/****** Object:  StoredProcedure [dbo].[sp_SalesEnquiryMonthlyReport]    Script Date: 20-07-2026 05:06:10 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
ALTER PROCEDURE [dbo].[sp_SalesEnquiryMonthlyReport]
(
    @FromDate DATE = NULL,
    @ToDate DATE = NULL,
    @SourceCode NVARCHAR(50) = NULL,
    @CompanyId INT = NULL,
    @CustomerId INT = NULL,
    @TeleCallerId INT = NULL,
    @SalesExecutiveId INT = NULL,
    @BranchShowroomId INT = NULL,
    @ProductId INT = NULL,
    @EnquiryBrand NVARCHAR(255) = NULL,
    @Search NVARCHAR(100) = NULL,
    @PageNumber INT = 1,
    @PageSize INT = 50
)
AS
BEGIN
    SET NOCOUNT ON;

    SELECT
        ROW_NUMBER() OVER (ORDER BY se.enquiry_date DESC, se.id DESC) AS sno,
        se.id,
        se.enquiry_no,
        se.enquiry_date AS [date],
        ISNULL(src.source, se.source) AS source,
        tc.name AS tele_caller,
        ISNULL(bp.name, se.name) AS customer_name,
        bp.mobile AS contact_no,
        ISNULL(bpa.city, ct.name) AS city,
        st.name AS state,
        se.status,
        CASE 
            WHEN se.type_of_call = 'International' THEN 'Commercial'
            ELSE se.type_of_call
        END AS type_of_call,
        ISNULL(epc.enquiry_product_name, se.enquiry_detail) AS product,
        se.enquiry_brand AS brand,
        se.forward,
        ISNULL(bd.name, br.branch_name) AS branch,
        cd.company_name AS company,
        exe.name AS executive,
        se.budget,
        se.next_followup_date,
        se.tele_caller_remarks,
        se.tele_caller_status,
        se.remarks,
        se.response,
        se.executive_status,
        se.narration AS executive_remarks,
        se.sr_visit,
        ISNULL(se.value, itemData.total_value) AS value,
        se.order_no,
        se.model_no AS model,
        se.reason_for_cancel,
        se.cold_before_price,
        se.lost_compet_price
    FROM sales_enquiry se
    LEFT JOIN businesspartners bp ON bp.id = se.customer_id
    LEFT JOIN (
        SELECT bp_id, city, city_id, state_id,
               ROW_NUMBER() OVER (
                   PARTITION BY bp_id 
                   ORDER BY CASE WHEN address_type = 'billing_address' THEN 0 ELSE 1 END, id
               ) AS rn
        FROM businesspartners_address
        WHERE is_active = 1
    ) bpa ON bpa.bp_id = bp.id AND bpa.rn = 1
    LEFT JOIN states st ON st.id = bpa.state_id
	LEFT JOIN city ct ON ct.id = bpa.city_id
    LEFT JOIN source src ON src.source_code = se.source
    LEFT JOIN (
        SELECT emp_id, name, 
               ROW_NUMBER() OVER (PARTITION BY emp_id ORDER BY id) AS rn
        FROM users
    ) tc ON tc.emp_id = se.tele_caller_id AND tc.rn = 1
    LEFT JOIN (
        SELECT emp_id, name, 
               ROW_NUMBER() OVER (PARTITION BY emp_id ORDER BY id) AS rn
        FROM users
    ) exe ON exe.emp_id = ISNULL(se.executive_id, se.sales_emp_id) AND exe.rn = 1
    LEFT JOIN branch br ON br.id = se.branch_id
    LEFT JOIN company_details cd ON cd.id = ISNULL(br.company_id, se.branch_id)
    LEFT JOIN branch_details bd ON bd.id = se.branch_showroom_id
    LEFT JOIN enquiry_product_code epc ON epc.id = se.enquiry_details_id

    OUTER APPLY (
        SELECT
            STRING_AGG(sei.item_no, ', ') AS item_products,
            SUM(ISNULL(sei.total, 0)) AS total_value
        FROM sales_enquiry_items sei
        WHERE sei.enquiry_id = se.id
    ) itemData

    WHERE
        ISNULL(se.is_active, 1) = 1
        AND (@FromDate IS NULL OR se.enquiry_date >= @FromDate)
        AND (@ToDate IS NULL OR se.enquiry_date <= @ToDate)
        AND (@SourceCode IS NULL OR @SourceCode = '' OR se.source = @SourceCode)
        AND (@CompanyId IS NULL OR ISNULL(br.company_id, se.branch_id) = @CompanyId)
        AND (@CustomerId IS NULL OR se.customer_id = @CustomerId)
        AND (@TeleCallerId IS NULL OR se.tele_caller_id = @TeleCallerId)
        AND (@SalesExecutiveId IS NULL OR ISNULL(se.executive_id, se.sales_emp_id) = @SalesExecutiveId)
        AND (@BranchShowroomId IS NULL OR se.branch_showroom_id = @BranchShowroomId)
        AND (@EnquiryBrand IS NULL OR @EnquiryBrand = '' OR se.enquiry_brand = @EnquiryBrand)
        AND (@ProductId IS NULL OR se.enquiry_details_id = @ProductId)
        AND (
            @Search IS NULL OR @Search = ''
            OR se.enquiry_no LIKE '%' + @Search + '%'
            OR ISNULL(bp.name, se.name) LIKE '%' + @Search + '%'
            OR bp.mobile LIKE '%' + @Search + '%'
            OR se.status LIKE '%' + @Search + '%'
            OR se.type_of_call LIKE '%' + @Search + '%'
        )
    ORDER BY se.enquiry_date DESC, se.id DESC
    OFFSET CASE WHEN @PageSize = 0 THEN 0 ELSE (@PageNumber - 1) * @PageSize END ROWS
    FETCH NEXT CASE WHEN @PageSize = 0 THEN 2147483647 ELSE @PageSize END ROWS ONLY;

    SELECT COUNT(1) AS totalRecords
    FROM sales_enquiry se
    LEFT JOIN businesspartners bp ON bp.id = se.customer_id
    LEFT JOIN branch br ON br.id = se.branch_id
    WHERE
        ISNULL(se.is_active, 1) = 1
        AND (@FromDate IS NULL OR se.enquiry_date >= @FromDate)
        AND (@ToDate IS NULL OR se.enquiry_date <= @ToDate)
        AND (@SourceCode IS NULL OR @SourceCode = '' OR se.source = @SourceCode)
        AND (@CompanyId IS NULL OR ISNULL(br.company_id, se.branch_id) = @CompanyId)
        AND (@CustomerId IS NULL OR se.customer_id = @CustomerId)
        AND (@TeleCallerId IS NULL OR se.tele_caller_id = @TeleCallerId)
        AND (@SalesExecutiveId IS NULL OR ISNULL(se.executive_id, se.sales_emp_id) = @SalesExecutiveId)
        AND (@BranchShowroomId IS NULL OR se.branch_showroom_id = @BranchShowroomId)
        AND (@EnquiryBrand IS NULL OR @EnquiryBrand = '' OR se.enquiry_brand = @EnquiryBrand)
        AND (
            @ProductId IS NULL
            OR EXISTS (
                SELECT 1
                FROM sales_enquiry_items sei2
                WHERE sei2.enquiry_id = se.id
                  AND sei2.item_id = @ProductId
            )
        )
        AND (
            @Search IS NULL OR @Search = ''
            OR se.enquiry_no LIKE '%' + @Search + '%'
            OR ISNULL(bp.name, se.name) LIKE '%' + @Search + '%'
            OR bp.mobile LIKE '%' + @Search + '%'
            OR se.status LIKE '%' + @Search + '%'
            OR se.type_of_call LIKE '%' + @Search + '%'
        );
END;



/****** Object:  StoredProcedure [dbo].[sp_GetCustomerReceivableAging]    Script Date: 22-07-2026 11:12:25 AM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO

ALTER PROCEDURE [dbo].[sp_GetCustomerReceivableAging]
  @fdate DATE,
  @tdate DATE,
  @adate DATE,
  @customerCodes NVARCHAR(MAX),  -- Comma-separated list of codes
  @dateType NVARCHAR(50) = 'posting_date',
  @aging_1 INT = 30,
  @aging_2 INT = 60,
  @aging_3 INT = 90,
  @aging_4 INT = 120,
  @intervalType NVARCHAR(10) = 'Days',  -- 'Days' or 'Months'
  @branchId INT = NULL,
  @salesEmpId INT = NULL
AS
BEGIN
  SET NOCOUNT ON;

  -- =====================================================================
  -- Date column per source table, based on @dateType
  -- (unchanged existing pattern, extended to the new source tables)
  -- =====================================================================
  DECLARE @dateColumn NVARCHAR(100);      -- sales_invoice (existing)
  SET @dateColumn =
    CASE @dateType
      WHEN 'Posting Date' THEN 'si.posting_date'
      WHEN 'Due Date' THEN 'si.due_date'
      WHEN 'Document Date' THEN 'si.invoice_date'
      ELSE 'si.posting_date'
    END;
  DECLARE @dateColumn2 NVARCHAR(100) = REPLACE(@dateColumn, 'si.', 'si2.');

  DECLARE @dateColumnSAP NVARCHAR(100);   -- sales_adv_pay
  SET @dateColumnSAP =
    CASE @dateType
      WHEN 'Posting Date' THEN 'sap.posting_date'
      WHEN 'Due Date' THEN 'sap.due_date'
      WHEN 'Document Date' THEN 'sap.invoice_date'
      ELSE 'sap.posting_date'
    END;
  DECLARE @dateColumnSAP2 NVARCHAR(100) = REPLACE(@dateColumnSAP, 'sap.', 'sap2.');

  DECLARE @dateColumnSCM NVARCHAR(100);   -- sales_creditmemo
  SET @dateColumnSCM =
    CASE @dateType
      WHEN 'Posting Date' THEN 'scm.posting_date'
      WHEN 'Due Date' THEN 'scm.due_date'
      WHEN 'Document Date' THEN 'scm.credit_date'
      ELSE 'scm.posting_date'
    END;
  DECLARE @dateColumnSCM2 NVARCHAR(100) = REPLACE(@dateColumnSCM, 'scm.', 'scm2.');

  DECLARE @dateColumnIP NVARCHAR(100);    -- incoming_payments
  SET @dateColumnIP =
    CASE @dateType
      WHEN 'Posting Date' THEN 'ip.posting_date'
      WHEN 'Due Date' THEN 'ip.due_date'
      WHEN 'Document Date' THEN 'ip.document_date'
      ELSE 'ip.posting_date'
    END;
  DECLARE @dateColumnIP2 NVARCHAR(100) = REPLACE(@dateColumnIP, 'ip.', 'ip2.');

  DECLARE @dateColumnIPBP NVARCHAR(100) = REPLACE(@dateColumnIP, 'ip.', 'ipbp.');  -- NEW: BP Opening payment date

  DECLARE @dateColumnJE NVARCHAR(100);    -- journal_entry (CUSTOMER-tagged)
  SET @dateColumnJE =
    CASE @dateType
      WHEN 'Posting Date' THEN 'je.posting_date'
      WHEN 'Due Date' THEN 'je.due_date'
      WHEN 'Document Date' THEN 'je.document_date'
      ELSE 'je.posting_date'
    END;
  DECLARE @dateColumnJE2 NVARCHAR(100) = REPLACE(@dateColumnJE, 'je.', 'je2.');

  DECLARE @sql NVARCHAR(MAX);

    -- =====================================================================
  -- NEW: If no BP is selected, treat it as "all customers".
  -- Every existing `c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, ','))`
  -- clause further down is untouched — it just now matches every customer id.
  -- =====================================================================
  IF @customerCodes IS NULL OR LTRIM(RTRIM(@customerCodes)) = ''
BEGIN
    SELECT @customerCodes = STRING_AGG(CAST(id AS NVARCHAR(MAX)), ',')   -- MAX, not 50
    FROM dbo.businesspartners
    WHERE is_active = 1
      AND partner_type = 'Customer'

    SET @customerCodes = ISNULL(@customerCodes, '')
END

  -- =====================================================================
  -- Aging CASE-block builder. Same DATEDIFF logic as the original,
  -- parameterized by: date column, the "open amount" expression, and
  -- the row type label. Used once per source table below.
  -- =====================================================================
  DECLARE @unit NVARCHAR(10) = CASE WHEN @intervalType = 'Days' THEN 'DAY' ELSE 'MONTH' END;

  DECLARE @agingBlock NVARCHAR(MAX);
  SET @agingBlock =
    'DATEDIFF(' + @unit + ', {DATECOL}, @adate) AS DateDiff,

    CASE WHEN DATEDIFF(' + @unit + ', {DATECOL}, @adate) < 0
      THEN {AMT} ELSE 0 END AS future_rem_balance,

    CASE WHEN DATEDIFF(' + @unit + ', {DATECOL}, @adate)
      BETWEEN 1 AND ' + CAST(@aging_1 AS NVARCHAR) + '
      THEN {AMT} ELSE 0 END AS aging_1,

    CASE WHEN DATEDIFF(' + @unit + ', {DATECOL}, @adate)
      BETWEEN ' + CAST(@aging_1 + 1 AS NVARCHAR) + ' AND ' + CAST(@aging_2 AS NVARCHAR) + '
      THEN {AMT} ELSE 0 END AS aging_2,

    CASE WHEN DATEDIFF(' + @unit + ', {DATECOL}, @adate)
      BETWEEN ' + CAST(@aging_2 + 1 AS NVARCHAR) + ' AND ' + CAST(@aging_3 AS NVARCHAR) + '
      THEN {AMT} ELSE 0 END AS aging_3,

    CASE WHEN DATEDIFF(' + @unit + ', {DATECOL}, @adate)
      BETWEEN ' + CAST(@aging_3 + 1 AS NVARCHAR) + ' AND ' + CAST(@aging_4 AS NVARCHAR) + '
      THEN {AMT} ELSE 0 END AS aging_4,

    CASE WHEN DATEDIFF(' + @unit + ', {DATECOL}, @adate) > ' + CAST(@aging_4 AS NVARCHAR) + '
      THEN {AMT} ELSE 0 END AS aging_5
    ';

  DECLARE @agingBlockSI  NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumn),  '{AMT}', 'ISNULL(si.balance_amount, 0)');
  DECLARE @agingBlockSAP NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnSAP), '{AMT}', '-ISNULL(sap.balance_amount, 0)');
  DECLARE @agingBlockSCM NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnSCM), '{AMT}', '-ISNULL(scm.balance_amount, 0)');
  DECLARE @agingBlockIP  NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnIP),  '{AMT}', '-ISNULL(ip.open_balance, 0)');
  DECLARE @agingBlockIPBP NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnIP), '{AMT}', '-ISNULL(ipi.total_payment, 0)');  -- NEW
  DECLARE @agingBlockJE  NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnJE),  '{AMT}', '(ISNULL(jea.debit,0) - ISNULL(jea.credit,0))');

  -- =====================================================================
  -- Main dynamic SQL: 3 recordsets, same as before, with additional
  -- UNION ALL branches added to recordset 1 (line items) and the
  -- opening-balance calc in recordset 2.
  -- =====================================================================
  SET @sql = CAST('
    -- =================================================================
    -- Recordset 1: Line items across all customer-facing document types
    -- =================================================================

    -- Sales Invoice (existing, unchanged)
    SELECT
        c.code AS customer_code,
        c.name AS customer_name,
        si.id,
        si.invoice_no AS doc_no,
        si.invoice_date AS doc_date,
        si.posting_date,
        si.due_date,
        pt.name AS payment_term,
        si.customer_ref_no,
		si.customer_order_no,
        ''Invoice'' AS type,
        si.total AS doc_total,
        ISNULL(si.balance_amount, 0) AS balance_due,
        ' AS NVARCHAR(MAX)) + @agingBlockSI + ',
        (SELECT CONCAT(first_name, '' '', last_name) FROM employee WHERE id = si.sales_emp_id) AS SalesPerson,
        (SELECT name FROM branch_details WHERE id = si.branch_showroom_id) AS BranchName,
        si.remarks
    FROM dbo.sales_invoice si
	INNER JOIN dbo.businesspartners c ON si.customer_id = c.id
	LEFT JOIN dbo.payment_terms pt ON pt.id = si.payment_term_id
	WHERE si.is_active = 1
      AND si.balance_amount != 0
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
	  AND (@branchId IS NULL OR c.branch_showroom_id = @branchId)
	  AND (@salesEmpId IS NULL OR si.sales_emp_id = @salesEmpId OR c.sales_emp_id = @salesEmpId)
      AND ' + @dateColumn + ' BETWEEN @fdate AND @tdate

    UNION ALL
    -- Sales Advance Payment (unapplied portion, treated as a credit against receivable)
    SELECT
        c.code AS customer_code,
        c.name AS customer_name,
        sap.id,
        sap.invoice_no AS doc_no,
        sap.invoice_date AS doc_date,
        sap.posting_date,
        sap.due_date,
        pt.name AS payment_term,
        sap.customer_ref_no,
		NULL AS customer_order_no,
        ''Advance Payment'' AS type,
        sap.total AS doc_total,
        -ISNULL(sap.balance_amount, 0) AS balance_due,
        ' + @agingBlockSAP + ',
        (SELECT CONCAT(first_name, '' '', last_name) FROM employee WHERE id = sap.sales_emp_id) AS SalesPerson,
        (SELECT name FROM branch_details WHERE id = sap.branch_id) AS BranchName,
        sap.remarks
    FROM dbo.sales_adv_pay sap
    INNER JOIN dbo.businesspartners c ON sap.customer_id = c.id
    LEFT JOIN dbo.payment_terms pt ON pt.id = sap.payment_term_id
    WHERE sap.is_active = 1
      AND sap.balance_amount != 0
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
	  AND (@branchId IS NULL OR c.branch_showroom_id = @branchId)
	  AND (@salesEmpId IS NULL OR sap.sales_emp_id = @salesEmpId OR c.sales_emp_id = @salesEmpId)
      AND ' + @dateColumnSAP + ' BETWEEN @fdate AND @tdate

    UNION ALL
    -- Sales Credit Memo (unapplied portion, treated as a credit against receivable)
    SELECT
        c.code AS customer_code,
        c.name AS customer_name,
        scm.id,
        scm.credit_no AS doc_no,
        scm.credit_date AS doc_date,
        scm.posting_date,
        scm.due_date,
        pt.name AS payment_term,
        scm.customer_ref_no,
		NULL AS customer_order_no,
        ''Credit Memo'' AS type,
        scm.total AS doc_total,
        -ISNULL(scm.balance_amount, 0) AS balance_due,
        ' + @agingBlockSCM + ',
        (SELECT CONCAT(first_name, '' '', last_name) FROM employee WHERE id = scm.sales_emp_id) AS SalesPerson,
        (SELECT name FROM branch_details WHERE id = scm.branch_showroom_id) AS BranchName,
        scm.remarks
    FROM dbo.sales_creditmemo scm
    INNER JOIN dbo.businesspartners c ON scm.customer_id = c.id
    LEFT JOIN dbo.payment_terms pt ON pt.id = scm.payment_term_id
    WHERE scm.is_active = 1
      AND scm.balance_amount != 0
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
	  AND (@branchId IS NULL OR c.branch_showroom_id = @branchId)
	  AND (@salesEmpId IS NULL OR scm.sales_emp_id = @salesEmpId OR c.sales_emp_id = @salesEmpId)
      AND ' + @dateColumnSCM + ' BETWEEN @fdate AND @tdate

    UNION ALL
    -- Incoming Payment, on-account portion only (money received, not yet applied to any invoice)
    SELECT
        c.code AS customer_code,
        c.name AS customer_name,
        ip.id,
        ip.incoming_no AS doc_no,
        ip.document_date AS doc_date,
        ip.posting_date,
        ip.due_date,
        NULL AS payment_term,
        ip.reference AS customer_ref_no,
		NULL AS customer_order_no,
        ''Incoming Payment (On Account)'' AS type,
        ip.total_amount AS doc_total,
        -ISNULL(ip.open_balance, 0) AS balance_due,
        ' + @agingBlockIP + ',
        (SELECT CONCAT(first_name, '' '', last_name) FROM employee WHERE id = ip.sales_emp_id) AS SalesPerson,
        (SELECT name FROM branch_details WHERE id = ip.branch_showroom_id) AS BranchName,
        ip.remarks
    FROM dbo.incoming_payments ip
    INNER JOIN dbo.businesspartners c ON ip.vendor_id = c.id
    WHERE ip.payment_on_account = 1
      AND ip.open_balance != 0
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
	  AND (@branchId IS NULL OR c.branch_showroom_id = @branchId)
	  AND (@salesEmpId IS NULL OR ip.sales_emp_id = @salesEmpId OR c.sales_emp_id = @salesEmpId)
      AND ' + @dateColumnIP + ' BETWEEN @fdate AND @tdate

    

    UNION ALL
    -- Journal Entry, CUSTOMER-tagged lines (mirrors sp_GetGeneralLedgerReport''s JE branch,
    -- including its gl_account_id = businesspartners.id join)
    SELECT
        c.code AS customer_code,
        c.name AS customer_name,
        je.id,
        CAST(je.journal_no AS NVARCHAR(50)) AS doc_no,
        je.document_date AS doc_date,
        je.posting_date,
        je.due_date,
        NULL AS payment_term,
        NULL AS customer_ref_no,
		NULL AS customer_order_no,
        ''Journal Entry'' AS type,
        je.total_amount AS doc_total,
        (ISNULL(jea.debit,0) - ISNULL(jea.credit,0)) AS balance_due,
        ' + @agingBlockJE + ',
        NULL AS SalesPerson,
        (SELECT name FROM branch_details WHERE id = je.branch_id) AS BranchName,
        CAST(je.remarks AS NVARCHAR(MAX)) AS remarks
    FROM dbo.journal_entry je
    INNER JOIN dbo.journal_entry_accounting jea ON je.id = jea.journal_id
    INNER JOIN dbo.businesspartners c ON jea.gl_account_id = c.id
    WHERE je.origin = ''JE''
      AND ISNULL(je.is_active, 1) = 1
      AND jea.remarks IS NOT NULL
      AND UPPER(CONVERT(NVARCHAR(MAX), jea.remarks)) LIKE ''%CUSTOMER%''
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
      AND (@branchId IS NULL OR c.branch_showroom_id = @branchId)
	  AND (@salesEmpId IS NULL OR c.sales_emp_id = @salesEmpId)
      AND ' + @dateColumnJE + ' BETWEEN @fdate AND @tdate

    UNION ALL
    -- BP Opening balance dated within the report period (previously invisible
    -- anchor (< @fdate) nor covered by any other document-type branch)
    SELECT
        c.code AS customer_code,
        c.name AS customer_name,
        bo.id,
        CAST(bo.id AS NVARCHAR(50)) AS doc_no,
        bo.document_date AS doc_date,
        bo.document_date AS posting_date,
        bo.document_date AS due_date,
        NULL AS payment_term,
        NULL AS customer_ref_no,
        NULL AS customer_order_no,
        ''Opening Balance'' AS type,
        bod.opening_balance AS doc_total,
        (bod.opening_balance - ISNULL((
            SELECT SUM(ipi.total_payment)
            FROM dbo.incoming_payments_items ipi
            WHERE ipi.document_type = ''Bp Opening''
              AND ipi.invoice_id = bo.id
        ), 0)) AS balance_due,
        ' + REPLACE(
              REPLACE(@agingBlock, '{DATECOL}', 'bo.document_date'),
              '{AMT}',
              '(bod.opening_balance - ISNULL((SELECT SUM(ipi2.total_payment) FROM dbo.incoming_payments_items ipi2 WHERE ipi2.document_type = ''Bp Opening'' AND ipi2.invoice_id = bo.id), 0))'
        ) + ',
        NULL AS SalesPerson,
        (SELECT name FROM branch_details WHERE id = c.branch_showroom_id) AS BranchName,
        NULL AS remarks
    FROM dbo.bp_opening_items bod
    INNER JOIN dbo.bp_opening bo ON bod.bp_opening_id = bo.id
    INNER JOIN dbo.businesspartners c ON bod.bp_id = c.id
    WHERE bo.is_active = 1
      AND bod.opening_balance != 0
      AND bo.document_date BETWEEN @fdate AND @tdate
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
      AND (@branchId IS NULL OR c.branch_showroom_id = @branchId)
	  AND (@salesEmpId IS NULL OR c.sales_emp_id = @salesEmpId)
      AND (bod.opening_balance - ISNULL((
            SELECT SUM(ipi3.total_payment)
            FROM dbo.incoming_payments_items ipi3
            WHERE ipi3.document_type = ''Bp Opening''
              AND ipi3.invoice_id = bo.id
        ), 0)) != 0

    ORDER BY customer_code, doc_date;

    -- =================================================================
    -- Recordset 2: Opening balance per customer
    -- = latest BP Opening anchor (if any)
    --   + all SI/SAP/SCM/IP/JE amounts strictly before @fdate
    -- =================================================================
    ;WITH BPOpeningPayments AS (
    SELECT
        ipi.invoice_id AS bp_opening_id,   -- this is bp_opening.id (the header), NOT bp_opening_items.id
        SUM(ipi.total_payment) AS collected_amount
    FROM dbo.incoming_payments_items ipi
    INNER JOIN dbo.incoming_payments ipbp ON ipi.incoming_payment_id = ipbp.id
    WHERE ipi.document_type = ''Bp Opening''
      AND ' + @dateColumnIPBP + ' < @fdate
    GROUP BY ipi.invoice_id
),
BPAnchor AS (
    SELECT
        bod.bp_id,
        bod.opening_balance - ISNULL(bop.collected_amount, 0) AS opening_balance,
        bo.document_date,
        ROW_NUMBER() OVER (PARTITION BY bod.bp_id ORDER BY bo.document_date DESC) AS rn
    FROM dbo.bp_opening_items bod
    INNER JOIN dbo.bp_opening bo ON bod.bp_opening_id = bo.id
    LEFT JOIN BPOpeningPayments bop ON bop.bp_opening_id = bo.id   -- FIX: join on header id
    WHERE bo.is_active = 1
      AND bo.document_date < @fdate
),
LatestAnchor AS (
    SELECT bp_id, opening_balance, document_date
    FROM BPAnchor
    WHERE rn = 1
)
    SELECT
        c.code AS customer_code,
        ISNULL(la.opening_balance, 0)
        + ISNULL((
            SELECT SUM(si2.balance_amount)
            FROM dbo.sales_invoice si2
            WHERE si2.customer_id = c.id
              AND si2.is_active = 1
              AND si2.balance_amount != 0
              AND ' + @dateColumn2 + ' < @fdate
              AND (la.document_date IS NULL OR ' + @dateColumn2 + ' > la.document_date)
        ), 0)
        - ISNULL((
            SELECT SUM(sap2.balance_amount)
            FROM dbo.sales_adv_pay sap2
            WHERE sap2.customer_id = c.id
              AND sap2.is_active = 1
              AND sap2.balance_amount != 0
              AND ' + @dateColumnSAP2 + ' < @fdate
              AND (la.document_date IS NULL OR ' + @dateColumnSAP2 + ' > la.document_date)
        ), 0)
        - ISNULL((
            SELECT SUM(scm2.balance_amount)
            FROM dbo.sales_creditmemo scm2
            WHERE scm2.customer_id = c.id
              AND scm2.is_active = 1
              AND scm2.balance_amount != 0
              AND ' + @dateColumnSCM2 + ' < @fdate
              AND (la.document_date IS NULL OR ' + @dateColumnSCM2 + ' > la.document_date)
        ), 0)
        - ISNULL((
            SELECT SUM(ip2.open_balance)
            FROM dbo.incoming_payments ip2
            WHERE ip2.vendor_id = c.id
              AND ip2.payment_on_account = 1
              AND ip2.open_balance != 0
              AND ' + @dateColumnIP2 + ' < @fdate
              AND (la.document_date IS NULL OR ' + @dateColumnIP2 + ' > la.document_date)
        ), 0)
        + ISNULL((
            SELECT SUM(ISNULL(jea2.debit,0) - ISNULL(jea2.credit,0))
            FROM dbo.journal_entry je2
            INNER JOIN dbo.journal_entry_accounting jea2 ON je2.id = jea2.journal_id
            WHERE jea2.gl_account_id = c.id
              AND je2.origin = ''JE''
              AND ISNULL(je2.is_active, 1) = 1
              AND jea2.remarks IS NOT NULL
              AND UPPER(CONVERT(NVARCHAR(MAX), jea2.remarks)) LIKE ''%CUSTOMER%''
              AND ' + @dateColumnJE2 + ' < @fdate
              AND (la.document_date IS NULL OR ' + @dateColumnJE2 + ' > la.document_date)
        ), 0) AS opening_balance
    FROM dbo.businesspartners c
    LEFT JOIN LatestAnchor la ON la.bp_id = c.id
    WHERE c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
    ;

    -- =================================================================
    -- Recordset 3: Invoice payment matching (existing, unchanged --
    -- still Sales Invoice specific, since this join is about matching
    -- an invoice to the incoming payment lines that settled it)
    -- =================================================================
    ;WITH InvoicePayments AS (
        SELECT
            ipi.invoice_id,
            ip.incoming_no,
            ip.id AS incoming_payment_id,
            ipi.total_payment,
            ROW_NUMBER() OVER (PARTITION BY ipi.invoice_id ORDER BY ip.posting_date DESC, ip.id DESC) AS rn
        FROM dbo.incoming_payments_items ipi
        INNER JOIN dbo.incoming_payments ip ON ipi.incoming_payment_id = ip.id
        INNER JOIN dbo.sales_invoice si3 ON ipi.invoice_id = si3.id
        WHERE si3.customer_id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
    )
    SELECT
        invoice_id,
        SUM(total_payment) AS collected_amount,
        MAX(CASE WHEN rn = 1 THEN incoming_no END) AS incoming_no,
        MAX(CASE WHEN rn = 1 THEN incoming_payment_id END) AS incoming_payment_id
    FROM InvoicePayments
    GROUP BY invoice_id;

    -- =================================================================
    -- Recordset 4: Incoming payments collected against BP Opening
    -- DURING the report period (@fdate..@tdate). This is merged into
    -- the "Opening Balance" summary row on the frontend, NOT added as
    -- its own document row.
    -- =================================================================
    SELECT
        c.code AS customer_code,
        SUM(ipi.total_payment) AS opening_balance_collected,
        MAX(ip.incoming_no) AS incoming_no,
        MAX(ip.id) AS incoming_payment_id
    FROM dbo.incoming_payments_items ipi
    INNER JOIN dbo.incoming_payments ip ON ipi.incoming_payment_id = ip.id
    INNER JOIN dbo.bp_opening bo ON bo.id = ipi.invoice_id
    INNER JOIN dbo.bp_opening_items boi ON boi.bp_opening_id = bo.id AND boi.bp_id = ip.vendor_id
    INNER JOIN dbo.businesspartners c ON c.id = ip.vendor_id
    WHERE ipi.document_type = ''Bp Opening''
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
      AND ' + @dateColumnIP + ' BETWEEN @fdate AND @tdate
      AND bo.document_date < @fdate
    GROUP BY c.code;
  ';                       -- <<< the ONE closing quote now goes here

  EXEC sp_executesql
    @sql,
    N'@fdate DATE, @tdate DATE, @adate DATE, @customerCodes NVARCHAR(MAX), @intervalType NVARCHAR(10), @branchId INT, @salesEmpId INT',
    @fdate = @fdate,
    @tdate = @tdate,
    @adate = @adate,
    @customerCodes = @customerCodes,
    @intervalType = @intervalType,
    @branchId = @branchId,
    @salesEmpId = @salesEmpId;
END;
	

-------branch_details table new column-------
ALTER TABLE branch_details ADD warehouse_id INT NULL;

-------employee table new column-------
ALTER TABLE employee ADD warehouse_id INT NULL;
ALTER TABLE employee ALTER COLUMN warehouse_id NVARCHAR(255) NULL;



/****** Object:  StoredProcedure [dbo].[sp_GetGeneralLedgerReport]    Script Date: 29-07-2026 11:43:11 AM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
ALTER PROCEDURE [dbo].[sp_GetGeneralLedgerReport]
    -- Filter Parameters
    @FromDate DATE = NULL,
    @ToDate DATE = NULL,
    @DateType VARCHAR(20) = 'Document Date',
    @BusinessPartnerCode VARCHAR(50) = NULL,
    @BusinessPartnerName VARCHAR(255) = NULL,
    @SelectedPartners NVARCHAR(MAX) = NULL,
    @AccountCode VARCHAR(50) = NULL,
    @AccountName VARCHAR(255) = NULL,
    @SelectedAccounts NVARCHAR(MAX) = NULL,
    @TransactionCode VARCHAR(50) = NULL,
    @TransactionName VARCHAR(255) = NULL,
    @TransactionCodes NVARCHAR(MAX) = NULL,
    @VoucherType VARCHAR(50) = NULL,
    @ReconciliationStatus VARCHAR(20) = 'All',
    @SelectionCriteria VARCHAR(50) = NULL
AS
BEGIN
    SET NOCOUNT ON;

    -- =====================================================================
    -- 1. Parse Input Parameters
    -- =====================================================================

    DECLARE @PartnerIds TABLE (Id INT);
    IF @SelectedPartners IS NOT NULL AND @SelectedPartners <> '' AND @SelectedPartners <> 'null'
    BEGIN
        INSERT INTO @PartnerIds (Id)
        SELECT TRY_CONVERT(INT, LTRIM(RTRIM(value)))
        FROM STRING_SPLIT(@SelectedPartners, ',')
        WHERE TRY_CONVERT(INT, LTRIM(RTRIM(value))) IS NOT NULL;
    END;

    DECLARE @AccountIds TABLE (Id INT);
    IF @SelectedAccounts IS NOT NULL AND @SelectedAccounts <> '' AND @SelectedAccounts <> 'null'
    BEGIN
        INSERT INTO @AccountIds (Id)
        SELECT TRY_CONVERT(INT, LTRIM(RTRIM(value)))
        FROM STRING_SPLIT(@SelectedAccounts, ',')
        WHERE TRY_CONVERT(INT, LTRIM(RTRIM(value))) IS NOT NULL;
    END;

    DECLARE @TransactionCodeList TABLE (Code VARCHAR(50));
    IF @TransactionCodes IS NOT NULL AND @TransactionCodes <> '' AND @TransactionCodes <> 'null'
    BEGIN
        INSERT INTO @TransactionCodeList (Code)
        SELECT LTRIM(RTRIM(value))
        FROM STRING_SPLIT(@TransactionCodes, ',')
        WHERE LTRIM(RTRIM(value)) <> '';
    END;

    -- Clean up filters - ensure they're NULL if empty/placeholder
    IF @AccountCode = '' OR @AccountCode = 'null' SET @AccountCode = NULL;
    IF @AccountName = '' OR @AccountName = 'null' SET @AccountName = NULL;
    IF @BusinessPartnerCode = '' OR @BusinessPartnerCode = 'null' SET @BusinessPartnerCode = NULL;
    IF @BusinessPartnerName = '' OR @BusinessPartnerName = 'null' SET @BusinessPartnerName = NULL;
    IF @TransactionCode = '' OR @TransactionCode = 'null' SET @TransactionCode = NULL;
    IF @TransactionName = '' OR @TransactionName = 'null' SET @TransactionName = NULL;
    IF @VoucherType = '' OR @VoucherType = 'null' SET @VoucherType = NULL;

    -- =====================================================================
    -- 2. Get Customer/Vendor Account IDs (Accounts Receivable/Payable)
    -- =====================================================================

    SELECT id AS AccountId
    INTO #CustomerVendorAccounts
    FROM chart_accounts
    WHERE account_no LIKE '11%'
       OR account_no LIKE '12%'
       OR account_no LIKE '21%'
       OR account_no LIKE '22%'
       OR account_name LIKE '%receivable%'
       OR account_name LIKE '%payable%'
       OR account_name LIKE '%customer%'
       OR account_name LIKE '%vendor%'
       OR account_name LIKE '%debtor%'
       OR account_name LIKE '%creditor%';

    -- =====================================================================
    -- 3. CTE: Normalized Transactions
    -- =====================================================================

    WITH NormalizedTransactions AS (
        -- Sales Invoice (SI)
        SELECT
            je.document_date AS DocumentDate,
            je.posting_date AS PostingDate,
            je.due_date AS DueDate,
            je.journal_no AS VoucherNumber,
            'Sales Invoice' AS VoucherType,
            'SI' AS TransactionCode,
            'Sales Invoice' AS TransactionName,
            bp.id AS PartnerId,
            bp.code AS PartnerCode,
            bp.name AS PartnerName,
            ca.account_no AS AccountCode,
            ca.account_name AS AccountName,
            ca.id AS AccountId,
            NULL AS OtherAccountId,
            CAST(si.invoice_no AS NVARCHAR(50)) AS ReferenceNumber,
            CAST(je.remarks AS NVARCHAR(MAX)) AS Narration,
            SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0)  ELSE 0 END) AS DebitAmount,
SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.credit,0) ELSE 0 END) AS CreditAmount,
SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0) - ISNULL(jea.credit,0) ELSE 0 END) AS NetAmount,
            si.total AS DocumentTotal,
            'sales_invoice' AS SourceTable,
            si.id AS SourceDocumentId,
            je.id AS JournalEntryId,
            MIN(jea.id) AS AccountingEntryId,
            NULL AS ReconciliationStatus,
            je.document_date AS SortDate,
            je.posting_date AS SortPostingDate,
            je.journal_no AS SortVoucherNumber,
            si.id AS SortDocumentId
        FROM sales_invoice si
        INNER JOIN journal_entry je ON si.journal_id = je.id
        INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
        LEFT JOIN chart_accounts ca ON jea.gl_account_id = ca.id
        INNER JOIN businesspartners bp ON si.customer_id = bp.id
        LEFT JOIN #CustomerVendorAccounts cva ON jea.gl_account_id = cva.AccountId
        WHERE je.is_active = 1
        GROUP BY
            je.document_date, je.posting_date, je.due_date, je.journal_no,
            bp.id, bp.code, bp.name, ca.account_no, ca.account_name, ca.id,
            si.invoice_no, CAST(je.remarks AS NVARCHAR(MAX)),
            si.total, si.id, je.id

        UNION ALL

        -- Sales Advance Payment (SAP) - Fixed to prevent double counting while keeping account
SELECT
    je.document_date AS DocumentDate,
    je.posting_date AS PostingDate,
    je.due_date AS DueDate,
    je.journal_no AS VoucherNumber,
    'Sales Advance Payment' AS VoucherType,
    'SAP' AS TransactionCode,
    'Sales Advance Payment' AS TransactionName,
    bp.id AS PartnerId,
    bp.code AS PartnerCode,
    bp.name AS PartnerName,
    -- Keep the account from customer
    ISNULL(ca_customer.account_no, '') AS AccountCode,
    ISNULL(ca_customer.account_name, '') AS AccountName,
    ISNULL(ca_customer.id, 0) AS AccountId,
    NULL AS OtherAccountId,
    CAST(sap.invoice_no AS NVARCHAR(50)) AS ReferenceNumber,
    CAST(COALESCE(MAX(CAST(je.remarks AS NVARCHAR(MAX))), 'Sales Advance Payment') AS NVARCHAR(MAX)) AS Narration,
    -- Use sap.total directly, not sum of bas_amount
    sap.total AS DebitAmount,
    0 AS CreditAmount,
    sap.total AS NetAmount,
    sap.total AS DocumentTotal,
    'sales_adv_pay' AS SourceTable,
    sap.id AS SourceDocumentId,
    je.id AS JournalEntryId,
    NULL AS AccountingEntryId,
    NULL AS ReconciliationStatus,
    je.document_date AS SortDate,
    je.posting_date AS SortPostingDate,
    je.journal_no AS SortVoucherNumber,
    sap.id AS SortDocumentId
FROM sales_adv_pay sap
INNER JOIN journal_entry je ON sap.journal_id = je.id
INNER JOIN businesspartners bp ON sap.customer_id = bp.id
LEFT JOIN chart_accounts ca_customer ON ca_customer.id = bp.accounts_receivable_id
WHERE je.is_active = 1
    AND sap.is_active = 1
    AND sap.total > 0
GROUP BY
    je.document_date, 
    je.posting_date, 
    je.due_date, 
    je.journal_no,
    bp.id, 
    bp.code, 
    bp.name, 
    sap.invoice_no, 
    sap.total, 
    sap.id, 
    je.id,
    ca_customer.account_no,
    ca_customer.account_name,
    ca_customer.id

	UNION ALL

        -- Sales Credit Memo (SCM) - Fixed with proper Account ID
SELECT
    je.document_date AS DocumentDate,
    je.posting_date AS PostingDate,
    je.due_date AS DueDate,
    je.journal_no AS VoucherNumber,
    'Sales Credit Memo' AS VoucherType,
    'SCM' AS TransactionCode,
    'Sales Credit Memo' AS TransactionName,
    bp.id AS PartnerId,
    bp.code AS PartnerCode,
    bp.name AS PartnerName,
    -- Get the account from the customer account
    ISNULL(ca_customer.account_no, '') AS AccountCode,
    ISNULL(ca_customer.account_name, '') AS AccountName,
    ISNULL(ca_customer.id, 0) AS AccountId,
    NULL AS OtherAccountId,
    CAST(scm.credit_no AS NVARCHAR(50)) AS ReferenceNumber,
    CAST(je.remarks AS NVARCHAR(MAX)) AS Narration,
    SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0) ELSE 0 END) AS DebitAmount,
SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.credit,0) ELSE 0 END) AS CreditAmount,
SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0) - ISNULL(jea.credit,0) ELSE 0 END) AS NetAmount,
    scm.total AS DocumentTotal,
    'sales_creditmemo' AS SourceTable,
    scm.id AS SourceDocumentId,
    je.id AS JournalEntryId,
    MIN(jea.id) AS AccountingEntryId,
    NULL AS ReconciliationStatus,
    je.document_date AS SortDate,
    je.posting_date AS SortPostingDate,
    je.journal_no AS SortVoucherNumber,
    scm.id AS SortDocumentId
FROM sales_creditmemo scm
INNER JOIN journal_entry je ON scm.journal_id = je.id
INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
LEFT JOIN chart_accounts ca ON jea.gl_account_id = ca.id
INNER JOIN businesspartners bp ON scm.customer_id = bp.id
LEFT JOIN chart_accounts ca_customer ON ca_customer.id = bp.accounts_receivable_id
LEFT JOIN #CustomerVendorAccounts cva ON jea.gl_account_id = cva.AccountId
WHERE je.is_active = 1
GROUP BY
    je.document_date, je.posting_date, je.due_date, je.journal_no,
    bp.id, bp.code, bp.name, 
    ca_customer.account_no, ca_customer.account_name, ca_customer.id,
    scm.credit_no, CAST(je.remarks AS NVARCHAR(MAX)),
    scm.total, scm.id, je.id

        UNION ALL

        -- Purchase Invoice (PI)
        SELECT
            je.document_date AS DocumentDate,
            je.posting_date AS PostingDate,
            je.due_date AS DueDate,
            je.journal_no AS VoucherNumber,
            'Purchase Invoice' AS VoucherType,
            'PI' AS TransactionCode,
            'Purchase Invoice' AS TransactionName,
            bp.id AS PartnerId,
            bp.code AS PartnerCode,
            bp.name AS PartnerName,
            ca.account_no AS AccountCode,
            ca.account_name AS AccountName,
            ca.id AS AccountId,
            NULL AS OtherAccountId,
            CAST(pi.invoice_no AS NVARCHAR(50)) AS ReferenceNumber,
            CAST(je.remarks AS NVARCHAR(MAX)) AS Narration,
            SUM(CASE WHEN cva.AccountId IS NOT NULL OR ca.id IS NULL THEN ISNULL(jea.debit,0)  ELSE 0 END) AS DebitAmount,
SUM(CASE WHEN cva.AccountId IS NOT NULL OR ca.id IS NULL THEN ISNULL(jea.credit,0) ELSE 0 END) AS CreditAmount,
SUM(CASE WHEN cva.AccountId IS NOT NULL OR ca.id IS NULL THEN ISNULL(jea.debit,0) - ISNULL(jea.credit,0) ELSE 0 END) AS NetAmount,
            pi.total AS DocumentTotal,
            'purchase_invoice' AS SourceTable,
            pi.id AS SourceDocumentId,
            je.id AS JournalEntryId,
            MIN(jea.id) AS AccountingEntryId,
            NULL AS ReconciliationStatus,
            je.document_date AS SortDate,
            je.posting_date AS SortPostingDate,
            je.journal_no AS SortVoucherNumber,
            pi.id AS SortDocumentId
        FROM purchase_invoice pi
        INNER JOIN journal_entry je ON pi.journal_id = je.id
        INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
        LEFT JOIN chart_accounts ca ON jea.gl_account_id = ca.id
        INNER JOIN businesspartners bp ON pi.vendor_id = bp.id
        LEFT JOIN #CustomerVendorAccounts cva ON jea.gl_account_id = cva.AccountId
        WHERE je.is_active = 1
        GROUP BY
            je.document_date, je.posting_date, je.due_date, je.journal_no,
            bp.id, bp.code, bp.name, ca.account_no, ca.account_name, ca.id,
            pi.invoice_no, CAST(je.remarks AS NVARCHAR(MAX)),
            pi.total, pi.id, je.id

        UNION ALL

        -- Purchase Credit Memo (PCM)
        SELECT
            je.document_date AS DocumentDate,
            je.posting_date AS PostingDate,
            je.due_date AS DueDate,
            je.journal_no AS VoucherNumber,
            'Purchase Credit Memo' AS VoucherType,
            'PCM' AS TransactionCode,
            'Purchase Credit Memo' AS TransactionName,
            bp.id AS PartnerId,
            bp.code AS PartnerCode,
            bp.name AS PartnerName,
            ca.account_no AS AccountCode,
            ca.account_name AS AccountName,
            ca.id AS AccountId,
            NULL AS OtherAccountId,
            CAST(pcm.credit_no AS NVARCHAR(50)) AS ReferenceNumber,
            CAST(je.remarks AS NVARCHAR(MAX)) AS Narration,
           SUM(CASE WHEN cva.AccountId IS NOT NULL OR ca.id IS NULL THEN ISNULL(jea.debit,0)  ELSE 0 END) AS DebitAmount,
SUM(CASE WHEN cva.AccountId IS NOT NULL OR ca.id IS NULL THEN ISNULL(jea.credit,0) ELSE 0 END) AS CreditAmount,
SUM(CASE WHEN cva.AccountId IS NOT NULL OR ca.id IS NULL THEN ISNULL(jea.debit,0) - ISNULL(jea.credit,0) ELSE 0 END) AS NetAmount,
            pcm.total AS DocumentTotal,
            'purchase_creditmemo' AS SourceTable,
            pcm.id AS SourceDocumentId,
            je.id AS JournalEntryId,
            MIN(jea.id) AS AccountingEntryId,
            NULL AS ReconciliationStatus,
            je.document_date AS SortDate,
            je.posting_date AS SortPostingDate,
            je.journal_no AS SortVoucherNumber,
            pcm.id AS SortDocumentId
        FROM purchase_creditmemo pcm
        INNER JOIN journal_entry je ON pcm.journal_id = je.id
        INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
        LEFT JOIN chart_accounts ca ON jea.gl_account_id = ca.id
        INNER JOIN businesspartners bp ON pcm.vendor_id = bp.id
        LEFT JOIN #CustomerVendorAccounts cva ON jea.gl_account_id = cva.AccountId
        WHERE je.is_active = 1
        GROUP BY
            je.document_date, je.posting_date, je.due_date, je.journal_no,
            bp.id, bp.code, bp.name, ca.account_no, ca.account_name, ca.id,
            pcm.credit_no, CAST(je.remarks AS NVARCHAR(MAX)),
            pcm.total, pcm.id, je.id

        UNION ALL

        -- Incoming Payments (IP) - Fixed with proper Account ID
SELECT
    je.document_date AS DocumentDate,
    je.posting_date AS PostingDate,
    je.due_date AS DueDate,
    je.journal_no AS VoucherNumber,
    'Incoming Payment' AS VoucherType,
    'IP' AS TransactionCode,
    'Incoming Payment' AS TransactionName,
    bp.id AS PartnerId,
    bp.code AS PartnerCode,
    bp.name AS PartnerName,
    -- Get the account from the customer account
    ISNULL(ca_customer.account_no, '') AS AccountCode,
    ISNULL(ca_customer.account_name, '') AS AccountName,
    ISNULL(ca_customer.id, 0) AS AccountId,
    MAX(CASE WHEN jea.gl_account_id <> ISNULL(bp.accounts_receivable_id, -1) THEN jea.gl_account_id END) AS OtherAccountId,
    CAST(ip.incoming_no AS NVARCHAR(50)) AS ReferenceNumber,
    CAST(COALESCE(je.remarks, ip.journal_remarks, ip.remarks) AS NVARCHAR(MAX)) AS Narration,
    SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0) ELSE 0 END) AS DebitAmount,
SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.credit,0) ELSE 0 END) AS CreditAmount,
SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0) - ISNULL(jea.credit,0) ELSE 0 END) AS NetAmount,
    ip.total_amount AS DocumentTotal,
    'incoming_payments' AS SourceTable,
    ip.id AS SourceDocumentId,
    je.id AS JournalEntryId,
    MIN(jea.id) AS AccountingEntryId,
    NULL AS ReconciliationStatus,
    je.document_date AS SortDate,
    je.posting_date AS SortPostingDate,
    je.journal_no AS SortVoucherNumber,
    ip.id AS SortDocumentId
FROM incoming_payments ip
INNER JOIN journal_entry je ON ip.transaction_no = je.id
INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
LEFT JOIN chart_accounts ca ON jea.gl_account_id = ca.id
INNER JOIN businesspartners bp ON ip.vendor_id = bp.id
LEFT JOIN chart_accounts ca_customer ON ca_customer.id = bp.accounts_receivable_id
LEFT JOIN #CustomerVendorAccounts cva ON jea.gl_account_id = cva.AccountId
WHERE je.is_active = 1
GROUP BY
    je.document_date, je.posting_date, je.due_date, je.journal_no,
    bp.id, bp.code, bp.name, 
    ca_customer.account_no, ca_customer.account_name, ca_customer.id,
    ip.incoming_no, CAST(COALESCE(je.remarks, ip.journal_remarks, ip.remarks) AS NVARCHAR(MAX)),
    ip.total_amount, ip.id, je.id

        UNION ALL

        -- Outgoing Payments (OP) - Fixed with proper Account ID
SELECT
    je.document_date AS DocumentDate,
    je.posting_date AS PostingDate,
    je.due_date AS DueDate,
    je.journal_no AS VoucherNumber,
    'Outgoing Payment' AS VoucherType,
    'OP' AS TransactionCode,
    'Outgoing Payment' AS TransactionName,
    bp.id AS PartnerId,
    bp.code AS PartnerCode,
    bp.name AS PartnerName,
    -- Get the account from the customer account
    ISNULL(ca_customer.account_no, '') AS AccountCode,
    ISNULL(ca_customer.account_name, '') AS AccountName,
    ISNULL(ca_customer.id, 0) AS AccountId,
    MAX(CASE WHEN jea.gl_account_id <> ISNULL(bp.accounts_receivable_id, -1) THEN jea.gl_account_id END) AS OtherAccountId,
    CAST(op.outgoing_no AS NVARCHAR(50)) AS ReferenceNumber,
    CAST(COALESCE(je.remarks, op.journal_remarks, op.remarks) AS NVARCHAR(MAX)) AS Narration,
    SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0) ELSE 0 END) AS DebitAmount,
SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.credit,0) ELSE 0 END) AS CreditAmount,
SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0) - ISNULL(jea.credit,0) ELSE 0 END) AS NetAmount,
    op.total_amount AS DocumentTotal,
    'outgoing_payments' AS SourceTable,
    op.id AS SourceDocumentId,
    je.id AS JournalEntryId,
    MIN(jea.id) AS AccountingEntryId,
    NULL AS ReconciliationStatus,
    je.document_date AS SortDate,
    je.posting_date AS SortPostingDate,
    je.journal_no AS SortVoucherNumber,
    op.id AS SortDocumentId
FROM outgoing_payments op
INNER JOIN journal_entry je ON op.transaction_no = je.id
INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
LEFT JOIN chart_accounts ca ON jea.gl_account_id = ca.id
INNER JOIN businesspartners bp ON op.vendor_id = bp.id
LEFT JOIN chart_accounts ca_customer ON ca_customer.id = bp.accounts_receivable_id
LEFT JOIN #CustomerVendorAccounts cva ON jea.gl_account_id = cva.AccountId
WHERE je.is_active = 1
GROUP BY
    je.document_date, je.posting_date, je.due_date, je.journal_no,
    bp.id, bp.code, bp.name,
    ca_customer.account_no, ca_customer.account_name, ca_customer.id,
    op.outgoing_no, CAST(COALESCE(je.remarks, op.journal_remarks, op.remarks) AS NVARCHAR(MAX)),
    op.total_amount, op.id, je.id

        UNION ALL

        -- Journal Entry (JE)
        SELECT
            je.document_date AS DocumentDate,
            je.posting_date AS PostingDate,
            je.due_date AS DueDate,
            je.journal_no AS VoucherNumber,
            'Journal Entry' AS VoucherType,
            'JE' AS TransactionCode,
            'Journal Entry' AS TransactionName,
            bp.id AS PartnerId,
            bp.code AS PartnerCode,
            bp.name AS PartnerName,
            ca.account_no AS AccountCode,
            ca.account_name AS AccountName,
            ca.id AS AccountId,
            NULL AS OtherAccountId,
            CAST(je.journal_no AS NVARCHAR(50)) AS ReferenceNumber,
            CAST(je.remarks AS NVARCHAR(MAX)) AS Narration,
            SUM(ISNULL(jea.debit, 0)) AS DebitAmount,
            SUM(ISNULL(jea.credit, 0)) AS CreditAmount,
            SUM(ISNULL(jea.debit, 0) - ISNULL(jea.credit, 0)) AS NetAmount,
            NULL AS DocumentTotal,
            'journal_entry' AS SourceTable,
            je.id AS SourceDocumentId,
            je.id AS JournalEntryId,
            MIN(jea.id) AS AccountingEntryId,
            NULL AS ReconciliationStatus,
            je.document_date AS SortDate,
            je.posting_date AS SortPostingDate,
            je.journal_no AS SortVoucherNumber,
            je.id AS SortDocumentId
        FROM journal_entry je
        INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
        LEFT JOIN chart_accounts ca ON jea.gl_account_id = ca.id
        INNER JOIN businesspartners bp ON jea.gl_account_id = bp.id
        WHERE 
            je.origin = 'JE'
            AND jea.remarks IS NOT NULL
            AND (
                UPPER(CONVERT(NVARCHAR(MAX), jea.remarks)) LIKE '%CUSTOMER%' 
                OR UPPER(CONVERT(NVARCHAR(MAX), jea.remarks)) LIKE '%VENDOR%' 
                OR UPPER(CONVERT(NVARCHAR(MAX), jea.remarks)) LIKE '%SUPPLIER%'
            )
        GROUP BY
            je.document_date, je.posting_date, je.due_date, je.journal_no,
            ca.account_no, ca.account_name, ca.id,
            CAST(je.remarks AS NVARCHAR(MAX)), je.id,
            bp.id, bp.code, bp.name

        UNION ALL

        -- Contra Entry (CE)
        SELECT
            c.document_date AS DocumentDate,
            c.posting_date AS PostingDate,
            c.due_date AS DueDate,
            c.contra_no AS VoucherNumber,
            'Contra Entry' AS VoucherType,
            'CE' AS TransactionCode,
            'Contra Entry' AS TransactionName,
            NULL AS PartnerId,
            NULL AS PartnerCode,
            NULL AS PartnerName,
            ca.account_no AS AccountCode,
            ca.account_name AS AccountName,
            ca.id AS AccountId,
            NULL AS OtherAccountId,
            CAST(c.contra_no AS NVARCHAR(50)) AS ReferenceNumber,
            CAST(c.remarks AS NVARCHAR(MAX)) AS Narration,
            SUM(CASE WHEN cva.AccountId IS NOT NULL THEN ISNULL(cacc.debit,0)  ELSE 0 END) AS DebitAmount,
            SUM(CASE WHEN cva.AccountId IS NOT NULL THEN ISNULL(cacc.credit,0) ELSE 0 END) AS CreditAmount,
            SUM(CASE WHEN cva.AccountId IS NOT NULL THEN ISNULL(cacc.debit,0) - ISNULL(cacc.credit,0) ELSE 0 END) AS NetAmount,
            NULL AS DocumentTotal,
            'contra' AS SourceTable,
            c.id AS SourceDocumentId,
            c.id AS JournalEntryId,
            MIN(cacc.id) AS AccountingEntryId,
            NULL AS ReconciliationStatus,
            c.document_date AS SortDate,
            c.posting_date AS SortPostingDate,
            c.contra_no AS SortVoucherNumber,
            c.id AS SortDocumentId
        FROM contra c
        INNER JOIN contra_accounting cacc ON c.id = cacc.contra_id
        INNER JOIN chart_accounts ca ON cacc.gl_account_id = ca.id
        LEFT JOIN #CustomerVendorAccounts cva ON cacc.gl_account_id = cva.AccountId
        WHERE c.is_active = 1
        GROUP BY
            c.document_date, c.posting_date, c.due_date, c.contra_no,
            ca.account_no, ca.account_name, ca.id,
            CAST(c.remarks AS NVARCHAR(MAX)), c.id

        UNION ALL

        -- Business Partner Opening Balance (BOB)
        SELECT
            bo.document_date AS DocumentDate,
            bo.posting_date AS PostingDate,
            boi.due_date AS DueDate,
            je.journal_no AS VoucherNumber,
            'BP Opening Balance' AS VoucherType,
            'BOB' AS TransactionCode,
            'BP Opening Balance' AS TransactionName,
            boi.bp_id AS PartnerId,
            boi.bp_code AS PartnerCode,
            boi.bp_name AS PartnerName,
            bo.opening_balance_account_no AS AccountCode,
            bo.opening_balance_account_name AS AccountName,
            bo.opening_balance_account_id AS AccountId,
            NULL AS OtherAccountId,
            CAST(boi.invoice_no AS NVARCHAR(50)) AS ReferenceNumber,
            CAST(ISNULL(boi.remarks, bo.remarks) AS NVARCHAR(MAX)) AS Narration,
            CASE WHEN boi.opening_balance > 0 THEN boi.opening_balance ELSE 0 END AS DebitAmount,
            CASE WHEN boi.opening_balance < 0 THEN ABS(boi.opening_balance) ELSE 0 END AS CreditAmount,
            boi.opening_balance AS NetAmount,
            boi.opening_balance AS DocumentTotal,
            'bp_opening' AS SourceTable,
            boi.id AS SourceDocumentId,
            bo.journal_id AS JournalEntryId,
            NULL AS AccountingEntryId,
            NULL AS ReconciliationStatus,
            bo.document_date AS SortDate,
            bo.posting_date AS SortPostingDate,
            je.journal_no AS SortVoucherNumber,
            boi.id AS SortDocumentId
        FROM bp_opening_items boi
        INNER JOIN bp_opening bo ON boi.bp_opening_id = bo.id
        LEFT JOIN journal_entry je ON bo.journal_id = je.id
        WHERE bo.is_active = 1
    ),

    -- =====================================================================
    -- 4. Get BP Opening Balance ANCHOR (STRICTLY BEFORE FromDate)
    --    FIX: changed <= to <  so the anchor never sits ON the FromDate
    --    itself. Otherwise, when FromDate advances onto the anchor's own
    --    date, the anchor keeps being re-selected and the balance appears
    --    "frozen" instead of moving forward with new transactions.
    -- =====================================================================

    BPOpeningBalances AS (
        SELECT
            bod.bp_id AS PartnerId,
            bod.opening_balance AS OpeningBalance,
            CASE @DateType
                WHEN 'Document Date' THEN bo.document_date
                WHEN 'Posting Date' THEN bo.posting_date
                WHEN 'Due Date' THEN bod.due_date
                ELSE bo.document_date
            END AS AnchorDate,
            ROW_NUMBER() OVER (
                PARTITION BY bod.bp_id
                ORDER BY
                    CASE @DateType
                        WHEN 'Document Date' THEN bo.document_date
                        WHEN 'Posting Date' THEN bo.posting_date
                        WHEN 'Due Date' THEN bod.due_date
                        ELSE bo.document_date
                    END DESC
            ) AS rn
        FROM bp_opening_items bod
        INNER JOIN bp_opening bo ON bod.bp_opening_id = bo.id
        WHERE bo.is_active = 1
            AND (
                (@DateType = 'Document Date' AND bo.document_date < @FromDate)
                OR (@DateType = 'Posting Date' AND bo.posting_date < @FromDate)
                OR (@DateType = 'Due Date' AND bod.due_date < @FromDate)
            )
    ),


     -- =====================================================================
    -- 5. Most recent BP Opening Balance (anchor) per partner
    -- =====================================================================

    LatestBPOpeningBalances AS (
        SELECT PartnerId, OpeningBalance, AnchorDate
        FROM BPOpeningBalances
        WHERE rn = 1
    ),

   -- =====================================================================
    -- 6. Unified per-partner ledger: anchor opening balance + every
    --    qualifying transaction, so we can compute ONE continuous running
    --    balance instead of an anchor+gap split (which was silently
    --    resolving to 0 and freezing the opening balance).
    -- =====================================================================

    UnifiedPartnerLedger AS (
        -- the BP Opening anchor itself, as a synthetic "day zero" entry
        SELECT
            lob.PartnerId,
            lob.AnchorDate AS EventDate,
            lob.OpeningBalance AS NetAmount,
            0 AS SortPriority          -- anchor sorts before same-day txns
        FROM LatestBPOpeningBalances lob

        UNION ALL

        -- every transaction that would ever affect this partner's balance,
        -- same filters as FilteredTransactions, but with NO date-range cap
        SELECT
            nt.PartnerId,
            CASE @DateType
                WHEN 'Document Date' THEN nt.DocumentDate
                WHEN 'Posting Date'  THEN nt.PostingDate
                WHEN 'Due Date'      THEN nt.DueDate
                ELSE nt.DocumentDate
            END AS EventDate,
            nt.NetAmount,
            1 AS SortPriority
        FROM NormalizedTransactions nt
        WHERE nt.PartnerId IS NOT NULL
            AND nt.SourceTable <> 'bp_opening'
            AND (@BusinessPartnerCode IS NULL OR nt.PartnerCode = @BusinessPartnerCode)
            AND (@BusinessPartnerName IS NULL OR nt.PartnerName LIKE '%' + @BusinessPartnerName + '%')
            AND (NOT EXISTS (SELECT 1 FROM @PartnerIds) OR nt.PartnerId IN (SELECT Id FROM @PartnerIds))
            AND (@AccountCode IS NULL OR EXISTS (SELECT 1 FROM @AccountIds) OR nt.AccountCode = @AccountCode)
            AND (@AccountName IS NULL OR EXISTS (SELECT 1 FROM @AccountIds) OR nt.AccountName LIKE '%' + @AccountName + '%')
            AND (NOT EXISTS (SELECT 1 FROM @AccountIds) OR nt.AccountId IN (SELECT Id FROM @AccountIds) OR nt.OtherAccountId IN (SELECT Id FROM @AccountIds))
            AND (@TransactionCode IS NULL OR nt.TransactionCode = @TransactionCode)
            AND (@TransactionName IS NULL OR nt.TransactionName LIKE '%' + @TransactionName + '%')
            AND (NOT EXISTS (SELECT 1 FROM @TransactionCodeList) OR nt.TransactionCode IN (SELECT Code FROM @TransactionCodeList))
            AND (@VoucherType IS NULL OR nt.VoucherType = @VoucherType)
    ),

    -- Collapse same partner+date+priority rows into ONE row first, so the
    -- running-sum window function never has to break a tie between rows
    -- that share an EventDate (e.g. an invoice's multiple GL lines, where
    -- only one line carries the real NetAmount and the rest are 0). Ties
    -- there previously let the engine pick a row with a partial running
    -- total, freezing the opening balance.
    UnifiedPartnerLedgerAgg AS (
        SELECT PartnerId, EventDate, SortPriority, SUM(NetAmount) AS NetAmount
        FROM UnifiedPartnerLedger
        GROUP BY PartnerId, EventDate, SortPriority
    ),

    -- running total across the WHOLE history per partner (anchor included)
    UnifiedRunningBalance AS (
        SELECT
            PartnerId,
            EventDate,
            SortPriority,
            SUM(NetAmount) OVER (
                PARTITION BY PartnerId
                ORDER BY EventDate, SortPriority
                ROWS UNBOUNDED PRECEDING
            ) AS RunningTotal
        FROM UnifiedPartnerLedgerAgg
    ),

    -- =====================================================================
    -- 7. Opening Balance = running total of the LAST event strictly
    --    before @FromDate. This is literally "yesterday's closing balance",
    --    which is what advances correctly as FromDate moves forward.
    -- =====================================================================

    OpeningBalances AS (
        SELECT PartnerId, RunningTotal AS OpeningBalance
        FROM (
            SELECT
                PartnerId,
                RunningTotal,
                ROW_NUMBER() OVER (PARTITION BY PartnerId ORDER BY EventDate DESC, SortPriority DESC) AS rn
            FROM UnifiedRunningBalance
            WHERE EventDate < @FromDate
        ) x
        WHERE rn = 1
    ),

    -- =====================================================================
    -- 8. Filter Transactions (for the date range)
    -- =====================================================================

    FilteredTransactions AS (
        SELECT *
        FROM NormalizedTransactions
        WHERE 1 = 1
            AND (DebitAmount <> 0 OR CreditAmount <> 0 OR ReconciliationStatus IS NOT NULL)
            AND PartnerId IS NOT NULL
            AND (
                (@DateType = 'Document Date' AND DocumentDate BETWEEN @FromDate AND @ToDate)
                OR (@DateType = 'Posting Date' AND PostingDate BETWEEN @FromDate AND @ToDate)
                OR (@DateType = 'Due Date' AND DueDate BETWEEN @FromDate AND @ToDate)
            )
            AND (@BusinessPartnerCode IS NULL OR PartnerCode = @BusinessPartnerCode)
            AND (@BusinessPartnerName IS NULL OR EXISTS (SELECT 1 FROM @PartnerIds) OR PartnerName LIKE '%' + @BusinessPartnerName + '%')
            AND (NOT EXISTS (SELECT 1 FROM @PartnerIds) OR PartnerId IN (SELECT Id FROM @PartnerIds))
            AND (@AccountCode IS NULL OR EXISTS (SELECT 1 FROM @AccountIds) OR AccountCode = @AccountCode)
            AND (@AccountName IS NULL OR EXISTS (SELECT 1 FROM @AccountIds) OR AccountName LIKE '%' + @AccountName + '%')
            AND (NOT EXISTS (SELECT 1 FROM @AccountIds) OR AccountId IN (SELECT Id FROM @AccountIds) OR OtherAccountId IN (SELECT Id FROM @AccountIds))
            AND (@TransactionCode IS NULL OR TransactionCode = @TransactionCode)
            AND (@TransactionName IS NULL OR TransactionName LIKE '%' + @TransactionName + '%')
            AND (
                NOT EXISTS (SELECT 1 FROM @TransactionCodeList) 
                OR TransactionCode IN (SELECT Code FROM @TransactionCodeList)
            )
            AND (@VoucherType IS NULL OR VoucherType = @VoucherType)
    ),

    -- =====================================================================
    -- 9. Add Opening Balance to Transactions
    -- =====================================================================

    TransactionsWithOpeningBalance AS (
        SELECT 
            ft.*,
            ISNULL(ob.OpeningBalance, 0) AS OpeningBalance
        FROM FilteredTransactions ft
        LEFT JOIN OpeningBalances ob ON ft.PartnerId = ob.PartnerId
    ),

    -- =====================================================================
    -- 10. Calculate Running Balance
    -- =====================================================================

    TransactionsWithRunningBalance AS (
        SELECT
            *,
            OpeningBalance +
            SUM(ISNULL(NetAmount, 0))
            OVER (
                PARTITION BY PartnerId
                ORDER BY
                    SortDate,
                    SortPostingDate,
                    SortVoucherNumber,
                    SortDocumentId
                ROWS UNBOUNDED PRECEDING
            ) AS RunningBalance
        FROM TransactionsWithOpeningBalance
    )

    -- =====================================================================
    -- 11. Final Output
    -- =====================================================================

    SELECT
        DocumentDate,
        PostingDate,
        DueDate,
        VoucherNumber,
        VoucherType,
        TransactionCode,
        TransactionName,
        PartnerId,
        PartnerCode,
        PartnerName,
        AccountCode,
        AccountName,
        ReferenceNumber,
        Narration,
        ISNULL(DebitAmount, 0) AS DebitAmount,
        ISNULL(CreditAmount, 0) AS CreditAmount,
        ISNULL(NetAmount, 0) AS NetAmount,
        DocumentTotal,
        ISNULL(OpeningBalance, 0) AS OpeningBalance,
        ISNULL(RunningBalance, 0) AS RunningBalance,
        SourceTable,
        SourceDocumentId,
        JournalEntryId,
        AccountingEntryId,
        ReconciliationStatus
    FROM TransactionsWithRunningBalance
    ORDER BY
        SortDate,
        SortPostingDate,
        SortVoucherNumber,
        SortDocumentId;

    -- Clean up temp table
    DROP TABLE #CustomerVendorAccounts;

END;





----------------------------------------------------30-07-2026----------------------------------

/****** Object:  StoredProcedure [dbo].[sp_GetGeneralLedgerReport]    Script Date: 30-07-2026 04:18:30 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
ALTER PROCEDURE [dbo].[sp_GetGeneralLedgerReport]
    -- Filter Parameters
    @FromDate DATE = NULL,
    @ToDate DATE = NULL,
    @DateType VARCHAR(20) = 'Document Date',
    @BusinessPartnerCode VARCHAR(50) = NULL,
    @BusinessPartnerName VARCHAR(255) = NULL,
    @SelectedPartners NVARCHAR(MAX) = NULL,
    @AccountCode VARCHAR(50) = NULL,
    @AccountName VARCHAR(255) = NULL,
    @SelectedAccounts NVARCHAR(MAX) = NULL,
    @TransactionCode VARCHAR(50) = NULL,
    @TransactionName VARCHAR(255) = NULL,
    @TransactionCodes NVARCHAR(MAX) = NULL,
    @VoucherType VARCHAR(50) = NULL,
    @ReconciliationStatus VARCHAR(20) = 'All',
    @SelectionCriteria VARCHAR(50) = NULL,
    @ViewMode VARCHAR(10) = 'Partner'   -- 'Partner' (default, unchanged) or 'Account'
AS
BEGIN
    SET NOCOUNT ON;

    -- =====================================================================
    -- 1. Parse Input Parameters
    -- =====================================================================

    DECLARE @PartnerIds TABLE (Id INT);
    IF @SelectedPartners IS NOT NULL AND @SelectedPartners <> '' AND @SelectedPartners <> 'null'
    BEGIN
        INSERT INTO @PartnerIds (Id)
        SELECT TRY_CONVERT(INT, LTRIM(RTRIM(value)))
        FROM STRING_SPLIT(@SelectedPartners, ',')
        WHERE TRY_CONVERT(INT, LTRIM(RTRIM(value))) IS NOT NULL;
    END;

    DECLARE @AccountIds TABLE (Id INT);
    IF @SelectedAccounts IS NOT NULL AND @SelectedAccounts <> '' AND @SelectedAccounts <> 'null'
    BEGIN
        INSERT INTO @AccountIds (Id)
        SELECT TRY_CONVERT(INT, LTRIM(RTRIM(value)))
        FROM STRING_SPLIT(@SelectedAccounts, ',')
        WHERE TRY_CONVERT(INT, LTRIM(RTRIM(value))) IS NOT NULL;
    END;

    DECLARE @TransactionCodeList TABLE (Code VARCHAR(50));
    IF @TransactionCodes IS NOT NULL AND @TransactionCodes <> '' AND @TransactionCodes <> 'null'
    BEGIN
        INSERT INTO @TransactionCodeList (Code)
        SELECT LTRIM(RTRIM(value))
        FROM STRING_SPLIT(@TransactionCodes, ',')
        WHERE LTRIM(RTRIM(value)) <> '';
    END;

    -- Clean up filters - ensure they're NULL if empty/placeholder
    IF @AccountCode = '' OR @AccountCode = 'null' SET @AccountCode = NULL;
    IF @AccountName = '' OR @AccountName = 'null' SET @AccountName = NULL;
    IF @BusinessPartnerCode = '' OR @BusinessPartnerCode = 'null' SET @BusinessPartnerCode = NULL;
    IF @BusinessPartnerName = '' OR @BusinessPartnerName = 'null' SET @BusinessPartnerName = NULL;
    IF @TransactionCode = '' OR @TransactionCode = 'null' SET @TransactionCode = NULL;
    IF @TransactionName = '' OR @TransactionName = 'null' SET @TransactionName = NULL;
    IF @VoucherType = '' OR @VoucherType = 'null' SET @VoucherType = NULL;

    -- =====================================================================
    -- 2. Get Customer/Vendor Account IDs (Accounts Receivable/Payable)
    -- =====================================================================

    SELECT id AS AccountId
    INTO #CustomerVendorAccounts
    FROM chart_accounts
    WHERE account_no LIKE '11%'
       OR account_no LIKE '12%'
       OR account_no LIKE '21%'
       OR account_no LIKE '22%'
       OR account_name LIKE '%receivable%'
       OR account_name LIKE '%payable%'
       OR account_name LIKE '%customer%'
       OR account_name LIKE '%vendor%'
       OR account_name LIKE '%debtor%'
       OR account_name LIKE '%creditor%';

    -- =====================================================================
    -- 3. CTE: Normalized Transactions
    -- =====================================================================

    SELECT * INTO #NormalizedTransactions FROM (
        -- Sales Invoice (SI)
        SELECT
            je.document_date AS DocumentDate,
            je.posting_date AS PostingDate,
            je.due_date AS DueDate,
            je.journal_no AS VoucherNumber,
            'Sales Invoice' AS VoucherType,
            'SI' AS TransactionCode,
            'Sales Invoice' AS TransactionName,
            bp.id AS PartnerId,
            bp.code AS PartnerCode,
            bp.name AS PartnerName,
            ca.account_no AS AccountCode,
            ca.account_name AS AccountName,
            ca.id AS AccountId,
            NULL AS OtherAccountId,
            CAST(si.invoice_no AS NVARCHAR(50)) AS ReferenceNumber,
            CAST(je.remarks AS NVARCHAR(MAX)) AS Narration,
            SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0)  ELSE 0 END) AS DebitAmount,
SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.credit,0) ELSE 0 END) AS CreditAmount,
SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0) - ISNULL(jea.credit,0) ELSE 0 END) AS NetAmount,
            SUM(ISNULL(jea.debit,0)) AS LineDebitAmount,
            SUM(ISNULL(jea.credit,0)) AS LineCreditAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineDebitAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineCreditAmount,
            si.total AS DocumentTotal,
            'sales_invoice' AS SourceTable,
            si.id AS SourceDocumentId,
            je.id AS JournalEntryId,
            MIN(jea.id) AS AccountingEntryId,
            NULL AS ReconciliationStatus,
            je.document_date AS SortDate,
            je.posting_date AS SortPostingDate,
            je.journal_no AS SortVoucherNumber,
            si.id AS SortDocumentId
        FROM sales_invoice si
        INNER JOIN journal_entry je ON si.journal_id = je.id
        INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
        LEFT JOIN chart_accounts ca ON jea.gl_account_id = ca.id
        INNER JOIN businesspartners bp ON si.customer_id = bp.id
        LEFT JOIN #CustomerVendorAccounts cva ON jea.gl_account_id = cva.AccountId
        WHERE je.is_active = 1
        GROUP BY
            je.document_date, je.posting_date, je.due_date, je.journal_no,
            bp.id, bp.code, bp.name, ca.account_no, ca.account_name, ca.id,
            si.invoice_no, CAST(je.remarks AS NVARCHAR(MAX)),
            si.total, si.id, je.id

        UNION ALL

        -- Sales Advance Payment (SAP) - Fixed to prevent double counting while keeping account
SELECT
    je.document_date AS DocumentDate,
    je.posting_date AS PostingDate,
    je.due_date AS DueDate,
    je.journal_no AS VoucherNumber,
    'Sales Advance Payment' AS VoucherType,
    'SAP' AS TransactionCode,
    'Sales Advance Payment' AS TransactionName,
    bp.id AS PartnerId,
    bp.code AS PartnerCode,
    bp.name AS PartnerName,
    -- Keep the account from customer
    ISNULL(ca_customer.account_no, '') AS AccountCode,
    ISNULL(ca_customer.account_name, '') AS AccountName,
    ISNULL(ca_customer.id, 0) AS AccountId,
    NULL AS OtherAccountId,
    CAST(sap.invoice_no AS NVARCHAR(50)) AS ReferenceNumber,
    CAST(COALESCE(MAX(CAST(je.remarks AS NVARCHAR(MAX))), 'Sales Advance Payment') AS NVARCHAR(MAX)) AS Narration,
    -- Use sap.total directly, not sum of bas_amount
    sap.total AS DebitAmount,
    0 AS CreditAmount,
    sap.total AS NetAmount,
    sap.total AS LineDebitAmount,
    CAST(0 AS DECIMAL(18,3)) AS LineCreditAmount,
    CAST(0 AS DECIMAL(18,3)) AS OtherLineDebitAmount,
    CAST(0 AS DECIMAL(18,3)) AS OtherLineCreditAmount,
    sap.total AS DocumentTotal,
    'sales_adv_pay' AS SourceTable,
    sap.id AS SourceDocumentId,
    je.id AS JournalEntryId,
    NULL AS AccountingEntryId,
    NULL AS ReconciliationStatus,
    je.document_date AS SortDate,
    je.posting_date AS SortPostingDate,
    je.journal_no AS SortVoucherNumber,
    sap.id AS SortDocumentId
FROM sales_adv_pay sap
INNER JOIN journal_entry je ON sap.journal_id = je.id
INNER JOIN businesspartners bp ON sap.customer_id = bp.id
LEFT JOIN chart_accounts ca_customer ON ca_customer.id = bp.accounts_receivable_id
WHERE je.is_active = 1
    AND sap.is_active = 1
    AND sap.total > 0
GROUP BY
    je.document_date, 
    je.posting_date, 
    je.due_date, 
    je.journal_no,
    bp.id, 
    bp.code, 
    bp.name, 
    sap.invoice_no, 
    sap.total, 
    sap.id, 
    je.id,
    ca_customer.account_no,
    ca_customer.account_name,
    ca_customer.id

	UNION ALL

        -- Sales Credit Memo (SCM) - Fixed with proper Account ID
SELECT
    je.document_date AS DocumentDate,
    je.posting_date AS PostingDate,
    je.due_date AS DueDate,
    je.journal_no AS VoucherNumber,
    'Sales Credit Memo' AS VoucherType,
    'SCM' AS TransactionCode,
    'Sales Credit Memo' AS TransactionName,
    bp.id AS PartnerId,
    bp.code AS PartnerCode,
    bp.name AS PartnerName,
    -- Get the account from the customer account
    ISNULL(ca_customer.account_no, '') AS AccountCode,
    ISNULL(ca_customer.account_name, '') AS AccountName,
    ISNULL(ca_customer.id, 0) AS AccountId,
    NULL AS OtherAccountId,
    CAST(scm.credit_no AS NVARCHAR(50)) AS ReferenceNumber,
    CAST(je.remarks AS NVARCHAR(MAX)) AS Narration,
    SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0) ELSE 0 END) AS DebitAmount,
SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.credit,0) ELSE 0 END) AS CreditAmount,
SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0) - ISNULL(jea.credit,0) ELSE 0 END) AS NetAmount,
    SUM(ISNULL(jea.debit,0)) AS LineDebitAmount,
    SUM(ISNULL(jea.credit,0)) AS LineCreditAmount,
    CAST(0 AS DECIMAL(18,3)) AS OtherLineDebitAmount,
    CAST(0 AS DECIMAL(18,3)) AS OtherLineCreditAmount,
    scm.total AS DocumentTotal,
    'sales_creditmemo' AS SourceTable,
    scm.id AS SourceDocumentId,
    je.id AS JournalEntryId,
    MIN(jea.id) AS AccountingEntryId,
    NULL AS ReconciliationStatus,
    je.document_date AS SortDate,
    je.posting_date AS SortPostingDate,
    je.journal_no AS SortVoucherNumber,
    scm.id AS SortDocumentId
FROM sales_creditmemo scm
INNER JOIN journal_entry je ON scm.journal_id = je.id
INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
LEFT JOIN chart_accounts ca ON jea.gl_account_id = ca.id
INNER JOIN businesspartners bp ON scm.customer_id = bp.id
LEFT JOIN chart_accounts ca_customer ON ca_customer.id = bp.accounts_receivable_id
LEFT JOIN #CustomerVendorAccounts cva ON jea.gl_account_id = cva.AccountId
WHERE je.is_active = 1
GROUP BY
    je.document_date, je.posting_date, je.due_date, je.journal_no,
    bp.id, bp.code, bp.name, 
    ca_customer.account_no, ca_customer.account_name, ca_customer.id,
    scm.credit_no, CAST(je.remarks AS NVARCHAR(MAX)),
    scm.total, scm.id, je.id

        UNION ALL

        -- Purchase Invoice (PI)
        SELECT
            je.document_date AS DocumentDate,
            je.posting_date AS PostingDate,
            je.due_date AS DueDate,
            je.journal_no AS VoucherNumber,
            'Purchase Invoice' AS VoucherType,
            'PI' AS TransactionCode,
            'Purchase Invoice' AS TransactionName,
            bp.id AS PartnerId,
            bp.code AS PartnerCode,
            bp.name AS PartnerName,
            ca.account_no AS AccountCode,
            ca.account_name AS AccountName,
            ca.id AS AccountId,
            NULL AS OtherAccountId,
            CAST(pi.invoice_no AS NVARCHAR(50)) AS ReferenceNumber,
            CAST(je.remarks AS NVARCHAR(MAX)) AS Narration,
            SUM(CASE WHEN cva.AccountId IS NOT NULL OR ca.id IS NULL THEN ISNULL(jea.debit,0)  ELSE 0 END) AS DebitAmount,
SUM(CASE WHEN cva.AccountId IS NOT NULL OR ca.id IS NULL THEN ISNULL(jea.credit,0) ELSE 0 END) AS CreditAmount,
SUM(CASE WHEN cva.AccountId IS NOT NULL OR ca.id IS NULL THEN ISNULL(jea.debit,0) - ISNULL(jea.credit,0) ELSE 0 END) AS NetAmount,
            SUM(ISNULL(jea.debit,0)) AS LineDebitAmount,
            SUM(ISNULL(jea.credit,0)) AS LineCreditAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineDebitAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineCreditAmount,
            pi.total AS DocumentTotal,
            'purchase_invoice' AS SourceTable,
            pi.id AS SourceDocumentId,
            je.id AS JournalEntryId,
            MIN(jea.id) AS AccountingEntryId,
            NULL AS ReconciliationStatus,
            je.document_date AS SortDate,
            je.posting_date AS SortPostingDate,
            je.journal_no AS SortVoucherNumber,
            pi.id AS SortDocumentId
        FROM purchase_invoice pi
        INNER JOIN journal_entry je ON pi.journal_id = je.id
        INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
        LEFT JOIN chart_accounts ca ON jea.gl_account_id = ca.id
        INNER JOIN businesspartners bp ON pi.vendor_id = bp.id
        LEFT JOIN #CustomerVendorAccounts cva ON jea.gl_account_id = cva.AccountId
        WHERE je.is_active = 1
        GROUP BY
            je.document_date, je.posting_date, je.due_date, je.journal_no,
            bp.id, bp.code, bp.name, ca.account_no, ca.account_name, ca.id,
            pi.invoice_no, CAST(je.remarks AS NVARCHAR(MAX)),
            pi.total, pi.id, je.id

        UNION ALL

        -- Purchase Credit Memo (PCM)
        SELECT
            je.document_date AS DocumentDate,
            je.posting_date AS PostingDate,
            je.due_date AS DueDate,
            je.journal_no AS VoucherNumber,
            'Purchase Credit Memo' AS VoucherType,
            'PCM' AS TransactionCode,
            'Purchase Credit Memo' AS TransactionName,
            bp.id AS PartnerId,
            bp.code AS PartnerCode,
            bp.name AS PartnerName,
            ca.account_no AS AccountCode,
            ca.account_name AS AccountName,
            ca.id AS AccountId,
            NULL AS OtherAccountId,
            CAST(pcm.credit_no AS NVARCHAR(50)) AS ReferenceNumber,
            CAST(je.remarks AS NVARCHAR(MAX)) AS Narration,
           SUM(CASE WHEN cva.AccountId IS NOT NULL OR ca.id IS NULL THEN ISNULL(jea.debit,0)  ELSE 0 END) AS DebitAmount,
SUM(CASE WHEN cva.AccountId IS NOT NULL OR ca.id IS NULL THEN ISNULL(jea.credit,0) ELSE 0 END) AS CreditAmount,
SUM(CASE WHEN cva.AccountId IS NOT NULL OR ca.id IS NULL THEN ISNULL(jea.debit,0) - ISNULL(jea.credit,0) ELSE 0 END) AS NetAmount,
            SUM(ISNULL(jea.debit,0)) AS LineDebitAmount,
            SUM(ISNULL(jea.credit,0)) AS LineCreditAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineDebitAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineCreditAmount,
            pcm.total AS DocumentTotal,
            'purchase_creditmemo' AS SourceTable,
            pcm.id AS SourceDocumentId,
            je.id AS JournalEntryId,
            MIN(jea.id) AS AccountingEntryId,
            NULL AS ReconciliationStatus,
            je.document_date AS SortDate,
            je.posting_date AS SortPostingDate,
            je.journal_no AS SortVoucherNumber,
            pcm.id AS SortDocumentId
        FROM purchase_creditmemo pcm
        INNER JOIN journal_entry je ON pcm.journal_id = je.id
        INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
        LEFT JOIN chart_accounts ca ON jea.gl_account_id = ca.id
        INNER JOIN businesspartners bp ON pcm.vendor_id = bp.id
        LEFT JOIN #CustomerVendorAccounts cva ON jea.gl_account_id = cva.AccountId
        WHERE je.is_active = 1
        GROUP BY
            je.document_date, je.posting_date, je.due_date, je.journal_no,
            bp.id, bp.code, bp.name, ca.account_no, ca.account_name, ca.id,
            pcm.credit_no, CAST(je.remarks AS NVARCHAR(MAX)),
            pcm.total, pcm.id, je.id

        UNION ALL

        -- Incoming Payments (IP) - Fixed with proper Account ID
SELECT
    je.document_date AS DocumentDate,
    je.posting_date AS PostingDate,
    je.due_date AS DueDate,
    je.journal_no AS VoucherNumber,
    'Incoming Payment' AS VoucherType,
    'IP' AS TransactionCode,
    'Incoming Payment' AS TransactionName,
    bp.id AS PartnerId,
    bp.code AS PartnerCode,
    bp.name AS PartnerName,
    -- Get the account from the customer account
    ISNULL(ca_customer.account_no, '') AS AccountCode,
    ISNULL(ca_customer.account_name, '') AS AccountName,
    ISNULL(ca_customer.id, 0) AS AccountId,
    MAX(CASE WHEN jea.gl_account_id <> ISNULL(bp.accounts_receivable_id, -1) THEN jea.gl_account_id END) AS OtherAccountId,
    CAST(ip.incoming_no AS NVARCHAR(50)) AS ReferenceNumber,
    CAST(COALESCE(je.remarks, ip.journal_remarks, ip.remarks) AS NVARCHAR(MAX)) AS Narration,
    SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0) ELSE 0 END) AS DebitAmount,
SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.credit,0) ELSE 0 END) AS CreditAmount,
SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0) - ISNULL(jea.credit,0) ELSE 0 END) AS NetAmount,
    SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0) ELSE 0 END) AS LineDebitAmount,
    SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.credit,0) ELSE 0 END) AS LineCreditAmount,
    SUM(CASE WHEN jea.gl_account_id <> ISNULL(bp.accounts_receivable_id,-1) THEN ISNULL(jea.debit,0) ELSE 0 END) AS OtherLineDebitAmount,
    SUM(CASE WHEN jea.gl_account_id <> ISNULL(bp.accounts_receivable_id,-1) THEN ISNULL(jea.credit,0) ELSE 0 END) AS OtherLineCreditAmount,
    ip.total_amount AS DocumentTotal,
    'incoming_payments' AS SourceTable,
    ip.id AS SourceDocumentId,
    je.id AS JournalEntryId,
    MIN(jea.id) AS AccountingEntryId,
    NULL AS ReconciliationStatus,
    je.document_date AS SortDate,
    je.posting_date AS SortPostingDate,
    je.journal_no AS SortVoucherNumber,
    ip.id AS SortDocumentId
FROM incoming_payments ip
INNER JOIN journal_entry je ON ip.transaction_no = je.id
INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
LEFT JOIN chart_accounts ca ON jea.gl_account_id = ca.id
INNER JOIN businesspartners bp ON ip.vendor_id = bp.id
LEFT JOIN chart_accounts ca_customer ON ca_customer.id = bp.accounts_receivable_id
LEFT JOIN #CustomerVendorAccounts cva ON jea.gl_account_id = cva.AccountId
WHERE je.is_active = 1
GROUP BY
    je.document_date, je.posting_date, je.due_date, je.journal_no,
    bp.id, bp.code, bp.name, 
    ca_customer.account_no, ca_customer.account_name, ca_customer.id,
    ip.incoming_no, CAST(COALESCE(je.remarks, ip.journal_remarks, ip.remarks) AS NVARCHAR(MAX)),
    ip.total_amount, ip.id, je.id

        UNION ALL

        -- Outgoing Payments (OP) - Fixed with proper Account ID
SELECT
    je.document_date AS DocumentDate,
    je.posting_date AS PostingDate,
    je.due_date AS DueDate,
    je.journal_no AS VoucherNumber,
    'Outgoing Payment' AS VoucherType,
    'OP' AS TransactionCode,
    'Outgoing Payment' AS TransactionName,
    bp.id AS PartnerId,
    bp.code AS PartnerCode,
    bp.name AS PartnerName,
    -- Get the account from the customer account
    ISNULL(ca_customer.account_no, '') AS AccountCode,
    ISNULL(ca_customer.account_name, '') AS AccountName,
    ISNULL(ca_customer.id, 0) AS AccountId,
    MAX(CASE WHEN jea.gl_account_id <> ISNULL(bp.accounts_receivable_id, -1) THEN jea.gl_account_id END) AS OtherAccountId,
    CAST(op.outgoing_no AS NVARCHAR(50)) AS ReferenceNumber,
    CAST(COALESCE(je.remarks, op.journal_remarks, op.remarks) AS NVARCHAR(MAX)) AS Narration,
    SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0) ELSE 0 END) AS DebitAmount,
SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.credit,0) ELSE 0 END) AS CreditAmount,
SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0) - ISNULL(jea.credit,0) ELSE 0 END) AS NetAmount,
    SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0) ELSE 0 END) AS LineDebitAmount,
    SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.credit,0) ELSE 0 END) AS LineCreditAmount,
    SUM(CASE WHEN jea.gl_account_id <> ISNULL(bp.accounts_receivable_id,-1) THEN ISNULL(jea.debit,0) ELSE 0 END) AS OtherLineDebitAmount,
    SUM(CASE WHEN jea.gl_account_id <> ISNULL(bp.accounts_receivable_id,-1) THEN ISNULL(jea.credit,0) ELSE 0 END) AS OtherLineCreditAmount,
    op.total_amount AS DocumentTotal,
    'outgoing_payments' AS SourceTable,
    op.id AS SourceDocumentId,
    je.id AS JournalEntryId,
    MIN(jea.id) AS AccountingEntryId,
    NULL AS ReconciliationStatus,
    je.document_date AS SortDate,
    je.posting_date AS SortPostingDate,
    je.journal_no AS SortVoucherNumber,
    op.id AS SortDocumentId
FROM outgoing_payments op
INNER JOIN journal_entry je ON op.transaction_no = je.id
INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
LEFT JOIN chart_accounts ca ON jea.gl_account_id = ca.id
INNER JOIN businesspartners bp ON op.vendor_id = bp.id
LEFT JOIN chart_accounts ca_customer ON ca_customer.id = bp.accounts_receivable_id
LEFT JOIN #CustomerVendorAccounts cva ON jea.gl_account_id = cva.AccountId
WHERE je.is_active = 1
GROUP BY
    je.document_date, je.posting_date, je.due_date, je.journal_no,
    bp.id, bp.code, bp.name,
    ca_customer.account_no, ca_customer.account_name, ca_customer.id,
    op.outgoing_no, CAST(COALESCE(je.remarks, op.journal_remarks, op.remarks) AS NVARCHAR(MAX)),
    op.total_amount, op.id, je.id

        UNION ALL

        -- Journal Entry (JE)
        SELECT
            je.document_date AS DocumentDate,
            je.posting_date AS PostingDate,
            je.due_date AS DueDate,
            je.journal_no AS VoucherNumber,
            'Journal Entry' AS VoucherType,
            'JE' AS TransactionCode,
            'Journal Entry' AS TransactionName,
            bp.id AS PartnerId,
            bp.code AS PartnerCode,
            bp.name AS PartnerName,
            ca.account_no AS AccountCode,
            ca.account_name AS AccountName,
            ca.id AS AccountId,
            NULL AS OtherAccountId,
            CAST(je.journal_no AS NVARCHAR(50)) AS ReferenceNumber,
            CAST(je.remarks AS NVARCHAR(MAX)) AS Narration,
            SUM(ISNULL(jea.debit, 0)) AS DebitAmount,
            SUM(ISNULL(jea.credit, 0)) AS CreditAmount,
            SUM(ISNULL(jea.debit, 0) - ISNULL(jea.credit, 0)) AS NetAmount,
            SUM(ISNULL(jea.debit,0)) AS LineDebitAmount,
            SUM(ISNULL(jea.credit,0)) AS LineCreditAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineDebitAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineCreditAmount,
            NULL AS DocumentTotal,
            'journal_entry' AS SourceTable,
            je.id AS SourceDocumentId,
            je.id AS JournalEntryId,
            MIN(jea.id) AS AccountingEntryId,
            NULL AS ReconciliationStatus,
            je.document_date AS SortDate,
            je.posting_date AS SortPostingDate,
            je.journal_no AS SortVoucherNumber,
            je.id AS SortDocumentId
        FROM journal_entry je
        INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
        LEFT JOIN chart_accounts ca ON jea.gl_account_id = ca.id
        INNER JOIN businesspartners bp ON jea.gl_account_id = bp.id
        WHERE 
            je.origin = 'JE'
            AND jea.remarks IS NOT NULL
            AND (
                UPPER(CONVERT(NVARCHAR(MAX), jea.remarks)) LIKE '%CUSTOMER%' 
                OR UPPER(CONVERT(NVARCHAR(MAX), jea.remarks)) LIKE '%VENDOR%' 
                OR UPPER(CONVERT(NVARCHAR(MAX), jea.remarks)) LIKE '%SUPPLIER%'
            )
        GROUP BY
            je.document_date, je.posting_date, je.due_date, je.journal_no,
            ca.account_no, ca.account_name, ca.id,
            CAST(je.remarks AS NVARCHAR(MAX)), je.id,
            bp.id, bp.code, bp.name

        UNION ALL

        -- Contra Entry (CE)
        SELECT
            c.document_date AS DocumentDate,
            c.posting_date AS PostingDate,
            c.due_date AS DueDate,
            c.contra_no AS VoucherNumber,
            'Contra Entry' AS VoucherType,
            'CE' AS TransactionCode,
            'Contra Entry' AS TransactionName,
            NULL AS PartnerId,
            NULL AS PartnerCode,
            NULL AS PartnerName,
            ca.account_no AS AccountCode,
            ca.account_name AS AccountName,
            ca.id AS AccountId,
            NULL AS OtherAccountId,
            CAST(c.contra_no AS NVARCHAR(50)) AS ReferenceNumber,
            CAST(c.remarks AS NVARCHAR(MAX)) AS Narration,
            SUM(CASE WHEN cva.AccountId IS NOT NULL THEN ISNULL(cacc.debit,0)  ELSE 0 END) AS DebitAmount,
            SUM(CASE WHEN cva.AccountId IS NOT NULL THEN ISNULL(cacc.credit,0) ELSE 0 END) AS CreditAmount,
            SUM(CASE WHEN cva.AccountId IS NOT NULL THEN ISNULL(cacc.debit,0) - ISNULL(cacc.credit,0) ELSE 0 END) AS NetAmount,
            SUM(ISNULL(cacc.debit,0)) AS LineDebitAmount,
            SUM(ISNULL(cacc.credit,0)) AS LineCreditAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineDebitAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineCreditAmount,
            NULL AS DocumentTotal,
            'contra' AS SourceTable,
            c.id AS SourceDocumentId,
            c.id AS JournalEntryId,
            MIN(cacc.id) AS AccountingEntryId,
            NULL AS ReconciliationStatus,
            c.document_date AS SortDate,
            c.posting_date AS SortPostingDate,
            c.contra_no AS SortVoucherNumber,
            c.id AS SortDocumentId
        FROM contra c
        INNER JOIN contra_accounting cacc ON c.id = cacc.contra_id
        INNER JOIN chart_accounts ca ON cacc.gl_account_id = ca.id
        LEFT JOIN #CustomerVendorAccounts cva ON cacc.gl_account_id = cva.AccountId
        WHERE c.is_active = 1
        GROUP BY
            c.document_date, c.posting_date, c.due_date, c.contra_no,
            ca.account_no, ca.account_name, ca.id,
            CAST(c.remarks AS NVARCHAR(MAX)), c.id

        UNION ALL

        -- Business Partner Opening Balance (BOB)
        SELECT
            bo.document_date AS DocumentDate,
            bo.posting_date AS PostingDate,
            boi.due_date AS DueDate,
            je.journal_no AS VoucherNumber,
            'BP Opening Balance' AS VoucherType,
            'BOB' AS TransactionCode,
            'BP Opening Balance' AS TransactionName,
            boi.bp_id AS PartnerId,
            boi.bp_code AS PartnerCode,
            boi.bp_name AS PartnerName,
            bo.opening_balance_account_no AS AccountCode,
            bo.opening_balance_account_name AS AccountName,
            bo.opening_balance_account_id AS AccountId,
            NULL AS OtherAccountId,
            CAST(boi.invoice_no AS NVARCHAR(50)) AS ReferenceNumber,
            CAST(ISNULL(boi.remarks, bo.remarks) AS NVARCHAR(MAX)) AS Narration,
            CASE WHEN boi.opening_balance > 0 THEN boi.opening_balance ELSE 0 END AS DebitAmount,
            CASE WHEN boi.opening_balance < 0 THEN ABS(boi.opening_balance) ELSE 0 END AS CreditAmount,
            boi.opening_balance AS NetAmount,
            CASE WHEN boi.opening_balance > 0 THEN boi.opening_balance ELSE 0 END AS LineDebitAmount,
            CASE WHEN boi.opening_balance < 0 THEN ABS(boi.opening_balance) ELSE 0 END AS LineCreditAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineDebitAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineCreditAmount,
            boi.opening_balance AS DocumentTotal,
            'bp_opening' AS SourceTable,
            boi.id AS SourceDocumentId,
            bo.journal_id AS JournalEntryId,
            NULL AS AccountingEntryId,
            NULL AS ReconciliationStatus,
            bo.document_date AS SortDate,
            bo.posting_date AS SortPostingDate,
            je.journal_no AS SortVoucherNumber,
            boi.id AS SortDocumentId
        FROM bp_opening_items boi
        INNER JOIN bp_opening bo ON boi.bp_opening_id = bo.id
        LEFT JOIN journal_entry je ON bo.journal_id = je.id
        WHERE bo.is_active = 1
    ) AS nt_src;

    -- =====================================================================
    -- 4. Get BP Opening Balance ANCHOR (STRICTLY BEFORE FromDate)
    --    FIX: changed <= to <  so the anchor never sits ON the FromDate
    --    itself. Otherwise, when FromDate advances onto the anchor's own
    --    date, the anchor keeps being re-selected and the balance appears
    --    "frozen" instead of moving forward with new transactions.
    -- =====================================================================

    IF @ViewMode = 'Partner'
	BEGIN
		WITH BPOpeningBalances AS (
        SELECT
            bod.bp_id AS PartnerId,
            bod.opening_balance AS OpeningBalance,
            CASE @DateType
                WHEN 'Document Date' THEN bo.document_date
                WHEN 'Posting Date' THEN bo.posting_date
                WHEN 'Due Date' THEN bod.due_date
                ELSE bo.document_date
            END AS AnchorDate,
            ROW_NUMBER() OVER (
                PARTITION BY bod.bp_id
                ORDER BY
                    CASE @DateType
                        WHEN 'Document Date' THEN bo.document_date
                        WHEN 'Posting Date' THEN bo.posting_date
                        WHEN 'Due Date' THEN bod.due_date
                        ELSE bo.document_date
                    END DESC
            ) AS rn
        FROM bp_opening_items bod
        INNER JOIN bp_opening bo ON bod.bp_opening_id = bo.id
        WHERE bo.is_active = 1
            AND (
                (@DateType = 'Document Date' AND bo.document_date < @FromDate)
                OR (@DateType = 'Posting Date' AND bo.posting_date < @FromDate)
                OR (@DateType = 'Due Date' AND bod.due_date < @FromDate)
            )
    ),


     -- =====================================================================
    -- 5. Most recent BP Opening Balance (anchor) per partner
    -- =====================================================================

    LatestBPOpeningBalances AS (
        SELECT PartnerId, OpeningBalance, AnchorDate
        FROM BPOpeningBalances
        WHERE rn = 1
    ),

   -- =====================================================================
    -- 6. Unified per-partner ledger: anchor opening balance + every
    --    qualifying transaction, so we can compute ONE continuous running
    --    balance instead of an anchor+gap split (which was silently
    --    resolving to 0 and freezing the opening balance).
    -- =====================================================================

    UnifiedPartnerLedger AS (
        -- the BP Opening anchor itself, as a synthetic "day zero" entry
        SELECT
            lob.PartnerId,
            lob.AnchorDate AS EventDate,
            lob.OpeningBalance AS NetAmount,
            0 AS SortPriority          -- anchor sorts before same-day txns
        FROM LatestBPOpeningBalances lob

        UNION ALL

        -- every transaction that would ever affect this partner's balance,
        -- same filters as FilteredTransactions, but with NO date-range cap
        SELECT
            nt.PartnerId,
            CASE @DateType
                WHEN 'Document Date' THEN nt.DocumentDate
                WHEN 'Posting Date'  THEN nt.PostingDate
                WHEN 'Due Date'      THEN nt.DueDate
                ELSE nt.DocumentDate
            END AS EventDate,
            nt.NetAmount,
            1 AS SortPriority
        FROM #NormalizedTransactions nt
        WHERE nt.PartnerId IS NOT NULL
            AND nt.SourceTable <> 'bp_opening'
            AND (@BusinessPartnerCode IS NULL OR nt.PartnerCode = @BusinessPartnerCode)
            AND (@BusinessPartnerName IS NULL OR nt.PartnerName LIKE '%' + @BusinessPartnerName + '%')
            AND (NOT EXISTS (SELECT 1 FROM @PartnerIds) OR nt.PartnerId IN (SELECT Id FROM @PartnerIds))
            AND (@AccountCode IS NULL OR EXISTS (SELECT 1 FROM @AccountIds) OR nt.AccountCode = @AccountCode)
            AND (@AccountName IS NULL OR EXISTS (SELECT 1 FROM @AccountIds) OR nt.AccountName LIKE '%' + @AccountName + '%')
            AND (NOT EXISTS (SELECT 1 FROM @AccountIds) OR nt.AccountId IN (SELECT Id FROM @AccountIds) OR nt.OtherAccountId IN (SELECT Id FROM @AccountIds))
            AND (@TransactionCode IS NULL OR nt.TransactionCode = @TransactionCode)
            AND (@TransactionName IS NULL OR nt.TransactionName LIKE '%' + @TransactionName + '%')
            AND (NOT EXISTS (SELECT 1 FROM @TransactionCodeList) OR nt.TransactionCode IN (SELECT Code FROM @TransactionCodeList))
            AND (@VoucherType IS NULL OR nt.VoucherType = @VoucherType)
    ),

    -- Collapse same partner+date+priority rows into ONE row first, so the
    -- running-sum window function never has to break a tie between rows
    -- that share an EventDate (e.g. an invoice's multiple GL lines, where
    -- only one line carries the real NetAmount and the rest are 0). Ties
    -- there previously let the engine pick a row with a partial running
    -- total, freezing the opening balance.
    UnifiedPartnerLedgerAgg AS (
        SELECT PartnerId, EventDate, SortPriority, SUM(NetAmount) AS NetAmount
        FROM UnifiedPartnerLedger
        GROUP BY PartnerId, EventDate, SortPriority
    ),

    -- running total across the WHOLE history per partner (anchor included)
    UnifiedRunningBalance AS (
        SELECT
            PartnerId,
            EventDate,
            SortPriority,
            SUM(NetAmount) OVER (
                PARTITION BY PartnerId
                ORDER BY EventDate, SortPriority
                ROWS UNBOUNDED PRECEDING
            ) AS RunningTotal
        FROM UnifiedPartnerLedgerAgg
    ),

    -- =====================================================================
    -- 7. Opening Balance = running total of the LAST event strictly
    --    before @FromDate. This is literally "yesterday's closing balance",
    --    which is what advances correctly as FromDate moves forward.
    -- =====================================================================

    OpeningBalances AS (
        SELECT PartnerId, RunningTotal AS OpeningBalance
        FROM (
            SELECT
                PartnerId,
                RunningTotal,
                ROW_NUMBER() OVER (PARTITION BY PartnerId ORDER BY EventDate DESC, SortPriority DESC) AS rn
            FROM UnifiedRunningBalance
            WHERE EventDate < @FromDate
        ) x
        WHERE rn = 1
    ),

    -- =====================================================================
    -- 8. Filter Transactions (for the date range)
    -- =====================================================================

    FilteredTransactions AS (
    SELECT *
    FROM #NormalizedTransactions
    WHERE 1 = 1
            AND (DebitAmount <> 0 OR CreditAmount <> 0 OR ReconciliationStatus IS NOT NULL)
            AND PartnerId IS NOT NULL
            AND (
                (@DateType = 'Document Date' AND DocumentDate BETWEEN @FromDate AND @ToDate)
                OR (@DateType = 'Posting Date' AND PostingDate BETWEEN @FromDate AND @ToDate)
                OR (@DateType = 'Due Date' AND DueDate BETWEEN @FromDate AND @ToDate)
            )
            AND (@BusinessPartnerCode IS NULL OR PartnerCode = @BusinessPartnerCode)
            AND (@BusinessPartnerName IS NULL OR EXISTS (SELECT 1 FROM @PartnerIds) OR PartnerName LIKE '%' + @BusinessPartnerName + '%')
            AND (NOT EXISTS (SELECT 1 FROM @PartnerIds) OR PartnerId IN (SELECT Id FROM @PartnerIds))
            AND (@AccountCode IS NULL OR EXISTS (SELECT 1 FROM @AccountIds) OR AccountCode = @AccountCode)
            AND (@AccountName IS NULL OR EXISTS (SELECT 1 FROM @AccountIds) OR AccountName LIKE '%' + @AccountName + '%')
            AND (NOT EXISTS (SELECT 1 FROM @AccountIds) OR AccountId IN (SELECT Id FROM @AccountIds) OR OtherAccountId IN (SELECT Id FROM @AccountIds))
            AND (@TransactionCode IS NULL OR TransactionCode = @TransactionCode)
            AND (@TransactionName IS NULL OR TransactionName LIKE '%' + @TransactionName + '%')
            AND (
                NOT EXISTS (SELECT 1 FROM @TransactionCodeList) 
                OR TransactionCode IN (SELECT Code FROM @TransactionCodeList)
            )
            AND (@VoucherType IS NULL OR VoucherType = @VoucherType)
    ),

    -- =====================================================================
    -- 9. Add Opening Balance to Transactions
    -- =====================================================================

    TransactionsWithOpeningBalance AS (
        SELECT 
            ft.*,
            ISNULL(ob.OpeningBalance, 0) AS OpeningBalance
        FROM FilteredTransactions ft
        LEFT JOIN OpeningBalances ob ON ft.PartnerId = ob.PartnerId
    ),

    -- =====================================================================
    -- 10. Calculate Running Balance
    -- =====================================================================

    TransactionsWithRunningBalance AS (
        SELECT
            *,
            OpeningBalance +
            SUM(ISNULL(NetAmount, 0))
            OVER (
                PARTITION BY PartnerId
                ORDER BY
                    SortDate,
                    SortPostingDate,
                    SortVoucherNumber,
                    SortDocumentId
                ROWS UNBOUNDED PRECEDING
            ) AS RunningBalance
        FROM TransactionsWithOpeningBalance
    )

    -- =====================================================================
    -- 11. Final Output
    -- =====================================================================

    SELECT
        DocumentDate,
        PostingDate,
        DueDate,
        VoucherNumber,
        VoucherType,
        TransactionCode,
        TransactionName,
        PartnerId,
        PartnerCode,
        PartnerName,
        AccountCode,
        AccountName,
        ReferenceNumber,
        Narration,
        ISNULL(DebitAmount, 0) AS DebitAmount,
        ISNULL(CreditAmount, 0) AS CreditAmount,
        ISNULL(NetAmount, 0) AS NetAmount,
        DocumentTotal,
        ISNULL(OpeningBalance, 0) AS OpeningBalance,
        ISNULL(RunningBalance, 0) AS RunningBalance,
        SourceTable,
        SourceDocumentId,
        JournalEntryId,
        AccountingEntryId,
        ReconciliationStatus
    FROM TransactionsWithRunningBalance
    ORDER BY
        SortDate,
        SortPostingDate,
        SortVoucherNumber,
        SortDocumentId;
END  -- end IF @ViewMode = 'Partner'
ELSE
BEGIN
    ;WITH AccountLines AS (
        -- Every GL line posted directly to a selected account — the same
        -- source the working "G/L Account Ledger" popup uses (151 records).
        -- No PartnerId/AR-leg assumption anywhere in this branch.
        SELECT
            jea.gl_account_id AS AccountId,
            ca.account_no AS AccountCode,
            ca.account_name AS AccountName,
            je.document_date AS DocumentDate,
            je.posting_date AS PostingDate,
            je.due_date AS DueDate,
            je.journal_no AS VoucherNumber,
            je.origin AS TransactionCode,
            CASE je.origin
                WHEN 'SI' THEN 'Sales Invoice'
                WHEN 'SAP' THEN 'Sales Advance Payment'
                WHEN 'SCM' THEN 'Sales Credit Memo'
                WHEN 'PI' THEN 'Purchase Invoice'
                WHEN 'PCM' THEN 'Purchase Credit Memo'
                WHEN 'IP' THEN 'Incoming Payment'
                WHEN 'OP' THEN 'Outgoing Payment'
                WHEN 'JE' THEN 'Journal Entry'
                ELSE je.origin
            END AS TransactionName,
            CASE je.origin WHEN 'SI' THEN 'Sales Invoice' WHEN 'SAP' THEN 'Sales Advance Payment'
                 WHEN 'SCM' THEN 'Sales Credit Memo' WHEN 'PI' THEN 'Purchase Invoice'
                 WHEN 'PCM' THEN 'Purchase Credit Memo' WHEN 'IP' THEN 'Incoming Payment'
                 WHEN 'OP' THEN 'Outgoing Payment' WHEN 'JE' THEN 'Journal Entry'
                 ELSE je.origin END AS VoucherType,
            NULL AS PartnerCode,
            NULL AS PartnerName,
            CAST(je.origin_no AS NVARCHAR(50)) AS ReferenceNumber,
            je.remarks AS Narration,
            ISNULL(jea.debit,0) AS DebitAmount,
            ISNULL(jea.credit,0) AS CreditAmount,
            ISNULL(jea.debit,0) - ISNULL(jea.credit,0) AS NetAmount,
            'journal_entry' AS SourceTable,
            je.id AS SourceDocumentId,
            je.id AS JournalEntryId,
            je.document_date AS SortDate,
            je.posting_date AS SortPostingDate,
            je.journal_no AS SortVoucherNumber,
            jea.id AS SortDocumentId
        FROM journal_entry je
        INNER JOIN journal_entry_accounting jea ON jea.journal_id = je.id
        LEFT JOIN chart_accounts ca ON ca.id = jea.gl_account_id
        WHERE je.is_active = 1
          AND jea.gl_account_id IN (SELECT Id FROM @AccountIds)

        UNION ALL

        -- Contra Entries (bank/cash transfers) — excluded entirely from
        -- Partner mode by design, but a legitimate leg of an account ledger.
        SELECT
            cacc.gl_account_id AS AccountId,
            ca.account_no AS AccountCode,
            ca.account_name AS AccountName,
            c.document_date AS DocumentDate,
            c.posting_date AS PostingDate,
            c.due_date AS DueDate,
            c.contra_no AS VoucherNumber,
            'CE' AS TransactionCode,
            'Contra Entry' AS TransactionName,
            'Contra Entry' AS VoucherType,
            NULL AS PartnerCode,
            NULL AS PartnerName,
            CAST(c.contra_no AS NVARCHAR(50)) AS ReferenceNumber,
            c.remarks AS Narration,
            ISNULL(cacc.debit,0) AS DebitAmount,
            ISNULL(cacc.credit,0) AS CreditAmount,
            ISNULL(cacc.debit,0) - ISNULL(cacc.credit,0) AS NetAmount,
            'contra' AS SourceTable,
            c.id AS SourceDocumentId,
            c.id AS JournalEntryId,
            c.document_date AS SortDate,
            c.posting_date AS SortPostingDate,
            c.contra_no AS SortVoucherNumber,
            cacc.id AS SortDocumentId
        FROM contra c
        INNER JOIN contra_accounting cacc ON cacc.contra_id = c.id
        LEFT JOIN chart_accounts ca ON ca.id = cacc.gl_account_id
        WHERE c.is_active = 1
          AND cacc.gl_account_id IN (SELECT Id FROM @AccountIds)
    ),
    AccountLedgerFiltered AS (
        SELECT * FROM AccountLines al
        WHERE
            (
                (@DateType = 'Document Date' AND al.DocumentDate BETWEEN @FromDate AND @ToDate)
                OR (@DateType = 'Posting Date' AND al.PostingDate BETWEEN @FromDate AND @ToDate)
                OR (@DateType = 'Due Date' AND al.DueDate BETWEEN @FromDate AND @ToDate)
            )
            AND (@TransactionCode IS NULL OR al.TransactionCode = @TransactionCode)
            AND (@TransactionName IS NULL OR al.TransactionName LIKE '%' + @TransactionName + '%')
            AND (NOT EXISTS (SELECT 1 FROM @TransactionCodeList) OR al.TransactionCode IN (SELECT Code FROM @TransactionCodeList))
            AND (@VoucherType IS NULL OR al.VoucherType = @VoucherType)
    ),
    AccountRunningBalance AS (
        SELECT *,
            SUM(NetAmount) OVER (
                PARTITION BY AccountId
                ORDER BY SortDate, SortPostingDate, SortVoucherNumber, SortDocumentId
                ROWS UNBOUNDED PRECEDING
            ) AS RunningBalance
        FROM AccountLedgerFiltered
    )
    SELECT
        DocumentDate, PostingDate, DueDate, VoucherNumber, VoucherType,
        TransactionCode, TransactionName, PartnerCode, PartnerName,
        AccountId, AccountCode, AccountName, ReferenceNumber, Narration,
        ISNULL(DebitAmount,0) AS DebitAmount,
        ISNULL(CreditAmount,0) AS CreditAmount,
        ISNULL(NetAmount,0) AS NetAmount,
        CAST(0 AS DECIMAL(18,3)) AS OpeningBalance,
        ISNULL(RunningBalance,0) AS RunningBalance,
        SourceTable, SourceDocumentId, JournalEntryId
    FROM AccountRunningBalance
    ORDER BY SortDate, SortPostingDate, SortVoucherNumber, SortDocumentId;
END  -- end IF @ViewMode = 'Account'
-- Clean up temp tables
DROP TABLE #CustomerVendorAccounts;
DROP TABLE #NormalizedTransactions;

END;

-----------------------------------------------01-08-2026-------------------------------------------
/****** Object:  StoredProcedure [dbo].[sp_GetGeneralLedgerReport]    Script Date: 01-08-2026 03:13:57 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
ALTER PROCEDURE [dbo].[sp_GetGeneralLedgerReport]
    -- Filter Parameters
    @FromDate DATE = NULL,
    @ToDate DATE = NULL,
    @DateType VARCHAR(20) = 'Document Date',
    @BusinessPartnerCode VARCHAR(50) = NULL,
    @BusinessPartnerName VARCHAR(255) = NULL,
    @SelectedPartners NVARCHAR(MAX) = NULL,
    @AccountCode VARCHAR(50) = NULL,
    @AccountName VARCHAR(255) = NULL,
    @SelectedAccounts NVARCHAR(MAX) = NULL,
    @TransactionCode VARCHAR(50) = NULL,
    @TransactionName VARCHAR(255) = NULL,
    @TransactionCodes NVARCHAR(MAX) = NULL,
    @VoucherType VARCHAR(50) = NULL,
    @ReconciliationStatus VARCHAR(20) = 'All',
    @SelectionCriteria VARCHAR(50) = NULL,
    @ViewMode VARCHAR(10) = 'Partner'   -- 'Partner' (default, unchanged) or 'Account'
AS
BEGIN
    SET NOCOUNT ON;

    -- =====================================================================
    -- 1. Parse Input Parameters
    -- =====================================================================

    DECLARE @PartnerIds TABLE (Id INT);
    IF @SelectedPartners IS NOT NULL AND @SelectedPartners <> '' AND @SelectedPartners <> 'null'
    BEGIN
        INSERT INTO @PartnerIds (Id)
        SELECT TRY_CONVERT(INT, LTRIM(RTRIM(value)))
        FROM STRING_SPLIT(@SelectedPartners, ',')
        WHERE TRY_CONVERT(INT, LTRIM(RTRIM(value))) IS NOT NULL;
    END;

    DECLARE @AccountIds TABLE (Id INT);
    IF @SelectedAccounts IS NOT NULL AND @SelectedAccounts <> '' AND @SelectedAccounts <> 'null'
    BEGIN
        INSERT INTO @AccountIds (Id)
        SELECT TRY_CONVERT(INT, LTRIM(RTRIM(value)))
        FROM STRING_SPLIT(@SelectedAccounts, ',')
        WHERE TRY_CONVERT(INT, LTRIM(RTRIM(value))) IS NOT NULL;
    END;

    DECLARE @TransactionCodeList TABLE (Code VARCHAR(50));
    IF @TransactionCodes IS NOT NULL AND @TransactionCodes <> '' AND @TransactionCodes <> 'null'
    BEGIN
        INSERT INTO @TransactionCodeList (Code)
        SELECT LTRIM(RTRIM(value))
        FROM STRING_SPLIT(@TransactionCodes, ',')
        WHERE LTRIM(RTRIM(value)) <> '';
    END;

    -- Clean up filters - ensure they're NULL if empty/placeholder
    IF @AccountCode = '' OR @AccountCode = 'null' SET @AccountCode = NULL;
    IF @AccountName = '' OR @AccountName = 'null' SET @AccountName = NULL;
    IF @BusinessPartnerCode = '' OR @BusinessPartnerCode = 'null' SET @BusinessPartnerCode = NULL;
    IF @BusinessPartnerName = '' OR @BusinessPartnerName = 'null' SET @BusinessPartnerName = NULL;
    IF @TransactionCode = '' OR @TransactionCode = 'null' SET @TransactionCode = NULL;
    IF @TransactionName = '' OR @TransactionName = 'null' SET @TransactionName = NULL;
    IF @VoucherType = '' OR @VoucherType = 'null' SET @VoucherType = NULL;

    -- =====================================================================
    -- 2. Get Customer/Vendor Account IDs (Accounts Receivable/Payable)
    -- =====================================================================

    SELECT id AS AccountId
    INTO #CustomerVendorAccounts
    FROM chart_accounts
    WHERE account_no LIKE '11%'
       OR account_no LIKE '12%'
       OR account_no LIKE '21%'
       OR account_no LIKE '22%'
       OR account_name LIKE '%receivable%'
       OR account_name LIKE '%payable%'
       OR account_name LIKE '%customer%'
       OR account_name LIKE '%vendor%'
       OR account_name LIKE '%debtor%'
       OR account_name LIKE '%creditor%';

    -- =====================================================================
    -- 3. CTE: Normalized Transactions
    -- =====================================================================

    SELECT * INTO #NormalizedTransactions FROM (
        -- Sales Invoice (SI)
        SELECT
            je.document_date AS DocumentDate,
            je.posting_date AS PostingDate,
            je.due_date AS DueDate,
            je.journal_no AS VoucherNumber,
            'Sales Invoice' AS VoucherType,
            'SI' AS TransactionCode,
            'Sales Invoice' AS TransactionName,
            bp.id AS PartnerId,
            bp.code AS PartnerCode,
            bp.name AS PartnerName,
            ca.account_no AS AccountCode,
            ca.account_name AS AccountName,
            ca.id AS AccountId,
            NULL AS OtherAccountId,
            CAST(si.invoice_no AS NVARCHAR(50)) AS ReferenceNumber,
            CAST(je.remarks AS NVARCHAR(MAX)) AS Narration,
            SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0)  ELSE 0 END) AS DebitAmount,
SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.credit,0) ELSE 0 END) AS CreditAmount,
SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0) - ISNULL(jea.credit,0) ELSE 0 END) AS NetAmount,
            SUM(ISNULL(jea.debit,0)) AS LineDebitAmount,
            SUM(ISNULL(jea.credit,0)) AS LineCreditAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineDebitAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineCreditAmount,
            si.total AS DocumentTotal,
            'sales_invoice' AS SourceTable,
            si.id AS SourceDocumentId,
            je.id AS JournalEntryId,
            MIN(jea.id) AS AccountingEntryId,
            NULL AS ReconciliationStatus,
            je.document_date AS SortDate,
            je.posting_date AS SortPostingDate,
            je.journal_no AS SortVoucherNumber,
            si.id AS SortDocumentId
        FROM sales_invoice si
        INNER JOIN journal_entry je ON si.journal_id = je.id
        INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
        LEFT JOIN chart_accounts ca ON jea.gl_account_id = ca.id
        INNER JOIN businesspartners bp ON si.customer_id = bp.id
        LEFT JOIN #CustomerVendorAccounts cva ON jea.gl_account_id = cva.AccountId
        WHERE je.is_active = 1
        GROUP BY
            je.document_date, je.posting_date, je.due_date, je.journal_no,
            bp.id, bp.code, bp.name, ca.account_no, ca.account_name, ca.id,
            si.invoice_no, CAST(je.remarks AS NVARCHAR(MAX)),
            si.total, si.id, je.id

        UNION ALL

        -- Sales Advance Payment (SAP) - Fixed to prevent double counting while keeping account
SELECT
    je.document_date AS DocumentDate,
    je.posting_date AS PostingDate,
    je.due_date AS DueDate,
    je.journal_no AS VoucherNumber,
    'Sales Advance Payment' AS VoucherType,
    'SAP' AS TransactionCode,
    'Sales Advance Payment' AS TransactionName,
    bp.id AS PartnerId,
    bp.code AS PartnerCode,
    bp.name AS PartnerName,
    -- Keep the account from customer
    ISNULL(ca_customer.account_no, '') AS AccountCode,
    ISNULL(ca_customer.account_name, '') AS AccountName,
    ISNULL(ca_customer.id, 0) AS AccountId,
    NULL AS OtherAccountId,
    CAST(sap.invoice_no AS NVARCHAR(50)) AS ReferenceNumber,
    CAST(COALESCE(MAX(CAST(je.remarks AS NVARCHAR(MAX))), 'Sales Advance Payment') AS NVARCHAR(MAX)) AS Narration,
    -- Use sap.total directly, not sum of bas_amount
    sap.total AS DebitAmount,
    0 AS CreditAmount,
    sap.total AS NetAmount,
    sap.total AS LineDebitAmount,
    CAST(0 AS DECIMAL(18,3)) AS LineCreditAmount,
    CAST(0 AS DECIMAL(18,3)) AS OtherLineDebitAmount,
    CAST(0 AS DECIMAL(18,3)) AS OtherLineCreditAmount,
    sap.total AS DocumentTotal,
    'sales_adv_pay' AS SourceTable,
    sap.id AS SourceDocumentId,
    je.id AS JournalEntryId,
    NULL AS AccountingEntryId,
    NULL AS ReconciliationStatus,
    je.document_date AS SortDate,
    je.posting_date AS SortPostingDate,
    je.journal_no AS SortVoucherNumber,
    sap.id AS SortDocumentId
FROM sales_adv_pay sap
INNER JOIN journal_entry je ON sap.journal_id = je.id
INNER JOIN businesspartners bp ON sap.customer_id = bp.id
LEFT JOIN chart_accounts ca_customer ON ca_customer.id = bp.accounts_receivable_id
WHERE je.is_active = 1
    AND sap.is_active = 1
    AND sap.total > 0
GROUP BY
    je.document_date, 
    je.posting_date, 
    je.due_date, 
    je.journal_no,
    bp.id, 
    bp.code, 
    bp.name, 
    sap.invoice_no, 
    sap.total, 
    sap.id, 
    je.id,
    ca_customer.account_no,
    ca_customer.account_name,
    ca_customer.id

	UNION ALL

        -- Sales Credit Memo (SCM) - Fixed with proper Account ID
SELECT
    je.document_date AS DocumentDate,
    je.posting_date AS PostingDate,
    je.due_date AS DueDate,
    je.journal_no AS VoucherNumber,
    'Sales Credit Memo' AS VoucherType,
    'SCM' AS TransactionCode,
    'Sales Credit Memo' AS TransactionName,
    bp.id AS PartnerId,
    bp.code AS PartnerCode,
    bp.name AS PartnerName,
    -- Get the account from the customer account
    ISNULL(ca_customer.account_no, '') AS AccountCode,
    ISNULL(ca_customer.account_name, '') AS AccountName,
    ISNULL(ca_customer.id, 0) AS AccountId,
    NULL AS OtherAccountId,
    CAST(scm.credit_no AS NVARCHAR(50)) AS ReferenceNumber,
    CAST(je.remarks AS NVARCHAR(MAX)) AS Narration,
    SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0) ELSE 0 END) AS DebitAmount,
SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.credit,0) ELSE 0 END) AS CreditAmount,
SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0) - ISNULL(jea.credit,0) ELSE 0 END) AS NetAmount,
    SUM(ISNULL(jea.debit,0)) AS LineDebitAmount,
    SUM(ISNULL(jea.credit,0)) AS LineCreditAmount,
    CAST(0 AS DECIMAL(18,3)) AS OtherLineDebitAmount,
    CAST(0 AS DECIMAL(18,3)) AS OtherLineCreditAmount,
    scm.total AS DocumentTotal,
    'sales_creditmemo' AS SourceTable,
    scm.id AS SourceDocumentId,
    je.id AS JournalEntryId,
    MIN(jea.id) AS AccountingEntryId,
    NULL AS ReconciliationStatus,
    je.document_date AS SortDate,
    je.posting_date AS SortPostingDate,
    je.journal_no AS SortVoucherNumber,
    scm.id AS SortDocumentId
FROM sales_creditmemo scm
INNER JOIN journal_entry je ON scm.journal_id = je.id
INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
LEFT JOIN chart_accounts ca ON jea.gl_account_id = ca.id
INNER JOIN businesspartners bp ON scm.customer_id = bp.id
LEFT JOIN chart_accounts ca_customer ON ca_customer.id = bp.accounts_receivable_id
LEFT JOIN #CustomerVendorAccounts cva ON jea.gl_account_id = cva.AccountId
WHERE je.is_active = 1
GROUP BY
    je.document_date, je.posting_date, je.due_date, je.journal_no,
    bp.id, bp.code, bp.name, 
    ca_customer.account_no, ca_customer.account_name, ca_customer.id,
    scm.credit_no, CAST(je.remarks AS NVARCHAR(MAX)),
    scm.total, scm.id, je.id

        UNION ALL

        -- Purchase Invoice (PI)
        SELECT
            je.document_date AS DocumentDate,
            je.posting_date AS PostingDate,
            je.due_date AS DueDate,
            je.journal_no AS VoucherNumber,
            'Purchase Invoice' AS VoucherType,
            'PI' AS TransactionCode,
            'Purchase Invoice' AS TransactionName,
            bp.id AS PartnerId,
            bp.code AS PartnerCode,
            bp.name AS PartnerName,
            ca.account_no AS AccountCode,
            ca.account_name AS AccountName,
            ca.id AS AccountId,
            NULL AS OtherAccountId,
            CAST(pi.invoice_no AS NVARCHAR(50)) AS ReferenceNumber,
            CAST(je.remarks AS NVARCHAR(MAX)) AS Narration,
            SUM(CASE WHEN cva.AccountId IS NOT NULL OR ca.id IS NULL THEN ISNULL(jea.debit,0)  ELSE 0 END) AS DebitAmount,
SUM(CASE WHEN cva.AccountId IS NOT NULL OR ca.id IS NULL THEN ISNULL(jea.credit,0) ELSE 0 END) AS CreditAmount,
SUM(CASE WHEN cva.AccountId IS NOT NULL OR ca.id IS NULL THEN ISNULL(jea.debit,0) - ISNULL(jea.credit,0) ELSE 0 END) AS NetAmount,
            SUM(ISNULL(jea.debit,0)) AS LineDebitAmount,
            SUM(ISNULL(jea.credit,0)) AS LineCreditAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineDebitAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineCreditAmount,
            pi.total AS DocumentTotal,
            'purchase_invoice' AS SourceTable,
            pi.id AS SourceDocumentId,
            je.id AS JournalEntryId,
            MIN(jea.id) AS AccountingEntryId,
            NULL AS ReconciliationStatus,
            je.document_date AS SortDate,
            je.posting_date AS SortPostingDate,
            je.journal_no AS SortVoucherNumber,
            pi.id AS SortDocumentId
        FROM purchase_invoice pi
        INNER JOIN journal_entry je ON pi.journal_id = je.id
        INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
        LEFT JOIN chart_accounts ca ON jea.gl_account_id = ca.id
        INNER JOIN businesspartners bp ON pi.vendor_id = bp.id
        LEFT JOIN #CustomerVendorAccounts cva ON jea.gl_account_id = cva.AccountId
        WHERE je.is_active = 1
        GROUP BY
            je.document_date, je.posting_date, je.due_date, je.journal_no,
            bp.id, bp.code, bp.name, ca.account_no, ca.account_name, ca.id,
            pi.invoice_no, CAST(je.remarks AS NVARCHAR(MAX)),
            pi.total, pi.id, je.id

        UNION ALL

        -- Purchase Credit Memo (PCM)
        SELECT
            je.document_date AS DocumentDate,
            je.posting_date AS PostingDate,
            je.due_date AS DueDate,
            je.journal_no AS VoucherNumber,
            'Purchase Credit Memo' AS VoucherType,
            'PCM' AS TransactionCode,
            'Purchase Credit Memo' AS TransactionName,
            bp.id AS PartnerId,
            bp.code AS PartnerCode,
            bp.name AS PartnerName,
            ca.account_no AS AccountCode,
            ca.account_name AS AccountName,
            ca.id AS AccountId,
            NULL AS OtherAccountId,
            CAST(pcm.credit_no AS NVARCHAR(50)) AS ReferenceNumber,
            CAST(je.remarks AS NVARCHAR(MAX)) AS Narration,
           SUM(CASE WHEN cva.AccountId IS NOT NULL OR ca.id IS NULL THEN ISNULL(jea.debit,0)  ELSE 0 END) AS DebitAmount,
SUM(CASE WHEN cva.AccountId IS NOT NULL OR ca.id IS NULL THEN ISNULL(jea.credit,0) ELSE 0 END) AS CreditAmount,
SUM(CASE WHEN cva.AccountId IS NOT NULL OR ca.id IS NULL THEN ISNULL(jea.debit,0) - ISNULL(jea.credit,0) ELSE 0 END) AS NetAmount,
            SUM(ISNULL(jea.debit,0)) AS LineDebitAmount,
            SUM(ISNULL(jea.credit,0)) AS LineCreditAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineDebitAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineCreditAmount,
            pcm.total AS DocumentTotal,
            'purchase_creditmemo' AS SourceTable,
            pcm.id AS SourceDocumentId,
            je.id AS JournalEntryId,
            MIN(jea.id) AS AccountingEntryId,
            NULL AS ReconciliationStatus,
            je.document_date AS SortDate,
            je.posting_date AS SortPostingDate,
            je.journal_no AS SortVoucherNumber,
            pcm.id AS SortDocumentId
        FROM purchase_creditmemo pcm
        INNER JOIN journal_entry je ON pcm.journal_id = je.id
        INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
        LEFT JOIN chart_accounts ca ON jea.gl_account_id = ca.id
        INNER JOIN businesspartners bp ON pcm.vendor_id = bp.id
        LEFT JOIN #CustomerVendorAccounts cva ON jea.gl_account_id = cva.AccountId
        WHERE je.is_active = 1
        GROUP BY
            je.document_date, je.posting_date, je.due_date, je.journal_no,
            bp.id, bp.code, bp.name, ca.account_no, ca.account_name, ca.id,
            pcm.credit_no, CAST(je.remarks AS NVARCHAR(MAX)),
            pcm.total, pcm.id, je.id

        UNION ALL

        -- Incoming Payments (IP) - Fixed with proper Account ID
SELECT
    je.document_date AS DocumentDate,
    je.posting_date AS PostingDate,
    je.due_date AS DueDate,
    je.journal_no AS VoucherNumber,
    'Incoming Payment' AS VoucherType,
    'IP' AS TransactionCode,
    'Incoming Payment' AS TransactionName,
    bp.id AS PartnerId,
    bp.code AS PartnerCode,
    bp.name AS PartnerName,
    -- Get the account from the customer account
    ISNULL(ca_customer.account_no, '') AS AccountCode,
    ISNULL(ca_customer.account_name, '') AS AccountName,
    ISNULL(ca_customer.id, 0) AS AccountId,
    MAX(CASE WHEN jea.gl_account_id <> ISNULL(bp.accounts_receivable_id, -1) THEN jea.gl_account_id END) AS OtherAccountId,
    CAST(ip.incoming_no AS NVARCHAR(50)) AS ReferenceNumber,
    CAST(COALESCE(ip.remarks, je.remarks, ip.journal_remarks) AS NVARCHAR(MAX)) AS Narration,
    SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0) ELSE 0 END) AS DebitAmount,
SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.credit,0) ELSE 0 END) AS CreditAmount,
SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0) - ISNULL(jea.credit,0) ELSE 0 END) AS NetAmount,
    SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0) ELSE 0 END) AS LineDebitAmount,
    SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.credit,0) ELSE 0 END) AS LineCreditAmount,
    SUM(CASE WHEN jea.gl_account_id <> ISNULL(bp.accounts_receivable_id,-1) THEN ISNULL(jea.debit,0) ELSE 0 END) AS OtherLineDebitAmount,
    SUM(CASE WHEN jea.gl_account_id <> ISNULL(bp.accounts_receivable_id,-1) THEN ISNULL(jea.credit,0) ELSE 0 END) AS OtherLineCreditAmount,
    ip.total_amount AS DocumentTotal,
    'incoming_payments' AS SourceTable,
    ip.id AS SourceDocumentId,
    je.id AS JournalEntryId,
    MIN(jea.id) AS AccountingEntryId,
    NULL AS ReconciliationStatus,
    je.document_date AS SortDate,
    je.posting_date AS SortPostingDate,
    je.journal_no AS SortVoucherNumber,
    ip.id AS SortDocumentId
FROM incoming_payments ip
INNER JOIN journal_entry je ON ip.transaction_no = je.id
INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
LEFT JOIN chart_accounts ca ON jea.gl_account_id = ca.id
INNER JOIN businesspartners bp ON ip.vendor_id = bp.id
LEFT JOIN chart_accounts ca_customer ON ca_customer.id = bp.accounts_receivable_id
LEFT JOIN #CustomerVendorAccounts cva ON jea.gl_account_id = cva.AccountId
WHERE je.is_active = 1
GROUP BY
    je.document_date, je.posting_date, je.due_date, je.journal_no,
    bp.id, bp.code, bp.name, 
    ca_customer.account_no, ca_customer.account_name, ca_customer.id,
    ip.incoming_no, CAST(COALESCE(ip.remarks, je.remarks, ip.journal_remarks) AS NVARCHAR(MAX)),
    ip.total_amount, ip.id, je.id

        UNION ALL

        -- Outgoing Payments (OP) - Fixed with proper Account ID
SELECT
    je.document_date AS DocumentDate,
    je.posting_date AS PostingDate,
    je.due_date AS DueDate,
    je.journal_no AS VoucherNumber,
    'Outgoing Payment' AS VoucherType,
    'OP' AS TransactionCode,
    'Outgoing Payment' AS TransactionName,
    bp.id AS PartnerId,
    bp.code AS PartnerCode,
    bp.name AS PartnerName,
    -- Get the account from the customer account
    ISNULL(ca_customer.account_no, '') AS AccountCode,
    ISNULL(ca_customer.account_name, '') AS AccountName,
    ISNULL(ca_customer.id, 0) AS AccountId,
    MAX(CASE WHEN jea.gl_account_id <> ISNULL(bp.accounts_receivable_id, -1) THEN jea.gl_account_id END) AS OtherAccountId,
    CAST(op.outgoing_no AS NVARCHAR(50)) AS ReferenceNumber,
    CAST(COALESCE(op.remarks, je.remarks, op.journal_remarks) AS NVARCHAR(MAX)) AS Narration,
    SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0) ELSE 0 END) AS DebitAmount,
SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.credit,0) ELSE 0 END) AS CreditAmount,
SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0) - ISNULL(jea.credit,0) ELSE 0 END) AS NetAmount,
    SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0) ELSE 0 END) AS LineDebitAmount,
    SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.credit,0) ELSE 0 END) AS LineCreditAmount,
    SUM(CASE WHEN jea.gl_account_id <> ISNULL(bp.accounts_receivable_id,-1) THEN ISNULL(jea.debit,0) ELSE 0 END) AS OtherLineDebitAmount,
    SUM(CASE WHEN jea.gl_account_id <> ISNULL(bp.accounts_receivable_id,-1) THEN ISNULL(jea.credit,0) ELSE 0 END) AS OtherLineCreditAmount,
    op.total_amount AS DocumentTotal,
    'outgoing_payments' AS SourceTable,
    op.id AS SourceDocumentId,
    je.id AS JournalEntryId,
    MIN(jea.id) AS AccountingEntryId,
    NULL AS ReconciliationStatus,
    je.document_date AS SortDate,
    je.posting_date AS SortPostingDate,
    je.journal_no AS SortVoucherNumber,
    op.id AS SortDocumentId
FROM outgoing_payments op
INNER JOIN journal_entry je ON op.transaction_no = je.id
INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
LEFT JOIN chart_accounts ca ON jea.gl_account_id = ca.id
INNER JOIN businesspartners bp ON op.vendor_id = bp.id
LEFT JOIN chart_accounts ca_customer ON ca_customer.id = bp.accounts_receivable_id
LEFT JOIN #CustomerVendorAccounts cva ON jea.gl_account_id = cva.AccountId
WHERE je.is_active = 1
GROUP BY
    je.document_date, je.posting_date, je.due_date, je.journal_no,
    bp.id, bp.code, bp.name,
    ca_customer.account_no, ca_customer.account_name, ca_customer.id,
    op.outgoing_no, CAST(COALESCE(op.remarks, je.remarks, op.journal_remarks) AS NVARCHAR(MAX)),
    op.total_amount, op.id, je.id

        UNION ALL

        -- Journal Entry (JE)
        SELECT
            je.document_date AS DocumentDate,
            je.posting_date AS PostingDate,
            je.due_date AS DueDate,
            je.journal_no AS VoucherNumber,
            'Journal Entry' AS VoucherType,
            'JE' AS TransactionCode,
            'Journal Entry' AS TransactionName,
            bp.id AS PartnerId,
            bp.code AS PartnerCode,
            bp.name AS PartnerName,
            ca.account_no AS AccountCode,
            ca.account_name AS AccountName,
            ca.id AS AccountId,
            NULL AS OtherAccountId,
            CAST(je.journal_no AS NVARCHAR(50)) AS ReferenceNumber,
            CAST(je.remarks AS NVARCHAR(MAX)) AS Narration,
            SUM(ISNULL(jea.debit, 0)) AS DebitAmount,
            SUM(ISNULL(jea.credit, 0)) AS CreditAmount,
            SUM(ISNULL(jea.debit, 0) - ISNULL(jea.credit, 0)) AS NetAmount,
            SUM(ISNULL(jea.debit,0)) AS LineDebitAmount,
            SUM(ISNULL(jea.credit,0)) AS LineCreditAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineDebitAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineCreditAmount,
            NULL AS DocumentTotal,
            'journal_entry' AS SourceTable,
            je.id AS SourceDocumentId,
            je.id AS JournalEntryId,
            MIN(jea.id) AS AccountingEntryId,
            NULL AS ReconciliationStatus,
            je.document_date AS SortDate,
            je.posting_date AS SortPostingDate,
            je.journal_no AS SortVoucherNumber,
            je.id AS SortDocumentId
        FROM journal_entry je
        INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
        LEFT JOIN chart_accounts ca ON jea.gl_account_id = ca.id
        INNER JOIN businesspartners bp ON jea.gl_account_id = bp.id
        WHERE 
            je.origin = 'JE'
            AND jea.remarks IS NOT NULL
            AND (
                UPPER(CONVERT(NVARCHAR(MAX), jea.remarks)) LIKE '%CUSTOMER%' 
                OR UPPER(CONVERT(NVARCHAR(MAX), jea.remarks)) LIKE '%VENDOR%' 
                OR UPPER(CONVERT(NVARCHAR(MAX), jea.remarks)) LIKE '%SUPPLIER%'
            )
        GROUP BY
            je.document_date, je.posting_date, je.due_date, je.journal_no,
            ca.account_no, ca.account_name, ca.id,
            CAST(je.remarks AS NVARCHAR(MAX)), je.id,
            bp.id, bp.code, bp.name

        UNION ALL

        -- Contra Entry (CE)
        SELECT
            c.document_date AS DocumentDate,
            c.posting_date AS PostingDate,
            c.due_date AS DueDate,
            c.contra_no AS VoucherNumber,
            'Contra Entry' AS VoucherType,
            'CE' AS TransactionCode,
            'Contra Entry' AS TransactionName,
            NULL AS PartnerId,
            NULL AS PartnerCode,
            NULL AS PartnerName,
            ca.account_no AS AccountCode,
            ca.account_name AS AccountName,
            ca.id AS AccountId,
            NULL AS OtherAccountId,
            CAST(c.contra_no AS NVARCHAR(50)) AS ReferenceNumber,
            CAST(c.remarks AS NVARCHAR(MAX)) AS Narration,
            SUM(CASE WHEN cva.AccountId IS NOT NULL THEN ISNULL(cacc.debit,0)  ELSE 0 END) AS DebitAmount,
            SUM(CASE WHEN cva.AccountId IS NOT NULL THEN ISNULL(cacc.credit,0) ELSE 0 END) AS CreditAmount,
            SUM(CASE WHEN cva.AccountId IS NOT NULL THEN ISNULL(cacc.debit,0) - ISNULL(cacc.credit,0) ELSE 0 END) AS NetAmount,
            SUM(ISNULL(cacc.debit,0)) AS LineDebitAmount,
            SUM(ISNULL(cacc.credit,0)) AS LineCreditAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineDebitAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineCreditAmount,
            NULL AS DocumentTotal,
            'contra' AS SourceTable,
            c.id AS SourceDocumentId,
            c.id AS JournalEntryId,
            MIN(cacc.id) AS AccountingEntryId,
            NULL AS ReconciliationStatus,
            c.document_date AS SortDate,
            c.posting_date AS SortPostingDate,
            c.contra_no AS SortVoucherNumber,
            c.id AS SortDocumentId
        FROM contra c
        INNER JOIN contra_accounting cacc ON c.id = cacc.contra_id
        INNER JOIN chart_accounts ca ON cacc.gl_account_id = ca.id
        LEFT JOIN #CustomerVendorAccounts cva ON cacc.gl_account_id = cva.AccountId
        WHERE c.is_active = 1
        GROUP BY
            c.document_date, c.posting_date, c.due_date, c.contra_no,
            ca.account_no, ca.account_name, ca.id,
            CAST(c.remarks AS NVARCHAR(MAX)), c.id

        UNION ALL

        -- Business Partner Opening Balance (BOB)
        SELECT
            bo.document_date AS DocumentDate,
            bo.posting_date AS PostingDate,
            boi.due_date AS DueDate,
            je.journal_no AS VoucherNumber,
            'BP Opening Balance' AS VoucherType,
            'BOB' AS TransactionCode,
            'BP Opening Balance' AS TransactionName,
            boi.bp_id AS PartnerId,
            boi.bp_code AS PartnerCode,
            boi.bp_name AS PartnerName,
            bo.opening_balance_account_no AS AccountCode,
            bo.opening_balance_account_name AS AccountName,
            bo.opening_balance_account_id AS AccountId,
            NULL AS OtherAccountId,
            CAST(boi.invoice_no AS NVARCHAR(50)) AS ReferenceNumber,
            CAST(ISNULL(boi.remarks, bo.remarks) AS NVARCHAR(MAX)) AS Narration,
            CASE WHEN boi.opening_balance > 0 THEN boi.opening_balance ELSE 0 END AS DebitAmount,
            CASE WHEN boi.opening_balance < 0 THEN ABS(boi.opening_balance) ELSE 0 END AS CreditAmount,
            boi.opening_balance AS NetAmount,
            CASE WHEN boi.opening_balance > 0 THEN boi.opening_balance ELSE 0 END AS LineDebitAmount,
            CASE WHEN boi.opening_balance < 0 THEN ABS(boi.opening_balance) ELSE 0 END AS LineCreditAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineDebitAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineCreditAmount,
            boi.opening_balance AS DocumentTotal,
            'bp_opening' AS SourceTable,
            boi.id AS SourceDocumentId,
            bo.journal_id AS JournalEntryId,
            NULL AS AccountingEntryId,
            NULL AS ReconciliationStatus,
            bo.document_date AS SortDate,
            bo.posting_date AS SortPostingDate,
            je.journal_no AS SortVoucherNumber,
            boi.id AS SortDocumentId
        FROM bp_opening_items boi
        INNER JOIN bp_opening bo ON boi.bp_opening_id = bo.id
        LEFT JOIN journal_entry je ON bo.journal_id = je.id
        WHERE bo.is_active = 1
    ) AS nt_src;

    -- =====================================================================
    -- 4. Get BP Opening Balance ANCHOR (STRICTLY BEFORE FromDate)
    --    FIX: changed <= to <  so the anchor never sits ON the FromDate
    --    itself. Otherwise, when FromDate advances onto the anchor's own
    --    date, the anchor keeps being re-selected and the balance appears
    --    "frozen" instead of moving forward with new transactions.
    -- =====================================================================

    IF @ViewMode = 'Partner'
	BEGIN
		WITH BPOpeningBalances AS (
        SELECT
            bod.bp_id AS PartnerId,
            bod.opening_balance AS OpeningBalance,
            CASE @DateType
                WHEN 'Document Date' THEN bo.document_date
                WHEN 'Posting Date' THEN bo.posting_date
                WHEN 'Due Date' THEN bod.due_date
                ELSE bo.document_date
            END AS AnchorDate,
            ROW_NUMBER() OVER (
                PARTITION BY bod.bp_id
                ORDER BY
                    CASE @DateType
                        WHEN 'Document Date' THEN bo.document_date
                        WHEN 'Posting Date' THEN bo.posting_date
                        WHEN 'Due Date' THEN bod.due_date
                        ELSE bo.document_date
                    END DESC
            ) AS rn
        FROM bp_opening_items bod
        INNER JOIN bp_opening bo ON bod.bp_opening_id = bo.id
        WHERE bo.is_active = 1
            AND (
                (@DateType = 'Document Date' AND bo.document_date < @FromDate)
                OR (@DateType = 'Posting Date' AND bo.posting_date < @FromDate)
                OR (@DateType = 'Due Date' AND bod.due_date < @FromDate)
            )
    ),


     -- =====================================================================
    -- 5. Most recent BP Opening Balance (anchor) per partner
    -- =====================================================================

    LatestBPOpeningBalances AS (
        SELECT PartnerId, OpeningBalance, AnchorDate
        FROM BPOpeningBalances
        WHERE rn = 1
    ),

   -- =====================================================================
    -- 6. Unified per-partner ledger: anchor opening balance + every
    --    qualifying transaction, so we can compute ONE continuous running
    --    balance instead of an anchor+gap split (which was silently
    --    resolving to 0 and freezing the opening balance).
    -- =====================================================================

    UnifiedPartnerLedger AS (
        -- the BP Opening anchor itself, as a synthetic "day zero" entry
        SELECT
            lob.PartnerId,
            lob.AnchorDate AS EventDate,
            lob.OpeningBalance AS NetAmount,
            0 AS SortPriority          -- anchor sorts before same-day txns
        FROM LatestBPOpeningBalances lob

        UNION ALL

        -- every transaction that would ever affect this partner's balance,
        -- same filters as FilteredTransactions, but with NO date-range cap
        SELECT
            nt.PartnerId,
            CASE @DateType
                WHEN 'Document Date' THEN nt.DocumentDate
                WHEN 'Posting Date'  THEN nt.PostingDate
                WHEN 'Due Date'      THEN nt.DueDate
                ELSE nt.DocumentDate
            END AS EventDate,
            nt.NetAmount,
            1 AS SortPriority
        FROM #NormalizedTransactions nt
        WHERE nt.PartnerId IS NOT NULL
            AND nt.SourceTable <> 'bp_opening'
            AND (@BusinessPartnerCode IS NULL OR nt.PartnerCode = @BusinessPartnerCode)
            AND (@BusinessPartnerName IS NULL OR nt.PartnerName LIKE '%' + @BusinessPartnerName + '%')
            AND (NOT EXISTS (SELECT 1 FROM @PartnerIds) OR nt.PartnerId IN (SELECT Id FROM @PartnerIds))
            AND (@AccountCode IS NULL OR EXISTS (SELECT 1 FROM @AccountIds) OR nt.AccountCode = @AccountCode)
            AND (@AccountName IS NULL OR EXISTS (SELECT 1 FROM @AccountIds) OR nt.AccountName LIKE '%' + @AccountName + '%')
            AND (NOT EXISTS (SELECT 1 FROM @AccountIds) OR nt.AccountId IN (SELECT Id FROM @AccountIds) OR nt.OtherAccountId IN (SELECT Id FROM @AccountIds))
            AND (@TransactionCode IS NULL OR nt.TransactionCode = @TransactionCode)
            AND (@TransactionName IS NULL OR nt.TransactionName LIKE '%' + @TransactionName + '%')
            AND (NOT EXISTS (SELECT 1 FROM @TransactionCodeList) OR nt.TransactionCode IN (SELECT Code FROM @TransactionCodeList))
            AND (@VoucherType IS NULL OR nt.VoucherType = @VoucherType)
    ),

    -- Collapse same partner+date+priority rows into ONE row first, so the
    -- running-sum window function never has to break a tie between rows
    -- that share an EventDate (e.g. an invoice's multiple GL lines, where
    -- only one line carries the real NetAmount and the rest are 0). Ties
    -- there previously let the engine pick a row with a partial running
    -- total, freezing the opening balance.
    UnifiedPartnerLedgerAgg AS (
        SELECT PartnerId, EventDate, SortPriority, SUM(NetAmount) AS NetAmount
        FROM UnifiedPartnerLedger
        GROUP BY PartnerId, EventDate, SortPriority
    ),

    -- running total across the WHOLE history per partner (anchor included)
    UnifiedRunningBalance AS (
        SELECT
            PartnerId,
            EventDate,
            SortPriority,
            SUM(NetAmount) OVER (
                PARTITION BY PartnerId
                ORDER BY EventDate, SortPriority
                ROWS UNBOUNDED PRECEDING
            ) AS RunningTotal
        FROM UnifiedPartnerLedgerAgg
    ),

    -- =====================================================================
    -- 7. Opening Balance = running total of the LAST event strictly
    --    before @FromDate. This is literally "yesterday's closing balance",
    --    which is what advances correctly as FromDate moves forward.
    -- =====================================================================

    OpeningBalances AS (
        SELECT PartnerId, RunningTotal AS OpeningBalance
        FROM (
            SELECT
                PartnerId,
                RunningTotal,
                ROW_NUMBER() OVER (PARTITION BY PartnerId ORDER BY EventDate DESC, SortPriority DESC) AS rn
            FROM UnifiedRunningBalance
            WHERE EventDate < @FromDate
        ) x
        WHERE rn = 1
    ),

    -- =====================================================================
    -- 8. Filter Transactions (for the date range)
    -- =====================================================================

    FilteredTransactions AS (
    SELECT *
    FROM #NormalizedTransactions
    WHERE 1 = 1
            AND (DebitAmount <> 0 OR CreditAmount <> 0 OR ReconciliationStatus IS NOT NULL)
            AND PartnerId IS NOT NULL
            AND (
                (@DateType = 'Document Date' AND DocumentDate BETWEEN @FromDate AND @ToDate)
                OR (@DateType = 'Posting Date' AND PostingDate BETWEEN @FromDate AND @ToDate)
                OR (@DateType = 'Due Date' AND DueDate BETWEEN @FromDate AND @ToDate)
            )
            AND (@BusinessPartnerCode IS NULL OR PartnerCode = @BusinessPartnerCode)
            AND (@BusinessPartnerName IS NULL OR EXISTS (SELECT 1 FROM @PartnerIds) OR PartnerName LIKE '%' + @BusinessPartnerName + '%')
            AND (NOT EXISTS (SELECT 1 FROM @PartnerIds) OR PartnerId IN (SELECT Id FROM @PartnerIds))
            AND (@AccountCode IS NULL OR EXISTS (SELECT 1 FROM @AccountIds) OR AccountCode = @AccountCode)
            AND (@AccountName IS NULL OR EXISTS (SELECT 1 FROM @AccountIds) OR AccountName LIKE '%' + @AccountName + '%')
            AND (NOT EXISTS (SELECT 1 FROM @AccountIds) OR AccountId IN (SELECT Id FROM @AccountIds) OR OtherAccountId IN (SELECT Id FROM @AccountIds))
            AND (@TransactionCode IS NULL OR TransactionCode = @TransactionCode)
            AND (@TransactionName IS NULL OR TransactionName LIKE '%' + @TransactionName + '%')
            AND (
                NOT EXISTS (SELECT 1 FROM @TransactionCodeList) 
                OR TransactionCode IN (SELECT Code FROM @TransactionCodeList)
            )
            AND (@VoucherType IS NULL OR VoucherType = @VoucherType)
    ),

    -- =====================================================================
    -- 9. Add Opening Balance to Transactions
    -- =====================================================================

    TransactionsWithOpeningBalance AS (
        SELECT 
            ft.*,
            ISNULL(ob.OpeningBalance, 0) AS OpeningBalance
        FROM FilteredTransactions ft
        LEFT JOIN OpeningBalances ob ON ft.PartnerId = ob.PartnerId
    ),

    -- =====================================================================
    -- 10. Calculate Running Balance
    -- =====================================================================

    TransactionsWithRunningBalance AS (
        SELECT
            *,
            OpeningBalance +
            SUM(ISNULL(NetAmount, 0))
            OVER (
                PARTITION BY PartnerId
                ORDER BY
                    SortDate,
                    SortPostingDate,
                    SortVoucherNumber,
                    SortDocumentId
                ROWS UNBOUNDED PRECEDING
            ) AS RunningBalance
        FROM TransactionsWithOpeningBalance
    )

    -- =====================================================================
    -- 11. Final Output
    -- =====================================================================

    SELECT
        DocumentDate,
        PostingDate,
        DueDate,
        VoucherNumber,
        VoucherType,
        TransactionCode,
        TransactionName,
        PartnerId,
        PartnerCode,
        PartnerName,
        AccountCode,
        AccountName,
        ReferenceNumber,
        Narration,
        ISNULL(DebitAmount, 0) AS DebitAmount,
        ISNULL(CreditAmount, 0) AS CreditAmount,
        ISNULL(NetAmount, 0) AS NetAmount,
        DocumentTotal,
        ISNULL(OpeningBalance, 0) AS OpeningBalance,
        ISNULL(RunningBalance, 0) AS RunningBalance,
        SourceTable,
        SourceDocumentId,
        JournalEntryId,
        AccountingEntryId,
        ReconciliationStatus
    FROM TransactionsWithRunningBalance
    ORDER BY
        SortDate,
        SortPostingDate,
        SortVoucherNumber,
        SortDocumentId;
END  -- end IF @ViewMode = 'Partner'
ELSE
BEGIN
    ;WITH AccountLines AS (
        -- Every GL line posted directly to a selected account — the same
        -- source the working "G/L Account Ledger" popup uses (151 records).
        -- No PartnerId/AR-leg assumption anywhere in this branch.
        SELECT
            jea.gl_account_id AS AccountId,
            ca.account_no AS AccountCode,
            ca.account_name AS AccountName,
            COALESCE(oa.OffsetAccountCode, bpoa.BpOffsetCode) AS OffsetAccountCode,
            COALESCE(oa.OffsetAccountName, bpoa.BpOffsetName) AS OffsetAccountName,
            je.document_date AS DocumentDate,
            je.posting_date AS PostingDate,
            je.due_date AS DueDate,
            je.journal_no AS VoucherNumber,
            je.origin AS TransactionCode,
            CASE je.origin
                WHEN 'SI' THEN 'Sales Invoice'
                WHEN 'SAP' THEN 'Sales Advance Payment'
                WHEN 'SCM' THEN 'Sales Credit Memo'
                WHEN 'PI' THEN 'Purchase Invoice'
                WHEN 'PCM' THEN 'Purchase Credit Memo'
                WHEN 'IP' THEN 'Incoming Payment'
                WHEN 'OP' THEN 'Outgoing Payment'
                WHEN 'JE' THEN 'Journal Entry'
                ELSE je.origin
            END AS TransactionName,
            CASE je.origin WHEN 'SI' THEN 'Sales Invoice' WHEN 'SAP' THEN 'Sales Advance Payment'
                 WHEN 'SCM' THEN 'Sales Credit Memo' WHEN 'PI' THEN 'Purchase Invoice'
                 WHEN 'PCM' THEN 'Purchase Credit Memo' WHEN 'IP' THEN 'Incoming Payment'
                 WHEN 'OP' THEN 'Outgoing Payment' WHEN 'JE' THEN 'Journal Entry'
                 ELSE je.origin END AS VoucherType,
            NULL AS PartnerCode,
            NULL AS PartnerName,
            CAST(je.origin_no AS NVARCHAR(50)) AS ReferenceNumber,
            COALESCE(
                CASE WHEN je.origin = 'OP' THEN op_al.remarks END,
                CASE WHEN je.origin = 'IP' THEN ip_al.remarks END,
                je.remarks
            ) AS Narration,
            ISNULL(jea.debit,0) AS DebitAmount,
            ISNULL(jea.credit,0) AS CreditAmount,
            ISNULL(jea.debit,0) - ISNULL(jea.credit,0) AS NetAmount,
            'journal_entry' AS SourceTable,
            je.id AS SourceDocumentId,
            je.id AS JournalEntryId,
            je.document_date AS SortDate,
            je.posting_date AS SortPostingDate,
            je.journal_no AS SortVoucherNumber,
            jea.id AS SortDocumentId
        FROM journal_entry je
        INNER JOIN journal_entry_accounting jea ON jea.journal_id = je.id
        LEFT JOIN chart_accounts ca ON ca.id = jea.gl_account_id
        LEFT JOIN outgoing_payments op_al ON je.origin = 'OP' AND je.origin_no = op_al.id
        LEFT JOIN incoming_payments ip_al ON je.origin = 'IP' AND je.origin_no = ip_al.id
        OUTER APPLY (
            SELECT TOP 1
                ca2.account_no   AS OffsetAccountCode,
                ca2.account_name AS OffsetAccountName
            FROM journal_entry_accounting jea2
            LEFT JOIN chart_accounts ca2 ON ca2.id = jea2.gl_account_id
            WHERE jea2.journal_id = je.id
              AND jea2.gl_account_id <> jea.gl_account_id
            ORDER BY jea2.id
        ) oa
        OUTER APPLY (
            -- Fallback: IP/OP counter-party has no second GL line in
            -- journal_entry_accounting; the "offset" is the business
            -- partner's AR/AP control account instead.
            SELECT TOP 1 ca_bp.account_no AS BpOffsetCode, ca_bp.account_name AS BpOffsetName
            FROM incoming_payments ip_bp
            INNER JOIN businesspartners bp_bp ON bp_bp.id = ip_bp.vendor_id
            LEFT JOIN chart_accounts ca_bp ON ca_bp.id = bp_bp.accounts_receivable_id
            WHERE je.origin = 'IP' AND je.origin_no = ip_bp.id

            UNION ALL

            SELECT TOP 1 ca_bp2.account_no, ca_bp2.account_name
            FROM outgoing_payments op_bp
            INNER JOIN businesspartners bp_bp2 ON bp_bp2.id = op_bp.vendor_id
            LEFT JOIN chart_accounts ca_bp2 ON ca_bp2.id = bp_bp2.accounts_receivable_id
            WHERE je.origin = 'OP' AND je.origin_no = op_bp.id
        ) bpoa
        WHERE je.is_active = 1
          AND jea.gl_account_id IN (SELECT Id FROM @AccountIds)

        UNION ALL

        -- Contra Entries (bank/cash transfers) — excluded entirely from
        -- Partner mode by design, but a legitimate leg of an account ledger.
        SELECT
            cacc.gl_account_id AS AccountId,
            ca.account_no AS AccountCode,
            ca.account_name AS AccountName,
            oa2.OffsetAccountCode AS OffsetAccountCode,
            oa2.OffsetAccountName AS OffsetAccountName,
            c.document_date AS DocumentDate,
            c.posting_date AS PostingDate,
            c.due_date AS DueDate,
            c.contra_no AS VoucherNumber,
            'CE' AS TransactionCode,
            'Contra Entry' AS TransactionName,
            'Contra Entry' AS VoucherType,
            NULL AS PartnerCode,
            NULL AS PartnerName,
            CAST(c.contra_no AS NVARCHAR(50)) AS ReferenceNumber,
            c.remarks AS Narration,
            ISNULL(cacc.debit,0) AS DebitAmount,
            ISNULL(cacc.credit,0) AS CreditAmount,
            ISNULL(cacc.debit,0) - ISNULL(cacc.credit,0) AS NetAmount,
            'contra' AS SourceTable,
            c.id AS SourceDocumentId,
            c.id AS JournalEntryId,
            c.document_date AS SortDate,
            c.posting_date AS SortPostingDate,
            c.contra_no AS SortVoucherNumber,
            cacc.id AS SortDocumentId
        FROM contra c
        INNER JOIN contra_accounting cacc ON cacc.contra_id = c.id
        LEFT JOIN chart_accounts ca ON ca.id = cacc.gl_account_id
        OUTER APPLY (
            SELECT TOP 1
                ca3.account_no   AS OffsetAccountCode,
                ca3.account_name AS OffsetAccountName
            FROM contra_accounting cacc2
            LEFT JOIN chart_accounts ca3 ON ca3.id = cacc2.gl_account_id
            WHERE cacc2.contra_id = c.id
              AND cacc2.gl_account_id <> cacc.gl_account_id
            ORDER BY cacc2.id
        ) oa2
        WHERE c.is_active = 1
          AND cacc.gl_account_id IN (SELECT Id FROM @AccountIds)
    ),
    AccountLedgerFiltered AS (
        SELECT * FROM AccountLines al
        WHERE
            (
                (@DateType = 'Document Date' AND al.DocumentDate BETWEEN @FromDate AND @ToDate)
                OR (@DateType = 'Posting Date' AND al.PostingDate BETWEEN @FromDate AND @ToDate)
                OR (@DateType = 'Due Date' AND al.DueDate BETWEEN @FromDate AND @ToDate)
            )
            AND (@TransactionCode IS NULL OR al.TransactionCode = @TransactionCode)
            AND (@TransactionName IS NULL OR al.TransactionName LIKE '%' + @TransactionName + '%')
            AND (NOT EXISTS (SELECT 1 FROM @TransactionCodeList) OR al.TransactionCode IN (SELECT Code FROM @TransactionCodeList))
            AND (@VoucherType IS NULL OR al.VoucherType = @VoucherType)
    ),
    AccountRunningBalance AS (
        SELECT *,
            SUM(NetAmount) OVER (
                PARTITION BY AccountId
                ORDER BY SortDate, SortPostingDate, SortVoucherNumber, SortDocumentId
                ROWS UNBOUNDED PRECEDING
            ) AS RunningBalance
        FROM AccountLedgerFiltered
    )
    SELECT
        DocumentDate, PostingDate, DueDate, VoucherNumber, VoucherType,
        TransactionCode, TransactionName, PartnerCode, PartnerName,
        AccountId, AccountCode, AccountName,
        OffsetAccountCode, OffsetAccountName,
        ReferenceNumber, Narration,
        ISNULL(DebitAmount,0) AS DebitAmount,
        ISNULL(CreditAmount,0) AS CreditAmount,
        ISNULL(NetAmount,0) AS NetAmount,
        CAST(0 AS DECIMAL(18,3)) AS OpeningBalance,
        ISNULL(RunningBalance,0) AS RunningBalance,
        SourceTable, SourceDocumentId, JournalEntryId
    FROM AccountRunningBalance
    ORDER BY SortDate, SortPostingDate, SortVoucherNumber, SortDocumentId;
END  -- end IF @ViewMode = 'Account'
-- Clean up temp tables
DROP TABLE #CustomerVendorAccounts;
DROP TABLE #NormalizedTransactions;

END;


------new customer aging report stored procedure-----
USE [efs_live_db]
GO
/****** Object:  StoredProcedure [dbo].[getCustomerAging]    Script Date: 12-08-2026 11:32:25 AM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO

ALTER PROCEDURE [dbo].[getCustomerAging]
  @fdate DATE,
  @tdate DATE,
  @adate DATE,
  @customerCodes NVARCHAR(MAX),  -- Comma-separated list of codes
  @dateType NVARCHAR(50) = 'posting_date',
  @agingIntervals NVARCHAR(200) = '30,60,90,120',  -- NEW: comma-separated breakpoints, any count
  @intervalType NVARCHAR(10) = 'Days',  -- 'Days' or 'Months'
  @branchId INT = NULL,
  @salesEmpId INT = NULL
AS
BEGIN
  SET NOCOUNT ON;

  -- =====================================================================
  -- Date column per source table, based on @dateType
  -- (unchanged existing pattern, extended to the new source tables)
  -- =====================================================================
  DECLARE @dateColumn NVARCHAR(100);      -- sales_invoice (existing)
  SET @dateColumn =
    CASE @dateType
      WHEN 'Posting Date' THEN 'si.posting_date'
      WHEN 'Due Date' THEN 'si.due_date'
      WHEN 'Document Date' THEN 'si.invoice_date'
      ELSE 'si.posting_date'
    END;
  DECLARE @dateColumn2 NVARCHAR(100) = REPLACE(@dateColumn, 'si.', 'si2.');

  DECLARE @dateColumnSAP NVARCHAR(100);   -- sales_adv_pay
  SET @dateColumnSAP =
    CASE @dateType
      WHEN 'Posting Date' THEN 'sap.posting_date'
      WHEN 'Due Date' THEN 'sap.due_date'
      WHEN 'Document Date' THEN 'sap.invoice_date'
      ELSE 'sap.posting_date'
    END;
  DECLARE @dateColumnSAP2 NVARCHAR(100) = REPLACE(@dateColumnSAP, 'sap.', 'sap2.');

  DECLARE @dateColumnSCM NVARCHAR(100);   -- sales_creditmemo
  SET @dateColumnSCM =
    CASE @dateType
      WHEN 'Posting Date' THEN 'scm.posting_date'
      WHEN 'Due Date' THEN 'scm.due_date'
      WHEN 'Document Date' THEN 'scm.credit_date'
      ELSE 'scm.posting_date'
    END;
  DECLARE @dateColumnSCM2 NVARCHAR(100) = REPLACE(@dateColumnSCM, 'scm.', 'scm2.');

  DECLARE @dateColumnIP NVARCHAR(100);    -- incoming_payments
  SET @dateColumnIP =
    CASE @dateType
      WHEN 'Posting Date' THEN 'ip.posting_date'
      WHEN 'Due Date' THEN 'ip.due_date'
      WHEN 'Document Date' THEN 'ip.document_date'
      ELSE 'ip.posting_date'
    END;
  DECLARE @dateColumnIP2 NVARCHAR(100) = REPLACE(@dateColumnIP, 'ip.', 'ip2.');

  DECLARE @dateColumnIPBP NVARCHAR(100) = REPLACE(@dateColumnIP, 'ip.', 'ipbp.');  -- NEW: BP Opening payment date

  DECLARE @dateColumnJE NVARCHAR(100);    -- journal_entry (CUSTOMER-tagged)
  SET @dateColumnJE =
    CASE @dateType
      WHEN 'Posting Date' THEN 'je.posting_date'
      WHEN 'Due Date' THEN 'je.due_date'
      WHEN 'Document Date' THEN 'je.document_date'
      ELSE 'je.posting_date'
    END;
  DECLARE @dateColumnJE2 NVARCHAR(100) = REPLACE(@dateColumnJE, 'je.', 'je2.');

  DECLARE @sql NVARCHAR(MAX);

    -- =====================================================================
  -- NEW: If no BP is selected, treat it as "all customers".
  -- Every existing `c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, ','))`
  -- clause further down is untouched — it just now matches every customer id.
  -- =====================================================================
  IF @customerCodes IS NULL OR LTRIM(RTRIM(@customerCodes)) = ''
BEGIN
    SELECT @customerCodes = STRING_AGG(CAST(id AS NVARCHAR(MAX)), ',')   -- MAX, not 50
    FROM dbo.businesspartners
    WHERE is_active = 1
      AND partner_type = 'Customer'

    SET @customerCodes = ISNULL(@customerCodes, '')
END

  -- =====================================================================
  -- Aging CASE-block builder. Same DATEDIFF logic as the original,
  -- parameterized by: date column, the "open amount" expression, and
  -- the row type label. Used once per source table below.
  -- =====================================================================
 DECLARE @unit NVARCHAR(10) = CASE WHEN @intervalType = 'Days' THEN 'DAY' ELSE 'MONTH' END;

  -- =====================================================================
  -- NEW: Parse @agingIntervals into an ordered table of breakpoints,
  -- then build the aging CASE block dynamically for N breakpoints
  -- producing N+1 buckets (aging_1 .. aging_N, plus a final catch-all
  -- aging_(N+1) for "> last breakpoint").
  -- =====================================================================
  DECLARE @Boundaries TABLE (rn INT IDENTITY(1,1), breakpoint INT);

  ;WITH XmlBoundaries AS (
      SELECT CAST('<x>' + REPLACE(@agingIntervals, ',', '</x><x>') + '</x>' AS XML) AS xmlData
  )
  INSERT INTO @Boundaries (breakpoint)
  SELECT x.value('.', 'INT')
  FROM XmlBoundaries
  CROSS APPLY xmlData.nodes('/x') AS T(x);

  DECLARE @lastBreakpoint INT = (SELECT MAX(breakpoint) FROM @Boundaries);
  DECLARE @bucketCount INT = (SELECT COUNT(*) FROM @Boundaries) + 1;

  DECLARE @agingBlock NVARCHAR(MAX) =
    'DATEDIFF(' + @unit + ', {DATECOL}, @adate) AS DateDiff,
    CASE WHEN DATEDIFF(' + @unit + ', {DATECOL}, @adate) < 0
      THEN {AMT} ELSE 0 END AS future_rem_balance,
    ';

  DECLARE @prevBreakpoint INT = 0;
  DECLARE @curBreakpoint INT;
  DECLARE @curRn INT;

  DECLARE bucket_cursor CURSOR LOCAL FAST_FORWARD FOR
    SELECT rn, breakpoint FROM @Boundaries ORDER BY rn;

  OPEN bucket_cursor;
  FETCH NEXT FROM bucket_cursor INTO @curRn, @curBreakpoint;

  WHILE @@FETCH_STATUS = 0
  BEGIN
    SET @agingBlock += 
      'CASE WHEN DATEDIFF(' + @unit + ', {DATECOL}, @adate)
        BETWEEN ' + CAST(@prevBreakpoint + 1 AS NVARCHAR) + ' AND ' + CAST(@curBreakpoint AS NVARCHAR) + '
        THEN {AMT} ELSE 0 END AS aging_' + CAST(@curRn AS NVARCHAR) + ',
      ';
    SET @prevBreakpoint = @curBreakpoint;
    FETCH NEXT FROM bucket_cursor INTO @curRn, @curBreakpoint;
  END
  CLOSE bucket_cursor;
  DEALLOCATE bucket_cursor;

  SET @agingBlock +=
    'CASE WHEN DATEDIFF(' + @unit + ', {DATECOL}, @adate) > ' + CAST(@lastBreakpoint AS NVARCHAR) + '
      THEN {AMT} ELSE 0 END AS aging_' + CAST(@bucketCount AS NVARCHAR) + '
    ';

  DECLARE @agingBlockSI  NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumn),  '{AMT}', 'ISNULL(si.balance_amount, 0)');
  DECLARE @agingBlockSAP NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnSAP), '{AMT}', '-ISNULL(sap.balance_amount, 0)');
  DECLARE @agingBlockSCM NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnSCM), '{AMT}', '-ISNULL(scm.balance_amount, 0)');
  DECLARE @agingBlockIP NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnIP), '{AMT}', '-ISNULL(ip.open_balance, ip.total_amount)');
  DECLARE @agingBlockIPBP NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnIP), '{AMT}', '-ISNULL(ipi.total_payment, 0)');
  DECLARE @agingBlockJE  NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnJE),  '{AMT}', '(ISNULL(jea.debit,0) - ISNULL(jea.credit,0))');

  -- =====================================================================
  -- Main dynamic SQL: 3 recordsets, same as before, with additional
  -- UNION ALL branches added to recordset 1 (line items) and the
  -- opening-balance calc in recordset 2.
  -- =====================================================================
  SET @sql = CAST('
    -- =================================================================
    -- Recordset 1: Line items across all customer-facing document types
    -- =================================================================

    -- Sales Invoice (existing, unchanged)
    SELECT
        c.code AS customer_code,
        c.name AS customer_name,
        c.id AS businessPartnerID,
        si.id,
        si.invoice_no AS doc_no,
        si.invoice_date AS doc_date,
        si.posting_date,
        si.due_date,
        pt.name AS payment_term,
        si.customer_ref_no,
		si.customer_order_no,
        ''Invoice'' AS type,
        si.total AS doc_total,
        ISNULL(si.balance_amount, 0) AS balance_due,
        ' AS NVARCHAR(MAX)) + @agingBlockSI + ',
        (SELECT CONCAT(first_name, '' '', last_name) FROM employee WHERE id = si.sales_emp_id) AS SalesPerson,
        (SELECT name FROM branch_details WHERE id = si.branch_showroom_id) AS BranchName,
        si.remarks
    FROM dbo.sales_invoice si
	INNER JOIN dbo.businesspartners c ON si.customer_id = c.id
	LEFT JOIN dbo.payment_terms pt ON pt.id = si.payment_term_id
	WHERE si.is_active = 1
      AND si.balance_amount != 0
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
	  AND (@branchId IS NULL OR c.branch_showroom_id = @branchId)
	  AND (@salesEmpId IS NULL OR si.sales_emp_id = @salesEmpId OR c.sales_emp_id = @salesEmpId)
      AND ' + @dateColumn + ' <= @adate

    UNION ALL
    -- Sales Advance Payment (unapplied portion, treated as a credit against receivable)
    SELECT
        c.code AS customer_code,
        c.name AS customer_name,
        c.id AS businessPartnerID,
        sap.id,
        sap.invoice_no AS doc_no,
        sap.invoice_date AS doc_date,
        sap.posting_date,
        sap.due_date,
        pt.name AS payment_term,
        sap.customer_ref_no,
		NULL AS customer_order_no,
        ''Advance Payment'' AS type,
        sap.total AS doc_total,
        -ISNULL(sap.balance_amount, 0) AS balance_due,
        ' + @agingBlockSAP + ',
        (SELECT CONCAT(first_name, '' '', last_name) FROM employee WHERE id = sap.sales_emp_id) AS SalesPerson,
        (SELECT name FROM branch_details WHERE id = sap.branch_id) AS BranchName,
        sap.remarks
    FROM dbo.sales_adv_pay sap
    INNER JOIN dbo.businesspartners c ON sap.customer_id = c.id
    LEFT JOIN dbo.payment_terms pt ON pt.id = sap.payment_term_id
    WHERE sap.is_active = 1
      AND sap.balance_amount != 0
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
	  AND (@branchId IS NULL OR c.branch_showroom_id = @branchId)
	  AND (@salesEmpId IS NULL OR sap.sales_emp_id = @salesEmpId OR c.sales_emp_id = @salesEmpId)
      AND ' + @dateColumnSAP + ' <= @adate

    UNION ALL
    -- Sales Credit Memo (unapplied portion, treated as a credit against receivable)
    SELECT
        c.code AS customer_code,
        c.name AS customer_name,
        c.id AS businessPartnerID,
        scm.id,
        scm.credit_no AS doc_no,
        scm.credit_date AS doc_date,
        scm.posting_date,
        scm.due_date,
        pt.name AS payment_term,
        scm.customer_ref_no,
		NULL AS customer_order_no,
        ''Credit Memo'' AS type,
        scm.total AS doc_total,
        -ISNULL(scm.balance_amount, 0) AS balance_due,
        ' + @agingBlockSCM + ',
        (SELECT CONCAT(first_name, '' '', last_name) FROM employee WHERE id = scm.sales_emp_id) AS SalesPerson,
        (SELECT name FROM branch_details WHERE id = scm.branch_showroom_id) AS BranchName,
        scm.remarks
    FROM dbo.sales_creditmemo scm
    INNER JOIN dbo.businesspartners c ON scm.customer_id = c.id
    LEFT JOIN dbo.payment_terms pt ON pt.id = scm.payment_term_id
    WHERE scm.is_active = 1
      AND scm.balance_amount != 0
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
	  AND (@branchId IS NULL OR c.branch_showroom_id = @branchId)
	  AND (@salesEmpId IS NULL OR scm.sales_emp_id = @salesEmpId OR c.sales_emp_id = @salesEmpId)
      AND ' + @dateColumnSCM + ' <= @adate

    UNION ALL
    -- Incoming Payment, on-account portion only (money received, not yet applied to any invoice)
    SELECT
        c.code AS customer_code,
        c.name AS customer_name,
        c.id AS businessPartnerID,
        ip.id,
        ip.incoming_no AS doc_no,
        ip.document_date AS doc_date,
        ip.posting_date,
        ip.due_date,
        NULL AS payment_term,
        ip.reference AS customer_ref_no,
		NULL AS customer_order_no,
        ''Incoming Payment (On Account)'' AS type,
        ip.total_amount AS doc_total,
        -ISNULL(ip.open_balance, 0) AS balance_due,
        ' + @agingBlockIP + ',
        (SELECT CONCAT(first_name, '' '', last_name) FROM employee WHERE id = ip.sales_emp_id) AS SalesPerson,
        (SELECT name FROM branch_details WHERE id = ip.branch_showroom_id) AS BranchName,
        ip.remarks
    FROM dbo.incoming_payments ip
    INNER JOIN dbo.businesspartners c ON ip.vendor_id = c.id
    WHERE ip.payment_on_account = 1
        AND ISNULL(ip.open_balance, ip.total_amount) != 0
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
	  AND (@branchId IS NULL OR c.branch_showroom_id = @branchId)
	  AND (@salesEmpId IS NULL OR ip.sales_emp_id = @salesEmpId OR c.sales_emp_id = @salesEmpId)
      AND ' + @dateColumnIP + ' <= @adate

    

   UNION ALL
-- Journal Entry, Direct JE postings against the customer
SELECT
    c.code AS customer_code,
    c.name AS customer_name,
    c.id AS businessPartnerID,
    je.id,
    CAST(je.journal_no AS NVARCHAR(50)) AS doc_no,
    je.document_date AS doc_date,
    je.posting_date,
    je.due_date,
    NULL AS payment_term,
    NULL AS customer_ref_no,
    NULL AS customer_order_no,
    ''Journal Entry'' AS type,
    je.total_amount AS doc_total,
    (ISNULL(jea.debit,0) - ISNULL(jea.credit,0)) AS balance_due,
    ' + @agingBlockJE + ',
    NULL AS SalesPerson,
    (SELECT name FROM branch_details WHERE id = je.branch_id) AS BranchName,
    CAST(je.remarks AS NVARCHAR(MAX)) AS remarks
FROM dbo.journal_entry je
INNER JOIN dbo.journal_entry_accounting jea ON je.id = jea.journal_id
INNER JOIN dbo.businesspartners c
    ON jea.gl_account_id = c.accounts_receivable_id
    OR jea.control_account_id = c.accounts_receivable_id
WHERE je.origin = ''JE''
  AND ISNULL(je.is_active, 1) = 1
  AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
  AND (@branchId IS NULL OR c.branch_showroom_id = @branchId)
  AND (@salesEmpId IS NULL OR c.sales_emp_id = @salesEmpId)
  AND ' + @dateColumnJE + ' <= @adate
    UNION ALL
    -- BP Opening balance dated within the report period (previously invisible
    -- anchor (< @fdate) nor covered by any other document-type branch)
    SELECT
        c.code AS customer_code,
        c.name AS customer_name,
        c.id AS businessPartnerID,
        bo.id,
        CAST(bo.id AS NVARCHAR(50)) AS doc_no,
        bo.document_date AS doc_date,
        bo.document_date AS posting_date,
        bo.document_date AS due_date,
        NULL AS payment_term,
        NULL AS customer_ref_no,
        NULL AS customer_order_no,
        ''Opening Balance'' AS type,
        bod.opening_balance AS doc_total,
        (bod.opening_balance - ISNULL((
            SELECT SUM(ipi.total_payment)
            FROM dbo.incoming_payments_items ipi
            WHERE ipi.document_type = ''Bp Opening''
              AND ipi.invoice_id = bo.id
        ), 0)) AS balance_due,
        ' + REPLACE(
              REPLACE(@agingBlock, '{DATECOL}', 'bo.document_date'),
              '{AMT}',
              '(bod.opening_balance - ISNULL((SELECT SUM(ipi2.total_payment) FROM dbo.incoming_payments_items ipi2 WHERE ipi2.document_type = ''Bp Opening'' AND ipi2.invoice_id = bo.id), 0))'
        ) + ',
        NULL AS SalesPerson,
        (SELECT name FROM branch_details WHERE id = c.branch_showroom_id) AS BranchName,
        NULL AS remarks
    FROM dbo.bp_opening_items bod
    INNER JOIN dbo.bp_opening bo ON bod.bp_opening_id = bo.id
    INNER JOIN dbo.businesspartners c ON bod.bp_id = c.id
    WHERE bo.is_active = 1
      AND bod.opening_balance != 0
      AND bo.document_date BETWEEN @fdate AND @tdate
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
      AND (@branchId IS NULL OR c.branch_showroom_id = @branchId)
	  AND (@salesEmpId IS NULL OR c.sales_emp_id = @salesEmpId)
      AND (bod.opening_balance - ISNULL((
            SELECT SUM(ipi3.total_payment)
            FROM dbo.incoming_payments_items ipi3
            WHERE ipi3.document_type = ''Bp Opening''
              AND ipi3.invoice_id = bo.id
        ), 0)) != 0

    ORDER BY customer_code, doc_date;

    -- =================================================================
    -- Recordset 2: Opening balance per customer
    -- = latest BP Opening anchor (if any)
    --   + all SI/SAP/SCM/IP/JE amounts strictly before @fdate
    -- =================================================================
    ;WITH BPOpeningPayments AS (
    SELECT
        ipi.invoice_id AS bp_opening_id,   -- this is bp_opening.id (the header), NOT bp_opening_items.id
        SUM(ipi.total_payment) AS collected_amount
    FROM dbo.incoming_payments_items ipi
    INNER JOIN dbo.incoming_payments ipbp ON ipi.incoming_payment_id = ipbp.id
    WHERE ipi.document_type = ''Bp Opening''
      AND ' + @dateColumnIPBP + ' < @fdate
    GROUP BY ipi.invoice_id
),
BPAnchor AS (
    SELECT
        bod.bp_id,
        bod.opening_balance - ISNULL(bop.collected_amount, 0) AS opening_balance,
        bo.document_date,
        ROW_NUMBER() OVER (PARTITION BY bod.bp_id ORDER BY bo.document_date DESC) AS rn
    FROM dbo.bp_opening_items bod
    INNER JOIN dbo.bp_opening bo ON bod.bp_opening_id = bo.id
    LEFT JOIN BPOpeningPayments bop ON bop.bp_opening_id = bo.id   -- FIX: join on header id
    WHERE bo.is_active = 1
      AND bo.document_date < @fdate
),
LatestAnchor AS (
    SELECT bp_id, opening_balance, document_date
    FROM BPAnchor
    WHERE rn = 1
)
    SELECT
        c.code AS customer_code,
        ISNULL(la.opening_balance, 0) AS opening_balance
    FROM dbo.businesspartners c
    LEFT JOIN LatestAnchor la ON la.bp_id = c.id
    WHERE c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
    ;

    -- =================================================================
    -- Recordset 3: Invoice payment matching (existing, unchanged --
    -- still Sales Invoice specific, since this join is about matching
    -- an invoice to the incoming payment lines that settled it)
    -- =================================================================
    ;WITH InvoicePayments AS (
        SELECT
            ipi.invoice_id,
            ip.incoming_no,
            ip.id AS incoming_payment_id,
            ipi.total_payment,
            ROW_NUMBER() OVER (PARTITION BY ipi.invoice_id ORDER BY ip.posting_date DESC, ip.id DESC) AS rn
        FROM dbo.incoming_payments_items ipi
        INNER JOIN dbo.incoming_payments ip ON ipi.incoming_payment_id = ip.id
        INNER JOIN dbo.sales_invoice si3 ON ipi.invoice_id = si3.id
        WHERE si3.customer_id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
    )
    SELECT
        invoice_id,
        SUM(total_payment) AS collected_amount,
        MAX(CASE WHEN rn = 1 THEN incoming_no END) AS incoming_no,
        MAX(CASE WHEN rn = 1 THEN incoming_payment_id END) AS incoming_payment_id
    FROM InvoicePayments
    GROUP BY invoice_id;

    -- =================================================================
    -- Recordset 4: Incoming payments collected against BP Opening
    -- DURING the report period (@fdate..@tdate). This is merged into
    -- the "Opening Balance" summary row on the frontend, NOT added as
    -- its own document row.
    -- =================================================================
    SELECT
        c.code AS customer_code,
        SUM(ipi.total_payment) AS opening_balance_collected,
        MAX(ip.incoming_no) AS incoming_no,
        MAX(ip.id) AS incoming_payment_id
    FROM dbo.incoming_payments_items ipi
    INNER JOIN dbo.incoming_payments ip ON ipi.incoming_payment_id = ip.id
    INNER JOIN dbo.bp_opening bo ON bo.id = ipi.invoice_id
    INNER JOIN dbo.bp_opening_items boi ON boi.bp_opening_id = bo.id AND boi.bp_id = ip.vendor_id
    INNER JOIN dbo.businesspartners c ON c.id = ip.vendor_id
    WHERE ipi.document_type = ''Bp Opening''
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
      AND ' + @dateColumnIP + ' BETWEEN @fdate AND @tdate
      AND bo.document_date < @fdate
    GROUP BY c.code;
  ';                       -- <<< the ONE closing quote now goes here

  EXEC sp_executesql
    @sql,
    N'@fdate DATE, @tdate DATE, @adate DATE, @customerCodes NVARCHAR(MAX), @intervalType NVARCHAR(10), @branchId INT, @salesEmpId INT',
    @fdate = @fdate,
    @tdate = @tdate,
    @adate = @adate,
    @customerCodes = @customerCodes,
    @intervalType = @intervalType,
    @branchId = @branchId,
    @salesEmpId = @salesEmpId;
END;

USE [efs_live_db]
GO
/****** Object:  StoredProcedure [dbo].[getCustomerAging]    Script Date: 13-08-2026 10:32:27 AM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO

ALTER PROCEDURE [dbo].[getCustomerAging]
  @fdate DATE,
  @tdate DATE,
  @adate DATE,
  @customerCodes NVARCHAR(MAX),  -- Comma-separated list of codes
  @dateType NVARCHAR(50) = 'posting_date',
  @agingIntervals NVARCHAR(200) = '30,60,90,120',  -- NEW: comma-separated breakpoints, any count
  @intervalType NVARCHAR(10) = 'Days',  -- 'Days' or 'Months'
  @branchId INT = NULL,
  @salesEmpId INT = NULL
AS
BEGIN
  SET NOCOUNT ON;

  -- =====================================================================
  -- Date column per source table, based on @dateType
  -- (unchanged existing pattern, extended to the new source tables)
  -- =====================================================================
  DECLARE @dateColumn NVARCHAR(100);      -- sales_invoice (existing)
  SET @dateColumn =
    CASE @dateType
      WHEN 'Posting Date' THEN 'si.posting_date'
      WHEN 'Due Date' THEN 'si.due_date'
      WHEN 'Document Date' THEN 'si.invoice_date'
      ELSE 'si.posting_date'
    END;
  DECLARE @dateColumn2 NVARCHAR(100) = REPLACE(@dateColumn, 'si.', 'si2.');

  DECLARE @dateColumnSAP NVARCHAR(100);   -- sales_adv_pay
  SET @dateColumnSAP =
    CASE @dateType
      WHEN 'Posting Date' THEN 'sap.posting_date'
      WHEN 'Due Date' THEN 'sap.due_date'
      WHEN 'Document Date' THEN 'sap.invoice_date'
      ELSE 'sap.posting_date'
    END;
  DECLARE @dateColumnSAP2 NVARCHAR(100) = REPLACE(@dateColumnSAP, 'sap.', 'sap2.');

  DECLARE @dateColumnSCM NVARCHAR(100);   -- sales_creditmemo
  SET @dateColumnSCM =
    CASE @dateType
      WHEN 'Posting Date' THEN 'scm.posting_date'
      WHEN 'Due Date' THEN 'scm.due_date'
      WHEN 'Document Date' THEN 'scm.credit_date'
      ELSE 'scm.posting_date'
    END;
  DECLARE @dateColumnSCM2 NVARCHAR(100) = REPLACE(@dateColumnSCM, 'scm.', 'scm2.');

  DECLARE @dateColumnIP NVARCHAR(100);    -- incoming_payments
  SET @dateColumnIP =
    CASE @dateType
      WHEN 'Posting Date' THEN 'ip.posting_date'
      WHEN 'Due Date' THEN 'ip.due_date'
      WHEN 'Document Date' THEN 'ip.document_date'
      ELSE 'ip.posting_date'
    END;
  DECLARE @dateColumnIP2 NVARCHAR(100) = REPLACE(@dateColumnIP, 'ip.', 'ip2.');

  DECLARE @dateColumnIPBP NVARCHAR(100) = REPLACE(@dateColumnIP, 'ip.', 'ipbp.');  -- NEW: BP Opening payment date

  DECLARE @dateColumnJE NVARCHAR(100);    -- journal_entry (CUSTOMER-tagged)
  SET @dateColumnJE =
    CASE @dateType
      WHEN 'Posting Date' THEN 'je.posting_date'
      WHEN 'Due Date' THEN 'je.due_date'
      WHEN 'Document Date' THEN 'je.document_date'
      ELSE 'je.posting_date'
    END;
  DECLARE @dateColumnJE2 NVARCHAR(100) = REPLACE(@dateColumnJE, 'je.', 'je2.');

  DECLARE @sql NVARCHAR(MAX);

    -- =====================================================================
  -- NEW: If no BP is selected, treat it as "all customers".
  -- Every existing `c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, ','))`
  -- clause further down is untouched — it just now matches every customer id.
  -- =====================================================================
  IF @customerCodes IS NULL OR LTRIM(RTRIM(@customerCodes)) = ''
BEGIN
    SELECT @customerCodes = STRING_AGG(CAST(id AS NVARCHAR(MAX)), ',')   -- MAX, not 50
    FROM dbo.businesspartners
    WHERE is_active = 1
      AND partner_type = 'Customer'

    SET @customerCodes = ISNULL(@customerCodes, '')
END

  -- =====================================================================
  -- Aging CASE-block builder. Same DATEDIFF logic as the original,
  -- parameterized by: date column, the "open amount" expression, and
  -- the row type label. Used once per source table below.
  -- =====================================================================
 DECLARE @unit NVARCHAR(10) = CASE WHEN @intervalType = 'Days' THEN 'DAY' ELSE 'MONTH' END;

  -- =====================================================================
  -- NEW: Parse @agingIntervals into an ordered table of breakpoints,
  -- then build the aging CASE block dynamically for N breakpoints
  -- producing N+1 buckets (aging_1 .. aging_N, plus a final catch-all
  -- aging_(N+1) for "> last breakpoint").
  -- =====================================================================
  DECLARE @Boundaries TABLE (rn INT IDENTITY(1,1), breakpoint INT);

  ;WITH XmlBoundaries AS (
      SELECT CAST('<x>' + REPLACE(@agingIntervals, ',', '</x><x>') + '</x>' AS XML) AS xmlData
  )
  INSERT INTO @Boundaries (breakpoint)
  SELECT x.value('.', 'INT')
  FROM XmlBoundaries
  CROSS APPLY xmlData.nodes('/x') AS T(x);

  DECLARE @lastBreakpoint INT = (SELECT MAX(breakpoint) FROM @Boundaries);
  DECLARE @bucketCount INT = (SELECT COUNT(*) FROM @Boundaries) + 1;

  DECLARE @agingBlock NVARCHAR(MAX) =
    'DATEDIFF(' + @unit + ', {DATECOL}, @adate) AS DateDiff,
    CASE WHEN DATEDIFF(' + @unit + ', {DATECOL}, @adate) < 0
      THEN {AMT} ELSE 0 END AS future_rem_balance,
    ';

  DECLARE @prevBreakpoint INT = 0;
  DECLARE @curBreakpoint INT;
  DECLARE @curRn INT;

  DECLARE bucket_cursor CURSOR LOCAL FAST_FORWARD FOR
    SELECT rn, breakpoint FROM @Boundaries ORDER BY rn;

  OPEN bucket_cursor;
  FETCH NEXT FROM bucket_cursor INTO @curRn, @curBreakpoint;

  WHILE @@FETCH_STATUS = 0
  BEGIN
    SET @agingBlock += 
      'CASE WHEN DATEDIFF(' + @unit + ', {DATECOL}, @adate)
        BETWEEN ' + CAST(@prevBreakpoint + 1 AS NVARCHAR) + ' AND ' + CAST(@curBreakpoint AS NVARCHAR) + '
        THEN {AMT} ELSE 0 END AS aging_' + CAST(@curRn AS NVARCHAR) + ',
      ';
    SET @prevBreakpoint = @curBreakpoint;
    FETCH NEXT FROM bucket_cursor INTO @curRn, @curBreakpoint;
  END
  CLOSE bucket_cursor;
  DEALLOCATE bucket_cursor;

  SET @agingBlock +=
    'CASE WHEN DATEDIFF(' + @unit + ', {DATECOL}, @adate) > ' + CAST(@lastBreakpoint AS NVARCHAR) + '
      THEN {AMT} ELSE 0 END AS aging_' + CAST(@bucketCount AS NVARCHAR) + '
    ';

  DECLARE @agingBlockSI  NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumn),  '{AMT}', 'ISNULL(si.balance_amount, 0)');
  DECLARE @agingBlockSAP NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnSAP), '{AMT}', '-ISNULL(sap.balance_amount, 0)');
  DECLARE @agingBlockSCM NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnSCM), '{AMT}', '-ISNULL(scm.balance_amount, 0)');
  DECLARE @agingBlockIP NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnIP), '{AMT}', '-ISNULL(ip.open_balance, ip.total_amount)');
  DECLARE @agingBlockIPBP NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnIP), '{AMT}', '-ISNULL(ipi.total_payment, 0)');
  DECLARE @agingBlockJE  NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnJE),  '{AMT}', '(ISNULL(jea.debit,0) - ISNULL(jea.credit,0))');

  -- =====================================================================
  -- Main dynamic SQL: 3 recordsets, same as before, with additional
  -- UNION ALL branches added to recordset 1 (line items) and the
  -- opening-balance calc in recordset 2.
  -- =====================================================================
  SET @sql = CAST('
    -- =================================================================
    -- Recordset 1: Line items across all customer-facing document types
    -- =================================================================

    -- Sales Invoice (existing, unchanged)
    SELECT
        c.code AS customer_code,
        c.name AS customer_name,
        c.id AS businessPartnerID,
        si.id,
        si.invoice_no AS doc_no,
        si.invoice_date AS doc_date,
        si.posting_date,
        si.due_date,
        pt.name AS payment_term,
        si.customer_ref_no,
		si.customer_order_no,
        ''Invoice'' AS type,
        si.total AS doc_total,
        ISNULL(si.balance_amount, 0) AS balance_due,
        ' AS NVARCHAR(MAX)) + @agingBlockSI + ',
        (SELECT CONCAT(first_name, '' '', last_name) FROM employee WHERE id = si.sales_emp_id) AS SalesPerson,
        (SELECT name FROM branch_details WHERE id = si.branch_showroom_id) AS BranchName,
        si.remarks
    FROM dbo.sales_invoice si
	INNER JOIN dbo.businesspartners c ON si.customer_id = c.id
	LEFT JOIN dbo.payment_terms pt ON pt.id = si.payment_term_id
	WHERE si.is_active = 1
      AND ISNULL(si.balance_amount, 0) != 0
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
	  AND (@branchId IS NULL OR c.branch_showroom_id = @branchId)
	  AND (@salesEmpId IS NULL OR si.sales_emp_id = @salesEmpId OR c.sales_emp_id = @salesEmpId)
      AND ' + @dateColumn + ' <= @adate

    UNION ALL
    -- Sales Advance Payment (unapplied portion, treated as a credit against receivable)
    SELECT
        c.code AS customer_code,
        c.name AS customer_name,
        c.id AS businessPartnerID,
        sap.id,
        sap.invoice_no AS doc_no,
        sap.invoice_date AS doc_date,
        sap.posting_date,
        sap.due_date,
        pt.name AS payment_term,
        sap.customer_ref_no,
		NULL AS customer_order_no,
        ''Advance Payment'' AS type,
        sap.total AS doc_total,
        -ISNULL(sap.balance_amount, 0) AS balance_due,
        ' + @agingBlockSAP + ',
        (SELECT CONCAT(first_name, '' '', last_name) FROM employee WHERE id = sap.sales_emp_id) AS SalesPerson,
        (SELECT name FROM branch_details WHERE id = sap.branch_id) AS BranchName,
        sap.remarks
    FROM dbo.sales_adv_pay sap
    INNER JOIN dbo.businesspartners c ON sap.customer_id = c.id
    LEFT JOIN dbo.payment_terms pt ON pt.id = sap.payment_term_id
    WHERE sap.is_active = 1
      AND ISNULL(sap.balance_amount, 0) != 0
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
	  AND (@branchId IS NULL OR c.branch_showroom_id = @branchId)
	  AND (@salesEmpId IS NULL OR sap.sales_emp_id = @salesEmpId OR c.sales_emp_id = @salesEmpId)
      AND ' + @dateColumnSAP + ' <= @adate

    UNION ALL
    -- Sales Credit Memo (unapplied portion, treated as a credit against receivable)
    SELECT
        c.code AS customer_code,
        c.name AS customer_name,
        c.id AS businessPartnerID,
        scm.id,
        scm.credit_no AS doc_no,
        scm.credit_date AS doc_date,
        scm.posting_date,
        scm.due_date,
        pt.name AS payment_term,
        scm.customer_ref_no,
		NULL AS customer_order_no,
        ''Credit Memo'' AS type,
        scm.total AS doc_total,
        -ISNULL(scm.balance_amount, 0) AS balance_due,
        ' + @agingBlockSCM + ',
        (SELECT CONCAT(first_name, '' '', last_name) FROM employee WHERE id = scm.sales_emp_id) AS SalesPerson,
        (SELECT name FROM branch_details WHERE id = scm.branch_showroom_id) AS BranchName,
        scm.remarks
    FROM dbo.sales_creditmemo scm
    INNER JOIN dbo.businesspartners c ON scm.customer_id = c.id
    LEFT JOIN dbo.payment_terms pt ON pt.id = scm.payment_term_id
    WHERE scm.is_active = 1
      AND ISNULL(scm.balance_amount, 0) != 0
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
	  AND (@branchId IS NULL OR c.branch_showroom_id = @branchId)
	  AND (@salesEmpId IS NULL OR scm.sales_emp_id = @salesEmpId OR c.sales_emp_id = @salesEmpId)
      AND ' + @dateColumnSCM + ' <= @adate

    UNION ALL
    -- Incoming Payment, on-account portion only (money received, not yet applied to any invoice)
    SELECT
        c.code AS customer_code,
        c.name AS customer_name,
        c.id AS businessPartnerID,
        ip.id,
        ip.incoming_no AS doc_no,
        ip.document_date AS doc_date,
        ip.posting_date,
        ip.due_date,
        NULL AS payment_term,
        ip.reference AS customer_ref_no,
		NULL AS customer_order_no,
        ''Incoming Payment (On Account)'' AS type,
        ip.total_amount AS doc_total,
        -ISNULL(ip.open_balance, 0) AS balance_due,
        ' + @agingBlockIP + ',
        (SELECT CONCAT(first_name, '' '', last_name) FROM employee WHERE id = ip.sales_emp_id) AS SalesPerson,
        (SELECT name FROM branch_details WHERE id = ip.branch_showroom_id) AS BranchName,
        ip.remarks
    FROM dbo.incoming_payments ip
    INNER JOIN dbo.businesspartners c ON ip.vendor_id = c.id
    WHERE ip.payment_on_account = 1
        AND ISNULL(ip.open_balance, ip.total_amount) != 0
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
	  AND (@branchId IS NULL OR c.branch_showroom_id = @branchId)
	  AND (@salesEmpId IS NULL OR ip.sales_emp_id = @salesEmpId OR c.sales_emp_id = @salesEmpId)
      AND ' + @dateColumnIP + ' <= @adate

    

   UNION ALL
-- Journal Entry, Direct JE postings against the customer
SELECT
    c.code AS customer_code,
    c.name AS customer_name,
    c.id AS businessPartnerID,
    je.id,
    CAST(je.journal_no AS NVARCHAR(50)) AS doc_no,
    je.document_date AS doc_date,
    je.posting_date,
    je.due_date,
    NULL AS payment_term,
    NULL AS customer_ref_no,
    NULL AS customer_order_no,
    ''Journal Entry'' AS type,
    je.total_amount AS doc_total,
    (ISNULL(jea.debit,0) - ISNULL(jea.credit,0)) AS balance_due,
    ' + @agingBlockJE + ',
    NULL AS SalesPerson,
    (SELECT name FROM branch_details WHERE id = je.branch_id) AS BranchName,
    CAST(je.remarks AS NVARCHAR(MAX)) AS remarks
FROM dbo.journal_entry je
INNER JOIN dbo.journal_entry_accounting jea ON je.id = jea.journal_id
INNER JOIN dbo.businesspartners c
    ON jea.gl_account_id = c.accounts_receivable_id
    OR jea.control_account_id = c.accounts_receivable_id
WHERE je.origin = ''JE''
  AND ISNULL(je.is_active, 1) = 1
  AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
  AND (@branchId IS NULL OR c.branch_showroom_id = @branchId)
  AND (@salesEmpId IS NULL OR c.sales_emp_id = @salesEmpId)
  AND ' + @dateColumnJE + ' <= @adate
    UNION ALL
    -- BP Opening balance dated within the report period (previously invisible
    -- anchor (< @fdate) nor covered by any other document-type branch)
    SELECT
        c.code AS customer_code,
        c.name AS customer_name,
        c.id AS businessPartnerID,
        bo.id,
        CAST(bo.id AS NVARCHAR(50)) AS doc_no,
        bo.document_date AS doc_date,
        bo.document_date AS posting_date,
        bo.document_date AS due_date,
        NULL AS payment_term,
        NULL AS customer_ref_no,
        NULL AS customer_order_no,
        ''Opening Balance'' AS type,
        bod.opening_balance AS doc_total,
        (bod.opening_balance - ISNULL((
            SELECT SUM(ipi.total_payment)
            FROM dbo.incoming_payments_items ipi
            WHERE ipi.document_type = ''Bp Opening''
              AND ipi.invoice_id = bo.id
        ), 0)) AS balance_due,
        ' + REPLACE(
              REPLACE(@agingBlock, '{DATECOL}', 'bo.document_date'),
              '{AMT}',
              '(bod.opening_balance - ISNULL((SELECT SUM(ipi2.total_payment) FROM dbo.incoming_payments_items ipi2 WHERE ipi2.document_type = ''Bp Opening'' AND ipi2.invoice_id = bo.id), 0))'
        ) + ',
        NULL AS SalesPerson,
        (SELECT name FROM branch_details WHERE id = c.branch_showroom_id) AS BranchName,
        NULL AS remarks
    FROM dbo.bp_opening_items bod
    INNER JOIN dbo.bp_opening bo ON bod.bp_opening_id = bo.id
    INNER JOIN dbo.businesspartners c ON bod.bp_id = c.id
    WHERE bo.is_active = 1
      AND ISNULL(bod.opening_balance, 0) != 0
      AND bo.document_date BETWEEN @fdate AND @tdate
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
      AND (@branchId IS NULL OR c.branch_showroom_id = @branchId)
	  AND (@salesEmpId IS NULL OR c.sales_emp_id = @salesEmpId)
      AND ISNULL(bod.opening_balance - ISNULL((
      SELECT SUM(ipi3.total_payment)
      FROM dbo.incoming_payments_items ipi3
      WHERE ipi3.document_type = ''Bp Opening''
        AND ipi3.invoice_id = bo.id
  ), 0), 0) != 0

    ORDER BY customer_code, doc_date;

    -- =================================================================
    -- Recordset 2: Opening balance per customer
    -- = latest BP Opening anchor (if any)
    --   + all SI/SAP/SCM/IP/JE amounts strictly before @fdate
    -- =================================================================
    ;WITH BPOpeningPayments AS (
    SELECT
        ipi.invoice_id AS bp_opening_id,   -- this is bp_opening.id (the header), NOT bp_opening_items.id
        SUM(ipi.total_payment) AS collected_amount
    FROM dbo.incoming_payments_items ipi
    INNER JOIN dbo.incoming_payments ipbp ON ipi.incoming_payment_id = ipbp.id
    WHERE ipi.document_type = ''Bp Opening''
      AND ' + @dateColumnIPBP + ' < @fdate
    GROUP BY ipi.invoice_id
),
BPAnchor AS (
    SELECT
        bod.bp_id,
        SUM(bod.opening_balance - ISNULL(bop.collected_amount, 0)) AS opening_balance
    FROM dbo.bp_opening_items bod
    INNER JOIN dbo.bp_opening bo ON bod.bp_opening_id = bo.id
    LEFT JOIN BPOpeningPayments bop ON bop.bp_opening_id = bo.id   -- join on header id
    WHERE bo.is_active = 1
      AND bo.document_date < @fdate
    GROUP BY bod.bp_id
),
LatestAnchor AS (
    SELECT bp_id, opening_balance
    FROM BPAnchor
)
    SELECT
        c.code AS customer_code,
        c.name AS customer_name,
        c.id AS businessPartnerID,
        ISNULL(la.opening_balance, 0) AS opening_balance
    FROM dbo.businesspartners c
    LEFT JOIN LatestAnchor la ON la.bp_id = c.id
    WHERE c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
    ;

    -- =================================================================
    -- Recordset 3: Invoice payment matching (existing, unchanged --
    -- still Sales Invoice specific, since this join is about matching
    -- an invoice to the incoming payment lines that settled it)
    -- =================================================================
    ;WITH InvoicePayments AS (
        SELECT
            ipi.invoice_id,
            ip.incoming_no,
            ip.id AS incoming_payment_id,
            ipi.total_payment,
            ROW_NUMBER() OVER (PARTITION BY ipi.invoice_id ORDER BY ip.posting_date DESC, ip.id DESC) AS rn
        FROM dbo.incoming_payments_items ipi
        INNER JOIN dbo.incoming_payments ip ON ipi.incoming_payment_id = ip.id
        INNER JOIN dbo.sales_invoice si3 ON ipi.invoice_id = si3.id
        WHERE si3.customer_id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
    )
    SELECT
        invoice_id,
        SUM(total_payment) AS collected_amount,
        MAX(CASE WHEN rn = 1 THEN incoming_no END) AS incoming_no,
        MAX(CASE WHEN rn = 1 THEN incoming_payment_id END) AS incoming_payment_id
    FROM InvoicePayments
    GROUP BY invoice_id;

    -- =================================================================
    -- Recordset 4: Incoming payments collected against BP Opening
    -- DURING the report period (@fdate..@tdate). This is merged into
    -- the "Opening Balance" summary row on the frontend, NOT added as
    -- its own document row.
    -- =================================================================
    SELECT
        c.code AS customer_code,
        SUM(ipi.total_payment) AS opening_balance_collected,
        MAX(ip.incoming_no) AS incoming_no,
        MAX(ip.id) AS incoming_payment_id
    FROM dbo.incoming_payments_items ipi
    INNER JOIN dbo.incoming_payments ip ON ipi.incoming_payment_id = ip.id
    INNER JOIN dbo.bp_opening bo ON bo.id = ipi.invoice_id
    INNER JOIN dbo.bp_opening_items boi ON boi.bp_opening_id = bo.id AND boi.bp_id = ip.vendor_id
    INNER JOIN dbo.businesspartners c ON c.id = ip.vendor_id
    WHERE ipi.document_type = ''Bp Opening''
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
      AND ' + @dateColumnIP + ' BETWEEN @fdate AND @tdate
      AND bo.document_date < @fdate
    GROUP BY c.code;
  ';                       -- <<< the ONE closing quote now goes here

  EXEC sp_executesql
    @sql,
    N'@fdate DATE, @tdate DATE, @adate DATE, @customerCodes NVARCHAR(MAX), @intervalType NVARCHAR(10), @branchId INT, @salesEmpId INT',
    @fdate = @fdate,
    @tdate = @tdate,
    @adate = @adate,
    @customerCodes = @customerCodes,
    @intervalType = @intervalType,
    @branchId = @branchId,
    @salesEmpId = @salesEmpId;
END;


/****** Object:  StoredProcedure [dbo].[sp_UpdateItem]    Script Date: 14-08-2026 04:04:59 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
ALTER PROCEDURE [dbo].[sp_UpdateItem]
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
			   sub_group_3_id = TRY_CAST(JSON_VALUE(@updateData, '$.sub_group_3_id') AS INT),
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
        
        -- Return only the updated item (fast)
        SELECT id, item_no, name, msdc
        FROM items
        WHERE id = @item_id;
        
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;
        
        SET @success = 0;
        SET @message = ERROR_MESSAGE();
        
        SELECT ERROR_MESSAGE() AS ErrorMessage;
    END CATCH
END



/****** Object:  StoredProcedure [dbo].[getCustomerAging]    Script Date: 14-08-2026 05:53:58 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO

ALTER PROCEDURE [dbo].[getCustomerAging]
  @fdate DATE,
  @tdate DATE,
  @adate DATE,
  @customerCodes NVARCHAR(MAX),  -- Comma-separated list of codes
  @dateType NVARCHAR(50) = 'posting_date',
  @agingIntervals NVARCHAR(200) = '30,60,90,120',  -- NEW: comma-separated breakpoints, any count
  @intervalType NVARCHAR(10) = 'Days',  -- 'Days' or 'Months'
  @branchId INT = NULL,
  @salesEmpId INT = NULL
AS
BEGIN
  SET NOCOUNT ON;

  -- =====================================================================
  -- Date column per source table, based on @dateType
  -- (unchanged existing pattern, extended to the new source tables)
  -- =====================================================================
  DECLARE @dateColumn NVARCHAR(100);      -- sales_invoice (existing)
  SET @dateColumn =
    CASE @dateType
      WHEN 'Posting Date' THEN 'si.posting_date'
      WHEN 'Due Date' THEN 'si.due_date'
      WHEN 'Document Date' THEN 'si.invoice_date'
      ELSE 'si.posting_date'
    END;
  DECLARE @dateColumn2 NVARCHAR(100) = REPLACE(@dateColumn, 'si.', 'si2.');

  DECLARE @dateColumnSAP NVARCHAR(100);   -- sales_adv_pay
  SET @dateColumnSAP =
    CASE @dateType
      WHEN 'Posting Date' THEN 'sap.posting_date'
      WHEN 'Due Date' THEN 'sap.due_date'
      WHEN 'Document Date' THEN 'sap.invoice_date'
      ELSE 'sap.posting_date'
    END;
  DECLARE @dateColumnSAP2 NVARCHAR(100) = REPLACE(@dateColumnSAP, 'sap.', 'sap2.');

  DECLARE @dateColumnSCM NVARCHAR(100);   -- sales_creditmemo
  SET @dateColumnSCM =
    CASE @dateType
      WHEN 'Posting Date' THEN 'scm.posting_date'
      WHEN 'Due Date' THEN 'scm.due_date'
      WHEN 'Document Date' THEN 'scm.credit_date'
      ELSE 'scm.posting_date'
    END;
  DECLARE @dateColumnSCM2 NVARCHAR(100) = REPLACE(@dateColumnSCM, 'scm.', 'scm2.');

  DECLARE @dateColumnIP NVARCHAR(100);    -- incoming_payments
  SET @dateColumnIP =
    CASE @dateType
      WHEN 'Posting Date' THEN 'ip.posting_date'
      WHEN 'Due Date' THEN 'ip.due_date'
      WHEN 'Document Date' THEN 'ip.document_date'
      ELSE 'ip.posting_date'
    END;
  DECLARE @dateColumnIP2 NVARCHAR(100) = REPLACE(@dateColumnIP, 'ip.', 'ip2.');

  DECLARE @dateColumnIPBP NVARCHAR(100) = REPLACE(@dateColumnIP, 'ip.', 'ipbp.');  -- NEW: BP Opening payment date

  DECLARE @dateColumnJE NVARCHAR(100);    -- journal_entry (CUSTOMER-tagged)
  SET @dateColumnJE =
    CASE @dateType
      WHEN 'Posting Date' THEN 'je.posting_date'
      WHEN 'Due Date' THEN 'je.due_date'
      WHEN 'Document Date' THEN 'je.document_date'
      ELSE 'je.posting_date'
    END;
  DECLARE @dateColumnJE2 NVARCHAR(100) = REPLACE(@dateColumnJE, 'je.', 'je2.');

  DECLARE @sql NVARCHAR(MAX);

    -- =====================================================================
  -- NEW: If no BP is selected, treat it as "all customers".
  -- Every existing `c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, ','))`
  -- clause further down is untouched — it just now matches every customer id.
  -- =====================================================================
  IF @customerCodes IS NULL OR LTRIM(RTRIM(@customerCodes)) = ''
BEGIN
    SELECT @customerCodes = STRING_AGG(CAST(id AS NVARCHAR(MAX)), ',')   -- MAX, not 50
    FROM dbo.businesspartners
    WHERE is_active = 1
      AND partner_type = 'Customer'

    SET @customerCodes = ISNULL(@customerCodes, '')
END

  -- =====================================================================
  -- Aging CASE-block builder. Same DATEDIFF logic as the original,
  -- parameterized by: date column, the "open amount" expression, and
  -- the row type label. Used once per source table below.
  -- =====================================================================
 DECLARE @unit NVARCHAR(10) = CASE WHEN @intervalType = 'Days' THEN 'DAY' ELSE 'MONTH' END;

  -- =====================================================================
  -- NEW: Parse @agingIntervals into an ordered table of breakpoints,
  -- then build the aging CASE block dynamically for N breakpoints
  -- producing N+1 buckets (aging_1 .. aging_N, plus a final catch-all
  -- aging_(N+1) for "> last breakpoint").
  -- =====================================================================
  DECLARE @Boundaries TABLE (rn INT IDENTITY(1,1), breakpoint INT);

  ;WITH XmlBoundaries AS (
      SELECT CAST('<x>' + REPLACE(@agingIntervals, ',', '</x><x>') + '</x>' AS XML) AS xmlData
  )
  INSERT INTO @Boundaries (breakpoint)
  SELECT x.value('.', 'INT')
  FROM XmlBoundaries
  CROSS APPLY xmlData.nodes('/x') AS T(x);

  DECLARE @lastBreakpoint INT = (SELECT MAX(breakpoint) FROM @Boundaries);
  DECLARE @bucketCount INT = (SELECT COUNT(*) FROM @Boundaries) + 1;

  DECLARE @agingBlock NVARCHAR(MAX) =
    'DATEDIFF(' + @unit + ', {DATECOL}, @adate) AS DateDiff,
    CASE WHEN DATEDIFF(' + @unit + ', {DATECOL}, @adate) < 0
      THEN {AMT} ELSE 0 END AS future_rem_balance,
    ';

  DECLARE @prevBreakpoint INT = 0;
  DECLARE @curBreakpoint INT;
  DECLARE @curRn INT;

  DECLARE bucket_cursor CURSOR LOCAL FAST_FORWARD FOR
    SELECT rn, breakpoint FROM @Boundaries ORDER BY rn;

  OPEN bucket_cursor;
  FETCH NEXT FROM bucket_cursor INTO @curRn, @curBreakpoint;

  WHILE @@FETCH_STATUS = 0
  BEGIN
    SET @agingBlock += 
      'CASE WHEN DATEDIFF(' + @unit + ', {DATECOL}, @adate)
        BETWEEN ' + CAST(@prevBreakpoint + 1 AS NVARCHAR) + ' AND ' + CAST(@curBreakpoint AS NVARCHAR) + '
        THEN {AMT} ELSE 0 END AS aging_' + CAST(@curRn AS NVARCHAR) + ',
      ';
    SET @prevBreakpoint = @curBreakpoint;
    FETCH NEXT FROM bucket_cursor INTO @curRn, @curBreakpoint;
  END
  CLOSE bucket_cursor;
  DEALLOCATE bucket_cursor;

  SET @agingBlock +=
    'CASE WHEN DATEDIFF(' + @unit + ', {DATECOL}, @adate) > ' + CAST(@lastBreakpoint AS NVARCHAR) + '
      THEN {AMT} ELSE 0 END AS aging_' + CAST(@bucketCount AS NVARCHAR) + '
    ';

  DECLARE @agingBlockSI  NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumn),  '{AMT}', 'ISNULL(si.balance_amount, 0)');
  DECLARE @agingBlockSAP NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnSAP), '{AMT}', '-ISNULL(sap.balance_amount, 0)');
  DECLARE @agingBlockSCM NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnSCM), '{AMT}', '-ISNULL(scm.balance_amount, 0)');
  DECLARE @agingBlockIP NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnIP), '{AMT}', '-ISNULL(ip.open_balance, ip.total_amount)');
  DECLARE @agingBlockIPBP NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnIP), '{AMT}', '-ISNULL(ipi.total_payment, 0)');
  DECLARE @agingBlockJE  NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnJE),  '{AMT}', '(ISNULL(jea.debit,0) - ISNULL(jea.credit,0))');

  -- =====================================================================
  -- Main dynamic SQL: 3 recordsets, same as before, with additional
  -- UNION ALL branches added to recordset 1 (line items) and the
  -- opening-balance calc in recordset 2.
  -- =====================================================================
  SET @sql = CAST('
    -- =================================================================
    -- Recordset 1: Line items across all customer-facing document types
    -- =================================================================

    -- Sales Invoice (existing, unchanged)
    SELECT
        c.code AS customer_code,
        c.name AS customer_name,
        c.id AS businessPartnerID,
        si.id,
        si.invoice_no AS doc_no,
        si.invoice_date AS doc_date,
        si.posting_date,
        si.due_date,
        pt.name AS payment_term,
        si.customer_ref_no,
		si.customer_order_no,
        ''Invoice'' AS type,
        si.total AS doc_total,
        ISNULL(si.balance_amount, 0) AS balance_due,
        ' AS NVARCHAR(MAX)) + @agingBlockSI + ',
        (SELECT CONCAT(first_name, '' '', last_name) FROM employee WHERE id = si.sales_emp_id) AS SalesPerson,
        (SELECT name FROM branch_details WHERE id = si.branch_showroom_id) AS BranchName,
        si.remarks
    FROM dbo.sales_invoice si
	INNER JOIN dbo.businesspartners c ON si.customer_id = c.id
	LEFT JOIN dbo.payment_terms pt ON pt.id = si.payment_term_id
	WHERE si.is_active = 1
      AND ISNULL(si.balance_amount, 0) != 0
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
	  AND (@branchId IS NULL OR c.branch_showroom_id = @branchId)
	  AND (@salesEmpId IS NULL OR si.sales_emp_id = @salesEmpId OR c.sales_emp_id = @salesEmpId)
      AND ' + @dateColumn + ' <= @adate

    UNION ALL
    -- Sales Advance Payment (unapplied portion, treated as a credit against receivable)
    SELECT
        c.code AS customer_code,
        c.name AS customer_name,
        c.id AS businessPartnerID,
        sap.id,
        sap.invoice_no AS doc_no,
        sap.invoice_date AS doc_date,
        sap.posting_date,
        sap.due_date,
        pt.name AS payment_term,
        sap.customer_ref_no,
		NULL AS customer_order_no,
        ''Advance Payment'' AS type,
        sap.total AS doc_total,
        -ISNULL(sap.balance_amount, 0) AS balance_due,
        ' + @agingBlockSAP + ',
        (SELECT CONCAT(first_name, '' '', last_name) FROM employee WHERE id = sap.sales_emp_id) AS SalesPerson,
        (SELECT name FROM branch_details WHERE id = sap.branch_id) AS BranchName,
        sap.remarks
    FROM dbo.sales_adv_pay sap
    INNER JOIN dbo.businesspartners c ON sap.customer_id = c.id
    LEFT JOIN dbo.payment_terms pt ON pt.id = sap.payment_term_id
    WHERE sap.is_active = 1
      AND ISNULL(sap.balance_amount, 0) != 0
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
	  AND (@branchId IS NULL OR c.branch_showroom_id = @branchId)
	  AND (@salesEmpId IS NULL OR sap.sales_emp_id = @salesEmpId OR c.sales_emp_id = @salesEmpId)
      AND ' + @dateColumnSAP + ' <= @adate

    UNION ALL
    -- Sales Credit Memo (unapplied portion, treated as a credit against receivable)
    SELECT
        c.code AS customer_code,
        c.name AS customer_name,
        c.id AS businessPartnerID,
        scm.id,
        scm.credit_no AS doc_no,
        scm.credit_date AS doc_date,
        scm.posting_date,
        scm.due_date,
        pt.name AS payment_term,
        scm.customer_ref_no,
		NULL AS customer_order_no,
        ''Credit Memo'' AS type,
        scm.total AS doc_total,
        -ISNULL(scm.balance_amount, 0) AS balance_due,
        ' + @agingBlockSCM + ',
        (SELECT CONCAT(first_name, '' '', last_name) FROM employee WHERE id = scm.sales_emp_id) AS SalesPerson,
        (SELECT name FROM branch_details WHERE id = scm.branch_showroom_id) AS BranchName,
        scm.remarks
    FROM dbo.sales_creditmemo scm
    INNER JOIN dbo.businesspartners c ON scm.customer_id = c.id
    LEFT JOIN dbo.payment_terms pt ON pt.id = scm.payment_term_id
    WHERE scm.is_active = 1
      AND ISNULL(scm.balance_amount, 0) != 0
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
	  AND (@branchId IS NULL OR c.branch_showroom_id = @branchId)
	  AND (@salesEmpId IS NULL OR scm.sales_emp_id = @salesEmpId OR c.sales_emp_id = @salesEmpId)
      AND ' + @dateColumnSCM + ' <= @adate

    UNION ALL
    -- Incoming Payment, on-account portion only (money received, not yet applied to any invoice)
    SELECT
        c.code AS customer_code,
        c.name AS customer_name,
        c.id AS businessPartnerID,
        ip.id,
        ip.incoming_no AS doc_no,
        ip.document_date AS doc_date,
        ip.posting_date,
        ip.due_date,
        NULL AS payment_term,
        ip.reference AS customer_ref_no,
		NULL AS customer_order_no,
        ''Incoming Payment (On Account)'' AS type,
        ip.total_amount AS doc_total,
        -ISNULL(ip.open_balance, 0) AS balance_due,
        ' + @agingBlockIP + ',
        (SELECT CONCAT(first_name, '' '', last_name) FROM employee WHERE id = ip.sales_emp_id) AS SalesPerson,
        (SELECT name FROM branch_details WHERE id = ip.branch_showroom_id) AS BranchName,
        ip.remarks
    FROM dbo.incoming_payments ip
    INNER JOIN dbo.businesspartners c ON ip.vendor_id = c.id
    WHERE ip.payment_on_account = 1
        AND ISNULL(ip.open_balance, ip.total_amount) != 0
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
	  AND (@branchId IS NULL OR c.branch_showroom_id = @branchId)
	  AND (@salesEmpId IS NULL OR ip.sales_emp_id = @salesEmpId OR c.sales_emp_id = @salesEmpId)
      AND ' + @dateColumnIP + ' <= @adate

    

   UNION ALL
-- Journal Entry, Direct JE postings against the customer
SELECT
    c.code AS customer_code,
    c.name AS customer_name,
    c.id AS businessPartnerID,
    je.id,
    CAST(je.journal_no AS NVARCHAR(50)) AS doc_no,
    je.document_date AS doc_date,
    je.posting_date,
    je.due_date,
    NULL AS payment_term,
    NULL AS customer_ref_no,
    NULL AS customer_order_no,
    ''Journal Entry'' AS type,
    je.total_amount AS doc_total,
    (ISNULL(jea.debit,0) - ISNULL(jea.credit,0)) AS balance_due,
    ' + @agingBlockJE + ',
    NULL AS SalesPerson,
    (SELECT name FROM branch_details WHERE id = je.branch_id) AS BranchName,
    CAST(je.remarks AS NVARCHAR(MAX)) AS remarks
FROM dbo.journal_entry je
INNER JOIN dbo.journal_entry_accounting jea ON je.id = jea.journal_id
INNER JOIN dbo.businesspartners c
    ON jea.gl_account_id = c.accounts_receivable_id
    OR jea.control_account_id = c.accounts_receivable_id
WHERE je.origin = ''JE''
  AND ISNULL(je.is_active, 1) = 1
  AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
  AND (@branchId IS NULL OR c.branch_showroom_id = @branchId)
  AND (@salesEmpId IS NULL OR c.sales_emp_id = @salesEmpId)
  AND ' + @dateColumnJE + ' <= @adate
    UNION ALL
    -- BP Opening balance dated within the report period (previously invisible
    -- anchor (< @fdate) nor covered by any other document-type branch)
    SELECT
        c.code AS customer_code,
        c.name AS customer_name,
        c.id AS businessPartnerID,
        bo.id,
        CAST(bo.id AS NVARCHAR(50)) AS doc_no,
        bo.document_date AS doc_date,
        bo.document_date AS posting_date,
        bo.document_date AS due_date,
        NULL AS payment_term,
        NULL AS customer_ref_no,
        NULL AS customer_order_no,
        ''Opening Balance'' AS type,
        bod.opening_balance AS doc_total,
        (bod.opening_balance - ISNULL((
            SELECT SUM(ipi.total_payment)
            FROM dbo.incoming_payments_items ipi
            WHERE ipi.document_type = ''Bp Opening''
              AND ipi.invoice_id = bo.id
        ), 0)) AS balance_due,
        ' + REPLACE(
              REPLACE(@agingBlock, '{DATECOL}', 'bo.document_date'),
              '{AMT}',
              '(bod.opening_balance - ISNULL((SELECT SUM(ipi2.total_payment) FROM dbo.incoming_payments_items ipi2 WHERE ipi2.document_type = ''Bp Opening'' AND ipi2.invoice_id = bo.id), 0))'
        ) + ',
        (SELECT CONCAT(first_name, '' '', last_name) FROM employee WHERE id = c.sales_emp_id) AS SalesPerson,
(SELECT name FROM branch_details WHERE id = c.branch_showroom_id) AS BranchName,
NULL AS remarks
FROM dbo.bp_opening_items bod
INNER JOIN dbo.bp_opening bo ON bod.bp_opening_id = bo.id
INNER JOIN dbo.businesspartners c ON bod.bp_id = c.id
    WHERE bo.is_active = 1
      AND ISNULL(bod.opening_balance, 0) != 0
      AND bo.document_date BETWEEN @fdate AND @tdate
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
      AND (@branchId IS NULL OR c.branch_showroom_id = @branchId)
	  AND (@salesEmpId IS NULL OR c.sales_emp_id = @salesEmpId)
      AND ISNULL(bod.opening_balance - ISNULL((
      SELECT SUM(ipi3.total_payment)
      FROM dbo.incoming_payments_items ipi3
      WHERE ipi3.document_type = ''Bp Opening''
        AND ipi3.invoice_id = bo.id
  ), 0), 0) != 0

    ORDER BY customer_code, doc_date;

    -- =================================================================
    -- Recordset 2: Opening balance per customer
    -- = latest BP Opening anchor (if any)
    --   + all SI/SAP/SCM/IP/JE amounts strictly before @fdate
    -- =================================================================
    ;WITH BPOpeningPayments AS (
    SELECT
        ipi.invoice_id AS bp_opening_id,   -- this is bp_opening.id (the header), NOT bp_opening_items.id
        SUM(ipi.total_payment) AS collected_amount
    FROM dbo.incoming_payments_items ipi
    INNER JOIN dbo.incoming_payments ipbp ON ipi.incoming_payment_id = ipbp.id
    WHERE ipi.document_type = ''Bp Opening''
      AND ' + @dateColumnIPBP + ' < @fdate
    GROUP BY ipi.invoice_id
),
BPAnchor AS (
    SELECT
        bod.bp_id,
        SUM(bod.opening_balance - ISNULL(bop.collected_amount, 0)) AS opening_balance
    FROM dbo.bp_opening_items bod
    INNER JOIN dbo.bp_opening bo ON bod.bp_opening_id = bo.id
    LEFT JOIN BPOpeningPayments bop ON bop.bp_opening_id = bo.id   -- join on header id
    WHERE bo.is_active = 1
      AND bo.document_date < @fdate
    GROUP BY bod.bp_id
),
LatestAnchor AS (
    SELECT bp_id, opening_balance
    FROM BPAnchor
)
    SELECT
        c.code AS customer_code,
        c.name AS customer_name,
        c.id AS businessPartnerID,
        ISNULL(la.opening_balance, 0) AS opening_balance,
        (SELECT CONCAT(first_name, '' '', last_name) FROM employee WHERE id = c.sales_emp_id) AS SalesPerson,
        (SELECT name FROM branch_details WHERE id = c.branch_showroom_id) AS BranchName
    FROM dbo.businesspartners c
    LEFT JOIN LatestAnchor la ON la.bp_id = c.id
    WHERE c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
    ;

    -- =================================================================
    -- Recordset 3: Invoice payment matching (existing, unchanged --
    -- still Sales Invoice specific, since this join is about matching
    -- an invoice to the incoming payment lines that settled it)
    -- =================================================================
    ;WITH InvoicePayments AS (
        SELECT
            ipi.invoice_id,
            ip.incoming_no,
            ip.id AS incoming_payment_id,
            ipi.total_payment,
            ROW_NUMBER() OVER (PARTITION BY ipi.invoice_id ORDER BY ip.posting_date DESC, ip.id DESC) AS rn
        FROM dbo.incoming_payments_items ipi
        INNER JOIN dbo.incoming_payments ip ON ipi.incoming_payment_id = ip.id
        INNER JOIN dbo.sales_invoice si3 ON ipi.invoice_id = si3.id
        WHERE si3.customer_id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
    )
    SELECT
        invoice_id,
        SUM(total_payment) AS collected_amount,
        MAX(CASE WHEN rn = 1 THEN incoming_no END) AS incoming_no,
        MAX(CASE WHEN rn = 1 THEN incoming_payment_id END) AS incoming_payment_id
    FROM InvoicePayments
    GROUP BY invoice_id;

    -- =================================================================
    -- Recordset 4: Incoming payments collected against BP Opening
    -- DURING the report period (@fdate..@tdate). This is merged into
    -- the "Opening Balance" summary row on the frontend, NOT added as
    -- its own document row.
    -- =================================================================
    SELECT
        c.code AS customer_code,
        SUM(ipi.total_payment) AS opening_balance_collected,
        MAX(ip.incoming_no) AS incoming_no,
        MAX(ip.id) AS incoming_payment_id
    FROM dbo.incoming_payments_items ipi
    INNER JOIN dbo.incoming_payments ip ON ipi.incoming_payment_id = ip.id
    INNER JOIN dbo.bp_opening bo ON bo.id = ipi.invoice_id
    INNER JOIN dbo.bp_opening_items boi ON boi.bp_opening_id = bo.id AND boi.bp_id = ip.vendor_id
    INNER JOIN dbo.businesspartners c ON c.id = ip.vendor_id
    WHERE ipi.document_type = ''Bp Opening''
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
      AND ' + @dateColumnIP + ' BETWEEN @fdate AND @tdate
      AND bo.document_date < @fdate
    GROUP BY c.code;
  ';                       -- <<< the ONE closing quote now goes here

  EXEC sp_executesql
    @sql,
    N'@fdate DATE, @tdate DATE, @adate DATE, @customerCodes NVARCHAR(MAX), @intervalType NVARCHAR(10), @branchId INT, @salesEmpId INT',
    @fdate = @fdate,
    @tdate = @tdate,
    @adate = @adate,
    @customerCodes = @customerCodes,
    @intervalType = @intervalType,
    @branchId = @branchId,
    @salesEmpId = @salesEmpId;
END;
	


USE [efs_live_db]
GO
/****** Object:  StoredProcedure [dbo].[sp_SalesEnquiryMonthlyReport]    Script Date: 21-08-2026 01:20:02 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
ALTER PROCEDURE [dbo].[sp_SalesEnquiryMonthlyReport]
(
    @FromDate DATE = NULL,
    @ToDate DATE = NULL,
    @SourceCode NVARCHAR(50) = NULL,
    @CompanyId INT = NULL,
    @CustomerId INT = NULL,
    @TeleCallerId INT = NULL,
    @SalesExecutiveId INT = NULL,
    @BranchShowroomId INT = NULL,
    @ProductId INT = NULL,
    @EnquiryBrand NVARCHAR(255) = NULL,
    @TeleCallerStatus NVARCHAR(255) = NULL,
    @ExecutiveStatus NVARCHAR(255) = NULL,
    @Search NVARCHAR(100) = NULL,
    @PageNumber INT = 1,
    @PageSize INT = 50
)
AS
BEGIN
    SET NOCOUNT ON;

    SELECT
        ROW_NUMBER() OVER (ORDER BY se.enquiry_date DESC, se.id DESC) AS sno,
        se.id,
        se.enquiry_no,
        se.enquiry_date AS [date],
        ISNULL(src.source, se.source) AS source,
        tc.name AS tele_caller,
        ISNULL(bp.name, se.name) AS customer_name,
        bp.mobile AS contact_no,
        ISNULL(bpa.city, ct.name) AS city,
        st.name AS state,
        se.status,
        CASE 
            WHEN se.type_of_call = 'International' THEN 'Commercial'
            ELSE se.type_of_call
        END AS type_of_call,
        ISNULL(epc.enquiry_product_name, se.enquiry_detail) AS product,
        se.enquiry_brand AS brand,
        se.forward,
        ISNULL(bd.name, br.branch_name) AS branch,
        cd.company_name AS company,
        exe.name AS executive,
        se.budget,
        se.next_followup_date,
        se.tele_caller_remarks,
        se.tele_caller_status,
        se.remarks,
        se.response,
        se.executive_status,
        se.narration AS executive_remarks,
        se.sr_visit,
                CASE 
            WHEN EXISTS (
                SELECT 1 FROM sales_quotation SQ
                INNER JOIN sales_orders_items SOI ON SOI.quotation_id = SQ.id
                INNER JOIN sales_orders SO ON SO.id = SOI.order_id AND SO.is_active = 1
                WHERE SQ.enquiry_id = se.id AND SQ.is_active = 1
            )
            THEN ISNULL(se.value, itemData.total_value)
            ELSE NULL
        END AS value,
        se.order_no,
        se.model_no AS model,
        se.reason_for_cancel,
        se.cold_before_price,
        se.lost_compet_price
    FROM sales_enquiry se
    LEFT JOIN businesspartners bp ON bp.id = se.customer_id
    LEFT JOIN (
        SELECT bp_id, city, city_id, state_id,
               ROW_NUMBER() OVER (
                   PARTITION BY bp_id 
                   ORDER BY CASE WHEN address_type = 'billing_address' THEN 0 ELSE 1 END, id
               ) AS rn
        FROM businesspartners_address
        WHERE is_active = 1
    ) bpa ON bpa.bp_id = bp.id AND bpa.rn = 1
    LEFT JOIN states st ON st.id = bpa.state_id
	LEFT JOIN city ct ON ct.id = bpa.city_id
    LEFT JOIN source src ON src.source_code = se.source
    LEFT JOIN (
        SELECT emp_id, name, 
               ROW_NUMBER() OVER (PARTITION BY emp_id ORDER BY id) AS rn
        FROM users
    ) tc ON tc.emp_id = se.tele_caller_id AND tc.rn = 1
    LEFT JOIN (
        SELECT emp_id, name, 
               ROW_NUMBER() OVER (PARTITION BY emp_id ORDER BY id) AS rn
        FROM users
    ) exe ON exe.emp_id = ISNULL(se.executive_id, se.sales_emp_id) AND exe.rn = 1
    LEFT JOIN branch br ON br.id = se.branch_id
    LEFT JOIN company_details cd ON cd.id = ISNULL(br.company_id, se.branch_id)
    LEFT JOIN branch_details bd ON bd.id = se.branch_showroom_id
    LEFT JOIN enquiry_product_code epc ON epc.id = se.enquiry_details_id

    OUTER APPLY (
        SELECT
            STRING_AGG(sei.item_no, ', ') AS item_products,
            SUM(ISNULL(sei.total, 0)) AS total_value
        FROM sales_enquiry_items sei
        WHERE sei.enquiry_id = se.id
    ) itemData

    WHERE
        ISNULL(se.is_active, 1) = 1
        AND (@FromDate IS NULL OR se.enquiry_date >= @FromDate)
        AND (@ToDate IS NULL OR se.enquiry_date <= @ToDate)
        AND (@SourceCode IS NULL OR @SourceCode = '' OR se.source = @SourceCode)
        AND (@CompanyId IS NULL OR ISNULL(br.company_id, se.branch_id) = @CompanyId)
        AND (@CustomerId IS NULL OR se.customer_id = @CustomerId)
        AND (@TeleCallerId IS NULL OR se.tele_caller_id = @TeleCallerId)
        AND (@SalesExecutiveId IS NULL OR ISNULL(se.executive_id, se.sales_emp_id) = @SalesExecutiveId)
        AND (@BranchShowroomId IS NULL OR se.branch_showroom_id = @BranchShowroomId)
        AND (@EnquiryBrand IS NULL OR @EnquiryBrand = '' OR se.enquiry_brand = @EnquiryBrand)
        AND (@TeleCallerStatus IS NULL OR @TeleCallerStatus = '' OR se.tele_caller_status = @TeleCallerStatus)
        AND (@ExecutiveStatus IS NULL OR @ExecutiveStatus = '' OR se.executive_status = @ExecutiveStatus)
        AND (@ProductId IS NULL OR se.enquiry_details_id = @ProductId)
        AND (
            @Search IS NULL OR @Search = ''
            OR se.enquiry_no LIKE '%' + @Search + '%'
            OR ISNULL(bp.name, se.name) LIKE '%' + @Search + '%'
            OR bp.mobile LIKE '%' + @Search + '%'
            OR se.status LIKE '%' + @Search + '%'
            OR se.type_of_call LIKE '%' + @Search + '%'
        )
    ORDER BY se.enquiry_date DESC, se.id DESC
    OFFSET CASE WHEN @PageSize = 0 THEN 0 ELSE (@PageNumber - 1) * @PageSize END ROWS
    FETCH NEXT CASE WHEN @PageSize = 0 THEN 2147483647 ELSE @PageSize END ROWS ONLY;

    SELECT COUNT(1) AS totalRecords
    FROM sales_enquiry se
    LEFT JOIN businesspartners bp ON bp.id = se.customer_id
    LEFT JOIN branch br ON br.id = se.branch_id
    WHERE
        ISNULL(se.is_active, 1) = 1
        AND (@FromDate IS NULL OR se.enquiry_date >= @FromDate)
        AND (@ToDate IS NULL OR se.enquiry_date <= @ToDate)
        AND (@SourceCode IS NULL OR @SourceCode = '' OR se.source = @SourceCode)
        AND (@CompanyId IS NULL OR ISNULL(br.company_id, se.branch_id) = @CompanyId)
        AND (@CustomerId IS NULL OR se.customer_id = @CustomerId)
        AND (@TeleCallerId IS NULL OR se.tele_caller_id = @TeleCallerId)
        AND (@SalesExecutiveId IS NULL OR ISNULL(se.executive_id, se.sales_emp_id) = @SalesExecutiveId)
        AND (@BranchShowroomId IS NULL OR se.branch_showroom_id = @BranchShowroomId)
        AND (@EnquiryBrand IS NULL OR @EnquiryBrand = '' OR se.enquiry_brand = @EnquiryBrand)
        AND (@TeleCallerStatus IS NULL OR @TeleCallerStatus = '' OR se.tele_caller_status = @TeleCallerStatus)
        AND (@ExecutiveStatus IS NULL OR @ExecutiveStatus = '' OR se.executive_status = @ExecutiveStatus)
        AND (
            @ProductId IS NULL
            OR EXISTS (
                SELECT 1
                FROM sales_enquiry_items sei2
                WHERE sei2.enquiry_id = se.id
                  AND sei2.item_id = @ProductId
            )
        )
        AND (
            @Search IS NULL OR @Search = ''
            OR se.enquiry_no LIKE '%' + @Search + '%'
            OR ISNULL(bp.name, se.name) LIKE '%' + @Search + '%'
            OR bp.mobile LIKE '%' + @Search + '%'
            OR se.status LIKE '%' + @Search + '%'
            OR se.type_of_call LIKE '%' + @Search + '%'
        );
END;



ALTER PROCEDURE [dbo].[sp_InsertItemsFromExcel]
    @records NVARCHAR(MAX),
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
        item_no NVARCHAR(255),
        description NVARCHAR(500),
        item_group NVARCHAR(255),
        sub_group_1 NVARCHAR(255),
        sub_group_2 NVARCHAR(255),
        sub_group_3 NVARCHAR(255),
        hsn_code NVARCHAR(50),
        msdc NVARCHAR(255),
        manufacturer NVARCHAR(255),
        manage_item_by NVARCHAR(255),
        preferred_vendor NVARCHAR(255),
        uom_code NVARCHAR(50),
        unit_price DECIMAL(18,2)
    );

    DECLARE @index INT = 0;
    DECLARE @total INT;
    DECLARE @item_no NVARCHAR(255);
    DECLARE @description NVARCHAR(500);
    DECLARE @item_group NVARCHAR(255);
    DECLARE @sub_group_1 NVARCHAR(255);
    DECLARE @sub_group_2 NVARCHAR(255);
    DECLARE @sub_group_3 NVARCHAR(255);
    DECLARE @hsn_code_val NVARCHAR(50);
    DECLARE @msdc_val NVARCHAR(255);
    DECLARE @manufacturer NVARCHAR(255);
    DECLARE @manage_item_by NVARCHAR(255);
    DECLARE @preferred_vendor NVARCHAR(255);
    DECLARE @uom_code NVARCHAR(50);
    DECLARE @unit_price DECIMAL(18,2);
    DECLARE @error_msg NVARCHAR(500);

    DECLARE @jsonTable TABLE (
        row_num INT IDENTITY(1,1),
        item_no NVARCHAR(255),
        description NVARCHAR(500),
        item_group NVARCHAR(255),
        sub_group_1 NVARCHAR(255),
        sub_group_2 NVARCHAR(255),
        sub_group_3 NVARCHAR(255),
        hsn_code NVARCHAR(50),
        msdc NVARCHAR(255),
        manufacturer NVARCHAR(255),
        manage_item_by NVARCHAR(255),
        preferred_vendor NVARCHAR(255),
        uom_code NVARCHAR(50),
        unit_price DECIMAL(18,2)
    );

    INSERT INTO @jsonTable (item_no, description, item_group, sub_group_1, sub_group_2, sub_group_3, hsn_code, msdc, manufacturer, manage_item_by, preferred_vendor, uom_code, unit_price)
    SELECT
        JSON_VALUE(value, '$.item_no'),
        JSON_VALUE(value, '$.description'),
        JSON_VALUE(value, '$.item_group'),
        JSON_VALUE(value, '$.sub_group_1'),
        JSON_VALUE(value, '$.sub_group_2'),
        JSON_VALUE(value, '$.sub_group_3'),
        JSON_VALUE(value, '$.hsn_code'),
        JSON_VALUE(value, '$.msdc'),
        JSON_VALUE(value, '$.manufacturer'),
        JSON_VALUE(value, '$.manage_item_by'),
        JSON_VALUE(value, '$.preferred_vendor'),
        JSON_VALUE(value, '$.uom_code'),
        TRY_CAST(JSON_VALUE(value, '$.unit_price') AS DECIMAL(18,2))
    FROM OPENJSON(@records);

    SET @total = (SELECT COUNT(*) FROM @jsonTable);

    WHILE @index < @total
    BEGIN
        SET @index = @index + 1;
        SET @error_msg = NULL;

        BEGIN TRY
            SELECT
                @item_no = item_no,
                @description = description,
                @item_group = item_group,
                @sub_group_1 = sub_group_1,
                @sub_group_2 = sub_group_2,
                @sub_group_3 = sub_group_3,
                @hsn_code_val = hsn_code,
                @msdc_val = msdc,
                @manufacturer = manufacturer,
                @manage_item_by = manage_item_by,
                @preferred_vendor = preferred_vendor,
                @uom_code = uom_code,
                @unit_price = unit_price
            FROM @jsonTable
            WHERE row_num = @index;

            IF @item_no IS NULL OR @item_no = ''
            BEGIN
                SET @error_msg = 'Item No is required';
                INSERT INTO @results (row_number, status, error_message, item_no, description, item_group, sub_group_1, sub_group_2, sub_group_3, hsn_code, msdc, manufacturer, manage_item_by, preferred_vendor, uom_code, unit_price)
                VALUES (@index, 'ERROR', @error_msg, @item_no, @description, @item_group, @sub_group_1, @sub_group_2, @sub_group_3, @hsn_code_val, @msdc_val, @manufacturer, @manage_item_by, @preferred_vendor, @uom_code, @unit_price);
                SET @error = @error + 1;
                CONTINUE;
            END

            IF @description IS NULL OR @description = ''
            BEGIN
                SET @error_msg = 'Description is required';
                INSERT INTO @results (row_number, status, error_message, item_no, description, item_group, sub_group_1, sub_group_2, sub_group_3, hsn_code, msdc, manufacturer, manage_item_by, preferred_vendor, uom_code, unit_price)
                VALUES (@index, 'ERROR', @error_msg, @item_no, @description, @item_group, @sub_group_1, @sub_group_2, @sub_group_3, @hsn_code_val, @msdc_val, @manufacturer, @manage_item_by, @preferred_vendor, @uom_code, @unit_price);
                SET @error = @error + 1;
                CONTINUE;
            END

            IF @unit_price IS NOT NULL AND @unit_price < 0
            BEGIN
                SET @error_msg = 'Unit Price cannot be negative';
                INSERT INTO @results (row_number, status, error_message, item_no, description, item_group, sub_group_1, sub_group_2, sub_group_3, hsn_code, msdc, manufacturer, manage_item_by, preferred_vendor, uom_code, unit_price)
                VALUES (@index, 'ERROR', @error_msg, @item_no, @description, @item_group, @sub_group_1, @sub_group_2, @sub_group_3, @hsn_code_val, @msdc_val, @manufacturer, @manage_item_by, @preferred_vendor, @uom_code, @unit_price);
                SET @error = @error + 1;
                CONTINUE;
            END

            DECLARE @exists BIT;
            SELECT @exists = CASE
                WHEN EXISTS (SELECT 1 FROM items WHERE item_no = @item_no)
                THEN 1 ELSE 0
            END;

            IF @exists = 1
            BEGIN
                SET @error_msg = 'Duplicate record: Item with same Item No already exists';
                INSERT INTO @results (row_number, status, error_message, item_no, description, item_group, sub_group_1, sub_group_2, sub_group_3, hsn_code, msdc, manufacturer, manage_item_by, preferred_vendor, uom_code, unit_price)
                VALUES (@index, 'DUPLICATE', @error_msg, @item_no, @description, @item_group, @sub_group_1, @sub_group_2, @sub_group_3, @hsn_code_val, @msdc_val, @manufacturer, @manage_item_by, @preferred_vendor, @uom_code, @unit_price);
                SET @error = @error + 1;
                CONTINUE;
            END

            DECLARE @item_group_id INT = NULL;
            IF @item_group IS NOT NULL AND @item_group != ''
            BEGIN
                SELECT @item_group_id = id FROM item_groups WHERE LTRIM(RTRIM(name)) = LTRIM(RTRIM(@item_group)) AND is_active = 1;
                IF @item_group_id IS NULL
                    SET @error_msg = CONCAT('Item Group not found: ', @item_group);
            END

            DECLARE @sub_group_1_id INT = NULL;
            IF @sub_group_1 IS NOT NULL AND @sub_group_1 != '' AND @error_msg IS NULL
            BEGIN
                SELECT @sub_group_1_id = id FROM sub_group_1 WHERE LTRIM(RTRIM(name)) = LTRIM(RTRIM(@sub_group_1)) AND is_active = 1;
                IF @sub_group_1_id IS NULL
                    SET @error_msg = CONCAT('Sub Group 1 not found: ', @sub_group_1);
            END

            DECLARE @sub_group_2_id INT = NULL;
            IF @sub_group_2 IS NOT NULL AND @sub_group_2 != '' AND @error_msg IS NULL
            BEGIN
                SELECT @sub_group_2_id = id FROM sub_group_2 WHERE LTRIM(RTRIM(name)) = LTRIM(RTRIM(@sub_group_2)) AND is_active = 1;
                IF @sub_group_2_id IS NULL
                    SET @error_msg = CONCAT('Sub Group 2 not found: ', @sub_group_2);
            END

            DECLARE @sub_group_3_id INT = NULL;
            IF @sub_group_3 IS NOT NULL AND @sub_group_3 != '' AND @error_msg IS NULL
            BEGIN
                SELECT @sub_group_3_id = id FROM sub_group_3 WHERE LTRIM(RTRIM(name)) = LTRIM(RTRIM(@sub_group_3)) AND is_active = 1;
                IF @sub_group_3_id IS NULL
                    SET @error_msg = CONCAT('Sub Group 3 not found: ', @sub_group_3);
            END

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
                WHERE LTRIM(RTRIM(hsn_code)) = LTRIM(RTRIM(@hsn_code_val)) AND is_active = 1;
                IF @hsn_code_id IS NULL
                    SET @error_msg = CONCAT('HSN Code not found: ', @hsn_code_val);
            END

            DECLARE @manufacturer_id INT = NULL;
            IF @manufacturer IS NOT NULL AND @manufacturer != '' AND @error_msg IS NULL
            BEGIN
                SELECT @manufacturer_id = id FROM manufacturers WHERE LTRIM(RTRIM(name)) = LTRIM(RTRIM(@manufacturer)) AND is_active = 1;
                IF @manufacturer_id IS NULL
                    SET @error_msg = CONCAT('Brand & Manufacturer not found: ', @manufacturer);
            END

            DECLARE @manage_item_by_id INT = NULL;
            IF @manage_item_by IS NOT NULL AND @manage_item_by != '' AND @error_msg IS NULL
            BEGIN
                SELECT @manage_item_by_id = id FROM manage_item_by WHERE LTRIM(RTRIM(name)) = LTRIM(RTRIM(@manage_item_by)) AND is_active = 1;
                IF @manage_item_by_id IS NULL
                    SET @error_msg = CONCAT('Manage Item By not found: ', @manage_item_by);
            END

            DECLARE @preferred_vendor_id INT = NULL;
            IF @preferred_vendor IS NOT NULL AND @preferred_vendor != '' AND @error_msg IS NULL
            BEGIN
                SELECT @preferred_vendor_id = id FROM businesspartners
                WHERE LTRIM(RTRIM(name)) = LTRIM(RTRIM(@preferred_vendor)) AND code1 = 'Supplier' AND is_active = 1;
                IF @preferred_vendor_id IS NULL
                    SET @error_msg = CONCAT('Preferred Vendor not found: ', @preferred_vendor);
            END

            DECLARE @uom_group_id INT = NULL;
            IF @uom_code IS NOT NULL AND @uom_code != '' AND @error_msg IS NULL
            BEGIN
                SELECT @uom_group_id = id FROM uom_groups WHERE LTRIM(RTRIM(name)) = LTRIM(RTRIM(@uom_code)) AND is_active = 1;
                IF @uom_group_id IS NULL
                    SET @error_msg = CONCAT('UOM Group not found: ', @uom_code);
            END

            IF @error_msg IS NOT NULL
            BEGIN
                INSERT INTO @results (row_number, status, error_message, item_no, description, item_group, sub_group_1, sub_group_2, sub_group_3, hsn_code, msdc, manufacturer, manage_item_by, preferred_vendor, uom_code, unit_price)
                VALUES (@index, 'ERROR', @error_msg, @item_no, @description, @item_group, @sub_group_1, @sub_group_2, @sub_group_3, @hsn_code_val, @msdc_val, @manufacturer, @manage_item_by, @preferred_vendor, @uom_code, @unit_price);
                SET @error = @error + 1;
                CONTINUE;
            END

            BEGIN TRANSACTION;

            DECLARE @item_id INT;

            INSERT INTO items (
                item_no, name, item_code, item_group_id, sub_group_1_id, sub_group_2_id, sub_group_3_id,
                hsn_code_id, hsn_code, hsn_description, manufacturer_id, msdc, manage_itemby_id,
                p_prefered_vendor_id, uom_group_id, unit_price, is_active, created_by, created_at
            ) VALUES (
                @item_no, @description, 'Manual', @item_group_id, @sub_group_1_id, @sub_group_2_id, @sub_group_3_id,
                @hsn_code_id, @hsn_code_db, @hsn_description, @manufacturer_id, @msdc_val, @manage_item_by_id,
                @preferred_vendor_id, @uom_group_id, @unit_price, 1, @user_id, GETDATE()
            );

            SET @item_id = SCOPE_IDENTITY();

            COMMIT TRANSACTION;

            INSERT INTO @results (row_number, status, item_id, error_message, item_no, description, item_group, sub_group_1, sub_group_2, sub_group_3, hsn_code, msdc, manufacturer, manage_item_by, preferred_vendor, uom_code, unit_price)
            VALUES (@index, 'SUCCESS', @item_id, NULL, @item_no, @description, @item_group, @sub_group_1, @sub_group_2, @sub_group_3, @hsn_code_val, @msdc_val, @manufacturer, @manage_item_by, @preferred_vendor, @uom_code, @unit_price);
            SET @success = @success + 1;

        END TRY
        BEGIN CATCH
            IF @@TRANCOUNT > 0
                ROLLBACK TRANSACTION;

            INSERT INTO @results (row_number, status, error_message, item_no, description, item_group, sub_group_1, sub_group_2, sub_group_3, hsn_code, msdc, manufacturer, manage_item_by, preferred_vendor, uom_code, unit_price)
            VALUES (@index, 'ERROR', ERROR_MESSAGE(), @item_no, @description, @item_group, @sub_group_1, @sub_group_2, @sub_group_3, @hsn_code_val, @msdc_val, @manufacturer, @manage_item_by, @preferred_vendor, @uom_code, @unit_price);
            SET @error = @error + 1;
        END CATCH
    END

    SET @success_count = @success;
    SET @error_count = @error;

    SET @results_json = (
        SELECT
            row_number, status, item_id, error_message, item_no, description, item_group,
            sub_group_1, sub_group_2, sub_group_3, hsn_code, msdc, manufacturer, manage_item_by,
            preferred_vendor, uom_code, unit_price
        FROM @results
        FOR JSON PATH
    );

    RETURN 0;
END



ALTER TABLE purchase_orders_items
ADD sailing_qty FLOAT NULL;




/****** Object:  StoredProcedure [dbo].[sp_InsertItemsFromExcel]    Script Date: 26-08-2026 12:05:18 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
ALTER PROCEDURE [dbo].[sp_InsertItemsFromExcel]
    @records NVARCHAR(MAX),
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
        item_no NVARCHAR(255),
        description NVARCHAR(500),
        item_group NVARCHAR(255),
        sub_group_1 NVARCHAR(255),
        sub_group_2 NVARCHAR(255),
        sub_group_3 NVARCHAR(255),
        hsn_code NVARCHAR(50),
        msdc NVARCHAR(255),
        manufacturer NVARCHAR(255),
        manage_item_by NVARCHAR(255),
        preferred_vendor NVARCHAR(255),
        uom_code NVARCHAR(50),
        unit_price DECIMAL(18,2)
    );

    DECLARE @index INT = 0;
    DECLARE @total INT;
    DECLARE @item_no NVARCHAR(255);
    DECLARE @description NVARCHAR(500);
    DECLARE @item_group NVARCHAR(255);
    DECLARE @sub_group_1 NVARCHAR(255);
    DECLARE @sub_group_2 NVARCHAR(255);
    DECLARE @sub_group_3 NVARCHAR(255);
    DECLARE @hsn_code_val NVARCHAR(50);
    DECLARE @msdc_val NVARCHAR(255);
    DECLARE @manufacturer NVARCHAR(255);
    DECLARE @manage_item_by NVARCHAR(255);
    DECLARE @preferred_vendor NVARCHAR(255);
    DECLARE @uom_code NVARCHAR(50);
    DECLARE @unit_price DECIMAL(18,2);
    DECLARE @installation_required BIT;
    DECLARE @item_listed NVARCHAR(50);
    DECLARE @i_gl_account_id INT;
    DECLARE @error_msg NVARCHAR(500);

    DECLARE @jsonTable TABLE (
        row_num INT IDENTITY(1,1),
        item_no NVARCHAR(255),
        description NVARCHAR(500),
        item_group NVARCHAR(255),
        sub_group_1 NVARCHAR(255),
        sub_group_2 NVARCHAR(255),
        sub_group_3 NVARCHAR(255),
        hsn_code NVARCHAR(50),
        msdc NVARCHAR(255),
        manufacturer NVARCHAR(255),
        manage_item_by NVARCHAR(255),
        preferred_vendor NVARCHAR(255),
        uom_code NVARCHAR(50),
        unit_price DECIMAL(18,2),
        installation_required BIT,
        item_listed NVARCHAR(50),
        i_gl_account_id INT
    );

    INSERT INTO @jsonTable (
        item_no, description, item_group, sub_group_1, sub_group_2, sub_group_3,
        hsn_code, msdc, manufacturer, manage_item_by, preferred_vendor, uom_code,
        unit_price, installation_required, item_listed, i_gl_account_id
    )
    SELECT
        JSON_VALUE(value, '$.item_no'),
        JSON_VALUE(value, '$.description'),
        JSON_VALUE(value, '$.item_group'),
        JSON_VALUE(value, '$.sub_group_1'),
        JSON_VALUE(value, '$.sub_group_2'),
        JSON_VALUE(value, '$.sub_group_3'),
        JSON_VALUE(value, '$.hsn_code'),
        JSON_VALUE(value, '$.msdc'),
        JSON_VALUE(value, '$.manufacturer'),
        JSON_VALUE(value, '$.manage_item_by'),
        JSON_VALUE(value, '$.preferred_vendor'),
        JSON_VALUE(value, '$.uom_code'),
        TRY_CAST(JSON_VALUE(value, '$.unit_price') AS DECIMAL(18,2)),
        ISNULL(TRY_CAST(JSON_VALUE(value, '$.installation_required') AS BIT), 0),
        ISNULL(JSON_VALUE(value, '$.item_listed'), '1,2,3'),
        ISNULL(TRY_CAST(JSON_VALUE(value, '$.i_gl_account_id') AS INT), 2)
    FROM OPENJSON(@records);

    SET @total = (SELECT COUNT(*) FROM @jsonTable);

    WHILE @index < @total
    BEGIN
        SET @index = @index + 1;
        SET @error_msg = NULL;

        BEGIN TRY
            SELECT
                @item_no = item_no,
                @description = description,
                @item_group = item_group,
                @sub_group_1 = sub_group_1,
                @sub_group_2 = sub_group_2,
                @sub_group_3 = sub_group_3,
                @hsn_code_val = hsn_code,
                @msdc_val = msdc,
                @manufacturer = manufacturer,
                @manage_item_by = manage_item_by,
                @preferred_vendor = preferred_vendor,
                @uom_code = uom_code,
                @unit_price = unit_price,
                @installation_required = installation_required,
                @item_listed = item_listed,
                @i_gl_account_id = i_gl_account_id
            FROM @jsonTable
            WHERE row_num = @index;

            IF @item_no IS NULL OR LTRIM(RTRIM(@item_no)) = ''
            BEGIN
                SET @error_msg = 'Item No is required';
                INSERT INTO @results (row_number, status, error_message, item_no, description, item_group, sub_group_1, sub_group_2, sub_group_3, hsn_code, msdc, manufacturer, manage_item_by, preferred_vendor, uom_code, unit_price)
                VALUES (@index, 'ERROR', @error_msg, @item_no, @description, @item_group, @sub_group_1, @sub_group_2, @sub_group_3, @hsn_code_val, @msdc_val, @manufacturer, @manage_item_by, @preferred_vendor, @uom_code, @unit_price);
                SET @error = @error + 1;
                CONTINUE;
            END

            IF @description IS NULL OR LTRIM(RTRIM(@description)) = ''
            BEGIN
                SET @error_msg = 'Description is required';
                INSERT INTO @results (row_number, status, error_message, item_no, description, item_group, sub_group_1, sub_group_2, sub_group_3, hsn_code, msdc, manufacturer, manage_item_by, preferred_vendor, uom_code, unit_price)
                VALUES (@index, 'ERROR', @error_msg, @item_no, @description, @item_group, @sub_group_1, @sub_group_2, @sub_group_3, @hsn_code_val, @msdc_val, @manufacturer, @manage_item_by, @preferred_vendor, @uom_code, @unit_price);
                SET @error = @error + 1;
                CONTINUE;
            END

            IF @unit_price IS NOT NULL AND @unit_price < 0
            BEGIN
                SET @error_msg = 'Unit Price cannot be negative';
                INSERT INTO @results (row_number, status, error_message, item_no, description, item_group, sub_group_1, sub_group_2, sub_group_3, hsn_code, msdc, manufacturer, manage_item_by, preferred_vendor, uom_code, unit_price)
                VALUES (@index, 'ERROR', @error_msg, @item_no, @description, @item_group, @sub_group_1, @sub_group_2, @sub_group_3, @hsn_code_val, @msdc_val, @manufacturer, @manage_item_by, @preferred_vendor, @uom_code, @unit_price);
                SET @error = @error + 1;
                CONTINUE;
            END

            -- Duplicate check against database
            DECLARE @exists BIT;
            SELECT @exists = CASE
                WHEN EXISTS (SELECT 1 FROM items WHERE LTRIM(RTRIM(item_no)) = LTRIM(RTRIM(@item_no)))
                THEN 1 ELSE 0
            END;

            IF @exists = 1
            BEGIN
                SET @error_msg = CONCAT('Duplicate record: Item with Item No ''', @item_no, ''' already exists');
                INSERT INTO @results (row_number, status, error_message, item_no, description, item_group, sub_group_1, sub_group_2, sub_group_3, hsn_code, msdc, manufacturer, manage_item_by, preferred_vendor, uom_code, unit_price)
                VALUES (@index, 'DUPLICATE', @error_msg, @item_no, @description, @item_group, @sub_group_1, @sub_group_2, @sub_group_3, @hsn_code_val, @msdc_val, @manufacturer, @manage_item_by, @preferred_vendor, @uom_code, @unit_price);
                SET @error = @error + 1;
                CONTINUE;
            END

            -- Duplicate check within same upload batch
            IF EXISTS (SELECT 1 FROM @results WHERE LTRIM(RTRIM(item_no)) = LTRIM(RTRIM(@item_no)) AND status = 'SUCCESS')
            BEGIN
                SET @error_msg = CONCAT('Duplicate record: Item No ''', @item_no, ''' duplicated in this Excel file');
                INSERT INTO @results (row_number, status, error_message, item_no, description, item_group, sub_group_1, sub_group_2, sub_group_3, hsn_code, msdc, manufacturer, manage_item_by, preferred_vendor, uom_code, unit_price)
                VALUES (@index, 'DUPLICATE', @error_msg, @item_no, @description, @item_group, @sub_group_1, @sub_group_2, @sub_group_3, @hsn_code_val, @msdc_val, @manufacturer, @manage_item_by, @preferred_vendor, @uom_code, @unit_price);
                SET @error = @error + 1;
                CONTINUE;
            END

            DECLARE @item_group_id INT = NULL;
            IF @item_group IS NOT NULL AND @item_group != ''
            BEGIN
                SELECT @item_group_id = id FROM item_groups WHERE LTRIM(RTRIM(name)) = LTRIM(RTRIM(@item_group)) AND is_active = 1;
                IF @item_group_id IS NULL
                    SET @error_msg = CONCAT('Item Group not found: ', @item_group);
            END

            DECLARE @sub_group_1_id INT = NULL;
            IF @sub_group_1 IS NOT NULL AND @sub_group_1 != '' AND @error_msg IS NULL
            BEGIN
                SELECT @sub_group_1_id = id FROM sub_group_1 WHERE LTRIM(RTRIM(name)) = LTRIM(RTRIM(@sub_group_1)) AND is_active = 1;
                IF @sub_group_1_id IS NULL
                    SET @error_msg = CONCAT('Sub Group 1 not found: ', @sub_group_1);
            END

            DECLARE @sub_group_2_id INT = NULL;
            IF @sub_group_2 IS NOT NULL AND @sub_group_2 != '' AND @error_msg IS NULL
            BEGIN
                SELECT @sub_group_2_id = id FROM sub_group_2 WHERE LTRIM(RTRIM(name)) = LTRIM(RTRIM(@sub_group_2)) AND is_active = 1;
                IF @sub_group_2_id IS NULL
                    SET @error_msg = CONCAT('Sub Group 2 not found: ', @sub_group_2);
            END

            DECLARE @sub_group_3_id INT = NULL;
            IF @sub_group_3 IS NOT NULL AND @sub_group_3 != '' AND @error_msg IS NULL
            BEGIN
                SELECT @sub_group_3_id = id FROM sub_group_3 WHERE LTRIM(RTRIM(name)) = LTRIM(RTRIM(@sub_group_3)) AND is_active = 1;
                IF @sub_group_3_id IS NULL
                    SET @error_msg = CONCAT('Sub Group 3 not found: ', @sub_group_3);
            END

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
                WHERE LTRIM(RTRIM(hsn_code)) = LTRIM(RTRIM(@hsn_code_val)) AND is_active = 1;
                IF @hsn_code_id IS NULL
                    SET @error_msg = CONCAT('HSN Code not found: ', @hsn_code_val);
            END

            DECLARE @manufacturer_id INT = NULL;
            IF @manufacturer IS NOT NULL AND @manufacturer != '' AND @error_msg IS NULL
            BEGIN
                SELECT @manufacturer_id = id FROM manufacturers WHERE LTRIM(RTRIM(name)) = LTRIM(RTRIM(@manufacturer)) AND is_active = 1;
                IF @manufacturer_id IS NULL
                    SET @error_msg = CONCAT('Brand & Manufacturer not found: ', @manufacturer);
            END

            DECLARE @manage_item_by_id INT = 1; -- Default to 1 ('None')
            IF @manage_item_by IS NOT NULL AND @manage_item_by != '' AND @error_msg IS NULL
            BEGIN
                SELECT @manage_item_by_id = id FROM manage_item_by WHERE LTRIM(RTRIM(name)) = LTRIM(RTRIM(@manage_item_by)) AND is_active = 1;
                IF @manage_item_by_id IS NULL
                    SET @manage_item_by_id = 1; -- Fallback to 'None'
            END

            DECLARE @preferred_vendor_id INT = NULL;
            IF @preferred_vendor IS NOT NULL AND @preferred_vendor != '' AND @error_msg IS NULL
            BEGIN
                SELECT @preferred_vendor_id = id FROM businesspartners
                WHERE (LTRIM(RTRIM(name)) = LTRIM(RTRIM(@preferred_vendor)) OR LTRIM(RTRIM(code)) = LTRIM(RTRIM(@preferred_vendor)))
                  AND code1 = 'Supplier' AND is_active = 1;
                IF @preferred_vendor_id IS NULL
                    SET @error_msg = CONCAT('Preferred Vendor not found: ', @preferred_vendor);
            END

            DECLARE @uom_group_id INT = NULL;
            IF @uom_code IS NOT NULL AND @uom_code != '' AND @error_msg IS NULL
            BEGIN
                SELECT @uom_group_id = id FROM uom_groups WHERE LTRIM(RTRIM(name)) = LTRIM(RTRIM(@uom_code)) AND is_active = 1;
                IF @uom_group_id IS NULL
                    SET @error_msg = CONCAT('UOM Group not found: ', @uom_code);
            END

            IF @error_msg IS NOT NULL
            BEGIN
                INSERT INTO @results (row_number, status, error_message, item_no, description, item_group, sub_group_1, sub_group_2, sub_group_3, hsn_code, msdc, manufacturer, manage_item_by, preferred_vendor, uom_code, unit_price)
                VALUES (@index, 'ERROR', @error_msg, @item_no, @description, @item_group, @sub_group_1, @sub_group_2, @sub_group_3, @hsn_code_val, @msdc_val, @manufacturer, @manage_item_by, @preferred_vendor, @uom_code, @unit_price);
                SET @error = @error + 1;
                CONTINUE;
            END

            BEGIN TRANSACTION;

            DECLARE @item_id INT;

            INSERT INTO items (
                item_no, name, item_code, item_group_id, sub_group_1_id, sub_group_2_id, sub_group_3_id,
                hsn_code_id, hsn_code, hsn_description, manufacturer_id, msdc, manage_itemby_id,
                p_prefered_vendor_id, uom_group_id, unit_price, item_listed, installation_required, i_gl_account_id,
                is_active, created_by, created_at
            ) VALUES (
                @item_no, @description, 'Manual', @item_group_id, @sub_group_1_id, @sub_group_2_id, @sub_group_3_id,
                @hsn_code_id, @hsn_code_db, @hsn_description, @manufacturer_id, @msdc_val, ISNULL(@manage_item_by_id, 1),
                @preferred_vendor_id, @uom_group_id, ISNULL(@unit_price, 0), ISNULL(@item_listed, '1,2,3'),
                ISNULL(@installation_required, 0), ISNULL(@i_gl_account_id, 2),
                1, @user_id, GETDATE()
            );

            SET @item_id = SCOPE_IDENTITY();

            COMMIT TRANSACTION;

            INSERT INTO @results (row_number, status, item_id, error_message, item_no, description, item_group, sub_group_1, sub_group_2, sub_group_3, hsn_code, msdc, manufacturer, manage_item_by, preferred_vendor, uom_code, unit_price)
            VALUES (@index, 'SUCCESS', @item_id, NULL, @item_no, @description, @item_group, @sub_group_1, @sub_group_2, @sub_group_3, @hsn_code_val, @msdc_val, @manufacturer, @manage_item_by, @preferred_vendor, @uom_code, @unit_price);
            SET @success = @success + 1;

        END TRY
        BEGIN CATCH
            IF @@TRANCOUNT > 0
                ROLLBACK TRANSACTION;

            INSERT INTO @results (row_number, status, error_message, item_no, description, item_group, sub_group_1, sub_group_2, sub_group_3, hsn_code, msdc, manufacturer, manage_item_by, preferred_vendor, uom_code, unit_price)
            VALUES (@index, 'ERROR', ERROR_MESSAGE(), @item_no, @description, @item_group, @sub_group_1, @sub_group_2, @sub_group_3, @hsn_code_val, @msdc_val, @manufacturer, @manage_item_by, @preferred_vendor, @uom_code, @unit_price);
            SET @error = @error + 1;
        END CATCH
    END

    SET @success_count = @success;
    SET @error_count = @error;

    SET @results_json = (
        SELECT
            row_number, status, item_id, error_message, item_no, description, item_group,
            sub_group_1, sub_group_2, sub_group_3, hsn_code, msdc, manufacturer, manage_item_by,
            preferred_vendor, uom_code, unit_price
        FROM @results
        FOR JSON PATH
    );

    RETURN 0;
END




/****** Object:  StoredProcedure [dbo].[GetBusinessPartnersWithContactPersons]    Script Date: 27-08-2026 05:46:20 PM ******/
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

        -- Step 1: Identify which BPs to fetch based on partner_type
        -- This avoids duplicate SELECT blocks entirely
        DECLARE @fetchAll BIT = 0;
        IF @partner_type IS NULL OR @partner_type = 'All'
            SET @fetchAll = 1;

        -- Step 2: Pre-aggregate contact persons ONCE across all BPs
        -- Instead of SQL running this subquery per row, we compute it once
        ;WITH ContactPersonsCTE AS (
            SELECT 
                cp.bp_id,
                (
                    SELECT 
                        cp2.*,
                        CONCAT(cp2.first_name, ' ', cp2.last_name) AS name
                    FROM bp_contact_person cp2
                    WHERE cp2.bp_id = cp.bp_id
                    FOR JSON PATH
                ) AS contact_persons_json
            FROM bp_contact_person cp
            GROUP BY cp.bp_id
        ),

        -- Step 3: Pre-aggregate addresses with city/state/country ONCE
        -- The nested city/state/country lookups are the biggest bottleneck
        AddressesCTE AS (
            SELECT 
                bpa.bp_id,
                (
                    SELECT 
                        bpa2.id,
                        bpa2.address_type,
                        bpa2.address,
                        bpa2.is_default,
                        bpa2.is_active,
                        bpa2.zip_code,
                        JSON_QUERY((
                            SELECT c.id, c.code, c.name, c.short_code, c.is_active
                            FROM city c
                            WHERE c.id = bpa2.city_id
                            FOR JSON PATH, WITHOUT_ARRAY_WRAPPER
                        )) AS city,
                        JSON_QUERY((
                            SELECT s.id, s.code, s.name, s.short_code, s.is_active, s.country_id
                            FROM states s
                            WHERE s.id = bpa2.state_id
                            FOR JSON PATH, WITHOUT_ARRAY_WRAPPER
                        )) AS state,
                        JSON_QUERY((
                            SELECT cnt.id, cnt.name, cnt.is_active
                            FROM country cnt
                            WHERE cnt.id = bpa2.country_id
                            FOR JSON PATH, WITHOUT_ARRAY_WRAPPER
                        )) AS country
                    FROM businesspartners_address bpa2
                    WHERE bpa2.bp_id = bpa.bp_id
                    FOR JSON PATH
                ) AS addresses_json
            FROM businesspartners_address bpa
            GROUP BY bpa.bp_id
        ),

		
        -- Step 4: Pre-aggregate branch showroom information from branch_details table
        BranchShowroomCTE AS (
            SELECT 
                bd.id AS branch_showroom_id,
                bd.code AS branch_showroom_code,
                bd.name AS branch_showroom_name,
                bd.is_active AS branch_is_active
            FROM branch_details bd
            WHERE bd.is_active = 1
        )

        -- Step 5: Single clean SELECT — join pre-aggregated data
        SELECT 
            bp.id,
            bp.code,
            bp.code1,
            bp.foreign_name,
            bp.group_id,
            bp.currency_id,
            bp.federal_tax_id,
            bp.telephone,
            bp.mobile,
            bp.fax,
            bp.email,
            bp.website,
            bp.password,
            bp.shippingtype_id,
            bp.industry_id,
            bp.businesspartner_type_id,
            bp.contact_person,
            bp.payment_terms_id,
            bp.interest_arrears,
            bp.price_list_id,
            bp.total_discount,
            bp.credit_limit,
            bp.commitment_limit,
            bp.dunning_term_id,
            bp.effective_discount_group_id,
            bp.effective_price_id,
            bp.bank_country_id,
            bp.bank_name,
            bp.bank_code,
            bp.account,
            bp.swift_code,
            bp.bank_account_name,
            bp.branch,
            bp.ctrl_int_id,
            bp.iban,
            bp.mandate_id,
            bp.signature_date,
            bp.credit_card_type_id,
            bp.credit_card_no,
            bp.exp_date,
            bp.id_no,
            bp.avg_delay,
            bp.priority_id,
            bp.default_iban,
            bp.holidays_id,
            bp.payment_dates,
            bp.hb_country_id,
            bp.hb_bank_id,
            bp.hb_account_no,
            bp.hb_branch,
            bp.hb_iban,
            bp.hb_swift_code,
            bp.hb_control_no,
            bp.reference_details,
            bp.payment_block,
            bp.payment_block_id,
            bp.single_payment,
            bp.collection_authorization,
            bp.bank_charges_allocation_code_id,
            bp.remarks,
            bp.is_active,
            bp.created_by,
            bp.created_at,
            bp.updated_by,
            bp.updated_at,
            bp.partner_type,
            bp.lead_time,
            bp.vat_no,
            bp.sales_emp_id,
            bp.cr_no,
            bp.accounts_downpayment_id,
            bp.accounts_receivable_id,
            ar.account_no   AS accounts_receivable_no,
            ar.account_name AS accounts_receivable_name,
            dp.account_no   AS accounts_downpayment_no,
            dp.account_name AS accounts_downpayment_name,
            bp.cr_expiry_date,
            bp.vat_expiry_date,
            bp.type_of_supply,
            bp.tax_applicable,
            bp.selected_level1_id,
            bp.selected_level2_id,
            bp.selected_level3_id,
            bp.selected_level4_id,
            bp.selected_level5_id,
            bp.ordering_no,
            bp.country_id,
            bp.salutation,  
            -- Add branch_showroom_id from the business partner table
            bp.branch_showroom_id,
            -- Add branch showroom details from the CTE
            bs.branch_showroom_code,
            bs.branch_showroom_name,
            bs.branch_is_active,
            LTRIM(RTRIM(
                CASE 
                    WHEN bp.salutation IS NOT NULL AND bp.salutation <> ''
                        THEN bp.salutation + '. ' + ISNULL(bp.name, '')
                    ELSE bp.name
                END
            )) AS name,
            ISNULL(cp.contact_persons_json, '[]')  AS contact_persons_json,
            ISNULL(addr.addresses_json,     '[]')  AS addresses_json
                FROM businesspartners bp
        LEFT JOIN ContactPersonsCTE cp   ON cp.bp_id  = bp.id
        LEFT JOIN AddressesCTE      addr ON addr.bp_id = bp.id
        LEFT JOIN BranchShowroomCTE bs   ON bs.branch_showroom_id = bp.branch_showroom_id
        LEFT JOIN chart_accounts    ar   ON ar.id = bp.accounts_receivable_id
        LEFT JOIN chart_accounts    dp   ON dp.id = bp.accounts_downpayment_id
        WHERE 
            @fetchAll = 1
            OR (@partner_type = 'supplier_vendor' AND bp.partner_type IN ('Supplier', 'Vendor'))
            OR bp.partner_type = @partner_type
        ORDER BY bp.name;  -- Added ORDER BY for consistent results

    END TRY
    BEGIN CATCH
        DECLARE @ErrorMessage  NVARCHAR(4000) = ERROR_MESSAGE();
        DECLARE @ErrorSeverity INT            = ERROR_SEVERITY();
        DECLARE @ErrorState    INT            = ERROR_STATE();
        RAISERROR(@ErrorMessage, @ErrorSeverity, @ErrorState);
    END CATCH
END


ALTER TABLE purchase_orders_items ADD ready_stock FLOAT NULL;



/****** Object:  StoredProcedure [dbo].[sp_GetGeneralLedgerReport]    Script Date: 31-08-2026 01:30:01 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
ALTER PROCEDURE [dbo].[sp_GetGeneralLedgerReport]
    -- Filter Parameters
    @FromDate DATE = NULL,
    @ToDate DATE = NULL,
    @DateType VARCHAR(20) = 'Document Date',
    @BusinessPartnerCode VARCHAR(50) = NULL,
    @BusinessPartnerName VARCHAR(255) = NULL,
    @SelectedPartners NVARCHAR(MAX) = NULL,
    @AccountCode VARCHAR(50) = NULL,
    @AccountName VARCHAR(255) = NULL,
    @SelectedAccounts NVARCHAR(MAX) = NULL,
    @TransactionCode VARCHAR(50) = NULL,
    @TransactionName VARCHAR(255) = NULL,
    @TransactionCodes NVARCHAR(MAX) = NULL,
    @VoucherType VARCHAR(50) = NULL,
    @ReconciliationStatus VARCHAR(20) = 'All',
    @SelectionCriteria VARCHAR(50) = NULL,
    @ViewMode VARCHAR(10) = 'Partner'   -- 'Partner' (default, unchanged) or 'Account'
AS
BEGIN
    SET NOCOUNT ON;

    -- =====================================================================
    -- 1. Parse Input Parameters
    -- =====================================================================

    DECLARE @PartnerIds TABLE (Id INT);
    IF @SelectedPartners IS NOT NULL AND @SelectedPartners <> '' AND @SelectedPartners <> 'null'
    BEGIN
        INSERT INTO @PartnerIds (Id)
        SELECT TRY_CONVERT(INT, LTRIM(RTRIM(value)))
        FROM STRING_SPLIT(@SelectedPartners, ',')
        WHERE TRY_CONVERT(INT, LTRIM(RTRIM(value))) IS NOT NULL;
    END;

    DECLARE @AccountIds TABLE (Id INT);
    IF @SelectedAccounts IS NOT NULL AND @SelectedAccounts <> '' AND @SelectedAccounts <> 'null'
    BEGIN
        INSERT INTO @AccountIds (Id)
        SELECT TRY_CONVERT(INT, LTRIM(RTRIM(value)))
        FROM STRING_SPLIT(@SelectedAccounts, ',')
        WHERE TRY_CONVERT(INT, LTRIM(RTRIM(value))) IS NOT NULL;
    END;

    DECLARE @TransactionCodeList TABLE (Code VARCHAR(50));
    IF @TransactionCodes IS NOT NULL AND @TransactionCodes <> '' AND @TransactionCodes <> 'null'
    BEGIN
        INSERT INTO @TransactionCodeList (Code)
        SELECT LTRIM(RTRIM(value))
        FROM STRING_SPLIT(@TransactionCodes, ',')
        WHERE LTRIM(RTRIM(value)) <> '';
    END;

    -- Clean up filters - ensure they're NULL if empty/placeholder
    IF @AccountCode = '' OR @AccountCode = 'null' SET @AccountCode = NULL;
    IF @AccountName = '' OR @AccountName = 'null' SET @AccountName = NULL;
    IF @BusinessPartnerCode = '' OR @BusinessPartnerCode = 'null' SET @BusinessPartnerCode = NULL;
    IF @BusinessPartnerName = '' OR @BusinessPartnerName = 'null' SET @BusinessPartnerName = NULL;
    IF @TransactionCode = '' OR @TransactionCode = 'null' SET @TransactionCode = NULL;
    IF @TransactionName = '' OR @TransactionName = 'null' SET @TransactionName = NULL;
    IF @VoucherType = '' OR @VoucherType = 'null' SET @VoucherType = NULL;

    -- =====================================================================
    -- 2. Get Customer/Vendor Account IDs (Accounts Receivable/Payable)
    -- =====================================================================

    SELECT id AS AccountId
    INTO #CustomerVendorAccounts
    FROM chart_accounts
    WHERE account_no LIKE '11%'
       OR account_no LIKE '12%'
       OR account_no LIKE '21%'
       OR account_no LIKE '22%'
       OR account_name LIKE '%receivable%'
       OR account_name LIKE '%payable%'
       OR account_name LIKE '%customer%'
       OR account_name LIKE '%vendor%'
       OR account_name LIKE '%debtor%'
       OR account_name LIKE '%creditor%';

    -- =====================================================================
    -- 3. CTE: Normalized Transactions
    -- =====================================================================

    SELECT * INTO #NormalizedTransactions FROM (
        -- Sales Invoice (SI)
        SELECT
            je.document_date AS DocumentDate,
            je.posting_date AS PostingDate,
            je.due_date AS DueDate,
            je.journal_no AS VoucherNumber,
            'Sales Invoice' AS VoucherType,
            'SI' AS TransactionCode,
            'Sales Invoice' AS TransactionName,
            bp.id AS PartnerId,
            bp.code AS PartnerCode,
            bp.name AS PartnerName,
            ca.account_no AS AccountCode,
            ca.account_name AS AccountName,
            ca.id AS AccountId,
            NULL AS OtherAccountId,
            CAST(si.invoice_no AS NVARCHAR(50)) AS ReferenceNumber,
            CAST(je.remarks AS NVARCHAR(MAX)) AS Narration,
            SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0)  ELSE 0 END) AS DebitAmount,
SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.credit,0) ELSE 0 END) AS CreditAmount,
SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0) - ISNULL(jea.credit,0) ELSE 0 END) AS NetAmount,
            SUM(ISNULL(jea.debit,0)) AS LineDebitAmount,
            SUM(ISNULL(jea.credit,0)) AS LineCreditAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineDebitAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineCreditAmount,
            si.total AS DocumentTotal,
            'sales_invoice' AS SourceTable,
            si.id AS SourceDocumentId,
            je.id AS JournalEntryId,
            MIN(jea.id) AS AccountingEntryId,
            NULL AS ReconciliationStatus,
            je.document_date AS SortDate,
            je.posting_date AS SortPostingDate,
            je.journal_no AS SortVoucherNumber,
            si.id AS SortDocumentId
        FROM sales_invoice si
        INNER JOIN journal_entry je ON si.journal_id = je.id
        INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
        LEFT JOIN chart_accounts ca ON jea.gl_account_id = ca.id
        INNER JOIN businesspartners bp ON si.customer_id = bp.id
        LEFT JOIN #CustomerVendorAccounts cva ON jea.gl_account_id = cva.AccountId
        WHERE je.is_active = 1
        GROUP BY
            je.document_date, je.posting_date, je.due_date, je.journal_no,
            bp.id, bp.code, bp.name, ca.account_no, ca.account_name, ca.id,
            si.invoice_no, CAST(je.remarks AS NVARCHAR(MAX)),
            si.total, si.id, je.id

        UNION ALL

        -- Sales Advance Payment (SAP) - Fixed to prevent double counting while keeping account
SELECT
    je.document_date AS DocumentDate,
    je.posting_date AS PostingDate,
    je.due_date AS DueDate,
    je.journal_no AS VoucherNumber,
    'Sales Advance Payment' AS VoucherType,
    'SAP' AS TransactionCode,
    'Sales Advance Payment' AS TransactionName,
    bp.id AS PartnerId,
    bp.code AS PartnerCode,
    bp.name AS PartnerName,
    -- Keep the account from customer
    ISNULL(ca_customer.account_no, '') AS AccountCode,
    ISNULL(ca_customer.account_name, '') AS AccountName,
    ISNULL(ca_customer.id, 0) AS AccountId,
    NULL AS OtherAccountId,
    CAST(sap.invoice_no AS NVARCHAR(50)) AS ReferenceNumber,
    CAST(COALESCE(MAX(CAST(je.remarks AS NVARCHAR(MAX))), 'Sales Advance Payment') AS NVARCHAR(MAX)) AS Narration,
    -- Use sap.total directly, not sum of bas_amount
    sap.total AS DebitAmount,
    0 AS CreditAmount,
    sap.total AS NetAmount,
    sap.total AS LineDebitAmount,
    CAST(0 AS DECIMAL(18,3)) AS LineCreditAmount,
    CAST(0 AS DECIMAL(18,3)) AS OtherLineDebitAmount,
    CAST(0 AS DECIMAL(18,3)) AS OtherLineCreditAmount,
    sap.total AS DocumentTotal,
    'sales_adv_pay' AS SourceTable,
    sap.id AS SourceDocumentId,
    je.id AS JournalEntryId,
    NULL AS AccountingEntryId,
    NULL AS ReconciliationStatus,
    je.document_date AS SortDate,
    je.posting_date AS SortPostingDate,
    je.journal_no AS SortVoucherNumber,
    sap.id AS SortDocumentId
FROM sales_adv_pay sap
INNER JOIN journal_entry je ON sap.journal_id = je.id
INNER JOIN businesspartners bp ON sap.customer_id = bp.id
LEFT JOIN chart_accounts ca_customer ON ca_customer.id = bp.accounts_receivable_id
WHERE je.is_active = 1
    AND sap.is_active = 1
    AND sap.total > 0
GROUP BY
    je.document_date, 
    je.posting_date, 
    je.due_date, 
    je.journal_no,
    bp.id, 
    bp.code, 
    bp.name, 
    sap.invoice_no, 
    sap.total, 
    sap.id, 
    je.id,
    ca_customer.account_no,
    ca_customer.account_name,
    ca_customer.id

	UNION ALL

        -- Sales Credit Memo (SCM) - Fixed with proper Account ID
SELECT
    je.document_date AS DocumentDate,
    je.posting_date AS PostingDate,
    je.due_date AS DueDate,
    je.journal_no AS VoucherNumber,
    'Sales Credit Memo' AS VoucherType,
    'SCM' AS TransactionCode,
    'Sales Credit Memo' AS TransactionName,
    bp.id AS PartnerId,
    bp.code AS PartnerCode,
    bp.name AS PartnerName,
    -- Get the account from the customer account
    ISNULL(ca_customer.account_no, '') AS AccountCode,
    ISNULL(ca_customer.account_name, '') AS AccountName,
    ISNULL(ca_customer.id, 0) AS AccountId,
    NULL AS OtherAccountId,
    CAST(scm.credit_no AS NVARCHAR(50)) AS ReferenceNumber,
    CAST(je.remarks AS NVARCHAR(MAX)) AS Narration,
    SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0) ELSE 0 END) AS DebitAmount,
SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.credit,0) ELSE 0 END) AS CreditAmount,
SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0) - ISNULL(jea.credit,0) ELSE 0 END) AS NetAmount,
    SUM(ISNULL(jea.debit,0)) AS LineDebitAmount,
    SUM(ISNULL(jea.credit,0)) AS LineCreditAmount,
    CAST(0 AS DECIMAL(18,3)) AS OtherLineDebitAmount,
    CAST(0 AS DECIMAL(18,3)) AS OtherLineCreditAmount,
    scm.total AS DocumentTotal,
    'sales_creditmemo' AS SourceTable,
    scm.id AS SourceDocumentId,
    je.id AS JournalEntryId,
    MIN(jea.id) AS AccountingEntryId,
    NULL AS ReconciliationStatus,
    je.document_date AS SortDate,
    je.posting_date AS SortPostingDate,
    je.journal_no AS SortVoucherNumber,
    scm.id AS SortDocumentId
FROM sales_creditmemo scm
INNER JOIN journal_entry je ON scm.journal_id = je.id
INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
LEFT JOIN chart_accounts ca ON jea.gl_account_id = ca.id
INNER JOIN businesspartners bp ON scm.customer_id = bp.id
LEFT JOIN chart_accounts ca_customer ON ca_customer.id = bp.accounts_receivable_id
LEFT JOIN #CustomerVendorAccounts cva ON jea.gl_account_id = cva.AccountId
WHERE je.is_active = 1
GROUP BY
    je.document_date, je.posting_date, je.due_date, je.journal_no,
    bp.id, bp.code, bp.name, 
    ca_customer.account_no, ca_customer.account_name, ca_customer.id,
    scm.credit_no, CAST(je.remarks AS NVARCHAR(MAX)),
    scm.total, scm.id, je.id

        UNION ALL

        -- Purchase Invoice (PI)
        SELECT
            je.document_date AS DocumentDate,
            je.posting_date AS PostingDate,
            je.due_date AS DueDate,
            je.journal_no AS VoucherNumber,
            'Purchase Invoice' AS VoucherType,
            'PI' AS TransactionCode,
            'Purchase Invoice' AS TransactionName,
            bp.id AS PartnerId,
            bp.code AS PartnerCode,
            bp.name AS PartnerName,
            ca.account_no AS AccountCode,
            ca.account_name AS AccountName,
            ca.id AS AccountId,
            NULL AS OtherAccountId,
            CAST(pi.invoice_no AS NVARCHAR(50)) AS ReferenceNumber,
            CAST(je.remarks AS NVARCHAR(MAX)) AS Narration,
            SUM(CASE WHEN cva.AccountId IS NOT NULL OR ca.id IS NULL THEN ISNULL(jea.debit,0)  ELSE 0 END) AS DebitAmount,
SUM(CASE WHEN cva.AccountId IS NOT NULL OR ca.id IS NULL THEN ISNULL(jea.credit,0) ELSE 0 END) AS CreditAmount,
SUM(CASE WHEN cva.AccountId IS NOT NULL OR ca.id IS NULL THEN ISNULL(jea.debit,0) - ISNULL(jea.credit,0) ELSE 0 END) AS NetAmount,
            SUM(ISNULL(jea.debit,0)) AS LineDebitAmount,
            SUM(ISNULL(jea.credit,0)) AS LineCreditAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineDebitAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineCreditAmount,
            pi.total AS DocumentTotal,
            'purchase_invoice' AS SourceTable,
            pi.id AS SourceDocumentId,
            je.id AS JournalEntryId,
            MIN(jea.id) AS AccountingEntryId,
            NULL AS ReconciliationStatus,
            je.document_date AS SortDate,
            je.posting_date AS SortPostingDate,
            je.journal_no AS SortVoucherNumber,
            pi.id AS SortDocumentId
        FROM purchase_invoice pi
        INNER JOIN journal_entry je ON pi.journal_id = je.id
        INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
        LEFT JOIN chart_accounts ca ON jea.gl_account_id = ca.id
        INNER JOIN businesspartners bp ON pi.vendor_id = bp.id
        LEFT JOIN #CustomerVendorAccounts cva ON jea.gl_account_id = cva.AccountId
        WHERE je.is_active = 1
        GROUP BY
            je.document_date, je.posting_date, je.due_date, je.journal_no,
            bp.id, bp.code, bp.name, ca.account_no, ca.account_name, ca.id,
            pi.invoice_no, CAST(je.remarks AS NVARCHAR(MAX)),
            pi.total, pi.id, je.id

        UNION ALL

        -- Purchase Credit Memo (PCM)
        SELECT
            je.document_date AS DocumentDate,
            je.posting_date AS PostingDate,
            je.due_date AS DueDate,
            je.journal_no AS VoucherNumber,
            'Purchase Credit Memo' AS VoucherType,
            'PCM' AS TransactionCode,
            'Purchase Credit Memo' AS TransactionName,
            bp.id AS PartnerId,
            bp.code AS PartnerCode,
            bp.name AS PartnerName,
            ca.account_no AS AccountCode,
            ca.account_name AS AccountName,
            ca.id AS AccountId,
            NULL AS OtherAccountId,
            CAST(pcm.credit_no AS NVARCHAR(50)) AS ReferenceNumber,
            CAST(je.remarks AS NVARCHAR(MAX)) AS Narration,
           SUM(CASE WHEN cva.AccountId IS NOT NULL OR ca.id IS NULL THEN ISNULL(jea.debit,0)  ELSE 0 END) AS DebitAmount,
SUM(CASE WHEN cva.AccountId IS NOT NULL OR ca.id IS NULL THEN ISNULL(jea.credit,0) ELSE 0 END) AS CreditAmount,
SUM(CASE WHEN cva.AccountId IS NOT NULL OR ca.id IS NULL THEN ISNULL(jea.debit,0) - ISNULL(jea.credit,0) ELSE 0 END) AS NetAmount,
            SUM(ISNULL(jea.debit,0)) AS LineDebitAmount,
            SUM(ISNULL(jea.credit,0)) AS LineCreditAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineDebitAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineCreditAmount,
            pcm.total AS DocumentTotal,
            'purchase_creditmemo' AS SourceTable,
            pcm.id AS SourceDocumentId,
            je.id AS JournalEntryId,
            MIN(jea.id) AS AccountingEntryId,
            NULL AS ReconciliationStatus,
            je.document_date AS SortDate,
            je.posting_date AS SortPostingDate,
            je.journal_no AS SortVoucherNumber,
            pcm.id AS SortDocumentId
        FROM purchase_creditmemo pcm
        INNER JOIN journal_entry je ON pcm.journal_id = je.id
        INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
        LEFT JOIN chart_accounts ca ON jea.gl_account_id = ca.id
        INNER JOIN businesspartners bp ON pcm.vendor_id = bp.id
        LEFT JOIN #CustomerVendorAccounts cva ON jea.gl_account_id = cva.AccountId
        WHERE je.is_active = 1
        GROUP BY
            je.document_date, je.posting_date, je.due_date, je.journal_no,
            bp.id, bp.code, bp.name, ca.account_no, ca.account_name, ca.id,
            pcm.credit_no, CAST(je.remarks AS NVARCHAR(MAX)),
            pcm.total, pcm.id, je.id

        UNION ALL

        -- Incoming Payments (IP) - Fixed with proper Account ID
SELECT
    je.document_date AS DocumentDate,
    je.posting_date AS PostingDate,
    je.due_date AS DueDate,
    je.journal_no AS VoucherNumber,
    'Incoming Payment' AS VoucherType,
    'IP' AS TransactionCode,
    'Incoming Payment' AS TransactionName,
    bp.id AS PartnerId,
    bp.code AS PartnerCode,
    bp.name AS PartnerName,
    -- Get the account from the customer account
    ISNULL(ca_customer.account_no, '') AS AccountCode,
    ISNULL(ca_customer.account_name, '') AS AccountName,
    ISNULL(ca_customer.id, 0) AS AccountId,
    MAX(CASE WHEN jea.gl_account_id <> ISNULL(bp.accounts_receivable_id, -1) THEN jea.gl_account_id END) AS OtherAccountId,
    CAST(ip.incoming_no AS NVARCHAR(50)) AS ReferenceNumber,
    CAST(COALESCE(ip.remarks, je.remarks, ip.journal_remarks) AS NVARCHAR(MAX)) AS Narration,
    SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0) ELSE 0 END) AS DebitAmount,
SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.credit,0) ELSE 0 END) AS CreditAmount,
SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0) - ISNULL(jea.credit,0) ELSE 0 END) AS NetAmount,
    SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0) ELSE 0 END) AS LineDebitAmount,
    SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.credit,0) ELSE 0 END) AS LineCreditAmount,
    SUM(CASE WHEN jea.gl_account_id <> ISNULL(bp.accounts_receivable_id,-1) THEN ISNULL(jea.debit,0) ELSE 0 END) AS OtherLineDebitAmount,
    SUM(CASE WHEN jea.gl_account_id <> ISNULL(bp.accounts_receivable_id,-1) THEN ISNULL(jea.credit,0) ELSE 0 END) AS OtherLineCreditAmount,
    ip.total_amount AS DocumentTotal,
    'incoming_payments' AS SourceTable,
    ip.id AS SourceDocumentId,
    je.id AS JournalEntryId,
    MIN(jea.id) AS AccountingEntryId,
    NULL AS ReconciliationStatus,
    je.document_date AS SortDate,
    je.posting_date AS SortPostingDate,
    je.journal_no AS SortVoucherNumber,
    ip.id AS SortDocumentId
FROM incoming_payments ip
INNER JOIN journal_entry je ON ip.transaction_no = je.id
INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
LEFT JOIN chart_accounts ca ON jea.gl_account_id = ca.id
INNER JOIN businesspartners bp ON ip.vendor_id = bp.id
LEFT JOIN chart_accounts ca_customer ON ca_customer.id = bp.accounts_receivable_id
LEFT JOIN #CustomerVendorAccounts cva ON jea.gl_account_id = cva.AccountId
WHERE je.is_active = 1
GROUP BY
    je.document_date, je.posting_date, je.due_date, je.journal_no,
    bp.id, bp.code, bp.name, 
    ca_customer.account_no, ca_customer.account_name, ca_customer.id,
    ip.incoming_no, CAST(COALESCE(ip.remarks, je.remarks, ip.journal_remarks) AS NVARCHAR(MAX)),
    ip.total_amount, ip.id, je.id

        UNION ALL

        -- Outgoing Payments (OP) - Fixed with proper Account ID
SELECT
    je.document_date AS DocumentDate,
    je.posting_date AS PostingDate,
    je.due_date AS DueDate,
    je.journal_no AS VoucherNumber,
    'Outgoing Payment' AS VoucherType,
    'OP' AS TransactionCode,
    'Outgoing Payment' AS TransactionName,
    bp.id AS PartnerId,
    bp.code AS PartnerCode,
    bp.name AS PartnerName,
    -- Get the account from the customer account
    ISNULL(ca_customer.account_no, '') AS AccountCode,
    ISNULL(ca_customer.account_name, '') AS AccountName,
    ISNULL(ca_customer.id, 0) AS AccountId,
    MAX(CASE WHEN jea.gl_account_id <> ISNULL(bp.accounts_receivable_id, -1) THEN jea.gl_account_id END) AS OtherAccountId,
    CAST(op.outgoing_no AS NVARCHAR(50)) AS ReferenceNumber,
    CAST(COALESCE(op.remarks, je.remarks, op.journal_remarks) AS NVARCHAR(MAX)) AS Narration,
    SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0) ELSE 0 END) AS DebitAmount,
SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.credit,0) ELSE 0 END) AS CreditAmount,
SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0) - ISNULL(jea.credit,0) ELSE 0 END) AS NetAmount,
    SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0) ELSE 0 END) AS LineDebitAmount,
    SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.credit,0) ELSE 0 END) AS LineCreditAmount,
    SUM(CASE WHEN jea.gl_account_id <> ISNULL(bp.accounts_receivable_id,-1) THEN ISNULL(jea.debit,0) ELSE 0 END) AS OtherLineDebitAmount,
    SUM(CASE WHEN jea.gl_account_id <> ISNULL(bp.accounts_receivable_id,-1) THEN ISNULL(jea.credit,0) ELSE 0 END) AS OtherLineCreditAmount,
    op.total_amount AS DocumentTotal,
    'outgoing_payments' AS SourceTable,
    op.id AS SourceDocumentId,
    je.id AS JournalEntryId,
    MIN(jea.id) AS AccountingEntryId,
    NULL AS ReconciliationStatus,
    je.document_date AS SortDate,
    je.posting_date AS SortPostingDate,
    je.journal_no AS SortVoucherNumber,
    op.id AS SortDocumentId
FROM outgoing_payments op
INNER JOIN journal_entry je ON op.transaction_no = je.id
INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
LEFT JOIN chart_accounts ca ON jea.gl_account_id = ca.id
INNER JOIN businesspartners bp ON op.vendor_id = bp.id
LEFT JOIN chart_accounts ca_customer ON ca_customer.id = bp.accounts_receivable_id
LEFT JOIN #CustomerVendorAccounts cva ON jea.gl_account_id = cva.AccountId
WHERE je.is_active = 1
GROUP BY
    je.document_date, je.posting_date, je.due_date, je.journal_no,
    bp.id, bp.code, bp.name,
    ca_customer.account_no, ca_customer.account_name, ca_customer.id,
    op.outgoing_no, CAST(COALESCE(op.remarks, je.remarks, op.journal_remarks) AS NVARCHAR(MAX)),
    op.total_amount, op.id, je.id

        UNION ALL

        -- Journal Entry (JE)
        SELECT
            je.document_date AS DocumentDate,
            je.posting_date AS PostingDate,
            je.due_date AS DueDate,
            je.journal_no AS VoucherNumber,
            'Journal Entry' AS VoucherType,
            'JE' AS TransactionCode,
            'Journal Entry' AS TransactionName,
            bp.id AS PartnerId,
            bp.code AS PartnerCode,
            bp.name AS PartnerName,
            ca.account_no AS AccountCode,
            ca.account_name AS AccountName,
            ca.id AS AccountId,
            NULL AS OtherAccountId,
            CAST(je.journal_no AS NVARCHAR(50)) AS ReferenceNumber,
            CAST(je.remarks AS NVARCHAR(MAX)) AS Narration,
            SUM(ISNULL(jea.debit, 0)) AS DebitAmount,
            SUM(ISNULL(jea.credit, 0)) AS CreditAmount,
            SUM(ISNULL(jea.debit, 0) - ISNULL(jea.credit, 0)) AS NetAmount,
            SUM(ISNULL(jea.debit,0)) AS LineDebitAmount,
            SUM(ISNULL(jea.credit,0)) AS LineCreditAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineDebitAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineCreditAmount,
            NULL AS DocumentTotal,
            'journal_entry' AS SourceTable,
            je.id AS SourceDocumentId,
            je.id AS JournalEntryId,
            MIN(jea.id) AS AccountingEntryId,
            NULL AS ReconciliationStatus,
            je.document_date AS SortDate,
            je.posting_date AS SortPostingDate,
            je.journal_no AS SortVoucherNumber,
            je.id AS SortDocumentId
        FROM journal_entry je
        INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
        LEFT JOIN chart_accounts ca ON jea.gl_account_id = ca.id
        INNER JOIN businesspartners bp ON jea.gl_account_id = bp.id
        WHERE 
            je.origin = 'JE'
            AND jea.remarks IS NOT NULL
            AND (
                UPPER(CONVERT(NVARCHAR(MAX), jea.remarks)) LIKE '%CUSTOMER%' 
                OR UPPER(CONVERT(NVARCHAR(MAX), jea.remarks)) LIKE '%VENDOR%' 
                OR UPPER(CONVERT(NVARCHAR(MAX), jea.remarks)) LIKE '%SUPPLIER%'
            )
        GROUP BY
            je.document_date, je.posting_date, je.due_date, je.journal_no,
            ca.account_no, ca.account_name, ca.id,
            CAST(je.remarks AS NVARCHAR(MAX)), je.id,
            bp.id, bp.code, bp.name

        UNION ALL

        -- Contra Entry (CE)
        SELECT
            c.document_date AS DocumentDate,
            c.posting_date AS PostingDate,
            c.due_date AS DueDate,
            c.contra_no AS VoucherNumber,
            'Contra Entry' AS VoucherType,
            'CE' AS TransactionCode,
            'Contra Entry' AS TransactionName,
            NULL AS PartnerId,
            NULL AS PartnerCode,
            NULL AS PartnerName,
            ca.account_no AS AccountCode,
            ca.account_name AS AccountName,
            ca.id AS AccountId,
            NULL AS OtherAccountId,
            CAST(c.contra_no AS NVARCHAR(50)) AS ReferenceNumber,
            CAST(c.remarks AS NVARCHAR(MAX)) AS Narration,
            SUM(CASE WHEN cva.AccountId IS NOT NULL THEN ISNULL(cacc.debit,0)  ELSE 0 END) AS DebitAmount,
            SUM(CASE WHEN cva.AccountId IS NOT NULL THEN ISNULL(cacc.credit,0) ELSE 0 END) AS CreditAmount,
            SUM(CASE WHEN cva.AccountId IS NOT NULL THEN ISNULL(cacc.debit,0) - ISNULL(cacc.credit,0) ELSE 0 END) AS NetAmount,
            SUM(ISNULL(cacc.debit,0)) AS LineDebitAmount,
            SUM(ISNULL(cacc.credit,0)) AS LineCreditAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineDebitAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineCreditAmount,
            NULL AS DocumentTotal,
            'contra' AS SourceTable,
            c.id AS SourceDocumentId,
            c.id AS JournalEntryId,
            MIN(cacc.id) AS AccountingEntryId,
            NULL AS ReconciliationStatus,
            c.document_date AS SortDate,
            c.posting_date AS SortPostingDate,
            c.contra_no AS SortVoucherNumber,
            c.id AS SortDocumentId
        FROM contra c
        INNER JOIN contra_accounting cacc ON c.id = cacc.contra_id
        INNER JOIN chart_accounts ca ON cacc.gl_account_id = ca.id
        LEFT JOIN #CustomerVendorAccounts cva ON cacc.gl_account_id = cva.AccountId
        WHERE c.is_active = 1
        GROUP BY
            c.document_date, c.posting_date, c.due_date, c.contra_no,
            ca.account_no, ca.account_name, ca.id,
            CAST(c.remarks AS NVARCHAR(MAX)), c.id

        UNION ALL

        -- Business Partner Opening Balance (BOB)
        SELECT
            bo.document_date AS DocumentDate,
            bo.posting_date AS PostingDate,
            boi.due_date AS DueDate,
            je.journal_no AS VoucherNumber,
            'BP Opening Balance' AS VoucherType,
            'BOB' AS TransactionCode,
            'BP Opening Balance' AS TransactionName,
            boi.bp_id AS PartnerId,
            boi.bp_code AS PartnerCode,
            boi.bp_name AS PartnerName,
            bo.opening_balance_account_no AS AccountCode,
            bo.opening_balance_account_name AS AccountName,
            bo.opening_balance_account_id AS AccountId,
            NULL AS OtherAccountId,
            CAST(boi.invoice_no AS NVARCHAR(50)) AS ReferenceNumber,
            CAST(ISNULL(boi.remarks, bo.remarks) AS NVARCHAR(MAX)) AS Narration,
            CASE WHEN boi.opening_balance > 0 THEN boi.opening_balance ELSE 0 END AS DebitAmount,
            CASE WHEN boi.opening_balance < 0 THEN ABS(boi.opening_balance) ELSE 0 END AS CreditAmount,
            boi.opening_balance AS NetAmount,
            CASE WHEN boi.opening_balance > 0 THEN boi.opening_balance ELSE 0 END AS LineDebitAmount,
            CASE WHEN boi.opening_balance < 0 THEN ABS(boi.opening_balance) ELSE 0 END AS LineCreditAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineDebitAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineCreditAmount,
            boi.opening_balance AS DocumentTotal,
            'bp_opening' AS SourceTable,
            boi.id AS SourceDocumentId,
            bo.journal_id AS JournalEntryId,
            NULL AS AccountingEntryId,
            NULL AS ReconciliationStatus,
            bo.document_date AS SortDate,
            bo.posting_date AS SortPostingDate,
            je.journal_no AS SortVoucherNumber,
            boi.id AS SortDocumentId
        FROM bp_opening_items boi
        INNER JOIN bp_opening bo ON boi.bp_opening_id = bo.id
        LEFT JOIN journal_entry je ON bo.journal_id = je.id
        WHERE bo.is_active = 1
    ) AS nt_src;

    -- =====================================================================
    -- 4. Get BP Opening Balance ANCHOR (STRICTLY BEFORE FromDate)
    --    FIX: changed <= to <  so the anchor never sits ON the FromDate
    --    itself. Otherwise, when FromDate advances onto the anchor's own
    --    date, the anchor keeps being re-selected and the balance appears
    --    "frozen" instead of moving forward with new transactions.
    -- =====================================================================

    IF @ViewMode = 'Partner'
	BEGIN
		WITH BPOpeningBalances AS (
        SELECT
            bod.bp_id AS PartnerId,
            bod.opening_balance AS OpeningBalance,
            CASE @DateType
                WHEN 'Document Date' THEN bo.document_date
                WHEN 'Posting Date' THEN bo.posting_date
                WHEN 'Due Date' THEN bod.due_date
                ELSE bo.document_date
            END AS AnchorDate,
            ROW_NUMBER() OVER (
                PARTITION BY bod.bp_id
                ORDER BY
                    CASE @DateType
                        WHEN 'Document Date' THEN bo.document_date
                        WHEN 'Posting Date' THEN bo.posting_date
                        WHEN 'Due Date' THEN bod.due_date
                        ELSE bo.document_date
                    END DESC
            ) AS rn
        FROM bp_opening_items bod
        INNER JOIN bp_opening bo ON bod.bp_opening_id = bo.id
        WHERE bo.is_active = 1
            AND (
                (@DateType = 'Document Date' AND bo.document_date < @FromDate)
                OR (@DateType = 'Posting Date' AND bo.posting_date < @FromDate)
                OR (@DateType = 'Due Date' AND bod.due_date < @FromDate)
            )
    ),


     -- =====================================================================
    -- 5. Most recent BP Opening Balance (anchor) per partner
    -- =====================================================================

    LatestBPOpeningBalances AS (
        SELECT PartnerId, OpeningBalance, AnchorDate
        FROM BPOpeningBalances
        WHERE rn = 1
    ),

   -- =====================================================================
    -- 6. Unified per-partner ledger: anchor opening balance + every
    --    qualifying transaction, so we can compute ONE continuous running
    --    balance instead of an anchor+gap split (which was silently
    --    resolving to 0 and freezing the opening balance).
    -- =====================================================================

    UnifiedPartnerLedger AS (
        -- the BP Opening anchor itself, as a synthetic "day zero" entry
        SELECT
            lob.PartnerId,
            lob.AnchorDate AS EventDate,
            lob.OpeningBalance AS NetAmount,
            0 AS SortPriority          -- anchor sorts before same-day txns
        FROM LatestBPOpeningBalances lob

        UNION ALL

        -- every transaction that would ever affect this partner's balance,
        -- same filters as FilteredTransactions, but with NO date-range cap
        SELECT
            nt.PartnerId,
            CASE @DateType
                WHEN 'Document Date' THEN nt.DocumentDate
                WHEN 'Posting Date'  THEN nt.PostingDate
                WHEN 'Due Date'      THEN nt.DueDate
                ELSE nt.DocumentDate
            END AS EventDate,
            nt.NetAmount,
            1 AS SortPriority
        FROM #NormalizedTransactions nt
        WHERE nt.PartnerId IS NOT NULL
            AND nt.SourceTable <> 'bp_opening'
            AND (@BusinessPartnerCode IS NULL OR nt.PartnerCode = @BusinessPartnerCode)
            AND (@BusinessPartnerName IS NULL OR nt.PartnerName LIKE '%' + @BusinessPartnerName + '%')
            AND (NOT EXISTS (SELECT 1 FROM @PartnerIds) OR nt.PartnerId IN (SELECT Id FROM @PartnerIds))
            AND (@AccountCode IS NULL OR EXISTS (SELECT 1 FROM @AccountIds) OR nt.AccountCode = @AccountCode)
            AND (@AccountName IS NULL OR EXISTS (SELECT 1 FROM @AccountIds) OR nt.AccountName LIKE '%' + @AccountName + '%')
            AND (NOT EXISTS (SELECT 1 FROM @AccountIds) OR nt.AccountId IN (SELECT Id FROM @AccountIds) OR nt.OtherAccountId IN (SELECT Id FROM @AccountIds))
            AND (@TransactionCode IS NULL OR nt.TransactionCode = @TransactionCode)
            AND (@TransactionName IS NULL OR nt.TransactionName LIKE '%' + @TransactionName + '%')
            AND (NOT EXISTS (SELECT 1 FROM @TransactionCodeList) OR nt.TransactionCode IN (SELECT Code FROM @TransactionCodeList))
            AND (@VoucherType IS NULL OR nt.VoucherType = @VoucherType)
    ),

    -- Collapse same partner+date+priority rows into ONE row first, so the
    -- running-sum window function never has to break a tie between rows
    -- that share an EventDate (e.g. an invoice's multiple GL lines, where
    -- only one line carries the real NetAmount and the rest are 0). Ties
    -- there previously let the engine pick a row with a partial running
    -- total, freezing the opening balance.
    UnifiedPartnerLedgerAgg AS (
        SELECT PartnerId, EventDate, SortPriority, SUM(NetAmount) AS NetAmount
        FROM UnifiedPartnerLedger
        GROUP BY PartnerId, EventDate, SortPriority
    ),

    -- running total across the WHOLE history per partner (anchor included)
    UnifiedRunningBalance AS (
        SELECT
            PartnerId,
            EventDate,
            SortPriority,
            SUM(NetAmount) OVER (
                PARTITION BY PartnerId
                ORDER BY EventDate, SortPriority
                ROWS UNBOUNDED PRECEDING
            ) AS RunningTotal
        FROM UnifiedPartnerLedgerAgg
    ),

    -- =====================================================================
    -- 7. Opening Balance = running total of the LAST event strictly
    --    before @FromDate. This is literally "yesterday's closing balance",
    --    which is what advances correctly as FromDate moves forward.
    -- =====================================================================

    OpeningBalances AS (
        SELECT PartnerId, RunningTotal AS OpeningBalance
        FROM (
            SELECT
                PartnerId,
                RunningTotal,
                ROW_NUMBER() OVER (PARTITION BY PartnerId ORDER BY EventDate DESC, SortPriority DESC) AS rn
            FROM UnifiedRunningBalance
            WHERE EventDate < @FromDate
        ) x
        WHERE rn = 1
    ),

    -- =====================================================================
    -- 8. Filter Transactions (for the date range)
    -- =====================================================================

    FilteredTransactions AS (
    SELECT *
    FROM #NormalizedTransactions
    WHERE 1 = 1
            AND (DebitAmount <> 0 OR CreditAmount <> 0 OR ReconciliationStatus IS NOT NULL)
            AND PartnerId IS NOT NULL
            AND (
                (@DateType = 'Document Date' AND DocumentDate BETWEEN @FromDate AND @ToDate)
                OR (@DateType = 'Posting Date' AND PostingDate BETWEEN @FromDate AND @ToDate)
                OR (@DateType = 'Due Date' AND DueDate BETWEEN @FromDate AND @ToDate)
            )
            AND (@BusinessPartnerCode IS NULL OR PartnerCode = @BusinessPartnerCode)
            AND (@BusinessPartnerName IS NULL OR EXISTS (SELECT 1 FROM @PartnerIds) OR PartnerName LIKE '%' + @BusinessPartnerName + '%')
            AND (NOT EXISTS (SELECT 1 FROM @PartnerIds) OR PartnerId IN (SELECT Id FROM @PartnerIds))
            AND (@AccountCode IS NULL OR EXISTS (SELECT 1 FROM @AccountIds) OR AccountCode = @AccountCode)
            AND (@AccountName IS NULL OR EXISTS (SELECT 1 FROM @AccountIds) OR AccountName LIKE '%' + @AccountName + '%')
            AND (NOT EXISTS (SELECT 1 FROM @AccountIds) OR AccountId IN (SELECT Id FROM @AccountIds) OR OtherAccountId IN (SELECT Id FROM @AccountIds))
            AND (@TransactionCode IS NULL OR TransactionCode = @TransactionCode)
            AND (@TransactionName IS NULL OR TransactionName LIKE '%' + @TransactionName + '%')
            AND (
                NOT EXISTS (SELECT 1 FROM @TransactionCodeList) 
                OR TransactionCode IN (SELECT Code FROM @TransactionCodeList)
            )
            AND (@VoucherType IS NULL OR VoucherType = @VoucherType)
    ),

    -- =====================================================================
    -- 9. Add Opening Balance to Transactions
    -- =====================================================================

    TransactionsWithOpeningBalance AS (
        SELECT 
            ft.*,
            ISNULL(ob.OpeningBalance, 0) AS OpeningBalance
        FROM FilteredTransactions ft
        LEFT JOIN OpeningBalances ob ON ft.PartnerId = ob.PartnerId
    ),

    -- =====================================================================
    -- 10. Calculate Running Balance
    -- =====================================================================

    TransactionsWithRunningBalance AS (
        SELECT
            *,
            OpeningBalance +
            SUM(ISNULL(NetAmount, 0))
            OVER (
                PARTITION BY PartnerId
                ORDER BY
                    SortDate,
                    SortPostingDate,
                    SortVoucherNumber,
                    SortDocumentId
                ROWS UNBOUNDED PRECEDING
            ) AS RunningBalance
        FROM TransactionsWithOpeningBalance
    )

    -- =====================================================================
    -- 11. Final Output
    -- =====================================================================

    SELECT
        DocumentDate,
        PostingDate,
        DueDate,
        VoucherNumber,
        VoucherType,
        TransactionCode,
        TransactionName,
        PartnerId,
        PartnerCode,
        PartnerName,
        AccountCode,
        AccountName,
        ReferenceNumber,
        Narration,
        ISNULL(DebitAmount, 0) AS DebitAmount,
        ISNULL(CreditAmount, 0) AS CreditAmount,
        ISNULL(NetAmount, 0) AS NetAmount,
        DocumentTotal,
        ISNULL(OpeningBalance, 0) AS OpeningBalance,
        ISNULL(RunningBalance, 0) AS RunningBalance,
        SourceTable,
        SourceDocumentId,
        JournalEntryId,
        AccountingEntryId,
        ReconciliationStatus
    FROM TransactionsWithRunningBalance
    ORDER BY
        SortDate,
        SortPostingDate,
        SortVoucherNumber,
        SortDocumentId;
END  -- end IF @ViewMode = 'Partner'
ELSE
BEGIN
    ;WITH AccountLines AS (
        -- Every GL line posted directly to a selected account — the same
        -- source the working "G/L Account Ledger" popup uses (151 records).
        -- No PartnerId/AR-leg assumption anywhere in this branch.
        SELECT
            jea.gl_account_id AS AccountId,
            ca.account_no AS AccountCode,
            ca.account_name AS AccountName,
            COALESCE(oa.OffsetAccountCode, bpoa.BpOffsetCode) AS OffsetAccountCode,
            COALESCE(oa.OffsetAccountName, bpoa.BpOffsetName) AS OffsetAccountName,
            je.document_date AS DocumentDate,
            je.posting_date AS PostingDate,
            je.due_date AS DueDate,
            je.journal_no AS VoucherNumber,
            je.origin AS TransactionCode,
            CASE je.origin
                WHEN 'SI' THEN 'Sales Invoice'
                WHEN 'SAP' THEN 'Sales Advance Payment'
                WHEN 'SCM' THEN 'Sales Credit Memo'
                WHEN 'PI' THEN 'Purchase Invoice'
                WHEN 'PCM' THEN 'Purchase Credit Memo'
                WHEN 'IP' THEN 'Incoming Payment'
                WHEN 'OP' THEN 'Outgoing Payment'
                WHEN 'JE' THEN 'Journal Entry'
                ELSE je.origin
            END AS TransactionName,
            CASE je.origin WHEN 'SI' THEN 'Sales Invoice' WHEN 'SAP' THEN 'Sales Advance Payment'
                 WHEN 'SCM' THEN 'Sales Credit Memo' WHEN 'PI' THEN 'Purchase Invoice'
                 WHEN 'PCM' THEN 'Purchase Credit Memo' WHEN 'IP' THEN 'Incoming Payment'
                 WHEN 'OP' THEN 'Outgoing Payment' WHEN 'JE' THEN 'Journal Entry'
                 ELSE je.origin END AS VoucherType,
            bpoa.BpCode AS PartnerCode,
            bpoa.BpName AS PartnerName,
            CAST(je.origin_no AS NVARCHAR(50)) AS ReferenceNumber,
            CASE je.origin
                WHEN 'OP' THEN CAST(op_al.outgoing_no AS NVARCHAR(50))
                WHEN 'IP' THEN CAST(ip_al.incoming_no AS NVARCHAR(50))
                ELSE CAST(je.origin_no AS NVARCHAR(50))
            END AS DisplayDocNo,
            COALESCE(
                CASE WHEN je.origin = 'OP' THEN op_al.remarks END,
                CASE WHEN je.origin = 'IP' THEN ip_al.remarks END,
                je.remarks
            ) AS Narration,
            ISNULL(jea.debit,0) AS DebitAmount,
            ISNULL(jea.credit,0) AS CreditAmount,
            ISNULL(jea.debit,0) - ISNULL(jea.credit,0) AS NetAmount,
            'journal_entry' AS SourceTable,
            je.id AS SourceDocumentId,
            je.id AS JournalEntryId,
            je.document_date AS SortDate,
            je.posting_date AS SortPostingDate,
            je.journal_no AS SortVoucherNumber,
            jea.id AS SortDocumentId
        FROM journal_entry je
        INNER JOIN journal_entry_accounting jea ON jea.journal_id = je.id
        LEFT JOIN chart_accounts ca ON ca.id = jea.gl_account_id
        LEFT JOIN outgoing_payments op_al ON je.origin = 'OP' AND je.origin_no = op_al.id
        LEFT JOIN incoming_payments ip_al ON je.origin = 'IP' AND je.origin_no = ip_al.id
        OUTER APPLY (
            SELECT TOP 1
                ca2.account_no   AS OffsetAccountCode,
                ca2.account_name AS OffsetAccountName
            FROM journal_entry_accounting jea2
            LEFT JOIN chart_accounts ca2 ON ca2.id = jea2.gl_account_id
            WHERE jea2.journal_id = je.id
              AND jea2.gl_account_id <> jea.gl_account_id
            ORDER BY jea2.id
        ) oa
        OUTER APPLY (
            -- Fallback: IP/OP counter-party has no second GL line in
            -- journal_entry_accounting; the "offset" is the business
            -- partner's AR/AP control account instead. Also carries the
            -- BP code/name through, so Account-mode rows can show which
            -- partner the payment belongs to (same data Partner mode
            -- already exposes for these transactions).
            SELECT TOP 1 ca_bp.account_no AS BpOffsetCode, ca_bp.account_name AS BpOffsetName,
                   bp_bp.code AS BpCode, bp_bp.name AS BpName
            FROM incoming_payments ip_bp
            INNER JOIN businesspartners bp_bp ON bp_bp.id = ip_bp.vendor_id
            LEFT JOIN chart_accounts ca_bp ON ca_bp.id = bp_bp.accounts_receivable_id
            WHERE je.origin = 'IP' AND je.origin_no = ip_bp.id

            UNION ALL

            SELECT TOP 1 ca_bp2.account_no, ca_bp2.account_name,
                   bp_bp2.code, bp_bp2.name
            FROM outgoing_payments op_bp
            INNER JOIN businesspartners bp_bp2 ON bp_bp2.id = op_bp.vendor_id
            LEFT JOIN chart_accounts ca_bp2 ON ca_bp2.id = bp_bp2.accounts_receivable_id
            WHERE je.origin = 'OP' AND je.origin_no = op_bp.id
        ) bpoa
        WHERE je.is_active = 1
          AND jea.gl_account_id IN (SELECT Id FROM @AccountIds)

        UNION ALL

        -- Contra Entries (bank/cash transfers) — excluded entirely from
        -- Partner mode by design, but a legitimate leg of an account ledger.
        SELECT
            cacc.gl_account_id AS AccountId,
            ca.account_no AS AccountCode,
            ca.account_name AS AccountName,
            oa2.OffsetAccountCode AS OffsetAccountCode,
            oa2.OffsetAccountName AS OffsetAccountName,
            c.document_date AS DocumentDate,
            c.posting_date AS PostingDate,
            c.due_date AS DueDate,
            c.contra_no AS VoucherNumber,
            'CE' AS TransactionCode,
            'Contra Entry' AS TransactionName,
            'Contra Entry' AS VoucherType,
            NULL AS PartnerCode,
            NULL AS PartnerName,
            CAST(c.contra_no AS NVARCHAR(50)) AS ReferenceNumber,
            CAST(c.contra_no AS NVARCHAR(50)) AS DisplayDocNo,
            c.remarks AS Narration,
            ISNULL(cacc.debit,0) AS DebitAmount,
            ISNULL(cacc.credit,0) AS CreditAmount,
            ISNULL(cacc.debit,0) - ISNULL(cacc.credit,0) AS NetAmount,
            'contra' AS SourceTable,
            c.id AS SourceDocumentId,
            c.id AS JournalEntryId,
            c.document_date AS SortDate,
            c.posting_date AS SortPostingDate,
            c.contra_no AS SortVoucherNumber,
            cacc.id AS SortDocumentId
        FROM contra c
        INNER JOIN contra_accounting cacc ON cacc.contra_id = c.id
        LEFT JOIN chart_accounts ca ON ca.id = cacc.gl_account_id
        OUTER APPLY (
            SELECT TOP 1
                ca3.account_no   AS OffsetAccountCode,
                ca3.account_name AS OffsetAccountName
            FROM contra_accounting cacc2
            LEFT JOIN chart_accounts ca3 ON ca3.id = cacc2.gl_account_id
            WHERE cacc2.contra_id = c.id
              AND cacc2.gl_account_id <> cacc.gl_account_id
            ORDER BY cacc2.id
        ) oa2
        WHERE c.is_active = 1
          AND cacc.gl_account_id IN (SELECT Id FROM @AccountIds)
    ),
    AccountLedgerFiltered AS (
        SELECT * FROM AccountLines al
        WHERE
            (
                (@DateType = 'Document Date' AND al.DocumentDate BETWEEN @FromDate AND @ToDate)
                OR (@DateType = 'Posting Date' AND al.PostingDate BETWEEN @FromDate AND @ToDate)
                OR (@DateType = 'Due Date' AND al.DueDate BETWEEN @FromDate AND @ToDate)
            )
            AND (@TransactionCode IS NULL OR al.TransactionCode = @TransactionCode)
            AND (@TransactionName IS NULL OR al.TransactionName LIKE '%' + @TransactionName + '%')
            AND (NOT EXISTS (SELECT 1 FROM @TransactionCodeList) OR al.TransactionCode IN (SELECT Code FROM @TransactionCodeList))
            AND (@VoucherType IS NULL OR al.VoucherType = @VoucherType)
    ),
    AccountRunningBalance AS (
        SELECT *,
            SUM(NetAmount) OVER (
                PARTITION BY AccountId
                ORDER BY SortDate, SortPostingDate, SortVoucherNumber, SortDocumentId
                ROWS UNBOUNDED PRECEDING
            ) AS RunningBalance
        FROM AccountLedgerFiltered
    )
    SELECT
        DocumentDate, PostingDate, DueDate, VoucherNumber, VoucherType,
        TransactionCode, TransactionName, PartnerCode, PartnerName,
        AccountId, AccountCode, AccountName,
        OffsetAccountCode, OffsetAccountName,
        ReferenceNumber, DisplayDocNo, Narration,
        ISNULL(DebitAmount,0) AS DebitAmount,
        ISNULL(CreditAmount,0) AS CreditAmount,
        ISNULL(NetAmount,0) AS NetAmount,
        CAST(0 AS DECIMAL(18,3)) AS OpeningBalance,
        ISNULL(RunningBalance,0) AS RunningBalance,
        SourceTable, SourceDocumentId, JournalEntryId
    FROM AccountRunningBalance
    ORDER BY SortDate, SortPostingDate, SortVoucherNumber, SortDocumentId;
END  -- end IF @ViewMode = 'Account'
-- Clean up temp tables
DROP TABLE #CustomerVendorAccounts;
DROP TABLE #NormalizedTransactions;

END;



--------------------------------- for find business partner ---------------------------
CREATE OR ALTER PROCEDURE GetBusinessPartnersWithContactPersonsPaged
    @partner_type NVARCHAR(50),
    @search NVARCHAR(200) = NULL,
    @page INT = 1,
    @page_size INT = 50
AS
BEGIN
    SET NOCOUNT ON;

    ;WITH FilteredBP AS (
        SELECT id, name, code, mobile, currency_id, payment_terms_id,
               sales_emp_id, tax_applicable, is_active
        FROM businesspartners
        WHERE partner_type = @partner_type
          AND is_active = 1
          AND (@search IS NULL
               OR name LIKE '%' + @search + '%'
               OR code LIKE '%' + @search + '%'
               OR mobile LIKE '%' + @search + '%')
    )
    SELECT *, (SELECT COUNT(*) FROM FilteredBP) AS total_count
    FROM FilteredBP
    ORDER BY name
    OFFSET (@page - 1) * @page_size ROWS
    FETCH NEXT @page_size ROWS ONLY;
END







CREATE OR ALTER PROCEDURE GetBusinessPartnersWithContactPersonsPaged
    @partner_type NVARCHAR(50) = NULL,
    @search NVARCHAR(200) = NULL,
    @page INT = 1,
    @page_size INT = 50
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @fetchAll BIT = 0;
    IF @partner_type IS NULL OR @partner_type = 'All'
        SET @fetchAll = 1;

    ;WITH FilteredBP AS (
        SELECT id, name, code, mobile, currency_id, payment_terms_id,
               sales_emp_id, tax_applicable, is_active, partner_type
        FROM businesspartners bp
        WHERE is_active = 1
          AND (
                @fetchAll = 1
                OR (@partner_type = 'supplier_vendor' AND bp.partner_type IN ('Supplier', 'Vendor'))
                OR bp.partner_type = @partner_type
              )
          AND (@search IS NULL
               OR name LIKE '%' + @search + '%'
               OR code LIKE '%' + @search + '%'
               OR mobile LIKE '%' + @search + '%')
    )
    SELECT *, (SELECT COUNT(*) FROM FilteredBP) AS total_count
    FROM FilteredBP
    ORDER BY name
    OFFSET (@page - 1) * @page_size ROWS
    FETCH NEXT @page_size ROWS ONLY;
END





/****** Object:  StoredProcedure [dbo].[GetBusinessPartnersWithContactPersonsPaged]    Script Date: 02-09-2026 03:16:11 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
ALTER   PROCEDURE [dbo].[GetBusinessPartnersWithContactPersonsPaged]
    @partner_type NVARCHAR(50) = NULL,
    @search NVARCHAR(200) = NULL,
    @page INT = 1,
    @page_size INT = 50
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @fetchAll BIT = 0;
    IF @partner_type IS NULL OR @partner_type = 'All'
        SET @fetchAll = 1;

            ;WITH FilteredBP AS (  
        SELECT bp.id, bp.name, bp.code, bp.mobile, bp.currency_id, bp.payment_terms_id,  
               bp.sales_emp_id, bp.tax_applicable, bp.is_active, bp.partner_type,  
               bp.accounts_receivable_id, bp.accounts_downpayment_id,  
               ar.account_no AS accounts_receivable_no, ar.account_name AS accounts_receivable_name,  
               dpc.account_no AS accounts_downpayment_no, dpc.account_name AS accounts_downpayment_name  
        FROM businesspartners bp  
        LEFT JOIN chart_accounts ar ON ar.id = bp.accounts_receivable_id  
        LEFT JOIN chart_accounts dpc ON dpc.id = bp.accounts_downpayment_id  
        WHERE bp.is_active = 1  
          AND (  
                @fetchAll = 1  
                OR (@partner_type = 'supplier_vendor' AND bp.partner_type IN ('Supplier', 'Vendor'))  
                OR bp.partner_type = @partner_type  
              )  
          AND (@search IS NULL  
               OR bp.name LIKE '%' + @search + '%'  
               OR bp.code LIKE '%' + @search + '%'  
               OR bp.mobile LIKE '%' + @search + '%')  
    )
    SELECT *, (SELECT COUNT(*) FROM FilteredBP) AS total_count
    FROM FilteredBP
    ORDER BY name
    OFFSET (@page - 1) * @page_size ROWS
    FETCH NEXT @page_size ROWS ONLY;
END



/****** Object:  StoredProcedure [dbo].[sp_GetSingleItemById]    Script Date: 05-09-2026 12:59:13 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO

ALTER PROCEDURE [dbo].[sp_GetSingleItemById]  
    @ItemId INT  
AS  
BEGIN  
    SET NOCOUNT ON;  
      
    -- Create temp table for pricing to avoid multiple joins  
    SELECT   
        item_id,  
        MAX(CASE WHEN price_list_name = 'MRP' THEN price END) AS mrp_unit_price,  
        MAX(CASE WHEN price_list_name = 'SELLING PRICE' THEN price END) AS selling_unit_price,  
        MAX(CASE WHEN price_list_name = 'APPROVAL PRICE' THEN price END) AS approval_price,  
        MAX(CASE WHEN price_list_name = 'DEALER PRICE' THEN price END) AS dealer_price  
    INTO #ItemPricing  
    FROM (  
        SELECT   
            PLI.item_id,  
            PL.name AS price_list_name,  
            PLI.price  
        FROM price_list_items PLI  
        INNER JOIN price_list PL ON PL.id = PLI.price_list_id  
        WHERE PLI.item_id = @ItemId  
          AND PL.name IN ('MRP', 'SELLING PRICE', 'APPROVAL PRICE', 'DEALER PRICE')  
    ) AS PricingData  
    GROUP BY item_id;  
      
    -- Get accounting lookups for accounts  
    -- Get warehouse accounting  
    SELECT warehouse_id, account_id, ca_account_id  
    INTO #WarehouseAccounting  
    FROM warehouses_accounting  
    WHERE account_id IN (1, 3, 4, 5, 12, 27);  
      
    CREATE INDEX IX_WarehouseAccounting ON #WarehouseAccounting(warehouse_id, account_id);  
      
    -- Get item group accounting  
    SELECT item_group_id, account_id, ca_account_id  
    INTO #ItemGroupAccounting  
    FROM item_groups_accounting  
    WHERE account_id IN (1, 3, 4, 5, 12, 27);  
      
    CREATE INDEX IX_ItemGroupAccounting ON #ItemGroupAccounting(item_group_id, account_id);  
      
    -- Get item level accounting  
    SELECT item_id, account_id, ca_account_id  
    INTO #ItemLevelAccounting  
    FROM item_level_accounting  
    WHERE account_id IN (1, 3, 4, 5, 12, 27) AND item_id = @ItemId;  
      
    CREATE INDEX IX_ItemLevelAccounting ON #ItemLevelAccounting(item_id, account_id);  
      
    -- Get warehouse information for accounting lookups (get default warehouse)  
    DECLARE @DefaultWarehouseId INT;  
    SELECT TOP 1 @DefaultWarehouseId = IW.warehouse_id  
    FROM item_warehouse IW  
    WHERE IW.item_id = @ItemId AND IW.is_default = 1;  
      
    DECLARE @ItemGroupId INT;  
    SELECT @ItemGroupId = item_group_id FROM items WHERE id = @ItemId;  
      
    DECLARE @IGLAccountId INT;  
    SELECT @IGLAccountId = i_gl_account_id FROM items WHERE id = @ItemId;  
      
    -- Calculate account details based on i_gl_account_id  
    DECLARE @InventoryAccountId INT, @CostofGoodsAccountId INT, @RevenueAccountId INT,   
            @ReturnAccountId INT, @ExpenseAccountId INT, @PurchaseOffsetAccountId INT;  
      
    -- Inventory Account (account_id = 4)  
    SELECT @InventoryAccountId =   
        CASE @IGLAccountId  
            WHEN 1 THEN (SELECT TOP 1 ca_account_id FROM #WarehouseAccounting WHERE warehouse_id = @DefaultWarehouseId AND account_id = 4)  
            WHEN 2 THEN (SELECT TOP 1 ca_account_id FROM #ItemGroupAccounting WHERE item_group_id = @ItemGroupId AND account_id = 4)  
            WHEN 3 THEN (SELECT TOP 1 ca_account_id FROM #ItemLevelAccounting WHERE item_id = @ItemId AND account_id = 4)  
        END;  
      
    -- Cost of Goods Sold Account (account_id = 5)    
    SELECT @CostofGoodsAccountId =     
        ISNULL(
            CASE @IGLAccountId    
                WHEN 1 THEN (SELECT TOP 1 ca_account_id FROM #WarehouseAccounting WHERE warehouse_id = @DefaultWarehouseId AND account_id = 5)    
                WHEN 2 THEN (SELECT TOP 1 ca_account_id FROM #ItemGroupAccounting WHERE item_group_id = @ItemGroupId AND account_id = 5)    
                WHEN 3 THEN (SELECT TOP 1 ca_account_id FROM #ItemLevelAccounting WHERE item_id = @ItemId AND account_id = 5)    
            END,
            (SELECT TOP 1 ca_account_id FROM #ItemGroupAccounting WHERE item_group_id = @ItemGroupId AND account_id = 5)
        );    
        
    -- Revenue Account (account_id = 3)    
    SELECT @RevenueAccountId =     
        ISNULL(
            CASE @IGLAccountId    
                WHEN 1 THEN (SELECT TOP 1 ca_account_id FROM #WarehouseAccounting WHERE warehouse_id = @DefaultWarehouseId AND account_id = 3)    
                WHEN 2 THEN (SELECT TOP 1 ca_account_id FROM #ItemGroupAccounting WHERE item_group_id = @ItemGroupId AND account_id = 3)    
                WHEN 3 THEN (SELECT TOP 1 ca_account_id FROM #ItemLevelAccounting WHERE item_id = @ItemId AND account_id = 3)    
            END,
            (SELECT TOP 1 ca_account_id FROM #ItemGroupAccounting WHERE item_group_id = @ItemGroupId AND account_id = 3)
        );    
        
    -- Return Account (account_id = 12)    
    SELECT @ReturnAccountId =     
        ISNULL(
            CASE @IGLAccountId    
                WHEN 1 THEN (SELECT TOP 1 ca_account_id FROM #WarehouseAccounting WHERE warehouse_id = @DefaultWarehouseId AND account_id = 12)    
                WHEN 2 THEN (SELECT TOP 1 ca_account_id FROM #ItemGroupAccounting WHERE item_group_id = @ItemGroupId AND account_id = 12)    
                WHEN 3 THEN (SELECT TOP 1 ca_account_id FROM #ItemLevelAccounting WHERE item_id = @ItemId AND account_id = 12)    
            END,
            (SELECT TOP 1 ca_account_id FROM #ItemGroupAccounting WHERE item_group_id = @ItemGroupId AND account_id = 12)
        );    
        
    -- Expense Account (account_id = 1)    
    SELECT @ExpenseAccountId =     
        ISNULL(
            CASE @IGLAccountId    
                WHEN 1 THEN (SELECT TOP 1 ca_account_id FROM #WarehouseAccounting WHERE warehouse_id = @DefaultWarehouseId AND account_id = 1)    
                WHEN 2 THEN (SELECT TOP 1 ca_account_id FROM #ItemGroupAccounting WHERE item_group_id = @ItemGroupId AND account_id = 1)    
                WHEN 3 THEN (SELECT TOP 1 ca_account_id FROM #ItemLevelAccounting WHERE item_id = @ItemId AND account_id = 1)    
            END,
            (SELECT TOP 1 ca_account_id FROM #ItemGroupAccounting WHERE item_group_id = @ItemGroupId AND account_id = 1)
        );    
        
    -- Purchase Offset Account (account_id = 27)    
    SELECT @PurchaseOffsetAccountId =     
        ISNULL(
            CASE @IGLAccountId    
                WHEN 1 THEN (SELECT TOP 1 ca_account_id FROM #WarehouseAccounting WHERE warehouse_id = @DefaultWarehouseId AND account_id = 27)    
                WHEN 2 THEN (SELECT TOP 1 ca_account_id FROM #ItemGroupAccounting WHERE item_group_id = @ItemGroupId AND account_id = 27)    
                WHEN 3 THEN (SELECT TOP 1 ca_account_id FROM #ItemLevelAccounting WHERE item_id = @ItemId AND account_id = 27)    
            END,
            (SELECT TOP 1 ca_account_id FROM #ItemGroupAccounting WHERE item_group_id = @ItemGroupId AND account_id = 27)
        );  
      
    -- Result set 1: Main Item Details (Single row)  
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
        I.f_inventory_no,          I.f_serial_no,  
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
        I.sub_group_3_id,  
        I.specification,  
        I.product_image_url,  
        I.installation_required,
        -- Cost Center  
        CC.name AS cost_center_name,  
        CC.cost_center AS cost_center_code,  
        -- Item Group  
        IG.id AS group_id,  
        IG.name AS group_name,  
        IG.profit_percent,  
        -- UOM Name  
        U.name AS uom_name,  
        -- Inventory Account  
        IGA.ca_account_id AS inventory_account_id,  
        -- Total stock (sum of latest stock from all warehouses)  
        ISNULL((SELECT SUM(stock_available)   
                FROM (  
                    SELECT stock_available,  
                           ROW_NUMBER() OVER (PARTITION BY warehouse_id ORDER BY id DESC) as rn  
                    FROM stocks   
                    WHERE item_id = @ItemId  
                ) s   
                WHERE s.rn = 1), 0) AS stock_available,  
        -- Pricing Details  
        IP.mrp_unit_price,  
        IP.selling_unit_price,  
        IP.approval_price,  
        IP.dealer_price,  
        -- NEW ACCOUNT DETAILS (added without removing any existing fields)  
        @InventoryAccountId AS inventory_account_id_detailed,  
        @CostofGoodsAccountId AS costofgoods_account_id,  
        @RevenueAccountId AS revenue_account_id,  
        @ReturnAccountId AS return_account_id,  
        @ExpenseAccountId AS expense_account_id,  
        @PurchaseOffsetAccountId AS purchase_offset_account_id  
    FROM items I  
    LEFT JOIN cost_center CC ON CC.id = I.cost_center_id  
    LEFT JOIN item_groups IG ON IG.id = I.item_group_id  
    LEFT JOIN item_groups_accounting IGA ON IGA.item_group_id = I.item_group_id AND IGA.account_id = 4  
    LEFT JOIN uom_groups U ON I.uom_group_id = U.id  
    LEFT JOIN #ItemPricing IP ON IP.item_id = I.id  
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
    @ItemId AS item_id,  
    W.id AS warehouse_id,  
    W.warehouse_name,  
    ISNULL(IW.is_default, 0) AS is_default,  
    ISNULL(ST.stock_available, 0) AS stock_available,  
    ISNULL(ST.item_cost, 0) AS item_cost,  
    -- Committed qty from open Sales Order lines  
   ISNULL((  
    SELECT SUM(SOI.remaining_qty)  
    FROM sales_orders_items SOI  
    INNER JOIN sales_orders SO ON SO.id = SOI.order_id  
    WHERE SOI.item_id = @ItemId  
      AND SOI.warehouse_id = W.id  
      AND SOI.remaining_qty > 0  
      AND SOI.delivery_status = 1  -- ADD THIS LINE  
      AND (SOI.is_deleted = 0 OR SOI.is_deleted IS NULL)  
      AND SO.status NOT IN ('closed', 'cancelled','Closed', 'Cancelled')  
      AND SO.is_active = 1  
), 0) AS committed_qty,  
    -- Ordered qty from open Purchase Order lines  
    ISNULL((  
        SELECT SUM(POI.remaining_qty)  
        FROM purchase_orders_items POI  
        INNER JOIN purchase_orders PO ON PO.id = POI.order_id  
        WHERE POI.item_id = @ItemId  
          AND POI.warehouse_id = W.id  
          AND POI.remaining_qty > 0  
          AND POI.is_deleted = 0  
          AND PO.status NOT IN ('closed', 'cancelled', 'Closed', 'Cancelled')  
          AND PO.is_active = 1  
    ), 0) AS ordered_qty  
FROM warehouses W  
LEFT JOIN item_warehouse IW ON IW.warehouse_id = W.id AND IW.item_id = @ItemId  
OUTER APPLY (  
    SELECT TOP 1 stock_available, item_cost  
    FROM stocks   
    WHERE item_id = @ItemId   
        AND warehouse_id = W.id  
    ORDER BY id DESC  
) ST  
WHERE W.is_active = 1  
ORDER BY ISNULL(IW.is_default, 0) DESC, W.warehouse_name;  
  
  
  
-- Include warehouses that have stock but not in item_warehouse  
SELECT  
    @ItemId AS item_id,  
    ST.warehouse_id,  
    W.warehouse_name,  
    0 AS is_default,  
    ST.stock_available,  
    ST.item_cost,  
   ISNULL((  
    SELECT SUM(SOI.remaining_qty)  
    FROM sales_orders_items SOI  
    INNER JOIN sales_orders SO ON SO.id = SOI.order_id  
    WHERE SOI.item_id = @ItemId  
      AND SOI.warehouse_id = W.id  
      AND SOI.remaining_qty > 0  
      AND SOI.delivery_status = 1  -- ADD THIS LINE  
      AND (SOI.is_deleted = 0 OR SOI.is_deleted IS NULL)  
      AND SO.status NOT IN ('closed', 'cancelled','Closed', 'Cancelled')  
      AND SO.is_active = 1  
), 0) AS committed_qty,  
    ISNULL((  
        SELECT SUM(POI.remaining_qty)  
        FROM purchase_orders_items POI  
        INNER JOIN purchase_orders PO ON PO.id = POI.order_id  
        WHERE POI.item_id = @ItemId  
          AND POI.warehouse_id = ST.warehouse_id  
          AND POI.remaining_qty > 0  
          AND POI.is_deleted = 0  
          AND PO.status NOT IN ('closed', 'cancelled','Closed', 'Cancelled')  
          AND PO.is_active = 1  
    ), 0) AS ordered_qty  
FROM (  
    SELECT TOP 1 WITH TIES  
        warehouse_id,   
        stock_available,   
        item_cost  
    FROM stocks   
    WHERE item_id = @ItemId  
    ORDER BY ROW_NUMBER() OVER (PARTITION BY warehouse_id ORDER BY id DESC)  
) ST  
INNER JOIN warehouses W ON ST.warehouse_id = W.id  
WHERE ST.stock_available > 0  
    AND W.is_active = 1  
    AND NOT EXISTS (  
        SELECT 1 FROM item_warehouse IW2   
        WHERE IW2.item_id = @ItemId   
            AND IW2.warehouse_id = ST.warehouse_id  
    )  
ORDER BY is_default DESC, warehouse_name;  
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
      
    -- Cleanup  
    DROP TABLE #ItemPricing;  
    DROP TABLE #WarehouseAccounting;  
    DROP TABLE #ItemGroupAccounting;  
    DROP TABLE #ItemLevelAccounting;  
      
END  


/****** Object:  StoredProcedure [dbo].[GetItemsMaster]    Script Date: 07-09-2026 03:33:46 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO

ALTER PROCEDURE [dbo].[GetItemsMaster]
(  
    @PageNumber INT = 1,  
    @PageSize INT = 50,  
    @Search VARCHAR(200) = '',  
    @IncludeInactive BIT = 1  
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
            ROW_NUMBER() OVER (ORDER BY I.item_code ASC) AS RowNum,
            COUNT(*) OVER () AS TotalRecords
                FROM items I  
        WHERE (@IncludeInactive = 1 OR ISNULL(I.is_active, 1) = 1)  
          AND (@Search = ''   
               OR I.name LIKE '%' + @Search + '%'   
               OR I.item_code LIKE '%' + @Search + '%'  
               OR I.item_no LIKE '%' + @Search + '%')  
    ),
    -- Get first warehouse per item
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
		FI.is_active,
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





-- Run once. Keeps this feature fully isolated from existing tables/logic.
-- Tracks which item+warehouse+day a low-stock alert was already sent for,
-- so the daily job doesn't spam duplicate notifications if it re-runs.

IF NOT EXISTS (SELECT 1 FROM sys.tables WHERE name = 'StockAlertLog')
BEGIN
    CREATE TABLE StockAlertLog (
        Id            INT IDENTITY(1,1) PRIMARY KEY,
        ItemId        INT NOT NULL,
        WarehouseId   INT NOT NULL,
        AvailableQty  DECIMAL(18,2) NOT NULL,
        NotifiedUserId INT NOT NULL,
        AlertDate     DATE NOT NULL DEFAULT CAST(GETDATE() AS DATE),
        CreatedAt     DATETIME NOT NULL DEFAULT GETDATE(),
        CONSTRAINT UQ_StockAlertLog_ItemWhseDate UNIQUE (ItemId, WarehouseId, AlertDate)
    );
END



----------------alter query in the item_warehouse table to add low_stock_notified_date column----------------

ALTER TABLE item_warehouse
ADD low_stock_notified_date DATE NULL;



-------------------items table add low_stock_notified_date column----------------

ALTER TABLE items ADD low_stock_notified_date DATE NULL;





/****** Object:  StoredProcedure [dbo].[sp_GetSingleItemById]    Script Date: 16-Sep-26 5:11:00 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO

ALTER PROCEDURE [dbo].[sp_GetSingleItemById]  
    @ItemId INT  
AS  
BEGIN  
    SET NOCOUNT ON;  
      
    -- Create temp table for pricing to avoid multiple joins  
    SELECT   
        item_id,  
        MAX(CASE WHEN price_list_name = 'MRP' THEN price END) AS mrp_unit_price,  
        MAX(CASE WHEN price_list_name = 'SELLING PRICE' THEN price END) AS selling_unit_price,  
        MAX(CASE WHEN price_list_name = 'APPROVAL PRICE' THEN price END) AS approval_price,  
        MAX(CASE WHEN price_list_name = 'DEALER PRICE' THEN price END) AS dealer_price  
    INTO #ItemPricing  
    FROM (  
        SELECT   
            PLI.item_id,  
            PL.name AS price_list_name,  
            PLI.price  
        FROM price_list_items PLI  
        INNER JOIN price_list PL ON PL.id = PLI.price_list_id  
        WHERE PLI.item_id = @ItemId  
          AND PL.name IN ('MRP', 'SELLING PRICE', 'APPROVAL PRICE', 'DEALER PRICE')  
    ) AS PricingData  
    GROUP BY item_id;  
      
    -- Get accounting lookups for accounts  
    -- Get warehouse accounting  
    SELECT warehouse_id, account_id, ca_account_id  
    INTO #WarehouseAccounting  
    FROM warehouses_accounting  
    WHERE account_id IN (1, 3, 4, 5, 12, 27);  
      
    CREATE INDEX IX_WarehouseAccounting ON #WarehouseAccounting(warehouse_id, account_id);  
      
    -- Get item group accounting  
    SELECT item_group_id, account_id, ca_account_id  
    INTO #ItemGroupAccounting  
    FROM item_groups_accounting  
    WHERE account_id IN (1, 3, 4, 5, 12, 27);  
      
    CREATE INDEX IX_ItemGroupAccounting ON #ItemGroupAccounting(item_group_id, account_id);  
      
    -- Get item level accounting  
    SELECT item_id, account_id, ca_account_id  
    INTO #ItemLevelAccounting  
    FROM item_level_accounting  
    WHERE account_id IN (1, 3, 4, 5, 12, 27) AND item_id = @ItemId;  
      
    CREATE INDEX IX_ItemLevelAccounting ON #ItemLevelAccounting(item_id, account_id);  
      
    -- Get warehouse information for accounting lookups (get default warehouse)  
    DECLARE @DefaultWarehouseId INT;  
    SELECT TOP 1 @DefaultWarehouseId = IW.warehouse_id  
    FROM item_warehouse IW  
    WHERE IW.item_id = @ItemId AND IW.is_default = 1;  
      
    DECLARE @ItemGroupId INT;  
    SELECT @ItemGroupId = item_group_id FROM items WHERE id = @ItemId;  
      
    DECLARE @IGLAccountId INT;  
    SELECT @IGLAccountId = i_gl_account_id FROM items WHERE id = @ItemId;  
      
    -- Calculate account details based on i_gl_account_id  
    DECLARE @InventoryAccountId INT, @CostofGoodsAccountId INT, @RevenueAccountId INT,   
            @ReturnAccountId INT, @ExpenseAccountId INT, @PurchaseOffsetAccountId INT;  
      
    -- Inventory Account (account_id = 4)  
    SELECT @InventoryAccountId =   
        CASE @IGLAccountId  
            WHEN 1 THEN (SELECT TOP 1 ca_account_id FROM #WarehouseAccounting WHERE warehouse_id = @DefaultWarehouseId AND account_id = 4)  
            WHEN 2 THEN (SELECT TOP 1 ca_account_id FROM #ItemGroupAccounting WHERE item_group_id = @ItemGroupId AND account_id = 4)  
            WHEN 3 THEN (SELECT TOP 1 ca_account_id FROM #ItemLevelAccounting WHERE item_id = @ItemId AND account_id = 4)  
        END;  
      
    -- Cost of Goods Sold Account (account_id = 5)    
    SELECT @CostofGoodsAccountId =     
        ISNULL(
            CASE @IGLAccountId    
                WHEN 1 THEN (SELECT TOP 1 ca_account_id FROM #WarehouseAccounting WHERE warehouse_id = @DefaultWarehouseId AND account_id = 5)    
                WHEN 2 THEN (SELECT TOP 1 ca_account_id FROM #ItemGroupAccounting WHERE item_group_id = @ItemGroupId AND account_id = 5)    
                WHEN 3 THEN (SELECT TOP 1 ca_account_id FROM #ItemLevelAccounting WHERE item_id = @ItemId AND account_id = 5)    
            END,
            (SELECT TOP 1 ca_account_id FROM #ItemGroupAccounting WHERE item_group_id = @ItemGroupId AND account_id = 5)
        );    
        
    -- Revenue Account (account_id = 3)    
    SELECT @RevenueAccountId =     
        ISNULL(
            CASE @IGLAccountId    
                WHEN 1 THEN (SELECT TOP 1 ca_account_id FROM #WarehouseAccounting WHERE warehouse_id = @DefaultWarehouseId AND account_id = 3)    
                WHEN 2 THEN (SELECT TOP 1 ca_account_id FROM #ItemGroupAccounting WHERE item_group_id = @ItemGroupId AND account_id = 3)    
                WHEN 3 THEN (SELECT TOP 1 ca_account_id FROM #ItemLevelAccounting WHERE item_id = @ItemId AND account_id = 3)    
            END,
            (SELECT TOP 1 ca_account_id FROM #ItemGroupAccounting WHERE item_group_id = @ItemGroupId AND account_id = 3)
        );    
        
    -- Return Account (account_id = 12)    
    SELECT @ReturnAccountId =     
        ISNULL(
            CASE @IGLAccountId    
                WHEN 1 THEN (SELECT TOP 1 ca_account_id FROM #WarehouseAccounting WHERE warehouse_id = @DefaultWarehouseId AND account_id = 12)    
                WHEN 2 THEN (SELECT TOP 1 ca_account_id FROM #ItemGroupAccounting WHERE item_group_id = @ItemGroupId AND account_id = 12)    
                WHEN 3 THEN (SELECT TOP 1 ca_account_id FROM #ItemLevelAccounting WHERE item_id = @ItemId AND account_id = 12)    
            END,
            (SELECT TOP 1 ca_account_id FROM #ItemGroupAccounting WHERE item_group_id = @ItemGroupId AND account_id = 12)
        );    
        
    -- Expense Account (account_id = 1)    
    SELECT @ExpenseAccountId =     
        ISNULL(
            CASE @IGLAccountId    
                WHEN 1 THEN (SELECT TOP 1 ca_account_id FROM #WarehouseAccounting WHERE warehouse_id = @DefaultWarehouseId AND account_id = 1)    
                WHEN 2 THEN (SELECT TOP 1 ca_account_id FROM #ItemGroupAccounting WHERE item_group_id = @ItemGroupId AND account_id = 1)    
                WHEN 3 THEN (SELECT TOP 1 ca_account_id FROM #ItemLevelAccounting WHERE item_id = @ItemId AND account_id = 1)    
            END,
            (SELECT TOP 1 ca_account_id FROM #ItemGroupAccounting WHERE item_group_id = @ItemGroupId AND account_id = 1)
        );    
        
    -- Purchase Offset Account (account_id = 27)    
    SELECT @PurchaseOffsetAccountId =     
        ISNULL(
            CASE @IGLAccountId    
                WHEN 1 THEN (SELECT TOP 1 ca_account_id FROM #WarehouseAccounting WHERE warehouse_id = @DefaultWarehouseId AND account_id = 27)    
                WHEN 2 THEN (SELECT TOP 1 ca_account_id FROM #ItemGroupAccounting WHERE item_group_id = @ItemGroupId AND account_id = 27)    
                WHEN 3 THEN (SELECT TOP 1 ca_account_id FROM #ItemLevelAccounting WHERE item_id = @ItemId AND account_id = 27)    
            END,
            (SELECT TOP 1 ca_account_id FROM #ItemGroupAccounting WHERE item_group_id = @ItemGroupId AND account_id = 27)
        );  
      
    -- Result set 1: Main Item Details (Single row)  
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
        I.f_inventory_no,          I.f_serial_no,  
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
        I.sub_group_3_id,  
        I.specification,  
        I.product_image_url,  
        I.installation_required,
        -- Cost Center  
        CC.name AS cost_center_name,  
        CC.cost_center AS cost_center_code,  
        -- Item Group  
        IG.id AS group_id,  
        IG.name AS group_name,  
        IG.profit_percent,  
        -- UOM Name  
        U.name AS uom_name,  
        -- Inventory Account  
        IGA.ca_account_id AS inventory_account_id,  
        -- Total stock (sum of latest stock from all warehouses)  
        ISNULL((SELECT SUM(stock_available)   
                FROM (  
                    SELECT stock_available,  
                           ROW_NUMBER() OVER (PARTITION BY warehouse_id ORDER BY id DESC) as rn  
                    FROM stocks   
                    WHERE item_id = @ItemId  
                ) s   
                WHERE s.rn = 1), 0) AS stock_available,  
        -- Pricing Details  
        IP.mrp_unit_price,  
        IP.selling_unit_price,  
        IP.approval_price,  
        IP.dealer_price,  
        -- NEW ACCOUNT DETAILS (added without removing any existing fields)  
        @InventoryAccountId AS inventory_account_id_detailed,  
        @CostofGoodsAccountId AS costofgoods_account_id,  
        @RevenueAccountId AS revenue_account_id,  
        @ReturnAccountId AS return_account_id,  
        @ExpenseAccountId AS expense_account_id,  
        @PurchaseOffsetAccountId AS purchase_offset_account_id  
    FROM items I  
    LEFT JOIN cost_center CC ON CC.id = I.cost_center_id  
    LEFT JOIN item_groups IG ON IG.id = I.item_group_id  
    LEFT JOIN item_groups_accounting IGA ON IGA.item_group_id = I.item_group_id AND IGA.account_id = 4  
    LEFT JOIN uom_groups U ON I.uom_group_id = U.id  
    LEFT JOIN #ItemPricing IP ON IP.item_id = I.id  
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
    @ItemId AS item_id,  
    W.id AS warehouse_id,  
    W.warehouse_name,  
    ISNULL(IW.is_default, 0) AS is_default,  
    ISNULL(ST.stock_available, 0) AS stock_available,  
    ISNULL(ST.item_cost, 0) AS item_cost,  
    -- Committed qty from open Sales Order lines  
   ISNULL((  
    SELECT SUM(SOI.delivery_remaining_qty)  
    FROM sales_orders_items SOI  
    INNER JOIN sales_orders SO ON SO.id = SOI.order_id  
    WHERE SOI.item_id = @ItemId  
      AND SOI.warehouse_id = W.id  
      AND SOI.delivery_remaining_qty > 0  
      AND SOI.delivery_status = 1  -- ADD THIS LINE  
      AND (SOI.is_deleted = 0 OR SOI.is_deleted IS NULL)  
      AND SO.status NOT IN ('closed', 'cancelled','Closed', 'Cancelled')  
      AND SO.is_active = 1  
), 0) AS committed_qty,  
    -- Ordered qty from open Purchase Order lines  
    ISNULL((  
        SELECT SUM(POI.remaining_qty)  
        FROM purchase_orders_items POI  
        INNER JOIN purchase_orders PO ON PO.id = POI.order_id  
        WHERE POI.item_id = @ItemId  
          AND POI.warehouse_id = W.id  
          AND POI.remaining_qty > 0  
          AND POI.is_deleted = 0  
          AND PO.status NOT IN ('closed', 'cancelled', 'Closed', 'Cancelled')  
          AND PO.is_active = 1  
    ), 0) AS ordered_qty  
FROM warehouses W  
LEFT JOIN item_warehouse IW ON IW.warehouse_id = W.id AND IW.item_id = @ItemId  
OUTER APPLY (  
    SELECT TOP 1 stock_available, item_cost  
    FROM stocks   
    WHERE item_id = @ItemId   
        AND warehouse_id = W.id  
    ORDER BY id DESC  
) ST  
WHERE W.is_active = 1  
ORDER BY ISNULL(IW.is_default, 0) DESC, W.warehouse_name;  
  
  
  
-- Include warehouses that have stock but not in item_warehouse  
SELECT  
    @ItemId AS item_id,  
    ST.warehouse_id,  
    W.warehouse_name,  
    0 AS is_default,  
    ST.stock_available,  
    ST.item_cost,  
   ISNULL((  
    SELECT SUM(SOI.delivery_remaining_qty)  
    FROM sales_orders_items SOI  
    INNER JOIN sales_orders SO ON SO.id = SOI.order_id  
    WHERE SOI.item_id = @ItemId  
      AND SOI.warehouse_id = W.id  
      AND SOI.delivery_remaining_qty > 0  
      AND SOI.delivery_status = 1  -- ADD THIS LINE  
      AND (SOI.is_deleted = 0 OR SOI.is_deleted IS NULL)  
      AND SO.status NOT IN ('closed', 'cancelled','Closed', 'Cancelled')  
      AND SO.is_active = 1  
), 0) AS committed_qty,  
    ISNULL((  
        SELECT SUM(POI.remaining_qty)  
        FROM purchase_orders_items POI  
        INNER JOIN purchase_orders PO ON PO.id = POI.order_id  
        WHERE POI.item_id = @ItemId  
          AND POI.warehouse_id = ST.warehouse_id  
          AND POI.remaining_qty > 0  
          AND POI.is_deleted = 0  
          AND PO.status NOT IN ('closed', 'cancelled','Closed', 'Cancelled')  
          AND PO.is_active = 1  
    ), 0) AS ordered_qty  
FROM (  
    SELECT TOP 1 WITH TIES  
        warehouse_id,   
        stock_available,   
        item_cost  
    FROM stocks   
    WHERE item_id = @ItemId  
    ORDER BY ROW_NUMBER() OVER (PARTITION BY warehouse_id ORDER BY id DESC)  
) ST  
INNER JOIN warehouses W ON ST.warehouse_id = W.id  
WHERE ST.stock_available > 0  
    AND W.is_active = 1  
    AND NOT EXISTS (  
        SELECT 1 FROM item_warehouse IW2   
        WHERE IW2.item_id = @ItemId   
            AND IW2.warehouse_id = ST.warehouse_id  
    )  
ORDER BY is_default DESC, warehouse_name;  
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
      
    -- Cleanup  
    DROP TABLE #ItemPricing;  
    DROP TABLE #WarehouseAccounting;  
    DROP TABLE #ItemGroupAccounting;  
    DROP TABLE #ItemLevelAccounting;  
      
END  



ALTER TABLE bp_opening_items ADD original_opening_balance DECIMAL(18,3) NULL;





USE [efs_live_db]
GO
/****** Object:  StoredProcedure [dbo].[getCustomerAging]    Script Date: 19-09-2026 02:06:36 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO

ALTER PROCEDURE [dbo].[getCustomerAging]
  @fdate DATE,
  @tdate DATE,
  @adate DATE,
  @customerCodes NVARCHAR(MAX),  -- Comma-separated list of codes
  @dateType NVARCHAR(50) = 'posting_date',
  @agingIntervals NVARCHAR(200) = '30,60,90,120',  -- NEW: comma-separated breakpoints, any count
  @intervalType NVARCHAR(10) = 'Days',  -- 'Days' or 'Months'
  @branchId INT = NULL,
  @salesEmpId INT = NULL
AS
BEGIN
  SET NOCOUNT ON;

  -- =====================================================================
  -- Date column per source table, based on @dateType
  -- (unchanged existing pattern, extended to the new source tables)
  -- =====================================================================
  DECLARE @dateColumn NVARCHAR(100);      -- sales_invoice (existing)
  SET @dateColumn =
    CASE @dateType
      WHEN 'Posting Date' THEN 'si.posting_date'
      WHEN 'Due Date' THEN 'si.due_date'
      WHEN 'Document Date' THEN 'si.invoice_date'
      ELSE 'si.posting_date'
    END;
  DECLARE @dateColumn2 NVARCHAR(100) = REPLACE(@dateColumn, 'si.', 'si2.');

  DECLARE @dateColumnSAP NVARCHAR(100);   -- sales_adv_pay
  SET @dateColumnSAP =
    CASE @dateType
      WHEN 'Posting Date' THEN 'sap.posting_date'
      WHEN 'Due Date' THEN 'sap.due_date'
      WHEN 'Document Date' THEN 'sap.invoice_date'
      ELSE 'sap.posting_date'
    END;
  DECLARE @dateColumnSAP2 NVARCHAR(100) = REPLACE(@dateColumnSAP, 'sap.', 'sap2.');

  DECLARE @dateColumnSCM NVARCHAR(100);   -- sales_creditmemo
  SET @dateColumnSCM =
    CASE @dateType
      WHEN 'Posting Date' THEN 'scm.posting_date'
      WHEN 'Due Date' THEN 'scm.due_date'
      WHEN 'Document Date' THEN 'scm.credit_date'
      ELSE 'scm.posting_date'
    END;
  DECLARE @dateColumnSCM2 NVARCHAR(100) = REPLACE(@dateColumnSCM, 'scm.', 'scm2.');

  DECLARE @dateColumnIP NVARCHAR(100);    -- incoming_payments
  SET @dateColumnIP =
    CASE @dateType
      WHEN 'Posting Date' THEN 'ip.posting_date'
      WHEN 'Due Date' THEN 'ip.due_date'
      WHEN 'Document Date' THEN 'ip.document_date'
      ELSE 'ip.posting_date'
    END;
  DECLARE @dateColumnIP2 NVARCHAR(100) = REPLACE(@dateColumnIP, 'ip.', 'ip2.');

  DECLARE @dateColumnIPBP NVARCHAR(100) = REPLACE(@dateColumnIP, 'ip.', 'ipbp.');  -- NEW: BP Opening payment date

  DECLARE @dateColumnJE NVARCHAR(100);    -- journal_entry (CUSTOMER-tagged)
  SET @dateColumnJE =
    CASE @dateType
      WHEN 'Posting Date' THEN 'je.posting_date'
      WHEN 'Due Date' THEN 'je.due_date'
      WHEN 'Document Date' THEN 'je.document_date'
      ELSE 'je.posting_date'
    END;
  DECLARE @dateColumnJE2 NVARCHAR(100) = REPLACE(@dateColumnJE, 'je.', 'je2.');

  DECLARE @sql NVARCHAR(MAX);

    -- =====================================================================
  -- NEW: If no BP is selected, treat it as "all customers".
  -- Every existing `c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, ','))`
  -- clause further down is untouched — it just now matches every customer id.
  -- =====================================================================
  IF @customerCodes IS NULL OR LTRIM(RTRIM(@customerCodes)) = ''
BEGIN
    SELECT @customerCodes = STRING_AGG(CAST(id AS NVARCHAR(MAX)), ',')   -- MAX, not 50
    FROM dbo.businesspartners
    WHERE is_active = 1
      AND partner_type = 'Customer'

    SET @customerCodes = ISNULL(@customerCodes, '')
END

  -- =====================================================================
  -- Aging CASE-block builder. Same DATEDIFF logic as the original,
  -- parameterized by: date column, the "open amount" expression, and
  -- the row type label. Used once per source table below.
  -- =====================================================================
 DECLARE @unit NVARCHAR(10) = CASE WHEN @intervalType = 'Days' THEN 'DAY' ELSE 'MONTH' END;

  -- =====================================================================
  -- NEW: Parse @agingIntervals into an ordered table of breakpoints,
  -- then build the aging CASE block dynamically for N breakpoints
  -- producing N+1 buckets (aging_1 .. aging_N, plus a final catch-all
  -- aging_(N+1) for "> last breakpoint").
  -- =====================================================================
  DECLARE @Boundaries TABLE (rn INT IDENTITY(1,1), breakpoint INT);

  ;WITH XmlBoundaries AS (
      SELECT CAST('<x>' + REPLACE(@agingIntervals, ',', '</x><x>') + '</x>' AS XML) AS xmlData
  )
  INSERT INTO @Boundaries (breakpoint)
  SELECT x.value('.', 'INT')
  FROM XmlBoundaries
  CROSS APPLY xmlData.nodes('/x') AS T(x);

  DECLARE @lastBreakpoint INT = (SELECT MAX(breakpoint) FROM @Boundaries);
  DECLARE @bucketCount INT = (SELECT COUNT(*) FROM @Boundaries) + 1;

  DECLARE @agingBlock NVARCHAR(MAX) =
    'DATEDIFF(' + @unit + ', {DATECOL}, @adate) AS DateDiff,
    CASE WHEN DATEDIFF(' + @unit + ', {DATECOL}, @adate) < 0
      THEN {AMT} ELSE 0 END AS future_rem_balance,
    ';

  DECLARE @prevBreakpoint INT = 0;
  DECLARE @curBreakpoint INT;
  DECLARE @curRn INT;

  DECLARE bucket_cursor CURSOR LOCAL FAST_FORWARD FOR
    SELECT rn, breakpoint FROM @Boundaries ORDER BY rn;

  OPEN bucket_cursor;
  FETCH NEXT FROM bucket_cursor INTO @curRn, @curBreakpoint;

  WHILE @@FETCH_STATUS = 0
  BEGIN
    SET @agingBlock += 
      'CASE WHEN DATEDIFF(' + @unit + ', {DATECOL}, @adate)
        BETWEEN ' + CAST(@prevBreakpoint + 1 AS NVARCHAR) + ' AND ' + CAST(@curBreakpoint AS NVARCHAR) + '
        THEN {AMT} ELSE 0 END AS aging_' + CAST(@curRn AS NVARCHAR) + ',
      ';
    SET @prevBreakpoint = @curBreakpoint;
    FETCH NEXT FROM bucket_cursor INTO @curRn, @curBreakpoint;
  END
  CLOSE bucket_cursor;
  DEALLOCATE bucket_cursor;

  SET @agingBlock +=
    'CASE WHEN DATEDIFF(' + @unit + ', {DATECOL}, @adate) > ' + CAST(@lastBreakpoint AS NVARCHAR) + '
      THEN {AMT} ELSE 0 END AS aging_' + CAST(@bucketCount AS NVARCHAR) + '
    ';

  DECLARE @agingBlockSI  NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumn),  '{AMT}', 'ISNULL(si.balance_amount, 0)');
  DECLARE @agingBlockSAP NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnSAP), '{AMT}', '-ISNULL(sap.balance_amount, 0)');
  DECLARE @agingBlockSCM NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnSCM), '{AMT}', '-ISNULL(scm.balance_amount, 0)');
  DECLARE @agingBlockIP NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnIP), '{AMT}', '-ISNULL(ip.open_balance, ip.total_amount)');
  DECLARE @agingBlockIPBP NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnIP), '{AMT}', '-ISNULL(ipi.total_payment, 0)');
  DECLARE @agingBlockJE  NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnJE),  '{AMT}', '(ISNULL(jea.debit,0) - ISNULL(jea.credit,0))');

  -- =====================================================================
  -- Main dynamic SQL: 3 recordsets, same as before, with additional
  -- UNION ALL branches added to recordset 1 (line items) and the
  -- opening-balance calc in recordset 2.
  -- =====================================================================
  SET @sql = CAST('
    -- =================================================================
    -- Recordset 1: Line items across all customer-facing document types
    -- =================================================================

    -- Sales Invoice (existing, unchanged)
    SELECT
        c.code AS customer_code,
        c.name AS customer_name,
        c.id AS businessPartnerID,
        si.id,
        si.invoice_no AS doc_no,
        si.invoice_date AS doc_date,
        si.posting_date,
        si.due_date,
        pt.name AS payment_term,
        si.customer_ref_no,
		si.customer_order_no,
        ''Invoice'' AS type,
        si.total AS doc_total,
        ISNULL(si.balance_amount, 0) AS balance_due,
        ' AS NVARCHAR(MAX)) + @agingBlockSI + ',
        (SELECT CONCAT(first_name, '' '', last_name) FROM employee WHERE id = si.sales_emp_id) AS SalesPerson,
        (SELECT name FROM branch_details WHERE id = si.branch_showroom_id) AS BranchName,
        si.remarks
    FROM dbo.sales_invoice si
	INNER JOIN dbo.businesspartners c ON si.customer_id = c.id
	LEFT JOIN dbo.payment_terms pt ON pt.id = si.payment_term_id
	WHERE si.is_active = 1
      AND ISNULL(si.balance_amount, 0) != 0
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
	  AND (@branchId IS NULL OR c.branch_showroom_id = @branchId)
	  AND (@salesEmpId IS NULL OR si.sales_emp_id = @salesEmpId OR c.sales_emp_id = @salesEmpId)
      AND ' + @dateColumn + ' <= @adate

    UNION ALL
    -- Sales Advance Payment (unapplied portion, treated as a credit against receivable)
    SELECT
        c.code AS customer_code,
        c.name AS customer_name,
        c.id AS businessPartnerID,
        sap.id,
        sap.invoice_no AS doc_no,
        sap.invoice_date AS doc_date,
        sap.posting_date,
        sap.due_date,
        pt.name AS payment_term,
        sap.customer_ref_no,
		NULL AS customer_order_no,
        ''Advance Payment'' AS type,
        sap.total AS doc_total,
        -ISNULL(sap.balance_amount, 0) AS balance_due,
        ' + @agingBlockSAP + ',
        (SELECT CONCAT(first_name, '' '', last_name) FROM employee WHERE id = sap.sales_emp_id) AS SalesPerson,
        (SELECT name FROM branch_details WHERE id = sap.branch_id) AS BranchName,
        sap.remarks
    FROM dbo.sales_adv_pay sap
    INNER JOIN dbo.businesspartners c ON sap.customer_id = c.id
    LEFT JOIN dbo.payment_terms pt ON pt.id = sap.payment_term_id
    WHERE sap.is_active = 1
      AND ISNULL(sap.balance_amount, 0) != 0
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
	  AND (@branchId IS NULL OR c.branch_showroom_id = @branchId)
	  AND (@salesEmpId IS NULL OR sap.sales_emp_id = @salesEmpId OR c.sales_emp_id = @salesEmpId)
      AND ' + @dateColumnSAP + ' <= @adate

    UNION ALL
    -- Sales Credit Memo (unapplied portion, treated as a credit against receivable)
    SELECT
        c.code AS customer_code,
        c.name AS customer_name,
        c.id AS businessPartnerID,
        scm.id,
        scm.credit_no AS doc_no,
        scm.credit_date AS doc_date,
        scm.posting_date,
        scm.due_date,
        pt.name AS payment_term,
        scm.customer_ref_no,
		NULL AS customer_order_no,
        ''Credit Memo'' AS type,
        scm.total AS doc_total,
        -ISNULL(scm.balance_amount, 0) AS balance_due,
        ' + @agingBlockSCM + ',
        (SELECT CONCAT(first_name, '' '', last_name) FROM employee WHERE id = scm.sales_emp_id) AS SalesPerson,
        (SELECT name FROM branch_details WHERE id = scm.branch_showroom_id) AS BranchName,
        scm.remarks
    FROM dbo.sales_creditmemo scm
    INNER JOIN dbo.businesspartners c ON scm.customer_id = c.id
    LEFT JOIN dbo.payment_terms pt ON pt.id = scm.payment_term_id
    WHERE scm.is_active = 1
      AND ISNULL(scm.balance_amount, 0) != 0
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
	  AND (@branchId IS NULL OR c.branch_showroom_id = @branchId)
	  AND (@salesEmpId IS NULL OR scm.sales_emp_id = @salesEmpId OR c.sales_emp_id = @salesEmpId)
      AND ' + @dateColumnSCM + ' <= @adate

    UNION ALL
    -- Incoming Payment, on-account portion only (money received, not yet applied to any invoice)
    SELECT
        c.code AS customer_code,
        c.name AS customer_name,
        c.id AS businessPartnerID,
        ip.id,
        ip.incoming_no AS doc_no,
        ip.document_date AS doc_date,
        ip.posting_date,
        ip.due_date,
        NULL AS payment_term,
        ip.reference AS customer_ref_no,
		NULL AS customer_order_no,
        ''Incoming Payment (On Account)'' AS type,
		ip.total_amount AS doc_total,
		-ISNULL(ip.open_balance, 0) AS balance_due,
		' + @agingBlockIP + ',
        (SELECT CONCAT(first_name, '' '', last_name) FROM employee WHERE id = ip.sales_emp_id) AS SalesPerson,
        (SELECT name FROM branch_details WHERE id = ip.branch_showroom_id) AS BranchName,
        ip.remarks
    FROM dbo.incoming_payments ip
    INNER JOIN dbo.businesspartners c ON ip.vendor_id = c.id
    WHERE ip.payment_on_account = 1
        AND ISNULL(ip.open_balance, ip.total_amount) != 0
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
	  AND (@branchId IS NULL OR c.branch_showroom_id = @branchId)
	  AND (@salesEmpId IS NULL OR ip.sales_emp_id = @salesEmpId OR c.sales_emp_id = @salesEmpId)
      AND ' + @dateColumnIP + ' <= @adate

    

   UNION ALL
-- Journal Entry, Direct JE postings against the customer
SELECT
    c.code AS customer_code,
    c.name AS customer_name,
    c.id AS businessPartnerID,
    je.id,
    CAST(je.journal_no AS NVARCHAR(50)) AS doc_no,
    je.document_date AS doc_date,
    je.posting_date,
    je.due_date,
    NULL AS payment_term,
    NULL AS customer_ref_no,
    NULL AS customer_order_no,
    ''Journal Entry'' AS type,
    je.total_amount AS doc_total,
    (ISNULL(jea.debit,0) - ISNULL(jea.credit,0)) AS balance_due,
    ' + @agingBlockJE + ',
    NULL AS SalesPerson,
    (SELECT name FROM branch_details WHERE id = je.branch_id) AS BranchName,
    CAST(je.remarks AS NVARCHAR(MAX)) AS remarks
FROM dbo.journal_entry je
INNER JOIN dbo.journal_entry_accounting jea ON je.id = jea.journal_id
INNER JOIN dbo.businesspartners c
    ON jea.gl_account_id = c.accounts_receivable_id
    OR jea.control_account_id = c.accounts_receivable_id
WHERE je.origin = ''JE''
  AND ISNULL(je.is_active, 1) = 1
  AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
  AND (@branchId IS NULL OR c.branch_showroom_id = @branchId)
  AND (@salesEmpId IS NULL OR c.sales_emp_id = @salesEmpId)
  AND ' + @dateColumnJE + ' <= @adate
    UNION ALL
    -- BP Opening balance dated within the report period (previously invisible
    -- anchor (< @fdate) nor covered by any other document-type branch)
    SELECT
        c.code AS customer_code,
        c.name AS customer_name,
        c.id AS businessPartnerID,
        bo.id,
        CAST(bo.id AS NVARCHAR(50)) AS doc_no,
        bo.document_date AS doc_date,
        bo.document_date AS posting_date,
        bo.document_date AS due_date,
        NULL AS payment_term,
        NULL AS customer_ref_no,
        NULL AS customer_order_no,
        ''Opening Balance'' AS type,
        bod.opening_balance AS doc_total,
        (bod.opening_balance - ISNULL((
            SELECT SUM(ipi.total_payment)
            FROM dbo.incoming_payments_items ipi
            WHERE ipi.document_type = ''Bp Opening''
              AND ipi.invoice_id = bo.id
        ), 0)) AS balance_due,
        ' + REPLACE(
              REPLACE(@agingBlock, '{DATECOL}', 'bo.document_date'),
              '{AMT}',
              '(bod.opening_balance - ISNULL((SELECT SUM(ipi2.total_payment) FROM dbo.incoming_payments_items ipi2 WHERE ipi2.document_type = ''Bp Opening'' AND ipi2.invoice_id = bo.id), 0))'
        ) + ',
        (SELECT CONCAT(first_name, '' '', last_name) FROM employee WHERE id = c.sales_emp_id) AS SalesPerson,
(SELECT name FROM branch_details WHERE id = c.branch_showroom_id) AS BranchName,
NULL AS remarks
FROM dbo.bp_opening_items bod
INNER JOIN dbo.bp_opening bo ON bod.bp_opening_id = bo.id
INNER JOIN dbo.businesspartners c ON bod.bp_id = c.id
    WHERE bo.is_active = 1
      AND ISNULL(bod.opening_balance, 0) != 0
      AND bo.document_date BETWEEN @fdate AND @tdate
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
      AND (@branchId IS NULL OR c.branch_showroom_id = @branchId)
	  AND (@salesEmpId IS NULL OR c.sales_emp_id = @salesEmpId)
      AND ISNULL(bod.opening_balance - ISNULL((
      SELECT SUM(ipi3.total_payment)
      FROM dbo.incoming_payments_items ipi3
      WHERE ipi3.document_type = ''Bp Opening''
        AND ipi3.invoice_id = bo.id
  ), 0), 0) != 0

    ORDER BY customer_code, doc_date;

    -- =================================================================
    -- Recordset 2: Opening balance per customer
    -- = latest BP Opening anchor (if any)
    --   + all SI/SAP/SCM/IP/JE amounts strictly before @fdate
    -- =================================================================
    ;WITH BPOpeningPayments AS (
    SELECT
        ipi.invoice_id AS bp_opening_id,   -- this is bp_opening.id (the header), NOT bp_opening_items.id
        SUM(ipi.total_payment) AS collected_amount
    FROM dbo.incoming_payments_items ipi
    INNER JOIN dbo.incoming_payments ipbp ON ipi.incoming_payment_id = ipbp.id
    WHERE ipi.document_type = ''Bp Opening''
      AND ' + @dateColumnIPBP + ' < @fdate
    GROUP BY ipi.invoice_id
),
BPAnchor AS (
    SELECT
        bod.bp_id,
        SUM(bod.opening_balance - ISNULL(bop.collected_amount, 0)) AS opening_balance
    FROM dbo.bp_opening_items bod
    INNER JOIN dbo.bp_opening bo ON bod.bp_opening_id = bo.id
    LEFT JOIN BPOpeningPayments bop ON bop.bp_opening_id = bo.id   -- join on header id
    WHERE bo.is_active = 1
      AND bo.document_date < @fdate
    GROUP BY bod.bp_id
),
LatestAnchor AS (
    SELECT bp_id, opening_balance
    FROM BPAnchor
)
    SELECT
        c.code AS customer_code,
        c.name AS customer_name,
        c.id AS businessPartnerID,
        ISNULL(la.opening_balance, 0) AS opening_balance,
        (SELECT CONCAT(first_name, '' '', last_name) FROM employee WHERE id = c.sales_emp_id) AS SalesPerson,
        (SELECT name FROM branch_details WHERE id = c.branch_showroom_id) AS BranchName
        FROM dbo.businesspartners c
    LEFT JOIN LatestAnchor la ON la.bp_id = c.id
    WHERE c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
      AND (@branchId IS NULL OR c.branch_showroom_id = @branchId)
    ;

    -- =================================================================
    -- Recordset 3: Invoice payment matching (existing, unchanged --
    -- still Sales Invoice specific, since this join is about matching
    -- an invoice to the incoming payment lines that settled it)
    -- =================================================================
    ;WITH InvoicePayments AS (
        SELECT
            ipi.invoice_id,
            ip.incoming_no,
            ip.id AS incoming_payment_id,
            ipi.total_payment,
            ROW_NUMBER() OVER (PARTITION BY ipi.invoice_id ORDER BY ip.posting_date DESC, ip.id DESC) AS rn
        FROM dbo.incoming_payments_items ipi
        INNER JOIN dbo.incoming_payments ip ON ipi.incoming_payment_id = ip.id
        INNER JOIN dbo.sales_invoice si3 ON ipi.invoice_id = si3.id
        WHERE si3.customer_id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
    )
    SELECT
        invoice_id,
        SUM(total_payment) AS collected_amount,
        MAX(CASE WHEN rn = 1 THEN incoming_no END) AS incoming_no,
        MAX(CASE WHEN rn = 1 THEN incoming_payment_id END) AS incoming_payment_id
    FROM InvoicePayments
    GROUP BY invoice_id;

    -- =================================================================
    -- Recordset 4: Incoming payments collected against BP Opening
    -- DURING the report period (@fdate..@tdate). This is merged into
    -- the "Opening Balance" summary row on the frontend, NOT added as
    -- its own document row.
    -- =================================================================
    SELECT
        c.code AS customer_code,
        SUM(ipi.total_payment) AS opening_balance_collected,
        MAX(ip.incoming_no) AS incoming_no,
        MAX(ip.id) AS incoming_payment_id
    FROM dbo.incoming_payments_items ipi
    INNER JOIN dbo.incoming_payments ip ON ipi.incoming_payment_id = ip.id
    INNER JOIN dbo.bp_opening bo ON bo.id = ipi.invoice_id
    INNER JOIN dbo.bp_opening_items boi ON boi.bp_opening_id = bo.id AND boi.bp_id = ip.vendor_id
    INNER JOIN dbo.businesspartners c ON c.id = ip.vendor_id
    WHERE ipi.document_type = ''Bp Opening''
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
      AND ' + @dateColumnIP + ' BETWEEN @fdate AND @tdate
      AND bo.document_date < @fdate
    GROUP BY c.code;
  ';                       -- <<< the ONE closing quote now goes here

  EXEC sp_executesql
    @sql,
    N'@fdate DATE, @tdate DATE, @adate DATE, @customerCodes NVARCHAR(MAX), @intervalType NVARCHAR(10), @branchId INT, @salesEmpId INT',
    @fdate = @fdate,
    @tdate = @tdate,
    @adate = @adate,
    @customerCodes = @customerCodes,
    @intervalType = @intervalType,
    @branchId = @branchId,
    @salesEmpId = @salesEmpId;
END;




/****** Object:  StoredProcedure [dbo].[getCustomerAging]    Script Date: 19-09-2026 02:06:36 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO

ALTER PROCEDURE [dbo].[getCustomerAging]
  @fdate DATE,
  @tdate DATE,
  @adate DATE,
  @customerCodes NVARCHAR(MAX),  -- Comma-separated list of codes
  @dateType NVARCHAR(50) = 'posting_date',
  @agingIntervals NVARCHAR(200) = '30,60,90,120',  -- NEW: comma-separated breakpoints, any count
  @intervalType NVARCHAR(10) = 'Days',  -- 'Days' or 'Months'
  @branchId INT = NULL,
  @salesEmpId INT = NULL
AS
BEGIN
  SET NOCOUNT ON;

  -- =====================================================================
  -- Date column per source table, based on @dateType
  -- (unchanged existing pattern, extended to the new source tables)
  -- =====================================================================
  DECLARE @dateColumn NVARCHAR(100);      -- sales_invoice (existing)
  SET @dateColumn =
    CASE @dateType
      WHEN 'Posting Date' THEN 'si.posting_date'
      WHEN 'Due Date' THEN 'si.due_date'
      WHEN 'Document Date' THEN 'si.invoice_date'
      ELSE 'si.posting_date'
    END;
  DECLARE @dateColumn2 NVARCHAR(100) = REPLACE(@dateColumn, 'si.', 'si2.');

  DECLARE @dateColumnSAP NVARCHAR(100);   -- sales_adv_pay
  SET @dateColumnSAP =
    CASE @dateType
      WHEN 'Posting Date' THEN 'sap.posting_date'
      WHEN 'Due Date' THEN 'sap.due_date'
      WHEN 'Document Date' THEN 'sap.invoice_date'
      ELSE 'sap.posting_date'
    END;
  DECLARE @dateColumnSAP2 NVARCHAR(100) = REPLACE(@dateColumnSAP, 'sap.', 'sap2.');

  DECLARE @dateColumnSCM NVARCHAR(100);   -- sales_creditmemo
  SET @dateColumnSCM =
    CASE @dateType
      WHEN 'Posting Date' THEN 'scm.posting_date'
      WHEN 'Due Date' THEN 'scm.due_date'
      WHEN 'Document Date' THEN 'scm.credit_date'
      ELSE 'scm.posting_date'
    END;
  DECLARE @dateColumnSCM2 NVARCHAR(100) = REPLACE(@dateColumnSCM, 'scm.', 'scm2.');

  DECLARE @dateColumnIP NVARCHAR(100);    -- incoming_payments
  SET @dateColumnIP =
    CASE @dateType
      WHEN 'Posting Date' THEN 'ip.posting_date'
      WHEN 'Due Date' THEN 'ip.due_date'
      WHEN 'Document Date' THEN 'ip.document_date'
      ELSE 'ip.posting_date'
    END;
  DECLARE @dateColumnIP2 NVARCHAR(100) = REPLACE(@dateColumnIP, 'ip.', 'ip2.');

  DECLARE @dateColumnIPBP NVARCHAR(100) = REPLACE(@dateColumnIP, 'ip.', 'ipbp.');  -- NEW: BP Opening payment date

  DECLARE @dateColumnJE NVARCHAR(100);    -- journal_entry (CUSTOMER-tagged)
  SET @dateColumnJE =
    CASE @dateType
      WHEN 'Posting Date' THEN 'je.posting_date'
      WHEN 'Due Date' THEN 'je.due_date'
      WHEN 'Document Date' THEN 'je.document_date'
      ELSE 'je.posting_date'
    END;
  DECLARE @dateColumnJE2 NVARCHAR(100) = REPLACE(@dateColumnJE, 'je.', 'je2.');

  DECLARE @sql NVARCHAR(MAX);

    -- =====================================================================
  -- NEW: If no BP is selected, treat it as "all customers".
  -- Every existing `c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, ','))`
  -- clause further down is untouched — it just now matches every customer id.
  -- =====================================================================
  IF @customerCodes IS NULL OR LTRIM(RTRIM(@customerCodes)) = ''
BEGIN
    SELECT @customerCodes = STRING_AGG(CAST(id AS NVARCHAR(MAX)), ',')   -- MAX, not 50
    FROM dbo.businesspartners
    WHERE is_active = 1
      AND partner_type = 'Customer'

    SET @customerCodes = ISNULL(@customerCodes, '')
END

  -- =====================================================================
  -- Aging CASE-block builder. Same DATEDIFF logic as the original,
  -- parameterized by: date column, the "open amount" expression, and
  -- the row type label. Used once per source table below.
  -- =====================================================================
 DECLARE @unit NVARCHAR(10) = CASE WHEN @intervalType = 'Days' THEN 'DAY' ELSE 'MONTH' END;

  -- =====================================================================
  -- NEW: Parse @agingIntervals into an ordered table of breakpoints,
  -- then build the aging CASE block dynamically for N breakpoints
  -- producing N+1 buckets (aging_1 .. aging_N, plus a final catch-all
  -- aging_(N+1) for "> last breakpoint").
  -- =====================================================================
  DECLARE @Boundaries TABLE (rn INT IDENTITY(1,1), breakpoint INT);

  ;WITH XmlBoundaries AS (
      SELECT CAST('<x>' + REPLACE(@agingIntervals, ',', '</x><x>') + '</x>' AS XML) AS xmlData
  )
  INSERT INTO @Boundaries (breakpoint)
  SELECT x.value('.', 'INT')
  FROM XmlBoundaries
  CROSS APPLY xmlData.nodes('/x') AS T(x);

  DECLARE @lastBreakpoint INT = (SELECT MAX(breakpoint) FROM @Boundaries);
  DECLARE @bucketCount INT = (SELECT COUNT(*) FROM @Boundaries) + 1;

  DECLARE @agingBlock NVARCHAR(MAX) =
    'DATEDIFF(' + @unit + ', {DATECOL}, @adate) AS DateDiff,
    CASE WHEN DATEDIFF(' + @unit + ', {DATECOL}, @adate) < 0
      THEN {AMT} ELSE 0 END AS future_rem_balance,
    ';

  DECLARE @prevBreakpoint INT = 0;
  DECLARE @curBreakpoint INT;
  DECLARE @curRn INT;

  DECLARE bucket_cursor CURSOR LOCAL FAST_FORWARD FOR
    SELECT rn, breakpoint FROM @Boundaries ORDER BY rn;

  OPEN bucket_cursor;
  FETCH NEXT FROM bucket_cursor INTO @curRn, @curBreakpoint;

  WHILE @@FETCH_STATUS = 0
  BEGIN
    SET @agingBlock += 
      'CASE WHEN DATEDIFF(' + @unit + ', {DATECOL}, @adate)
        BETWEEN ' + CAST(@prevBreakpoint + 1 AS NVARCHAR) + ' AND ' + CAST(@curBreakpoint AS NVARCHAR) + '
        THEN {AMT} ELSE 0 END AS aging_' + CAST(@curRn AS NVARCHAR) + ',
      ';
    SET @prevBreakpoint = @curBreakpoint;
    FETCH NEXT FROM bucket_cursor INTO @curRn, @curBreakpoint;
  END
  CLOSE bucket_cursor;
  DEALLOCATE bucket_cursor;

  SET @agingBlock +=
    'CASE WHEN DATEDIFF(' + @unit + ', {DATECOL}, @adate) > ' + CAST(@lastBreakpoint AS NVARCHAR) + '
      THEN {AMT} ELSE 0 END AS aging_' + CAST(@bucketCount AS NVARCHAR) + '
    ';

  DECLARE @agingBlockSI  NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumn),  '{AMT}', 'ISNULL(si.balance_amount, 0)');
  DECLARE @agingBlockSAP NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnSAP), '{AMT}', '-ISNULL(sap.balance_amount, 0)');
  DECLARE @agingBlockSCM NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnSCM), '{AMT}', '-ISNULL(scm.balance_amount, 0)');
  DECLARE @agingBlockIP NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnIP), '{AMT}', '-ISNULL(ip.open_balance, ip.total_amount)');
  DECLARE @agingBlockIPBP NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnIP), '{AMT}', '-ISNULL(ipi.total_payment, 0)');
  DECLARE @agingBlockJE  NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnJE),  '{AMT}', '(ISNULL(jea.debit,0) - ISNULL(jea.credit,0))');

  -- =====================================================================
  -- Main dynamic SQL: 3 recordsets, same as before, with additional
  -- UNION ALL branches added to recordset 1 (line items) and the
  -- opening-balance calc in recordset 2.
  -- =====================================================================
  SET @sql = CAST('
    -- =================================================================
    -- Recordset 1: Line items across all customer-facing document types
    -- =================================================================

    -- Sales Invoice (existing, unchanged)
    SELECT
        c.code AS customer_code,
        c.name AS customer_name,
        c.id AS businessPartnerID,
        si.id,
        si.invoice_no AS doc_no,
        si.invoice_date AS doc_date,
        si.posting_date,
        si.due_date,
        pt.name AS payment_term,
        si.customer_ref_no,
		si.customer_order_no,
        ''Invoice'' AS type,
        si.total AS doc_total,
        ISNULL(si.balance_amount, 0) AS balance_due,
        ' AS NVARCHAR(MAX)) + @agingBlockSI + ',
        (SELECT CONCAT(first_name, '' '', last_name) FROM employee WHERE id = si.sales_emp_id) AS SalesPerson,
        (SELECT name FROM branch_details WHERE id = si.branch_showroom_id) AS BranchName,
        si.remarks
    FROM dbo.sales_invoice si
	INNER JOIN dbo.businesspartners c ON si.customer_id = c.id
	LEFT JOIN dbo.payment_terms pt ON pt.id = si.payment_term_id
	WHERE si.is_active = 1
      AND ISNULL(si.balance_amount, 0) != 0
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
	  AND (@branchId IS NULL OR c.branch_showroom_id = @branchId)
	  AND (@salesEmpId IS NULL OR si.sales_emp_id = @salesEmpId OR c.sales_emp_id = @salesEmpId)
      AND ' + @dateColumn + ' <= @adate

    UNION ALL
    -- Sales Advance Payment (unapplied portion, treated as a credit against receivable)
    SELECT
        c.code AS customer_code,
        c.name AS customer_name,
        c.id AS businessPartnerID,
        sap.id,
        sap.invoice_no AS doc_no,
        sap.invoice_date AS doc_date,
        sap.posting_date,
        sap.due_date,
        pt.name AS payment_term,
        sap.customer_ref_no,
		NULL AS customer_order_no,
        ''Advance Payment'' AS type,
        sap.total AS doc_total,
        -ISNULL(sap.balance_amount, 0) AS balance_due,
        ' + @agingBlockSAP + ',
        (SELECT CONCAT(first_name, '' '', last_name) FROM employee WHERE id = sap.sales_emp_id) AS SalesPerson,
        (SELECT name FROM branch_details WHERE id = sap.branch_id) AS BranchName,
        sap.remarks
    FROM dbo.sales_adv_pay sap
    INNER JOIN dbo.businesspartners c ON sap.customer_id = c.id
    LEFT JOIN dbo.payment_terms pt ON pt.id = sap.payment_term_id
    WHERE sap.is_active = 1
      AND ISNULL(sap.balance_amount, 0) != 0
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
	  AND (@branchId IS NULL OR c.branch_showroom_id = @branchId)
	  AND (@salesEmpId IS NULL OR sap.sales_emp_id = @salesEmpId OR c.sales_emp_id = @salesEmpId)
      AND ' + @dateColumnSAP + ' <= @adate

    UNION ALL
    -- Sales Credit Memo (unapplied portion, treated as a credit against receivable)
    SELECT
        c.code AS customer_code,
        c.name AS customer_name,
        c.id AS businessPartnerID,
        scm.id,
        scm.credit_no AS doc_no,
        scm.credit_date AS doc_date,
        scm.posting_date,
        scm.due_date,
        pt.name AS payment_term,
        scm.customer_ref_no,
		NULL AS customer_order_no,
        ''Credit Memo'' AS type,
        scm.total AS doc_total,
        -ISNULL(scm.balance_amount, 0) AS balance_due,
        ' + @agingBlockSCM + ',
        (SELECT CONCAT(first_name, '' '', last_name) FROM employee WHERE id = scm.sales_emp_id) AS SalesPerson,
        (SELECT name FROM branch_details WHERE id = scm.branch_showroom_id) AS BranchName,
        scm.remarks
    FROM dbo.sales_creditmemo scm
    INNER JOIN dbo.businesspartners c ON scm.customer_id = c.id
    LEFT JOIN dbo.payment_terms pt ON pt.id = scm.payment_term_id
    WHERE scm.is_active = 1
      AND ISNULL(scm.balance_amount, 0) != 0
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
	  AND (@branchId IS NULL OR c.branch_showroom_id = @branchId)
	  AND (@salesEmpId IS NULL OR scm.sales_emp_id = @salesEmpId OR c.sales_emp_id = @salesEmpId)
      AND ' + @dateColumnSCM + ' <= @adate

    UNION ALL
    -- Incoming Payment, on-account portion only (money received, not yet applied to any invoice)
    SELECT
        c.code AS customer_code,
        c.name AS customer_name,
        c.id AS businessPartnerID,
        ip.id,
        ip.incoming_no AS doc_no,
        ip.document_date AS doc_date,
        ip.posting_date,
        ip.due_date,
        NULL AS payment_term,
        ip.reference AS customer_ref_no,
		NULL AS customer_order_no,
        ''Incoming Payment (On Account)'' AS type,
		ip.total_amount AS doc_total,
		-ISNULL(ip.open_balance, ip.total_amount) AS balance_due,
		' + @agingBlockIP + ',
        (SELECT CONCAT(first_name, '' '', last_name) FROM employee WHERE id = ip.sales_emp_id) AS SalesPerson,
        (SELECT name FROM branch_details WHERE id = ip.branch_showroom_id) AS BranchName,
        ip.remarks
    FROM dbo.incoming_payments ip
    INNER JOIN dbo.businesspartners c ON ip.vendor_id = c.id
    WHERE ip.payment_on_account = 1
        AND ISNULL(ip.open_balance, ip.total_amount) != 0
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
	  AND (@branchId IS NULL OR c.branch_showroom_id = @branchId)
	  AND (@salesEmpId IS NULL OR ip.sales_emp_id = @salesEmpId OR c.sales_emp_id = @salesEmpId)
      AND ' + @dateColumnIP + ' <= @adate

    

   UNION ALL
-- Journal Entry, Direct JE postings against the customer
SELECT
    c.code AS customer_code,
    c.name AS customer_name,
    c.id AS businessPartnerID,
    je.id,
    CAST(je.journal_no AS NVARCHAR(50)) AS doc_no,
    je.document_date AS doc_date,
    je.posting_date,
    je.due_date,
    NULL AS payment_term,
    NULL AS customer_ref_no,
    NULL AS customer_order_no,
    ''Journal Entry'' AS type,
    je.total_amount AS doc_total,
    (ISNULL(jea.debit,0) - ISNULL(jea.credit,0)) AS balance_due,
    ' + @agingBlockJE + ',
    NULL AS SalesPerson,
    (SELECT name FROM branch_details WHERE id = je.branch_id) AS BranchName,
    CAST(je.remarks AS NVARCHAR(MAX)) AS remarks
FROM dbo.journal_entry je
INNER JOIN dbo.journal_entry_accounting jea ON je.id = jea.journal_id
INNER JOIN dbo.businesspartners c
    ON jea.gl_account_id = c.id
   AND jea.control_account_id = c.accounts_receivable_id
WHERE je.origin = ''JE''
  AND ISNULL(je.is_active, 1) = 1
  AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
  AND (@branchId IS NULL OR c.branch_showroom_id = @branchId)
  AND (@salesEmpId IS NULL OR c.sales_emp_id = @salesEmpId)
  AND ' + @dateColumnJE + ' <= @adate
    UNION ALL
    -- BP Opening balance dated within the report period (previously invisible
    -- anchor (< @fdate) nor covered by any other document-type branch)
    SELECT
        c.code AS customer_code,
        c.name AS customer_name,
        c.id AS businessPartnerID,
        bo.id,
        CAST(bo.id AS NVARCHAR(50)) AS doc_no,
        bo.document_date AS doc_date,
        bo.document_date AS posting_date,
        bo.document_date AS due_date,
        NULL AS payment_term,
        NULL AS customer_ref_no,
        NULL AS customer_order_no,
        ''Opening Balance'' AS type,
        bod.opening_balance AS doc_total,
        (bod.opening_balance - ISNULL((
            SELECT SUM(ipi.total_payment)
            FROM dbo.incoming_payments_items ipi
            WHERE ipi.document_type = ''Bp Opening''
              AND ipi.invoice_id = bo.id
        ), 0)) AS balance_due,
        ' + REPLACE(
              REPLACE(@agingBlock, '{DATECOL}', 'bo.document_date'),
              '{AMT}',
              '(bod.opening_balance - ISNULL((SELECT SUM(ipi2.total_payment) FROM dbo.incoming_payments_items ipi2 WHERE ipi2.document_type = ''Bp Opening'' AND ipi2.invoice_id = bo.id), 0))'
        ) + ',
        (SELECT CONCAT(first_name, '' '', last_name) FROM employee WHERE id = c.sales_emp_id) AS SalesPerson,
(SELECT name FROM branch_details WHERE id = c.branch_showroom_id) AS BranchName,
NULL AS remarks
FROM dbo.bp_opening_items bod
INNER JOIN dbo.bp_opening bo ON bod.bp_opening_id = bo.id
INNER JOIN dbo.businesspartners c ON bod.bp_id = c.id
    WHERE bo.is_active = 1
      AND ISNULL(bod.opening_balance, 0) != 0
      AND bo.document_date BETWEEN @fdate AND @tdate
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
      AND (@branchId IS NULL OR c.branch_showroom_id = @branchId)
	  AND (@salesEmpId IS NULL OR c.sales_emp_id = @salesEmpId)
      AND ISNULL(bod.opening_balance - ISNULL((
      SELECT SUM(ipi3.total_payment)
      FROM dbo.incoming_payments_items ipi3
      WHERE ipi3.document_type = ''Bp Opening''
        AND ipi3.invoice_id = bo.id
  ), 0), 0) != 0

    ORDER BY customer_code, doc_date;

    -- =================================================================
    -- Recordset 2: Opening balance per customer
    -- = latest BP Opening anchor (if any)
    --   + all SI/SAP/SCM/IP/JE amounts strictly before @fdate
    -- =================================================================
    ;WITH BPOpeningPayments AS (
    SELECT
        ipi.invoice_id AS bp_opening_id,   -- this is bp_opening.id (the header), NOT bp_opening_items.id
        SUM(ipi.total_payment) AS collected_amount
    FROM dbo.incoming_payments_items ipi
    INNER JOIN dbo.incoming_payments ipbp ON ipi.incoming_payment_id = ipbp.id
    WHERE ipi.document_type = ''Bp Opening''
      AND ' + @dateColumnIPBP + ' < @fdate
    GROUP BY ipi.invoice_id
),
BPAnchor AS (
    SELECT
        bod.bp_id,
        SUM(bod.opening_balance - ISNULL(bop.collected_amount, 0)) AS opening_balance
    FROM dbo.bp_opening_items bod
    INNER JOIN dbo.bp_opening bo ON bod.bp_opening_id = bo.id
    LEFT JOIN BPOpeningPayments bop ON bop.bp_opening_id = bo.id   -- join on header id
    WHERE bo.is_active = 1
      AND bo.document_date < @fdate
    GROUP BY bod.bp_id
),
LatestAnchor AS (
    SELECT bp_id, opening_balance
    FROM BPAnchor
)
    SELECT
        c.code AS customer_code,
        c.name AS customer_name,
        c.id AS businessPartnerID,
        ISNULL(la.opening_balance, 0) AS opening_balance,
        (SELECT CONCAT(first_name, '' '', last_name) FROM employee WHERE id = c.sales_emp_id) AS SalesPerson,
        (SELECT name FROM branch_details WHERE id = c.branch_showroom_id) AS BranchName
        FROM dbo.businesspartners c
    LEFT JOIN LatestAnchor la ON la.bp_id = c.id
    WHERE c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
      AND (@branchId IS NULL OR c.branch_showroom_id = @branchId)
    ;

    -- =================================================================
    -- Recordset 3: Invoice payment matching (existing, unchanged --
    -- still Sales Invoice specific, since this join is about matching
    -- an invoice to the incoming payment lines that settled it)
    -- =================================================================
    ;WITH InvoicePayments AS (
        SELECT
            ipi.invoice_id,
            ip.incoming_no,
            ip.id AS incoming_payment_id,
            ipi.total_payment,
            ROW_NUMBER() OVER (PARTITION BY ipi.invoice_id ORDER BY ip.posting_date DESC, ip.id DESC) AS rn
        FROM dbo.incoming_payments_items ipi
        INNER JOIN dbo.incoming_payments ip ON ipi.incoming_payment_id = ip.id
        INNER JOIN dbo.sales_invoice si3 ON ipi.invoice_id = si3.id
        WHERE si3.customer_id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
    )
    SELECT
        invoice_id,
        SUM(total_payment) AS collected_amount,
        MAX(CASE WHEN rn = 1 THEN incoming_no END) AS incoming_no,
        MAX(CASE WHEN rn = 1 THEN incoming_payment_id END) AS incoming_payment_id
    FROM InvoicePayments
    GROUP BY invoice_id;

    -- =================================================================
    -- Recordset 4: Incoming payments collected against BP Opening
    -- DURING the report period (@fdate..@tdate). This is merged into
    -- the "Opening Balance" summary row on the frontend, NOT added as
    -- its own document row.
    -- =================================================================
    SELECT
        c.code AS customer_code,
        SUM(ipi.total_payment) AS opening_balance_collected,
        MAX(ip.incoming_no) AS incoming_no,
        MAX(ip.id) AS incoming_payment_id
    FROM dbo.incoming_payments_items ipi
    INNER JOIN dbo.incoming_payments ip ON ipi.incoming_payment_id = ip.id
    INNER JOIN dbo.bp_opening bo ON bo.id = ipi.invoice_id
    INNER JOIN dbo.bp_opening_items boi ON boi.bp_opening_id = bo.id AND boi.bp_id = ip.vendor_id
    INNER JOIN dbo.businesspartners c ON c.id = ip.vendor_id
    WHERE ipi.document_type = ''Bp Opening''
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
      AND ' + @dateColumnIP + ' BETWEEN @fdate AND @tdate
      AND bo.document_date < @fdate
    GROUP BY c.code;
  ';                       -- <<< the ONE closing quote now goes here

  EXEC sp_executesql
    @sql,
    N'@fdate DATE, @tdate DATE, @adate DATE, @customerCodes NVARCHAR(MAX), @intervalType NVARCHAR(10), @branchId INT, @salesEmpId INT',
    @fdate = @fdate,
    @tdate = @tdate,
    @adate = @adate,
    @customerCodes = @customerCodes,
    @intervalType = @intervalType,
    @branchId = @branchId,
    @salesEmpId = @salesEmpId;
END;





/****** Object:  StoredProcedure [dbo].[getCustomerAging]    Script Date: 21-09-2026 09:42:21 AM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO

ALTER PROCEDURE [dbo].[getCustomerAging]
  @fdate DATE,
  @tdate DATE,
  @adate DATE,
  @customerCodes NVARCHAR(MAX),  -- Comma-separated list of codes
  @dateType NVARCHAR(50) = 'posting_date',
  @agingIntervals NVARCHAR(200) = '30,60,90,120',  -- NEW: comma-separated breakpoints, any count
  @intervalType NVARCHAR(10) = 'Days',  -- 'Days' or 'Months'
  @branchId INT = NULL,
  @salesEmpId INT = NULL
AS
BEGIN
  SET NOCOUNT ON;

  -- =====================================================================
  -- Date column per source table, based on @dateType
  -- (unchanged existing pattern, extended to the new source tables)
  -- =====================================================================
  DECLARE @dateColumn NVARCHAR(100);      -- sales_invoice (existing)
  SET @dateColumn =
    CASE @dateType
      WHEN 'Posting Date' THEN 'si.posting_date'
      WHEN 'Due Date' THEN 'si.due_date'
      WHEN 'Document Date' THEN 'si.invoice_date'
      ELSE 'si.posting_date'
    END;
  DECLARE @dateColumn2 NVARCHAR(100) = REPLACE(@dateColumn, 'si.', 'si2.');

  DECLARE @dateColumnSAP NVARCHAR(100);   -- sales_adv_pay
  SET @dateColumnSAP =
    CASE @dateType
      WHEN 'Posting Date' THEN 'sap.posting_date'
      WHEN 'Due Date' THEN 'sap.due_date'
      WHEN 'Document Date' THEN 'sap.invoice_date'
      ELSE 'sap.posting_date'
    END;
  DECLARE @dateColumnSAP2 NVARCHAR(100) = REPLACE(@dateColumnSAP, 'sap.', 'sap2.');

  DECLARE @dateColumnSCM NVARCHAR(100);   -- sales_creditmemo
  SET @dateColumnSCM =
    CASE @dateType
      WHEN 'Posting Date' THEN 'scm.posting_date'
      WHEN 'Due Date' THEN 'scm.due_date'
      WHEN 'Document Date' THEN 'scm.credit_date'
      ELSE 'scm.posting_date'
    END;
  DECLARE @dateColumnSCM2 NVARCHAR(100) = REPLACE(@dateColumnSCM, 'scm.', 'scm2.');

  DECLARE @dateColumnIP NVARCHAR(100);    -- incoming_payments
  SET @dateColumnIP =
    CASE @dateType
      WHEN 'Posting Date' THEN 'ip.posting_date'
      WHEN 'Due Date' THEN 'ip.due_date'
      WHEN 'Document Date' THEN 'ip.document_date'
      ELSE 'ip.posting_date'
    END;
  DECLARE @dateColumnIP2 NVARCHAR(100) = REPLACE(@dateColumnIP, 'ip.', 'ip2.');

  DECLARE @dateColumnIPBP NVARCHAR(100) = REPLACE(@dateColumnIP, 'ip.', 'ipbp.');  -- NEW: BP Opening payment date

  DECLARE @dateColumnJE NVARCHAR(100);    -- journal_entry (CUSTOMER-tagged)
  SET @dateColumnJE =
    CASE @dateType
      WHEN 'Posting Date' THEN 'je.posting_date'
      WHEN 'Due Date' THEN 'je.due_date'
      WHEN 'Document Date' THEN 'je.document_date'
      ELSE 'je.posting_date'
    END;
  DECLARE @dateColumnJE2 NVARCHAR(100) = REPLACE(@dateColumnJE, 'je.', 'je2.');

  DECLARE @sql NVARCHAR(MAX);

    -- =====================================================================
  -- NEW: If no BP is selected, treat it as "all customers".
  -- Every existing `c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, ','))`
  -- clause further down is untouched — it just now matches every customer id.
  -- =====================================================================
  IF @customerCodes IS NULL OR LTRIM(RTRIM(@customerCodes)) = ''
BEGIN
    SELECT @customerCodes = STRING_AGG(CAST(id AS NVARCHAR(MAX)), ',')   -- MAX, not 50
    FROM dbo.businesspartners
    WHERE is_active = 1
      AND partner_type = 'Customer'

    SET @customerCodes = ISNULL(@customerCodes, '')
END

  -- =====================================================================
  -- Aging CASE-block builder. Same DATEDIFF logic as the original,
  -- parameterized by: date column, the "open amount" expression, and
  -- the row type label. Used once per source table below.
  -- =====================================================================
 DECLARE @unit NVARCHAR(10) = CASE WHEN @intervalType = 'Days' THEN 'DAY' ELSE 'MONTH' END;

  -- =====================================================================
  -- NEW: Parse @agingIntervals into an ordered table of breakpoints,
  -- then build the aging CASE block dynamically for N breakpoints
  -- producing N+1 buckets (aging_1 .. aging_N, plus a final catch-all
  -- aging_(N+1) for "> last breakpoint").
  -- =====================================================================
  DECLARE @Boundaries TABLE (rn INT IDENTITY(1,1), breakpoint INT);

  ;WITH XmlBoundaries AS (
      SELECT CAST('<x>' + REPLACE(@agingIntervals, ',', '</x><x>') + '</x>' AS XML) AS xmlData
  )
  INSERT INTO @Boundaries (breakpoint)
  SELECT x.value('.', 'INT')
  FROM XmlBoundaries
  CROSS APPLY xmlData.nodes('/x') AS T(x);

  DECLARE @lastBreakpoint INT = (SELECT MAX(breakpoint) FROM @Boundaries);
  DECLARE @bucketCount INT = (SELECT COUNT(*) FROM @Boundaries) + 1;

  DECLARE @agingBlock NVARCHAR(MAX) =
    'DATEDIFF(' + @unit + ', {DATECOL}, @adate) AS DateDiff,
    CASE WHEN DATEDIFF(' + @unit + ', {DATECOL}, @adate) < 0
      THEN {AMT} ELSE 0 END AS future_rem_balance,
    ';

  DECLARE @prevBreakpoint INT = 0;
  DECLARE @curBreakpoint INT;
  DECLARE @curRn INT;

  DECLARE bucket_cursor CURSOR LOCAL FAST_FORWARD FOR
    SELECT rn, breakpoint FROM @Boundaries ORDER BY rn;

  OPEN bucket_cursor;
  FETCH NEXT FROM bucket_cursor INTO @curRn, @curBreakpoint;

  WHILE @@FETCH_STATUS = 0
  BEGIN
    SET @agingBlock += 
      'CASE WHEN DATEDIFF(' + @unit + ', {DATECOL}, @adate)
        BETWEEN ' + CAST(@prevBreakpoint + 1 AS NVARCHAR) + ' AND ' + CAST(@curBreakpoint AS NVARCHAR) + '
        THEN {AMT} ELSE 0 END AS aging_' + CAST(@curRn AS NVARCHAR) + ',
      ';
    SET @prevBreakpoint = @curBreakpoint;
    FETCH NEXT FROM bucket_cursor INTO @curRn, @curBreakpoint;
  END
  CLOSE bucket_cursor;
  DEALLOCATE bucket_cursor;

  SET @agingBlock +=
    'CASE WHEN DATEDIFF(' + @unit + ', {DATECOL}, @adate) > ' + CAST(@lastBreakpoint AS NVARCHAR) + '
      THEN {AMT} ELSE 0 END AS aging_' + CAST(@bucketCount AS NVARCHAR) + '
    ';

  DECLARE @agingBlockSI  NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumn),  '{AMT}', 'ISNULL(si.balance_amount, 0)');
  DECLARE @agingBlockSAP NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnSAP), '{AMT}', '-ISNULL(sap.balance_amount, 0)');
  DECLARE @agingBlockSCM NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnSCM), '{AMT}', '-ISNULL(scm.balance_amount, 0)');
  DECLARE @agingBlockIP NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnIP), '{AMT}', '-ISNULL(ip.open_balance, ip.total_amount)');
  DECLARE @agingBlockIPBP NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnIP), '{AMT}', '-ISNULL(ipi.total_payment, 0)');
  DECLARE @agingBlockJE  NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnJE),  '{AMT}', '(ISNULL(jea.debit,0) - ISNULL(jea.credit,0))');

  -- =====================================================================
  -- Main dynamic SQL: 3 recordsets, same as before, with additional
  -- UNION ALL branches added to recordset 1 (line items) and the
  -- opening-balance calc in recordset 2.
  -- =====================================================================
  SET @sql = CAST('
    -- =================================================================
    -- Recordset 1: Line items across all customer-facing document types
    -- =================================================================

    -- Sales Invoice (existing, unchanged)
    SELECT
        c.code AS customer_code,
        c.name AS customer_name,
        c.id AS businessPartnerID,
        si.id,
        si.invoice_no AS doc_no,
        si.invoice_date AS doc_date,
        si.posting_date,
        si.due_date,
        pt.name AS payment_term,
        si.customer_ref_no,
		si.customer_order_no,
        ''Invoice'' AS type,
        si.total AS doc_total,
        ISNULL(si.balance_amount, 0) AS balance_due,
        ' AS NVARCHAR(MAX)) + @agingBlockSI + ',
        (SELECT CONCAT(first_name, '' '', last_name) FROM employee WHERE id = si.sales_emp_id) AS SalesPerson,
        (SELECT name FROM branch_details WHERE id = si.branch_showroom_id) AS BranchName,
        si.remarks
    FROM dbo.sales_invoice si
	INNER JOIN dbo.businesspartners c ON si.customer_id = c.id
	LEFT JOIN dbo.payment_terms pt ON pt.id = si.payment_term_id
	WHERE si.is_active = 1
      AND (ISNULL(si.balance_amount, 0) != 0 OR ' + @dateColumn + ' BETWEEN @fdate AND @tdate)
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
	  AND (@branchId IS NULL OR c.branch_showroom_id = @branchId)
	  AND (@salesEmpId IS NULL OR si.sales_emp_id = @salesEmpId OR c.sales_emp_id = @salesEmpId)
      AND ' + @dateColumn + ' <= @adate

    UNION ALL
    -- Sales Advance Payment (unapplied portion, treated as a credit against receivable)
    SELECT
        c.code AS customer_code,
        c.name AS customer_name,
        c.id AS businessPartnerID,
        sap.id,
        sap.invoice_no AS doc_no,
        sap.invoice_date AS doc_date,
        sap.posting_date,
        sap.due_date,
        pt.name AS payment_term,
        sap.customer_ref_no,
		NULL AS customer_order_no,
        ''Advance Payment'' AS type,
        sap.total AS doc_total,
        -ISNULL(sap.balance_amount, 0) AS balance_due,
        ' + @agingBlockSAP + ',
        (SELECT CONCAT(first_name, '' '', last_name) FROM employee WHERE id = sap.sales_emp_id) AS SalesPerson,
        (SELECT name FROM branch_details WHERE id = sap.branch_id) AS BranchName,
        sap.remarks
    FROM dbo.sales_adv_pay sap
    INNER JOIN dbo.businesspartners c ON sap.customer_id = c.id
    LEFT JOIN dbo.payment_terms pt ON pt.id = sap.payment_term_id
    WHERE sap.is_active = 1
      AND (ISNULL(sap.balance_amount, 0) != 0 OR ' + @dateColumnSAP + ' BETWEEN @fdate AND @tdate)
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
	  AND (@branchId IS NULL OR c.branch_showroom_id = @branchId)
	  AND (@salesEmpId IS NULL OR sap.sales_emp_id = @salesEmpId OR c.sales_emp_id = @salesEmpId)
      AND ' + @dateColumnSAP + ' <= @adate

    UNION ALL
    -- Sales Credit Memo (unapplied portion, treated as a credit against receivable)
    SELECT
        c.code AS customer_code,
        c.name AS customer_name,
        c.id AS businessPartnerID,
        scm.id,
        scm.credit_no AS doc_no,
        scm.credit_date AS doc_date,
        scm.posting_date,
        scm.due_date,
        pt.name AS payment_term,
        scm.customer_ref_no,
		NULL AS customer_order_no,
        ''Credit Memo'' AS type,
        scm.total AS doc_total,
        -ISNULL(scm.balance_amount, 0) AS balance_due,
        ' + @agingBlockSCM + ',
        (SELECT CONCAT(first_name, '' '', last_name) FROM employee WHERE id = scm.sales_emp_id) AS SalesPerson,
        (SELECT name FROM branch_details WHERE id = scm.branch_showroom_id) AS BranchName,
        scm.remarks
    FROM dbo.sales_creditmemo scm
    INNER JOIN dbo.businesspartners c ON scm.customer_id = c.id
    LEFT JOIN dbo.payment_terms pt ON pt.id = scm.payment_term_id
    WHERE scm.is_active = 1
      AND (ISNULL(scm.balance_amount, 0) != 0 OR ' + @dateColumnSCM + ' BETWEEN @fdate AND @tdate)
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
	  AND (@branchId IS NULL OR c.branch_showroom_id = @branchId)
	  AND (@salesEmpId IS NULL OR scm.sales_emp_id = @salesEmpId OR c.sales_emp_id = @salesEmpId)
      AND ' + @dateColumnSCM + ' <= @adate

    UNION ALL
    -- Incoming Payment, on-account portion only (money received, not yet applied to any invoice)
    SELECT
        c.code AS customer_code,
        c.name AS customer_name,
        c.id AS businessPartnerID,
        ip.id,
        ip.incoming_no AS doc_no,
        ip.document_date AS doc_date,
        ip.posting_date,
        ip.due_date,
        NULL AS payment_term,
        ip.reference AS customer_ref_no,
		NULL AS customer_order_no,
        ''Incoming Payment (On Account)'' AS type,
		ip.total_amount AS doc_total,
		-ISNULL(ip.open_balance, ip.total_amount) AS balance_due,
		' + @agingBlockIP + ',
        (SELECT CONCAT(first_name, '' '', last_name) FROM employee WHERE id = ip.sales_emp_id) AS SalesPerson,
        (SELECT name FROM branch_details WHERE id = ip.branch_showroom_id) AS BranchName,
        ip.remarks
    FROM dbo.incoming_payments ip
    INNER JOIN dbo.businesspartners c ON ip.vendor_id = c.id
    WHERE ip.payment_on_account = 1
        AND (ISNULL(ip.open_balance, ip.total_amount) != 0 OR ' + @dateColumnIP + ' BETWEEN @fdate AND @tdate)
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
	  AND (@branchId IS NULL OR c.branch_showroom_id = @branchId)
	  AND (@salesEmpId IS NULL OR ip.sales_emp_id = @salesEmpId OR c.sales_emp_id = @salesEmpId)
      AND ' + @dateColumnIP + ' <= @adate

    

   UNION ALL
-- Journal Entry, Direct JE postings against the customer
SELECT
    c.code AS customer_code,
    c.name AS customer_name,
    c.id AS businessPartnerID,
    je.id,
    CAST(je.journal_no AS NVARCHAR(50)) AS doc_no,
    je.document_date AS doc_date,
    je.posting_date,
    je.due_date,
    NULL AS payment_term,
    NULL AS customer_ref_no,
    NULL AS customer_order_no,
    ''Journal Entry'' AS type,
    je.total_amount AS doc_total,
    (ISNULL(jea.debit,0) - ISNULL(jea.credit,0)) AS balance_due,
    ' + @agingBlockJE + ',
    NULL AS SalesPerson,
    (SELECT name FROM branch_details WHERE id = je.branch_id) AS BranchName,
    CAST(je.remarks AS NVARCHAR(MAX)) AS remarks
FROM dbo.journal_entry je
INNER JOIN dbo.journal_entry_accounting jea ON je.id = jea.journal_id
INNER JOIN dbo.businesspartners c
    ON jea.gl_account_id = c.id
   AND jea.control_account_id = c.accounts_receivable_id
WHERE je.origin = ''JE''
  AND ISNULL(je.is_active, 1) = 1
  AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
  AND (@branchId IS NULL OR c.branch_showroom_id = @branchId)
  AND (@salesEmpId IS NULL OR c.sales_emp_id = @salesEmpId)
  AND ' + @dateColumnJE + ' <= @adate
    UNION ALL
    -- BP Opening balance dated within the report period (previously invisible
    -- anchor (< @fdate) nor covered by any other document-type branch)
    SELECT
        c.code AS customer_code,
        c.name AS customer_name,
        c.id AS businessPartnerID,
        bo.id,
        CAST(bo.id AS NVARCHAR(50)) AS doc_no,
        bo.document_date AS doc_date,
        bo.document_date AS posting_date,
        bo.document_date AS due_date,
        NULL AS payment_term,
        NULL AS customer_ref_no,
        NULL AS customer_order_no,
        ''Opening Balance'' AS type,
        bod.opening_balance AS doc_total,
        (bod.opening_balance - ISNULL((
            SELECT SUM(ipi.total_payment)
            FROM dbo.incoming_payments_items ipi
            WHERE ipi.document_type = ''Bp Opening''
              AND ipi.invoice_id = bo.id
        ), 0)) AS balance_due,
        ' + REPLACE(
              REPLACE(@agingBlock, '{DATECOL}', 'bo.document_date'),
              '{AMT}',
              '(bod.opening_balance - ISNULL((SELECT SUM(ipi2.total_payment) FROM dbo.incoming_payments_items ipi2 WHERE ipi2.document_type = ''Bp Opening'' AND ipi2.invoice_id = bo.id), 0))'
        ) + ',
        (SELECT CONCAT(first_name, '' '', last_name) FROM employee WHERE id = c.sales_emp_id) AS SalesPerson,
(SELECT name FROM branch_details WHERE id = c.branch_showroom_id) AS BranchName,
NULL AS remarks
FROM dbo.bp_opening_items bod
INNER JOIN dbo.bp_opening bo ON bod.bp_opening_id = bo.id
INNER JOIN dbo.businesspartners c ON bod.bp_id = c.id
    WHERE bo.is_active = 1
      AND ISNULL(bod.opening_balance, 0) != 0
      AND bo.document_date BETWEEN @fdate AND @tdate
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
      AND (@branchId IS NULL OR c.branch_showroom_id = @branchId)
	  AND (@salesEmpId IS NULL OR c.sales_emp_id = @salesEmpId)
      AND ISNULL(bod.opening_balance - ISNULL((
      SELECT SUM(ipi3.total_payment)
      FROM dbo.incoming_payments_items ipi3
      WHERE ipi3.document_type = ''Bp Opening''
        AND ipi3.invoice_id = bo.id
  ), 0), 0) != 0

    ORDER BY customer_code, doc_date;

    -- =================================================================
    -- Recordset 2: Opening balance per customer
    -- = latest BP Opening anchor (if any)
    --   + all SI/SAP/SCM/IP/JE amounts strictly before @fdate
    -- =================================================================
    ;WITH BPOpeningPayments AS (
    SELECT
        ipi.invoice_id AS bp_opening_id,   -- this is bp_opening.id (the header), NOT bp_opening_items.id
        SUM(ipi.total_payment) AS collected_amount
    FROM dbo.incoming_payments_items ipi
    INNER JOIN dbo.incoming_payments ipbp ON ipi.incoming_payment_id = ipbp.id
    WHERE ipi.document_type = ''Bp Opening''
      AND ' + @dateColumnIPBP + ' < @fdate
    GROUP BY ipi.invoice_id
),
BPAnchor AS (
    SELECT
        bod.bp_id,
        SUM(bod.opening_balance - ISNULL(bop.collected_amount, 0)) AS opening_balance
    FROM dbo.bp_opening_items bod
    INNER JOIN dbo.bp_opening bo ON bod.bp_opening_id = bo.id
    LEFT JOIN BPOpeningPayments bop ON bop.bp_opening_id = bo.id   -- join on header id
    WHERE bo.is_active = 1
      AND bo.document_date < @fdate
    GROUP BY bod.bp_id
),
LatestAnchor AS (
    SELECT bp_id, opening_balance
    FROM BPAnchor
)
    SELECT
        c.code AS customer_code,
        c.name AS customer_name,
        c.id AS businessPartnerID,
        ISNULL(la.opening_balance, 0) AS opening_balance,
        (SELECT CONCAT(first_name, '' '', last_name) FROM employee WHERE id = c.sales_emp_id) AS SalesPerson,
        (SELECT name FROM branch_details WHERE id = c.branch_showroom_id) AS BranchName
        FROM dbo.businesspartners c
    LEFT JOIN LatestAnchor la ON la.bp_id = c.id
    WHERE c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
      AND (@branchId IS NULL OR c.branch_showroom_id = @branchId)
    ;

    -- =================================================================
    -- Recordset 3: Invoice payment matching (existing, unchanged --
    -- still Sales Invoice specific, since this join is about matching
    -- an invoice to the incoming payment lines that settled it)
    -- =================================================================
    ;WITH InvoicePayments AS (
        SELECT
            ipi.invoice_id,
            ip.incoming_no,
            ip.id AS incoming_payment_id,
            ipi.total_payment,
            ROW_NUMBER() OVER (PARTITION BY ipi.invoice_id ORDER BY ip.posting_date DESC, ip.id DESC) AS rn
        FROM dbo.incoming_payments_items ipi
        INNER JOIN dbo.incoming_payments ip ON ipi.incoming_payment_id = ip.id
        INNER JOIN dbo.sales_invoice si3 ON ipi.invoice_id = si3.id
        WHERE si3.customer_id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
    )
    SELECT
        invoice_id,
        SUM(total_payment) AS collected_amount,
        MAX(CASE WHEN rn = 1 THEN incoming_no END) AS incoming_no,
        MAX(CASE WHEN rn = 1 THEN incoming_payment_id END) AS incoming_payment_id
    FROM InvoicePayments
    GROUP BY invoice_id;

    -- =================================================================
    -- Recordset 4: Incoming payments collected against BP Opening
    -- DURING the report period (@fdate..@tdate). This is merged into
    -- the "Opening Balance" summary row on the frontend, NOT added as
    -- its own document row.
    -- =================================================================
    SELECT
        c.code AS customer_code,
        SUM(ipi.total_payment) AS opening_balance_collected,
        MAX(ip.incoming_no) AS incoming_no,
        MAX(ip.id) AS incoming_payment_id
    FROM dbo.incoming_payments_items ipi
    INNER JOIN dbo.incoming_payments ip ON ipi.incoming_payment_id = ip.id
    INNER JOIN dbo.bp_opening bo ON bo.id = ipi.invoice_id
    INNER JOIN dbo.bp_opening_items boi ON boi.bp_opening_id = bo.id AND boi.bp_id = ip.vendor_id
    INNER JOIN dbo.businesspartners c ON c.id = ip.vendor_id
    WHERE ipi.document_type = ''Bp Opening''
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
      AND ' + @dateColumnIP + ' BETWEEN @fdate AND @tdate
      AND bo.document_date < @fdate
    GROUP BY c.code;
  ';                       -- <<< the ONE closing quote now goes here

  EXEC sp_executesql
    @sql,
    N'@fdate DATE, @tdate DATE, @adate DATE, @customerCodes NVARCHAR(MAX), @intervalType NVARCHAR(10), @branchId INT, @salesEmpId INT',
    @fdate = @fdate,
    @tdate = @tdate,
    @adate = @adate,
    @customerCodes = @customerCodes,
    @intervalType = @intervalType,
    @branchId = @branchId,
    @salesEmpId = @salesEmpId;
END;
	



USE [efs_live_db_2109]
GO
/****** Object:  StoredProcedure [dbo].[getCustomerAging]    Script Date: 21-09-2026 05:05:59 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO

ALTER PROCEDURE [dbo].[getCustomerAging]
  @fdate DATE,
  @tdate DATE,
  @adate DATE,
  @customerCodes NVARCHAR(MAX),  -- Comma-separated list of codes
  @dateType NVARCHAR(50) = 'posting_date',
  @agingIntervals NVARCHAR(200) = '30,60,90,120',  -- NEW: comma-separated breakpoints, any count
  @intervalType NVARCHAR(10) = 'Days',  -- 'Days' or 'Months'
  @branchId INT = NULL,
  @salesEmpId INT = NULL
AS
BEGIN
  SET NOCOUNT ON;

  -- =====================================================================
  -- Date column per source table, based on @dateType
  -- (unchanged existing pattern, extended to the new source tables)
  -- =====================================================================
  DECLARE @dateColumn NVARCHAR(100);      -- sales_invoice (existing)
  SET @dateColumn =
    CASE @dateType
      WHEN 'Posting Date' THEN 'si.posting_date'
      WHEN 'Due Date' THEN 'si.due_date'
      WHEN 'Document Date' THEN 'si.invoice_date'
      ELSE 'si.posting_date'
    END;
  DECLARE @dateColumn2 NVARCHAR(100) = REPLACE(@dateColumn, 'si.', 'si2.');

  DECLARE @dateColumnSAP NVARCHAR(100);   -- sales_adv_pay
  SET @dateColumnSAP =
    CASE @dateType
      WHEN 'Posting Date' THEN 'sap.posting_date'
      WHEN 'Due Date' THEN 'sap.due_date'
      WHEN 'Document Date' THEN 'sap.invoice_date'
      ELSE 'sap.posting_date'
    END;
  DECLARE @dateColumnSAP2 NVARCHAR(100) = REPLACE(@dateColumnSAP, 'sap.', 'sap2.');

  DECLARE @dateColumnSCM NVARCHAR(100);   -- sales_creditmemo
  SET @dateColumnSCM =
    CASE @dateType
      WHEN 'Posting Date' THEN 'scm.posting_date'
      WHEN 'Due Date' THEN 'scm.due_date'
      WHEN 'Document Date' THEN 'scm.credit_date'
      ELSE 'scm.posting_date'
    END;
  DECLARE @dateColumnSCM2 NVARCHAR(100) = REPLACE(@dateColumnSCM, 'scm.', 'scm2.');

  DECLARE @dateColumnIP NVARCHAR(100);    -- incoming_payments
  SET @dateColumnIP =
    CASE @dateType
      WHEN 'Posting Date' THEN 'ip.posting_date'
      WHEN 'Due Date' THEN 'ip.due_date'
      WHEN 'Document Date' THEN 'ip.document_date'
      ELSE 'ip.posting_date'
    END;
  DECLARE @dateColumnIP2 NVARCHAR(100) = REPLACE(@dateColumnIP, 'ip.', 'ip2.');

  DECLARE @dateColumnIPBP NVARCHAR(100) = REPLACE(@dateColumnIP, 'ip.', 'ipbp.');  -- NEW: BP Opening payment date

  DECLARE @dateColumnJE NVARCHAR(100);    -- journal_entry (CUSTOMER-tagged)
  SET @dateColumnJE =
    CASE @dateType
      WHEN 'Posting Date' THEN 'je.posting_date'
      WHEN 'Due Date' THEN 'je.due_date'
      WHEN 'Document Date' THEN 'je.document_date'
      ELSE 'je.posting_date'
    END;
  DECLARE @dateColumnJE2 NVARCHAR(100) = REPLACE(@dateColumnJE, 'je.', 'je2.');

  DECLARE @sql NVARCHAR(MAX);

    -- =====================================================================
  -- NEW: If no BP is selected, treat it as "all customers".
  -- Every existing `c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, ','))`
  -- clause further down is untouched — it just now matches every customer id.
  -- =====================================================================
  IF @customerCodes IS NULL OR LTRIM(RTRIM(@customerCodes)) = ''
BEGIN
    SELECT @customerCodes = STRING_AGG(CAST(id AS NVARCHAR(MAX)), ',')   -- MAX, not 50
    FROM dbo.businesspartners
    WHERE is_active = 1
      AND partner_type = 'Customer'

    SET @customerCodes = ISNULL(@customerCodes, '')
END

  -- =====================================================================
  -- Aging CASE-block builder. Same DATEDIFF logic as the original,
  -- parameterized by: date column, the "open amount" expression, and
  -- the row type label. Used once per source table below.
  -- =====================================================================
 DECLARE @unit NVARCHAR(10) = CASE WHEN @intervalType = 'Days' THEN 'DAY' ELSE 'MONTH' END;

  -- =====================================================================
  -- NEW: Parse @agingIntervals into an ordered table of breakpoints,
  -- then build the aging CASE block dynamically for N breakpoints
  -- producing N+1 buckets (aging_1 .. aging_N, plus a final catch-all
  -- aging_(N+1) for "> last breakpoint").
  -- =====================================================================
  DECLARE @Boundaries TABLE (rn INT IDENTITY(1,1), breakpoint INT);

  ;WITH XmlBoundaries AS (
      SELECT CAST('<x>' + REPLACE(@agingIntervals, ',', '</x><x>') + '</x>' AS XML) AS xmlData
  )
  INSERT INTO @Boundaries (breakpoint)
  SELECT x.value('.', 'INT')
  FROM XmlBoundaries
  CROSS APPLY xmlData.nodes('/x') AS T(x);

  DECLARE @lastBreakpoint INT = (SELECT MAX(breakpoint) FROM @Boundaries);
  DECLARE @bucketCount INT = (SELECT COUNT(*) FROM @Boundaries) + 1;

  DECLARE @agingBlock NVARCHAR(MAX) =
    'DATEDIFF(' + @unit + ', {DATECOL}, @adate) AS DateDiff,
    CASE WHEN DATEDIFF(' + @unit + ', {DATECOL}, @adate) < 0
      THEN {AMT} ELSE 0 END AS future_rem_balance,
    ';

  DECLARE @prevBreakpoint INT = 0;
  DECLARE @curBreakpoint INT;
  DECLARE @curRn INT;

  DECLARE bucket_cursor CURSOR LOCAL FAST_FORWARD FOR
    SELECT rn, breakpoint FROM @Boundaries ORDER BY rn;

  OPEN bucket_cursor;
  FETCH NEXT FROM bucket_cursor INTO @curRn, @curBreakpoint;

  WHILE @@FETCH_STATUS = 0
  BEGIN
    SET @agingBlock += 
      'CASE WHEN DATEDIFF(' + @unit + ', {DATECOL}, @adate)
        BETWEEN ' + CAST(@prevBreakpoint + 1 AS NVARCHAR) + ' AND ' + CAST(@curBreakpoint AS NVARCHAR) + '
        THEN {AMT} ELSE 0 END AS aging_' + CAST(@curRn AS NVARCHAR) + ',
      ';
    SET @prevBreakpoint = @curBreakpoint;
    FETCH NEXT FROM bucket_cursor INTO @curRn, @curBreakpoint;
  END
  CLOSE bucket_cursor;
  DEALLOCATE bucket_cursor;

  SET @agingBlock +=
    'CASE WHEN DATEDIFF(' + @unit + ', {DATECOL}, @adate) > ' + CAST(@lastBreakpoint AS NVARCHAR) + '
      THEN {AMT} ELSE 0 END AS aging_' + CAST(@bucketCount AS NVARCHAR) + '
    ';

  DECLARE @agingBlockSI  NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumn),  '{AMT}', 'ISNULL(si.balance_amount, 0)');
  DECLARE @agingBlockSAP NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnSAP), '{AMT}', '-ISNULL(sap.balance_amount, 0)');
  DECLARE @agingBlockSCM NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnSCM), '{AMT}', '-ISNULL(scm.balance_amount, 0)');
  DECLARE @agingBlockIP NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnIP), '{AMT}',
    '-(ISNULL(ip.open_balance, ip.total_amount) - ISNULL((
        SELECT SUM(ABS(iri.amount_to_reconcile))
        FROM dbo.internal_reconciliation_items iri
        INNER JOIN dbo.internal_reconciliation ir ON ir.id = iri.parent_id
        WHERE iri.origin = ''IP''
          AND iri.origin_no = CAST(ip.id AS NVARCHAR(50))
          AND ir.status = ''Reconciled''
          AND ISNULL(iri.selected, 1) = 1
    ), 0))');
  DECLARE @agingBlockIPBP NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnIP), '{AMT}', '-ISNULL(ipi.total_payment, 0)');
  DECLARE @agingBlockJE  NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnJE),  '{AMT}', '(ISNULL(jea.debit,0) - ISNULL(jea.credit,0))');

  -- =====================================================================
  -- Main dynamic SQL: 3 recordsets, same as before, with additional
  -- UNION ALL branches added to recordset 1 (line items) and the
  -- opening-balance calc in recordset 2.
  -- =====================================================================
  SET @sql = CAST('
    -- =================================================================
    -- Recordset 1: Line items across all customer-facing document types
    -- =================================================================

    -- Sales Invoice (existing, unchanged)
    SELECT
        c.code AS customer_code,
        c.name AS customer_name,
        c.id AS businessPartnerID,
        si.id,
        si.invoice_no AS doc_no,
        si.invoice_date AS doc_date,
        si.posting_date,
        si.due_date,
        pt.name AS payment_term,
        si.customer_ref_no,
		si.customer_order_no,
        ''Invoice'' AS type,
        si.total AS doc_total,
        ISNULL(si.balance_amount, 0) AS balance_due,
        ' AS NVARCHAR(MAX)) + @agingBlockSI + ',
        (SELECT CONCAT(first_name, '' '', last_name) FROM employee WHERE id = si.sales_emp_id) AS SalesPerson,
        (SELECT name FROM branch_details WHERE id = si.branch_showroom_id) AS BranchName,
        si.remarks
    FROM dbo.sales_invoice si
	INNER JOIN dbo.businesspartners c ON si.customer_id = c.id
	LEFT JOIN dbo.payment_terms pt ON pt.id = si.payment_term_id
	WHERE si.is_active = 1
      AND (ISNULL(si.balance_amount, 0) != 0 OR ' + @dateColumn + ' BETWEEN @fdate AND @tdate)
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
	  AND (@branchId IS NULL OR c.branch_showroom_id = @branchId)
	  AND (@salesEmpId IS NULL OR si.sales_emp_id = @salesEmpId OR c.sales_emp_id = @salesEmpId)
      AND ' + @dateColumn + ' <= @adate

    UNION ALL
    -- Sales Advance Payment (unapplied portion, treated as a credit against receivable)
    SELECT
        c.code AS customer_code,
        c.name AS customer_name,
        c.id AS businessPartnerID,
        sap.id,
        sap.invoice_no AS doc_no,
        sap.invoice_date AS doc_date,
        sap.posting_date,
        sap.due_date,
        pt.name AS payment_term,
        sap.customer_ref_no,
		NULL AS customer_order_no,
        ''Advance Payment'' AS type,
        sap.total AS doc_total,
        -ISNULL(sap.balance_amount, 0) AS balance_due,
        ' + @agingBlockSAP + ',
        (SELECT CONCAT(first_name, '' '', last_name) FROM employee WHERE id = sap.sales_emp_id) AS SalesPerson,
        (SELECT name FROM branch_details WHERE id = sap.branch_id) AS BranchName,
        sap.remarks
    FROM dbo.sales_adv_pay sap
    INNER JOIN dbo.businesspartners c ON sap.customer_id = c.id
    LEFT JOIN dbo.payment_terms pt ON pt.id = sap.payment_term_id
    WHERE sap.is_active = 1
      AND (ISNULL(sap.balance_amount, 0) != 0 OR ' + @dateColumnSAP + ' BETWEEN @fdate AND @tdate)
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
	  AND (@branchId IS NULL OR c.branch_showroom_id = @branchId)
	  AND (@salesEmpId IS NULL OR sap.sales_emp_id = @salesEmpId OR c.sales_emp_id = @salesEmpId)
      AND ' + @dateColumnSAP + ' <= @adate

    UNION ALL
    -- Sales Credit Memo (unapplied portion, treated as a credit against receivable)
    SELECT
        c.code AS customer_code,
        c.name AS customer_name,
        c.id AS businessPartnerID,
        scm.id,
        scm.credit_no AS doc_no,
        scm.credit_date AS doc_date,
        scm.posting_date,
        scm.due_date,
        pt.name AS payment_term,
        scm.customer_ref_no,
		NULL AS customer_order_no,
        ''Credit Memo'' AS type,
        scm.total AS doc_total,
        -ISNULL(scm.balance_amount, 0) AS balance_due,
        ' + @agingBlockSCM + ',
        (SELECT CONCAT(first_name, '' '', last_name) FROM employee WHERE id = scm.sales_emp_id) AS SalesPerson,
        (SELECT name FROM branch_details WHERE id = scm.branch_showroom_id) AS BranchName,
        scm.remarks
    FROM dbo.sales_creditmemo scm
    INNER JOIN dbo.businesspartners c ON scm.customer_id = c.id
    LEFT JOIN dbo.payment_terms pt ON pt.id = scm.payment_term_id
    WHERE scm.is_active = 1
      AND (ISNULL(scm.balance_amount, 0) != 0 OR ' + @dateColumnSCM + ' BETWEEN @fdate AND @tdate)
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
	  AND (@branchId IS NULL OR c.branch_showroom_id = @branchId)
	  AND (@salesEmpId IS NULL OR scm.sales_emp_id = @salesEmpId OR c.sales_emp_id = @salesEmpId)
      AND ' + @dateColumnSCM + ' <= @adate

    UNION ALL
    -- Incoming Payment, on-account portion only (money received, not yet applied to any invoice)
    SELECT
        c.code AS customer_code,
        c.name AS customer_name,
        c.id AS businessPartnerID,
        ip.id,
        ip.incoming_no AS doc_no,
        ip.document_date AS doc_date,
        ip.posting_date,
        ip.due_date,
        NULL AS payment_term,
        ip.reference AS customer_ref_no,
		NULL AS customer_order_no,
        ''Incoming Payment (On Account)'' AS type,
		ip.total_amount AS doc_total,
		-ISNULL(ip.open_balance, ip.total_amount) AS balance_due,
		' + @agingBlockIP + ',
        (SELECT CONCAT(first_name, '' '', last_name) FROM employee WHERE id = ip.sales_emp_id) AS SalesPerson,
        (SELECT name FROM branch_details WHERE id = ip.branch_showroom_id) AS BranchName,
        ip.remarks
    FROM dbo.incoming_payments ip
    INNER JOIN dbo.businesspartners c ON ip.vendor_id = c.id
    WHERE ip.payment_on_account = 1
        AND (ISNULL(ip.open_balance, ip.total_amount) != 0 OR ' + @dateColumnIP + ' BETWEEN @fdate AND @tdate)
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
	  AND (@branchId IS NULL OR c.branch_showroom_id = @branchId)
	  AND (@salesEmpId IS NULL OR ip.sales_emp_id = @salesEmpId OR c.sales_emp_id = @salesEmpId)
      AND ' + @dateColumnIP + ' <= @adate

    

   UNION ALL
-- Journal Entry, Direct JE postings against the customer
SELECT
    c.code AS customer_code,
    c.name AS customer_name,
    c.id AS businessPartnerID,
    je.id,
    CAST(je.journal_no AS NVARCHAR(50)) AS doc_no,
    je.document_date AS doc_date,
    je.posting_date,
    je.due_date,
    NULL AS payment_term,
    NULL AS customer_ref_no,
    NULL AS customer_order_no,
    ''Journal Entry'' AS type,
    je.total_amount AS doc_total,
    (ISNULL(jea.debit,0) - ISNULL(jea.credit,0)) AS balance_due,
    ' + @agingBlockJE + ',
    NULL AS SalesPerson,
    (SELECT name FROM branch_details WHERE id = je.branch_id) AS BranchName,
    CAST(je.remarks AS NVARCHAR(MAX)) AS remarks
FROM dbo.journal_entry je
INNER JOIN dbo.journal_entry_accounting jea ON je.id = jea.journal_id
INNER JOIN dbo.businesspartners c
    ON jea.gl_account_id = c.id
   AND jea.control_account_id = c.accounts_receivable_id
WHERE je.origin = ''JE''
  AND ISNULL(je.is_active, 1) = 1
  AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
  AND (@branchId IS NULL OR c.branch_showroom_id = @branchId)
  AND (@salesEmpId IS NULL OR c.sales_emp_id = @salesEmpId)
  AND ' + @dateColumnJE + ' <= @adate
    UNION ALL
    -- BP Opening balance dated within the report period (previously invisible
    -- anchor (< @fdate) nor covered by any other document-type branch)
    SELECT
        c.code AS customer_code,
        c.name AS customer_name,
        c.id AS businessPartnerID,
        bo.id,
        CAST(bo.id AS NVARCHAR(50)) AS doc_no,
        bo.document_date AS doc_date,
        bo.document_date AS posting_date,
        bo.document_date AS due_date,
        NULL AS payment_term,
        NULL AS customer_ref_no,
        NULL AS customer_order_no,
        ''Opening Balance'' AS type,
        bod.opening_balance AS doc_total,
        (bod.opening_balance - ISNULL((
            SELECT SUM(ipi.total_payment)
            FROM dbo.incoming_payments_items ipi
            WHERE ipi.document_type = ''Bp Opening''
              AND ipi.invoice_id = bo.id
        ), 0)) AS balance_due,
        ' + REPLACE(
              REPLACE(@agingBlock, '{DATECOL}', 'bo.document_date'),
              '{AMT}',
              '(bod.opening_balance - ISNULL((SELECT SUM(ipi2.total_payment) FROM dbo.incoming_payments_items ipi2 WHERE ipi2.document_type = ''Bp Opening'' AND ipi2.invoice_id = bo.id), 0))'
        ) + ',
        (SELECT CONCAT(first_name, '' '', last_name) FROM employee WHERE id = c.sales_emp_id) AS SalesPerson,
(SELECT name FROM branch_details WHERE id = c.branch_showroom_id) AS BranchName,
NULL AS remarks
FROM dbo.bp_opening_items bod
INNER JOIN dbo.bp_opening bo ON bod.bp_opening_id = bo.id
INNER JOIN dbo.businesspartners c ON bod.bp_id = c.id
    WHERE bo.is_active = 1
      AND ISNULL(bod.opening_balance, 0) != 0
      AND bo.document_date BETWEEN @fdate AND @tdate
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
      AND (@branchId IS NULL OR c.branch_showroom_id = @branchId)
	  AND (@salesEmpId IS NULL OR c.sales_emp_id = @salesEmpId)
      AND ISNULL(bod.opening_balance - ISNULL((
      SELECT SUM(ipi3.total_payment)
      FROM dbo.incoming_payments_items ipi3
      WHERE ipi3.document_type = ''Bp Opening''
        AND ipi3.invoice_id = bo.id
  ), 0), 0) != 0

    ORDER BY customer_code, doc_date;

    -- =================================================================
    -- Recordset 2: Opening balance per customer
    -- = latest BP Opening anchor (if any)
    --   + all SI/SAP/SCM/IP/JE amounts strictly before @fdate
    -- =================================================================
    ;WITH BPOpeningPayments AS (
    SELECT
        ipi.invoice_id AS bp_opening_id,   -- this is bp_opening.id (the header), NOT bp_opening_items.id
        SUM(ipi.total_payment) AS collected_amount
    FROM dbo.incoming_payments_items ipi
    INNER JOIN dbo.incoming_payments ipbp ON ipi.incoming_payment_id = ipbp.id
    WHERE ipi.document_type = ''Bp Opening''
      AND ' + @dateColumnIPBP + ' < @fdate
    GROUP BY ipi.invoice_id
),
BPAnchor AS (
    SELECT
        bod.bp_id,
        SUM(bod.opening_balance - ISNULL(bop.collected_amount, 0)) AS opening_balance
    FROM dbo.bp_opening_items bod
    INNER JOIN dbo.bp_opening bo ON bod.bp_opening_id = bo.id
    LEFT JOIN BPOpeningPayments bop ON bop.bp_opening_id = bo.id   -- join on header id
    WHERE bo.is_active = 1
      AND bo.document_date < @fdate
    GROUP BY bod.bp_id
),
LatestAnchor AS (
    SELECT bp_id, opening_balance
    FROM BPAnchor
)
    SELECT
        c.code AS customer_code,
        c.name AS customer_name,
        c.id AS businessPartnerID,
        ISNULL(la.opening_balance, 0) AS opening_balance,
        (SELECT CONCAT(first_name, '' '', last_name) FROM employee WHERE id = c.sales_emp_id) AS SalesPerson,
        (SELECT name FROM branch_details WHERE id = c.branch_showroom_id) AS BranchName
        FROM dbo.businesspartners c
    LEFT JOIN LatestAnchor la ON la.bp_id = c.id
    WHERE c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
      AND (@branchId IS NULL OR c.branch_showroom_id = @branchId)
    ;

    -- =================================================================
    -- Recordset 3: Invoice payment matching (existing, unchanged --
    -- still Sales Invoice specific, since this join is about matching
    -- an invoice to the incoming payment lines that settled it)
    -- =================================================================
    ;WITH InvoicePayments AS (
        SELECT
            ipi.invoice_id,
            ip.incoming_no,
            ip.id AS incoming_payment_id,
            ipi.total_payment,
            ROW_NUMBER() OVER (PARTITION BY ipi.invoice_id ORDER BY ip.posting_date DESC, ip.id DESC) AS rn
        FROM dbo.incoming_payments_items ipi
        INNER JOIN dbo.incoming_payments ip ON ipi.incoming_payment_id = ip.id
        INNER JOIN dbo.sales_invoice si3 ON ipi.invoice_id = si3.id
        WHERE si3.customer_id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
    )
    SELECT
        invoice_id,
        SUM(total_payment) AS collected_amount,
        MAX(CASE WHEN rn = 1 THEN incoming_no END) AS incoming_no,
        MAX(CASE WHEN rn = 1 THEN incoming_payment_id END) AS incoming_payment_id
    FROM InvoicePayments
    GROUP BY invoice_id;

    -- =================================================================
    -- Recordset 4: Incoming payments collected against BP Opening
    -- DURING the report period (@fdate..@tdate). This is merged into
    -- the "Opening Balance" summary row on the frontend, NOT added as
    -- its own document row.
    -- =================================================================
    SELECT
        c.code AS customer_code,
        SUM(ipi.total_payment) AS opening_balance_collected,
        MAX(ip.incoming_no) AS incoming_no,
        MAX(ip.id) AS incoming_payment_id
    FROM dbo.incoming_payments_items ipi
    INNER JOIN dbo.incoming_payments ip ON ipi.incoming_payment_id = ip.id
    INNER JOIN dbo.bp_opening bo ON bo.id = ipi.invoice_id
    INNER JOIN dbo.bp_opening_items boi ON boi.bp_opening_id = bo.id AND boi.bp_id = ip.vendor_id
    INNER JOIN dbo.businesspartners c ON c.id = ip.vendor_id
    WHERE ipi.document_type = ''Bp Opening''
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
      AND ' + @dateColumnIP + ' BETWEEN @fdate AND @tdate
      AND bo.document_date < @fdate
    GROUP BY c.code;
  ';                       -- <<< the ONE closing quote now goes here

  EXEC sp_executesql
    @sql,
    N'@fdate DATE, @tdate DATE, @adate DATE, @customerCodes NVARCHAR(MAX), @intervalType NVARCHAR(10), @branchId INT, @salesEmpId INT',
    @fdate = @fdate,
    @tdate = @tdate,
    @adate = @adate,
    @customerCodes = @customerCodes,
    @intervalType = @intervalType,
    @branchId = @branchId,
    @salesEmpId = @salesEmpId;
END;
	

------------------------------sales credit memo & purchase credit memo ---------------------------------
ALTER TABLE sales_creditmemo
ADD base_id INT NULL,
    base_line_id INT NULL;


ALTER TABLE purchase_creditmemo
ADD base_id INT NULL,
    base_line_id INT NULL;





USE [efs_live_db]
GO
CREATE OR ALTER PROCEDURE [dbo].[sp_GetSalesCreditMemoRegisterReport]
    @startDate   DATE,
    @endDate     DATE,
    @status      NVARCHAR(50)  = 'All',
    @customerId  INT           = NULL,
    @companyId   INT           = NULL,
    @branchId    INT           = NULL,
    @itemNo      NVARCHAR(100) = NULL,
    @executiveId INT           = NULL
AS
BEGIN
    SET NOCOUNT ON;
    SELECT
        cm.id,
        cm.credit_no                              AS credit_memo_no,
        cm.posting_date,
        cm.credit_date                            AS document_date,
        cm.due_date,
        cm.status,
        cm.customer_order_no,
		cm.customer_id,
        c.name                                    AS customer_name,
        c.code                                     AS customer_code,
        b.company_name                            AS company_name,
        bd.name                                    AS branch_name,
        ISNULL(e.first_name, '') + ' ' + ISNULL(e.last_name, '') AS sales_emp_name,
        i.item_no,
        i.name                                     AS item_name,
        w.warehouse_name                          AS warehouse_name,
        cmi.quantity,
        cmi.uom_code,
        cmi.selling_price,
        cmi.unit_price,
        cmi.mrp_unit_price,
        cmi.discount_percent                      AS discount_pct,
        cmi.tax_code,
        cmi.tax_rate,
        cmi.tax_amount                            AS line_tax_amount,
        cmi.total                                  AS line_total,
        CASE
            WHEN cmi.quantity IS NULL OR cmi.quantity = 0 THEN NULL
            ELSE CAST(cmi.total AS DECIMAL(18,4)) / cmi.quantity
        END                                        AS sold_price,
        mrp.price                                  AS mrp_price,
        CASE
            WHEN cmi.quantity IS NULL OR cmi.quantity = 0 THEN NULL
            WHEN mrp.price IS NULL OR mrp.price = 0 THEN NULL
            ELSE CAST((CAST(cmi.total AS DECIMAL(18,4)) / cmi.quantity) / mrp.price * 100 AS DECIMAL(18,2))
        END                                        AS sold_percentage
    FROM sales_creditmemo cm
    LEFT JOIN sales_creditmemo_items cmi ON cmi.creditmemo_id = cm.id
                                          AND ISNULL(cmi.is_deleted, 0) = 0
    LEFT JOIN businesspartners c   ON c.id  = cm.customer_id
    LEFT JOIN company_details  b   ON b.id  = cm.branch_id
    LEFT JOIN branch_details   bd  ON bd.id = cm.branch_showroom_id
    LEFT JOIN employee         e   ON e.id  = cm.sales_emp_id
    LEFT JOIN warehouses       w   ON w.id  = cmi.warehouse_id
    LEFT JOIN items            i   ON i.id  = cmi.item_id
    OUTER APPLY (
        SELECT TOP 1 pli.price
        FROM price_list_items pli
        WHERE pli.price_list_id = 1              -- MRP
          AND pli.item_id       = cmi.item_id
        ORDER BY pli.id DESC
    ) mrp
    WHERE CAST(cm.credit_date AS DATE) BETWEEN @startDate AND @endDate
      AND (@status      = 'All' OR cm.status             = @status)
      AND (@customerId  IS NULL OR cm.customer_id        = @customerId)
      AND (@companyId   IS NULL OR cm.branch_id          = @companyId)
      AND (@branchId    IS NULL OR cm.branch_showroom_id = @branchId)
      AND (@itemNo      IS NULL OR i.item_no LIKE '%' + @itemNo + '%')
      AND (@executiveId IS NULL OR cm.sales_emp_id       = @executiveId)
      AND ISNULL(cm.is_active, 1) = 1
    ORDER BY cm.credit_date DESC, cm.credit_no;
END
GO	




/****** Object:  StoredProcedure [dbo].[getCustomerAging]    Script Date: 25-09-2026 12:16:05 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO

ALTER PROCEDURE [dbo].[getCustomerAging]
  @fdate DATE,
  @tdate DATE,
  @adate DATE,
  @customerCodes NVARCHAR(MAX),  -- Comma-separated list of codes
  @dateType NVARCHAR(50) = 'posting_date',
  @agingIntervals NVARCHAR(200) = '30,60,90,120',  -- NEW: comma-separated breakpoints, any count
  @intervalType NVARCHAR(10) = 'Days',  -- 'Days' or 'Months'
  @branchId INT = NULL,
  @salesEmpId INT = NULL
AS
BEGIN
  SET NOCOUNT ON;

  -- =====================================================================
  -- Date column per source table, based on @dateType
  -- (unchanged existing pattern, extended to the new source tables)
  -- =====================================================================
  DECLARE @dateColumn NVARCHAR(100);      -- sales_invoice (existing)
  SET @dateColumn =
    CASE @dateType
      WHEN 'Posting Date' THEN 'si.posting_date'
      WHEN 'Due Date' THEN 'si.due_date'
      WHEN 'Document Date' THEN 'si.invoice_date'
      ELSE 'si.posting_date'
    END;
  DECLARE @dateColumn2 NVARCHAR(100) = REPLACE(@dateColumn, 'si.', 'si2.');

  DECLARE @dateColumnSAP NVARCHAR(100);   -- sales_adv_pay
  SET @dateColumnSAP =
    CASE @dateType
      WHEN 'Posting Date' THEN 'sap.posting_date'
      WHEN 'Due Date' THEN 'sap.due_date'
      WHEN 'Document Date' THEN 'sap.invoice_date'
      ELSE 'sap.posting_date'
    END;
  DECLARE @dateColumnSAP2 NVARCHAR(100) = REPLACE(@dateColumnSAP, 'sap.', 'sap2.');

  DECLARE @dateColumnSCM NVARCHAR(100);   -- sales_creditmemo
  SET @dateColumnSCM =
    CASE @dateType
      WHEN 'Posting Date' THEN 'scm.posting_date'
      WHEN 'Due Date' THEN 'scm.due_date'
      WHEN 'Document Date' THEN 'scm.credit_date'
      ELSE 'scm.posting_date'
    END;
  DECLARE @dateColumnSCM2 NVARCHAR(100) = REPLACE(@dateColumnSCM, 'scm.', 'scm2.');

  DECLARE @dateColumnIP NVARCHAR(100);    -- incoming_payments
  SET @dateColumnIP =
    CASE @dateType
      WHEN 'Posting Date' THEN 'ip.posting_date'
      WHEN 'Due Date' THEN 'ip.due_date'
      WHEN 'Document Date' THEN 'ip.document_date'
      ELSE 'ip.posting_date'
    END;
  DECLARE @dateColumnIP2 NVARCHAR(100) = REPLACE(@dateColumnIP, 'ip.', 'ip2.');

  DECLARE @dateColumnIPBP NVARCHAR(100) = REPLACE(@dateColumnIP, 'ip.', 'ipbp.');  -- NEW: BP Opening payment date

  DECLARE @dateColumnJE NVARCHAR(100);    -- journal_entry (CUSTOMER-tagged)
  SET @dateColumnJE =
    CASE @dateType
      WHEN 'Posting Date' THEN 'je.posting_date'
      WHEN 'Due Date' THEN 'je.due_date'
      WHEN 'Document Date' THEN 'je.document_date'
      ELSE 'je.posting_date'
    END;
  DECLARE @dateColumnJE2 NVARCHAR(100) = REPLACE(@dateColumnJE, 'je.', 'je2.');

  DECLARE @sql NVARCHAR(MAX);

    -- =====================================================================
  -- NEW: If no BP is selected, treat it as "all customers".
  -- Every existing `c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, ','))`
  -- clause further down is untouched — it just now matches every customer id.
  -- =====================================================================
  IF @customerCodes IS NULL OR LTRIM(RTRIM(@customerCodes)) = ''
BEGIN
    SELECT @customerCodes = STRING_AGG(CAST(id AS NVARCHAR(MAX)), ',')   -- MAX, not 50
    FROM dbo.businesspartners
    WHERE is_active = 1
      AND partner_type = 'Customer'

    SET @customerCodes = ISNULL(@customerCodes, '')
END

  -- =====================================================================
  -- Aging CASE-block builder. Same DATEDIFF logic as the original,
  -- parameterized by: date column, the "open amount" expression, and
  -- the row type label. Used once per source table below.
  -- =====================================================================
 DECLARE @unit NVARCHAR(10) = CASE WHEN @intervalType = 'Days' THEN 'DAY' ELSE 'MONTH' END;

  -- =====================================================================
  -- NEW: Parse @agingIntervals into an ordered table of breakpoints,
  -- then build the aging CASE block dynamically for N breakpoints
  -- producing N+1 buckets (aging_1 .. aging_N, plus a final catch-all
  -- aging_(N+1) for "> last breakpoint").
  -- =====================================================================
  DECLARE @Boundaries TABLE (rn INT IDENTITY(1,1), breakpoint INT);

  ;WITH XmlBoundaries AS (
      SELECT CAST('<x>' + REPLACE(@agingIntervals, ',', '</x><x>') + '</x>' AS XML) AS xmlData
  )
  INSERT INTO @Boundaries (breakpoint)
  SELECT x.value('.', 'INT')
  FROM XmlBoundaries
  CROSS APPLY xmlData.nodes('/x') AS T(x);

  DECLARE @lastBreakpoint INT = (SELECT MAX(breakpoint) FROM @Boundaries);
  DECLARE @bucketCount INT = (SELECT COUNT(*) FROM @Boundaries) + 1;

  DECLARE @agingBlock NVARCHAR(MAX) =
    'DATEDIFF(' + @unit + ', {DATECOL}, @adate) AS DateDiff,
    CASE WHEN DATEDIFF(' + @unit + ', {DATECOL}, @adate) < 0
      THEN {AMT} ELSE 0 END AS future_rem_balance,
    ';

  DECLARE @prevBreakpoint INT = 0;
  DECLARE @curBreakpoint INT;
  DECLARE @curRn INT;

  DECLARE bucket_cursor CURSOR LOCAL FAST_FORWARD FOR
    SELECT rn, breakpoint FROM @Boundaries ORDER BY rn;

  OPEN bucket_cursor;
  FETCH NEXT FROM bucket_cursor INTO @curRn, @curBreakpoint;

  WHILE @@FETCH_STATUS = 0
  BEGIN
    SET @agingBlock += 
      'CASE WHEN DATEDIFF(' + @unit + ', {DATECOL}, @adate)
        BETWEEN ' + CAST(@prevBreakpoint + 1 AS NVARCHAR) + ' AND ' + CAST(@curBreakpoint AS NVARCHAR) + '
        THEN {AMT} ELSE 0 END AS aging_' + CAST(@curRn AS NVARCHAR) + ',
      ';
    SET @prevBreakpoint = @curBreakpoint;
    FETCH NEXT FROM bucket_cursor INTO @curRn, @curBreakpoint;
  END
  CLOSE bucket_cursor;
  DEALLOCATE bucket_cursor;

  SET @agingBlock +=
    'CASE WHEN DATEDIFF(' + @unit + ', {DATECOL}, @adate) > ' + CAST(@lastBreakpoint AS NVARCHAR) + '
      THEN {AMT} ELSE 0 END AS aging_' + CAST(@bucketCount AS NVARCHAR) + '
    ';

  DECLARE @agingBlockSI  NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumn),  '{AMT}', 'ISNULL(si.balance_amount, 0)');
  DECLARE @agingBlockSAP NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnSAP), '{AMT}', '-ISNULL(sap.balance_amount, 0)');
  DECLARE @agingBlockSCM NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnSCM), '{AMT}', '-ISNULL(scm.balance_amount, 0)');
  DECLARE @agingBlockIP NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnIP), '{AMT}',
    '-(ISNULL(ip.open_balance, ip.total_amount) - ISNULL((
        SELECT SUM(ABS(iri.amount_to_reconcile))
        FROM dbo.internal_reconciliation_items iri
        INNER JOIN dbo.internal_reconciliation ir ON ir.id = iri.parent_id
        WHERE iri.origin = ''IP''
          AND iri.origin_no = CAST(ip.id AS NVARCHAR(50))
          AND ir.status = ''Reconciled''
          AND ISNULL(iri.selected, 1) = 1
    ), 0))');
  DECLARE @agingBlockIPBP NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnIP), '{AMT}', '-ISNULL(ipi.total_payment, 0)');
  DECLARE @agingBlockJE  NVARCHAR(MAX) = REPLACE(REPLACE(@agingBlock, '{DATECOL}', @dateColumnJE),  '{AMT}', '(ISNULL(jea.debit,0) - ISNULL(jea.credit,0))');

  -- =====================================================================
  -- Main dynamic SQL: 3 recordsets, same as before, with additional
  -- UNION ALL branches added to recordset 1 (line items) and the
  -- opening-balance calc in recordset 2.
  -- =====================================================================
  SET @sql = CAST('
    -- =================================================================
    -- Recordset 1: Line items across all customer-facing document types
    -- =================================================================

    -- Sales Invoice (existing, unchanged)
    SELECT
        c.code AS customer_code,
        c.name AS customer_name,
        c.id AS businessPartnerID,
        si.id,
        si.invoice_no AS doc_no,
        si.invoice_date AS doc_date,
        si.posting_date,
        si.due_date,
        pt.name AS payment_term,
        si.customer_ref_no,
		si.customer_order_no,
        ''Invoice'' AS type,
        si.total AS doc_total,
        ISNULL(si.balance_amount, 0) AS balance_due,
        ' AS NVARCHAR(MAX)) + @agingBlockSI + ',
        (SELECT CONCAT(first_name, '' '', last_name) FROM employee WHERE id = si.sales_emp_id) AS SalesPerson,
        (SELECT name FROM branch_details WHERE id = si.branch_showroom_id) AS BranchName,
        si.remarks
    FROM dbo.sales_invoice si
	INNER JOIN dbo.businesspartners c ON si.customer_id = c.id
	LEFT JOIN dbo.payment_terms pt ON pt.id = si.payment_term_id
	WHERE si.is_active = 1
      AND (ISNULL(si.balance_amount, 0) != 0 OR ' + @dateColumn + ' BETWEEN @fdate AND @tdate)
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
	  AND (@branchId IS NULL OR c.branch_showroom_id = @branchId)
	  AND (@salesEmpId IS NULL OR si.sales_emp_id = @salesEmpId OR c.sales_emp_id = @salesEmpId)
      AND ' + @dateColumn + ' <= @adate

    UNION ALL
    -- Sales Advance Payment (unapplied portion, treated as a credit against receivable)
    SELECT
        c.code AS customer_code,
        c.name AS customer_name,
        c.id AS businessPartnerID,
        sap.id,
        sap.invoice_no AS doc_no,
        sap.invoice_date AS doc_date,
        sap.posting_date,
        sap.due_date,
        pt.name AS payment_term,
        sap.customer_ref_no,
		NULL AS customer_order_no,
        ''Advance Payment'' AS type,
        sap.total AS doc_total,
        -ISNULL(sap.balance_amount, 0) AS balance_due,
        ' + @agingBlockSAP + ',
        (SELECT CONCAT(first_name, '' '', last_name) FROM employee WHERE id = sap.sales_emp_id) AS SalesPerson,
        (SELECT name FROM branch_details WHERE id = sap.branch_id) AS BranchName,
        sap.remarks
    FROM dbo.sales_adv_pay sap
    INNER JOIN dbo.businesspartners c ON sap.customer_id = c.id
    LEFT JOIN dbo.payment_terms pt ON pt.id = sap.payment_term_id
    WHERE sap.is_active = 1
      AND (ISNULL(sap.balance_amount, 0) != 0 OR ' + @dateColumnSAP + ' BETWEEN @fdate AND @tdate)
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
	  AND (@branchId IS NULL OR c.branch_showroom_id = @branchId)
	  AND (@salesEmpId IS NULL OR sap.sales_emp_id = @salesEmpId OR c.sales_emp_id = @salesEmpId)
      AND ' + @dateColumnSAP + ' <= @adate

    UNION ALL
    -- Sales Credit Memo (unapplied portion, treated as a credit against receivable)
    SELECT
        c.code AS customer_code,
        c.name AS customer_name,
        c.id AS businessPartnerID,
        scm.id,
        scm.credit_no AS doc_no,
        scm.credit_date AS doc_date,
        scm.posting_date,
        scm.due_date,
        pt.name AS payment_term,
        scm.customer_ref_no,
		NULL AS customer_order_no,
        ''Credit Memo'' AS type,
        scm.total AS doc_total,
        -ISNULL(scm.balance_amount, 0) AS balance_due,
        ' + @agingBlockSCM + ',
        (SELECT CONCAT(first_name, '' '', last_name) FROM employee WHERE id = scm.sales_emp_id) AS SalesPerson,
        (SELECT name FROM branch_details WHERE id = scm.branch_showroom_id) AS BranchName,
        scm.remarks
    FROM dbo.sales_creditmemo scm
    INNER JOIN dbo.businesspartners c ON scm.customer_id = c.id
    LEFT JOIN dbo.payment_terms pt ON pt.id = scm.payment_term_id
    WHERE scm.is_active = 1
      AND (ISNULL(scm.balance_amount, 0) != 0 OR ' + @dateColumnSCM + ' BETWEEN @fdate AND @tdate)
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
	  AND (@branchId IS NULL OR c.branch_showroom_id = @branchId)
	  AND (@salesEmpId IS NULL OR scm.sales_emp_id = @salesEmpId OR c.sales_emp_id = @salesEmpId)
      AND ' + @dateColumnSCM + ' <= @adate

    UNION ALL
    -- Incoming Payment, on-account portion only (money received, not yet applied to any invoice)
    SELECT
        c.code AS customer_code,
        c.name AS customer_name,
        c.id AS businessPartnerID,
        ip.id,
        ip.incoming_no AS doc_no,
        ip.document_date AS doc_date,
        ip.posting_date,
        ip.due_date,
        NULL AS payment_term,
        ip.reference AS customer_ref_no,
		NULL AS customer_order_no,
        ''Incoming Payment (On Account)'' AS type,
		ip.total_amount AS doc_total,
		-(ISNULL(ip.open_balance, ip.total_amount) - ISNULL((
			SELECT SUM(ABS(iri.amount_to_reconcile))
			FROM dbo.internal_reconciliation_items iri
			INNER JOIN dbo.internal_reconciliation ir ON ir.id = iri.parent_id
			WHERE iri.origin = ''IP''
				AND iri.origin_no = CAST(ip.id AS NVARCHAR(50))
				AND ir.status = ''Reconciled''
				AND ISNULL(iri.selected, 1) = 1
		), 0)) AS balance_due,
		' + @agingBlockIP + ',
        (SELECT CONCAT(first_name, '' '', last_name) FROM employee WHERE id = ip.sales_emp_id) AS SalesPerson,
        (SELECT name FROM branch_details WHERE id = ip.branch_showroom_id) AS BranchName,
        ip.remarks
    FROM dbo.incoming_payments ip
    INNER JOIN dbo.businesspartners c ON ip.vendor_id = c.id
    WHERE ip.payment_on_account = 1
        AND (ISNULL(ip.open_balance, ip.total_amount) != 0 OR ' + @dateColumnIP + ' BETWEEN @fdate AND @tdate)
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
	  AND (@branchId IS NULL OR c.branch_showroom_id = @branchId)
	  AND (@salesEmpId IS NULL OR ip.sales_emp_id = @salesEmpId OR c.sales_emp_id = @salesEmpId)
      AND ' + @dateColumnIP + ' <= @adate

    

   UNION ALL
-- Journal Entry, Direct JE postings against the customer
SELECT
    c.code AS customer_code,
    c.name AS customer_name,
    c.id AS businessPartnerID,
    je.id,
    CAST(je.journal_no AS NVARCHAR(50)) AS doc_no,
    je.document_date AS doc_date,
    je.posting_date,
    je.due_date,
    NULL AS payment_term,
    NULL AS customer_ref_no,
    NULL AS customer_order_no,
    ''Journal Entry'' AS type,
    je.total_amount AS doc_total,
    (ISNULL(jea.debit,0) - ISNULL(jea.credit,0)) AS balance_due,
    ' + @agingBlockJE + ',
    NULL AS SalesPerson,
    (SELECT name FROM branch_details WHERE id = je.branch_id) AS BranchName,
    CAST(je.remarks AS NVARCHAR(MAX)) AS remarks
FROM dbo.journal_entry je
INNER JOIN dbo.journal_entry_accounting jea ON je.id = jea.journal_id
INNER JOIN dbo.businesspartners c
    ON jea.gl_account_id = c.id
   AND jea.control_account_id = c.accounts_receivable_id
WHERE je.origin = ''JE''
  AND ISNULL(je.is_active, 1) = 1
  AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
  AND (@branchId IS NULL OR c.branch_showroom_id = @branchId)
  AND (@salesEmpId IS NULL OR c.sales_emp_id = @salesEmpId)
  AND ' + @dateColumnJE + ' <= @adate
    UNION ALL
    -- BP Opening balance dated within the report period (previously invisible
    -- anchor (< @fdate) nor covered by any other document-type branch)
    SELECT
        c.code AS customer_code,
        c.name AS customer_name,
        c.id AS businessPartnerID,
        bo.id,
        CAST(bo.id AS NVARCHAR(50)) AS doc_no,
        bo.document_date AS doc_date,
        bo.document_date AS posting_date,
        bo.document_date AS due_date,
        NULL AS payment_term,
        NULL AS customer_ref_no,
        NULL AS customer_order_no,
        ''Opening Balance'' AS type,
        bod.opening_balance AS doc_total,
        (bod.opening_balance - ISNULL((
            SELECT SUM(ipi.total_payment)
            FROM dbo.incoming_payments_items ipi
            WHERE ipi.document_type = ''Bp Opening''
              AND ipi.invoice_id = bo.id
        ), 0)) AS balance_due,
        ' + REPLACE(
              REPLACE(@agingBlock, '{DATECOL}', 'bo.document_date'),
              '{AMT}',
              '(bod.opening_balance - ISNULL((SELECT SUM(ipi2.total_payment) FROM dbo.incoming_payments_items ipi2 WHERE ipi2.document_type = ''Bp Opening'' AND ipi2.invoice_id = bo.id), 0))'
        ) + ',
        (SELECT CONCAT(first_name, '' '', last_name) FROM employee WHERE id = c.sales_emp_id) AS SalesPerson,
(SELECT name FROM branch_details WHERE id = c.branch_showroom_id) AS BranchName,
NULL AS remarks
FROM dbo.bp_opening_items bod
INNER JOIN dbo.bp_opening bo ON bod.bp_opening_id = bo.id
INNER JOIN dbo.businesspartners c ON bod.bp_id = c.id
    WHERE bo.is_active = 1
      AND ISNULL(bod.opening_balance, 0) != 0
      AND bo.document_date BETWEEN @fdate AND @tdate
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
      AND (@branchId IS NULL OR c.branch_showroom_id = @branchId)
	  AND (@salesEmpId IS NULL OR c.sales_emp_id = @salesEmpId)
      AND ISNULL(bod.opening_balance - ISNULL((
      SELECT SUM(ipi3.total_payment)
      FROM dbo.incoming_payments_items ipi3
      WHERE ipi3.document_type = ''Bp Opening''
        AND ipi3.invoice_id = bo.id
  ), 0), 0) != 0

    ORDER BY customer_code, doc_date;

    -- =================================================================
    -- Recordset 2: Opening balance per customer
    -- = latest BP Opening anchor (if any)
    --   + all SI/SAP/SCM/IP/JE amounts strictly before @fdate
    -- =================================================================
    ;WITH BPOpeningPayments AS (
    SELECT
        ipi.invoice_id AS bp_opening_id,   -- this is bp_opening.id (the header), NOT bp_opening_items.id
        SUM(ipi.total_payment) AS collected_amount
    FROM dbo.incoming_payments_items ipi
    INNER JOIN dbo.incoming_payments ipbp ON ipi.incoming_payment_id = ipbp.id
    WHERE ipi.document_type = ''Bp Opening''
      AND ' + @dateColumnIPBP + ' < @fdate
    GROUP BY ipi.invoice_id
),
BPAnchor AS (
    SELECT
        bod.bp_id,
        SUM(bod.opening_balance - ISNULL(bop.collected_amount, 0)) AS opening_balance
    FROM dbo.bp_opening_items bod
    INNER JOIN dbo.bp_opening bo ON bod.bp_opening_id = bo.id
    LEFT JOIN BPOpeningPayments bop ON bop.bp_opening_id = bo.id   -- join on header id
    WHERE bo.is_active = 1
      AND bo.document_date < @fdate
    GROUP BY bod.bp_id
),
LatestAnchor AS (
    SELECT bp_id, opening_balance
    FROM BPAnchor
)
    SELECT
        c.code AS customer_code,
        c.name AS customer_name,
        c.id AS businessPartnerID,
        ISNULL(la.opening_balance, 0) AS opening_balance,
        (SELECT CONCAT(first_name, '' '', last_name) FROM employee WHERE id = c.sales_emp_id) AS SalesPerson,
        (SELECT name FROM branch_details WHERE id = c.branch_showroom_id) AS BranchName
        FROM dbo.businesspartners c
    LEFT JOIN LatestAnchor la ON la.bp_id = c.id
    WHERE c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
    ;

    -- =================================================================
    -- Recordset 3: Invoice payment matching (existing, unchanged --
    -- still Sales Invoice specific, since this join is about matching
    -- an invoice to the incoming payment lines that settled it)
    -- =================================================================
    ;WITH InvoicePayments AS (
        SELECT
            ipi.invoice_id,
            ip.incoming_no,
            ip.id AS incoming_payment_id,
            ipi.total_payment,
            ROW_NUMBER() OVER (PARTITION BY ipi.invoice_id ORDER BY ip.posting_date DESC, ip.id DESC) AS rn
        FROM dbo.incoming_payments_items ipi
        INNER JOIN dbo.incoming_payments ip ON ipi.incoming_payment_id = ip.id
        INNER JOIN dbo.sales_invoice si3 ON ipi.invoice_id = si3.id
        WHERE si3.customer_id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
    )
    SELECT
        invoice_id,
        SUM(total_payment) AS collected_amount,
        MAX(CASE WHEN rn = 1 THEN incoming_no END) AS incoming_no,
        MAX(CASE WHEN rn = 1 THEN incoming_payment_id END) AS incoming_payment_id
    FROM InvoicePayments
    GROUP BY invoice_id;

    -- =================================================================
    -- Recordset 4: Incoming payments collected against BP Opening
    -- DURING the report period (@fdate..@tdate). This is merged into
    -- the "Opening Balance" summary row on the frontend, NOT added as
    -- its own document row.
    -- =================================================================
    SELECT
        c.code AS customer_code,
        SUM(ipi.total_payment) AS opening_balance_collected,
        MAX(ip.incoming_no) AS incoming_no,
        MAX(ip.id) AS incoming_payment_id
    FROM dbo.incoming_payments_items ipi
    INNER JOIN dbo.incoming_payments ip ON ipi.incoming_payment_id = ip.id
    INNER JOIN dbo.bp_opening bo ON bo.id = ipi.invoice_id
    INNER JOIN dbo.bp_opening_items boi ON boi.bp_opening_id = bo.id AND boi.bp_id = ip.vendor_id
    INNER JOIN dbo.businesspartners c ON c.id = ip.vendor_id
    WHERE ipi.document_type = ''Bp Opening''
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
      AND ' + @dateColumnIP + ' BETWEEN @fdate AND @tdate
      AND bo.document_date < @fdate
    GROUP BY c.code;
  ';                       -- <<< the ONE closing quote now goes here

  EXEC sp_executesql
    @sql,
    N'@fdate DATE, @tdate DATE, @adate DATE, @customerCodes NVARCHAR(MAX), @intervalType NVARCHAR(10), @branchId INT, @salesEmpId INT',
    @fdate = @fdate,
    @tdate = @tdate,
    @adate = @adate,
    @customerCodes = @customerCodes,
    @intervalType = @intervalType,
    @branchId = @branchId,
    @salesEmpId = @salesEmpId;
END;

---------------------------------------------GetSalesCreditMemoDocwiseReport-----------------------------------------------

CREATE OR ALTER PROCEDURE sp_GetSalesCreditMemoDocwiseReport
    @startDate   DATE,
    @endDate     DATE,
    @status      NVARCHAR(50) = 'All',
    @customerId  INT          = NULL,
    @companyId   INT          = NULL,
    @branchId    INT          = NULL,
    @executiveId INT          = NULL
AS
BEGIN
    SET NOCOUNT ON;

    SELECT
        scm.id,
        scm.credit_no                                          AS credit_memo_no,
        scm.credit_date                                        AS document_date,
        scm.customer_order_no,
        scm.status,
        bp.name                                                AS customer_name,
        bp.code                                                AS customer_code,
        bp.id                                                  AS customer_id,
        CONCAT(emp.first_name, ' ', ISNULL(emp.last_name, '')) AS sales_emp_name,
        cd.company_name                                        AS company_name,
        bd.name                                                AS branch_name,      -- ✅ Showroom name fix
        ISNULL(SUM(sci.quantity), 0)                           AS total_quantity,
        ISNULL(scm.sub_total, 0)                               AS doc_total,
        ISNULL(scm.tax, 0)                                     AS tax_amount,
        ISNULL(scm.total, 0)                                   AS grand_total
    FROM sales_creditmemo scm
    LEFT JOIN businesspartners       bp   ON bp.id  = scm.customer_id
    LEFT JOIN employee               emp  ON emp.id = scm.sales_emp_id
    LEFT JOIN branch_details         bd   ON bd.id  = scm.branch_showroom_id   -- ✅ "Tiruppur Showroom"
    LEFT JOIN branch                 br   ON br.id  = scm.branch_id
    LEFT JOIN company_details        cd   ON cd.id  = scm.branch_id
    LEFT JOIN sales_creditmemo_items sci  ON sci.creditmemo_id = scm.id
                                         AND ISNULL(sci.is_deleted, 0) = 0
    WHERE
        scm.credit_date BETWEEN @startDate AND @endDate
        AND (@status      = 'All' OR scm.status          = @status)
        AND (@customerId  IS NULL  OR scm.customer_id    = @customerId)
        AND (@branchId    IS NULL  OR scm.branch_showroom_id = @branchId)
        AND (@executiveId IS NULL  OR scm.sales_emp_id   = @executiveId)
        AND (@companyId   IS NULL  OR scm.branch_id      = @companyId)
    GROUP BY
        scm.id, scm.credit_no, scm.credit_date, scm.customer_order_no, scm.status,
        bp.name, bp.code, bp.id,
        emp.first_name, emp.last_name,
        cd.company_name, bd.name,
        scm.sub_total, scm.tax, scm.total
    ORDER BY scm.credit_date DESC, scm.id DESC;
END




ALTER TABLE incoming_payments 
  ADD is_reconciled BIT NOT NULL CONSTRAINT DF_ip_is_reconciled DEFAULT 0,
      remaining_reconcile_amount FLOAT NULL;
GO




-- Backfill every existing incoming payment
UPDATE ip
SET is_reconciled = CASE WHEN c.reconciled >= ISNULL(ip.total_amount,0) - 0.001 THEN 1 ELSE 0 END,
    remaining_reconcile_amount = CASE WHEN ISNULL(ip.total_amount,0) - c.reconciled > 0.001
                                      THEN ISNULL(ip.total_amount,0) - c.reconciled ELSE 0 END
FROM incoming_payments ip
OUTER APPLY (
  SELECT ISNULL(SUM(ABS(IRI.amount_to_reconcile)), 0) AS rec
  FROM internal_reconciliation_items IRI
  WHERE IRI.origin = 'IP' AND IRI.origin_no = CAST(ip.id AS NVARCHAR(50))
) r
CROSS APPLY (
  SELECT CASE WHEN ISNULL(ip.payment_on_account, 0) = 1
              THEN r.rec
              ELSE ISNULL(ip.applied_amount, 0) + r.rec END AS reconciled
) c;


----------------------------------------------------------------------------------------------------------
ALTER TABLE sales_creditmemo 
  ADD is_reconciled BIT NOT NULL CONSTRAINT DF_scm_is_reconciled DEFAULT 0,
      remaining_reconcile_amount FLOAT NULL;
GO

-- Backfill every existing credit memo
UPDATE scm
SET is_reconciled = CASE WHEN r.rec >= ISNULL(scm.total,0) - 0.001 AND r.rec > 0.001 THEN 1 ELSE 0 END,
    remaining_reconcile_amount = CASE WHEN ISNULL(scm.total,0) - r.rec > 0.001
                                      THEN ISNULL(scm.total,0) - r.rec ELSE 0 END
FROM sales_creditmemo scm
OUTER APPLY (
  SELECT ISNULL(SUM(ABS(IRI.amount_to_reconcile)), 0) AS rec
  FROM internal_reconciliation_items IRI
  WHERE IRI.origin IN ('CM', 'SCM')
    AND IRI.origin_no = CAST(scm.credit_no AS NVARCHAR(50))
) r;



UPDATE sales_creditmemo
SET is_reconciled = CASE WHEN ISNULL(total,0) - ISNULL(paid_amount,0) <= 0.001 THEN 1 ELSE 0 END,
    remaining_reconcile_amount = CASE WHEN ISNULL(total,0) - ISNULL(paid_amount,0) > 0.001
                                      THEN ISNULL(total,0) - ISNULL(paid_amount,0) ELSE 0 END;



---------------------------------------------------------------------------------------------------------

ALTER TABLE outgoing_payments ADD is_reconciled BIT NOT NULL CONSTRAINT DF_op_is_reconciled DEFAULT 0;
ALTER TABLE outgoing_payments ADD remaining_reconcile_amount DECIMAL(18,3) NULL;
GO


UPDATE op
SET is_reconciled = CASE WHEN c.reconciled >= ISNULL(op.total_amount,0) - 0.001 THEN 1 ELSE 0 END,
    remaining_reconcile_amount = CASE WHEN ISNULL(op.total_amount,0) - c.reconciled > 0.001
                                      THEN ISNULL(op.total_amount,0) - c.reconciled ELSE 0 END
FROM outgoing_payments op
OUTER APPLY (
    SELECT ISNULL(SUM(ABS(IRI.amount_to_reconcile)), 0) AS rec
    FROM internal_reconciliation_items IRI
    WHERE IRI.origin = 'OP' AND IRI.origin_no = CAST(op.id AS NVARCHAR(50))
) r
CROSS APPLY (
    SELECT CASE WHEN ISNULL(op.payment_on_account, 0) = 1
                THEN r.rec
                ELSE ISNULL(op.applied_amount, 0) + r.rec END AS reconciled
) c;

--------------------------------------------------------------------------------------------------------

USE [efs_live_db]
GO
/****** Object:  StoredProcedure [dbo].[sp_GetGeneralLedgerReport]    Script Date: 03-10-2026 01:44:34 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
ALTER PROCEDURE [dbo].[sp_GetGeneralLedgerReport]
    -- Filter Parameters
    @FromDate DATE = NULL,
    @ToDate DATE = NULL,
    @DateType VARCHAR(20) = 'Document Date',
    @BusinessPartnerCode VARCHAR(50) = NULL,
    @BusinessPartnerName VARCHAR(255) = NULL,
    @SelectedPartners NVARCHAR(MAX) = NULL,
    @AccountCode VARCHAR(50) = NULL,
    @AccountName VARCHAR(255) = NULL,
    @SelectedAccounts NVARCHAR(MAX) = NULL,
    @TransactionCode VARCHAR(50) = NULL,
    @TransactionName VARCHAR(255) = NULL,
    @TransactionCodes NVARCHAR(MAX) = NULL,
    @VoucherType VARCHAR(50) = NULL,
    @ReconciliationStatus VARCHAR(20) = 'All',
    @SelectionCriteria VARCHAR(50) = NULL,
    @ViewMode VARCHAR(10) = 'Partner'   -- 'Partner' (default, unchanged) or 'Account'
AS
BEGIN
    SET NOCOUNT ON;

    -- =====================================================================
    -- 1. Parse Input Parameters
    -- =====================================================================

    DECLARE @PartnerIds TABLE (Id INT);
    IF @SelectedPartners IS NOT NULL AND @SelectedPartners <> '' AND @SelectedPartners <> 'null'
    BEGIN
        INSERT INTO @PartnerIds (Id)
        SELECT TRY_CONVERT(INT, LTRIM(RTRIM(value)))
        FROM STRING_SPLIT(@SelectedPartners, ',')
        WHERE TRY_CONVERT(INT, LTRIM(RTRIM(value))) IS NOT NULL;
    END;

    DECLARE @AccountIds TABLE (Id INT);
    IF @SelectedAccounts IS NOT NULL AND @SelectedAccounts <> '' AND @SelectedAccounts <> 'null'
    BEGIN
        INSERT INTO @AccountIds (Id)
        SELECT TRY_CONVERT(INT, LTRIM(RTRIM(value)))
        FROM STRING_SPLIT(@SelectedAccounts, ',')
        WHERE TRY_CONVERT(INT, LTRIM(RTRIM(value))) IS NOT NULL;
    END;

    DECLARE @TransactionCodeList TABLE (Code VARCHAR(50));
    IF @TransactionCodes IS NOT NULL AND @TransactionCodes <> '' AND @TransactionCodes <> 'null'
    BEGIN
        INSERT INTO @TransactionCodeList (Code)
        SELECT LTRIM(RTRIM(value))
        FROM STRING_SPLIT(@TransactionCodes, ',')
        WHERE LTRIM(RTRIM(value)) <> '';
    END;

    -- Clean up filters - ensure they're NULL if empty/placeholder
    IF @AccountCode = '' OR @AccountCode = 'null' SET @AccountCode = NULL;
    IF @AccountName = '' OR @AccountName = 'null' SET @AccountName = NULL;
    IF @BusinessPartnerCode = '' OR @BusinessPartnerCode = 'null' SET @BusinessPartnerCode = NULL;
    IF @BusinessPartnerName = '' OR @BusinessPartnerName = 'null' SET @BusinessPartnerName = NULL;
    IF @TransactionCode = '' OR @TransactionCode = 'null' SET @TransactionCode = NULL;
    IF @TransactionName = '' OR @TransactionName = 'null' SET @TransactionName = NULL;
    IF @VoucherType = '' OR @VoucherType = 'null' SET @VoucherType = NULL;

    -- =====================================================================
    -- 2. Get Customer/Vendor Account IDs (Accounts Receivable/Payable)
    -- =====================================================================

    SELECT id AS AccountId
    INTO #CustomerVendorAccounts
    FROM chart_accounts
    WHERE account_no LIKE '11%'
       OR account_no LIKE '12%'
       OR account_no LIKE '21%'
       OR account_no LIKE '22%'
       OR account_name LIKE '%receivable%'
       OR account_name LIKE '%payable%'
       OR account_name LIKE '%customer%'
       OR account_name LIKE '%vendor%'
       OR account_name LIKE '%debtor%'
       OR account_name LIKE '%creditor%';

    -- =====================================================================
    -- 3. CTE: Normalized Transactions
    -- =====================================================================

    SELECT * INTO #NormalizedTransactions FROM (
        -- Sales Invoice (SI)
        SELECT
            je.document_date AS DocumentDate,
            je.posting_date AS PostingDate,
            je.due_date AS DueDate,
            je.journal_no AS VoucherNumber,
            'Sales Invoice' AS VoucherType,
            'SI' AS TransactionCode,
            'Sales Invoice' AS TransactionName,
            bp.id AS PartnerId,
            bp.code AS PartnerCode,
            bp.name AS PartnerName,
            ca.account_no AS AccountCode,
            ca.account_name AS AccountName,
            ca.id AS AccountId,
            NULL AS OtherAccountId,
            CAST(si.invoice_no AS NVARCHAR(50)) AS ReferenceNumber,
            CAST(je.remarks AS NVARCHAR(MAX)) AS Narration,
            SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0)  ELSE 0 END) AS DebitAmount,
SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.credit,0) ELSE 0 END) AS CreditAmount,
SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0) - ISNULL(jea.credit,0) ELSE 0 END) AS NetAmount,
            SUM(ISNULL(jea.debit,0)) AS LineDebitAmount,
            SUM(ISNULL(jea.credit,0)) AS LineCreditAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineDebitAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineCreditAmount,
            si.total AS DocumentTotal,
            'sales_invoice' AS SourceTable,
            si.id AS SourceDocumentId,
            je.id AS JournalEntryId,
            MIN(jea.id) AS AccountingEntryId,
            NULL AS ReconciliationStatus,
            je.document_date AS SortDate,
            je.posting_date AS SortPostingDate,
            je.journal_no AS SortVoucherNumber,
            si.id AS SortDocumentId
        FROM sales_invoice si
        INNER JOIN journal_entry je ON si.journal_id = je.id
        INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
        LEFT JOIN chart_accounts ca ON jea.gl_account_id = ca.id
        INNER JOIN businesspartners bp ON si.customer_id = bp.id
        LEFT JOIN #CustomerVendorAccounts cva ON jea.gl_account_id = cva.AccountId
        WHERE je.is_active = 1
        GROUP BY
            je.document_date, je.posting_date, je.due_date, je.journal_no,
            bp.id, bp.code, bp.name, ca.account_no, ca.account_name, ca.id,
            si.invoice_no, CAST(je.remarks AS NVARCHAR(MAX)),
            si.total, si.id, je.id

        UNION ALL

        -- Sales Advance Payment (SAP) - Fixed to prevent double counting while keeping account
SELECT
    je.document_date AS DocumentDate,
    je.posting_date AS PostingDate,
    je.due_date AS DueDate,
    je.journal_no AS VoucherNumber,
    'Sales Advance Payment' AS VoucherType,
    'SAP' AS TransactionCode,
    'Sales Advance Payment' AS TransactionName,
    bp.id AS PartnerId,
    bp.code AS PartnerCode,
    bp.name AS PartnerName,
    -- Keep the account from customer
    ISNULL(ca_customer.account_no, '') AS AccountCode,
    ISNULL(ca_customer.account_name, '') AS AccountName,
    ISNULL(ca_customer.id, 0) AS AccountId,
    NULL AS OtherAccountId,
    CAST(sap.invoice_no AS NVARCHAR(50)) AS ReferenceNumber,
    CAST(COALESCE(MAX(CAST(je.remarks AS NVARCHAR(MAX))), 'Sales Advance Payment') AS NVARCHAR(MAX)) AS Narration,
    -- Use sap.total directly, not sum of bas_amount
    sap.total AS DebitAmount,
    0 AS CreditAmount,
    sap.total AS NetAmount,
    sap.total AS LineDebitAmount,
    CAST(0 AS DECIMAL(18,3)) AS LineCreditAmount,
    CAST(0 AS DECIMAL(18,3)) AS OtherLineDebitAmount,
    CAST(0 AS DECIMAL(18,3)) AS OtherLineCreditAmount,
    sap.total AS DocumentTotal,
    'sales_adv_pay' AS SourceTable,
    sap.id AS SourceDocumentId,
    je.id AS JournalEntryId,
    NULL AS AccountingEntryId,
    NULL AS ReconciliationStatus,
    je.document_date AS SortDate,
    je.posting_date AS SortPostingDate,
    je.journal_no AS SortVoucherNumber,
    sap.id AS SortDocumentId
FROM sales_adv_pay sap
INNER JOIN journal_entry je ON sap.journal_id = je.id
INNER JOIN businesspartners bp ON sap.customer_id = bp.id
LEFT JOIN chart_accounts ca_customer ON ca_customer.id = bp.accounts_receivable_id
WHERE je.is_active = 1
    AND sap.is_active = 1
    AND sap.total > 0
GROUP BY
    je.document_date, 
    je.posting_date, 
    je.due_date, 
    je.journal_no,
    bp.id, 
    bp.code, 
    bp.name, 
    sap.invoice_no, 
    sap.total, 
    sap.id, 
    je.id,
    ca_customer.account_no,
    ca_customer.account_name,
    ca_customer.id

	UNION ALL

        -- Sales Credit Memo (SCM) - Fixed with proper Account ID
SELECT
    je.document_date AS DocumentDate,
    je.posting_date AS PostingDate,
    je.due_date AS DueDate,
    je.journal_no AS VoucherNumber,
    'Sales Credit Memo' AS VoucherType,
    'SCM' AS TransactionCode,
    'Sales Credit Memo' AS TransactionName,
    bp.id AS PartnerId,
    bp.code AS PartnerCode,
    bp.name AS PartnerName,
    -- Get the account from the customer account
    ISNULL(ca_customer.account_no, '') AS AccountCode,
    ISNULL(ca_customer.account_name, '') AS AccountName,
    ISNULL(ca_customer.id, 0) AS AccountId,
    NULL AS OtherAccountId,
    CAST(scm.credit_no AS NVARCHAR(50)) AS ReferenceNumber,
    CAST(je.remarks AS NVARCHAR(MAX)) AS Narration,
    SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0) ELSE 0 END) AS DebitAmount,
SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.credit,0) ELSE 0 END) AS CreditAmount,
SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0) - ISNULL(jea.credit,0) ELSE 0 END) AS NetAmount,
    SUM(ISNULL(jea.debit,0)) AS LineDebitAmount,
    SUM(ISNULL(jea.credit,0)) AS LineCreditAmount,
    CAST(0 AS DECIMAL(18,3)) AS OtherLineDebitAmount,
    CAST(0 AS DECIMAL(18,3)) AS OtherLineCreditAmount,
    scm.total AS DocumentTotal,
    'sales_creditmemo' AS SourceTable,
    scm.id AS SourceDocumentId,
    je.id AS JournalEntryId,
    MIN(jea.id) AS AccountingEntryId,
    NULL AS ReconciliationStatus,
    je.document_date AS SortDate,
    je.posting_date AS SortPostingDate,
    je.journal_no AS SortVoucherNumber,
    scm.id AS SortDocumentId
FROM sales_creditmemo scm
INNER JOIN journal_entry je ON scm.journal_id = je.id
INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
LEFT JOIN chart_accounts ca ON jea.gl_account_id = ca.id
INNER JOIN businesspartners bp ON scm.customer_id = bp.id
LEFT JOIN chart_accounts ca_customer ON ca_customer.id = bp.accounts_receivable_id
LEFT JOIN #CustomerVendorAccounts cva ON jea.gl_account_id = cva.AccountId
WHERE je.is_active = 1
GROUP BY
    je.document_date, je.posting_date, je.due_date, je.journal_no,
    bp.id, bp.code, bp.name, 
    ca_customer.account_no, ca_customer.account_name, ca_customer.id,
    scm.credit_no, CAST(je.remarks AS NVARCHAR(MAX)),
    scm.total, scm.id, je.id

        UNION ALL

        -- Purchase Invoice (PI)
        SELECT
            je.document_date AS DocumentDate,
            je.posting_date AS PostingDate,
            je.due_date AS DueDate,
            je.journal_no AS VoucherNumber,
            'Purchase Invoice' AS VoucherType,
            'PI' AS TransactionCode,
            'Purchase Invoice' AS TransactionName,
            bp.id AS PartnerId,
            bp.code AS PartnerCode,
            bp.name AS PartnerName,
            ca.account_no AS AccountCode,
            ca.account_name AS AccountName,
            ca.id AS AccountId,
            NULL AS OtherAccountId,
            CAST(pi.invoice_no AS NVARCHAR(50)) AS ReferenceNumber,
            CAST(je.remarks AS NVARCHAR(MAX)) AS Narration,
            SUM(CASE WHEN cva.AccountId IS NOT NULL OR ca.id IS NULL THEN ISNULL(jea.debit,0)  ELSE 0 END) AS DebitAmount,
SUM(CASE WHEN cva.AccountId IS NOT NULL OR ca.id IS NULL THEN ISNULL(jea.credit,0) ELSE 0 END) AS CreditAmount,
SUM(CASE WHEN cva.AccountId IS NOT NULL OR ca.id IS NULL THEN ISNULL(jea.debit,0) - ISNULL(jea.credit,0) ELSE 0 END) AS NetAmount,
            SUM(ISNULL(jea.debit,0)) AS LineDebitAmount,
            SUM(ISNULL(jea.credit,0)) AS LineCreditAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineDebitAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineCreditAmount,
            pi.total AS DocumentTotal,
            'purchase_invoice' AS SourceTable,
            pi.id AS SourceDocumentId,
            je.id AS JournalEntryId,
            MIN(jea.id) AS AccountingEntryId,
            NULL AS ReconciliationStatus,
            je.document_date AS SortDate,
            je.posting_date AS SortPostingDate,
            je.journal_no AS SortVoucherNumber,
            pi.id AS SortDocumentId
        FROM purchase_invoice pi
        INNER JOIN journal_entry je ON pi.journal_id = je.id
        INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
        LEFT JOIN chart_accounts ca ON jea.gl_account_id = ca.id
        INNER JOIN businesspartners bp ON pi.vendor_id = bp.id
        LEFT JOIN #CustomerVendorAccounts cva ON jea.gl_account_id = cva.AccountId
        WHERE je.is_active = 1
        GROUP BY
            je.document_date, je.posting_date, je.due_date, je.journal_no,
            bp.id, bp.code, bp.name, ca.account_no, ca.account_name, ca.id,
            pi.invoice_no, CAST(je.remarks AS NVARCHAR(MAX)),
            pi.total, pi.id, je.id

        UNION ALL

        -- Purchase Credit Memo (PCM)
        SELECT
            je.document_date AS DocumentDate,
            je.posting_date AS PostingDate,
            je.due_date AS DueDate,
            je.journal_no AS VoucherNumber,
            'Purchase Credit Memo' AS VoucherType,
            'PCM' AS TransactionCode,
            'Purchase Credit Memo' AS TransactionName,
            bp.id AS PartnerId,
            bp.code AS PartnerCode,
            bp.name AS PartnerName,
            ca.account_no AS AccountCode,
            ca.account_name AS AccountName,
            ca.id AS AccountId,
            NULL AS OtherAccountId,
            CAST(pcm.credit_no AS NVARCHAR(50)) AS ReferenceNumber,
            CAST(je.remarks AS NVARCHAR(MAX)) AS Narration,
           SUM(CASE WHEN cva.AccountId IS NOT NULL OR ca.id IS NULL THEN ISNULL(jea.debit,0)  ELSE 0 END) AS DebitAmount,
SUM(CASE WHEN cva.AccountId IS NOT NULL OR ca.id IS NULL THEN ISNULL(jea.credit,0) ELSE 0 END) AS CreditAmount,
SUM(CASE WHEN cva.AccountId IS NOT NULL OR ca.id IS NULL THEN ISNULL(jea.debit,0) - ISNULL(jea.credit,0) ELSE 0 END) AS NetAmount,
            SUM(ISNULL(jea.debit,0)) AS LineDebitAmount,
            SUM(ISNULL(jea.credit,0)) AS LineCreditAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineDebitAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineCreditAmount,
            pcm.total AS DocumentTotal,
            'purchase_creditmemo' AS SourceTable,
            pcm.id AS SourceDocumentId,
            je.id AS JournalEntryId,
            MIN(jea.id) AS AccountingEntryId,
            NULL AS ReconciliationStatus,
            je.document_date AS SortDate,
            je.posting_date AS SortPostingDate,
            je.journal_no AS SortVoucherNumber,
            pcm.id AS SortDocumentId
        FROM purchase_creditmemo pcm
        INNER JOIN journal_entry je ON pcm.journal_id = je.id
        INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
        LEFT JOIN chart_accounts ca ON jea.gl_account_id = ca.id
        INNER JOIN businesspartners bp ON pcm.vendor_id = bp.id
        LEFT JOIN #CustomerVendorAccounts cva ON jea.gl_account_id = cva.AccountId
        WHERE je.is_active = 1
        GROUP BY
            je.document_date, je.posting_date, je.due_date, je.journal_no,
            bp.id, bp.code, bp.name, ca.account_no, ca.account_name, ca.id,
            pcm.credit_no, CAST(je.remarks AS NVARCHAR(MAX)),
            pcm.total, pcm.id, je.id

        UNION ALL

        -- Incoming Payments (IP) - Fixed with proper Account ID
SELECT
    je.document_date AS DocumentDate,
    je.posting_date AS PostingDate,
    je.due_date AS DueDate,
    je.journal_no AS VoucherNumber,
    'Incoming Payment' AS VoucherType,
    'IP' AS TransactionCode,
    'Incoming Payment' AS TransactionName,
    bp.id AS PartnerId,
    bp.code AS PartnerCode,
    bp.name AS PartnerName,
    -- Get the account from the customer account
    ISNULL(ca_customer.account_no, '') AS AccountCode,
    ISNULL(ca_customer.account_name, '') AS AccountName,
    ISNULL(ca_customer.id, 0) AS AccountId,
    MAX(CASE WHEN jea.gl_account_id <> ISNULL(bp.accounts_receivable_id, -1) THEN jea.gl_account_id END) AS OtherAccountId,
    CAST(ip.incoming_no AS NVARCHAR(50)) AS ReferenceNumber,
    CAST(COALESCE(ip.remarks, je.remarks, ip.journal_remarks) AS NVARCHAR(MAX)) AS Narration,
    SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0) ELSE 0 END) AS DebitAmount,
SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.credit,0) ELSE 0 END) AS CreditAmount,
SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0) - ISNULL(jea.credit,0) ELSE 0 END) AS NetAmount,
    SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0) ELSE 0 END) AS LineDebitAmount,
    SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.credit,0) ELSE 0 END) AS LineCreditAmount,
    SUM(CASE WHEN jea.gl_account_id <> ISNULL(bp.accounts_receivable_id,-1) THEN ISNULL(jea.debit,0) ELSE 0 END) AS OtherLineDebitAmount,
    SUM(CASE WHEN jea.gl_account_id <> ISNULL(bp.accounts_receivable_id,-1) THEN ISNULL(jea.credit,0) ELSE 0 END) AS OtherLineCreditAmount,
    ip.total_amount AS DocumentTotal,
    'incoming_payments' AS SourceTable,
    ip.id AS SourceDocumentId,
    je.id AS JournalEntryId,
    MIN(jea.id) AS AccountingEntryId,
    NULL AS ReconciliationStatus,
    je.document_date AS SortDate,
    je.posting_date AS SortPostingDate,
    je.journal_no AS SortVoucherNumber,
    ip.id AS SortDocumentId
FROM incoming_payments ip
INNER JOIN journal_entry je ON ip.transaction_no = je.id
INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
LEFT JOIN chart_accounts ca ON jea.gl_account_id = ca.id
INNER JOIN businesspartners bp ON ip.vendor_id = bp.id
LEFT JOIN chart_accounts ca_customer ON ca_customer.id = bp.accounts_receivable_id
LEFT JOIN #CustomerVendorAccounts cva ON jea.gl_account_id = cva.AccountId
WHERE je.is_active = 1
GROUP BY
    je.document_date, je.posting_date, je.due_date, je.journal_no,
    bp.id, bp.code, bp.name, 
    ca_customer.account_no, ca_customer.account_name, ca_customer.id,
    ip.incoming_no, CAST(COALESCE(ip.remarks, je.remarks, ip.journal_remarks) AS NVARCHAR(MAX)),
    ip.total_amount, ip.id, je.id

        UNION ALL

        -- Outgoing Payments (OP) - Fixed with proper Account ID
SELECT
    je.document_date AS DocumentDate,
    je.posting_date AS PostingDate,
    je.due_date AS DueDate,
    je.journal_no AS VoucherNumber,
    'Outgoing Payment' AS VoucherType,
    'OP' AS TransactionCode,
    'Outgoing Payment' AS TransactionName,
    bp.id AS PartnerId,
    bp.code AS PartnerCode,
    bp.name AS PartnerName,
    -- Get the account from the customer account
    ISNULL(ca_customer.account_no, '') AS AccountCode,
    ISNULL(ca_customer.account_name, '') AS AccountName,
    ISNULL(ca_customer.id, 0) AS AccountId,
    MAX(CASE WHEN jea.gl_account_id <> ISNULL(bp.accounts_receivable_id, -1) THEN jea.gl_account_id END) AS OtherAccountId,
    CAST(op.outgoing_no AS NVARCHAR(50)) AS ReferenceNumber,
    CAST(COALESCE(op.remarks, je.remarks, op.journal_remarks) AS NVARCHAR(MAX)) AS Narration,
    SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0) ELSE 0 END) AS DebitAmount,
SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.credit,0) ELSE 0 END) AS CreditAmount,
SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0) - ISNULL(jea.credit,0) ELSE 0 END) AS NetAmount,
    SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0) ELSE 0 END) AS LineDebitAmount,
    SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.credit,0) ELSE 0 END) AS LineCreditAmount,
    SUM(CASE WHEN jea.gl_account_id <> ISNULL(bp.accounts_receivable_id,-1) THEN ISNULL(jea.debit,0) ELSE 0 END) AS OtherLineDebitAmount,
    SUM(CASE WHEN jea.gl_account_id <> ISNULL(bp.accounts_receivable_id,-1) THEN ISNULL(jea.credit,0) ELSE 0 END) AS OtherLineCreditAmount,
    op.total_amount AS DocumentTotal,
    'outgoing_payments' AS SourceTable,
    op.id AS SourceDocumentId,
    je.id AS JournalEntryId,
    MIN(jea.id) AS AccountingEntryId,
    NULL AS ReconciliationStatus,
    je.document_date AS SortDate,
    je.posting_date AS SortPostingDate,
    je.journal_no AS SortVoucherNumber,
    op.id AS SortDocumentId
FROM outgoing_payments op
INNER JOIN journal_entry je ON op.transaction_no = je.id
INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
LEFT JOIN chart_accounts ca ON jea.gl_account_id = ca.id
INNER JOIN businesspartners bp ON op.vendor_id = bp.id
LEFT JOIN chart_accounts ca_customer ON ca_customer.id = bp.accounts_receivable_id
LEFT JOIN #CustomerVendorAccounts cva ON jea.gl_account_id = cva.AccountId
WHERE je.is_active = 1
GROUP BY
    je.document_date, je.posting_date, je.due_date, je.journal_no,
    bp.id, bp.code, bp.name,
    ca_customer.account_no, ca_customer.account_name, ca_customer.id,
    op.outgoing_no, CAST(COALESCE(op.remarks, je.remarks, op.journal_remarks) AS NVARCHAR(MAX)),
    op.total_amount, op.id, je.id

        UNION ALL

        -- Journal Entry (JE)
        SELECT
            je.document_date AS DocumentDate,
            je.posting_date AS PostingDate,
            je.due_date AS DueDate,
            je.journal_no AS VoucherNumber,
            'Journal Entry' AS VoucherType,
            'JE' AS TransactionCode,
            'Journal Entry' AS TransactionName,
            bp.id AS PartnerId,
            bp.code AS PartnerCode,
            bp.name AS PartnerName,
            ca.account_no AS AccountCode,
            ca.account_name AS AccountName,
            ca.id AS AccountId,
            NULL AS OtherAccountId,
            CAST(je.journal_no AS NVARCHAR(50)) AS ReferenceNumber,
            CAST(je.remarks AS NVARCHAR(MAX)) AS Narration,
            SUM(ISNULL(jea.debit, 0)) AS DebitAmount,
            SUM(ISNULL(jea.credit, 0)) AS CreditAmount,
            SUM(ISNULL(jea.debit, 0) - ISNULL(jea.credit, 0)) AS NetAmount,
            SUM(ISNULL(jea.debit,0)) AS LineDebitAmount,
            SUM(ISNULL(jea.credit,0)) AS LineCreditAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineDebitAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineCreditAmount,
            NULL AS DocumentTotal,
            'journal_entry' AS SourceTable,
            je.id AS SourceDocumentId,
            je.id AS JournalEntryId,
            MIN(jea.id) AS AccountingEntryId,
            NULL AS ReconciliationStatus,
            je.document_date AS SortDate,
            je.posting_date AS SortPostingDate,
            je.journal_no AS SortVoucherNumber,
            je.id AS SortDocumentId
        FROM journal_entry je
        INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
        LEFT JOIN chart_accounts ca ON jea.gl_account_id = ca.id
        INNER JOIN businesspartners bp ON jea.gl_account_id = bp.id
        WHERE 
            je.origin = 'JE'
            AND jea.remarks IS NOT NULL
            AND (
                UPPER(CONVERT(NVARCHAR(MAX), jea.remarks)) LIKE '%CUSTOMER%' 
                OR UPPER(CONVERT(NVARCHAR(MAX), jea.remarks)) LIKE '%VENDOR%' 
                OR UPPER(CONVERT(NVARCHAR(MAX), jea.remarks)) LIKE '%SUPPLIER%'
            )
        GROUP BY
            je.document_date, je.posting_date, je.due_date, je.journal_no,
            ca.account_no, ca.account_name, ca.id,
            CAST(je.remarks AS NVARCHAR(MAX)), je.id,
            bp.id, bp.code, bp.name

        UNION ALL

        -- Contra Entry (CE)
        SELECT
            c.document_date AS DocumentDate,
            c.posting_date AS PostingDate,
            c.due_date AS DueDate,
            c.contra_no AS VoucherNumber,
            'Contra Entry' AS VoucherType,
            'CE' AS TransactionCode,
            'Contra Entry' AS TransactionName,
            NULL AS PartnerId,
            NULL AS PartnerCode,
            NULL AS PartnerName,
            ca.account_no AS AccountCode,
            ca.account_name AS AccountName,
            ca.id AS AccountId,
            NULL AS OtherAccountId,
            CAST(c.contra_no AS NVARCHAR(50)) AS ReferenceNumber,
            CAST(c.remarks AS NVARCHAR(MAX)) AS Narration,
            SUM(CASE WHEN cva.AccountId IS NOT NULL THEN ISNULL(cacc.debit,0)  ELSE 0 END) AS DebitAmount,
            SUM(CASE WHEN cva.AccountId IS NOT NULL THEN ISNULL(cacc.credit,0) ELSE 0 END) AS CreditAmount,
            SUM(CASE WHEN cva.AccountId IS NOT NULL THEN ISNULL(cacc.debit,0) - ISNULL(cacc.credit,0) ELSE 0 END) AS NetAmount,
            SUM(ISNULL(cacc.debit,0)) AS LineDebitAmount,
            SUM(ISNULL(cacc.credit,0)) AS LineCreditAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineDebitAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineCreditAmount,
            NULL AS DocumentTotal,
            'contra' AS SourceTable,
            c.id AS SourceDocumentId,
            c.id AS JournalEntryId,
            MIN(cacc.id) AS AccountingEntryId,
            NULL AS ReconciliationStatus,
            c.document_date AS SortDate,
            c.posting_date AS SortPostingDate,
            c.contra_no AS SortVoucherNumber,
            c.id AS SortDocumentId
        FROM contra c
        INNER JOIN contra_accounting cacc ON c.id = cacc.contra_id
        INNER JOIN chart_accounts ca ON cacc.gl_account_id = ca.id
        LEFT JOIN #CustomerVendorAccounts cva ON cacc.gl_account_id = cva.AccountId
        WHERE c.is_active = 1
        GROUP BY
            c.document_date, c.posting_date, c.due_date, c.contra_no,
            ca.account_no, ca.account_name, ca.id,
            CAST(c.remarks AS NVARCHAR(MAX)), c.id

        UNION ALL

        -- Business Partner Opening Balance (BOB)
        SELECT
            bo.document_date AS DocumentDate,
            bo.posting_date AS PostingDate,
            boi.due_date AS DueDate,
            je.journal_no AS VoucherNumber,
            'BP Opening Balance' AS VoucherType,
            'BOB' AS TransactionCode,
            'BP Opening Balance' AS TransactionName,
            boi.bp_id AS PartnerId,
            boi.bp_code AS PartnerCode,
            boi.bp_name AS PartnerName,
            bo.opening_balance_account_no AS AccountCode,
            bo.opening_balance_account_name AS AccountName,
            bo.opening_balance_account_id AS AccountId,
            NULL AS OtherAccountId,
            CAST(boi.invoice_no AS NVARCHAR(50)) AS ReferenceNumber,
            CAST(ISNULL(boi.remarks, bo.remarks) AS NVARCHAR(MAX)) AS Narration,
            CASE WHEN boi.opening_balance > 0 THEN boi.opening_balance ELSE 0 END AS DebitAmount,
            CASE WHEN boi.opening_balance < 0 THEN ABS(boi.opening_balance) ELSE 0 END AS CreditAmount,
            boi.opening_balance AS NetAmount,
            CASE WHEN boi.opening_balance > 0 THEN boi.opening_balance ELSE 0 END AS LineDebitAmount,
            CASE WHEN boi.opening_balance < 0 THEN ABS(boi.opening_balance) ELSE 0 END AS LineCreditAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineDebitAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineCreditAmount,
            boi.opening_balance AS DocumentTotal,
            'bp_opening' AS SourceTable,
            boi.id AS SourceDocumentId,
            bo.journal_id AS JournalEntryId,
            NULL AS AccountingEntryId,
            NULL AS ReconciliationStatus,
            bo.document_date AS SortDate,
            bo.posting_date AS SortPostingDate,
            je.journal_no AS SortVoucherNumber,
            boi.id AS SortDocumentId
        FROM bp_opening_items boi
        INNER JOIN bp_opening bo ON boi.bp_opening_id = bo.id
        LEFT JOIN journal_entry je ON bo.journal_id = je.id
        WHERE bo.is_active = 1
    ) AS nt_src;

    -- =====================================================================
    -- 4. Get BP Opening Balance ANCHOR (STRICTLY BEFORE FromDate)
    --    FIX: changed <= to <  so the anchor never sits ON the FromDate
    --    itself. Otherwise, when FromDate advances onto the anchor's own
    --    date, the anchor keeps being re-selected and the balance appears
    --    "frozen" instead of moving forward with new transactions.
    -- =====================================================================

    IF @ViewMode = 'Partner'
	BEGIN
		WITH BPOpeningBalances AS (
        SELECT
            bod.bp_id AS PartnerId,
            bod.opening_balance AS OpeningBalance,
            CASE @DateType
                WHEN 'Document Date' THEN bo.document_date
                WHEN 'Posting Date' THEN bo.posting_date
                WHEN 'Due Date' THEN bod.due_date
                ELSE bo.document_date
            END AS AnchorDate,
            ROW_NUMBER() OVER (
                PARTITION BY bod.bp_id
                ORDER BY
                    CASE @DateType
                        WHEN 'Document Date' THEN bo.document_date
                        WHEN 'Posting Date' THEN bo.posting_date
                        WHEN 'Due Date' THEN bod.due_date
                        ELSE bo.document_date
                    END DESC
            ) AS rn
        FROM bp_opening_items bod
        INNER JOIN bp_opening bo ON bod.bp_opening_id = bo.id
        WHERE bo.is_active = 1
            AND (
                (@DateType = 'Document Date' AND bo.document_date < @FromDate)
                OR (@DateType = 'Posting Date' AND bo.posting_date < @FromDate)
                OR (@DateType = 'Due Date' AND bod.due_date < @FromDate)
            )
    ),


     -- =====================================================================
    -- 5. Most recent BP Opening Balance (anchor) per partner
    -- =====================================================================

    LatestBPOpeningBalances AS (
        SELECT PartnerId, OpeningBalance, AnchorDate
        FROM BPOpeningBalances
        WHERE rn = 1
    ),

   -- =====================================================================
    -- 6. Unified per-partner ledger: anchor opening balance + every
    --    qualifying transaction, so we can compute ONE continuous running
    --    balance instead of an anchor+gap split (which was silently
    --    resolving to 0 and freezing the opening balance).
    -- =====================================================================

    UnifiedPartnerLedger AS (
        -- the BP Opening anchor itself, as a synthetic "day zero" entry
        SELECT
            lob.PartnerId,
            lob.AnchorDate AS EventDate,
            lob.OpeningBalance AS NetAmount,
            0 AS SortPriority          -- anchor sorts before same-day txns
        FROM LatestBPOpeningBalances lob

        UNION ALL

        -- every transaction that would ever affect this partner's balance,
        -- same filters as FilteredTransactions, but with NO date-range cap
        SELECT
            nt.PartnerId,
            CASE @DateType
                WHEN 'Document Date' THEN nt.DocumentDate
                WHEN 'Posting Date'  THEN nt.PostingDate
                WHEN 'Due Date'      THEN nt.DueDate
                ELSE nt.DocumentDate
            END AS EventDate,
            nt.NetAmount,
            1 AS SortPriority
        FROM #NormalizedTransactions nt
        WHERE nt.PartnerId IS NOT NULL
            AND nt.SourceTable <> 'bp_opening'
            AND (@BusinessPartnerCode IS NULL OR nt.PartnerCode = @BusinessPartnerCode)
            AND (@BusinessPartnerName IS NULL OR nt.PartnerName LIKE '%' + @BusinessPartnerName + '%')
            AND (NOT EXISTS (SELECT 1 FROM @PartnerIds) OR nt.PartnerId IN (SELECT Id FROM @PartnerIds))
            AND (@AccountCode IS NULL OR EXISTS (SELECT 1 FROM @AccountIds) OR nt.AccountCode = @AccountCode)
            AND (@AccountName IS NULL OR EXISTS (SELECT 1 FROM @AccountIds) OR nt.AccountName LIKE '%' + @AccountName + '%')
            AND (NOT EXISTS (SELECT 1 FROM @AccountIds) OR nt.AccountId IN (SELECT Id FROM @AccountIds) OR nt.OtherAccountId IN (SELECT Id FROM @AccountIds))
            AND (@TransactionCode IS NULL OR nt.TransactionCode = @TransactionCode)
            AND (@TransactionName IS NULL OR nt.TransactionName LIKE '%' + @TransactionName + '%')
            AND (NOT EXISTS (SELECT 1 FROM @TransactionCodeList) OR nt.TransactionCode IN (SELECT Code FROM @TransactionCodeList))
            AND (@VoucherType IS NULL OR nt.VoucherType = @VoucherType)
    ),

    -- Collapse same partner+date+priority rows into ONE row first, so the
    -- running-sum window function never has to break a tie between rows
    -- that share an EventDate (e.g. an invoice's multiple GL lines, where
    -- only one line carries the real NetAmount and the rest are 0). Ties
    -- there previously let the engine pick a row with a partial running
    -- total, freezing the opening balance.
    UnifiedPartnerLedgerAgg AS (
        SELECT PartnerId, EventDate, SortPriority, SUM(NetAmount) AS NetAmount
        FROM UnifiedPartnerLedger
        GROUP BY PartnerId, EventDate, SortPriority
    ),

    -- running total across the WHOLE history per partner (anchor included)
    UnifiedRunningBalance AS (
        SELECT
            PartnerId,
            EventDate,
            SortPriority,
            SUM(NetAmount) OVER (
                PARTITION BY PartnerId
                ORDER BY EventDate, SortPriority
                ROWS UNBOUNDED PRECEDING
            ) AS RunningTotal
        FROM UnifiedPartnerLedgerAgg
    ),

    -- =====================================================================
    -- 7. Opening Balance = running total of the LAST event strictly
    --    before @FromDate. This is literally "yesterday's closing balance",
    --    which is what advances correctly as FromDate moves forward.
    -- =====================================================================

    OpeningBalances AS (
        SELECT PartnerId, RunningTotal AS OpeningBalance
        FROM (
            SELECT
                PartnerId,
                RunningTotal,
                ROW_NUMBER() OVER (PARTITION BY PartnerId ORDER BY EventDate DESC, SortPriority DESC) AS rn
            FROM UnifiedRunningBalance
            WHERE EventDate < @FromDate
        ) x
        WHERE rn = 1
    ),

    -- =====================================================================
    -- 8. Filter Transactions (for the date range)
    -- =====================================================================

    FilteredTransactions AS (
    SELECT *
    FROM #NormalizedTransactions
    WHERE 1 = 1
            AND (DebitAmount <> 0 OR CreditAmount <> 0 OR ReconciliationStatus IS NOT NULL)
            AND PartnerId IS NOT NULL
            AND (
                (@DateType = 'Document Date' AND DocumentDate BETWEEN @FromDate AND @ToDate)
                OR (@DateType = 'Posting Date' AND PostingDate BETWEEN @FromDate AND @ToDate)
                OR (@DateType = 'Due Date' AND DueDate BETWEEN @FromDate AND @ToDate)
            )
            AND (@BusinessPartnerCode IS NULL OR PartnerCode = @BusinessPartnerCode)
            AND (@BusinessPartnerName IS NULL OR EXISTS (SELECT 1 FROM @PartnerIds) OR PartnerName LIKE '%' + @BusinessPartnerName + '%')
            AND (NOT EXISTS (SELECT 1 FROM @PartnerIds) OR PartnerId IN (SELECT Id FROM @PartnerIds))
            AND (@AccountCode IS NULL OR EXISTS (SELECT 1 FROM @AccountIds) OR AccountCode = @AccountCode)
            AND (@AccountName IS NULL OR EXISTS (SELECT 1 FROM @AccountIds) OR AccountName LIKE '%' + @AccountName + '%')
            AND (NOT EXISTS (SELECT 1 FROM @AccountIds) OR AccountId IN (SELECT Id FROM @AccountIds) OR OtherAccountId IN (SELECT Id FROM @AccountIds))
            AND (@TransactionCode IS NULL OR TransactionCode = @TransactionCode)
            AND (@TransactionName IS NULL OR TransactionName LIKE '%' + @TransactionName + '%')
            AND (
                NOT EXISTS (SELECT 1 FROM @TransactionCodeList) 
                OR TransactionCode IN (SELECT Code FROM @TransactionCodeList)
            )
            AND (@VoucherType IS NULL OR VoucherType = @VoucherType)
    ),

    -- =====================================================================
    -- 9. Add Opening Balance to Transactions
    -- =====================================================================

    TransactionsWithOpeningBalance AS (
        SELECT 
            ft.*,
            ISNULL(ob.OpeningBalance, 0) AS OpeningBalance
        FROM FilteredTransactions ft
        LEFT JOIN OpeningBalances ob ON ft.PartnerId = ob.PartnerId
    ),

    -- =====================================================================
    -- 10. Calculate Running Balance
    -- =====================================================================

    TransactionsWithRunningBalance AS (
        SELECT
            *,
            OpeningBalance +
            SUM(ISNULL(NetAmount, 0))
            OVER (
                PARTITION BY PartnerId
                ORDER BY
                    SortDate,
                    SortPostingDate,
                    SortVoucherNumber,
                    SortDocumentId
                ROWS UNBOUNDED PRECEDING
            ) AS RunningBalance
        FROM TransactionsWithOpeningBalance
    )

    -- =====================================================================
    -- 11. Final Output
    -- =====================================================================

    SELECT
        DocumentDate,
        PostingDate,
        DueDate,
        VoucherNumber,
        VoucherType,
        TransactionCode,
        TransactionName,
        PartnerId,
        PartnerCode,
        PartnerName,
        AccountCode,
        AccountName,
        ReferenceNumber,
        Narration,
        ISNULL(DebitAmount, 0) AS DebitAmount,
        ISNULL(CreditAmount, 0) AS CreditAmount,
        ISNULL(NetAmount, 0) AS NetAmount,
        DocumentTotal,
        ISNULL(OpeningBalance, 0) AS OpeningBalance,
        ISNULL(RunningBalance, 0) AS RunningBalance,
        SourceTable,
        SourceDocumentId,
        JournalEntryId,
        AccountingEntryId,
        ReconciliationStatus
    FROM TransactionsWithRunningBalance
    ORDER BY
        SortDate,
        SortPostingDate,
        SortVoucherNumber,
        SortDocumentId;
END  -- end IF @ViewMode = 'Partner'
ELSE
BEGIN
    ;WITH AccountLines AS (
        -- Every GL line posted directly to a selected account — the same
        -- source the working "G/L Account Ledger" popup uses (151 records).
        -- No PartnerId/AR-leg assumption anywhere in this branch.
        SELECT
            jea.gl_account_id AS AccountId,
            ca.account_no AS AccountCode,
            ca.account_name AS AccountName,
            COALESCE(oa.OffsetAccountCode, bpoa.BpOffsetCode) AS OffsetAccountCode,
            COALESCE(oa.OffsetAccountName, bpoa.BpOffsetName) AS OffsetAccountName,
                        COALESCE(
                CASE WHEN je.origin = 'OP' THEN op_al.document_date END,
                CASE WHEN je.origin = 'IP' THEN ip_al.document_date END,
                je.document_date
            ) AS DocumentDate,
            je.posting_date AS PostingDate,
            je.due_date AS DueDate,
            je.journal_no AS VoucherNumber,
            je.origin AS TransactionCode,
            CASE je.origin
                WHEN 'SI' THEN 'Sales Invoice'
                WHEN 'SAP' THEN 'Sales Advance Payment'
                WHEN 'SCM' THEN 'Sales Credit Memo'
                WHEN 'PI' THEN 'Purchase Invoice'
                WHEN 'PCM' THEN 'Purchase Credit Memo'
                WHEN 'IP' THEN 'Incoming Payment'
                WHEN 'OP' THEN 'Outgoing Payment'
                WHEN 'JE' THEN 'Journal Entry'
                ELSE je.origin
            END AS TransactionName,
            CASE je.origin WHEN 'SI' THEN 'Sales Invoice' WHEN 'SAP' THEN 'Sales Advance Payment'
                 WHEN 'SCM' THEN 'Sales Credit Memo' WHEN 'PI' THEN 'Purchase Invoice'
                 WHEN 'PCM' THEN 'Purchase Credit Memo' WHEN 'IP' THEN 'Incoming Payment'
                 WHEN 'OP' THEN 'Outgoing Payment' WHEN 'JE' THEN 'Journal Entry'
                 ELSE je.origin END AS VoucherType,
            bpoa.BpCode AS PartnerCode,
            bpoa.BpName AS PartnerName,
            CAST(je.origin_no AS NVARCHAR(50)) AS ReferenceNumber,
            CASE je.origin
                WHEN 'OP' THEN CAST(op_al.outgoing_no AS NVARCHAR(50))
                WHEN 'IP' THEN CAST(ip_al.incoming_no AS NVARCHAR(50))
                ELSE CAST(je.origin_no AS NVARCHAR(50))
            END AS DisplayDocNo,
            COALESCE(
                CASE WHEN je.origin = 'OP' THEN op_al.remarks END,
                CASE WHEN je.origin = 'IP' THEN ip_al.remarks END,
                je.remarks
            ) AS Narration,
            ISNULL(jea.debit,0) AS DebitAmount,
            ISNULL(jea.credit,0) AS CreditAmount,
            ISNULL(jea.debit,0) - ISNULL(jea.credit,0) AS NetAmount,
            'journal_entry' AS SourceTable,
            je.id AS SourceDocumentId,
            je.id AS JournalEntryId,
                        COALESCE(
                CASE WHEN je.origin = 'OP' THEN op_al.document_date END,
                CASE WHEN je.origin = 'IP' THEN ip_al.document_date END,
                je.document_date
            ) AS SortDate,
            je.posting_date AS SortPostingDate,
            je.journal_no AS SortVoucherNumber,
            jea.id AS SortDocumentId
        FROM journal_entry je
        INNER JOIN journal_entry_accounting jea ON jea.journal_id = je.id
        LEFT JOIN chart_accounts ca ON ca.id = jea.gl_account_id
        LEFT JOIN outgoing_payments op_al ON je.origin = 'OP' AND je.origin_no = op_al.id
        LEFT JOIN incoming_payments ip_al ON je.origin = 'IP' AND je.origin_no = ip_al.id
        OUTER APPLY (
            SELECT TOP 1
                ca2.account_no   AS OffsetAccountCode,
                ca2.account_name AS OffsetAccountName
            FROM journal_entry_accounting jea2
            LEFT JOIN chart_accounts ca2 ON ca2.id = jea2.gl_account_id
            WHERE jea2.journal_id = je.id
              AND jea2.gl_account_id <> jea.gl_account_id
            ORDER BY jea2.id
        ) oa
        OUTER APPLY (
            -- Fallback: IP/OP counter-party has no second GL line in
            -- journal_entry_accounting; the "offset" is the business
            -- partner's AR/AP control account instead. Also carries the
            -- BP code/name through, so Account-mode rows can show which
            -- partner the payment belongs to (same data Partner mode
            -- already exposes for these transactions).
            SELECT TOP 1 ca_bp.account_no AS BpOffsetCode, ca_bp.account_name AS BpOffsetName,
                   bp_bp.code AS BpCode, bp_bp.name AS BpName
            FROM incoming_payments ip_bp
            INNER JOIN businesspartners bp_bp ON bp_bp.id = ip_bp.vendor_id
            LEFT JOIN chart_accounts ca_bp ON ca_bp.id = bp_bp.accounts_receivable_id
            WHERE je.origin = 'IP' AND je.origin_no = ip_bp.id

            UNION ALL

            SELECT TOP 1 ca_bp2.account_no, ca_bp2.account_name,
                   bp_bp2.code, bp_bp2.name
            FROM outgoing_payments op_bp
            INNER JOIN businesspartners bp_bp2 ON bp_bp2.id = op_bp.vendor_id
            LEFT JOIN chart_accounts ca_bp2 ON ca_bp2.id = bp_bp2.accounts_receivable_id
            WHERE je.origin = 'OP' AND je.origin_no = op_bp.id
        ) bpoa
        WHERE je.is_active = 1
          AND jea.gl_account_id IN (SELECT Id FROM @AccountIds)

        UNION ALL

        -- Contra Entries (bank/cash transfers) — excluded entirely from
        -- Partner mode by design, but a legitimate leg of an account ledger.
        SELECT
            cacc.gl_account_id AS AccountId,
            ca.account_no AS AccountCode,
            ca.account_name AS AccountName,
            oa2.OffsetAccountCode AS OffsetAccountCode,
            oa2.OffsetAccountName AS OffsetAccountName,
            c.document_date AS DocumentDate,
            c.posting_date AS PostingDate,
            c.due_date AS DueDate,
            c.contra_no AS VoucherNumber,
            'CE' AS TransactionCode,
            'Contra Entry' AS TransactionName,
            'Contra Entry' AS VoucherType,
            NULL AS PartnerCode,
            NULL AS PartnerName,
            CAST(c.contra_no AS NVARCHAR(50)) AS ReferenceNumber,
            CAST(c.contra_no AS NVARCHAR(50)) AS DisplayDocNo,
            c.remarks AS Narration,
            ISNULL(cacc.debit,0) AS DebitAmount,
            ISNULL(cacc.credit,0) AS CreditAmount,
            ISNULL(cacc.debit,0) - ISNULL(cacc.credit,0) AS NetAmount,
            'contra' AS SourceTable,
            c.id AS SourceDocumentId,
            c.id AS JournalEntryId,
            c.document_date AS SortDate,
            c.posting_date AS SortPostingDate,
            c.contra_no AS SortVoucherNumber,
            cacc.id AS SortDocumentId
        FROM contra c
        INNER JOIN contra_accounting cacc ON cacc.contra_id = c.id
        LEFT JOIN chart_accounts ca ON ca.id = cacc.gl_account_id
        OUTER APPLY (
            SELECT TOP 1
                ca3.account_no   AS OffsetAccountCode,
                ca3.account_name AS OffsetAccountName
            FROM contra_accounting cacc2
            LEFT JOIN chart_accounts ca3 ON ca3.id = cacc2.gl_account_id
            WHERE cacc2.contra_id = c.id
              AND cacc2.gl_account_id <> cacc.gl_account_id
            ORDER BY cacc2.id
        ) oa2
        WHERE c.is_active = 1
          AND cacc.gl_account_id IN (SELECT Id FROM @AccountIds)
    ),
    AccountLedgerFiltered AS (
        SELECT * FROM AccountLines al
        WHERE
            (
                (@DateType = 'Document Date' AND al.DocumentDate BETWEEN @FromDate AND @ToDate)
                OR (@DateType = 'Posting Date' AND al.PostingDate BETWEEN @FromDate AND @ToDate)
                OR (@DateType = 'Due Date' AND al.DueDate BETWEEN @FromDate AND @ToDate)
            )
            AND (@TransactionCode IS NULL OR al.TransactionCode = @TransactionCode)
            AND (@TransactionName IS NULL OR al.TransactionName LIKE '%' + @TransactionName + '%')
            AND (NOT EXISTS (SELECT 1 FROM @TransactionCodeList) OR al.TransactionCode IN (SELECT Code FROM @TransactionCodeList))
            AND (@VoucherType IS NULL OR al.VoucherType = @VoucherType)
    ),
    AccountRunningBalance AS (
        SELECT *,
            SUM(NetAmount) OVER (
                PARTITION BY AccountId
                ORDER BY SortDate, SortPostingDate, SortVoucherNumber, SortDocumentId
                ROWS UNBOUNDED PRECEDING
            ) AS RunningBalance
        FROM AccountLedgerFiltered
    )
    SELECT
        DocumentDate, PostingDate, DueDate, VoucherNumber, VoucherType,
        TransactionCode, TransactionName, PartnerCode, PartnerName,
        AccountId, AccountCode, AccountName,
        OffsetAccountCode, OffsetAccountName,
        ReferenceNumber, DisplayDocNo, Narration,
        ISNULL(DebitAmount,0) AS DebitAmount,
        ISNULL(CreditAmount,0) AS CreditAmount,
        ISNULL(NetAmount,0) AS NetAmount,
        CAST(0 AS DECIMAL(18,3)) AS OpeningBalance,
        ISNULL(RunningBalance,0) AS RunningBalance,
        SourceTable, SourceDocumentId, JournalEntryId
    FROM AccountRunningBalance
    ORDER BY SortDate, SortPostingDate, SortVoucherNumber, SortDocumentId;
END  -- end IF @ViewMode = 'Account'
-- Clean up temp tables
DROP TABLE #CustomerVendorAccounts;
DROP TABLE #NormalizedTransactions;

END;
------------------------------------------------------------------------------------
USE [efs_live_db]
GO
/****** Object:  StoredProcedure [dbo].[sp_GetGeneralLedgerReport]    Script Date: 09-Oct-26 11:58:20 AM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
ALTER PROCEDURE [dbo].[sp_GetGeneralLedgerReport]
    -- Filter Parameters
    @FromDate DATE = NULL,
    @ToDate DATE = NULL,
    @DateType VARCHAR(20) = 'Document Date',
    @BusinessPartnerCode VARCHAR(50) = NULL,
    @BusinessPartnerName VARCHAR(255) = NULL,
    @SelectedPartners NVARCHAR(MAX) = NULL,
    @AccountCode VARCHAR(50) = NULL,
    @AccountName VARCHAR(255) = NULL,
    @SelectedAccounts NVARCHAR(MAX) = NULL,
    @TransactionCode VARCHAR(50) = NULL,
    @TransactionName VARCHAR(255) = NULL,
    @TransactionCodes NVARCHAR(MAX) = NULL,
    @VoucherType VARCHAR(50) = NULL,
    @ReconciliationStatus VARCHAR(20) = 'All',
    @SelectionCriteria VARCHAR(50) = NULL,
    @ViewMode VARCHAR(10) = 'Partner'   -- 'Partner' (default, unchanged) or 'Account'
AS
BEGIN
    SET NOCOUNT ON;

    -- =====================================================================
    -- 1. Parse Input Parameters
    -- =====================================================================

    DECLARE @PartnerIds TABLE (Id INT);
    IF @SelectedPartners IS NOT NULL AND @SelectedPartners <> '' AND @SelectedPartners <> 'null'
    BEGIN
        INSERT INTO @PartnerIds (Id)
        SELECT TRY_CONVERT(INT, LTRIM(RTRIM(value)))
        FROM STRING_SPLIT(@SelectedPartners, ',')
        WHERE TRY_CONVERT(INT, LTRIM(RTRIM(value))) IS NOT NULL;
    END;

    DECLARE @AccountIds TABLE (Id INT);
    IF @SelectedAccounts IS NOT NULL AND @SelectedAccounts <> '' AND @SelectedAccounts <> 'null'
    BEGIN
        INSERT INTO @AccountIds (Id)
        SELECT TRY_CONVERT(INT, LTRIM(RTRIM(value)))
        FROM STRING_SPLIT(@SelectedAccounts, ',')
        WHERE TRY_CONVERT(INT, LTRIM(RTRIM(value))) IS NOT NULL;
    END;

    DECLARE @TransactionCodeList TABLE (Code VARCHAR(50));
    IF @TransactionCodes IS NOT NULL AND @TransactionCodes <> '' AND @TransactionCodes <> 'null'
    BEGIN
        INSERT INTO @TransactionCodeList (Code)
        SELECT LTRIM(RTRIM(value))
        FROM STRING_SPLIT(@TransactionCodes, ',')
        WHERE LTRIM(RTRIM(value)) <> '';
    END;

    -- Clean up filters - ensure they're NULL if empty/placeholder
    IF @AccountCode = '' OR @AccountCode = 'null' SET @AccountCode = NULL;
    IF @AccountName = '' OR @AccountName = 'null' SET @AccountName = NULL;
    IF @BusinessPartnerCode = '' OR @BusinessPartnerCode = 'null' SET @BusinessPartnerCode = NULL;
    IF @BusinessPartnerName = '' OR @BusinessPartnerName = 'null' SET @BusinessPartnerName = NULL;
    IF @TransactionCode = '' OR @TransactionCode = 'null' SET @TransactionCode = NULL;
    IF @TransactionName = '' OR @TransactionName = 'null' SET @TransactionName = NULL;
    IF @VoucherType = '' OR @VoucherType = 'null' SET @VoucherType = NULL;

    -- =====================================================================
    -- 2. Get Customer/Vendor Account IDs (Accounts Receivable/Payable)
    -- =====================================================================

    SELECT id AS AccountId
    INTO #CustomerVendorAccounts
    FROM chart_accounts
    WHERE account_no LIKE '11%'
       OR account_no LIKE '12%'
       OR account_no LIKE '21%'
       OR account_no LIKE '22%'
       OR account_name LIKE '%receivable%'
       OR account_name LIKE '%payable%'
       OR account_name LIKE '%customer%'
       OR account_name LIKE '%vendor%'
       OR account_name LIKE '%debtor%'
       OR account_name LIKE '%creditor%';

    -- =====================================================================
    -- 3. CTE: Normalized Transactions
    -- =====================================================================

    SELECT * INTO #NormalizedTransactions FROM (
        -- Sales Invoice (SI)
        SELECT
            je.document_date AS DocumentDate,
            je.posting_date AS PostingDate,
            je.due_date AS DueDate,
            je.journal_no AS VoucherNumber,
            'Sales Invoice' AS VoucherType,
            'SI' AS TransactionCode,
            'Sales Invoice' AS TransactionName,
            bp.id AS PartnerId,
            bp.code AS PartnerCode,
            bp.name AS PartnerName,
            ca.account_no AS AccountCode,
            ca.account_name AS AccountName,
            ca.id AS AccountId,
            NULL AS OtherAccountId,
            CAST(si.invoice_no AS NVARCHAR(50)) AS ReferenceNumber,
            CAST(je.remarks AS NVARCHAR(MAX)) AS Narration,
            SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0)  ELSE 0 END) AS DebitAmount,
SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.credit,0) ELSE 0 END) AS CreditAmount,
SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0) - ISNULL(jea.credit,0) ELSE 0 END) AS NetAmount,
            SUM(ISNULL(jea.debit,0)) AS LineDebitAmount,
            SUM(ISNULL(jea.credit,0)) AS LineCreditAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineDebitAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineCreditAmount,
            si.total AS DocumentTotal,
            'sales_invoice' AS SourceTable,
            si.id AS SourceDocumentId,
            je.id AS JournalEntryId,
            MIN(jea.id) AS AccountingEntryId,
            NULL AS ReconciliationStatus,
            je.document_date AS SortDate,
            je.posting_date AS SortPostingDate,
            je.journal_no AS SortVoucherNumber,
            si.id AS SortDocumentId
        FROM sales_invoice si
        INNER JOIN journal_entry je ON si.journal_id = je.id
        INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
        LEFT JOIN chart_accounts ca ON jea.gl_account_id = ca.id
        INNER JOIN businesspartners bp ON si.customer_id = bp.id
        LEFT JOIN #CustomerVendorAccounts cva ON jea.gl_account_id = cva.AccountId
        WHERE je.is_active = 1
        GROUP BY
            je.document_date, je.posting_date, je.due_date, je.journal_no,
            bp.id, bp.code, bp.name, ca.account_no, ca.account_name, ca.id,
            si.invoice_no, CAST(je.remarks AS NVARCHAR(MAX)),
            si.total, si.id, je.id

        UNION ALL

        -- Sales Advance Payment (SAP) - Fixed to prevent double counting while keeping account
SELECT
    je.document_date AS DocumentDate,
    je.posting_date AS PostingDate,
    je.due_date AS DueDate,
    je.journal_no AS VoucherNumber,
    'Sales Advance Payment' AS VoucherType,
    'SAP' AS TransactionCode,
    'Sales Advance Payment' AS TransactionName,
    bp.id AS PartnerId,
    bp.code AS PartnerCode,
    bp.name AS PartnerName,
    -- Keep the account from customer
    ISNULL(ca_customer.account_no, '') AS AccountCode,
    ISNULL(ca_customer.account_name, '') AS AccountName,
    ISNULL(ca_customer.id, 0) AS AccountId,
    NULL AS OtherAccountId,
    CAST(sap.invoice_no AS NVARCHAR(50)) AS ReferenceNumber,
    CAST(COALESCE(MAX(CAST(je.remarks AS NVARCHAR(MAX))), 'Sales Advance Payment') AS NVARCHAR(MAX)) AS Narration,
    -- Use sap.total directly, not sum of bas_amount
    sap.total AS DebitAmount,
    0 AS CreditAmount,
    sap.total AS NetAmount,
    sap.total AS LineDebitAmount,
    CAST(0 AS DECIMAL(18,3)) AS LineCreditAmount,
    CAST(0 AS DECIMAL(18,3)) AS OtherLineDebitAmount,
    CAST(0 AS DECIMAL(18,3)) AS OtherLineCreditAmount,
    sap.total AS DocumentTotal,
    'sales_adv_pay' AS SourceTable,
    sap.id AS SourceDocumentId,
    je.id AS JournalEntryId,
    NULL AS AccountingEntryId,
    NULL AS ReconciliationStatus,
    je.document_date AS SortDate,
    je.posting_date AS SortPostingDate,
    je.journal_no AS SortVoucherNumber,
    sap.id AS SortDocumentId
FROM sales_adv_pay sap
INNER JOIN journal_entry je ON sap.journal_id = je.id
INNER JOIN businesspartners bp ON sap.customer_id = bp.id
LEFT JOIN chart_accounts ca_customer ON ca_customer.id = bp.accounts_receivable_id
WHERE je.is_active = 1
    AND sap.is_active = 1
    AND sap.total > 0
GROUP BY
    je.document_date, 
    je.posting_date, 
    je.due_date, 
    je.journal_no,
    bp.id, 
    bp.code, 
    bp.name, 
    sap.invoice_no, 
    sap.total, 
    sap.id, 
    je.id,
    ca_customer.account_no,
    ca_customer.account_name,
    ca_customer.id

	UNION ALL

        -- Sales Credit Memo (SCM) - Fixed with proper Account ID
SELECT
    je.document_date AS DocumentDate,
    je.posting_date AS PostingDate,
    je.due_date AS DueDate,
    je.journal_no AS VoucherNumber,
    'Sales Credit Memo' AS VoucherType,
    'SCM' AS TransactionCode,
    'Sales Credit Memo' AS TransactionName,
    bp.id AS PartnerId,
    bp.code AS PartnerCode,
    bp.name AS PartnerName,
    -- Get the account from the customer account
    ISNULL(ca_customer.account_no, '') AS AccountCode,
    ISNULL(ca_customer.account_name, '') AS AccountName,
    ISNULL(ca_customer.id, 0) AS AccountId,
    NULL AS OtherAccountId,
    CAST(scm.credit_no AS NVARCHAR(50)) AS ReferenceNumber,
    CAST(je.remarks AS NVARCHAR(MAX)) AS Narration,
    SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0) ELSE 0 END) AS DebitAmount,
SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.credit,0) ELSE 0 END) AS CreditAmount,
SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0) - ISNULL(jea.credit,0) ELSE 0 END) AS NetAmount,
    SUM(ISNULL(jea.debit,0)) AS LineDebitAmount,
    SUM(ISNULL(jea.credit,0)) AS LineCreditAmount,
    CAST(0 AS DECIMAL(18,3)) AS OtherLineDebitAmount,
    CAST(0 AS DECIMAL(18,3)) AS OtherLineCreditAmount,
    scm.total AS DocumentTotal,
    'sales_creditmemo' AS SourceTable,
    scm.id AS SourceDocumentId,
    je.id AS JournalEntryId,
    MIN(jea.id) AS AccountingEntryId,
    NULL AS ReconciliationStatus,
    je.document_date AS SortDate,
    je.posting_date AS SortPostingDate,
    je.journal_no AS SortVoucherNumber,
    scm.id AS SortDocumentId
FROM sales_creditmemo scm
INNER JOIN journal_entry je ON scm.journal_id = je.id
INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
LEFT JOIN chart_accounts ca ON jea.gl_account_id = ca.id
INNER JOIN businesspartners bp ON scm.customer_id = bp.id
LEFT JOIN chart_accounts ca_customer ON ca_customer.id = bp.accounts_receivable_id
LEFT JOIN #CustomerVendorAccounts cva ON jea.gl_account_id = cva.AccountId
WHERE je.is_active = 1
GROUP BY
    je.document_date, je.posting_date, je.due_date, je.journal_no,
    bp.id, bp.code, bp.name, 
    ca_customer.account_no, ca_customer.account_name, ca_customer.id,
    scm.credit_no, CAST(je.remarks AS NVARCHAR(MAX)),
    scm.total, scm.id, je.id

        UNION ALL

        -- Purchase Invoice (PI)
        SELECT
            je.document_date AS DocumentDate,
            je.posting_date AS PostingDate,
            je.due_date AS DueDate,
            je.journal_no AS VoucherNumber,
            'Purchase Invoice' AS VoucherType,
            'PI' AS TransactionCode,
            'Purchase Invoice' AS TransactionName,
            bp.id AS PartnerId,
            bp.code AS PartnerCode,
            bp.name AS PartnerName,
            ca.account_no AS AccountCode,
            ca.account_name AS AccountName,
            ca.id AS AccountId,
            NULL AS OtherAccountId,
            CAST(pi.invoice_no AS NVARCHAR(50)) AS ReferenceNumber,
            CAST(je.remarks AS NVARCHAR(MAX)) AS Narration,
            SUM(CASE WHEN cva.AccountId IS NOT NULL OR ca.id IS NULL THEN ISNULL(jea.debit,0)  ELSE 0 END) AS DebitAmount,
SUM(CASE WHEN cva.AccountId IS NOT NULL OR ca.id IS NULL THEN ISNULL(jea.credit,0) ELSE 0 END) AS CreditAmount,
SUM(CASE WHEN cva.AccountId IS NOT NULL OR ca.id IS NULL THEN ISNULL(jea.debit,0) - ISNULL(jea.credit,0) ELSE 0 END) AS NetAmount,
            SUM(ISNULL(jea.debit,0)) AS LineDebitAmount,
            SUM(ISNULL(jea.credit,0)) AS LineCreditAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineDebitAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineCreditAmount,
            pi.total AS DocumentTotal,
            'purchase_invoice' AS SourceTable,
            pi.id AS SourceDocumentId,
            je.id AS JournalEntryId,
            MIN(jea.id) AS AccountingEntryId,
            NULL AS ReconciliationStatus,
            je.document_date AS SortDate,
            je.posting_date AS SortPostingDate,
            je.journal_no AS SortVoucherNumber,
            pi.id AS SortDocumentId
        FROM purchase_invoice pi
        INNER JOIN journal_entry je ON pi.journal_id = je.id
        INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
        LEFT JOIN chart_accounts ca ON jea.gl_account_id = ca.id
        INNER JOIN businesspartners bp ON pi.vendor_id = bp.id
        LEFT JOIN #CustomerVendorAccounts cva ON jea.gl_account_id = cva.AccountId
        WHERE je.is_active = 1
        GROUP BY
            je.document_date, je.posting_date, je.due_date, je.journal_no,
            bp.id, bp.code, bp.name, ca.account_no, ca.account_name, ca.id,
            pi.invoice_no, CAST(je.remarks AS NVARCHAR(MAX)),
            pi.total, pi.id, je.id

        UNION ALL

        -- Purchase Credit Memo (PCM)
        SELECT
            je.document_date AS DocumentDate,
            je.posting_date AS PostingDate,
            je.due_date AS DueDate,
            je.journal_no AS VoucherNumber,
            'Purchase Credit Memo' AS VoucherType,
            'PCM' AS TransactionCode,
            'Purchase Credit Memo' AS TransactionName,
            bp.id AS PartnerId,
            bp.code AS PartnerCode,
            bp.name AS PartnerName,
            ca.account_no AS AccountCode,
            ca.account_name AS AccountName,
            ca.id AS AccountId,
            NULL AS OtherAccountId,
            CAST(pcm.credit_no AS NVARCHAR(50)) AS ReferenceNumber,
            CAST(je.remarks AS NVARCHAR(MAX)) AS Narration,
           SUM(CASE WHEN cva.AccountId IS NOT NULL OR ca.id IS NULL THEN ISNULL(jea.debit,0)  ELSE 0 END) AS DebitAmount,
SUM(CASE WHEN cva.AccountId IS NOT NULL OR ca.id IS NULL THEN ISNULL(jea.credit,0) ELSE 0 END) AS CreditAmount,
SUM(CASE WHEN cva.AccountId IS NOT NULL OR ca.id IS NULL THEN ISNULL(jea.debit,0) - ISNULL(jea.credit,0) ELSE 0 END) AS NetAmount,
            SUM(ISNULL(jea.debit,0)) AS LineDebitAmount,
            SUM(ISNULL(jea.credit,0)) AS LineCreditAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineDebitAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineCreditAmount,
            pcm.total AS DocumentTotal,
            'purchase_creditmemo' AS SourceTable,
            pcm.id AS SourceDocumentId,
            je.id AS JournalEntryId,
            MIN(jea.id) AS AccountingEntryId,
            NULL AS ReconciliationStatus,
            je.document_date AS SortDate,
            je.posting_date AS SortPostingDate,
            je.journal_no AS SortVoucherNumber,
            pcm.id AS SortDocumentId
        FROM purchase_creditmemo pcm
        INNER JOIN journal_entry je ON pcm.journal_id = je.id
        INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
        LEFT JOIN chart_accounts ca ON jea.gl_account_id = ca.id
        INNER JOIN businesspartners bp ON pcm.vendor_id = bp.id
        LEFT JOIN #CustomerVendorAccounts cva ON jea.gl_account_id = cva.AccountId
        WHERE je.is_active = 1
        GROUP BY
            je.document_date, je.posting_date, je.due_date, je.journal_no,
            bp.id, bp.code, bp.name, ca.account_no, ca.account_name, ca.id,
            pcm.credit_no, CAST(je.remarks AS NVARCHAR(MAX)),
            pcm.total, pcm.id, je.id

        UNION ALL

        -- Incoming Payments (IP) - Fixed with proper Account ID
SELECT
    je.document_date AS DocumentDate,
    je.posting_date AS PostingDate,
    je.due_date AS DueDate,
    je.journal_no AS VoucherNumber,
    'Incoming Payment' AS VoucherType,
    'IP' AS TransactionCode,
    'Incoming Payment' AS TransactionName,
    bp.id AS PartnerId,
    bp.code AS PartnerCode,
    bp.name AS PartnerName,
    -- Get the account from the customer account
    ISNULL(ca_customer.account_no, '') AS AccountCode,
    ISNULL(ca_customer.account_name, '') AS AccountName,
    ISNULL(ca_customer.id, 0) AS AccountId,
    MAX(CASE WHEN jea.gl_account_id <> ISNULL(bp.accounts_receivable_id, -1) THEN jea.gl_account_id END) AS OtherAccountId,
    CAST(ip.incoming_no AS NVARCHAR(50)) AS ReferenceNumber,
    CAST(COALESCE(ip.remarks, je.remarks, ip.journal_remarks) AS NVARCHAR(MAX)) AS Narration,
    SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0) ELSE 0 END) AS DebitAmount,
SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.credit,0) ELSE 0 END) AS CreditAmount,
SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0) - ISNULL(jea.credit,0) ELSE 0 END) AS NetAmount,
    SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0) ELSE 0 END) AS LineDebitAmount,
    SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.credit,0) ELSE 0 END) AS LineCreditAmount,
    SUM(CASE WHEN jea.gl_account_id <> ISNULL(bp.accounts_receivable_id,-1) THEN ISNULL(jea.debit,0) ELSE 0 END) AS OtherLineDebitAmount,
    SUM(CASE WHEN jea.gl_account_id <> ISNULL(bp.accounts_receivable_id,-1) THEN ISNULL(jea.credit,0) ELSE 0 END) AS OtherLineCreditAmount,
    ip.total_amount AS DocumentTotal,
    'incoming_payments' AS SourceTable,
    ip.id AS SourceDocumentId,
    je.id AS JournalEntryId,
    MIN(jea.id) AS AccountingEntryId,
    NULL AS ReconciliationStatus,
    je.document_date AS SortDate,
    je.posting_date AS SortPostingDate,
    je.journal_no AS SortVoucherNumber,
    ip.id AS SortDocumentId
FROM incoming_payments ip
INNER JOIN journal_entry je ON ip.transaction_no = je.id
INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
LEFT JOIN chart_accounts ca ON jea.gl_account_id = ca.id
INNER JOIN businesspartners bp ON ip.vendor_id = bp.id
LEFT JOIN chart_accounts ca_customer ON ca_customer.id = bp.accounts_receivable_id
LEFT JOIN #CustomerVendorAccounts cva ON jea.gl_account_id = cva.AccountId
WHERE je.is_active = 1
GROUP BY
    je.document_date, je.posting_date, je.due_date, je.journal_no,
    bp.id, bp.code, bp.name, 
    ca_customer.account_no, ca_customer.account_name, ca_customer.id,
    ip.incoming_no, CAST(COALESCE(ip.remarks, je.remarks, ip.journal_remarks) AS NVARCHAR(MAX)),
    ip.total_amount, ip.id, je.id

        UNION ALL

        -- Outgoing Payments (OP) - Fixed with proper Account ID
SELECT
    je.document_date AS DocumentDate,
    je.posting_date AS PostingDate,
    je.due_date AS DueDate,
    je.journal_no AS VoucherNumber,
    'Outgoing Payment' AS VoucherType,
    'OP' AS TransactionCode,
    'Outgoing Payment' AS TransactionName,
    bp.id AS PartnerId,
    bp.code AS PartnerCode,
    bp.name AS PartnerName,
    -- Get the account from the customer account
    ISNULL(ca_customer.account_no, '') AS AccountCode,
    ISNULL(ca_customer.account_name, '') AS AccountName,
    ISNULL(ca_customer.id, 0) AS AccountId,
    MAX(CASE WHEN jea.gl_account_id <> ISNULL(bp.accounts_receivable_id, -1) THEN jea.gl_account_id END) AS OtherAccountId,
    CAST(op.outgoing_no AS NVARCHAR(50)) AS ReferenceNumber,
    CAST(COALESCE(op.remarks, je.remarks, op.journal_remarks) AS NVARCHAR(MAX)) AS Narration,
    SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0) ELSE 0 END) AS DebitAmount,
SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.credit,0) ELSE 0 END) AS CreditAmount,
SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0) - ISNULL(jea.credit,0) ELSE 0 END) AS NetAmount,
    SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0) ELSE 0 END) AS LineDebitAmount,
    SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.credit,0) ELSE 0 END) AS LineCreditAmount,
    SUM(CASE WHEN jea.gl_account_id <> ISNULL(bp.accounts_receivable_id,-1) THEN ISNULL(jea.debit,0) ELSE 0 END) AS OtherLineDebitAmount,
    SUM(CASE WHEN jea.gl_account_id <> ISNULL(bp.accounts_receivable_id,-1) THEN ISNULL(jea.credit,0) ELSE 0 END) AS OtherLineCreditAmount,
    op.total_amount AS DocumentTotal,
    'outgoing_payments' AS SourceTable,
    op.id AS SourceDocumentId,
    je.id AS JournalEntryId,
    MIN(jea.id) AS AccountingEntryId,
    NULL AS ReconciliationStatus,
    je.document_date AS SortDate,
    je.posting_date AS SortPostingDate,
    je.journal_no AS SortVoucherNumber,
    op.id AS SortDocumentId
FROM outgoing_payments op
INNER JOIN journal_entry je ON op.transaction_no = je.id
INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
LEFT JOIN chart_accounts ca ON jea.gl_account_id = ca.id
INNER JOIN businesspartners bp ON op.vendor_id = bp.id
LEFT JOIN chart_accounts ca_customer ON ca_customer.id = bp.accounts_receivable_id
LEFT JOIN #CustomerVendorAccounts cva ON jea.gl_account_id = cva.AccountId
WHERE je.is_active = 1
GROUP BY
    je.document_date, je.posting_date, je.due_date, je.journal_no,
    bp.id, bp.code, bp.name,
    ca_customer.account_no, ca_customer.account_name, ca_customer.id,
    op.outgoing_no, CAST(COALESCE(op.remarks, je.remarks, op.journal_remarks) AS NVARCHAR(MAX)),
    op.total_amount, op.id, je.id

        UNION ALL

        -- Journal Entry (JE)
        SELECT
            je.document_date AS DocumentDate,
            je.posting_date AS PostingDate,
            je.due_date AS DueDate,
            je.journal_no AS VoucherNumber,
            'Journal Entry' AS VoucherType,
            'JE' AS TransactionCode,
            'Journal Entry' AS TransactionName,
            bp.id AS PartnerId,
            bp.code AS PartnerCode,
            bp.name AS PartnerName,
            ca.account_no AS AccountCode,
            ca.account_name AS AccountName,
            ca.id AS AccountId,
            NULL AS OtherAccountId,
            CAST(je.journal_no AS NVARCHAR(50)) AS ReferenceNumber,
            CAST(je.remarks AS NVARCHAR(MAX)) AS Narration,
            SUM(ISNULL(jea.debit, 0)) AS DebitAmount,
            SUM(ISNULL(jea.credit, 0)) AS CreditAmount,
            SUM(ISNULL(jea.debit, 0) - ISNULL(jea.credit, 0)) AS NetAmount,
            SUM(ISNULL(jea.debit,0)) AS LineDebitAmount,
            SUM(ISNULL(jea.credit,0)) AS LineCreditAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineDebitAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineCreditAmount,
            NULL AS DocumentTotal,
            'journal_entry' AS SourceTable,
            je.id AS SourceDocumentId,
            je.id AS JournalEntryId,
            MIN(jea.id) AS AccountingEntryId,
            NULL AS ReconciliationStatus,
            je.document_date AS SortDate,
            je.posting_date AS SortPostingDate,
            je.journal_no AS SortVoucherNumber,
            je.id AS SortDocumentId
        FROM journal_entry je
        INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
        LEFT JOIN chart_accounts ca ON jea.gl_account_id = ca.id
        INNER JOIN businesspartners bp ON jea.gl_account_id = bp.id
        WHERE 
            je.origin = 'JE'
            AND jea.remarks IS NOT NULL
            AND (
                UPPER(CONVERT(NVARCHAR(MAX), jea.remarks)) LIKE '%CUSTOMER%' 
                OR UPPER(CONVERT(NVARCHAR(MAX), jea.remarks)) LIKE '%VENDOR%' 
                OR UPPER(CONVERT(NVARCHAR(MAX), jea.remarks)) LIKE '%SUPPLIER%'
            )
        GROUP BY
            je.document_date, je.posting_date, je.due_date, je.journal_no,
            ca.account_no, ca.account_name, ca.id,
            CAST(je.remarks AS NVARCHAR(MAX)), je.id,
            bp.id, bp.code, bp.name

        UNION ALL

        -- Contra Entry (CE)
        SELECT
            c.document_date AS DocumentDate,
            c.posting_date AS PostingDate,
            c.due_date AS DueDate,
            c.contra_no AS VoucherNumber,
            'Contra Entry' AS VoucherType,
            'CE' AS TransactionCode,
            'Contra Entry' AS TransactionName,
            NULL AS PartnerId,
            NULL AS PartnerCode,
            NULL AS PartnerName,
            ca.account_no AS AccountCode,
            ca.account_name AS AccountName,
            ca.id AS AccountId,
            NULL AS OtherAccountId,
            CAST(c.contra_no AS NVARCHAR(50)) AS ReferenceNumber,
            CAST(c.remarks AS NVARCHAR(MAX)) AS Narration,
            SUM(CASE WHEN cva.AccountId IS NOT NULL THEN ISNULL(cacc.debit,0)  ELSE 0 END) AS DebitAmount,
            SUM(CASE WHEN cva.AccountId IS NOT NULL THEN ISNULL(cacc.credit,0) ELSE 0 END) AS CreditAmount,
            SUM(CASE WHEN cva.AccountId IS NOT NULL THEN ISNULL(cacc.debit,0) - ISNULL(cacc.credit,0) ELSE 0 END) AS NetAmount,
            SUM(ISNULL(cacc.debit,0)) AS LineDebitAmount,
            SUM(ISNULL(cacc.credit,0)) AS LineCreditAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineDebitAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineCreditAmount,
            NULL AS DocumentTotal,
            'contra' AS SourceTable,
            c.id AS SourceDocumentId,
            c.id AS JournalEntryId,
            MIN(cacc.id) AS AccountingEntryId,
            NULL AS ReconciliationStatus,
            c.document_date AS SortDate,
            c.posting_date AS SortPostingDate,
            c.contra_no AS SortVoucherNumber,
            c.id AS SortDocumentId
        FROM contra c
        INNER JOIN contra_accounting cacc ON c.id = cacc.contra_id
        INNER JOIN chart_accounts ca ON cacc.gl_account_id = ca.id
        LEFT JOIN #CustomerVendorAccounts cva ON cacc.gl_account_id = cva.AccountId
        WHERE c.is_active = 1
        GROUP BY
            c.document_date, c.posting_date, c.due_date, c.contra_no,
            ca.account_no, ca.account_name, ca.id,
            CAST(c.remarks AS NVARCHAR(MAX)), c.id

        UNION ALL

        -- Business Partner Opening Balance (BOB)
        SELECT
            bo.document_date AS DocumentDate,
            bo.posting_date AS PostingDate,
            boi.due_date AS DueDate,
            je.journal_no AS VoucherNumber,
            'BP Opening Balance' AS VoucherType,
            'BOB' AS TransactionCode,
            'BP Opening Balance' AS TransactionName,
            boi.bp_id AS PartnerId,
            boi.bp_code AS PartnerCode,
            boi.bp_name AS PartnerName,
            bo.opening_balance_account_no AS AccountCode,
            bo.opening_balance_account_name AS AccountName,
            bo.opening_balance_account_id AS AccountId,
            NULL AS OtherAccountId,
            CAST(boi.invoice_no AS NVARCHAR(50)) AS ReferenceNumber,
            CAST(ISNULL(boi.remarks, bo.remarks) AS NVARCHAR(MAX)) AS Narration,
            CASE WHEN boi.opening_balance > 0 THEN boi.opening_balance ELSE 0 END AS DebitAmount,
            CASE WHEN boi.opening_balance < 0 THEN ABS(boi.opening_balance) ELSE 0 END AS CreditAmount,
            boi.opening_balance AS NetAmount,
            CASE WHEN boi.opening_balance > 0 THEN boi.opening_balance ELSE 0 END AS LineDebitAmount,
            CASE WHEN boi.opening_balance < 0 THEN ABS(boi.opening_balance) ELSE 0 END AS LineCreditAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineDebitAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineCreditAmount,
            boi.opening_balance AS DocumentTotal,
            'bp_opening' AS SourceTable,
            boi.id AS SourceDocumentId,
            bo.journal_id AS JournalEntryId,
            NULL AS AccountingEntryId,
            NULL AS ReconciliationStatus,
            bo.document_date AS SortDate,
            bo.posting_date AS SortPostingDate,
            je.journal_no AS SortVoucherNumber,
            boi.id AS SortDocumentId
        FROM bp_opening_items boi
        INNER JOIN bp_opening bo ON boi.bp_opening_id = bo.id
        LEFT JOIN journal_entry je ON bo.journal_id = je.id
        WHERE bo.is_active = 1
    ) AS nt_src;

    -- =====================================================================
    -- 4. Get BP Opening Balance ANCHOR (STRICTLY BEFORE FromDate)
    --    FIX: changed <= to <  so the anchor never sits ON the FromDate
    --    itself. Otherwise, when FromDate advances onto the anchor's own
    --    date, the anchor keeps being re-selected and the balance appears
    --    "frozen" instead of moving forward with new transactions.
    -- =====================================================================

    IF @ViewMode = 'Partner'
	BEGIN
		WITH BPOpeningBalances AS (
        SELECT
            bod.bp_id AS PartnerId,
            bod.opening_balance AS OpeningBalance,
            CASE @DateType
                WHEN 'Document Date' THEN bo.document_date
                WHEN 'Posting Date' THEN bo.posting_date
                WHEN 'Due Date' THEN bod.due_date
                ELSE bo.document_date
            END AS AnchorDate,
            ROW_NUMBER() OVER (
                PARTITION BY bod.bp_id
                ORDER BY
                    CASE @DateType
                        WHEN 'Document Date' THEN bo.document_date
                        WHEN 'Posting Date' THEN bo.posting_date
                        WHEN 'Due Date' THEN bod.due_date
                        ELSE bo.document_date
                    END DESC
            ) AS rn
        FROM bp_opening_items bod
        INNER JOIN bp_opening bo ON bod.bp_opening_id = bo.id
        WHERE bo.is_active = 1
            AND (
                (@DateType = 'Document Date' AND bo.document_date < @FromDate)
                OR (@DateType = 'Posting Date' AND bo.posting_date < @FromDate)
                OR (@DateType = 'Due Date' AND bod.due_date < @FromDate)
            )
    ),


     -- =====================================================================
    -- 5. Most recent BP Opening Balance (anchor) per partner
    -- =====================================================================

    LatestBPOpeningBalances AS (
        SELECT PartnerId, OpeningBalance, AnchorDate
        FROM BPOpeningBalances
        WHERE rn = 1
    ),

   -- =====================================================================
    -- 6. Unified per-partner ledger: anchor opening balance + every
    --    qualifying transaction, so we can compute ONE continuous running
    --    balance instead of an anchor+gap split (which was silently
    --    resolving to 0 and freezing the opening balance).
    -- =====================================================================

    UnifiedPartnerLedger AS (
        -- the BP Opening anchor itself, as a synthetic "day zero" entry
        SELECT
            lob.PartnerId,
            lob.AnchorDate AS EventDate,
            lob.OpeningBalance AS NetAmount,
            0 AS SortPriority          -- anchor sorts before same-day txns
        FROM LatestBPOpeningBalances lob

        UNION ALL

        -- every transaction that would ever affect this partner's balance,
        -- same filters as FilteredTransactions, but with NO date-range cap
        SELECT
            nt.PartnerId,
            CASE @DateType
                WHEN 'Document Date' THEN nt.DocumentDate
                WHEN 'Posting Date'  THEN nt.PostingDate
                WHEN 'Due Date'      THEN nt.DueDate
                ELSE nt.DocumentDate
            END AS EventDate,
            nt.NetAmount,
            1 AS SortPriority
        FROM #NormalizedTransactions nt
        WHERE nt.PartnerId IS NOT NULL
            AND nt.SourceTable <> 'bp_opening'
            AND (@BusinessPartnerCode IS NULL OR nt.PartnerCode = @BusinessPartnerCode)
            AND (@BusinessPartnerName IS NULL OR nt.PartnerName LIKE '%' + @BusinessPartnerName + '%')
            AND (NOT EXISTS (SELECT 1 FROM @PartnerIds) OR nt.PartnerId IN (SELECT Id FROM @PartnerIds))
            AND (@AccountCode IS NULL OR EXISTS (SELECT 1 FROM @AccountIds) OR nt.AccountCode = @AccountCode)
            AND (@AccountName IS NULL OR EXISTS (SELECT 1 FROM @AccountIds) OR nt.AccountName LIKE '%' + @AccountName + '%')
            AND (NOT EXISTS (SELECT 1 FROM @AccountIds) OR nt.AccountId IN (SELECT Id FROM @AccountIds) OR nt.OtherAccountId IN (SELECT Id FROM @AccountIds))
            AND (@TransactionCode IS NULL OR nt.TransactionCode = @TransactionCode)
            AND (@TransactionName IS NULL OR nt.TransactionName LIKE '%' + @TransactionName + '%')
            AND (NOT EXISTS (SELECT 1 FROM @TransactionCodeList) OR nt.TransactionCode IN (SELECT Code FROM @TransactionCodeList))
            AND (@VoucherType IS NULL OR nt.VoucherType = @VoucherType)
    ),

    -- Collapse same partner+date+priority rows into ONE row first, so the
    -- running-sum window function never has to break a tie between rows
    -- that share an EventDate (e.g. an invoice's multiple GL lines, where
    -- only one line carries the real NetAmount and the rest are 0). Ties
    -- there previously let the engine pick a row with a partial running
    -- total, freezing the opening balance.
    UnifiedPartnerLedgerAgg AS (
        SELECT PartnerId, EventDate, SortPriority, SUM(NetAmount) AS NetAmount
        FROM UnifiedPartnerLedger
        GROUP BY PartnerId, EventDate, SortPriority
    ),

    -- running total across the WHOLE history per partner (anchor included)
    UnifiedRunningBalance AS (
        SELECT
            PartnerId,
            EventDate,
            SortPriority,
            SUM(NetAmount) OVER (
                PARTITION BY PartnerId
                ORDER BY EventDate, SortPriority
                ROWS UNBOUNDED PRECEDING
            ) AS RunningTotal
        FROM UnifiedPartnerLedgerAgg
    ),

    -- =====================================================================
    -- 7. Opening Balance = running total of the LAST event strictly
    --    before @FromDate. This is literally "yesterday's closing balance",
    --    which is what advances correctly as FromDate moves forward.
    -- =====================================================================

    OpeningBalances AS (
        SELECT PartnerId, RunningTotal AS OpeningBalance
        FROM (
            SELECT
                PartnerId,
                RunningTotal,
                ROW_NUMBER() OVER (PARTITION BY PartnerId ORDER BY EventDate DESC, SortPriority DESC) AS rn
            FROM UnifiedRunningBalance
            WHERE EventDate < @FromDate
        ) x
        WHERE rn = 1
    ),

    -- =====================================================================
    -- 8. Filter Transactions (for the date range)
    -- =====================================================================

    FilteredTransactions AS (
    SELECT *
    FROM #NormalizedTransactions
    WHERE 1 = 1
            AND (DebitAmount <> 0 OR CreditAmount <> 0 OR ReconciliationStatus IS NOT NULL)
            AND PartnerId IS NOT NULL
            AND (
                (@DateType = 'Document Date' AND DocumentDate BETWEEN @FromDate AND @ToDate)
                OR (@DateType = 'Posting Date' AND PostingDate BETWEEN @FromDate AND @ToDate)
                OR (@DateType = 'Due Date' AND DueDate BETWEEN @FromDate AND @ToDate)
            )
            AND (@BusinessPartnerCode IS NULL OR PartnerCode = @BusinessPartnerCode)
            AND (@BusinessPartnerName IS NULL OR EXISTS (SELECT 1 FROM @PartnerIds) OR PartnerName LIKE '%' + @BusinessPartnerName + '%')
            AND (NOT EXISTS (SELECT 1 FROM @PartnerIds) OR PartnerId IN (SELECT Id FROM @PartnerIds))
            AND (@AccountCode IS NULL OR EXISTS (SELECT 1 FROM @AccountIds) OR AccountCode = @AccountCode)
            AND (@AccountName IS NULL OR EXISTS (SELECT 1 FROM @AccountIds) OR AccountName LIKE '%' + @AccountName + '%')
            AND (NOT EXISTS (SELECT 1 FROM @AccountIds) OR AccountId IN (SELECT Id FROM @AccountIds) OR OtherAccountId IN (SELECT Id FROM @AccountIds))
            AND (@TransactionCode IS NULL OR TransactionCode = @TransactionCode)
            AND (@TransactionName IS NULL OR TransactionName LIKE '%' + @TransactionName + '%')
            AND (
                NOT EXISTS (SELECT 1 FROM @TransactionCodeList) 
                OR TransactionCode IN (SELECT Code FROM @TransactionCodeList)
            )
            AND (@VoucherType IS NULL OR VoucherType = @VoucherType)
    ),

    -- =====================================================================
    -- 9. Add Opening Balance to Transactions
    -- =====================================================================

    TransactionsWithOpeningBalance AS (
        SELECT 
            ft.*,
            ISNULL(ob.OpeningBalance, 0) AS OpeningBalance
        FROM FilteredTransactions ft
        LEFT JOIN OpeningBalances ob ON ft.PartnerId = ob.PartnerId
    ),

    -- =====================================================================
    -- 10. Calculate Running Balance
    -- =====================================================================

    TransactionsWithRunningBalance AS (
        SELECT
            *,
            OpeningBalance +
            SUM(ISNULL(NetAmount, 0))
            OVER (
                PARTITION BY PartnerId
                ORDER BY
                    SortDate,
                    SortPostingDate,
                    SortVoucherNumber,
                    SortDocumentId
                ROWS UNBOUNDED PRECEDING
            ) AS RunningBalance
        FROM TransactionsWithOpeningBalance
    )

    -- =====================================================================
    -- 11. Final Output
    -- =====================================================================

    SELECT
        DocumentDate,
        PostingDate,
        DueDate,
        VoucherNumber,
        VoucherType,
        TransactionCode,
        TransactionName,
        PartnerId,
        PartnerCode,
        PartnerName,
        AccountCode,
        AccountName,
        ReferenceNumber,
        Narration,
        ISNULL(DebitAmount, 0) AS DebitAmount,
        ISNULL(CreditAmount, 0) AS CreditAmount,
        ISNULL(NetAmount, 0) AS NetAmount,
        DocumentTotal,
        ISNULL(OpeningBalance, 0) AS OpeningBalance,
        ISNULL(RunningBalance, 0) AS RunningBalance,
        SourceTable,
        SourceDocumentId,
        JournalEntryId,
        AccountingEntryId,
        ReconciliationStatus
    FROM TransactionsWithRunningBalance
    ORDER BY
        SortDate,
        SortPostingDate,
        SortVoucherNumber,
        SortDocumentId;
END  -- end IF @ViewMode = 'Partner'
ELSE
BEGIN
    ;WITH AccountLines AS (
        -- Every GL line posted directly to a selected account — the same
        -- source the working "G/L Account Ledger" popup uses (151 records).
        -- No PartnerId/AR-leg assumption anywhere in this branch.
        SELECT
            jea.gl_account_id AS AccountId,
            ca.account_no AS AccountCode,
            ca.account_name AS AccountName,
            COALESCE(oa.OffsetAccountCode, bpoa.BpOffsetCode) AS OffsetAccountCode,
            COALESCE(oa.OffsetAccountName, bpoa.BpOffsetName) AS OffsetAccountName,
                        COALESCE(
                CASE WHEN je.origin = 'OP' THEN op_al.document_date END,
                CASE WHEN je.origin = 'IP' THEN ip_al.document_date END,
                je.document_date
            ) AS DocumentDate,
            je.posting_date AS PostingDate,
            je.due_date AS DueDate,
            je.journal_no AS VoucherNumber,
            je.origin AS TransactionCode,
            CASE je.origin
                WHEN 'SI' THEN 'Sales Invoice'
                WHEN 'SAP' THEN 'Sales Advance Payment'
                WHEN 'SCM' THEN 'Sales Credit Memo'
                WHEN 'PI' THEN 'Purchase Invoice'
                WHEN 'PCM' THEN 'Purchase Credit Memo'
                WHEN 'IP' THEN 'Incoming Payment'
                WHEN 'OP' THEN 'Outgoing Payment'
                WHEN 'JE' THEN 'Journal Entry'
                ELSE je.origin
            END AS TransactionName,
            CASE je.origin WHEN 'SI' THEN 'Sales Invoice' WHEN 'SAP' THEN 'Sales Advance Payment'
                 WHEN 'SCM' THEN 'Sales Credit Memo' WHEN 'PI' THEN 'Purchase Invoice'
                 WHEN 'PCM' THEN 'Purchase Credit Memo' WHEN 'IP' THEN 'Incoming Payment'
                 WHEN 'OP' THEN 'Outgoing Payment' WHEN 'JE' THEN 'Journal Entry'
                 ELSE je.origin END AS VoucherType,
            bpoa.BpCode AS PartnerCode,
            bpoa.BpName AS PartnerName,
            CAST(je.origin_no AS NVARCHAR(50)) AS ReferenceNumber,
            CASE je.origin
                WHEN 'OP' THEN CAST(op_al.outgoing_no AS NVARCHAR(50))
                WHEN 'IP' THEN CAST(ip_al.incoming_no AS NVARCHAR(50))
                ELSE CAST(je.origin_no AS NVARCHAR(50))
            END AS DisplayDocNo,
            COALESCE(
                CASE WHEN je.origin = 'OP' THEN op_al.remarks END,
                CASE WHEN je.origin = 'IP' THEN ip_al.remarks END,
                je.remarks
            ) AS Narration,
            ISNULL(jea.debit,0) AS DebitAmount,
            ISNULL(jea.credit,0) AS CreditAmount,
            ISNULL(jea.debit,0) - ISNULL(jea.credit,0) AS NetAmount,
            'journal_entry' AS SourceTable,
            je.id AS SourceDocumentId,
            je.id AS JournalEntryId,
                        COALESCE(
                CASE WHEN je.origin = 'OP' THEN op_al.document_date END,
                CASE WHEN je.origin = 'IP' THEN ip_al.document_date END,
                je.document_date
            ) AS SortDate,
            je.posting_date AS SortPostingDate,
            je.journal_no AS SortVoucherNumber,
            jea.id AS SortDocumentId
        FROM journal_entry je
        INNER JOIN journal_entry_accounting jea ON jea.journal_id = je.id
        LEFT JOIN chart_accounts ca ON ca.id = jea.gl_account_id
        LEFT JOIN outgoing_payments op_al ON je.origin = 'OP' AND je.origin_no = op_al.id
        LEFT JOIN incoming_payments ip_al ON je.origin = 'IP' AND je.origin_no = ip_al.id
        OUTER APPLY (
            SELECT TOP 1
                ca2.account_no   AS OffsetAccountCode,
                ca2.account_name AS OffsetAccountName
            FROM journal_entry_accounting jea2
            LEFT JOIN chart_accounts ca2 ON ca2.id = jea2.gl_account_id
            WHERE jea2.journal_id = je.id
              AND jea2.gl_account_id <> jea.gl_account_id
            ORDER BY jea2.id
        ) oa
        OUTER APPLY (
            -- Fallback: IP/OP counter-party has no second GL line in
            -- journal_entry_accounting; the "offset" is the business
            -- partner's AR/AP control account instead. Also carries the
            -- BP code/name through, so Account-mode rows can show which
            -- partner the payment belongs to (same data Partner mode
            -- already exposes for these transactions).
            SELECT TOP 1 ca_bp.account_no AS BpOffsetCode, ca_bp.account_name AS BpOffsetName,
                   bp_bp.code AS BpCode, bp_bp.name AS BpName
            FROM incoming_payments ip_bp
            INNER JOIN businesspartners bp_bp ON bp_bp.id = ip_bp.vendor_id
            LEFT JOIN chart_accounts ca_bp ON ca_bp.id = bp_bp.accounts_receivable_id
            WHERE je.origin = 'IP' AND je.origin_no = ip_bp.id

            UNION ALL

            SELECT TOP 1 ca_bp2.account_no, ca_bp2.account_name,
                   bp_bp2.code, bp_bp2.name
            FROM outgoing_payments op_bp
            INNER JOIN businesspartners bp_bp2 ON bp_bp2.id = op_bp.vendor_id
            LEFT JOIN chart_accounts ca_bp2 ON ca_bp2.id = bp_bp2.accounts_receivable_id
            WHERE je.origin = 'OP' AND je.origin_no = op_bp.id
        ) bpoa
        WHERE je.is_active = 1
          AND jea.gl_account_id IN (SELECT Id FROM @AccountIds)

        UNION ALL

        -- Contra Entries (bank/cash transfers) — excluded entirely from
        -- Partner mode by design, but a legitimate leg of an account ledger.
        SELECT
            cacc.gl_account_id AS AccountId,
            ca.account_no AS AccountCode,
            ca.account_name AS AccountName,
            oa2.OffsetAccountCode AS OffsetAccountCode,
            oa2.OffsetAccountName AS OffsetAccountName,
            c.document_date AS DocumentDate,
            c.posting_date AS PostingDate,
            c.due_date AS DueDate,
            c.contra_no AS VoucherNumber,
            'CE' AS TransactionCode,
            'Contra Entry' AS TransactionName,
            'Contra Entry' AS VoucherType,
            NULL AS PartnerCode,
            NULL AS PartnerName,
            CAST(c.contra_no AS NVARCHAR(50)) AS ReferenceNumber,
            CAST(c.contra_no AS NVARCHAR(50)) AS DisplayDocNo,
            c.remarks AS Narration,
            ISNULL(cacc.debit,0) AS DebitAmount,
            ISNULL(cacc.credit,0) AS CreditAmount,
            ISNULL(cacc.debit,0) - ISNULL(cacc.credit,0) AS NetAmount,
            'contra' AS SourceTable,
            c.id AS SourceDocumentId,
            c.id AS JournalEntryId,
            c.document_date AS SortDate,
            c.posting_date AS SortPostingDate,
            c.contra_no AS SortVoucherNumber,
            cacc.id AS SortDocumentId
        FROM contra c
        INNER JOIN contra_accounting cacc ON cacc.contra_id = c.id
        LEFT JOIN chart_accounts ca ON ca.id = cacc.gl_account_id
        OUTER APPLY (
            SELECT TOP 1
                ca3.account_no   AS OffsetAccountCode,
                ca3.account_name AS OffsetAccountName
            FROM contra_accounting cacc2
            LEFT JOIN chart_accounts ca3 ON ca3.id = cacc2.gl_account_id
            WHERE cacc2.contra_id = c.id
              AND cacc2.gl_account_id <> cacc.gl_account_id
            ORDER BY cacc2.id
        ) oa2
        WHERE c.is_active = 1
          AND cacc.gl_account_id IN (SELECT Id FROM @AccountIds)
    ),
    AccountLedgerFiltered AS (
        SELECT * FROM AccountLines al
        WHERE
            (
                (@DateType = 'Document Date' AND al.DocumentDate BETWEEN @FromDate AND @ToDate)
                OR (@DateType = 'Posting Date' AND al.PostingDate BETWEEN @FromDate AND @ToDate)
                OR (@DateType = 'Due Date' AND al.DueDate BETWEEN @FromDate AND @ToDate)
            )
            AND (@TransactionCode IS NULL OR al.TransactionCode = @TransactionCode)
            AND (@TransactionName IS NULL OR al.TransactionName LIKE '%' + @TransactionName + '%')
            AND (NOT EXISTS (SELECT 1 FROM @TransactionCodeList) OR al.TransactionCode IN (SELECT Code FROM @TransactionCodeList))
            AND (@VoucherType IS NULL OR al.VoucherType = @VoucherType)
    ),
        AccountOpening AS (
        -- Sum of everything posted to the account strictly BEFORE FromDate
        SELECT
            al.AccountId,
            SUM(al.NetAmount) AS OpeningBalance
        FROM AccountLines al
        WHERE
            (@DateType = 'Document Date' AND al.DocumentDate < @FromDate)
            OR (@DateType = 'Posting Date' AND al.PostingDate < @FromDate)
            OR (@DateType = 'Due Date' AND al.DueDate < @FromDate)
        GROUP BY al.AccountId
    ),
    AccountRunningBalance AS (
        SELECT alf.*,
            ISNULL(ao.OpeningBalance, 0) AS OpeningBalance,
            ISNULL(ao.OpeningBalance, 0) +
            SUM(alf.NetAmount) OVER (
                PARTITION BY alf.AccountId
                ORDER BY alf.SortDate, alf.SortPostingDate, alf.SortVoucherNumber, alf.SortDocumentId
                ROWS UNBOUNDED PRECEDING
            ) AS RunningBalance
        FROM AccountLedgerFiltered alf
        LEFT JOIN AccountOpening ao ON ao.AccountId = alf.AccountId
    )
    SELECT
        DocumentDate, PostingDate, DueDate, VoucherNumber, VoucherType,
        TransactionCode, TransactionName, PartnerCode, PartnerName,
        AccountId, AccountCode, AccountName,
        OffsetAccountCode, OffsetAccountName,
        ReferenceNumber, DisplayDocNo, Narration,
        ISNULL(DebitAmount,0) AS DebitAmount,
        ISNULL(CreditAmount,0) AS CreditAmount,
        ISNULL(NetAmount,0) AS NetAmount,
        ISNULL(OpeningBalance, 0) AS OpeningBalance,
        ISNULL(RunningBalance,0) AS RunningBalance,
        SourceTable, SourceDocumentId, JournalEntryId
    FROM AccountRunningBalance
    ORDER BY SortDate, SortPostingDate, SortVoucherNumber, SortDocumentId;
END  -- end IF @ViewMode = 'Account'
-- Clean up temp tables
DROP TABLE #CustomerVendorAccounts;
DROP TABLE #NormalizedTransactions;

END;




----------------------------------------------------------------------------------------------------

IF COL_LENGTH('outgoing_payments', 'branch_id') IS NULL
    ALTER TABLE outgoing_payments ADD branch_id INT NULL;

IF COL_LENGTH('outgoing_payments', 'sales_emp_id') IS NULL
    ALTER TABLE outgoing_payments ADD sales_emp_id INT NULL;

----------------------------------------------------------------------------------------------------
    
/****** Object:  StoredProcedure [dbo].[sp_GetGeneralLedgerReport]    Script Date: 13-Oct-26 2:20:48 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
ALTER PROCEDURE [dbo].[sp_GetGeneralLedgerReport]
    -- Filter Parameters
    @FromDate DATE = NULL,
    @ToDate DATE = NULL,
    @DateType VARCHAR(20) = 'Document Date',
    @BusinessPartnerCode VARCHAR(50) = NULL,
    @BusinessPartnerName VARCHAR(255) = NULL,
    @SelectedPartners NVARCHAR(MAX) = NULL,
    @AccountCode VARCHAR(50) = NULL,
    @AccountName VARCHAR(255) = NULL,
    @SelectedAccounts NVARCHAR(MAX) = NULL,
    @TransactionCode VARCHAR(50) = NULL,
    @TransactionName VARCHAR(255) = NULL,
    @TransactionCodes NVARCHAR(MAX) = NULL,
    @VoucherType VARCHAR(50) = NULL,
    @ReconciliationStatus VARCHAR(20) = 'All',
    @SelectionCriteria VARCHAR(50) = NULL,
    @ViewMode VARCHAR(10) = 'Partner'   -- 'Partner' (default, unchanged) or 'Account'
AS
BEGIN
    SET NOCOUNT ON;

    -- =====================================================================
    -- 1. Parse Input Parameters
    -- =====================================================================

    DECLARE @PartnerIds TABLE (Id INT);
    IF @SelectedPartners IS NOT NULL AND @SelectedPartners <> '' AND @SelectedPartners <> 'null'
    BEGIN
        INSERT INTO @PartnerIds (Id)
        SELECT TRY_CONVERT(INT, LTRIM(RTRIM(value)))
        FROM STRING_SPLIT(@SelectedPartners, ',')
        WHERE TRY_CONVERT(INT, LTRIM(RTRIM(value))) IS NOT NULL;
    END;

    DECLARE @AccountIds TABLE (Id INT);
    IF @SelectedAccounts IS NOT NULL AND @SelectedAccounts <> '' AND @SelectedAccounts <> 'null'
    BEGIN
        INSERT INTO @AccountIds (Id)
        SELECT TRY_CONVERT(INT, LTRIM(RTRIM(value)))
        FROM STRING_SPLIT(@SelectedAccounts, ',')
        WHERE TRY_CONVERT(INT, LTRIM(RTRIM(value))) IS NOT NULL;
    END;

    DECLARE @TransactionCodeList TABLE (Code VARCHAR(50));
    IF @TransactionCodes IS NOT NULL AND @TransactionCodes <> '' AND @TransactionCodes <> 'null'
    BEGIN
        INSERT INTO @TransactionCodeList (Code)
        SELECT LTRIM(RTRIM(value))
        FROM STRING_SPLIT(@TransactionCodes, ',')
        WHERE LTRIM(RTRIM(value)) <> '';
    END;

    -- Clean up filters - ensure they're NULL if empty/placeholder
    IF @AccountCode = '' OR @AccountCode = 'null' SET @AccountCode = NULL;
    IF @AccountName = '' OR @AccountName = 'null' SET @AccountName = NULL;
    IF @BusinessPartnerCode = '' OR @BusinessPartnerCode = 'null' SET @BusinessPartnerCode = NULL;
    IF @BusinessPartnerName = '' OR @BusinessPartnerName = 'null' SET @BusinessPartnerName = NULL;
    IF @TransactionCode = '' OR @TransactionCode = 'null' SET @TransactionCode = NULL;
    IF @TransactionName = '' OR @TransactionName = 'null' SET @TransactionName = NULL;
    IF @VoucherType = '' OR @VoucherType = 'null' SET @VoucherType = NULL;

    -- =====================================================================
    -- 2. Get Customer/Vendor Account IDs (Accounts Receivable/Payable)
    -- =====================================================================

    SELECT id AS AccountId
    INTO #CustomerVendorAccounts
    FROM chart_accounts
    WHERE account_no LIKE '11%'
       OR account_no LIKE '12%'
       OR account_no LIKE '21%'
       OR account_no LIKE '22%'
       OR account_name LIKE '%receivable%'
       OR account_name LIKE '%payable%'
       OR account_name LIKE '%customer%'
       OR account_name LIKE '%vendor%'
       OR account_name LIKE '%debtor%'
       OR account_name LIKE '%creditor%';

    -- =====================================================================
    -- 3. CTE: Normalized Transactions
    -- =====================================================================

    SELECT * INTO #NormalizedTransactions FROM (
        -- Sales Invoice (SI)
        SELECT
            je.document_date AS DocumentDate,
            je.posting_date AS PostingDate,
            je.due_date AS DueDate,
            je.journal_no AS VoucherNumber,
            'Sales Invoice' AS VoucherType,
            'SI' AS TransactionCode,
            'Sales Invoice' AS TransactionName,
            bp.id AS PartnerId,
            bp.code AS PartnerCode,
            bp.name AS PartnerName,
            ca.account_no AS AccountCode,
            ca.account_name AS AccountName,
            ca.id AS AccountId,
            NULL AS OtherAccountId,
            CAST(si.invoice_no AS NVARCHAR(50)) AS ReferenceNumber,
            CAST(je.remarks AS NVARCHAR(MAX)) AS Narration,
            SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0)  ELSE 0 END) AS DebitAmount,
SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.credit,0) ELSE 0 END) AS CreditAmount,
SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0) - ISNULL(jea.credit,0) ELSE 0 END) AS NetAmount,
            SUM(ISNULL(jea.debit,0)) AS LineDebitAmount,
            SUM(ISNULL(jea.credit,0)) AS LineCreditAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineDebitAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineCreditAmount,
            si.total AS DocumentTotal,
            'sales_invoice' AS SourceTable,
            si.id AS SourceDocumentId,
            je.id AS JournalEntryId,
            MIN(jea.id) AS AccountingEntryId,
            NULL AS ReconciliationStatus,
            je.document_date AS SortDate,
            je.posting_date AS SortPostingDate,
            je.journal_no AS SortVoucherNumber,
            si.id AS SortDocumentId
        FROM sales_invoice si
        INNER JOIN journal_entry je ON si.journal_id = je.id
        INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
        LEFT JOIN chart_accounts ca ON jea.gl_account_id = ca.id
        INNER JOIN businesspartners bp ON si.customer_id = bp.id
        LEFT JOIN #CustomerVendorAccounts cva ON jea.gl_account_id = cva.AccountId
        WHERE je.is_active = 1
        GROUP BY
            je.document_date, je.posting_date, je.due_date, je.journal_no,
            bp.id, bp.code, bp.name, ca.account_no, ca.account_name, ca.id,
            si.invoice_no, CAST(je.remarks AS NVARCHAR(MAX)),
            si.total, si.id, je.id

        UNION ALL

        -- Sales Advance Payment (SAP) - Fixed to prevent double counting while keeping account
SELECT
    je.document_date AS DocumentDate,
    je.posting_date AS PostingDate,
    je.due_date AS DueDate,
    je.journal_no AS VoucherNumber,
    'Sales Advance Payment' AS VoucherType,
    'SAP' AS TransactionCode,
    'Sales Advance Payment' AS TransactionName,
    bp.id AS PartnerId,
    bp.code AS PartnerCode,
    bp.name AS PartnerName,
    -- Keep the account from customer
    ISNULL(ca_customer.account_no, '') AS AccountCode,
    ISNULL(ca_customer.account_name, '') AS AccountName,
    ISNULL(ca_customer.id, 0) AS AccountId,
    NULL AS OtherAccountId,
    CAST(sap.invoice_no AS NVARCHAR(50)) AS ReferenceNumber,
    CAST(COALESCE(MAX(CAST(je.remarks AS NVARCHAR(MAX))), 'Sales Advance Payment') AS NVARCHAR(MAX)) AS Narration,
    -- Use sap.total directly, not sum of bas_amount
    sap.total AS DebitAmount,
    0 AS CreditAmount,
    sap.total AS NetAmount,
    sap.total AS LineDebitAmount,
    CAST(0 AS DECIMAL(18,3)) AS LineCreditAmount,
    CAST(0 AS DECIMAL(18,3)) AS OtherLineDebitAmount,
    CAST(0 AS DECIMAL(18,3)) AS OtherLineCreditAmount,
    sap.total AS DocumentTotal,
    'sales_adv_pay' AS SourceTable,
    sap.id AS SourceDocumentId,
    je.id AS JournalEntryId,
    NULL AS AccountingEntryId,
    NULL AS ReconciliationStatus,
    je.document_date AS SortDate,
    je.posting_date AS SortPostingDate,
    je.journal_no AS SortVoucherNumber,
    sap.id AS SortDocumentId
FROM sales_adv_pay sap
INNER JOIN journal_entry je ON sap.journal_id = je.id
INNER JOIN businesspartners bp ON sap.customer_id = bp.id
LEFT JOIN chart_accounts ca_customer ON ca_customer.id = bp.accounts_receivable_id
WHERE je.is_active = 1
    AND sap.is_active = 1
    AND sap.total > 0
GROUP BY
    je.document_date, 
    je.posting_date, 
    je.due_date, 
    je.journal_no,
    bp.id, 
    bp.code, 
    bp.name, 
    sap.invoice_no, 
    sap.total, 
    sap.id, 
    je.id,
    ca_customer.account_no,
    ca_customer.account_name,
    ca_customer.id

	UNION ALL

        -- Sales Credit Memo (SCM) - Fixed with proper Account ID
SELECT
    je.document_date AS DocumentDate,
    je.posting_date AS PostingDate,
    je.due_date AS DueDate,
    je.journal_no AS VoucherNumber,
    'Sales Credit Memo' AS VoucherType,
    'SCM' AS TransactionCode,
    'Sales Credit Memo' AS TransactionName,
    bp.id AS PartnerId,
    bp.code AS PartnerCode,
    bp.name AS PartnerName,
    -- Get the account from the customer account
    ISNULL(ca_customer.account_no, '') AS AccountCode,
    ISNULL(ca_customer.account_name, '') AS AccountName,
    ISNULL(ca_customer.id, 0) AS AccountId,
    NULL AS OtherAccountId,
    CAST(scm.credit_no AS NVARCHAR(50)) AS ReferenceNumber,
    CAST(je.remarks AS NVARCHAR(MAX)) AS Narration,
    SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0) ELSE 0 END) AS DebitAmount,
SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.credit,0) ELSE 0 END) AS CreditAmount,
SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0) - ISNULL(jea.credit,0) ELSE 0 END) AS NetAmount,
    SUM(ISNULL(jea.debit,0)) AS LineDebitAmount,
    SUM(ISNULL(jea.credit,0)) AS LineCreditAmount,
    CAST(0 AS DECIMAL(18,3)) AS OtherLineDebitAmount,
    CAST(0 AS DECIMAL(18,3)) AS OtherLineCreditAmount,
    scm.total AS DocumentTotal,
    'sales_creditmemo' AS SourceTable,
    scm.id AS SourceDocumentId,
    je.id AS JournalEntryId,
    MIN(jea.id) AS AccountingEntryId,
    NULL AS ReconciliationStatus,
    je.document_date AS SortDate,
    je.posting_date AS SortPostingDate,
    je.journal_no AS SortVoucherNumber,
    scm.id AS SortDocumentId
FROM sales_creditmemo scm
INNER JOIN journal_entry je ON scm.journal_id = je.id
INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
LEFT JOIN chart_accounts ca ON jea.gl_account_id = ca.id
INNER JOIN businesspartners bp ON scm.customer_id = bp.id
LEFT JOIN chart_accounts ca_customer ON ca_customer.id = bp.accounts_receivable_id
LEFT JOIN #CustomerVendorAccounts cva ON jea.gl_account_id = cva.AccountId
WHERE je.is_active = 1
GROUP BY
    je.document_date, je.posting_date, je.due_date, je.journal_no,
    bp.id, bp.code, bp.name, 
    ca_customer.account_no, ca_customer.account_name, ca_customer.id,
    scm.credit_no, CAST(je.remarks AS NVARCHAR(MAX)),
    scm.total, scm.id, je.id

        UNION ALL

        -- Purchase Invoice (PI)
        SELECT
            je.document_date AS DocumentDate,
            je.posting_date AS PostingDate,
            je.due_date AS DueDate,
            je.journal_no AS VoucherNumber,
            'Purchase Invoice' AS VoucherType,
            'PI' AS TransactionCode,
            'Purchase Invoice' AS TransactionName,
            bp.id AS PartnerId,
            bp.code AS PartnerCode,
            bp.name AS PartnerName,
            ca.account_no AS AccountCode,
            ca.account_name AS AccountName,
            ca.id AS AccountId,
            NULL AS OtherAccountId,
            CAST(pi.invoice_no AS NVARCHAR(50)) AS ReferenceNumber,
            CAST(je.remarks AS NVARCHAR(MAX)) AS Narration,
            SUM(CASE WHEN cva.AccountId IS NOT NULL OR ca.id IS NULL THEN ISNULL(jea.debit,0)  ELSE 0 END) AS DebitAmount,
SUM(CASE WHEN cva.AccountId IS NOT NULL OR ca.id IS NULL THEN ISNULL(jea.credit,0) ELSE 0 END) AS CreditAmount,
SUM(CASE WHEN cva.AccountId IS NOT NULL OR ca.id IS NULL THEN ISNULL(jea.debit,0) - ISNULL(jea.credit,0) ELSE 0 END) AS NetAmount,
            SUM(ISNULL(jea.debit,0)) AS LineDebitAmount,
            SUM(ISNULL(jea.credit,0)) AS LineCreditAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineDebitAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineCreditAmount,
            pi.total AS DocumentTotal,
            'purchase_invoice' AS SourceTable,
            pi.id AS SourceDocumentId,
            je.id AS JournalEntryId,
            MIN(jea.id) AS AccountingEntryId,
            NULL AS ReconciliationStatus,
            je.document_date AS SortDate,
            je.posting_date AS SortPostingDate,
            je.journal_no AS SortVoucherNumber,
            pi.id AS SortDocumentId
        FROM purchase_invoice pi
        INNER JOIN journal_entry je ON pi.journal_id = je.id
        INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
        LEFT JOIN chart_accounts ca ON jea.gl_account_id = ca.id
        INNER JOIN businesspartners bp ON pi.vendor_id = bp.id
        LEFT JOIN #CustomerVendorAccounts cva ON jea.gl_account_id = cva.AccountId
        WHERE je.is_active = 1
        GROUP BY
            je.document_date, je.posting_date, je.due_date, je.journal_no,
            bp.id, bp.code, bp.name, ca.account_no, ca.account_name, ca.id,
            pi.invoice_no, CAST(je.remarks AS NVARCHAR(MAX)),
            pi.total, pi.id, je.id

        UNION ALL

        -- Purchase Credit Memo (PCM)
        SELECT
            je.document_date AS DocumentDate,
            je.posting_date AS PostingDate,
            je.due_date AS DueDate,
            je.journal_no AS VoucherNumber,
            'Purchase Credit Memo' AS VoucherType,
            'PCM' AS TransactionCode,
            'Purchase Credit Memo' AS TransactionName,
            bp.id AS PartnerId,
            bp.code AS PartnerCode,
            bp.name AS PartnerName,
            ca.account_no AS AccountCode,
            ca.account_name AS AccountName,
            ca.id AS AccountId,
            NULL AS OtherAccountId,
            CAST(pcm.credit_no AS NVARCHAR(50)) AS ReferenceNumber,
            CAST(je.remarks AS NVARCHAR(MAX)) AS Narration,
           SUM(CASE WHEN cva.AccountId IS NOT NULL OR ca.id IS NULL THEN ISNULL(jea.debit,0)  ELSE 0 END) AS DebitAmount,
SUM(CASE WHEN cva.AccountId IS NOT NULL OR ca.id IS NULL THEN ISNULL(jea.credit,0) ELSE 0 END) AS CreditAmount,
SUM(CASE WHEN cva.AccountId IS NOT NULL OR ca.id IS NULL THEN ISNULL(jea.debit,0) - ISNULL(jea.credit,0) ELSE 0 END) AS NetAmount,
            SUM(ISNULL(jea.debit,0)) AS LineDebitAmount,
            SUM(ISNULL(jea.credit,0)) AS LineCreditAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineDebitAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineCreditAmount,
            pcm.total AS DocumentTotal,
            'purchase_creditmemo' AS SourceTable,
            pcm.id AS SourceDocumentId,
            je.id AS JournalEntryId,
            MIN(jea.id) AS AccountingEntryId,
            NULL AS ReconciliationStatus,
            je.document_date AS SortDate,
            je.posting_date AS SortPostingDate,
            je.journal_no AS SortVoucherNumber,
            pcm.id AS SortDocumentId
        FROM purchase_creditmemo pcm
        INNER JOIN journal_entry je ON pcm.journal_id = je.id
        INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
        LEFT JOIN chart_accounts ca ON jea.gl_account_id = ca.id
        INNER JOIN businesspartners bp ON pcm.vendor_id = bp.id
        LEFT JOIN #CustomerVendorAccounts cva ON jea.gl_account_id = cva.AccountId
        WHERE je.is_active = 1
        GROUP BY
            je.document_date, je.posting_date, je.due_date, je.journal_no,
            bp.id, bp.code, bp.name, ca.account_no, ca.account_name, ca.id,
            pcm.credit_no, CAST(je.remarks AS NVARCHAR(MAX)),
            pcm.total, pcm.id, je.id

        UNION ALL

        -- Incoming Payments (IP) - Fixed with proper Account ID
SELECT
    je.document_date AS DocumentDate,
    je.posting_date AS PostingDate,
    je.due_date AS DueDate,
    je.journal_no AS VoucherNumber,
    'Incoming Payment' AS VoucherType,
    'IP' AS TransactionCode,
    'Incoming Payment' AS TransactionName,
    bp.id AS PartnerId,
    bp.code AS PartnerCode,
    bp.name AS PartnerName,
    -- Get the account from the customer account
    ISNULL(ca_customer.account_no, '') AS AccountCode,
    ISNULL(ca_customer.account_name, '') AS AccountName,
    ISNULL(ca_customer.id, 0) AS AccountId,
    MAX(CASE WHEN jea.gl_account_id <> ISNULL(bp.accounts_receivable_id, -1) THEN jea.gl_account_id END) AS OtherAccountId,
    CAST(ip.incoming_no AS NVARCHAR(50)) AS ReferenceNumber,
    CAST(COALESCE(ip.remarks, je.remarks, ip.journal_remarks) AS NVARCHAR(MAX)) AS Narration,
    SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0) ELSE 0 END) AS DebitAmount,
SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.credit,0) ELSE 0 END) AS CreditAmount,
SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0) - ISNULL(jea.credit,0) ELSE 0 END) AS NetAmount,
    SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0) ELSE 0 END) AS LineDebitAmount,
    SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.credit,0) ELSE 0 END) AS LineCreditAmount,
    SUM(CASE WHEN jea.gl_account_id <> ISNULL(bp.accounts_receivable_id,-1) THEN ISNULL(jea.debit,0) ELSE 0 END) AS OtherLineDebitAmount,
    SUM(CASE WHEN jea.gl_account_id <> ISNULL(bp.accounts_receivable_id,-1) THEN ISNULL(jea.credit,0) ELSE 0 END) AS OtherLineCreditAmount,
    ip.total_amount AS DocumentTotal,
    'incoming_payments' AS SourceTable,
    ip.id AS SourceDocumentId,
    je.id AS JournalEntryId,
    MIN(jea.id) AS AccountingEntryId,
    NULL AS ReconciliationStatus,
    je.document_date AS SortDate,
    je.posting_date AS SortPostingDate,
    je.journal_no AS SortVoucherNumber,
    ip.id AS SortDocumentId
FROM incoming_payments ip
INNER JOIN journal_entry je ON ip.transaction_no = je.id
INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
LEFT JOIN chart_accounts ca ON jea.gl_account_id = ca.id
INNER JOIN businesspartners bp ON ip.vendor_id = bp.id
LEFT JOIN chart_accounts ca_customer ON ca_customer.id = bp.accounts_receivable_id
LEFT JOIN #CustomerVendorAccounts cva ON jea.gl_account_id = cva.AccountId
WHERE je.is_active = 1
GROUP BY
    je.document_date, je.posting_date, je.due_date, je.journal_no,
    bp.id, bp.code, bp.name, 
    ca_customer.account_no, ca_customer.account_name, ca_customer.id,
    ip.incoming_no, CAST(COALESCE(ip.remarks, je.remarks, ip.journal_remarks) AS NVARCHAR(MAX)),
    ip.total_amount, ip.id, je.id

        UNION ALL

        -- Outgoing Payments (OP) - Fixed with proper Account ID
SELECT
    je.document_date AS DocumentDate,
    je.posting_date AS PostingDate,
    je.due_date AS DueDate,
    je.journal_no AS VoucherNumber,
    'Outgoing Payment' AS VoucherType,
    'OP' AS TransactionCode,
    'Outgoing Payment' AS TransactionName,
    bp.id AS PartnerId,
    bp.code AS PartnerCode,
    bp.name AS PartnerName,
    -- Get the account from the customer account
    ISNULL(ca_customer.account_no, '') AS AccountCode,
    ISNULL(ca_customer.account_name, '') AS AccountName,
    ISNULL(ca_customer.id, 0) AS AccountId,
    MAX(CASE WHEN jea.gl_account_id <> ISNULL(bp.accounts_receivable_id, -1) THEN jea.gl_account_id END) AS OtherAccountId,
    CAST(op.outgoing_no AS NVARCHAR(50)) AS ReferenceNumber,
    CAST(COALESCE(op.remarks, je.remarks, op.journal_remarks) AS NVARCHAR(MAX)) AS Narration,
    SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0) ELSE 0 END) AS DebitAmount,
SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.credit,0) ELSE 0 END) AS CreditAmount,
SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0) - ISNULL(jea.credit,0) ELSE 0 END) AS NetAmount,
    SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.debit,0) ELSE 0 END) AS LineDebitAmount,
    SUM(CASE WHEN jea.gl_account_id = bp.accounts_receivable_id OR ca.id IS NULL THEN ISNULL(jea.credit,0) ELSE 0 END) AS LineCreditAmount,
    SUM(CASE WHEN jea.gl_account_id <> ISNULL(bp.accounts_receivable_id,-1) THEN ISNULL(jea.debit,0) ELSE 0 END) AS OtherLineDebitAmount,
    SUM(CASE WHEN jea.gl_account_id <> ISNULL(bp.accounts_receivable_id,-1) THEN ISNULL(jea.credit,0) ELSE 0 END) AS OtherLineCreditAmount,
    op.total_amount AS DocumentTotal,
    'outgoing_payments' AS SourceTable,
    op.id AS SourceDocumentId,
    je.id AS JournalEntryId,
    MIN(jea.id) AS AccountingEntryId,
    NULL AS ReconciliationStatus,
    je.document_date AS SortDate,
    je.posting_date AS SortPostingDate,
    je.journal_no AS SortVoucherNumber,
    op.id AS SortDocumentId
FROM outgoing_payments op
INNER JOIN journal_entry je ON op.transaction_no = je.id
INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
LEFT JOIN chart_accounts ca ON jea.gl_account_id = ca.id
INNER JOIN businesspartners bp ON op.vendor_id = bp.id
LEFT JOIN chart_accounts ca_customer ON ca_customer.id = bp.accounts_receivable_id
LEFT JOIN #CustomerVendorAccounts cva ON jea.gl_account_id = cva.AccountId
WHERE je.is_active = 1
GROUP BY
    je.document_date, je.posting_date, je.due_date, je.journal_no,
    bp.id, bp.code, bp.name,
    ca_customer.account_no, ca_customer.account_name, ca_customer.id,
    op.outgoing_no, CAST(COALESCE(op.remarks, je.remarks, op.journal_remarks) AS NVARCHAR(MAX)),
    op.total_amount, op.id, je.id

        UNION ALL

        -- Journal Entry (JE)
        SELECT
            je.document_date AS DocumentDate,
            je.posting_date AS PostingDate,
            je.due_date AS DueDate,
            je.journal_no AS VoucherNumber,
            'Journal Entry' AS VoucherType,
            'JE' AS TransactionCode,
            'Journal Entry' AS TransactionName,
            bp.id AS PartnerId,
            bp.code AS PartnerCode,
            bp.name AS PartnerName,
            ca.account_no AS AccountCode,
            ca.account_name AS AccountName,
            ca.id AS AccountId,
            NULL AS OtherAccountId,
            CAST(je.journal_no AS NVARCHAR(50)) AS ReferenceNumber,
            CAST(je.remarks AS NVARCHAR(MAX)) AS Narration,
            SUM(ISNULL(jea.debit, 0)) AS DebitAmount,
            SUM(ISNULL(jea.credit, 0)) AS CreditAmount,
            SUM(ISNULL(jea.debit, 0) - ISNULL(jea.credit, 0)) AS NetAmount,
            SUM(ISNULL(jea.debit,0)) AS LineDebitAmount,
            SUM(ISNULL(jea.credit,0)) AS LineCreditAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineDebitAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineCreditAmount,
            NULL AS DocumentTotal,
            'journal_entry' AS SourceTable,
            je.id AS SourceDocumentId,
            je.id AS JournalEntryId,
            MIN(jea.id) AS AccountingEntryId,
            NULL AS ReconciliationStatus,
            je.document_date AS SortDate,
            je.posting_date AS SortPostingDate,
            je.journal_no AS SortVoucherNumber,
            je.id AS SortDocumentId
        FROM journal_entry je
        INNER JOIN journal_entry_accounting jea ON je.id = jea.journal_id
        LEFT JOIN chart_accounts ca ON jea.gl_account_id = ca.id
        INNER JOIN businesspartners bp ON jea.gl_account_id = bp.id
        WHERE 
            je.origin = 'JE'
            AND jea.remarks IS NOT NULL
            AND (
                UPPER(CONVERT(NVARCHAR(MAX), jea.remarks)) LIKE '%CUSTOMER%' 
                OR UPPER(CONVERT(NVARCHAR(MAX), jea.remarks)) LIKE '%VENDOR%' 
                OR UPPER(CONVERT(NVARCHAR(MAX), jea.remarks)) LIKE '%SUPPLIER%'
            )
        GROUP BY
            je.document_date, je.posting_date, je.due_date, je.journal_no,
            ca.account_no, ca.account_name, ca.id,
            CAST(je.remarks AS NVARCHAR(MAX)), je.id,
            bp.id, bp.code, bp.name

        UNION ALL

        -- Contra Entry (CE)
        SELECT
            c.document_date AS DocumentDate,
            c.posting_date AS PostingDate,
            c.due_date AS DueDate,
            c.contra_no AS VoucherNumber,
            'Contra Entry' AS VoucherType,
            'CE' AS TransactionCode,
            'Contra Entry' AS TransactionName,
            NULL AS PartnerId,
            NULL AS PartnerCode,
            NULL AS PartnerName,
            ca.account_no AS AccountCode,
            ca.account_name AS AccountName,
            ca.id AS AccountId,
            NULL AS OtherAccountId,
            CAST(c.contra_no AS NVARCHAR(50)) AS ReferenceNumber,
            CAST(c.remarks AS NVARCHAR(MAX)) AS Narration,
            SUM(CASE WHEN cva.AccountId IS NOT NULL THEN ISNULL(cacc.debit,0)  ELSE 0 END) AS DebitAmount,
            SUM(CASE WHEN cva.AccountId IS NOT NULL THEN ISNULL(cacc.credit,0) ELSE 0 END) AS CreditAmount,
            SUM(CASE WHEN cva.AccountId IS NOT NULL THEN ISNULL(cacc.debit,0) - ISNULL(cacc.credit,0) ELSE 0 END) AS NetAmount,
            SUM(ISNULL(cacc.debit,0)) AS LineDebitAmount,
            SUM(ISNULL(cacc.credit,0)) AS LineCreditAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineDebitAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineCreditAmount,
            NULL AS DocumentTotal,
            'contra' AS SourceTable,
            c.id AS SourceDocumentId,
            c.id AS JournalEntryId,
            MIN(cacc.id) AS AccountingEntryId,
            NULL AS ReconciliationStatus,
            c.document_date AS SortDate,
            c.posting_date AS SortPostingDate,
            c.contra_no AS SortVoucherNumber,
            c.id AS SortDocumentId
        FROM contra c
        INNER JOIN contra_accounting cacc ON c.id = cacc.contra_id
        INNER JOIN chart_accounts ca ON cacc.gl_account_id = ca.id
        LEFT JOIN #CustomerVendorAccounts cva ON cacc.gl_account_id = cva.AccountId
        WHERE c.is_active = 1
        GROUP BY
            c.document_date, c.posting_date, c.due_date, c.contra_no,
            ca.account_no, ca.account_name, ca.id,
            CAST(c.remarks AS NVARCHAR(MAX)), c.id

        UNION ALL

        -- Business Partner Opening Balance (BOB)
        SELECT
            bo.document_date AS DocumentDate,
            bo.posting_date AS PostingDate,
            boi.due_date AS DueDate,
            je.journal_no AS VoucherNumber,
            'BP Opening Balance' AS VoucherType,
            'BOB' AS TransactionCode,
            'BP Opening Balance' AS TransactionName,
            boi.bp_id AS PartnerId,
            boi.bp_code AS PartnerCode,
            boi.bp_name AS PartnerName,
            bo.opening_balance_account_no AS AccountCode,
            bo.opening_balance_account_name AS AccountName,
            bo.opening_balance_account_id AS AccountId,
            NULL AS OtherAccountId,
            CAST(boi.invoice_no AS NVARCHAR(50)) AS ReferenceNumber,
            CAST(ISNULL(boi.remarks, bo.remarks) AS NVARCHAR(MAX)) AS Narration,
            CASE WHEN boi.opening_balance > 0 THEN boi.opening_balance ELSE 0 END AS DebitAmount,
            CASE WHEN boi.opening_balance < 0 THEN ABS(boi.opening_balance) ELSE 0 END AS CreditAmount,
            boi.opening_balance AS NetAmount,
            CASE WHEN boi.opening_balance > 0 THEN boi.opening_balance ELSE 0 END AS LineDebitAmount,
            CASE WHEN boi.opening_balance < 0 THEN ABS(boi.opening_balance) ELSE 0 END AS LineCreditAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineDebitAmount,
            CAST(0 AS DECIMAL(18,3)) AS OtherLineCreditAmount,
            boi.opening_balance AS DocumentTotal,
            'bp_opening' AS SourceTable,
            boi.id AS SourceDocumentId,
            bo.journal_id AS JournalEntryId,
            NULL AS AccountingEntryId,
            NULL AS ReconciliationStatus,
            bo.document_date AS SortDate,
            bo.posting_date AS SortPostingDate,
            je.journal_no AS SortVoucherNumber,
            boi.id AS SortDocumentId
        FROM bp_opening_items boi
        INNER JOIN bp_opening bo ON boi.bp_opening_id = bo.id
        LEFT JOIN journal_entry je ON bo.journal_id = je.id
        WHERE bo.is_active = 1
    ) AS nt_src;

    -- =====================================================================
    -- 4. Get BP Opening Balance ANCHOR (STRICTLY BEFORE FromDate)
    --    FIX: changed <= to <  so the anchor never sits ON the FromDate
    --    itself. Otherwise, when FromDate advances onto the anchor's own
    --    date, the anchor keeps being re-selected and the balance appears
    --    "frozen" instead of moving forward with new transactions.
    -- =====================================================================

    IF @ViewMode = 'Partner'
	BEGIN
		WITH BPOpeningBalances AS (
        SELECT
            bod.bp_id AS PartnerId,
            bod.opening_balance AS OpeningBalance,
            CASE @DateType
                WHEN 'Document Date' THEN bo.document_date
                WHEN 'Posting Date' THEN bo.posting_date
                WHEN 'Due Date' THEN bod.due_date
                ELSE bo.document_date
            END AS AnchorDate,
            ROW_NUMBER() OVER (
                PARTITION BY bod.bp_id
                ORDER BY
                    CASE @DateType
                        WHEN 'Document Date' THEN bo.document_date
                        WHEN 'Posting Date' THEN bo.posting_date
                        WHEN 'Due Date' THEN bod.due_date
                        ELSE bo.document_date
                    END DESC
            ) AS rn
        FROM bp_opening_items bod
        INNER JOIN bp_opening bo ON bod.bp_opening_id = bo.id
        WHERE bo.is_active = 1
            AND (
                (@DateType = 'Document Date' AND bo.document_date < @FromDate)
                OR (@DateType = 'Posting Date' AND bo.posting_date < @FromDate)
                OR (@DateType = 'Due Date' AND bod.due_date < @FromDate)
            )
    ),


     -- =====================================================================
    -- 5. Most recent BP Opening Balance (anchor) per partner
    -- =====================================================================

    LatestBPOpeningBalances AS (
        SELECT PartnerId, OpeningBalance, AnchorDate
        FROM BPOpeningBalances
        WHERE rn = 1
    ),

   -- =====================================================================
    -- 6. Unified per-partner ledger: anchor opening balance + every
    --    qualifying transaction, so we can compute ONE continuous running
    --    balance instead of an anchor+gap split (which was silently
    --    resolving to 0 and freezing the opening balance).
    -- =====================================================================

    UnifiedPartnerLedger AS (
        -- the BP Opening anchor itself, as a synthetic "day zero" entry
        SELECT
            lob.PartnerId,
            lob.AnchorDate AS EventDate,
            lob.OpeningBalance AS NetAmount,
            0 AS SortPriority          -- anchor sorts before same-day txns
        FROM LatestBPOpeningBalances lob

        UNION ALL

        -- every transaction that would ever affect this partner's balance,
        -- same filters as FilteredTransactions, but with NO date-range cap
        SELECT
            nt.PartnerId,
            CASE @DateType
                WHEN 'Document Date' THEN nt.DocumentDate
                WHEN 'Posting Date'  THEN nt.PostingDate
                WHEN 'Due Date'      THEN nt.DueDate
                ELSE nt.DocumentDate
            END AS EventDate,
            nt.NetAmount,
            1 AS SortPriority
        FROM #NormalizedTransactions nt
        WHERE nt.PartnerId IS NOT NULL
            AND nt.SourceTable <> 'bp_opening'
            AND (@BusinessPartnerCode IS NULL OR nt.PartnerCode = @BusinessPartnerCode)
            AND (@BusinessPartnerName IS NULL OR nt.PartnerName LIKE '%' + @BusinessPartnerName + '%')
            AND (NOT EXISTS (SELECT 1 FROM @PartnerIds) OR nt.PartnerId IN (SELECT Id FROM @PartnerIds))
            AND (@AccountCode IS NULL OR EXISTS (SELECT 1 FROM @AccountIds) OR nt.AccountCode = @AccountCode)
            AND (@AccountName IS NULL OR EXISTS (SELECT 1 FROM @AccountIds) OR nt.AccountName LIKE '%' + @AccountName + '%')
            AND (NOT EXISTS (SELECT 1 FROM @AccountIds) OR nt.AccountId IN (SELECT Id FROM @AccountIds) OR nt.OtherAccountId IN (SELECT Id FROM @AccountIds))
            AND (@TransactionCode IS NULL OR nt.TransactionCode = @TransactionCode)
            AND (@TransactionName IS NULL OR nt.TransactionName LIKE '%' + @TransactionName + '%')
            AND (NOT EXISTS (SELECT 1 FROM @TransactionCodeList) OR nt.TransactionCode IN (SELECT Code FROM @TransactionCodeList))
            AND (@VoucherType IS NULL OR nt.VoucherType = @VoucherType)
    ),

    -- Collapse same partner+date+priority rows into ONE row first, so the
    -- running-sum window function never has to break a tie between rows
    -- that share an EventDate (e.g. an invoice's multiple GL lines, where
    -- only one line carries the real NetAmount and the rest are 0). Ties
    -- there previously let the engine pick a row with a partial running
    -- total, freezing the opening balance.
    UnifiedPartnerLedgerAgg AS (
        SELECT PartnerId, EventDate, SortPriority, SUM(NetAmount) AS NetAmount
        FROM UnifiedPartnerLedger
        GROUP BY PartnerId, EventDate, SortPriority
    ),

    -- running total across the WHOLE history per partner (anchor included)
    UnifiedRunningBalance AS (
        SELECT
            PartnerId,
            EventDate,
            SortPriority,
            SUM(NetAmount) OVER (
                PARTITION BY PartnerId
                ORDER BY EventDate, SortPriority
                ROWS UNBOUNDED PRECEDING
            ) AS RunningTotal
        FROM UnifiedPartnerLedgerAgg
    ),

    -- =====================================================================
    -- 7. Opening Balance = running total of the LAST event strictly
    --    before @FromDate. This is literally "yesterday's closing balance",
    --    which is what advances correctly as FromDate moves forward.
    -- =====================================================================

    OpeningBalances AS (
        SELECT PartnerId, RunningTotal AS OpeningBalance
        FROM (
            SELECT
                PartnerId,
                RunningTotal,
                ROW_NUMBER() OVER (PARTITION BY PartnerId ORDER BY EventDate DESC, SortPriority DESC) AS rn
            FROM UnifiedRunningBalance
            WHERE EventDate < @FromDate
        ) x
        WHERE rn = 1
    ),

    -- =====================================================================
    -- 8. Filter Transactions (for the date range)
    -- =====================================================================

    FilteredTransactions AS (
    SELECT *
    FROM #NormalizedTransactions
    WHERE 1 = 1
            AND (DebitAmount <> 0 OR CreditAmount <> 0 OR ReconciliationStatus IS NOT NULL)
            AND PartnerId IS NOT NULL
            AND (
                (@DateType = 'Document Date' AND DocumentDate BETWEEN @FromDate AND @ToDate)
                OR (@DateType = 'Posting Date' AND PostingDate BETWEEN @FromDate AND @ToDate)
                OR (@DateType = 'Due Date' AND DueDate BETWEEN @FromDate AND @ToDate)
            )
            AND (@BusinessPartnerCode IS NULL OR PartnerCode = @BusinessPartnerCode)
            AND (@BusinessPartnerName IS NULL OR EXISTS (SELECT 1 FROM @PartnerIds) OR PartnerName LIKE '%' + @BusinessPartnerName + '%')
            AND (NOT EXISTS (SELECT 1 FROM @PartnerIds) OR PartnerId IN (SELECT Id FROM @PartnerIds))
            AND (@AccountCode IS NULL OR EXISTS (SELECT 1 FROM @AccountIds) OR AccountCode = @AccountCode)
            AND (@AccountName IS NULL OR EXISTS (SELECT 1 FROM @AccountIds) OR AccountName LIKE '%' + @AccountName + '%')
            AND (NOT EXISTS (SELECT 1 FROM @AccountIds) OR AccountId IN (SELECT Id FROM @AccountIds) OR OtherAccountId IN (SELECT Id FROM @AccountIds))
            AND (@TransactionCode IS NULL OR TransactionCode = @TransactionCode)
            AND (@TransactionName IS NULL OR TransactionName LIKE '%' + @TransactionName + '%')
            AND (
                NOT EXISTS (SELECT 1 FROM @TransactionCodeList) 
                OR TransactionCode IN (SELECT Code FROM @TransactionCodeList)
            )
            AND (@VoucherType IS NULL OR VoucherType = @VoucherType)
    ),

    -- =====================================================================
    -- 9. Add Opening Balance to Transactions
    -- =====================================================================

    TransactionsWithOpeningBalance AS (
        SELECT 
            ft.*,
            ISNULL(ob.OpeningBalance, 0) AS OpeningBalance
        FROM FilteredTransactions ft
        LEFT JOIN OpeningBalances ob ON ft.PartnerId = ob.PartnerId
    ),

    -- =====================================================================
    -- 10. Calculate Running Balance
    -- =====================================================================

    TransactionsWithRunningBalance AS (
        SELECT
            *,
            OpeningBalance +
            SUM(ISNULL(NetAmount, 0))
            OVER (
                PARTITION BY PartnerId
                ORDER BY
                    SortDate,
                    SortPostingDate,
                    SortVoucherNumber,
                    SortDocumentId
                ROWS UNBOUNDED PRECEDING
            ) AS RunningBalance
        FROM TransactionsWithOpeningBalance
    )

    -- =====================================================================
    -- 11. Final Output
    -- =====================================================================

    SELECT
        DocumentDate,
        PostingDate,
        DueDate,
        VoucherNumber,
        VoucherType,
        TransactionCode,
        TransactionName,
        PartnerId,
        PartnerCode,
        PartnerName,
        AccountCode,
        AccountName,
        ReferenceNumber,
        Narration,
        ISNULL(DebitAmount, 0) AS DebitAmount,
        ISNULL(CreditAmount, 0) AS CreditAmount,
        ISNULL(NetAmount, 0) AS NetAmount,
        DocumentTotal,
        ISNULL(OpeningBalance, 0) AS OpeningBalance,
        ISNULL(RunningBalance, 0) AS RunningBalance,
        SourceTable,
        SourceDocumentId,
        JournalEntryId,
        AccountingEntryId,
        ReconciliationStatus
    FROM TransactionsWithRunningBalance
    ORDER BY
        SortDate,
        SortPostingDate,
        SortVoucherNumber,
        SortDocumentId;
END  -- end IF @ViewMode = 'Partner'
ELSE
BEGIN
    ;WITH AccountLines AS (
        -- Every GL line posted directly to a selected account — the same
        -- source the working "G/L Account Ledger" popup uses (151 records).
        -- No PartnerId/AR-leg assumption anywhere in this branch.
        SELECT
            jea.gl_account_id AS AccountId,
            ca.account_no AS AccountCode,
            ca.account_name AS AccountName,
            COALESCE(oa.OffsetAccountCode, bpoa.BpOffsetCode) AS OffsetAccountCode,
            COALESCE(oa.OffsetAccountName, bpoa.BpOffsetName) AS OffsetAccountName,
                        COALESCE(
                CASE WHEN je.origin = 'OP' THEN op_al.document_date END,
                CASE WHEN je.origin = 'IP' THEN ip_al.document_date END,
                je.document_date
            ) AS DocumentDate,
            je.posting_date AS PostingDate,
            je.due_date AS DueDate,
            je.journal_no AS VoucherNumber,
            je.origin AS TransactionCode,
            CASE je.origin
                WHEN 'SI' THEN 'Sales Invoice'
                WHEN 'SAP' THEN 'Sales Advance Payment'
                WHEN 'SCM' THEN 'Sales Credit Memo'
                WHEN 'PI' THEN 'Purchase Invoice'
                WHEN 'PCM' THEN 'Purchase Credit Memo'
                WHEN 'IP' THEN 'Incoming Payment'
                WHEN 'OP' THEN 'Outgoing Payment'
                WHEN 'JE' THEN 'Journal Entry'
                ELSE je.origin
            END AS TransactionName,
            CASE je.origin WHEN 'SI' THEN 'Sales Invoice' WHEN 'SAP' THEN 'Sales Advance Payment'
                 WHEN 'SCM' THEN 'Sales Credit Memo' WHEN 'PI' THEN 'Purchase Invoice'
                 WHEN 'PCM' THEN 'Purchase Credit Memo' WHEN 'IP' THEN 'Incoming Payment'
                 WHEN 'OP' THEN 'Outgoing Payment' WHEN 'JE' THEN 'Journal Entry'
                 ELSE je.origin END AS VoucherType,
            bpoa.BpCode AS PartnerCode,
            bpoa.BpName AS PartnerName,
            CAST(je.origin_no AS NVARCHAR(50)) AS ReferenceNumber,
            CASE je.origin
                WHEN 'OP' THEN CAST(op_al.outgoing_no AS NVARCHAR(50))
                WHEN 'IP' THEN CAST(ip_al.incoming_no AS NVARCHAR(50))
                ELSE CAST(je.origin_no AS NVARCHAR(50))
            END AS DisplayDocNo,
            COALESCE(
                CASE WHEN je.origin = 'OP' THEN op_al.remarks END,
                CASE WHEN je.origin = 'IP' THEN ip_al.remarks END,
                je.remarks
            ) AS Narration,
            ISNULL(jea.debit,0) AS DebitAmount,
            ISNULL(jea.credit,0) AS CreditAmount,
            ISNULL(jea.debit,0) - ISNULL(jea.credit,0) AS NetAmount,
            'journal_entry' AS SourceTable,
            je.id AS SourceDocumentId,
            je.id AS JournalEntryId,
                        COALESCE(
                CASE WHEN je.origin = 'OP' THEN op_al.document_date END,
                CASE WHEN je.origin = 'IP' THEN ip_al.document_date END,
                je.document_date
            ) AS SortDate,
            je.posting_date AS SortPostingDate,
            je.journal_no AS SortVoucherNumber,
            jea.id AS SortDocumentId
        FROM journal_entry je
        INNER JOIN journal_entry_accounting jea ON jea.journal_id = je.id
        LEFT JOIN chart_accounts ca ON ca.id = jea.gl_account_id
        LEFT JOIN outgoing_payments op_al ON je.origin = 'OP' AND je.origin_no = op_al.id
        LEFT JOIN incoming_payments ip_al ON je.origin = 'IP' AND je.origin_no = ip_al.id
        OUTER APPLY (
            SELECT TOP 1
                ca2.account_no   AS OffsetAccountCode,
                ca2.account_name AS OffsetAccountName
            FROM journal_entry_accounting jea2
            LEFT JOIN chart_accounts ca2 ON ca2.id = jea2.gl_account_id
            WHERE jea2.journal_id = je.id
              AND jea2.gl_account_id <> jea.gl_account_id
            ORDER BY jea2.id
        ) oa
        OUTER APPLY (
            -- Fallback: IP/OP counter-party has no second GL line in
            -- journal_entry_accounting; the "offset" is the business
            -- partner's AR/AP control account instead. Also carries the
            -- BP code/name through, so Account-mode rows can show which
            -- partner the payment belongs to (same data Partner mode
            -- already exposes for these transactions).
            SELECT TOP 1 ca_bp.account_no AS BpOffsetCode, ca_bp.account_name AS BpOffsetName,
                   bp_bp.code AS BpCode, bp_bp.name AS BpName
            FROM incoming_payments ip_bp
            INNER JOIN businesspartners bp_bp ON bp_bp.id = ip_bp.vendor_id
            LEFT JOIN chart_accounts ca_bp ON ca_bp.id = bp_bp.accounts_receivable_id
            WHERE je.origin = 'IP' AND je.origin_no = ip_bp.id

            UNION ALL

            SELECT TOP 1 ca_bp2.account_no, ca_bp2.account_name,
                   bp_bp2.code, bp_bp2.name
            FROM outgoing_payments op_bp
            INNER JOIN businesspartners bp_bp2 ON bp_bp2.id = op_bp.vendor_id
            LEFT JOIN chart_accounts ca_bp2 ON ca_bp2.id = bp_bp2.accounts_receivable_id
            WHERE je.origin = 'OP' AND je.origin_no = op_bp.id
        ) bpoa
        --WHERE je.is_active = 1
          --AND jea.gl_account_id IN (SELECT Id FROM @AccountIds)
          WHERE je.is_active = 1
            AND jea.gl_account_id IN (SELECT Id FROM @AccountIds)
            AND NOT (je.origin = 'IP' AND ip_al.id IS NOT NULL AND ISNULL(ip_al.transaction_no, je.id) <> je.id)
            AND NOT (je.origin = 'OP' AND op_al.id IS NOT NULL AND ISNULL(op_al.transaction_no, je.id) <> je.id)

        UNION ALL

        -- Contra Entries (bank/cash transfers) — excluded entirely from
        -- Partner mode by design, but a legitimate leg of an account ledger.
        SELECT
            cacc.gl_account_id AS AccountId,
            ca.account_no AS AccountCode,
            ca.account_name AS AccountName,
            oa2.OffsetAccountCode AS OffsetAccountCode,
            oa2.OffsetAccountName AS OffsetAccountName,
            c.document_date AS DocumentDate,
            c.posting_date AS PostingDate,
            c.due_date AS DueDate,
            c.contra_no AS VoucherNumber,
            'CE' AS TransactionCode,
            'Contra Entry' AS TransactionName,
            'Contra Entry' AS VoucherType,
            NULL AS PartnerCode,
            NULL AS PartnerName,
            CAST(c.contra_no AS NVARCHAR(50)) AS ReferenceNumber,
            CAST(c.contra_no AS NVARCHAR(50)) AS DisplayDocNo,
            c.remarks AS Narration,
            ISNULL(cacc.debit,0) AS DebitAmount,
            ISNULL(cacc.credit,0) AS CreditAmount,
            ISNULL(cacc.debit,0) - ISNULL(cacc.credit,0) AS NetAmount,
            'contra' AS SourceTable,
            c.id AS SourceDocumentId,
            c.id AS JournalEntryId,
            c.document_date AS SortDate,
            c.posting_date AS SortPostingDate,
            c.contra_no AS SortVoucherNumber,
            cacc.id AS SortDocumentId
        FROM contra c
        INNER JOIN contra_accounting cacc ON cacc.contra_id = c.id
        LEFT JOIN chart_accounts ca ON ca.id = cacc.gl_account_id
        OUTER APPLY (
            SELECT TOP 1
                ca3.account_no   AS OffsetAccountCode,
                ca3.account_name AS OffsetAccountName
            FROM contra_accounting cacc2
            LEFT JOIN chart_accounts ca3 ON ca3.id = cacc2.gl_account_id
            WHERE cacc2.contra_id = c.id
              AND cacc2.gl_account_id <> cacc.gl_account_id
            ORDER BY cacc2.id
        ) oa2
        WHERE c.is_active = 1
          AND cacc.gl_account_id IN (SELECT Id FROM @AccountIds)
    ),
    AccountLedgerFiltered AS (
        SELECT * FROM AccountLines al
        WHERE
            (
                (@DateType = 'Document Date' AND al.DocumentDate BETWEEN @FromDate AND @ToDate)
                OR (@DateType = 'Posting Date' AND al.PostingDate BETWEEN @FromDate AND @ToDate)
                OR (@DateType = 'Due Date' AND al.DueDate BETWEEN @FromDate AND @ToDate)
            )
            AND (@TransactionCode IS NULL OR al.TransactionCode = @TransactionCode)
            AND (@TransactionName IS NULL OR al.TransactionName LIKE '%' + @TransactionName + '%')
            AND (NOT EXISTS (SELECT 1 FROM @TransactionCodeList) OR al.TransactionCode IN (SELECT Code FROM @TransactionCodeList))
            AND (@VoucherType IS NULL OR al.VoucherType = @VoucherType)
    ),
        AccountOpening AS (
        -- Sum of everything posted to the account strictly BEFORE FromDate
        SELECT
            al.AccountId,
            SUM(al.NetAmount) AS OpeningBalance
        FROM AccountLines al
        WHERE
            (@DateType = 'Document Date' AND al.DocumentDate < @FromDate)
            OR (@DateType = 'Posting Date' AND al.PostingDate < @FromDate)
            OR (@DateType = 'Due Date' AND al.DueDate < @FromDate)
        GROUP BY al.AccountId
    ),
    AccountRunningBalance AS (
        SELECT alf.*,
            ISNULL(ao.OpeningBalance, 0) AS OpeningBalance,
            ISNULL(ao.OpeningBalance, 0) +
            SUM(alf.NetAmount) OVER (
                PARTITION BY alf.AccountId
                ORDER BY alf.SortDate, alf.SortPostingDate, alf.SortVoucherNumber, alf.SortDocumentId
                ROWS UNBOUNDED PRECEDING
            ) AS RunningBalance
        FROM AccountLedgerFiltered alf
        LEFT JOIN AccountOpening ao ON ao.AccountId = alf.AccountId
    )
    SELECT
        DocumentDate, PostingDate, DueDate, VoucherNumber, VoucherType,
        TransactionCode, TransactionName, PartnerCode, PartnerName,
        AccountId, AccountCode, AccountName,
        OffsetAccountCode, OffsetAccountName,
        ReferenceNumber, DisplayDocNo, Narration,
        ISNULL(DebitAmount,0) AS DebitAmount,
        ISNULL(CreditAmount,0) AS CreditAmount,
        ISNULL(NetAmount,0) AS NetAmount,
        ISNULL(OpeningBalance, 0) AS OpeningBalance,
        ISNULL(RunningBalance,0) AS RunningBalance,
        SourceTable, SourceDocumentId, JournalEntryId
    FROM AccountRunningBalance
    ORDER BY SortDate, SortPostingDate, SortVoucherNumber, SortDocumentId;
END  -- end IF @ViewMode = 'Account'
-- Clean up temp tables
DROP TABLE #CustomerVendorAccounts;
DROP TABLE #NormalizedTransactions;

END;


----------------------------------------------------------------------------------------------------

-- Add cancel_remarks to incoming_payments
ALTER TABLE incoming_payments 
ADD cancel_remarks NVARCHAR(MAX) NULL;
-- Add cancel_remarks to outgoing_payments
ALTER TABLE outgoing_payments 
ADD cancel_remarks NVARCHAR(MAX) NULL;

------------------------------------------------

ALTER TABLE purchase_orders ADD branch_showroom_id INT NULL;
ALTER TABLE purchase_receipt ADD branch_showroom_id INT NULL;
ALTER TABLE purchase_invoice ADD branch_showroom_id INT NULL;


----------------------------------------------------------------------

CREATE OR ALTER PROCEDURE [dbo].[sp_InsertItemsFromExcel]
    @records NVARCHAR(MAX),
    @user_id INT,
    @success_count INT OUTPUT,
    @error_count INT OUTPUT,
    @results_json NVARCHAR(MAX) OUTPUT
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @success INT = 0;
    DECLARE @error INT = 0;

    -- Results table to store row-by-row status
    DECLARE @results TABLE (
        row_number INT,
        status NVARCHAR(20),
        item_id INT,
        error_message NVARCHAR(500),
        item_no NVARCHAR(255),
        description NVARCHAR(500),
        item_group NVARCHAR(255),
        sub_group_1 NVARCHAR(255),
        sub_group_2 NVARCHAR(255),
        sub_group_3 NVARCHAR(255),
        hsn_code NVARCHAR(50),
        msdc NVARCHAR(255),
        manufacturer NVARCHAR(255),
        manage_item_by NVARCHAR(255),
        preferred_vendor NVARCHAR(255),
        uom_code NVARCHAR(50),
        unit_price DECIMAL(18,2),
        installation_required BIT,
        price_list NVARCHAR(255),
        p_uom_name NVARCHAR(255),
        s_uom_name NVARCHAR(255)
    );

    DECLARE @index INT = 0;
    DECLARE @total INT;
    DECLARE @item_no NVARCHAR(255);
    DECLARE @description NVARCHAR(500);
    DECLARE @item_group NVARCHAR(255);
    DECLARE @sub_group_1 NVARCHAR(255);
    DECLARE @sub_group_2 NVARCHAR(255);
    DECLARE @sub_group_3 NVARCHAR(255);
    DECLARE @hsn_code_val NVARCHAR(50);
    DECLARE @msdc_val NVARCHAR(255);
    DECLARE @manufacturer NVARCHAR(255);
    DECLARE @manage_item_by NVARCHAR(255);
    DECLARE @preferred_vendor NVARCHAR(255);
    DECLARE @uom_code NVARCHAR(50);
    DECLARE @unit_price DECIMAL(18,2);
    DECLARE @installation_required BIT;
    DECLARE @price_list_val NVARCHAR(255);
    DECLARE @p_uom_val NVARCHAR(255);
    DECLARE @s_uom_val NVARCHAR(255);
    DECLARE @item_listed NVARCHAR(50);
    DECLARE @i_gl_account_id INT;
    DECLARE @error_msg NVARCHAR(500);

    -- Staging table parsed from incoming JSON
    DECLARE @jsonTable TABLE (
        row_num INT IDENTITY(1,1),
        item_no NVARCHAR(255),
        description NVARCHAR(500),
        item_group NVARCHAR(255),
        sub_group_1 NVARCHAR(255),
        sub_group_2 NVARCHAR(255),
        sub_group_3 NVARCHAR(255),
        hsn_code NVARCHAR(50),
        msdc NVARCHAR(255),
        manufacturer NVARCHAR(255),
        manage_item_by NVARCHAR(255),
        preferred_vendor NVARCHAR(255),
        uom_code NVARCHAR(50),
        unit_price DECIMAL(18,2),
        installation_required BIT,
        price_list NVARCHAR(255),
        p_uom_name NVARCHAR(255),
        s_uom_name NVARCHAR(255),
        item_listed NVARCHAR(50),
        i_gl_account_id INT
    );

    INSERT INTO @jsonTable (
        item_no, description, item_group, sub_group_1, sub_group_2, sub_group_3,
        hsn_code, msdc, manufacturer, manage_item_by, preferred_vendor, uom_code,
        unit_price, installation_required, price_list, p_uom_name, s_uom_name,
        item_listed, i_gl_account_id
    )
    SELECT
        JSON_VALUE(value, '$.item_no'),
        JSON_VALUE(value, '$.description'),
        JSON_VALUE(value, '$.item_group'),
        JSON_VALUE(value, '$.sub_group_1'),
        JSON_VALUE(value, '$.sub_group_2'),
        JSON_VALUE(value, '$.sub_group_3'),
        JSON_VALUE(value, '$.hsn_code'),
        JSON_VALUE(value, '$.msdc'),
        JSON_VALUE(value, '$.manufacturer'),
        JSON_VALUE(value, '$.manage_item_by'),
        JSON_VALUE(value, '$.preferred_vendor'),
        JSON_VALUE(value, '$.uom_code'),
        TRY_CAST(JSON_VALUE(value, '$.unit_price') AS DECIMAL(18,2)),
        ISNULL(TRY_CAST(JSON_VALUE(value, '$.installation_required') AS BIT), 0),
        JSON_VALUE(value, '$.price_list'),
        JSON_VALUE(value, '$.p_uom_name'),
        JSON_VALUE(value, '$.s_uom_name'),
        ISNULL(JSON_VALUE(value, '$.item_listed'), '1,2,3'),
        ISNULL(TRY_CAST(JSON_VALUE(value, '$.i_gl_account_id') AS INT), 2)
    FROM OPENJSON(@records);

    SET @total = (SELECT COUNT(*) FROM @jsonTable);

    WHILE @index < @total
    BEGIN
        SET @index = @index + 1;
        SET @error_msg = NULL;

        BEGIN TRY
            SELECT
                @item_no = item_no,
                @description = description,
                @item_group = item_group,
                @sub_group_1 = sub_group_1,
                @sub_group_2 = sub_group_2,
                @sub_group_3 = sub_group_3,
                @hsn_code_val = hsn_code,
                @msdc_val = msdc,
                @manufacturer = manufacturer,
                @manage_item_by = manage_item_by,
                @preferred_vendor = preferred_vendor,
                @uom_code = uom_code,
                @unit_price = unit_price,
                @installation_required = installation_required,
                @price_list_val = price_list,
                @p_uom_val = p_uom_name,
                @s_uom_val = s_uom_name,
                @item_listed = item_listed,
                @i_gl_account_id = i_gl_account_id
            FROM @jsonTable
            WHERE row_num = @index;

            -- 1. Validate required fields
            IF @item_no IS NULL OR LTRIM(RTRIM(@item_no)) = ''
            BEGIN
                SET @error_msg = 'Item No is required';
                INSERT INTO @results (row_number, status, error_message, item_no, description, item_group, sub_group_1, sub_group_2, sub_group_3, hsn_code, msdc, manufacturer, manage_item_by, preferred_vendor, uom_code, unit_price, installation_required, price_list, p_uom_name, s_uom_name)
                VALUES (@index, 'ERROR', @error_msg, @item_no, @description, @item_group, @sub_group_1, @sub_group_2, @sub_group_3, @hsn_code_val, @msdc_val, @manufacturer, @manage_item_by, @preferred_vendor, @uom_code, @unit_price, @installation_required, @price_list_val, @p_uom_val, @s_uom_val);
                SET @error = @error + 1;
                CONTINUE;
            END

            IF @description IS NULL OR LTRIM(RTRIM(@description)) = ''
            BEGIN
                SET @error_msg = 'Description is required';
                INSERT INTO @results (row_number, status, error_message, item_no, description, item_group, sub_group_1, sub_group_2, sub_group_3, hsn_code, msdc, manufacturer, manage_item_by, preferred_vendor, uom_code, unit_price, installation_required, price_list, p_uom_name, s_uom_name)
                VALUES (@index, 'ERROR', @error_msg, @item_no, @description, @item_group, @sub_group_1, @sub_group_2, @sub_group_3, @hsn_code_val, @msdc_val, @manufacturer, @manage_item_by, @preferred_vendor, @uom_code, @unit_price, @installation_required, @price_list_val, @p_uom_val, @s_uom_val);
                SET @error = @error + 1;
                CONTINUE;
            END

            IF @unit_price IS NOT NULL AND @unit_price < 0
            BEGIN
                SET @error_msg = 'Unit Price cannot be negative';
                INSERT INTO @results (row_number, status, error_message, item_no, description, item_group, sub_group_1, sub_group_2, sub_group_3, hsn_code, msdc, manufacturer, manage_item_by, preferred_vendor, uom_code, unit_price, installation_required, price_list, p_uom_name, s_uom_name)
                VALUES (@index, 'ERROR', @error_msg, @item_no, @description, @item_group, @sub_group_1, @sub_group_2, @sub_group_3, @hsn_code_val, @msdc_val, @manufacturer, @manage_item_by, @preferred_vendor, @uom_code, @unit_price, @installation_required, @price_list_val, @p_uom_val, @s_uom_val);
                SET @error = @error + 1;
                CONTINUE;
            END

            -- 2. Duplicate validation: against existing database records
            DECLARE @exists BIT;
            SELECT @exists = CASE
                WHEN EXISTS (SELECT 1 FROM items WHERE LTRIM(RTRIM(item_no)) = LTRIM(RTRIM(@item_no)))
                THEN 1 ELSE 0
            END;

            IF @exists = 1
            BEGIN
                SET @error_msg = CONCAT('Duplicate record: Item with Item No ''', @item_no, ''' already exists');
                INSERT INTO @results (row_number, status, error_message, item_no, description, item_group, sub_group_1, sub_group_2, sub_group_3, hsn_code, msdc, manufacturer, manage_item_by, preferred_vendor, uom_code, unit_price, installation_required, price_list, p_uom_name, s_uom_name)
                VALUES (@index, 'DUPLICATE', @error_msg, @item_no, @description, @item_group, @sub_group_1, @sub_group_2, @sub_group_3, @hsn_code_val, @msdc_val, @manufacturer, @manage_item_by, @preferred_vendor, @uom_code, @unit_price, @installation_required, @price_list_val, @p_uom_val, @s_uom_val);
                SET @error = @error + 1;
                CONTINUE;
            END

            -- 3. Duplicate validation: within the current Excel upload batch
            IF EXISTS (SELECT 1 FROM @results WHERE LTRIM(RTRIM(item_no)) = LTRIM(RTRIM(@item_no)) AND status = 'SUCCESS')
            BEGIN
                SET @error_msg = CONCAT('Duplicate record: Item No ''', @item_no, ''' duplicated in this Excel file');
                INSERT INTO @results (row_number, status, error_message, item_no, description, item_group, sub_group_1, sub_group_2, sub_group_3, hsn_code, msdc, manufacturer, manage_item_by, preferred_vendor, uom_code, unit_price, installation_required, price_list, p_uom_name, s_uom_name)
                VALUES (@index, 'DUPLICATE', @error_msg, @item_no, @description, @item_group, @sub_group_1, @sub_group_2, @sub_group_3, @hsn_code_val, @msdc_val, @manufacturer, @manage_item_by, @preferred_vendor, @uom_code, @unit_price, @installation_required, @price_list_val, @p_uom_val, @s_uom_val);
                SET @error = @error + 1;
                CONTINUE;
            END

            -- 4. Foreign key lookups
            DECLARE @item_group_id INT = NULL;
            IF @item_group IS NOT NULL AND @item_group != ''
            BEGIN
                SELECT @item_group_id = id FROM item_groups WHERE LTRIM(RTRIM(name)) = LTRIM(RTRIM(@item_group)) AND is_active = 1;
                IF @item_group_id IS NULL
                    SET @error_msg = CONCAT('Item Group not found: ', @item_group);
            END

            DECLARE @sub_group_1_id INT = NULL;
            IF @sub_group_1 IS NOT NULL AND @sub_group_1 != '' AND @error_msg IS NULL
            BEGIN
                SELECT @sub_group_1_id = id FROM sub_group_1 WHERE LTRIM(RTRIM(name)) = LTRIM(RTRIM(@sub_group_1)) AND is_active = 1;
                IF @sub_group_1_id IS NULL
                    SET @error_msg = CONCAT('Sub Group 1 not found: ', @sub_group_1);
            END

            DECLARE @sub_group_2_id INT = NULL;
            IF @sub_group_2 IS NOT NULL AND @sub_group_2 != '' AND @error_msg IS NULL
            BEGIN
                SELECT @sub_group_2_id = id FROM sub_group_2 WHERE LTRIM(RTRIM(name)) = LTRIM(RTRIM(@sub_group_2)) AND is_active = 1;
                IF @sub_group_2_id IS NULL
                    SET @error_msg = CONCAT('Sub Group 2 not found: ', @sub_group_2);
            END

            DECLARE @sub_group_3_id INT = NULL;
            IF @sub_group_3 IS NOT NULL AND @sub_group_3 != '' AND @error_msg IS NULL
            BEGIN
                SELECT @sub_group_3_id = id FROM sub_group_3 WHERE LTRIM(RTRIM(name)) = LTRIM(RTRIM(@sub_group_3)) AND is_active = 1;
                IF @sub_group_3_id IS NULL
                    SET @error_msg = CONCAT('Sub Group 3 not found: ', @sub_group_3);
            END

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
                WHERE LTRIM(RTRIM(hsn_code)) = LTRIM(RTRIM(@hsn_code_val)) AND is_active = 1;
                IF @hsn_code_id IS NULL
                    SET @error_msg = CONCAT('HSN Code not found: ', @hsn_code_val);
            END

            DECLARE @manufacturer_id INT = NULL;
            IF @manufacturer IS NOT NULL AND @manufacturer != '' AND @error_msg IS NULL
            BEGIN
                SELECT @manufacturer_id = id FROM manufacturers WHERE LTRIM(RTRIM(name)) = LTRIM(RTRIM(@manufacturer)) AND is_active = 1;
                IF @manufacturer_id IS NULL
                    SET @error_msg = CONCAT('Brand & Manufacturer not found: ', @manufacturer);
            END

            DECLARE @manage_itemby_id INT = 1; -- Default to 1 ('None')
            IF @manage_item_by IS NOT NULL AND @manage_item_by != '' AND @error_msg IS NULL
            BEGIN
                SELECT @manage_itemby_id = id FROM manage_item_by
                WHERE (LTRIM(RTRIM(name)) = LTRIM(RTRIM(@manage_item_by)) OR CAST(id AS NVARCHAR(50)) = LTRIM(RTRIM(@manage_item_by)))
                  AND is_active = 1;
                IF @manage_itemby_id IS NULL
                    SET @error_msg = CONCAT('Manage Item by not found: ', @manage_item_by);
            END

            DECLARE @preferred_vendor_id INT = NULL;
            IF @preferred_vendor IS NOT NULL AND @preferred_vendor != '' AND @error_msg IS NULL
            BEGIN
                SELECT @preferred_vendor_id = id FROM businesspartners
                WHERE (LTRIM(RTRIM(name)) = LTRIM(RTRIM(@preferred_vendor)) OR LTRIM(RTRIM(code)) = LTRIM(RTRIM(@preferred_vendor)))
                  AND code1 = 'Supplier' AND is_active = 1;
                IF @preferred_vendor_id IS NULL
                    SET @error_msg = CONCAT('Preferred Vendor not found: ', @preferred_vendor);
            END

            DECLARE @uom_group_id INT = NULL;
            IF @uom_code IS NOT NULL AND @uom_code != '' AND @error_msg IS NULL
            BEGIN
                SELECT @uom_group_id = id FROM uom_groups
                WHERE (LTRIM(RTRIM(name)) = LTRIM(RTRIM(@uom_code)) OR CAST(id AS NVARCHAR(50)) = LTRIM(RTRIM(@uom_code)))
                  AND is_active = 1;
                IF @uom_group_id IS NULL
                    SET @error_msg = CONCAT('UOM Group not found: ', @uom_code);
            END

            DECLARE @price_list_id INT = NULL;
            IF @price_list_val IS NOT NULL AND @price_list_val != '' AND @error_msg IS NULL
            BEGIN
                SELECT @price_list_id = id FROM price_list
                WHERE (LTRIM(RTRIM(name)) = LTRIM(RTRIM(@price_list_val)) OR CAST(id AS NVARCHAR(50)) = LTRIM(RTRIM(@price_list_val)))
                  AND is_active = 1;
                IF @price_list_id IS NULL
                    SET @error_msg = CONCAT('Price List not found: ', @price_list_val);
            END

            DECLARE @p_uom_name_db NVARCHAR(MAX) = NULL;
            IF @p_uom_val IS NOT NULL AND @p_uom_val != '' AND @error_msg IS NULL
            BEGIN
                DECLARE @found_p_uom_id INT = NULL;
                SELECT @found_p_uom_id = id FROM uom_groups
                WHERE (LTRIM(RTRIM(name)) = LTRIM(RTRIM(@p_uom_val)) OR CAST(id AS NVARCHAR(50)) = LTRIM(RTRIM(@p_uom_val)))
                  AND is_active = 1;
                IF @found_p_uom_id IS NULL
                    SET @error_msg = CONCAT('Purchasing UoM not found: ', @p_uom_val);
                ELSE
                    SET @p_uom_name_db = CAST(@found_p_uom_id AS NVARCHAR(50));
            END
            ELSE IF @uom_group_id IS NOT NULL
            BEGIN
                SET @p_uom_name_db = CAST(@uom_group_id AS NVARCHAR(50));
            END

            DECLARE @s_uom_name_db NVARCHAR(MAX) = NULL;
            IF @s_uom_val IS NOT NULL AND @s_uom_val != '' AND @error_msg IS NULL
            BEGIN
                DECLARE @found_s_uom_id INT = NULL;
                SELECT @found_s_uom_id = id FROM uom_groups
                WHERE (LTRIM(RTRIM(name)) = LTRIM(RTRIM(@s_uom_val)) OR CAST(id AS NVARCHAR(50)) = LTRIM(RTRIM(@s_uom_val)))
                  AND is_active = 1;
                IF @found_s_uom_id IS NULL
                    SET @error_msg = CONCAT('Sales UoM not found: ', @s_uom_val);
                ELSE
                    SET @s_uom_name_db = CAST(@found_s_uom_id AS NVARCHAR(50));
            END
            ELSE IF @uom_group_id IS NOT NULL
            BEGIN
                SET @s_uom_name_db = CAST(@uom_group_id AS NVARCHAR(50));
            END

            IF @error_msg IS NOT NULL
            BEGIN
                INSERT INTO @results (row_number, status, error_message, item_no, description, item_group, sub_group_1, sub_group_2, sub_group_3, hsn_code, msdc, manufacturer, manage_item_by, preferred_vendor, uom_code, unit_price, installation_required, price_list, p_uom_name, s_uom_name)
                VALUES (@index, 'ERROR', @error_msg, @item_no, @description, @item_group, @sub_group_1, @sub_group_2, @sub_group_3, @hsn_code_val, @msdc_val, @manufacturer, @manage_item_by, @preferred_vendor, @uom_code, @unit_price, @installation_required, @price_list_val, @p_uom_val, @s_uom_val);
                SET @error = @error + 1;
                CONTINUE;
            END

            -- 5. Insert new Item record with required defaults
            BEGIN TRANSACTION;

            DECLARE @item_id INT;

            INSERT INTO items (
                item_no, name, item_code, item_group_id, sub_group_1_id, sub_group_2_id, sub_group_3_id,
                hsn_code_id, hsn_code, hsn_description, manufacturer_id, msdc, manage_itemby_id,
                p_prefered_vendor_id, uom_group_id, unit_price,
                item_listed, installation_required, i_gl_account_id,
                price_list_id, p_uom_name, s_uom_name,
                is_active, created_by, created_at
            ) VALUES (
                @item_no, @description, 'Manual', @item_group_id, @sub_group_1_id, @sub_group_2_id, @sub_group_3_id,
                @hsn_code_id, @hsn_code_db, @hsn_description, @manufacturer_id, @msdc_val, ISNULL(@manage_itemby_id, 1),
                @preferred_vendor_id, @uom_group_id, ISNULL(@unit_price, 0),
                ISNULL(@item_listed, '1,2,3'),           -- Auto-filled: Inventory, Sales, Purchase
                ISNULL(@installation_required, 0),       -- Passed from Excel / default 0
                ISNULL(@i_gl_account_id, 2),             -- Auto-filled: 2 (Item Group)
                @price_list_id, @p_uom_name_db, @s_uom_name_db,
                1, @user_id, GETDATE()
            );

            SET @item_id = SCOPE_IDENTITY();

            COMMIT TRANSACTION;

            INSERT INTO @results (row_number, status, item_id, error_message, item_no, description, item_group, sub_group_1, sub_group_2, sub_group_3, hsn_code, msdc, manufacturer, manage_item_by, preferred_vendor, uom_code, unit_price, installation_required, price_list, p_uom_name, s_uom_name)
            VALUES (@index, 'SUCCESS', @item_id, NULL, @item_no, @description, @item_group, @sub_group_1, @sub_group_2, @sub_group_3, @hsn_code_val, @msdc_val, @manufacturer, @manage_item_by, @preferred_vendor, @uom_code, @unit_price, @installation_required, @price_list_val, @p_uom_val, @s_uom_val);
            SET @success = @success + 1;

        END TRY
        BEGIN CATCH
            IF @@TRANCOUNT > 0
                ROLLBACK TRANSACTION;

            INSERT INTO @results (row_number, status, error_message, item_no, description, item_group, sub_group_1, sub_group_2, sub_group_3, hsn_code, msdc, manufacturer, manage_item_by, preferred_vendor, uom_code, unit_price, installation_required, price_list, p_uom_name, s_uom_name)
            VALUES (@index, 'ERROR', ERROR_MESSAGE(), @item_no, @description, @item_group, @sub_group_1, @sub_group_2, @sub_group_3, @hsn_code_val, @msdc_val, @manufacturer, @manage_item_by, @preferred_vendor, @uom_code, @unit_price, @installation_required, @price_list_val, @p_uom_val, @s_uom_val);
            SET @error = @error + 1;
        END CATCH
    END

    SET @success_count = @success;
    SET @error_count = @error;

    SET @results_json = (
        SELECT
            row_number, status, item_id, error_message, item_no, description, item_group,
            sub_group_1, sub_group_2, sub_group_3, hsn_code, msdc, manufacturer, manage_item_by,
            preferred_vendor, uom_code, unit_price, installation_required, price_list, p_uom_name, s_uom_name
        FROM @results
        FOR JSON PATH
    );

    RETURN 0;
END
GO

------------------------------------------------------------------------------------------

CREATE TABLE freight_setup_company_account (
    id INT IDENTITY(1,1) PRIMARY KEY,
    freight_id INT NOT NULL,
    branch_id INT NOT NULL,
    revenue_account_id INT NOT NULL,
    is_active BIT NOT NULL DEFAULT 1,
    created_at DATETIME DEFAULT GETDATE(),
    CONSTRAINT UQ_freight_company UNIQUE (freight_id, branch_id)
);




INSERT INTO freight_setup_company_account (freight_id, branch_id, revenue_account_id)
SELECT id, 1, 2362 FROM freight_setup WHERE is_active = 1
UNION ALL
SELECT id, 2, 2363 FROM freight_setup WHERE is_active = 1;


ALTER TABLE freight_setup_company_account ALTER COLUMN revenue_account_id INT NULL;

ALTER TABLE freight_setup_company_account ADD expense_account_id INT NULL;

UPDATE freight_setup_company_account SET expense_account_id = 2397;


-----------------------------------

CREATE INDEX IX_payment_means_base_id ON payment_means (base_id);


CREATE INDEX IX_jea_gl_account ON journal_entry_accounting (gl_account_id) INCLUDE (debit, credit);

---------------------------------------------------------------------------------------------------------------------------------------------------------
CREATE TABLE faq_master (
    id INT IDENTITY(1,1) PRIMARY KEY,
    category NVARCHAR(100) NULL,
    question NVARCHAR(500) NOT NULL,
    answer NVARCHAR(MAX) NOT NULL,
    is_active TINYINT NOT NULL DEFAULT 1,
    created_by INT NULL,
    created_at DATETIME2 NOT NULL DEFAULT SYSDATETIME(),
    updated_by INT NULL,
    updated_at DATETIME2 NULL
);

---------------------------------------------------------------------------------------------------------------------------------------------------------
INSERT INTO faq_master (category, question, answer) VALUES
('Sales Enquiry', 'How to Close a Sales Enquiry?', 'Go to Tendering & Sales → Transactions → Sales Enquiry. Select the particular Sales Enquiry that you want to close. Click Edit to open the Sales Enquiry edit screen. Once the screen is loaded, right-click on the screen. Select the Close option from the menu. A confirmation message will appear. Confirm the closure. Enter the reason for closing the Sales Enquiry, if required. Click Submit. The selected Sales Enquiry will then be marked as Closed.'),
('Sales Enquiry', 'How to cancel Sales Enquiry?', 'Go to Tendering & Sales → Transactions → Sales Enquiry. Select the particular Sales Enquiry and click Edit to open the edit screen. Once the screen is loaded, right-click on the screen and select the Cancel option from the menu. A confirmation message will appear. Confirm the cancellation, enter the reason for cancellation, and click Submit. The selected Sales Enquiry will then be marked as Cancelled.');

---------------------------------------------------------------------------------------------------------------------------------------------------------
INSERT INTO faq_master (category, question, answer) VALUES

-- Sales Quotation
(N'Sales Quotation', N'How to create a Sales Quotation?',
 N'Open Sales Quotation and click Add New. Select the customer; the Branch and Sales Employee are filled automatically from the customer. Add the items with quantity and price, check the discount, tax and totals, and click Submit.'),

-- Sales Order / Delivery / Invoice
(N'Sales Order', N'How to create a Delivery from a Sales Order?',
 N'Open the Sales Order list and select the order. Use the Copy To option and choose Delivery. Check the items, quantities and warehouse on the Delivery screen, and click Submit.'),
(N'Sales Order', N'How to create a Sales Invoice from a Delivery?',
 N'Open the Delivery list and select the delivery. Use the Copy To option and choose Sales Invoice. Check the items, tax, freight and totals, and click Submit.'),
(N'Sales Order', N'How to see all the documents linked to a Sales Order?',
 N'Open the document and use the Route Map option. It shows the full chain: Business Partner, Enquiry, Quotation, Order, Delivery and Invoice, so you can see what has been created from what.'),

-- Purchase
(N'Purchase Order', N'How to create a Purchase Order?',
 N'Open Purchase Order and click Add New. Select the supplier, add the items with quantity, warehouse and price, check the totals and click Submit. If approval is required, the order goes to the approver after you submit it.'),
(N'Purchase Order', N'How to add many items to a Purchase Order from Excel?',
 N'Use the Excel upload option in the item grid of the Purchase Order. Prepare the sheet with the item code, quantity and price columns as required by the template, upload it, and check the items that were added. Items whose codes do not match the item master will not be added, so correct those codes in the sheet.'),

-- Inventory
(N'Inventory', N'How to check the current stock of an item?',
 N'Open the Reports menu and use a stock report such as Closing Stock Branch, Stock In/Out, Stock Movement or Stock Ledger. Select the branch or warehouse and the date, and run the report to see the stock quantity.'),

-- Accounts
(N'Accounts', N'How to check the outstanding balance of a customer?',
 N'Open the Business Partner and check the History tab, or run the Customer Receivable Aging report from the Reports menu. The aging report also shows how old each unpaid amount is.'),
(N'Accounts', N'How to view the ledger of a customer or supplier?',
 N'Open the Reports menu, choose BP Ledger, select the business partner and the date range, and run the report. It lists every invoice, payment and adjustment for that partner.'),
(N'Accounts', N'How to match an invoice with a payment that is already received?',
 N'Open Internal Reconciliation, select the business partner, tick the open invoice and the payment to be matched, and reconcile. The Reconcile Status of both documents then shows as reconciled in the business partner History tab.'),
(N'Accounts', N'Why does the system say the posting period is closed or locked?',
 N'Every document has to fall inside an active posting period. If the posting date is in a period that is locked or inactive, the document cannot be saved. Use a date in an open period, or ask your administrator to open the period in Posting Period.'),
(N'Accounts', N'Why is the exchange rate not filled when I select a foreign currency?',
 N'The rate is picked from the Exchange Rate master for that currency and date. If no rate exists for the document date, nothing is filled. Ask the accounts team to add the rate for that date in Exchange Rate, then select the currency again.'),

-- Approvals
(N'Approval', N'Where do I approve the documents sent to me?',
 N'Open the Approval Process menu and go to My Approval Inbox. Click a document to view its details, then approve or reject it. The document owner is informed of your decision.'),

-- General
(N'General', N'How to update my profile details?',
 N'Click your name at the top right and choose Profile. Update the details you need and save.'),
(N'General', N'Why was I logged out automatically?',
 N'The system logs you out after a period of inactivity to protect your data. Save your work regularly, and log in again to continue.'),
(N'General', N'I cannot see a screen I need. How do I get access?',
 N'Screen access is given per user. Ask your administrator to open Edit User Menu Access for your user, tick the screen with the rights you need (List, Add New, Edit, View) and click Update. Log in again to see it.'),
(N'General', N'How to change the order of the menu items?',
 N'If Menu Sorting Order is enabled for your user, click your name at the top right and choose Menu Sorting Order. Drag the menus into the order you want and save. If you do not see the option, ask your administrator to enable it.');

 
---------------------
ALTER TABLE journal_entry ADD bill_no NVARCHAR(100) NULL;
ALTER TABLE journal_entry ADD bill_date DATE NULL;