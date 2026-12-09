
-----------------------------12-08-2026--------------------------------------

alter table sales_orders_items add motor_warranty int,other_parts_warranty int

alter table sales_delivery_items add motor_warranty int,other_parts_warranty int

alter table sales_invoice_items add motor_warranty int,other_parts_warranty int, 
motor_warranty_period_end_date date, other_parts_warranty_period_end_date date


----------------------------14-08-2026-----------------------------------------

create table installation_request_assigned_engineer(
id int primary key identity(1,1),
installation_request_id int,
emp_id int,
emp_no nvarchar(100),
emp_name nvarchar(max),
team_lead nvarchar(max),
manager_id int,
created_by int,
created_at datetime,
updated_by int,
updated_at datetime )


-----------------------17-08-2026----------------------------------

alter table sales_orders add motor_warranty int,other_parts_warranty int,consumable_warranty int

alter table sales_delivery add motor_warranty int,other_parts_warranty int,consumable_warranty int

alter table sales_invoice add motor_warranty int,other_parts_warranty int,consumable_warranty int

alter table installation_request_items add motor_warranty int,other_parts_warranty int,motor_warranty_period_end_date date, other_parts_warranty_period_end_date date

-----------------------19-08-2026----------------------------------
alter table installation_request_items add motor_warranty_period_start_date date,other_parts_warranty_period_start_date date

alter table installation_request add invoice_no nvarchar(70)

alter table installation_request_items add base_id int,base_line_id int,base_type nvarchar(70)

-----------------------21-08-2026----------------------------------


alter table items add installation_required bit

CREATE or alter PROCEDURE [dbo].[sp_GetSingleItemById]  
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



create or alter  PROCEDURE [dbo].[sp_UpdateItem]  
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
            specification = JSON_VALUE(@updateData, '$.specification')  ,
            installation_required = TRY_CAST(JSON_VALUE(@updateData, '$.installation_required') AS bit)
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


-------------22-08-2026-----------------------------

alter table installation_completion_items add base_id int,base_line_id int,base_type nvarchar(70)

-------------24-08-2026-----------------------------

alter table installation_request_assigned_engineer add is_deleted int


create table installation_completion_assigned_engineer(
id int primary key identity(1,1),
installation_completion_id int,
emp_id int,
emp_no nvarchar(100),
emp_name nvarchar(max),
team_lead nvarchar(max),
manager_id int,
is_deleted int,
created_by int,
created_at datetime,
updated_by int,
updated_at datetime )

-------------25-08-2026-----------------------------


alter table service_call_equipment add motor_warranty_type int,other_parts_warranty_type int

-------------26-08-2026-----------------------------

alter table service_call add install_completion_number nvarchar(80)

alter table installation_completion add installation_request_num nvarchar(max)


-------------01-09-2026-----------------------------

    
CREATE   PROCEDURE [dbo].[GetSpareItemDetails]    
    @ItemListedId VARCHAR(MAX)    
AS    
BEGIN    
    SET NOCOUNT ON;    
        
    -- =========================================================    
    -- STEP 1: Filter active items matching the criteria    
    -- =========================================================    
    SELECT     
          A.[id]    
          ,A.[product_image]    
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
          ,(CASE     
                WHEN (A.[p_uom_name] IS NOT NULL AND A.p_uom_name !='null') THEN [p_uom_name]    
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
                WHEN (A.[s_uom_name] IS NOT NULL AND A.[s_uom_name] !='null') THEN [s_uom_name]    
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
          ,A.[unit_price]    
          ,A.[manage_method]    
          ,A.[cost_center_id]    
          ,A.[pr_rejection_norms]    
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
          ,IG.name AS group_name    
          ,IG.profit_percent    
          ,U.name AS uom_name    
          ,V.name AS prefered_vendor_name    
          ,IW.warehouse_id    
          ,W.warehouse_name    
          ,W.id AS warehouse_id_alias    
          ,IW.is_default AS is_default_warehouse    
    INTO #FilteredItems    
    FROM Items AS A    
    LEFT JOIN item_groups AS IG ON A.item_group_id = IG.id    
    LEFT JOIN uom_groups AS U ON A.uom_group_id = U.id    
    LEFT JOIN businesspartners AS V ON A.p_prefered_vendor_id = V.id    
    LEFT JOIN item_warehouse AS IW ON IW.item_id = A.id AND IW.is_default = 1    
    LEFT JOIN warehouses AS W ON IW.warehouse_id = W.id    
    WHERE  A.is_active = 1 and item_group_id = 15;    
    
    -- Create indexes on temp table for better performance    
    CREATE INDEX IX_FilteredItems_Id ON #FilteredItems(id);    
    CREATE INDEX IX_FilteredItems_WarehouseId ON #FilteredItems(warehouse_id);    
    
    -- =========================================================    
    -- STEP 2: Get latest stock for each item-warehouse combination    
    -- =========================================================    
    SELECT     
        s.item_id,    
        s.warehouse_id,    
        s.stock_available,    
        s.item_cost,    
        ROW_NUMBER() OVER (PARTITION BY s.item_id, s.warehouse_id ORDER BY s.id DESC) AS rn    
    INTO #LatestStockPerWarehouse    
    FROM Stocks s    
    INNER JOIN #FilteredItems f ON s.item_id = f.id;    
    
    CREATE INDEX IX_LatestStock_ItemWarehouse ON #LatestStockPerWarehouse(item_id, warehouse_id);    
    
    -- =========================================================    
    -- STEP 3: Aggregate total stock per item (for backward compatibility)    
    -- =========================================================    
    SELECT     
        item_id,    
        SUM(stock_available) AS total_stock_available    
    INTO #TotalStockPerItem    
    FROM #LatestStockPerWarehouse    
    WHERE rn = 1    
    GROUP BY item_id;    
    
    CREATE INDEX IX_TotalStock_ItemId ON #TotalStockPerItem(item_id);    
    
    -- =========================================================    
    -- STEP 4: Get default warehouse stock (for backward compatibility)    
    -- =========================================================    
    SELECT     
        f.id,    
        ls.item_cost AS default_warehouse_item_cost    
    INTO #DefaultWarehouseStock    
    FROM #FilteredItems f    
    LEFT JOIN #LatestStockPerWarehouse ls ON f.id = ls.item_id     
        AND f.warehouse_id = ls.warehouse_id     
        AND ls.rn = 1;    
    
    -- =========================================================    
    -- STEP 5: Warehouse-wise stock breakdown (NEW)    
    -- =========================================================    
    SELECT     
        IW.item_id,    
        IW.warehouse_id,    
        W.warehouse_name,    
        IW.is_default,    
        ISNULL(LS.stock_available, 0) AS stock_available,    
        LS.item_cost    
    INTO #WarehouseStockDetails    
    FROM item_warehouse IW    
    INNER JOIN #FilteredItems FI ON IW.item_id = FI.id    
    INNER JOIN warehouses W ON IW.warehouse_id = W.id    
    LEFT JOIN #LatestStockPerWarehouse LS ON LS.item_id = IW.item_id    
        AND LS.warehouse_id = IW.warehouse_id    
        AND LS.rn = 1    
    WHERE ISNULL(LS.stock_available, 0) > 0 AND W.is_active = 1    
        
    UNION    
        
    -- Include warehouses that have stock but not in item_warehouse    
    SELECT    
        LS.item_id,    
        LS.warehouse_id,    
        W.warehouse_name,    
        0 AS is_default,    
        LS.stock_available,    
        LS.item_cost    
    FROM #LatestStockPerWarehouse LS    
    INNER JOIN #FilteredItems FI ON LS.item_id = FI.id    
    INNER JOIN warehouses W ON LS.warehouse_id = W.id    
    WHERE LS.rn = 1    
      AND LS.stock_available > 0    
      AND W.is_active = 1    
      AND NOT EXISTS (    
          SELECT 1 FROM item_warehouse IW2     
          WHERE IW2.item_id = LS.item_id     
            AND IW2.warehouse_id = LS.warehouse_id    
      );    
    
    CREATE INDEX IX_WarehouseStock_ItemId ON #WarehouseStockDetails(item_id);    
    
    -- =========================================================    
    -- STEP 6: Get price list items (optimized)    
    -- =========================================================    
    SELECT     
        Q.item_id,    
        MAX(CASE WHEN P.name = 'MRP' THEN Q.price END) AS mrp_unit_price,    
        MAX(CASE WHEN P.name = 'SELLING PRICE' THEN Q.price END) AS selling_unit_price,    
        MAX(CASE WHEN P.name = 'APPROVAL PRICE' THEN Q.price END) AS approval_price,    
        MAX(CASE WHEN P.name = 'DEALER PRICE' THEN Q.price END) AS dealer_price    
    INTO #PriceListItems    
    FROM price_list P    
    INNER JOIN price_list_items Q ON P.id = Q.price_list_id    
    INNER JOIN #FilteredItems FI ON Q.item_id = FI.id    
    WHERE P.name IN ('MRP', 'SELLING PRICE', 'APPROVAL PRICE', 'DEALER PRICE')    
    GROUP BY Q.item_id;    
    
    CREATE INDEX IX_PriceList_ItemId ON #PriceListItems(item_id);    
    
    -- =========================================================    
    -- STEP 7: Get accounting lookups (optimized)    
    -- =========================================================    
    -- Get all warehouse accounting in one go    
    SELECT warehouse_id, account_id, ca_account_id    
    INTO #WarehouseAccounting    
    FROM warehouses_accounting    
    WHERE account_id IN (1, 3, 4, 5, 12, 27, 7);    
        
    CREATE INDEX IX_WarehouseAccounting ON #WarehouseAccounting(warehouse_id, account_id);    
        
    -- Get all item group accounting    
    SELECT item_group_id, account_id, ca_account_id    
    INTO #ItemGroupAccounting    
    FROM item_groups_accounting    
    WHERE account_id IN (1, 3, 4, 5, 12, 27, 7);    
        
    CREATE INDEX IX_ItemGroupAccounting ON #ItemGroupAccounting(item_group_id, account_id);    
        
    -- Get all item level accounting    
    SELECT item_id, account_id, ca_account_id    
    INTO #ItemLevelAccounting    
    FROM item_level_accounting    
    WHERE account_id IN (1, 3, 4, 5, 12, 27, 7);    
        
    CREATE INDEX IX_ItemLevelAccounting ON #ItemLevelAccounting(item_id, account_id);    
    
    -- =========================================================    
    -- STEP 8: Main result set with all original fields    
    -- =========================================================    
    SELECT      
        F.[id], F.[product_image], F.[item_code], F.[item_no], F.[name],     
        F.[foreign_name], F.[item_type_id], F.[item_group_id], F.[uom_group_id],    
        F.[price_list_id], F.[unit_price_id], F.[manufacturer_id],     
        F.[additional_identifier], F.[shipping_type_id], F.[manage_itemby_id],    
        F.[item_listed], F.[is_active], F.[created_by], F.[created_at],    
        F.[updated_by], F.[updated_at], F.[p_prefered_vendor_id], F.[p_catalog_no],    
        F.[p_uom_name], F.[p_items_per_unit], F.[p_packaging_uom_name],    
        F.[p_quantity_per_pack], F.[p_customs_group_id], F.[p_tax_group_id],    
        F.[p_length], F.[p_width], F.[p_height], F.[p_weight], F.[p_factor1],    
        F.[p_factor2], F.[p_factor3], F.[p_factor4], F.[s_tax_group_id],    
        F.[s_uom_name], F.[s_item_per_unit], F.[s_packaging_uom_name],    
        F.[s_quantity_per_pack], F.[s_width], F.[s_height], F.[s_volume],    
        F.[s_weight], F.[s_factor1], F.[s_factor2], F.[s_factor3], F.[s_factor4],    
        F.[i_gl_account_id], F.[i_uom_name], F.[i_weight], F.[i_valuation_method_id],    
        F.[i_manage_warehouse], F.[i_purchasing_uom], F.[i_minimum], F.[i_maximum],    
        F.[pl_planning_method_id], F.[pl_procurement_method_id], F.[pl_order_interval_id],    
        F.[pl_order_multiple], F.[pl_minimum_order_qty], F.[pl_lead_time],    
        F.[pl_tolerance_days], F.[pr_issue_method_id], F.[pr_bom_type],    
        F.[pr_item_components_no], F.[pr_resource_components_no], F.[pr_route_stages_no],    
        F.[pr_production_std_cost], F.[s_package_uom_name], F.[unit_price],    
        F.[manage_method], F.[cost_center_id], F.[pr_rejection_norms], F.[msdc],    
        F.[f_assest_class], F.[f_assest_group], F.[f_depreciation_group],    
F.[f_inventory_no], F.[f_serial_no], F.[f_location_id], F.[f_technician],    
        F.[f_employee], F.[f_capitalization_date], F.[f_department_id],    
        F.[f_depreciation_area], F.[f_historical_apc], F.[f_acquisition_prod_cost],    
        F.[f_net_book_val], F.[f_historical_nbv], F.[f_quantity],    
        F.item_id, F.group_name, F.profit_percent, F.uom_name,     
        F.prefered_vendor_name, F.warehouse_id, F.warehouse_name,    
        F.warehouse_id_alias, F.is_default_warehouse,   
            
        -- Total stock across all warehouses (original field)    
        ISNULL(TS.total_stock_available, 0) AS stock_available,    
            
        -- Item cost for default warehouse (original field)    
        DWS.default_warehouse_item_cost AS item_cost,    
            
        -- Inventory Account (account_id = 4)    
        CASE F.i_gl_account_id    
            WHEN 1 THEN (SELECT TOP 1 ca_account_id FROM #WarehouseAccounting WHERE warehouse_id = F.warehouse_id AND account_id = 4)    
            WHEN 2 THEN (SELECT TOP 1 ca_account_id FROM #ItemGroupAccounting WHERE item_group_id = F.item_group_id AND account_id = 4)    
            WHEN 3 THEN (SELECT TOP 1 ca_account_id FROM #ItemLevelAccounting WHERE item_id = F.id AND account_id = 4)    
        END AS inventory_account_id,    
            
        -- Cost of Goods Sold Account (account_id = 5)    
        CASE F.i_gl_account_id    
            WHEN 1 THEN (SELECT TOP 1 ca_account_id FROM #WarehouseAccounting WHERE warehouse_id = F.warehouse_id AND account_id = 5)    
            WHEN 2 THEN (SELECT TOP 1 ca_account_id FROM #ItemGroupAccounting WHERE item_group_id = F.item_group_id AND account_id = 5)    
            WHEN 3 THEN (SELECT TOP 1 ca_account_id FROM #ItemLevelAccounting WHERE item_id = F.id AND account_id = 5)    
        END AS costofgoods_account_id,    
            
        -- Revenue Account (account_id = 3)    
        CASE F.i_gl_account_id    
            WHEN 1 THEN (SELECT TOP 1 ca_account_id FROM #WarehouseAccounting WHERE warehouse_id = F.warehouse_id AND account_id = 3)    
            WHEN 2 THEN (SELECT TOP 1 ca_account_id FROM #ItemGroupAccounting WHERE item_group_id = F.item_group_id AND account_id = 3)    
            WHEN 3 THEN (SELECT TOP 1 ca_account_id FROM #ItemLevelAccounting WHERE item_id = F.id AND account_id = 3)    
        END AS revenue_account_id,    
            
        -- Return Account (account_id = 12)    
        CASE F.i_gl_account_id    
            WHEN 1 THEN (SELECT TOP 1 ca_account_id FROM #WarehouseAccounting WHERE warehouse_id = F.warehouse_id AND account_id = 12)    
            WHEN 2 THEN (SELECT TOP 1 ca_account_id FROM #ItemGroupAccounting WHERE item_group_id = F.item_group_id AND account_id = 12)    
            WHEN 3 THEN (SELECT TOP 1 ca_account_id FROM #ItemLevelAccounting WHERE item_id = F.id AND account_id = 12)    
        END AS return_account_id,    
            
        -- Expense Account (account_id = 1)    
        CASE F.i_gl_account_id    
            WHEN 1 THEN (SELECT TOP 1 ca_account_id FROM #WarehouseAccounting WHERE warehouse_id = F.warehouse_id AND account_id = 1)    
            WHEN 2 THEN (SELECT TOP 1 ca_account_id FROM #ItemGroupAccounting WHERE item_group_id = F.item_group_id AND account_id = 1)    
            WHEN 3 THEN (SELECT TOP 1 ca_account_id FROM #ItemLevelAccounting WHERE item_id = F.id AND account_id = 1)    
        END AS expense_account_id,    
    
     -- Purchase Offset Account     
        CASE F.i_gl_account_id    
            WHEN 1 THEN (SELECT TOP 1 ca_account_id FROM #WarehouseAccounting WHERE warehouse_id = F.warehouse_id AND account_id = 27)    
            WHEN 2 THEN (SELECT TOP 1 ca_account_id FROM #ItemGroupAccounting WHERE item_group_id = F.item_group_id AND account_id = 27)    
            WHEN 3 THEN (SELECT TOP 1 ca_account_id FROM #ItemLevelAccounting WHERE item_id = F.id AND account_id = 27)    
        END AS purchase_offset_account_id,    
      
        -- Variance Account (account_id = 7)    
        CASE F.i_gl_account_id    
            WHEN 1 THEN (SELECT TOP 1 ca_account_id FROM #WarehouseAccounting WHERE warehouse_id = F.warehouse_id AND account_id = 7)    
            WHEN 2 THEN (SELECT TOP 1 ca_account_id FROM #ItemGroupAccounting WHERE item_group_id = F.item_group_id AND account_id = 7)    
            WHEN 3 THEN (SELECT TOP 1 ca_account_id FROM #ItemLevelAccounting WHERE item_id = F.id AND account_id = 7)    
        END AS variance_account_id,    
            
    
            
        -- Price lists    
        P.mrp_unit_price,    
        P.selling_unit_price,    
        P.approval_price,    
        P.dealer_price    
            
    FROM #FilteredItems F    
    LEFT JOIN #TotalStockPerItem TS ON F.id = TS.item_id    
    LEFT JOIN #DefaultWarehouseStock DWS ON F.id = DWS.id    
    LEFT JOIN #PriceListItems P ON F.id = P.item_id;    
    
    -- =========================================================    
    -- STEP 9: Warehouse-wise stock breakdown result set (NEW)    
    -- =========================================================    
    SELECT     
        item_id,    
        warehouse_id,    
        warehouse_name,    
        is_default,    
        stock_available,    
        item_cost    
    FROM #WarehouseStockDetails    
    ORDER BY item_id, is_default DESC, warehouse_id;    
    
    -- =========================================================    
    -- STEP 10: Cleanup    
    -- =========================================================    
    DROP TABLE #FilteredItems;    
    DROP TABLE #LatestStockPerWarehouse;    
    DROP TABLE #TotalStockPerItem;    
    DROP TABLE #DefaultWarehouseStock;    
    DROP TABLE #WarehouseStockDetails;    
    DROP TABLE #PriceListItems;    
    DROP TABLE #WarehouseAccounting;    
    DROP TABLE #ItemGroupAccounting;    
    DROP TABLE #ItemLevelAccounting;    
END; 



alter table service_call_equipment add motor_Spare_request int,other_parts_Spare_request int,
motor_spare_item_id int,other_parts_spare_item_id int,motor_spare_item_no nvarchar(70),
other_parts_spare_item_no nvarchar(70),motor_spare_item_name nvarchar(150),
other_parts_spare_item_name nvarchar(150),motor_spare_qty int,other_parts_spare_qty int,
motor_spare_cost decimal(18,6),other_parts_spare_cost decimal(18,6)


----------------------------------04-09-2026----------------


alter table purchase_creditmemo alter column bill_no nvarchar(100)



----------------------------------05-09-2026----------------

create table spare_items(
id int primary key identity(1,1),
service_call_lineid int,
service_call int,
item_id int,
item_no nvarchar(100),
item_name nvarchar(200),
warehouse_id int,
qty decimal(18,6),
cost decimal(18,3),
created_by int,
created_at datetime,
updated_by int,
updated_at datetime,
is_deleted int
)


----------------------------------07-09-2026----------------

alter table user_menu_sorting_access add spare_list_access int


alter table installation_request add motor_warranty int, other_parts_warranty int, consumable_warranty int

----------------------------------08-09-2026----------------

alter table spare_items add status nvarchar(80)

----------------------------------09-09-2026----------------


create table installation_completion_issue(
id int primary key identity(1,1),
completion_id int,
item_id int,
item_no nvarchar(70),
item_name nvarchar(100),
issue_details nvarchar(max),
issue_status int,
created_by int,
created_at datetime,
updated_by int,
updated_at datetime)


alter table installation_completion_issue add is_deleted bit


ALTER TABLE installation_completion_issue
ADD CONSTRAINT FK_installation_completion_issue_completion_id
FOREIGN KEY (completion_id)
REFERENCES installation_completion(id);

-----------------------------------10-09-2026----------------------------

alter table installation_completion add contact_number nvarchar(80)


-------------------------------12-09-2026--------------------------

alter table service_call add journal_id int,invoice_no nvarchar(50)

-------------------------------16-09-2026--------------------------


EXEC sp_rename 'service_contract_coverage.no_of_preventive_visits', 'no_of_visits', 'COLUMN';

EXEC sp_rename 'service_contract_coverage.breakdown_visits_allowed', 'visits_allowed', 'COLUMN';


CREATE TABLE [dbo].[service_contract_equipment](
	[id] [int] IDENTITY(1,1) NOT NULL,
	[service_contract_id] [int] NOT NULL,
	[s_no] [nvarchar](50) NULL,
	[item_id] [int] NULL,
	[item_no] [nvarchar](100) NOT NULL,
	[item_code] [nvarchar](100) NULL,
	[description] [nvarchar](500) NULL,
	[model] [nvarchar](255) NULL,
	[uom] [nvarchar](50) NULL,
	[qty] [float] NULL,
	[invoice_qty] [float] NULL,
	[remarks] [nvarchar](500) NULL,
	[is_deleted] [tinyint] NULL,
	[created_by] [int] NOT NULL,
	[created_at] [datetime] NULL,
	[updated_by] [int] NULL,
	[updated_at] [datetime] NULL,
	[motor_warranty_type] [int] NULL,
	[other_parts_warranty_type] [int] NULL,
	[motor_Spare_request] [int] NULL,
	[other_parts_Spare_request] [int] NULL,
	[motor_spare_item_id] [int] NULL,
	[other_parts_spare_item_id] [int] NULL,
	[motor_spare_item_no] [nvarchar](70) NULL,
	[other_parts_spare_item_no] [nvarchar](70) NULL,
	[motor_spare_item_name] [nvarchar](150) NULL,
	[other_parts_spare_item_name] [nvarchar](150) NULL,
	[motor_spare_qty] [int] NULL,
	[other_parts_spare_qty] [int] NULL,
	[motor_spare_cost] [decimal](18, 6) NULL,
	[other_parts_spare_cost] [decimal](18, 6) NULL,
    PRIMARY KEY CLUSTERED 
(
	[id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY]
GO

----------------17-09-2026------------

alter table [service_contract_equipment] add motor_warranty_period_end_date date,motor_warranty_period_start_date date,
other_parts_warranty_period_end_date date,other_parts_warranty_period_start_date date

alter table [service_contract_equipment] add base_id int, base_line_id int,base_type nvarchar(80)


alter table service_contract add invoice_no nvarchar(60),completion_num nvarchar(60),remarks nvarchar(max)

alter table service_call add remarks nvarchar(max)

-------------------------19-09-2026--------------

alter table installation_completion add invoice_id int


-------------------------------20-09-2026--------------

EXEC sp_rename 'installation_request.requested_by_name', 'prepared_by_name', 'COLUMN';

EXEC sp_rename 'installation_request.requested_by_id', 'prepared_by_id', 'COLUMN';

alter table installation_request add site_ready_for_install int

alter table installation_completion_installation_checklist add stabilizer_connection bit,physical_damage bit,issue_exists bit

---------------------------------------23-09-2026-------------------

create table service_pms(
id int primary key identity(1,1),
pms_no nvarchar(70),
customer_id int,
customer_name nvarchar(150),
pms_date date,
branch_location nvarchar(max),
start_date date,
end_date date,
contact_person nvarchar(100),
mobile_num nvarchar(40),
email_id nvarchar(100),
posting_date date,
no_of_visits int,
visits_allowed int,
status nvarchar(70),
owner_id int,
installation_completion_id int,
created_by int,
created_at datetime,
updated_by int,
updated_at datetime )

create table service_pms_items(
id int primary key identity(1,1),
pms_id int,
item_id int,
item_no nvarchar(70),
item_name nvarchar(150),
uom int,
qty int,
motor_warranty_period_start_date date,
motor_warranty_period_end_date date,
other_parts_warranty_period_start_date date,
other_parts_warranty_period_end_date date,
remarks nvarchar(max),
base_type nvarchar(70),
base_id int,
base_line_id int,
is_deleted int,
created_by int,
created_at datetime,
updated_by int,
updated_at datetime )

ALTER TABLE service_pms_items
ADD CONSTRAINT FK_service_pms_items_pms_id
FOREIGN KEY (pms_id) REFERENCES service_pms(id);



alter table service_call add pms_id int

alter table service_call_equipment add base_type nvarchar(70), base_id int, base_line_id int

alter table sales_orders add pms_visit_details int


------------------24-09-2026-----------------------------

alter table installation_completion add is_pms_added int

create table service_amc(
id int primary key identity(1,1),
amc_no nvarchar(70),
customer_id int,
customer_name nvarchar(150),
amc_date date,
branch_location nvarchar(max),
start_date date,
end_date date,
contact_person nvarchar(100),
mobile_num nvarchar(40),
email_id nvarchar(100),
posting_date date,
no_of_visits int,
visits_allowed int,
status nvarchar(70),
owner_id int,
installation_completion_id int,
created_by int,
created_at datetime,
updated_by int,
updated_at datetime )

create table service_amc_items(
id int primary key identity(1,1),
amc_id int,
item_id int,
item_no nvarchar(70),
item_name nvarchar(150),
uom int,
qty int,
motor_warranty_period_start_date date,
motor_warranty_period_end_date date,
other_parts_warranty_period_start_date date,
other_parts_warranty_period_end_date date,
remarks nvarchar(max),
base_type nvarchar(70),
base_id int,
base_line_id int,
is_deleted int,
created_by int,
created_at datetime,
updated_by int,
updated_at datetime )

ALTER TABLE service_amc_items
ADD CONSTRAINT FK_service_amc_items_amc_id
FOREIGN KEY (amc_id) REFERENCES service_amc(id);

alter table service_amc add motor_warranty int,other_parts_warranty int,consumable_warranty int


----------------------------25-09-2026----------------

USE [efs_live_db]
GO

/****** Object:  Table [dbo].[spare_invoice] ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO

CREATE TABLE [dbo].[spare_invoice](
	[id] [int] IDENTITY(1,1) NOT NULL,
	[customer_id] [int] NOT NULL,
	[invoice_no] [nvarchar](50) NOT NULL,
	[status] [nvarchar](50) NULL,
	[invoice_date] [date] NULL,
	[posting_date] [date] NULL,
	[name] [nvarchar](max) NOT NULL,
	[contact_person_id] [int] NULL,
	[customer_ref_no] [nvarchar](250) NULL,
	[payment_term_id] [int] NULL,
	[bp_project_id] [int] NULL,
	[sales_emp_id] [int] NULL,
	[owner_id] [int] NULL,
	[sub_total] [float] NULL,
	[discount_percent] [float] NULL,
	[discount] [float] NULL,
	[tax] [float] NULL,
	[round_off] [float] NULL,
	[total] [float] NULL,
	[remarks] [text] NULL,
	[is_active] [tinyint] NULL,
	[created_by] [int] NOT NULL,
	[created_at] [datetime] NOT NULL,
	[updated_by] [int] NULL,
	[updated_at] [datetime] NULL,
	[freight] [float] NULL,
	[applied_amount] [float] NULL,
	[paid_amount] [float] NULL,
	[balance_amount] [float] NULL,
	[due_date] [date] NULL,
	[branch_id] [int] NULL,
	[currency_id] [int] NULL,
	[journal_id] [int] NULL,
	[gross_amount] [float] NULL,
	[freight_tax_amount] [float] NULL,
	[project_name] [nvarchar](max) NULL,
	[sales_type] [nvarchar](50) NULL,
	[down_payment] [float] NULL,
	[exchange_rate] [float] NULL,
	[currency_type] [nvarchar](50) NULL,
	[narration] [nvarchar](max) NULL,
	[branch_showroom_id] [int] NULL,
	[customer_order_no] [nvarchar](max) NULL,
	[special_discount_percent] [decimal](18, 2) NULL,
	[special_discount] [decimal](18, 2) NULL,
	[is_internal_reconsilation] [bit] NOT NULL,

	-- ADDED: not in your original DDL but present in model / sent by the component
	[service_call_id] [int] NULL,
	[service_call_no] [nvarchar](50) NULL,

 CONSTRAINT [PK_spare_invoice] PRIMARY KEY CLUSTERED
(
	[id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO

-- FIXED: was ALTER TABLE [dbo].[sales_invoice] — pointed at the wrong table name
ALTER TABLE [dbo].[spare_invoice] ADD CONSTRAINT [DF_spare_invoice_is_active]  DEFAULT ((1)) FOR [is_active]
GO

ALTER TABLE [dbo].[spare_invoice] ADD CONSTRAINT [DF_spare_invoice_created_at]  DEFAULT (getdate()) FOR [created_at]
GO

ALTER TABLE [dbo].[spare_invoice] ADD CONSTRAINT [DF_spare_invoice_special_discount_percent] DEFAULT ((0)) FOR [special_discount_percent]
GO

ALTER TABLE [dbo].[spare_invoice] ADD CONSTRAINT [DF_spare_invoice_special_discount] DEFAULT ((0)) FOR [special_discount]
GO

ALTER TABLE [dbo].[spare_invoice] ADD CONSTRAINT [DF_spare_invoice_is_internal_reconsilation] DEFAULT ((0)) FOR [is_internal_reconsilation]
GO


USE [efs_live_db]
GO

/****** Object:  Table [dbo].[spare_invoice_items] ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO

CREATE TABLE [dbo].[spare_invoice_items](
	[id] [int] IDENTITY(1,1) NOT NULL,
	[invoice_id] [int] NULL,
	[item_id] [int] NULL,
	[item_no] [nvarchar](max) NULL,
	[quantity] [float] NULL,
	[unit_price] [float] NULL,
	[cog_distr_rule] [nvarchar](50) NULL,
	[discount] [float] NULL,
	[distr_rule] [nvarchar](50) NULL,
	[tax_code] [nvarchar](50) NULL,
	[tax_rate] [float] NULL,
	[tax_amount] [float] NULL,
	[total] [float] NULL,
	[uom_code] [nvarchar](50) NULL,
	[created_by] [int] NOT NULL,
	[created_at] [datetime] NOT NULL,
	[updated_by] [int] NULL,
	[updated_at] [datetime] NULL,
	[cost_center_id] [int] NULL,
	[remarks] [text] NULL,
	[status] [int] NULL,
	[remaining_qty] [int] NULL,
	[order_id] [int] NULL,
	[base_type] [nvarchar](50) NULL,
	[base_id] [int] NULL,

	-- FIXED: was [int] — cannot hold merged multi-line values like "205,210"
	-- coming from service_call_lineids.join(',') in the Angular component
	[base_line_id] [nvarchar](200) NULL,

	[warehouse_id] [int] NULL,
	[sub_total] [float] NULL,
	[discount_percent] [float] NULL,
	[total_after_discount] [float] NULL,
	[footer_discount] [float] NULL,
	[cost_head_1] [int] NULL,
	[cost_head_2] [int] NULL,
	[cost_head_3] [int] NULL,
	[cost_head_4] [int] NULL,
	[cost_head_5] [int] NULL,
	[cost_head_1_type] [nvarchar](50) NULL,
	[cost_head_2_type] [nvarchar](50) NULL,
	[cost_head_3_type] [nvarchar](50) NULL,
	[cost_head_4_type] [nvarchar](50) NULL,
	[cost_head_5_type] [nvarchar](50) NULL,
	[item_cost] [float] NULL,
	[technical_specification] [nvarchar](max) NULL,
	[mrp_unit_price] [float] NULL,
	[selling_price] [float] NULL,
	[is_deleted] [int] NULL,
	[sold_price] [decimal](18, 3) NULL,
	[motor_warranty] [int] NULL,
	[other_parts_warranty] [int] NULL,
	[motor_warranty_period_end_date] [date] NULL,
	[other_parts_warranty_period_end_date] [date] NULL,

	-- ADDED: item_name and warehouse_name aren't derivable if the item/warehouse
	-- master record changes later — add if you want a point-in-time snapshot
	[item_name] [nvarchar](200) NULL,
	[warehouse_name] [nvarchar](100) NULL,
	[discount_amount] [float] NULL,

PRIMARY KEY CLUSTERED
(
	[id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO

-- FIXED: was ALTER TABLE [dbo].[sales_invoice_items]
ALTER TABLE [dbo].[spare_invoice_items] ADD CONSTRAINT [DF_spare_invoice_items_created_at] DEFAULT (getdate()) FOR [created_at]
GO

ALTER TABLE [dbo].[spare_invoice_items] ADD CONSTRAINT [DF_spare_invoice_items_status] DEFAULT ((1)) FOR [status]
GO

ALTER TABLE [dbo].[spare_invoice_items] ADD CONSTRAINT [DF_spare_invoice_items_sold_price] DEFAULT ((0)) FOR [sold_price]
GO

-- FOREIGN KEY: link items to header (missing in your original DDL)
ALTER TABLE [dbo].[spare_invoice_items] WITH CHECK ADD CONSTRAINT [FK_spare_invoice_items_spare_invoice]
FOREIGN KEY([invoice_id]) REFERENCES [dbo].[spare_invoice] ([id])
GO

ALTER TABLE [dbo].[spare_invoice_items] CHECK CONSTRAINT [FK_spare_invoice_items_spare_invoice]
GO


alter table spare_invoice add tax_rate_id int



CREATE TABLE [dbo].[service_invoice](
    [id]                    INT IDENTITY(1,1) NOT NULL,
    [service_invoice_no]    NVARCHAR(50)  NOT NULL,
    [customer_id]           INT           NOT NULL,
    [customer_name]         NVARCHAR(250) NULL,
    [name]                  NVARCHAR(250) NULL,
    [status]                NVARCHAR(50)  NULL,
    [invoice_date]          DATE          NULL,
    [posting_date]          DATE          NULL,
    [due_date]              DATE          NULL,
    [service_start_date]    DATE          NULL,
    [service_end_date]      DATE          NULL,
    [amc_id]                INT           NULL,
    [amc_no]                NVARCHAR(50)  NULL,
    [amc_date]              DATE          NULL,
    [contract_id]           INT           NULL,
    [contract_status]       NVARCHAR(50)  NULL,
    [sales_invoice_no]      NVARCHAR(50)  NULL,
    [branch_location]       NVARCHAR(250) NULL,
    [contact_person]        NVARCHAR(250) NULL,
    [contact_person_id]     INT           NULL,
    [mobile_number]         NVARCHAR(50)  NULL,
    [email_id]              NVARCHAR(100) NULL,
    [gl_account_id]         INT           NULL,
    [gl_account_no]         NVARCHAR(50)  NULL,
    [gl_account_name]       NVARCHAR(250) NULL,
    [description]           NVARCHAR(MAX) NULL,
    [amount]                FLOAT         NULL,
    [tax_rate_id]           NVARCHAR(20)  NULL,
    [tax_percentage]        FLOAT         NULL,
    [tax_amount]            FLOAT         NULL,
    [round_off]             FLOAT         NULL,
    [total]                 FLOAT         NULL,
    [branch_id]             INT           NULL,
    [branch_showroom_id]    INT           NULL,
    [sales_emp_id]          INT           NULL,
    [owner_id]              INT           NULL,
    [narration]             NVARCHAR(MAX) NULL,
    [remarks]               NVARCHAR(MAX) NULL,
    [created_by]            INT           NOT NULL,
    [created_at]            DATETIME,
    [updated_by]            INT           NULL,
    [updated_at]            DATETIME      NULL )


ALTER TABLE [dbo].[service_invoice]
  ADD [journal_id] INT NULL;



  ---------------------------26-09-2026-------------------------

  alter table service_pms add document_name nvarchar(70)

exec sp_rename 'service_pms.installation_completion_id','document_id','column'


alter table service_invoice add is_pms_added int



CREATE TABLE [dbo].purchase_service_invoice_items(
	[id] [int] IDENTITY(1,1) NOT NULL,
	[invoice_id] [int] NULL,
	[item_id] [int] NULL,
	[item_no] [nvarchar](max) NULL,
	[quantity] [float] NULL,
	[unit_price] [float] NULL,
	[cog_distr_rule] [nvarchar](50) NULL,
	[discount] [float] NULL,
	[distr_rule] [nvarchar](50) NULL,
	[tax_code] [nvarchar](50) NULL,
	[total] [float] NULL,
	[uom_code] [nvarchar](50) NULL,
	[created_by] [int] NOT NULL,
	[created_at] [datetime] NOT NULL,
	[updated_by] [int] NULL,
	[updated_at] [datetime] NULL,
	[cost_center_id] [int] NULL,
	[remarks] [text] NULL,
	[status] [int] NULL,
	[remaining_qty] [int] NULL,
	[order_id] [int] NULL,
	[base_type] [nvarchar](50) NULL,
	[base_id] [int] NULL,
	[base_line_id] [int] NULL,
	[tax_rate] [float] NULL,
	[tax_amount] [float] NULL,
	[warehouse_id] [int] NULL,
	[sub_total] [float] NULL,
	[discount_percent] [float] NULL,
	[total_after_discount] [float] NULL,
	[footer_discount] [float] NULL,
	[inventory_account_id] [int] NULL,
	[cost_head_1] [nvarchar](100) NULL,
	[cost_head_2] [nvarchar](100) NULL,
	[cost_head_3] [nvarchar](100) NULL,
	[cost_head_4] [nvarchar](100) NULL,
	[cost_head_5] [nvarchar](100) NULL,
	[cost_head_1_type] [nvarchar](50) NULL,
	[cost_head_2_type] [nvarchar](50) NULL,
	[cost_head_3_type] [nvarchar](50) NULL,
	[cost_head_4_type] [nvarchar](50) NULL,
	[cost_head_5_type] [nvarchar](50) NULL,
PRIMARY KEY CLUSTERED 
(
	[id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO


CREATE TABLE [dbo].purchase_service_invoice(
	[id] [int] IDENTITY(1,1) NOT NULL,
	[vendor_id] [int] NOT NULL,
	[invoice_no] [nvarchar](50) NOT NULL,
	[status] [nvarchar](50) NULL,
	[invoice_date] [date] NULL,
	[posting_date] [date] NULL,
	[name] [nvarchar](max) NOT NULL,
	[contact_person_id] [int] NULL,
	[vendor_ref_no] [nvarchar](50) NULL,
	[payment_term_id] [int] NULL,
	[bp_project_id] [int] NULL,
	[sales_emp_id] [int] NULL,
	[owner_id] [int] NULL,
	[sub_total] [float] NULL,
	[discount_percent] [float] NULL,
	[discount] [float] NULL,
	[tax] [float] NULL,
	[total] [float] NULL,
	[remarks] [text] NULL,
	[is_active] [tinyint] NULL,
	[created_by] [int] NOT NULL,
	[created_at] [datetime] NOT NULL,
	[updated_by] [int] NULL,
	[updated_at] [datetime] NULL,
	[round_off] [float] NULL,
	[location_id] [int] NULL,
	[transaction_type] [nvarchar](50) NULL,
	[freight] [float] NULL,
	[applied_amount] [float] NULL,
	[paid_amount] [float] NULL,
	[balance_amount] [float] NULL,
	[due_date] [date] NULL,
	[currency_id] [int] NULL,
	[branch_id] [int] NULL,
	[gross_amount] [float] NULL,
	[freight_tax_amount] [float] NULL,
	[narration] [nvarchar](max) NULL,
	[journal_id] [int] NULL,
	[project_name] [nvarchar](max) NULL,
	[purchase_type] [nvarchar](50) NULL,
	[mrs_no] [varchar](50) NULL,
	[mrs_date] [date] NULL,
	[down_payment] [float] NULL,
	[exchange_rate] [float] NULL,
	[currency_type] [nvarchar](50) NULL,
	[bill_no] [nvarchar](50) NULL,
	[bill_date] [date] NULL,
	[po_no] [int] NULL,
	[delivery_date] [date] NULL,
	[is_internal_reconsilation] [bit] NOT NULL,
	[base_id] [int] NULL,
	[base_line_id] [int] NULL,
PRIMARY KEY CLUSTERED 
(
	[id] ASC
)WITH (PAD_INDEX = OFF, STATISTICS_NORECOMPUTE = OFF, IGNORE_DUP_KEY = OFF, ALLOW_ROW_LOCKS = ON, ALLOW_PAGE_LOCKS = ON, OPTIMIZE_FOR_SEQUENTIAL_KEY = OFF) ON [PRIMARY]
) ON [PRIMARY] TEXTIMAGE_ON [PRIMARY]
GO


-----------------------29-09-2026------------------------

alter table installation_request add allowed_visit int

alter table installation_request add order_id int

create table pms_visit_details(
id int primary key identity(1,1),
pms_id int,
planned_date date,
actual_date date,
engineer_id int,
engineer_name nvarchar(150),
remarks nvarchar(200),
status nvarchar(60),
created_by int,
created_at datetime,
updated_by int,
updated_at datetime)

alter table pms_visit_details
add constraint fk_pms_visist_details_pms
foreign key(pms_id)
references service_pms(id)


ALTER TABLE service_contract_remarks_attachments
DROP CONSTRAINT FK__service_c__servi__0DA4EB0F;

EXEC sp_rename 
    'service_contract_remarks_attachments.service_contract_id',
    'pms_id',
    'COLUMN';

ALTER TABLE service_contract_remarks_attachments
ADD CONSTRAINT FK_service_contract_remarks_attachments_pms
FOREIGN KEY (pms_id) REFERENCES service_pms(id);


alter table spare_items add type int,warranty_type int,warranty_type_name nvarchar(80),uom int

alter table service_call add service_invoice int

alter table installation_completion add document_id int,is_amc_added int

alter table service_amc add remarks nvarchar(150),tax_amount decimal(18,5),tax_rate_id int,total_contract_amount decimal(18,5),
journal_id int


--------------------05-10-2026----------------------------------

ALTER TABLE spare_invoice_items ADD warranty_type NVARCHAR(10) NULL;

----------------------09-10-2026---------------------------------

CREATE TABLE spare_delivery (
    id INT IDENTITY(1,1) PRIMARY KEY,
    delivery_no NVARCHAR(50) NULL,
    status NVARCHAR(30) NULL DEFAULT 'Open',
    delivery_date DATE NULL,
    posting_date DATE NULL,
    customer_id INT NULL,
    name NVARCHAR(MAX) NULL,
    contact_person_id INT NULL,
    bp_project_id INT NULL,
    sales_emp_id INT NULL,
    owner_id INT NULL,
    branch_id INT NULL,
    branch_showroom_id INT NULL,
    service_call_id INT NULL,
    service_call_no NVARCHAR(50) NULL,
    delivery_mode NVARCHAR(20) NULL,       -- 'Courier' | 'Employee'
    courier_name NVARCHAR(150) NULL,
    courier_tracking_no NVARCHAR(100) NULL,
    employee_id INT NULL,
    employee_name NVARCHAR(150) NULL,
    received_by NVARCHAR(150) NULL,
    remarks NVARCHAR(MAX) NULL,
    narration NVARCHAR(MAX) NULL,
    journal_id INT NULL,
    is_invoiced BIT NOT NULL DEFAULT 0,
    spare_invoice_id INT NULL,
    is_active BIT NOT NULL DEFAULT 1,
    is_deleted BIT NOT NULL DEFAULT 0,
    created_by INT NULL,
    created_at DATETIME NULL DEFAULT GETDATE(),
    updated_by INT NULL,
    updated_at DATETIME NULL
);

CREATE TABLE spare_delivery_items (
    id INT IDENTITY(1,1) PRIMARY KEY,
    delivery_id INT NOT NULL,
    item_id INT NULL,
    item_no NVARCHAR(100) NULL,
    item_name NVARCHAR(255) NULL,
    quantity DECIMAL(18,6) NULL,
    uom_code NVARCHAR(50) NULL,
    warehouse_id INT NULL,
    warehouse_name NVARCHAR(150) NULL,
    item_cost DECIMAL(18,3) NULL,
    warranty_type NVARCHAR(10) NULL,
    warranty_type_name NVARCHAR(50) NULL,
    cost_center_id INT NULL,
    remarks NVARCHAR(MAX) NULL,
    base_type NVARCHAR(50) NULL,
    base_id INT NULL,
    base_line_id NVARCHAR(100) NULL,
    is_deleted BIT NOT NULL DEFAULT 0,
    created_by INT NULL,
    created_at DATETIME NULL DEFAULT GETDATE(),
    updated_by INT NULL,
    updated_at DATETIME NULL
);

ALTER TABLE spare_invoice ADD spare_delivery_id INT NULL;

ALTER TABLE service_call ADD spare_delivery_status NVARCHAR(30) NULL;


-----------------17-10-2026-----------------------------
  
CREATE or alter PROCEDURE [dbo].[GetItemDetails_old2]  
    @ItemListedId VARCHAR(MAX)  
AS  
BEGIN  
    SET NOCOUNT ON;  
      
    -- =========================================================  
    -- STEP 1: Filter active items matching the criteria  
    -- =========================================================  
    SELECT   
          A.[id]  
          ,A.[product_image]  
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
          ,(CASE   
                WHEN (A.[p_uom_name] IS NOT NULL AND A.p_uom_name !='null') THEN [p_uom_name]  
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
                WHEN (A.[s_uom_name] IS NOT NULL AND A.[s_uom_name] !='null') THEN [s_uom_name]  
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
          ,A.[unit_price]  
          ,A.[manage_method]  
          ,A.[cost_center_id]  
          ,A.[pr_rejection_norms]  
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
          ,IG.name AS group_name  
          ,IG.profit_percent  
          ,U.name AS uom_name  
          ,V.name AS prefered_vendor_name  
          ,IW.warehouse_id  
          ,W.warehouse_name  
          ,W.id AS warehouse_id_alias  
          ,IW.is_default AS is_default_warehouse  
    INTO #FilteredItems  
    FROM Items AS A  
    LEFT JOIN item_groups AS IG ON A.item_group_id = IG.id  
    LEFT JOIN uom_groups AS U ON A.uom_group_id = U.id  
    LEFT JOIN businesspartners AS V ON A.p_prefered_vendor_id = V.id  
    LEFT JOIN item_warehouse AS IW ON IW.item_id = A.id AND IW.is_default = 1  
    LEFT JOIN warehouses AS W ON IW.warehouse_id = W.id  
    WHERE  A.is_active = 1;  
  
    -- Create indexes on temp table for better performance  
    CREATE INDEX IX_FilteredItems_Id ON #FilteredItems(id);  
    CREATE INDEX IX_FilteredItems_WarehouseId ON #FilteredItems(warehouse_id);  
  
    -- =========================================================  
    -- STEP 2: Get latest stock for each item-warehouse combination  
    -- =========================================================  
    SELECT   
        s.item_id,  
        s.warehouse_id,  
        s.stock_available,  
        s.item_cost,  
        ROW_NUMBER() OVER (PARTITION BY s.item_id, s.warehouse_id ORDER BY s.id DESC) AS rn  
    INTO #LatestStockPerWarehouse  
    FROM Stocks s  
    INNER JOIN #FilteredItems f ON s.item_id = f.id;  
  
    CREATE INDEX IX_LatestStock_ItemWarehouse ON #LatestStockPerWarehouse(item_id, warehouse_id);  
  
    -- =========================================================  
    -- STEP 3: Aggregate total stock per item (for backward compatibility)  
    -- =========================================================  
    SELECT   
        item_id,  
        SUM(stock_available) AS total_stock_available  
    INTO #TotalStockPerItem  
    FROM #LatestStockPerWarehouse  
    WHERE rn = 1  
    GROUP BY item_id;  
  
    CREATE INDEX IX_TotalStock_ItemId ON #TotalStockPerItem(item_id);  
  
    -- =========================================================  
    -- STEP 4: Get default warehouse stock (for backward compatibility)  
    -- =========================================================  
    SELECT   
        f.id,  
        ls.item_cost AS default_warehouse_item_cost  
    INTO #DefaultWarehouseStock  
    FROM #FilteredItems f  
    LEFT JOIN #LatestStockPerWarehouse ls ON f.id = ls.item_id   
        AND f.warehouse_id = ls.warehouse_id   
        AND ls.rn = 1;  
  
    -- =========================================================  
    -- STEP 5: Warehouse-wise stock breakdown (NEW)  
    -- =========================================================  
    SELECT   
        IW.item_id,  
        IW.warehouse_id,  
        W.warehouse_name,  
        IW.is_default,  
        ISNULL(LS.stock_available, 0) AS stock_available,  
        LS.item_cost  
    INTO #WarehouseStockDetails  
    FROM item_warehouse IW  
    INNER JOIN #FilteredItems FI ON IW.item_id = FI.id  
    INNER JOIN warehouses W ON IW.warehouse_id = W.id  
    LEFT JOIN #LatestStockPerWarehouse LS ON LS.item_id = IW.item_id  
        AND LS.warehouse_id = IW.warehouse_id  
        AND LS.rn = 1  
    WHERE ISNULL(LS.stock_available, 0) > 0 AND W.is_active = 1  
      
    UNION  
      
    -- Include warehouses that have stock but not in item_warehouse  
    SELECT  
        LS.item_id,  
        LS.warehouse_id,  
        W.warehouse_name,  
        0 AS is_default,  
        LS.stock_available,  
        LS.item_cost  
    FROM #LatestStockPerWarehouse LS  
    INNER JOIN #FilteredItems FI ON LS.item_id = FI.id  
    INNER JOIN warehouses W ON LS.warehouse_id = W.id  
    WHERE LS.rn = 1  
      AND LS.stock_available > 0  
      AND W.is_active = 1  
      AND NOT EXISTS (  
          SELECT 1 FROM item_warehouse IW2   
          WHERE IW2.item_id = LS.item_id   
            AND IW2.warehouse_id = LS.warehouse_id  
      );  
  
    CREATE INDEX IX_WarehouseStock_ItemId ON #WarehouseStockDetails(item_id);  
  
    -- =========================================================  
    -- STEP 6: Get price list items (optimized)  
    -- =========================================================  
    SELECT   
        Q.item_id,  
        MAX(CASE WHEN P.name = 'MRP' THEN Q.price END) AS mrp_unit_price,  
        MAX(CASE WHEN P.name = 'SELLING PRICE' THEN Q.price END) AS selling_unit_price,  
        MAX(CASE WHEN P.name = 'APPROVAL PRICE' THEN Q.price END) AS approval_price,  
        MAX(CASE WHEN P.name = 'DEALER PRICE' THEN Q.price END) AS dealer_price  
    INTO #PriceListItems  
    FROM price_list P  
    INNER JOIN price_list_items Q ON P.id = Q.price_list_id  
    INNER JOIN #FilteredItems FI ON Q.item_id = FI.id  
    WHERE P.name IN ('MRP', 'SELLING PRICE', 'APPROVAL PRICE', 'DEALER PRICE')  
    GROUP BY Q.item_id;  
  
    CREATE INDEX IX_PriceList_ItemId ON #PriceListItems(item_id);  
  
    -- =========================================================  
    -- STEP 7: Get accounting lookups (optimized)  
    -- =========================================================  
    -- Get all warehouse accounting in one go  
    SELECT warehouse_id, account_id, ca_account_id  
    INTO #WarehouseAccounting  
    FROM warehouses_accounting  
    WHERE account_id IN (1, 3, 4, 5, 12, 27, 7);  
      
    CREATE INDEX IX_WarehouseAccounting ON #WarehouseAccounting(warehouse_id, account_id);  
      
    -- Get all item group accounting  
    SELECT item_group_id, account_id, ca_account_id  
    INTO #ItemGroupAccounting  
    FROM item_groups_accounting  
    WHERE account_id IN (1, 3, 4, 5, 12, 27, 7);  
      
    CREATE INDEX IX_ItemGroupAccounting ON #ItemGroupAccounting(item_group_id, account_id);  
      
    -- Get all item level accounting  
    SELECT item_id, account_id, ca_account_id  
    INTO #ItemLevelAccounting  
    FROM item_level_accounting  
    WHERE account_id IN (1, 3, 4, 5, 12, 27, 7);  
      
    CREATE INDEX IX_ItemLevelAccounting ON #ItemLevelAccounting(item_id, account_id);  
  
    -- =========================================================  
    -- STEP 8: Main result set with all original fields  
    -- =========================================================  
    SELECT    
        F.[id], F.[product_image], F.[item_code], F.[item_no], F.[name],   
        F.[foreign_name], F.[item_type_id], F.[item_group_id], F.[uom_group_id],  
        F.[price_list_id], F.[unit_price_id], F.[manufacturer_id],   
        F.[additional_identifier], F.[shipping_type_id], F.[manage_itemby_id],  
        F.[item_listed], F.[is_active], F.[created_by], F.[created_at],  
        F.[updated_by], F.[updated_at], F.[p_prefered_vendor_id], F.[p_catalog_no],  
        F.[p_uom_name], F.[p_items_per_unit], F.[p_packaging_uom_name],  
        F.[p_quantity_per_pack], F.[p_customs_group_id], F.[p_tax_group_id],  
        F.[p_length], F.[p_width], F.[p_height], F.[p_weight], F.[p_factor1],  
        F.[p_factor2], F.[p_factor3], F.[p_factor4], F.[s_tax_group_id],  
        F.[s_uom_name], F.[s_item_per_unit], F.[s_packaging_uom_name],  
        F.[s_quantity_per_pack], F.[s_width], F.[s_height], F.[s_volume],  
        F.[s_weight], F.[s_factor1], F.[s_factor2], F.[s_factor3], F.[s_factor4],  
        F.[i_gl_account_id], F.[i_uom_name], F.[i_weight], F.[i_valuation_method_id],  
        F.[i_manage_warehouse], F.[i_purchasing_uom], F.[i_minimum], F.[i_maximum],  
        F.[pl_planning_method_id], F.[pl_procurement_method_id], F.[pl_order_interval_id],  
        F.[pl_order_multiple], F.[pl_minimum_order_qty], F.[pl_lead_time],  
        F.[pl_tolerance_days], F.[pr_issue_method_id], F.[pr_bom_type],  
        F.[pr_item_components_no], F.[pr_resource_components_no], F.[pr_route_stages_no],  
        F.[pr_production_std_cost], F.[s_package_uom_name], F.[unit_price],  
        F.[manage_method], F.[cost_center_id], F.[pr_rejection_norms], F.[msdc],  
        F.[f_assest_class], F.[f_assest_group], F.[f_depreciation_group],  
        F.[f_inventory_no], F.[f_serial_no], F.[f_location_id], F.[f_technician],  
        F.[f_employee], F.[f_capitalization_date], F.[f_department_id],  
        F.[f_depreciation_area], F.[f_historical_apc], F.[f_acquisition_prod_cost],  
        F.[f_net_book_val], F.[f_historical_nbv], F.[f_quantity],  
        F.item_id, F.group_name, F.profit_percent, F.uom_name,   
        F.prefered_vendor_name, F.warehouse_id, F.warehouse_name,  
        F.warehouse_id_alias, F.is_default_warehouse,  
          
        -- Total stock across all warehouses (original field)  
        ISNULL(TS.total_stock_available, 0) AS stock_available,  
          
        -- Item cost for default warehouse (original field)  
        DWS.default_warehouse_item_cost AS item_cost,  
          
        -- Inventory Account (account_id = 4)  
        CASE F.i_gl_account_id  
            WHEN 1 THEN (SELECT TOP 1 ca_account_id FROM #WarehouseAccounting WHERE warehouse_id = F.warehouse_id AND account_id = 4)  
            WHEN 2 THEN (SELECT TOP 1 ca_account_id FROM #ItemGroupAccounting WHERE item_group_id = F.item_group_id AND account_id = 4)  
            WHEN 3 THEN (SELECT TOP 1 ca_account_id FROM #ItemLevelAccounting WHERE item_id = F.id AND account_id = 4)  
        END AS inventory_account_id,  
          
        -- Cost of Goods Sold Account (account_id = 5)  
        CASE F.i_gl_account_id  
            WHEN 1 THEN (SELECT TOP 1 ca_account_id FROM #WarehouseAccounting WHERE warehouse_id = F.warehouse_id AND account_id = 5)  
            WHEN 2 THEN (SELECT TOP 1 ca_account_id FROM #ItemGroupAccounting WHERE item_group_id = F.item_group_id AND account_id = 5)  
            WHEN 3 THEN (SELECT TOP 1 ca_account_id FROM #ItemLevelAccounting WHERE item_id = F.id AND account_id = 5)  
        END AS costofgoods_account_id,  
          
        -- Revenue Account (account_id = 3)  
        CASE F.i_gl_account_id  
            WHEN 1 THEN (SELECT TOP 1 ca_account_id FROM #WarehouseAccounting WHERE warehouse_id = F.warehouse_id AND account_id = 3)  
            WHEN 2 THEN (SELECT TOP 1 ca_account_id FROM #ItemGroupAccounting WHERE item_group_id = F.item_group_id AND account_id = 3)  
            WHEN 3 THEN (SELECT TOP 1 ca_account_id FROM #ItemLevelAccounting WHERE item_id = F.id AND account_id = 3)  
        END AS revenue_account_id,  
          
        -- Return Account (account_id = 12)  
        CASE F.i_gl_account_id  
            WHEN 1 THEN (SELECT TOP 1 ca_account_id FROM #WarehouseAccounting WHERE warehouse_id = F.warehouse_id AND account_id = 12)  
            WHEN 2 THEN (SELECT TOP 1 ca_account_id FROM #ItemGroupAccounting WHERE item_group_id = F.item_group_id AND account_id = 12)  
            WHEN 3 THEN (SELECT TOP 1 ca_account_id FROM #ItemLevelAccounting WHERE item_id = F.id AND account_id = 12)  
        END AS return_account_id,  
          
        -- Expense Account (account_id = 1)  
        CASE F.i_gl_account_id  
            WHEN 1 THEN (SELECT TOP 1 ca_account_id FROM #WarehouseAccounting WHERE warehouse_id = F.warehouse_id AND account_id = 1)  
            WHEN 2 THEN (SELECT TOP 1 ca_account_id FROM #ItemGroupAccounting WHERE item_group_id = F.item_group_id AND account_id = 1)  
            WHEN 3 THEN (SELECT TOP 1 ca_account_id FROM #ItemLevelAccounting WHERE item_id = F.id AND account_id = 1)  
        END AS expense_account_id,  
  
     -- Purchase Offset Account   
        CASE F.i_gl_account_id  
            WHEN 1 THEN (SELECT TOP 1 ca_account_id FROM #WarehouseAccounting WHERE warehouse_id = F.warehouse_id AND account_id = 27)  
            WHEN 2 THEN (SELECT TOP 1 ca_account_id FROM #ItemGroupAccounting WHERE item_group_id = F.item_group_id AND account_id = 27)  
            WHEN 3 THEN (SELECT TOP 1 ca_account_id FROM #ItemLevelAccounting WHERE item_id = F.id AND account_id = 27)  
        END AS purchase_offset_account_id,  
    
        -- Variance Account (account_id = 7)  
        CASE F.i_gl_account_id  
            WHEN 1 THEN (SELECT TOP 1 ca_account_id FROM #WarehouseAccounting WHERE warehouse_id = F.warehouse_id AND account_id = 7)  
            WHEN 2 THEN (SELECT TOP 1 ca_account_id FROM #ItemGroupAccounting WHERE item_group_id = F.item_group_id AND account_id = 7)  
            WHEN 3 THEN (SELECT TOP 1 ca_account_id FROM #ItemLevelAccounting WHERE item_id = F.id AND account_id = 7)  
        END AS variance_account_id,  

          -- Inwarranty Expense Account (account_id = 28)  
        CASE F.i_gl_account_id  
            WHEN 1 THEN (SELECT TOP 1 ca_account_id FROM #WarehouseAccounting WHERE warehouse_id = F.warehouse_id AND account_id = 28)  
            WHEN 2 THEN (SELECT TOP 1 ca_account_id FROM #ItemGroupAccounting WHERE item_group_id = F.item_group_id AND account_id = 28)  
            WHEN 3 THEN (SELECT TOP 1 ca_account_id FROM #ItemLevelAccounting WHERE item_id = F.id AND account_id = 28)  
        END AS inwarranty_expense_account_id,  
          
  
          
        -- Price lists  
        P.mrp_unit_price,  
        P.selling_unit_price,  
        P.approval_price,  
        P.dealer_price  
          
    FROM #FilteredItems F  
    LEFT JOIN #TotalStockPerItem TS ON F.id = TS.item_id  
    LEFT JOIN #DefaultWarehouseStock DWS ON F.id = DWS.id  
    LEFT JOIN #PriceListItems P ON F.id = P.item_id;  
  
    -- =========================================================  
    -- STEP 9: Warehouse-wise stock breakdown result set (NEW)  
    -- =========================================================  
    SELECT   
        item_id,  
        warehouse_id,  
        warehouse_name,  
        is_default,  
        stock_available,  
        item_cost  
    FROM #WarehouseStockDetails  
    ORDER BY item_id, is_default DESC, warehouse_id;  
  
    -- =========================================================  
    -- STEP 10: Cleanup  
    -- =========================================================  
    DROP TABLE #FilteredItems;  
    DROP TABLE #LatestStockPerWarehouse;  
    DROP TABLE #TotalStockPerItem;  
    DROP TABLE #DefaultWarehouseStock;  
    DROP TABLE #WarehouseStockDetails;  
    DROP TABLE #PriceListItems;  
    DROP TABLE #WarehouseAccounting;  
    DROP TABLE #ItemGroupAccounting;  
    DROP TABLE #ItemLevelAccounting;  
END;  




  
CREATE or alter PROCEDURE [dbo].[sp_GetSingleItemById]    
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
    WHERE account_id IN (1, 3, 4, 5, 12, 27,28);    
        
    CREATE INDEX IX_WarehouseAccounting ON #WarehouseAccounting(warehouse_id, account_id);    
        
    -- Get item group accounting    
    SELECT item_group_id, account_id, ca_account_id    
    INTO #ItemGroupAccounting    
    FROM item_groups_accounting    
    WHERE account_id IN (1, 3, 4, 5, 12, 27,28);    
        
    CREATE INDEX IX_ItemGroupAccounting ON #ItemGroupAccounting(item_group_id, account_id);    
        
    -- Get item level accounting    
    SELECT item_id, account_id, ca_account_id    
    INTO #ItemLevelAccounting    
    FROM item_level_accounting    
    WHERE account_id IN (1, 3, 4, 5, 12, 27,28) AND item_id = @ItemId;    
        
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
    DECLARE @InventoryAccountId INT, @CostofGoodsAccountId INT, @RevenueAccountId INT, @InwarrantyExpense INT,    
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
        
            -- Inwarranty Expense Account (account_id = 28)      
    SELECT @InwarrantyExpense =       
        ISNULL(  
            CASE @IGLAccountId      
                WHEN 1 THEN (SELECT TOP 1 ca_account_id FROM #WarehouseAccounting WHERE warehouse_id = @DefaultWarehouseId AND account_id = 28)      
                WHEN 2 THEN (SELECT TOP 1 ca_account_id FROM #ItemGroupAccounting WHERE item_group_id = @ItemGroupId AND account_id = 28)      
                WHEN 3 THEN (SELECT TOP 1 ca_account_id FROM #ItemLevelAccounting WHERE item_id = @ItemId AND account_id = 28)      
            END,  
            (SELECT TOP 1 ca_account_id FROM #ItemGroupAccounting WHERE item_group_id = @ItemGroupId AND account_id = 28)  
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
        @InwarrantyExpense as inwarranty_expense_account,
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



USE [efs_live_db]
GO

INSERT INTO [dbo].[accounting]
           ([name]
           ,[account_code]
           ,[account_name]
           ,[is_active]
           ,[created_by]
           ,[created_at]
           ,[updated_by]
           ,[updated_at]
           ,[sort_order])
     VALUES
           ('Warranty Spares Expense' 
           ,null
           ,null
           ,1
           ,1
           ,GETDATE()
           ,null
           ,null
           ,311)
GO


ALTER TABLE service_invoice ADD payment_term_id INT NULL;

ALTER TABLE service_call ADD invoice_date DATE NULL;

ALTER TABLE service_pms ADD invoice_no NVARCHAR(50) NULL, invoice_date DATE NULL;


----------------------26-10-2024-----------------------------

ALTER TABLE service_call ADD invoice_date DATE NULL;
ALTER TABLE service_pms ADD invoice_no NVARCHAR(50) NULL, invoice_date DATE NULL;

----------------------26-10-2026 (Service module reports: ServiceAMC invoice fields)-----------------------------

ALTER TABLE service_amc ADD invoice_no NVARCHAR(50) NULL, invoice_date DATE NULL;

----------------------26-10-2026 (Service module reports: menu_settings entries, parent_id 8266)-----------------------------
-- Mirrors the existing row: id 8267 'Installation Request Report' -> reports/installation-request-reports

INSERT INTO menu_settings (name, current_name, type, url, icon, parent_id, sort_order, created_at, updated_by, updated_at, category_id, is_approval, is_serial_no, is_active)
VALUES ('Service Call Report', 'Service Call Report', 'item', 'reports/service-call-reports', 'feather icon-list', 8266, NULL, GETDATE(), NULL, NULL, NULL, 0, 0, 1);

INSERT INTO menu_settings (name, current_name, type, url, icon, parent_id, sort_order, created_at, updated_by, updated_at, category_id, is_approval, is_serial_no, is_active)
VALUES ('PMS Report', 'PMS Report', 'item', 'reports/service-pms-reports', 'feather icon-list', 8266, NULL, GETDATE(), NULL, NULL, NULL, 0, 0, 1);

INSERT INTO menu_settings (name, current_name, type, url, icon, parent_id, sort_order, created_at, updated_by, updated_at, category_id, is_approval, is_serial_no, is_active)
VALUES ('AMC Report', 'AMC Report', 'item', 'reports/service-amc-reports', 'feather icon-list', 8266, NULL, GETDATE(), NULL, NULL, NULL, 0, 0, 1);

INSERT INTO menu_settings (name, current_name, type, url, icon, parent_id, sort_order, created_at, updated_by, updated_at, category_id, is_approval, is_serial_no, is_active)
VALUES ('Service Invoice Report', 'Service Invoice Report', 'item', 'reports/service-invoice-reports', 'feather icon-list', 8266, NULL, GETDATE(), NULL, NULL, NULL, 0, 0, 1);

INSERT INTO menu_settings (name, current_name, type, url, icon, parent_id, sort_order, created_at, updated_by, updated_at, category_id, is_approval, is_serial_no, is_active)
VALUES ('Installation Completion Report', 'Installation Completion Report', 'item', 'reports/installation-completion-reports', 'feather icon-list', 8266, NULL, GETDATE(), NULL, NULL, NULL, 0, 0, 1);

INSERT INTO menu_settings (name, current_name, type, url, icon, parent_id, sort_order, created_at, updated_by, updated_at, category_id, is_approval, is_serial_no, is_active)
VALUES ('Spare Request Report', 'Spare Request Report', 'item', 'reports/spare-request-reports', 'feather icon-list', 8266, NULL, GETDATE(), NULL, NULL, NULL, 0, 0, 1);

INSERT INTO menu_settings (name, current_name, type, url, icon, parent_id, sort_order, created_at, updated_by, updated_at, category_id, is_approval, is_serial_no, is_active)
VALUES ('Spare Invoice / Delivery Report', 'Spare Invoice / Delivery Report', 'item', 'reports/spare-invoice-delivery-reports', 'feather icon-list', 8266, NULL, GETDATE(), NULL, NULL, NULL, 0, 0, 1);

-- Service Call CSR Days (multi-day visit rows: start date, end date, engineer, remarks)
create table service_call_csr_days(
id int primary key identity(1,1),
service_call_id int,
start_date date,
end_date date,
engineer_id int,
engineer_name nvarchar(150),
remarks nvarchar(200),
created_by int,
created_at datetime,
updated_by int,
updated_at datetime)

alter table service_call_csr_days
add constraint fk_service_call_csr_days_service_call
foreign key(service_call_id)
references service_call(id)

-- Spare Delivery: date the courier actually took the item / the item was handed over
alter table spare_delivery
add handed_over_date date

-- AMC: the PMS it was copied from via "Copy From PMS" (so that PMS can be
-- excluded from the picker once it's already been turned into an AMC)
alter table service_amc
add source_pms_id int

-----------------------------12-11-2026--------------------------------------

-- Sales Delivery: reason entered when cancelling the document, shown below Remarks
alter table sales_delivery
add cancel_reason nvarchar(max)


ALTER TABLE service_call ADD cancel_reason NVARCHAR(MAX) NULL;
ALTER TABLE service_amc ADD cancel_reason NVARCHAR(MAX) NULL;
ALTER TABLE service_invoice ADD cancel_reason NVARCHAR(MAX) NULL;
ALTER TABLE service_contract ADD cancel_reason NVARCHAR(MAX) NULL;
ALTER TABLE service_execution ADD cancel_reason NVARCHAR(MAX) NULL;
ALTER TABLE service_completion ADD cancel_reason NVARCHAR(MAX) NULL;
ALTER TABLE service_feedback ADD cancel_reason NVARCHAR(MAX) NULL;
ALTER TABLE service_pms ADD cancel_reason NVARCHAR(MAX) NULL;
ALTER TABLE spare_request ADD cancel_reason NVARCHAR(MAX) NULL;
ALTER TABLE spare_delivery ADD cancel_reason NVARCHAR(MAX) NULL;
ALTER TABLE spare_invoice ADD cancel_reason NVARCHAR(MAX) NULL;
ALTER TABLE corrective_action ADD cancel_reason NVARCHAR(MAX) NULL;
ALTER TABLE customer_complaint ADD cancel_reason NVARCHAR(MAX) NULL;
ALTER TABLE engineer_allocation ADD cancel_reason NVARCHAR(MAX) NULL;
ALTER TABLE installation_assignment ADD cancel_reason NVARCHAR(MAX) NULL;
ALTER TABLE installation_request ADD cancel_reason NVARCHAR(MAX) NULL;
ALTER TABLE installation_completion ADD cancel_reason NVARCHAR(MAX) NULL;
ALTER TABLE pre_installation_check ADD cancel_reason NVARCHAR(MAX) NULL;


----------------------------------------17/11/2026----------------------------------------

EXEC sp_rename 'service_call_csr_days.start_date', 'planned_date', 'COLUMN';
EXEC sp_rename 'service_call_csr_days.end_date', 'actual_visit_date', 'COLUMN';

-----------------------------23-11-2026 (AMC Installment History)--------------------------------------
ALTER TABLE service_amc
ADD no_of_installments INT NULL;


CREATE TABLE service_amc_installments (
    id INT PRIMARY KEY IDENTITY(1,1),
    amc_id INT NOT NULL,
    s_no INT,
    installment_date DATE,
    payment_date DATE,
    amount_to_be_paid DECIMAL(18,5),
    amount_paid DECIMAL(18,5),
    is_deleted BIT DEFAULT 0,
    created_by INT,
    created_at DATETIME,
    updated_by INT,
    updated_at DATETIME
);

ALTER TABLE service_amc_installments
ADD CONSTRAINT fk_service_amc_installments_amc
FOREIGN KEY (amc_id) REFERENCES service_amc(id);


ALTER TABLE service_amc_installments
ADD payment_status NVARCHAR(20) NULL DEFAULT 'Pending',
    incoming_payment_id INT NULL,
    incoming_payment_no NVARCHAR(50) NULL;

ALTER TABLE service_amc_installments
ADD CONSTRAINT fk_service_amc_installments_incoming_payment
FOREIGN KEY (incoming_payment_id) REFERENCES incoming_payments(id);

-----------------------24-11-2026 (AMC Item Wise / Installment Wise Reports: menu_settings entries, parent_id 8266)-----------------------------

INSERT INTO menu_settings (name, current_name, type, url, icon, parent_id, sort_order, created_at, updated_by, updated_at, category_id, is_approval, is_serial_no, is_active)
VALUES ('AMC Item Wise Report', 'AMC Item Wise Report', 'item', 'reports/service-amc-item-reports', 'feather icon-list', 8266, NULL, GETDATE(), NULL, NULL, NULL, 0, 0, 1);

INSERT INTO menu_settings (name, current_name, type, url, icon, parent_id, sort_order, created_at, updated_by, updated_at, category_id, is_approval, is_serial_no, is_active)
VALUES ('AMC Installment Wise Report', 'AMC Installment Wise Report', 'item', 'reports/service-amc-installment-reports', 'feather icon-list', 8266, NULL, GETDATE(), NULL, NULL, NULL, 0, 0, 1);

-----------------------24-11-2026 (CSR Document/Engineer Wise, Spare Invoice Document/Item Wise Reports: menu_settings entries, parent_id 8266)-----------------------------

INSERT INTO menu_settings (name, current_name, type, url, icon, parent_id, sort_order, created_at, updated_by, updated_at, category_id, is_approval, is_serial_no, is_active)
VALUES ('CSR Document Wise Report', 'CSR Document Wise Report', 'item', 'reports/service-call-csr-document-reports', 'feather icon-list', 8266, NULL, GETDATE(), NULL, NULL, NULL, 0, 0, 1);

INSERT INTO menu_settings (name, current_name, type, url, icon, parent_id, sort_order, created_at, updated_by, updated_at, category_id, is_approval, is_serial_no, is_active)
VALUES ('CSR Engineer Wise Report', 'CSR Engineer Wise Report', 'item', 'reports/service-call-csr-engineer-reports', 'feather icon-list', 8266, NULL, GETDATE(), NULL, NULL, NULL, 0, 0, 1);

INSERT INTO menu_settings (name, current_name, type, url, icon, parent_id, sort_order, created_at, updated_by, updated_at, category_id, is_approval, is_serial_no, is_active)
VALUES ('Spare Invoice Document Wise Report', 'Spare Invoice Document Wise Report', 'item', 'reports/spare-invoice-document-reports', 'feather icon-list', 8266, NULL, GETDATE(), NULL, NULL, NULL, 0, 0, 1);

INSERT INTO menu_settings (name, current_name, type, url, icon, parent_id, sort_order, created_at, updated_by, updated_at, category_id, is_approval, is_serial_no, is_active)
VALUES ('Spare Invoice Item Wise Report', 'Spare Invoice Item Wise Report', 'item', 'reports/spare-invoice-item-reports', 'feather icon-list', 8266, NULL, GETDATE(), NULL, NULL, NULL, 0, 0, 1);

-----------------------25-11-2026 (applied: the 17/11/2026 CSR day rename below had never actually been run against the live DB, so every CSR day save had been silently failing since that date; applied now, table was empty so no data was lost)-----------------------------
-- EXEC sp_rename 'service_call_csr_days.start_date', 'planned_date', 'COLUMN';
-- EXEC sp_rename 'service_call_csr_days.end_date', 'actual_visit_date', 'COLUMN';
-- (kept here only as a record of what was run; see the original un-applied entry further up, dated 17/11/2026)


-----------------------26-11-2026 (applied: Issue Qty column for Installation Completion issue rows)-----------------------------
ALTER TABLE installation_completion_issue ADD issue_qty decimal(18,3) NULL

-----------------------03-12-2026 (Journal Entry: Cancel Direct Journal with reason + reversal posting)-----------------------------
ALTER TABLE journal_entry ADD status NVARCHAR(20) NULL DEFAULT 'Open';
ALTER TABLE journal_entry ADD cancel_reason NVARCHAR(MAX) NULL;

-- Backfill existing rows so the status filter already used by journalentry.getAllSearch works correctly.
UPDATE journal_entry SET status = 'Open' WHERE status IS NULL;
