-- ============================================================================
-- nexora_assistance_schema_queries.sql
-- Run these queries in nexora_assistance_db to:
--   1. Create [dbo].[nexora_db_objects] for storing per-DB schema structures
--   2. Add the "DataMesh" sidebar menu (/datamesh) and grant user access
-- ============================================================================

USE [nexora_assistance_db];
GO

-- 1. Create table to store indexed schema structure per database connection
IF OBJECT_ID(N'[dbo].[nexora_db_objects]', N'U') IS NULL
BEGIN
  CREATE TABLE [dbo].[nexora_db_objects] (
    [id] INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    [connection_id] INT NOT NULL,
    [object_name] NVARCHAR(200) NOT NULL,
    [schema_name] NVARCHAR(100) NOT NULL DEFAULT 'dbo',
    [object_type] NVARCHAR(30) NOT NULL DEFAULT 'TABLE',
    [domain] NVARCHAR(100) NOT NULL DEFAULT 'General',
    [process] NVARCHAR(150) NOT NULL DEFAULT 'Operations',
    [role] NVARCHAR(40) NOT NULL DEFAULT 'DIMENSION',
    [columns_json] NVARCHAR(MAX) NULL,
    [column_count] INT NOT NULL DEFAULT 0,
    [indexed_status] NVARCHAR(30) NOT NULL DEFAULT 'COMPLETED',
    [indexed_at] DATETIME NOT NULL DEFAULT GETDATE()
  );

  CREATE NONCLUSTERED INDEX [IX_nexora_db_objects_conn]
  ON [dbo].[nexora_db_objects] ([connection_id], [object_name]);
END
GO

-- 2. Add "DataMesh" sidebar menu item (/datamesh) under root (parent_id = 1)
IF NOT EXISTS (SELECT 1 FROM [dbo].[menu_settings] WHERE [url] = '/datamesh')
BEGIN
  DECLARE @nextSort INT;
  SELECT @nextSort = ISNULL(MAX([sort_order]), 0) + 1
  FROM [dbo].[menu_settings]
  WHERE [parent_id] = 1;

  INSERT INTO [dbo].[menu_settings] ([name], [current_name], [type], [url], [icon], [parent_id], [sort_order], [created_at], [is_active])
  VALUES ('DataMesh', 'DataMesh', 'item', '/datamesh', 'feather icon-layers', 1, @nextSort, GETDATE(), 1);
END
GO

-- 3. Grant access to "DataMesh" for all users in nexora_assistance_db
INSERT INTO [dbo].[users_menu_access] ([user_id], [menu_id], [is_list], [is_addnew], [is_edit], [is_view], [created_by], [created_at], [is_fullaccess])
SELECT u.[id], m.[id], 1, 0, 0, 1, 1, GETDATE(), 1
FROM [dbo].[users] u
CROSS JOIN [dbo].[menu_settings] m
WHERE m.[url] = '/datamesh'
  AND NOT EXISTS (
    SELECT 1 FROM [dbo].[users_menu_access] uma
    WHERE uma.[user_id] = u.[id] AND uma.[menu_id] = m.[id]
  );
GO
