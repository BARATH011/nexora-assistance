USE [energy_db]
GO
/****** Object:  StoredProcedure [dbo].[sp_GetSingleItemById]    Script Date: 5/22/2026 1:59:06 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO

------------SP FOR GETTING SINGLE ITEM---
ALTER   PROCEDURE [dbo].[sp_GetSingleItemById]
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
		 I.sub_group_3_id,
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




---------------------------------ITEM UPDATE SP(22-05-2026)--------------------------------------------

USE [energy_db]
GO
/****** Object:  StoredProcedure [dbo].[sp_UpdateItem]    Script Date: 5/22/2026 6:24:58 PM ******/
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



-------------------------------GET BY ITEM LIST ID SP MODIFIED(26-05-2026)--------------------------------------------

USE [energy_db]
GO
/****** Object:  StoredProcedure [dbo].[GetItemDetails_old2]    Script Date: 5/26/2026 12:33:13 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO

ALTER PROCEDURE [dbo].[GetItemDetails_old2]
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
    WHERE A.item_listed LIKE '%'+@ItemListedId+'%'
      AND A.is_active = 1;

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
    WHERE account_id IN (1, 3, 4, 5, 12, 27);
    
    CREATE INDEX IX_WarehouseAccounting ON #WarehouseAccounting(warehouse_id, account_id);
    
    -- Get all item group accounting
    SELECT item_group_id, account_id, ca_account_id
    INTO #ItemGroupAccounting
    FROM item_groups_accounting
    WHERE account_id IN (1, 3, 4, 5, 12, 27);
    
    CREATE INDEX IX_ItemGroupAccounting ON #ItemGroupAccounting(item_group_id, account_id);
    
    -- Get all item level accounting
    SELECT item_id, account_id, ca_account_id
    INTO #ItemLevelAccounting
    FROM item_level_accounting
    WHERE account_id IN (1, 3, 4, 5, 12, 27);
    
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



-------------------GETALLOCATION ID SP CHANGED(26-05-2026)-----------------------------------

USE [energy_db]
GO
/****** Object:  StoredProcedure [dbo].[GetAllocationAccountId]    Script Date: 5/26/2026 12:52:47 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
 

ALTER PROCEDURE [dbo].[GetAllocationAccountId]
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
        WHERE name = 'GRNI Account' AND is_active = 1;

        IF @allocation_account_type_id IS NULL
        BEGIN
            SET @error_message = 'GRNI Account is not configured in the accounting table.';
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
            SET @error_message = 'No GRNI Account configured for ';
            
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



-------------------------------profit and losss statement sp altered--------(26-05-2026)-------------------------------------
ALTER PROCEDURE [dbo].[sp_GetProfitLossStatement]
    @startDate  DATE,
    @endDate    DATE,
    @levelId    INT
AS
BEGIN
    SET NOCOUNT ON;

    WITH PLAccounts AS (
        SELECT id, account_no, account_name, parent_id, level
        FROM chart_accounts
        WHERE id IN (2172, 2173)  -- Revenue and Expenditure

        UNION ALL

        SELECT CA.id, CA.account_no, CA.account_name, CA.parent_id, CA.level
        FROM chart_accounts CA
        INNER JOIN PLAccounts P ON CA.parent_id = P.id
        WHERE CA.account_no NOT LIKE '%Offset%'
          AND CA.account_name NOT LIKE '%Offset%'
          AND CA.id NOT IN (2292) 
    ),
    AccountBalances AS (
        SELECT 
            CA.id, 
            CA.account_no, 
            CA.account_name, 
            CA.parent_id, 
            CA.level, 
            COALESCE(SUM(A.credit), 0) AS total_credit, 
            COALESCE(SUM(A.debit),  0) AS total_debit
        FROM PLAccounts CA
        LEFT JOIN vw_journal_entry A 
            ON CA.id = A.gl_account_id
            AND A.posting_date BETWEEN @startDate AND @endDate
        GROUP BY CA.id, CA.account_no, CA.account_name, CA.parent_id, CA.level
    ),
    RolledUp AS (
        SELECT id, account_no, account_name, parent_id, level,
               total_credit, total_debit, id AS root_id
        FROM AccountBalances
        UNION ALL
        SELECT P.id, P.account_no, P.account_name, P.parent_id, P.level,
               C.total_credit, C.total_debit, C.root_id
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
        id, account_no, account_name, parent_id, level,
        total_credit, total_debit, total_balance,
        0 AS showChildren
    FROM FinalBalances
    WHERE level <= @levelId
      AND account_no NOT LIKE '%Offset%' 
    ORDER BY level, id
    OPTION (MAXRECURSION 0);
END;


--------------29-05-2026--------------------------------

USE [energy_db]
GO
/****** Object:  StoredProcedure [dbo].[sp_GetSingleItemById]    Script Date: 5/29/2026 6:39:43 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO

------------SP FOR GETTING SINGLE ITEM---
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
        IP.dealer_price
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
    
    -- Result set 3: Warehouse List with Stock (Simplified format matching GetItemDetails_old2)
    SELECT 
        IW.item_id,
        IW.warehouse_id,
        W.warehouse_name,
        ISNULL(IW.is_default, 0) AS is_default,
        ISNULL(ST.stock_available, 0) AS stock_available,
        ISNULL(ST.item_cost, 0) AS item_cost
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
        AND ISNULL(ST.stock_available, 0) > 0
    
    UNION
    
    -- Include warehouses that have stock but not in item_warehouse
    SELECT
        @ItemId AS item_id,
        ST.warehouse_id,
        W.warehouse_name,
        0 AS is_default,
        ST.stock_available,
        ST.item_cost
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
    
END


-------------------------30-05-2026--------------------------------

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
        IP.dealer_price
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
    
    -- Result set 3: Warehouse List with Stock (Simplified format matching GetItemDetails_old2)
    SELECT 
        IW.item_id,
        IW.warehouse_id,
        W.warehouse_name,
        ISNULL(IW.is_default, 0) AS is_default,
        ISNULL(ST.stock_available, 0) AS stock_available,
        ISNULL(ST.item_cost, 0) AS item_cost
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
    
    UNION
    
    -- Include warehouses that have stock but not in item_warehouse
    SELECT
        @ItemId AS item_id,
        ST.warehouse_id,
        W.warehouse_name,
        0 AS is_default,
        ST.stock_available,
        ST.item_cost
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
    
END

---------------------------------10-06-2026(CUSTOMER AGING REPORT)----------------------------------------

USE [energy_db]
GO
/****** Object:  StoredProcedure [dbo].[sp_GetCustomerReceivableAging]    Script Date: 6/11/2026 12:20:49 PM ******/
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

  DECLARE @dateColumn NVARCHAR(100);

  SET @dateColumn =
    CASE @dateType
      WHEN 'Posting Date' THEN 'si.posting_date'
      WHEN 'Due Date' THEN 'si.due_date'
      WHEN 'Document Date' THEN 'si.invoice_date'
      ELSE 'si.posting_date'
    END;

  DECLARE @sql NVARCHAR(MAX);

  -- Use DATEDIFF for Days or Months dynamically
  SET @sql = '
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
        ISNULL(si.balance_amount, 0) AS balance_due,' +
        CASE WHEN @intervalType = 'Days' THEN '
        DATEDIFF(DAY, ' + @dateColumn + ', @adate) AS DateDiff,

        CASE WHEN DATEDIFF(DAY, ' + @dateColumn + ', @adate) < 0
          THEN ISNULL(si.balance_amount, 0) ELSE 0 END AS future_rem_balance,

        CASE WHEN DATEDIFF(DAY, ' + @dateColumn + ', @adate)
          BETWEEN 1 AND ' + CAST(@aging_1 AS NVARCHAR) + '
          THEN ISNULL(si.balance_amount, 0) ELSE 0 END AS aging_1,

        CASE WHEN DATEDIFF(DAY, ' + @dateColumn + ', @adate)
          BETWEEN ' + CAST(@aging_1 + 1 AS NVARCHAR) + ' AND ' + CAST(@aging_2 AS NVARCHAR) + '
          THEN ISNULL(si.balance_amount, 0) ELSE 0 END AS aging_2,

        CASE WHEN DATEDIFF(DAY, ' + @dateColumn + ', @adate)
          BETWEEN ' + CAST(@aging_2 + 1 AS NVARCHAR) + ' AND ' + CAST(@aging_3 AS NVARCHAR) + '
          THEN ISNULL(si.balance_amount, 0) ELSE 0 END AS aging_3,

        CASE WHEN DATEDIFF(DAY, ' + @dateColumn + ', @adate)
          BETWEEN ' + CAST(@aging_3 + 1 AS NVARCHAR) + ' AND ' + CAST(@aging_4 AS NVARCHAR) + '
          THEN ISNULL(si.balance_amount, 0) ELSE 0 END AS aging_4,

        CASE WHEN DATEDIFF(DAY, ' + @dateColumn + ', @adate) > ' + CAST(@aging_4 AS NVARCHAR) + '
          THEN ISNULL(si.balance_amount, 0) ELSE 0 END AS aging_5
        '
        ELSE '
        DATEDIFF(MONTH, ' + @dateColumn + ', @adate) AS DateDiff,

        CASE WHEN DATEDIFF(MONTH, ' + @dateColumn + ', @adate) < 0
          THEN ISNULL(si.balance_amount, 0) ELSE 0 END AS future_rem_balance,

        CASE WHEN DATEDIFF(MONTH, ' + @dateColumn + ', @adate)
          BETWEEN 1 AND ' + CAST(@aging_1 AS NVARCHAR) + '
          THEN ISNULL(si.balance_amount, 0) ELSE 0 END AS aging_1,

        CASE WHEN DATEDIFF(MONTH, ' + @dateColumn + ', @adate)
          BETWEEN ' + CAST(@aging_1 + 1 AS NVARCHAR) + ' AND ' + CAST(@aging_2 AS NVARCHAR) + '
          THEN ISNULL(si.balance_amount, 0) ELSE 0 END AS aging_2,

        CASE WHEN DATEDIFF(MONTH, ' + @dateColumn + ', @adate)
          BETWEEN ' + CAST(@aging_2 + 1 AS NVARCHAR) + ' AND ' + CAST(@aging_3 AS NVARCHAR) + '
          THEN ISNULL(si.balance_amount, 0) ELSE 0 END AS aging_3,

        CASE WHEN DATEDIFF(MONTH, ' + @dateColumn + ', @adate)
          BETWEEN ' + CAST(@aging_3 + 1 AS NVARCHAR) + ' AND ' + CAST(@aging_4 AS NVARCHAR) + '
          THEN ISNULL(si.balance_amount, 0) ELSE 0 END AS aging_4,

        CASE WHEN DATEDIFF(MONTH, ' + @dateColumn + ', @adate) > ' + CAST(@aging_4 AS NVARCHAR) + '
          THEN ISNULL(si.balance_amount, 0) ELSE 0 END AS aging_5
        ' END + ',
	(select CONCAT(first_name, '' '', last_name) from employee where id = si.sales_emp_id) as SalesPerson,
    (select name from branch_details where id = si.branch_showroom_id) as BranchName,
    si.remarks
    FROM dbo.sales_invoice si
    INNER JOIN dbo.businesspartners c ON si.customer_id = c.id
    INNER JOIN dbo.payment_terms pt ON pt.id = si.payment_term_id
    WHERE si.is_active = 1
      AND si.balance_amount != 0
      AND c.id IN (SELECT value FROM STRING_SPLIT(@customerCodes, '',''))
      AND ' + @dateColumn + ' BETWEEN @fdate AND @tdate
    ORDER BY c.code, si.invoice_date;
  ';

  EXEC sp_executesql
      @sql,
      N'@fdate DATE, @tdate DATE, @adate DATE, @customerCodes NVARCHAR(MAX), @intervalType NVARCHAR(10)',
      @fdate = @fdate,
      @tdate = @tdate,
      @adate = @adate,
      @customerCodes = @customerCodes,
      @intervalType = @intervalType;
END;


-----------------------------------01-07-2026---------------------------------------------

ALTER   PROCEDURE [dbo].[sp_GetSalesInvoiceRegisterReport]
    @startDate  DATE,
    @endDate    DATE,
    @status     NVARCHAR(50)  = 'All',
    @customerId INT           = NULL,
    @companyId  INT           = NULL,
    @branchId   INT           = NULL,
    @itemNo     NVARCHAR(100) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    SELECT
        si.id,
        si.invoice_no,
        si.posting_date,
        si.invoice_date       AS document_date,
        si.due_date,
        si.status,
        si.customer_order_no,
        -- Customer
        c.name                AS customer_name,
        c.code                AS customer_code,
        -- Branch
        b.company_name        AS company_name,
        -- Branch Name from branch_details table
        bd.name               AS branch_name,
        -- Sales Employee
        ISNULL(e.first_name, '') + ' ' + ISNULL(e.last_name, '') AS sales_emp_name,
        -- Item level
        i.item_no,
        i.name                AS item_name,
        w.warehouse_name      AS warehouse_name,
        sii.quantity,
        sii.uom_code,
        sii.selling_price,
        sii.unit_price,
        sii.discount_percent  AS discount_pct,
        sii.tax_code,
        sii.tax_rate,
        sii.tax_amount        AS line_tax_amount,
        sii.total             AS line_total,
        -- Sold price = line total / quantity (guard against divide-by-zero / NULL qty)
        CASE 
            WHEN sii.quantity IS NULL OR sii.quantity = 0 THEN NULL
            ELSE CAST(sii.total AS DECIMAL(18,4)) / sii.quantity
        END                    AS sold_price
    FROM sales_invoice si
    LEFT JOIN sales_invoice_items  sii ON sii.invoice_id = si.id
                                       AND ISNULL(sii.is_deleted, 0) = 0
    LEFT JOIN businesspartners     c   ON c.id           = si.customer_id
    LEFT JOIN company_details      b   ON b.id           = si.branch_id
    LEFT JOIN branch_details       bd  ON bd.id          = si.branch_showroom_id  -- Added join for branch_name
    LEFT JOIN employee             e   ON e.id           = si.sales_emp_id
    LEFT JOIN warehouses           w   ON w.id           = sii.warehouse_id
    LEFT JOIN items                i   ON i.id           = sii.item_id
    WHERE CAST(si.invoice_date AS DATE) BETWEEN @startDate AND @endDate
      AND (@status     = 'All' OR si.status      = @status)
      AND (@customerId IS NULL OR si.customer_id = @customerId)
      AND (@branchId   IS NULL OR si.branch_id   = @branchId)
      AND (@itemNo     IS NULL OR i.item_no LIKE '%' + @itemNo + '%')
      AND ISNULL(si.is_active, 1) = 1
    ORDER BY si.invoice_date DESC, si.invoice_no;
END



-----------------------ALTER SP SINGLE ITEM FETCH--------(04-07-2026)---------------------------------
USE [energy_db]
GO
/****** Object:  StoredProcedure [dbo].[sp_GetSingleItemById]    Script Date: 7/4/2026 10:52:16 AM ******/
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
          AND (SOI.is_deleted = 0 OR SOI.is_deleted IS NULL)
          AND SO.status NOT IN ('closed', 'cancelled')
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
          AND PO.status NOT IN ('closed', 'cancelled')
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


-----19-07-2026---------

USE [energy_db]
GO
/****** Object:  StoredProcedure [dbo].[GetBusinessPartnersWithContactPersons]    Script Date: 7/19/2026 2:57:01 PM ******/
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
GO




-------------GETITEMLISTBY ID(20-07-2026)---------------------

USE [energy_db]
GO
/****** Object:  StoredProcedure [dbo].[GetItemDetails_old2]    Script Date: 7/20/2026 2:07:22 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO

ALTER PROCEDURE [dbo].[GetItemDetails_old2]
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




---------31-07-2026----------------------

USE [energy_db]
GO
/****** Object:  StoredProcedure [dbo].[sp_SalesEnquiryMonthlyReport] ******/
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



-----sales invoice report(01-08-2026) ---
USE [energy_db]
GO
/****** Object:  StoredProcedure [dbo].[sp_GetSalesInvoiceRegisterReport]    Script Date: 8/1/2026 1:02:46 PM ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
ALTER PROCEDURE [dbo].[sp_GetSalesInvoiceRegisterReport]
    @startDate  DATE,
    @endDate    DATE,
    @status     NVARCHAR(50)  = 'All',
    @customerId INT           = NULL,
    @companyId  INT           = NULL,
    @branchId   INT           = NULL,
    @itemNo     NVARCHAR(100) = NULL,
    @executiveId INT          = NULL     -- ← add
AS
BEGIN
    SET NOCOUNT ON;
    SELECT
        si.id,
        si.invoice_no,
        si.posting_date,
        si.invoice_date       AS document_date,
        si.due_date,
        si.status,
        si.customer_order_no,
        c.name                AS customer_name,
        c.code                AS customer_code,
        b.company_name        AS company_name,
        bd.name               AS branch_name,
        ISNULL(e.first_name, '') + ' ' + ISNULL(e.last_name, '') AS sales_emp_name,
        i.item_no,
        i.name                AS item_name,
        w.warehouse_name      AS warehouse_name,
        sii.quantity,
        sii.uom_code,
        sii.selling_price,
        sii.unit_price,
		sii.mrp_unit_price,
        sii.discount_percent  AS discount_pct,
        sii.tax_code,
        sii.tax_rate,
        sii.tax_amount        AS line_tax_amount,
        sii.total             AS line_total,
        CASE 
            WHEN sii.quantity IS NULL OR sii.quantity = 0 THEN NULL
            ELSE CAST(sii.total AS DECIMAL(18,4)) / sii.quantity
        END                    AS sold_price
    FROM sales_invoice si
    LEFT JOIN sales_invoice_items  sii ON sii.invoice_id = si.id
                                       AND ISNULL(sii.is_deleted, 0) = 0
    LEFT JOIN businesspartners     c   ON c.id           = si.customer_id
    LEFT JOIN company_details      b   ON b.id           = si.branch_id
    LEFT JOIN branch_details       bd  ON bd.id          = si.branch_showroom_id
    LEFT JOIN employee             e   ON e.id           = si.sales_emp_id
    LEFT JOIN warehouses           w   ON w.id           = sii.warehouse_id
    LEFT JOIN items                i   ON i.id           = sii.item_id
    WHERE CAST(si.invoice_date AS DATE) BETWEEN @startDate AND @endDate
      AND (@status      = 'All' OR si.status       = @status)
      AND (@customerId  IS NULL OR si.customer_id  = @customerId)
      AND (@branchId    IS NULL OR si.branch_showroom_id     = @branchId)
      AND (@itemNo      IS NULL OR i.item_no LIKE '%' + @itemNo + '%')
      AND (@executiveId IS NULL OR si.sales_emp_id = @executiveId)   -- ← add
      AND ISNULL(si.is_active, 1) = 1
    ORDER BY si.invoice_date DESC, si.invoice_no;
END


----------------03-08-2026----------------------------------

USE [energy_db]
GO
/****** Object:  StoredProcedure [dbo].[sp_GetSalesInvoiceRegisterReport] ******/
SET ANSI_NULLS ON
GO
SET QUOTED_IDENTIFIER ON
GO
ALTER PROCEDURE [dbo].[sp_GetSalesInvoiceRegisterReport]
    @startDate  DATE,
    @endDate    DATE,
    @status     NVARCHAR(50)  = 'All',
    @customerId INT           = NULL,
    @companyId  INT           = NULL,
    @branchId   INT           = NULL,
    @itemNo     NVARCHAR(100) = NULL,
    @executiveId INT          = NULL
AS
BEGIN
    SET NOCOUNT ON;
    SELECT
        si.id,
        si.invoice_no,
        si.posting_date,
        si.invoice_date       AS document_date,
        si.due_date,
        si.status,
        si.customer_order_no,
        c.name                AS customer_name,
        c.code                AS customer_code,
        b.company_name        AS company_name,
        bd.name               AS branch_name,
        ISNULL(e.first_name, '') + ' ' + ISNULL(e.last_name, '') AS sales_emp_name,
        i.item_no,
        i.name                AS item_name,
        w.warehouse_name      AS warehouse_name,
        sii.quantity,
        sii.uom_code,
        sii.selling_price,
        sii.unit_price,
        sii.mrp_unit_price,
        sii.discount_percent  AS discount_pct,
        sii.tax_code,
        sii.tax_rate,
        sii.tax_amount        AS line_tax_amount,
        sii.total             AS line_total,
        CASE 
            WHEN sii.quantity IS NULL OR sii.quantity = 0 THEN NULL
            ELSE CAST(sii.total AS DECIMAL(18,4)) / sii.quantity
        END                    AS sold_price,
        mrp.price              AS mrp_price,
        CASE
            WHEN sii.quantity IS NULL OR sii.quantity = 0 THEN NULL
            WHEN mrp.price IS NULL OR mrp.price = 0 THEN NULL
            ELSE CAST(
                    (CAST(sii.total AS DECIMAL(18,4)) / sii.quantity) / mrp.price * 100
                 AS DECIMAL(18,2))
        END                    AS sold_percentage
    FROM sales_invoice si
    LEFT JOIN sales_invoice_items  sii ON sii.invoice_id = si.id
                                       AND ISNULL(sii.is_deleted, 0) = 0
    LEFT JOIN businesspartners     c   ON c.id           = si.customer_id
    LEFT JOIN company_details      b   ON b.id           = si.branch_id
    LEFT JOIN branch_details       bd  ON bd.id          = si.branch_showroom_id
    LEFT JOIN employee             e   ON e.id           = si.sales_emp_id
    LEFT JOIN warehouses           w   ON w.id           = sii.warehouse_id
    LEFT JOIN items                i   ON i.id           = sii.item_id
    OUTER APPLY (
        SELECT TOP 1 pli.price
        FROM price_list_items pli
        WHERE pli.price_list_id = 1              -- MRP
          AND pli.item_id       = sii.item_id
        ORDER BY pli.id DESC                      -- latest entry
    ) mrp
    WHERE CAST(si.invoice_date AS DATE) BETWEEN @startDate AND @endDate
      AND (@status      = 'All' OR si.status       = @status)
      AND (@customerId  IS NULL OR si.customer_id  = @customerId)
      AND (@branchId    IS NULL OR si.branch_showroom_id     = @branchId)
      AND (@itemNo      IS NULL OR i.item_no LIKE '%' + @itemNo + '%')
      AND (@executiveId IS NULL OR si.sales_emp_id = @executiveId)
      AND ISNULL(si.is_active, 1) = 1
    ORDER BY si.invoice_date DESC, si.invoice_no;
END